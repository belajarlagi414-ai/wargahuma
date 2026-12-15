/* hal-pengaturan.js — Pengaturan & Hak Akses (Admin): profil perumahan, pengguna & peran, data opsional,
   iuran & pengingat, WhatsApp (token Fonnte tersamar), Penyedia AI (v1.1), data & backup & migrasi, log audit. */
'use strict';
var Hal = window.Hal || {};
Hal.atur = {
  TAB: [['profil', 'Profil Perumahan', 'building-2'], ['pengguna', 'Pengguna & Peran', 'user-cog'], ['opsional', 'Data Opsional', 'shield-check'], ['iuran', 'Iuran & Pengingat', 'receipt'],
    ['wa', 'WhatsApp & Email', 'message-square-text'], ['ai', 'Penyedia AI', 'sparkles'], ['data', 'Data & Backup', 'cloud-upload'], ['audit', 'Log Audit', 'history']],
  simpan: function (btn, form, nilai) {
    return UI.sibuk(btn, T('atur.simpan', { nilai: nilai })).then(function (r) { UI.toast(r.diubah.length ? 'Pengaturan tersimpan' : 'Tidak ada perubahan', 'sukses'); return Sesi.muatBoot(); }).then(function () { Shell.bangun(); Router.muatUlang(); }, function (er) { UI.galat(er, form); });
  },
  yaTidak: function (o, kunci) { var n = {}; kunci.forEach(function (k) { n[k] = o[k] ? 'Ya' : 'Tidak'; }); return n; },
  PIN_AWAL: '123456',
  /** v1.1: akun baru & reset memakai PIN awal 123456 (tanpa WA). Tampilkan ringkasan akun untuk dibagikan. */
  tampilPin: function (judul, daftar) {
    var m = UI.modal({ judul: judul, kelas: daftar.length > 1 ? 'lebar' : 'sempit', isi: '<div class="pita info" style="margin-top:0">' + ik('key-round') + '<span>Masuk dengan No. WA dan <b>PIN awal ' + Hal.atur.PIN_AWAL + '</b>. Pengguna wajib membuat PIN baru saat pertama masuk. Minta pengguna segera masuk: sebelum PIN diganti, siapa pun yang tahu No. WA-nya bisa masuk.</span></div>' +
      '<div class="tbl-wrap" style="max-height:50vh;overflow:auto"><table class="tbl"><thead><tr><th>Nama</th><th>Rumah</th><th>No. WA</th><th>PIN awal</th></tr></thead><tbody>' + daftar.map(function (x) { return '<tr><td>' + esc(x.nama) + '</td><td>' + esc(x.rumah || '-') + '</td><td class="angka">' + esc(F.wa(x.wa)) + '</td><td><b class="tebal angka" style="font-size:16px;letter-spacing:.1em">' + esc(x.pin) + '</b></td></tr>'; }).join('') + '</tbody></table></div>',
      kaki: (daftar.length > 1 ? '<button class="btn" data-aksi="xlsx">' + ik('file-spreadsheet', 'k') + ' Unduh daftar akun</button>' : '') + '<button class="btn utama" data-aksi="__tutup">Selesai</button>' });
    m.on('xlsx', function (b) { UI.sibuk(b, Alat.xlsx('Akun Warga ' + F.hariIni(), [{ nama: 'Akun', kolom: ['Nama', 'Rumah', 'No WA', 'PIN awal'], baris: daftar.map(function (x) { return [x.nama, x.rumah || '', F.wa(x.wa), x.pin]; }) }])); });
  },
  /** v1.1: komponen Penyedia AI (skill setup-ai-api) memakai API, toast, dialog, dan ikon WargaHuma. */
  pasangAI: function (el) {
    if (!el || !window.AiSetup) return;
    var ikon = { naik: 'arrow-up', turun: 'arrow-down', uji: 'zap', ubah: 'pencil', hapus: 'trash-2', tambah: 'plus', muat: 'refresh-cw', tautan: 'external-link', info: 'info' };
    AiSetup.pasang(el, {
      api: function (aksi, data) {
        return API.panggil(aksi, data || {}, { diam: /^ai\.(list|katalog|model)$/.test(aksi) })
          .then(function (r) { return { success: true, data: r ? r.data : null, message: (r && r.pesan) || '' }; }, function (er) { return { success: false, message: (er && er.message) || 'Gagal.' }; });
      },
      toast: function (pesan, jenis) { UI.toast(pesan, jenis === 'ok' ? 'sukses' : jenis === 'bad' ? 'galat' : ''); },
      konfirmasi: function (html, op) { op = op || {}; return UI.tanya(op.judul || 'Konfirmasi', html, { ok: op.ok || 'Ya', bahaya: op.bahaya ? 1 : 0 }); },
      panel: function (o) { var m = UI.modal({ judul: o.judul, isi: o.isi, kaki: o.kaki }); return { el: m.el, tutup: function () { m.tutup(true); } }; },
      ikon: function (n) { return ikon[n] ? ik(ikon[n], 'k') : ''; }
    });
  },
  modalPengguna: function (u, wargaList) {
    u = u || { Peran: 'Bendahara', Aktif: true };
    var app = Sesi.boot.app, label = function (r) { return r.Nama_Kepala + ' (Blok ' + r.Blok + '-' + r.No_Rumah + ')'; }, kkNow = wargaList.filter(function (r) { return r.ID_KK === u.ID_KK; })[0];
    var m = UI.modal({ judul: u.ID_Pengguna ? 'Ubah Pengguna' : 'Tambah Pengguna', isi: '<form class="form" novalidate><div class="f2">' + UI.isian({ k: 'Nama', label: 'Nama', nilai: u.Nama, wajib: 1 }) + UI.isian({ k: 'No_WA', label: 'No. WhatsApp (untuk login)', tipe: 'wa', nilai: u.No_WA, wajib: 1 }) + '</div>' +
      '<div class="f2">' + UI.isian({ k: 'Peran', label: 'Peran', tipe: 'select', opsi: [{ v: 'Admin', l: 'Admin (Kepala Lingkungan)' }, { v: 'Bendahara', l: 'Bendahara' }, { v: 'Koordinator', l: 'Koordinator Blok/RT' }, { v: 'Warga', l: 'Warga' }], nilai: u.Peran }) +
      UI.isian({ k: 'Email', label: 'Email (cadangan notifikasi, opsional)', tipe: 'email', nilai: u.Email }) + '</div>' +
      '<div class="isian" data-f="Blok_Tanggung_Jawab" data-utk="Koordinator"><span class="lbl">Blok tanggung jawab</span><div class="baris">' + app.blok.map(function (b) { return '<label class="chip" style="cursor:pointer;padding:6px 12px"><input type="checkbox" data-multi name="Blok_Tanggung_Jawab" value="' + esc(b) + '"' + (String(u.Blok_Tanggung_Jawab || '').split(',').indexOf(b) >= 0 ? ' checked' : '') + '> Blok ' + esc(b) + '</label>'; }).join('') + '</div></div>' +
      '<div data-utk="Warga">' + Hal.iuran.pilihKK(wargaList, kkNow ? label(kkNow) : '') + '</div>' +
      UI.isian({ k: 'Aktif', tipe: 'sakelar', label: 'Akun aktif', nilai: u.Aktif !== false }) + (u.ID_Pengguna ? '' : '<div class="pita info" style="margin:4px 0 0">' + ik('key-round') + '<span>Akun baru memakai <b>PIN awal ' + Hal.atur.PIN_AWAL + '</b>. Pengguna wajib menggantinya saat pertama masuk.</span></div>' +
        UI.isian({ k: 'kirimWA', tipe: 'sakelar', label: 'Kirim info akun lewat WhatsApp (opsional)', bantuan: 'Tidak wajib. Bisa juga diberitahukan langsung.', nilai: false })) + '</form>',
      kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">Simpan</button>' });
    var atur = function () { var p = $('[name=Peran]', m.el).value; $$('[data-utk]', m.el).forEach(function (x) { x.hidden = x.getAttribute('data-utk') !== p; }); };
    $('[name=Peran]', m.el).addEventListener('change', atur); atur();
    m.on('simpan', function (b) {
      var f = $('form', m.el), d = UI.bacaForm(f), kk = wargaList.filter(function (r) { return label(r) === d.cariKK; })[0];
      d.ID_Pengguna = u.ID_Pengguna || ''; d.Blok_Tanggung_Jawab = (d.Blok_Tanggung_Jawab || []).join(','); d.ID_KK = d.Peran === 'Warga' && kk ? kk.ID_KK : '';
      UI.sibuk(b, T('pengguna.simpan', d)).then(function (r) { m.tutup(true); Router.muatUlang(); if (r.pin) Hal.atur.tampilPin('Akun dibuat', [{ nama: d.Nama, wa: d.No_WA, pin: r.pin }]); else UI.toast('Pengguna tersimpan', 'sukses'); }, function (er) { UI.galat(er, f); });
    });
  }
};
Router.daftar('pengaturan', {
  judul: 'Pengaturan & Hak Akses',
  muat: function (r) { var t = r && r.q && r.q.tab; return [['atur.ambil', {}]].concat(t === 'pengguna' ? [['pengguna.list', {}], ['warga.list', {}]] : []); },
  render: function (ctx) {
    var tab = ctx.q.tab || 'profil', T_ = Hal.atur.TAB;
    var minta = [Q('atur.ambil', {})].concat(tab === 'pengguna' ? [Q('pengguna.list', {}), Q('warga.list', {})] : tab === 'audit' ? [Q('audit.list', {}, { ttl: 5000 })] : []);
    return Promise.all(minta).then(function (h) {
      if (ctx.basi()) return;
      var a = h[0], s = a.setelan, isi = '', app = Sesi.boot.app;
      var nav = '<nav class="tumpuk" style="gap:4px;align-content:start">' + T_.map(function (t) { return '<a class="tab' + (t[0] === tab ? ' aktif' : '') + '" href="#/pengaturan?tab=' + t[0] + '" style="justify-content:flex-start">' + ik(t[2]) + t[1] + '</a>'; }).join('') + '</nav>';
      if (tab === 'profil') {
        isi = '<div class="kartu-h"><div><h3>Profil Perumahan</h3><div class="sub">Tampil di kop laporan, kwitansi, dan pesan WA.</div></div></div><form class="form" novalidate data-form>' +
          '<div class="f2">' + UI.isian({ k: 'NAMA_PERUMAHAN', label: 'Nama perumahan', nilai: s.NAMA_PERUMAHAN, wajib: 1 }) + UI.isian({ k: 'ZONA', label: 'Label zona waktu', tipe: 'select', opsi: ['WIB', 'WITA', 'WIT'], nilai: s.ZONA }) + '</div>' +
          UI.isian({ k: 'ALAMAT', label: 'Alamat', nilai: s.ALAMAT }) +
          '<div class="f2">' + UI.isian({ k: 'NAMA_KALING', label: 'Nama Kepala Lingkungan (tanda tangan laporan)', nilai: s.NAMA_KALING }) + UI.isian({ k: 'NAMA_BENDAHARA', label: 'Nama Bendahara', nilai: s.NAMA_BENDAHARA }) + '</div>' +
          '<div class="f2">' + UI.isian({ k: 'DAFTAR_BLOK', label: 'Daftar blok (pisahkan koma)', nilai: s.DAFTAR_BLOK, wajib: 1, bantuan: 'mis. A, B, C, D, E' }) + UI.isian({ k: 'KONTAK_PENGURUS', label: 'Kontak pengurus (tampil di layar masuk "Lupa PIN")', tipe: 'wa', nilai: s.KONTAK_PENGURUS }) + '</div>' +
          UI.isian({ k: 'REKENING', label: 'Info rekening pembayaran', tipe: 'textarea', nilai: s.REKENING, ph: 'BCA 1234567890 a.n. Kas Huma Langu Estate', attr: ' style="min-height:80px"' }) +
          '<div class="f2">' + UI.isian({ k: 'APP_URL', label: 'Alamat aplikasi (untuk tautan di WA & QR kwitansi)', tipe: 'url', nilai: s.APP_URL, ph: 'https://username.github.io/wargahuma' }) + UI.isian({ k: 'SALDO_AWAL', label: 'Saldo awal kas (Rp)', tipe: 'number', nilai: s.SALDO_AWAL }) + '</div>' +
          '<div class="f2">' + UI.isian({ k: 'KATEGORI_KAS', label: 'Kategori kas keluar', nilai: s.KATEGORI_KAS }) + UI.isian({ k: 'KATEGORI_KEGIATAN', label: 'Kategori kegiatan', nilai: s.KATEGORI_KEGIATAN }) + '</div>' +
          '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn utama" data-aksi="simpanForm">' + ik('check') + ' Simpan profil</button></div></form>';
      } else if (tab === 'pengguna') {
        var users = h[1], warga = h[2];
        isi = '<div class="kartu-h"><div><h3>Pengguna & Peran</h3><div class="sub">Kelola akun pengurus, koordinator blok, dan akses warga.</div></div><div class="kanan"><button class="btn kecil" data-aksi="massal">' + ik('users', 'k') + ' Akun warga massal</button><button class="btn utama kecil" data-aksi="tambahUser">' + ik('user-plus', 'k') + ' Tambah Pengguna</button></div></div>' +
          '<div class="kartu tanpa-p" style="box-shadow:none">' + UI.tabel({
            id: 'pengguna', data: users, satuan: 'pengguna', cari: function (u) { return u.Nama + ' ' + u.No_WA + ' ' + u.Peran; }, cariPh: 'Cari nama atau No. WA…',
            filter: [{ k: 'p', label: 'Semua peran', opsi: ['Admin', 'Bendahara', 'Koordinator', 'Warga'], cocok: function (u, v) { return u.Peran === v; } }],
            kolom: [{ k: 'n', label: 'Nama', urut: function (u) { return u.Nama; }, html: function (u) { return '<b class="tebal">' + esc(u.Nama) + '</b>' + (u.terkunci ? ' <span class="chip belum">Terkunci</span>' : '') + (u.mintaReset ? ' <span class="chip menunggu" title="Diminta ' + esc(F.waktu(u.mintaReset)) + '">' + ik('key-round', 'k') + ' Minta reset PIN</span>' : '') + (u.wajibGanti ? '<br><small class="redup">belum ganti PIN awal</small>' : u.Login_Terakhir ? '<br><small class="redup">masuk ' + esc(F.waktu(u.Login_Terakhir)) + '</small>' : ''); } },
              { k: 'wa', label: 'No. WA', html: function (u) { return '<span class="angka">' + esc(F.wa(u.No_WA)) + '</span>'; } },
              { k: 'p', label: 'Peran', html: function (u) { return '<span class="chip ' + { Admin: 'toska', Bendahara: 'oranye', Koordinator: 'ungu', Warga: '' }[u.Peran] + '">' + esc(u.Peran) + '</span>'; } },
              { k: 'b', label: 'Blok tanggung jawab', html: function (u) { return esc(u.Peran === 'Koordinator' ? 'Blok ' + u.Blok_Tanggung_Jawab.split(',').join(' & ') : u.Peran === 'Warga' ? u.rumah : 'Semua blok'); } },
              { k: 'a', label: 'Aktif', html: function (u) { return '<span class="sakelar"><input type="checkbox" data-aktif="' + esc(u.ID_Pengguna) + '"' + (u.Aktif ? ' checked' : '') + ' aria-label="Aktif"><span></span></span>'; } },
              { k: 'x', label: 'Aksi', kanan: 1, html: function (u) { return '<span class="baris" style="justify-content:flex-end;flex-wrap:nowrap"><button class="btn kecil" data-aksi="resetPin" data-id="' + esc(u.ID_Pengguna) + '">' + ik('key-round', 'k') + ' Reset PIN</button><button class="btn-ik" data-aksi="ubahUser" data-id="' + esc(u.ID_Pengguna) + '" aria-label="Ubah">' + ik('pencil', 'k') + '</button></span>'; } }],
            kartu: function (u) { return '<span class="isi"><b>' + esc(u.Nama) + '</b>' + (u.mintaReset ? ' <span class="chip menunggu">Minta reset PIN</span>' : '') + '<small class="redup">' + esc(u.Peran + ' · ' + F.wa(u.No_WA)) + '</small></span><span class="kanan"><button class="btn kecil" data-aksi="resetPin" data-id="' + esc(u.ID_Pengguna) + '">Reset PIN</button></span>'; },
            klik: function (u) { Hal.atur.modalPengguna(users.filter(function (x) { return x.ID_Pengguna === u.ID_Pengguna; })[0], warga); }
          }) + '</div>';
        ctx.aksi({
          tambahUser: function () { Hal.atur.modalPengguna(null, warga); },
          ubahUser: function (t) { Hal.atur.modalPengguna(users.filter(function (x) { return x.ID_Pengguna === t.getAttribute('data-id'); })[0], warga); },
          resetPin: function (t) {
            var u = users.filter(function (x) { return x.ID_Pengguna === t.getAttribute('data-id'); })[0];
            var m = UI.modal({ judul: 'Reset PIN ' + u.Nama, kelas: 'sempit', isi: (u.mintaReset ? '<div class="pita info" style="margin-top:0">' + ik('key-round') + '<span>Pengguna ini meminta reset PIN pada ' + esc(F.waktu(u.mintaReset)) + '.</span></div>' : '') +
              '<p style="margin-top:0">PIN dikembalikan ke <b>PIN awal ' + Hal.atur.PIN_AWAL + '</b> dan semua sesi pengguna ini berakhir. Saat masuk, pengguna wajib membuat PIN baru.</p>' + UI.isian({ k: 'kirimWA', tipe: 'sakelar', label: 'Kirim pemberitahuan lewat WhatsApp (opsional)', nilai: false }), kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="ok">Reset PIN</button>' });
            m.on('ok', function (b) { UI.sibuk(b, T('pengguna.resetPin', { id: u.ID_Pengguna, kirimWA: $('[name=kirimWA]', m.el).checked })).then(function (r) { m.tutup(true); Router.muatUlang(); Hal.atur.tampilPin('PIN direset', [{ nama: r.nama, wa: r.wa, pin: r.pin }]); }, UI.galat); });
          },
          massal: function () {
            var m = UI.modal({ judul: 'Buat Akun Warga Massal', kelas: 'sempit', isi: '<p style="margin-top:0">Membuat akun untuk KK aktif yang belum punya akun (login dengan No. WA KK). Sarannya bertahap per blok.</p>' +
              UI.isian({ k: 'blok', label: 'Blok', tipe: 'select', opsi: [{ v: 'Semua', l: 'Semua blok' }].concat(app.blok.map(function (b) { return { v: b, l: 'Blok ' + b }; })) }) + '<p class="redup kecil" style="margin:0 0 10px">Semua akun memakai PIN awal ' + Hal.atur.PIN_AWAL + ' dan wajib diganti saat pertama masuk.</p>' + UI.isian({ k: 'kirimWA', tipe: 'sakelar', label: 'Kirim info akun lewat WhatsApp (opsional)', bantuan: 'Dikirim bertahap lewat antrean WA', nilai: false }),
              kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="ok">Buat akun</button>' });
            m.on('ok', function (b) { var d = UI.bacaForm(m.el); UI.sibuk(b, T('pengguna.buatMassal', d)).then(function (r) { m.tutup(true); Router.muatUlang(); if (r.dibuat.length) Hal.atur.tampilPin(r.dibuat.length + ' akun warga dibuat', r.dibuat); else UI.toast(r.pesan || 'Tidak ada akun baru', 'sukses'); }, UI.galat); });
          }
        });
        ctx.on('change', '[data-aktif]', function (e, inp) {
          var u = users.filter(function (x) { return x.ID_Pengguna === inp.getAttribute('data-aktif'); })[0];
          T('pengguna.simpan', Object.assign({}, u, { Aktif: inp.checked })).then(function () { UI.toast('Akun ' + (inp.checked ? 'diaktifkan' : 'dinonaktifkan'), 'sukses'); }, function (er) { inp.checked = !inp.checked; UI.galat(er); });
        });
      } else if (tab === 'opsional') {
        isi = '<div class="kartu-h"><div><h3>Data Opsional</h3><div class="sub">Atur kolom identitas tambahan. Data sensitif hanya dikumpulkan bila benar-benar dibutuhkan.</div></div></div><form class="tumpuk" data-form>' +
          ['FIELD_NIK|Aktifkan NIK|Menampilkan kolom Nomor Induk Kependudukan pada formulir data warga.', 'FIELD_NOKK|Aktifkan No. KK|Menampilkan kolom Nomor Kartu Keluarga.', 'FIELD_DOKUMEN|Aktifkan unggah dokumen identitas|Foto KTP/KK disimpan di folder Drive privat; hanya Admin yang bisa membuka.']
            .map(function (x) { var p = x.split('|'); return '<div class="kartu padat">' + UI.isian({ k: p[0], tipe: 'sakelar', label: p[1], bantuan: p[2], nilai: s[p[0]] === 'Ya' }) + '</div>'; }).join('') +
          '<div class="pita info" style="margin:0">' + ik('lock') + '<span><b>Privasi & keamanan:</b> NIK, No. KK, dan dokumen hanya tampil penuh untuk Admin; peran lain melihat versi tersamar. NIK dan PIN tidak pernah dicatat di Log Audit.</span></div>' +
          '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn utama" data-aksi="simpanSakelar" data-k="FIELD_NIK,FIELD_NOKK,FIELD_DOKUMEN">' + ik('check') + ' Simpan</button></div></form>';
      } else if (tab === 'iuran') {
        isi = '<div class="kartu-h"><div><h3>Iuran & Pengingat</h3><div class="sub">Jenis iuran & nominal diatur di menu <a href="#/iuran?tab=jenis">Iuran → Jenis Iuran</a>.</div></div></div><form class="tumpuk" data-form>' +
          UI.isian({ k: 'JATUH_TEMPO_HARI', label: 'Tanggal jatuh tempo tiap bulan', tipe: 'number', nilai: s.JATUH_TEMPO_HARI, attr: ' min="1" max="28" style="max-width:160px"' }) +
          ['TERBIT_OTOMATIS|Terbitkan tagihan bulanan otomatis|Setiap tanggal 1 (cadangan sampai tanggal 5) untuk semua jenis iuran bulanan yang aktif.', 'INGATKAN_H3|Pengingat H-3 jatuh tempo|Satu pesan WA per KK berisi rincian tagihan.', 'INGATKAN_H0|Pengingat hari H jatuh tempo|', 'NOTIF_BENDAHARA|Beri tahu Bendahara saat ada bukti transfer baru|Lewat WA (atau email bila tidak ada No. WA).', 'KIRIM_KWITANSI_WA|Kirim kwitansi ke WA warga setelah lunas|Berisi tautan kwitansi ber-QR.']
            .map(function (x) { var p = x.split('|'); return '<div class="kartu padat">' + UI.isian({ k: p[0], tipe: 'sakelar', label: p[1], bantuan: p[2], nilai: s[p[0]] === 'Ya' }) + '</div>'; }).join('') +
          '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn utama" data-aksi="simpanSakelar" data-k="TERBIT_OTOMATIS,INGATKAN_H3,INGATKAN_H0,NOTIF_BENDAHARA,KIRIM_KWITANSI_WA" data-n="JATUH_TEMPO_HARI">' + ik('check') + ' Simpan</button></div></form>';
      } else if (tab === 'wa') {
        var tok = a.rahasia.FONNTE_TOKEN, ant = a.antrean;
        isi = '<div class="kartu-h"><div><h3>WhatsApp (Fonnte) & Email</h3><div class="sub">Token disimpan di Script Properties server — tidak pernah di Sheets atau browser.</div></div><button class="btn kecil kanan" data-aksi="template">' + ik('scroll-text', 'k') + ' Template pesan</button></div>' +
          '<div class="kartu padat" style="margin-bottom:14px"><div class="baris"><span class="ikon-kotak ' + (tok.ada ? 'ik-sukses' : 'ik-merah') + '" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center">' + ik(tok.ada ? 'shield-check' : 'key-round') + '</span><span class="isi"><b class="tebal">Token Fonnte</b><br><small class="redup">' + (tok.ada ? 'Tersimpan: <span class="angka">' + esc(tok.samar) + '</span>' : 'Belum diisi — WA tidak bisa terkirim') + '</small></span></div>' +
          '<form class="f2" style="margin-top:12px" data-rahasia>' + UI.isian({ k: 'FONNTE_TOKEN', label: tok.ada ? 'Ganti token (kosongkan bila tidak diubah)' : 'Tempel token dari dashboard Fonnte', tipe: 'password', attr: ' autocomplete="off"' }) + UI.isian({ k: 'FONNTE_SENDER', label: 'Nomor pengirim (informasi)', tipe: 'wa', nilai: a.rahasia.FONNTE_SENDER.samar }) + '</form>' +
          '<div class="baris" style="justify-content:flex-end;margin-top:10px">' + (tok.ada ? '<button class="btn kecil bahaya" data-aksi="hapusToken">Hapus token</button>' : '') + '<button class="btn kecil utama" data-aksi="simpanToken">Simpan token</button></div></div>' +
          '<form class="tumpuk" data-form><div class="kartu padat">' + UI.isian({ k: 'WA_AKTIF', tipe: 'sakelar', label: 'Kirim WA aktif', bantuan: 'Matikan sementara bila nomor bermasalah; antrean tetap tersimpan.', nilai: s.WA_AKTIF === 'Ya' }) + '</div>' +
          '<div class="f3">' + UI.isian({ k: 'WA_BATAS_HARIAN', label: 'Batas WA per hari', tipe: 'number', nilai: s.WA_BATAS_HARIAN }) + UI.isian({ k: 'WA_BATCH', label: 'Nomor per putaran (5 menit)', tipe: 'number', nilai: s.WA_BATCH, bantuan: '5–30' }) +
          '<div class="isian"><span class="lbl">Jeda acak (detik)</span><div class="f2" style="gap:8px">' + UI.isian({ k: 'WA_JEDA_MIN', tipe: 'number', nilai: s.WA_JEDA_MIN }) + UI.isian({ k: 'WA_JEDA_MAKS', tipe: 'number', nilai: s.WA_JEDA_MAKS }) + '</div></div></div>' +
          '<div class="kartu padat">' + UI.isian({ k: 'EMAIL_AKTIF', tipe: 'sakelar', label: 'Email cadangan untuk pengurus', bantuan: 'Dipakai bila pengurus tidak punya No. WA valid. Kuota email hari ini: ' + (a.sistem.kuotaEmail === null ? '-' : a.sistem.kuotaEmail), nilai: s.EMAIL_AKTIF === 'Ya' }) + '</div>' +
          '<div class="kartu padat">' + UI.isian({ k: 'OPT_OUT_AKTIF', tipe: 'sakelar', label: 'Izinkan warga berhenti menerima pengumuman', bantuan: 'Bawaan: mati — semua warga menerima pengumuman. Bila dinyalakan, warga bisa memilih berhenti dari menu Akun; info darurat tetap terkirim.', nilai: s.OPT_OUT_AKTIF === 'Ya' }) + '</div>' +
          '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn utama" data-aksi="simpanSakelar" data-k="WA_AKTIF,EMAIL_AKTIF,OPT_OUT_AKTIF" data-n="WA_BATAS_HARIAN,WA_BATCH,WA_JEDA_MIN,WA_JEDA_MAKS">' + ik('check') + ' Simpan</button></div></form>' +
          '<div class="kartu padat" style="margin-top:14px"><div class="baris"><b class="tebal">Antrean saat ini</b>' + (Object.keys(ant).length ? Object.keys(ant).map(function (k) { return chipStatus(k).replace('</span>', ' · ' + ant[k] + '</span>'); }).join('') : '<span class="redup">kosong</span>') + '<span class="redup kecil isi-kanan">WA terkirim hari ini: ' + a.sistem.waHariIni + '</span></div>' +
          '<form class="baris" style="margin-top:12px" data-tes>' + UI.isian({ k: 'no', tipe: 'wa', ph: 'Nomor tujuan tes', gaya: 'flex:1;min-width:200px' }) + '<button type="button" class="btn" data-aksi="tesWA">' + ik('send', 'k') + ' Kirim pesan tes</button></form></div>';
      } else if (tab === 'data') {
        var sis = a.sistem;
        isi = '<div class="kartu-h"><div><h3>Data & Backup</h3><div class="sub">Backup otomatis tiap Minggu (disimpan 60 hari) di folder WargaHuma/Backup.</div></div></div><div class="tumpuk">' +
          '<div class="kartu padat"><div class="daftar"><div class="item">' + ik('database') + '<span class="isi">Spreadsheet database</span><a href="' + esc(sis.spreadsheet) + '" target="_blank" rel="noopener" class="btn kecil">' + ik('external-link', 'k') + ' Buka</a></div>' +
          '<div class="item">' + ik('archive') + '<span class="isi">Folder Google Drive</span>' + (sis.folder ? '<a href="' + esc(sis.folder) + '" target="_blank" rel="noopener" class="btn kecil">' + ik('external-link', 'k') + ' Buka</a>' : '') + '</div>' +
          '<div class="item">' + ik('clock') + '<span class="isi">Pemicu terjadwal: ' + (sis.pemicu.length ? esc(sis.pemicu.join(', ')) : '<b style="color:var(--bahaya)">belum terpasang — jalankan setupAwal</b>') + '</span></div>' +
          '<div class="item">' + ik('info') + '<span class="isi">Versi server ' + esc(sis.versi) + ' · zona waktu ' + esc(sis.zonaWaktu) + '</span></div></div></div>' +
          '<div class="baris"><button class="btn" data-aksi="eksporSemua">' + ik('file-spreadsheet') + ' Ekspor semua data (Excel)</button><button class="btn" data-aksi="backup">' + ik('cloud-upload') + ' Backup sekarang</button><button class="btn" data-aksi="cache">' + ik('refresh-cw') + ' Segarkan data dari Sheets</button></div>' +
          '<p class="redup kecil" style="margin:0">Mengedit langsung di Google Sheets? Tekan "Segarkan data dari Sheets" agar aplikasi membaca ulang (cache otomatis kedaluwarsa ±1 jam).</p>' +
          '<div class="kartu padat"><div class="kartu-h"><div><h3 style="font-size:16px">Migrasi dari spreadsheet lama</h3><div class="sub">Salin data dari WargaHub/WargaHuma versi sebelumnya. Spreadsheet lama hanya dibaca. Aman diulang (data ganda dilewati).</div></div></div>' +
          '<div class="baris">' + UI.isian({ k: 'sumber', ph: 'Tempel URL atau ID spreadsheet lama', gaya: 'flex:1;min-width:240px' }) + '<button class="btn utama" data-aksi="pindai">' + ik('search') + ' Pindai</button></div><div data-migrasi style="margin-top:12px"></div></div></div>';
      } else if (tab === 'ai') {
        isi = '<div class="kartu-h"><div><h3>Penyedia AI</h3><div class="sub">AI membaca foto bukti transfer yang diunggah warga. Kunci API disimpan di Script Properties server dan hanya tampil tersamar.</div></div></div>' +
          '<form class="tumpuk" data-form style="margin-bottom:22px"><div class="kartu padat">' + UI.isian({ k: 'AI_BACA_BUKTI', tipe: 'sakelar', label: 'Baca bukti transfer dengan AI', bantuan: 'Setiap bukti yang diunggah langsung dibaca: nominal, tanggal, rekening tujuan, dan no. referensi. Bukti yang terlewat dibaca pemicu tiap 5 menit.', nilai: s.AI_BACA_BUKTI === 'Ya' }) + '</div>' +
          '<div class="kartu padat">' + UI.isian({ k: 'AI_LUNAS_OTOMATIS', tipe: 'sakelar', label: 'Lunas otomatis bila hasil AI cocok', bantuan: 'Syarat semua: transfer berhasil · nominal ≥ total tagihan · tanggal paling lama 7 hari sebelum diunggah · tujuan = rekening perumahan · foto & no. referensi belum pernah dipakai · keyakinan AI ≥ 75%. Bila ada yang tidak cocok, bukti tetap menunggu Bendahara dengan catatan AI.', nilai: s.AI_LUNAS_OTOMATIS === 'Ya' }) + '</div>' +
          (s.REKENING ? '' : '<div class="pita demo" style="margin:0">' + ik('triangle-alert') + '<span>Isi <b>Info rekening pembayaran</b> di <a href="#/pengaturan?tab=profil">Profil Perumahan</a> agar AI bisa mencocokkan rekening tujuan. Tanpa itu, semua bukti tetap diperiksa Bendahara.</span></div>') +
          '<div class="baris" style="justify-content:flex-end"><button type="button" class="btn utama" data-aksi="simpanSakelar" data-k="AI_BACA_BUKTI,AI_LUNAS_OTOMATIS">' + ik('check') + ' Simpan</button></div></form>' +
          '<div data-ai-setup class="ais-wh"></div>';
      } else if (tab === 'audit') {
        isi = '<div class="kartu-h"><div><h3>Log Audit</h3><div class="sub">800 aktivitas terakhir. NIK dan PIN tidak pernah dicatat.</div></div></div><div class="kartu tanpa-p" style="box-shadow:none">' + UI.tabel({
          id: 'audit', data: h[1], satuan: 'aktivitas', perHal: 20, cari: function (r) { return r.Pengguna + ' ' + r.Aksi + ' ' + r.Sheet + ' ' + r.ID_Data + ' ' + r.Ringkasan; }, cariPh: 'Cari pengguna, aksi, data…',
          filter: [{ k: 'a', label: 'Semua aksi', opsi: h[1].map(function (r) { return r.Aksi; }).filter(function (v, i, x) { return x.indexOf(v) === i; }).sort(), cocok: function (r, v) { return r.Aksi === v; } }],
          kolom: [{ k: 'w', label: 'Waktu', html: function (r) { return '<span class="kecil angka">' + esc(r.Waktu) + '</span>'; } }, { k: 'p', label: 'Pengguna', html: function (r) { return esc(r.Pengguna); } }, { k: 'a', label: 'Aksi', html: function (r) { return '<span class="chip ' + (/TOLAK|GAGAL|TERKUNCI|HAPUS/.test(r.Aksi) ? 'belum' : 'toska') + '">' + esc(r.Aksi) + '</span>'; } },
            { k: 'd', label: 'Data', html: function (r) { return '<small>' + esc(r.Sheet + (r.ID_Data ? ' · ' + r.ID_Data : '')) + '</small>'; } }, { k: 'r', label: 'Ringkasan', html: function (r) { return '<small class="redup">' + esc(r.Ringkasan) + '</small>'; } }],
          ekspor: { judul: 'Log Audit', kolom: [{ label: 'Waktu', v: function (r) { return r.Waktu; } }, { label: 'Pengguna', v: function (r) { return r.Pengguna; } }, { label: 'Aksi', v: function (r) { return r.Aksi; } }, { label: 'Sheet', v: function (r) { return r.Sheet; } }, { label: 'ID Data', v: function (r) { return r.ID_Data; } }, { label: 'Ringkasan', v: function (r) { return r.Ringkasan; } }] }
        }) + '</div>';
      }
      ctx.el.innerHTML = '<div class="kartu" style="padding:24px"><div class="grid" style="grid-template-columns:240px minmax(0,1fr);gap:28px" data-pengaturan>' + nav + '<div style="min-width:0">' + isi + '</div></div></div>' +
        '<style>@media(max-width:900px){[data-pengaturan]{grid-template-columns:minmax(0,1fr)!important}[data-pengaturan] nav{display:flex!important;overflow-x:auto;gap:6px}[data-pengaturan] nav .tab{flex:none}}</style>';
      if (tab === 'ai') Hal.atur.pasangAI($('[data-ai-setup]', ctx.el));
      ctx.aksi(Object.assign({
        simpanForm: function (b) { var f = $('[data-form]', ctx.el); Hal.atur.simpan(b, f, UI.bacaForm(f)); },
        simpanSakelar: function (b) {
          var f = $('[data-form]', ctx.el), d = UI.bacaForm(f), nilai = Hal.atur.yaTidak(d, b.getAttribute('data-k').split(','));
          (b.getAttribute('data-n') || '').split(',').filter(Boolean).forEach(function (k) { nilai[k] = d[k]; });
          Hal.atur.simpan(b, f, nilai);
        },
        simpanToken: function (b) { var d = UI.bacaForm($('[data-rahasia]', ctx.el)); UI.sibuk(b, T('atur.rahasia', d)).then(function (r) { UI.toast(r.diubah.length ? 'Tersimpan di Script Properties' : 'Tidak ada perubahan', 'sukses'); Router.muatUlang(); }, UI.galat); },
        hapusToken: function (b) { UI.tanya('Hapus token Fonnte?', 'WA tidak bisa terkirim sampai token diisi lagi.', { ok: 'Hapus', bahaya: 1 }).then(function (ya) { if (ya) UI.sibuk(b, T('atur.rahasia', { FONNTE_TOKEN: '__HAPUS__' })).then(function () { Router.muatUlang(); }, UI.galat); }); },
        tesWA: function (b) { var d = UI.bacaForm($('[data-tes]', ctx.el)); UI.sibuk(b, T('atur.tesWA', d)).then(function () { UI.toast('Pesan tes masuk antrean & segera dikirim', 'sukses'); }, function (er) { UI.galat(er, $('[data-tes]', ctx.el)); }); },
        template: function () { Q('blast.template', {}).then(Hal.blast.kelolaTemplate, UI.galat); },
        eksporSemua: function (b) { UI.sibuk(b, Q('data.ekspor', { tabel: 'semua' }, { ttl: 0 }).then(function (d) { return Alat.xlsx('Ekspor WargaHuma ' + F.hariIni(), Object.keys(d).map(function (t) { return { nama: t, kolom: d[t].kolom, baris: d[t].baris }; })); })).then(function () { UI.toast('Ekspor selesai', 'sukses'); }, UI.galat); },
        backup: function (b) { UI.sibuk(b, T('data.backup', {})).then(function (r) { UI.toast('Backup dibuat: ' + r.nama, 'sukses'); }, UI.galat); },
        cache: function (b) { UI.sibuk(b, T('data.bersihkanCache', {})).then(function () { Data.hapusSemua(); UI.toast('Data akan dibaca ulang dari Sheets', 'sukses'); Router.muatUlang(); }, UI.galat); },
        pindai: function (b) {
          var sumber = $('[name=sumber]', ctx.el).value.trim(), out = $('[data-migrasi]', ctx.el);
          UI.sibuk(b, Q('migrasi.pindai', { sumber: sumber }, { ttl: 0 })).then(function (r) {
            out.innerHTML = '<p class="kecil">Spreadsheet: <b class="tebal">' + esc(r.sumber) + '</b></p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tab tujuan</th><th>Sheet lama</th><th class="kanan">Baris</th><th class="kanan">Tambah</th><th class="kanan">Perbarui</th><th>Kolom tak dikenali</th><th></th></tr></thead><tbody>' +
              Object.keys(r.tabel).map(function (t) { var x = r.tabel[t]; return '<tr><td><b class="tebal">' + esc(t) + '</b></td>' + (x.ditemukan ? '<td>' + esc(x.sheet) + '</td><td class="kanan">' + x.baris + '</td><td class="kanan">' + x.tambah + '</td><td class="kanan">' + x.perbarui + '</td><td class="kecil redup">' + esc(x.asing.join(', ') || '-') + '</td><td>' + (x.tambah + x.perbarui ? '<button class="btn kecil utama" data-aksi="impor" data-t="' + esc(t) + '">Impor</button>' : '<span class="chip lunas">sinkron</span>') + '</td>' : '<td colspan="6" class="redup kecil">tidak ditemukan</td>') + '</tr>'; }).join('') +
              '</tbody></table></div><p class="redup kecil">Urutan impor yang disarankan: Warga_KK → Anggota_Keluarga → Jenis_Iuran → Tagihan → Pembayaran → lainnya. Akun hasil migrasi wajib di-reset PIN-nya.</p>';
          }, UI.galat);
        },
        impor: function (b) { var sumber = $('[name=sumber]', ctx.el).value.trim(); UI.sibuk(b, T('migrasi.impor', { sumber: sumber, tabel: b.getAttribute('data-t') })).then(function (r) { var x = r.tabel[b.getAttribute('data-t')]; UI.toast(b.getAttribute('data-t') + ': ' + x.tambah + ' ditambah, ' + x.perbarui + ' diperbarui', 'sukses'); $('[data-aksi=pindai]', ctx.el).click(); }, UI.galat); }
      }, ctx.aksiTambahan || {}));
    });
  }
});
