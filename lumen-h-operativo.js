/* GENERADO por tools/extraer_handlers.py — NO editar a mano (tools/check_static.py lo verifica).
   Handlers que estaban inline (atributos on<evento>) en operativo.html, con el código tal cual.
   Cada elemento marcado con data-lh="<ids>" recibe sus funciones al final de este archivo.
   Motivo: poder sacar 'unsafe-inline' de script-src (ver tools/csp.py y M1 del ROADMAP).
   Para cambiar un handler: editarlo en LH-DATA y correr  python tools/extraer_handlers.py operativo.html --regenerar */
/*LH-DATA
[
[1, "click", "spcdMostrarDiagnostico()"],
[2, "click", "doLogout()"],
[3, "click", "spcdVolverAtras('app.html?screen=roles')"],
[4, "submit", "return false"],
[5, "submit", "doChangePin(event)"],
[6, "click", "switchTab('dashboard')"],
[7, "click", "switchTab('stock')"],
[8, "click", "switchTab('movimientos')"],
[9, "click", "switchTab('pedidos')"],
[10, "click", "switchTab('bandeja')"],
[11, "click", "switchTab('catalogo')"],
[12, "click", "showDetail('total')"],
[13, "click", "showDetail('ok')"],
[14, "click", "showDetail('bajo')"],
[15, "click", "showDetail('critico')"],
[16, "click", "showDetail('sinstock')"],
[17, "click", "showDetail('lotes')"],
[18, "click", "filterStock('all',this)"],
[19, "click", "filterStock('MED',this)"],
[20, "click", "filterStock('INS',this)"],
[21, "click", "filterStock('alert',this)"],
[22, "input", "renderStockTable()"],
[23, "click", "openRepararLotes()"],
[24, "click", "openDiagnosticoStock()"],
[25, "click", "document.getElementById('ocr-input').click()"],
[26, "change", "handleOcrUpload(event)"],
[27, "input", "ocrAplicarDefaultsLote()"],
[28, "input", "ocrAplicarDefaultsLote()"],
[29, "click", "confirmOcrRemito()"],
[30, "click", "cancelOcr()"],
[31, "click", "toggleManualForm()"],
[32, "change", "onMovLoteChange()"],
[33, "click", "submitMovimiento()"],
[34, "click", "clearMovForm()"],
[35, "click", "mostrarLinkPedidos()"],
[36, "click", "showNewPedido()"],
[37, "change", "aplicarFiltrosPedidos()"],
[38, "change", "aplicarFiltrosPedidos()"],
[39, "input", "aplicarFiltrosPedidos()"],
[40, "click", "resetFiltrosPedidos()"],
[41, "change", "aplicarFiltrosBandeja()"],
[42, "change", "aplicarFiltrosBandeja()"],
[43, "input", "aplicarFiltrosBandeja()"],
[44, "click", "resetFiltrosBandeja()"],
[45, "click", "showCrearProducto()"],
[46, "input", "aplicarFiltrosCatalogo()"],
[47, "click", "resetFiltrosCatalogo()"],
[48, "click", "closeProductoModal()"],
[49, "click", "submitProducto()"],
[50, "click", "cargarPlantillaPedido()"],
[51, "click", "addPedidoItem()"],
[52, "click", "submitPedido()"],
[53, "click", "closePedidoModal()"],
[54, "click", "if(event.target===this)closeDetail()"],
[55, "click", "closeDetail()"],
[56, "click", "downloadDetailExcel()"],
[57, "input", "filterDetailList()"],
[58, "focus", "this.style.borderColor='var(--sky)'"],
[59, "blur", "this.style.borderColor='var(--border)'"],
[60, "click", "if(event.target===this)closePedidoDetail()"],
[61, "click", "closePedidoDetail()"],
[62, "click", "downloadPedidoExcel()"],
[63, "click", "if(event.target===this)closeIngresoDetail()"],
[64, "click", "closeIngresoDetail()"],
[65, "click", "downloadIngresoExcel()"],
[66, "click", "if(event.target===this)closeRepararLotes()"],
[67, "click", "closeRepararLotes()"],
[68, "click", "scanIngresosSinLote()"],
[69, "click", "ejecutarReparacion()"],
[70, "click", "if(event.target===this)closeDiagnosticoStock()"],
[71, "click", "closeDiagnosticoStock()"],
[72, "keydown", "if(event.key==='Enter')runDiagnosticoStock()"],
[73, "click", "runDiagnosticoStock()"]
]
LH-DATA*/
window.__lh_operativo = {
1: ["click", function (event) {
spcdMostrarDiagnostico()
}],
2: ["click", function (event) {
doLogout()
}],
3: ["click", function (event) {
spcdVolverAtras('app.html?screen=roles')
}],
4: ["submit", function (event) {
return false
}],
5: ["submit", function (event) {
doChangePin(event)
}],
6: ["click", function (event) {
switchTab('dashboard')
}],
7: ["click", function (event) {
switchTab('stock')
}],
8: ["click", function (event) {
switchTab('movimientos')
}],
9: ["click", function (event) {
switchTab('pedidos')
}],
10: ["click", function (event) {
switchTab('bandeja')
}],
11: ["click", function (event) {
switchTab('catalogo')
}],
12: ["click", function (event) {
showDetail('total')
}],
13: ["click", function (event) {
showDetail('ok')
}],
14: ["click", function (event) {
showDetail('bajo')
}],
15: ["click", function (event) {
showDetail('critico')
}],
16: ["click", function (event) {
showDetail('sinstock')
}],
17: ["click", function (event) {
showDetail('lotes')
}],
18: ["click", function (event) {
filterStock('all',this)
}],
19: ["click", function (event) {
filterStock('MED',this)
}],
20: ["click", function (event) {
filterStock('INS',this)
}],
21: ["click", function (event) {
filterStock('alert',this)
}],
22: ["input", function (event) {
renderStockTable()
}],
23: ["click", function (event) {
openRepararLotes()
}],
24: ["click", function (event) {
openDiagnosticoStock()
}],
25: ["click", function (event) {
document.getElementById('ocr-input').click()
}],
26: ["change", function (event) {
handleOcrUpload(event)
}],
27: ["input", function (event) {
ocrAplicarDefaultsLote()
}],
28: ["input", function (event) {
ocrAplicarDefaultsLote()
}],
29: ["click", function (event) {
confirmOcrRemito()
}],
30: ["click", function (event) {
cancelOcr()
}],
31: ["click", function (event) {
toggleManualForm()
}],
32: ["change", function (event) {
onMovLoteChange()
}],
33: ["click", function (event) {
submitMovimiento()
}],
34: ["click", function (event) {
clearMovForm()
}],
35: ["click", function (event) {
mostrarLinkPedidos()
}],
36: ["click", function (event) {
showNewPedido()
}],
37: ["change", function (event) {
aplicarFiltrosPedidos()
}],
38: ["change", function (event) {
aplicarFiltrosPedidos()
}],
39: ["input", function (event) {
aplicarFiltrosPedidos()
}],
40: ["click", function (event) {
resetFiltrosPedidos()
}],
41: ["change", function (event) {
aplicarFiltrosBandeja()
}],
42: ["change", function (event) {
aplicarFiltrosBandeja()
}],
43: ["input", function (event) {
aplicarFiltrosBandeja()
}],
44: ["click", function (event) {
resetFiltrosBandeja()
}],
45: ["click", function (event) {
showCrearProducto()
}],
46: ["input", function (event) {
aplicarFiltrosCatalogo()
}],
47: ["click", function (event) {
resetFiltrosCatalogo()
}],
48: ["click", function (event) {
closeProductoModal()
}],
49: ["click", function (event) {
submitProducto()
}],
50: ["click", function (event) {
cargarPlantillaPedido()
}],
51: ["click", function (event) {
addPedidoItem()
}],
52: ["click", function (event) {
submitPedido()
}],
53: ["click", function (event) {
closePedidoModal()
}],
54: ["click", function (event) {
if(event.target===this)closeDetail()
}],
55: ["click", function (event) {
closeDetail()
}],
56: ["click", function (event) {
downloadDetailExcel()
}],
57: ["input", function (event) {
filterDetailList()
}],
58: ["focus", function (event) {
this.style.borderColor='var(--sky)'
}],
59: ["blur", function (event) {
this.style.borderColor='var(--border)'
}],
60: ["click", function (event) {
if(event.target===this)closePedidoDetail()
}],
61: ["click", function (event) {
closePedidoDetail()
}],
62: ["click", function (event) {
downloadPedidoExcel()
}],
63: ["click", function (event) {
if(event.target===this)closeIngresoDetail()
}],
64: ["click", function (event) {
closeIngresoDetail()
}],
65: ["click", function (event) {
downloadIngresoExcel()
}],
66: ["click", function (event) {
if(event.target===this)closeRepararLotes()
}],
67: ["click", function (event) {
closeRepararLotes()
}],
68: ["click", function (event) {
scanIngresosSinLote()
}],
69: ["click", function (event) {
ejecutarReparacion()
}],
70: ["click", function (event) {
if(event.target===this)closeDiagnosticoStock()
}],
71: ["click", function (event) {
closeDiagnosticoStock()
}],
72: ["keydown", function (event) {
if(event.key==='Enter')runDiagnosticoStock()
}],
73: ["click", function (event) {
runDiagnosticoStock()
}],
};
(function () {
  var T = window.__lh_operativo;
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
