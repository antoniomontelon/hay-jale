// Servidor de Hay Jale (Cloudflare Worker).
// Hace dos cosas que la app no puede hacer sola porque requieren claves secretas:
//   1) Verificar la INE con Didit (foto de INE + selfie) y marcar el perfil como verificado.
//   2) Cobrar los planes con Mercado Pago y activarlos al confirmarse el pago.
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
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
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
  return json({ url: s.url });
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

// ---------- Pagos con Mercado Pago ----------
async function mp(env, method, path, body) {
  const r = await fetch(`${urls(env).mp}${path}`, {
    method, headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fallo('Mercado Pago no respondió', 502);
  return d;
}
async function pagoCrear(req, env) {
  const u = await usuario(req, env);
  const { plan } = await req.json().catch(() => ({}));
  const p = planInfo(plan);
  if (!p) throw new Fallo('Plan no válido');
  const app = urls(env).app, aqui = new URL(req.url).origin;
  const pref = await mp(env, 'POST', '/checkout/preferences', {
    items: [{ id: plan, title: p.titulo, quantity: 1, unit_price: p.precio, currency_id: 'MXN' }],
    payer: u.email ? { email: u.email } : undefined,
    external_reference: `${u.uid}|${plan}`,
    notification_url: `${aqui}/pago/aviso`,
    back_urls: { success: `${app}?pago=ok`, pending: `${app}?pago=pendiente`, failure: `${app}?pago=error` },
    auto_return: 'approved',
    statement_descriptor: 'HAYJALE',
  });
  return json({ url: pref.init_point });
}
// Revisa un pago en Mercado Pago y, si está aprobado, activa 30 días de plan (una sola vez por pago).
async function aplicarPago(env, pagoId, uidEsperado) {
  const p = await mp(env, 'GET', `/v1/payments/${encodeURIComponent(pagoId)}`);
  const [uid, plan] = String(p.external_reference || '').split('|');
  if (!uid || !planInfo(plan)) throw new Fallo('Pago no reconocido', 404);
  if (uidEsperado && uid !== uidEsperado) throw new Fallo('El pago no es de esta cuenta', 403);
  if (p.status !== 'approved') return { estado: p.status, activo: false };
  const nuevo = await crearSiNoExiste(env, `pagos/${p.id}`, { uid, plan, monto: Number(p.transaction_amount) || 0, creado: new Date() });
  const cur = await fs(env, 'GET', `planes/${uid}`);
  const f = cur.ok && cur.data.fields || {};
  const hastaActual = f.hasta && f.hasta.timestampValue ? Date.parse(f.hasta.timestampValue) : 0;
  if (!nuevo) return { estado: 'approved', activo: true, hasta: new Date(hastaActual).toISOString() };
  const hasta = new Date(Math.max(Date.now(), hastaActual) + 30 * DIA);
  const r = await fs(env, 'PATCH', `planes/${uid}`, '', { fields: campos({ activo: true, hasta, plan, pago: String(p.id), act: new Date() }) });
  if (!r.ok) throw new Fallo('No se pudo activar el plan', 500);
  return { estado: 'approved', activo: true, hasta: hasta.toISOString() };
}
async function pagoRevisar(req, env) {
  const u = await usuario(req, env);
  const { pagoId } = await req.json().catch(() => ({}));
  if (!pagoId) throw new Fallo('Falta el número de pago');
  return json(await aplicarPago(env, pagoId, u.uid));
}
async function pagoAviso(req, env) {
  // Aviso de Mercado Pago (pagos en OXXO o transferencia llegan después). Volvemos a consultar el pago con nuestra clave.
  const q = new URL(req.url).searchParams;
  const b = await req.json().catch(() => ({}));
  const tipo = b.type || q.get('type') || q.get('topic');
  const id = (b.data && b.data.id) || q.get('data.id') || q.get('id');
  if (tipo === 'payment' && id) await aplicarPago(env, id, null).catch(() => {});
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
      });
      if (req.method === 'POST') {
        if (ruta === '/ine/sesion') return await ineSesion(req, env);
        if (ruta === '/ine/revisar') return await ineRevisar(req, env);
        if (ruta === '/ine/aviso') return await ineAviso(req, env);
        if (ruta === '/pago/crear') return await pagoCrear(req, env);
        if (ruta === '/pago/revisar') return await pagoRevisar(req, env);
        if (ruta === '/pago/aviso') return await pagoAviso(req, env);
      }
      return json({ error: 'No encontrado' }, 404);
    } catch (e) {
      return json({ error: e instanceof Fallo ? e.message : 'Algo falló' }, e.status || 500);
    }
  },
};
export { planInfo };
