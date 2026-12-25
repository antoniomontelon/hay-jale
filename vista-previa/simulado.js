// Firebase, Didit y Mercado Pago simulados para la vista previa. Todo vive en la memoria del navegador:
// no lee ni escribe nada de la app real. Las reglas de seguridad NO se prueban aquí, solo la app.
const F=(()=>{
 class TS{constructor(ms){this.ms=ms}toDate(){return new Date(this.ms)}toMillis(){return this.ms}get seconds(){return Math.floor(this.ms/1000)}}
 const HORA={hora:1},sumar=n=>({suma:n});
 let datos={},n=0;
 const ref=(c,id)=>({c,id}),llave=r=>r.c+'/'+r.id;
 const copia=o=>{const x={...o};for(const k in x)if(Array.isArray(x[k]))x[k]=x[k].slice();return x};
 const listo=(o,antes={})=>{const x={};for(const k in o){const v=o[k];x[k]=v===HORA?new TS(Date.now()):v&&v.suma!==undefined?(antes[k]||0)+v.suma:v instanceof Date?new TS(v.getTime()):v}return x};
 const foto=r=>{const d=datos[llave(r)];return {id:r.id,exists:()=>!!d,data:()=>d?copia(d):undefined}};
 const poner=(r,o,op)=>{const a=datos[llave(r)];datos[llave(r)]={...(op&&op.merge&&a||{}),...listo(o,a)}};
 const cambiar=(r,o)=>{const a=datos[llave(r)];if(!a)throw Object.assign(new Error('No existe'),{code:'not-found'});datos[llave(r)]={...a,...listo(o,a)}};
 let avisar=null;const auth={currentUser:null};
 const entrar=u=>{auth.currentUser=u&&{...u,getIdToken:async()=>'vista'};return avisar&&avisar(auth.currentUser)};
 class GoogleAuthProvider{setCustomParameters(){}}
 return {TS,cargarDatos:d=>{datos={};for(const k in d)datos[k]=listo(d[k])},entrar,auth,poner,cambiar,foto,ref,GoogleAuthProvider,
  initializeApp:()=>({}),getAuth:()=>auth,getFirestore:()=>({}),connectAuthEmulator(){},connectFirestoreEmulator(){},
  onAuthStateChanged:(a,f)=>{avisar=f;f(null)},getRedirectResult:async()=>null,signInWithRedirect:async()=>{},
  signInWithPopup:async()=>{const id='nueva'+(++n);await entrar({uid:id,email:id+'@ejemplo.mx',displayName:''})},
  signOut:async()=>entrar(null),
  serverTimestamp:()=>HORA,increment:sumar,
  collection:(db,c)=>({c}),doc:(a,c,id)=>a&&a.c&&c===undefined?ref(a.c,'v'+Date.now().toString(36)+(++n)):ref(c,id),
  query:(c,...f)=>({c:c.c,f}),where:(k,o,v)=>({k,v}),limit:m=>({m}),orderBy:()=>({}),
  getDoc:async r=>foto(r),
  getDocs:async q=>{let l=Object.keys(datos).filter(k=>k.startsWith(q.c+'/')).map(k=>foto(ref(q.c,k.slice(q.c.length+1))));for(const f of q.f||[]){if(f.k)l=l.filter(d=>d.data()[f.k]===f.v);if(f.m)l=l.slice(0,f.m)}return {docs:l,size:l.length}},
  setDoc:async(r,o,op)=>poner(r,o,op),updateDoc:async(r,o)=>cambiar(r,o),deleteDoc:async r=>{delete datos[llave(r)]},
  addDoc:async(c,o)=>{const r=ref(c.c,'v'+Date.now().toString(36)+(++n));poner(r,o);return r},
  runTransaction:async(db,f)=>{const w=[];const x=await f({get:async r=>foto(r),set:(r,o,op)=>w.push(()=>poner(r,o,op)),update:(r,o)=>w.push(()=>cambiar(r,o))});w.forEach(g=>g());return x},
  borrarDe:uid=>{for(const k in datos)if(k.includes(uid)||datos[k].patronUid===uid||datos[k].trabajadorUid===uid)delete datos[k]}};
})();
const firebaseConfig={projectId:'vista-previa'},WHATSAPP_HAYJALE='520000000000',SERVIDOR_URL='https://vista.previa';

