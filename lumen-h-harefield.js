/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en harefield.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py harefield.html --regenerar */
/*LH-DATA
[
[1, "click", "if(document.referrer.indexOf(location.origin)===0&&history.length>1){history.back();return false}"],
[2, "click", "HF.limpiarMes()"],
[3, "click", "HF.stepMes(-1)"],
[4, "change", "HF.selectMes(this.value)"],
[5, "click", "HF.stepMes(1)"],
[6, "click", "HF.toggleReview()"],
[7, "click", "HF.setTab('H')"],
[8, "click", "HF.setTab('F')"],
[9, "input", "HF.render()"],
[10, "click", "HF.exportXLSX()"]
]
LH-DATA*/
window.__lh_harefield = {
1: ["click", function (event) {
if(document.referrer.indexOf(location.origin)===0&&history.length>1){history.back();return false}
}],
2: ["click", function (event) {
HF.limpiarMes()
}],
3: ["click", function (event) {
HF.stepMes(-1)
}],
4: ["change", function (event) {
HF.selectMes(this.value)
}],
5: ["click", function (event) {
HF.stepMes(1)
}],
6: ["click", function (event) {
HF.toggleReview()
}],
7: ["click", function (event) {
HF.setTab('H')
}],
8: ["click", function (event) {
HF.setTab('F')
}],
9: ["input", function (event) {
HF.render()
}],
10: ["click", function (event) {
HF.exportXLSX()
}],
};
(function () {
  var T = window.__lh_harefield;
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
