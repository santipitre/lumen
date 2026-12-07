/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en admin.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py admin.html --regenerar */
/*LH-DATA
[
[1, "click", "abrirPanelPermisosModal()"],
[2, "mouseover", "this.style.background='linear-gradient(135deg, rgba(167,139,250,.35), rgba(59,130,246,.35))'"],
[3, "mouseout", "this.style.background='linear-gradient(135deg, rgba(167,139,250,.2), rgba(59,130,246,.2))'"],
[4, "click", "spcdVolverAtras('app.html?screen=roles')"],
[5, "click", "traerUltimaDataNube()"],
[6, "click", "location.href='app.html'"],
[7, "click", "openModal('sumturnos')"],
[8, "click", "openModal('sumpracticas')"],
[9, "click", "openModal('sumaseg')"],
[10, "click", "openModal('sumderiv')"],
[11, "click", "openModal('sumerrores')"],
[12, "click", "applyFilters()"],
[13, "click", "resetFilters()"],
[14, "click", "tcOpen(_tcCur)"],
[15, "keydown", "if(event.key==='Enter')tcOpen(_tcCur)"],
[16, "click", "repararTodo()"],
[17, "click", "bpAbrir(false,'todo')"],
[18, "click", "openModal('instderiv')"],
[19, "click", "openModal('cobertura')"],
[20, "click", "openModal('fuerafecha')"],
[21, "click", "openModal('aseguradora')"],
[22, "click", "openModal('cuentaint')"],
[23, "click", "event.stopPropagation(); reparAutoCard('cuentaint')"],
[24, "click", "openModal('rxamb')"],
[25, "click", "event.stopPropagation(); reparAutoCard('rxamb')"],
[26, "click", "openModal('derivantes')"],
[27, "click", "event.stopPropagation(); reparAutoCard('derivantes')"],
[28, "click", "event.stopPropagation(); bpAbrir(false)"],
[29, "click", "event.stopPropagation(); bpAbrir(false)"],
[30, "click", "openModal('coseguros')"],
[31, "click", "openModal('sinreferencia')"],
[32, "click", "openModal('internamb')"],
[33, "click", "tiCardClick('TOTAL')"],
[34, "click", "tiDrop.pick()"],
[35, "change", "tiDrop.onInput(event)"],
[36, "click", "event.stopPropagation(); tiDrop.clear()"],
[37, "click", "tiCardClick('FINAMED')"],
[38, "click", "tiCardClick('PAMI')"],
[39, "click", "tiCardClick('HAREFIELD')"],
[40, "click", "tiCardClick('OSOTRAS')"],
[41, "click", "tiCardClick('PARTICULAR')"],
[42, "click", "auAbrirAuto()"],
[43, "click", "auCardClick('TOTAL')"],
[44, "click", "auDrop.pick()"],
[45, "change", "auDrop.onInput(event)"],
[46, "click", "event.stopPropagation(); auDrop.clear()"],
[47, "click", "auCardClick('FINAMED')"],
[48, "click", "auCardClick('PAMI')"],
[49, "click", "auCardClick('HAREFIELD')"],
[50, "click", "auCardClick('OSOTRAS')"],
[51, "click", "auCardClick('PARTICULAR')"],
[52, "click", "auHist.sincronizarManual()"],
[53, "click", "atCardClick('TOTAL')"],
[54, "click", "atDrop.pick()"],
[55, "change", "atDrop.onInput(event)"],
[56, "click", "event.stopPropagation(); atDrop.clear()"],
[57, "click", "atCardClick('FINAMED')"],
[58, "click", "atCardClick('PAMI')"],
[59, "click", "atCardClick('HAREFIELD')"],
[60, "click", "atCardClick('OSOTRAS')"],
[61, "click", "atCardClick('PARTICULAR')"],
[62, "click", "cerrarPanelPermisosModal()"],
[63, "click", "abrirModalCrearUsuario()"],
[64, "click", "cargarUsuariosPanel()"],
[65, "click", "cerrarDesbloqueoPin()"],
[66, "click", "confirmarDesbloqueoPin()"],
[67, "click", "cerrarResetPin()"],
[68, "click", "confirmarResetPin()"],
[69, "click", "copiarPinReset()"],
[70, "click", "listoResetPin()"],
[71, "click", "cerrarVincularAuth()"],
[72, "click", "confirmarVincularAuth()"],
[73, "click", "cerrarModalUsuario()"],
[74, "click", "guardarAccesoImagenes()"],
[75, "click", "cerrarModalUsuario()"],
[76, "click", "guardarUsuario()"],
[77, "click", "if(event.target===this) tcClose()"],
[78, "click", "tcExport()"],
[79, "click", "tcClose()"],
[80, "input", "tcFilter(this.value)"],
[81, "click", "if(event.target===this) tiDrop.closeDetail()"],
[82, "click", "tiDrop.exportCurrent()"],
[83, "click", "tiDrop.closeDetail()"],
[84, "input", "tiDrop.filterDetail(this.value)"],
[85, "click", "if(event.target===this) auDrop.closeDetail()"],
[86, "click", "auReparar()"],
[87, "click", "auDrop.exportCurrent()"],
[88, "click", "auDrop.closeDetail()"],
[89, "input", "auDrop.filterDetail(this.value)"],
[90, "click", "if(event.target===this) atDrop.closeDetail()"],
[91, "click", "atDrop.exportCurrent()"],
[92, "click", "atDrop.closeDetail()"],
[93, "input", "atDrop.filterDetail(this.value)"],
[94, "click", "if(event.target===this) auHist.cerrarDetalle()"],
[95, "click", "auHist.cerrarDetalle()"],
[96, "input", "auHist.filtrarDetalle(this.value)"],
[97, "click", "handleOverlayClick(event)"],
[98, "click", "closeModal()"],
[99, "input", "filterModal(this.value)"],
[100, "click", "exportExcel()"],
[101, "click", "toggleExportMenu(event)"],
[102, "click", "repararConBot()"],
[103, "click", "bpCerrar()"],
[104, "click", "if(event.target===this)cerrarReparar()"],
[105, "click", "cerrarReparar()"],
[106, "click", "copiarComandoReparar()"],
[107, "click", "openModal('artamb')"],
[108, "click", "event.stopPropagation(); reparAutoCard('artamb')"]
]
LH-DATA*/
window.__lh_admin = {
1: ["click", function (event) {
abrirPanelPermisosModal()
}],
2: ["mouseover", function (event) {
this.style.background='linear-gradient(135deg, rgba(167,139,250,.35), rgba(59,130,246,.35))'
}],
3: ["mouseout", function (event) {
this.style.background='linear-gradient(135deg, rgba(167,139,250,.2), rgba(59,130,246,.2))'
}],
4: ["click", function (event) {
spcdVolverAtras('app.html?screen=roles')
}],
5: ["click", function (event) {
traerUltimaDataNube()
}],
6: ["click", function (event) {
location.href='app.html'
}],
7: ["click", function (event) {
openModal('sumturnos')
}],
8: ["click", function (event) {
openModal('sumpracticas')
}],
9: ["click", function (event) {
openModal('sumaseg')
}],
10: ["click", function (event) {
openModal('sumderiv')
}],
11: ["click", function (event) {
openModal('sumerrores')
}],
12: ["click", function (event) {
applyFilters()
}],
13: ["click", function (event) {
resetFilters()
}],
14: ["click", function (event) {
tcOpen(_tcCur)
}],
15: ["keydown", function (event) {
if(event.key==='Enter')tcOpen(_tcCur)
}],
16: ["click", function (event) {
repararTodo()
}],
17: ["click", function (event) {
bpAbrir(false,'todo')
}],
18: ["click", function (event) {
openModal('instderiv')
}],
19: ["click", function (event) {
openModal('cobertura')
}],
20: ["click", function (event) {
openModal('fuerafecha')
}],
21: ["click", function (event) {
openModal('aseguradora')
}],
22: ["click", function (event) {
openModal('cuentaint')
}],
23: ["click", function (event) {
event.stopPropagation(); reparAutoCard('cuentaint')
}],
24: ["click", function (event) {
openModal('rxamb')
}],
25: ["click", function (event) {
event.stopPropagation(); reparAutoCard('rxamb')
}],
26: ["click", function (event) {
openModal('derivantes')
}],
27: ["click", function (event) {
event.stopPropagation(); reparAutoCard('derivantes')
}],
28: ["click", function (event) {
event.stopPropagation(); bpAbrir(false)
}],
29: ["click", function (event) {
event.stopPropagation(); bpAbrir(false)
}],
30: ["click", function (event) {
openModal('coseguros')
}],
31: ["click", function (event) {
openModal('sinreferencia')
}],
32: ["click", function (event) {
openModal('internamb')
}],
33: ["click", function (event) {
tiCardClick('TOTAL')
}],
34: ["click", function (event) {
tiDrop.pick()
}],
35: ["change", function (event) {
tiDrop.onInput(event)
}],
36: ["click", function (event) {
event.stopPropagation(); tiDrop.clear()
}],
37: ["click", function (event) {
tiCardClick('FINAMED')
}],
38: ["click", function (event) {
tiCardClick('PAMI')
}],
39: ["click", function (event) {
tiCardClick('HAREFIELD')
}],
40: ["click", function (event) {
tiCardClick('OSOTRAS')
}],
41: ["click", function (event) {
tiCardClick('PARTICULAR')
}],
42: ["click", function (event) {
auAbrirAuto()
}],
43: ["click", function (event) {
auCardClick('TOTAL')
}],
44: ["click", function (event) {
auDrop.pick()
}],
45: ["change", function (event) {
auDrop.onInput(event)
}],
46: ["click", function (event) {
event.stopPropagation(); auDrop.clear()
}],
47: ["click", function (event) {
auCardClick('FINAMED')
}],
48: ["click", function (event) {
auCardClick('PAMI')
}],
49: ["click", function (event) {
auCardClick('HAREFIELD')
}],
50: ["click", function (event) {
auCardClick('OSOTRAS')
}],
51: ["click", function (event) {
auCardClick('PARTICULAR')
}],
52: ["click", function (event) {
auHist.sincronizarManual()
}],
53: ["click", function (event) {
atCardClick('TOTAL')
}],
54: ["click", function (event) {
atDrop.pick()
}],
55: ["change", function (event) {
atDrop.onInput(event)
}],
56: ["click", function (event) {
event.stopPropagation(); atDrop.clear()
}],
57: ["click", function (event) {
atCardClick('FINAMED')
}],
58: ["click", function (event) {
atCardClick('PAMI')
}],
59: ["click", function (event) {
atCardClick('HAREFIELD')
}],
60: ["click", function (event) {
atCardClick('OSOTRAS')
}],
61: ["click", function (event) {
atCardClick('PARTICULAR')
}],
62: ["click", function (event) {
cerrarPanelPermisosModal()
}],
63: ["click", function (event) {
abrirModalCrearUsuario()
}],
64: ["click", function (event) {
cargarUsuariosPanel()
}],
65: ["click", function (event) {
cerrarDesbloqueoPin()
}],
66: ["click", function (event) {
confirmarDesbloqueoPin()
}],
67: ["click", function (event) {
cerrarResetPin()
}],
68: ["click", function (event) {
confirmarResetPin()
}],
69: ["click", function (event) {
copiarPinReset()
}],
70: ["click", function (event) {
listoResetPin()
}],
71: ["click", function (event) {
cerrarVincularAuth()
}],
72: ["click", function (event) {
confirmarVincularAuth()
}],
73: ["click", function (event) {
cerrarModalUsuario()
}],
74: ["click", function (event) {
guardarAccesoImagenes()
}],
75: ["click", function (event) {
cerrarModalUsuario()
}],
76: ["click", function (event) {
guardarUsuario()
}],
77: ["click", function (event) {
if(event.target===this) tcClose()
}],
78: ["click", function (event) {
tcExport()
}],
79: ["click", function (event) {
tcClose()
}],
80: ["input", function (event) {
tcFilter(this.value)
}],
81: ["click", function (event) {
if(event.target===this) tiDrop.closeDetail()
}],
82: ["click", function (event) {
tiDrop.exportCurrent()
}],
83: ["click", function (event) {
tiDrop.closeDetail()
}],
84: ["input", function (event) {
tiDrop.filterDetail(this.value)
}],
85: ["click", function (event) {
if(event.target===this) auDrop.closeDetail()
}],
86: ["click", function (event) {
auReparar()
}],
87: ["click", function (event) {
auDrop.exportCurrent()
}],
88: ["click", function (event) {
auDrop.closeDetail()
}],
89: ["input", function (event) {
auDrop.filterDetail(this.value)
}],
90: ["click", function (event) {
if(event.target===this) atDrop.closeDetail()
}],
91: ["click", function (event) {
atDrop.exportCurrent()
}],
92: ["click", function (event) {
atDrop.closeDetail()
}],
93: ["input", function (event) {
atDrop.filterDetail(this.value)
}],
94: ["click", function (event) {
if(event.target===this) auHist.cerrarDetalle()
}],
95: ["click", function (event) {
auHist.cerrarDetalle()
}],
96: ["input", function (event) {
auHist.filtrarDetalle(this.value)
}],
97: ["click", function (event) {
handleOverlayClick(event)
}],
98: ["click", function (event) {
closeModal()
}],
99: ["input", function (event) {
filterModal(this.value)
}],
100: ["click", function (event) {
exportExcel()
}],
101: ["click", function (event) {
toggleExportMenu(event)
}],
102: ["click", function (event) {
repararConBot()
}],
103: ["click", function (event) {
bpCerrar()
}],
104: ["click", function (event) {
if(event.target===this)cerrarReparar()
}],
105: ["click", function (event) {
cerrarReparar()
}],
106: ["click", function (event) {
copiarComandoReparar()
}],
107: ["click", function (event) {
openModal('artamb')
}],
108: ["click", function (event) {
event.stopPropagation(); reparAutoCard('artamb')
}],
};
(function () {
  var T = window.__lh_admin;
  var els = document.querySelectorAll('[data-lh]');
  Array.prototype.forEach.call(els, function (el) {
    el.getAttribute('data-lh').split(' ').forEach(function (id) {
      var h = T[id];
      if (!h) return;
      el.addEventListener(h[0], function (ev) {
        // quitar el id de data-lh (o el atributo entero) desactiva el handler, como antes quitar su atributo inline
        if ((' ' + (el.getAttribute('data-lh') || '') + ' ').indexOf(' ' + id + ' ') < 0) return;
        var r = h[1].call(el, ev);
        if (r === false) ev.preventDefault();
      });
    });
  });
})();
