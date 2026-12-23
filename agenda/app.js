{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DIAS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const HORAS=[8,9,10,11,12,13,14,15,16,17,18],LUNCH=14;
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ym=d=>ymd(d).slice(0,7);
const parse=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const fmtD=s=>{if(!s)return'';const d=parse(s);return DIAS[d.getDay()]+' '+d.getDate()+' '+MES[d.getMonth()]};
const fmtS=s=>{if(!s)return'—';const d=parse(s);return d.getDate()+' '+MES[d.getMonth()]+' '+String(d.getFullYear()).slice(2)};
const money=n=>(n===''||n==null||isNaN(n))?'—':'$'+Number(n).toLocaleString('es-MX',{minimumFractionDigits:0,maximumFractionDigits:2});
const money2=n=>'$'+Number(n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const ago=t=>{const s=(Date.now()-t)/1000;if(s<60)return'hace un momento';if(s<3600)return'hace '+Math.floor(s/60)+' min';if(s<86400)return'hace '+Math.floor(s/3600)+' h';const d=new Date(t);return d.getDate()+' '+MES[d.getMonth()]+' '+d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})};
const daysBetween=(a,b)=>Math.round((parse(b)-parse(a))/86400000);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',4500)}
const TODAY=ymd(new Date());

/* ---------- usuarios, roles, sucursales ---------- */
const USERS={'u-antonio':{n:'Antonio M (dueño)',r:'general'},'u-karla':{n:'Karla · Oficina 1',r:'admin'},'u-of2':{n:'Oficina 2',r:'admin'},'u-of3':{n:'Oficina 3',r:'admin'},'u-sergio':{n:'Sergio · Técnico 1',r:'operativo'},'u-josue':{n:'Josué · Técnico 2',r:'operativo'},'u-ferchi':{n:'Ferchi · Técnico 3',r:'operativo'},'u-t4':{n:'Técnico 4',r:'operativo'},'u-t5':{n:'Técnico 5',r:'operativo'}};
const SUCS=['Colima','Manzanillo'];
const TABS=[['agenda','Agenda','all'],['finanzas','Ingresos / egresos','tec'],['cotizador','Cotizador','admin'],['ventas','Ventas','admin'],['stock','Stock','all'],['deudores','Deudores','admin'],['cfe','Trámites CFE','admin'],['mant','Mantenimiento','admin'],['productos','Productos','admin']];
let me=store.get('sic-me','u-antonio');if(!USERS[me])me='u-antonio';
let suc=store.get('sic-suc','');
const isAdmin=()=>['admin','general'].includes(USERS[me].r);const isGen=()=>USERS[me].r==='general';const isTec=()=>!isAdmin();
const ROLN={general:'Administrador general',admin:'Oficina',operativo:'Técnico'};
const nm=id=>id==='excel'?'Desarrollador Antonio M':USERS[id]?.n||'Alguien';
const sucOk=r=>!suc||(r.suc||'Colima')===suc;
const newSuc=()=>suc||'Colima';

/* ---------- datos de ejemplo ---------- */
function sample(){
  const t=Date.now(),w0=monday(new Date()),d=n=>{const x=new Date(w0);x.setDate(x.getDate()+n);return ymd(x)};
  const dm=(m,day)=>{const x=new Date();x.setDate(1);x.setMonth(x.getMonth()-m);x.setDate(Math.min(day,28));const r=ymd(x);return r>TODAY?TODAY:r};
  const D={citas:{},movs:{},prods:{},cots:{},stock:{},cfe:{},hist:{}};
  const P=[
   ['p1','Inversores','INVERSOR CENTRAL MARCA GROWATT 8 KW SERIE MIN TL-X CON WIFI CON 5 AÑOS DE GARANTIA',17540,'pieza',0],
   ['p2','Inversores','INVERSOR GROWATT 5 KW CON WIFI, 5 AÑOS DE GARANTIA',13900,'pieza',0],
   ['p3','Inversores','INVERSOR GROWATT 3.6 KW CON WIFI, 5 AÑOS DE GARANTIA',11200,'pieza',0],
   ['p4','Inversores','MICROINVERSOR GROWATT PARA 4 PANELES',9800,'pieza',0],
   ['p5','Paneles','PANEL SOLAR 650 WATTS BIFACIAL MONOCRISTALINO MARCA TONGWEI CON GARANTIA DE 25 AÑOS',4100,'panel',1],
   ['p6','Estructura','KIT DE ESTRUCTURA PARA PANEL SOLAR EN ALUMINIO ANODIZADO CON TORNILLERIA EN ACERO INOXIDABLE PARA 16 PANELES CON 25 AÑOS DE GARANTIA',14998,'kit',16],
   ['p7','Material eléctrico','KIT DE MATERIAL ELECTRICO PARA 16 PANELES (CABLE FOTOVOLTAICO, CABLE DE ALIMENTACION, TUBERIA GALVANIZADA Y PROTECCIONES AC Y DC)',13366,'kit',16],
   ['p8','Mano de obra','MANO DE OBRA DE INSTALACION DE SISTEMA FOTOVOLTAICO CON 1 AÑO DE GARANTIA',1000,'panel',1],
   ['p9','Adicionales','BOXING CON PASTILLAS AC/DC',2800,'pieza',0],
   ['p10','Adicionales','BASE MEDIDORA CON BAQUETAS',1450,'pieza',0],
   ['p11','Adicionales','TRÁMITE ANTE CFE (INCLUIDO)',0,'pieza',0]];
  for(const[id,cat,nombre,precio,unidad,mult]of P)D.prods[id]={cat,nombre,precio,unidad,mult};
  const C=[
   ['c1',0,'09:00','F-0001','Laura Méndez Torres','312 555 0101','Av. Las Palmas #120, Col. Centro','Instalación de 6 paneles con inversor 3.6 kW',38000,19000,'','Josue / Sergio','Terminado','u-sergio',5,'Instalación','Colima'],
   ['c2',0,'12:00','F-0002','Ricardo Ochoa','314 555 0102','Calle Roble #45, Fracc. Las Flores','Levantamiento para 10 paneles','', '','','Ferchi','Pendiente','u-antonio',300,'Levantamiento','Manzanillo'],
   ['c3',1,'09:00','F-0003','Familia Robles Cárdenas','312 555 0103','Paseo del Mar #8','Instalación de 8 paneles con inversor 5 kW',65000,30000,'','Josue / Sergio / Ferchi','En proceso','u-josue',40,'Instalación','Colima'],
   ['c4',1,'16:00','F-0004','Ferretería El Clavo','312 555 0104','Blvd. Camino Real #900','Levantamiento para 20 paneles','','','','Sergio','Pendiente','u-karla',600,'Levantamiento','Colima'],
   ['c5',2,'10:00','F-0005','Martha Gutiérrez','341 555 0105','Calle Cedro #33, Col. Jardines','Instalación de 4 paneles con microinversor',38000,20000,'','Josue / Ferchi','Pendiente','u-antonio',1200,'Instalación','Colima'],
   ['c6',3,'09:00','F-0006','Jorge Villaseñor','312 555 0106','Priv. Los Pinos #7','Ampliación: 4 paneles adicionales',24500,10000,'','Sergio / Ferchi','Pendiente','u-ferchi',90,'Instalación','Manzanillo'],
   ['c7',4,'11:00','F-0007','Clínica Dental Sonrisa','314 555 0107','Av. Tecnológico #210','Instalación de 16 paneles con inversor 8 kW',98000,50000,'','Josue / Sergio / Ferchi','Pendiente','u-karla',2000,'Instalación','Colima'],
   ['c8',5,'10:00','F-0008','Ana Paula Ríos','312 555 0108','Calle Sauce #15, Villa de Álvarez','Mantenimiento de inversor',1800,'','','Josue','Pendiente','u-josue',20,'Mantenimiento','Colima']];
  for(const[id,dd,hora,folio,cliente,telefono,domicilio,servicio,costo,anticipo,finiquito,tecnicos,estado,by,mins,tipo,s]of C){
    const at=t-mins*60000;
    D.citas[id]={fecha:d(dd),hora,folio,cliente,telefono,domicilio,servicio,costo,anticipo,finiquito,tecnicos,estado,tipo,suc:s,notas:'',ev:[],createdBy:'u-antonio',createdAt:at-86400000,updatedBy:by,updatedAt:at};
    D.hist['h0'+id]={mod:'agenda',ref:id,label:cliente,by:'u-antonio',at:at-86400000,accion:'crear',cambios:[]};
  }
  D.hist.hm1={mod:'agenda',ref:'c1',label:'Laura Méndez Torres',by:'u-sergio',at:t-5*60000,accion:'editar',cambios:[{campo:'Estado',antes:'En proceso',despues:'Terminado'}]};
  D.hist.hm2={mod:'agenda',ref:'c3',label:'Familia Robles Cárdenas',by:'u-josue',at:t-40*60000,accion:'mover',cambios:[{campo:'Hora',antes:'11:00',despues:'09:00'}]};
  D.hist.hm3={mod:'agenda',ref:'c6',label:'Jorge Villaseñor',by:'u-ferchi',at:t-90*60000,accion:'editar',cambios:[{campo:'Anticipo',antes:'',despues:'$10,000'}]};
  // ventas (cotizaciones) 6 meses
  const nombres=['Laura Méndez Torres','Familia Robles Cárdenas','Martha Gutiérrez','Jorge Villaseñor','Clínica Dental Sonrisa','Héctor Lara','Sofía Navarro','Taller Hermanos Cruz','Rosa Elena Pinto','Miguel Ángel Ruiz','Escuela Primaria Morelos','Patricia Solís','Iván Castañeda','Abarrotes Doña Mary','Raúl Contreras','Teresa Aguilar','Gimnasio Fuerza','Daniela Fuentes'];
  let k=0,mi=0;const vend=['u-antonio','u-karla','u-karla','u-antonio','u-karla'];
  const pk=[[6,'p3'],[8,'p2'],[4,'p4'],[10,'p2'],[16,'p1'],[12,'p1'],[8,'p3']];
  for(let m=5;m>=0;m--){const n=m===0?7:3+((m*7)%4);for(let i=0;i<n;i++){const[np,inv]=pk[(k+m)%pk.length];const cl=nombres[k%nombres.length];
    const items=czItemsFor(D.prods,np,inv);const total=items.reduce((s,x)=>s+x.precio*x.cant,0);
    const estado=m===0&&i>=3?(i===6?'Perdida':'Enviada'):'Cerrada';const f=dm(m,3+i*5);
    D.cots['q'+k]={folio:'COT-'+String(k+1).padStart(4,'0'),fecha:f,cliente:cl,telefono:'312 555 0'+(200+k),direccion:'Colima, Col.',general:false,vendedor:vend[(k+i)%vend.length],paneles:np,items,total,estado,cerradaEn:estado==='Cerrada'?f:'',suc:k%4===3?'Manzanillo':'Colima',by:'u-antonio',at:t-m*2592000000};
    k++}}
  // ingresos/egresos
  const met=['Efectivo','Transferencia','Tarjeta'];let j=0;
  for(const[id,q]of Object.entries(D.cots)){if(q.estado!=='Cerrada')continue;const half=Math.round(q.total/2);
    D.movs['m'+j++]={tipo:'ingreso',ref:id,fecha:q.fecha,concepto:'Anticipo 50% '+q.folio,cliente:q.cliente,monto:half,metodo:met[mi++%3],finiquitado:false,suc:q.suc,by:q.vendedor,at:t};
    const pagado=parse(q.fecha)<new Date(Date.now()-75*86400000)||mi%4===0;
    if(pagado)D.movs['m'+j++]={tipo:'ingreso',fecha:ymd(new Date(parse(q.fecha).getTime()+12*86400000)<new Date()?new Date(parse(q.fecha).getTime()+12*86400000):new Date()),concepto:'Finiquito '+q.folio,ref:id,cliente:q.cliente,monto:q.total-half,metodo:met[mi++%3],finiquitado:true,suc:q.suc,by:'u-antonio',at:t};
  }
  const prov=[['Distribuidora Solar de Occidente','Compra de paneles',.42],['Eléctrica del Pacífico','Material eléctrico',.08],['Aluminios Colima','Estructuras',.07],['Gasolinera Los Pinos','Combustible camionetas',.02],['Nómina','Pago de nómina técnicos',.12]];
  for(let m=5;m>=0;m--){const ing=Object.values(D.movs).filter(x=>x.tipo==='ingreso'&&x.fecha.slice(0,7)===dm(m,1).slice(0,7)).reduce((s,x)=>s+x.monto,0)||120000;
    prov.forEach(([p,c,f],i)=>{D.movs['m'+j++]={tipo:'egreso',fecha:dm(m,4+i*5),concepto:c,proveedor:p,monto:Math.round(ing*f*(0.9+((m+i)%3)*0.1)),metodo:met[(i+m)%3],ev:[],suc:i===3&&m%2?'Manzanillo':'Colima',by:'u-antonio',at:t}})}
  // stock
  const S=[['p5','entrada',120,dm(1,6),'Distribuidora Solar de Occidente'],['p5','salida',32,dm(1,20),'Sergio'],['p5','salida',16,dm(0,8),'Josué'],['p1','entrada',6,dm(1,6),'Distribuidora Solar de Occidente'],['p1','salida',2,dm(0,8),'Josué'],['p3','entrada',5,dm(1,10),'Distribuidora Solar de Occidente'],['p3','salida',3,dm(0,12),'Ferchi'],['p6','entrada',8,dm(1,10),'Aluminios Colima'],['p6','salida',2,dm(0,8),'Josué'],['p9','entrada',10,dm(2,2),'Eléctrica del Pacífico'],['p9','salida',4,dm(0,14),'Sergio'],['p10','entrada',6,dm(2,2),'Eléctrica del Pacífico']];
  S.forEach(([p,tipo,cant,fecha,per],i)=>D.stock['s'+i]={prod:p,tipo,cant,fecha,persona:per,notas:'',suc:i%5===4?'Manzanillo':'Colima',by:'u-antonio',at:t});
  // CFE (nombres ficticios; estructura igual al Excel)
  const F=[['Junta Vecinal Las Palmas','Colima','18 PS + INV. 15KW (GROWATT)','Realizada con inversor','Cambio de pastillas DC','Pendiente liberación UVI - cita CFE','Pendiente de trámite',dm(2,10)],
   ['Escuela Rural El Mirador','Cuauhtémoc','4 PS + microinversor Growatt','Realizada con microinversor','Falta pastilla AC y etiquetado','Pendiente UVI - cita CFE','Pendiente de trámite',dm(2,20)],
   ['Víctor Salinas','Colima','14 PS + INV. 8KW (GROWATT)','Instalación con inversor','','','Encendido',dm(3,5)],
   ['Iliana Vázquez','Colima','10 PS + INV. 5KW (HYXIPOWER)','Instalación completa','','','Finalizado',dm(4,8)],
   ['Sonia Ramírez','Manzanillo','8 PS + INV. 3.6KW (HYXIPOWER)','Instalación completa','','','Encendido',dm(3,15)],
   ['Norma Medina','Tecomán','12 PS + INV. 6KW (GROWATT)','Instalación completa','Lista para encender','Se rechazó, volver a solicitar cita CFE Tecomán','Pendiente de encender',dm(1,12)],
   ['Julio Mares','Nogueras','6 PS + INV. 3.3KW','Con boxing, sin inversor','Falta inversor para encender','Se entregó documentación, folio SI-000123','Pendiente de encender',dm(1,18)],
   ['Adrián de la Peña','Manzanillo','10 PS + INV. 5KW (HYXIPOWER)','Instalación completa','Lista para encender','Cita 25 nov 11:15, folio C009','Encendido',dm(1,5)],
   ['José Luis Bejar','Colima','8 PS + INV. 3.6KW (GROWATT)','Instalación completa','Lista para encender','Documentación entregada, folio SI-000456','Pendiente de encender',dm(0,3)],
   ['Héctor Eng','Manzanillo','6 PS + INV. 3.3KW (GROWATT)','Instalación completa','Falta cablear alimentación al centro de carga','Medidor bidireccional','Pendiente de encender',dm(0,6)],
   ['Bertha Alcaraz','Tecomán','8 PS + INV. 3.6KW (HYXIPOWER)','Instalación completa','Faltan baquetas negras en base medidora','Solicitada cita CFE Tecomán','Pendiente de trámite',dm(0,9)],
   ['Claudia Benavides','Manzanillo','6 PS + INV. 3.3KW (GROWATT)','Instalación completa','Falta un hilo de corriente alterna','','Pendiente de trámite',dm(0,11)],
   ['Raúl Campa','Manzanillo','8 PS + INV. 3.6KW','Instalación completa','','Cita 30 dic 11:45, folio C010','Pendiente de encender',dm(0,2)],
   ['Alma Mendívil','Melaque, Jal.','12 PS + INV. 6KW (GROWATT)','Instalación completa','','','Finalizado',dm(3,22)],
   ['Enrique Ordaz','Colima','4 PS + micro (GROWATT)','Instalación completa','','','Finalizado',dm(4,15)],
   ['Irma Plascencia R.','Colima','18 PS + INV. 10KW (GROWATT)','Instalación completa','Faltan 2 m de cable','Entrega 7 dic','Pendiente de trámite',dm(0,1)]];
  F.forEach(([cliente,ubic,proyecto,inst,pend,etapa,estatus,fi],i)=>D.cfe['f'+i]={cliente,ubic,proyecto,inst,pend,etapa,estatus,fechaInst:fi,fechaEnc:estatus==='Encendido'||estatus==='Finalizado'?ymd(new Date(parse(fi).getTime()+(25+i*3)*86400000)):'',suc:/Manzanillo|Melaque/.test(ubic)?'Manzanillo':'Colima',by:'u-antonio',at:t});
  return D;
}
function czItemsFor(prods,n,inv){
  const out=[];for(const[id,p]of Object.entries(prods)){let cant=0;if(id===inv)cant=n<=8?1:Math.ceil(n/16);else if(p.unidad==='panel')cant=n*(p.mult||1);else if(p.unidad==='kit')cant=Math.ceil(n/(p.mult||16));if(cant)out.push({id,nombre:p.nombre,precio:p.precio,cant})}
  return out;
}

