/* app.js — boot aplikasi: layar masuk (No. WA + PIN 6 digit / akses darurat), wajib ganti PIN,
   halaman publik cek kwitansi, mode demo, PWA, tema. Boot memakai sesi tersimpan → 0 menunggu saat F5. */
'use strict';
var App = {
  pasang: null, pollingJalan: false,
  konfigOk: function () { return !!CFG.GAS_API_URL && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.GAS_API_URL); },
  mulai: function () {
    var t = ambilLokal('wh_tema'); if (t === 'gelap') document.documentElement.setAttribute('data-tema', 'gelap');
    if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && /Android/i.test(navigator.userAgent))) document.documentElement.classList.add('ringan');
    if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.pasang = e; });
    var r = Router.parse();
    if (r.id === 'kwitansi') return App.tampilVerifikasi(r.sub[0]);
    if (r.id === 'demo' || ambilSesiS('wh_demo')) return App.aktifkanDemo().then(function () { App.lanjut(); }, function (er) { App.tampilMasuk(er.message); });
    App.lanjut();
  },
  lanjut: function () {
    if (!Sesi.pulihkan()) return App.tampilMasuk();
    var lama = Sesi.bootTersimpan();
    if (lama) {                                                     // F5: gambar dari boot tersimpan, segarkan diam-diam
      Sesi.terapkanBoot(lama); Data.pulihkanSesi(); App.tampilApp();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(lama)) { Sesi.terapkanBoot(b); Shell.bangun(); Shell.aktifkan(Router.id); } }).catch(function () { });
      return;
    }
    $('#layarMasuk').hidden = false; $('#layarMasuk').innerHTML = '<div class="masuk-wrap"><div class="kosong">' + ik('loader-circle', 'xl') + '<span>Memuat WargaHuma…</span></div></div>';
    Sesi.muatBoot().then(App.tampilApp, function (er) { if (er.code !== 'AUTH_REQUIRED') App.tampilMasuk(er.message); });
  },
  tampilApp: function () {
    $('#layarMasuk').hidden = true; $('#layarVerif').hidden = true;
    if (Sesi.boot.me.wajibGanti) return App.tampilGantiPin();
    $('#app').hidden = false; Shell.bangun();
    var r = Router.parse();
    if (!r.id || ['masuk', 'darurat', 'demo'].indexOf(r.id) >= 0 || !Router.boleh(r.id)) location.replace('#/' + Sesi.boot.menu[0]);
    Router.tampilkan();
    var menu = Sesi.boot.menu.slice(0, 5); Data.prefetch(menu.reduce(function (a, m) { var d = Halaman[m]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
    if (!App.pollingJalan) { App.pollingJalan = true; Polling.mulai(); }
  },
  /* ---------- Layar masuk ---------- */
  tampilMasuk: function (pesan) {
    $('#app').hidden = true; $('#layarVerif').hidden = true; var el = $('#layarMasuk'); el.hidden = false;
    var info = ambilLokal('wh_info', true) || {}, darurat = Router.parse().id === 'darurat', demo = window.Demo && Demo.aktif;
    API.hangatkan('masuk');
    el.innerHTML = '<div class="masuk-wrap"><div class="masuk"><div class="kartu">' +
      '<div class="logo" style="padding:0"><span class="logo-ik">' + ik('house', 'b') + '</span><div><b>WargaHuma</b><small>' + esc(info.NAMA_PERUMAHAN || 'Manajemen Lingkungan') + '</small></div></div>' +
      '<h1>' + (darurat ? 'Akses Darurat' : 'Masuk ke WargaHuma') + '</h1><p class="redup" style="margin:0 0 26px">' + (darurat ? 'Untuk Admin saat pertama kali memasang aplikasi atau lupa PIN.' : 'Kelola lingkungan perumahan dengan mudah') + '</p>' +
      (pesan ? '<div class="pita putus">' + ik('circle-alert') + '<span>' + esc(pesan) + '</span></div>' : '') +
      (demo ? '<div class="pita demo">' + ik('sparkles') + '<span><b>Mode demo</b> — data contoh di browser ini, tidak tersambung ke server.</span></div>' : !App.konfigOk() ? '<div class="pita demo">' + ik('triangle-alert') + '<span><b>Konfigurasi belum lengkap.</b> Isi URL /exec di <code>js/config.js</code>, atau coba mode demo.</span></div>' : '') +
      '<form class="form" id="formMasuk" novalidate>' + (darurat
        ? UI.isian({ k: 'user', label: 'Nama pengguna', nilai: 'darurat', attr: ' autocomplete="username"' }) + UI.isian({ k: 'sandi', label: 'Kata sandi darurat', tipe: 'password', attr: ' autocomplete="current-password"' })
        : '<div class="isian" data-f="wa"><label for="inWA">Nomor WhatsApp</label><div class="wa-in"><span>+62</span><input id="inWA" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="812 3456 7890" value="' + esc((ambilLokal('wh_wa') || '').replace(/^62/, '')) + '"></div></div>' +
          '<div class="isian" data-f="pin"><label>PIN 6 digit</label><div class="pin" data-pin>' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<input type="password" inputmode="numeric" maxlength="1" aria-label="Digit PIN ' + (i + 1) + '" autocomplete="' + (i ? 'off' : 'one-time-code') + '">'; }).join('') + '</div></div>') +
      '<button class="btn utama blok" style="min-height:52px;margin-top:8px" id="tombolMasuk">Masuk ' + ik('arrow-right') + '</button></form>' +
      '<div style="text-align:center;margin-top:18px;display:grid;gap:10px">' + (darurat ? '<a href="#/masuk">Kembali ke masuk dengan No. WA</a>' : '<button class="tautan" data-lupa>Lupa PIN?</button>') +
      (demo ? '<button class="tautan" data-keluardemo>Keluar dari mode demo</button>' : '<button class="tautan" data-demo>' + ik('sparkles', 'k') + ' Coba mode demo</button>') + '</div>' +
      (demo ? '<div class="demo-akun"><div class="label-k" style="margin-top:14px">Akun demo (PIN 123456)</div>' + [['Admin (Pak Kaling)', '081200000001'], ['Bendahara', '081200000002'], ['Koordinator Blok A–B', '081200000003'], ['Warga (Budi Santoso)', '081300000101']].map(function (x) { return '<button class="btn kecil" data-akun="' + x[1] + '">' + ik('user', 'k') + esc(x[0]) + '</button>'; }).join('') + '</div>' : '') +
      '</div><div class="kartu ilustrasi-kartu">' + UI.ilustrasiRumah() + '<p class="redup" style="text-align:center;max-width:36ch">Data warga, iuran, kegiatan, dan pengumuman WA dalam satu tempat — langsung dari browser HP.</p></div></div></div>';
    var form = $('#formMasuk'), pins = $$('[data-pin] input', el);
    pins.forEach(function (p, i) {
      p.addEventListener('input', function () { p.value = p.value.replace(/\D/g, '').slice(-1); if (p.value && pins[i + 1]) pins[i + 1].focus(); if (pins.every(function (x) { return x.value; })) form.requestSubmit ? form.requestSubmit() : $('#tombolMasuk').click(); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !p.value && pins[i - 1]) { pins[i - 1].focus(); pins[i - 1].value = ''; } });
      p.addEventListener('paste', function (e) { var t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t.length > 1) { e.preventDefault(); pins.forEach(function (x, j) { x.value = t[j] || ''; }); (pins[t.length] || pins[5]).focus(); } });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var btn = $('#tombolMasuk');
      if (btn.classList.contains('sibuk')) return;
      var pr;
      if (darurat) { var d = UI.bacaForm(form); pr = Sesi.masukDarurat(d.user, d.sandi); }
      else {
        var wa = F.normWA($('#inWA').value), pin = pins.map(function (x) { return x.value; }).join('');
        if (!/^62\d{8,13}$/.test(wa)) { UI.galatForm(form, { wa: 'Isi No. WhatsApp yang benar' }); return; }
        if (pin.length !== 6) { UI.galatForm(form, { pin: 'Isi 6 digit PIN' }); pins[pin.length] && pins[pin.length].focus(); return; }
        simpanLokal('wh_wa', wa); pr = Sesi.masuk(wa, pin);
      }
      UI.sibuk(btn, pr).then(function () { location.hash = '#/'; App.tampilApp(); }, function (er) {
        UI.galatForm(form, darurat ? { sandi: er.message } : { pin: er.message }); pins.forEach(function (x) { x.value = ''; }); if (pins[0]) pins[0].focus();
      });
    });
    var lupa = $('[data-lupa]', el); if (lupa) lupa.addEventListener('click', function () {      // v1.1: permintaan reset → Admin lewat WA
      var waNow = F.normWA($('#inWA').value || '') || '';
      var m = UI.modal({ judul: 'Lupa PIN', kelas: 'sempit', isi: '<form class="form" novalidate><p style="margin-top:0">PIN hanya bisa direset oleh Admin (Kepala Lingkungan). Kirim permintaan di bawah; Admin menerima pemberitahuan lewat WhatsApp.</p>' +
        '<div class="isian" data-f="wa"><label for="inWALupa">Nomor WhatsApp akun Anda</label><div class="wa-in"><span>+62</span><input id="inWALupa" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="812 3456 7890" value="' + esc(waNow.replace(/^62/, '')) + '"></div></div></form>',
        kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="kirim">' + ik('send', 'k') + ' Kirim ke Admin</button>' });
      var f = $('form', m.el);
      f.addEventListener('submit', function (e) { e.preventDefault(); $('[data-aksi=kirim]', m.el).click(); });
      m.on('kirim', function (b) {
        var wa = F.normWA($('#inWALupa', m.el).value);
        if (!/^62\d{8,13}$/.test(wa)) { UI.galatForm(f, { wa: 'Isi No. WhatsApp yang benar' }); return; }
        UI.sibuk(b, API.panggil('auth.lupaPin', { wa: wa })).then(function (r) {
          var k = r.kontak || info.KONTAK_PENGURUS;
          $('.modal-b', m.el).innerHTML = '<div class="ai-baca ok" role="status"><span class="ai-ikon">' + ik('circle-check', 'xl') + '</span><h3>Permintaan terkirim</h3><p class="redup">' + esc(r.pesan) + '</p></div>';
          $('.modal-k', m.el).innerHTML = (k ? '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + esc(k) + '?text=' + encodeURIComponent('Halo Admin, saya lupa PIN WargaHuma. Mohon reset PIN untuk No. WA ' + wa + '. Terima kasih.') + '">' + ik('message-square-text', 'k') + ' Chat Admin</a>' : '') + '<button class="btn utama" data-aksi="__tutup">Selesai</button>';
        }, function (er) { UI.galat(er, f); });
      });
    });
    var bd = $('[data-demo]', el); if (bd) bd.addEventListener('click', function () { location.hash = '#/demo'; App.aktifkanDemo().then(function () { App.tampilMasuk(); }, UI.galat); });
    var kd = $('[data-keluardemo]', el); if (kd) kd.addEventListener('click', App.keluarDemo);
    $$('[data-akun]', el).forEach(function (b) { b.addEventListener('click', function () { $('#inWA').value = b.getAttribute('data-akun').replace(/^0/, ''); pins.forEach(function (x, j) { x.value = '123456'[j]; }); $('#tombolMasuk').click(); }); });
    if (!darurat && !demo && App.konfigOk()) API.panggil('auth.info', {}, { diam: true }).then(function (i) { simpanLokal('wh_info', i); var s = $('.logo small', el); if (s) s.textContent = i.NAMA_PERUMAHAN; info = i; }).catch(function () { });
    setTimeout(function () { var f = darurat ? $('[name=sandi]', el) : ($('#inWA').value ? pins[0] : $('#inWA')); if (f) f.focus(); }, 50);
  },
  /* ---------- Ganti PIN (wajib saat pertama masuk / sukarela) ---------- */
  formPin: function () {
    var kotak = function (n) { return '<div class="pin" data-pinbox="' + n + '">' + [0, 1, 2, 3, 4, 5].map(function () { return '<input type="password" inputmode="numeric" maxlength="1">'; }).join('') + '</div>'; };
    return '<form class="form" novalidate data-gantipin><div class="isian" data-f="lama"><label>PIN lama / PIN awal</label>' + kotak('lama') + '</div><div class="isian" data-f="baru"><label>PIN baru</label>' + kotak('baru') + '<small>6 digit angka, hindari 123456 atau angka kembar.</small></div><div class="isian" data-f="ulang"><label>Ulangi PIN baru</label>' + kotak('ulang') + '</div></form>';
  },
  pasangPinBox: function (root) {
    $$('[data-pinbox]', root).forEach(function (b) { var p = $$('input', b); p.forEach(function (x, i) { x.addEventListener('input', function () { x.value = x.value.replace(/\D/g, '').slice(-1); if (x.value && p[i + 1]) p[i + 1].focus(); else if (x.value && !p[i + 1]) { var nx = b.closest('.isian').nextElementSibling; var f = nx && $('input', nx); if (f) f.focus(); } }); x.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !x.value && p[i - 1]) p[i - 1].focus(); }); }); });
    return function (n) { return $$('[data-pinbox="' + n + '"] input', root).map(function (x) { return x.value; }).join(''); };
  },
  kirimPin: function (root, nilai, btn) {
    var lama = nilai('lama'), baru = nilai('baru'), ulang = nilai('ulang'), f = $('[data-gantipin]', root);
    if (lama.length !== 6) { UI.galatForm(f, { lama: 'Isi 6 digit' }); return Promise.reject(); }
    if (baru.length !== 6) { UI.galatForm(f, { baru: 'Isi 6 digit' }); return Promise.reject(); }
    if (baru !== ulang) { UI.galatForm(f, { ulang: 'PIN baru tidak sama' }); return Promise.reject(); }
    return UI.sibuk(btn, T('auth.gantiPin', { lama: lama, baru: baru })).then(function (r) { Sesi.simpan(r.token, r.me); return Sesi.muatBoot(); }, function (er) { UI.galat(er, f); throw er; });
  },
  tampilGantiPin: function () {
    $('#app').hidden = true; var el = $('#layarMasuk'); el.hidden = false;
    el.innerHTML = '<div class="masuk-wrap"><div class="kartu" style="width:min(520px,100%);padding:36px"><div class="logo" style="padding:0"><span class="logo-ik">' + ik('key-round', 'b') + '</span><div><b>Ganti PIN</b><small>Langkah wajib saat pertama masuk</small></div></div>' +
      '<p class="redup">Halo ' + esc(Sesi.boot.me.nama) + ', demi keamanan ganti PIN awal dari pengurus dengan PIN pilihan Anda sendiri.</p>' + App.formPin() +
      '<div class="baris" style="margin-top:18px"><button class="btn" data-keluar>Keluar</button><button class="btn utama isi-kanan" data-simpan>' + ik('check') + ' Simpan PIN baru</button></div></div></div>';
    var nilai = App.pasangPinBox(el);
    $('[data-keluar]', el).addEventListener('click', Sesi.keluar.bind(Sesi));
    $('[data-simpan]', el).addEventListener('click', function (e) { App.kirimPin(el, nilai, e.currentTarget).then(function () { UI.toast('PIN berhasil diganti', 'sukses'); App.tampilApp(); }, function () { }); });
    setTimeout(function () { var f = $('[data-pinbox] input', el); if (f) f.focus(); }, 50);
  },
  modalGantiPin: function () {
    var m = UI.modal({ judul: 'Ganti PIN', kelas: 'sempit', isi: App.formPin(), kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="ok">Simpan PIN baru</button>' });
    var nilai = App.pasangPinBox(m.el);
    m.on('ok', function (b) { App.kirimPin(m.el, nilai, b).then(function () { m.tutup(true); UI.toast('PIN berhasil diganti. Perangkat lain otomatis keluar.', 'sukses'); }, function () { }); });
  },
  /* ---------- Halaman publik: cek keaslian kwitansi (QR) ---------- */
  tampilVerifikasi: function (kode) {
    $('#app').hidden = true; $('#layarMasuk').hidden = true; var el = $('#layarVerif'); el.hidden = false;
    el.innerHTML = '<div class="verif"><div class="kartu"><div class="kosong">' + ik('loader-circle', 'xl') + '<span>Memeriksa kwitansi…</span></div></div></div>';
    var jalan = function () {
      return API.panggil('kwitansi.cek', { kode: decodeURIComponent(kode || '') }).then(function (k) {
        el.innerHTML = '<div class="verif"><div class="logo" style="justify-content:center"><span class="logo-ik">' + ik('house', 'b') + '</span><div><b>WargaHuma</b><small>Cek keaslian kwitansi</small></div></div><div class="kartu">' +
          (k.valid ? '<div class="cap valid">' + ik('badge-check', 'xl') + '<div><b style="font-size:18px">Kwitansi ASLI</b><br>Tercatat di sistem bendahara ' + esc(k.perumahan) + '.</div></div>' +
            '<div class="daftar" style="margin-top:14px"><div class="item"><span class="isi redup">No. kwitansi</span><b class="tebal">' + esc(k.no) + '</b></div><div class="item"><span class="isi redup">Tanggal</span><b class="tebal">' + esc(F.tglPanjang(k.tanggal)) + '</b></div>' +
            '<div class="item"><span class="isi redup">Diterima dari</span><b class="tebal">' + esc(k.nama) + ' (' + esc(k.rumah) + ')</b></div>' + k.items.map(function (i) { return '<div class="item"><span class="isi">' + esc(i.nama + ' · ' + F.bulan(i.bulan)) + '</span><span class="angka">' + F.rp(i.jumlah) + '</span></div>'; }).join('') +
            '<div class="item"><span class="isi tebal">Total</span><b class="tebal angka" style="font-size:18px">' + F.rp(k.total) + '</b></div></div><p class="redup kecil">Nama disamarkan untuk menjaga privasi. Diverifikasi oleh ' + esc(k.diverifikasi || 'Bendahara') + '.</p><button class="btn utama blok" data-pdf>' + ik('file-down') + ' Unduh kwitansi (PDF)</button>'
            : '<div class="cap tidak">' + ik('circle-x', 'xl') + '<div><b style="font-size:18px">Kwitansi TIDAK dikenali</b><br>' + esc(k.pesan) + '</div></div>') +
          '</div><p style="text-align:center"><a href="#/masuk">Masuk ke WargaHuma</a></p></div>';
        var b = $('[data-pdf]', el); if (b) b.addEventListener('click', function () { UI.sibuk(b, Alat.pdfKwitansi(k)); });
      }, function (er) { el.innerHTML = '<div class="verif"><div class="kartu">' + UI.kosong(er.message, 'wifi-off') + '</div></div>'; });
    };
    if (window.Demo && Demo.aktif || App.konfigOk() || !ambilSesiS('wh_demo')) jalan(); else App.aktifkanDemo().then(jalan);
  },
  /* ---------- Mode demo: logika yang sama dengan server, data contoh di browser ---------- */
  aktifkanDemo: function () {
    return Alat.muatSkrip('js/demo-logika.js').then(function () { return Alat.muatSkrip('js/demo.js'); }).then(function () { Demo.mulai(); simpanSesiS('wh_demo', 1); Sesi.pulihkan(); });
  },
  keluarDemo: function () { try { sessionStorage.removeItem('wh_demo'); } catch (e) { } Sesi.hapus(); location.hash = '#/masuk'; location.reload(); },
  tema: function (gelap) { if (gelap) document.documentElement.setAttribute('data-tema', 'gelap'); else document.documentElement.removeAttribute('data-tema'); simpanLokal('wh_tema', gelap ? 'gelap' : 'terang'); var m = $('meta[name=theme-color]'); if (m) m.content = gelap ? '#0E1F1E' : '#1E8C8A'; },
  pasangPWA: function () { if (!App.pasang) { UI.toast('Buka menu browser lalu pilih "Tambahkan ke layar utama".'); return; } App.pasang.prompt(); App.pasang.userChoice.then(function () { App.pasang = null; }); }
};
document.addEventListener('DOMContentLoaded', App.mulai);
