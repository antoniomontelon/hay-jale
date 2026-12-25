// Servidor de Hay Jale (Cloudflare Worker).
// Hace cuatro cosas que la app no puede hacer sola porque requieren claves secretas:
//   1) Verificar la INE con Didit (foto de INE + selfie) y marcar el perfil como verificado.
//   2) Cobrar los planes con Mercado Pago y activarlos al confirmarse el pago.
//   3) Borrar por completo la cuenta de quien lo pide (lo exigen Google Play y App Store).
//   4) Recibir reportes de perfiles y vacantes, y dejar que el administrador los atienda.
// Secretos que se configuran en Cloudflare (Settings > Variables and Secrets):
//   FIREBASE_SA      JSON completo de la cuenta de servicio de Firebase
//   DIDIT_API_KEY    API key de Didit
//   DIDIT_WORKFLOW   ID del flujo (workflow) de Didit
//   MP_ACCESS_TOKEN  Access Token de producción de Mercado Pago

const PROYECTO = 'hay-jale';
const API_KEY = 'AIzaSyDJAm0u0y_jYcnGAw3Y0YEywSn-XecuarE';
const APP_URL = 'https://antoniomontelon.github.io/hay-jale/app/';
const DIA = 864e5;
const FIN_PRECIO_FUNDADOR = Date.parse('2027-04-01T06:00:00Z');

// Precios en pesos. Viven aquí, no en la app, para que nadie los cambie desde el navegador.
function planInfo(plan, ahora = Date.now()) {
  const P = {
    trabajador: { titulo: 'Hay Jale · Trabajador Verificado (30 días)', precio: 49 },
    contratista: { titulo: 'Hay Jale · Plan Contratista (30 días)', precio: ahora < FIN_PRECIO_FUNDADOR ? 199 : 299 },
    constructora: { titulo: 'Hay Jale · Plan Constructora (30 días)', precio: 799 },
    particular: { titulo: 'Hay Jale · Vacante Particular (30 días)', precio: 149 },
  };
  return P[plan] || null;
}

const urls = env => ({
  fs: env.FS_BASE || `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`,
  auth: env.AUTH_BASE || 'https://identitytoolkit.googleapis.com',
  didit: env.DIDIT_BASE || 'https://verification.didit.me',
  mp: env.MP_BASE || 'https://api.mercadopago.com',
  app: env.APP_URL || APP_URL,
});

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
class Fallo extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