const KEY='sicol-demo-v4';
let DB=store.get(KEY,null);if(!DB||!DB.prods){DB=sample();store.set(KEY,DB)}
let bc=null;try{bc=new BroadcastChannel(KEY)}catch{}
bc&&(bc.onmessage=()=>{DB=store.get(KEY,DB);renderAll()});
function persist(){if(!store.set(KEY,DB))toast('El almacenamiento del navegador está lleno. Borra algunas fotos.');bc?.postMessage(1);renderAll()}
const LABELS={equipos:{cliente:'Cliente',telefono:'Teléfono',equipo:'Equipo',descripcion:'Descripción',fechaInst:'Fecha de instalación',frecuencia:'Cada (meses)',proximo:'Próximo mantenimiento',avisado:'Último aviso'},citas:{equipo:'Equipo',detalle:'Detalle',fecha:'Fecha',hora:'Hora',tipo:'Tipo',folio:'Folio',estado:'Estado',cliente:'Cliente',telefono:'Teléfono',tecnicos:'Técnicos',domicilio:'Domicilio',servicio:'Servicio',costo:'Costo',anticipo:'Anticipo',finiquito:'Finiquito',notas:'Notas'},
  movs:{tipo:'Tipo',fecha:'Fecha',concepto:'Concepto',cliente:'Cliente',proveedor:'Proveedor',monto:'Monto',metodo:'Método de pago',finiquitado:'Finiquitado'},
  prods:{cat:'Categoría',nombre:'Nombre',precio:'Precio',unidad:'Unidad',mult:'Multiplicador'},
  stock:{prod:'Producto',tipo:'Tipo',cant:'Cantidad',fecha:'Fecha',persona:'Persona',notas:'Notas'},
  cfe:{cliente:'Cliente',ubic:'Ubicación',proyecto:'Proyecto',inst:'Instalación',fechaInst:'Fecha de instalación',pend:'Pendiente por hacer',etapa:'Etapa del trámite',estatus:'Estatus',fechaEnc:'Fecha de encendido'},
  cots:{cliente:'Cliente',total:'Total',estado:'Estado',vendedor:'Vendedor'}};
const MODN={citas:'agenda',movs:'finanzas',prods:'productos',stock:'stock',cfe:'cfe',cots:'cotizador',equipos:'mantenimiento'};
const show=(k,v)=>v===true?'Sí':v===false?'No':k==='vendedor'?nm(v):k==='prod'?(DB.prods[v]?.nombre||v):/^(costo|anticipo|finiquito|monto|precio|total)$/.test(k)&&v!==''?money(v):/^fecha/.test(k)&&v?fmtD(v):String(v??'');
function diff(col,a,b){const out=[];for(const[k,l]of Object.entries(LABELS[col]||{})){const x=a?.[k]??'',y=b[k]??'';if(String(x)!==String(y))out.push({campo:l,antes:x===''?'':show(k,x),despues:show(k,y)})}return out}
function put(col,id,data,label,accion){
  const prev=id?DB[col][id]:null;const now=Date.now();const rid=id||uid();
  const rec={...(prev||{}),...data,updatedBy:me,updatedAt:now};
  if(!prev){rec.createdBy=me;rec.createdAt=now;rec.by=rec.by||me;rec.at=rec.at||now;rec.suc=rec.suc||newSuc()}
  const cambios=prev?diff(col,prev,rec):[];
  if(prev)for(const[k,l]of[['ev','Evidencias previas'],['fotos','Fotos de la visita']]){const a=(prev[k]||[]).length,b=(rec[k]||[]).length;if(a!==b)cambios.push({campo:l,antes:a+' fotos',despues:b+' fotos'})}
  if(prev&&!cambios.length){return rid}
  DB[col][rid]=rec;
  DB.hist[uid()]={mod:MODN[col],ref:rid,label:label||'',by:me,at:now,accion:accion||(prev?'editar':'crear'),cambios};
  persist();return rid;
}
function del(col,id,label){delete DB[col][id];DB.hist[uid()]={mod:MODN[col],ref:id,label:label||'',by:me,at:Date.now(),accion:'borrar',cambios:[]};persist()}

/* ---------- navegación ---------- */
let tab='agenda';
function allowed(t){const x=TABS.find(a=>a[0]===t);return x&&(x[2]==='all'||x[2]==='tec'||isAdmin())}
function route(){let h=location.hash.slice(1);if(!allowed(h))h='agenda';tab=h;
  $('nav').innerHTML=TABS.filter(t=>allowed(t[0])).map(([k,l])=>`<a href="#${k}"${k===tab?' aria-current="page"':''}>${k==='finanzas'&&isTec()?'Mis gastos':l}</a>`).join('');
  for(const[k]of TABS)$('t-'+k).hidden=k!==tab;renderAll()}
addEventListener('hashchange',route);
function renderAll(){
  const R={agenda:rAgenda,finanzas:rFin,cotizador:rCz,ventas:rVen,stock:rStock,deudores:rDeu,cfe:rCfe,mant:rMant,productos:rProd};
  R[tab]?.();rHistBadge();
}
$('asUser').innerHTML=Object.entries(USERS).map(([k,u])=>`<option value="${k}"${k===me?' selected':''}>${esc(u.n)} · ${ROLN[u.r]}</option>`).join('');
$('asUser').onchange=()=>{me=$('asUser').value;store.set('sic-me',me);

setWho();route();toast('Ahora usas el sistema como '+USERS[me].n+' · '+ROLN[USERS[me].r]+({general:': ve todo, incluida la utilidad.',admin:': ve todo menos la utilidad.',operativo:': solo Agenda (7 días atrás a 14 adelante), Stock y sus gastos.'}[USERS[me].r]))};
function setWho(){$('who').textContent=USERS[me].n+' · '+ROLN[USERS[me].r];$('bHist').hidden=isTec()}
$('suc').innerHTML='<option value="">Todas las sucursales</option>'+SUCS.map(s=>`<option${s===suc?' selected':''}>${s}</option>`).join('');
$('suc').onchange=()=>{suc=$('suc').value;store.set('sic-suc',suc);renderAll()};
$('bReset').onclick=()=>{DB=sample();store.set('agp-seen2',{});seen={};histSeen=0;store.set('sic-hseen',0);persist();toast('Demo reiniciada')};

/* ---------- historial ---------- */
let histSeen=store.get('sic-hseen',0);
const MODL={agenda:'Agenda',finanzas:'Ingresos/egresos',productos:'Productos',stock:'Stock',cfe:'Trámites CFE',cotizador:'Cotizador',mantenimiento:'Mantenimiento'};
const hList=()=>Object.values(DB.hist).sort((a,b)=>b.at-a.at);
function li(x){const what={crear:'creó',borrar:'eliminó',mover:'movió',editar:'modificó',vender:'registró la venta de',servicio:'registró servicio de',avisar:'mandó aviso a',perder:'marcó como perdida'}[x.accion]||'modificó';
  return `<li class="${x.by!==me&&x.at>histSeen?'new':''}"><b>${esc(nm(x.by))}</b> ${what} <b>${esc(x.label)}</b> <span class="pill">${esc(MODL[x.mod]||x.mod)}</span><div class="m">${esc(ago(x.at))}</div>
  ${x.cambios?.length?`<ul class="ch">${x.cambios.map(c=>`<li>${esc(c.campo)}: ${c.antes?`<s>${esc(c.antes)}</s> → `:''}<ins>${esc(c.despues===''?'(vacío)':c.despues)}</ins></li>`).join('')}</ul>`:''}</li>`}
function rHistBadge(){const n=hList().filter(x=>x.by!==me&&x.at>histSeen&&(isAdmin()||['agenda','stock','cfe','mantenimiento'].includes(x.mod))).length;$('nHist').hidden=!n;$('nHist').textContent=n}
$('bHist').onclick=()=>{$('hList').innerHTML=hList().filter(x=>isAdmin()||['agenda','stock','cfe','mantenimiento'].includes(x.mod)).slice(0,300).map(li).join('')||'<li>Sin cambios.</li>';$('hdlg').showModal();histSeen=Date.now();store.set('sic-hseen',histSeen);rHistBadge()};
$('hX').onclick=()=>$('hdlg').close();

/* ---------- formulario genérico ---------- */
let gSave=null,gDelete=null;
function openForm(title,fields,data,onSave,onDelete){
  $('gTitle').textContent=title;
  $('gBody').innerHTML=fields.map(f=>{const v=data[f.k]??f.d??'';const w=f.w?' w':'';
    if(f.t==='select')return`<label class="${w}">${f.l}<select id="g_${f.k}">${f.o.map(o=>{const[val,lab]=Array.isArray(o)?o:[o,o];return`<option value="${esc(val)}"${String(val)===String(v)?' selected':''}>${esc(lab)}</option>`}).join('')}</select></label>`;
    if(f.t==='check')return`<label class="ck${w}"><input type="checkbox" id="g_${f.k}"${v?' checked':''}> ${f.l}</label>`;
    if(f.t==='area')return`<label class="w">${f.l}<textarea id="g_${f.k}" rows="2">${esc(v)}</textarea></label>`;
    if(f.t==='html')return`<div class="w">${f.h}</div>`;
    return`<label class="${w}">${f.l}<input id="g_${f.k}" type="${f.t||'text'}" value="${esc(v)}"${f.t==='number'?' inputmode="decimal" min="0" step="any"':''}${f.list?` list="${f.list}"`:''}${f.req?' required':''}></label>`}).join('');
  gSave=()=>{const o={};for(const f of fields){if(f.t==='html')continue;const e=$('g_'+f.k);let v=f.t==='check'?e.checked:e.value.trim();if(f.t==='number')v=v===''?'':Number(v);o[f.k]=v}return onSave(o)};
  gDelete=onDelete;$('gDel').hidden=!onDelete;$('gdlg').showModal();
}
$('gfrm').addEventListener('submit',e=>{e.preventDefault();if(gSave&&gSave()!==false)$('gdlg').close()});
$('gX').onclick=$('gCancel').onclick=()=>$('gdlg').close();
$('gDel').onclick=()=>{if($('gDel').dataset.s!=='1'){$('gDel').dataset.s='1';$('gDel').textContent='Toca otra vez para confirmar';setTimeout(()=>{$('gDel').dataset.s='';$('gDel').textContent='Eliminar'},4000);return}$('gDel').dataset.s='';$('gDel').textContent='Eliminar';gDelete?.();$('gdlg').close()};

