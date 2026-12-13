/* hal-kegiatan.js — Kegiatan lingkungan: kalender bulanan, acara mendatang, detail, kehadiran per KK, dokumentasi foto. */
'use strict';
var Hal = window.Hal || {};
Hal.kegiatan = {
  bisaBuat: function () { return Sesi.adalah('Admin', 'Koordinator'); },
  modal: function (k, tglAwal) {
    k = k || { Tanggal: tglAwal || F.hariIni(), Jam: '07:00', Pengingat_H_Minus: 1, Target_Blok: [] };
    var app = Sesi.boot.app, kor = Sesi.adalah('Koordinator'), blok = kor ? Sesi.boot.me.blok : app.blok, admin = Sesi.adalah('Admin');
    var m = UI.modal({ judul: k.ID_Kegiatan ? 'Ubah Kegiatan' : 'Buat Kegiatan', kelas: 'lebar', isi: '<form class="form" novalidate>' +
      '<div class="f2">' + UI.isian({ k: 'Judul', label: 'Judul kegiatan', nilai: k.Judul, wajib: 1, ph: 'mis. Kerja Bakti Blok A–C' }) + UI.isian({ k: 'Kategori', label: 'Kategori', tipe: 'select', opsi: app.kategoriKegiatan, nilai: k.Kategori }) + '</div>' +
      '<div class="f3">' + UI.isian({ k: 'Tanggal', label: 'Tanggal', tipe: 'date', nilai: k.Tanggal, wajib: 1 }) + UI.isian({ k: 'Jam', label: 'Jam mulai', tipe: 'time', nilai: k.Jam, wajib: 1 }) + UI.isian({ k: 'Jam_Selesai', label: 'Jam selesai', tipe: 'time', nilai: k.Jam_Selesai }) + '</div>' +
      UI.isian({ k: 'Lokasi', label: 'Lokasi', nilai: k.Lokasi, wajib: 1, ph: 'mis. Lapangan RW' }) + UI.isian({ k: 'Deskripsi', label: 'Deskripsi', tipe: 'textarea', nilai: k.Deskripsi, attr: ' style="min-height:80px"' }) +
      '<div class="isian" data-f="Target_Blok"><span class="lbl">Blok sasaran ' + (kor ? '' : '<small>(kosongkan = semua warga)</small>') + '</span><div class="baris">' + blok.map(function (b) { return '<label class="chip" style="cursor:pointer;padding:6px 12px"><input type="checkbox" data-multi name="Target_Blok" value="' + esc(b) + '"' + ((k.Target_Blok || []).indexOf(b) >= 0 || (kor && !(k.Target_Blok || []).length) ? ' checked' : '') + ' style="accent-color:var(--primer)"> Blok ' + esc(b) + '</label>'; }).join('') + '</div></div>' +
      '<div class="f2">' + UI.isian({ k: 'Pengingat_H_Minus', label: 'Pengingat otomatis via WA', tipe: 'select', opsi: [{ v: 0, l: 'Tidak ada' }, { v: 1, l: 'H-1 (sehari sebelum)' }, { v: 2, l: 'H-2' }, { v: 3, l: 'H-3' }], nilai: k.Pengingat_H_Minus }) +
      UI.isian({ k: 'Iuran_Khusus', label: 'Iuran khusus kegiatan (Rp, opsional)', tipe: 'number', nilai: k.Iuran_Khusus || '', attr: ' min="0"' }) + '</div>' +
      (admin && !k.ID_Kegiatan ? UI.isian({ k: 'terbitIuran', tipe: 'sakelar', label: 'Terbitkan tagihan iuran khusus', bantuan: 'Membuat tagihan sekali bayar untuk KK sasaran (jatuh tempo = tanggal kegiatan)', nilai: false }) : '') + '</form>',
      kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">' + ik('check') + ' Simpan</button>' });
    m.on('simpan', function (b) {
      var f = $('form', m.el), d = UI.bacaForm(f); d.ID_Kegiatan = k.ID_Kegiatan || ''; d.Status = k.Status || 'Terjadwal';
      UI.sibuk(b, T('kegiatan.simpan', d)).then(function (r) { m.tutup(true); UI.toast('Kegiatan tersimpan' + (r.tagihan ? ' · ' + r.tagihan + ' tagihan iuran terbit' : ''), 'sukses'); location.hash = '#/kegiatan/' + encodeURIComponent(r.id); Router.muatUlang(); }, function (er) { UI.galat(er, f); });
    });
  },
  kalender: function (list, bulan) {
    var y = +bulan.slice(0, 4), mo = +bulan.slice(5, 7) - 1, awal = new Date(y, mo, 1), mulai = (awal.getDay() + 6) % 7, hariIni = F.hariIni(), sel = [], perTgl = {};
    list.forEach(function (k) { if (k.Status !== 'Batal') (perTgl[k.Tanggal] = perTgl[k.Tanggal] || []).push(k); });
    for (var i = 0; i < 42; i++) {
      var d = new Date(y, mo, 1 - mulai + i), t = d.getFullYear() + '-' + F.dua(d.getMonth() + 1) + '-' + F.dua(d.getDate()), ev = perTgl[t] || [];
      if (i >= 35 && d.getMonth() !== mo) break;
      sel.push('<div class="sel' + (d.getMonth() !== mo ? ' luar' : '') + (t === hariIni ? ' hari-ini' : '') + (d.getDay() === 0 ? ' minggu' : '') + '" data-aksi="tgl" data-t="' + t + '" role="button" tabindex="0" aria-label="' + esc(F.tglPanjang(t) + (ev.length ? ', ' + ev.length + ' kegiatan' : '')) + '"><span class="tg">' + d.getDate() + '</span>' +
        (t === hariIni ? '<span class="kecil" style="color:var(--primer-gelap);font-weight:600">Hari ini</span>' : '') + ev.slice(0, 2).map(function (k) { return '<span class="ev ' + Hal.kelasKategori(k.Kategori) + '" title="' + esc(k.Judul) + '">' + esc(k.Judul) + '</span>'; }).join('') + '</div>');
    }
    return '<div class="kal-h"><h3>' + esc(F.bulan(bulan)) + '</h3><button class="btn-ik" data-aksi="geser" data-n="-1" aria-label="Bulan sebelumnya">' + ik('chevron-left') + '</button><button class="btn-ik" data-aksi="geser" data-n="1" aria-label="Bulan berikutnya">' + ik('chevron-right') + '</button><button class="btn kecil isi-kanan" data-aksi="hariIni">Hari ini</button></div>' +
      '<div class="baris" style="margin-bottom:12px">' + Sesi.boot.app.kategoriKegiatan.slice(0, 4).map(function (c) { return '<span class="chip ' + Hal.kelasKategori(c) + '"><span class="titik"></span>' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<div class="kal">' + ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'].map(function (h) { return '<div class="hari">' + h + '</div>'; }).join('') + sel.join('') + '</div>';
  }
};
Router.daftar('kegiatan', {
  judul: function (r) { return r.sub[0] ? 'Detail Kegiatan' : 'Kegiatan Lingkungan'; },
  muat: function (r) { return r && r.sub && r.sub[0] ? [['kegiatan.detail', { id: r.sub[0] }]] : [['kegiatan.list', {}]]; },
  render: function (ctx) { return ctx.sub[0] ? Hal.kegiatanDetail(ctx) : Hal.kegiatanDaftar(ctx); }
});
Hal.kegiatanDaftar = function (ctx) {
  return Q('kegiatan.list', {}).then(function (list) {
    if (ctx.basi()) return;
    var bulan = HST.kal_bulan || F.bulanIni(), hariIni = F.hariIni(), datang = list.filter(function (k) { return k.Tanggal >= hariIni && k.Status !== 'Batal'; }).slice(0, 6), bisa = Hal.kegiatan.bisaBuat();
    var lalu = list.filter(function (k) { return k.Tanggal < hariIni && k.Status !== 'Batal'; }).reverse().slice(0, 5);
    ctx.el.innerHTML = '<div class="aksi-kepala"><span class="redup">Kelola jadwal kerja bakti, rapat warga, dan perayaan lingkungan.</span><span class="spasi"></span>' + (bisa ? '<button class="btn utama" data-aksi="buat">' + ik('plus') + ' Buat Kegiatan</button>' : '') + '</div>' +
      '<div class="dua-panel"><div class="kartu">' + Hal.kegiatan.kalender(list, bulan) + '</div><div class="kolom"><div class="baris"><h3 style="font-size:20px">Acara Mendatang</h3><span class="chip toska isi-kanan">' + datang.length + ' AGENDA</span></div>' +
      (datang.length ? datang.map(function (k) {
        var d = F.keDate(k.Tanggal);
        return '<div class="kartu padat"><a href="#/kegiatan/' + encodeURIComponent(k.ID_Kegiatan) + '" class="baris" style="text-decoration:none;flex-wrap:nowrap;align-items:flex-start"><span class="tgl-kotak ' + Hal.kelasKategori(k.Kategori) + '"><b>' + d.getDate() + '</b><small>' + BLN[d.getMonth()].toUpperCase() + '</small></span><span style="min-width:0"><span class="chip ' + Hal.kelasKategori(k.Kategori) + '">' + esc(k.Kategori) + '</span><b class="tebal" style="display:block;font-size:16px;margin:6px 0">' + esc(k.Judul) + '</b>' +
          '<span class="meta"><span>' + ik('clock') + esc(k.Jam + (k.Jam_Selesai ? ' – ' + k.Jam_Selesai : '') + ' ' + Sesi.boot.app.zona) + '</span><span>' + ik('map-pin') + esc(k.Lokasi) + '</span></span></span></a>' +
          (k.bisaUbah ? '<label class="cek" style="justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px solid var(--garis)"><span>Ingatkan H-' + (k.Pengingat_H_Minus || 1) + ' via WA</span><span class="sakelar"><input type="checkbox" data-ingat="' + esc(k.ID_Kegiatan) + '"' + (k.Pengingat_H_Minus ? ' checked' : '') + '><span></span></span></label>' : '') + '</div>';
      }).join('') : '<div class="kartu">' + UI.kosong('Belum ada agenda mendatang.', 'calendar-plus') + '</div>') +
      (lalu.length ? '<div class="kartu padat"><div class="label-k" style="margin-bottom:6px">Kegiatan terakhir</div><div class="daftar">' + lalu.map(function (k) { return '<a class="item" href="#/kegiatan/' + encodeURIComponent(k.ID_Kegiatan) + '" style="text-decoration:none"><span class="isi"><b>' + esc(k.Judul) + '</b><small class="redup">' + esc(F.tgl(k.Tanggal)) + ' · ' + k.hadir + ' KK hadir</small></span>' + chipStatus(k.Status) + '</a>'; }).join('') + '</div></div>' : '') + '</div></div>';
    ctx.aksi({
      buat: function () { Hal.kegiatan.modal(); },
      geser: function (t) { HST.kal_bulan = F.geserBulan(bulan, +t.getAttribute('data-n')); Router.tampilkan(true); },
      hariIni: function () { HST.kal_bulan = F.bulanIni(); Router.tampilkan(true); },
      tgl: function (t) {
        var tg = t.getAttribute('data-t'), ev = list.filter(function (k) { return k.Tanggal === tg && k.Status !== 'Batal'; });
        if (ev.length === 1) location.hash = '#/kegiatan/' + encodeURIComponent(ev[0].ID_Kegiatan);
        else if (ev.length > 1) { var mm = UI.bukaMenu(t, ev.map(function (k) { return '<button data-k="' + esc(k.ID_Kegiatan) + '">' + ik('calendar-days') + esc(k.Judul) + '</button>'; }).join('')); mm.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) { UI.tutupMenu(); location.hash = '#/kegiatan/' + encodeURIComponent(b.getAttribute('data-k')); } }); }
        else if (bisa && tg >= F.hariIni()) Hal.kegiatan.modal(null, tg);
      }
    });
    ctx.on('change', '[data-ingat]', function (e, inp) {
      var k = list.filter(function (x) { return x.ID_Kegiatan === inp.getAttribute('data-ingat'); })[0], d = Object.assign({}, k, { Pengingat_H_Minus: inp.checked ? 1 : 0 });
      T('kegiatan.simpan', d).then(function () { UI.toast(inp.checked ? 'Pengingat WA H-1 aktif' : 'Pengingat WA dimatikan', 'sukses'); }, function (er) { inp.checked = !inp.checked; UI.galat(er); });
    });
  });
};
Hal.kegiatanDetail = function (ctx) {
  var id = ctx.sub[0];
  return Q('kegiatan.detail', { id: id }).then(function (d) {
    if (ctx.basi()) return;
    var k = d.kegiatan, pengurus = !Sesi.adalah('Warga'), tab = ctx.q.tab || (pengurus && k.Tanggal <= F.hariIni() ? 'hadir' : 'ringkas'), ubahan = HST['hadir_' + id] || (HST['hadir_' + id] = {});
    var isiH = function (r) { return ubahan[r.ID_KK] !== undefined ? ubahan[r.ID_KK] : r.status; };
    var hitung = function () { var c = { Hadir: 0, Izin: 0, 'Tidak Hadir': 0 }; d.daftar.forEach(function (r) { var s = isiH(r); if (c[s] !== undefined) c[s]++; }); return c; };
    var c = hitung(), sasaran = d.daftar.length, persen = sasaran ? Math.round(c.Hadir / sasaran * 100) : 0;
    var kepala = '<a href="#/kegiatan" class="baris" style="margin-bottom:12px">' + ik('arrow-left', 'k') + ' Kembali ke Kegiatan Lingkungan</a>' +
      '<div class="kartu" style="margin-bottom:18px"><div class="baris" style="align-items:flex-start"><div style="flex:1;min-width:240px"><div class="baris"><h2 style="font-size:22px">' + esc(k.Judul) + '</h2>' + chipStatus(k.Status) + '<span class="chip ' + Hal.kelasKategori(k.Kategori) + '">' + esc(k.Kategori) + '</span></div>' +
      '<div class="meta" style="margin-top:10px"><span>' + ik('calendar-days') + esc(F.tglPanjang(k.Tanggal) + ' · ' + k.Jam + (k.Jam_Selesai ? ' – ' + k.Jam_Selesai : '') + ' ' + Sesi.boot.app.zona) + '</span><span>' + ik('map-pin') + esc(k.Lokasi) + '</span><span>' + ik('users') + (k.Target_Blok.length ? 'Blok ' + esc(k.Target_Blok.join(', ')) : 'Semua warga') + '</span></div></div>' +
      (pengurus ? '<div class="kartu padat stat" style="min-width:260px"><span class="ikon-kotak ik-toska">' + ik('users') + '</span><span><span class="label-k">Ringkasan partisipasi</span><div class="tebal" style="font-size:17px">' + c.Hadir + ' dari ' + sasaran + ' KK hadir <span style="color:var(--primer)">(' + persen + '%)</span></div></span></div>' : '') + '</div></div>' +
      '<div class="aksi-kepala"><div class="tabs pil">' + [['ringkas', 'Ringkasan']].concat(pengurus ? [['hadir', 'Kehadiran']] : []).concat([['foto', 'Dokumentasi (' + d.foto.length + ')']]).map(function (t) { return '<a class="tab' + (t[0] === tab ? ' aktif' : '') + '" href="#/kegiatan/' + encodeURIComponent(id) + '?tab=' + t[0] + '">' + t[1] + '</a>'; }).join('') + '</div><span class="spasi"></span>' +
      (tab === 'hadir' && d.daftar.length ? '<button class="btn" data-aksi="rekap">' + ik('download') + ' Unduh Rekap</button><button class="btn utama" data-aksi="simpanHadir" disabled>' + ik('check') + ' Simpan kehadiran</button>' : '') +
      (tab === 'foto' && Hal.kegiatan.bisaBuat() ? '<label class="btn utama" style="position:relative">' + ik('camera') + ' Unggah foto<input type="file" accept="image/*" multiple data-foto style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>' : '') + '</div>';
    var isi = '';
    if (tab === 'ringkas') {
      isi = '<div class="grid g2"><div class="kartu"><div class="kartu-h"><h3>Tentang kegiatan</h3>' + (k.bisaUbah ? '<div class="kanan"><button class="btn kecil" data-aksi="ubah">' + ik('pencil', 'k') + ' Ubah</button><button class="btn kecil bahaya" data-aksi="hapus">' + ik('trash-2', 'k') + ' ' + (k.hadir + k.izin + k.tidak ? 'Batalkan' : 'Hapus') + '</button></div>' : '') + '</div>' +
        '<p style="white-space:pre-line;margin:0">' + esc(k.Deskripsi || 'Tidak ada deskripsi.') + '</p><div class="daftar" style="margin-top:14px">' +
        '<div class="item">' + ik('bell') + '<span class="isi">Pengingat WA</span><b class="tebal">' + (k.Pengingat_H_Minus ? 'H-' + k.Pengingat_H_Minus : 'Tidak ada') + '</b></div>' +
        (k.Iuran_Khusus ? '<div class="item">' + ik('banknote') + '<span class="isi">Iuran khusus</span><b class="tebal">' + F.rp(k.Iuran_Khusus) + '</b></div>' : '') + '</div></div>' +
        '<div class="kartu"><div class="kartu-h"><h3>' + (pengurus ? 'Rekap kehadiran' : 'Kehadiran Anda') + '</h3></div>' + (pengurus ? Grafik.batangH([{ label: 'Hadir', nilai: sasaran ? c.Hadir / sasaran * 100 : 0, teks: c.Hadir + ' KK', warna: '--g1' }, { label: 'Izin', nilai: sasaran ? c.Izin / sasaran * 100 : 0, teks: c.Izin + ' KK', warna: '--g2' }, { label: 'Tidak hadir', nilai: sasaran ? c['Tidak Hadir'] / sasaran * 100 : 0, teks: c['Tidak Hadir'] + ' KK', warna: '--g4' }]) + '<p class="redup kecil">Batang menunjukkan porsi dari ' + sasaran + ' KK sasaran.</p>'
          : (d.saya ? chipStatus(d.saya) : '<p class="redup">Belum dicatat oleh koordinator.</p>')) + '</div></div>';
    } else if (tab === 'hadir') {
      isi = '<div class="grid g4 stat2" style="margin-bottom:18px">' + Hal.stat('Hadir', c.Hadir + ' <small class="redup" style="font-size:14px">KK</small>', 'circle-check', 'sukses') + Hal.stat('Izin', c.Izin + ' <small class="redup" style="font-size:14px">KK</small>', 'mail-open', 'oranye') +
        Hal.stat('Tidak hadir', c['Tidak Hadir'] + ' <small class="redup" style="font-size:14px">KK</small>', 'circle-x', 'merah') + Hal.stat('Tingkat partisipasi', persen + '%', 'trending-up', 'toska') + '</div>' +
        '<div class="kartu tanpa-p">' + UI.tabel({
          id: 'hadir_' + id, data: d.daftar, satuan: 'KK', perHal: 15, cari: function (r) { return r.nama + ' ' + r.Blok + '-' + r.No_Rumah; }, cariPh: 'Cari nama kepala keluarga…',
          filter: [{ k: 'blok', label: 'Semua blok', opsi: (k.Target_Blok.length ? k.Target_Blok : Sesi.boot.app.blok).map(function (b) { return { v: b, l: 'Blok ' + b }; }), cocok: function (r, v) { return r.Blok === v; } },
            { k: 'st', label: 'Semua status', opsi: ['Hadir', 'Izin', 'Tidak Hadir', { v: '-', l: 'Belum dicatat' }], cocok: function (r, v) { return v === '-' ? !isiH(r) : isiH(r) === v; } }],
          kolom: [{ k: 'nama', label: 'Nama Kepala Keluarga', html: function (r) { return '<span class="nama">' + avatar(r.nama) + '<b>' + esc(r.nama) + '</b></span>'; } },
            { k: 'rumah', label: 'Blok / No. Rumah', html: function (r) { return esc('Blok ' + r.Blok + ' / ' + r.No_Rumah); } },
            { k: 'cat', label: 'Waktu catat / catatan', html: function (r) { return '<small class="redup">' + esc(r.catatan || (r.waktu ? F.waktu(r.waktu) : '-')) + '</small>'; } },
            { k: 'st', label: 'Status kehadiran', html: function (r) { var s = isiH(r); return '<div class="segmen hadir" data-kk="' + esc(r.ID_KK) + '">' + ['Hadir', 'Izin', 'Tidak Hadir'].map(function (v) { return '<button type="button" data-v="' + v + '"' + (s === v ? ' class="aktif"' : '') + '>' + v + '</button>'; }).join('') + '</div>'; } },
            { k: 'oleh', label: 'Dicatat oleh', html: function (r) { return '<small class="redup">' + esc(r.oleh || '-') + '</small>'; } }],
          kartu: function (r) { var s = isiH(r); return '<span class="isi"><b>' + esc(r.nama) + '</b><small class="redup">Blok ' + esc(r.Blok + '-' + r.No_Rumah) + '</small><div class="segmen hadir" data-kk="' + esc(r.ID_KK) + '" style="margin-top:8px">' + ['Hadir', 'Izin', 'Tidak Hadir'].map(function (v) { return '<button type="button" data-v="' + v + '"' + (s === v ? ' class="aktif"' : '') + '>' + v + '</button>'; }).join('') + '</div></span>'; },
          ekspor: { judul: 'Rekap Kehadiran ' + k.Judul, periode: F.tglPanjang(k.Tanggal), kolom: [{ label: 'Nama', v: function (r) { return r.nama; } }, { label: 'Blok', v: function (r) { return r.Blok; } }, { label: 'No Rumah', v: function (r) { return r.No_Rumah; } }, { label: 'Status', v: function (r) { return isiH(r) || 'Belum dicatat'; } }, { label: 'Catatan', v: function (r) { return r.catatan; } }],
            total: function () { var x = hitung(); return 'Hadir ' + x.Hadir + ' · Izin ' + x.Izin + ' · Tidak hadir ' + x['Tidak Hadir'] + ' dari ' + sasaran + ' KK'; } }
        }) + '</div>';
    } else {
      isi = '<div class="kartu">' + (d.foto.length ? '<div class="foto-grid">' + d.foto.map(function (f) { return '<figure><img src="' + esc(f.thumb) + '" alt="' + esc(f.nama) + '" loading="lazy" data-aksi="lihatFoto" data-id="' + esc(f.id) + '" referrerpolicy="no-referrer">' + (Hal.kegiatan.bisaBuat() ? '<button class="btn-ik" style="background:var(--kaca-kuat)" data-aksi="hapusFoto" data-id="' + esc(f.id) + '" aria-label="Hapus foto">' + ik('trash-2', 'k') + '</button>' : '') + '</figure>'; }).join('') + '</div>' : UI.kosong('Belum ada foto dokumentasi.', 'image')) +
        (d.linkFolder ? '<p style="margin:14px 0 0"><a href="' + esc(d.linkFolder) + '" target="_blank" rel="noopener">' + ik('external-link', 'k') + ' Buka folder Google Drive</a></p>' : '') + '</div>';
    }
    ctx.el.innerHTML = kepala + isi;
    var tombolSimpan = function () { var n = Object.keys(ubahan).length, b = $('[data-aksi=simpanHadir]'); if (b) { b.disabled = !n; b.innerHTML = ik('check') + ' Simpan kehadiran' + (n ? ' (' + n + ')' : ''); } };
    ctx.nanti(tombolSimpan);
    ctx.on('click', '.segmen.hadir button', function (e, b) {
      var kk = b.parentNode.getAttribute('data-kk'), v = b.getAttribute('data-v'), r = d.daftar.filter(function (x) { return x.ID_KK === kk; })[0];
      var baru = isiH(r) === v ? '' : v;
      if (baru === r.status) delete ubahan[kk]; else ubahan[kk] = baru;
      $$('.segmen.hadir[data-kk="' + kk + '"] button').forEach(function (x) { x.classList.toggle('aktif', x.getAttribute('data-v') === baru); });
      tombolSimpan();
    });
    ctx.on('change', '[data-foto]', function (e, inp) {
      var files = Array.prototype.slice.call(inp.files); if (!files.length) return;
      var n = 0; UI.toast('Mengunggah ' + files.length + ' foto…');
      files.reduce(function (p, f) { return p.then(function () { return UI.kompres(f).then(function (dt) { return T('kegiatan.unggahFoto', { id: id, foto: dt, nama: f.name.replace(/\.\w+$/, '') }); }).then(function () { n++; }); }); }, Promise.resolve())
        .then(function () { UI.toast(n + ' foto tersimpan', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er); Router.muatUlang(); });
    });
    ctx.aksi({
      ubah: function () { Hal.kegiatan.modal(k); },
      hapus: function () { UI.tanya('Hapus kegiatan?', 'Kegiatan yang sudah punya catatan kehadiran akan ditandai Batal, bukan dihapus.', { ok: 'Lanjutkan', bahaya: 1 }).then(function (ya) { if (ya) T('kegiatan.hapus', { id: id }).then(function () { UI.toast('Kegiatan diperbarui', 'sukses'); location.hash = '#/kegiatan'; }, UI.galat); }); },
      simpanHadir: function (b) {
        var data = Object.keys(ubahan).map(function (kk) { return { ID_KK: kk, status: ubahan[kk] }; });
        UI.sibuk(b, T('kegiatan.hadir', { id: id, data: data }, { sesudah: [['kegiatan.detail', { id: id }]] })).then(function (r) { HST['hadir_' + id] = {}; UI.toast(r.disimpan + ' kehadiran tersimpan', 'sukses'); Router.muatUlang(); }, UI.galat);
      },
      rekap: function (b) { var cfg = TBL['hadir_' + id]; if (cfg) Alat.eksporTabel(cfg, 'xlsx', b); },
      lihatFoto: function (t) { var fid = t.getAttribute('data-id'); if (/^data:/.test(t.src)) { UI.lihatGambar(t.src, 'Dokumentasi'); return; } Q('kegiatan.foto', { id: fid }, { ttl: 600000 }).then(function (r) { UI.lihatGambar(r.dataUrl, 'Dokumentasi'); }, UI.galat); },
      hapusFoto: function (t) { UI.tanya('Hapus foto?', 'Foto dipindahkan ke sampah Google Drive.', { ok: 'Hapus', bahaya: 1 }).then(function (ya) { if (ya) T('kegiatan.hapusFoto', { id: t.getAttribute('data-id') }).then(function () { Router.muatUlang(); }, UI.galat); }); }
    });
  });
};
