/* =====================================================================
 * ui.js — komponen antarmuka: shell (sidebar, kepala, nav bawah), modal,
 * toast, konfirmasi, formulir, tabel (cari/filter/urut/paginasi/ekspor),
 * kompres foto, ilustrasi rumah.
 * ===================================================================== */
'use strict';
var MENU = {
  dashboard: ['Dashboard', 'layout-dashboard'], warga: ['Data Warga', 'users'], iuran: ['Iuran', 'banknote'], kas: ['Kas', 'wallet'], kegiatan: ['Kegiatan', 'calendar-days'],
  blast: ['WA Blast', 'message-square-text'], laporan: ['Laporan', 'chart-column'], pengaturan: ['Pengaturan', 'settings'],
  beranda: ['Beranda', 'house'], tagihan: ['Iuran', 'banknote'], info: ['Info', 'info'], akun: ['Akun', 'user']
};
var UI = {
  /* ---------- toast & konfirmasi ---------- */
  toast: function (pesan, jenis) {
    var w = $('.toast-wrap') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast-wrap' }));
    var t = document.createElement('div'); t.className = 'toast ' + (jenis || ''); t.setAttribute('role', 'status');
    t.innerHTML = ik(jenis === 'galat' ? 'circle-alert' : jenis === 'sukses' ? 'circle-check' : 'info') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, jenis === 'galat' ? 5000 : 3000);
  },
  galat: function (er, form) {
    if (form && er && er.fields) UI.galatForm(form, er.fields);
    UI.toast((er && er.message) || 'Terjadi kesalahan.', 'galat');
  },
  tanya: function (judul, pesan, o) {
    o = o || {};
    return new Promise(function (ok) {
      var m = UI.modal({ judul: judul, kelas: 'sempit', isi: '<p style="margin:0">' + pesan + '</p>' + (o.input ? '<div class="isian" style="margin-top:14px"><textarea name="alasan" placeholder="' + esc(o.input) + '"></textarea></div>' : ''),
        kaki: '<button class="btn" data-aksi="batal">Batal</button><button class="btn ' + (o.bahaya ? 'bahaya isi' : 'utama') + '" data-aksi="ya">' + esc(o.ok || 'Ya, lanjutkan') + '</button>',
        saatTutup: function () { ok(false); } });
      m.on('batal', function () { m.tutup(); });
      m.on('ya', function () { var v = o.input ? $('textarea', m.el).value.trim() : true; m.tutup(true); ok(v || (o.input ? '' : true)); });
    });
  },
  /* ---------- modal (dipasang di <body> agar tidak terjebak backdrop-filter) ---------- */
  modal: function (o) {
    var lapis = document.createElement('div'); lapis.className = 'lapis';
    lapis.innerHTML = '<div class="modal ' + (o.kelas || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="modal-h"><h3>' + esc(o.judul) + '</h3><button class="btn-ik" data-aksi="__tutup" aria-label="Tutup">' + ik('x') + '</button></div>' +
      '<div class="modal-b">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="modal-k">' + o.kaki + '</div>' : '') + '</div>';
    document.body.appendChild(lapis); document.body.style.overflow = 'hidden';
    var peta = {}, sudah = false, fokusLama = document.activeElement;
    var m = {
      el: lapis.firstChild,
      on: function (aksi, fn) { peta[aksi] = fn; return m; },
      tutup: function (diam) { if (sudah) return; sudah = true; lapis.remove(); if (!$('.lapis')) document.body.style.overflow = ''; document.removeEventListener('keydown', esc_); if (!diam && o.saatTutup) o.saatTutup(); if (fokusLama && fokusLama.focus) try { fokusLama.focus(); } catch (e) { } }
    };
    var esc_ = function (e) { if (e.key === 'Escape' && lapis === $$('.lapis').pop()) m.tutup(); };
    document.addEventListener('keydown', esc_);
    lapis.addEventListener('mousedown', function (e) { if (e.target === lapis && o.tutupLuar !== false) m.tutup(); });
    lapis.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (!t || !lapis.contains(t)) return; var a = t.getAttribute('data-aksi'); if (a === '__tutup') m.tutup(); else if (peta[a]) peta[a](t, e); });
    if (o.saatBuka) o.saatBuka(m.el, m);
    setTimeout(function () { var f = $('input:not([type=hidden]),select,textarea', m.el); if (f && window.innerWidth > 767) f.focus(); }, 60);
    return m;
  },
  lihatGambar: function (src, judul) {
    var m = UI.modal({ judul: judul || 'Pratinjau', kelas: 'lebar', isi: '<div style="text-align:center">' + (/^data:application\/pdf/.test(src) ? '<iframe src="' + src + '" style="width:100%;height:70vh;border:0"></iframe>' : '<img src="' + src + '" alt="" style="max-width:100%;max-height:75vh;border-radius:12px">') + '</div>' });
    return m;
  },
  /* ---------- formulir ---------- */
  isian: function (o) {
    var nilai = o.nilai === undefined || o.nilai === null ? '' : o.nilai, id = 'f_' + o.k + '_' + Math.random().toString(36).slice(2, 6), input;
    var attr = (o.wajib ? ' required' : '') + (o.attr || '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '');
    if (o.tipe === 'select') input = '<select id="' + id + '" name="' + o.k + '"' + attr + '>' + (o.kosong !== undefined ? '<option value="">' + esc(o.kosong) + '</option>' : '') +
      (o.opsi || []).map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
    else if (o.tipe === 'textarea') input = '<textarea id="' + id + '" name="' + o.k + '"' + attr + '>' + esc(nilai) + '</textarea>';
    else if (o.tipe === 'wa') input = '<div class="wa-in"><span>+62</span><input id="' + id + '" type="tel" inputmode="numeric" name="' + o.k + '" value="' + esc(String(nilai).replace(/^62/, '')) + '"' + attr + '></div>';
    else if (o.tipe === 'sakelar') return '<label class="cek" style="justify-content:space-between;gap:16px"><span><b class="tebal">' + esc(o.label) + '</b>' + (o.bantuan ? '<br><small class="redup">' + esc(o.bantuan) + '</small>' : '') + '</span><span class="sakelar"><input type="checkbox" name="' + o.k + '"' + (nilai ? ' checked' : '') + '><span></span></span></label>';
    else input = '<input id="' + id + '" type="' + (o.tipe || 'text') + '" name="' + o.k + '" value="' + esc(nilai) + '"' + attr + '>';
    return '<div class="isian" data-f="' + o.k + '"' + (o.gaya ? ' style="' + o.gaya + '"' : '') + '>' + (o.label ? '<label for="' + id + '">' + esc(o.label) + (o.wajib ? ' <span style="color:var(--bahaya)">*</span>' : '') + '</label>' : '') + input + (o.bantuan ? '<small>' + esc(o.bantuan) + '</small>' : '') + '</div>';
  },
  bacaForm: function (el) {
    var o = {};
    $$('input[name],select[name],textarea[name]', el).forEach(function (x) {
      if (x.type === 'checkbox') { if (x.hasAttribute('data-multi')) { o[x.name] = o[x.name] || []; if (x.checked) o[x.name].push(x.value); } else o[x.name] = x.checked; }
      else if (x.type === 'radio') { if (x.checked) o[x.name] = x.value; }
      else o[x.name] = x.value.trim();
      if (x.closest('.wa-in') && o[x.name]) o[x.name] = F.normWA(x.value);
    });
    return o;
  },
  galatForm: function (el, fields) {
    $$('.isian.salah', el).forEach(function (x) { x.classList.remove('salah'); var g = $('.galat', x); if (g) g.remove(); });
    var pertama = null;
    Object.keys(fields || {}).forEach(function (k) {
      var f = $('[data-f="' + k + '"]', el); if (!f) return;
      f.classList.add('salah'); f.insertAdjacentHTML('beforeend', '<span class="galat">' + esc(fields[k]) + '</span>'); pertama = pertama || f;
    });
    if (pertama) { pertama.scrollIntoView({ block: 'center', behavior: 'smooth' }); var i = $('input,select,textarea', pertama); if (i) i.focus(); }
  },
  sibuk: function (btn, pr) {
    if (btn) btn.classList.add('sibuk');
    return Promise.resolve(pr).then(function (v) { if (btn) btn.classList.remove('sibuk'); return v; }, function (e) { if (btn) btn.classList.remove('sibuk'); throw e; });
  },
  /** Kompres foto di browser: lebar maks 1280 px, ukuran ≤ 1 MB (PRD §6). */
  kompres: function (file, maks) {
    maks = maks || 1280;
    return new Promise(function (ok, gagal) {
      if (!file) return gagal(new Error('Pilih berkas terlebih dahulu.'));
      if (file.type === 'application/pdf') { if (file.size > 1024 * 1024) return gagal(new Error('PDF maksimal 1 MB.')); var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = gagal; return fr.readAsDataURL(file); }
      if (!/^image\//.test(file.type)) return gagal(new Error('Berkas harus berupa foto (JPG/PNG) atau PDF.'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var q = .85, d = c.toDataURL('image/jpeg', q);
        while (d.length * .75 > 1000 * 1024 && q > .35) { q -= .1; d = c.toDataURL('image/jpeg', q); }
        if (d.length * .75 > 1000 * 1024) return gagal(new Error('Foto terlalu besar setelah dikompres. Coba foto lain.'));
        ok(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Foto tidak bisa dibaca.')); };
      img.src = url;
    });
  },
  /** Kotak unggah: klik/seret → kompres → pratinjau. Memanggil cb(dataUrl). */
  pasangUnggah: function (el, cb) {
    var kotak = $('.unggah', el); if (!kotak) return;
    var inp = $('input[type=file]', kotak);
    var proses = function (f) {
      $('.ket', kotak).textContent = 'Mengompres foto…';
      UI.kompres(f).then(function (d) {
        cb(d); var img = $('img', kotak) || kotak.appendChild(document.createElement('img'));
        if (/^data:image/.test(d)) img.src = d; else img.remove();
        $('.ket', kotak).textContent = f.name + ' · ' + Math.round(d.length * .75 / 1024) + ' KB · klik untuk ganti';
      }, function (er) { $('.ket', kotak).textContent = er.message; UI.toast(er.message, 'galat'); });
    };
    inp.addEventListener('change', function () { if (inp.files[0]) proses(inp.files[0]); });
    ['dragover', 'dragenter'].forEach(function (e) { kotak.addEventListener(e, function (ev) { ev.preventDefault(); kotak.classList.add('seret'); }); });
    ['dragleave', 'drop'].forEach(function (e) { kotak.addEventListener(e, function () { kotak.classList.remove('seret'); }); });
    kotak.addEventListener('drop', function (ev) { ev.preventDefault(); if (ev.dataTransfer.files[0]) proses(ev.dataTransfer.files[0]); });
  },
  kotakUnggah: function (teks) { return '<label class="unggah">' + ik('cloud-upload', 'b') + '<span class="ket">' + esc(teks || 'Klik atau seret foto bukti (maks. 1 MB)') + '</span><input type="file" accept="image/*,application/pdf"></label>'; },
  /* ---------- kerangka & status ---------- */
  kerangka: function (j) {
    if (j === 'tabel') return '<div class="kerangka"><div class="tulang" style="min-height:70px"></div><div class="tulang" style="min-height:420px"></div></div>';
    return '<div class="kerangka"><div class="grid g2"><div class="tulang"></div><div class="tulang"></div></div><div class="grid g4"><div class="tulang"></div><div class="tulang"></div><div class="tulang"></div><div class="tulang"></div></div><div class="tulang" style="min-height:260px"></div></div>';
  },
  kosong: function (teks, ikon) { return '<div class="kosong">' + ik(ikon || 'sparkles') + '<span>' + esc(teks) + '</span></div>'; },
  koneksi: function (ok) { var p = $('#pitaPutus'); if (p) p.hidden = ok; },
  /* ---------- tabel ---------- */
  tabel: function (cfg) {
    TBL[cfg.id] = cfg;
    var st = HST['tbl_' + cfg.id] || (HST['tbl_' + cfg.id] = { cari: '', f: {}, urut: cfg.urutAwal || null, arah: cfg.arahAwal || 1, hal: 1 });
    Object.keys(cfg.filterAwal || {}).forEach(function (k) { if (st.f[k] === undefined) st.f[k] = cfg.filterAwal[k]; });
    var alat = cfg.tanpaAlat ? '' : '<div class="tbl-alat">' + (cfg.cari ? '<div class="cari">' + ik('search') + '<input type="search" data-tbl-cari aria-label="Cari" placeholder="' + esc(cfg.cariPh || 'Cari…') + '" value="' + esc(st.cari) + '"></div>' : '') +
      (cfg.filter || []).map(function (f) {
        return '<select data-tbl-f="' + f.k + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + '</option>' + f.opsi.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<option value="' + esc(v) + '"' + (String(st.f[f.k]) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
      }).join('') + (cfg.alat || '') +
      (cfg.ekspor ? '<button class="btn kecil" data-tbl-ekspor="xlsx">' + ik('file-spreadsheet', 'k') + ' Unduh Excel</button><button class="btn kecil" data-tbl-ekspor="pdf">' + ik('file-down', 'k') + ' Unduh PDF</button>' : '') + '</div>';
    return '<div class="tbl-komp" data-tbl="' + cfg.id + '">' + alat + '<div class="tbl-badan">' + UI._badan(cfg) + '</div></div>';
  },
  _saring: function (cfg) {
    var st = HST['tbl_' + cfg.id], q = st.cari.toLowerCase(), rows = cfg.data.filter(function (r) {
      if (q && cfg.cari && String(cfg.cari(r)).toLowerCase().indexOf(q) < 0) return false;
      return (cfg.filter || []).every(function (f) { var v = st.f[f.k]; return v === undefined || v === '' || f.cocok(r, v); });
    });
    if (st.urut) { var kol = (cfg.kolom || []).filter(function (k) { return k.k === st.urut; })[0]; if (kol && kol.urut) rows.sort(function (a, b) { var x = kol.urut(a), y = kol.urut(b); return (x > y ? 1 : x < y ? -1 : 0) * st.arah; }); }
    return rows;
  },
  _badan: function (cfg) {
    var st = HST['tbl_' + cfg.id], rows = UI._saring(cfg), per = cfg.perHal || 10, n = Math.max(1, Math.ceil(rows.length / per));
    if (st.hal > n) st.hal = n;
    var tampil = cfg.semua ? rows : rows.slice((st.hal - 1) * per, st.hal * per); cfg._tampil = tampil; cfg._semua = rows;
    if (!rows.length) return UI.kosong(cfg.data.length ? 'Tidak ada data yang cocok dengan pencarian/filter.' : (cfg.kosong || 'Belum ada data.'), cfg.ikonKosong);
    var th = cfg.kolom.map(function (k) { var u = k.urut ? ' class="urut' + (k.kanan ? ' kanan' : '') + '" data-urut="' + k.k + '"' : (k.kanan ? ' class="kanan"' : ''); return '<th' + u + '>' + esc(k.label) + (st.urut === k.k ? ' <span class="arah">' + (st.arah > 0 ? '↑' : '↓') + '</span>' : '') + '</th>'; }).join('');
    var tb = tampil.map(function (r, i) { return '<tr data-i="' + i + '"' + (cfg.klik ? ' class="klik' + (cfg.pilihId && cfg.pilihId(r) ? ' pilih' : '') + '"' : '') + '>' + cfg.kolom.map(function (k) { return '<td' + (k.kanan ? ' class="kanan"' : '') + '>' + k.html(r) + '</td>'; }).join('') + '</tr>'; }).join('');
    var kartu = cfg.kartu ? '<div class="kartu-baris">' + tampil.map(function (r, i) { return '<div class="kb" data-i="' + i + '">' + cfg.kartu(r) + '</div>'; }).join('') + '</div>' : '';
    var hal = '';
    if (!cfg.semua && n > 1) {
      var no = [], a = Math.max(1, st.hal - 2), b = Math.min(n, a + 4); a = Math.max(1, b - 4);
      for (var p = a; p <= b; p++) no.push('<button data-hal="' + p + '"' + (p === st.hal ? ' class="aktif" aria-current="page"' : '') + '>' + p + '</button>');
      hal = '<div class="halaman"><button data-hal="' + (st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + ik('chevron-left', 'k') + '</button>' + no.join('') + '<button data-hal="' + (st.hal + 1) + '"' + (st.hal >= n ? ' disabled' : '') + ' aria-label="Berikutnya">' + ik('chevron-right', 'k') + '</button></div>';
    }
    var awal = cfg.semua ? 1 : (st.hal - 1) * per + 1, akhir = cfg.semua ? rows.length : Math.min(rows.length, st.hal * per);
    return '<div class="tbl-wrap' + (cfg.kartu ? ' kartu-hp' : '') + '"><table class="tbl"><thead><tr>' + th + '</tr></thead><tbody>' + tb + '</tbody></table>' + kartu + '</div>' +
      '<div class="tbl-kaki"><span class="redup kecil">Menampilkan <b class="tebal">' + awal + '–' + akhir + '</b> dari <b class="tebal">' + rows.length + '</b> ' + esc(cfg.satuan || 'data') + '</span>' + hal + '</div>';
  },
  segarkanTabel: function (id) { var el = $('[data-tbl="' + id + '"] .tbl-badan'); if (el && TBL[id]) el.innerHTML = UI._badan(TBL[id]); },
  /* ---------- menu pop & cari global ---------- */
  bukaMenu: function (anchor, html, kelas) {
    UI.tutupMenu();
    var m = document.createElement('div'); m.className = 'menu-pop ' + (kelas || ''); m.innerHTML = html; document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth;
    m.style.top = (window.scrollY + r.bottom + 8) + 'px'; m.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w)) + 'px';
    setTimeout(function () { document.addEventListener('click', UI._luarMenu); }, 0);
    return m;
  },
  _luarMenu: function (e) { var m = $('.menu-pop'); if (m && !m.contains(e.target)) UI.tutupMenu(); },
  tutupMenu: function () { $$('.menu-pop').forEach(function (m) { m.remove(); }); document.removeEventListener('click', UI._luarMenu); },
  /* ---------- ilustrasi rumah 3D (SVG buatan sendiri) ---------- */
  ilustrasiRumah: function (kelas) {
    var u = 'r' + Math.random().toString(36).slice(2, 7);   // id gradien unik per gambar (hindari bentrok dengan salinan tersembunyi)
    return ('<svg class="' + (kelas || '') + '" viewBox="0 0 320 240" role="img" aria-label="Ilustrasi rumah"><defs>' +
      '<linearGradient id="gAtap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2bb3ae"/><stop offset="1" stop-color="#0F6E6C"/></linearGradient>' +
      '<linearGradient id="gDinding" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8f4f2"/></linearGradient>' +
      '<linearGradient id="gSisi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8ebe8"/><stop offset="1" stop-color="#bcd9d5"/></linearGradient>' +
      '<linearGradient id="gPulau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3a8"/><stop offset="1" stop-color="#5cb487"/></linearGradient>' +
      '<linearGradient id="gTanah" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a27a"/><stop offset="1" stop-color="#9c7650"/></linearGradient>' +
      '<radialGradient id="gCahaya" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c9"/><stop offset="1" stop-color="#f6b26b"/></radialGradient></defs>' +
      '<ellipse cx="160" cy="222" rx="110" ry="10" fill="#0F6E6C" opacity=".12"/>' +
      '<path d="M50 168 L160 214 L270 168 L250 196 L160 236 L70 196 Z" fill="url(#gTanah)"/>' +
      '<path d="M50 168 L160 122 L270 168 L160 214 Z" fill="url(#gPulau)"/>' +
      '<path d="M96 160 L160 186 L224 160 L160 134 Z" fill="#cfe9df" opacity=".7"/>' +
      '<path d="M112 150 L112 104 L160 124 L160 170 Z" fill="url(#gSisi)"/>' +
      '<path d="M160 124 L160 170 L216 148 L216 102 Z" fill="url(#gDinding)"/>' +
      '<path d="M104 106 L150 62 L170 70 L124 116 Z" fill="#17807d"/><path d="M150 62 L224 98 L170 122 L124 116 L170 70 Z" fill="url(#gAtap)"/>' +
      '<path d="M150 62 L104 106 L112 109 L152 70 Z" fill="#0b5a58"/>' +
      '<rect x="176" y="118" width="16" height="22" rx="2" transform="skewY(-21) translate(0 70)" fill="url(#gCahaya)"/>' +
      '<path d="M196 126 L208 121 L208 135 L196 140 Z" fill="url(#gCahaya)"/><path d="M172 136 L186 130 L186 158 L172 164 Z" fill="#8b5e3c"/>' +
      '<path d="M124 132 L140 139 L140 151 L124 144 Z" fill="url(#gCahaya)"/>' +
      '<circle cx="80" cy="150" r="14" fill="#5cb487"/><circle cx="72" cy="142" r="10" fill="#7cc69a"/><rect x="78" y="156" width="4" height="12" fill="#8b5e3c"/>' +
      '<circle cx="246" cy="152" r="12" fill="#5cb487"/><circle cx="252" cy="145" r="8" fill="#7cc69a"/><rect x="244" y="158" width="4" height="10" fill="#8b5e3c"/>' +
      '<circle cx="236" cy="60" r="16" fill="#fff" opacity=".85"/><circle cx="252" cy="56" r="12" fill="#fff" opacity=".85"/><circle cx="72" cy="72" r="11" fill="#fff" opacity=".7"/><circle cx="86" cy="68" r="14" fill="#fff" opacity=".7"/>' +
      '<path d="M264 92 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" fill="#F6B26B"/><path d="M60 110 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" fill="#8B7CF6" opacity=".8"/></svg>').replace(/id="g(\w+)"/g, 'id="g$1' + u + '"').replace(/url\(#g(\w+)\)/g, 'url(#g$1' + u + ')');
  }
};
var TBL = {};
document.addEventListener('input', debounce(function (e) {
  var t = e.target; if (!t.matches || !t.matches('[data-tbl-cari]')) return;
  var id = t.closest('[data-tbl]').getAttribute('data-tbl'), st = HST['tbl_' + id]; st.cari = t.value; st.hal = 1; UI.segarkanTabel(id);
}, 140));
document.addEventListener('change', function (e) {
  var t = e.target; if (!t.matches || !t.matches('[data-tbl-f]')) return;
  var id = t.closest('[data-tbl]').getAttribute('data-tbl'), st = HST['tbl_' + id]; st.f[t.getAttribute('data-tbl-f')] = t.value; st.hal = 1; UI.segarkanTabel(id);
});
document.addEventListener('click', function (e) {
  var box = e.target.closest && e.target.closest('[data-tbl]'); if (!box) return;
  var id = box.getAttribute('data-tbl'), cfg = TBL[id], st = HST['tbl_' + id]; if (!cfg) return;
  var t;
  if ((t = e.target.closest('th[data-urut]'))) { var k = t.getAttribute('data-urut'); st.arah = st.urut === k ? -st.arah : 1; st.urut = k; UI.segarkanTabel(id); return; }
  if ((t = e.target.closest('[data-hal]'))) { if (t.disabled) return; st.hal = +t.getAttribute('data-hal'); UI.segarkanTabel(id); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if ((t = e.target.closest('[data-tbl-ekspor]'))) { Alat.eksporTabel(cfg, t.getAttribute('data-tbl-ekspor'), t); return; }
  if (e.target.closest('button,a,input,select,label,.segmen')) return;
  if ((t = e.target.closest('tr[data-i], .kb[data-i]')) && cfg.klik) cfg.klik(cfg._tampil[+t.getAttribute('data-i')], t);
});

/* ---------- Shell aplikasi ---------- */
var Shell = {
  bangun: function () {
    var b = Sesi.boot, me = b.me, warga = me.peran === 'Warga';
    $('#app').classList.toggle('portal', warga);
    var utama = b.menu.filter(function (m) { return m !== 'pengaturan'; });
    $('#nav').innerHTML = utama.map(function (m) { return '<a href="#/' + m + '" data-m="' + m + '">' + ik(MENU[m][1]) + '<span>' + MENU[m][0] + '</span><b class="lencana" data-badge="' + m + '" hidden></b></a>'; }).join('');
    $('#navSekunder').innerHTML = (b.menu.indexOf('pengaturan') >= 0 ? '<a href="#/pengaturan" data-m="pengaturan">' + ik('settings') + '<span>Pengaturan</span><b class="lencana" data-badge="pengaturan" hidden></b></a>' : '') +
      '<a href="#/masuk" data-aksi-shell="keluar">' + ik('log-out') + '<span>Keluar</span></a>';
    var bawah = warga ? b.menu.slice(0, 5) : ['dashboard', 'warga', 'iuran', 'kegiatan'].filter(function (m) { return b.menu.indexOf(m) >= 0; });
    $('#navBawah').innerHTML = bawah.map(function (m) { return '<a href="#/' + m + '" data-m="' + m + '">' + ik(MENU[m][1]) + '<span>' + (m === 'warga' ? 'Warga' : MENU[m][0]) + '</span><b class="lencana" data-badge="' + m + '" hidden></b></a>'; }).join('') +
      (warga ? '' : '<a href="#" data-aksi-shell="lainnya">' + ik('ellipsis') + '<span>Lainnya</span></a>');
    $('#profilNama').textContent = me.nama; $('#profilPeran').textContent = me.darurat ? 'Akses darurat' : me.peran === 'Admin' ? 'Kepala Lingkungan' : me.peran === 'Warga' && me.rumah ? me.rumah : me.peran;
    $('#profilAv').outerHTML = avatar(me.nama).replace('class="avatar', 'id="profilAv" class="avatar');
    $('#fab').hidden = !(me.peran === 'Admin' || me.peran === 'Bendahara');
    $('#pitaDemo').hidden = !(window.Demo && Demo.aktif);
    $('#pitaDarurat').hidden = !me.darurat;
    $('#tombolCari').hidden = warga;
    document.title = 'WargaHuma · ' + (b.app.nama || '');
    this.badge();
  },
  aktifkan: function (id) { $$('[data-m]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-m') === id); }); },
  kepala: function (judul, sub) {
    var me = Sesi.boot.me, warga = me.peran === 'Warga';
    $('#sapa').innerHTML = esc('Selamat datang kembali, ' + (warga ? me.nama : me.nama.split(' ')[0] === 'Akses' ? 'Admin' : me.nama)) + ' 👋';
    $('#judulHal').textContent = judul; $('#subHal').textContent = sub || ''; $('#subHal').hidden = !sub;
    document.title = judul + ' · WargaHuma';
  },
  badge: function () {
    var b = Sesi.boot.badge || {}, peta = { iuran: b.verifikasi, warga: b.persetujuan, tagihan: b.tagihan, beranda: b.tagihan, pengaturan: b.resetPin };
    $$('[data-badge]').forEach(function (x) { var n = peta[x.getAttribute('data-badge')] || 0; x.hidden = !n; x.textContent = n; });
    $('#titikNotif').hidden = !(b.verifikasi || b.persetujuan || b.tagihan || b.agenda || b.resetPin);
  },
  notif: function (btn) {
    var b = Sesi.boot.badge || {}, it = [];
    if (b.verifikasi) it.push(['#/iuran?tab=verifikasi', 'receipt', b.verifikasi + ' bukti transfer menunggu verifikasi']);
    if (b.persetujuan) it.push(['#/warga?tab=persetujuan', 'contact', b.persetujuan + ' ajuan perubahan kontak warga']);
    if (b.tagihan) it.push(['#/tagihan', 'banknote', 'Anda punya ' + b.tagihan + ' tagihan belum dibayar']);
    if (b.agenda) it.push(['#/kegiatan', 'calendar-days', b.agenda + ' kegiatan dalam 3 hari ke depan']);
    if (b.resetPin) it.push(['#/pengaturan?tab=pengguna', 'key-round', b.resetPin + ' pengguna minta reset PIN']);
    UI.bukaMenu(btn, '<div class="label-k" style="padding:8px 12px">Notifikasi</div>' + (it.length ? it.map(function (x) { return '<a class="notif-i" href="' + x[0] + '"><span class="meta"><span>' + ik(x[1]) + esc(x[2]) + '</span></span></a>'; }).join('') : '<div class="kosong kecil">Tidak ada notifikasi baru.</div>'));
  },
  profil: function (btn) {
    var me = Sesi.boot.me, gelap = document.documentElement.getAttribute('data-tema') === 'gelap';
    var m = UI.bukaMenu(btn, '<div style="padding:10px 12px"><b class="tebal">' + esc(me.nama) + '</b><br><small class="redup">' + esc(me.peran) + '</small></div>' +
      '<button data-p="tema">' + ik(gelap ? 'sun' : 'moon') + (gelap ? 'Mode terang' : 'Mode gelap') + '</button>' + (me.darurat ? '' : '<button data-p="pin">' + ik('key-round') + 'Ganti PIN</button>') +
      '<button data-p="pasang" ' + (App.pasang ? '' : 'hidden') + '>' + ik('smartphone') + 'Pasang di HP</button><button data-p="keluar">' + ik('log-out') + 'Keluar</button>');
    m.addEventListener('click', function (e) {
      var t = e.target.closest('[data-p]'); if (!t) return; UI.tutupMenu();
      var p = t.getAttribute('data-p');
      if (p === 'tema') App.tema(!gelap); if (p === 'pin') App.modalGantiPin(); if (p === 'keluar') Sesi.keluar(); if (p === 'pasang') App.pasangPWA();
    });
  },
  lainnya: function (btn) {
    var b = Sesi.boot, it = ['kas', 'blast', 'laporan', 'pengaturan'].filter(function (m) { return b.menu.indexOf(m) >= 0; });
    var m = UI.bukaMenu(btn, it.map(function (x) { return '<button data-l="' + x + '">' + ik(MENU[x][1]) + MENU[x][0] + '</button>'; }).join('') + '<button data-l="keluar">' + ik('log-out') + 'Keluar</button>');
    m.style.top = ''; m.style.bottom = 'calc(84px + env(safe-area-inset-bottom))'; m.style.position = 'fixed'; m.style.right = '12px'; m.style.left = 'auto';
    m.addEventListener('click', function (e) { var t = e.target.closest('[data-l]'); if (!t) return; UI.tutupMenu(); if (t.getAttribute('data-l') === 'keluar') Sesi.keluar(); else location.hash = '#/' + t.getAttribute('data-l'); });
  },
  cari: function (btn) {
    var m = UI.bukaMenu(btn, '<div class="cari" style="margin:6px">' + ik('search') + '<input type="search" placeholder="Cari nama warga, blok, atau No. WA…" aria-label="Cari warga"></div><div class="daftar" data-hasil style="max-height:360px;overflow:auto;padding:0 8px"></div>', 'cari-pop');
    var inp = $('input', m), hasil = $('[data-hasil]', m);
    Q('warga.list').then(function (rows) {
      var tampil = function () {
        var q = inp.value.toLowerCase().trim(), r = !q ? [] : rows.filter(function (w) { return (w.Nama_Kepala + ' ' + w.Blok + '-' + w.No_Rumah + ' blok ' + w.Blok + ' ' + w.No_WA).toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
        hasil.innerHTML = r.map(function (w) { return '<a class="item notif-i" href="#/warga/' + encodeURIComponent(w.ID_KK) + '">' + avatar(w.Nama_Kepala) + '<span class="isi"><b>' + esc(w.Nama_Kepala) + '</b><small class="redup">Blok ' + esc(w.Blok + '-' + w.No_Rumah) + ' · ' + esc(F.wa(w.No_WA)) + '</small></span></a>'; }).join('') || (q ? '<div class="kosong kecil">Tidak ditemukan.</div>' : '');
      };
      inp.addEventListener('input', tampil); inp.focus();
      m.addEventListener('click', function (e) { if (e.target.closest('a')) UI.tutupMenu(); });
    });
  }
};
document.addEventListener('click', function (e) {
  var t = e.target.closest && e.target.closest('[data-aksi-shell]'); if (!t) return;
  e.preventDefault();
  var a = t.getAttribute('data-aksi-shell');
  if (a === 'keluar') Sesi.keluar(); else if (a === 'notif') Shell.notif(t); else if (a === 'profil') Shell.profil(t); else if (a === 'lainnya') Shell.lainnya(t); else if (a === 'cari') Shell.cari(t);
  else if (a === 'catat') Hal.iuran.modalCatat();
});