/* ---------- fotos ---------- */
function shrink(file,max=720){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.62))};im.onerror=rej;im.src=r.result};r.onerror=rej;r.readAsDataURL(file)})}

/* ===================== AGENDA ===================== */
let week=monday(new Date()),editing=null,draftEv=[],draftVf=[],curRef='';
let view=store.get('agp-view',innerWidth<700?'list':'week');
let seen=store.get('agp-seen2',{});
const splitT=s=>String(s||'').split(/\s*(?:\/|,|\sy\s)\s*/i).map(x=>x.trim()).filter(Boolean);
const citas=()=>Object.entries(DB.citas).map(([id,c])=>({...c,id})).filter(sucOk).filter(c=>!isTec()||(c.fecha>=ymd(new Date(Date.now()-7*864e5))&&c.fecha<=ymd(new Date(Date.now()+14*864e5))));
const isFresh=c=>c.updatedBy&&c.updatedBy!==me&&c.updatedAt>(seen[c.id]||0);
function techs(){const m=new Map();for(const c of Object.values(DB.citas))for(const t of splitT(c.tecnicos)){const k=t.toLowerCase();if(!m.has(k))m.set(k,t)}return[...m.values()].sort()}
function card(c){const cls='e-'+(c.estado||'Pendiente').toLowerCase().replace(/ /g,'-');
  return`<div class="card ${cls}${isFresh(c)?' fresh':''}" tabindex="0" draggable="true" data-id="${esc(c.id)}">
  <h4><span class="t">${esc(c.hora)}</span> ${esc(c.cliente||'Sin nombre')}</h4>
  <p>${c.tipo&&c.tipo!=='Instalación'?`<span class="pill p-blue">${esc(c.tipo)}</span> `:''}${esc(c.servicio||'')}</p>
  ${c.tecnicos?`<p>Técnicos: ${esc(c.tecnicos)}</p>`:''}
  <p>${c.estado&&c.estado!=='Pendiente'?esc(c.estado)+' · ':''}${c.costo&&isAdmin()?money(c.costo):''}${(c.ev?.length||0)+(c.fotos?.length||0)?' · 📷 '+((c.ev?.length||0)+(c.fotos?.length||0)):''}${!suc?' · '+esc(c.suc||'Colima'):''}</p>
  ${c.updatedBy==='excel'?'<div class="by">Desarrollador Antonio M</div>':c.updatedBy?`<div class="by">Modificó: ${esc(nm(c.updatedBy))}, ${esc(ago(c.updatedAt))}</div>`:''}</div>`}
function rAgenda(){
  const days=[...Array(6)].map((_,i)=>{const d=new Date(week);d.setDate(d.getDate()+i);return d});const end=days[5];
  $('wk').textContent='Semana del '+days[0].getDate()+' '+MES[days[0].getMonth()]+' al '+end.getDate()+' '+MES[end.getMonth()];
  const q=$('q').value.trim().toLowerCase(),tec=$('fTec').value.toLowerCase();
  const all=citas(),inWeek=all.filter(c=>days.some(d=>ymd(d)===c.fecha));
  const list=view==='list';$('gwrap').hidden=list;$('lst').hidden=!list;$('vWeek').setAttribute('aria-pressed',!list);$('vList').setAttribute('aria-pressed',list);
  if(list){$('lst').innerHTML=days.map(d=>{const f=ymd(d);const cs=inWeek.filter(c=>c.fecha===f).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
    return`<section><h3 class="${f===TODAY?'today':''}">${DIAS[d.getDay()]}<small>${d.getDate()} ${MES[d.getMonth()]}</small><button type="button" class="add" data-f="${f}" data-h="9">+ Cita</button></h3><div class="cs">${cs.map(card).join('')||'<div class="note" style="margin:0">Sin citas</div>'}</div></section>`}).join('')}
  else{let h='<div class="dh"></div>'+days.map(d=>`<div class="dh${ymd(d)===TODAY?' today':''}">${DIAS[d.getDay()]}<small>${d.getDate()} ${MES[d.getMonth()]}</small></div>`).join('');
    for(const hr of HORAS){h+=`<div class="hr">${String(hr).padStart(2,'0')}:00</div>`;
      for(const d of days){const f=ymd(d);const ls=inWeek.filter(c=>c.fecha===f&&Math.min(18,Math.max(8,parseInt(c.hora)||8))===hr).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));
        if(hr===LUNCH&&!ls.length){h+='<div class="slot lunch">Hora de comida del personal operativo</div>';continue}
        h+=`<div class="slot${hr===LUNCH?' lunch':''}" data-f="${f}" data-h="${hr}">${ls.map(card).join('')}<button type="button" class="add" data-f="${f}" data-h="${hr}" aria-label="Nueva cita">+</button></div>`}}
    $('grid').innerHTML=h}
  const ts=techs(),cur=$('fTec').value;
  $('fTec').innerHTML='<option value="">Todos los técnicos</option>'+ts.map(t=>`<option${t===cur?' selected':''}>${esc(t)}</option>`).join('');
  $('dl_tec').innerHTML=[...new Set(Object.values(DB.citas).map(c=>c.tecnicos).filter(Boolean))].map(t=>`<option value="${esc(t)}">`).join('');
  $('dl_serv').innerHTML=[...new Set(Object.values(DB.citas).map(c=>c.servicio).filter(Boolean))].map(t=>`<option value="${esc(t)}">`).join('');
  if(q||tec)for(const el of document.querySelectorAll('#t-agenda .card')){const c=DB.citas[el.dataset.id];const txt=Object.values(LABELS.citas).length&&Object.keys(LABELS.citas).map(k=>c[k]).join(' ').toLowerCase();el.classList.toggle('hide',!txt.includes(q)||(tec&&!splitT(c.tecnicos).map(x=>x.toLowerCase()).includes(tec)))}
  const act=inWeek.filter(c=>c.estado!=='Cancelado');
  $('stats').innerHTML=`<span><b>${act.length}</b> citas esta semana</span><span><b>${act.filter(c=>c.tipo==='Levantamiento').length}</b> levantamientos</span><span><b>${act.filter(c=>c.estado==='Terminado').length}</b> terminadas</span>`+(isAdmin()?`<span><b>${money(act.reduce((s,c)=>s+(+c.costo||0),0))}</b> en proyectos</span>`:'');
  if(isTec())$('stats').insertAdjacentHTML('beforeend','<span class="note" style="margin:0">Ves las citas de 7 días atrás a 14 días adelante.</span>');
}
function nextFolio(){let n=0;for(const c of Object.values(DB.citas)){const m=String(c.folio||'').match(/(\d+)\s*$/);if(m)n=Math.max(n,+m[1])}return'F-'+String(n+1).padStart(4,'0')}
const CF=['equipo','detalle','fecha','hora','tipo','estado','folio','tecnicos','cliente','telefono','domicilio','servicio','costo','anticipo','finiquito','notas'];
function openCita(id,preset){
  const c=id?DB.citas[id]:{fecha:preset?.f||TODAY,hora:String(preset?.h??9).padStart(2,'0')+':00',estado:'Pendiente',tipo:'Instalación',...(preset?.data||{})};if(!c)return;curRef=c.equipoRef||'';
  editing=id||null;draftEv=[...(c.ev||[])];draftVf=[...(c.fotos||[])];
  if(id){seen[id]=Date.now();store.set('agp-seen2',seen)}
  $('dTitle').textContent=id?(c.cliente||'Cita'):'Nueva cita';
  for(const k of CF)$('f_'+k).value=c[k]??'';
  if(!$('f_tipo').value)$('f_tipo').value='Instalación';if(!$('f_estado').value)$('f_estado').value='Pendiente';
  for(const k of['costo','anticipo','finiquito'])$('f_'+k).closest('label').hidden=!isAdmin();
  $('bSaldo').closest('.mrow').hidden=!isAdmin();
  $('dDel').hidden=!id;$('dDone').hidden=c.estado==='Terminado';
  calc();links();drawEv();drawVf();tipoUI();
  const hs=hList().filter(x=>x.mod==='agenda'&&x.ref===id);
  $('dHist').innerHTML=id?`<h3 class="sub">Historial de esta cita</h3><ul class="log">${hs.map(li).join('')||'<li class="m">Sin cambios.</li>'}</ul>`:'';
  $('dlg').showModal();rAgenda();
}
function figs(arr,kind){return arr.map((e,i)=>`<figure><img src="${esc(e.src)}" alt="${esc(e.t)}"><figcaption><b>${esc(e.t)}</b> · ${esc(nm(e.by))}, ${esc(ago(e.at||Date.now()))}<textarea rows="2" data-cap="${kind}:${i}" placeholder="Describe la foto: condiciones, qué se ve, qué falta…" aria-label="Comentario de la foto">${esc(e.nota||'')}</textarea></figcaption>${e.by===me||isAdmin()?`<button type="button" data-rmf="${kind}:${i}">Quitar</button>`:''}</figure>`).join('')}
function drawEv(){$('evG').innerHTML=figs(draftEv,'ev')||'<p class="note" style="margin:0">Aún no hay fotos.</p>'}
function drawVf(){$('vfG').innerHTML=figs(draftVf,'vf')||'<p class="note" style="margin:0">Aún no hay fotos de la visita.</p>'}
function savePhotos(silent){if(!editing)return;const c=DB.citas[editing];if(!c)return;
  if(silent){c.ev=draftEv.map(x=>({...x}));c.fotos=draftVf.map(x=>({...x}));c.updatedBy=me;c.updatedAt=Date.now();persist()}
  else put('citas',editing,{ev:draftEv.map(x=>({...x})),fotos:draftVf.map(x=>({...x}))},c.cliente)}
async function addPhotos(files,arr,tipo){for(const f of files){try{arr.push({t:tipo,nota:'',src:await shrink(f),at:Date.now(),by:me})}catch{toast('No se pudo leer una foto')}}}
$('vfFile').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';await addPhotos(fs,draftVf,$('vfTipo').value);drawVf();savePhotos();toast(editing?'Fotos guardadas. Escribe abajo de cada una qué se ve.':'Fotos agregadas. Se guardan al crear la cita.')});
$('evFile').addEventListener('change',async e=>{const fs=[...e.target.files];e.target.value='';await addPhotos(fs,draftEv,$('evTipo').value);drawEv();savePhotos();if(editing)toast('Fotos guardadas')});
for(const g of['evG','vfG']){
  $(g).addEventListener('click',e=>{const b=e.target.closest('[data-rmf]');if(!b)return;const[k,i]=b.dataset.rmf.split(':');(k==='ev'?draftEv:draftVf).splice(+i,1);k==='ev'?drawEv():drawVf();savePhotos()});
  $(g).addEventListener('input',e=>{const t=e.target.closest('[data-cap]');if(!t)return;const[k,i]=t.dataset.cap.split(':');(k==='ev'?draftEv:draftVf)[+i].nota=t.value});
  $(g).addEventListener('change',e=>{const t=e.target.closest('[data-cap]');if(!t)return;savePhotos(true);if(editing){t.insertAdjacentHTML('afterend','<span class="saved">Comentario guardado</span>');setTimeout(()=>t.nextElementSibling?.classList.contains('saved')&&t.nextElementSibling.remove(),2000)}});
}
function tipoUI(){const t=$('f_tipo').value;const show=t==='Revisión'||t==='Garantía';$('lDetalle').hidden=!show;$('lDetT').textContent=t==='Garantía'?'Detalle de la garantía (qué falla, qué cubre, equipo y fecha de compra)':'Detalle de la revisión (qué se va a revisar o qué reporta el cliente)';
  const eq=$('f_equipo').value||detectEq($('f_servicio').value);$('eqNote').textContent=t==='Instalación'?'Al terminarla entra a la bitácora como '+eq+', con mantenimiento cada '+(EQF[eq]||12)+' meses.':curRef?'Ligada a la bitácora de mantenimiento.':''}
