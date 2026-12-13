/* hal-portal.js — Portal warga: Info (pengumuman + transparansi kas) dan Akun (kontak, PIN, preferensi). */
'use strict';
var Hal = window.Hal || {};
Router.daftar('info', {
  judul: 'Info Lingkungan',
  muat: function () { return [['info.pengumuman', {}], ['kas.laporan', {}], ['kas.list', {}]]; },
  render: function (ctx) {
    return Promise.all([Q('info.pengumuman', {}), Q('kas.laporan', {}), Q('kas.list', {})]).then(function (h) {
      if (ctx.basi()) return;
      var p = h[0], lap = h[1], kas = h[2].slice(0, 8);
      ctx.el.innerHTML = '<div class="tumpuk" style="gap:18px"><div class="kartu"><div class="kartu-h"><h3>Pengumuman</h3></div>' +
        (p.length ? '<div class="daftar">' + p.map(function (x) { return '<div class="item" style="align-items:flex-start"><span class="ikon-kotak ' + (x.kategori === 'Darurat' ? 'ik-merah' : x.kategori === 'Kegiatan' ? 'ik-oranye' : 'ik-ungu') + '" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;flex:none">' + ik(x.kategori === 'Darurat' ? 'triangle-alert' : x.kategori === 'Kegiatan' ? 'calendar-days' : 'megaphone') + '</span><span class="isi"><b>' + esc(x.judul) + '</b><small class="redup">' + esc(F.waktu(x.tanggal)) + '</small><p style="white-space:pre-line;margin:6px 0 0">' + esc(x.isi) + '</p></span></div>'; }).join('') + '</div>' : UI.kosong('Belum ada pengumuman.', 'megaphone')) + '</div>' +
        '<div class="grid g3">' + Hal.stat('Saldo kas', F.rpS(lap.saldo), 'wallet', 'oranye') + Hal.stat('Masuk bulan ini', F.rpS(lap.masukIni), 'trending-up', 'toska') + Hal.stat('Keluar bulan ini', F.rpS(lap.keluarIni), 'trending-down', 'merah') + '</div>' +
        Hal.kas.grafikKartu(lap, HST.kas_tabel) +
        '<div class="kartu"><div class="kartu-h"><h3>Pengeluaran Terbaru</h3><span class="kanan redup kecil">transparansi kas</span></div>' + (kas.length ? '<div class="daftar">' + kas.map(function (k) { return '<div class="item"><span class="isi"><b>' + esc(k.Keperluan) + '</b><small class="redup">' + esc(F.tgl(k.Tanggal) + ' · ' + k.Kategori) + '</small></span><b class="tebal angka">' + F.rp(k.Nominal) + '</b></div>'; }).join('') + '</div>' : UI.kosong('Belum ada pengeluaran tercatat.', 'wallet')) + '</div></div>';
      ctx.aksi({ tabelKas: function () { HST.kas_tabel = !HST.kas_tabel; Router.tampilkan(true); } });
    });
  }
});
Router.daftar('akun', {
  judul: 'Akun Saya',
  muat: function () { return []; },
  render: function (ctx) {
    var me = Sesi.boot.me, app = Sesi.boot.app;
    return (me.kk ? Q('warga.detail', { id: me.kk }) : Promise.resolve(null)).then(function (d) {
      if (ctx.basi()) return;
      var k = d && d.kk;
      ctx.el.innerHTML = '<div class="tumpuk" style="gap:18px"><div class="kartu"><div class="baris">' + avatar(me.nama, true) + '<div><h3 style="font-size:20px">' + esc(me.nama) + '</h3><div class="redup">' + esc(me.rumah || me.peran) + '</div></div></div>' +
        (k ? '<div class="daftar" style="margin-top:14px"><div class="item">' + ik('phone') + '<span class="isi">' + esc(F.wa(k.No_WA)) + '</span></div>' + (k.Email ? '<div class="item">' + ik('mail') + '<span class="isi">' + esc(k.Email) + '</span></div>' : '') +
          '<div class="item">' + ik('users') + '<span class="isi">' + k.Jumlah_Jiwa + ' jiwa · ' + esc(k.Status_Huni + ' · ' + k.Status_Rumah) + '</span></div>' + (k.NIK !== undefined ? '<div class="item">' + ik('lock') + '<span class="isi">NIK ' + esc(k.NIK || '-') + '</span></div>' : '') + '</div>' : '') + '</div>' +
        (d && d.anggota.length ? '<div class="kartu"><div class="kartu-h"><h3>Anggota Keluarga</h3><span class="kanan redup kecil">perubahan lewat koordinator blok</span></div><div class="daftar">' + d.anggota.map(function (a) { return '<div class="item">' + avatar(a.Nama) + '<span class="isi"><b>' + esc(a.Nama) + '</b><small class="redup">' + esc(a.Hubungan + (a.umur !== '' ? ' · ' + a.umur + ' tahun' : '')) + '</small></span></div>'; }).join('') + '</div></div>' : '') +
        (k ? '<div class="kartu"><div class="kartu-h"><div><h3>Ubah Kontak</h3><div class="sub">Perubahan No. WA/email diperiksa dulu oleh koordinator. No. WA baru juga menjadi nomor login Anda.</div></div></div>' +
          (d.ajuan ? '<div class="pita info">' + ik('clock') + '<span>Ajuan Anda (' + esc(F.wa(d.ajuan.data.No_WA)) + ') sedang menunggu persetujuan.</span></div>' : '') +
          '<form class="form" data-kontak novalidate><div class="f2">' + UI.isian({ k: 'No_WA', label: 'No. WhatsApp', tipe: 'wa', nilai: k.No_WA }) + UI.isian({ k: 'Email', label: 'Email (opsional)', tipe: 'email', nilai: k.Email }) + '</div>' +
          '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn utama" data-aksi="ajukan">Ajukan perubahan</button></div></form></div>' : '') +
        (app.optOut && k ? '<div class="kartu">' + UI.isian({ k: 'terima', tipe: 'sakelar', label: 'Terima pengumuman lewat WhatsApp', bantuan: 'Info darurat dan pengingat tagihan tetap dikirim.', nilai: k.Terima_Info }) + '</div>' : '') +
        '<div class="kartu"><div class="baris"><span class="isi"><b class="tebal">Keamanan</b><br><small class="redup">Ganti PIN secara berkala. Jangan bagikan PIN kepada siapa pun.</small></span><button class="btn" data-aksi="pin">' + ik('key-round') + ' Ganti PIN</button></div></div>' +
        '<div class="kartu"><div class="baris"><span class="isi"><b class="tebal">Tampilan</b></span><button class="btn" data-aksi="tema">' + ik('moon') + ' Mode gelap / terang</button>' + (App.pasang ? '<button class="btn" data-aksi="pasang">' + ik('smartphone') + ' Pasang di HP</button>' : '') + '</div></div>' +
        (app.kontak ? '<div class="kartu"><div class="baris"><span class="isi"><b class="tebal">Butuh bantuan?</b><br><small class="redup">Hubungi pengurus ' + esc(app.nama) + '</small></span><a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + esc(app.kontak) + '">' + ik('message-square-text') + ' Chat pengurus</a></div></div>' : '') +
        '<button class="btn bahaya blok" data-aksi="keluar">' + ik('log-out') + ' Keluar</button></div>';
      ctx.aksi({
        ajukan: function (b) { var f = $('[data-kontak]', ctx.el); UI.sibuk(b, T('warga.ajukanKontak', UI.bacaForm(f))).then(function () { UI.toast('Ajuan terkirim ke koordinator', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, f); }); },
        pin: function () { App.modalGantiPin(); }, tema: function () { App.tema(document.documentElement.getAttribute('data-tema') !== 'gelap'); }, pasang: function () { App.pasangPWA(); }, keluar: function () { Sesi.keluar(); }
      });
      ctx.on('change', '[name=terima]', function (e, inp) { T('warga.preferensi', { terimaInfo: inp.checked }).then(function () { UI.toast(inp.checked ? 'Anda akan menerima pengumuman' : 'Anda berhenti menerima pengumuman (kecuali darurat)', 'sukses'); }, function (er) { inp.checked = !inp.checked; UI.galat(er); }); });
    });
  }
});
