/* =====================================================================
 * inti.js — mesin kecepatan frontend WargaHuma (standar gas-scale-turbo2)
 * API (POST text/plain tanpa preflight) · lapisan data SWR + dedupe +
 * penggabung batch per tik + prefetch · sesi · router instan.
 * Halaman TIDAK pernah memanggil fetch langsung: hanya Q() (baca) dan T() (tulis).
 * ===================================================================== */
'use strict';
var VERSI_FRONT = '1.1.0';   // versi berkas frontend (skrip yang dimuat belakangan memakai ?v= ini; config.js milik pemasang tidak perlu diubah)
var CFG = window.CONFIG || {};
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(v) { return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function simpanLokal(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { } }
function ambilLokal(k, json) { try { var v = localStorage.getItem(k); return json ? (v ? JSON.parse(v) : null) : v; } catch (e) { return null; } }
function simpanSesiS(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function ambilSesiS(k) { try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }

/* ---------- Format ---------- */
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var F = {
  rp: function (n) { n = Math.round(+n || 0); return (n < 0 ? '-Rp ' : 'Rp ') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
  rpS: function (n) { n = +n || 0; var a = Math.abs(n), s = n < 0 ? '-' : ''; if (a >= 1e9) return s + 'Rp ' + (a / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + ' M'; if (a >= 1e6) return s + 'Rp ' + (a / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' jt'; if (a >= 1e4) return s + 'Rp ' + Math.round(a / 1e3) + ' rb'; return F.rp(n); },
  angka: function (n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
  dua: function (n) { return (n < 10 ? '0' : '') + n; },
  keDate: function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; },
  tgl: function (s) { var d = F.keDate(s); return d ? d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() : (s || '-'); },
  tglPanjang: function (s) { var d = F.keDate(s); return d ? HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() : (s || '-'); },
  waktu: function (s) { var d = F.keDate(s); return d ? F.tgl(s) + ' · ' + F.dua(d.getHours()) + ':' + F.dua(d.getMinutes()) : (s || '-'); },
  bulan: function (b) { var m = String(b || '').match(/^(\d{4})-(\d{2})$/); return m ? BULAN[+m[2] - 1] + ' ' + m[1] : (b || '-'); },
  blnPendek: function (b) { var m = String(b || '').match(/^(\d{4})-(\d{2})$/); return m ? BLN[+m[2] - 1] + ' ' + m[1] : (b || '-'); },
  hariIni: function () { var d = new Date(); return d.getFullYear() + '-' + F.dua(d.getMonth() + 1) + '-' + F.dua(d.getDate()); },
  bulanIni: function () { var d = new Date(); return d.getFullYear() + '-' + F.dua(d.getMonth() + 1); },
  geserBulan: function (b, n) { var y = +b.slice(0, 4), m = +b.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + F.dua(m + 1); },
  wa: function (v) { var s = String(v || ''); if (!s) return '-'; s = s.replace(/^62/, '0'); return s.replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3'); },
  normWA: function (v) { var s = String(v || '').replace(/\D/g, ''); if (!s) return ''; if (s.indexOf('62') === 0) return s; if (s[0] === '0') return '62' + s.slice(1); if (s[0] === '8') return '62' + s; return s; },
  inisial: function (v) { var p = String(v || '').replace(/^(bpk|bapak|ibu|bu|pak)\.?\s+/i, '').split(/\s+/).filter(Boolean); return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase(); },
  rumah: function (r) { return r ? (r.Blok ? r.Blok + ' / ' + (r.No_Rumah || '-') : (r.rumah || '')) : ''; }
};
function avatar(nama, besar) { var h = 0, s = String(nama || ''); for (var i = 0; i < s.length; i++) h = (h + s.charCodeAt(i)) % 4; return '<span class="avatar av' + h + (besar ? ' besar' : '') + '">' + esc(F.inisial(nama)) + '</span>'; }
function chipStatus(s) {
  var k = { 'Lunas': 'lunas', 'Terverifikasi': 'lunas', 'Terkirim': 'lunas', 'Selesai': 'lunas', 'Hadir': 'lunas', 'Disetujui': 'lunas', 'Aktif': 'lunas',
    'Menunggu Verifikasi': 'menunggu', 'Menunggu': 'menunggu', 'Antre': 'menunggu', 'Proses': 'menunggu', 'Berjalan': 'toska', 'Terjadwal': 'ungu', 'Izin': 'menunggu',
    'Belum': 'belum', 'Belum Bayar': 'belum', 'Gagal': 'belum', 'Ditolak': 'belum', 'Tidak Hadir': 'belum', 'Dibatalkan': 'belum', 'Batal': 'belum', 'Nonaktif': 'belum' }[s] || '';
  return '<span class="chip ' + k + '">' + esc(s === 'Belum' ? 'Belum Bayar' : s) + '</span>';
}

/* ---------- Klien API ---------- */
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot auth.badge auth.info sistem.ping dash.data warga.list warga.detail warga.persetujuan warga.dokumen iuran.tagihan iuran.tagihanKK iuran.antrean iuran.pembayaran ' +
  'iuran.bukti iuran.kwitansi iuran.tunggakan iuran.potonganList iuran.pratinjauTerbit kwitansi.cek kas.list kas.laporan kas.nota kegiatan.list kegiatan.detail kegiatan.foto ' +
  'blast.template blast.pratinjau blast.riwayat blast.status info.pengumuman laporan.ringkas laporan.kehadiran pengguna.list audit.list atur.ambil data.ekspor migrasi.pindai ' +
  'ai.list ai.katalog ai.model ai.uji');   // v1.1: Penyedia AI (ai.model/ai.uji memanggil API penyedia; aman diulang)
var Muat = {
  n: 0, el: null,
  mulai: function () { if (!this.el) this.el = $('#bilahMuat'); this.n++; if (this.el) { this.el.className = 'bilah-muat'; void this.el.offsetWidth; this.el.className = 'bilah-muat jalan'; } },
  selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) this.el.className = 'bilah-muat selesai'; }
};
var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      UI.koneksi(true);
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        if (er.code === 'GANTI_PIN') Sesi.paksaGantiPin();
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    if (window.Demo && Demo.aktif) return Demo.kirim(req);
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },          // simple request: tanpa preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; UI.koneksi(false);                                    // TULIS tidak pernah diulang saat jaringan putus
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.');
      });
  },
  hangatkan: function (lingkup) {                                              // bangunkan GAS selagi user mengetik
    if (window.Demo && Demo.aktif || !CFG.GAS_API_URL) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now());
      fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------- Lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  _jaringan: function (a, p, k, latar, segarkan) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, segarkan ? Object.assign({ _fresh: true }, p) : p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }        // baca
