/* hal-warga.js — Data Warga & Keluarga: daftar, detail, formulir KK/anggota, impor Excel/CSV, persetujuan perubahan kontak. */
'use strict';
var Hal = window.Hal || {};
Hal.warga = {
  bisaUbah: function () { return Sesi.adalah('Admin', 'Koordinator'); },
  formKK: function (kk) {
    kk = kk || {}; var app = Sesi.boot.app, admin = Sesi.adalah('Admin'), blok = Sesi.adalah('Koordinator') ? Sesi.boot.me.blok : app.blok;
    var isi = '<form class="form" novalidate><div class="f2">' + UI.isian({ k: 'Nama_Kepala', label: 'Nama kepala keluarga', nilai: kk.Nama_Kepala, wajib: 1 }) +
      UI.isian({ k: 'No_WA', label: 'No. WhatsApp', tipe: 'wa', nilai: kk.No_WA, wajib: 1, ph: '812 3456 7890' }) + '</div><div class="f3">' +
      UI.isian({ k: 'Blok', label: 'Blok', tipe: 'select', opsi: blok, nilai: kk.Blok || (blok.length === 1 ? blok[0] : ''), kosong: 'Pilih blok', wajib: 1 }) +
      UI.isian({ k: 'No_Rumah', label: 'No. rumah', nilai: kk.No_Rumah, wajib: 1 }) + UI.isian({ k: 'Jumlah_Jiwa', label: 'Jumlah jiwa', tipe: 'number', nilai: kk.Jumlah_Jiwa || 1, attr: ' min="1"', bantuan: 'Dihitung otomatis bila anggota diisi' }) + '</div><div class="f3">' +
      UI.isian({ k: 'Status_Huni', label: 'Status huni', tipe: 'select', opsi: ['Tetap', 'Kontrak'], nilai: kk.Status_Huni || 'Tetap' }) +
      UI.isian({ k: 'Status_Rumah', label: 'Status rumah', tipe: 'select', opsi: ['Milik', 'Sewa'], nilai: kk.Status_Rumah || 'Milik' }) +
      UI.isian({ k: 'Email', label: 'Email (opsional)', tipe: 'email', nilai: kk.Email }) + '</div>' +
      (admin && (app.field.nik || app.field.nokk) ? '<div class="f2">' + (app.field.nik ? UI.isian({ k: 'NIK', label: 'NIK (opsional)', nilai: kk.NIK, attr: ' inputmode="numeric" maxlength="16"', bantuan: '16 digit · hanya terlihat penuh oleh Admin' }) : '') +
        (app.field.nokk ? UI.isian({ k: 'No_KK', label: 'No. KK (opsional)', nilai: kk.No_KK, attr: ' inputmode="numeric" maxlength="16"' }) : '') + '</div>' : '') +
      (app.optOut ? UI.isian({ k: 'Terima_Info', tipe: 'sakelar', label: 'Terima pengumuman WA', bantuan: 'Info darurat tetap dikirim', nilai: kk.Terima_Info !== false }) : '') +
      UI.isian({ k: 'Catatan', label: 'Catatan pengurus (opsional)', tipe: 'textarea', nilai: kk.Catatan || '', attr: ' style="min-height:70px"' }) + '</form>';
    var m = UI.modal({ judul: kk.ID_KK ? 'Ubah Data KK' : 'Tambah Kepala Keluarga', kelas: 'lebar', isi: isi, kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">' + ik('check') + ' Simpan</button>' });
    m.on('simpan', function (btn) {
      var f = $('form', m.el), d = UI.bacaForm(f); d.ID_KK = kk.ID_KK || '';
      UI.sibuk(btn, T('warga.simpan', d)).then(function (r) { m.tutup(true); UI.toast('Data KK tersimpan', 'sukses'); location.hash = '#/warga/' + encodeURIComponent(r.id); Router.muatUlang(); }, function (er) { UI.galat(er, f); });
    });
  },
  formAnggota: function (idKK, a) {
    a = a || {}; var app = Sesi.boot.app;
    var isi = '<form class="form" novalidate><div class="f2">' + UI.isian({ k: 'Nama', label: 'Nama lengkap', nilai: a.Nama, wajib: 1 }) +
      UI.isian({ k: 'Hubungan', label: 'Hubungan dengan kepala keluarga', tipe: 'select', opsi: ['Istri', 'Suami', 'Anak', 'Orang Tua', 'Mertua', 'Cucu', 'Saudara', 'Lainnya'], nilai: a.Hubungan, kosong: 'Pilih', wajib: 1 }) + '</div><div class="f3">' +
      UI.isian({ k: 'Tgl_Lahir', label: 'Tanggal lahir', tipe: 'date', nilai: a.Tgl_Lahir }) + UI.isian({ k: 'Jenis_Kelamin', label: 'Jenis kelamin', tipe: 'select', opsi: ['L', 'P'].map(function (x) { return { v: x, l: x === 'L' ? 'Laki-laki' : 'Perempuan' }; }), nilai: a.Jenis_Kelamin, kosong: 'Pilih' }) +
      UI.isian({ k: 'Pekerjaan', label: 'Pekerjaan / sekolah', nilai: a.Pekerjaan }) + '</div>' +
      (Sesi.adalah('Admin') && app.field.nik ? UI.isian({ k: 'NIK', label: 'NIK (opsional)', nilai: a.NIK, attr: ' inputmode="numeric" maxlength="16"' }) : '') + '</form>';
    var m = UI.modal({ judul: a.ID_Anggota ? 'Ubah Anggota' : 'Tambah Anggota Keluarga', isi: isi, kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">Simpan</button>' });
    m.on('simpan', function (btn) {
      var f = $('form', m.el), d = UI.bacaForm(f); d.ID_KK = idKK; d.ID_Anggota = a.ID_Anggota || '';
      UI.sibuk(btn, T('anggota.simpan', d, { sesudah: [['warga.detail', { id: idKK }]] })).then(function () { m.tutup(true); UI.toast('Anggota tersimpan', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, f); });
    });
  },
  impor: function () {
    var rows = null, m = UI.modal({ judul: 'Impor Data Warga dari Excel/CSV', kelas: 'lebar', isi:
      '<div class="tumpuk"><p style="margin:0">Kolom yang dikenali: <b>Nama Kepala, Blok, No Rumah, No WA</b> (wajib), serta Email, Status Huni, Status Rumah, Jumlah Jiwa, Catatan. Nama kolom boleh sedikit berbeda (mis. "No HP").</p>' +
      '<div class="baris"><button class="btn kecil" data-aksi="template">' + ik('download', 'k') + ' Unduh template Excel</button></div>' +
      '<label class="unggah">' + ik('file-spreadsheet', 'b') + '<span class="ket">Pilih berkas .xlsx atau .csv</span><input type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>' +
      '<label class="cek"><input type="checkbox" name="perbarui"> Perbarui data yang sudah ada (dicocokkan dengan No. WA)</label><div data-hasil></div></div>',
      kaki: '<button class="btn" data-aksi="__tutup">Tutup</button><button class="btn utama" data-aksi="simpan" disabled>' + ik('check') + ' Simpan</button>' });
    var hasil = $('[data-hasil]', m.el), tombol = $('[data-aksi=simpan]', m.el), perbarui = $('[name=perbarui]', m.el);
    var pindai = function () {
      if (!rows) return;
      hasil.innerHTML = '<p class="redup">Memeriksa ' + rows.length + ' baris…</p>';
      T('warga.impor', { rows: rows, perbarui: perbarui.checked }).then(function (r) {
        var s = r.ringkas;
        hasil.innerHTML = '<div class="baris" style="margin-bottom:10px"><span class="chip lunas">' + s.baru + ' baru</span><span class="chip toska">' + s.perbarui + ' diperbarui</span><span class="chip menunggu">' + s.lewati + ' dilewati</span><span class="chip belum">' + s.galat + ' galat</span></div>' +
          '<div class="tbl-wrap" style="max-height:300px;overflow:auto"><table class="tbl"><thead><tr><th>Baris</th><th>Status</th><th>Nama</th><th>Rumah</th><th>No. WA</th><th>Keterangan</th></tr></thead><tbody>' +
          r.hasil.map(function (x) { return '<tr><td class="angka">' + x.baris + '</td><td>' + ({ baru: '<span class="chip lunas">Baru</span>', perbarui: '<span class="chip toska">Perbarui</span>', lewati: '<span class="chip menunggu">Lewati</span>', galat: '<span class="chip belum">Galat</span>' }[x.status]) + '</td><td>' + esc(x.nama) + '</td><td>' + esc(x.rumah) + '</td><td class="angka">' + esc(F.wa(x.wa)) + '</td><td class="redup kecil">' + esc(x.galat) + '</td></tr>'; }).join('') + '</tbody></table></div>';
        tombol.disabled = !(s.baru + s.perbarui); tombol.innerHTML = ik('check') + ' Simpan ' + (s.baru + s.perbarui) + ' data';
      }, function (er) { hasil.innerHTML = ''; UI.galat(er); });
    };
    $('input[type=file]', m.el).addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return; $('.ket', m.el).textContent = 'Membaca ' + f.name + '…';
      Alat.bacaTabel(f).then(function (r) { rows = r; $('.ket', m.el).textContent = f.name + ' · ' + r.length + ' baris'; pindai(); }, function (er) { $('.ket', m.el).textContent = 'Berkas tidak terbaca'; UI.galat(er); });
    });
    perbarui.addEventListener('change', pindai);
    m.on('template', function (btn) { UI.sibuk(btn, Alat.xlsx('Template Impor Warga', [{ nama: 'Warga', kolom: ['Nama Kepala', 'Blok', 'No Rumah', 'No WA', 'Email', 'Status Huni', 'Status Rumah', 'Jumlah Jiwa', 'Catatan'], baris: [['Budi Santoso', Sesi.boot.app.blok[0] || 'A', '12', '081234567890', '', 'Tetap', 'Milik', 4, '']] }])); });
    m.on('simpan', function (btn) {
      UI.sibuk(btn, T('warga.impor', { rows: rows, perbarui: perbarui.checked, simpan: true })).then(function (r) { m.tutup(true); UI.toast((r.ringkas.baru + r.ringkas.perbarui) + ' data warga tersimpan', 'sukses'); Router.muatUlang(); }, UI.galat);
    });
  },
  detailHtml: function (d) {
    var k = d.kk, app = Sesi.boot.app, ubah = d.bisaUbah, admin = Sesi.adalah('Admin'), st = HST.warga_tab || 'anggota';
    var tab = '<div class="tabs" style="width:100%;margin:16px 0 12px">' + [['anggota', 'Anggota Keluarga'], ['iuran', 'Riwayat Iuran'], ['hadir', 'Kehadiran']].map(function (t) { return '<button class="tab' + (st === t[0] ? ' aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var isiTab = st === 'anggota' ? (d.anggota.length ? '<div class="daftar">' + d.anggota.map(function (a) {
      return '<div class="item">' + avatar(a.Nama) + '<span class="isi"><b>' + esc(a.Nama) + '</b><small class="redup">' + esc(a.Hubungan + (a.umur !== '' ? ' · ' + a.umur + ' tahun' : '') + (a.Pekerjaan ? ' (' + a.Pekerjaan + ')' : '')) + '</small></span>' +
        '<span class="chip ' + (a.Hubungan === 'Anak' ? 'ungu' : a.Hubungan === 'Istri' || a.Hubungan === 'Suami' ? 'belum' : 'oranye') + '">' + esc(a.umur !== '' && a.umur >= 60 ? 'Lansia' : a.Hubungan) + '</span>' +
        (ubah ? '<button class="btn-ik" data-aksi="ubahAnggota" data-id="' + esc(a.ID_Anggota) + '" aria-label="Ubah">' + ik('pencil', 'k') + '</button>' : '') + '</div>';
    }).join('') + '</div>' : UI.kosong('Belum ada anggota keluarga tercatat.', 'users')) + (ubah ? '<button class="btn kecil" style="margin-top:12px" data-aksi="tambahAnggota">' + ik('user-plus', 'k') + ' Tambah anggota</button>' : '')
      : st === 'iuran' ? (d.tagihan.length ? '<div class="daftar">' + d.tagihan.map(function (t) { return '<div class="item"><span class="isi"><b>' + esc(t.nama) + '</b><small class="redup">' + esc(F.bulan(t.Bulan)) + (t.Tgl_Lunas ? ' · lunas ' + F.tgl(t.Tgl_Lunas) : ' · jatuh tempo ' + F.tgl(t.Jatuh_Tempo)) + '</small></span><span style="text-align:right"><b class="tebal angka">' + F.rp(t.jumlah) + '</b><br>' + chipStatus(t.Status) + '</span></div>'; }).join('') + '</div>' : UI.kosong('Belum ada tagihan.', 'receipt'))
        : (d.kehadiran.length ? '<div class="daftar">' + d.kehadiran.map(function (h) { return '<div class="item">' + ik('calendar-days') + '<span class="isi"><b>' + esc(h.judul) + '</b><small class="redup">' + esc(F.tgl(h.tanggal)) + (h.catatan ? ' · ' + esc(h.catatan) : '') + '</small></span>' + chipStatus(h.status) + '</div>'; }).join('') + '</div>' : UI.kosong('Belum ada catatan kehadiran.', 'calendar-days'));
    return '<div class="kartu">' +
      '<div class="baris" style="flex-wrap:nowrap">' + avatar(k.Nama_Kepala, true) + '<div style="min-width:0;flex:1"><h3 style="font-size:20px">' + esc(k.Nama_Kepala) + '</h3><div class="redup kecil">Blok ' + esc(k.Blok + ' / No. ' + k.No_Rumah) + ' · Status: <b style="color:var(--primer)">' + esc(k.Status_Huni) + '</b> · ' + esc(k.Status_Rumah) + (k.Aktif ? '' : ' · <span class="chip belum">Nonaktif</span>') + '</div></div>' +
      '<a class="btn-ik" href="#/warga" aria-label="Tutup detail">' + ik('x') + '</a></div>' +
      '<div class="daftar" style="margin-top:12px">' +
      '<div class="item">' + ik('phone') + '<span class="isi">' + esc(F.wa(k.No_WA)) + '</span><a class="btn kecil" target="_blank" rel="noopener" href="https://wa.me/' + esc(k.No_WA) + '">' + ik('message-square-text', 'k') + ' Chat</a></div>' +
      (k.Email ? '<div class="item">' + ik('mail') + '<span class="isi">' + esc(k.Email) + '</span></div>' : '') +
      (k.NIK !== undefined ? '<div class="item">' + ik('lock') + '<span class="isi">NIK <span class="angka" data-sensitif="' + esc(k.NIK) + '">' + esc(admin ? (k.NIK ? k.NIK.slice(0, 4) + '••••••••' + k.NIK.slice(-4) : '-') : (k.NIK || '-')) + '</span></span>' + (admin && k.NIK ? '<button class="tautan kecil" data-aksi="tampil">Tampilkan</button>' : '') + '</div>' : '') +
      (k.No_KK !== undefined ? '<div class="item">' + ik('id-card') + '<span class="isi">No. KK <span class="angka" data-sensitif="' + esc(k.No_KK) + '">' + esc(admin ? (k.No_KK ? k.No_KK.slice(0, 4) + '••••••••' + k.No_KK.slice(-4) : '-') : (k.No_KK || '-')) + '</span></span>' + (admin && k.No_KK ? '<button class="tautan kecil" data-aksi="tampil">Tampilkan</button>' : '') + '</div>' : '') +
      (k.adaDokumen !== undefined ? '<div class="item">' + ik('file-text') + '<span class="isi">Dokumen identitas: ' + (k.adaDokumen ? '<b class="tebal">tersimpan</b>' : '<span class="redup">belum ada</span>') + '</span>' + (admin && k.adaDokumen ? '<button class="btn kecil" data-aksi="lihatDok">Lihat</button>' : '') + (ubah ? '<label class="btn kecil" style="position:relative">' + ik('upload', 'k') + ' Unggah<input type="file" data-dok accept="image/*,application/pdf" style="position:absolute;inset:0;opacity:0"></label>' : '') + '</div>' : '') +
      '<div class="item">' + ik('user') + '<span class="isi">' + (d.akun ? 'Akun aplikasi ' + (d.akun.aktif ? 'aktif' : 'nonaktif') + (d.akun.login ? ' · terakhir masuk ' + esc(F.waktu(d.akun.login)) : ' · belum pernah masuk') : '<span class="redup">Belum punya akun aplikasi</span>') + '</span></div>' +
      (d.ajuan ? '<div class="item pita info" style="margin:6px 0 0">' + ik('contact') + '<span class="isi">Ajuan kontak baru: ' + esc(F.wa(d.ajuan.data.No_WA)) + (d.ajuan.data.Email ? ' · ' + esc(d.ajuan.data.Email) : '') + '</span><a class="tautan" href="#/warga?tab=persetujuan">Proses</a></div>' : '') +
      (d.catatan ? '<div class="item">' + ik('scroll-text') + '<span class="isi redup">' + esc(d.catatan) + '</span></div>' : '') + '</div>' +
      (ubah ? '<div class="baris" style="margin-top:14px"><button class="btn kecil" data-aksi="ubahKK">' + ik('pencil', 'k') + ' Ubah data</button><button class="btn kecil' + (k.Aktif ? ' bahaya' : '') + '" data-aksi="aktif">' + (k.Aktif ? ik('ban', 'k') + ' Nonaktifkan' : ik('rotate-ccw', 'k') + ' Aktifkan') + '</button>' + (admin ? '<button class="btn kecil bahaya" data-aksi="hapus">' + ik('trash-2', 'k') + ' Hapus</button>' : '') + '</div>' : '') +
      tab + '<div>' + isiTab + '</div></div>';
  }
};

Router.daftar('warga', {
  judul: 'Data Warga', sub: 'Kelola data kepala keluarga, anggota, status hunian, dan iuran warga.', kerangka: 'tabel',
  muat: function (r) { var x = [['warga.list', {}]]; if (r && r.sub && r.sub[0]) x.push(['warga.detail', { id: r.sub[0] }]); if (r && r.q && r.q.tab === 'persetujuan') x.push(['warga.persetujuan', {}]); return x; },
  render: function (ctx) {
    var id = ctx.sub[0], tab = ctx.q.tab === 'persetujuan' ? 'persetujuan' : 'daftar', ubah = Hal.warga.bisaUbah(), app = Sesi.boot.app;
    var minta = [Q('warga.list', {}), id ? Q('warga.detail', { id: id }) : null, tab === 'persetujuan' ? Q('warga.persetujuan', {}) : null];
    return Promise.all(minta).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], detail = h[1], aktifN = rows.filter(function (r) { return r.Aktif; }).length, nPersetujuan = (Sesi.boot.badge || {}).persetujuan || 0;
      var kepala = '<div class="aksi-kepala">' + (ubah || nPersetujuan ? '<div class="tabs pil"><a class="tab' + (tab === 'daftar' ? ' aktif' : '') + '" href="#/warga">Daftar KK</a>' + (Sesi.adalah('Admin', 'Koordinator') ? '<a class="tab' + (tab === 'persetujuan' ? ' aktif' : '') + '" href="#/warga?tab=persetujuan">Persetujuan kontak' + (nPersetujuan ? ' <b class="lencana">' + nPersetujuan + '</b>' : '') + '</a>' : '') + '</div>' : '') +
        '<span class="spasi"></span>' + (ubah ? '<button class="btn" data-aksi="impor">' + ik('file-up') + ' Impor Excel</button><button class="btn utama" data-aksi="tambah">' + ik('plus') + ' Tambah KK</button>' : '') + '</div>';
      if (tab === 'persetujuan') {
        var p = h[2] || [];
        ctx.el.innerHTML = kepala + '<div class="kartu"><div class="kartu-h"><div><h3>Persetujuan Perubahan Kontak</h3><div class="sub">Warga mengajukan No. WA / email baru dari portal. Setujui agar data dan akun login ikut diperbarui.</div></div></div>' +
          (p.length ? '<div class="daftar">' + p.map(function (x) { return '<div class="item">' + avatar(x.nama) + '<span class="isi"><b>' + esc(x.nama) + ' · ' + esc(x.rumah) + '</b><small class="redup">WA: ' + esc(F.wa(x.lama.No_WA)) + ' → <b class="tebal">' + esc(F.wa(x.baru.No_WA)) + '</b>' + (x.baru.Email !== x.lama.Email ? ' · Email: ' + esc(x.lama.Email || '-') + ' → <b class="tebal">' + esc(x.baru.Email || '-') + '</b>' : '') + ' · diajukan ' + esc(F.waktu(x.tgl)) + '</small></span>' +
            '<button class="btn kecil bahaya" data-aksi="tolakKontak" data-id="' + esc(x.id) + '">Tolak</button><button class="btn kecil utama" data-aksi="setujuKontak" data-id="' + esc(x.id) + '">Setujui</button></div>'; }).join('') + '</div>' : UI.kosong('Tidak ada ajuan yang menunggu.', 'badge-check')) + '</div>';
      } else {
        var blokOpsi = Sesi.adalah('Koordinator') ? Sesi.boot.me.blok : app.blok;
        var tabel = UI.tabel({
          id: 'warga', data: rows, satuan: 'kepala keluarga', perHal: 12, cari: function (r) { return r.Nama_Kepala + ' ' + r.No_WA + ' blok ' + r.Blok + ' ' + r.Blok + '-' + r.No_Rumah + ' ' + (r.Email || ''); }, cariPh: 'Cari nama, No. WA, atau rumah…',
          filter: [{ k: 'blok', label: 'Semua blok', opsi: blokOpsi.map(function (b) { return { v: b, l: 'Blok ' + b }; }), cocok: function (r, v) { return r.Blok === v; } },
            { k: 'huni', label: 'Status huni', opsi: ['Tetap', 'Kontrak'], cocok: function (r, v) { return r.Status_Huni === v; } },
            { k: 'rumah', label: 'Status rumah', opsi: ['Milik', 'Sewa'], cocok: function (r, v) { return r.Status_Rumah === v; } },
            { k: 'iuran', label: 'Iuran bulan ini', opsi: ['Lunas', 'Menunggu', 'Belum'], cocok: function (r, v) { return r.iuran === v; } },
            { k: 'aktif', label: 'Semua status', opsi: [{ v: 'ya', l: 'Aktif saja' }, { v: 'tidak', l: 'Nonaktif saja' }], cocok: function (r, v) { return v === 'ya' ? r.Aktif : !r.Aktif; } }],
          filterAwal: { aktif: 'ya' },
          kolom: [
            { k: 'nama', label: 'Nama Kepala Keluarga', urut: function (r) { return r.Nama_Kepala.toLowerCase(); }, html: function (r) { return '<span class="nama">' + avatar(r.Nama_Kepala) + '<span><b>' + esc(r.Nama_Kepala) + '</b><small>' + (r.NIK !== undefined ? 'NIK ' + esc(r.NIK ? r.NIK.slice(0, 4) + '••••' + r.NIK.slice(-4) : '-') : esc(r.Email || r.ID_KK)) + '</small></span></span>'; } },
            { k: 'rumah', label: 'Blok/No', urut: function (r) { return r.Blok + F.dua(+r.No_Rumah || 0) + r.No_Rumah; }, html: function (r) { return esc(r.Blok + ' / ' + r.No_Rumah); } },
            { k: 'wa', label: 'No. WA', html: function (r) { return '<span class="angka">' + esc(F.wa(r.No_WA)) + '</span>'; } },
            { k: 'jiwa', label: 'Jiwa', kanan: 1, urut: function (r) { return r.Jumlah_Jiwa; }, html: function (r) { return '<span class="angka">' + r.Jumlah_Jiwa + '</span>'; } },
            { k: 'huni', label: 'Status Huni', html: function (r) { return '<span class="chip ' + (r.Status_Huni === 'Tetap' ? 'toska' : 'oranye') + '">' + esc(r.Status_Huni) + '</span>' + (r.Aktif ? '' : ' <span class="chip belum">Nonaktif</span>'); } },
            { k: 'iuran', label: 'Iuran Bulan Ini', html: function (r) { return r.iuran ? chipStatus(r.iuran === 'Belum' ? 'Belum' : r.iuran === 'Menunggu' ? 'Menunggu' : 'Lunas') : '<span class="redup kecil">belum terbit</span>'; } }],
          kartu: function (r) { return avatar(r.Nama_Kepala) + '<span class="isi"><b>' + esc(r.Nama_Kepala) + '</b><small class="redup">Blok ' + esc(r.Blok + '-' + r.No_Rumah) + ' · ' + r.Jumlah_Jiwa + ' jiwa</small></span><span class="kanan">' + (r.iuran ? chipStatus(r.iuran === 'Belum' ? 'Belum' : r.iuran) : '') + '</span>'; },
          klik: function (r) { location.hash = '#/warga/' + encodeURIComponent(r.ID_KK); },
          pilihId: function (r) { return r.ID_KK === id; },
          ekspor: { judul: 'Data Warga', nama: 'Data Warga ' + app.nama, kolom: [{ label: 'ID KK', v: function (r) { return r.ID_KK; } }, { label: 'Nama Kepala', v: function (r) { return r.Nama_Kepala; } }, { label: 'Blok', v: function (r) { return r.Blok; } }, { label: 'No Rumah', v: function (r) { return r.No_Rumah; } },
            { label: 'No WA', v: function (r) { return F.wa(r.No_WA); } }, { label: 'Status Huni', v: function (r) { return r.Status_Huni; } }, { label: 'Status Rumah', v: function (r) { return r.Status_Rumah; } }, { label: 'Jumlah Jiwa', v: function (r) { return r.Jumlah_Jiwa; } }, { label: 'Aktif', v: function (r) { return r.Aktif ? 'Ya' : 'Tidak'; } }] }
        });
        var daftar = '<div class="kartu tanpa-p">' + tabel + '</div>';
        ctx.el.innerHTML = kepala + (detail ? '<div class="dua-panel"><div class="hanya-laptop">' + daftar + '</div><div class="panel-detail">' + Hal.warga.detailHtml(detail) + '</div></div>' : daftar) +
          '<p class="redup kecil" style="margin-top:12px">' + aktifN + ' KK aktif · ' + rows.length + ' total</p>';
      }
      ctx.aksi({
        tambah: function () { Hal.warga.formKK(); }, impor: function () { Hal.warga.impor(); },
        tab: function (t) { HST.warga_tab = t.getAttribute('data-t'); Router.tampilkan(true); },
        ubahKK: function () { Hal.warga.formKK(Object.assign({ Catatan: detail.catatan }, detail.kk)); },
        tambahAnggota: function () { Hal.warga.formAnggota(id); },
        ubahAnggota: function (t) { var a = detail.anggota.filter(function (x) { return x.ID_Anggota === t.getAttribute('data-id'); })[0]; Hal.warga.formAnggota(id, a); },
        tampil: function (t) { var s = t.parentNode.querySelector('[data-sensitif]'); s.textContent = s.getAttribute('data-sensitif'); t.remove(); },
        lihatDok: function (t) { UI.sibuk(t, Q('warga.dokumen', { id: id }, { ttl: 0 })).then(function (r) { UI.lihatGambar(r.dataUrl, 'Dokumen identitas'); }, UI.galat); },
        aktif: function (t) {
          var k = detail.kk;
          (k.Aktif ? UI.tanya('Nonaktifkan KK?', 'Data <b>' + esc(k.Nama_Kepala) + '</b> tidak dihapus, hanya disembunyikan dan tidak ikut tagihan/blast berikutnya.', { ok: 'Nonaktifkan', bahaya: 1 }) : Promise.resolve(true)).then(function (ya) {
            if (ya) UI.sibuk(t, T('warga.aktif', { id: k.ID_KK, aktif: !k.Aktif })).then(function () { UI.toast('Status KK diperbarui', 'sukses'); Router.muatUlang(); }, UI.galat);
          });
        },
        hapus: function (t) {
          UI.tanya('Hapus KK permanen?', 'Hanya bisa untuk KK yang belum punya riwayat tagihan. Tindakan ini tidak bisa dibatalkan.', { ok: 'Hapus permanen', bahaya: 1 }).then(function (ya) {
            if (ya) UI.sibuk(t, T('warga.hapus', { id: id })).then(function () { UI.toast('KK dihapus', 'sukses'); location.hash = '#/warga'; }, UI.galat);
          });
        },
        setujuKontak: function (t) { UI.sibuk(t, T('warga.prosesKontak', { id: t.getAttribute('data-id'), setuju: true })).then(function () { UI.toast('Kontak diperbarui', 'sukses'); Sesi.boot.badge.persetujuan = Math.max(0, (Sesi.boot.badge.persetujuan || 1) - 1); Shell.badge(); Router.muatUlang(); }, UI.galat); },
        tolakKontak: function (t) { UI.tanya('Tolak ajuan?', 'Data kontak lama tetap dipakai.', { ok: 'Tolak', bahaya: 1, input: 'Catatan (opsional)' }).then(function (v) { if (v !== false) UI.sibuk(t, T('warga.prosesKontak', { id: t.getAttribute('data-id'), setuju: false, catatan: v })).then(function () { Sesi.boot.badge.persetujuan = Math.max(0, (Sesi.boot.badge.persetujuan || 1) - 1); Shell.badge(); Router.muatUlang(); }, UI.galat); }); }
      });
      ctx.on('change', '[data-dok]', function (e, inp) {
        var f = inp.files[0]; if (!f) return;
        UI.kompres(f).then(function (d) { return T('warga.unggahDokumen', { id: id, berkas: d }); }).then(function () { UI.toast('Dokumen tersimpan (privat)', 'sukses'); Router.muatUlang(); }, UI.galat);
      });
    });
  }
});
