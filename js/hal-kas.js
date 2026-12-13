/* hal-kas.js — Kas & Laporan Kas: ringkasan, grafik 12 bulan, pengeluaran + foto nota. */
'use strict';
var Hal = window.Hal || {};
Hal.kas = {
  modal: function (k) {
    k = k || { Tanggal: F.hariIni() }; var nota = '';
    var m = UI.modal({ judul: k.ID ? 'Ubah Kas Keluar' : 'Catat Kas Keluar', isi: '<form class="form" novalidate><div class="f2">' + UI.isian({ k: 'Tanggal', label: 'Tanggal', tipe: 'date', nilai: k.Tanggal, wajib: 1 }) +
      UI.isian({ k: 'Kategori', label: 'Kategori', tipe: 'select', opsi: Sesi.boot.app.kategoriKas, nilai: k.Kategori, kosong: 'Pilih kategori', wajib: 1 }) + '</div>' +
      UI.isian({ k: 'Keperluan', label: 'Keperluan', nilai: k.Keperluan, wajib: 1, ph: 'mis. Angkut sampah & pembersihan selokan Blok A' }) +
      UI.isian({ k: 'Nominal', label: 'Nominal (Rp)', tipe: 'number', nilai: k.Nominal, wajib: 1, attr: ' min="1"' }) +
      '<div class="isian"><span class="lbl">Foto nota (opsional)</span>' + UI.kotakUnggah('Klik atau seret foto nota (maks. 1 MB)') + '</div></form>',
      kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">' + ik('check') + ' Simpan</button>' });
    UI.pasangUnggah(m.el, function (d) { nota = d; });
    m.on('simpan', function (b) { var f = $('form', m.el), d = UI.bacaForm(f); d.ID = k.ID || ''; d.nota = nota; UI.sibuk(b, T('kas.simpan', d)).then(function () { m.tutup(true); UI.toast('Kas keluar tercatat', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, f); }); });
  },
  ubahChip: function (v, naikBaik) {
    if (v === null || v === undefined) return '';
    var baik = naikBaik ? v >= 0 : v <= 0;
    return '<span class="chip ubah ' + (baik ? 'sukses' : 'bahaya') + '">' + (v > 0 ? '+' : '') + v + '%</span>';
  },
  grafikKartu: function (lap, tabelMode) {
    var b = lap.bulan;
    return '<div class="kartu"><div class="kartu-h"><div><h3>Pemasukan vs Pengeluaran 12 Bulan</h3><div class="sub">Arus kas bulanan · pemasukan = iuran yang sudah diverifikasi</div></div><div class="kanan">' +
      Grafik.legenda([{ nama: 'Pemasukan', warna: '--g1' }, { nama: 'Pengeluaran', warna: '--g2' }]) + '<button class="btn kecil" data-aksi="tabelKas">' + ik(tabelMode ? 'chart-column' : 'list', 'k') + (tabelMode ? ' Grafik' : ' Tabel') + '</button></div></div>' +
      (tabelMode ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th class="kanan">Pemasukan</th><th class="kanan">Pengeluaran</th><th class="kanan">Saldo akhir</th></tr></thead><tbody>' + b.map(function (x) { return '<tr><td>' + esc(F.bulan(x.bulan)) + '</td><td class="kanan angka">' + F.rp(x.masuk) + '</td><td class="kanan angka">' + F.rp(x.keluar) + '</td><td class="kanan angka tebal">' + F.rp(x.saldo) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : Grafik.garis({ judul: 'Pemasukan dan pengeluaran 12 bulan', label: b.map(function (x) { return x.label; }), labelPanjang: b.map(function (x) { return F.bulan(x.bulan); }), formatTip: F.rp,
          seri: [{ nama: 'Pemasukan', warna: '--g1', nilai: b.map(function (x) { return x.masuk; }) }, { nama: 'Pengeluaran', warna: '--g2', nilai: b.map(function (x) { return x.keluar; }) }] })) + '</div>';
  }
};
Router.daftar('kas', {
  judul: 'Kas & Laporan Kas', sub: 'Ringkasan arus kas lingkungan dan catatan pengeluaran yang transparan.',
  muat: function () { return [['kas.laporan', {}], ['kas.list', {}]]; },
  render: function (ctx) {
    return Promise.all([Q('kas.laporan', {}), Q('kas.list', {})]).then(function (h) {
      if (ctx.basi()) return;
      var lap = h[0], rows = h[1], kelola = Sesi.adalah('Admin', 'Bendahara'), admin = Sesi.adalah('Admin'), kat = Sesi.boot.app.kategoriKas;
      var tabel = UI.tabel({
        id: 'kas', data: rows, satuan: 'catatan', cari: function (r) { return r.Keperluan + ' ' + r.Kategori; }, cariPh: 'Cari keperluan…',
        filter: [{ k: 'kat', label: 'Semua kategori', opsi: kat, cocok: function (r, v) { return r.Kategori === v; } }, { k: 'th', label: 'Semua tahun', opsi: rows.map(function (r) { return r.Tanggal.slice(0, 4); }).filter(function (v, i, a) { return a.indexOf(v) === i; }), cocok: function (r, v) { return r.Tanggal.indexOf(v) === 0; } }],
        kolom: [{ k: 'tgl', label: 'Tanggal', urut: function (r) { return r.Tanggal; }, html: function (r) { return esc(F.tgl(r.Tanggal)); } },
          { k: 'kat', label: 'Kategori', html: function (r) { return '<span class="chip ' + ['toska', 'oranye', 'ungu', 'belum', '', ''][Math.max(0, kat.indexOf(r.Kategori)) % 6] + '">' + esc(r.Kategori) + '</span>'; } },
          { k: 'kep', label: 'Keperluan', html: function (r) { return esc(r.Keperluan); } },
          { k: 'nom', label: 'Nominal', kanan: 1, urut: function (r) { return r.Nominal; }, html: function (r) { return '<b class="tebal angka">' + F.rp(r.Nominal) + '</b>'; } }]
          .concat(kelola ? [{ k: 'nota', label: 'Nota', html: function (r) { return r.adaNota ? '<button class="btn kecil" data-aksi="nota" data-id="' + esc(r.ID) + '">' + ik('image', 'k') + ' Lihat</button>' : '<span class="redup kecil">-</span>'; } },
            { k: 'oleh', label: 'Dicatat oleh', html: function (r) { return esc(r.Dicatat_Oleh); } }] : [])
          .concat(admin ? [{ k: 'x', label: '', kanan: 1, html: function (r) { return '<button class="btn-ik" data-aksi="hapus" data-id="' + esc(r.ID) + '" aria-label="Hapus">' + ik('trash-2', 'k') + '</button>'; } }] : []),
        kartu: function (r) { return '<span class="isi"><b>' + esc(r.Keperluan) + '</b><small class="redup">' + esc(F.tgl(r.Tanggal) + ' · ' + r.Kategori) + '</small></span><span class="kanan"><b class="angka">' + F.rp(r.Nominal) + '</b></span>'; },
        ekspor: { judul: 'Catatan Kas Keluar', kolom: [{ label: 'Tanggal', v: function (r) { return r.Tanggal; } }, { label: 'Kategori', v: function (r) { return r.Kategori; } }, { label: 'Keperluan', v: function (r) { return r.Keperluan; } }, { label: 'Nominal', v: function (r) { return r.Nominal; } }, { label: 'Dicatat oleh', v: function (r) { return r.Dicatat_Oleh; } }],
          total: function (rs) { return 'Total pengeluaran: ' + F.rp(rs.reduce(function (a, r) { return a + r.Nominal; }, 0)) + ' · Saldo kas saat ini: ' + F.rp(lap.saldo); } }
      });
      ctx.el.innerHTML = (kelola ? '<div class="aksi-kepala"><span class="spasi"></span><button class="btn utama" data-aksi="tambah">' + ik('plus') + ' Kas Keluar</button></div>' : '') +
        '<div class="grid g3">' + Hal.stat('Pemasukan ' + BLN[new Date().getMonth()], F.rpS(lap.masukIni), 'trending-up', 'toska', Hal.kas.ubahChip(lap.ubahMasuk, true)) +
        Hal.stat('Pengeluaran ' + BLN[new Date().getMonth()], F.rpS(lap.keluarIni), 'trending-down', 'oranye', Hal.kas.ubahChip(lap.ubahKeluar, false)) + Hal.stat('Saldo', F.rpS(lap.saldo), 'wallet', 'ungu') + '</div>' +
        '<div style="margin:22px 0">' + Hal.kas.grafikKartu(lap, HST.kas_tabel) + '</div>' +
        '<div class="kartu tanpa-p"><div class="kartu-h" style="padding:22px 24px 0"><div><h3>Catatan Pengeluaran</h3><div class="sub">Daftar pengeluaran kas lengkap dengan foto nota.</div></div></div>' + tabel + '</div>';
      ctx.aksi({
        tambah: function () { Hal.kas.modal(); },
        tabelKas: function () { HST.kas_tabel = !HST.kas_tabel; Router.tampilkan(true); },
        nota: function (t) { Q('kas.nota', { id: t.getAttribute('data-id') }, { ttl: 300000 }).then(function (r) { UI.lihatGambar(r.dataUrl, 'Nota pengeluaran'); }, UI.galat); },
        hapus: function (t) { UI.tanya('Hapus catatan kas?', 'Saldo kas akan dihitung ulang.', { ok: 'Hapus', bahaya: 1 }).then(function (ya) { if (ya) T('kas.hapus', { id: t.getAttribute('data-id') }).then(function () { UI.toast('Catatan dihapus', 'sukses'); Router.muatUlang(); }, UI.galat); }); }
      });
    });
  }
});
