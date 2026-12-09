/* Panel médico · escritor mínimo de .xlsx (ZIP sin compresión + SpreadsheetML), sin librerías. Expone PMXLSX.build(hojas). */
(function () {
'use strict';
/* Escritor mínimo de .xlsx (ZIP sin compresión + XML). Sin librerías externas. */
const PMXLSX = (function(){
  const te = new TextEncoder();
  const T = (() => { const t = new Uint32Array(256); for (let n=0;n<256;n++){ let c=n; for (let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i=0;i<b.length;i++) c = T[(c^b[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
  const xe = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const col = n => { let s=''; n++; while(n>0){ const m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=Math.floor((n-1)/26);} return s; };

  function zip(files){
    const parts = [], cent = []; let off = 0;
    const dt = new Date();
    const dosT = (dt.getHours()<<11)|(dt.getMinutes()<<5)|(dt.getSeconds()>>1);
    const dosD = ((dt.getFullYear()-1980)<<9)|((dt.getMonth()+1)<<5)|dt.getDate();
    files.forEach(f => {
      const name = te.encode(f.name), data = f.data, c = crc(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0,0x04034b50,true); lh.setUint16(4,20,true); lh.setUint16(6,0x0800,true); lh.setUint16(8,0,true);
      lh.setUint16(10,dosT,true); lh.setUint16(12,dosD,true); lh.setUint32(14,c,true); lh.setUint32(18,data.length,true);
      lh.setUint32(22,data.length,true); lh.setUint16(26,name.length,true); lh.setUint16(28,0,true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0,0x02014b50,true); ch.setUint16(4,20,true); ch.setUint16(6,20,true); ch.setUint16(8,0x0800,true); ch.setUint16(10,0,true);
      ch.setUint16(12,dosT,true); ch.setUint16(14,dosD,true); ch.setUint32(16,c,true); ch.setUint32(20,data.length,true);
      ch.setUint32(24,data.length,true); ch.setUint16(28,name.length,true); ch.setUint16(30,0,true); ch.setUint16(32,0,true);
      ch.setUint16(34,0,true); ch.setUint16(36,0,true); ch.setUint32(38,0,true); ch.setUint32(42,off,true);
      cent.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + data.length;
    });
    const csize = cent.reduce((a,b)=>a+b.length,0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0,0x06054b50,true); e.setUint16(4,0,true); e.setUint16(6,0,true); e.setUint16(8,files.length,true);
    e.setUint16(10,files.length,true); e.setUint32(12,csize,true); e.setUint32(16,off,true); e.setUint16(20,0,true);
    const all = [...parts, ...cent, new Uint8Array(e.buffer)];
    const out = new Uint8Array(all.reduce((a,b)=>a+b.length,0)); let p = 0;
    all.forEach(b => { out.set(b,p); p += b.length; });
    return out;
  }

  /* celda: valor, o {v, s} con s = estilo (1 encabezado, 2 verde, 3 ámbar, 4 rojo, 5 nota en negrita) */
  function cellXml(c, r, ci){
    const ref = col(ci) + r;
    let v = c, s = 0;
    if (c && typeof c === 'object' && 'v' in c) { v = c.v; s = c.s || 0; }
    const st = s ? ' s="'+s+'"' : '';
    if (v === null || v === undefined || v === '') return s ? '<c r="'+ref+'"'+st+'/>' : '';
    if (typeof v === 'number' && isFinite(v)) return '<c r="'+ref+'"'+st+'><v>'+v+'</v></c>';
    return '<c r="'+ref+'"'+st+' t="inlineStr"><is><t xml:space="preserve">'+xe(v)+'</t></is></c>';
  }
  /* nota (opcional): una línea de texto arriba del encabezado, p. ej. de qué lectura salen los datos */
  function sheetXml(cols, rows, nota){
    const o = nota ? 1 : 0, h = 1 + o, nC = cols.length, nR = rows.length + h;
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    x += '<sheetViews><sheetView workbookViewId="0"><pane ySplit="'+h+'" topLeftCell="A'+(h+1)+'" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    x += '<cols>' + cols.map((c,i) => '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+(c.w||14)+'" customWidth="1"/>').join('') + '</cols><sheetData>';
    if (o) x += '<row r="1">' + cellXml({v:nota, s:5}, 1, 0) + '</row>';
    x += '<row r="'+h+'">' + cols.map((c,i) => cellXml({v:c.h, s:1}, h, i)).join('') + '</row>';
    rows.forEach((row, ri) => { const r = ri + h + 1; x += '<row r="'+r+'">' + row.map((c,i) => cellXml(c, r, i)).join('') + '</row>'; });
    x += '</sheetData>';
    if (rows.length) x += '<autoFilter ref="A'+h+':'+col(nC-1)+nR+'"/>';
    return x + '</worksheet>';
  }
  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
    + '<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FF1F3A6E"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFC6EFCE"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFFFEB9C"/><bgColor indexed="64"/></patternFill></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFFFC7CE"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
    + '<xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1"/>'
    + '<xf numFmtId="0" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1"/>'
    + '<xf numFmtId="0" fontId="0" fillId="5" borderId="0" xfId="0" applyFill="1"/>'
    + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  /* sheets: [{name, cols:[{h,w}], rows:[[celda,…]], nota?}] → Uint8Array (.xlsx) */
  function build(sheets){
    const names = [];
    sheets.forEach(sh => {
      let n = String(sh.name).replace(/[\\/?*\[\]:]/g,' ').trim().slice(0,31) || 'Hoja';
      let k = 2, base = n; while (names.includes(n)) { n = base.slice(0,28) + ' ' + (k++); }
      names.push(n);
    });
    const N = sheets.length, X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const files = [
      { name:'[Content_Types].xml', data: te.encode(X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + sheets.map((s,i) => '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')
        + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>') },
      { name:'_rels/.rels', data: te.encode(X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
      { name:'xl/workbook.xml', data: te.encode(X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
        + names.map((n,i) => '<sheet name="'+xe(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('') + '</sheets></workbook>') },
      { name:'xl/_rels/workbook.xml.rels', data: te.encode(X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + sheets.map((s,i) => '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')
        + '<Relationship Id="rId'+(N+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>') },
      { name:'xl/styles.xml', data: te.encode(STYLES) }
    ];
    sheets.forEach((s,i) => files.push({ name:'xl/worksheets/sheet'+(i+1)+'.xml', data: te.encode(sheetXml(s.cols, s.rows, s.nota)) }));
    return zip(files);
  }
  return { build };
})();
window.PMXLSX = PMXLSX;
})();
