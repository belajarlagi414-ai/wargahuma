/* hal-iuran.js — Iuran: tagihan, terbit multi-bulan, catat bayar, verifikasi bukti (semua-atau-tidak),
   tunggakan + pengingat, pembayaran & kwitansi QR, jenis iuran, potongan. Plus halaman "Iuran" portal warga. */
'use strict';
var Hal = window.Hal || {};
Hal.kwitansi = function (idBayar) {
  return Q('iuran.kwitansi', { id: idBayar }).then(function (k) {
    var m = UI.modal({ judul: 'Kwitansi ' + k.no, kelas: 'lebar', isi:
      '<div class="grid" style="grid-template-columns:minmax(0,1fr) auto;gap:22px;align-items:start">' +
      '<div><div class="label-k">' + esc(k.perumahan) + '</div><h3 style="margin:6px 0 14px">Kwitansi Pembayaran</h3><div class="daftar">' +
      '<div class="item"><span class="isi redup">Tanggal</span><b class="tebal">' + esc(F.tglPanjang(k.tanggal)) + '</b></div>' +
      '<div class="item"><span class="isi redup">Telah terima dari</span><b class="tebal">' + esc(k.nama) + ' (' + esc(k.rumah) + ')</b></div>' +
      '<div class="item"><span class="isi redup">Metode</span><b class="tebal">' + esc(k.metode) + '</b></div>' +
      k.items.map(function (i) { return '<div class="item"><span class="isi">' + esc(i.nama + ' · ' + F.bulan(i.bulan)) + '</span><span class="angka">' + F.rp(i.jumlah) + '</span></div>'; }).join('') +
      '</div><div class="total-kotak" style="margin-top:12px"><span class="tebal">Total</span><span class="nominal-besar angka">' + F.rp(k.total) + '</span></div><p class="redup kecil">Terbilang: ' + esc(Alat.terbilang(k.total)) + '</p></div>' +
      '<div style="text-align:center">' + Alat.qrSvg(Alat.linkPenuh(k.link || ('#/kwitansi/' + k.kode)), 150) + '<div class="redup kecil" style="max-width:160px">Pindai untuk cek keaslian kwitansi</div></div></div>',
      kaki: '<button class="btn" data-aksi="salin">' + ik('copy', 'k') + ' Salin tautan</button><button class="btn utama" data-aksi="pdf">' + ik('file-down', 'k') + ' Unduh PDF</button>' });
    m.on('pdf', function (b) { UI.sibuk(b, Alat.pdfKwitansi(k)).then(function () { UI.toast('Kwitansi diunduh', 'sukses'); }, UI.galat); });
    m.on('salin', function () { var url = Alat.linkPenuh(k.link); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { UI.toast('Tautan kwitansi disalin', 'sukses'); }, function () { prompt('Salin tautan ini:', url); }); });
  }, UI.galat);
};
Hal.iuran = {
  kelola: function () { return Sesi.adalah('Admin', 'Bendahara'); },
  pilihKK: function (rows, nilai) {
    return '<div class="isian" data-f="id_kk"><label>Pilih warga / KK</label><input list="dlKK" name="cariKK" placeholder="Ketik nama atau blok…" autocomplete="off" value="' + esc(nilai || '') + '"><datalist id="dlKK">' +
      rows.filter(function (r) { return r.Aktif; }).map(function (r) { return '<option value="' + esc(r.Nama_Kepala + ' (Blok ' + r.Blok + '-' + r.No_Rumah + ')') + '"></option>'; }).join('') + '</datalist></div>';
  },
  modalCatat: function (idKK, pilihAwal) {
    Q('warga.list', {}).then(function (rows) {
      var label = function (r) { return r.Nama_Kepala + ' (Blok ' + r.Blok + '-' + r.No_Rumah + ')'; }, awal = rows.filter(function (r) { return r.ID_KK === idKK; })[0];
      var st = { kk: awal || null, tagihan: [], pilih: {}, metode: 'Tunai', bukti: '' };
      var m = UI.modal({ judul: 'Catat Pembayaran', isi: '<form class="form" novalidate>' + Hal.iuran.pilihKK(rows, awal ? label(awal) : '') + '<div data-tg></div>' +
        '<div class="isian"><span class="lbl">Metode pembayaran</span><div class="segmen" data-metode><button type="button" class="aktif" data-v="Tunai">Tunai</button><button type="button" data-v="Transfer">Transfer</button></div></div>' +
        '<div class="isian" data-bukti hidden><span class="lbl">Unggah bukti pembayaran (opsional)</span>' + UI.kotakUnggah('Klik atau seret foto bukti bayar (maks. 1 MB)') + '</div>' +
        UI.isian({ k: 'catatan', label: 'Catatan (opsional)', ph: 'mis. dibayar oleh istri' }) + '</form>',
        kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan" disabled>' + ik('check') + ' Simpan Pembayaran</button>' });
      var tg = $('[data-tg]', m.el), tombol = $('[data-aksi=simpan]', m.el);
      var gambar = function () {
        if (!st.kk) { tg.innerHTML = ''; tombol.disabled = true; return; }
        var total = st.tagihan.filter(function (t) { return st.pilih[t.ID_Tagihan]; }).reduce(function (a, t) { return a + t.jumlah; }, 0);
        tg.innerHTML = '<div class="isian"><span class="lbl">Daftar tagihan belum lunas</span>' + (st.tagihan.length ? '<div class="tumpuk" style="gap:8px">' + st.tagihan.map(function (t) {
          return '<label class="baris-cek' + (st.pilih[t.ID_Tagihan] ? ' aktif' : '') + '"><input type="checkbox" class="cek" data-t="' + esc(t.ID_Tagihan) + '"' + (st.pilih[t.ID_Tagihan] ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--primer)"><span>' + esc(t.jenis) + ' · ' + esc(F.bulan(t.Bulan)) + '</span><span class="kanan angka">' + F.rp(t.jumlah) + '</span></label>'; }).join('') + '</div>' : UI.kosong('KK ini tidak punya tagihan yang belum dibayar.', 'badge-check')) + '</div>' +
          (st.tagihan.length ? '<div class="total-kotak"><span>Total pembayaran</span><span class="nominal-besar angka">' + F.rp(total) + '</span></div>' : '');
        tombol.disabled = !total;
      };
      var muatKK = function () {
        if (!st.kk) { gambar(); return; }
        tg.innerHTML = '<p class="redup">Memuat tagihan…</p>';
        Q('iuran.tagihanKK', { id: st.kk.ID_KK }, { ttl: 0 }).then(function (r) { st.tagihan = r.belum; st.pilih = {}; r.belum.forEach(function (t) { if (!pilihAwal || pilihAwal.indexOf(t.ID_Tagihan) >= 0) st.pilih[t.ID_Tagihan] = 1; }); pilihAwal = null; gambar(); }, UI.galat);
      };
      $('[name=cariKK]', m.el).addEventListener('change', function (e) { st.kk = rows.filter(function (r) { return label(r) === e.target.value; })[0] || null; muatKK(); });
      tg.addEventListener('change', function (e) { var t = e.target.getAttribute('data-t'); if (t) { if (e.target.checked) st.pilih[t] = 1; else delete st.pilih[t]; gambar(); } });
      $('[data-metode]', m.el).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.metode = b.getAttribute('data-v'); $$('[data-metode] button', m.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('[data-bukti]', m.el).hidden = st.metode !== 'Transfer'; });
      UI.pasangUnggah(m.el, function (d) { st.bukti = d; });
      m.on('simpan', function (btn) {
        var ids = Object.keys(st.pilih);
        UI.sibuk(btn, T('iuran.catatBayar', { id_kk: st.kk.ID_KK, tagihan: ids, metode: st.metode, bukti: st.metode === 'Transfer' ? st.bukti : '', catatan: $('[name=catatan]', m.el).value })).then(function (r) {
          m.tutup(true); UI.toast('Pembayaran tercatat · ' + r.kwitansi, 'sukses'); Router.muatUlang(); Hal.kwitansi(r.id);
        }, function (er) { UI.galat(er, $('form', m.el)); });
      });
      gambar(); if (st.kk) muatKK();
    });
  },
  modalTerbit: function () {
    var app = Sesi.boot.app, jenis = Sesi.boot.jenis.filter(function (j) { return j.aktif; }), b0 = F.bulanIni(), bulan = [];
    for (var i = -1; i < 12; i++) bulan.push(F.geserBulan(b0, i));
    var m = UI.modal({ judul: 'Terbitkan Tagihan', kelas: 'lebar', isi: '<form class="form" novalidate>' +
      '<div class="isian" data-f="jenis"><span class="lbl">Jenis iuran</span><div class="pilih-kartu">' + jenis.map(function (j) { return '<label class="cek opsi"><input type="checkbox" data-multi name="jenis" value="' + esc(j.id) + '"' + (j.periode === 'Bulanan' ? ' checked' : '') + '><span><b>' + esc(j.nama) + '</b><small>' + F.rp(j.nominal) + ' · ' + esc(j.periode) + '</small></span></label>'; }).join('') + '</div></div>' +
      '<div class="isian" data-f="bulan"><span class="lbl">Bulan (boleh pilih beberapa sekaligus — tetap jadi tagihan terpisah per bulan)</span><div class="baris">' + bulan.map(function (b) { return '<label class="chip" style="cursor:pointer;padding:6px 12px"><input type="checkbox" data-multi name="bulan" value="' + b + '"' + (b === b0 ? ' checked' : '') + ' style="accent-color:var(--primer)"> ' + F.blnPendek(b) + '</label>'; }).join('') + '</div></div>' +
      '<div class="f2"><div class="isian"><span class="lbl">Penerima</span><div class="segmen" data-target><button type="button" class="aktif" data-v="semua">Semua KK aktif</button><button type="button" data-v="blok">Per blok</button></div></div>' +
      UI.isian({ k: 'jatuhTempoHari', label: 'Jatuh tempo (tanggal tiap bulan)', tipe: 'number', nilai: app.jatuhTempo, attr: ' min="1" max="28"' }) + '</div>' +
      '<div class="isian" data-blok hidden><span class="lbl">Pilih blok</span><div class="baris">' + app.blok.map(function (b) { return '<label class="chip" style="cursor:pointer;padding:6px 12px"><input type="checkbox" data-multi name="blok" value="' + esc(b) + '" style="accent-color:var(--primer)"> Blok ' + esc(b) + '</label>'; }).join('') + '</div></div>' +
      '<div data-pratinjau class="kartu padat" style="background:var(--t-toska)"></div></form>',
      kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="terbit" disabled>' + ik('receipt') + ' Terbitkan</button>' });
    var mode = 'semua', pv = $('[data-pratinjau]', m.el), tombol = $('[data-aksi=terbit]', m.el), payload = null;
    var hitung = debounce(function () {
      var d = UI.bacaForm($('form', m.el));
      payload = { jenis: d.jenis, bulan: d.bulan, jatuhTempoHari: +d.jatuhTempoHari, target: mode === 'blok' ? { mode: 'blok', blok: d.blok } : { mode: 'semua' } };
      pv.innerHTML = '<span class="redup">Menghitung pratinjau…</span>'; tombol.disabled = true;
      Q('iuran.pratinjauTerbit', payload, { ttl: 0 }).then(function (r) {
        pv.innerHTML = '<div class="baris"><b class="tebal" style="font-size:16px">' + r.akanDibuat + ' tagihan baru</b><span class="chip">' + r.jumlahKK + ' KK</span><span class="chip">' + r.dilewati + ' sudah ada (dilewati)</span>' + (r.gratis ? '<span class="chip lunas">' + r.gratis + ' gratis (potongan)</span>' : '') + '<b class="isi-kanan tebal angka">' + F.rp(r.total) + '</b></div>' +
          (r.contoh.length ? '<div class="daftar" style="margin-top:8px">' + r.contoh.map(function (c) { return '<div class="item kecil"><span class="isi">' + esc(c.nama + ' · ' + c.rumah) + '<br><small class="redup">' + esc(c.jenis + ' · ' + F.bulan(c.bulan)) + (c.potongan ? ' · potongan ' + F.rp(c.potongan) : '') + '</small></span><span class="angka">' + F.rp(c.jumlah) + '</span></div>'; }).join('') + '</div>' : '');
        tombol.disabled = !r.akanDibuat; tombol.innerHTML = ik('receipt') + ' Terbitkan ' + r.akanDibuat + ' tagihan';
      }, function (er) { pv.innerHTML = '<span style="color:var(--bahaya)">' + esc(er.message) + '</span>'; });
    }, 350);
    $('form', m.el).addEventListener('change', hitung);
    $('[data-target]', m.el).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; mode = b.getAttribute('data-v'); $$('[data-target] button', m.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('[data-blok]', m.el).hidden = mode !== 'blok'; hitung(); });
    m.on('terbit', function (btn) { UI.sibuk(btn, T('iuran.terbit', payload)).then(function (r) { m.tutup(true); UI.toast(r.dibuat + ' tagihan diterbitkan', 'sukses'); Router.muatUlang(); }, UI.galat); });
    hitung();
  },
  modalKoreksi: function (t) {
    var m = UI.modal({ judul: 'Koreksi Tagihan', kelas: 'sempit', isi: '<form class="form"><p class="redup" style="margin:0">' + esc(t.nama + ' · ' + t.jenis + ' · ' + F.bulan(t.Bulan)) + '</p>' +
      UI.isian({ k: 'Nominal', label: 'Nominal', tipe: 'number', nilai: t.Nominal }) + UI.isian({ k: 'Potongan', label: 'Potongan', tipe: 'number', nilai: t.Potongan }) + UI.isian({ k: 'Catatan', label: 'Alasan koreksi', nilai: t.Catatan }) + '</form>',
      kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">Simpan</button>' });
    m.on('simpan', function (b) { var d = UI.bacaForm($('form', m.el)); d.id = t.ID_Tagihan; UI.sibuk(b, T('iuran.ubahNominal', d)).then(function () { m.tutup(true); UI.toast('Tagihan dikoreksi', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, $('form', m.el)); }); });
  },
  modalJenis: function (j) {
    j = j || { aktif: true, periode: 'Bulanan' };
    var m = UI.modal({ judul: j.id ? 'Ubah Jenis Iuran' : 'Tambah Jenis Iuran', isi: '<form class="form">' + UI.isian({ k: 'Nama', label: 'Nama iuran', nilai: j.nama, wajib: 1, ph: 'mis. Iuran Keamanan & Kebersihan' }) +
      '<div class="f2">' + UI.isian({ k: 'Nominal', label: 'Nominal standar (Rp)', tipe: 'number', nilai: j.nominal, wajib: 1 }) + UI.isian({ k: 'Periode', label: 'Periode', tipe: 'select', opsi: ['Bulanan', 'Sekali'], nilai: j.periode }) + '</div>' +
      UI.isian({ k: 'Keterangan', label: 'Keterangan', nilai: j.ket }) + UI.isian({ k: 'Aktif', tipe: 'sakelar', label: 'Aktif', bantuan: 'Jenis aktif & bulanan ikut terbit otomatis tiap tanggal 1', nilai: j.aktif }) + '</form>',
      kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">Simpan</button>' });
    m.on('simpan', function (b) { var d = UI.bacaForm($('form', m.el)); d.ID_Jenis = j.id || ''; UI.sibuk(b, T('iuran.jenisSimpan', d, { sesudah: [['auth.boot', {}]] })).then(function () { m.tutup(true); return Sesi.muatBoot(); }).then(function () { UI.toast('Jenis iuran tersimpan', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, $('form', m.el)); }); });
  },
  modalPotongan: function () {
    Promise.all([Q('warga.list', {})]).then(function (h) {
      var rows = h[0], label = function (r) { return r.Nama_Kepala + ' (Blok ' + r.Blok + '-' + r.No_Rumah + ')'; };
      var m = UI.modal({ judul: 'Tambah Potongan Khusus', isi: '<form class="form">' + Hal.iuran.pilihKK(rows) +
        '<div class="f2">' + UI.isian({ k: 'ID_Jenis', label: 'Berlaku untuk', tipe: 'select', opsi: [{ v: 'Semua', l: 'Semua jenis iuran' }].concat(Sesi.boot.jenis.map(function (j) { return { v: j.id, l: j.nama }; })) }) +
        UI.isian({ k: 'Tipe', label: 'Tipe potongan', tipe: 'select', opsi: [{ v: 'Persen', l: 'Persen (%)' }, { v: 'Nominal', l: 'Nominal (Rp)' }, { v: 'Gratis', l: 'Gratis (100%)' }] }) + '</div>' +
        UI.isian({ k: 'Nilai', label: 'Nilai', tipe: 'number', bantuan: 'Persen 1–100 atau nominal rupiah; abaikan bila Gratis' }) + UI.isian({ k: 'Alasan', label: 'Alasan', wajib: 1, ph: 'mis. lansia, rumah kosong, pengurus' }) + '</form>',
        kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">Simpan</button>' });
      m.on('simpan', function (b) {
        var d = UI.bacaForm($('form', m.el)), kk = rows.filter(function (r) { return label(r) === d.cariKK; })[0];
        if (!kk) { UI.galatForm($('form', m.el), { id_kk: 'Pilih KK dari daftar' }); return; }
        d.ID_KK = kk.ID_KK; UI.sibuk(b, T('iuran.potonganSimpan', d)).then(function () { m.tutup(true); UI.toast('Potongan tersimpan · berlaku untuk tagihan yang terbit berikutnya', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, $('form', m.el)); });
      });
    });
  }
};

Router.daftar('iuran', {
  judul: 'Iuran Perumahan', kerangka: 'tabel',
  muat: function (r) {
    var q = (r && r.q) || {}, tab = q.tab || 'tagihan', bulan = q.bulan || HST.iuran_bulan || F.bulanIni(), bb = HST.bayar_bulan || F.bulanIni();
    return { tagihan: [['iuran.tagihan', { bulan: bulan }]], verifikasi: [['iuran.antrean', {}]], tunggakan: [['iuran.tunggakan', {}]], pembayaran: [['iuran.pembayaran', { dari: bb + '-01', sampai: bb + '-31' }]], potongan: [['iuran.potonganList', {}]] }[tab] || [];
  },
  render: function (ctx) {
    var kelola = Hal.iuran.kelola(), admin = Sesi.adalah('Admin'), tabs = [['tagihan', 'Tagihan']];
    if (kelola) tabs.push(['verifikasi', 'Verifikasi']);
    tabs.push(['tunggakan', 'Tunggakan'], ['pembayaran', 'Pembayaran']);
    if (kelola) tabs.push(['jenis', 'Jenis Iuran'], ['potongan', 'Potongan']);
    var tab = ctx.q.tab && tabs.some(function (t) { return t[0] === ctx.q.tab; }) ? ctx.q.tab : 'tagihan', bulan = ctx.q.bulan || HST.iuran_bulan || F.bulanIni();
    HST.iuran_bulan = bulan;
    var nVer = (Sesi.boot.badge || {}).verifikasi || 0;
    var kepala = '<div class="aksi-kepala"><div class="tabs">' + tabs.map(function (t) { return '<a class="tab' + (t[0] === tab ? ' aktif' : '') + '" href="#/iuran?tab=' + t[0] + '">' + t[1] + (t[0] === 'verifikasi' && nVer ? ' <b class="lencana">' + nVer + '</b>' : '') + '</a>'; }).join('') + '</div><span class="spasi"></span>' +
      (tab === 'tagihan' ? '<input type="month" value="' + bulan + '" data-bulan aria-label="Pilih bulan" style="width:auto;border-radius:999px">' : '') +
      (kelola ? '<button class="btn utama" data-aksi="terbit">' + ik('plus') + ' Terbitkan Tagihan</button>' : '') + '</div>';
    ctx.on('change', '[data-bulan]', function (e, t) { if (t.value) location.hash = '#/iuran?tab=tagihan&bulan=' + t.value; });
    ctx.aksi({ terbit: function () { Hal.iuran.modalTerbit(); } });
    var render = Hal.iuranTab[tab];
    return render(ctx, kepala, bulan);
  }
});
Hal.iuranTab = {
  tagihan: function (ctx, kepala, bulan) {
    return Q('iuran.tagihan', { bulan: bulan }).then(function (rows) {
      if (ctx.basi()) return;
      var kelola = Hal.iuran.kelola(), admin = Sesi.adalah('Admin'), hit = { Lunas: 0, 'Menunggu Verifikasi': 0, Belum: 0 };
      rows.forEach(function (r) { hit[r.Status] = (hit[r.Status] || 0) + 1; });
      var kk = {}; rows.forEach(function (r) { kk[r.ID_KK] = 1; });
      var tabel = UI.tabel({
        id: 'tagihan', data: rows, satuan: 'tagihan', perHal: 12, cari: function (r) { return r.nama + ' ' + r.Blok + '-' + r.No_Rumah + ' ' + r.jenis; }, cariPh: 'Cari nama KK atau rumah…',
        filter: [{ k: 'status', label: 'Semua status', opsi: [{ v: 'Belum', l: 'Belum bayar' }, { v: 'Menunggu Verifikasi', l: 'Menunggu verifikasi' }, { v: 'Lunas', l: 'Lunas' }], cocok: function (r, v) { return r.Status === v; } },
          { k: 'blok', label: 'Semua blok', opsi: Sesi.boot.app.blok.map(function (b) { return { v: b, l: 'Blok ' + b }; }), cocok: function (r, v) { return r.Blok === v; } },
          { k: 'jenis', label: 'Semua jenis', opsi: Sesi.boot.jenis.map(function (j) { return { v: j.id, l: j.nama }; }), cocok: function (r, v) { return r.ID_Jenis === v; } }],
        urutAwal: 'kk',
        kolom: [{ k: 'kk', label: 'KK', urut: function (r) { return r.Blok + F.dua(+r.No_Rumah || 0) + r.nama; }, html: function (r) { return '<b class="tebal">' + esc(r.nama) + '</b>'; } },
          { k: 'blok', label: 'Blok', html: function (r) { return esc(r.Blok + '-' + r.No_Rumah); } },
          { k: 'jenis', label: 'Jenis', html: function (r) { return esc(r.jenis) + (r.Potongan ? '<br><small class="redup">potongan ' + F.rp(r.Potongan) + '</small>' : ''); } },
          { k: 'bulan', label: 'Bulan', html: function (r) { return esc(F.bulan(r.Bulan)); } },
          { k: 'nom', label: 'Nominal', kanan: 1, urut: function (r) { return r.jumlah; }, html: function (r) { return '<b class="tebal angka">' + F.rp(r.jumlah) + '</b>'; } },
          { k: 'status', label: 'Status', html: function (r) { return chipStatus(r.Status); } },
          { k: 'aksi', label: 'Aksi', kanan: 1, html: function (r) {
            if (r.Status === 'Lunas' && r.ID_Bayar) return '<button class="btn kecil" data-aksi="kwitansi" data-id="' + esc(r.ID_Bayar) + '">' + ik('receipt', 'k') + ' Kwitansi</button>';
            if (r.Status === 'Menunggu Verifikasi' && kelola) return '<a class="btn kecil" href="#/iuran?tab=verifikasi">Periksa bukti</a>';
            if (r.Status === 'Belum' && kelola) return '<span class="baris" style="justify-content:flex-end;flex-wrap:nowrap"><button class="btn kecil utama" data-aksi="catat" data-kk="' + esc(r.ID_KK) + '" data-t="' + esc(r.ID_Tagihan) + '">Catat Bayar</button><button class="btn-ik" data-aksi="lain" data-t="' + esc(r.ID_Tagihan) + '" aria-label="Aksi lain">' + ik('ellipsis') + '</button></span>';
            return '';
          } }],
        kartu: function (r) { return '<span class="isi"><b>' + esc(r.nama) + '</b><small class="redup">' + esc(r.Blok + '-' + r.No_Rumah + ' · ' + r.jenis) + '</small></span><span class="kanan"><b class="angka">' + F.rp(r.jumlah) + '</b>' + chipStatus(r.Status) + '</span>'; },
        klik: function (r) { if (r.Status === 'Belum' && Hal.iuran.kelola()) Hal.iuran.modalCatat(r.ID_KK, [r.ID_Tagihan]); else if (r.ID_Bayar && r.Status === 'Lunas') Hal.kwitansi(r.ID_Bayar); else location.hash = '#/warga/' + encodeURIComponent(r.ID_KK); },
        ekspor: { judul: 'Tagihan ' + F.bulan(bulan), periode: F.bulan(bulan), kolom: [{ label: 'Nama KK', v: function (r) { return r.nama; } }, { label: 'Blok', v: function (r) { return r.Blok + '-' + r.No_Rumah; } }, { label: 'Jenis', v: function (r) { return r.jenis; } },
          { label: 'Bulan', v: function (r) { return F.bulan(r.Bulan); } }, { label: 'Nominal', v: function (r) { return r.Nominal; } }, { label: 'Potongan', v: function (r) { return r.Potongan; } }, { label: 'Jumlah', v: function (r) { return r.jumlah; } }, { label: 'Status', v: function (r) { return r.Status; } }, { label: 'Tgl Lunas', v: function (r) { return r.Tgl_Lunas; } }],
          total: function (rs) { return 'Total: ' + F.rp(rs.reduce(function (a, r) { return a + r.jumlah; }, 0)) + ' · Lunas: ' + F.rp(rs.filter(function (r) { return r.Status === 'Lunas'; }).reduce(function (a, r) { return a + r.jumlah; }, 0)); } }
      });
      ctx.el.innerHTML = kepala + '<div class="kartu tanpa-p"><div class="kartu-h" style="padding:22px 24px 0"><div><h3>Daftar Tagihan Warga</h3><div class="sub">Periode ' + esc(F.bulan(bulan)) + ' · ' + Object.keys(kk).length + ' kepala keluarga</div></div>' +
        '<div class="kanan"><span class="chip lunas">' + (hit.Lunas || 0) + ' Lunas</span><span class="chip menunggu">' + (hit['Menunggu Verifikasi'] || 0) + ' Menunggu</span><span class="chip belum">' + (hit.Belum || 0) + ' Belum Bayar</span></div></div>' +
        (rows.length ? tabel : UI.kosong('Belum ada tagihan untuk ' + F.bulan(bulan) + '.' + (Hal.iuran.kelola() ? ' Tekan "Terbitkan Tagihan".' : ''), 'receipt')) + '</div>';
      ctx.aksi({
        catat: function (t) { Hal.iuran.modalCatat(t.getAttribute('data-kk'), [t.getAttribute('data-t')]); },
        kwitansi: function (t) { Hal.kwitansi(t.getAttribute('data-id')); },
        lain: function (t) {
          var r = rows.filter(function (x) { return x.ID_Tagihan === t.getAttribute('data-t'); })[0];
          var mm = UI.bukaMenu(t, '<button data-x="koreksi">' + ik('pencil') + 'Koreksi nominal</button>' + (admin ? '<button data-x="batal">' + ik('ban') + 'Batalkan tagihan</button>' : '') + '<button data-x="kk">' + ik('user') + 'Lihat data KK</button>');
          mm.addEventListener('click', function (e) {
            var x = e.target.closest('[data-x]'); if (!x) return; UI.tutupMenu();
            var a = x.getAttribute('data-x');
            if (a === 'koreksi') Hal.iuran.modalKoreksi(r);
            if (a === 'kk') location.hash = '#/warga/' + encodeURIComponent(r.ID_KK);
            if (a === 'batal') UI.tanya('Batalkan tagihan?', esc(r.nama + ' · ' + r.jenis + ' ' + F.bulan(r.Bulan)) + '. Hanya tagihan yang belum dibayar yang bisa dibatalkan.', { ok: 'Batalkan', bahaya: 1 }).then(function (ya) { if (ya) T('iuran.batal', { ids: [r.ID_Tagihan] }).then(function (h) { UI.toast(h.dibatalkan ? 'Tagihan dibatalkan' : 'Tagihan tidak bisa dibatalkan', h.dibatalkan ? 'sukses' : 'galat'); Router.muatUlang(); }, UI.galat); });
          });
        }
      });
    });
  },
  /** v1.1: hasil baca AI pada kartu verifikasi (catatan untuk Bendahara; keputusan tetap di tombol Setujui/Tolak). */
  kotakAI: function (b) {
    var h = b.aiHasil || {}, st = b.aiStatus, id = esc(b.ID_Bayar);
    var tombol = function (l) { return b.adaBukti ? '<button class="btn kecil" data-aksi="bacaAI" data-id="' + id + '">' + ik('scan-text', 'k') + ' ' + l + '</button>' : ''; };
    if (!st) return '<div class="ai-kotak"><div class="baris"><span class="chip">' + ik('scan-text', 'k') + ' Belum dibaca AI</span><span class="isi-kanan">' + tombol('Baca dengan AI') + '</span></div></div>';
    var chip = st === 'Cocok' ? '<span class="chip lunas">' + ik('badge-check', 'k') + ' AI: cocok</span>' : st === 'Gagal' ? '<span class="chip belum">' + ik('circle-x', 'k') + ' AI gagal membaca</span>' : '<span class="chip menunggu">' + ik('triangle-alert', 'k') + ' AI: perlu dicek</span>';
    var baca = h.nominal ? [F.rp(h.nominal), h.tanggal ? F.tgl(h.tanggal) + (h.jam ? ' ' + h.jam : '') : '', [h.bank, h.pengirim].filter(Boolean).join(' '), (h.tujuan || h.rek || h.penerima) ? '→ ' + [h.tujuan, h.rek, h.penerima].filter(Boolean).join(' ') : '', h.ref ? 'ref ' + h.ref : ''].filter(Boolean).join(' · ') : '';
    return '<div class="ai-kotak ' + (st === 'Cocok' ? 'ai-ok' : st === 'Gagal' ? 'ai-bad' : 'ai-cek') + '"><div class="baris">' + chip + '<span class="isi-kanan">' + tombol('Baca ulang') + '</span></div>' +
      (baca ? '<div class="kecil" style="margin-top:8px"><b class="tebal">Terbaca:</b> ' + esc(baca) + '</div>' : '') +
      (b.aiCatatan ? '<div class="kecil redup" style="margin-top:4px">' + esc(b.aiCatatan) + '</div>' : '') +
      (h.penyedia ? '<div class="kecil redup" style="margin-top:4px">' + esc(h.penyedia + (h.model ? ' · ' + h.model : '') + (h.yakin ? ' · keyakinan ' + Math.round(h.yakin * 100) + '%' : '')) + '</div>' : '') + '</div>';
  },
  verifikasi: function (ctx, kepala) {
    return Q('iuran.antrean', {}).then(function (rows) {
      if (ctx.basi()) return;
      Sesi.boot.badge.verifikasi = rows.length; Shell.badge();
      ctx.el.innerHTML = kepala + '<div class="baris" style="margin-bottom:18px"><div><h2 style="font-size:24px">Verifikasi Bukti Transfer</h2><p class="redup" style="margin:4px 0 0">Satu bukti bisa melunasi beberapa tagihan. Setujui = semua tagihan di bukti itu lunas & kwitansi terbit.</p></div><span class="chip menunggu isi-kanan" style="padding:8px 16px;font-size:13px">' + rows.length + ' menunggu verifikasi</span></div>' +
        (rows.length ? '<div class="grid g3">' + rows.map(function (b) {
          return '<div class="kartu padat" data-kartu="' + esc(b.ID_Bayar) + '"><div class="bukti-kotak" data-aksi="lihat" data-id="' + esc(b.ID_Bayar) + '"><span class="tgl">' + esc(F.tgl(b.Tanggal)) + '</span>' + ik('receipt', 'xl') + '<span class="kecil" style="margin-top:6px">Ketuk untuk melihat bukti · ' + esc(b.ID_Bayar) + '</span></div>' +
            '<h3 style="font-size:16px;margin:14px 0 4px">' + esc(b.nama) + ' · ' + esc(b.rumah) + '</h3><div class="redup kecil">' + b.tagihan.map(function (t) { return esc(t.nama + ' · ' + F.blnPendek(t.bulan)); }).join('<br>') + '</div>' +
            '<div class="nominal-besar angka" style="margin:12px 0 4px">' + F.rp(b.Total) + '</div>' + (b.Total !== b.totalTagihan ? '<div class="kecil" style="color:var(--peringatan)">Total tagihan ' + F.rp(b.totalTagihan) + ' · selisih ' + F.rp(b.Total - b.totalTagihan) + '</div>' : '') +
            (b.Catatan ? '<div class="redup kecil">Catatan: ' + esc(b.Catatan) + '</div>' : '') + Hal.iuranTab.kotakAI(b) +
            '<div data-tolak hidden style="margin-top:12px"><textarea placeholder="Masukkan alasan penolakan…" style="min-height:70px"></textarea></div>' +
            '<div class="baris" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--garis);flex-wrap:nowrap" data-tombol><button class="btn utama blok" data-aksi="setuju" data-id="' + esc(b.ID_Bayar) + '">Setujui</button><button class="btn bahaya blok" data-aksi="tolak" data-id="' + esc(b.ID_Bayar) + '">Tolak</button></div></div>';
        }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Tidak ada bukti transfer yang menunggu. Semua sudah diverifikasi 🎉', 'badge-check') + '</div>');
      ctx.aksi({
        lihat: function (t) { var id = t.getAttribute('data-id'); UI.sibuk(null, Q('iuran.bukti', { id: id }, { ttl: 300000 })).then(function (r) { UI.lihatGambar(r.dataUrl, 'Bukti transfer ' + id); }, UI.galat); },
        bacaAI: function (t) {
          UI.sibuk(t, T('iuran.bacaBukti', { id: t.getAttribute('data-id'), ulang: true })).then(function (r) { UI.toast(r.pesan, r.status === 'lunas' ? 'sukses' : r.status === 'gagal' ? 'galat' : ''); Router.muatUlang(); }, UI.galat);
        },
        setuju: function (t) {
          var id = t.getAttribute('data-id');
          UI.sibuk(t, T('iuran.verifikasi', { id: id, setuju: true })).then(function (r) { UI.toast('Disetujui · kwitansi ' + r.kwitansi + ' terbit', 'sukses'); Router.muatUlang(); }, UI.galat);
        },
        tolak: function (t) {
          var k = t.closest('[data-kartu]'), area = $('[data-tolak]', k), id = t.getAttribute('data-id');
          if (area.hidden) { area.hidden = false; $('textarea', area).focus(); $('[data-tombol]', k).innerHTML = '<button class="btn bahaya isi blok" data-aksi="kirimTolak" data-id="' + esc(id) + '">Kirim Penolakan</button><button class="btn" data-aksi="batalTolak">Batal</button>'; }
        },
        batalTolak: function () { Router.tampilkan(true); },
        kirimTolak: function (t) {
          var k = t.closest('[data-kartu]'), alasan = $('textarea', k).value.trim();
          if (alasan.length < 5) { UI.toast('Tulis alasan penolakan (minimal 5 huruf).', 'galat'); $('textarea', k).focus(); return; }
          UI.sibuk(t, T('iuran.verifikasi', { id: t.getAttribute('data-id'), setuju: false, alasan: alasan })).then(function () { UI.toast('Bukti ditolak · warga diberi tahu lewat WA', 'sukses'); Router.muatUlang(); }, UI.galat);
        }
      });
    });
  },
  tunggakan: function (ctx, kepala) {
    return Q('iuran.tunggakan', {}).then(function (rows) {
      if (ctx.basi()) return;
      var pilih = HST.tunggak_pilih || (HST.tunggak_pilih = {}), blok = {};
      rows.forEach(function (r) { (blok[r.Blok] = blok[r.Blok] || []).push(r); });
      var total = rows.reduce(function (a, r) { return a + r.total; }, 0);
      var tombol = function () { var n = rows.filter(function (r) { return pilih[r.ID_KK]; }).length; var b = $('[data-aksi=ingatkan]', ctx.el) || $('[data-aksi=ingatkan]'); if (b) { b.disabled = !n; b.innerHTML = ik('send') + ' Kirim pengingat (' + n + ')'; } };
      ctx.el.innerHTML = kepala + '<div class="grid g3" style="margin-bottom:22px">' + Hal.stat('Total tunggakan', F.rpS(total), 'receipt', 'merah') + Hal.stat('KK menunggak', rows.length, 'users', 'oranye') + Hal.stat('Tagihan belum dibayar', rows.reduce(function (a, r) { return a + r.jumlah; }, 0), 'list', 'ungu') + '</div>' +
        '<div class="kartu"><div class="kartu-h"><div><h3>Daftar Tunggakan per Blok</h3><div class="sub">Pengingat dikirim lewat antrean WA bertahap (jeda acak, aman dari blokir).</div></div><div class="kanan"><button class="btn kecil" data-aksi="semua">' + ik('list-checks', 'k') + ' Pilih semua</button><button class="btn utama kecil" data-aksi="ingatkan" disabled>' + ik('send') + ' Kirim pengingat (0)</button></div></div>' +
        (rows.length ? Object.keys(blok).sort().map(function (b) {
          var r = blok[b];
          return '<div style="margin-top:10px"><div class="baris" style="padding:8px 0;border-bottom:1px solid var(--garis)"><b class="tebal">Blok ' + esc(b) + '</b><span class="chip">' + r.length + ' KK</span><span class="isi-kanan tebal angka">' + F.rp(r.reduce(function (a, x) { return a + x.total; }, 0)) + '</span></div><div class="daftar">' +
            r.map(function (x) { return '<label class="item" style="cursor:pointer"><input type="checkbox" data-kk="' + esc(x.ID_KK) + '"' + (pilih[x.ID_KK] ? ' checked' : '') + (x.waValid ? '' : ' disabled') + ' style="width:18px;height:18px;accent-color:var(--primer)">' + avatar(x.nama) + '<span class="isi"><b>' + esc(x.nama) + ' · ' + esc(x.rumah) + '</b><small class="redup">' + x.jumlah + ' tagihan sejak ' + esc(F.bulan(x.tertua)) + (x.waValid ? '' : ' · <span style="color:var(--bahaya)">No. WA tidak valid</span>') + '</small></span><b class="tebal angka">' + F.rp(x.total) + '</b></label>'; }).join('') + '</div></div>';
        }).join('') : UI.kosong('Tidak ada tunggakan. Semua warga tertib membayar 🎉', 'badge-check')) + '</div>';
      ctx.on('change', '[data-kk]', function (e, t) { if (t.checked) pilih[t.getAttribute('data-kk')] = 1; else delete pilih[t.getAttribute('data-kk')]; tombol(); });
      ctx.nanti(tombol);
      ctx.aksi({
        semua: function () { var semua = rows.filter(function (r) { return r.waValid; }).every(function (r) { return pilih[r.ID_KK]; }); rows.forEach(function (r) { if (r.waValid) { if (semua) delete pilih[r.ID_KK]; else pilih[r.ID_KK] = 1; } }); $$('[data-kk]', ctx.el).forEach(function (c) { c.checked = !!pilih[c.getAttribute('data-kk')]; }); tombol(); },
        ingatkan: function (t) {
          var ids = Object.keys(pilih).filter(function (id) { return rows.some(function (r) { return r.ID_KK === id; }); });
          UI.tanya('Kirim pengingat?', 'Pesan pengingat berisi rincian tagihan akan dikirim ke <b>' + ids.length + ' KK</b> lewat WhatsApp secara bertahap.', { ok: 'Kirim sekarang' }).then(function (ya) {
            if (ya) UI.sibuk(t, T('iuran.ingatkan', { kk: ids })).then(function (r) { HST.tunggak_pilih = {}; UI.toast(r.antre + ' pengingat masuk antrean WA', 'sukses'); Router.muatUlang(); }, UI.galat);
          });
        }
      });
    });
  },
  pembayaran: function (ctx, kepala) {
    var bln = HST.bayar_bulan || F.bulanIni(), dari = bln + '-01', sampai = bln + '-31';
    return Q('iuran.pembayaran', { dari: dari, sampai: sampai }).then(function (rows) {
      if (ctx.basi()) return;
      var tabel = UI.tabel({
        id: 'bayar', data: rows, satuan: 'pembayaran', cari: function (r) { return r.nama + ' ' + r.rumah + ' ' + (r.No_Kwitansi || ''); }, cariPh: 'Cari nama atau no. kwitansi…',
        filter: [{ k: 'st', label: 'Semua status', opsi: ['Terverifikasi', 'Menunggu', 'Ditolak'], cocok: function (r, v) { return r.Status === v; } }, { k: 'm', label: 'Semua metode', opsi: ['Tunai', 'Transfer'], cocok: function (r, v) { return r.Metode === v; } }],
        kolom: [{ k: 'tgl', label: 'Tanggal', urut: function (r) { return r.Tanggal; }, html: function (r) { return esc(F.waktu(r.Tanggal)); } },
          { k: 'nama', label: 'Warga', html: function (r) { return '<b class="tebal">' + esc(r.nama) + '</b><br><small class="redup">' + esc(r.rumah) + '</small>'; } },
          { k: 'tg', label: 'Tagihan', html: function (r) { return '<small>' + r.tagihan.map(function (t) { return esc(t.nama + ' ' + F.blnPendek(t.bulan)); }).join('<br>') + '</small>'; } },
          { k: 'tot', label: 'Total', kanan: 1, urut: function (r) { return r.Total; }, html: function (r) { return '<b class="tebal angka">' + F.rp(r.Total) + '</b>'; } },
          { k: 'met', label: 'Metode', html: function (r) { return esc(r.Metode); } }, { k: 'st', label: 'Status', html: function (r) { return chipStatus(r.Status) + (r.Alasan_Tolak ? '<br><small class="redup">' + esc(r.Alasan_Tolak) + '</small>' : ''); } },
          { k: 'kw', label: 'Kwitansi', html: function (r) { return (r.No_Kwitansi ? '<button class="btn kecil" data-aksi="kw" data-id="' + esc(r.ID_Bayar) + '">' + esc(r.No_Kwitansi) + '</button>' : '') + (r.adaBukti && Hal.iuran.kelola() ? ' <button class="btn-ik" data-aksi="bukti" data-id="' + esc(r.ID_Bayar) + '" aria-label="Lihat bukti">' + ik('image', 'k') + '</button>' : ''); } }],
        kartu: function (r) { return '<span class="isi"><b>' + esc(r.nama) + '</b><small class="redup">' + esc(F.tgl(r.Tanggal) + ' · ' + r.Metode + (r.No_Kwitansi ? ' · ' + r.No_Kwitansi : '')) + '</small></span><span class="kanan"><b class="angka">' + F.rp(r.Total) + '</b>' + chipStatus(r.Status) + '</span>'; },
        klik: function (r) { if (r.No_Kwitansi) Hal.kwitansi(r.ID_Bayar); },
        ekspor: { judul: 'Pembayaran ' + F.bulan(bln), periode: F.bulan(bln), kolom: [{ label: 'Tanggal', v: function (r) { return r.Tanggal; } }, { label: 'Nama', v: function (r) { return r.nama; } }, { label: 'Rumah', v: function (r) { return r.rumah; } }, { label: 'Total', v: function (r) { return r.Total; } }, { label: 'Metode', v: function (r) { return r.Metode; } }, { label: 'Status', v: function (r) { return r.Status; } }, { label: 'No Kwitansi', v: function (r) { return r.No_Kwitansi; } }, { label: 'Diverifikasi', v: function (r) { return r.Diverifikasi_Oleh; } }],
          total: function (rs) { return 'Total terverifikasi: ' + F.rp(rs.filter(function (r) { return r.Status === 'Terverifikasi'; }).reduce(function (a, r) { return a + r.Total; }, 0)); } }
      });
      ctx.el.innerHTML = kepala + '<div class="kartu tanpa-p"><div class="kartu-h" style="padding:22px 24px 0"><div><h3>Riwayat Pembayaran</h3><div class="sub">' + esc(F.bulan(bln)) + '</div></div><div class="kanan"><input type="month" value="' + bln + '" data-bln aria-label="Bulan" style="width:auto;border-radius:999px"></div></div>' + tabel + '</div>';
      ctx.on('change', '[data-bln]', function (e, t) { HST.bayar_bulan = t.value || F.bulanIni(); Router.tampilkan(true); });
      ctx.aksi({ kw: function (t) { Hal.kwitansi(t.getAttribute('data-id')); }, bukti: function (t) { Q('iuran.bukti', { id: t.getAttribute('data-id') }, { ttl: 300000 }).then(function (r) { UI.lihatGambar(r.dataUrl, 'Bukti pembayaran'); }, UI.galat); } });
    });
  },
  jenis: function (ctx, kepala) {
    var j = Sesi.boot.jenis, admin = Sesi.adalah('Admin');
    ctx.el.innerHTML = kepala + '<div class="kartu"><div class="kartu-h"><div><h3>Jenis Iuran</h3><div class="sub">Nominal standar. Potongan khusus per KK diatur di tab Potongan.</div></div>' + (admin ? '<button class="btn utama kecil kanan" data-aksi="tambahJenis">' + ik('plus', 'k') + ' Tambah</button>' : '') + '</div><div class="daftar">' +
      j.map(function (x) { return '<div class="item"><span class="ikon-kotak ik-toska" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center">' + ik('banknote') + '</span><span class="isi"><b>' + esc(x.nama) + '</b><small class="redup">' + esc(x.periode) + (x.aktif ? '' : ' · nonaktif') + '</small></span><b class="tebal angka">' + F.rp(x.nominal) + '</b>' + (admin ? '<button class="btn-ik" data-aksi="ubahJenis" data-id="' + esc(x.id) + '" aria-label="Ubah">' + ik('pencil', 'k') + '</button>' : '') + '</div>'; }).join('') + '</div></div>';
    ctx.aksi({ tambahJenis: function () { Hal.iuran.modalJenis(); }, ubahJenis: function (t) { Hal.iuran.modalJenis(j.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]); } });
  },
  potongan: function (ctx, kepala) {
    return Q('iuran.potonganList', {}).then(function (rows) {
      if (ctx.basi()) return;
      var admin = Sesi.adalah('Admin');
      ctx.el.innerHTML = kepala + '<div class="kartu"><div class="kartu-h"><div><h3>Potongan Khusus per KK</h3><div class="sub">Diterapkan saat tagihan diterbitkan; riwayat nominal asli tetap tersimpan.</div></div>' + (admin ? '<button class="btn utama kecil kanan" data-aksi="tambahPot">' + ik('plus', 'k') + ' Tambah</button>' : '') + '</div>' +
        (rows.length ? '<div class="daftar">' + rows.map(function (r) { return '<div class="item">' + avatar(r.nama) + '<span class="isi"><b>' + esc(r.nama) + ' · ' + esc(r.rumah) + '</b><small class="redup">' + esc(r.jenis + ' · ' + r.Alasan) + '</small></span><span class="chip ' + (r.Aktif ? 'toska' : '') + '">' + esc(r.Tipe === 'Gratis' ? 'Gratis' : r.Tipe === 'Persen' ? r.Nilai + '%' : F.rp(r.Nilai)) + '</span>' + (admin ? '<button class="btn-ik" data-aksi="hapusPot" data-id="' + esc(r.ID_Potongan) + '" aria-label="Hapus">' + ik('trash-2', 'k') + '</button>' : '') + '</div>'; }).join('') + '</div>' : UI.kosong('Belum ada potongan khusus.', 'percent')) + '</div>';
      ctx.aksi({ tambahPot: function () { Hal.iuran.modalPotongan(); }, hapusPot: function (t) { UI.tanya('Hapus potongan?', 'Tagihan yang sudah terbit tidak berubah.', { ok: 'Hapus', bahaya: 1 }).then(function (ya) { if (ya) T('iuran.potonganHapus', { id: t.getAttribute('data-id') }).then(function () { Router.muatUlang(); }, UI.galat); }); } });
    });
  }
};

/* ---------- Portal warga: tagihan saya ---------- */
Hal.tagihan = {
  /** v1.1: setelah bukti terkirim, AI membacanya. Cocok semua = lunas & kwitansi; selain itu menunggu Bendahara. */
  bacaAI: function (m, id) {
    var isi = $('.modal-b', m.el), kaki = $('.modal-k', m.el), buka = function () { return document.body.contains(m.el); };
    var tampil = function (ikon, kelas, judul, teks, tombol) {
      isi.innerHTML = '<div class="ai-baca ' + kelas + '" role="status"><span class="ai-ikon">' + ik(ikon, 'xl') + '</span><h3>' + esc(judul) + '</h3><p class="redup">' + esc(teks) + '</p></div>';
      if (kaki) kaki.innerHTML = tombol || '<button class="btn utama" data-aksi="__tutup">Selesai</button>';
    };
    tampil('scan-text', 'proses', 'Bukti terkirim ✓', 'AI sedang membaca bukti transfer Anda. Biasanya 5–20 detik.', '<button class="btn" data-aksi="__tutup">Tutup, lanjutkan di latar</button>');
    m.on('kw', function () { m.tutup(true); Hal.kwitansi(id); });
    T('iuran.bacaBukti', { id: id }).then(function (h) {
      Router.muatUlang();
      if (!buka()) { UI.toast(h.pesan, h.status === 'lunas' ? 'sukses' : ''); return; }
      if (h.status === 'lunas') tampil('circle-check', 'ok', 'Tagihan lunas', h.pesan + ' Kwitansi juga dikirim ke WhatsApp Anda.', '<button class="btn" data-aksi="__tutup">Selesai</button><button class="btn utama" data-aksi="kw">' + ik('receipt', 'k') + ' Lihat kwitansi</button>');
      else tampil('clock', 'tunggu', 'Menunggu verifikasi Bendahara', h.status === 'dilewati' ? 'Bukti terkirim. Bendahara akan memverifikasi.' : h.pesan);
    }, function () {
      Router.muatUlang();
      if (buka()) tampil('clock', 'tunggu', 'Menunggu verifikasi Bendahara', 'Bukti terkirim. Bendahara akan memverifikasi.'); else UI.toast('Bukti terkirim. Bendahara akan memverifikasi.', 'sukses');
    });
  },
  modalBukti: function (pilihAwal) {
    Q('iuran.tagihanKK', {}, { ttl: 0 }).then(function (r) {
      if (!r.belum.length) { UI.toast('Tidak ada tagihan yang perlu dibayar.', 'sukses'); return; }
      var pilih = {}, bukti = ''; r.belum.forEach(function (t) { if (!pilihAwal || pilihAwal.indexOf(t.ID_Tagihan) >= 0) pilih[t.ID_Tagihan] = 1; });
      var app = Sesi.boot.app;
      var m = UI.modal({ judul: 'Unggah Bukti Transfer', isi: '<form class="form" novalidate>' + (app.rekening ? '<div class="pita info" style="margin:0;white-space:pre-line">' + ik('landmark') + '<span><b>Transfer ke:</b>\n' + esc(app.rekening) + '</span></div>' : '') +
        '<div class="isian" data-f="tagihan"><span class="lbl">Tagihan yang dibayar (satu bukti untuk beberapa tagihan)</span><div class="tumpuk" style="gap:8px" data-daftar>' + r.belum.map(function (t) {
          return '<label class="baris-cek' + (pilih[t.ID_Tagihan] ? ' aktif' : '') + '"><input type="checkbox" data-t="' + esc(t.ID_Tagihan) + '"' + (pilih[t.ID_Tagihan] ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--primer)"><span>' + esc(t.jenis) + ' · ' + esc(F.bulan(t.Bulan)) + '</span><span class="kanan angka">' + F.rp(t.jumlah) + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="total-kotak"><span>Total</span><span class="nominal-besar angka" data-total></span></div>' +
        UI.isian({ k: 'total', label: 'Jumlah yang Anda transfer (Rp)', tipe: 'number', bantuan: 'Isi bila berbeda dari total' }) +
        '<div class="isian" data-f="bukti"><span class="lbl">Foto bukti transfer</span>' + UI.kotakUnggah('Ketuk untuk memotret / memilih foto (otomatis dikompres ≤ 1 MB)') + '</div>' +
        UI.isian({ k: 'catatan', label: 'Catatan (opsional)', ph: 'mis. transfer dari rekening istri' }) + '</form>',
        kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="kirim">' + ik('send') + ' Kirim Bukti</button>' });
      var hitung = function () { var t = r.belum.filter(function (x) { return pilih[x.ID_Tagihan]; }).reduce(function (a, x) { return a + x.jumlah; }, 0); $('[data-total]', m.el).textContent = F.rp(t); $('[name=total]', m.el).placeholder = String(t); };
      $('[data-daftar]', m.el).addEventListener('change', function (e) { var id = e.target.getAttribute('data-t'); if (!id) return; if (e.target.checked) pilih[id] = 1; else delete pilih[id]; e.target.closest('.baris-cek').classList.toggle('aktif', e.target.checked); hitung(); });
      UI.pasangUnggah(m.el, function (d) { bukti = d; });
      hitung();
      m.on('kirim', function (btn) {
        var ids = Object.keys(pilih), f = $('form', m.el);
        if (!ids.length) { UI.galatForm(f, { tagihan: 'Pilih minimal satu tagihan' }); return; }
        if (!bukti) { UI.galatForm(f, { bukti: 'Unggah foto bukti transfer' }); return; }
        UI.sibuk(btn, T('iuran.kirimBukti', { tagihan: ids, bukti: bukti, total: +$('[name=total]', m.el).value || 0, catatan: $('[name=catatan]', m.el).value })).then(function (r) {
          if (r && r.ai) { Hal.tagihan.bacaAI(m, r.id); Router.muatUlang(); return; }        // v1.1: AI membaca bukti
          m.tutup(true); UI.toast('Bukti terkirim. Bendahara akan memverifikasi.', 'sukses'); Router.muatUlang();
        }, function (er) { UI.galat(er, f); });
      });
    }, UI.galat);
  }
};
Router.daftar('tagihan', {
  judul: 'Iuran Saya', kerangka: 'tabel',
  muat: function () { return [['iuran.tagihan', {}], ['iuran.pembayaran', {}]]; },
  render: function (ctx) {
    return Promise.all([Q('iuran.tagihan', {}), Q('iuran.pembayaran', {})]).then(function (h) {
      if (ctx.basi()) return;
      var t = h[0], belum = t.filter(function (x) { return x.Status === 'Belum'; }).sort(function (a, b) { return a.Bulan.localeCompare(b.Bulan); }), tunggu = t.filter(function (x) { return x.Status === 'Menunggu Verifikasi'; }), bayar = h[1], app = Sesi.boot.app;
      ctx.el.innerHTML = '<div class="tumpuk" style="gap:18px"><div class="kartu"><div class="kartu-h"><div><h3>Tagihan Belum Dibayar</h3><div class="sub">' + belum.length + ' tagihan · ' + F.rp(belum.reduce(function (a, x) { return a + x.jumlah; }, 0)) + '</div></div>' + (belum.length ? '<button class="btn utama kecil kanan" data-aksi="bukti">' + ik('file-up', 'k') + ' Unggah bukti</button>' : '') + '</div>' +
        (belum.length ? '<div class="daftar">' + belum.map(function (x) { return '<div class="item"><span class="isi"><b>' + esc(x.jenis) + '</b><small class="redup">' + esc(F.bulan(x.Bulan) + ' · jatuh tempo ' + F.tgl(x.Jatuh_Tempo)) + (x.Potongan ? ' · potongan ' + F.rp(x.Potongan) : '') + '</small></span><span style="text-align:right"><b class="tebal angka">' + F.rp(x.jumlah) + '</b><br>' + (x.Jatuh_Tempo < F.hariIni() ? '<span class="chip belum">Terlambat</span>' : chipStatus('Belum')) + '</span></div>'; }).join('') + '</div>' : UI.kosong('Tidak ada tagihan. Terima kasih sudah tertib membayar!', 'badge-check')) +
        (app.rekening ? '<div class="pita info" style="margin:14px 0 0;white-space:pre-line">' + ik('landmark') + '<span><b>Rekening pembayaran:</b>\n' + esc(app.rekening) + '</span></div>' : '') + '</div>' +
        (tunggu.length ? '<div class="kartu"><div class="kartu-h"><h3>Menunggu Verifikasi</h3></div><div class="daftar">' + tunggu.map(function (x) { return '<div class="item">' + ik('clock') + '<span class="isi"><b>' + esc(x.jenis) + '</b><small class="redup">' + esc(F.bulan(x.Bulan)) + '</small></span><b class="tebal angka">' + F.rp(x.jumlah) + '</b></div>'; }).join('') + '</div></div>' : '') +
        '<div class="kartu"><div class="kartu-h"><h3>Riwayat Pembayaran</h3></div>' + (bayar.length ? '<div class="daftar">' + bayar.map(function (b) { return '<div class="item">' + ik(b.Status === 'Terverifikasi' ? 'circle-check' : b.Status === 'Ditolak' ? 'circle-x' : 'clock') + '<span class="isi"><b>' + F.rp(b.Total) + ' · ' + esc(b.Metode) + '</b><small class="redup">' + esc(F.waktu(b.Tanggal)) + ' · ' + b.tagihan.length + ' tagihan' + (b.Alasan_Tolak ? ' · ditolak: ' + esc(b.Alasan_Tolak) : '') + '</small></span>' + (b.No_Kwitansi ? '<button class="btn kecil" data-aksi="kw" data-id="' + esc(b.ID_Bayar) + '">' + ik('receipt', 'k') + ' Kwitansi</button>' : chipStatus(b.Status)) + '</div>'; }).join('') + '</div>' : UI.kosong('Belum ada pembayaran.', 'history')) + '</div></div>';
      ctx.aksi({ bukti: function () { Hal.tagihan.modalBukti(); }, kw: function (t) { Hal.kwitansi(t.getAttribute('data-id')); } });
    });
  }
});
