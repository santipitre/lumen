/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en personal.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py personal.html --regenerar */
/*LH-DATA
[
[1, "click", "spcdMostrarDiagnostico()"],
[2, "click", "spcdVolverAtras()"],
[3, "click", "doLogout()"],
[4, "submit", "return false"],
[5, "click", "switchTab('misSolic')"],
[6, "click", "switchTab('bandeja')"],
[7, "click", "switchTab('calendario')"],
[8, "click", "showNewLicencia()"],
[9, "change", "aplicarFiltrosLicencias()"],
[10, "change", "aplicarFiltrosLicencias()"],
[11, "input", "aplicarFiltrosLicencias()"],
[12, "change", "aplicarFiltrosLicencias()"],
[13, "change", "aplicarFiltrosLicencias()"],
[14, "click", "resetFiltrosLicencias()"],
[15, "click", "exportLicenciasMes()"],
[16, "click", "calPrevMes()"],
[17, "click", "calNextMes()"],
[18, "change", "onTipoChange()"],
[19, "change", "onFechasChange()"],
[20, "change", "onFechasChange()"],
[21, "click", "document.getElementById('lic-archivo').click()"],
[22, "change", "onArchivoSelect(event)"],
[23, "click", "closeLicenciaModal()"],
[24, "click", "submitLicencia()"],
[25, "click", "if(event.target===this)closeLicDetail()"],
[26, "click", "closeLicDetail()"]
]
LH-DATA*/
window.__lh_personal = {
1: ["click", function (event) {
spcdMostrarDiagnostico()
}],
2: ["click", function (event) {
spcdVolverAtras()
}],
3: ["click", function (event) {
doLogout()
}],
4: ["submit", function (event) {
return false
}],
5: ["click", function (event) {
switchTab('misSolic')
}],
6: ["click", function (event) {
switchTab('bandeja')
}],
7: ["click", function (event) {
switchTab('calendario')
}],
8: ["click", function (event) {
showNewLicencia()
}],
9: ["change", function (event) {
aplicarFiltrosLicencias()
}],
10: ["change", function (event) {
aplicarFiltrosLicencias()
}],
11: ["input", function (event) {
aplicarFiltrosLicencias()
}],
12: ["change", function (event) {
aplicarFiltrosLicencias()
}],
13: ["change", function (event) {
aplicarFiltrosLicencias()
}],
14: ["click", function (event) {
resetFiltrosLicencias()
}],
15: ["click", function (event) {
exportLicenciasMes()
}],
16: ["click", function (event) {
calPrevMes()
}],
17: ["click", function (event) {
calNextMes()
}],
18: ["change", function (event) {
onTipoChange()
}],
19: ["change", function (event) {
onFechasChange()
}],
20: ["change", function (event) {
onFechasChange()
}],
21: ["click", function (event) {
document.getElementById('lic-archivo').click()
}],
22: ["change", function (event) {
onArchivoSelect(event)
}],
23: ["click", function (event) {
closeLicenciaModal()
}],
24: ["click", function (event) {
submitLicencia()
}],
25: ["click", function (event) {
if(event.target===this)closeLicDetail()
}],
26: ["click", function (event) {
closeLicDetail()
}],
};
(function () {
  var T = window.__lh_personal;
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
