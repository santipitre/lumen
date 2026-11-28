/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en app.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py app.html --regenerar */
/*LH-DATA
[
[1, "click", "goBack()"],
[2, "click", "doLogout()"],
[3, "click", "vrAbrir()"],
[4, "click", "vrSalir()"],
[5, "click", "vrCerrar()"],
[6, "click", "vrCerrar()"],
[7, "change", "vrPintar()"],
[8, "click", "goToLogin()"],
[9, "click", "document.getElementById('excel-input').click()"],
[10, "change", "handleExcelUpload(event)"],
[11, "change", "handleExcelUpload(event)"],
[12, "click", "lumenIntroSonido()"],
[13, "submit", "return false"],
[14, "click", "doLoginMicrosoft()"],
[15, "click", "goBack()"]
]
LH-DATA*/
window.__lh_app = {
1: ["click", function (event) {
goBack()
}],
2: ["click", function (event) {
doLogout()
}],
3: ["click", function (event) {
vrAbrir()
}],
4: ["click", function (event) {
vrSalir()
}],
5: ["click", function (event) {
vrCerrar()
}],
6: ["click", function (event) {
vrCerrar()
}],
7: ["change", function (event) {
vrPintar()
}],
8: ["click", function (event) {
goToLogin()
}],
9: ["click", function (event) {
document.getElementById('excel-input').click()
}],
10: ["change", function (event) {
handleExcelUpload(event)
}],
11: ["change", function (event) {
handleExcelUpload(event)
}],
12: ["click", function (event) {
lumenIntroSonido()
}],
13: ["submit", function (event) {
return false
}],
14: ["click", function (event) {
doLoginMicrosoft()
}],
15: ["click", function (event) {
goBack()
}],
};
(function () {
  var T = window.__lh_app;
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
