/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en dictom.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py dictom.html --regenerar */
/*LH-DATA
[
[1, "mouseover", "this.style.background='rgba(245,158,11,0.2)'; this.style.borderColor='rgba(245,158,11,0.5)';"],
[2, "mouseout", "this.style.background='rgba(245,158,11,0.1)'; this.style.borderColor='rgba(245,158,11,0.3)';"],
[3, "mouseover", "this.style.background='linear-gradient(135deg, #047857 0%, #059669 100%)'; this.style.boxShadow='0 6px 18px rgba(16,185,129,0.42), 0 0 0 1px rgba(110,231,183,0.6) inset'; this.style.transform='translateY(-1px)';"],
[4, "mouseout", "this.style.background='linear-gradient(135deg, #059669 0%, #10B981 100%)'; this.style.boxShadow='0 4px 12px rgba(16,185,129,0.28), 0 0 0 1px rgba(110,231,183,0.4) inset'; this.style.transform='translateY(0)';"],
[5, "mouseover", "this.style.background='rgba(245,158,11,0.22)';"],
[6, "mouseout", "this.style.background='rgba(245,158,11,0.12)';"],
[7, "mouseover", "this.style.background='#047857';"],
[8, "mouseout", "this.style.background='#059669';"]
]
LH-DATA*/
window.__lh_dictom = {
1: ["mouseover", function (event) {
this.style.background='rgba(245,158,11,0.2)'; this.style.borderColor='rgba(245,158,11,0.5)';
}],
2: ["mouseout", function (event) {
this.style.background='rgba(245,158,11,0.1)'; this.style.borderColor='rgba(245,158,11,0.3)';
}],
3: ["mouseover", function (event) {
this.style.background='linear-gradient(135deg, #047857 0%, #059669 100%)'; this.style.boxShadow='0 6px 18px rgba(16,185,129,0.42), 0 0 0 1px rgba(110,231,183,0.6) inset'; this.style.transform='translateY(-1px)';
}],
4: ["mouseout", function (event) {
this.style.background='linear-gradient(135deg, #059669 0%, #10B981 100%)'; this.style.boxShadow='0 4px 12px rgba(16,185,129,0.28), 0 0 0 1px rgba(110,231,183,0.4) inset'; this.style.transform='translateY(0)';
}],
5: ["mouseover", function (event) {
this.style.background='rgba(245,158,11,0.22)';
}],
6: ["mouseout", function (event) {
this.style.background='rgba(245,158,11,0.12)';
}],
7: ["mouseover", function (event) {
this.style.background='#047857';
}],
8: ["mouseout", function (event) {
this.style.background='#059669';
}],
};
(function () {
  var T = window.__lh_dictom;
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