// ---------- Quién es el usuario (token de Firebase) ----------
async function usuario(req, env) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t) throw new Fallo('Falta iniciar sesión', 401);
  const r = await fetch(`${urls(env).auth}/v1/accounts:lookup?key=${API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: t }),
  });
  const d = await r.json().catch(() => ({}));
  const u = d.users && d.users[0];
  if (!r.ok || !u || !u.localId) throw new Fallo('Sesión no válida', 401);
  return { uid: u.localId, email: u.email || '' };
}

// ---------- Firestore con la cuenta de servicio ----------
let tokCache = null;
const b64u = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function gToken(env) {
  if (env.TEST_OWNER) return 'owner';
  if (tokCache && tokCache.exp > Date.now() + 60000) return tokCache.tok;
  const sa = JSON.parse(env.FIREBASE_SA);
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim)));
  let bin = ''; for (const b of sig) bin += String.fromCharCode(b);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${head}.${claim}.${b64u(bin)}`,
  });
  const d = await r.json();
  if (!d.access_token) throw new Fallo('No se pudo entrar a Firebase', 500);
  tokCache = { tok: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return tokCache.tok;
}
const val = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : v instanceof Date ? { timestampValue: v.toISOString() } : { stringValue: String(v) };
const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
async function fs(env, method, path, query = '', body) {
  const r = await fetch(`${urls(env).fs}/${path}${query ? '?' + query : ''}`, {
    method, headers: { Authorization: `Bearer ${await gToken(env)}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}
const mask = o => Object.keys(o).map(k => `updateMask.fieldPaths=${k}`).join('&');
// Actualiza solo si el documento ya existe. Devuelve true si lo actualizó.
async function actualizarSiExiste(env, path, o) {
  const r = await fs(env, 'PATCH', path, `${mask(o)}&currentDocument.exists=true`, { fields: campos(o) });
  return r.ok;
}
// Crea solo si no existe. Devuelve true si lo creó (sirve para no contar dos veces el mismo pago).
async function crearSiNoExiste(env, path, o) {
  const r = await fs(env, 'PATCH', path, 'currentDocument.exists=false', { fields: campos(o) });
  return r.ok;
}

// Busca documentos por un campo de texto. Devuelve [{ id, nombre, datos }], con el nombre completo que pide Firestore.
async function buscar(env, coleccion, campo, valor, limite = 300) {
  const r = await fetch(`${urls(env).fs}:runQuery`, {
    method: 'POST', headers: { Authorization: `Bearer ${await gToken(env)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: coleccion }], limit: limite,
      where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: val(valor) } },
    } }),
  });
  if (!r.ok) throw new Fallo('No se pudo leer la base de datos', 502);
  return (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), nombre: x.document.name, datos: x.document.fields || {} }));
}
// Borra muchos documentos en una sola llamada (borrar uno que no existe no es error).
async function borrarDocs(env, nombres) {
  if (!nombres.length) return;
  const r = await fetch(`${urls(env).fs}:commit`, {
    method: 'POST', headers: { Authorization: `Bearer ${await gToken(env)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: nombres.map(n => ({ delete: n })) }),
  });
  if (!r.ok) throw new Fallo('No se pudo borrar. Intenta otra vez.', 502);
}
const nombreDoc = (env, path) => `projects/${env.PROYECTO || PROYECTO}/databases/(default)/documents/${path}`;

// ---------- INE con Didit ----------
// Con la clave de pruebas (Sandbox) Didit aprueba todo sin revisar nada de verdad.
// Por eso en modo pruebas solo los administradores pueden verificar, y solo ellos quedan marcados.
const diditPruebas = env => env.DIDIT_SANDBOX === '1' || /^sk_test/i.test(env.DIDIT_API_KEY || '');
async function esAdmin(env, uid) { const r = await fs(env, 'GET', `admins/${uid}`); return r.ok; }
async function didit(env, method, path, body) {
  const r = await fetch(`${urls(env).didit}${path}`, {
    method, headers: { 'x-api-key': env.DIDIT_API_KEY, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fallo('Didit no respondió', 502);
  return d;
}
async function ineSesion(req, env) {
  const u = await usuario(req, env);
  if (diditPruebas(env) && !(await esAdmin(env, u.uid))) throw new Fallo('La verificación automática todavía está en pruebas', 403);
  const s = await didit(env, 'POST', '/v3/session/', {
    workflow_id: env.DIDIT_WORKFLOW, vendor_data: u.uid, language: 'es',
    callback: `${urls(env).app}?ine=1`,
  });
  await fs(env, 'PATCH', `verificaciones/${u.uid}`, '', { fields: campos({ sesion: s.session_id, estado: s.status || 'Not Started', creado: new Date() }) });
  // Una persona puede intentarlo varias veces: anotamos todas las sesiones para poder borrarlas de Didit si borra su cuenta.
  await fs(env, 'PATCH', `sesionesIne/${s.session_id}`, '', { fields: campos({ uid: u.uid, creado: new Date() }) });
  return json({ url: s.url });
}
// ---------- Una INE, una sola cuenta ----------
// Nunca se guarda la CURP ni el número de INE: solo una huella (HMAC) que no se puede leer ni recalcular sin la llave del servidor.
// La llave sale de FIREBASE_SA. Si algún día se cambia esa clave, las huellas viejas ya no coinciden con las nuevas.
async function huellasIne(env, idv) {
  const limpio = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const numeros = [idv.personal_number, idv.document_number].map(limpio).filter(x => x.length >= 8);
  // La CURP no cambia al renovar la INE; el número de documento sí. Se apartan los dos.
  const base = env.TEST_OWNER ? 'pruebas' : JSON.parse(env.FIREBASE_SA).private_key;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(base), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const salida = [];
  for (const n of new Set(numeros)) {
    const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('ine:' + n)));
    salida.push([...h].map(b => b.toString(16).padStart(2, '0')).join(''));
  }
  return salida;
}
// Aparta la INE para esta cuenta. ok: false si ya es de otra.
async function apartarIne(env, huellas, uid) {
  const nuevas = [], libres = [];
  let pruebaUsada = null;
  for (const h of huellas) {
    if (await crearSiNoExiste(env, `ineUnicas/${h}`, { uid, creado: new Date() })) { nuevas.push(h); continue; }
    const g = await fs(env, 'GET', `ineUnicas/${h}`);
    if (!g.ok) throw new Fallo('No se pudo revisar tu INE. Intenta otra vez.', 502);
    const f = g.data.fields, de = f.uid.stringValue;
    if (f.pruebaUsada && f.pruebaUsada.timestampValue) pruebaUsada = new Date(f.pruebaUsada.timestampValue);
    if (de === '') libres.push(h); // era de una cuenta que se borró
    else if (de !== uid) {
      if (nuevas.length) await borrarDocs(env, nuevas.map(x => nombreDoc(env, `ineUnicas/${x}`)));
      return { ok: false };
    }
  }
  for (const h of libres) if (!(await actualizarSiExiste(env, `ineUnicas/${h}`, { uid }))) throw new Fallo('No se pudo revisar tu INE. Intenta otra vez.', 502);
  return { ok: true, pruebaUsada };
}
async function ponerPruebaUsada(env, uid, fecha) {
  const p = await fs(env, 'GET', `patrones/${uid}`);
  if (!p.ok) return;
  const ini = p.data.fields && p.data.fields.pruebaInicio;
  if (ini && ini.timestampValue && new Date(ini.timestampValue) <= fecha) return;
  if (!(await actualizarSiExiste(env, `patrones/${uid}`, { pruebaInicio: fecha }))) throw new Fallo('No se pudo revisar tu cuenta. Intenta otra vez.', 502);
}
// El nombre que ven los demás es el de la INE, no el que la persona escribió.
async function ponerNombreIne(env, uid, idv) {
  const bonito = x => String(x || '').trim().toLowerCase().split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  const n = bonito(idv.first_name), a = bonito(idv.last_name);
  if (!n || !a) return;
  await actualizarSiExiste(env, `contactos/${uid}`, { nombreIne: `${n} ${a}` });
  await actualizarSiExiste(env, `perfiles/${uid}`, { nombreCorto: `${n.split(' ')[0]} ${a[0]}.`, iniciales: n[0] + a[0] });
}
// Revisa en Didit el resultado de una sesión y, si salió aprobada, marca la INE.
async function aplicarIne(env, sesion, uidEsperado) {
  const d = await didit(env, 'GET', `/v3/session/${encodeURIComponent(sesion)}/decision/`);
  const uid = d.vendor_data;
  if (!uid || (uidEsperado && uid !== uidEsperado)) throw new Fallo('La verificación no es de esta cuenta', 403);
  const idv = (d.id_verifications || d.id_verification && [d.id_verification] || [])[0] || {};
  await fs(env, 'PATCH', `verificaciones/${uid}`, '', { fields: campos({
    sesion, estado: d.status || '', revisado: new Date(),
    nombreIne: [idv.first_name, idv.last_name].filter(Boolean).join(' '),
  }) });
  if (d.status !== 'Approved') return { estado: d.status || 'Pendiente', ine: false };
  if ((diditPruebas(env) || d.environment === 'sandbox') && !(await esAdmin(env, uid))) return { estado: 'Prueba', ine: false };
  // En Sandbox los datos son inventados y siempre iguales, así que ahí no se compara.
  if (!diditPruebas(env) && d.environment !== 'sandbox') {
    const huellas = await huellasIne(env, idv);
    if (!huellas.length) return { estado: 'Ilegible', ine: false };
    const ap = await apartarIne(env, huellas, uid);
    if (!ap.ok) return { estado: 'Duplicada', ine: false };
    // Si esta persona borró su cuenta después de empezar sus 30 días gratis, no vuelven a empezar.
    if (ap.pruebaUsada) await ponerPruebaUsada(env, uid, ap.pruebaUsada);
    await ponerNombreIne(env, uid, idv);
  }
  const a = await actualizarSiExiste(env, `perfiles/${uid}`, { ine: true });
  const b = await actualizarSiExiste(env, `patrones/${uid}`, { ine: true });
  return { estado: d.status, ine: a || b };
}
async function ineRevisar(req, env) {
  const u = await usuario(req, env);
  const v = await fs(env, 'GET', `verificaciones/${u.uid}`);
  const sesion = v.ok && v.data.fields && v.data.fields.sesion && v.data.fields.sesion.stringValue;
  if (!sesion) return json({ estado: 'Sin verificación', ine: false });
  return json(await aplicarIne(env, sesion, u.uid));
}
async function ineAviso(req, env) {
  // Aviso de Didit. No confiamos en lo que dice el aviso: volvemos a preguntarle a Didit con nuestra clave.
  const b = await req.json().catch(() => ({}));
  if (b.session_id) await aplicarIne(env, b.session_id, null).catch(() => {});
  return json({ ok: true });
}

// ---------- Pagos con Mercado Pago (Checkout Pro con Orders) ----------
async function mp(env, method, path, body, extra = {}) {
  const r = await fetch(`${urls(env).mp}${path}`, {
    method, headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json', ...extra },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fallo('Mercado Pago no respondió', 502);
  return d;
}
const pesos = n => Number(n).toFixed(2);
// external_reference solo acepta letras, números, - y _. Los uid de Firebase son letras y números.
const refDe = (uid, plan) => `${uid}_${plan}`;
const leerRef = ref => { const s = String(ref || ''), k = s.lastIndexOf('_'); return k > 0 ? [s.slice(0, k), s.slice(k + 1)] : []; };

async function pagoCrear(req, env) {
  const u = await usuario(req, env);
  const { plan } = await req.json().catch(() => ({}));
  let p = planInfo(plan);
  // Plan de prueba de $10 por 1 día, solo para administradores (para probar con un cobro real pequeño y luego reembolsarlo).
  if (plan === 'prueba' && await esAdmin(env, u.uid)) p = { titulo: 'Hay Jale · Prueba de pago (1 día)', precio: 10, dias: 1 };
  if (!p) throw new Fallo('Plan no válido');
  if (!u.email) throw new Fallo('Tu cuenta no tiene correo');
  const app = urls(env).app;
  const orden = await mp(env, 'POST', '/v1/orders', {
    type: 'online', processing_mode: 'manual', capture_mode: 'automatic_async',
    total_amount: pesos(p.precio),
    external_reference: refDe(u.uid, plan),
    description: p.titulo,
    payer: { email: u.email },
    items: [{ title: p.titulo, quantity: 1, unit_price: pesos(p.precio) }],
    config: { online: { success_url: `${app}?pago=ok`, pending_url: `${app}?pago=pendiente`, failure_url: `${app}?pago=error`, auto_return: 'approved' } },
  }, { 'X-Idempotency-Key': crypto.randomUUID() });
  // Guardamos la orden para poder revisarla al volver, aunque Mercado Pago no mande su número en la dirección.
  await fs(env, 'PATCH', `ordenes/${u.uid}`, '', { fields: campos({ orden: String(orden.id), plan, creado: new Date() }) });
  return json({ url: orden.checkout_url });
}

// Activa el plan si la orden está pagada y acreditada. Una sola vez por orden.
async function aplicarOrden(env, ordenId, uidEsperado) {
  const o = await mp(env, 'GET', `/v1/orders/${encodeURIComponent(ordenId)}`);
  const [uid, plan] = leerRef(o.external_reference);
  const dias = plan === 'prueba' ? 1 : 30;
  if (!uid || !(planInfo(plan) || plan === 'prueba')) throw new Fallo('Pago no reconocido', 404);
  if (uidEsperado && uid !== uidEsperado) throw new Fallo('El pago no es de esta cuenta', 403);
  // Si el dinero se devolvió o el banco lo reclamó, el plan que se pagó con esa orden se apaga.
  const detalle = String(o.status_detail || '');
  if (['refunded', 'charged_back'].includes(o.status) || ['refunded', 'charged_back'].includes(detalle)) {
    const c = await fs(env, 'GET', `planes/${uid}`);
    if (!c.ok && c.status !== 404) throw new Fallo('No se pudo leer la base de datos', 502);
    if (c.ok && c.data.fields && c.data.fields.pago && c.data.fields.pago.stringValue === String(o.id)) await actualizarSiExiste(env, `planes/${uid}`, { activo: false });
    return { estado: 'devuelto', activo: false };
  }
  const pagado = o.status === 'processed' && (o.status_detail || 'accredited') === 'accredited';
  if (!pagado) return { estado: o.status || 'pendiente', activo: false };
  const nuevo = await crearSiNoExiste(env, `pagos/${o.id}`, { uid, plan, monto: Number(o.total_paid_amount || o.total_amount) || 0, creado: new Date() });
  const cur = await fs(env, 'GET', `planes/${uid}`);
  const f = cur.ok && cur.data.fields || {};
  const hastaActual = f.hasta && f.hasta.timestampValue ? Date.parse(f.hasta.timestampValue) : 0;
  if (!nuevo) return { estado: 'processed', activo: true, hasta: new Date(hastaActual).toISOString() };
  // Si cambia de plan, los días que le quedaban se convierten según su precio, para que no se junten días del plan barato y se usen en el caro.
  const antes = f.plan && f.plan.stringValue, sobran = Math.max(0, hastaActual - Date.now());
  const vale = !antes || antes === plan || !planInfo(antes) || !planInfo(plan) ? 1 : Math.min(1, planInfo(antes).precio / planInfo(plan).precio);
  const hasta = new Date(Date.now() + sobran * vale + dias * DIA);
  const r = await fs(env, 'PATCH', `planes/${uid}`, '', { fields: campos({ activo: true, hasta, plan, pago: String(o.id), act: new Date() }) });
  if (!r.ok) throw new Fallo('No se pudo activar el plan', 500);
  return { estado: 'processed', activo: true, hasta: hasta.toISOString() };
}
async function pagoRevisar(req, env) {
  const u = await usuario(req, env);
  const b = await req.json().catch(() => ({}));
  let orden = b.ordenId;
  if (!orden) {
    const g = await fs(env, 'GET', `ordenes/${u.uid}`);
    orden = g.ok && g.data.fields && g.data.fields.orden && g.data.fields.orden.stringValue;
  }
  if (!orden) throw new Fallo('No encontramos tu pago');
  return json(await aplicarOrden(env, orden, u.uid));
}
async function pagoAviso(req, env) {
  // Aviso de Mercado Pago (los pagos en OXXO o transferencia se acreditan después).
  // No confiamos en lo que dice el aviso: volvemos a consultar la orden con nuestra clave.
  const q = new URL(req.url).searchParams;
  const b = await req.json().catch(() => ({}));
  const id = (b.data && b.data.id) || q.get('data.id') || q.get('id');
  if (id) await aplicarOrden(env, id, null).catch(() => {});
  return json({ ok: true });
}

// ---------- Borrar mi cuenta ----------
// Borra todo lo de la persona y al final su acceso. Si algo falla a medio camino, se puede volver a intentar.
// Se conservan `pagos` (comprobantes de cobro) y `reportes` (seguridad); el aviso de privacidad lo dice.
async function cuentaBorrar(req, env) {
  const u = await usuario(req, env);
  if (await esAdmin(env, u.uid)) throw new Fallo('La cuenta de administrador no se puede borrar desde la app', 403);
  // Primero las fotos de INE y selfie que guarda Didit: los números de sesión están en nuestra base y se perderían al borrarla.
  const v = await fs(env, 'GET', `verificaciones/${u.uid}`);
  if (!v.ok && v.status !== 404) throw new Fallo('No se pudo leer la base de datos', 502);
  const anotadas = await buscar(env, 'sesionesIne', 'uid', u.uid);
  const ultima = v.ok && v.data.fields && v.data.fields.sesion && v.data.fields.sesion.stringValue;
  // Cloudflare gratis permite 50 llamadas por petición; quien tenga más intentos termina de borrar al volver a tocar el botón.
  const sesiones = [...new Set([...anotadas.map(x => x.id), ultima].filter(Boolean))].slice(0, 25);
  for (const id of sesiones) {
    const r = await fetch(`${urls(env).didit}/v3/session/${encodeURIComponent(id)}/delete/`, { method: 'DELETE', headers: { 'x-api-key': env.DIDIT_API_KEY } });
    if (!r.ok && r.status !== 404) throw new Fallo('No se pudo borrar tu INE en este momento. Intenta más tarde.', 502);
  }
  await borrarDocs(env, sesiones.map(id => nombreDoc(env, `sesionesIne/${id}`)));
  if (anotadas.length > sesiones.length) throw new Fallo('Falta un poco. Toca otra vez para terminar de borrar.', 503);
  for (const [col, campo] of [['vacantes', 'patronUid'], ['jalos', 'trabajadorUid'], ['jalos', 'patronUid']]) {
    for (let i = 0; i < 10; i++) {
      const d = await buscar(env, col, campo, u.uid);
      await borrarDocs(env, d.map(x => x.nombre));
      if (d.length < 300) break;
    }
  }
  // Si ya usó sus 30 días gratis como patrón, la huella de la INE se queda sola, sin su cuenta, para que no los repita.
  const pat = await fs(env, 'GET', `patrones/${u.uid}`);
  if (!pat.ok && pat.status !== 404) throw new Fallo('No se pudo leer la base de datos', 502);
  const usada = pat.ok && pat.data.fields && pat.data.fields.pruebaInicio && pat.data.fields.pruebaInicio.timestampValue;
  if (usada) for (const h of await buscar(env, 'ineUnicas', 'uid', u.uid)) {
    if (!(await actualizarSiExiste(env, `ineUnicas/${h.id}`, { uid: '', pruebaUsada: new Date(usada) }))) throw new Fallo('No se pudo borrar. Intenta otra vez.', 502);
  }
  for (const [col, campo] of [['ineUnicas', 'uid'], ['cupos', 'uid'], ['tratos', 'trabajadorUid'], ['tratos', 'patronUid'], ['vistas', 'patronUid'], ['vistas', 'trabajadorUid']]) {
    for (let i = 0; i < 3; i++) {
      const d = await buscar(env, col, campo, u.uid);
      await borrarDocs(env, d.map(x => x.nombre));
      if (d.length < 300) break;
    }
  }
  await borrarDocs(env, ['jalos', 'vistas'].map(t => nombreDoc(env, `topes/${u.uid}_${t}`)));
  await borrarDocs(env, ['perfiles', 'patrones', 'contactos', 'planes', 'ordenes', 'verificaciones'].map(c => nombreDoc(env, `${c}/${u.uid}`)));
  const a = await fetch(`${urls(env).auth}/v1/projects/${env.PROYECTO || PROYECTO}/accounts:delete`, {
    method: 'POST', headers: { Authorization: `Bearer ${await gToken(env)}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ localId: u.uid }),
  });
  if (!a.ok) throw new Fallo('Tus datos ya se borraron, pero falta cerrar tu acceso. Intenta otra vez.', 502);
  return json({ ok: true });
}

