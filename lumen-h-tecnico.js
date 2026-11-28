/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en tecnico.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py tecnico.html --regenerar */
/*LH-DATA
[
[1, "click", "spcdVolverAtras('app.html?screen=roles')"],
[2, "click", "applyFilters()"],
[3, "click", "resetFilters()"],
[4, "click", "openModal('total')"],
[5, "click", "openTiempoOperadoresPage()"],
[6, "click", "openPromedioEstudiosPage()"],
[7, "click", "openEquiposActivosPage()"],
[8, "click", "if(event.target===this)closeModal()"],
[9, "click", "closeModal()"],
[10, "input", "filterModal(this.value)"],
[11, "click", "exportExcel(false)"],
[12, "click", "exportExcel(true)"],
[13, "click", "if(event.target===this)closeTiempoAdminModal()"],
[14, "click", "closeTiempoAdminModal()"],
[15, "click", "if(event.target===this)closePromedioEstudiosModal()"],
[16, "click", "closePromedioEstudiosModal()"],
[17, "click", "if(event.target===this)closeEquiposActivosModal()"],
[18, "click", "openEquiposHistorialModal()"],
[19, "click", "closeEquiposActivosModal()"],
[20, "click", "if(event.target===this)closeEquiposHistorialModal()"],
[21, "click", "closeEquiposHistorialModal()"],
[22, "click", "if(event.target===this)closeMotivoModal()"],
[23, "click", "closeMotivoModal()"],
[24, "click", "if(event.target===this)closeReactivarModal()"],
[25, "click", "closeReactivarModal()"]
]
LH-DATA*/
window.__lh_tecnico = {
1: ["click", function (event) {
spcdVolverAtras('app.html?screen=roles')
}],
2: ["click", function (event) {
applyFilters()
}],
3: ["click", function (event) {
resetFilters()
}],
4: ["click", function (event) {
openModal('total')
}],
5: ["click", function (event) {
openTiempoOperadoresPage()
}],
6: ["click", function (event) {
openPromedioEstudiosPage()
}],
7: ["click", function (event) {
openEquiposActivosPage()
}],
8: ["click", function (event) {
if(event.target===this)closeModal()
}],
9: ["click", function (event) {
closeModal()
}],
10: ["input", function (event) {
filterModal(this.value)
}],
11: ["click", function (event) {
exportExcel(false)
}],
12: ["click", function (event) {
exportExcel(true)
}],
13: ["click", function (event) {
if(event.target===this)closeTiempoAdminModal()
}],
14: ["click", function (event) {
closeTiempoAdminModal()
}],
15: ["click", function (event) {
if(event.target===this)closePromedioEstudiosModal()
}],
16: ["click", function (event) {
closePromedioEstudiosModal()
}],
17: ["click", function (event) {
if(event.target===this)closeEquiposActivosModal()
}],
18: ["click", function (event) {
openEquiposHistorialModal()
}],
19: ["click", function (event) {
closeEquiposActivosModal()
}],
20: ["click", function (event) {
if(event.target===this)closeEquiposHistorialModal()
}],
21: ["click", function (event) {
closeEquiposHistorialModal()
}],
22: ["click", function (event) {
if(event.target===this)closeMotivoModal()
}],
23: ["click", function (event) {
closeMotivoModal()
}],
24: ["click", function (event) {
if(event.target===this)closeReactivarModal()
}],
25: ["click", function (event) {
closeReactivarModal()
}],
};
(function () {
  var T = window.__lh_tecnico;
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
