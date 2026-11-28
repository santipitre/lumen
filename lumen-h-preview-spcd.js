/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en preview-spcd.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py preview-spcd.html --regenerar */
/*LH-DATA
[
[1, "click", "goBack()"],
[2, "click", "goToSedes()"],
[3, "click", "selectSede('Hospital Italiano')"],
[4, "click", "selectSede('Sede Central')"],
[5, "click", "selectSede('Sede Maipu')"],
[6, "click", "selectSede('Sede San Rafael')"],
[7, "click", "selectSede('Sede Tunuyan')"],
[8, "click", "selectSede('Sede Rivadavia')"],
[9, "click", "selectSede('Hospital Central')"],
[10, "click", "selectSede('COIR I')"],
[11, "click", "selectSede('COIR II')"],
[12, "click", "selectRol('Administrativo','admin')"],
[13, "click", "selectRol('Tecnico','tecnico')"],
[14, "click", "selectRol('Medico','medico')"]
]
LH-DATA*/
window.__lh_preview_spcd = {
1: ["click", function (event) {
goBack()
}],
2: ["click", function (event) {
goToSedes()
}],
3: ["click", function (event) {
selectSede('Hospital Italiano')
}],
4: ["click", function (event) {
selectSede('Sede Central')
}],
5: ["click", function (event) {
selectSede('Sede Maipu')
}],
6: ["click", function (event) {
selectSede('Sede San Rafael')
}],
7: ["click", function (event) {
selectSede('Sede Tunuyan')
}],
8: ["click", function (event) {
selectSede('Sede Rivadavia')
}],
9: ["click", function (event) {
selectSede('Hospital Central')
}],
10: ["click", function (event) {
selectSede('COIR I')
}],
11: ["click", function (event) {
selectSede('COIR II')
}],
12: ["click", function (event) {
selectRol('Administrativo','admin')
}],
13: ["click", function (event) {
selectRol('Tecnico','tecnico')
}],
14: ["click", function (event) {
selectRol('Medico','medico')
}],
};
(function () {
  var T = window.__lh_preview_spcd;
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
