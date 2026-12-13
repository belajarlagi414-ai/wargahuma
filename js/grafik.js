/* =====================================================================
 * grafik.js — grafik SVG buatan sendiri (tanpa pustaka/CDN).
 * Garis 2px + area tipis, kolom ≤ 28px ujung membulat dari satu garis dasar,
 * celah 2px antar segmen, legenda untuk ≥ 2 seri, tooltip saat disentuh.
 * Palet --g1..--g4 lulus validator CVD (terang & gelap).
 * ===================================================================== */
'use strict';
var Grafik = {
  warna: function (v) { return 'var(' + v + ')'; },
  tikY: function (maks) {
    if (maks <= 0) return [0, 1];
    var kasar = maks / 4, p = Math.pow(10, Math.floor(Math.log10(kasar))), n = kasar / p, langkah = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p, out = [];
    for (var v = 0; v <= maks + langkah * .001; v += langkah) out.push(v);
    if (out[out.length - 1] < maks) out.push(out[out.length - 1] + langkah);
    return out;
  },
  ringkas: function (v) { var a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(1).replace('.0', '').replace('.', ',') + ' M' : a >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + ' jt' : a >= 1e3 ? Math.round(v / 1e3) + ' rb' : String(Math.round(v)); },
  legenda: function (seri) { return '<div class="legenda">' + seri.map(function (s) { return '<span><i style="background:' + Grafik.warna(s.warna) + '"></i>' + esc(s.nama) + '</span>'; }).join('') + '</div>'; },
  /** Garis (dengan area tipis). seri: [{nama, warna:'--g1', nilai:[]}], label: [] */
  garis: function (o) {
    var W = o.lebar || (window.innerWidth < 768 ? Math.max(300, window.innerWidth - 64) : 680), H = o.tinggi || (W < 500 ? 220 : 260), kiri = 52, kanan = 16, atas = 14, bawah = 30, lw = W - kiri - kanan, lh = H - atas - bawah, n = o.label.length;
    var maks = Math.max.apply(null, [0].concat(o.seri.map(function (s) { return Math.max.apply(null, s.nilai); }))), tik = Grafik.tikY(maks), top = tik[tik.length - 1] || 1;
    var x = function (i) { return kiri + (n === 1 ? lw / 2 : i * lw / (n - 1)); }, y = function (v) { return atas + lh - v / top * lh; };
    var halus = function (pts) {
      if (pts.length < 2) return 'M' + pts[0][0] + ' ' + pts[0][1];
      var d = 'M' + pts[0][0] + ' ' + pts[0][1];
      for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, t = .18;
        d += ' C' + (p1[0] + (p2[0] - p0[0]) * t) + ' ' + Math.min(atas + lh, p1[1] + (p2[1] - p0[1]) * t) + ',' + (p2[0] - (p3[0] - p1[0]) * t) + ' ' + Math.min(atas + lh, p2[1] - (p3[1] - p1[1]) * t) + ',' + p2[0] + ' ' + p2[1]; }
      return d;
    };
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik garis') + '">';
    tik.forEach(function (v) { s += '<line class="grid-g" x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (kiri - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (o.format ? o.format(v) : Grafik.ringkas(v)) + '</text>'; });
    var lompat = n > 8 && W < 500 ? 2 : 1;
    o.label.forEach(function (l, i) { if (i % lompat === 0) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    o.seri.forEach(function (sr) {
      var pts = sr.nilai.map(function (v, i) { return [x(i), y(v)]; }), d = halus(pts);
      s += '<path d="' + d + ' L' + x(n - 1) + ' ' + (atas + lh) + ' L' + x(0) + ' ' + (atas + lh) + ' Z" fill="' + Grafik.warna(sr.warna) + '" opacity=".10"/>';
      s += '<path d="' + d + '" fill="none" stroke="' + Grafik.warna(sr.warna) + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
      var akhir = pts[pts.length - 1]; s += '<circle cx="' + akhir[0] + '" cy="' + akhir[1] + '" r="4.5" fill="' + Grafik.warna(sr.warna) + '" stroke="var(--kaca-kuat)" stroke-width="2"/>';
    });
    o.label.forEach(function (l, i) {
      var lebar = lw / Math.max(1, n - 1), tip = '<b>' + esc(o.labelPanjang ? o.labelPanjang[i] : l) + '</b><br>' + o.seri.map(function (sr) { return '<i style="background:' + Grafik.warna(sr.warna) + '"></i>' + esc(sr.nama) + ': ' + esc(o.formatTip ? o.formatTip(sr.nilai[i]) : sr.nilai[i]); }).join('<br>');
      s += '<g class="pita-x" data-tip="' + esc(tip) + '"><rect x="' + (x(i) - lebar / 2) + '" y="' + atas + '" width="' + lebar + '" height="' + lh + '" fill="transparent"/>' +
        '<line class="silang" x1="' + x(i) + '" x2="' + x(i) + '" y1="' + atas + '" y2="' + (atas + lh) + '" stroke="var(--teks-2)" stroke-width="1"/>' +
        o.seri.map(function (sr) { return '<circle class="silang" cx="' + x(i) + '" cy="' + y(sr.nilai[i]) + '" r="4.5" fill="' + Grafik.warna(sr.warna) + '" stroke="var(--kaca-kuat)" stroke-width="2"/>'; }).join('') + '</g>';
    });
    return s + '</svg>';
  },
  /** Kolom bertumpuk per kategori: data [{label, seg:[{nilai, warna, nama}], atas:'92%'}] */
  kolom: function (o) {
    var W = o.lebar || Math.max(300, Math.min(420, o.data.length * 72)), H = o.tinggi || 220, atas = 24, bawah = 28, lh = H - atas - bawah, slot = W / o.data.length, lebar = Math.min(28, slot * .5);
    var maks = Math.max(1, Math.max.apply(null, o.data.map(function (d) { return d.seg.reduce(function (a, x) { return a + x.nilai; }, 0); })));
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik kolom') + '"><line class="grid-g" x1="0" x2="' + W + '" y1="' + (atas + lh) + '" y2="' + (atas + lh) + '"/>';
    o.data.forEach(function (d, i) {
      var cx = slot * i + slot / 2, yy = atas + lh, total = d.seg.reduce(function (a, x) { return a + x.nilai; }, 0), seg = d.seg.filter(function (x) { return x.nilai > 0; });
      var tip = '<b>' + esc(d.label) + '</b><br>' + d.seg.map(function (x) { return '<i style="background:' + Grafik.warna(x.warna) + '"></i>' + esc(x.nama) + ': ' + x.nilai; }).join('<br>');
      s += '<g data-tip="' + esc(tip) + '"><rect x="' + (cx - slot / 2) + '" y="' + atas + '" width="' + slot + '" height="' + lh + '" fill="transparent"/>';
      seg.forEach(function (x, j) {
        var h = x.nilai / maks * lh - (j < seg.length - 1 ? 2 : 0); if (h <= 0) return;
        yy -= h; var r = j === seg.length - 1 ? 4 : 0;
        s += '<path d="M' + (cx - lebar / 2) + ' ' + (yy + h) + ' V' + (yy + r) + (r ? ' Q' + (cx - lebar / 2) + ' ' + yy + ' ' + (cx - lebar / 2 + r) + ' ' + yy + ' H' + (cx + lebar / 2 - r) + ' Q' + (cx + lebar / 2) + ' ' + yy + ' ' + (cx + lebar / 2) + ' ' + (yy + r) : ' H' + (cx + lebar / 2)) + ' V' + (yy + h) + ' Z" fill="' + Grafik.warna(x.warna) + '"/>';
        yy -= 2;
      });
      s += '</g><text x="' + cx + '" y="' + (Math.min(yy, atas + lh) - 6) + '" text-anchor="middle" style="fill:var(--judul);font-weight:600">' + esc(d.atas || total) + '</text>';
      s += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label) + '</text>';
    });
    return s + '</svg>';
  },
  /** Donat: data [{nama, nilai, warna}] dengan celah 2px dan total di tengah */
  donat: function (o) {
    var total = o.data.reduce(function (a, x) { return a + x.nilai; }, 0) || 1, R = 70, r = 46, cx = 80, cy = 80, sudut = -Math.PI / 2, celah = .025;
    var s = '<svg class="grafik" viewBox="0 0 160 160" style="max-width:180px" role="img" aria-label="' + esc(o.judul || 'Grafik donat') + '">';
    var titik = function (a, rad) { return (cx + rad * Math.cos(a)).toFixed(2) + ' ' + (cy + rad * Math.sin(a)).toFixed(2); };
    o.data.filter(function (x) { return x.nilai > 0; }).forEach(function (x, i, arr) {
      var besar = x.nilai / total * Math.PI * 2, a0 = sudut + (arr.length > 1 ? celah : 0), a1 = sudut + besar - (arr.length > 1 ? celah : 0); sudut += besar;
      if (arr.length === 1) { s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R + r) / 2 + '" fill="none" stroke="' + Grafik.warna(x.warna) + '" stroke-width="' + (R - r) + '" data-tip="' + esc('<b>' + x.nama + '</b><br>' + x.nilai + ' (100%)') + '"/>'; return; }
      var besarArc = a1 - a0 > Math.PI ? 1 : 0;
      s += '<path data-tip="' + esc('<b>' + x.nama + '</b><br>' + x.nilai + ' (' + Math.round(x.nilai / total * 100) + '%)') + '" d="M' + titik(a0, R) + ' A' + R + ' ' + R + ' 0 ' + besarArc + ' 1 ' + titik(a1, R) + ' L' + titik(a1, r) + ' A' + r + ' ' + r + ' 0 ' + besarArc + ' 0 ' + titik(a0, r) + ' Z" fill="' + Grafik.warna(x.warna) + '"/>';
    });
    s += '<text x="80" y="80" text-anchor="middle" style="font-family:var(--f-judul);font-size:24px;font-weight:700;fill:var(--judul)">' + esc(o.tengah !== undefined ? o.tengah : total) + '</text>';
    s += '<text x="80" y="98" text-anchor="middle" style="font-size:11px">' + esc(o.tengahLabel || 'Total') + '</text></svg>';
    return s;
  },
  /** Batang horizontal (satu seri, tanpa legenda) */
  batangH: function (data, warna) {
    return '<div class="batang-h">' + data.map(function (d, i) {
      return '<div class="b" data-tip="' + esc('<b>' + d.label + '</b><br>' + (d.tip || d.nilai + '%')) + '"><div><span>' + esc(d.label) + '</span><span class="angka">' + esc(d.teks || d.nilai + '%') + '</span></div>' +
        '<span class="rel"><i style="width:' + Math.max(0, Math.min(100, d.nilai)) + '%;background:' + Grafik.warna(d.warna || warna || '--g1') + '"></i></span></div>';
    }).join('') + '</div>';
  }
};
/* Tooltip global untuk elemen ber-data-tip */
(function () {
  var tip = null;
  var tampil = function (e, t) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); }
    tip.innerHTML = t.getAttribute('data-tip'); tip.hidden = false;
    var x = (e.touches ? e.touches[0].clientX : e.clientX), y = (e.touches ? e.touches[0].clientY : e.clientY), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x + 14)) + 'px'; tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
  };
  document.addEventListener('mousemove', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) tampil(e, t); else if (tip) tip.hidden = true; });
  document.addEventListener('touchstart', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) tampil(e, t); else if (tip) tip.hidden = true; }, { passive: true });
  var st = document.createElement('style'); st.textContent = '.pita-x .silang{opacity:0}.pita-x:hover .silang{opacity:1}';
  document.head.appendChild(st);
})();