function T(a, p, o) {                                        // tulis: data halaman aktif ikut dibaca di eksekusi yang sama (_sesudah)
  o = o || {};
  if (!o.sesudah && !BACA[a] && Sesi.boot && a !== 'notif.kuras') { var s = Router.muatSaatIni(); if (s.length) o.sesudah = s; }
  return API.panggil(a, p, o);
}

/* ---------- Sesi (token di perangkat, berlaku 7 hari) ---------- */
var Sesi = {
  uid: '', boot: null,
  k: function (n) { return (window.Demo && Demo.aktif ? 'whd_' : 'wh_') + n; },     // sesi demo terpisah dari sesi asli
  punya: function () { return !!API.token; },
  pulihkan: function () { API.token = ambilLokal(this.k('token')) || ''; var me = ambilLokal(this.k('me'), true); this.uid = me ? me.id : ''; return !!API.token; },
  simpanToken: function (t) { simpanLokal(Sesi.k('token'), t); },
  simpan: function (token, me) { API.token = token; this.uid = me.id; simpanLokal(Sesi.k('token'), token); simpanLokal(Sesi.k('me'), { id: me.id, nama: me.nama, peran: me.peran }); },
  bootTersimpan: function () { return this.uid ? ambilSesiS('boot_' + this.uid) : null; },
  terapkanBoot: function (b) { this.boot = b; simpanSesiS('boot_' + b.me.id, b); },
  muatBoot: function () { return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  peran: function () { return this.boot ? this.boot.me.peran : ''; },
  adalah: function () { var p = this.peran(); return Array.prototype.slice.call(arguments).indexOf(p) >= 0; },
  masuk: function (wa, pin) {
    Data.hapusSemua();
    return T('auth.login', { wa: wa, pin: pin }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function (res) { return Sesi._setelahMasuk(res); });
  },
  masukDarurat: function (user, sandi) {
    Data.hapusSemua();
    return T('auth.login', { darurat: true, user: user, sandi: sandi }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (res) { return Sesi._setelahMasuk(res); });
  },
  _setelahMasuk: function (res) {
    Sesi.simpan(res.data.token, res.data.me);
    var boot = res.sesudah && res.sesudah[0];
    if (!boot || !boot.ok) return Sesi.muatBoot();
    Sesi.terapkanBoot(boot.data); return boot.data;
  },
  hapus: function () {
    var uid = this.uid; Data.hapusSemua(); simpanSesiS('boot_' + uid, null); simpanLokal(Sesi.k('token'), null); simpanLokal(Sesi.k('me'), null);
    API.token = ''; this.uid = ''; this.boot = null; HST = {};
  },
  keluar: function () { this.hapus(); location.hash = '#/masuk'; App.tampilMasuk(); },
  berakhir: function (pesan) { if (!this.punya()) return; this.hapus(); App.tampilMasuk(pesan || 'Sesi berakhir. Silakan masuk kembali.'); },
  paksaGantiPin: function () { if (this.boot) { this.boot.me.wajibGanti = true; App.tampilGantiPin(); } }
};

/* ---------- Router instan ---------- */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, id: '',
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), bagian = h.split('?'), seg = bagian[0].split('/').filter(Boolean), q = {};
    (bagian[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); });
    return { id: seg[0] || '', sub: seg.slice(1).map(decodeURIComponent), q: q };
  },
  boleh: function (id) { return Sesi.boot && (Sesi.boot.menu.indexOf(id) >= 0 || (Halaman[id] && Halaman[id].bebas)); },
  tampilkan: function (diam) {
    var r = this.parse(), def = Halaman[r.id];
    if (!def || !this.boleh(r.id)) { location.replace('#/' + (Sesi.boot ? Sesi.boot.menu[0] : 'masuk')); return; }
    var self = this, seq = ++this.seq, isi = $('#isi'), el = document.createElement('div'), lama = this.id;
    el.className = diam ? 'isi-hal diam' : 'isi-hal';
    this.id = r.id;
    var ctx = {
      el: el, q: r.q, sub: r.sub, id: r.id, nantiFn: [],
      basi: function () { return seq !== self.seq; },
      nanti: function (fn) { this.nantiFn.push(fn); },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest && e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      aksi: function (peta) { el.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-aksi]'); if (t && el.contains(t) && peta[t.getAttribute('data-aksi')]) { if (!e.target.closest('input,select,textarea,label')) e.preventDefault(); peta[t.getAttribute('data-aksi')](t, e); } }); },
      st: function (bawaan) { return HST[r.id] || (HST[r.id] = bawaan || {}); }
    };
    Shell.aktifkan(r.id);
    if (!diam) { Shell.kepala(def.judul ? (typeof def.judul === 'function' ? def.judul(r) : def.judul) : '', def.sub || ''); }
    var kerangka = diam ? null : setTimeout(function () { if (!ctx.basi()) { isi.innerHTML = UI.kerangka(def.kerangka); } }, 90);
    if (diam) isi.classList.add('memuat-ulang');
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(kerangka); isi.classList.remove('memuat-ulang');
      if (ctx.basi()) return;
      var y = window.scrollY; isi.innerHTML = ''; isi.appendChild(el);
      if (diam || lama === r.id && r.sub.length) window.scrollTo(0, y); else window.scrollTo(0, 0);
      ctx.nantiFn.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    }).catch(function (er) {
      clearTimeout(kerangka); isi.classList.remove('memuat-ulang');
      if (ctx.basi()) return;
      console.error(er);
      isi.innerHTML = '<div class="kartu kosong">' + ik('wifi-off', 'xl') + '<b class="tebal">' + esc(er.message || 'Gagal memuat halaman.') + '</b>' +
        '<button class="btn utama" onclick="Router.tampilkan()">' + ik('refresh-cw') + ' Coba lagi</button></div>';
    });
  },
  muatSaatIni: function () { var r = this.parse(), d = Halaman[r.id]; try { return d && d.muat && this.boleh(r.id) ? d.muat(r).slice(0, 6) : []; } catch (e) { return []; } },
  segarkanDiam: debounce(function () { if (Sesi.boot && Halaman[Router.id]) Router.tampilkan(true); }, 120),
  muatUlang: function () { Router.tampilkan(true); }
};
window.addEventListener('hashchange', function () {
  var r = Router.parse();
  if (r.id === 'kwitansi') { App.tampilVerifikasi(r.sub[0]); return; }
  if (!Sesi.punya() || !Sesi.boot) { if (r.id !== 'masuk' && r.id !== 'darurat' && r.id !== 'demo') App.tampilMasuk(); else App.tampilMasuk(); return; }
  if (r.id === 'masuk' || r.id === 'darurat') { location.replace('#/' + Sesi.boot.menu[0]); return; }
  UI.tutupMenu(); Router.tampilkan();
});

/* ---------- Prefetch per niat (kursor/jari mendekati menu) ---------- */
(function () {
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || !Router.boleh(id) || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });
})();

/* ---------- Polling adaptif: hanya saat tab terlihat (60 dtk aktif, 180 dtk diam) ---------- */
var Polling = {
  t: null, aktifTerakhir: Date.now(),
  mulai: function () {
    var self = this;
    ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (e) { document.addEventListener(e, function () { self.aktifTerakhir = Date.now(); }, { passive: true }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) self.cek(true); });
    this.jadwal();
  },
  jadwal: function () { var self = this; clearTimeout(this.t); this.t = setTimeout(function () { self.cek(); }, Date.now() - this.aktifTerakhir > 120000 ? 180000 : 60000); },
  cek: function (segera) {
    var self = this;
    if (document.hidden || !Sesi.boot) { this.jadwal(); return; }
    API.panggil('auth.badge', {}, { diam: true }).then(function (b) { if (Sesi.boot && hashData(b) !== hashData(Sesi.boot.badge)) { Sesi.boot.badge = b; Shell.badge(); } }).catch(function () { }).then(function () { self.jadwal(); });
  }
};
