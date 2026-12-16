/* Panel médico · informes pendientes por servicio (Visual Médica → Lumen)
   Lógica de estado/semáforo + interfaz. Sin handlers inline (CSP estricta). Los datos NO viajan en el repo:
   llegan por el botón Actualizar (bot de Python de la PC, vía Supabase) y quedan en el localStorage de este navegador. */
(function () {
'use strict';
const LS_KEY = 'lumen_inf_pendientes_v1';
const LS_REV = 'lumen_inf_revision_v1';
const LS_RANGO = 'lumen_inf_rango_v1';
const MODMAP = {C:'CR', U:'US', T:'CT', M:'MR', N:'NM'};
const BASE_SERVS = ['Rayos X','Ecografía','Ecodoppler','Tomografía','Resonancia'];
const SERV_LABEL = {'Rayos X':'Rayos X','Ecografía':'Ecografía','Ecodoppler':'Ecodoppler','Tomografía':'Tomografía','Resonancia':'Resonancia magnética','Otros':'Otros'};
const ESTADOS = {S:'SIN INFORME', P:'PRELIMINAR', B:'BLOQUEADO'};
const SEMN = {V:'Verde', A:'Ámbar', R:'Rojo'};
const LIM = { prio:[24,36], normal:[48,72] };      // horas: verde ≤ a, ámbar ≤ b, rojo > b

function servicioDe(mod, desc){
  if (mod === 'CR') return 'Rayos X';
  if (mod === 'CT') return 'Tomografía';
  if (mod === 'MR') return 'Resonancia';
  if (mod === 'US') return /^\s*(?:(?:ART|URG|INT)\s+)?DOPP/i.test(desc) ? 'Ecodoppler' : 'Ecografía';   // «URG DOPPLER…» también es Doppler
  return 'Otros';
}
/* Quién informa cada estudio (pedido de Santiago, 15/12/2026):
   Rayos X → por el día de la fecha del estudio: lunes, miércoles y viernes la Dra. Saal (feriados incluidos); el resto, Residentes.
   Ecografía/Doppler → el usuario del final del equipo ("ECOG-DOPP H.ITALIANO CCUESTA" → CCUESTA; RESIDENTE → Residentes).
   Otros (Tomografía…) → el equipo tal cual. El equipo (x.eq) lo trae el bot de "Ver datos del turno"; si no vino, queda vacío. */
function informante(serv, ts, eq){
  if (serv === 'Rayos X') { const d = new Date(ts).getDay(); return (d === 1 || d === 3 || d === 5) ? 'Dra. Saal' : 'Residentes'; }
  if (!eq) return '';
  if (serv === 'Ecografía' || serv === 'Ecodoppler') {
    const m = /^ECOG-DOPP\s+H\.?\s*ITALIANO?\s+(.+)$/i.exec(eq);
    if (m) { const u = m[1].trim(); return /^RESIDENTES?$/i.test(u) ? 'Residentes' : u.toUpperCase(); }
  }
  return eq;
}
function prefijoPrioridad(desc){
  const m = /^\s*(ART|URG|INT)(?![A-ZÁÉÍÓÚÑ])/i.exec(desc);
  return m ? m[1].toUpperCase() : '';
}
const p2 = x => String(x).padStart(2,'0');
function fmtCorta(ts){ const d = new Date(ts); return p2(d.getDate())+'-'+p2(d.getMonth()+1)+'-'+p2(d.getFullYear()%100)+' '+p2(d.getHours())+':'+p2(d.getMinutes()); }
function fmtTs(ts, seg){
  const d = new Date(ts);
  return p2(d.getDate())+'-'+p2(d.getMonth()+1)+'-'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes())+(seg ? ':'+p2(d.getSeconds()) : '');
}
function fmtEdad(h){
  if (h < 24) return Math.floor(h) + ' h';
  return Math.floor(h/24) + ' d ' + Math.floor(h%24) + ' h';
}

/* Convierte filas crudas del visor → filas de trabajo. Excluye Cámara gamma (NM). */
function build(raw){
  let excl = 0; const rows = [];
  raw.forEach((x, i) => {
    if (x.mod === 'NM') { excl++; return; }
    const m = /^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})/.exec(x.f || '');
    if (!m) return;
    const ts = new Date(+m[3], +m[2]-1, +m[1], +m[4], +m[5]).getTime();
    const acts = x.acts || '';
    const est = /Bloqueado/i.test(acts) ? 'B' : /Preliminar/i.test(acts) ? 'P' : 'S';
    const accFull = x.acc || '', numerico = /^\d{9,}$/.test(accFull);
    const desc = x.desc || '', eq = String(x.eq || '').replace(/^\s*Equipo:\s*/i, '').trim(), serv = servicioDe(x.mod, desc);
    rows.push({ i, ts, fecha: fmtCorta(ts), mod: x.mod, desc, est, accFull, numerico,
      acc: numerico ? accFull.slice(0,-2) : '', prio: prefijoPrioridad(desc),
      protocolo: /protocolos rápidos|biblioteca/i.test(desc), serv, eq, inf: informante(serv, ts, eq),
      orden: numerico ? accFull.slice(0,-2) : 'x'+i, h: 0, sem: 'V', semN: 0 });
  });
  rows.sort((a,b) => a.ts - b.ts);
  return { rows, excl };
}
/* Semáforo por horas desde la fecha del estudio */
function semaforo(r, now){
  r.h = Math.max(0, (now - r.ts) / 36e5);
  const L = r.prio ? LIM.prio : LIM.normal;
  r.sem = r.h <= L[0] ? 'V' : r.h <= L[1] ? 'A' : 'R';
  r.semN = r.sem === 'R' ? 3 : r.sem === 'A' ? 2 : 1;
  return r.sem;
}
function serviciosPresentes(rows){
  const s = BASE_SERVS.slice();
  if (rows.some(r => r.serv === 'Otros')) s.push('Otros');
  return s;
}
function resumen(rows, now){
  rows.forEach(r => semaforo(r, now));
  const servs = serviciosPresentes(rows);
  const o = { total: rows.length, est:{S:0,P:0,B:0}, prio:0, sem:{V:0,A:0,R:0}, sinAcc:0, ordenes:0, servs, porServ:{} };
  const ord = new Set();
  servs.forEach(s => { o.porServ[s] = { total:0, S:0, P:0, B:0, prio:0, V:0, A:0, R:0, pV:0, pA:0, pR:0, nV:0, nA:0, nR:0, maxH:0 }; });
  rows.forEach(r => {
    o.est[r.est]++; o.sem[r.sem]++; ord.add(r.orden);
    if (r.prio) o.prio++;
    if (!r.numerico) o.sinAcc++;
    const p = o.porServ[r.serv];
    p.total++; p[r.est]++; p[r.sem]++; if (r.prio) p.prio++;
    p[(r.prio ? 'p' : 'n') + r.sem]++;
    p.maxH = Math.max(p.maxH, r.h);
  });
  o.ordenes = ord.size;
  return o;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = (sel, el = document) => el.querySelector(sel);

const S = { raw: [], rows: [], excl: 0, res: null, updatedAt: null, origen: 'inicial', rev: {}, firmas: {}, rango: null };
const UI = { sortK: 'ts', sortD: 1, busy: false, timer: null };

/* ───── persistencia local (liviana, con try/catch) ───── */
function guardar(){ try { localStorage.setItem(LS_KEY, JSON.stringify({ ts: S.updatedAt, rows: S.raw, rango: S.rango })); } catch (e) { /* sin storage */ } }
function cargarGuardado(){
  try {
    const g = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (g && Array.isArray(g.rows) && g.ts) { S.raw = g.rows; S.updatedAt = g.ts; S.origen = 'visor'; S.rango = rangoOk(g.rango); }
  } catch (e) { /* ignorar */ }
}

function guardarRev(){ try { localStorage.setItem(LS_REV, JSON.stringify(S.rev)); } catch (e) { /* sin storage */ } }
function cargarRevGuardada(){
  try { const g = JSON.parse(localStorage.getItem(LS_REV) || 'null'); if (g && typeof g === 'object') S.rev = g; } catch (e) { /* ignorar */ }
}

/* ───── revisión: marca por orden (N° de acceso sin 2 últ. dígitos) ─────
   revSt: pend (sin revisar) · SIN_INFORME / PRELIMINAR / BLOQUEADO / FINALIZADO / ERROR_CARGA (revisado) · cambio (cambió de estado desde que se revisó) · na (sin acceso numérico) */
const REV_TXT = { SIN_INFORME: 'SIN INFORMAR', PRELIMINAR: 'PRELIMINAR', BLOQUEADO: 'BLOQUEADO', FINALIZADO: 'INFORMADO', ERROR_CARGA: 'ERROR DE CARGA' };
const REV_RES = ['SIN_INFORME', 'PRELIMINAR', 'BLOQUEADO', 'FINALIZADO', 'ERROR_CARGA'];
function aplicarRev(){
  const F = {};
  S.rows.forEach(r => { if (r.numerico) (F[r.acc] = F[r.acc] || new Set()).add(r.est); });
  S.firmas = {};
  Object.keys(F).forEach(a => { S.firmas[a] = Array.from(F[a]).sort().join('|'); });
  S.rows.forEach(r => {
    r.rev = null;
    if (!r.numerico) { r.revSt = 'na'; r.firma = ''; return; }
    r.firma = S.firmas[r.acc];
    const v = S.rev[r.acc];
    if (!v) { r.revSt = 'pend'; return; }
    r.rev = v; r.revSt = (v.firma || '') === r.firma ? v.resultado : 'cambio';
  });
}
function estadosTxt(firma){ return String(firma || '').split('|').filter(Boolean).map(k => ESTADOS[k] || k).join(' + ') || '—'; }

/* ───── armado de datos y pintado ───── */
function recalcular(){
  const b = build(S.raw); S.rows = b.rows; S.excl = b.excl;
  S.res = resumen(S.rows, Date.now());
  aplicarRev();
}
/* ───── rango de fechas que lee el bot ─────
   Por defecto: Hasta = hoy, Desde = hoy − 45 días. Se puede agrandar o achicar (campos o atajos).
   Se recuerda en este navegador: si Hasta era «hoy», al volver a abrir sigue siendo hoy con la misma cantidad de días.
   Viaja al bot en la URL: lumeninformes://actualizar?desde=AAAA-MM-DD&hasta=AAAA-MM-DD */
const RANGO_DEF = 45;
const RG = { desde: '', hasta: '' };
const isoDia = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const hoyIso = () => isoDia(new Date());
function menosDias(iso, n){ const [y, m, d] = iso.split('-').map(Number); return isoDia(new Date(y, m - 1, d - n)); }
function diasEntre(a, b){ const f = x => { const [y, m, d] = x.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); }
const esIso = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const dmy = iso => iso.slice(8, 10) + '-' + iso.slice(5, 7) + '-' + iso.slice(0, 4);
function rangoOk(r){ return r && esIso(r.desde) && esIso(r.hasta) && r.desde <= r.hasta ? { desde: r.desde, hasta: r.hasta } : null; }
function rangoValido(){ return esIso(RG.desde) && esIso(RG.hasta) && RG.desde <= RG.hasta && RG.hasta <= hoyIso(); }
function cargarRango(){
  const hoy = hoyIso();
  RG.hasta = hoy; RG.desde = menosDias(hoy, RANGO_DEF);
  try {
    const g = JSON.parse(localStorage.getItem(LS_RANGO) || 'null');
    if (g && g.rel && g.dias > 0) { RG.desde = menosDias(hoy, g.dias); }
    else if (g && rangoOk(g) && g.hasta <= hoy) { RG.desde = g.desde; RG.hasta = g.hasta; }
  } catch (e) { /* ignorar */ }
}
function guardarRango(){
  if (!rangoValido()) return;
  const rel = RG.hasta === hoyIso();
  try { localStorage.setItem(LS_RANGO, JSON.stringify(rel ? { rel: true, dias: diasEntre(RG.desde, RG.hasta) } : { desde: RG.desde, hasta: RG.hasta })); } catch (e) { /* sin storage */ }
}
function paintRango(){
  const hoy = hoyIso(), d = $('#rgDesde'), h = $('#rgHasta');
  d.value = RG.desde; h.value = RG.hasta; h.max = hoy; d.max = RG.hasta || hoy;
  const ok = rangoValido(), n = ok ? diasEntre(RG.desde, RG.hasta) : null;
  d.classList.toggle('bad', !ok); h.classList.toggle('bad', !ok);
  const t = $('#rgDias'); t.classList.toggle('bad', !ok);
  t.textContent = ok ? n + (n === 1 ? ' día' : ' días') : 'rango inválido';
  document.querySelectorAll('#rgAt [data-dias]').forEach(b => b.classList.toggle('on', ok && RG.hasta === hoy && +b.dataset.dias === n));
  const bloq = UI.busy || RV.activo;
  [d, h].concat([].slice.call(document.querySelectorAll('#rgAt button'))).forEach(el => { el.disabled = bloq; });
}
function initRango(){
  cargarRango();
  $('#rgDesde').addEventListener('change', e => { RG.desde = e.target.value; guardarRango(); paintRango(); });
  $('#rgHasta').addEventListener('change', e => { RG.hasta = e.target.value; guardarRango(); paintRango(); });
  $('#rgAt').addEventListener('click', e => { const b = e.target.closest('[data-dias]'); if (!b || b.disabled) return;
    RG.hasta = hoyIso(); RG.desde = menosDias(RG.hasta, +b.dataset.dias); guardarRango(); paintRango(); });
  paintRango();
}
function chipFecha(){
  if (S.rango) { const n = diasEntre(S.rango.desde, S.rango.hasta); return dmy(S.rango.desde) + ' → ' + dmy(S.rango.hasta) + ' (' + n + (n === 1 ? ' día' : ' días') + ')'; }
  return S.updatedAt ? 'últimos ' + RANGO_DEF + ' días de la lectura (el bot no informó el rango)' : 'sin lectura todavía';
}

function banner(tipo, html){
  $('#banner').innerHTML = html ? '<div class="bn '+tipo+'"><div>'+html+'</div></div>' : '';
}
function paintInfo(){
  $('#updInfo').innerHTML = S.updatedAt
    ? 'Última actualización: <b>'+fmtTs(S.updatedAt, true)+'</b>'
    : 'Sin datos todavía<br>Presioná <b>Actualizar</b> para leer el visor';
  $('#chips').innerHTML = [['Fecha leída', chipFecha()],['Modalidad','todas'],['Centro','H. ITALIANO'],['Informes','Sin informar · Preliminar · Audio']]
    .map(([k,v]) => '<span class="chip">'+k+': <b>'+esc(v)+'</b></span>').join('');
  $('#notaExcl').textContent = 'Cámara gamma está excluida del dashboard' + (S.excl ? ' ('+S.excl+' registro'+(S.excl>1?'s':'')+' leído'+(S.excl>1?'s':'')+' y descartado'+(S.excl>1?'s':'')+').' : '.');
}
function paintResumen(){
  const R = S.res;
  const kpi = (cls,l,n,h) => '<div class="card kpi '+cls+'"><div class="l">'+l+'</div><div class="n">'+n+'</div><div class="h">'+h+'</div></div>';
  $('#kpis').innerHTML = [
    kpi('', 'Registros pendientes', R.total, R.ordenes+' órdenes (acceso sin 2 últ. dígitos)'),
    kpi('R', '● Rojo', R.sem.R, 'fuera de plazo'),
    kpi('A', '● Ámbar', R.sem.A, 'en riesgo'),
    kpi('V', '● Verde', R.sem.V, 'dentro de plazo'),
    kpi('g', '⚑ Prioritarios', R.prio, 'ART · URG · INT'),
    kpi('s', 'Sin informe', R.est.S, 'ni preliminar ni finalizado'),
    kpi('p', 'Preliminar', R.est.P, 'informado, sin firmar'),
    kpi('b', 'Bloqueado', R.est.B, 'informe bloqueado')
  ].join('');

  $('#servs').innerHTML = R.servs.map(s => {
    const p = R.porServ[s], t = p.total || 1;
    const seg = (k,c) => p[k] ? '<i class="'+c+'" style="width:'+(p[k]/t*100).toFixed(2)+'%" title="'+ESTADOS[k]+': '+p[k]+'"></i>' : '';
    const tag = (k) => '<span class="tag '+k+(p[k]?'':' zero')+'">● '+SEMN[k]+' '+p[k]+'</span>';
    return '<div class="card serv"><div class="top"><span class="nm">'+SERV_LABEL[s]+'</span><span class="tot">'+p.total+'</span></div>'
      + '<div class="bar">'+seg('S','s-bg')+seg('P','p-bg')+seg('B','b-bg')+'</div>'
      + '<div class="leg"><span><i class="sw s-bg"></i>Sin informe <b>'+p.S+'</b></span><span><i class="sw p-bg"></i>Prelim. <b>'+p.P+'</b></span><span><i class="sw b-bg"></i>Bloq. <b>'+p.B+'</b></span></div>'
      + '<div class="extra">'+tag('R')+tag('A')+tag('V')+'</div>'
      + '<div class="extra"><span class="tag prio'+(p.prio?'':' zero')+'">⚑ '+p.prio+' prioritarios</span><span class="tag">máx '+(p.total?fmtEdad(p.maxH):'—')+'</span></div></div>';
  }).join('');

  const cell = (n,k,g,first) => '<td class="c'+k+' '+g+(first?' first':'')+'">'+(n||'·')+'</td>';
  const tot = {pV:0,pA:0,pR:0,nV:0,nA:0,nR:0,total:0};
  let h = '<table class="heat"><thead><tr><th rowspan="2">Servicio</th><th colspan="3" class="grp gp">⚑ PRIORITARIOS<small>ART · URG · INT — límite 24 h / 36 h</small></th><th colspan="3" class="grp gn">NO PRIORITARIOS<small>resto — límite 48 h / 72 h</small></th><th rowspan="2" class="num">Total</th></tr>'
    + '<tr><th class="c sp gp first">Verde</th><th class="c gp">Ámbar</th><th class="c gp">Rojo</th><th class="c sp gn first">Verde</th><th class="c gn">Ámbar</th><th class="c gn">Rojo</th></tr></thead><tbody>';
  R.servs.forEach(s => { const p = R.porServ[s]; Object.keys(tot).forEach(k => tot[k] += p[k]);
    h += '<tr><td>'+SERV_LABEL[s]+'</td>'+cell(p.pV,'V','gp',1)+cell(p.pA,'A','gp')+cell(p.pR,'R','gp')+cell(p.nV,'V','gn',1)+cell(p.nA,'A','gn')+cell(p.nR,'R','gn')+'<td class="num"><b>'+p.total+'</b></td></tr>'; });
  h += '<tr class="tot"><td>Total</td>'+cell(tot.pV,'V','gp',1)+cell(tot.pA,'A','gp')+cell(tot.pR,'R','gp')+cell(tot.nV,'V','gn',1)+cell(tot.nA,'A','gn')+cell(tot.nR,'R','gn')+'<td class="num">'+tot.total+'</td></tr></tbody></table>';
  $('#semTbl').innerHTML = h;
}
const semHtml = r => '<span class="sem '+r.sem+'"><i></i>'+SEMN[r.sem]+'</span>';
function paintPrio(){
  const pr = S.rows.filter(r => r.prio).sort((a,b) => a.ts - b.ts);
  $('#prioTitle').textContent = '⚑ Prioritarios (ART · URG · INT) — ' + pr.length;
  $('#prioTbl').innerHTML = '<div class="tw fit"><table class="rowc fit"><thead><tr><th>Fecha</th><th>N° acceso</th><th>Descripción</th><th>Estado</th><th class="num">Antigüedad</th></tr></thead><tbody>'
    + (pr.length ? pr.map(r => '<tr class="r'+r.sem+'"><td class="dt">'+r.fecha+'</td><td>'+esc(r.acc||'—')+(r.acc?lupa(r.acc):'')+'</td><td class="desc"><span class="flag">⚑</span> '+esc(r.desc)+'</td><td><span class="badge e-'+r.est+'">'+ESTADOS[r.est]+'</span></td><td class="num ed">'+fmtEdad(r.h)+'</td></tr>').join('')
      : '<tr><td colspan="5" class="mut">Sin estudios prioritarios.</td></tr>') + '</tbody></table></div>';
}
function filtrados(){
  const fs = $('#fServ').value, fe = $('#fEst').value, fm = $('#fSem').value, fp = $('#fPrio').checked, fa = $('#fAcc').checked, ft = $('#fTxt').value.trim().toLowerCase(), fr = $('#fRev').value, fi = $('#fInf').value;
  const okRev = r => !fr || (fr === 'por' ? (r.revSt === 'pend' || r.revSt === 'cambio') : fr === 'hecho' ? REV_RES.includes(r.revSt) : r.revSt === fr);
  const rows = S.rows.filter(r => (!fs || r.serv === fs) && (!fe || r.est === fe) && (!fm || r.sem === fm) && (!fp || r.prio) && (!fa || r.numerico) && okRev(r) && (!fi || (fi === '-' ? !r.inf : r.inf === fi))
    && (!ft || r.desc.toLowerCase().includes(ft) || r.acc.includes(ft) || r.accFull.includes(ft)));
  const k = UI.sortK, d = UI.sortD;
  rows.sort((a,b) => { const x = a[k], y = b[k]; return (x < y ? -1 : x > y ? 1 : a.ts - b.ts) * d; });
  return rows;
}
/* opciones del filtro de informante según lo que hay en los datos (conserva la elegida) */
function opcionesInf(){
  const sel = $('#fInf'), cur = sel.value, vals = Array.from(new Set(S.rows.map(r => r.inf).filter(Boolean)))
    .sort((a,b) => (a === 'Dra. Saal' ? -2 : a === 'Residentes' ? -1 : 0) - (b === 'Dra. Saal' ? -2 : b === 'Residentes' ? -1 : 0) || a.localeCompare(b));
  const conVacio = S.rows.some(r => !r.inf);
  sel.innerHTML = '<option value="">Todos los informantes</option>' + vals.map(v => '<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')
    + (conVacio ? '<option value="-">Sin dato de equipo</option>' : '');
  if (cur && (vals.indexOf(cur) >= 0 || (cur === '-' && conVacio))) sel.value = cur;
}
function paintDetalle(){
  const rows = filtrados();
  $('#cnt').textContent = rows.length+' de '+S.rows.length+' registros';
  $('#tbl tbody').innerHTML = rows.map(r => '<tr class="r'+r.sem+(r.numerico?'':' noacc')+(esAhora(r)?' rvnow':'')+'"><td class="dt">'+r.fecha+'</td>'
    + '<td>'+(r.acc?esc(r.acc)+lupa(r.acc):'<span class="mut">—</span>')+(r.numerico?'':(r.accFull?'<span class="pill">alfanum.</span>':'<span class="pill">sin acceso</span>'))+'</td>'
    + '<td class="desc">'+(r.prio?'<span class="flag">⚑ </span>':'')+(r.desc?esc(r.desc):'<span class="mut">(sin descripción)</span>')+'</td>'
    + '<td>'+SERV_LABEL[r.serv]+'</td>'
    + '<td class="inf"'+(r.eq?' title="Equipo: '+esc(r.eq)+'"':'')+'>'+(r.inf?esc(r.inf):'<span class="mut">—</span>')+'</td><td><span class="badge e-'+r.est+'">'+ESTADOS[r.est]+'</span></td><td>'+(r.prio?'<span class="flag">⚑ '+r.prio+'</span>':'<span class="mut">—</span>')+'</td>'
    + '<td class="rev">'+revCelda(r)+'</td>'
    + '<td class="num ed">'+fmtEdad(r.h)+'</td></tr>').join('');
  paintRevBar();
  if (RV.seguir) { RV.seguir = false; seguirFila(); }
}
/* fila que el circuito está revisando ahora (todas las filas de esa orden) */
function esAhora(r){ return RV.activo && !!RV.actual && r.numerico && r.acc === RV.actual; }
function seguirFila(){
  const tr = document.querySelector('#tbl tbody tr.rvnow'), cont = tr && tr.closest('.tw'); if (!tr) return;
  cont.scrollTop += tr.getBoundingClientRect().top - cont.getBoundingClientRect().top - cont.clientHeight / 2 + tr.offsetHeight / 2;
}
function revCelda(r){
  if (esAhora(r)) { const ant = r.revSt === 'pend' ? '' : revCeldaBase(r); return '<span class="rvb rv-ahora">▶ REVISANDO</span>' + (ant ? '<div class="obs">antes: ' + ant + '</div>' : ''); }
  return revCeldaBase(r);
}
function revCeldaBase(r){
  const v = r.rev, cuando = v && v.revisado_en ? 'Revisado ' + fmtTs(v.revisado_en) + (v.veces > 1 ? ' (' + v.veces + ' veces)' : '') : '';
  if (r.revSt === 'na') return '<span class="mut">—</span>';
  if (r.revSt === 'pend') return '<span class="mut">por revisar</span>';
  if (r.revSt === 'cambio') return '<span class="rvb rv-cambio" title="'+esc('Se revisó cuando estaba: '+estadosTxt(v.firma)+'. Ahora: '+estadosTxt(r.firma)+'. '+cuando)+'">↻ CAMBIÓ</span>'
    + '<div class="obs">era: '+esc(estadosTxt(v.firma))+' · '+esc(REV_TXT[v.resultado] || '')+'</div>';
  return '<span class="rvb rv-'+r.revSt+'" title="'+esc(cuando)+'">'+(r.revSt === 'ERROR_CARGA' ? '⚠ ' : '✓ ')+REV_TXT[r.revSt]+'</span>'
    + (v.observacion ? '<div class="obs" title="'+esc(v.observacion)+'">'+esc(v.observacion)+'</div>' : '');
}
/* resumen de la revisión (por orden) y estado de los botones PLAY / Detener */
function conteoRev(){
  const vistos = new Set(), c = { total: 0, SIN_INFORME: 0, PRELIMINAR: 0, BLOQUEADO: 0, FINALIZADO: 0, ERROR_CARGA: 0, cambio: 0, pend: 0 };
  S.rows.forEach(r => { if (!r.numerico || vistos.has(r.acc)) return; vistos.add(r.acc); c.total++; c[r.revSt]++; });
  return c;
}
function paintRevBar(){
  if (RG.hasta) paintRango();
  const play = $('#btnPlay'); if (!play) return;
  const nCola = armarCola().length, c = conteoRev();
  play.innerHTML = RV.activo ? '<span class="spin"></span> Revisando…' : '▶ PLAY' + (nCola ? ' (' + nCola + ')' : '');
  play.disabled = RV.activo || UI.busy || !nCola;
  $('#btnStop').hidden = !RV.activo;
  if (RV.activo) return;
  const hechos = REV_RES.reduce((n, k) => n + c[k], 0);
  $('#revInfo').innerHTML = c.total
    ? 'Revisados <b>' + hechos + '</b> de <b>' + c.total + '</b> accesos · sin informar <b>' + c.SIN_INFORME + '</b> · preliminar <b>' + c.PRELIMINAR + '</b> · bloqueado <b>' + c.BLOQUEADO + '</b> · informado <b>' + c.FINALIZADO + '</b> · error de carga <b>' + c.ERROR_CARGA + '</b>'
      + (c.cambio ? ' · <span class="chg">cambiaron de estado <b>' + c.cambio + '</b></span>' : '') + ' · por revisar <b>' + (c.pend + c.cambio) + '</b>'
    : '<span class="mut">Sin accesos para revisar todavía.</span>';
}
/* cola del circuito: lo que se ve en el Detalle (con sus filtros), solo accesos numéricos sin revisar o que cambiaron; una vez por orden */
function armarCola(){
  const porOrden = {};
  S.rows.forEach(r => { if (r.numerico) (porOrden[r.acc] = porOrden[r.acc] || []).push(r); });
  const vistos = new Set(), cola = [];
  filtrados().forEach(r => {
    if (!r.numerico || vistos.has(r.acc) || (r.revSt !== 'pend' && r.revSt !== 'cambio')) return;
    vistos.add(r.acc);
    const g = porOrden[r.acc].slice().sort((a, b) => a.ts - b.ts);
    const pr = g.find(x => x.prio);
    cola.push({ a: r.acc, f: g[0].fecha, d: g[0].desc.slice(0, 120), e: r.firma, p: pr ? pr.prio : '' });
  });
  return cola;
}
function paintAll(){ opcionesInf(); paintInfo(); paintResumen(); paintPrio(); paintDetalle(); }
function refrescarSemaforo(){ S.res = resumen(S.rows, Date.now()); paintResumen(); paintPrio(); paintDetalle(); }

/* ───── exportación (cada cuadro, con sus columnas) ───── */
const SEMX = r => ({ v: SEMN[r.sem], s: r.sem === 'V' ? 2 : r.sem === 'A' ? 3 : 4 });
const REV_XL = { pend: 'Por revisar', na: '', cambio: 'Cambió de estado', SIN_INFORME: 'Sin informar', PRELIMINAR: 'Preliminar', BLOQUEADO: 'Bloqueado', FINALIZADO: 'Informado', ERROR_CARGA: 'Error de carga' };
function filaDetalle(r){ return [r.fecha, r.acc, r.desc, SERV_LABEL[r.serv], r.eq || '', r.inf || '', ESTADOS[r.est].charAt(0)+ESTADOS[r.est].slice(1).toLowerCase(), r.prio || '', SEMX(r), fmtEdad(r.h), Math.round(r.h*10)/10,
  REV_XL[r.revSt] || '', r.rev ? (r.rev.observacion || '') : '', r.rev && r.rev.revisado_en ? fmtTs(r.rev.revisado_en) : '']; }
const COLS_DET = [{h:'Fecha',w:17},{h:'N° acceso (sin 2 últ. dígitos)',w:20},{h:'Descripción',w:60},{h:'Servicio',w:20},{h:'Equipo',w:32},{h:'Informa',w:16},{h:'Estado',w:15},{h:'Prioridad',w:11},{h:'Semáforo',w:11},{h:'Antigüedad',w:13},{h:'Horas',w:9},{h:'Revisión',w:17},{h:'Observación',w:40},{h:'Revisado',w:17}];
const TABLAS = {
  resumen(){
    const R = S.res; const rows = R.servs.map(s => { const p = R.porServ[s]; return [SERV_LABEL[s], p.total, p.S, p.P, p.B, p.prio, p.V, p.A, p.R, Math.round(p.maxH*10)/10]; });
    rows.push(['Total', R.total, R.est.S, R.est.P, R.est.B, R.prio, R.sem.V, R.sem.A, R.sem.R, Math.round(Math.max(0,...S.rows.map(r=>r.h))*10)/10]);
    return { name:'Resumen por servicio', cols:[{h:'Servicio',w:22},{h:'Total',w:9},{h:'Sin informe',w:13},{h:'Preliminar',w:12},{h:'Bloqueado',w:12},{h:'Prioritarios',w:12},{h:'Verde',w:9},{h:'Ámbar',w:9},{h:'Rojo',w:9},{h:'Antigüedad máx (h)',w:18}], rows };
  },
  sem(){
    const R = S.res; const t = {pV:0,pA:0,pR:0,nV:0,nA:0,nR:0,total:0};
    const rows = R.servs.map(s => { const p = R.porServ[s]; Object.keys(t).forEach(k => t[k] += p[k]); return [SERV_LABEL[s], p.pV, p.pA, p.pR, p.nV, p.nA, p.nR, p.total]; });
    rows.push(['Total', t.pV, t.pA, t.pR, t.nV, t.nA, t.nR, t.total]);
    return { name:'Semáforo por servicio', cols:[{h:'Servicio',w:22},{h:'Prioritarios · Verde (≤24 h)',w:26},{h:'Prioritarios · Ámbar (24–36 h)',w:28},{h:'Prioritarios · Rojo (>36 h)',w:25},{h:'No prioritarios · Verde (≤48 h)',w:28},{h:'No prioritarios · Ámbar (48–72 h)',w:30},{h:'No prioritarios · Rojo (>72 h)',w:27},{h:'Total',w:9}], rows };
  },
  prio(){ return { name:'Prioritarios', cols:COLS_DET, rows:S.rows.filter(r => r.prio).sort((a,b)=>a.ts-b.ts).map(filaDetalle) }; },
  detalle(){ return { name:'Detalle', cols:COLS_DET, rows:filtrados().map(filaDetalle) }; },
  detalleTodo(){ return { name:'Detalle', cols:COLS_DET, rows:S.rows.slice().sort((a,b)=>a.ts-b.ts).map(filaDetalle) }; }
};
function descargar(bytes, nombre){
  const url = URL.createObjectURL(new Blob([bytes], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}
function sello(ts){ const d = ts ? new Date(ts) : new Date(); return d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate())+'_'+p2(d.getHours())+p2(d.getMinutes()); }
const nombreExport = (clave) => 'panel-medico_' + (clave === 'todo' ? 'todo' : clave) + (S.updatedAt ? '_lectura_' + sello(S.updatedAt) : '_' + sello()) + '.xlsx';
function exportar(clave){
  const hojas = clave === 'todo' ? [TABLAS.resumen(), TABLAS.sem(), TABLAS.prio(), TABLAS.detalleTodo()] : [TABLAS[clave]()];
  /* cada Excel dice de qué lectura del visor salen los datos: un Excel viejo se nota enseguida */
  const nota = S.updatedAt
    ? 'Datos del visor: lectura del ' + fmtTs(S.updatedAt, false) + ' · exportado el ' + fmtTs(Date.now(), false) + ' · las horas y el semáforo se calculan al exportar'
    : 'Sin lectura del visor';
  hojas.forEach(h => { h.nota = nota; });
  const nombre = nombreExport(clave);
  descargar(PMXLSX.build(hojas), nombre);
  return nombre;
}

/* ───── Enviar por WhatsApp ─────
   Solo al apretar el botón: arma el Excel de la vista filtrada y deja una orden en Supabase
   (tabla wa_envios). El agente residente de la PC de Santiago (lumen-whatsapp-agente.py) la toma,
   la manda por WhatsApp Web y escribe el resultado; acá se muestra el estado. El mismo Excel se descarga.
   El destinatario lo fija el agente (prueba: solo Santiago Pitrella), no la página. */
const WA = { id: null, timer: null, desde: 0 };
function b64(bytes){
  let s = ''; const N = 0x8000;
  for (let i = 0; i < bytes.length; i += N) s += String.fromCharCode.apply(null, bytes.subarray(i, i + N));
  return btoa(s);
}
const WA_LABEL = '<img src="wa-icono.png" alt="" width="20" height="20"/><span>Enviar por WhatsApp</span>';
function waBtn(ocupado){
  const b = $('#btnWa'); if (!b) return;
  b.disabled = ocupado; b.innerHTML = ocupado ? '<span class="spin"></span><span>Esperando agente…</span>' : WA_LABEL;
}
function waFin(){ clearInterval(WA.timer); WA.timer = null; WA.id = null; waBtn(false); }
/* celular: el Excel se comparte con el menú Compartir del teléfono (sale del WhatsApp de ese celular, se elige el contacto a mano) */
const esCelular = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && matchMedia('(pointer:coarse)').matches;
function compartirCelular(){
  const hoja = TABLAS.detalle();
  hoja.nota = 'Datos del visor: lectura del ' + fmtTs(S.updatedAt, false) + ' · exportado el ' + fmtTs(Date.now(), false) + ' · las horas y el semáforo se calculan al exportar';
  const nombre = nombreExport('detalle').replace(/\.xlsx$/, '_enviado_' + sello().slice(9) + '.xlsx');
  let bytes;
  try { bytes = PMXLSX.build([hoja]); } catch (e) { bytes = null; }
  if (!bytes || !bytes.length) { banner('err', '<b>No se pudo generar el Excel</b>; no se envió nada.'); return true; }
  const file = new File([bytes], nombre, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (!(navigator.canShare && navigator.canShare({ files: [file] }))) return false;   // sin Compartir: sigue por el agente
  /* share() se llama en el mismo clic, sin esperas antes: el navegador lo exige */
  navigator.share({ files: [file], text: 'Panel médico · Excel de la vista filtrada' })
    .then(() => banner('ok', '<b>Excel compartido.</b> Si elegiste WhatsApp, confirmá el envío ahí. <code>' + esc(nombre) + '</code>'))
    .catch(e => { if (e && e.name === 'AbortError') banner('warn', 'Envío cancelado; no se mandó nada.'); else banner('err', '<b>No se pudo compartir:</b> ' + esc(e && e.message || e)); });
  return true;
}
async function enviarWhatsApp(){
  if (WA.id) return;
  if (!S.updatedAt) { banner('warn', '<b>No hay datos para enviar.</b> Presioná <b>⟳ Actualizar</b> primero.'); return; }
  if (esCelular() && compartirCelular()) return;
  if (!hayCanal() || !(await haySesionSb())) { banner('err', '<b>No se pudo enviar:</b> hace falta iniciar sesión en Lumen.'); return; }
  const hoja = TABLAS.detalle();
  hoja.nota = 'Datos del visor: lectura del ' + fmtTs(S.updatedAt, false) + ' · exportado el ' + fmtTs(Date.now(), false) + ' · las horas y el semáforo se calculan al exportar';
  /* el mismo Excel se descarga y se manda: el archivo enviado es siempre el recién generado en este clic */
  const nombre = nombreExport('detalle').replace(/\.xlsx$/, '_enviado_' + sello().slice(9) + '.xlsx');
  let bytes;
  try { bytes = PMXLSX.build([hoja]); }
  catch (e) { banner('err', '<b>No se pudo generar el Excel</b>; no se envió nada. ' + esc(e && e.message || e)); return; }
  if (!bytes || !bytes.length) { banner('err', '<b>No se pudo generar el Excel</b>; no se envió nada.'); return; }
  descargar(bytes, nombre);
  waBtn(true);
  try {
    const h = await getSBHeaders();
    const r = await fetch(SUPABASE_URL + '/rest/v1/wa_envios?select=id', { method: 'POST', headers: h,
      body: JSON.stringify({ nombre: nombre, xlsx_b64: b64(bytes) }) });
    if (!r.ok) { waFin(); banner('err', '<b>No se pudo crear la orden de envío</b> (error ' + r.status + '). Puede que tu usuario no tenga permiso.'); return; }
    const fila = (await r.json())[0];
    WA.id = fila && fila.id; WA.desde = Date.now();
  } catch (e) { waFin(); banner('err', '<b>No se pudo crear la orden de envío:</b> ' + esc(e && e.message || e)); return; }
  banner('ok', '<b>Excel descargado y enviado al agente de WhatsApp.</b> Esperando que lo mande… <code>' + esc(nombre) + '</code>');
  WA.timer = setInterval(waTick, 2500);
}
async function waTick(){
  if (!WA.id) return;
  let f = null;
  try { f = (await sbQuery('wa_envios', 'id=eq.' + WA.id + '&select=estado,mensaje'))[0]; } catch (e) { return; }
  if (!f) return;
  const seg = (Date.now() - WA.desde) / 1000;
  if (f.estado === 'enviado') { waFin(); banner('ok', '<b>✓ Enviado por WhatsApp.</b> ' + esc(f.mensaje || '')); return; }
  if (f.estado === 'error' || f.estado === 'vencida') { waFin(); banner('err', '<b>No se envió.</b> ' + esc(f.mensaje || f.estado)); return; }
  if (f.estado === 'enviando') { const b = $('#btnWa'); if (b) b.innerHTML = '<span class="spin"></span><span>Enviando…</span>'; banner('ok', '<b>Enviando por WhatsApp…</b> ' + esc(f.mensaje || '')); }
  else if (seg > 20) banner('warn', '<b>El agente de WhatsApp todavía no tomó la orden.</b> ¿Está prendida la PC y corriendo «Lumen WhatsApp»? La orden queda en espera 30 minutos.');
  if (seg > 35 * 60) { waFin(); banner('err', '<b>El agente no respondió.</b> La orden venció sin enviarse.'); }
}

/* ───── bot de Python (mismo sistema que “Sin Derivantes”) ─────
   Actualizar lanza el bot local (lumeninformes://) y el panel sigue su avance por Supabase
   (bot_corridas / bot_comandos, bot = 'informes'). Si falta la sesión del visor, el login se pide acá mismo. */
const BOT = 'informes', BOT_PROTO = 'lumeninformes://actualizar';
const BOT_FIN = ['terminada', 'error', 'cancelada'];
const BOT_COLS = 'id,estado,mensaje,etapa,progreso,total,procesados,clave_publica,login_intentos,creada,actualizada';
const BP = { id: null, prevId: null, timer: null, desde: 0, enTick: false, loginEnviado: null };
const hayCanal = () => typeof sbQuery === 'function' && typeof getSBHeaders === 'function' && !!window.sbAuth;
async function haySesionSb(){
  try { const r = await window.sbAuth.auth.getSession(); return !!(r && r.data && r.data.session); } catch (e) { return false; }
}
async function ultimaCorrida(cols, bot){
  const r = await sbQuery('bot_corridas', 'bot=eq.' + (bot || BOT) + '&order=creada.desc&limit=1&select=' + cols);
  return (r && r[0]) || null;
}
const corridaViva = (c) => !!c && BOT_FIN.indexOf(c.estado) < 0 && !!c.actualizada && (Date.now() - new Date(c.actualizada).getTime() < 90000);

function setBusy(texto){
  UI.busy = true;
  const b = $('#btnUpd'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Actualizando…'; paintRevBar();
  if (texto) $('#updInfo').innerHTML = esc(texto);
  clearTimeout(UI.timer);
  UI.timer = setTimeout(() => { if (UI.busy) { botFin(); paintInfo(); banner('err', '<b>La actualización tardó demasiado y se canceló.</b> Probá de nuevo.'); } }, 20 * 60 * 1000);
}
function clearBusy(){
  UI.busy = false; clearTimeout(UI.timer);
  const b = $('#btnUpd'); b.disabled = RV.activo; b.innerHTML = '⟳ Actualizar'; paintRevBar();
}
function botFin(){
  clearInterval(BP.timer); BP.timer = null; BP.id = null; BP.prevId = null;
  loginBox(null); clearBusy();
}
function lanzarBot(){
  const url = BOT_PROTO + '?desde=' + RG.desde + '&hasta=' + RG.hasta;
  try { window.location.href = url; } catch (e) { console.warn('protocolo lumeninformes no disponible:', e); }
}
async function actualizar(){
  if (UI.busy || RV.activo || BQ.timer || ocupadoInf()) return;
  banner('', ''); loginBox(null);
  if (!rangoValido()) { paintRango(); banner('warn', '<b>Revisá el rango de fechas.</b> «Desde» tiene que ser anterior o igual a «Hasta», y «Hasta» no puede pasar de hoy.'); return; }
  setBusy('Buscando el bot…');
  if (!hayCanal() || !(await haySesionSb())) {
    clearBusy(); paintInfo();
    banner('warn', '<b>Tu sesión de Lumen no está conectada al servidor.</b> Cerrá sesión, volvé a entrar a Lumen y abrí el Panel médico de nuevo (el bot se maneja desde una sesión con permisos de administración).');
    return;
  }
  let u = null;
  try { u = await ultimaCorrida(BOT_COLS); }
  catch (e) {
    clearBusy(); paintInfo();
    banner('err', '<b>No pude consultar el canal del bot.</b> ' + esc(e && e.message || e));
    return;
  }
  BP.loginEnviado = null;
  if (corridaViva(u)) {                        // ya hay una corrida andando: se sigue esa, no se lanza otra
    BP.id = u.id; BP.prevId = null;
    $('#updInfo').textContent = 'Retomando la corrida en curso…';
  } else {
    BP.id = null; BP.prevId = u ? u.id : null; BP.desde = Date.now();
    $('#updInfo').textContent = 'Iniciando el bot…';
    lanzarBot();
  }
  clearInterval(BP.timer); BP.timer = setInterval(botTick, 2000); botTick();
}
async function botTick(){
  if (BP.enTick) return;
  BP.enTick = true;
  try {
    if (!BP.id) {
      const u = await ultimaCorrida(BOT_COLS);
      if (u && u.id !== BP.prevId) { BP.id = u.id; BP.prevId = null; }
      else {
        if ((Date.now() - BP.desde) > 45000) {
          botFin(); paintInfo();
          banner('err', '<b>El bot no arrancó.</b> Si Chrome preguntó «¿Abrir LumenBot?», aceptalo (tildá “Permitir siempre”). Si es la primera vez en esta PC, hay que correr una vez <code>Instalar-Lumenpanel.ps1</code> (registra <code>lumeninformes://</code>). <button class="btn ghost" type="button" data-act="reintentar">Reintentar</button>');
        }
        return;
      }
    }
    const r = await sbQuery('bot_corridas', 'id=eq.' + BP.id + '&select=' + BOT_COLS);
    const c = r && r[0]; if (!c) return;
    if (c.estado === 'terminada') { const id = c.id; botFin(); await traerDatos(id); return; }
    if (c.estado === 'error') { botFin(); paintInfo(); banner('err', '<b>El bot no pudo actualizar:</b> ' + esc(c.mensaje || 'error desconocido')); return; }
    if (c.estado === 'cancelada') { botFin(); paintInfo(); banner('warn', 'Actualización cancelada.'); return; }
    if (c.estado !== 'esperando_login' && c.actualizada && (Date.now() - new Date(c.actualizada).getTime()) > 120000) {
      botFin(); paintInfo(); banner('err', '<b>El bot dejó de responder</b> (sin señales hace más de 2 minutos). Volvé a apretar Actualizar.'); return;
    }
    botPinta(c);
  } catch (e) { console.warn('[panel-medico] bot', e); }
  finally { BP.enTick = false; }
}
function botPinta(c){
  const pct = c.progreso != null ? Math.max(0, Math.min(100, c.progreso)) : null;
  const esperaLogin = c.estado === 'esperando_login';
  const txt = esperaLogin ? 'Esperando tu inicio de sesión…' : ((c.etapa || 'Trabajando…') + (pct != null ? ' · ' + pct + ' %' : ''));
  $('#updInfo').innerHTML = esc(txt) + (!esperaLogin && c.mensaje ? '<br><span class="mut">' + esc(c.mensaje) + '</span>' : '')
    + (!esperaLogin && pct != null ? '<div class="pbar"><i style="width:' + pct + '%"></i></div>' : '');
  loginBox(c);
}
async function traerDatos(id){
  let inf = null;
  try { const r = await sbQuery('bot_corridas', 'id=eq.' + id + '&select=resumen'); inf = r && r[0] && r[0].resumen && r[0].resumen.informes; }
  catch (e) { console.warn('[panel-medico] datos', e); }
  if (!inf || !Array.isArray(inf.rows)) { paintInfo(); banner('err', '<b>El bot terminó pero no dejó datos.</b> Probá de nuevo.'); return; }
  aplicarDatos(inf, true);
}
function aplicarDatos(inf, avisar){
  S.raw = inf.rows; S.updatedAt = inf.ts || Date.now(); S.origen = 'bot'; S.rango = rangoOk(inf.rango);
  guardar(); recalcular(); paintAll(); cargarRevisiones();
  if (avisar) banner(inf.aviso ? 'warn' : 'ok', inf.aviso ? '<b>Actualizado con una advertencia:</b> ' + esc(inf.aviso) : '<b>Actualizado:</b> ' + S.res.total + ' registros pendientes (' + fmtTs(S.updatedAt, true) + ').');
}
/* Al abrir: si hay una lectura más nueva que la guardada en este navegador, se toma; y si hay una corrida andando, se retoma. */
async function sincronizarConBot(){
  try {
    if (!hayCanal() || !(await haySesionSb())) return;
    const r = await sbQuery('bot_corridas', 'bot=eq.' + BOT + '&estado=eq.terminada&order=creada.desc&limit=1&select=resumen');
    const inf = r && r[0] && r[0].resumen && r[0].resumen.informes;
    if (inf && Array.isArray(inf.rows) && inf.ts && inf.ts > (S.updatedAt || 0)) { aplicarDatos(inf, false); banner('', ''); }
    const u = await ultimaCorrida(BOT_COLS);
    if (!UI.busy && corridaViva(u)) {
      BP.id = u.id; BP.prevId = null; BP.desde = Date.now();
      setBusy('Retomando la corrida en curso…');
      clearInterval(BP.timer); BP.timer = setInterval(botTick, 2000); botTick();
    }
    await cargarRevisiones();
    const ur = await ultimaCorrida(BOT_COLS, REV_BOT);          // ¿hay un circuito de revisión andando?
    if (!RV.activo && !UI.busy && corridaViva(ur) && ur.estado !== 'listo_para_aplicar') {
      RV.activo = true; RV.id = ur.id; RV.prevId = null; RV.cola = null; RV.enviado = true; RV.desde = Date.now();
      paintRevBar(); clearInterval(RV.timer); RV.timer = setInterval(rvTick, 2000); rvTick();
    }
  } catch (e) { /* sin canal: queda lo guardado en este navegador */ }
}

/* Con la pestaña abierta: cada minuto (y al volver a la pestaña) se fija si hay una lectura terminada más nueva
   —p. ej. la que lanzó otra pestaña u otra PC— y la carga sola. Sin esto la pestaña seguía mostrando la lectura vieja
   con las horas recalculadas, y el Excel salía con estudios ya informados. Primero pide solo la hora (liviano). */
const LN = { enCurso: false, ultimo: 0 };
async function buscarLecturaNueva(){
  if (LN.enCurso || UI.busy || RV.activo || BQ.timer || document.hidden) return;
  if (Date.now() - LN.ultimo < 15000) return;                  // foco + intervalo juntos: una sola consulta
  LN.enCurso = true; LN.ultimo = Date.now();
  try {
    if (!hayCanal() || !(await haySesionSb())) return;
    const q = 'bot=eq.' + BOT + '&estado=eq.terminada&order=creada.desc&limit=1';
    const r = await sbQuery('bot_corridas', q + '&select=id,ts:resumen->informes->ts');
    const c = r && r[0], ts = c && Number(c.ts);
    if (!ts || ts <= (S.updatedAt || 0)) return;
    const d = await sbQuery('bot_corridas', 'id=eq.' + c.id + '&select=resumen');
    const inf = d && d[0] && d[0].resumen && d[0].resumen.informes;
    if (!inf || !Array.isArray(inf.rows) || !(Number(inf.ts) > (S.updatedAt || 0)) || UI.busy || RV.activo || BQ.timer) return;
    aplicarDatos(inf, false);
    banner('ok', '<b>Se cargó la lectura nueva del visor</b> (' + fmtTs(S.updatedAt, true) + '): ' + S.res.total + ' registros pendientes.');
  } catch (e) { console.warn('[panel-medico] lectura nueva', e); }
  finally { LN.enCurso = false; }
}

/* ───── circuito de REVISIÓN (PLAY) ─────
   PLAY lanza el bot local (lumenrevision://): abre el visor, busca cada N° de acceso de la cola y muestra el cartel
   SIN INFORMAR / PRELIMINAR / BLOQUEADO / INFORMADO / ERROR DE CARGA. Cada clic se guarda en Supabase (informes_revision); acá se ve en vivo. */
const REV_BOT = 'revision', REV_PROTO = 'lumenrevision://iniciar';
const RV = { activo: false, id: null, prevId: null, timer: null, desde: 0, enTick: false, cola: null, enviado: false, ultimaTabla: 0, actual: '', seguir: false };
async function cargarRevisiones(){
  try {
    if (!hayCanal() || !(await haySesionSb())) return false;
    const ordenes = Array.from(new Set(S.rows.filter(r => r.numerico).map(r => r.acc)));
    const cols = 'acceso,resultado,observacion,firma,fecha_estudio,descripcion,revisado_en,veces', rev = {};
    if (ordenes.length) {
      for (let i = 0; i < ordenes.length; i += 300) {
        const rr = await sbQuery('informes_revision', 'acceso=in.(' + ordenes.slice(i, i + 300).join(',') + ')&select=' + cols);
        (rr || []).forEach(x => { rev[x.acceso] = x; });
      }
    }
    S.rev = rev; guardarRev(); aplicarRev(); paintDetalle();
    return true;
  } catch (e) { console.warn('[panel-medico] revisiones', e); return false; }
}
function rvFin(){
  clearInterval(RV.timer); RV.timer = null; RV.id = null; RV.prevId = null; RV.activo = false; RV.cola = null; RV.actual = ''; RV.seguir = false;
  $('#btnUpd').disabled = UI.busy; paintRevBar(); paintDetalle();
}
async function play(){
  if (RV.activo || UI.busy || BQ.timer || ocupadoInf()) return;
  banner('', '');
  const cola = armarCola();
  if (!cola.length) { banner('warn', 'No hay accesos <b>por revisar</b> en la vista actual del Detalle. Cambiá los filtros (por ejemplo “Revisión: Todo”) o actualizá los datos.'); return; }
  if (!hayCanal() || !(await haySesionSb())) {
    banner('warn', '<b>Tu sesión de Lumen no está conectada al servidor.</b> Cerrá sesión, volvé a entrar a Lumen y abrí el Panel médico de nuevo (el circuito se maneja desde una sesión con permisos de administración).');
    return;
  }
  let u = null;
  try { u = await ultimaCorrida(BOT_COLS, REV_BOT); }
  catch (e) { banner('err', '<b>No pude consultar el canal del bot.</b> ' + esc(e && e.message || e)); return; }
  RV.activo = true; RV.cola = cola; RV.enviado = false; RV.enTick = false;
  $('#btnUpd').disabled = true; paintRevBar();
  if (corridaViva(u)) {                         // ya hay un circuito abierto: se usa esa ventana
    RV.id = u.id; RV.prevId = null;
    $('#revInfo').textContent = 'Retomando el circuito en curso…';
  } else {
    RV.id = null; RV.prevId = u ? u.id : null; RV.desde = Date.now();
    $('#revInfo').textContent = 'Abriendo el visor…';
    try { window.location.href = REV_PROTO; } catch (e) { console.warn('protocolo lumenrevision no disponible:', e); }
  }
  clearInterval(RV.timer); RV.timer = setInterval(rvTick, 2000); rvTick();
}
async function detener(){
  if (!RV.activo || !RV.id) return;
  $('#btnStop').disabled = true;
  await botComando('cancelar', null, RV.id);
  $('#revInfo').textContent = 'Deteniendo el circuito…';
}
async function rvTick(){
  if (RV.enTick) return;
  RV.enTick = true;
  try {
    if (!RV.id) {
      const u = await ultimaCorrida(BOT_COLS, REV_BOT);
      if (u && u.id !== RV.prevId) { RV.id = u.id; RV.prevId = null; }
      else {
        if ((Date.now() - RV.desde) > 45000) {
          rvFin();
          banner('err', '<b>El bot de revisión no arrancó.</b> Si Chrome preguntó «¿Abrir LumenBot?», aceptalo (tildá “Permitir siempre”). Si es la primera vez en esta PC, hay que correr una vez <code>Instalar-Lumenpanel.ps1</code> (registra <code>lumenrevision://</code>). <button class="btn ghost" type="button" data-act="reintentar-play">Reintentar</button>');
        }
        return;
      }
    }
    const r = await sbQuery('bot_corridas', 'id=eq.' + RV.id + '&select=' + BOT_COLS);
    const c = r && r[0]; if (!c) return;
    if (c.estado === 'listo_para_aplicar' && !RV.enviado && RV.cola) {        // el visor está listo: se manda la cola
      RV.enviado = true;
      if (!(await botComando('aplicar', { cola: RV.cola }, RV.id))) { RV.enviado = false; }
    }
    if (BOT_FIN.indexOf(c.estado) >= 0) {
      rvFin();
      banner(c.estado === 'error' ? 'err' : c.estado === 'cancelada' ? 'warn' : 'ok', (c.estado === 'error' ? '<b>El circuito falló:</b> ' : '') + esc(c.mensaje || ''));
      await cargarRevisiones();
      return;
    }
    if (c.estado !== 'esperando_login' && c.actualizada && (Date.now() - new Date(c.actualizada).getTime()) > 120000) {
      rvFin(); banner('err', '<b>El bot de revisión dejó de responder</b> (sin señales hace más de 2 minutos). Lo ya revisado quedó guardado. Volvé a apretar PLAY.'); return;
    }
    const m = c.estado === 'aplicando' ? /acceso\s+(\d+)/.exec(c.mensaje || '') : null, ahora = m ? m[1] : '';
    if (ahora !== RV.actual) { RV.actual = ahora; RV.seguir = !!ahora; paintDetalle(); }     // la fila que se está revisando se marca y se sigue en la tabla
    const pct = c.progreso != null ? Math.max(0, Math.min(100, c.progreso)) : null;
    $('#revInfo').innerHTML = '<b>' + esc(c.estado === 'esperando_login' ? 'Ingresá al visor en la ventana que se abrió' : (c.etapa || 'Trabajando…')) + '</b>'
      + (c.mensaje ? '<br><span class="mut">' + esc(c.mensaje) + '</span>' : '')
      + (pct != null && c.estado === 'aplicando' ? '<div class="pbar"><i style="width:' + pct + '%"></i></div>' : '');
    $('#btnStop').disabled = false;
    if (c.estado === 'aplicando' && Date.now() - RV.ultimaTabla > 3500) { RV.ultimaTabla = Date.now(); cargarRevisiones(); }   // las marcas aparecen en vivo
  } catch (e) { console.warn('[panel-medico] revision', e); }
  finally { RV.enTick = false; }
}

/* ───── botón 🔍: buscar un N° de acceso en el visor (host01) ─────
   Usa la ventana del bot de revisión: si ya hay una abierta esperando, le manda la orden «buscar»; si no, la abre
   (login incluido) y recién ahí le manda la búsqueda. Con PLAY o una actualización en marcha no se mezcla. */
const BQ = { id: null, prevId: null, acc: '', timer: null, desde: 0, enTick: false, loginEnviado: null, enviado: false, tEnvio: 0 };
const lupa = (acc) => '<button type="button" class="lupa" data-q="' + esc(acc) + '" title="Buscar este N° de acceso en el visor (host01)">🔍</button>';
const ocupadoInf = () => !!(window.PMINF && window.PMINF.ocupado && window.PMINF.ocupado());
function bqFin(){
  clearInterval(BQ.timer); BQ.timer = null; BQ.id = null; BQ.prevId = null; BQ.enviado = false; BQ.acc = ''; loginBox(null, BQ);
}
async function buscarAcceso(acc){
  acc = String(acc || '').trim();
  if (!/^\d{5,12}$/.test(acc)) return;
  if (UI.busy || RV.activo || ocupadoInf()) { banner('warn', 'Hay un bot trabajando ahora (actualización, ▶ PLAY o lectura de informados). Esperá a que termine para buscar en el visor.'); return; }
  if (BQ.timer) { BQ.acc = acc; BQ.enviado = false; banner('info', 'Preparando la ventana del visor… se busca el acceso <b>' + esc(acc) + '</b> apenas esté lista.'); return; }
  if (!hayCanal() || !(await haySesionSb())) {
    banner('warn', '<b>Tu sesión de Lumen no está conectada al servidor.</b> Cerrá sesión, volvé a entrar a Lumen y abrí el Panel médico de nuevo.'); return;
  }
  let u = null;
  try { u = await ultimaCorrida(BOT_COLS, REV_BOT); }
  catch (e) { banner('err', '<b>No pude consultar el canal del bot.</b> ' + esc(e && e.message || e)); return; }
  if (corridaViva(u) && u.estado === 'aplicando') { banner('warn', 'Hay un circuito de revisión en marcha en la ventana del visor. Cuando termine podés buscar desde acá.'); return; }
  BQ.acc = acc; BQ.enviado = false; BQ.enTick = false; BQ.loginEnviado = null; BQ.desde = Date.now();
  if (corridaViva(u)) { BQ.id = u.id; BQ.prevId = null; banner('info', 'Buscando el acceso <b>' + esc(acc) + '</b> en la ventana del visor…'); }
  else {
    BQ.id = null; BQ.prevId = u ? u.id : null;
    banner('info', 'Abriendo el visor para buscar el acceso <b>' + esc(acc) + '</b>…');
    try { window.location.href = REV_PROTO; } catch (e) { console.warn('protocolo lumenrevision no disponible:', e); }
  }
  clearInterval(BQ.timer); BQ.timer = setInterval(bqTick, 2000); bqTick();
}
BQ.tick = () => bqTick();
async function bqTick(){
  if (BQ.enTick || !BQ.timer) return;
  BQ.enTick = true;
  try {
    if (!BQ.id) {
      const u = await ultimaCorrida(BOT_COLS, REV_BOT);
      if (u && u.id !== BQ.prevId) { BQ.id = u.id; BQ.prevId = null; }
      else {
        if ((Date.now() - BQ.desde) > 45000) {
          bqFin();
          banner('err', '<b>El bot de revisión no arrancó.</b> Si Chrome preguntó «¿Abrir LumenBot?», aceptalo (tildá “Permitir siempre”). Si es la primera vez en esta PC, hay que correr una vez <code>Instalar-Lumenpanel.ps1</code>.');
        }
        return;
      }
    }
    const r = await sbQuery('bot_corridas', 'id=eq.' + BQ.id + '&select=' + BOT_COLS);
    const c = r && r[0]; if (!c) return;
    if (BOT_FIN.indexOf(c.estado) >= 0) { bqFin(); banner('warn', 'La ventana del visor se cerró antes de poder buscar. Probá de nuevo.'); return; }
    if (c.estado === 'aplicando') { bqFin(); banner('warn', 'Se empezó un circuito de revisión en esa ventana. Cuando termine podés buscar desde acá.'); return; }
    if (c.estado !== 'esperando_login' && c.actualizada && (Date.now() - new Date(c.actualizada).getTime()) > 120000) {
      bqFin(); banner('err', '<b>El bot de revisión dejó de responder.</b> Probá de nuevo.'); return;
    }
    loginBox(c, BQ);
    if (c.estado === 'esperando_login') { banner('info', 'Ingresá a Visual Médica acá arriba para buscar el acceso <b>' + esc(BQ.acc) + '</b>.'); return; }
    if (c.estado === 'listo_para_aplicar' && !BQ.enviado) {
      BQ.enviado = true; BQ.tEnvio = Date.now();
      if (!(await botComando('buscar', { acceso: BQ.acc }, BQ.id))) { bqFin(); return; }
      banner('info', 'Buscando el acceso <b>' + esc(BQ.acc) + '</b> en el visor…');
      return;
    }
    if (BQ.enviado) {
      const m = c.mensaje || '';
      if (m.indexOf('cceso ' + BQ.acc) >= 0 || m.indexOf('el acceso ' + BQ.acc) >= 0) {
        const a = BQ.acc, bien = /buscado en el visor/.test(m);
        bqFin();
        banner(bien ? 'ok' : 'warn', (bien ? '<b>Listo:</b> ' : '') + esc(m) + (bien ? ' Está en la ventana del visor (host01) que abrió el bot.' : ''));
      } else if (Date.now() - BQ.tEnvio > 90000) { bqFin(); banner('err', 'El bot no confirmó la búsqueda. Mirá la ventana del visor o probá de nuevo.'); }
    }
  } catch (e) { console.warn('[panel-medico] busqueda', e); }
  finally { BQ.enTick = false; }
}

/* Login del visor dentro del panel: la contraseña se cifra acá con la clave pública que publicó el bot
   (RSA-OAEP). Solo el Chromium del bot, en esta PC, puede descifrarla; nunca se guarda en ningún lado. */
function loginBox(c, ctx){
  ctx = ctx || BP;
  const box = $('#botLogin');
  const ver = !!c && c.estado === 'esperando_login' && !!c.clave_publica;
  if (!ver) { if (box.dataset.k) { box.innerHTML = ''; box.dataset.k = ''; } return; }
  const bloq = (c.login_intentos || 0) >= 2, k = c.id + '|' + c.clave_publica.slice(-16) + '|' + bloq;
  if (box.dataset.k !== k) {
    box.dataset.k = k;
    let u = ''; try { u = localStorage.getItem('bp_usuario_visor') || ''; } catch (e) { /* sin storage */ }
    box.innerHTML = '<form class="blogin" id="blForm">'
      + '<div class="t">🔐 Ingresá a Visual Médica</div>'
      + '<div class="s">Usuario y contraseña del visor. Viajan cifrados al bot de esta PC y no se guardan.</div>'
      + (bloq ? '' : '<div class="row"><input id="blU" placeholder="Usuario" autocomplete="username" maxlength="25" value="' + esc(u) + '">'
        + '<input id="blP" type="password" placeholder="Contraseña" autocomplete="current-password" maxlength="40">'
        + '<button class="btn" id="blGo" type="submit">Ingresar</button></div>')
      + '<div class="m" id="blMsg"></div>'
      + '<div class="alt"><button class="btn ghost" type="button" id="blWin">Abrir ventana del visor</button>'
      + '<button class="btn ghost" type="button" id="blCan">Cancelar</button></div></form>';
    $('#blForm').addEventListener('submit', (ev) => botLogin(ev, ctx));
    $('#blWin').addEventListener('click', () => botComando('abrir_ventana', null, null, ctx));
    $('#blCan').addEventListener('click', () => botComando('cancelar', null, null, ctx));
    const f = $(u ? '#blP' : '#blU'); if (f) setTimeout(() => f.focus(), 60);
  }
  $('#blMsg').textContent = c.mensaje || '';
  const b = $('#blGo');
  if (b && b.disabled && ctx.loginEnviado !== null && c.mensaje !== ctx.loginEnviado && !/Ingresando/i.test(c.mensaje || '')) {
    b.disabled = false; b.textContent = 'Ingresar'; ctx.loginEnviado = null;
    const pp = $('#blP'); if (pp) pp.focus();
  }
}
async function botComando(comando, payload, corridaId, ctx){
  ctx = ctx || BP;
  const cid = corridaId || ctx.id;
  if (!cid) return false;
  try {
    const h = await getSBHeaders(); h['Prefer'] = 'return=minimal';
    const r = await fetch(SUPABASE_URL + '/rest/v1/bot_comandos', { method: 'POST', headers: h,
      body: JSON.stringify({ corrida_id: cid, comando: comando, payload: payload || null }) });
    if (!r.ok) { banner('err', 'No se pudo enviar la orden al bot (error ' + r.status + '). Puede que tu usuario no tenga permiso de administración.'); return false; }
  } catch (e) { banner('err', 'No se pudo enviar la orden al bot: ' + esc(e && e.message || e)); return false; }
  if (!corridaId) (ctx.tick || botTick)();
  return true;
}
async function botLogin(ev, ctx){
  ev.preventDefault();
  ctx = ctx || BP;
  const box = $('#botLogin'), k = box.dataset.k;
  let c = null;
  try { const r = await sbQuery('bot_corridas', 'id=eq.' + ctx.id + '&select=' + BOT_COLS); c = r && r[0]; } catch (e) { console.warn('[panel-medico] login/estado', e); }
  if (!c || !c.clave_publica) { console.warn('[panel-medico] login: sin clave publica', ctx.id, c); return; }
  const uEl = $('#blU'), pEl = $('#blP'), b = $('#blGo');
  const u = (uEl.value || '').trim(), pw = pEl.value || '';
  if (!u || !pw) { (u ? pEl : uEl).focus(); return; }
  b.disabled = true; b.textContent = 'Ingresando…';
  try { localStorage.setItem('bp_usuario_visor', u); } catch (e) { /* sin storage */ }
  try {
    const der = Uint8Array.from(atob(c.clave_publica), ch => ch.charCodeAt(0));
    const key = await crypto.subtle.importKey('spki', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const ct = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, new TextEncoder().encode(pw));
    pEl.value = '';
    ctx.loginEnviado = c.mensaje || '';
    const ok = await botComando('login', { usuario: u, clave: btoa(String.fromCharCode(...new Uint8Array(ct))) }, null, ctx);
    if (!ok) { b.disabled = false; b.textContent = 'Ingresar'; ctx.loginEnviado = null; }
  } catch (e) {
    b.disabled = false; b.textContent = 'Ingresar'; ctx.loginEnviado = null;
    banner('err', 'No pude cifrar la contraseña: ' + esc(e && e.message || e));
  }
}

/* ───── arranque ───── */
function irAtras(){
  /* igual que spcdVolverAtras: atrás solo si se llegó desde Lumen; si no, al selector de módulos */
  try { const ref = document.referrer || ''; if (ref && ref.indexOf(location.origin) === 0 && history.length > 1) { history.back(); return; } } catch (e) { /* sigue */ }
  location.href = 'app.html?screen=roles';
}
async function cerrarSesion(){
  try { localStorage.removeItem('spcd_session'); localStorage.removeItem('spcd_operativo_session'); } catch (e) { /* sin storage */ }
  try { if (window.sbAuth && window.sbAuth.auth) await Promise.race([window.sbAuth.auth.signOut({ scope: 'local' }), new Promise(r => setTimeout(r, 3000))]); } catch (e) { /* sin sesión auth */ }
  location.href = 'app.html';
}
function init(){
  initRango();
  cargarGuardado();
  cargarRevGuardada();
  recalcular();
  $('#navAtras').addEventListener('click', irAtras);
  $('#navSalir').addEventListener('click', cerrarSesion);
  try { const sd = localStorage.getItem('spcd_sede'); if (sd) $('#navSede').textContent = sd; } catch (e) { /* queda 'Sede' */ }
  $('#fServ').innerHTML = '<option value="">Todos los servicios</option>' + S.res.servs.map(s => '<option value="'+s+'">'+SERV_LABEL[s]+'</option>').join('');
  ['fServ','fEst','fSem','fPrio','fAcc','fRev','fInf'].forEach(id => $('#'+id).addEventListener('change', paintDetalle));
  $('#btnPlay').addEventListener('click', play);
  $('#btnStop').addEventListener('click', detener);
  $('#fTxt').addEventListener('input', paintDetalle);
  document.querySelectorAll('th.sort').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.k;
    if (UI.sortK === k) UI.sortD = -UI.sortD; else { UI.sortK = k; UI.sortD = 1; }
    paintDetalle();
  }));
  document.querySelectorAll('[data-exp]').forEach(b => b.addEventListener('click', () => exportar(b.dataset.exp)));
  $('#btnAll').addEventListener('click', () => exportar('todo'));
  $('#btnWa').addEventListener('click', enviarWhatsApp);
  $('#btnUpd').addEventListener('click', actualizar);
  $('#vistaPend').addEventListener('click', (e) => { const t = e.target.closest('.lupa'); if (t) buscarAcceso(t.dataset.q); });
  paintAll();
  $('#banner').addEventListener('click', (e) => { const t = e.target.closest('[data-act]'); if (!t) return;
    if (t.dataset.act === 'reintentar') actualizar(); else if (t.dataset.act === 'reintentar-play') play(); });
  if (!S.updatedAt) banner('warn', '<b>Todavía no hay datos.</b> Presioná <b>⟳ Actualizar</b>: el bot lee Visual Médica en segundo plano (si el visor pide ingreso, lo hacés acá mismo).');
  setInterval(refrescarSemaforo, 60 * 1000);      // los colores avanzan solos con el reloj
  setInterval(buscarLecturaNueva, 60 * 1000);     // otra pestaña/PC actualizó: se toma la lectura nueva
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarLecturaNueva(); });
  window.addEventListener('focus', buscarLecturaNueva);
  sincronizarConBot().then(() => { LN.ultimo = Date.now(); });
}
window.PMBOT = { $, esc, p2, fmtTs, banner, hayCanal, haySesionSb, ultimaCorrida, corridaViva, loginBox, botComando, descargar, sello,
  buscar: buscarAcceso, BOT_COLS, BOT_FIN, ocupado: () => !!(UI.busy || RV.activo || BQ.timer) };
init();
})();
