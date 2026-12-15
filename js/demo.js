/* =====================================================================
 * demo.js — mode demo: menjalankan LOGIKA YANG SAMA dengan server
 * (js/demo-logika.js = salinan Aturan.gs + Logika_*.gs) di browser,
 * dengan basis data memori + data contoh. Hanya dimuat bila mode demo aktif.
 * Data demo tersimpan di localStorage browser ini (tidak ada data asli).
 * ===================================================================== */
'use strict';
var Demo = (function () {
  /* ---------- SHA-256 & HMAC sinkron (untuk token, PIN, QR) ---------- */
  var K = [], H0 = [];
  (function () { var n = 2, c = 0; var prima = function (x) { for (var i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; };
    while (c < 64) { if (prima(n)) { if (c < 8) H0.push((Math.sqrt(n) % 1) * 4294967296 >>> 0); K.push((Math.cbrt(n) % 1) * 4294967296 >>> 0); c++; } n++; } })();
  var ror = function (x, n) { return (x >>> n) | (x << (32 - n)); };
  function sha256(b) {
    var l = b.length, p = new Uint8Array(((l + 9 + 63) >> 6) << 6); p.set(b); p[l] = 0x80;
    var dv = new DataView(p.buffer); dv.setUint32(p.length - 4, (l * 8) >>> 0); dv.setUint32(p.length - 8, Math.floor(l / 536870912));
    var H = H0.slice(), W = new Uint32Array(64);
    for (var i = 0; i < p.length; i += 64) {
      for (var t = 0; t < 16; t++) W[t] = dv.getUint32(i + t * 4);
      for (t = 16; t < 64; t++) { var s0 = ror(W[t - 15], 7) ^ ror(W[t - 15], 18) ^ (W[t - 15] >>> 3), s1 = ror(W[t - 2], 17) ^ ror(W[t - 2], 19) ^ (W[t - 2] >>> 10); W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0; }
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var t1 = (h + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + W[t]) | 0, t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H = [H[0] + a | 0, H[1] + bb | 0, H[2] + c | 0, H[3] + d | 0, H[4] + e | 0, H[5] + f | 0, H[6] + g | 0, H[7] + h | 0];
    }
    var out = new Uint8Array(32); H.forEach(function (x, j) { out[j * 4] = x >>> 24; out[j * 4 + 1] = x >>> 16 & 255; out[j * 4 + 2] = x >>> 8 & 255; out[j * 4 + 3] = x & 255; }); return out;
  }
  var enc = function (s) { return new TextEncoder().encode(String(s)); };
  function hmac(pesan, kunci) {
    var k = enc(kunci); if (k.length > 64) k = sha256(k);
    var ip = new Uint8Array(64), op = new Uint8Array(64); for (var i = 0; i < 64; i++) { ip[i] = (k[i] || 0) ^ 0x36; op[i] = (k[i] || 0) ^ 0x5c; }
    var m = enc(pesan), a = new Uint8Array(64 + m.length); a.set(ip); a.set(m, 64);
    var ih = sha256(a), b = new Uint8Array(96); b.set(op); b.set(ih, 64); return sha256(b);
  }
  var b64 = function (u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
  var b64url = function (u8) { return b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var acak = function (n, huruf) { huruf = huruf || 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += huruf[a[i] % huruf.length]; return s; };

  /* ---------- Basis data memori (disimpan ke localStorage) ---------- */
  var KUNCI = 'whd_db', db = null, berkas = {}, idx = {}, nq = 0;
  var simpan = debounce(function () { try { localStorage.setItem(KUNCI, JSON.stringify(db)); } catch (e) { } }, 400);
  var tabel = function (t) { return db.tabel[t] || (db.tabel[t] = []); };
  var indeks = function (t) { if (!idx[t]) { var key = CC.SKEMA[t].key, m = {}; tabel(t).forEach(function (r, i) { m[r[key]] = i; }); idx[t] = m; } return idx[t]; };
  var DBX = {
    all: function (t) { return tabel(t).slice(); },
    get: function (t, id) { var i = indeks(t)[id]; return i === undefined ? null : tabel(t)[i]; },
    insert: function (t, rows) { rows.forEach(function (r) { tabel(t).push(r); }); idx[t] = null; },
    update: function (t, id, patch) { var r = DBX.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t + '.'); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); },
    remove: function (t, id) { var i = indeks(t)[id]; if (i !== undefined) { tabel(t).splice(i, 1); idx[t] = null; } },
    tambah: function (t, rows) { var a = tabel(t); rows.forEach(function (r) { a.push(r); }); if (a.length > 3000) a.splice(0, a.length - 3000); }
  };
  var gambarContoh = function (teks) { return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="100%" height="100%" fill="#dff2ee"/><text x="50%" y="50%" font-family="sans-serif" font-size="22" fill="#1E8C8A" text-anchor="middle">' + teks + '</text></svg>'))); };
  var gambarKosong = gambarContoh('Foto contoh (mode demo)');
  var prosesAntre = function (maks, blast) {
    var now = CC.env.now(), w = CC.waktu(now), n = 0, s = CC.setelan(), per = {};
    DBX.all('Antrean_Blast').forEach(function (r) {
      if (n >= maks || r.Status !== 'Antre' || (r.Waktu_Kirim && r.Waktu_Kirim > w) || (blast ? r.Jenis !== 'Blast' : r.Jenis === 'Blast')) return;
      var ok = r.Kanal === 'EMAIL' || /^62\d{8,13}$/.test(r.No_WA) && !/000$/.test(r.No_WA), patch = { Status: ok ? 'Terkirim' : 'Gagal', Percobaan: 1, Dikirim_Pada: w, Respon: ok ? 'OK (simulasi demo)' : 'target invalid (simulasi)' };
      if (r.Jenis === 'PIN') patch.Isi = '[PIN disamarkan setelah diproses]';
      DBX.update('Antrean_Blast', r.ID_Antre, patch); n++;
      if (r.ID_Blast) { var p = per[r.ID_Blast] || (per[r.ID_Blast] = { t: 0, g: 0 }); if (ok) p.t++; else p.g++; }
    });
    Object.keys(per).forEach(function (id) {
      var b = DBX.get('Riwayat_Blast', id); if (!b) return;
      var sisa = DBX.all('Antrean_Blast').some(function (r) { return r.ID_Blast === id && r.Status === 'Antre'; });
      DBX.update('Riwayat_Blast', id, { Terkirim: CC.num(b.Terkirim) + per[id].t, Gagal: CC.num(b.Gagal) + per[id].g, Status: sisa ? 'Berjalan' : 'Selesai' });
    });
    if (n) { db.props['WA_HARI_' + CC.tgl(now).replace(/-/g, '')] = String(CC.num(db.props['WA_HARI_' + CC.tgl(now).replace(/-/g, '')]) + n); simpan(); }
    return n;
  };
  var env = {
    db: DBX,
    now: function () { return new Date(); },
    uuid: function () { return crypto.randomUUID ? crypto.randomUUID() : acak(8) + '-' + acak(4) + '-' + acak(12); },
    b64url: function (s) { return b64url(enc(s)); },
    unb64url: function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); },
    hmac: function (teks, nama) { if (!db.props[nama]) { db.props[nama] = acak(48); simpan(); } return b64url(hmac(teks, db.props[nama])); },
    hashPin: function (pin, salt) { return b64(hmac(pin + '|' + salt, db.props.PIN_PEPPER)); },
    hashSandi: function (s, salt) { return b64(hmac(s + salt, salt)); },
    angkaAcak: function (n) { return acak(n, '0123456789'); },
    prop: function (k, def) { var v = db.props[k]; return v === undefined || v === '' ? (def === undefined ? '' : def) : v; },
    setProp: function (k, v) { db.props[k] = String(v); },
    delProp: function (k) { delete db.props[k]; },
    lock: function (fn) { var cad = JSON.stringify(db.tabel), pc = JSON.stringify(db.props); try { var r = fn(); simpan(); return r; } catch (e) { db.tabel = JSON.parse(cad); db.props = JSON.parse(pc); idx = {}; throw e; } },
    simpanBerkas: function (dataUrl, jenis, nama) { if (!/^data:/.test(dataUrl || '')) throw CC.galat('VALIDATION', 'Berkas tidak terbaca.'); var id = 'demo-' + acak(10); berkas[id] = dataUrl; return { id: id, url: 'demo://' + id, nama: nama, folderUrl: '' }; },
    bacaBerkas: function (v) { var id = String(v || '').replace('demo://', ''); return berkas[id] || (/^bukti-/.test(id) ? gambarContoh('Foto contoh bukti transfer · ' + id.slice(6)) : gambarKosong); },
    hapusBerkas: function (v) { delete berkas[String(v || '').replace('demo://', '')]; },
    urlThumb: function (id) { return berkas[id] || gambarKosong; },
    antreAda: function (segera) { if (segera) nq++; },
    kuras: function (n) { return prosesAntre(n || 5, false); },
    infoSistem: function () { return { spreadsheet: '#/pengaturan?tab=data', folder: '', pemicu: ['pemicuAntrean (simulasi)', 'pemicuHarian (simulasi)'], waHariIni: CC.num(db.props['WA_HARI_' + CC.tgl(new Date()).replace(/-/g, '')]), kuotaEmail: 100, zonaWaktu: Intl.DateTimeFormat().resolvedOptions().timeZone, versi: CC.APP_VERSION + ' (demo)' }; },
    backup: function () { return { nama: 'Backup demo ' + CC.waktu(new Date()), url: '#' }; },
    bersihkanCache: function () { },
    migrasi: function () { throw CC.galat('VALIDATION', 'Migrasi spreadsheet hanya tersedia saat tersambung ke server Google Apps Script.'); },
    /* v1.1: mode demo TIDAK memanggil penyedia AI. Pembacaan bukti disimulasikan dari data pembayaran dan ditandai "Simulasi demo". */
    aiSiap: function () { return aiDemo().some(function (p) { return p.aktif && p.punyaKunci; }); },
    ai: function (prompt, opsi) {
      var x = (opsi && opsi.simulasi) || {}, rek = String(x.rekening || '').match(/\d[\d\s.-]{4,}\d/), d = new Date();
      return { data: { jenis: 'bukti_transfer', status: 'berhasil', nominal: x.nominal || 0, tanggal: x.tanggal || CC.tgl(d), jam: CC.dua(d.getHours()) + ':' + CC.dua(d.getMinutes()), bank_pengirim: 'BRI',
        nama_pengirim: '', bank_tujuan: 'BCA', rekening_tujuan: rek ? rek[0].replace(/\D/g, '') : '', nama_penerima: 'Kas Huma Langu Estate', no_referensi: 'DEMO' + acak(10, '0123456789'), keyakinan: 0.93, catatan: '' },
        penyedia: 'Simulasi demo', model: 'tanpa AI', ms: 1200 };
    }
  };

  /* ---------- v1.1: Penyedia AI di mode demo (kunci yang ditempel TIDAK disimpan) ---------- */
  function aiDemo() {
    if (!db.props.AI_DEMO) db.props.AI_DEMO = JSON.stringify(CC.AI_URUTAN_PRESET.map(function (k, i) { var p = CC.AI_PRESET[k];
      return { id: 'AI-00' + (i + 1), penyedia: p.penyedia, model: p.model[0].id, urutan: i + 1, aktif: true, jenis: p.jenis, endpoint: p.endpoint, preset: k, batas: p.batas, punyaKunci: i === 0, kunci: i === 0 ? 'demo••••••••kunci' : '' }; }));
    return JSON.parse(db.props.AI_DEMO);
  }
  function aiDemoSimpan(l) { db.props.AI_DEMO = JSON.stringify(l); simpan(); }
  (function () {
    var r = function (nama, fn, tulis) { CC.aksi(nama, ['Admin'], function (ctx, p) { var x = fn(p || {}); return { data: x.data === undefined ? null : x.data, pesan: x.pesan || '' }; }, { tulis: !!tulis }); };
    var cari = function (l, id) { var x = l.filter(function (p) { return p.id === id; })[0]; if (!x) throw CC.galat('VALIDATION', 'Penyedia tidak ditemukan.'); return x; };
    r('ai.list', function () { return { data: aiDemo().map(function (p) { return Object.assign({ hariIni: 0, berhasil: 0, gagal: 0, rataMs: 0, errTerakhir: '', dingin: false, kunciUrl: (CC.AI_PRESET[p.preset] || {}).kunciUrl || '' }, p); }) }; });
    r('ai.katalog', function () { return { data: { kebutuhan: 'gambar', urutan: CC.AI_URUTAN_PRESET, preset: CC.AI_PRESET } }; });
    r('ai.model', function (p) { var x = cari(aiDemo(), p.id); return { data: { id: x.id, penyedia: x.penyedia, model: x.model, kebutuhan: 'gambar', rekomendasi: (CC.AI_PRESET[x.preset] || { model: [] }).model, langsung: null, diambil: '', galat: (p.muat || p.segar) ? 'Mode demo: daftar lengkap model hanya dimuat saat tersambung ke server' : '' } }; });
    r('ai.uji', function (p) { var x = cari(aiDemo(), p.id); if (!x.punyaKunci) throw CC.galat('VALIDATION', 'Kunci API belum diisi.'); return { data: { ms: 640, model: x.model }, pesan: x.penyedia + ' · ' + x.model + ' tersambung (simulasi mode demo).' }; });
    r('ai.kunci', function (p) { var l = aiDemo(), x = cari(l, p.id), hapus = p.nilai === '__HAPUS__'; if (!hapus && (!p.nilai || /\s/.test(p.nilai))) throw CC.galat('VALIDATION', 'Format kunci API tidak valid (tanpa spasi).');
      x.punyaKunci = !hapus; x.kunci = hapus ? '' : 'demo••••••••kunci'; aiDemoSimpan(l); return { data: { id: x.id, ada: x.punyaKunci, samar: x.kunci }, pesan: hapus ? 'Kunci dihapus.' : 'Mode demo: kunci tidak disimpan, hanya ditandai terisi.' }; }, true);
    r('ai.simpan', function (p) { var l = aiDemo();
      if (p.urutanIds) { l.sort(function (a, b) { return p.urutanIds.indexOf(a.id) - p.urutanIds.indexOf(b.id); }); l.forEach(function (x, i) { x.urutan = i + 1; }); aiDemoSimpan(l); return { pesan: 'Urutan prioritas disimpan.' }; }
      if (p.id && p.hanyaModel) { var x = cari(l, p.id); x.model = CC.str(p.model); aiDemoSimpan(l); return { data: { id: x.id, model: x.model }, pesan: x.penyedia + ' sekarang memakai ' + x.model + '.' }; }
      var pre = CC.AI_PRESET[p.preset] || {}, rec = { penyedia: CC.str(p.penyedia) || pre.penyedia, model: CC.str(p.model), aktif: p.aktif !== false, jenis: p.jenis === 'gemini' ? 'gemini' : 'openai', endpoint: CC.str(p.endpoint), preset: CC.AI_PRESET[p.preset] ? p.preset : 'lain', batas: CC.str(p.batas) };
      if (!rec.penyedia || !rec.model) throw CC.galat('VALIDATION', 'Nama penyedia dan model wajib diisi.');
      if (p.id) { Object.assign(cari(l, p.id), rec); aiDemoSimpan(l); return { data: { id: p.id }, pesan: 'Penyedia AI diperbarui.' }; }
      rec.id = 'AI-' + CC.dua(l.length + 1).padStart(3, '0'); rec.urutan = l.length + 1; rec.punyaKunci = false; rec.kunci = ''; l.push(rec); aiDemoSimpan(l); return { data: { id: rec.id }, pesan: 'Penyedia AI ditambahkan.' }; }, true);
    r('ai.hapus', function (p) { var l = aiDemo().filter(function (x) { return x.id !== p.id; }); aiDemoSimpan(l); return { pesan: 'Penyedia dihapus.' }; }, true);
  })();

  /* ---------- Data contoh ---------- */
  var NAMA = ['Budi Santoso', 'Agus Wijaya', 'Siti Rahayu', 'Hendra Pratama', 'Dewi Lestari', 'Ahmad Fauzi', 'Ratna Sari', 'Dimas Saputra', 'Rina Marlina', 'Yohanes Bria', 'Maria Ngongo', 'Fransiskus Kaha', 'Nur Aisyah', 'Rudi Hartono', 'Wayan Sudarma',
    'Komang Ayu', 'Andi Mappa', 'Sri Wahyuni', 'Eko Prasetyo', 'Lestari Ningsih', 'Yusuf Habibi', 'Bambang Suseno', 'Indah Permata', 'Stefanus Lado', 'Ketut Arsana', 'Fitri Handayani', 'Joko Susilo', 'Melati Kurnia', 'Hasan Basri', 'Theresia Dua',
    'Arif Rahman', 'Novi Anggraini', 'Gede Wirawan', 'Lukas Bere', 'Yanti Susanti', 'Darmawan Putra', 'Fajar Nugroho', 'Kristina Lewa', 'Imam Syafii', 'Putu Eka', 'Rizky Maulana', 'Yohana Rambu', 'Taufik Hidayat', 'Ani Suryani', 'Benediktus Ola',
    'Wulan Sari', 'Samuel Tefa', 'Diana Puspita', 'Robert Lay', 'Citra Ayuningtyas'];
  var ANAK = ['Dimas', 'Rafi', 'Nadia', 'Kevin', 'Aurel', 'Bima', 'Cinta', 'Gilang', 'Sasa', 'Yoga', 'Laras', 'Tegar'];
  function seed() {
    var r = 7, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; }, now = new Date(), dua = CC.dua;
    db = { versi: 1, tabel: {}, props: { SESSION_SECRET: acak(48), QR_SECRET: acak(48), PIN_PEPPER: acak(48), EMERGENCY_USER: 'darurat', EMERGENCY_SALT: 'demo-salt' } };
    db.props.EMERGENCY_PASS_HASH = env.hashSandi('demo-darurat-123', 'demo-salt');
    CC.env = env;
    var app = location.href.split('#')[0].replace(/index\.html$/, '').replace(/\/$/, '');
    var set = Object.assign({}, CC.SETELAN_BAWAAN, { NAMA_PERUMAHAN: 'Huma Langu Estate', ALAMAT: 'Jl. Huma Langu Raya No. 1, Kota Contoh', NAMA_KALING: 'Hendra Wijaya', NAMA_BENDAHARA: 'Siti Rahmawati',
      REKENING: 'BCA 1234567890 a.n. Kas Huma Langu Estate\nBRI 0123-01-000456-50-7 a.n. Kas Huma Langu Estate', KONTAK_PENGURUS: '6281200000001', APP_URL: /^https:/.test(app) ? app : '', SALDO_AWAL: '8500000' });
    DBX.insert('Pengaturan', Object.keys(set).map(function (k) { return { Kunci: k, Nilai: set[k] }; }));
    DBX.insert('Jenis_Iuran', CC.JENIS_BAWAAN.map(function (x) { return Object.assign({}, x); }));
    DBX.insert('Template_Pesan', CC.TEMPLATE_BAWAAN.map(function (x) { return Object.assign({}, x); }));
    var blok = ['A', 'B', 'C', 'D', 'E'], kk = [], ang = [], hub = ['Istri', 'Anak', 'Anak', 'Orang Tua'];
    NAMA.forEach(function (n, i) {
      var b = blok[Math.floor(i / 10)], no = String(i === 0 ? 12 : (i % 10) * 2 + 1 + Math.floor(rnd() * 2)), id = 'KK-' + ('000' + (i + 1)).slice(-4), kontrak = rnd() < .28;
      var row = { ID_KK: id, Nama_Kepala: n, Blok: b, No_Rumah: no, No_WA: i === 0 ? '6281300000101' : '628130000' + ('0' + (100 + i)).slice(-4).replace(/^0/, '1'), Email: '', Status_Huni: kontrak ? 'Kontrak' : 'Tetap', Status_Rumah: kontrak ? 'Sewa' : (rnd() < .1 ? 'Sewa' : 'Milik'),
        Jumlah_Jiwa: 1, NIK: '', No_KK: '', Link_Dokumen: '', Terima_Info: 'Ya', Aktif: i === 47 ? 'Tidak' : 'Ya', Catatan: '', Tgl_Update: CC.waktu(now) };
      if (i === 9) row.No_WA = '6281300000000';
      var nA = i === 0 ? 3 : Math.floor(rnd() * 4);
      for (var j = 0; j < nA; j++) ang.push({ ID_Anggota: 'AG-' + ('0000' + (ang.length + 1)).slice(-5), ID_KK: id, Nama: j === 0 ? (i === 0 ? 'Ratna Wulandari' : 'Pasangan ' + n.split(' ')[1]) : (j === 3 ? 'Mbah ' + n.split(' ')[1] : ANAK[Math.floor(rnd() * ANAK.length)] + ' ' + n.split(' ')[1]),
        Hubungan: hub[j], Tgl_Lahir: (j === 0 ? 1985 + Math.floor(rnd() * 8) : j === 3 ? 1953 : 2008 + Math.floor(rnd() * 12)) + '-' + dua(1 + Math.floor(rnd() * 12)) + '-' + dua(1 + Math.floor(rnd() * 27)), Jenis_Kelamin: j === 0 ? 'P' : rnd() < .5 ? 'L' : 'P', Pekerjaan: j === 1 || j === 2 ? 'Pelajar' : '', NIK: '' });
      row.Jumlah_Jiwa = nA + 1; kk.push(row);
    });
    DBX.insert('Warga_KK', kk); DBX.insert('Anggota_Keluarga', ang);
    var salt = 'demo';
    DBX.insert('Pengguna', [['US-001', 'Hendra Wijaya', '6281200000001', 'Admin', '', ''], ['US-002', 'Siti Rahmawati', '6281200000002', 'Bendahara', '', ''], ['US-003', 'Agus Pratama', '6281200000003', 'Koordinator', 'A,B', ''], ['US-004', 'Budi Santoso', '6281300000101', 'Warga', '', 'KK-0001']]
      .map(function (u) { return { ID_Pengguna: u[0], Nama: u[1], No_WA: u[2], Email: '', Peran: u[3], Blok_Tanggung_Jawab: u[4], ID_KK: u[5], Hash_PIN: env.hashPin('123456', salt), Salt: salt, Aktif: 'Ya', Wajib_Ganti_PIN: 'Tidak', Gagal_Login: 0, Kunci_Sampai: '', Login_Terakhir: '', Tgl_Dibuat: CC.waktu(now) }; }));
    /* tagihan & pembayaran 6 bulan terakhir */
    var tg = [], by = [], noKw = 0, bulanIni = CC.bulan(now);
    for (var m = -5; m <= 0; m++) {
      var bl = CC.geserBulan(bulanIni, m);
      kk.forEach(function (k, i) {
        if (k.Aktif !== 'Ya') return;
        var peluang = m === 0 ? .62 : m === -1 ? .86 : .95, status = rnd() < peluang ? 'Lunas' : (m === 0 && rnd() < .3 ? 'Menunggu Verifikasi' : 'Belum');
        if (i === 0 && m === 0) status = 'Belum';
        var ids = [];
        CC.JENIS_BAWAAN.forEach(function (j) {
          var id = 'TG-' + ('00000' + (tg.length + 1)).slice(-6); ids.push(id);
          tg.push({ ID_Tagihan: id, ID_KK: k.ID_KK, ID_Jenis: j.ID_Jenis, Bulan: bl, Nama_Tagihan: j.Nama, Nominal: j.Nominal, Potongan: i === 21 ? j.Nominal / 2 : 0, Status: status, Jatuh_Tempo: CC.jatuhTempo(bl, 10), Tgl_Terbit: bl + '-01', Tgl_Lunas: '', ID_Bayar: '', Catatan: i === 21 ? 'Lansia' : '' });
        });
        if (status === 'Belum') return;
        var tgl = bl + '-' + dua(Math.min(28, 2 + Math.floor(rnd() * 9))), idb = 'BY-' + ('00000' + (by.length + 1)).slice(-6), total = 200000 - (i === 21 ? 100000 : 0), lunas = status === 'Lunas';
        var no = lunas ? 'KW-' + bl.slice(0, 4) + '-' + ('0000' + (++noKw)).slice(-5) : '';
        by.push({ ID_Bayar: idb, ID_KK: k.ID_KK, Daftar_ID_Tagihan: ids.join(','), Total: total, Metode: rnd() < .55 ? 'Transfer' : 'Tunai', Link_Bukti: '', Status: lunas ? 'Terverifikasi' : 'Menunggu', Dicatat_Oleh: lunas ? 'Siti Rahmawati' : k.Nama_Kepala,
          Diverifikasi_Oleh: lunas ? 'Siti Rahmawati' : '', Tanggal: tgl + ' 0' + (7 + Math.floor(rnd() * 3)) + ':1' + Math.floor(rnd() * 6) + ':00', Tgl_Verifikasi: lunas ? tgl + ' 19:30:00' : '', No_Kwitansi: no, Kode_QR: '', Alasan_Tolak: '', Catatan: '' });
        tg.slice(-2).forEach(function (t) { t.ID_Bayar = idb; if (lunas) t.Tgl_Lunas = tgl; });
      });
    }
    DBX.insert('Tagihan', tg); DBX.insert('Pembayaran', by);
    by.forEach(function (b) { if (b.No_Kwitansi) b.Kode_QR = CC.kodeQR(b.No_Kwitansi); });
    by.filter(function (b) { return b.Status === 'Menunggu'; }).forEach(function (b) { b.Link_Bukti = 'demo://bukti-' + b.ID_Bayar; b.Metode = 'Transfer'; });
    berkas.bukti = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="420" height="640"><rect width="100%" height="100%" fill="#fff"/><rect y="0" width="100%" height="90" fill="#0F6E6C"/><text x="24" y="55" font-family="sans-serif" font-size="26" fill="#fff">m-Transfer BERHASIL</text><text x="24" y="150" font-family="sans-serif" font-size="18" fill="#333">Ke: Kas Huma Langu Estate</text><text x="24" y="190" font-family="sans-serif" font-size="18" fill="#333">Rek: 1234567890</text><text x="24" y="260" font-family="sans-serif" font-size="34" fill="#0F6E6C">Rp 200.000</text><text x="24" y="320" font-family="sans-serif" font-size="16" fill="#777">(contoh bukti transfer mode demo)</text></svg>');
    /* kas keluar */
    var ks = [], kat = ['Kebersihan', 'Keamanan', 'Sosial', 'Fasilitas', 'Kegiatan'], kep = { Kebersihan: 'Angkut sampah & pembersihan selokan', Keamanan: 'Honor petugas ronda & senter', Sosial: 'Santunan warga sakit', Fasilitas: 'Perbaikan lampu jalan & portal', Kegiatan: 'Konsumsi kerja bakti' };
    for (m = -11; m <= 0; m++) { var b2 = CC.geserBulan(bulanIni, m); [0, 1, 2].forEach(function (x) { if (m === 0 && x === 2) return; var c = kat[(x + m + 12) % 5]; ks.push({ ID: 'KS-' + ('000' + (ks.length + 1)).slice(-4), Tanggal: b2 + '-' + dua(4 + x * 8), Kategori: c, Keperluan: kep[c], Nominal: Math.round((250 + rnd() * 1500) / 10) * 10000, Link_Nota: '', Dicatat_Oleh: 'Siti Rahmawati', Tgl_Catat: b2 + '-' + dua(4 + x * 8) + ' 10:00:00' }); }); }
    var rekap = [];
    for (m = -11; m <= -6; m++) { var b3 = CC.geserBulan(bulanIni, m); rekap.push({ ID_Bayar: 'BY-' + ('00000' + (by.length + 1)).slice(-6), ID_KK: 'KK-0002', Daftar_ID_Tagihan: '', Total: 8000000 + Math.round(rnd() * 15) * 100000, Metode: 'Tunai', Link_Bukti: '', Status: 'Terverifikasi', Dicatat_Oleh: 'Rekap kas lama', Diverifikasi_Oleh: 'Siti Rahmawati', Tanggal: b3 + '-28 20:00:00', Tgl_Verifikasi: b3 + '-28 20:00:00', No_Kwitansi: '', Kode_QR: '', Alasan_Tolak: '', Catatan: 'Rekap iuran bulan ' + CC.namaBulan(b3) }); }
    rekap.forEach(function (x, i) { x.ID_Bayar = 'BY-' + ('00000' + (by.length + i + 1)).slice(-6); });
    DBX.insert('Pembayaran', rekap); DBX.insert('Kas_Keluar', ks);
    /* kegiatan */
    var tglPlus = function (n) { var d = new Date(now); d.setDate(d.getDate() + n); return CC.tgl(d); };
    var kg = [['Kerja Bakti Pembersihan Saluran Air', 'Kerja Bakti', -9, '07:00', '10:00', 'Sepanjang Jalan Utama Blok A–C', 'A,B,C', 'Selesai'], ['Rapat Evaluasi Kas & Keamanan', 'Rapat', -23, '19:30', '21:00', 'Balai Warga Blok B', '', 'Selesai'],
      ['Posyandu Balita & Lansia', 'Sosial', -37, '08:00', '11:00', 'Pos Kamling Blok D', '', 'Selesai'], ['Kerja Bakti Blok A–C', 'Kerja Bakti', 3, '07:00', '10:00', 'Lapangan RW', 'A,B,C', 'Terjadwal'],
      ['Rapat Warga Akhir Tahun', 'Rapat', 6, '19:30', '21:30', 'Balai Warga Blok B', '', 'Terjadwal'], ['Malam Keakraban Tahun Baru', 'Perayaan', 17, '19:00', '23:30', 'Taman Serbaguna Huma Langu', '', 'Terjadwal']];
    DBX.insert('Kegiatan', kg.map(function (x, i) { return { ID_Kegiatan: 'KG-' + ('000' + (i + 1)).slice(-4), Judul: x[0], Kategori: x[1], Tanggal: tglPlus(x[2]), Jam: x[3], Jam_Selesai: x[4], Lokasi: x[5], Deskripsi: x[1] === 'Kerja Bakti' ? 'Membersihkan saluran air dan lingkungan. Mohon membawa cangkul, sapu lidi, dan karung sampah.' : x[1] === 'Rapat' ? 'Pembahasan laporan kas dan jadwal ronda.' : '', Target_Blok: x[6], Iuran_Khusus: 0, Pengingat_H_Minus: x[2] > 0 && i !== 5 ? 1 : 0, Link_Dokumentasi: '', Status: x[7], Dibuat_Oleh: 'Hendra Wijaya' }; }));
    var hd = [];
    DBX.all('Kegiatan').filter(function (k) { return k.Status === 'Selesai'; }).forEach(function (k, j) {
      var t = CC.daftar(k.Target_Blok);
      kk.forEach(function (w) { if (w.Aktif !== 'Ya' || (t.length && t.indexOf(w.Blok) < 0)) return; var x = rnd(), st = x < [.76, .7, .88][j] ? 'Hadir' : x < .87 ? 'Izin' : 'Tidak Hadir'; hd.push({ ID_Hadir: k.ID_Kegiatan + '|' + w.ID_KK, ID_Kegiatan: k.ID_Kegiatan, ID_KK: w.ID_KK, Status_Hadir: st, Catatan: st === 'Izin' ? 'Ada acara keluarga' : '', Dicatat_Oleh: 'Agus Pratama', Waktu: k.Tanggal + ' 07:' + dua(Math.floor(rnd() * 50)) + ':00' }); });
    });
    DBX.insert('Kehadiran', hd);
    /* riwayat blast */
    var bl1 = { ID_Blast: 'BL-0001', Judul: 'Pengingat iuran ' + CC.namaBulan(CC.geserBulan(bulanIni, -1)), Kategori: 'Tagihan', Isi: CC.TEMPLATE_BAWAAN[0].Isi, Target: 'Belum lunas ' + CC.namaBulan(CC.geserBulan(bulanIni, -1)), Jumlah_Target: 9, Terkirim: 8, Gagal: 1, Status: 'Selesai', Jadwal: '', Dikirim_Oleh: 'Siti Rahmawati', Tanggal: CC.geserBulan(bulanIni, -1) + '-12 09:00:00' };
    var bl2 = { ID_Blast: 'BL-0002', Judul: 'Jadwal fogging nyamuk DBD', Kategori: 'Umum', Isi: '{sapaan} Bapak/Ibu {nama},\n\nFogging nyamuk DBD dilaksanakan Sabtu pukul 08.00 di seluruh blok. Mohon tutup tempat makanan.\n\nTerima kasih.\n— Pengurus {perumahan}', Target: 'Semua warga', Jumlah_Target: 48, Terkirim: 48, Gagal: 0, Status: 'Selesai', Jadwal: '', Dikirim_Oleh: 'Hendra Wijaya', Tanggal: tglPlus(-5) + ' 16:20:00' };
    DBX.insert('Riwayat_Blast', [bl1, bl2]);
    DBX.insert('Antrean_Blast', kk.slice(1, 10).map(function (w, i) { return { ID_Antre: 'AQ-' + ('00000' + (i + 1)).slice(-6), ID_Blast: 'BL-0001', Jenis: 'Blast', Kanal: 'WA', No_WA: w.No_WA, Nama: w.Nama_Kepala, ID_KK: w.ID_KK, Subjek: '', Isi: 'Pengingat iuran…', Status: /000$/.test(w.No_WA) ? 'Gagal' : 'Terkirim', Percobaan: 1, Waktu_Kirim: bl1.Tanggal, Dikirim_Pada: bl1.Tanggal, Respon: /000$/.test(w.No_WA) ? 'target invalid' : 'OK' }; }));
    DBX.insert('Perubahan_Kontak', [{ ID_Ubah: 'UK-0001', ID_KK: 'KK-0014', Data_Baru: JSON.stringify({ No_WA: '6285711112222', Email: 'rudi.h@contoh.id' }), Status: 'Menunggu', Diajukan_Oleh: 'Rudi Hartono', Tgl_Ajuan: tglPlus(-1) + ' 20:11:00', Diproses_Oleh: '', Tgl_Proses: '', Catatan: '' }]);
    simpan();
  }

  var timer = null;
  return {
    aktif: false,
    mulai: function () {
      if (this.aktif) return;
      this.aktif = true;
      try { db = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { db = null; }
      CC.env = env;
      if (!db || db.versi !== 1) seed();
      timer = setInterval(function () { if (prosesAntre(6, true)) { Data.setelahTulis(); Router.segarkanDiam(); } }, 4000);
    },
    reset: function () { try { localStorage.removeItem(KUNCI); } catch (e) { } idx = {}; seed(); Sesi.hapus(); location.hash = '#/masuk'; location.reload(); },
    kirim: function (req) {
      return jeda(req.action === 'iuran.bacaBukti' ? 1400 : 80 + Math.random() * 60).then(function () {   // bacaBukti: tiru waktu baca AI
        var t0 = performance.now(), res; nq = 0; CC.env = env;
        var bersih = function (p) { p = Object.assign({}, p || {}); delete p._fresh; return p; };
        try {
          if (req.action === 'batch') res = { ok: true, data: ((req.payload || {}).calls || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return CC.handle({ action: c.action, token: req.token, payload: bersih(c.payload) }); }) };
          else {
            var p = bersih(req.payload), ses = p._sesudah; delete p._sesudah;
            res = CC.handle({ action: req.action, token: req.token, payload: p });
            if (res.ok && ses) res.sesudah = ses.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return CC.handle({ action: c[0], token: res.tokenBaru || (res.data && res.data.token) || req.token, payload: bersih(c[1]) }); });
          }
        } catch (e) { console.error(e); res = { ok: false, error: { code: 'SERVER', message: e.message } }; }
        res.ms = Math.round(performance.now() - t0); res.v = CC.APP_VERSION + '-demo'; if (nq) res.nq = nq;
        simpan();
        return JSON.parse(JSON.stringify(res));
      });
    },
    _uji: { sha256: sha256, hmac: hmac }
  };
})();