$('f_tipo').addEventListener('change',tipoUI);$('f_equipo').addEventListener('change',tipoUI);$('f_servicio').addEventListener('input',tipoUI);
function calc(){const v=k=>+$('f_'+k).value||0,s=v('costo')-v('anticipo')-v('finiquito');$('money').innerHTML=`Pagado: <b>${money(v('anticipo')+v('finiquito'))}</b> de ${money(v('costo'))} · Saldo: <b style="color:${s>0?'var(--hot)':'var(--ok)'}">${money(s)}</b>`}
function links(){
  const tel=$('f_telefono').value.replace(/\D/g,''),dom=$('f_domicilio').value.trim();let h='';
  if(tel.length>=10){const wa=tel.length===10?'52'+tel:tel;const msg=encodeURIComponent('Hola '+($('f_cliente').value.trim().split(' ')[0]||'')+', le confirmamos su cita de '+($('f_servicio').value.trim()||'servicio')+' el '+fmtD($('f_fecha').value)+' a las '+$('f_hora').value+'.');h+=`<a class="wa" href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener">Confirmar por WhatsApp</a>`}
  if(dom)h+=`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dom)}" target="_blank" rel="noopener">Ver en Google Maps</a>`;
  $('links').innerHTML=h;$('links').hidden=!h;
  const f=$('f_fecha').value,hr=parseInt($('f_hora').value);const other=Object.entries(DB.citas).filter(([i,c])=>i!==editing&&c.fecha===f&&parseInt(c.hora)===hr&&c.estado!=='Cancelado').map(([,c])=>c);
  let w=other.length?'Ojo: a esa hora ya hay '+other.map(c=>c.cliente+(c.tecnicos?' ('+c.tecnicos+')':'')).join(', ')+'.':'';if(hr===LUNCH)w+=' Es la hora de comida del personal operativo.';$('warn').hidden=!w;$('warn').textContent=w.trim();
}
for(const k of['costo','anticipo','finiquito'])$('f_'+k).addEventListener('input',calc);
for(const k of['telefono','domicilio','fecha','hora','cliente','servicio'])$('f_'+k).addEventListener('input',links);
$('bSaldo').onclick=()=>{const v=k=>+$('f_'+k).value||0;if(!v('costo')){toast('Primero escribe el costo');return}$('f_finiquito').value=Math.max(0,v('costo')-v('anticipo'));calc()};
$('frm').addEventListener('submit',e=>{e.preventDefault();
  const d={};for(const k of CF){let v=$('f_'+k).value.trim();if(['costo','anticipo','finiquito'].includes(k))v=v===''?'':Number(v);d[k]=v}
  if(!d.cliente||!d.fecha||!d.hora){toast('Falta fecha, hora o cliente');return}
  if(e.submitter?.id==='dDone')d.estado='Terminado';if(!editing&&!d.folio)d.folio=nextFolio();d.ev=draftEv;d.fotos=draftVf;if(curRef)d.equipoRef=curRef;
  const was=editing?DB.citas[editing]?.estado:'';const id=put('citas',editing,d,d.cliente);
  if(d.estado==='Terminado'&&was!=='Terminado'){if(d.tipo==='Instalación')eqFromCita(id);else if(d.equipoRef)servDone(d.equipoRef,d.fecha,d.tipo,d.detalle||d.notas||d.servicio)}seen[id]=Date.now();store.set('agp-seen2',seen);$('dlg').close();toast(editing?'Cambios guardados':'Cita creada')});
$('dX').onclick=$('dCancel').onclick=()=>$('dlg').close();
$('dDel').onclick=()=>{if($('dDel').dataset.s!=='1'){$('dDel').dataset.s='1';$('dDel').textContent='Toca otra vez';setTimeout(()=>{$('dDel').dataset.s='';$('dDel').textContent='Eliminar'},4000);return}$('dDel').dataset.s='';$('dDel').textContent='Eliminar';const c=DB.citas[editing];del('citas',editing,c?.cliente);$('dlg').close();toast('Cita eliminada')};
$('dOrden').onclick=()=>{const g=k=>$('f_'+k).value;
  sheet('Orden de ejecución',`<div class="top"><div><div class="co"><img src="logo.png" alt="SICOL"></div><b>SERVICIOS INTEGRALES DE COLIMA</b><br>Orden de ejecución ${esc(g('folio')||'(sin folio)')}</div><div style="text-align:right">Emitida: ${esc(fmtD(TODAY))}<br>Por: ${esc(USERS[me].n)}</div></div>
  <table><tr><th>Cliente</th><td>${esc(g('cliente'))}</td><th>Teléfono</th><td>${esc(g('telefono'))}</td></tr><tr><th>Domicilio</th><td colspan="3">${esc(g('domicilio'))}</td></tr>
  <tr><th>Fecha</th><td>${esc(fmtD(g('fecha')))} ${esc(g('hora'))}</td><th>Técnicos</th><td>${esc(g('tecnicos'))}</td></tr><tr><th>Trabajo</th><td colspan="3">${esc(g('tipo'))}: ${esc(g('servicio'))}</td></tr><tr><th>Notas / material</th><td colspan="3">${esc(g('notas'))}</td></tr></table>
  <h3 style="margin-top:14px;font-size:14px">Evidencias del levantamiento</h3>${draftEv.length?`<div class="ph">${draftEv.map(e=>`<figure style="margin:0"><img src="${esc(e.src)}" alt=""><figcaption style="font-size:11px">${esc(e.t)}</figcaption></figure>`).join('')}</div>`:'<p>Sin fotos.</p>'}
  <div class="firma"><div>Responsable de la cuadrilla</div><div>Cliente (conformidad)</div></div>`)};
$('bNew').onclick=()=>openCita(null,{f:TODAY});
$('bPrev').onclick=()=>{week.setDate(week.getDate()-7);rAgenda()};$('bNext').onclick=()=>{week.setDate(week.getDate()+7);rAgenda()};$('bToday').onclick=()=>{week=monday(new Date());rAgenda()};
$('q').addEventListener('input',rAgenda);$('fTec').addEventListener('change',rAgenda);
$('vWeek').onclick=()=>{view='week';store.set('agp-view',view);rAgenda()};$('vList').onclick=()=>{view='list';store.set('agp-view',view);rAgenda()};
$('t-agenda').addEventListener('click',e=>{const a=e.target.closest('.add');if(a){openCita(null,{f:a.dataset.f,h:+a.dataset.h});return}const c=e.target.closest('.card');if(c)openCita(c.dataset.id)});
$('t-agenda').addEventListener('keydown',e=>{const c=e.target.closest('.card');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openCita(c.dataset.id)}});
let drag=null;
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.card');if(c){drag=c.dataset.id;e.dataTransfer.setData('text/plain',drag)}});
document.addEventListener('dragover',e=>{const s=e.target.closest?.('.slot[data-f]');if(s&&drag){e.preventDefault();document.querySelectorAll('.over').forEach(x=>x!==s&&x.classList.remove('over'));s.classList.add('over')}});
document.addEventListener('drop',e=>{const s=e.target.closest?.('.slot[data-f]');if(!s||!drag)return;e.preventDefault();const id=drag;drag=null;const c=DB.citas[id];if(!c)return;
  const h=+s.dataset.h,hora=parseInt(c.hora)===h?c.hora:String(h).padStart(2,'0')+':'+((c.hora||'').split(':')[1]||'00');if(c.fecha===s.dataset.f&&hora===c.hora){rAgenda();return}
  put('citas',id,{fecha:s.dataset.f,hora},c.cliente,'mover');seen[id]=Date.now();store.set('agp-seen2',seen);toast('Cita movida a '+fmtD(s.dataset.f)+' '+hora)});
