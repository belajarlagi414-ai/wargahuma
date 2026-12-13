/* hal-dashboard.js — Dashboard pengurus (Admin/Bendahara/Koordinator) dan Beranda portal warga. */
'use strict';
var Hal = window.Hal || {};
Hal.agendaKartu = function (a, kecil) {
  if (!a) return UI.kosong('Belum ada agenda terdekat.', 'calendar-days');
  var d = F.keDate(a.tanggal), sisa = a.sisaHari === 0 ? 'Hari ini' : a.sisaHari === 1 ? 'Besok' : a.sisaHari + ' hari lagi';
  return '<a class="agenda" href="#/kegiatan/' + encodeURIComponent(a.id) + '" style="text-decoration:none">' +
    '<span class="tgl-kotak ' + Hal.kelasKategori(a.kategori) + '"><b>' + d.getDate() + '</b><small>' + BLN[d.getMonth()].toUpperCase() + '</small></span>' +
    '<span style="flex:1;min-width:0"><b class="tebal" style="font-size:16px;display:block">' + esc(a.judul) + '</b>' +
    '<span class="meta" style="margin-top:6px"><span>' + ik('clock') + esc(HARI[d.getDay()] + ', ' + F.tgl(a.tanggal) + ' · ' + a.jam + (a.jamSelesai ? '–' + a.jamSelesai : '')) + '</span><span>' + ik('map-pin') + esc(a.lokasi) + '</span></span></span>' +
    (kecil ? '' : '<span class="chip toska">' + sisa + '</span>') + '</a>';
};
Hal.kelasKategori = function (k) { var daftar = (Sesi.boot && Sesi.boot.app.kategoriKegiatan) || []; var i = daftar.indexOf(k); return 'kat-' + (i < 0 ? 4 : i % 4); };
Hal.statusIuranKartu = function (d) {
  var t = d.iuran, total = t.lunas + t.menunggu + t.belum || 1;
  return '<div class="kartu"><div class="kartu-h"><h3>Status Iuran ' + esc(BULAN[+d.bulan.slice(5) - 1]) + '</h3><a class="kanan" href="#/iuran">Lihat detail</a></div>' +
    '<div class="progres" role="img" aria-label="Lunas ' + t.lunas + ', menunggu ' + t.menunggu + ', belum ' + t.belum + '">' + (t.lunas ? '<i class="p-lunas" style="width:' + t.lunas / total * 100 + '%"></i>' : '') + (t.menunggu ? '<i class="p-tunggu" style="width:' + t.menunggu / total * 100 + '%"></i>' : '') + (t.belum ? '<i class="p-belum" style="width:' + t.belum / total * 100 + '%"></i>' : '') + '</div>' +
    '<div class="ringkas4 dua"><div><div class="label-k">Total KK</div><div class="nilai angka">' + F.angka(d.totalKK) + '</div></div><div><div class="label-k" style="color:var(--primer)">Lunas</div><div class="nilai angka" style="color:var(--primer-gelap)">' + t.lunas + '</div></div>' +
    '<div><div class="label-k">Menunggu</div><div class="nilai angka">' + t.menunggu + '</div></div><div><div class="label-k" style="color:#d4567a">Belum</div><div class="nilai angka" style="color:#d4567a">' + t.belum + '</div></div></div>' +
    (t.tanpa ? '<p class="redup kecil" style="margin:12px 0 0">' + t.tanpa + ' KK belum punya tagihan bulan ini.</p>' : '') + '</div>';
};
Hal.stat = function (label, nilai, ikon, warna, ubah) {
  return '<div class="kartu padat stat"><span class="ikon-kotak ik-' + warna + '">' + ik(ikon) + '</span><span style="min-width:0"><span class="label-k">' + esc(label) + '</span><div class="nilai angka">' + nilai + '</div></span>' + (ubah || '') + '</div>';
};

