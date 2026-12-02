// ==UserScript==
// @name         Lumen · Puente Informes pendientes
// @namespace    https://santipitre.github.io/lumen/
// @version      1.1.0
// @description  Atiende el botón "Actualizar" del Panel médico (informes pendientes): lee la grilla de Visual Médica en segundo plano, pide login si hace falta y devuelve los datos al dashboard.
// @match        https://host01.fuesmen.edu.ar/*
// @match        https://santipitre.github.io/lumen/medico.html*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_openInTab
// @grant        unsafeWindow
// @run-at       document-idle
// @downloadURL  https://santipitre.github.io/lumen/lumen-medico-pendientes.user.js
// @updateURL    https://santipitre.github.io/lumen/lumen-medico-pendientes.user.js
// ==/UserScript==

(function () {
  'use strict';

  const VER = '1.1.0';
  const VIEWER = 'https://host01.fuesmen.edu.ar/viewer/index.php/grilla';
  const K_JOB = 'lumen_inf_job';
  const K_DATA = 'lumen_inf_data';
  const MIN = 60 * 1000;

  if (location.hostname === 'host01.fuesmen.edu.ar') viewerSide();
  else dashSide();

  /* ───────────────────────── Lado dashboard (orquesta) ───────────────────────── */
  function dashSide() {
    let jobId = null, tab = null, watchdog = null;

    const toDash = (m) => window.postMessage(Object.assign({ lumenInf: true, from: 'userscript' }, m), '*');
    const setJob = (o) => GM_setValue(K_JOB, Object.assign({ id: jobId, t: Date.now() }, o));
    const closeTab = () => { try { if (tab && tab.close) tab.close(); } catch (e) { /* ya cerrada */ } tab = null; };
    const arm = (ms, msg) => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => { closeTab(); toDash({ type: 'error', mensaje: msg }); }, ms);
    };
    const openCrawlTab = () => {
      closeTab();
      setJob({ state: 'abriendo' });
      tab = GM_openInTab(VIEWER + '#lumen-job=' + jobId, { active: false, insert: true, setParent: true });
      arm(2 * MIN, 'El visor no respondió a tiempo.');
    };

    window.addEventListener('message', (e) => {
      const d = e.data;
      if (e.source !== window || !d || d.lumenInf !== true || d.from !== 'dashboard') return;
      if (d.type === 'hello') toDash({ type: 'hello', version: VER });
      if (d.type === 'actualizar') {
        jobId = String(Date.now());
        GM_deleteValue(K_DATA);
        toDash({ type: 'estado', texto: 'Abriendo Visual Médica en segundo plano…' });
        openCrawlTab();
      }
    });

    GM_addValueChangeListener(K_JOB, (name, oldV, n) => {
      if (!n || n.id !== jobId) return;
      switch (n.state) {
        case 'login':
          closeTab();
          toDash({ type: 'login' });
          setJob({ state: 'esperando-login' });
          tab = GM_openInTab(VIEWER + '#lumen-login=' + jobId, { active: true, insert: true, setParent: true });
          arm(10 * MIN, 'Pasaron 10 minutos sin iniciar sesión en Visual Médica.');
          break;
        case 'login_ok':
          toDash({ type: 'estado', texto: 'Sesión iniciada. Leyendo la grilla…' });
          openCrawlTab();
          break;
        case 'progreso':
          arm(2 * MIN, 'La lectura de la grilla se detuvo.');
          toDash({ type: 'progreso', pag: n.pag, leidos: n.leidos, total: n.total });
          break;
        case 'listo': {
          clearTimeout(watchdog);
          const data = GM_getValue(K_DATA);
          closeTab();
          if (data && data.rows) toDash({ type: 'datos', ts: n.ts, rows: data.rows, aviso: n.aviso || '' });
          else toDash({ type: 'error', mensaje: 'La lectura terminó pero no llegaron datos.' });
          break;
        }
        case 'error':
          clearTimeout(watchdog);
          closeTab();
          toDash({ type: 'error', mensaje: n.msg || 'Error leyendo la grilla.' });
          break;
        default: break;
      }
    });

    toDash({ type: 'hello', version: VER });
  }

  /* ───────────────────────── Lado visor (ejecuta) ───────────────────────── */
  async function viewerSide() {
    const job = GM_getValue(K_JOB);
    if (!job || !job.id || Date.now() - job.t > 15 * MIN) return;
    const post = (o) => GM_setValue(K_JOB, Object.assign({ id: job.id, t: Date.now() }, o));
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(300); } return false; };
    const hasGrid = () => !!document.querySelector('#btn_busqueda');

    // Esta pestaña fue abierta por el dashboard para leer la grilla (en segundo plano)
    if (job.state === 'abriendo' && location.hash.indexOf('lumen-job=' + job.id) !== -1) {
      if (!(await waitFor(hasGrid, 10000))) { post({ state: 'login' }); return; }
      try {
        const desde = fechaHaceDias(45);
        const r = await crawl((p) => post({ state: 'progreso', pag: p.pag, leidos: p.leidos, total: p.total }), desde);
        GM_setValue(K_DATA, { ts: Date.now(), rows: r.rows });
        const aviso = r.total && r.total !== r.rows.length ? 'El visor informó ' + r.total + ' registros y se leyeron ' + r.rows.length + '.' : '';
        post({ state: 'listo', ts: Date.now(), aviso });
        setTimeout(() => { try { window.close(); } catch (e) { /* lo cierra el dashboard */ } }, 600);
      } catch (e) {
        post({ state: 'error', msg: String(e && e.message || e) });
      }
      return;
    }

    // La persona está iniciando sesión: cuando aparece la grilla, avisamos para continuar
    if (job.state === 'esperando-login') {
      const iv = setInterval(() => {
        if (hasGrid()) { clearInterval(iv); post({ state: 'login_ok' }); }
      }, 1500);
    }
  }

  function fechaHaceDias(n) {
    const d = new Date(); d.setDate(d.getDate() - n);
    const p = (x) => String(x).padStart(2, '0');
    return p(d.getDate()) + '-' + p(d.getMonth() + 1) + '-' + d.getFullYear();
  }

  /* Lectura de la grilla: filtros iguales a los que se aplican a mano.
     Solo extrae fecha, modalidad, N° de acceso, descripción y acciones. Nunca nombres, DNI, nacimiento ni teléfono. */
  async function crawl(progress, desdeStr) {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const q = (s) => document.querySelector(s);
    const nm = (s) => document.querySelector('[name="' + s + '"]');
    const trs = () => [...document.querySelectorAll('table tbody tr')].filter((r) => r.cells.length >= 16);
    const keyOf = () => trs().map((r) => r.cells[2].textContent.trim() + '|' + r.cells[6].textContent.trim() + '|' + r.cells[5].textContent.trim()).join(',');
    const foot = () => ((document.body.innerText.match(/Visualizando[^\n]*/) || [''])[0]);
    const findA = (t) => [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === t && a.offsetParent !== null);
    const settle = async (old, maxMs) => {
      const t0 = Date.now(); let last = '', stable = 0;
      while (Date.now() - t0 < maxMs) {
        await sleep(120);
        const k = keyOf(), tr = trs();
        const ready = tr.length > 0 && tr.every((r) => /Ready/.test(r.className));
        if (k && ready && (old === null || k !== old)) {
          if (k === last) { stable++; if (stable >= 2) return true; } else { stable = 0; last = k; }
        }
      }
      return false;
    };
    const fire = (e) => { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
    const setCk = (n, v) => { const e = nm(n); if (e && e.checked !== v) e.click(); };

    const d = nm('fecha_desde'), h = nm('fecha_hasta');
    d.value = desdeStr; fire(d); h.value = ''; fire(h);
    ['buscador', 'descripcionEstudio_lg'].forEach((n) => { const e = nm(n) || q('#' + n); if (e && e.value) { e.value = ''; fire(e); } });
    setCk('check_sin_informar', true); setCk('check_preliminar', true); setCk('check_audio', true); setCk('check_finalizado', false);

    const sm = q('#select_modalidad'), ss = q('#select_sucursales');   // Modalidad: ninguna; Centro: H.ITALIANO
    [...sm.options].forEach((o) => { o.selected = false; });
    [...ss.options].forEach((o) => { o.selected = /^H\.ITALIANO$/i.test(o.text.trim()); });
    const jq = (typeof unsafeWindow !== 'undefined' && unsafeWindow.jQuery) || window.jQuery;
    if (jq) { try { jq(sm).multiselect('refresh'); jq(ss).multiselect('refresh'); } catch (e) { /* sin widget */ } }
    fire(sm); fire(ss);

    q('#btn_busqueda').click();
    await sleep(1500);
    if (!(await settle(null, 30000))) throw new Error('La grilla no terminó de cargar.');

    const out = new Map(); let page = 0, totalFoot = 0;
    for (let guard = 0; guard < 150; guard++) {
      for (const r of trs()) {
        const c = r.cells;
        const m = (c[2].textContent || '').match(/\d{2}-\d{2}-\d{4} \d{2}:\d{2}:\d{2}/);
        const mod = ((c[3].childNodes[0] || {}).textContent || '').trim();
        const key = [m ? m[0] : '', c[4].textContent.trim(), c[5].textContent.trim(), c[6].textContent.trim(), c[11].textContent.trim()].join('|');
        if (out.has(key)) continue;       // c[4] y c[5] solo sirven para distinguir filas; no se guardan
        const acts = [...c[15].querySelectorAll('[title],[data-original-title]')]
          .map((e) => (e.getAttribute('title') || e.getAttribute('data-original-title') || '').trim()).filter(Boolean);
        out.set(key, {
          f: m ? m[0] : '', mod, acc: c[6].textContent.trim(),
          desc: c[11].textContent.trim().replace(/\s+/g, ' '),
          acts: acts.filter((a) => !/^(Comentarios|Compartir estudio)$/i.test(a)).join('|')
        });
      }
      page++;
      const mt = foot().match(/de (\d+) registros/); totalFoot = mt ? +mt[1] : 0;
      if (progress) progress({ pag: page, leidos: out.size, total: totalFoot });
      const nx = findA('Siguiente');
      if (!nx || /disabled/.test((nx.parentElement || {}).className || '') || /disabled/.test(nx.className || '')) break;
      const o = keyOf(); nx.click();
      if (!(await settle(o, 30000))) throw new Error('Se trabó la paginación en la página ' + (page + 1) + '.');
    }
    return { rows: [...out.values()], total: totalFoot, paginas: page };
  }
})();
