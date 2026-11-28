/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en generate-icons.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py generate-icons.html --regenerar */
/*LH-DATA
[
[1, "click", "dl(512,'icon-512.png')"],
[2, "click", "dl(192,'icon-192.png')"],
[3, "click", "dl(180,'icon-180.png')"]
]
LH-DATA*/
window.__lh_generate_icons = {
1: ["click", function (event) {
dl(512,'icon-512.png')
}],
2: ["click", function (event) {
dl(192,'icon-192.png')
}],
3: ["click", function (event) {
dl(180,'icon-180.png')
}],
};
(function () {
  var T = window.__lh_generate_icons;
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