document.addEventListener('dragend',()=>{drag=null;document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'))});

/* ===================== FINANZAS ===================== */
const METS=['Efectivo','Transferencia','Tarjeta'];
let fFil='todos';$('fMes').value=ym(new Date());
const movs=()=>Object.entries(DB.movs).map(([id,m])=>({...m,id})).filter(sucOk).filter(m=>!isTec()||m.createdBy===me);
function monthsBack(n){const out=[];const d=new Date();d.setDate(1);for(let i=n-1;i>=0;i--){const x=new Date(d);x.setMonth(x.getMonth()-i);out.push(ym(x))}return out}
function rFin(){
  const mes=$('fMes').value||ym(new Date());const all=movs(),ms=all.filter(m=>m.fecha.slice(0,7)===mes);
  const ing=ms.filter(m=>m.tipo==='ingreso').reduce((s,m)=>s+m.monto,0),egr=ms.filter(m=>m.tipo==='egreso').reduce((s,m)=>s+m.monto,0),ut=ing-egr;
  const pend=ms.filter(m=>m.tipo==='ingreso'&&!m.finiquitado).length;
  $('fK').innerHTML=`<div class="kpi g"><span>Ingresos de ${MESL[+mes.slice(5)-1]}</span><b>${money(ing)}</b></div><div class="kpi r"><span>Egresos</span><b>${money(egr)}</b></div>${isGen()?`<div class="kpi ${ut>=0?'g':'r'}"><span>Utilidad (ingresos − egresos)</span><b>${money(ut)}</b></div>`:''}<div class="kpi"><span>Ingresos sin finiquitar</span><b>${pend}</b></div>`;
  $('fChart').closest('.panel').hidden=!isGen();$('fMet').closest('.panel').hidden=!isGen();$('fK').hidden=!isGen();$('fChart').closest('.cols').hidden=!isGen();$('bIng').hidden=isTec();$('fChips').hidden=isTec();
  document.querySelector('#t-finanzas h2').textContent=isTec()?'Mis gastos':'Ingresos y egresos';$('bEgr').textContent=isTec()?'+ Cargar gasto con ticket':'+ Egreso';
  const mm=monthsBack(6),vals=mm.map(k=>{const x=all.filter(m=>m.fecha.slice(0,7)===k);return[x.filter(m=>m.tipo==='ingreso').reduce((s,m)=>s+m.monto,0),x.filter(m=>m.tipo==='egreso').reduce((s,m)=>s+m.monto,0)]});
  const mx=Math.max(1,...vals.flat());
  $('fChart').innerHTML=mm.map((k,i)=>{const[a,b]=vals[i];return`<div><b style="color:${a-b>=0?'var(--ok)':'var(--hot)'}">${money(Math.round((a-b)/1000))}k</b><div class="bars"><i style="height:${a/mx*100}%" title="Ingresos ${money(a)}"></i><i class="eg" style="height:${b/mx*100}%" title="Egresos ${money(b)}"></i></div>${MES[+k.slice(5)-1]}</div>`}).join('');
  const byM=t=>METS.map(m=>[m,ms.filter(x=>x.tipo===t&&x.metodo===m).reduce((s,x)=>s+x.monto,0)]);const mx2=Math.max(1,...byM('ingreso').map(x=>x[1]),...byM('egreso').map(x=>x[1]));
  $('fMet').innerHTML='<p class="note" style="margin:0 0 4px">Ingresos</p>'+byM('ingreso').map(([m,v])=>`<div class="hbar"><span>${m}</span><i style="width:${v/mx2*100}%"></i><b>${money(v)}</b></div>`).join('')+'<p class="note" style="margin:10px 0 4px">Egresos</p>'+byM('egreso').map(([m,v])=>`<div class="hbar"><span>${m}</span><i class="eg" style="width:${v/mx2*100}%"></i><b>${money(v)}</b></div>`).join('')+'<p class="note">Lo que debe haber en caja: <b>'+money(byM('ingreso')[0][1]-byM('egreso')[0][1])+'</b> en efectivo.</p>';
  const F=[['todos','Todos'],['ingreso','Ingresos'],['egreso','Egresos'],['pend','Sin finiquitar'],...METS.map(m=>[m,m])];
  $('fChips').innerHTML=F.map(([k,l])=>`<button type="button" data-ff="${k}" aria-pressed="${fFil===k}">${l}</button>`).join('');
  const rows=ms.filter(m=>fFil==='todos'||m.tipo===fFil||(fFil==='pend'&&m.tipo==='ingreso'&&!m.finiquitado)||m.metodo===fFil).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('fTab').innerHTML='<thead><tr><th>Fecha</th><th>Tipo</th><th>Cliente / proveedor</th><th>Concepto</th><th>Método</th><th>Estado</th><th class="n">Monto</th></tr></thead><tbody>'+(rows.map(m=>`<tr class="click" data-mv="${esc(m.id)}"><td>${fmtS(m.fecha)}</td><td><span class="pill ${m.tipo==='ingreso'?'p-ok':'p-red'}">${m.tipo==='ingreso'?'Ingreso':'Egreso'}</span></td><td>${esc(m.cliente||m.proveedor||'')}</td><td>${esc(m.concepto)}</td><td>${esc(m.metodo)}</td><td>${m.tipo==='ingreso'?(m.finiquitado?'<span class="pill p-ok">Finiquitado</span>':'<span class="pill p-amb">Pendiente</span>'):(m.ev?.length?'<span class="pill p-blue">Con factura</span>':'<span class="pill">Sin evidencia</span>')}</td><td class="n" style="color:${m.tipo==='ingreso'?'var(--ok)':'var(--hot)'}">${m.tipo==='egreso'?'−':''}${money(m.monto)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Sin movimientos este mes.</td></tr>')+'</tbody>';
}
$('fMes').addEventListener('change',rFin);
$('fChips').addEventListener('click',e=>{const b=e.target.closest('[data-ff]');if(b){fFil=b.dataset.ff;rFin()}});
let movEv=[];
function openMov(id,tipo,pre){const m=id?DB.movs[id]:{tipo,fecha:TODAY,metodo:'Efectivo',finiquitado:false,...(pre||{})};tipo=m.tipo;movEv=[...(m.ev||[])];
  const fs=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'metodo',l:'Método de pago',t:'select',o:METS},
    tipo==='ingreso'?{k:'cliente',l:'Cliente',w:1,list:'dl_cli',req:1}:{k:'proveedor',l:'Proveedor',w:1,req:1},
    {k:'concepto',l:'Concepto',w:1},{k:'monto',l:'Monto ($)',t:'number',req:1}];
  if(tipo==='ingreso')fs.push({k:'finiquitado',l:'Finiquitado (ya pagó todo)',t:'check'});
  if(tipo==='egreso')fs.push({k:'_ev',t:'html',h:`<div class="ev"><h3>Evidencia de la factura</h3><div class="upl"><label class="btn">Subir foto de la factura<input type="file" id="mvFile" accept="image/*" multiple></label></div><div class="evg" id="mvG"></div></div>`});
  fs.push({k:'_cli',t:'html',h:`<datalist id="dl_cli">${[...new Set(Object.values(DB.cots).map(q=>q.cliente))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`});
  openForm((id?'Editar ':isTec()?'Cargar gasto':'Nuevo ')+(isTec()&&!id?'':tipo),fs,m,o=>{if(!o.monto){toast('Escribe el monto');return false}
    if(!id&&isTec()&&tipo==='egreso'&&!movEv.length){toast('Sube la foto del ticket para poder guardar el gasto');return false}o.tipo=tipo;if(m.ref)o.ref=m.ref;if(tipo==='egreso')o.ev=movEv;put('movs',id,o,(o.cliente||o.proveedor)+' '+money(o.monto));toast('Guardado')},id?()=>del('movs',id,(m.cliente||m.proveedor)+' '+money(m.monto)):null);
  if(tipo==='egreso'){const draw=()=>$('mvG').innerHTML=movEv.map((e,i)=>`<figure><img src="${esc(e.src)}" alt="Factura"><button type="button" data-rm="${i}">Quitar</button></figure>`).join('');draw();
    $('mvFile').onchange=async e=>{for(const f of[...e.target.files])movEv.push({t:'Factura',src:await shrink(f,900)});e.target.value='';draw()};
    $('mvG').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){movEv.splice(+b.dataset.rm,1);draw()}}}
}
$('bIng').onclick=()=>openMov(null,'ingreso');$('bEgr').onclick=()=>openMov(null,'egreso');
$('fTab').addEventListener('click',e=>{const r=e.target.closest('[data-mv]');if(r)openMov(r.dataset.mv)});

/* ===================== COTIZADOR ===================== */
const CATS=['Inversores','Paneles','Estructura','Material eléctrico','Mano de obra','Adicionales'];
let czCat='Inversores',cz=null;
function newCz(){cz={id:null,qty:{},price:{},extra:[]};$('czGen').checked=false;for(const k of['czNom','czTel','czDir','czN'])$(k).value='';$('czVen').value=me;$('czInfo').textContent=''}
const prods=()=>Object.entries(DB.prods).map(([id,p])=>({...p,id}));
const czProds=()=>[...prods(),...(cz?.extra||[]).map(x=>({...x,unidad:'pieza',extra:true}))];
const czFind=id=>czProds().find(p=>p.id===id);
const pr=p=>cz.price[p.id]!=null?cz.price[p.id]:p.precio;
function autoQty(p,n){if(p.unidad==='panel')return n*(p.mult||1);if(p.unidad==='kit')return n?Math.ceil(n/(p.mult||16)):0;return null}
function czLines(){const n=+$('czN').value||0;return czProds().map(p=>{const a=autoQty(p,n);const q=cz.qty[p.id]!=null?cz.qty[p.id]:(a??0);return{id:p.id,cat:p.cat,nombre:p.nombre,precio:pr(p),cant:+q||0}}).filter(x=>x.cant>0)}
function czTabs(){$('czTabs').innerHTML=CATS.map(c=>{const n=czLines().filter(l=>l.cat===c).length;return`<button type="button" data-cat="${c}" aria-pressed="${c===czCat}">${c}${n?` (${n})`:''}</button>`}).join('')}
function rCz(){
  if(!cz)newCz();
  $('czVen').innerHTML=Object.entries(USERS).filter(([,u])=>u.r!=='operativo').map(([k,u])=>`<option value="${k}">${esc(u.n)}</option>`).join('');$('czVen').value=cz.ven||me;
  document.querySelectorAll('.czd').forEach(x=>x.hidden=$('czGen').checked);
  czTabs();
  const n=+$('czN').value||0;
  $('czItems').innerHTML=czProds().filter(p=>p.cat===czCat).map(p=>{const a=autoQty(p,n);const q=cz.qty[p.id]!=null?cz.qty[p.id]:(a??'');const changed=cz.price[p.id]!=null&&cz.price[p.id]!==p.precio;
    return`<div class="it"><div>${esc(p.nombre)}<small>${money2(pr(p))} ${p.unidad==='panel'?'por panel':p.unidad==='kit'?'por kit de '+(p.mult||16)+' paneles':'por pieza'}${changed?` <span class="pill p-amb">precio cambiado (lista ${money2(p.precio)})</span>`:''}${p.extra?' <span class="pill p-blue">agregado</span>':''}</small>
    <span class="row-act"><button type="button" class="sm" data-pz="${esc(p.id)}">Cambiar precio</button>${p.extra?` <button type="button" class="sm danger" data-rmx="${esc(p.id)}">Quitar</button>`:''}</span></div>
    <div><input type="number" min="0" inputmode="numeric" data-q="${esc(p.id)}" value="${esc(q)}" aria-label="Cantidad">${a!=null&&cz.qty[p.id]==null&&n?'<div class="auto">automático</div>':''}</div><div class="n">${money2((+q||0)*pr(p))}</div></div>`}).join('')+`<div style="padding:12px 0"><button type="button" class="pri" id="czAdd">+ Agregar otro concepto</button></div>`;
  czSum();
}
function czSum(){const ls=czLines(),t=ls.reduce((s,l)=>s+l.precio*l.cant,0);
  $('czSum').innerHTML=(ls.map(l=>`<div class="hbar" style="grid-template-columns:1fr auto"><span style="font-size:13px">${l.cant} × ${esc(l.nombre.slice(0,48))}${l.nombre.length>48?'…':''}</span><b>${money2(l.precio*l.cant)}</b></div>`).join('')||'<p class="note">Agrega cantidades en las pestañas.</p>')+`<div class="kpi" style="margin-top:10px"><span>Total</span><b>${money2(t)}</b></div>`;
  const tel=$('czTel').value.replace(/\D/g,'');$('czWa').innerHTML=tel.length>=10&&!$('czGen').checked?`<a class="wa" style="display:inline-flex;align-items:center;min-height:44px;padding:0 12px;border-radius:8px;background:#1f9d55;color:#fff;font-weight:600;text-decoration:none" href="https://wa.me/${tel.length===10?'52'+tel:tel}?text=${encodeURIComponent('Hola, le comparto su cotización de paneles solares por '+money2(t)+'. Vigencia 15 días hábiles.')}" target="_blank" rel="noopener">Enviar por WhatsApp</a>`:'';
  return t}
$('czTabs').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b){czCat=b.dataset.cat;rCz()}});
$('czItems').addEventListener('input',e=>{const i=e.target.closest('[data-q]');if(!i)return;cz.qty[i.dataset.q]=i.value===''?null:+i.value;if(i.value==='')delete cz.qty[i.dataset.q];const row=i.closest('.it');const p=czFind(i.dataset.q);row.querySelector('.n').textContent=money2((+i.value||0)*pr(p));row.querySelector('.auto')?.remove();czSum();czTabs()});
$('czItems').addEventListener('click',e=>{
  const pz=e.target.closest('[data-pz]'),rm=e.target.closest('[data-rmx]');
  if(rm){cz.extra=cz.extra.filter(x=>x.id!==rm.dataset.rmx);delete cz.qty[rm.dataset.rmx];rCz();return}
  if(pz){const p=czFind(pz.dataset.pz);
    openForm('Cambiar precio',[{k:'_i',t:'html',h:`<p style="margin:0">${esc(p.nombre)}</p><p class="note">Precio de lista: <b>${money2(p.precio)}</b>. El cambio solo aplica a esta cotización.${isAdmin()&&!p.extra?' Para cambiarlo siempre, marca la casilla.':''}</p>`},{k:'precio',l:'Precio para esta cotización ($)',t:'number',req:1},...(isAdmin()&&!p.extra?[{k:'base',l:'Cambiar también el precio de lista en la base de productos',t:'check',w:1}]:[])],{precio:pr(p)},
      o=>{if(o.precio===''||o.precio<0){toast('Precio inválido');return false}
        if(o.base){put('prods',p.id,{precio:o.precio},p.nombre.slice(0,40));delete cz.price[p.id]}else if(p.extra){const x=cz.extra.find(x=>x.id===p.id);x.precio=o.precio}else cz.price[p.id]=o.precio;
        rCz();toast('Precio actualizado')});return}
  if(e.target.closest('#czAdd')){
    openForm('Agregar otro concepto',[{k:'nombre',l:'Descripción (como aparece en la cotización)',t:'area',req:1},{k:'cat',l:'Pestaña',t:'select',o:CATS},{k:'precio',l:'Precio unitario ($)',t:'number',req:1},{k:'cant',l:'Cantidad',t:'number'},...(isAdmin()?[{k:'base',l:'Guardarlo también en la base de productos para otras cotizaciones',t:'check',w:1}]:[])],{cat:czCat,cant:1},
      o=>{if(!o.nombre||o.precio===''){toast('Falta descripción o precio');return false}
        let id;if(o.base){id=put('prods',null,{cat:o.cat,nombre:o.nombre.toUpperCase(),precio:o.precio,unidad:'pieza',mult:0},o.nombre.slice(0,40))}else{id='x'+uid();cz.extra.push({id,cat:o.cat,nombre:o.nombre.toUpperCase(),precio:o.precio})}
        cz.qty[id]=+o.cant||1;czCat=o.cat;rCz();toast('Concepto agregado')})}
});
function czData(){const ls=czLines();return{cliente:$('czGen').checked?'Cliente general':$('czNom').value.trim()||'Cliente general',telefono:$('czGen').checked?'':$('czTel').value.trim(),direccion:$('czGen').checked?'':$('czDir').value.trim(),general:$('czGen').checked,vendedor:$('czVen').value,paneles:+$('czN').value||0,items:ls.map(({id,cat,nombre,precio,cant})=>({id,cat,nombre,precio,cant})),total:ls.reduce((s,l)=>s+l.precio*l.cant,0)}}
$('czSave').onclick=()=>{const d=czData();if(!d.items.length){toast('Agrega al menos un concepto');return}
  if(!cz.id){let n=0;for(const q of Object.values(DB.cots)){const m=String(q.folio).match(/(\d+)$/);if(m)n=Math.max(n,+m[1])}d.folio='COT-'+String(n+1).padStart(4,'0');d.fecha=TODAY;d.estado='Enviada'}
  cz.id=put('cots',cz.id,d,d.cliente+' '+money(d.total));const qq=DB.cots[cz.id];$('czInfo').innerHTML=qq.estado==='Cerrada'?'Guardada. Esta cotización ya está vendida.':'Guardada como <b>'+esc(qq.folio)+'</b> a nombre de '+esc(nm(qq.vendedor))+'. Cuando el cliente acepte: <button type="button" class="pri sm" data-sell="'+esc(cz.id)+'">Registrar venta</button>';toast('Cotización guardada')};
$('bCzNew').onclick=()=>{newCz();rCz()};
function cotSheet(q){const words=letras(q.total);
  return`<div class="top"><div><div class="co"><img src="logo.png" alt="SICOL"></div><b>SERVICIOS INTEGRALES DE COLIMA</b><br><div style="font-size:11px">Datos fiscales y correo se configuran en la versión final</div></div><div style="text-align:right">COLIMA, COL. A ${esc(fechaLarga(q.fecha||TODAY).toUpperCase())}<br>${esc(q.folio||'')}</div></div>
  ${q.general?'<p><b>Cliente:</b> Cliente general</p>':`<p><b>Cliente:</b> ${esc(q.cliente)}${q.telefono?' · Tel. '+esc(q.telefono):''}${q.direccion?'<br><b>Dirección:</b> '+esc(q.direccion):''}</p>`}
  <h2>COTIZACIÓN DE PANELES SOLARES</h2>
  <table><thead><tr><th>CONCEPTO</th><th class="n">PRECIO</th><th class="n">CANTIDAD</th><th class="n">IMPORTE</th></tr></thead><tbody>${q.items.map(i=>`<tr><td>${esc(i.nombre)}</td><td class="n">${money2(i.precio)}</td><td class="n">${i.cant}</td><td class="n">${money2(i.precio*i.cant)}</td></tr>`).join('')}</tbody></table>
  <div class="tot">TOTAL: ${money2(q.total)}</div><p style="text-align:center;font-size:12px">(${esc(words)} PESOS 00/100 M.N.)</p>
  <div class="nota"><b>NOTA:</b><br>${q.paneles?`*PRODUCCIÓN PROMEDIO BIMESTRAL ESTIMADA DE ${Math.round(q.paneles*101.25).toLocaleString('es-MX')} kW<br>`:''}*TODOS NUESTROS PAQUETES INCLUYEN INSTALACIÓN Y TRÁMITE CON CFE CORRESPONDIENTES. TIEMPO ESTIMADO PARA ENTREGA DE DOCUMENTACIÓN ES DE 2 MESES<br>*PAGO EN EFECTIVO O TRANSFERENCIA: REQUERIMOS EL 50% A LA FIRMA DEL CONTRATO Y EL RESTANTE 50% EL DÍA DE LA INSTALACIÓN<br>*6 MSI CON TARJETAS BANCARIAS PARTICIPANTES<br>*VIGENCIA 15 DÍAS HÁBILES<br><br>Atendió: ${esc(nm(q.vendedor))}</div>`}
$('czPrev').onclick=()=>{const d=czData();if(!d.items.length){toast('Agrega al menos un concepto');return}d.folio=cz.id?DB.cots[cz.id].folio:'(sin guardar)';d.fecha=cz.id?DB.cots[cz.id].fecha:TODAY;sheet('Cotización',cotSheet(d))};
const ESTC={Enviada:'p-blue',Cerrada:'p-ok',Perdida:'p-red'};
function rCzList(){const rows=Object.entries(DB.cots).map(([id,q])=>({...q,id})).filter(sucOk).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('lTab').innerHTML='<thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th class="n">Total</th><th>Estado</th><th></th></tr></thead><tbody>'+rows.map(q=>`<tr><td>${esc(q.folio)}</td><td>${fmtS(q.fecha)}</td><td>${esc(q.cliente)}</td><td>${esc(nm(q.vendedor))}</td><td class="n">${money(q.total)}</td><td><select data-st="${esc(q.id)}" aria-label="Estado" style="min-height:36px;border:1px solid var(--line);border-radius:8px;background:var(--bg)">${['Enviada','Cerrada','Perdida'].map(s=>`<option${s===q.estado?' selected':''}>${s}</option>`).join('')}</select></td><td><button type="button" class="sm" data-open="${esc(q.id)}">Abrir</button> <button type="button" class="sm" data-pv="${esc(q.id)}">Ver</button></td></tr>`).join('')+'</tbody>'}
$('bCzList').onclick=()=>{rCzList();$('ldlg').showModal()};$('lX').onclick=()=>$('ldlg').close();
$('lTab').addEventListener('change',e=>{const s=e.target.closest('[data-st]');if(!s)return;const q=DB.cots[s.dataset.st];if(s.value==='Cerrada'&&q.estado!=='Cerrada'){s.value=q.estado;$('ldlg').close();openVenta(s.dataset.st);return}put('cots',s.dataset.st,{estado:s.value,cerradaEn:s.value==='Cerrada'?(q.cerradaEn||TODAY):''},q.folio+' '+q.cliente,s.value==='Perdida'?'perder':'editar');toast('Estado cambiado')});
$('lTab').addEventListener('click',e=>{const o=e.target.closest('[data-open]'),p=e.target.closest('[data-pv]');
  if(p)sheet('Cotización',cotSheet(DB.cots[p.dataset.pv]));
  if(o){const q=DB.cots[o.dataset.open];cz={id:o.dataset.open,qty:{},price:{},extra:[],ven:q.vendedor};for(const i of q.items){const p=DB.prods[i.id];if(p){if(i.precio!==p.precio)cz.price[i.id]=i.precio}else cz.extra.push({id:i.id,cat:i.cat||'Adicionales',nombre:i.nombre,precio:i.precio});cz.qty[i.id]=i.cant}for(const p of prods())if(!(p.id in cz.qty))cz.qty[p.id]=0;
    $('czGen').checked=!!q.general;$('czNom').value=q.general?'':q.cliente;$('czTel').value=q.telefono||'';$('czDir').value=q.direccion||'';$('czN').value=q.paneles||'';$('ldlg').close();rCz();$('czInfo').textContent='Editando '+q.folio}});
function fechaLarga(s){const d=parse(s);return d.getDate()+' de '+MESL[d.getMonth()]+' del '+d.getFullYear()}
function letras(n){n=Math.floor(n);if(n===0)return'CERO';
  const U=['','UNO','DOS','TRES','CUATRO','CINCO','SEIS','SIETE','OCHO','NUEVE','DIEZ','ONCE','DOCE','TRECE','CATORCE','QUINCE','DIECISÉIS','DIECISIETE','DIECIOCHO','DIECINUEVE','VEINTE','VEINTIUNO','VEINTIDÓS','VEINTITRÉS','VEINTICUATRO','VEINTICINCO','VEINTISÉIS','VEINTISIETE','VEINTIOCHO','VEINTINUEVE'];
  const D=['','','','TREINTA','CUARENTA','CINCUENTA','SESENTA','SETENTA','OCHENTA','NOVENTA'];const C=['','CIENTO','DOSCIENTOS','TRESCIENTOS','CUATROCIENTOS','QUINIENTOS','SEISCIENTOS','SETECIENTOS','OCHOCIENTOS','NOVECIENTOS'];
  const t99=x=>x<30?U[x]:D[Math.floor(x/10)]+(x%10?' Y '+U[x%10]:'');
  const t999=x=>x===100?'CIEN':(C[Math.floor(x/100)]+(x%100?' '+t99(x%100):'')).trim();
  const mill=Math.floor(n/1e6),miles=Math.floor(n%1e6/1000),r=n%1000;let s='';
  if(mill)s+=(mill===1?'UN MILLÓN':t999(mill).replace(/UNO$/,'UN')+' MILLONES')+' ';
  if(miles)s+=(miles===1?'MIL':t999(miles).replace(/UNO$/,'UN')+' MIL')+' ';
  if(r)s+=t999(r);return s.trim()}

/* ===================== VENTAS ===================== */
$('vMes').value=ym(new Date());
function rVen(){const mes=$('vMes').value||ym(new Date());const all=Object.entries(DB.cots).map(([id,q])=>({...q,id})).filter(sucOk);
  const cerr=all.filter(q=>q.estado==='Cerrada'&&(q.cerradaEn||q.fecha).slice(0,7)===mes),cot=all.filter(q=>q.fecha.slice(0,7)===mes);
  const tot=cerr.reduce((s,q)=>s+q.total,0);
  $('vK').innerHTML=`<div class="kpi g"><span>Ventas cerradas de ${MESL[+mes.slice(5)-1]}</span><b>${money(tot)}</b></div><div class="kpi"><span>Número de ventas</span><b>${cerr.length}</b></div><div class="kpi"><span>Cotizaciones hechas</span><b>${cot.length}</b></div><div class="kpi"><span>Cierre (cerradas / cotizadas)</span><b>${cot.length?Math.round(cot.filter(q=>q.estado==='Cerrada').length/cot.length*100):0}%</b></div><div class="kpi"><span>Paneles vendidos</span><b>${cerr.reduce((s,q)=>s+(q.paneles||0),0)}</b></div>`;
  const bv={};for(const q of cerr){bv[q.vendedor]=bv[q.vendedor]||[0,0];bv[q.vendedor][0]+=q.total;bv[q.vendedor][1]++}
  const mx=Math.max(1,...Object.values(bv).map(x=>x[0]));
  $('vVen').innerHTML=Object.entries(bv).sort((a,b)=>b[1][0]-a[1][0]).map(([v,[t,n]],i)=>`<div class="hbar"><span>${i===0?'🏆 ':''}${esc(nm(v))}</span><i style="width:${t/mx*100}%"></i><b>${money(t)} · ${n}</b></div>`).join('')||'<p class="note">Sin ventas cerradas este mes.</p>';
  const mm=monthsBack(6),vals=mm.map(k=>all.filter(q=>q.estado==='Cerrada'&&(q.cerradaEn||q.fecha).slice(0,7)===k).reduce((s,q)=>s+q.total,0)),m2=Math.max(1,...vals);
  $('vChart').innerHTML=mm.map((k,i)=>`<div><b>${money(Math.round(vals[i]/1000))}k</b><div class="bars"><i style="height:${vals[i]/m2*100}%;width:min(34px,60%)"></i></div>${MES[+k.slice(5)-1]}</div>`).join('');
  const pend=all.filter(q=>q.estado==='Enviada').sort((a,b)=>b.fecha.localeCompare(a.fecha));
  $('vPend').innerHTML='<thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Cotizó</th><th>Días</th><th class="n">Total</th><th></th></tr></thead><tbody>'+(pend.map(q=>`<tr><td>${esc(q.folio)}</td><td>${fmtS(q.fecha)}</td><td><b>${esc(q.cliente)}</b></td><td>${esc(nm(q.vendedor))}</td><td><span class="pill ${daysBetween(q.fecha,TODAY)>15?'p-red':'p-amb'}">${daysBetween(q.fecha,TODAY)} días</span></td><td class="n">${money(q.total)}</td><td><button type="button" class="sm pri" data-sell="${esc(q.id)}">Registrar venta</button> <button type="button" class="sm" data-pv="${esc(q.id)}">Ver</button> <button type="button" class="sm danger" data-lost="${esc(q.id)}">Perdida</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">No hay cotizaciones pendientes.</td></tr>')+'</tbody>';
  $('vTab').innerHTML='<thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th>Paneles</th><th class="n">Total</th><th>Estado</th></tr></thead><tbody>'+(cot.sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(q=>`<tr><td>${esc(q.folio)}</td><td>${fmtS(q.fecha)}</td><td>${esc(q.cliente)}</td><td>${esc(nm(q.vendedor))}</td><td>${q.paneles||''}</td><td class="n">${money(q.total)}</td><td><span class="pill ${ESTC[q.estado]||''}">${esc(q.estado)}</span></td></tr>`).join('')||'<tr><td colspan="7" class="empty">Sin cotizaciones este mes.</td></tr>')+'</tbody>'}
$('vMes').addEventListener('change',rVen);
document.addEventListener('click',e=>{const b=e.target.closest('[data-sell]');if(b){openVenta(b.dataset.sell);return}
  const l=e.target.closest('[data-lost]');if(l){const q=DB.cots[l.dataset.lost];put('cots',l.dataset.lost,{estado:'Perdida'},q.folio+' '+q.cliente,'perder');toast(q.folio+' marcada como perdida');return}
  const v=e.target.closest('#t-ventas [data-pv]');if(v)sheet('Cotización',cotSheet(DB.cots[v.dataset.pv]))});
function openVenta(qid){const q=DB.cots[qid];if(!q)return;
  const ini=Math.round(q.total/2);const nx=new Date();nx.setDate(nx.getDate()+7);
  openForm('Registrar venta · '+q.folio,[
    {k:'_i',t:'html',h:`<p style="margin:0"><b>${esc(q.cliente)}</b> · ${q.paneles?q.paneles+' paneles · ':''}cotizado en ${money2(q.total)} por ${esc(nm(q.vendedor))}</p>`},
    {k:'vendedor',l:'¿Quién vendió?',t:'select',o:Object.entries(USERS).filter(([,u])=>u.r!=='operativo').map(([k,u])=>[k,u.n])},
    {k:'fecha',l:'Fecha de la venta',t:'date',req:1},
    {k:'total',l:'Monto final de la venta ($)',t:'number',req:1},
    {k:'anticipo',l:'Anticipo recibido ($)',t:'number'},
    {k:'metodo',l:'Método de pago del anticipo',t:'select',o:METS},
    {k:'_h',t:'html',h:'<h3 class="sub" style="margin:6px 0 0">Instalación</h3>'},
    {k:'cita',l:'Crear la cita de instalación en la Agenda',t:'check',w:1},
    {k:'fechaInst',l:'Fecha tentativa',t:'date'},{k:'hora',l:'Hora',t:'time'},
    {k:'tecnicos',l:'Técnicos',w:1,list:'dl_tec'},
    {k:'cfe',l:'Abrir el registro en Trámites CFE',t:'check',w:1}],
    {vendedor:q.vendedor,fecha:TODAY,total:q.total,anticipo:ini,metodo:'Transferencia',cita:true,fechaInst:ymd(nx),hora:'09:00',tecnicos:'',cfe:true},
    o=>{if(!o.total){toast('Falta el monto');return false}
      const ant=+o.anticipo||0;
      put('cots',qid,{estado:'Cerrada',cerradaEn:o.fecha,vendedor:o.vendedor,total:o.total},q.folio+' '+q.cliente+' por '+money(o.total),'vender');
      if(ant>0)put('movs',null,{tipo:'ingreso',ref:qid,fecha:o.fecha,concepto:'Anticipo '+q.folio,cliente:q.cliente,monto:ant,metodo:o.metodo,finiquitado:ant>=o.total,suc:q.suc},q.cliente+' '+money(ant));
      const serv=(q.paneles?'Instalación de '+q.paneles+' paneles':'Instalación')+((q.items||[]).find(i=>/INVERSOR/.test(i.nombre))?' con '+(q.items.find(i=>/INVERSOR/.test(i.nombre)).nombre.match(/(MICRO)?INVERSOR[^,]*?\d+(\.\d+)?\s?KW/i)?.[0]||'inversor').toLowerCase():'');
      if(o.cita&&o.fechaInst)put('citas',null,{fecha:o.fechaInst,hora:o.hora||'09:00',tipo:'Instalación',estado:'Pendiente',folio:nextFolio(),cliente:q.cliente,telefono:q.telefono||'',domicilio:q.direccion||'',servicio:serv,costo:o.total,anticipo:ant||'',finiquito:'',tecnicos:o.tecnicos,notas:'Venta '+q.folio+' (vendió '+nm(o.vendedor)+')',ev:[],fotos:[],cot:qid,suc:q.suc},q.cliente);
      if(o.cfe)put('cfe',null,{cliente:q.cliente,ubic:q.direccion||'',proyecto:(q.paneles?q.paneles+' PS':'')+' · '+q.folio,inst:'Pendiente de instalar',fechaInst:o.fechaInst||'',pend:'',etapa:'',estatus:'Pendiente de trámite',fechaEnc:'',suc:q.suc},q.cliente);
      $('czInfo').textContent='';toast('Venta registrada a nombre de '+nm(o.vendedor)+(ant?'. Anticipo en Ingresos':'')+(o.cita?'. Cita creada':'')+'.')});
}
$('t-ventas').querySelector('.bar').insertAdjacentHTML('beforeend','');

/* ===================== STOCK ===================== */
function rStock(){$('bEnt').hidden=!isGen();const q=$('sQ').value.trim().toLowerCase();const mv=Object.entries(DB.stock).map(([id,s])=>({...s,id})).filter(sucOk);
  const by={};for(const m of mv){const b=by[m.prod]=by[m.prod]||{ent:0,sal:0,le:'',ls:'',lp:''};if(m.tipo==='entrada'){b.ent+=m.cant;if(m.fecha>b.le)b.le=m.fecha}else{b.sal+=m.cant;if(m.fecha>b.ls){b.ls=m.fecha;b.lp=m.persona}}}
  const rows=Object.entries(by).map(([p,b])=>({p,n:DB.prods[p]?.nombre||p,...b,tot:b.ent-b.sal})).filter(r=>r.n.toLowerCase().includes(q)).sort((a,b)=>a.n.localeCompare(b.n));
  $('sTab').innerHTML='<thead><tr><th>Producto</th><th class="n">Entradas</th><th class="n">Salidas</th><th class="n">Total actual</th><th>Última entrada</th><th>Última salida</th><th>Entregado a</th></tr></thead><tbody>'+(rows.map(r=>`<tr><td>${esc(r.n)}</td><td class="n">${r.ent}</td><td class="n">${r.sal}</td><td class="n"><b style="color:${r.tot<=2?'var(--hot)':'inherit'}">${r.tot}</b>${r.tot<=2?' <span class="pill p-red">Bajo</span>':''}</td><td>${fmtS(r.le)}</td><td>${fmtS(r.ls)}</td><td>${esc(r.lp)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Sin productos.</td></tr>')+'</tbody>';
  $('sMov').innerHTML='<thead><tr><th>Fecha</th><th>Movimiento</th><th>Producto</th><th class="n">Cantidad</th><th>Persona</th><th>Registró</th></tr></thead><tbody>'+mv.filter(m=>(DB.prods[m.prod]?.nombre||'').toLowerCase().includes(q)).sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(m=>`<tr class="click" data-sm="${esc(m.id)}"><td>${fmtS(m.fecha)}</td><td><span class="pill ${m.tipo==='entrada'?'p-ok':'p-amb'}">${m.tipo==='entrada'?'Entrada':'Salida'}</span></td><td>${esc(DB.prods[m.prod]?.nombre||m.prod)}</td><td class="n">${m.cant}</td><td>${esc(m.persona)}</td><td>${esc(nm(m.by))}</td></tr>`).join('')+'</tbody>'}
function openStock(id,tipo){if(!id&&tipo==='entrada'&&!isGen()){toast('Las entradas de stock solo las registra el administrador general.');return}const s=id?DB.stock[id]:{tipo,fecha:TODAY,cant:1,prod:Object.keys(DB.prods)[0]};tipo=s.tipo;
  openForm(tipo==='entrada'?'Entrada de material':'Salida de material',[{k:'prod',l:'Producto',t:'select',w:1,o:prods().map(p=>[p.id,p.nombre])},{k:'cant',l:'Cantidad',t:'number',req:1},{k:'fecha',l:tipo==='entrada'?'Fecha de entrada':'Fecha de salida',t:'date',req:1},{k:'persona',l:tipo==='entrada'?'Proveedor / quién lo recibió':'Persona a quien se entrega',w:1,req:1},{k:'notas',l:'Notas',t:'area'}],s,
    o=>{if(!o.cant){toast('Cantidad inválida');return false}o.tipo=tipo;put('stock',id,o,(tipo==='entrada'?'Entrada ':'Salida ')+o.cant+' × '+(DB.prods[o.prod]?.nombre||'').slice(0,30));toast('Movimiento guardado')},id?()=>del('stock',id,'Movimiento de stock'):null)}
$('bEnt').onclick=()=>openStock(null,'entrada');$('bSal').onclick=()=>openStock(null,'salida');$('sQ').addEventListener('input',rStock);
$('sMov').addEventListener('click',e=>{const r=e.target.closest('[data-sm]');if(r)openStock(r.dataset.sm)});

/* ===================== DEUDORES ===================== */
function rDeu(){const ven=Object.entries(DB.cots).map(([id,q])=>({...q,id})).filter(q=>q.estado==='Cerrada'&&sucOk(q));
  const ing=movs().filter(m=>m.tipo==='ingreso');
  const rows=ven.map(q=>{const pag=ing.filter(m=>m.ref===q.id||(!m.ref&&m.concepto?.includes(q.folio))).reduce((s,m)=>s+m.monto,0);return{...q,pag,saldo:q.total-pag,dias:daysBetween(q.cerradaEn||q.fecha,TODAY)}}).filter(r=>r.saldo>0.5).sort((a,b)=>b.saldo-a.saldo);
  const tot=rows.reduce((s,r)=>s+r.saldo,0);
  $('dK').innerHTML=`<div class="kpi r"><span>Total por cobrar</span><b>${money(tot)}</b></div><div class="kpi"><span>Clientes con saldo</span><b>${rows.length}</b></div><div class="kpi"><span>Con más de 30 días</span><b>${rows.filter(r=>r.dias>30).length}</b></div>`;
  $('dTab').innerHTML='<thead><tr><th>Cliente</th><th>Venta</th><th>Teléfono</th><th class="n">Total</th><th class="n">Pagado</th><th class="n">Saldo</th><th>Días</th><th></th></tr></thead><tbody>'+(rows.map(r=>{const tel=String(r.telefono||'').replace(/\D/g,'');return`<tr><td><b>${esc(r.cliente)}</b></td><td>${esc(r.folio)} · ${fmtS(r.cerradaEn||r.fecha)}</td><td>${esc(r.telefono||'')}</td><td class="n">${money(r.total)}</td><td class="n">${money(r.pag)}</td><td class="n" style="color:var(--hot);font-weight:600">${money(r.saldo)}</td><td><span class="pill ${r.dias>30?'p-red':'p-amb'}">${r.dias} días</span></td><td><button type="button" class="sm pri" data-pay="${esc(r.id)}">Registrar pago</button>${tel.length>=10?` <a class="sm" style="color:var(--blue2);font-weight:600;font-size:13px" href="https://wa.me/${tel.length===10?'52'+tel:tel}?text=${encodeURIComponent('Hola '+r.cliente.split(' ')[0]+', le recordamos su saldo pendiente de '+money(r.saldo)+'. Gracias.')}" target="_blank" rel="noopener">Recordar</a>`:''}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Nadie debe. 🎉</td></tr>')+'</tbody>'}
$('dTab').addEventListener('click',e=>{const b=e.target.closest('[data-pay]');if(!b)return;const q=DB.cots[b.dataset.pay];const pag=movs().filter(m=>m.tipo==='ingreso'&&(m.ref===b.dataset.pay||(!m.ref&&m.concepto?.includes(q.folio)))).reduce((s,m)=>s+m.monto,0);
  openMov(null,'ingreso',{ref:b.dataset.pay,cliente:q.cliente,concepto:'Pago '+q.folio,monto:q.total-pag,finiquitado:true})});

/* ===================== CFE ===================== */
const EST=['Pendiente de trámite','Pendiente de encender','Encendido','Finalizado'];const ESTP={'Pendiente de trámite':'p-red','Pendiente de encender':'p-amb','Encendido':'p-blue','Finalizado':'p-ok'};
let cFil='';
function rCfe(){const q=$('cQ').value.trim().toLowerCase();const all=Object.entries(DB.cfe).map(([id,c])=>({...c,id})).filter(sucOk);
  $('cChips').innerHTML=[['','Todos',all.length],...EST.map(e=>[e,e,all.filter(c=>c.estatus===e).length])].map(([k,l,n])=>`<button type="button" data-cf="${esc(k)}" aria-pressed="${cFil===k}">${l} (${n})</button>`).join('');
  const pend=all.filter(c=>c.estatus.startsWith('Pendiente')),dem=pend.map(c=>daysBetween(c.fechaInst,TODAY));const enc=all.filter(c=>c.fechaEnc&&c.fechaInst).map(c=>daysBetween(c.fechaInst,c.fechaEnc));
  $('cK').innerHTML=`<div class="kpi r"><span>Pendientes</span><b>${pend.length}</b></div><div class="kpi"><span>Días promedio esperando (pendientes)</span><b>${dem.length?Math.round(dem.reduce((a,b)=>a+b,0)/dem.length):0}</b></div><div class="kpi"><span>El más atrasado</span><b>${dem.length?Math.max(...dem):0} días</b></div><div class="kpi g"><span>Días promedio de instalación a encendido</span><b>${enc.length?Math.round(enc.reduce((a,b)=>a+b,0)/enc.length):0}</b></div>`;
  const rows=all.filter(c=>(!cFil||c.estatus===cFil)&&(c.cliente+' '+c.etapa+' '+c.ubic+' '+c.proyecto).toLowerCase().includes(q)).sort((a,b)=>(a.fechaInst||'').localeCompare(b.fechaInst||''));
  $('cTab').innerHTML='<thead><tr><th>Cliente</th><th>Ubicación</th><th>Proyecto</th><th>Instalación</th><th>Días</th><th>Pendiente por hacer</th><th>Etapa del trámite</th><th>Estatus</th></tr></thead><tbody>'+(rows.map(c=>{const dd=c.fechaInst?daysBetween(c.fechaInst,c.fechaEnc||TODAY):'';return`<tr class="click" data-cfe="${esc(c.id)}"><td><b>${esc(c.cliente)}</b></td><td>${esc(c.ubic)}</td><td>${esc(c.proyecto)}</td><td>${fmtS(c.fechaInst)}<br><span class="note" style="margin:0">${esc(c.inst)}</span></td><td><span class="pill ${c.fechaEnc?'p-ok':dd>45?'p-red':dd>20?'p-amb':''}">${dd} días</span></td><td>${esc(c.pend)}</td><td>${esc(c.etapa)}</td><td><select data-ce="${esc(c.id)}" aria-label="Estatus" style="min-height:40px;border:1px solid var(--line);border-radius:8px;background:var(--bg)">${EST.map(e=>`<option${e===c.estatus?' selected':''}>${e}</option>`).join('')}</select></td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Sin resultados.</td></tr>')+'</tbody>'}
$('cChips').addEventListener('click',e=>{const b=e.target.closest('[data-cf]');if(b){cFil=b.dataset.cf;rCfe()}});$('cQ').addEventListener('input',rCfe);
$('cTab').addEventListener('change',e=>{const s=e.target.closest('[data-ce]');if(!s)return;const c=DB.cfe[s.dataset.ce];const o={estatus:s.value};if((s.value==='Encendido'||s.value==='Finalizado')&&!c.fechaEnc)o.fechaEnc=TODAY;put('cfe',s.dataset.ce,o,c.cliente);toast(c.cliente+': '+s.value)});
$('cTab').addEventListener('click',e=>{if(e.target.closest('select'))return;const r=e.target.closest('[data-cfe]');if(r)openCfe(r.dataset.cfe)});
function openCfe(id){const c=id?DB.cfe[id]:{estatus:'Pendiente de trámite',fechaInst:TODAY};
  openForm(id?c.cliente:'Nueva instalación',[{k:'cliente',l:'Cliente',w:1,req:1},{k:'ubic',l:'Ubicación'},{k:'proyecto',l:'Proyecto (paneles + inversor)'},{k:'fechaInst',l:'Fecha de instalación',t:'date'},{k:'inst',l:'Cómo quedó la instalación'},{k:'pend',l:'Pendiente por hacer',t:'area'},{k:'etapa',l:'Etapa del trámite ante CFE (folio, cita, UVI…)',t:'area'},{k:'estatus',l:'Estatus',t:'select',o:EST},{k:'fechaEnc',l:'Fecha de encendido',t:'date'}],c,
    o=>{if(!o.cliente){toast('Falta el cliente');return false}put('cfe',id,o,o.cliente);toast('Guardado')},id&&isAdmin()?()=>del('cfe',id,c.cliente):null)}
$('bCfe').onclick=()=>openCfe(null);

/* ===================== PRODUCTOS ===================== */
function rProd(){$('pTab').innerHTML='<thead><tr><th>Categoría</th><th>Producto</th><th>Se cobra</th><th class="n">Precio</th></tr></thead><tbody>'+CATS.flatMap(cat=>prods().filter(p=>p.cat===cat).map(p=>`<tr class="click" data-pr="${esc(p.id)}"><td>${esc(p.cat)}</td><td>${esc(p.nombre)}</td><td>${p.unidad==='panel'?'Por panel':p.unidad==='kit'?'Por kit de '+(p.mult||16)+' paneles':'Por pieza'}</td><td class="n">${money2(p.precio)}</td></tr>`)).join('')+'</tbody>'}
function openProd(id){const p=id?DB.prods[id]:{cat:'Adicionales',unidad:'pieza',precio:0,mult:''};
  openForm(id?'Editar producto':'Nuevo producto',[{k:'cat',l:'Categoría',t:'select',o:CATS},{k:'precio',l:'Precio ($)',t:'number',req:1},{k:'nombre',l:'Descripción (como aparece en la cotización)',t:'area'},{k:'unidad',l:'Cómo se calcula la cantidad',t:'select',o:[['pieza','Por pieza (se escribe a mano)'],['panel','Por panel (cantidad = paneles × multiplicador)'],['kit','Por kit (1 kit cada N paneles)']]},{k:'mult',l:'Multiplicador o paneles por kit',t:'number'}],p,
    o=>{if(!o.nombre){toast('Falta la descripción');return false}if(o.unidad==='pieza')o.mult=0;if(o.unidad==='panel'&&!o.mult)o.mult=1;if(o.unidad==='kit'&&!o.mult)o.mult=16;put('prods',id,o,o.nombre.slice(0,40));toast('Producto guardado')},id?()=>del('prods',id,p.nombre.slice(0,40)):null)}
$('bProd').onclick=()=>openProd(null);$('pTab').addEventListener('click',e=>{const r=e.target.closest('[data-pr]');if(r)openProd(r.dataset.pr)});

/* ---------- hoja imprimible ---------- */
function sheet(title,html){$('pTitle').textContent=title;$('pBody').innerHTML=`<div class="sheet">${html}</div>`;$('pdlg').showModal()}
$('pX').onclick=()=>$('pdlg').close();
$('pPrint').onclick=()=>{$('printArea').innerHTML=$('pBody').innerHTML;window.print()};


/* ===================== MANTENIMIENTO (bitácora) ===================== */
const EQF={'Paneles solares':6,'Clima (minisplit)':6,'Bomba de calor':12,'Otro':12};
const addMonths=(s,n)=>{const d=parse(s);const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+(+n||0));d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return ymd(d)};
const detectEq=t=>/clima|minisplit|mini split|aire/i.test(t)?'Clima (minisplit)':/bomba/i.test(t)?'Bomba de calor':/panel|fotovolt|inversor|solar/i.test(t)?'Paneles solares':'Otro';
function sampleEquipos(){const E={};const t=Date.now();
  const L=[['Laura Méndez Torres','312 555 0101','Av. Las Palmas #120, Col. Centro','Paneles solares','6 paneles con inversor 3.6 kW',-170],
   ['Víctor Salinas','312 555 0130','Colima','Paneles solares','14 paneles con inversor 8 kW',-200],
   ['Sonia Ramírez','314 555 0131','Manzanillo','Clima (minisplit)','2 minisplits inverter 1.5 ton',-176],
   ['Iliana Vázquez','312 555 0132','Colima','Paneles solares','10 paneles con inversor 5 kW',-150],
   ['Hotel Brisas del Mar','314 555 0133','Manzanillo','Bomba de calor','Bomba de calor para alberca 25 kW',-340],
   ['Rosa Elena Pinto','312 555 0134','Villa de Álvarez','Clima (minisplit)','Minisplit 1 ton',-60],
   ['Alma Mendívil','315 555 0135','Melaque, Jal.','Paneles solares','12 paneles con inversor 6 kW',-120],
   ['Gimnasio Fuerza','312 555 0136','Colima','Bomba de calor','Bomba de calor para regaderas',-30]];
  L.forEach(([cliente,telefono,domicilio,equipo,descripcion,dd],i)=>{const f=ymd(new Date(t+dd*86400000));const fr=EQF[equipo];
    E['e'+i]={cliente,telefono,domicilio,equipo,descripcion,fechaInst:f,frecuencia:fr,ultimo:f,proximo:addMonths(f,fr),servicios:[{fecha:f,tipo:'Instalación',nota:descripcion,by:'u-antonio'}],avisadoPara:'',avisado:'',suc:/Manzanillo|Melaque/.test(domicilio)?'Manzanillo':'Colima',by:'u-antonio',at:t}});
  return E}
if(!DB.equipos){DB.equipos=sampleEquipos();store.set(KEY,DB)}
function eqFromCita(cid){const c=DB.citas[cid];if(!c)return;
  if(Object.values(DB.equipos).some(e=>e.citaRef===cid))return;
  const equipo=c.equipo||detectEq((c.servicio||'')+' '+(c.notas||''));const fr=EQF[equipo]||12;
  put('equipos',null,{cliente:c.cliente,telefono:c.telefono||'',domicilio:c.domicilio||'',equipo,descripcion:c.servicio||'',fechaInst:c.fecha,frecuencia:fr,ultimo:c.fecha,proximo:addMonths(c.fecha,fr),servicios:[{fecha:c.fecha,tipo:'Instalación',nota:c.servicio||'',by:me}],avisadoPara:'',avisado:'',citaRef:cid,suc:c.suc},c.cliente+' · '+equipo);
  setTimeout(()=>toast('Instalación terminada y agregada a la bitácora. Próximo mantenimiento: '+fmtD(addMonths(c.fecha,fr))),80)}
function servDone(eid,fecha,tipo,nota){const e=DB.equipos[eid];if(!e)return;
  put('equipos',eid,{ultimo:fecha,proximo:addMonths(fecha,e.frecuencia),servicios:[...(e.servicios||[]),{fecha,tipo,nota,by:me}],avisadoPara:''},e.cliente+' · '+e.equipo,'servicio');
  setTimeout(()=>toast('Servicio registrado en la bitácora. Próximo: '+fmtD(addMonths(fecha,e.frecuencia))),80)}
const eqSt=e=>{const d=daysBetween(TODAY,e.proximo);return d<0?['Vencido','p-red',d]:d<=30?['Próximo','p-amb',d]:['Al día','p-ok',d]};
function waMsg(e){const tel=String(e.telefono||'').replace(/\D/g,'');if(tel.length<10)return'';
  const txt='Hola '+e.cliente.split(' ')[0]+', le saluda SICOL. A su '+e.equipo.toLowerCase().replace(' (minisplit)','')+' ('+e.descripcion+') instalado el '+fechaLarga(e.fechaInst)+' le toca su mantenimiento '+(daysBetween(TODAY,e.proximo)<0?'desde el '+fechaLarga(e.proximo):'el '+fechaLarga(e.proximo))+'. Le recomendamos hacerlo cada '+e.frecuencia+' meses para que siga rindiendo y conserve su garantía. ¿Le agendamos una visita?';
  return'https://wa.me/'+(tel.length===10?'52'+tel:tel)+'?text='+encodeURIComponent(txt)}
let mFil='';
function rMant(){const q=$('mQ').value.trim().toLowerCase();const all=Object.entries(DB.equipos).map(([id,e])=>({...e,id})).filter(sucOk);
  const st=all.map(e=>eqSt(e));
  $('mK').innerHTML=`<div class="kpi r"><span>Mantenimientos vencidos</span><b>${st.filter(s=>s[0]==='Vencido').length}</b></div><div class="kpi"><span>Toca en los próximos 30 días</span><b>${st.filter(s=>s[0]==='Próximo').length}</b></div><div class="kpi g"><span>Al día</span><b>${st.filter(s=>s[0]==='Al día').length}</b></div><div class="kpi"><span>Equipos en bitácora</span><b>${all.length}</b></div>`;
  const av=all.filter(e=>daysBetween(TODAY,e.proximo)<=7&&e.avisadoPara!==e.proximo).sort((a,b)=>a.proximo.localeCompare(b.proximo));
  $('mN').hidden=!av.length;$('mN').textContent=av.length;
  $('mAv').innerHTML=av.map(e=>{const u=waMsg(e),[s,c,d]=eqSt(e);return`<div class="av"><span><b>${esc(e.cliente)}</b> · ${esc(e.equipo)}<br><span class="pill ${c}">${d<0?'vencido hace '+(-d)+' días':'en '+d+' días'}</span> ${esc(e.telefono||'sin teléfono')}</span>${u?`<a class="wa" href="${esc(u)}" target="_blank" rel="noopener" data-avis="${esc(e.id)}">Mandar aviso por WhatsApp</a>`:''}<button type="button" class="sm" data-agm="${esc(e.id)}">Agendar servicio</button></div>`}).join('')||'<p class="note" style="margin:0">No hay avisos pendientes. 👍</p>';
  const F=[['','Todos'],['Vencido','Vencidos'],['Próximo','Próximos 30 días'],['Al día','Al día'],...Object.keys(EQF).map(k=>[k,k])];
  $('mChips').innerHTML=F.map(([k,l])=>`<button type="button" data-mf="${esc(k)}" aria-pressed="${mFil===k}">${l}</button>`).join('');
  const rows=all.filter(e=>(!mFil||eqSt(e)[0]===mFil||e.equipo===mFil)&&(e.cliente+' '+e.descripcion).toLowerCase().includes(q)).sort((a,b)=>a.proximo.localeCompare(b.proximo));
  $('mTab').innerHTML='<thead><tr><th>Cliente</th><th>Equipo</th><th>Instalado</th><th>Último servicio</th><th>Próximo</th><th>Estado</th><th>Último aviso</th><th></th></tr></thead><tbody>'+(rows.map(e=>{const[s,c,d]=eqSt(e);const u=waMsg(e);return`<tr><td><b>${esc(e.cliente)}</b><br><span class="note" style="margin:0">${esc(e.telefono||'')}</span></td><td>${esc(e.equipo)}<br><span class="note" style="margin:0">${esc(e.descripcion)}</span></td><td>${fmtS(e.fechaInst)}</td><td>${fmtS(e.ultimo)}</td><td><b>${fmtS(e.proximo)}</b><br><span class="note" style="margin:0">cada ${e.frecuencia} meses</span></td><td><span class="pill ${c}">${s}</span></td><td>${e.avisado?fmtS(e.avisado):'—'}</td><td>${u?`<a class="sm" style="color:#1f9d55;font-weight:700;font-size:13px" href="${esc(u)}" target="_blank" rel="noopener" data-avis="${esc(e.id)}">Avisar</a> `:''}<button type="button" class="sm" data-agm="${esc(e.id)}">Agendar</button> <button type="button" class="sm" data-svm="${esc(e.id)}">Servicio hecho</button> <button type="button" class="sm" data-edm="${esc(e.id)}">Ver</button></td></tr>`}).join('')||'<tr><td colspan="8" class="empty">Sin equipos.</td></tr>')+'</tbody>'}
$('mQ').addEventListener('input',rMant);
$('mChips').addEventListener('click',e=>{const b=e.target.closest('[data-mf]');if(b){mFil=b.dataset.mf;rMant()}});
$('t-mant').addEventListener('click',e=>{
  const a=e.target.closest('[data-avis]');if(a){const x=DB.equipos[a.dataset.avis];setTimeout(()=>put('equipos',a.dataset.avis,{avisado:TODAY,avisadoPara:x.proximo},x.cliente+' · aviso de mantenimiento','avisar'),400);return}
  const g=e.target.closest('[data-agm]');if(g){const x=DB.equipos[g.dataset.agm];location.hash='agenda';setTimeout(()=>openCita(null,{f:x.proximo<TODAY?TODAY:x.proximo,h:9,data:{tipo:'Mantenimiento',cliente:x.cliente,telefono:x.telefono,domicilio:x.domicilio,servicio:'Mantenimiento de '+x.equipo.toLowerCase()+': '+x.descripcion,equipo:x.equipo,equipoRef:g.dataset.agm}}),50);return}
  const s=e.target.closest('[data-svm]');if(s){openForm('Registrar servicio hecho',[{k:'fecha',l:'Fecha del servicio',t:'date',req:1},{k:'tipo',l:'Tipo',t:'select',o:['Mantenimiento','Revisión','Garantía','Limpieza']},{k:'nota',l:'Qué se hizo',t:'area'}],{fecha:TODAY,tipo:'Mantenimiento'},o=>{servDone(s.dataset.svm,o.fecha,o.tipo,o.nota)});return}
  const d=e.target.closest('[data-edm]');if(d)openEq(d.dataset.edm)});
function openEq(id){const x=id?DB.equipos[id]:{equipo:'Paneles solares',fechaInst:TODAY,frecuencia:6};
  openForm(id?x.cliente:'Agregar equipo',[{k:'cliente',l:'Cliente',w:1,req:1},{k:'telefono',l:'Teléfono',t:'tel'},{k:'domicilio',l:'Domicilio'},{k:'equipo',l:'Equipo',t:'select',o:Object.keys(EQF)},{k:'descripcion',l:'Descripción (modelo, capacidad)'},{k:'fechaInst',l:'Fecha de instalación',t:'date',req:1},{k:'frecuencia',l:'Mantenimiento cada (meses)',t:'number',req:1},
    ...(id?[{k:'_h',t:'html',h:'<h3 class="sub" style="margin:4px 0">Servicios realizados</h3><ul class="log">'+(x.servicios||[]).slice().reverse().map(s=>`<li><b>${esc(s.tipo)}</b> · ${esc(fmtD(s.fecha))} · ${esc(nm(s.by))}<div class="m">${esc(s.nota||'')}</div></li>`).join('')+'</ul>'}]:[])],x,
    o=>{if(!o.cliente)return false;if(!o.frecuencia)o.frecuencia=EQF[o.equipo]||12;const ult=id?x.ultimo:o.fechaInst;o.proximo=addMonths(ult||o.fechaInst,o.frecuencia);if(!id){o.ultimo=o.fechaInst;o.servicios=[{fecha:o.fechaInst,tipo:'Instalación',nota:o.descripcion,by:me}];o.avisadoPara=''}put('equipos',id,o,o.cliente+' · '+o.equipo);toast('Guardado')},id&&isAdmin()?()=>del('equipos',id,x.cliente):null)}
$('bEq').onclick=()=>openEq(null);

/* ---------- visor de fotos ---------- */
let zList=[],zI=0,zZ=1;
function zShow(){const it=zList[zI];if(!it)return;$('zImg').src=it.src;$('zCap').textContent=(zI+1)+' de '+zList.length+(it.cap?' · '+it.cap:'');zSet(1);$('zPrev').disabled=zI===0;$('zNext').disabled=zI>=zList.length-1}
function zSet(z){zZ=Math.max(1,Math.min(5,z));const w=$('zWrap'),im=$('zImg');w.classList.toggle('big',zZ>1);im.style.width=zZ>1?(zZ*100)+'%':''}
document.addEventListener('click',e=>{const im=e.target.closest('.evg img, .sheet .ph img');if(!im)return;const box=im.closest('.evg, .ph');const imgs=[...box.querySelectorAll('img')];
  zList=imgs.map(x=>({src:x.src,cap:[x.closest('figure')?.querySelector('figcaption b')?.textContent||x.alt,x.closest('figure')?.querySelector('textarea')?.value].filter(Boolean).join(': ')}));zI=imgs.indexOf(im);$('zdlg').showModal();zShow()});
$('zX').onclick=()=>$('zdlg').close();$('zPlus').onclick=()=>zSet(zZ+0.75);$('zMinus').onclick=()=>zSet(zZ-0.75);
$('zPrev').onclick=()=>{if(zI>0){zI--;zShow()}};$('zNext').onclick=()=>{if(zI<zList.length-1){zI++;zShow()}};
$('zImg').addEventListener('click',()=>zSet(zZ>1?1:2.5));
$('zdlg').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')$('zPrev').click();if(e.key==='ArrowRight')$('zNext').click();if(e.key==='+'||e.key==='=')zSet(zZ+0.75);if(e.key==='-')zSet(zZ-0.75)});
$('zWrap').addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zSet(zZ+(e.deltaY<0?0.25:-0.25))}},{passive:false});
setWho();route();setInterval(()=>tab==='agenda'&&rAgenda(),60000);
}