Router.daftar('dashboard', {
  judul: 'Dashboard',
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var me = Sesi.boot.me, ctaHref = me.peran === 'Koordinator' ? '#/iuran?tab=tunggakan' : '#/blast?target=belum';
      var peringkat = d.perBlok.map(function (b, i) {
        return '<tr><td class="angka">' + (i + 1) + '</td><td><span class="nama"><span class="avatar av' + (i % 4) + '" style="width:32px;height:32px;font-size:13px">' + esc(b.blok) + '</span><b>Blok ' + esc(b.blok) + '</b></span></td><td class="kanan angka">' + b.kk + '</td><td class="kanan angka" style="color:var(--primer-gelap)">' + b.lunas + '</td><td class="kanan angka" style="color:#d4567a">' + (b.belum + b.menunggu) + '</td><td class="kanan angka tebal">' + b.persen + '%</td></tr>';
      }).join('');
      var bars = d.perBlok.map(function (b) { return { label: 'Blok ' + b.blok, nilai: b.persen, tip: b.lunas + ' dari ' + (b.lunas + b.belum + b.menunggu) + ' KK lunas' }; });
      var kas = d.kas || [];
      ctx.el.innerHTML =
        (d.verifikasi && me.peran !== 'Koordinator' ? '<a class="pita info" href="#/iuran?tab=verifikasi">' + ik('receipt') + '<span><b>' + d.verifikasi + ' bukti transfer</b> menunggu verifikasi.</span><span class="isi-kanan">Periksa ' + ik('arrow-right', 'k') + '</span></a>' : '') +
        '<div class="grid g-dash"><div class="kolom">' +
        '<div class="kartu"><div class="kartu-h"><h3>Agenda Terdekat</h3><a class="kanan" href="#/kegiatan">Lihat kalender</a></div>' + Hal.agendaKartu(d.agenda[0]) +
        (d.agenda.length > 1 ? '<div class="daftar" style="margin-top:8px">' + d.agenda.slice(1).map(function (a) { return '<a class="item" href="#/kegiatan/' + encodeURIComponent(a.id) + '" style="text-decoration:none">' + ik('calendar-days') + '<span class="isi"><b>' + esc(a.judul) + '</b><small class="redup">' + esc(F.tglPanjang(a.tanggal) + ' · ' + a.jam) + '</small></span><span class="chip">' + (a.sisaHari === 0 ? 'Hari ini' : a.sisaHari + ' hari') + '</span></a>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="kartu' + (d.perBlok.length ? ' tanpa-p' : '') + '"><div class="kartu-h" style="' + (d.perBlok.length ? 'padding:22px 24px 0' : '') + '"><h3>Peringkat Kelunasan per Blok</h3><a class="kanan" href="#/laporan">Lihat semua</a></div>' +
        (d.perBlok.length ? '<div class="tbl-wrap hanya-laptop"><table class="tbl"><thead><tr><th>#</th><th>Blok</th><th class="kanan">KK</th><th class="kanan">Lunas</th><th class="kanan">Belum</th><th class="kanan">%</th></tr></thead><tbody>' + peringkat + '</tbody></table></div>' +
          '<div class="hanya-hp" style="padding:0 18px 18px">' + Grafik.batangH(bars, '--g1') + '</div>' : UI.kosong('Belum ada tagihan bulan ini.')) + '</div>' +
        '</div><div class="kolom">' + Hal.statusIuranKartu(d) +
        '<div class="grid g2 g4 stat2" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
        Hal.stat('Total KK', F.angka(d.totalKK), 'house', 'ungu') + Hal.stat('Total Jiwa', F.angka(d.totalJiwa), 'users', 'merah') +
        Hal.stat('Saldo Kas', F.rpS(d.saldo), 'wallet', 'oranye') + Hal.stat('Tunggakan', F.rpS(d.tunggakan), 'receipt', 'toska') + '</div>' +
        '<div class="cta"><div><div class="label-k">Jangan lupa</div><h3>' + (d.kkMenunggak ? 'Kirim pengingat iuran bulan ini' : 'Semua iuran tertib bulan ini 🎉') + '</h3>' +
        '<p>' + (d.kkMenunggak ? d.kkMenunggak + ' KK masih punya tagihan belum dibayar.' : 'Tidak ada KK yang menunggak.') + '</p><a class="btn" href="' + ctaHref + '">' + (me.peran === 'Koordinator' ? 'Lihat tunggakan blok' : 'Buka WA Blast') + ' ' + ik('arrow-right', 'k') + '</a></div>' + UI.ilustrasiRumah('ilustrasi') + '</div>' +
        '</div></div>' +
        '<div class="grid g-dash" style="margin-top:22px"><div class="kartu"><div class="kartu-h"><div><h3>Pemasukan vs Pengeluaran 12 Bulan</h3><div class="sub">Arus kas bulanan (Rupiah)</div></div><div class="kanan">' +
        Grafik.legenda([{ nama: 'Pemasukan', warna: '--g1' }, { nama: 'Pengeluaran', warna: '--g2' }]) + '</div></div>' +
        Grafik.garis({ judul: 'Pemasukan dan pengeluaran 12 bulan', label: kas.map(function (k) { return k.label; }), labelPanjang: kas.map(function (k) { return F.bulan(k.bulan); }), formatTip: F.rp,
          seri: [{ nama: 'Pemasukan', warna: '--g1', nilai: kas.map(function (k) { return k.masuk; }) }, { nama: 'Pengeluaran', warna: '--g2', nilai: kas.map(function (k) { return k.keluar; }) }] }) + '</div>' +
        '<div class="kolom"><div class="kartu"><div class="kartu-h"><h3>Komposisi Warga</h3></div>' + Hal.donatKomposisi(d.komposisi, d.totalKK) + '</div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Riwayat Blast Terakhir</h3><a class="kanan" href="#/blast">Semua</a></div>' +
        (d.blast.length ? '<div class="daftar">' + d.blast.map(function (b) { return '<div class="item">' + ik('send') + '<span class="isi"><b>' + esc(b.judul) + '</b><small class="redup">' + esc(F.waktu(b.tanggal)) + ' · ' + b.terkirim + '/' + b.jumlah + ' terkirim' + (b.gagal ? ' · ' + b.gagal + ' gagal' : '') + '</small></span>' + chipStatus(b.status) + '</div>'; }).join('') + '</div>' : UI.kosong('Belum ada pengumuman terkirim.', 'megaphone')) +
        '</div></div></div>';
    });
  }
});
Hal.donatKomposisi = function (k, total) {
  var data = Object.keys(k.kombinasi).sort(function (a, b) { return k.kombinasi[b] - k.kombinasi[a]; }).map(function (nama, i) { return { nama: nama, nilai: k.kombinasi[nama], warna: ['--g1', '--g3', '--g2', '--g4'][i % 4] }; });
  if (!data.length) return UI.kosong('Belum ada data warga.');
  return '<div class="baris" style="gap:22px;flex-wrap:nowrap">' + Grafik.donat({ data: data, tengah: total, tengahLabel: 'Total KK', judul: 'Komposisi status hunian' }) +
    '<div class="daftar" style="flex:1">' + data.map(function (x) { return '<div class="item" style="padding:8px 0"><i style="width:10px;height:10px;border-radius:50%;background:var(' + x.warna + ');flex:none"></i><span class="isi">' + esc(x.nama) + '</span><b class="tebal angka">' + Math.round(x.nilai / (total || 1) * 100) + '%</b></div>'; }).join('') + '</div></div>';
};

