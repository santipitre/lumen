/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en conciliacion-pami.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py conciliacion-pami.html --regenerar */
/*LH-DATA
[
[1, "click", "if(document.referrer.indexOf(location.origin)===0&&history.length>1){history.back();return false}"],
[2, "click", "limpiarGuardado()"],
[3, "click", "recalcular()"],
[4, "click", "exportObservadasXLSX()"],
[5, "click", "exportCSV()"],
[6, "click", "exportBackup()"],
[7, "click", "document.getElementById('in-backup').click()"],
[8, "click", "guardarLote()"],
[9, "change", "renderTable()"],
[10, "change", "renderTable()"],
[11, "change", "renderTable()"],
[12, "input", "renderTable()"],
[13, "click", "setHighlight()"],
[14, "click", "clearHighlight()"],
[15, "click", "toggleSortFecha()"],
[16, "change", "setEstudioFilter(this)"],
[17, "click", "closeReview()"],
[18, "click", "obsModalCancel()"],
[19, "keydown", "obsKey(event)"],
[20, "click", "obsModalCancel()"],
[21, "click", "obsModalOk()"]
]
LH-DATA*/
window.__lh_conciliacion_pami = {
1: ["click", function (event) {
if(document.referrer.indexOf(location.origin)===0&&history.length>1){history.back();return false}
}],
2: ["click", function (event) {
limpiarGuardado()
}],
3: ["click", function (event) {
recalcular()
}],
4: ["click", function (event) {
exportObservadasXLSX()
}],
5: ["click", function (event) {
exportCSV()
}],
6: ["click", function (event) {
exportBackup()
}],
7: ["click", function (event) {
document.getElementById('in-backup').click()
}],
8: ["click", function (event) {
guardarLote()
}],
9: ["change", function (event) {
renderTable()
}],
10: ["change", function (event) {
renderTable()
}],
11: ["change", function (event) {
renderTable()
}],
12: ["input", function (event) {
renderTable()
}],
13: ["click", function (event) {
setHighlight()
}],
14: ["click", function (event) {
clearHighlight()
}],
15: ["click", function (event) {
toggleSortFecha()
}],
16: ["change", function (event) {
setEstudioFilter(this)
}],
17: ["click", function (event) {
closeReview()
}],
18: ["click", function (event) {
obsModalCancel()
}],
19: ["keydown", function (event) {
obsKey(event)
}],
20: ["click", function (event) {
obsModalCancel()
}],
21: ["click", function (event) {
obsModalOk()
}],
};
(function () {
  var T = window.__lh_conciliacion_pami;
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