// ---------- Datos de ejemplo (personas y empresas inventadas) ----------
const VISTA=(()=>{
 const dia=864e5,hace=d=>new Date(Date.now()-d*dia);
 const PERSONAS=[
  ['contratista','Contratista en prueba gratis'],['conplan','Contratista con plan'],['constructora','Constructora con plan Ilimitado'],['particular','Particular, primera vacante'],
  ['vencido','Patrón con la prueba terminada'],['sinine','Patrón sin INE'],['trabajador','Trabajador con INE'],['trabsinine','Trabajador sin INE']];
 const datos=()=>{const d={};
  const patron=(id,tipo,nombre,muni,x={})=>{d['patrones/'+id]={tipo,muni,nombreCorto:tipo.startsWith('Particular')?'Particular':nombre,ine:true,creado:hace(40),...x};d['contactos/'+id]={nombre,whatsapp:'520000000000'}};
  const trab=(id,nombre,oficios,muni,precio,x={})=>{const p=nombre.split(' ');d['perfiles/'+id]={nombreCorto:p[0]+' '+p[1][0]+'.',iniciales:p[0][0]+p[1][0],oficios,oficio:oficios[0],muni,herr:'completa',disp:'Disponible hoy',dispYa:true,precio,ine:true,creado:hace(9),act:hace(1),...x};d['contactos/'+id]={nombre,whatsapp:'520000000000'}};
  const vac=(id,p,oficio,n,pago,muni,lat,lng,detalles,hd,jalos=0,x={})=>{const q=d['patrones/'+p];d['vacantes/'+id]={patronUid:p,oficio,n,pago,muni,lat,lng,detalles,tipo:q.tipo,nombreCorto:q.nombreCorto,estado:'abierta',jalos,creada:hace(hd),...x}};
  const plan=(id,plan,pago)=>{d['planes/'+id]={activo:true,plan,pago,hasta:hace(-22)}};
  patron('contratista','Contratista','Obras Montes','Villa de Álvarez',{primeraVacante:hace(2),interesados:2});
  patron('conplan','Contratista','Acabados Río','Colima',{primeraVacante:hace(60),pruebaInicio:hace(55),interesados:8});plan('conplan','contratista','e1');
  patron('constructora','Constructora','Constructora Dos Volcanes','Manzanillo',{primeraVacante:hace(60),pruebaInicio:hace(55),interesados:14});plan('constructora','constructora','e2');
  patron('particular','Particular (mi casa o local)','Familia Peralta','Comala');
  patron('vencido','Contratista','Techos y Losas Rangel','Tecomán',{primeraVacante:hace(50),pruebaInicio:hace(41),interesados:5});
  patron('sinine','Contratista','Instalaciones Vega','Colima',{ine:false});
  trab('trabajador','Julián Prado',['Albañil oficial','Azulejero y pisos'],'Villa de Álvarez','$600 al día');
  trab('trabsinine','Beto Luna',['Chalán'],'Colima','$380 al día',{ine:false,herr:'no'});
  trab('t1','Chuy Barajas',['Albañil oficial'],'Tecomán','$650 al día');
  trab('t2','Rosa Cárdenas',['Pintor','Yesero'],'Colima','$550 al día');
  trab('t3','Nacho Villa',['Electricista'],'Manzanillo','A tratar',{disp:'Disponible esta semana'});
  trab('t4','Toño Salas',['Maestro de obra'],'Coquimatlán','$950 al día');
  trab('t5','Memo Ortiz',['Fontanero','Instalador de gas'],'Colima','$700 al día',{herr:'basica'});
  trab('t6','Lalo Fuentes',['Chalán'],'Villa de Álvarez','$400 al día',{herr:'no'});
  trab('t7','Paco Mejía',['Carpintero de cimbra','Fierrero'],'Armería','$620 al día',{disp:'Ocupado por ahora',dispYa:false});
  trab('t8','Diana Solís',['Arquitecto','Supervisor de obra'],'Colima','A tratar');
  trab('t9','Kike Robles',['Soldador','Herrero'],'Manzanillo','$750 al día');
  trab('t10','Mundo Ávila',['Albañil oficial'],'Cuauhtémoc','$580 al día');
  vac('a1','contratista','Albañil oficial',2,'$600 al día','Villa de Álvarez',19.262,-103.742,'3 semanas, colado de losa, entrada 8 am',2,2,{cupo:'contratista_abierta_1'});
  d['cupos/contratista_abierta_1']={uid:'contratista',vacante:'a1'};
  for(const t of ['t10','t1']){d['jalos/a1_'+t]={vacanteId:'a1',patronUid:'contratista',trabajadorUid:t,nombreCorto:d['perfiles/'+t].nombreCorto,oficio:'Albañil oficial',creado:hace(1)};d['tratos/'+t+'_contratista']={trabajadorUid:t,patronUid:'contratista',vacanteId:'a1'}}
  vac('b1','conplan','Pintor',1,'$550 al día','Colima',19.246,-103.722,'Pintura interior, 2 casas',5,0,{cupo:'conplan_abierta_1'});
  vac('b2','conplan','Azulejero y pisos',1,'A tratar','Colima',19.238,-103.731,'Baño y cocina, 10 días',1,0,{cupo:'conplan_abierta_2'});
  d['cupos/conplan_abierta_1']={uid:'conplan',vacante:'b1'};d['cupos/conplan_abierta_2']={uid:'conplan',vacante:'b2'};
  vac('c1','constructora','Chalán',6,'$420 al día','Manzanillo',19.058,-104.306,'Obra de 3 meses, uniforme incluido',6,0,{destacada:true});
  vac('c2','constructora','Fierrero',4,'$650 al día','Manzanillo',19.072,-104.290,'Bodega industrial, 2 meses',3,0,{destacada:true});
  vac('c3','constructora','Residente de obra',1,'A tratar','Colima',19.252,-103.712,'Tiempo completo',4,0,{destacada:true});
  vac('v1','vencido','Albañil oficial',1,'$580 al día','Tecomán',18.914,-103.876,'Barda perimetral, 2 semanas',12);
  return d};
 let actual='';
 const usar=async id=>{actual=id;toast('');document.querySelector('.toast')?.remove();
  Object.assign(S,{hist:[],draft:{},error:'',pw:null,quiere:null,busy:false,perfiles:null,vacantes:null,misVac:null,misJalos:null,jalosPatron:null,contactoVisto:{},selPerfil:null,selVac:null,planSel:null,regSel:[],tipoSel:null,pick:null,mapView:null,muni:'Todos',oficio:'Todos',screen:'inicio'});
  if(!id){await F.entrar(null);render();return}
  await F.entrar({uid:id,email:id+'@ejemplo.mx',displayName:''});S.screen=S.rol==='patron'?'buscar':'mapa';render();window.scrollTo(0,0);cargar(S.screen)};
 const reiniciar=()=>{F.cargarDatos(datos());return usar(actual.startsWith('nueva')?'':actual)};
 // El servidor de la vista previa.
 const servidor=async(ruta,b)=>{const u=F.auth.currentUser.uid;
  if(ruta==='/ine/sesion')return {url:'ine'};
  if(ruta==='/ine/revisar'){for(const c of ['perfiles','patrones'])if(F.foto(F.ref(c,u)).exists())F.cambiar(F.ref(c,u),{ine:true});return {ine:true,estado:'Approved'}}
  if(ruta==='/pago/crear')return {url:'pago:'+b.plan};
  if(ruta==='/cuenta/borrar'){F.borrarDe(u);return {ok:true}}
  if(ruta==='/reportes')return {reportes:[]};
  return {ok:true}};
 const ir=async url=>{if(url==='ine'){await servidor('/ine/revisar');await cargarCuenta(S.user);S.pw=null;S.perfiles=null;S.hist=[];S.screen='cuenta';toast('Vista previa: tu INE quedó verificada sin mandar nada')}
  else if(url.startsWith('pago:')){F.poner(F.ref('planes',S.user.uid),{activo:true,plan:url.slice(5),pago:'e'+Date.now(),hasta:new Date(Date.now()+30*dia)});await cargarCuenta(S.user);await seguir();toast('Vista previa: plan activado sin cobrar nada')}
  else toast('Vista previa: aquí se abre WhatsApp')};
 const nombres=g=>{for(const [k,[a,b]] of Object.entries(MCOORD))L.marker([a,b],{interactive:false,icon:L.divIcon({className:'',html:`<div style="transform:translate(-50%,8px);width:max-content;font:600 11px Inter,sans-serif;color:#78716C">${k}</div>`,iconSize:[0,0]})}).addTo(g)};
 const barra=()=>{const b=document.getElementById('vista');b.innerHTML=`<strong>Vista previa con datos de ejemplo</strong><label for="vquien">Entrar como</label><select id="vquien"><option value="">Visitante, sin cuenta</option>${PERSONAS.map(([i,t])=>`<option value="${i}">${t}</option>`).join('')}</select><button type="button" id="vrei">Empezar de nuevo</button>`;
  b.querySelector('select').addEventListener('change',e=>usar(e.target.value));b.querySelector('button').addEventListener('click',reiniciar);
  document.addEventListener('click',e=>{const a=e.target.closest('a[href*="wa.me"]');if(a){e.preventDefault();e.stopPropagation();ir('wa');return}
   if(e.target.closest('a[href*="privacidad"]')){e.preventDefault();toast('Vista previa: aquí se abre el aviso de privacidad')}},true)};
 const empezar=()=>{F.cargarDatos(datos());barra();Object.assign(LISTO,{ine:true,pagos:true,cuentas:true});render()};
 return {servidor,ir,nombres,empezar,usar};
})();