/* ---------- Beranda portal warga ---------- */
Router.daftar('beranda', {
  judul: 'Beranda',
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var me = Sesi.boot.me, t = d.tagihan;
      var tagihanHtml = t.length ? '<div class="baris"><div><div class="label-k">Tagihan Anda</div><div class="redup" style="margin-top:4px">' + esc(t[0].jenis + ' · ' + F.bulan(t[0].Bulan)) + (t.length > 1 ? ' + ' + (t.length - 1) + ' tagihan lain' : '') + '</div></div><span class="isi-kanan">' + chipStatus('Belum') + '</span></div>' +
        '<div class="nominal-besar angka" style="font-size:34px;margin:16px 0">' + F.rp(d.totalBelum) + '</div>' +
        (d.menunggu ? '<p class="pita info" style="margin:0 0 12px">' + ik('clock') + d.menunggu + ' tagihan sedang menunggu verifikasi bendahara.</p>' : '') +
        '<button class="btn utama blok" data-aksi="bukti">' + ik('file-up') + ' Unggah Bukti Transfer</button>'
        : '<div class="kosong">' + ik('badge-check', 'xl') + '<b class="tebal" style="font-size:17px">' + (d.menunggu ? 'Pembayaran Anda sedang diverifikasi' : 'Semua iuran sudah lunas. Terima kasih!') + '</b><span>' + (d.menunggu ? d.menunggu + ' tagihan menunggu verifikasi bendahara.' : 'Kwitansi tersedia di menu Iuran.') + '</span></div>';
      ctx.el.innerHTML = '<div class="tumpuk" style="gap:18px">' +
        '<div class="kartu portal-sambut"><div class="label-k">Portal Warga</div><h2>Selamat datang, ' + esc(me.namaKK || me.nama) + (me.rumah ? ' (' + esc(me.rumah) + ')' : '') + '</h2><p class="redup" style="margin:0">Pantau iuran bulanan dan informasi lingkungan ' + esc(Sesi.boot.app.nama) + ' dengan mudah.</p></div>' +
        '<div class="kartu">' + tagihanHtml + '</div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Agenda Terdekat</h3><a class="kanan" href="#/kegiatan">Lihat semua</a></div>' + (d.agenda.length ? d.agenda.map(function (a) { return Hal.agendaKartu(a, true); }).join('<div style="height:10px"></div>') : UI.kosong('Belum ada agenda.', 'calendar-days')) + '</div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Pengumuman Terbaru</h3>' + (d.pengumuman.length ? '<span class="chip toska kanan">' + d.pengumuman.length + ' terbaru</span>' : '') + '</div>' +
        (d.pengumuman.length ? '<div class="daftar">' + d.pengumuman.map(function (p) { return '<a class="item" href="#/info" style="text-decoration:none"><span class="ikon-kotak ' + (p.kategori === 'Darurat' ? 'ik-merah' : 'ik-ungu') + '" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center">' + ik(p.kategori === 'Darurat' ? 'triangle-alert' : 'megaphone') + '</span><span class="isi"><b>' + esc(p.judul) + '</b><small class="redup" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(p.isi) + '</small><small class="redup">' + esc(F.waktu(p.tanggal)) + '</small></span></a>'; }).join('') + '</div>' : UI.kosong('Belum ada pengumuman.', 'megaphone')) + '</div>' +
        '<div class="kartu"><div class="kartu-h"><h3>Kas Lingkungan</h3><span class="kanan redup kecil">transparansi untuk warga</span></div><div class="grid g3" style="gap:12px">' +
        Hal.stat('Saldo Kas', F.rpS(d.kas.saldo), 'wallet', 'oranye') + Hal.stat('Masuk bulan ini', F.rpS(d.kas.masukIni), 'trending-up', 'toska') + Hal.stat('Keluar bulan ini', F.rpS(d.kas.keluarIni), 'trending-down', 'merah') + '</div></div></div>';
      ctx.aksi({ bukti: function () { Hal.tagihan.modalBukti(); } });
    });
  }
});
