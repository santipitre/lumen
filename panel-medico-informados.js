/* Panel médico · pestaña «Informados»: estudios informados por usuario, demora y registro mensual.
   Los datos los lee el bot local (lumeninformados://) del visor y los deja en Supabase (informes_informados / informes_meses);
   acá solo se muestran. Sin handlers inline (CSP estricta). Depende de window.PMBOT (lo publica panel-medico.js). */
(function () {
'use strict';
const A = window.PMBOT;
if (!A) return;
const { $, esc, p2, banner, hayCanal, haySesionSb, ultimaCorrida, corridaViva, loginBox, botComando } = A;
const BOT = 'informados', PROTO = 'lumeninformados://actualizar';
const MES_INICIO = '2026-11';
const TOPE_FILAS = 500;
const MESES_TXT = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const D = { rows: [], meses: [], nombres: {}, cargado: false, cargando: false, mes: '', usr: '', txt: '', sortK: 'fs', sortD: -1, ultima: null };
const IP = { id: null, prevId: null, timer: null, desde: 0, enTick: false, loginEnviado: null, activo: false };

/* ───── formato (hora de Argentina) ───── */
const FMT_AR = new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function partesAR(d){ const o = {}; FMT_AR.formatToParts(d).forEach(x => { o[x.type] = x.value; }); return o; }
function fmtFecha(iso){
  if (!iso) return '—';
  const d = new Date(iso); if (isNaN(d)) return '—';
  const o = partesAR(d); return o.day + '-' + o.month + '-' + o.year + ' ' + o.hour + ':' + o.minute;
}
function mesActual(){ const o = partesAR(new Date()); return o.year + '-' + o.month; }
function mesTxt(m){ const x = /^(\d{4})-(\d{2})$/.exec(m || ''); return x ? MESES_TXT[+x[2] - 1] + ' ' + x[1] : (m || ''); }
function hm(min){
  if (min == null || isNaN(min)) return '—';
  const t = Math.round(min), h = Math.floor(t / 60);
  return h + ':' + p2(t % 60);
}
const nombre = (u) => D.nombres[u] || u;
const accCorto = (a) => /^\d{9,}$/.test(a || '') ? a.slice(0, -2) : (a || '');
const lupa = (acc) => acc ? '<button type="button" class="lupa" data-q="' + esc(acc) + '" title="Buscar este N° de acceso en el visor (host01)">🔍</button>' : '';

/* ───── datos ───── */
async function pagina(tabla, qs){
  const out = [];
  for (let off = 0; off < 100000; off += 1000) {
    const r = await sbQuery(tabla, qs + '&limit=1000&offset=' + off);
    const l = r || []; for (let i = 0; i < l.length; i++) out.push(l[i]);
    if (l.length < 1000) break;
  }
  return out;
}
async function cargar(){
  if (D.cargando) return;
  D.cargando = true;
  $('#infUpdInfo').innerHTML = '<span class="mut">Cargando…</span>';
  try {
    if (!hayCanal() || !(await haySesionSb())) {
      $('#infUpdInfo').innerHTML = '<span class="mut">Sin conexión con el servidor.</span>';
      banner('warn', '<b>Tu sesión de Lumen no está conectada al servidor.</b> Cerrá sesión, volvé a entrar a Lumen y abrí el Panel médico de nuevo.');
      return;
    }
    D.rows = await pagina('informes_informados', 'select=acceso,mes,fecha_estudio,modalidad,descripcion,usuario,fecha_estado,demora_min&estado=eq.FINALIZADO&order=acceso.asc');
    D.meses = (await sbQuery('informes_meses', 'select=mes,cerrado,cerrado_en,motivo,total,pendientes,actualizado&order=mes.asc')) || [];
    const nm = (await sbQuery('informes_medicos_nombres', 'select=usuario,nombre')) || [];
    D.nombres = {}; nm.forEach(x => { if (x.usuario && x.nombre) D.nombres[x.usuario] = x.nombre; });
    const u = await sbQuery('bot_corridas', 'bot=eq.' + BOT + '&estado=eq.terminada&order=creada.desc&limit=1&select=resumen,creada');
    D.ultima = (u && u[0]) ? ((u[0].resumen && u[0].resumen.informados) || { ts: new Date(u[0].creada).getTime() }) : null;
    D.cargado = true;
    if (!D.mes || (D.mes && !D.rows.some(r => r.mes === D.mes) && !D.meses.some(m => m.mes === D.mes))) D.mes = mesPorDefecto();
    pintar();
  } catch (e) {
    console.warn('[panel-medico] informados', e);
    $('#infUpdInfo').innerHTML = '<span class="mut">No pude leer los datos.</span>';
    banner('err', '<b>No pude leer los informados:</b> ' + esc(e && e.message || e));
  } finally { D.cargando = false; }
}
function mesPorDefecto(){
  const ms = mesesTodos(), act = mesActual();
  return ms.indexOf(act) >= 0 ? act : (ms.length ? ms[ms.length - 1] : '');
}
function mesesTodos(){
  const s = new Set(); D.rows.forEach(r => { if (r.mes) s.add(r.mes); }); D.meses.forEach(m => s.add(m.mes));
  return Array.from(s).filter(m => m >= MES_INICIO).sort();
}

/* ───── agregación ───── */
function enAlcance(){ return D.rows.filter(r => !D.mes || r.mes === D.mes); }
function agrupar(rows){
  const g = {};
  rows.forEach(r => {
    const u = r.usuario || '(sin usuario)'; const x = g[u] || (g[u] = { u, n: 0, dems: [] });
    x.n++; if (r.demora_min != null) x.dems.push(+r.demora_min);
  });
  return Object.keys(g).map(k => { const x = g[k]; x.avg = prom(x.dems); x.med = mediana(x.dems); return x; }).sort((a, b) => b.n - a.n || a.u.localeCompare(b.u));
}
const prom = (l) => l.length ? l.reduce((s, v) => s + v, 0) / l.length : null;
function mediana(l){
  if (!l.length) return null;
  const s = l.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/* ───── pintado ───── */
function pintar(){
  pintarInfo(); pintarSelects(); pintarKpis(); pintarMeses(); pintarCards(); pintarMatriz(); pintarLista();
}
function pintarInfo(){
  if (IP.activo) return;
  const u = D.ultima;
  $('#infUpdInfo').innerHTML = u && u.ts
    ? 'Última lectura: <b>' + esc(fmtFecha(new Date(u.ts).toISOString())) + '</b>' + (u.nuevos != null ? ' · ' + u.nuevos + ' nuevos' : '') + (u.aviso ? '<br><span class="mut">⚠ ' + esc(u.aviso) + '</span>' : '')
    : 'Todavía no hay lecturas<br>Presioná <b>Actualizar informados</b> para leer el visor';
  const act = mesActual(), ab = D.meses.filter(m => !m.cerrado).map(m => m.mes).sort()[0] || act;
  $('#infChips').innerHTML = [['Fecha', 'desde 01-' + p2(+ab.slice(5)) + '-' + ab.slice(0, 4) + ' → hoy'], ['Centro', 'H. ITALIANO'], ['Informes', 'Sin informar · Preliminar · Audio · Finalizado'], ['Quién cuenta', 'el que finalizó']]
    .map(([k, v]) => '<span class="chip">' + k + ': <b>' + esc(v) + '</b></span>').join('');
}
/* Los <select> solo se rehacen cuando cambia su lista (no mientras la persona está eligiendo en ellos). */
function llenar(sel, key, html, valor){
  if (sel.dataset.k !== key) { sel.innerHTML = html; sel.dataset.k = key; }
  sel.value = valor;
}
function pintarSelects(){
  const ms = mesesTodos();
  llenar($('#infMes'), ms.join(','), '<option value="">Todos los meses</option>' + ms.slice().reverse().map(m => '<option value="' + m + '">' + esc(mesTxt(m)) + '</option>').join(''), D.mes);
  const us = agrupar(enAlcance());
  D.usr = us.some(x => x.u === D.usr) ? D.usr : '';
  llenar($('#infUsr'), D.mes + '|' + us.map(x => x.u).join(',') + '|' + JSON.stringify(D.nombres), '<option value="">Todos los usuarios</option>' + us.map(x => '<option value="' + esc(x.u) + '">' + esc(nombre(x.u)) + (D.nombres[x.u] ? ' (' + esc(x.u) + ')' : '') + '</option>').join(''), D.usr);
}
function kpi(cls, l, n, h){ return '<div class="card kpi ' + cls + '"><div class="l">' + l + '</div><div class="n">' + n + '</div><div class="h">' + h + '</div></div>'; }
function pintarKpis(){
  const rows = enAlcance(), us = agrupar(rows), dems = rows.filter(r => r.demora_min != null).map(r => +r.demora_min);
  const ms = D.meses.filter(m => !D.mes || m.mes === D.mes), tot = ms.reduce((s, m) => s + (m.total || 0), 0), pen = ms.reduce((s, m) => s + (m.pendientes || 0), 0);
  const pct = tot ? Math.round(100 * (tot - pen) / tot) : null;
  $('#infKpis').innerHTML = kpi('', 'Informados', rows.length, D.mes ? esc(mesTxt(D.mes)) : 'todos los meses')
    + kpi('', 'Usuarios que informaron', us.length, 'con al menos 1 estudio finalizado')
    + kpi('', 'Demora promedio', hm(prom(dems)) + (dems.length ? ' hs' : ''), 'estudio → finalizado')
    + kpi('', 'Demora mediana', hm(mediana(dems)) + (dems.length ? ' hs' : ''), 'la mitad se informa antes de esto')
    + kpi(pct === 100 ? 'V' : '', 'Del mes', pct == null ? '—' : pct + ' %', pct == null ? 'sin datos del mes' : (tot - pen) + ' de ' + tot + ' finalizados' + (pen ? ' · faltan ' + pen : ''));
}
function pintarMeses(){
  const act = mesActual();
  $('#infMesesNota').textContent = D.meses.length ? '· se cierra al 100 % o a mano' : '';
  if (!D.meses.length) { $('#infMeses').innerHTML = '<span class="mut">Todavía no hay meses leídos.</span>'; return; }
  $('#infMeses').innerHTML = D.meses.map(m => {
    const tot = m.total || 0, pen = m.pendientes || 0, ok = tot - pen, pct = tot ? Math.round(100 * ok / tot) : 0;
    const motivo = m.cerrado ? (m.motivo === 'manual' ? 'cerrado a mano' : 'cerrado al 100 %') + (m.cerrado_en ? ' el ' + fmtFecha(m.cerrado_en).slice(0, 10) : '') : (m.mes === act ? 'mes en curso' : (pen ? 'faltan ' + pen + ' por finalizar' : 'listo para cerrar'));
    return '<div class="mes' + (m.cerrado ? ' cerrado' : '') + '"><div class="mt"><span>' + esc(mesTxt(m.mes)) + '</span><span class="est ' + (m.cerrado ? 'ce' : 'ab') + '">' + (m.cerrado ? 'CERRADO' : 'ABIERTO') + '</span></div>'
      + '<div class="mb">' + ok + ' de ' + tot + ' finalizados (' + pct + ' %) · ' + esc(motivo) + '</div><div class="pbar"><i style="width:' + pct + '%"></i></div>'
      + (m.cerrado ? '<button class="btn ghost" type="button" data-reabrir="' + esc(m.mes) + '">Reabrir</button>'
        : (m.mes < act ? '<button class="btn ghost" type="button" data-cerrar="' + esc(m.mes) + '">Cerrar mes</button>' : '')) + '</div>';
  }).join('');
}
function pintarCards(){
  const us = agrupar(enAlcance());
  if (!us.length) { $('#infCards').innerHTML = '<span class="mut">Sin estudios informados en este período.</span>'; return; }
  const max = us[0].n;
  $('#infCards').innerHTML = us.map(x => '<button type="button" class="ucard' + (D.usr === x.u ? ' on' : '') + '" data-u="' + esc(x.u) + '">'
    + '<div class="un" title="' + esc(nombre(x.u)) + '">' + esc(nombre(x.u)) + '</div><div class="uc">' + (D.nombres[x.u] ? esc(x.u) : 'usuario') + '</div>'
    + '<div class="un2"><span class="big">' + x.n + '</span><span class="lbl">informados</span></div>'
    + '<div class="avg">Promedio <b>' + hm(x.avg) + ' hs</b> · mediana ' + hm(x.med) + '</div>'
    + '<div class="pbar"><i style="width:' + Math.round(100 * x.n / max) + '%"></i></div></button>').join('');
}
function matriz(){
  const ms = mesesTodos().filter(m => D.rows.some(r => r.mes === m));
  const por = {}; D.rows.forEach(r => { const u = r.usuario || '(sin usuario)'; ((por[u] = por[u] || {})[r.mes] = por[u][r.mes] || []).push(r); });
  const us = Object.keys(por).map(u => { const t = [].concat(...Object.keys(por[u]).map(m => por[u][m])); return { u, rows: t, n: t.length }; }).sort((a, b) => b.n - a.n || a.u.localeCompare(b.u));
  return { ms, por, us };
}
function pintarMatriz(){
  const { ms, por, us } = matriz();
  if (!us.length) { $('#infMatriz').innerHTML = '<span class="mut">Sin datos todavía.</span>'; return; }
  const cel = (rows) => rows && rows.length ? rows.length + '<small>' + hm(prom(rows.filter(r => r.demora_min != null).map(r => +r.demora_min))) + ' hs</small>' : '<span class="mut">·</span>';
  let h = '<table class="mx"><thead><tr><th>Usuario</th>' + ms.map(m => '<th class="n">' + esc(mesTxt(m)) + '<small>informados · prom.</small></th>').join('') + '<th class="n">Total<small>informados · prom.</small></th></tr></thead><tbody>';
  us.forEach(x => { h += '<tr><td>' + esc(nombre(x.u)) + (D.nombres[x.u] ? ' <span class="mut">' + esc(x.u) + '</span>' : '') + '</td>' + ms.map(m => '<td class="n">' + cel(por[x.u][m]) + '</td>').join('') + '<td class="n">' + cel(x.rows) + '</td></tr>'; });
  const todos = D.rows;
  h += '<tr class="tot"><td>Total</td>' + ms.map(m => '<td class="n">' + cel(todos.filter(r => r.mes === m)) + '</td>').join('') + '<td class="n">' + cel(todos) + '</td></tr></tbody></table>';
  $('#infMatriz').innerHTML = h;
}
function filtrados(){
  const t = D.txt.trim().toLowerCase();
  const rows = enAlcance().filter(r => (!D.usr || (r.usuario || '(sin usuario)') === D.usr) && (!t || (r.descripcion || '').toLowerCase().includes(t) || (r.acceso || '').includes(t)));
  const K = { fe: r => r.fecha_estudio || '', acc: r => r.acceso || '', desc: r => (r.descripcion || '').toLowerCase(), mod: r => r.modalidad || '', usr: r => nombre(r.usuario || '').toLowerCase(), fs: r => r.fecha_estado || '', dem: r => r.demora_min == null ? -1 : +r.demora_min };
  const f = K[D.sortK] || K.fs, d = D.sortD;
  return rows.sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * d; });
}
function pintarLista(){
  const rows = filtrados(), vis = rows.slice(0, TOPE_FILAS);
  $('#infCnt').textContent = rows.length + ' estudios' + (rows.length > TOPE_FILAS ? ' · se muestran los primeros ' + TOPE_FILAS + ' (el Excel trae todos)' : '');
  $('#infTbl tbody').innerHTML = vis.map(r => '<tr><td class="dt">' + esc(fmtFecha(r.fecha_estudio)) + '</td>'
    + '<td>' + esc(accCorto(r.acceso)) + lupa(accCorto(r.acceso)) + '</td>'
    + '<td class="desc">' + (r.descripcion ? esc(r.descripcion) : '<span class="mut">(sin descripción)</span>') + '</td>'
    + '<td>' + esc(r.modalidad || '') + '</td><td>' + esc(nombre(r.usuario || '')) + '</td><td class="dt">' + esc(fmtFecha(r.fecha_estado)) + '</td>'
    + '<td class="num ed">' + hm(r.demora_min) + ' hs</td></tr>').join('') || '<tr><td colspan="7" class="mut">Sin estudios para mostrar.</td></tr>';
}

/* ───── meses: cerrar / reabrir ───── */
async function patchMes(mes, body){
  const h = await getSBHeaders(); h['Prefer'] = 'return=minimal';
  const r = await fetch(SUPABASE_URL + '/rest/v1/informes_meses?mes=eq.' + encodeURIComponent(mes), { method: 'PATCH', headers: h, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('error ' + r.status + ' (¿tu usuario tiene permiso de administración?)');
}
async function cerrarMes(mes){
  const m = D.meses.find(x => x.mes === mes); if (!m) return;
  const pen = m.pendientes || 0;
  if (!window.confirm('¿Cerrar ' + mesTxt(mes) + '?' + (pen ? '\n\nTodavía hay ' + pen + ' estudios sin finalizar: no se van a seguir leyendo.' : '') + '\n\nLa próxima lectura arranca el día 1 del mes siguiente.')) return;
  try { await patchMes(mes, { cerrado: true, cerrado_en: new Date().toISOString(), motivo: 'manual' }); banner('ok', '<b>' + esc(mesTxt(mes)) + ' cerrado.</b>'); await cargar(); }
  catch (e) { banner('err', '<b>No pude cerrar el mes:</b> ' + esc(e && e.message || e)); }
}
async function reabrirMes(mes){
  if (!window.confirm('¿Reabrir ' + mesTxt(mes) + '?\n\nLa próxima lectura vuelve a empezar desde el día 1 de ese mes (lo ya leído no se repite).')) return;
  try { await patchMes(mes, { cerrado: false, cerrado_en: null, motivo: null }); banner('ok', '<b>' + esc(mesTxt(mes)) + ' reabierto.</b>'); await cargar(); }
  catch (e) { banner('err', '<b>No pude reabrir el mes:</b> ' + esc(e && e.message || e)); }
}

/* ───── Excel ───── */
function exportar(){
  const us = agrupar(enAlcance()), { ms, por, us: usAll } = matriz(), det = filtrados();
  const hojas = [
    { name: 'Por usuario', cols: [{ h: 'Usuario', w: 14 }, { h: 'Nombre', w: 32 }, { h: 'Informados', w: 12 }, { h: 'Demora promedio (h:mm)', w: 22 }, { h: 'Demora mediana (h:mm)', w: 22 }, { h: 'Promedio (min)', w: 14 }],
      rows: us.map(x => [x.u, D.nombres[x.u] || '', x.n, hm(x.avg), hm(x.med), x.avg == null ? '' : Math.round(x.avg)]) },
    { name: 'Mes a mes', cols: [{ h: 'Usuario', w: 14 }, { h: 'Nombre', w: 32 }].concat(ms.map(m => ({ h: mesTxt(m) + ' (informados)', w: 22 })), ms.map(m => ({ h: mesTxt(m) + ' (prom. h:mm)', w: 22 })), [{ h: 'Total', w: 10 }]),
      rows: usAll.map(x => [x.u, D.nombres[x.u] || ''].concat(ms.map(m => (por[x.u][m] || []).length), ms.map(m => hm(prom((por[x.u][m] || []).filter(r => r.demora_min != null).map(r => +r.demora_min)))), [x.n])) },
    { name: 'Detalle', cols: [{ h: 'Fecha del estudio', w: 18 }, { h: 'N° acceso (sin 2 últ. dígitos)', w: 22 }, { h: 'Descripción', w: 50 }, { h: 'Modalidad', w: 11 }, { h: 'Usuario', w: 14 }, { h: 'Nombre', w: 32 }, { h: 'Finalizado', w: 18 }, { h: 'Demora (h:mm)', w: 14 }, { h: 'Demora (min)', w: 13 }],
      rows: det.map(r => [fmtFecha(r.fecha_estudio), accCorto(r.acceso), r.descripcion || '', r.modalidad || '', r.usuario || '', D.nombres[r.usuario] || '', fmtFecha(r.fecha_estado), hm(r.demora_min), r.demora_min == null ? '' : +r.demora_min]) }
  ];
  A.descargar(PMXLSX.build(hojas), 'panel-medico_informados_' + (D.mes || 'todos') + '_' + A.sello() + '.xlsx');
}

/* ───── bot: «Actualizar informados» (mismo sistema que Actualizar: segundo plano, login acá mismo) ───── */
const ocupado = () => IP.activo;
function setBusy(texto){
  IP.activo = true;
  const b = $('#btnInfUpd'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Actualizando…';
  $('#btnInfStop').hidden = false; $('#btnInfStop').disabled = false;
  if (texto) $('#infUpdInfo').innerHTML = esc(texto);
}
function clearBusy(){
  IP.activo = false;
  const b = $('#btnInfUpd'); b.disabled = false; b.innerHTML = '⟳ Actualizar informados';
  $('#btnInfStop').hidden = true;
}
function ipFin(){ clearInterval(IP.timer); IP.timer = null; IP.id = null; IP.prevId = null; loginBox(null, IP); clearBusy(); }
async function actualizar(){
  if (IP.activo) return;
  if (A.ocupado()) { banner('warn', 'Hay otro bot trabajando ahora (actualización de pendientes, ▶ PLAY o una búsqueda). Esperá a que termine.'); return; }
  banner('', ''); loginBox(null, IP);
  setBusy('Buscando el bot…');
  if (!hayCanal() || !(await haySesionSb())) {
    clearBusy(); pintarInfo();
    banner('warn', '<b>Tu sesión de Lumen no está conectada al servidor.</b> Cerrá sesión, volvé a entrar a Lumen y abrí el Panel médico de nuevo (el bot se maneja desde una sesión con permisos de administración).');
    return;
  }
  let u = null;
  try { u = await ultimaCorrida(A.BOT_COLS, BOT); }
  catch (e) { clearBusy(); pintarInfo(); banner('err', '<b>No pude consultar el canal del bot.</b> ' + esc(e && e.message || e)); return; }
  IP.loginEnviado = null;
  if (corridaViva(u)) { IP.id = u.id; IP.prevId = null; $('#infUpdInfo').textContent = 'Retomando la lectura en curso…'; }
  else {
    IP.id = null; IP.prevId = u ? u.id : null; IP.desde = Date.now();
    $('#infUpdInfo').textContent = 'Iniciando el bot…';
    try { window.location.href = PROTO; } catch (e) { console.warn('protocolo lumeninformados no disponible:', e); }
  }
  clearInterval(IP.timer); IP.timer = setInterval(ipTick, 2000); ipTick();
}
IP.tick = () => ipTick();
async function ipTick(){
  if (IP.enTick) return;
  IP.enTick = true;
  try {
    if (!IP.id) {
      const u = await ultimaCorrida(A.BOT_COLS, BOT);
      if (u && u.id !== IP.prevId) { IP.id = u.id; IP.prevId = null; }
      else {
        if ((Date.now() - IP.desde) > 45000) {
          ipFin(); pintarInfo();
          banner('err', '<b>El bot no arrancó.</b> Si Chrome preguntó «¿Abrir LumenBot?», aceptalo (tildá “Permitir siempre”). Si es la primera vez, hay que correr una vez <code>Instalar-Lumenpanel.ps1</code> (registra <code>lumeninformados://</code>).');
        }
        return;
      }
    }
    const r = await sbQuery('bot_corridas', 'id=eq.' + IP.id + '&select=' + A.BOT_COLS);
    const c = r && r[0]; if (!c) return;
    if (c.estado === 'terminada') { const id = c.id; ipFin(); await terminada(id); return; }
    if (c.estado === 'error') { ipFin(); pintarInfo(); banner('err', '<b>El bot no pudo leer los informados:</b> ' + esc(c.mensaje || 'error desconocido')); return; }
    if (c.estado === 'cancelada') { ipFin(); pintarInfo(); banner('warn', 'Lectura cancelada. Lo ya leído quedó guardado.'); cargar(); return; }
    if (c.estado !== 'esperando_login' && c.actualizada && (Date.now() - new Date(c.actualizada).getTime()) > 120000) {
      ipFin(); pintarInfo(); banner('err', '<b>El bot dejó de responder</b> (sin señales hace más de 2 minutos). Volvé a apretar Actualizar informados.'); return;
    }
    pinta(c);
  } catch (e) { console.warn('[panel-medico] informados bot', e); }
  finally { IP.enTick = false; }
}
function pinta(c){
  const pct = c.progreso != null ? Math.max(0, Math.min(100, c.progreso)) : null, espera = c.estado === 'esperando_login';
  const txt = espera ? 'Esperando tu inicio de sesión…' : ((c.etapa || 'Trabajando…') + (pct != null ? ' · ' + pct + ' %' : ''));
  $('#infUpdInfo').innerHTML = esc(txt) + (!espera && c.mensaje ? '<br><span class="mut">' + esc(c.mensaje) + '</span>' : '')
    + (!espera && pct != null ? '<div class="pbar"><i style="width:' + pct + '%"></i></div>' : '');
  loginBox(c, IP);
}
async function terminada(id){
  let inf = null;
  try { const r = await sbQuery('bot_corridas', 'id=eq.' + id + '&select=resumen'); inf = r && r[0] && r[0].resumen && r[0].resumen.informados; }
  catch (e) { console.warn('[panel-medico] informados resumen', e); }
  await cargar();
  if (!inf) { banner('warn', 'El bot terminó pero no dejó el resumen. Los datos se leyeron igual desde el servidor.'); return; }
  banner(inf.aviso ? 'warn' : 'ok', inf.aviso ? '<b>Actualizado con una advertencia:</b> ' + esc(inf.aviso) : '<b>Actualizado:</b> ' + inf.nuevos + ' informados nuevos (' + inf.leidos + ' estudios revisados).');
}
async function detener(){
  if (!IP.activo || !IP.id) return;
  $('#btnInfStop').disabled = true;
  await botComando('cancelar', null, IP.id, IP);
  $('#infUpdInfo').textContent = 'Deteniendo la lectura…';
}
async function reanudar(){
  try {
    if (!hayCanal() || !(await haySesionSb())) return;
    const u = await ultimaCorrida(A.BOT_COLS, BOT);
    if (!IP.activo && !A.ocupado() && corridaViva(u)) {
      IP.id = u.id; IP.prevId = null; IP.desde = Date.now(); IP.loginEnviado = null;
      setBusy('Retomando la lectura en curso…');
      clearInterval(IP.timer); IP.timer = setInterval(ipTick, 2000); ipTick();
    }
  } catch (e) { /* sin canal */ }
}

/* ───── pestañas y eventos ───── */
function mostrar(v){
  const inf = v === 'inf';
  $('#vistaPend').hidden = inf; $('#vistaInf').hidden = !inf; $('#toolsPend').hidden = inf;
  $('#tabPend').classList.toggle('on', !inf); $('#tabInf').classList.toggle('on', inf);
  $('#tabPend').setAttribute('aria-selected', String(!inf)); $('#tabInf').setAttribute('aria-selected', String(inf));
  $('#h1t').textContent = inf ? 'Informados por usuario' : 'Informes pendientes por servicio';
  try { sessionStorage.setItem('pm_tab', v); } catch (e) { /* sin storage */ }
  if (inf && !D.cargado) cargar();
}
function init(){
  $('#tabPend').addEventListener('click', () => mostrar('pend'));
  $('#tabInf').addEventListener('click', () => mostrar('inf'));
  $('#btnInfUpd').addEventListener('click', actualizar);
  $('#btnInfStop').addEventListener('click', detener);
  $('#btnInfXls').addEventListener('click', exportar);
  $('#btnInfXls2').addEventListener('click', exportar);
  $('#infMes').addEventListener('change', () => { D.mes = $('#infMes').value; D.usr = ''; pintar(); });
  $('#infUsr').addEventListener('change', () => { D.usr = $('#infUsr').value; pintarCards(); pintarLista(); });
  $('#infTxt').addEventListener('input', () => { D.txt = $('#infTxt').value; pintarLista(); });
  document.querySelectorAll('#infTbl th.sort').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.k;
    if (D.sortK === k) D.sortD = -D.sortD; else { D.sortK = k; D.sortD = (k === 'fs' || k === 'fe' || k === 'dem') ? -1 : 1; }
    pintarLista();
  }));
  $('#vistaInf').addEventListener('click', (e) => {
    const l = e.target.closest('.lupa'); if (l) { A.buscar(l.dataset.q); return; }
    const c = e.target.closest('[data-cerrar]'); if (c) { cerrarMes(c.dataset.cerrar); return; }
    const r = e.target.closest('[data-reabrir]'); if (r) { reabrirMes(r.dataset.reabrir); return; }
    const u = e.target.closest('.ucard'); if (u) { D.usr = D.usr === u.dataset.u ? '' : u.dataset.u; $('#infUsr').value = D.usr; pintarCards(); pintarLista(); }
  });
  let v = 'pend';
  try { if (location.hash === '#informados' || sessionStorage.getItem('pm_tab') === 'inf') v = 'inf'; } catch (e) { /* queda en pendientes */ }
  mostrar(v);
  reanudar();
}
window.PMINF = { ocupado };
init();
})();
