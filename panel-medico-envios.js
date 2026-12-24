/* Panel médico · pestaña «Envíos»: registro de lo que el agente de WhatsApp mandó (Excel a médicos,
   imagen al jefe, avisos) y cuántas veces se reclamó cada estudio. Solo lectura y solo admin:
   las tablas wa_registro / wa_reclamos las escribe el agente de la PC con la clave de servicio y
   la RLS solo deja leer a administradores. Sin datos de pacientes. Sin handlers inline (CSP estricta). */
(function () {
'use strict';
const A = window.PMBOT;
if (!A) return;
const { $, esc, p2, banner, hayCanal, haySesionSb, descargar } = A;

const E = { rows: [], cargado: false, cargando: false, dest: '', tipo: '', estado: '', desde: '', hasta: '', sel: null };
const TIPO = { medico: 'Imagen médico', jefe: 'Imagen jefe', tramites: 'Excel trámites', aviso: 'Aviso', admin: 'Resumen admin' };
const EST = { enviado: '✓ Enviado', entregado: '✓✓ Entregado', error: '✗ Error', omitido: 'Omitido', espera: '⏳ Esperando actualización' };
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const FMT = new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23' });
function partes(iso){ const o = {}; FMT.formatToParts(new Date(iso)).forEach(x => { o[x.type] = x.value; }); return o; }
function fecha(iso){ if (!iso) return '—'; const o = partes(iso); const wd = DIAS[new Date(o.year + '-' + o.month + '-' + o.day + 'T12:00:00').getDay()]; return wd + ' ' + o.day + '/' + o.month + '/' + o.year; }
function hora(iso, seg){ if (!iso) return ''; const o = partes(iso); return o.hour + ':' + o.minute + (seg ? ':' + o.second : ''); }
function diaISO(iso){ const o = partes(iso); return o.year + '-' + o.month + '-' + o.day; }
const mask = (n) => n ? n.slice(0, 3) + ' ' + n.slice(3, 6) + ' •••• ' + n.slice(-3) : '—';
const accCorto = (a) => /^\d{9,}$/.test(a || '') ? a.slice(0, -2) : (a || '');
const tag = (cls, t) => '<span class="etag ' + cls + '">' + esc(t) + '</span>';
const vez = (n) => '<span class="evez v' + Math.min(n, 3) + '">' + n + '.ª vez</span>';
const edad = (h) => h == null ? '—' : Math.floor(h / 24) + ' d ' + Math.floor(h % 24) + ' h';

async function cargar(){
  if (E.cargando) return;
  E.cargando = true;
  $('#envInfo').innerHTML = '<span class="mut">Cargando…</span>';
  try {
    if (!hayCanal() || !(await haySesionSb())) { $('#envInfo').innerHTML = '<span class="mut">Sin conexión con el servidor.</span>'; return; }
    E.rows = (await sbQuery('wa_registro', 'select=id,creado,enviado_en,programa,tipo,rol,destinatario,numero,filtro,resumen,mensaje,cantidad,archivo_nombre,lectura_ris,estado,detalle,entregado_en&order=creado.desc&limit=1000')) || [];
    try { const c = (await sbQuery('bot_corridas', 'bot=eq.informes&estado=eq.terminada&order=creada.desc&limit=1&select=creada'))[0]; E.lectura = c ? Date.parse(c.creada) : 0; } catch (e) { E.lectura = 0; }
    E.cargado = true;
    pintar();
  } catch (e) {
    console.warn('[panel-medico] envios', e);
    $('#envInfo').innerHTML = '<span class="mut">No pude leer el registro.</span>';
  } finally { E.cargando = false; }
}

/* Santiago 18/12: un envío de hoy «omitido» por falta de actualización todavía puede salir (hasta las 17:00):
   se muestra «Esperando actualización» y, arriba, el botón «Enviar ahora los pendientes de hoy». */
const PROG = ['medico', 'jefe', 'tramites'];
/* 24/12: el agente también registra como «omitido» a quien no tiene estudios en rojo o no se actualizó a tiempo.
   Esos ya están resueltos: solo espera el que dice «Esperando…», y deja de esperar con cualquier registro posterior. */
const esperando = r => r.estado === 'omitido' && /^Esperando/.test(r.resumen || '');
function enEspera(r){
  if (!esperando(r) || !PROG.includes(r.programa || r.tipo)) return false;
  const hoy = diaISO(new Date().toISOString());
  if (diaISO(r.creado) !== hoy || Number(partes(new Date().toISOString()).hour) >= 17) return false;
  const t = Date.parse(r.creado);
  return !E.rows.some(x => x.destinatario === r.destinatario && !esperando(x) && PROG.includes(x.tipo) && Date.parse(x.enviado_en || x.creado) > t);
}
function pintarPend(){
  const box = $('#envPend'); if (!box) return;
  const l = E.rows.filter(enEspera);
  if (!l.length && !PN.id) { box.hidden = true; return; }
  box.hidden = false;
  const noms = Array.from(new Set(l.map(r => r.destinatario))).join(', ');
  const desde = l.length ? Math.min.apply(null, l.map(r => Date.parse(r.creado))) - 60000 : 0;
  const listo = E.lectura && E.lectura > desde;
  $('#envPendTxt').innerHTML = l.length ? '<b>' + l.length + ' envío' + (l.length > 1 ? 's' : '') + ' de hoy esperan la actualización del panel:</b> ' + esc(noms) + '.' +
    (listo ? ' <span class="mut">Ya hay una lectura del RIS nueva (' + hora(new Date(E.lectura).toISOString()) + ').</span>' : ' <span class="mut">Primero actualizá el panel (pestaña Pendientes, botón Actualizar).</span>') : '';
  const b = $('#btnEnvPend');
  if (!PN.id) { b.disabled = !listo; b.textContent = listo ? '✆ Enviar ahora los pendientes de hoy' : 'Primero actualizá el panel'; }
}
const PN = { id: null, timer: null, desde: 0 };
async function enviarPend(){
  if (PN.id) return;
  const b = $('#btnEnvPend'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Enviando…';
  try {
    const f = await sbInsert('wa_envios', { nombre: 'Pendientes de hoy', tipo: 'pendientes_hoy' });
    PN.id = (Array.isArray(f) ? f[0] : f).id; PN.desde = Date.now();
  } catch (e) { b.disabled = false; pintarPend(); banner('err', '<b>No se pudo crear la orden:</b> ' + esc(e && e.message || e)); return; }
  banner('ok', '<b>Orden enviada al agente de WhatsApp.</b> Esperando que la tome…');
  PN.timer = setInterval(sondearPend, 3000);
}
async function sondearPend(){
  let f = null;
  try { f = (await sbQuery('wa_envios', 'id=eq.' + PN.id + '&select=estado,mensaje'))[0]; } catch (e) { return; }
  if (!f) return;
  const fin = (cls, t) => { clearInterval(PN.timer); PN.id = null; banner(cls, t); E.cargado = false; cargar(); };
  if (f.estado === 'enviado') return fin('ok', '<b>✓ Pendientes de hoy enviados.</b> ' + esc(f.mensaje || ''));
  if (f.estado === 'error' || f.estado === 'vencida') return fin('err', '<b>No se envió.</b> ' + esc(f.mensaje || f.estado));
  if (f.estado === 'enviando') banner('ok', '<b>Enviando por WhatsApp…</b> ' + esc(f.mensaje || ''));
  else if (Date.now() - PN.desde > 30000) banner('warn', '<b>El agente de WhatsApp todavía no tomó la orden.</b> ¿Está prendida la PC y corriendo «Lumen WhatsApp»? La orden queda en espera 30 minutos.');
}

function filtrados(){
  return E.rows.filter(r => {
    const f = r.enviado_en || r.creado;
    if (E.dest && (r.destinatario || '') !== E.dest) return false;
    if (E.tipo && r.tipo !== E.tipo) return false;
    if (E.estado && r.estado !== E.estado) return false;
    if (E.desde && diaISO(f) < E.desde) return false;
    if (E.hasta && diaISO(f) > E.hasta) return false;
    return true;
  });
}

function pintar(){
  const l = filtrados();
  const mes = diaISO(new Date().toISOString()).slice(0, 7);
  const delMes = E.rows.filter(r => r.estado !== 'omitido' && diaISO(r.enviado_en || r.creado).slice(0, 7) === mes);
  $('#envKpis').innerHTML =
    kpi('', 'Envíos este mes', delMes.length) +
    kpi('V', 'Entregados', delMes.filter(r => r.estado === 'entregado').length) +
    kpi('R', 'Sin entregar / error', delMes.filter(r => r.estado === 'enviado' || r.estado === 'error').length) +
    kpi('A', 'Omitidos (sin lectura nueva)', E.rows.filter(r => r.estado === 'omitido' && diaISO(r.creado).slice(0, 7) === mes).length);
  const dests = Array.from(new Set(E.rows.map(r => r.destinatario).filter(Boolean))).sort();
  const sd = $('#envDest');
  sd.innerHTML = '<option value="">Destinatario: todos</option>' + dests.map(d => '<option' + (d === E.dest ? ' selected' : '') + '>' + esc(d) + '</option>').join('');
  $('#envCnt').textContent = l.length + ' de ' + E.rows.length;
  const tb = $('#envTbl tbody');
  if (!l.length) {
    tb.innerHTML = '<tr><td colspan="8" class="mut">' + (E.rows.length ? 'Ningún envío con estos filtros.' : 'Todavía no hay envíos registrados.') + '</td></tr>';
  } else {
    tb.innerHTML = l.map(r => {
      const f = r.enviado_en || r.creado;
      const est = r.estado === 'entregado' ? tag('ent', EST.entregado) + '<div class="mut">' + hora(r.entregado_en) + '</div>'
        : r.estado === 'enviado' ? tag('env', EST.enviado) + '<div class="mut">sin entregar aún</div>'
        : r.estado === 'error' ? tag('err', EST.error) + '<div class="mut">' + esc(r.detalle || '') + '</div>'
        : enEspera(r) ? tag('omi', EST.espera) : tag('omi', EST.omitido);
      const sub = r.filtro ? [r.filtro.servicio, r.filtro.equipo].filter(Boolean).join(' · ') : (r.rol || '');
      return '<tr class="envrow' + (E.sel === r.id ? ' on' : '') + '" data-id="' + esc(r.id) + '">' +
        '<td class="num">' + fecha(f) + '<div class="mut">' + hora(f, true) + '</div></td>' +
        '<td>' + esc(r.destinatario || '— (todos)') + '<div class="mut">' + esc(sub) + '</div></td>' +
        '<td class="num mut">' + mask(r.numero) + '</td>' +
        '<td>' + tag(r.estado === 'omitido' ? 'omi' : (r.tipo === 'jefe' ? 'jefe' : 'tipo'), r.estado === 'omitido' ? 'No enviado' : (TIPO[r.tipo] || r.tipo)) + '</td>' +
        '<td>' + esc(r.resumen || '') + '</td>' +
        '<td class="num">' + (r.cantidad == null ? '—' : r.cantidad) + '</td>' +
        '<td>' + est + '</td>' +
        '<td>' + (r.archivo_nombre ? '<button type="button" class="xbtn envdl" data-id="' + esc(r.id) + '">' + (esImg(r.archivo_nombre) ? '🖼 Ver imagen' : '⬇ Archivo') + '</button>' : '') + '</td></tr>';
    }).join('');
  }
  pintarPend();
  $('#envInfo').innerHTML = E.rows.length ? 'Último registro: <b>' + fecha(E.rows[0].creado) + ' ' + hora(E.rows[0].creado) + '</b>' : '';
}
const kpi = (c, l, n) => '<div class="card kpi ' + c + '"><div class="l">' + esc(l) + '</div><div class="n">' + n + '</div></div>';

async function detalle(id){
  const r = E.rows.find(x => x.id === id); if (!r) return;
  E.sel = id; pintar();
  const box = $('#envDet'); box.hidden = false;
  const f = r.enviado_en || r.creado;
  let h = '<h2>Envío del ' + fecha(f) + ' ' + hora(f) + ' · ' + esc(r.destinatario || 'todos') + (r.numero ? ' <span class="mut">(' + esc(r.numero) + ')</span>' : '') + '</h2>';
  if (r.mensaje) h += '<div class="envmsg">' + esc(r.mensaje).replace(/\n/g, '<br>') + '</div>';
  if (r.lectura_ris) h += '<div class="mut">Datos de la lectura del RIS del ' + fecha(r.lectura_ris) + ' ' + hora(r.lectura_ris) + '.</div>';
  box.innerHTML = h + '<div class="mut">Cargando estudios…</div>';
  let rec = [];
  try { rec = (await sbQuery('wa_reclamos', 'select=acceso,descripcion,prioridad,antiguedad_h,vez&envio_id=eq.' + encodeURIComponent(id) + '&order=vez.desc,antiguedad_h.desc')) || []; } catch (e) {}
  if (!rec.length) { box.innerHTML = h; return; }
  h += '<div class="tw small"><table class="fit"><thead><tr><th>N° acceso</th><th>Estudio</th><th class="num">Antigüedad</th><th>Reclamado</th></tr></thead><tbody>' +
    rec.map(x => '<tr><td class="num"><button type="button" class="linkacc" data-acc="' + esc(x.acceso) + '" data-num="' + esc(r.numero || '') + '">' + esc(accCorto(x.acceso)) + '</button></td><td>' + esc(x.descripcion || '') +
      (x.prioridad ? ' ' + tag('err', x.prioridad) : '') + '</td><td class="num r">' + edad(x.antiguedad_h) + '</td><td>' + vez(x.vez) + '</td></tr>').join('') +
    '</tbody></table></div><div id="envHist"></div>';
  box.innerHTML = h;
}

async function historial(acc, num){
  const el = $('#envHist'); if (!el) return;
  el.innerHTML = '<div class="mut">Cargando historial…</div>';
  let l = [];
  try { l = (await sbQuery('wa_reclamos', 'select=enviado_en,vez,descripcion,envio_id&acceso=eq.' + encodeURIComponent(acc) + (num ? '&numero=eq.' + encodeURIComponent(num) : '') + '&order=enviado_en.asc')) || []; } catch (e) {}
  if (!l.length) { el.innerHTML = ''; return; }
  const est = (id) => (E.rows.find(r => r.id === id) || {}).estado;
  el.innerHTML = '<h3>Estudio ' + esc(accCorto(acc)) + ' · ' + esc(l[0].descripcion || '') + '</h3><div class="envtl">' +
    l.map(x => '<div class="ev"><b>' + x.vez + '.ª vez</b> · ' + fecha(x.enviado_en) + ' ' + hora(x.enviado_en) + ' ' + (est(x.envio_id) === 'entregado' ? tag('ent', EST.entregado) : tag('env', EST.enviado)) + '</div>').join('') +
    '</div><div class="mut">Solo cuentan los envíos que salieron. Cuando el estudio deja de estar en rojo, deja de sumar.</div>';
}

const esImg = (n) => /\.(jpe?g|png)$/i.test(n || '');
let MOD = null;   // { url, nombre } de la imagen abierta en la ventana
function cerrarModal(){
  const m = $('#envModal'); if (m) m.remove();
  if (MOD) { URL.revokeObjectURL(MOD.url); MOD = null; }
  document.removeEventListener('keydown', escModal);
}
function escModal(e){ if (e.key === 'Escape') cerrarModal(); }
function abrirModal(u, nombre, titulo){
  cerrarModal();
  const tipo = /\.png$/i.test(nombre) ? 'image/png' : 'image/jpeg';
  MOD = { url: URL.createObjectURL(new Blob([u], { type: tipo })), nombre };
  const m = document.createElement('div'); m.id = 'envModal'; m.className = 'envmodal';
  m.innerHTML = '<div class="envmodal-box" role="dialog" aria-modal="true" aria-label="Imagen enviada">' +
    '<div class="envmodal-top"><b>' + esc(titulo) + '</b><span class="envmodal-acc">' +
    '<button type="button" class="btn" id="envModalDl">⬇ Descargar</button>' +
    '<button type="button" class="envmodal-x" id="envModalX" aria-label="Cerrar">✕</button></span></div>' +
    '<div class="envmodal-img"><img alt="Imagen enviada" src="' + MOD.url + '"></div></div>';
  m.addEventListener('click', (e) => { if (e.target === m) cerrarModal(); });
  document.body.appendChild(m);
  $('#envModalX').addEventListener('click', cerrarModal);
  $('#envModalDl').addEventListener('click', () => {
    const a = document.createElement('a'); a.href = MOD.url; a.download = MOD.nombre; document.body.appendChild(a); a.click(); a.remove();
  });
  document.addEventListener('keydown', escModal);
  $('#envModalX').focus();
}

async function bajar(id){
  const r = E.rows.find(x => x.id === id); if (!r) return;
  try {
    const f = (await sbQuery('wa_registro', 'select=archivo_b64,archivo_nombre&id=eq.' + encodeURIComponent(id)))[0];
    if (!f || !f.archivo_b64) { banner('warn', 'Ese envío no guardó copia del archivo.'); return; }
    const bin = atob(f.archivo_b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const nombre = f.archivo_nombre || 'envio';
    if (esImg(nombre)) { const t = r.enviado_en || r.creado; abrirModal(u, nombre, (r.destinatario || 'Envío') + ' · ' + fecha(t) + ' ' + hora(t)); return; }
    descargar(u, nombre);
  } catch (e) { banner('err', '<b>No pude abrir el archivo:</b> ' + esc(e && e.message || e)); }
}

/* ───── destinatarios (wa_destinatarios: agregar, editar, activar/desactivar, quitar) ───── */
const ROLES = ['Médico', 'Jefe de servicio', 'Trámites incompletos', 'Administrador'];
const SERVS = ['Ecografía', 'Ecodoppler', 'Ecografía y Ecodoppler', 'Tomografía', 'Rayos X', 'Resonancia', 'Medicina nuclear'];
const EQUIPOS = {
  eco: ['Todos', 'ECOG-DOPP H.ITALIANO IGENCO', 'ECOG-DOPP H.ITALIANO CCUESTA', 'ECOG-DOPP H.ITALIANO RESIDENTE', 'ECOG-DOPP H.ITALIANO LBASTIAS', 'ECOG-DOPP H.ITALIANO AAGUADO', 'ECOG-DOPP H.ITALIAN GUAJARDO'],
  'Rayos X': ['Todos', 'Dra. Saal (lun, mié, vie)', 'Residentes (mar, jue, sáb, dom)'],
  'Tomografía': ['Todos', 'TCMC PHIL.-BRILLANCE 64 HITALI'],
};
const equiposDe = (s) => /^Ecograf|^Ecodoppler/.test(s || '') ? EQUIPOS.eco : (EQUIPOS[s] || ['Todos']);
const RECIBE = { 'Médico': 'Imagen de sus estudios en rojo', 'Jefe de servicio': 'Imagen por médico', 'Trámites incompletos': 'Excel de trámites a recepcionar (admin)', 'Administrador': 'Avisos y resumen de lo enviado' };
const DSEM = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];           // 1=lun … 7=dom
const HDEF = { 'Médico': [[1, 3, 5], '09:00'], 'Jefe de servicio': [[4], '09:00'], 'Trámites incompletos': [[1, 3, 5], '09:00'] };
const programado = (rol) => !!HDEF[rol];
function horarioDe(d){
  const def = HDEF[d.rol] || [[], '09:00'];
  return [(d.dias && d.dias.length ? d.dias : def[0]).map(Number), (d.hora || def[1]).slice(0, 5)];
}
function txtHorario(d){
  if (!programado(d.rol)) return '—';
  const [dias, h] = horarioDe(d);
  return (dias.length ? dias.slice().sort().map(x => DSEM[x - 1]).join(' · ') : 'ningún día') + ' · ' + h;
}
function editHorario(d){
  const on = programado(d.rol), [dias, h] = horarioDe(d);
  return '<td class="d-hor"' + (on ? '' : ' data-off="1"') + '>' + (on ? '<div class="dsem">' + DSEM.map((n, i) =>
    '<label><input type="checkbox" class="d-dia" value="' + (i + 1) + '"' + (dias.includes(i + 1) ? ' checked' : '') + '>' + n + '</label>').join('') +
    '</div><input type="time" class="d-hora" value="' + esc(h) + '" step="300">' : '—') + '</td>';
}
const DS = { rows: [], edit: null };
const opts = (l, v) => l.map(x => '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('');

async function cargarDest(){
  try { DS.rows = (await sbQuery('wa_destinatarios', 'select=id,activo,nombre,numero,rol,servicio,equipo,dias,hora,nota,actualizado&order=rol.asc,nombre.asc')) || []; }
  catch (e) { $('#destTbl tbody').innerHTML = '<tr><td colspan="8" class="mut">No pude leer los destinatarios.</td></tr>'; return; }
  pintarDest();
}
function filaEdit(d){
  const s = d.servicio || '', med = d.rol === 'Médico';
  return '<tr class="dedit" data-id="' + esc(d.id || '') + '">' +
    '<td><input type="checkbox" class="d-act"' + (d.activo !== false ? ' checked' : '') + '></td>' +
    '<td><input type="text" class="d-nom" value="' + esc(d.nombre || '') + '" placeholder="Nombre" maxlength="80"></td>' +
    '<td><input type="text" class="d-num" value="' + esc(d.numero || '') + '" placeholder="549…" maxlength="13" inputmode="numeric"></td>' +
    '<td><select class="d-rol">' + opts(ROLES, d.rol || 'Médico') + '</select></td>' +
    '<td><select class="d-srv"' + (med ? '' : ' disabled') + '>' + (med ? opts(SERVS, s || 'Ecografía') : '<option>—</option>') + '</select></td>' +
    '<td><select class="d-eq"' + (med ? '' : ' disabled') + '>' + (med ? opts(equiposDe(s || 'Ecografía'), d.equipo || 'Todos') : '<option>—</option>') + '</select></td>' +
    editHorario(d) +
    '<td class="dacc"><button type="button" class="btn d-ok">Guardar</button> <button type="button" class="btn ghost d-no">Cancelar</button></td></tr>';
}
function pintarDest(){
  const tb = $('#destTbl tbody');
  let h = DS.rows.map(d => DS.edit === d.id ? filaEdit(d) :
    '<tr class="' + (d.activo ? '' : 'off') + '"><td>' + (d.activo ? tag('ent', 'Activo') : tag('omi', 'Pausado')) + '</td>' +
    '<td>' + esc(d.nombre) + '</td><td class="num">' + esc(d.numero) + '</td>' +
    '<td>' + esc(d.rol) + '<div class="mut">' + esc(RECIBE[d.rol] || '') + '</div></td>' +
    '<td>' + esc(d.servicio || '—') + '</td><td>' + esc(d.equipo || (d.rol === 'Médico' ? 'Todos' : '—')) + '</td>' +
    '<td class="nw">' + esc(txtHorario(d)) + '</td>' +
    '<td class="dacc"><button type="button" class="xbtn d-ed" data-id="' + esc(d.id) + '">Editar</button> ' +
    '<button type="button" class="xbtn d-tg" data-id="' + esc(d.id) + '">' + (d.activo ? 'Pausar' : 'Activar') + '</button> ' +
    '<button type="button" class="xbtn d-del" data-id="' + esc(d.id) + '">Quitar</button></td></tr>').join('');
  if (DS.edit === 'nuevo') h += filaEdit({ rol: 'Médico', activo: true });
  tb.innerHTML = h || '<tr><td colspan="8" class="mut">No hay destinatarios. Agregá el primero.</td></tr>';
  const act = DS.rows.filter(d => d.activo).length;
  $('#destCnt').textContent = act + ' activos de ' + DS.rows.length;
}
async function guardarDest(tr){
  const q = (c) => tr.querySelector(c);
  const rol = q('.d-rol').value, med = rol === 'Médico';
  const eq = med ? q('.d-eq').value : null;
  const d = { activo: q('.d-act').checked, nombre: q('.d-nom').value.trim(), numero: q('.d-num').value.replace(/\D/g, ''), rol: rol,
    servicio: med ? q('.d-srv').value : null, equipo: med && eq && eq !== 'Todos' ? eq : null, dias: null, hora: null };
  if (programado(rol)) {
    d.dias = [...tr.querySelectorAll('.d-dia:checked')].map(x => Number(x.value));
    const h = q('.d-hora') && q('.d-hora').value;
    if (!d.dias.length) { banner('warn', '<b>Elegí al menos un día</b> (o usá «Pausar» para no mandarle nada).'); return; }
    if (!/^\d{2}:\d{2}$/.test(h || '')) { banner('warn', 'Falta la hora de envío.'); return; }
    d.hora = h;
  }
  if (d.nombre.length < 2) { banner('warn', 'Falta el nombre.'); return; }
  if (!/^549\d{10}$/.test(d.numero)) { banner('warn', '<b>Número inválido.</b> Tiene que tener 13 dígitos y empezar con 549 (ej.: 261 555-1234 → 5492615551234).'); return; }
  try {
    if (tr.dataset.id) await sbUpdate('wa_destinatarios', tr.dataset.id, d); else await sbInsert('wa_destinatarios', d);
    DS.edit = null; await cargarDest();
    banner('ok', '<b>Destinatario guardado.</b>');
  } catch (e) { banner('err', '<b>No pude guardar:</b> ' + esc(e && e.message || e)); }
}
async function accionDest(e){
  const b = e.target.closest('button'); const tr = e.target.closest('tr');
  if (!b) return;
  if (b.id === 'btnDestAdd') { DS.edit = 'nuevo'; pintarDest(); return; }
  if (b.classList.contains('d-ed')) { DS.edit = b.dataset.id; pintarDest(); return; }
  if (b.classList.contains('d-no')) { DS.edit = null; pintarDest(); return; }
  if (b.classList.contains('d-ok')) { guardarDest(tr); return; }
  const d = DS.rows.find(x => x.id === b.dataset.id); if (!d) return;
  try {
    if (b.classList.contains('d-tg')) { await sbUpdate('wa_destinatarios', d.id, { activo: !d.activo }); await cargarDest(); }
    if (b.classList.contains('d-del')) {
      if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = '¿Seguro? Quitar'; return; }
      await sbDelete('wa_destinatarios', d.id); await cargarDest();
    }
  } catch (err) { banner('err', '<b>No pude hacer el cambio:</b> ' + esc(err && err.message || err)); }
}
function cambioDest(e){
  const tr = e.target.closest('tr.dedit'); if (!tr) return;
  if (e.target.classList.contains('d-rol')) {
    const med = e.target.value === 'Médico', srv = tr.querySelector('.d-srv'), eq = tr.querySelector('.d-eq');
    srv.disabled = !med; eq.disabled = !med;
    const td = tr.querySelector('.d-hor'); if (td) td.outerHTML = editHorario({ rol: e.target.value });
    srv.innerHTML = med ? opts(SERVS, 'Ecografía') : '<option>—</option>';
    eq.innerHTML = med ? opts(equiposDe('Ecografía'), 'Todos') : '<option>—</option>';
  }
  if (e.target.classList.contains('d-srv')) tr.querySelector('.d-eq').innerHTML = opts(equiposDe(e.target.value), 'Todos');
}

/* ───── interruptor general (wa_config.activo) ───── */
const CFG = { activo: null };
function pintarCfg(){
  const b = $('#btnCfg'); if (!b) return;
  const on = CFG.activo === true;
  b.disabled = CFG.activo === null;
  b.textContent = CFG.activo === null ? 'No pude leer el estado' : on ? 'ENVÍO ACTIVADO' : 'ENVÍO DESACTIVADO';
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
}
async function cargarCfg(){
  try { const r = await sbQuery('wa_config', 'id=eq.1&select=activo,actualizado'); CFG.activo = r && r[0] ? r[0].activo === true : null; }
  catch (e) { CFG.activo = null; }
  pintarCfg();
}
async function toggleCfg(){
  const b = $('#btnCfg'); if (CFG.activo === null) return;
  const nuevo = !CFG.activo;
  if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = nuevo ? '¿Activar? Tocá de nuevo' : '¿Desactivar? Tocá de nuevo'; return; }
  delete b.dataset.conf; b.disabled = true;
  try { await sbUpdate('wa_config', 1, { activo: nuevo, actualizado: new Date().toISOString() }); CFG.activo = nuevo;
    banner('ok', nuevo ? '<b>Envíos programados ACTIVADOS.</b> La PC lo toma en menos de un minuto.' : '<b>Envíos programados DESACTIVADOS.</b> No sale ninguno hasta que lo vuelvas a activar.'); }
  catch (e) { banner('err', '<b>No pude cambiar el interruptor:</b> ' + esc(e && e.message || e)); }
  pintarCfg();
}

/* ───── QR de WhatsApp Web (tabla wa_qr, Santiago 18/12) ─────
   Si el WhatsApp de la PC pide vincularse, el agente publica el QR y acá se muestra y se renueva solo,
   para escanearlo con el celular corporativo sin ir a la PC. Solo lo leen administradores (RLS). */
const QR = { timer: null, pedia: false };
async function sondearQr(){
  const box = $('#envQr'); if (!box || $('#vistaEnv').hidden) return;
  let f = null;
  try { f = (await sbQuery('wa_qr', 'id=eq.1&select=estado,qr_png,detalle,actualizado'))[0]; } catch (e) { return; }
  if (!f || f.estado === 'ok') {
    box.hidden = true;
    if (QR.pedia) { QR.pedia = false; banner('ok', '<b>✓ WhatsApp quedó vinculado.</b> El agente espera un minuto a que termine de sincronizar y sigue con los envíos.'); }
    return;
  }
  box.hidden = false;
  const qr = f.estado === 'pide_qr' && /^[A-Za-z0-9+/=]+$/.test(f.qr_png || '');
  const seg = Math.round((Date.now() - Date.parse(f.actualizado)) / 1000);
  const viejo = qr && seg > 90;
  QR.pedia = qr;
  $('#envQrImg').hidden = !qr; $('#envQrImg').classList.toggle('viejo', viejo);
  if (qr) $('#envQrPng').src = 'data:image/png;base64,' + f.qr_png;
  $('#envQrTit').textContent = qr ? 'WhatsApp pide vincularse' : f.estado === 'numero_incorrecto' ? 'WhatsApp quedó vinculado a otro número' : 'WhatsApp no está disponible en la PC';
  $('#envQrTxt').textContent = f.detalle || '';
  $('#envQrPie').textContent = !qr ? 'No sale ningún envío hasta que se resuelva.' :
    viejo ? 'Este QR ya venció y la PC no lo renovó: ¿está prendida y corriendo «Lumen WhatsApp»?' :
    'El QR se renueva solo. Escanealo únicamente con el celular corporativo: si lo escanea otro teléfono, el agente lo detecta y no envía nada.';
}
function vigilarQr(on){
  clearInterval(QR.timer); QR.timer = null;
  if (on) { sondearQr(); QR.timer = setInterval(sondearQr, 4000); }
}

function mostrar(on){
  $('#vistaEnv').hidden = !on;
  vigilarQr(on);
  $('#tabEnv').classList.toggle('on', on); $('#tabEnv').setAttribute('aria-selected', String(on));
  if (on) {
    $('#vistaPend').hidden = true; $('#vistaInf').hidden = true; $('#toolsPend').hidden = true;
    ['#tabPend', '#tabInf'].forEach(s => { $(s).classList.remove('on'); $(s).setAttribute('aria-selected', 'false'); });
    if (!E.cargado) { cargar(); cargarDest(); cargarCfg(); }
  }
}

async function init(){
  const tab = $('#tabEnv'); if (!tab) return;
  // la pestaña solo aparece para administradores (la RLS igual bloquea a los demás)
  try {
    if (!hayCanal() || !(await haySesionSb())) return;
    const adm = await sbRpc('auth_es_admin', {});
    let ok = adm === true;
    if (!ok) ok = (await sbRpc('auth_puede_modulo', { p_modulo: 'admin', p_niveles: ['edit', 'admin'] })) === true;
    if (!ok) return;
  } catch (e) { return; }
  tab.hidden = false;
  tab.addEventListener('click', () => mostrar(true));
  $('#tabPend').addEventListener('click', () => mostrar(false));
  $('#tabInf').addEventListener('click', () => mostrar(false));
  $('#btnEnvUpd').addEventListener('click', () => { E.cargado = false; cargar(); cargarDest(); cargarCfg(); });
  $('#btnCfg').addEventListener('click', toggleCfg);
  $('#btnEnvPend').addEventListener('click', enviarPend);
  $('#btnCfg').addEventListener('blur', () => { delete $('#btnCfg').dataset.conf; pintarCfg(); });
  $('#destBox').addEventListener('click', accionDest);
  $('#destBox').addEventListener('change', cambioDest);
  $('#envDest').addEventListener('change', (e) => { E.dest = e.target.value; pintar(); });
  $('#envTipo').addEventListener('change', (e) => { E.tipo = e.target.value; pintar(); });
  $('#envEst').addEventListener('change', (e) => { E.estado = e.target.value; pintar(); });
  $('#envDesde').addEventListener('change', (e) => { E.desde = e.target.value; pintar(); });
  $('#envHasta').addEventListener('change', (e) => { E.hasta = e.target.value; pintar(); });
  $('#vistaEnv').addEventListener('click', (e) => {
    if (e.target.closest('#destBox')) return;
    const dl = e.target.closest('.envdl'); if (dl) { e.stopPropagation(); bajar(dl.dataset.id); return; }
    const ac = e.target.closest('.linkacc'); if (ac) { historial(ac.dataset.acc, ac.dataset.num); return; }
    const tr = e.target.closest('tr.envrow'); if (tr) detalle(tr.dataset.id);
  });
}
init();
})();