// ---------- Reportes ----------
const MOTIVOS = ['Datos falsos', 'Fraude o cobro indebido', 'Ofensivo o discriminatorio', 'No es de construcción', 'Otro'];
const COL_REPORTE = { perfil: 'perfiles', vacante: 'vacantes' };
const idOk = id => /^[A-Za-z0-9_-]{1,128}$/.test(String(id || ''));
async function reporteCrear(req, env) {
  const u = await usuario(req, env);
  const b = await req.json().catch(() => ({}));
  if (!Object.hasOwn(COL_REPORTE, b.tipo) || !idOk(b.id) || !MOTIVOS.includes(b.motivo)) throw new Fallo('Reporte no válido');
  const o = await fs(env, 'GET', `${COL_REPORTE[b.tipo]}/${b.id}`);
  if (!o.ok) throw new Fallo('Esa publicación ya no existe', 404);
  const f = o.data.fields || {}, t = k => f[k] && f[k].stringValue || '';
  // Un reporte por persona y publicación, para que nadie llene la lista repitiendo.
  await crearSiNoExiste(env, `reportes/${u.uid}_${b.tipo}_${b.id}`, {
    de: u.uid, tipo: b.tipo, objetivo: b.id, motivo: b.motivo, detalle: String(b.detalle || '').slice(0, 300),
    titulo: [t('nombreCorto'), t('oficio')].filter(Boolean).join(' · '), texto: t('detalles'), estado: 'abierto', creado: new Date(),
  });
  return json({ ok: true });
}
async function soloAdmin(req, env) {
  const u = await usuario(req, env);
  if (!(await esAdmin(env, u.uid))) throw new Fallo('Solo para administradores', 403);
}
async function reportesLista(req, env) {
  await soloAdmin(req, env);
  const l = await buscar(env, 'reportes', 'estado', 'abierto', 100);
  return json({ reportes: l.map(x => ({ id: x.id, ...Object.fromEntries(['tipo', 'motivo', 'detalle', 'titulo', 'texto'].map(k => [k, x.datos[k] && x.datos[k].stringValue || ''])) })) });
}
async function reporteCerrar(req, env) {
  await soloAdmin(req, env);
  const b = await req.json().catch(() => ({}));
  if (!/^[A-Za-z0-9_-]{1,400}$/.test(String(b.id || ''))) throw new Fallo('Reporte no válido');
  const g = await fs(env, 'GET', `reportes/${b.id}`);
  if (!g.ok) throw new Fallo('Ese reporte ya no existe', 404);
  const f = g.data.fields;
  if (b.quitar === true) await borrarDocs(env, [nombreDoc(env, `${COL_REPORTE[f.tipo.stringValue]}/${f.objetivo.stringValue}`)]);
  if (!(await actualizarSiExiste(env, `reportes/${b.id}`, { estado: b.quitar === true ? 'quitado' : 'descartado', cerrado: new Date() }))) throw new Fallo('No se pudo cerrar el reporte', 502);
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const ruta = new URL(req.url).pathname.replace(/\/+$/, '');
    try {
      if (req.method === 'GET' && ruta === '/probar') {
        // Prueba real de la llave de Firebase: pide un permiso a Google y lee la base de datos.
        let firebaseFunciona = false;
        try { firebaseFunciona = !!env.FIREBASE_SA && (await fs(env, 'GET', 'admins', 'pageSize=1')).ok; } catch (e) { firebaseFunciona = false; }
        return json({ firebaseFunciona });
      }
      if (req.method === 'GET' && ruta === '') return json({
        ok: true, servicio: 'Hay Jale',
        // Solo dice si ya están puestas las claves (nunca las muestra). La app usa WhatsApp mientras falten.
        firebase: !!env.FIREBASE_SA,
        ine: !!(env.FIREBASE_SA && env.DIDIT_API_KEY && env.DIDIT_WORKFLOW) && !diditPruebas(env),
        inePruebas: !!(env.FIREBASE_SA && env.DIDIT_API_KEY && env.DIDIT_WORKFLOW) && diditPruebas(env),
        pagos: !!(env.FIREBASE_SA && env.MP_ACCESS_TOKEN),
        // Le dice a la app que este servidor ya sabe borrar cuentas y recibir reportes.
        cuentas: !!env.FIREBASE_SA,
      });
      if (req.method === 'POST') {
        if (ruta === '/ine/sesion') return await ineSesion(req, env);
        if (ruta === '/ine/revisar') return await ineRevisar(req, env);
        if (ruta === '/ine/aviso') return await ineAviso(req, env);
        if (ruta === '/pago/crear') return await pagoCrear(req, env);
        if (ruta === '/pago/revisar') return await pagoRevisar(req, env);
        if (ruta === '/pago/aviso') return await pagoAviso(req, env);
        if (ruta === '/cuenta/borrar') return await cuentaBorrar(req, env);
        if (ruta === '/reporte') return await reporteCrear(req, env);
        if (ruta === '/reportes/lista') return await reportesLista(req, env);
        if (ruta === '/reportes/cerrar') return await reporteCerrar(req, env);
      }
      return json({ error: 'No encontrado' }, 404);
    } catch (e) {
      return json({ error: e instanceof Fallo ? e.message : 'Algo falló' }, e.status || 500);
    }
  },
};
export { planInfo };
