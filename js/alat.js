/* =====================================================================
 * alat.js — QR code (encoder sendiri, tanpa CDN), Excel .xlsx (JSZip lokal,
 * dimuat saat dibutuhkan), PDF laporan & kwitansi (pdf-lib lokal), impor
 * Excel/CSV. Pustaka berat hanya dimuat saat tombol ditekan.
 * ===================================================================== */
'use strict';
var Alat = {
  _skrip: {},
  muatSkrip: function (src) {
    if (!this._skrip[src]) this._skrip[src] = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = src + '?v=' + (window.VERSI_FRONT || CFG.VERSI || '1'); s.onload = ok; s.onerror = function () { delete Alat._skrip[src]; gagal(new Error('Gagal memuat ' + src + '. Periksa koneksi.')); };
      document.head.appendChild(s);
    });
    return this._skrip[src];
  },
  unduh: function (blob, nama) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = nama; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  },
  linkPenuh: function (l) { l = String(l || ''); return /^https?:/.test(l) ? l : location.href.split('#')[0] + l.replace(/^.*?#/, '#'); },
  namaBerkas: function (s) { return String(s).replace(/[^\w\s.-]/g, '').replace(/\s+/g, ' ').trim(); },

  /* ---------- QR code: mode byte, koreksi galat M, versi 1–10 ---------- */
  qr: function (teks) {
    var data = Array.prototype.slice.call(new TextEncoder().encode(teks));
    var ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
    var mentah = function (v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
    var kapasitas = function (v) { return Math.floor(mentah(v) / 8) - ECC[v] * BLOK[v]; };
    var ver = 1; while (ver <= 10 && 4 + (ver < 10 ? 8 : 16) + data.length * 8 > kapasitas(ver) * 8) ver++;
    if (ver > 10) throw new Error('Teks QR terlalu panjang');
    var bits = [], tambah = function (v, n) { for (var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    tambah(4, 4); tambah(data.length, ver < 10 ? 8 : 16); data.forEach(function (b) { tambah(b, 8); });
    var cap = kapasitas(ver) * 8; tambah(0, Math.min(4, cap - bits.length)); tambah(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) tambah(pad, 8);
    var cw = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b); }
    var kali = function (x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
    var pembagi = function (d) { var r = []; for (var i = 0; i < d - 1; i++) r.push(0); r.push(1); var akar = 1; for (i = 0; i < d; i++) { for (var j = 0; j < r.length; j++) { r[j] = kali(r[j], akar); if (j + 1 < r.length) r[j] ^= r[j + 1]; } akar = kali(akar, 2); } return r; };
    var sisa = function (dat, div) { var r = div.map(function () { return 0; }); dat.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= kali(c, f); }); }); return r; };
    var nb = BLOK[ver], eccLen = ECC[ver], raw = Math.floor(mentah(ver) / 8), pendek = nb - raw % nb, lenPendek = Math.floor(raw / nb), div = pembagi(eccLen), blok = [], k = 0;
    for (i = 0; i < nb; i++) { var dat = cw.slice(k, k + lenPendek - eccLen + (i < pendek ? 0 : 1)); k += dat.length; var e = sisa(dat, div); if (i < pendek) dat.push(0); blok.push(dat.concat(e)); }
    var akhir = []; for (i = 0; i < blok[0].length; i++) for (j = 0; j < blok.length; j++) if (i !== lenPendek - eccLen || j >= pendek) akhir.push(blok[j][i]);
    var n = ver * 4 + 17, M = [], FN = [];
    for (i = 0; i < n; i++) { M.push(new Array(n).fill(false)); FN.push(new Array(n).fill(false)); }
    var set = function (x, y, d) { M[y][x] = d; FN[y][x] = true; };
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (p) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), x = p[0] + dx, y = p[1] + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } });
    if (ver > 1) {
      var na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2, pos = [6];
      for (var p2 = n - 7; pos.length < na; p2 -= step) pos.splice(1, 0, p2);
      pos.forEach(function (a, ia) { pos.forEach(function (bq, ib) { if ((ia === 0 && ib === 0) || (ia === 0 && ib === na - 1) || (ia === na - 1 && ib === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(a + dx, bq + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    }
    var format = function (mask) {
      var d = (0 << 3) | mask, r = d; for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bt = ((d << 10) | r) ^ 0x5412, bit = function (i) { return ((bt >>> i) & 1) !== 0; };
      for (i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, true);
    };
    format(0);
    if (ver >= 7) { var rv = ver; for (i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25); var vb = (ver << 12) | rv; for (i = 0; i < 18; i++) { var c = ((vb >>> i) & 1) !== 0, a1 = n - 11 + i % 3, b1 = Math.floor(i / 3); set(a1, b1, c); set(b1, a1, c); } }
    var ib2 = 0;
    for (var kanan = n - 1; kanan >= 1; kanan -= 2) {
      if (kanan === 6) kanan = 5;
      for (var v = 0; v < n; v++) for (j = 0; j < 2; j++) {
        var x = kanan - j, naik = ((kanan + 1) & 2) === 0, y = naik ? n - 1 - v : v;
        if (!FN[y][x] && ib2 < akhir.length * 8) { M[y][x] = ((akhir[ib2 >>> 3] >>> (7 - (ib2 & 7))) & 1) !== 0; ib2++; }
      }
    }
    var topeng = function (m) {
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var inv = [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, x * y % 2 + x * y % 3 === 0, (x * y % 2 + x * y % 3) % 2 === 0, ((x + y) % 2 + x * y % 3) % 2 === 0][m];
        if (!FN[y][x] && inv) M[y][x] = !M[y][x];
      }
    };
    var penalti = function () {
      var p = 0, gelap = 0, x, y;
      for (y = 0; y < n; y++) { var run = 1; for (x = 1; x < n; x++) { if (M[y][x] === M[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (x = 0; x < n; x++) { var run2 = 1; for (y = 1; y < n; y++) { if (M[y][x] === M[y - 1][x]) { run2++; if (run2 === 5) p += 3; else if (run2 > 5) p++; } else run2 = 1; } }
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c0 = M[y][x]; if (c0 === M[y][x + 1] && c0 === M[y + 1][x] && c0 === M[y + 1][x + 1]) p += 3; }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (M[y][x]) gelap++;
      return p + Math.floor(Math.abs(gelap * 20 - n * n * 10) / (n * n)) * 10;
    };
    var terbaik = 0, min = Infinity;
    for (var m = 0; m < 8; m++) { topeng(m); format(m); var pn = penalti(); if (pn < min) { min = pn; terbaik = m; } topeng(m); }
    topeng(terbaik); format(terbaik);
    return M;
  },
  qrSvg: function (teks, ukuran) {
    var M = Alat.qr(teks), n = M.length, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
    return '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" width="' + (ukuran || 160) + '" height="' + (ukuran || 160) + '" shape-rendering="crispEdges" role="img" aria-label="Kode QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#0F2E2B"/></svg>';
  },

  /* ---------- Excel .xlsx ---------- */
  kolomHuruf: function (i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; },
  xml: function (v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); },
  /** lembar: [{nama, kolom:[label], baris:[[nilai]]}] */
  xlsx: function (namaFile, lembar) {
    return Alat.muatSkrip('vendor/jszip.min.js').then(function () {
      var z = new JSZip(), ct = '', rel = '', sh = '';
      lembar.forEach(function (l, i) {
        var lebar = l.kolom.map(function (k, j) { return Math.min(48, Math.max(String(k).length, l.baris.slice(0, 200).reduce(function (m, r) { return Math.max(m, String(r[j] === undefined ? '' : r[j]).length); }, 0)) + 2); });
        var sel = function (v, r, c, s) {
          var ref = Alat.kolomHuruf(c) + r;
          if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + (s || 2) + '"><v>' + v + '</v></c>';
          if (v === null || v === undefined || v === '') return '';
          return '<c r="' + ref + '" t="inlineStr"' + (s ? ' s="' + s + '"' : '') + '><is><t xml:space="preserve">' + Alat.xml(v) + '</t></is></c>';
        };
        var rows = '<row r="1">' + l.kolom.map(function (k, c) { return sel(String(k), 1, c, 1); }).join('') + '</row>' +
          l.baris.map(function (r, ri) { return '<row r="' + (ri + 2) + '">' + r.map(function (v, c) { return sel(v, ri + 2, c, 0); }).join('') + '</row>'; }).join('');
        z.file('xl/worksheets/sheet' + (i + 1) + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
          lebar.map(function (w, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + rows + '</sheetData><autoFilter ref="A1:' + Alat.kolomHuruf(Math.max(0, l.kolom.length - 1)) + (l.baris.length + 1) + '"/></worksheet>');
        ct += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        rel += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
        sh += '<sheet name="' + Alat.xml(String(l.nama).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
      });
      z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct + '</Types>');
      z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
      z.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sh + '</sheets></workbook>');
      z.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel + '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
      z.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1E8C8A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
      return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
    }).then(function (blob) { Alat.unduh(blob, Alat.namaBerkas(namaFile) + '.xlsx'); return blob; });
  },
  /** Baca baris pertama berkas .xlsx / .csv → [{header: nilai}] */
  bacaTabel: function (file) {
    if (/\.csv$/i.test(file.name) || file.type === 'text/csv') return file.text().then(Alat.csv);
    return Alat.muatSkrip('vendor/jszip.min.js').then(function () { return JSZip.loadAsync(file); }).then(function (z) {
      var baca = function (p) { var f = z.file(p); return f ? f.async('string') : Promise.resolve(''); };
      return Promise.all([baca('xl/workbook.xml'), baca('xl/_rels/workbook.xml.rels'), baca('xl/sharedStrings.xml')]).then(function (h) {
        var dp = new DOMParser(), wb = dp.parseFromString(h[0], 'application/xml'), rels = dp.parseFromString(h[1], 'application/xml'), ss = h[2] ? dp.parseFromString(h[2], 'application/xml') : null;
        var lem = wb.getElementsByTagName('sheet')[0]; if (!lem) throw new Error('Berkas Excel tidak berisi lembar.');
        var rid = lem.getAttribute('r:id') || lem.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), target = 'worksheets/sheet1.xml';
        Array.prototype.forEach.call(rels.getElementsByTagName('Relationship'), function (r) { if (r.getAttribute('Id') === rid) target = r.getAttribute('Target'); });
        var str = ss ? Array.prototype.map.call(ss.getElementsByTagName('si'), function (si) { return Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join(''); }) : [];
        return baca('xl/' + target.replace(/^\/?xl\//, '').replace(/^\//, '')).then(function (x) {
          var doc = dp.parseFromString(x, 'application/xml'), grid = [];
          Array.prototype.forEach.call(doc.getElementsByTagName('row'), function (row) {
            var r = []; Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
              var ref = c.getAttribute('r') || '', col = 0; ref.replace(/^[A-Z]+/, function (m) { for (var i = 0; i < m.length; i++) col = col * 26 + m.charCodeAt(i) - 64; return m; });
              var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
              if (t === 's') val = str[+(v && v.textContent)] || ''; else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (q) { return q.textContent; }).join(''); else val = v ? v.textContent : '';
              r[col - 1] = val;
            });
            grid.push(r);
          });
          return Alat.keObjek(grid);
        });
      });
    });
  },
  csv: function (teks) {
    teks = teks.replace(/^﻿/, ''); var baris1 = teks.split(/\r?\n/)[0], pisah = (baris1.split(';').length > baris1.split(',').length) ? ';' : ',', grid = [], r = [], s = '', kutip = false;
    for (var i = 0; i < teks.length; i++) {
      var c = teks[i];
      if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { s += '"'; i++; } else kutip = false; } else s += c; }
      else if (c === '"') kutip = true; else if (c === pisah) { r.push(s); s = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; r.push(s); grid.push(r); r = []; s = ''; } else s += c;
    }
    if (s || r.length) { r.push(s); grid.push(r); }
    return Alat.keObjek(grid);
  },
  keObjek: function (grid) {
    var h = (grid[0] || []).map(function (x) { return String(x || '').trim(); });
    return grid.slice(1).filter(function (r) { return r.some(function (x) { return String(x || '').trim(); }); }).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = r[i] === undefined ? '' : String(r[i]).trim(); }); return o; });
  },

  /* ---------- PDF (pdf-lib, huruf standar Helvetica) ---------- */
  aman: function (t) { return String(t === undefined || t === null ? '' : t).replace(/[\u2028\u2029\n\r\t]+/g, ' ').replace(/[^\x20-\x7E\xA0-\xFF–—‘’“”•…€]/g, ''); },
  _pdfDasar: function (lanskap) {
    return Alat.muatSkrip('vendor/pdf-lib.min.js').then(function () {
      var L = PDFLib; return L.PDFDocument.create().then(function (doc) {
        return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold)]).then(function (f) {
          var W = lanskap ? 841.89 : 595.28, H = lanskap ? 595.28 : 841.89;
          return { L: L, doc: doc, f: f[0], b: f[1], W: W, H: H, rgb: function (h) { return L.rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255); } };
        });
      });
    });
  },
  potong: function (font, teks, ukuran, lebar) { teks = Alat.aman(teks); if (font.widthOfTextAtSize(teks, ukuran) <= lebar) return teks; while (teks.length > 1 && font.widthOfTextAtSize(teks + '…', ukuran) > lebar) teks = teks.slice(0, -1); return teks + '…'; },
  /** Laporan tabel ber-kop perumahan, periode, dan tanda tangan Kepala Lingkungan & Bendahara */
  pdfTabel: function (o) {
    var app = (Sesi.boot || {}).app || {}, lanskap = o.kolom.length > 5;
    return Alat._pdfDasar(lanskap).then(function (P) {
      var m = 40, lebarIsi = P.W - 2 * m, ukuran = 9, teal = P.rgb('#1E8C8A'), tinta = P.rgb('#1F3B36'), abu = P.rgb('#6E7978');
      var lebarK = o.kolom.map(function (k, j) { return Math.min(220, Math.max(P.b.widthOfTextAtSize(Alat.aman(k), ukuran), o.baris.slice(0, 300).reduce(function (mx, r) { return Math.max(mx, P.f.widthOfTextAtSize(Alat.aman(r[j]), ukuran)); }, 0)) + 12); });
      var tot = lebarK.reduce(function (a, b) { return a + b; }, 0); lebarK = lebarK.map(function (w) { return w / tot * lebarIsi; });
      var hal = null, y = 0, noHal = 0;
      var kop = function () {
        hal = P.doc.addPage([P.W, P.H]); noHal++; y = P.H - m;
        hal.drawRectangle({ x: 0, y: P.H - 8, width: P.W, height: 8, color: teal });
        hal.drawText(Alat.aman(app.nama || 'WargaHuma'), { x: m, y: y - 14, size: 15, font: P.b, color: tinta });
        if (app.alamat) hal.drawText(Alat.potong(P.f, app.alamat, 9, lebarIsi), { x: m, y: y - 28, size: 9, font: P.f, color: abu });
        hal.drawText(Alat.aman(o.judul), { x: m, y: y - 48, size: 12, font: P.b, color: tinta });
        hal.drawText(Alat.aman((o.periode ? 'Periode: ' + o.periode + '   ·   ' : '') + 'Dicetak: ' + F.waktu(F.hariIni() + ' ' + F.dua(new Date().getHours()) + ':' + F.dua(new Date().getMinutes()))), { x: m, y: y - 62, size: 8.5, font: P.f, color: abu });
        hal.drawLine({ start: { x: m, y: y - 70 }, end: { x: P.W - m, y: y - 70 }, thickness: .8, color: teal });
        y -= 92; kepalaTbl();
        hal.drawText('Halaman ' + noHal, { x: P.W - m - 50, y: 22, size: 8, font: P.f, color: abu });
        hal.drawText('WargaHuma · ' + Alat.aman(app.nama || ''), { x: m, y: 22, size: 8, font: P.f, color: abu });
      };
      var kepalaTbl = function () {
        hal.drawRectangle({ x: m, y: y - 6, width: lebarIsi, height: 18, color: teal });
        var x = m; o.kolom.forEach(function (k, j) { hal.drawText(Alat.potong(P.b, k, ukuran, lebarK[j] - 8), { x: x + 4, y: y, size: ukuran, font: P.b, color: P.L.rgb(1, 1, 1) }); x += lebarK[j]; });
        y -= 20;
      };
      kop();
      o.baris.forEach(function (r, i) {
        if (y < 60) kop();
        if (i % 2) hal.drawRectangle({ x: m, y: y - 5, width: lebarIsi, height: 16, color: P.rgb('#EEF7F5') });
        var x = m; r.forEach(function (v, j) { var kanan = typeof v === 'number', t = Alat.potong(P.f, kanan ? F.angka(v) : v, ukuran, lebarK[j] - 8), w = P.f.widthOfTextAtSize(t, ukuran); hal.drawText(t, { x: kanan ? x + lebarK[j] - 4 - w : x + 4, y: y, size: ukuran, font: P.f, color: tinta }); x += lebarK[j]; });
        y -= 16;
      });
      if (o.total) { hal.drawLine({ start: { x: m, y: y + 10 }, end: { x: P.W - m, y: y + 10 }, thickness: .6, color: abu }); hal.drawText(Alat.aman(o.total), { x: m + 4, y: y - 4, size: 9.5, font: P.b, color: tinta }); y -= 20; }
      if (y < 140) kop();
      var tt = [['Kepala Lingkungan', app.kaling || ''], ['Bendahara', app.bendahara || '']], kol = lebarIsi / 2;
      hal.drawText(Alat.aman((app.alamat ? '' : '') + F.tglPanjang(F.hariIni())), { x: m + kol + 20, y: y - 20, size: 9, font: P.f, color: tinta });
      tt.forEach(function (t, i) {
        var x = m + i * kol + 20;
        hal.drawText(Alat.aman(t[0]), { x: x, y: y - 36, size: 9.5, font: P.b, color: tinta });
        hal.drawLine({ start: { x: x, y: y - 92 }, end: { x: x + 160, y: y - 92 }, thickness: .6, color: abu });
        hal.drawText(Alat.aman(t[1]), { x: x, y: y - 104, size: 9, font: P.f, color: tinta });
      });
      return P.doc.save();
    }).then(function (bytes) { var blob = new Blob([bytes], { type: 'application/pdf' }); Alat.unduh(blob, Alat.namaBerkas(o.nama || o.judul) + '.pdf'); return blob; });
  },
  terbilang: function (n) {
    n = Math.floor(Math.abs(+n || 0)); var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    var f = function (x) { if (x < 12) return s[x]; if (x < 20) return f(x - 10) + ' belas'; if (x < 100) return f(Math.floor(x / 10)) + ' puluh ' + f(x % 10); if (x < 200) return 'seratus ' + f(x - 100); if (x < 1000) return f(Math.floor(x / 100)) + ' ratus ' + f(x % 100);
      if (x < 2000) return 'seribu ' + f(x - 1000); if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000); if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6); return f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9); };
    var t = f(n).replace(/\s+/g, ' ').trim(); return (t || 'nol') + ' rupiah';
  },
  /** Kwitansi A5 lanskap dengan QR verifikasi ber-HMAC */
  pdfKwitansi: function (k) {
    return Alat.muatSkrip('vendor/pdf-lib.min.js').then(function () {
      var L = PDFLib; return L.PDFDocument.create().then(function (doc) {
        return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold)]).then(function (fs) {
          var f = fs[0], b = fs[1], W = 595.28, H = 419.53, p = doc.addPage([W, H]), rgb = function (h) { return L.rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255); };
          var tinta = rgb('#1F3B36'), abu = rgb('#6E7978'), teal = rgb('#0F6E6C');
          p.drawRectangle({ x: 0, y: H - 70, width: W, height: 70, color: teal });
          p.drawText(Alat.aman(k.perumahan || 'WargaHuma'), { x: 32, y: H - 34, size: 16, font: b, color: L.rgb(1, 1, 1) });
          if (k.alamat) p.drawText(Alat.potong(f, k.alamat, 8.5, 330), { x: 32, y: H - 50, size: 8.5, font: f, color: L.rgb(.9, 1, .98) });
          p.drawText('KWITANSI PEMBAYARAN', { x: W - 32 - b.widthOfTextAtSize('KWITANSI PEMBAYARAN', 12), y: H - 34, size: 12, font: b, color: L.rgb(1, 1, 1) });
          p.drawText(Alat.aman(k.no), { x: W - 32 - f.widthOfTextAtSize(Alat.aman(k.no), 10), y: H - 50, size: 10, font: f, color: L.rgb(.9, 1, .98) });
          var y = H - 98, baris = function (lbl, val, tebal) { p.drawText(lbl, { x: 32, y: y, size: 9.5, font: f, color: abu }); p.drawText(Alat.potong(tebal ? b : f, val, 10, 300), { x: 140, y: y, size: 10, font: tebal ? b : f, color: tinta }); y -= 17; };
          baris('Tanggal', F.tglPanjang(k.tanggal)); baris('Telah terima dari', k.nama + (k.rumah ? ' (' + k.rumah + ')' : ''), true); baris('Metode', k.metode);
          y -= 4; p.drawLine({ start: { x: 32, y: y + 8 }, end: { x: 440, y: y + 8 }, thickness: .6, color: rgb('#BDC9C8') });
          (k.items || []).slice(0, 9).forEach(function (it) {
            p.drawText(Alat.potong(f, it.nama + ' · ' + F.bulan(it.bulan), 9.5, 290), { x: 32, y: y - 6, size: 9.5, font: f, color: tinta });
            var v = F.rp(it.jumlah); p.drawText(v, { x: 440 - f.widthOfTextAtSize(v, 9.5), y: y - 6, size: 9.5, font: f, color: tinta }); y -= 16;
          });
          if ((k.items || []).length > 9) { p.drawText('… dan ' + (k.items.length - 9) + ' tagihan lainnya', { x: 32, y: y - 6, size: 9, font: f, color: abu }); y -= 16; }
          p.drawRectangle({ x: 32, y: y - 30, width: 408, height: 26, color: rgb('#E1F3F0') });
          p.drawText('TOTAL', { x: 42, y: y - 21, size: 10, font: b, color: tinta });
          var tt = F.rp(k.total); p.drawText(tt, { x: 430 - b.widthOfTextAtSize(tt, 13), y: y - 22, size: 13, font: b, color: teal });
          p.drawText(Alat.potong(f, 'Terbilang: ' + Alat.terbilang(k.total), 8.5, 408), { x: 32, y: y - 44, size: 8.5, font: f, color: abu });
          var M = Alat.qr(Alat.linkPenuh(k.link || ('#/kwitansi/' + k.kode))), n = M.length, s = 112 / (n + 4), qx = W - 32 - 112, qy = 118;
          p.drawRectangle({ x: qx, y: qy, width: 112, height: 112, color: L.rgb(1, 1, 1) });
          for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) if (M[yy][xx]) p.drawRectangle({ x: qx + (xx + 2) * s, y: qy + 112 - (yy + 3) * s, width: s + .05, height: s + .05, color: rgb('#0F2E2B') });
          p.drawText('Pindai untuk cek keaslian', { x: qx + 56 - f.widthOfTextAtSize('Pindai untuk cek keaslian', 7.5) / 2, y: qy - 12, size: 7.5, font: f, color: abu });
          p.drawText('Bendahara', { x: W - 32 - 112, y: 82, size: 9, font: b, color: tinta });
          p.drawText(Alat.potong(f, k.diverifikasi || k.bendahara || '', 9, 140), { x: W - 32 - 112, y: 40, size: 9, font: f, color: tinta });
          p.drawLine({ start: { x: W - 32 - 112, y: 52 }, end: { x: W - 32, y: 52 }, thickness: .6, color: abu });
          p.drawText(Alat.potong(f, 'Dokumen sah dibuat oleh sistem WargaHuma. Kode: ' + (k.kode || ''), 7.5, 380), { x: 32, y: 26, size: 7.5, font: f, color: abu });
          return doc.save();
        });
      });
    }).then(function (bytes) { var blob = new Blob([bytes], { type: 'application/pdf' }); Alat.unduh(blob, 'Kwitansi ' + Alat.namaBerkas(k.no) + '.pdf'); return blob; });
  },
  /** Ekspor isi tabel yang sedang tampil (sesudah cari/filter) */
  eksporTabel: function (cfg, jenis, btn) {
    var e = cfg.ekspor, rows = cfg._semua || cfg.data, kolom = e.kolom.map(function (k) { return k.label; }), baris = rows.map(function (r) { return e.kolom.map(function (k) { var v = k.v(r); return v === undefined || v === null ? '' : v; }); });
    var pr = jenis === 'xlsx' ? Alat.xlsx(e.nama || e.judul, [{ nama: e.judul, kolom: kolom, baris: baris }]) : Alat.pdfTabel({ judul: e.judul, periode: e.periode, kolom: kolom, baris: baris, total: e.total ? e.total(rows) : '', nama: e.nama });
    UI.sibuk(btn, pr).then(function () { UI.toast(jenis === 'xlsx' ? 'Excel diunduh' : 'PDF diunduh', 'sukses'); }, function (er) { UI.galat(er); });
  }
};
