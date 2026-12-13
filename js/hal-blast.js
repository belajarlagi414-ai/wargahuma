/* hal-blast.js — WA Blast & Pengumuman: template, placeholder, target, pratinjau jumlah & contoh pesan,
   konfirmasi dua langkah, jadwal, status per nomor, kirim ulang yang gagal. */
'use strict';
var Hal = window.Hal || {};
Hal.blast = {
  VAR: ['sapaan', 'nama', 'blok', 'tagihan', 'rincian', 'rekening', 'perumahan', 'link'],
  st: function () { return HST.blast || (HST.blast = { tpl: '', isi: '', judul: '', kategori: 'Umum', target: { mode: Sesi.adalah('Bendahara') ? 'belum' : 'semua', blok: [], huni: 'Tetap', bulan: F.bulanIni() } }); },
  ikonKat: function (k) { return { Tagihan: ['receipt', 'toska'], Kegiatan: ['brush', 'oranye'], Darurat: ['triangle-alert', 'merah'], Umum: ['megaphone', 'ungu'], Sistem: ['settings', 'toska'] }[k] || ['megaphone', 'ungu']; },
  status: function (id) {
    var muat = function (m) {
      return Q('blast.status', { id: id }, { paksa: true }).then(function (s) {
        var h = s.hitung, bisa = Sesi.adalah('Admin') || s.blast.oleh === Sesi.boot.me.nama || Sesi.adalah('Bendahara');
        $('.modal-b', m.el).innerHTML = '<div class="baris" style="margin-bottom:12px">' + ['Terkirim', 'Antre', 'Proses', 'Gagal', 'Batal'].filter(function (k) { return h[k]; }).map(function (k) { return chipStatus(k).replace('</span>', ' · ' + h[k] + '</span>'); }).join('') + '<span class="isi-kanan redup kecil">' + esc(s.blast.target) + (s.blast.jadwal ? ' · jadwal ' + esc(F.waktu(s.blast.jadwal)) : '') + '</span></div>' +
          '<details style="margin-bottom:12px"><summary class="tautan" style="cursor:pointer">Lihat isi pesan</summary><div class="gelembung" style="margin-top:8px;align-self:flex-start">' + esc(s.blast.isi) + '</div></details>' +
          '<div class="tbl-wrap" style="max-height:52vh;overflow:auto"><table class="tbl"><thead><tr><th>Nama</th><th>No. WA</th><th>Status</th><th>Waktu</th><th>Keterangan</th></tr></thead><tbody>' +
          s.nomor.map(function (n) { return '<tr><td>' + esc(n.nama) + '</td><td class="angka">' + esc(F.wa(n.wa)) + '</td><td>' + chipStatus(n.status) + (n.percobaan > 1 ? ' <small class="redup">×' + n.percobaan + '</small>' : '') + '</td><td class="kecil redup">' + esc(n.waktu ? F.waktu(n.waktu) : '-') + '</td><td class="kecil redup">' + esc(n.respon || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
        $('.modal-k', m.el).innerHTML = '<button class="btn" data-aksi="segarkan">' + ik('refresh-cw', 'k') + ' Segarkan</button>' + (bisa && (h.Antre || 0) ? '<button class="btn bahaya" data-aksi="batal">Batalkan sisa antrean</button>' : '') + (bisa && h.Gagal ? '<button class="btn utama" data-aksi="ulang">' + ik('rotate-ccw', 'k') + ' Kirim ulang yang gagal (' + h.Gagal + ')</button>' : '');
      }, UI.galat);
    };
    var m = UI.modal({ judul: 'Status Pengiriman', kelas: 'lebar', isi: '<p class="redup">Memuat…</p>', kaki: '<span></span>' });
    m.on('segarkan', function () { muat(m); });
    m.on('ulang', function (b) { UI.sibuk(b, T('blast.ulang', { id: id })).then(function (r) { UI.toast(r.antre + ' nomor masuk antrean lagi', 'sukses'); muat(m); Router.muatUlang(); }, UI.galat); });
    m.on('batal', function (b) { UI.sibuk(b, T('blast.batal', { id: id })).then(function (r) { UI.toast(r.dibatalkan + ' pesan dibatalkan', 'sukses'); muat(m); Router.muatUlang(); }, UI.galat); });
    muat(m);
  },
  kelolaTemplate: function (daftar) {
    var m = UI.modal({ judul: 'Kelola Template Pesan', kelas: 'lebar', isi: '<p class="redup" style="margin-top:0">Template "Sistem" dipakai pesan otomatis (kwitansi, penolakan bukti, pengingat kegiatan, PIN). Isinya boleh diubah, tetapi jangan hapus placeholder penting seperti {pin}, {kwitansi}, {link}.</p><div class="daftar">' +
      daftar.map(function (t) { var i = Hal.blast.ikonKat(t.kategori); return '<div class="item"><span class="ikon-kotak ik-' + i[1] + '" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">' + ik(i[0]) + '</span><span class="isi"><b>' + esc(t.nama) + '</b><small class="redup">' + esc(t.kategori) + ' · ' + esc(t.isi.slice(0, 80)) + '…</small></span><button class="btn kecil" data-aksi="ubah" data-id="' + esc(t.id) + '">Ubah</button></div>'; }).join('') + '</div>',
      kaki: '<button class="btn utama" data-aksi="baru">' + ik('plus', 'k') + ' Template baru</button>' });
    var form = function (t) {
      t = t || { kategori: 'Umum', isi: '', nama: '' };
      var f = UI.modal({ judul: t.id ? 'Ubah Template' : 'Template Baru', isi: '<form class="form">' + UI.isian({ k: 'nama', label: 'Nama template', nilai: t.nama, wajib: 1 }) + UI.isian({ k: 'kategori', label: 'Kategori', tipe: 'select', opsi: /^SYS_/.test(t.id || '') ? ['Sistem'] : ['Tagihan', 'Kegiatan', 'Darurat', 'Umum'], nilai: t.kategori }) +
        UI.isian({ k: 'isi', label: 'Isi pesan', tipe: 'textarea', nilai: t.isi, wajib: 1, attr: ' style="min-height:200px" maxlength="1000"' }) + '<p class="redup kecil" style="margin:0">Placeholder: ' + Hal.blast.VAR.concat(['total', 'kwitansi', 'alasan', 'judul', 'tanggal', 'jam', 'lokasi', 'pin', 'wa']).map(function (v) { return '{' + v + '}'; }).join(' ') + '</p></form>',
        kaki: (t.id && !/^SYS_/.test(t.id) ? '<button class="btn bahaya" data-aksi="hapus">Hapus</button>' : '') + '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="simpan">Simpan</button>' });
      f.on('simpan', function (b) { var d = UI.bacaForm($('form', f.el)); d.id = t.id || ''; UI.sibuk(b, T('blast.templateSimpan', d)).then(function () { f.tutup(true); m.tutup(true); UI.toast('Template tersimpan', 'sukses'); Router.muatUlang(); }, function (er) { UI.galat(er, $('form', f.el)); }); });
      f.on('hapus', function (b) { UI.sibuk(b, T('blast.templateHapus', { id: t.id })).then(function () { f.tutup(true); m.tutup(true); Router.muatUlang(); }, UI.galat); });
    };
    m.on('baru', function () { form(); });
    m.on('ubah', function (b) { form(daftar.filter(function (t) { return t.id === b.getAttribute('data-id'); })[0]); });
  }
};
Router.daftar('blast', {
  judul: 'WA Blast & Pengumuman',
  muat: function () { return [['blast.template', {}], ['blast.riwayat', {}]]; },
  render: function (ctx) {
    return Promise.all([Q('blast.template', {}), Q('blast.riwayat', {})]).then(function (h) {
      if (ctx.basi()) return;
      var tpl = h[0], riwayat = h[1], st = Hal.blast.st(), app = Sesi.boot.app, bend = Sesi.adalah('Bendahara'), kor = Sesi.adalah('Koordinator');
      if (ctx.q.target === 'belum' && !HST.blast_q) { HST.blast_q = 1; st.target.mode = 'belum'; var tt = tpl.filter(function (t) { return t.kategori === 'Tagihan'; })[0]; if (tt) { st.tpl = tt.id; st.isi = tt.isi; st.kategori = 'Tagihan'; st.judul = 'Pengingat iuran ' + F.bulan(F.bulanIni()); } }
      var pilihan = tpl.filter(function (t) { return t.kategori !== 'Sistem' && (!bend || t.kategori === 'Tagihan'); });
      if (!st.isi && pilihan[0]) { st.tpl = pilihan[0].id; st.isi = pilihan[0].isi; st.kategori = pilihan[0].kategori; }
      var opsi = function (mode, judul, sub, lainnya) {
        var nonaktif = bend && mode !== 'belum';
        return '<div role="radio" tabindex="0" aria-checked="' + (st.target.mode === mode) + '" class="opsi' + (st.target.mode === mode ? ' aktif' : '') + '" data-aksi="mode" data-m="' + mode + '"' + (nonaktif ? ' aria-disabled="true" style="opacity:.45;cursor:not-allowed"' : '') + '><span class="radio"></span><span><b>' + judul + '</b><small>' + sub + '</small>' + (lainnya || '') + '</span></div>';
      };
      var blokSaya = kor ? Sesi.boot.me.blok : app.blok;
      ctx.el.innerHTML = '<div class="dua-panel" style="grid-template-columns:minmax(0,1fr) minmax(0,400px)"><div class="kartu"><div class="tumpuk" style="gap:22px">' +
        '<div><div class="baris" style="margin-bottom:12px"><span class="avatar" style="width:28px;height:28px;font-size:13px;background:var(--primer-gelap);color:#fff">1</span><h3>Pilih Template</h3>' + (Sesi.adalah('Admin') ? '<button class="tautan isi-kanan" data-aksi="kelola">Kelola template</button>' : '') + '</div><div class="pilih-kartu">' +
        pilihan.map(function (t) { var i = Hal.blast.ikonKat(t.kategori); return '<button type="button" class="opsi' + (st.tpl === t.id ? ' aktif' : '') + '" data-aksi="tpl" data-id="' + esc(t.id) + '" style="flex-direction:column;gap:10px"><span class="ikon-kotak ik-' + i[1] + '" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">' + ik(i[0]) + '</span><span><b>' + esc(t.nama) + '</b><small>' + esc(t.kategori) + '</small></span></button>'; }).join('') + '</div></div>' +
        '<div><div class="baris" style="margin-bottom:12px"><span class="avatar" style="width:28px;height:28px;font-size:13px;background:var(--primer-gelap);color:#fff">2</span><h3>Tulis Pesan</h3><span class="isi-kanan redup kecil" data-hitung>' + st.isi.length + ' / 1000 karakter</span></div>' +
        '<div class="f2" style="margin-bottom:12px">' + UI.isian({ k: 'judul', label: 'Judul (untuk riwayat & portal warga)', nilai: st.judul, ph: 'mis. Kerja bakti Minggu' }) + UI.isian({ k: 'kategori', label: 'Kategori', tipe: 'select', opsi: bend ? ['Tagihan'] : ['Umum', 'Tagihan', 'Kegiatan', 'Darurat'], nilai: st.kategori, bantuan: 'Darurat tetap terkirim ke warga yang berhenti berlangganan' }) + '</div>' +
        '<textarea data-isi maxlength="1000" style="min-height:200px" aria-label="Isi pesan">' + esc(st.isi) + '</textarea>' +
        '<div class="baris" style="margin-top:10px"><span class="redup kecil">Sisipkan variabel:</span>' + Hal.blast.VAR.map(function (v) { return '<button type="button" class="var-chip" data-aksi="var" data-v="' + v + '">+ {' + v + '}</button>'; }).join('') + '</div></div>' +
        '<div><div class="baris" style="margin-bottom:12px"><span class="avatar" style="width:28px;height:28px;font-size:13px;background:var(--primer-gelap);color:#fff">3</span><h3>Pilih Penerima</h3><span class="isi-kanan tebal" style="color:var(--primer)" data-estimasi>Menghitung…</span></div>' +
        '<div class="g2 grid" style="gap:12px">' + opsi('semua', kor ? 'Semua warga blok saya' : 'Semua Warga', 'Seluruh KK aktif' + (kor ? ' (Blok ' + esc(blokSaya.join(', ')) + ')' : '')) +
        opsi('blok', 'Per Blok', 'Pilih blok tertentu', st.target.mode === 'blok' ? '<span class="baris" style="margin-top:8px">' + blokSaya.map(function (b) { return '<label class="chip" style="cursor:pointer"><input type="checkbox" data-blok value="' + esc(b) + '"' + (st.target.blok.indexOf(b) >= 0 ? ' checked' : '') + '> ' + esc(b) + '</label>'; }).join('') + '</span>' : '') +
        opsi('huni', 'Status Huni', 'Warga tetap / kontrak', st.target.mode === 'huni' ? '<span class="baris" style="margin-top:8px"><select data-huni style="min-height:36px;padding:4px 30px 4px 10px"><option' + (st.target.huni === 'Tetap' ? ' selected' : '') + '>Tetap</option><option' + (st.target.huni === 'Kontrak' ? ' selected' : '') + '>Kontrak</option></select></span>' : '') +
        opsi('belum', 'Belum Lunas', 'Tagihan bulan terpilih belum lunas', st.target.mode === 'belum' ? '<span class="baris" style="margin-top:8px"><input type="month" data-bulanT value="' + st.target.bulan + '" style="min-height:36px;padding:4px 10px"></span>' : '') + '</div>' +
        '<p class="redup kecil" data-catatan style="margin:10px 0 0"></p></div>' +
        '<div class="baris" style="justify-content:flex-end"><button class="btn" data-aksi="jadwal">' + ik('clock') + ' Jadwalkan</button><button class="btn utama" data-aksi="kirim">' + ik('send') + ' Kirim Sekarang</button></div>' +
        '</div></div><div class="lengket"><div class="hp-wa"><div class="bar"><span class="avatar">W</span><span><b>' + esc(app.nama) + '</b><small>Info resmi lingkungan</small></span></div><div class="layar"><span class="hari">Hari ini</span><div class="gelembung" data-contoh>…<small>' + F.dua(new Date().getHours()) + ':' + F.dua(new Date().getMinutes()) + ' ✓✓</small></div></div><div class="kaki">' + ik('smartphone', 'k') + ' Pratinjau pesan warga</div></div><p class="redup kecil" style="text-align:center" data-untuk></p></div></div>' +
        '<div class="kartu tanpa-p" style="margin-top:22px"><div class="kartu-h" style="padding:22px 24px 0"><div><h3>Riwayat Blast</h3><div class="sub">Pesan dikirim bertahap ±25 nomor tiap 5 menit dengan jeda acak agar nomor WA aman.</div></div></div>' +
        UI.tabel({
          id: 'riwayatBlast', data: riwayat, satuan: 'pengiriman', perHal: 8, cari: function (r) { return r.judul + ' ' + r.target; }, cariPh: 'Cari judul…',
          kolom: [{ k: 'tgl', label: 'Tanggal', urut: function (r) { return r.tanggal; }, html: function (r) { return esc(F.waktu(r.jadwal || r.tanggal)); } },
            { k: 'judul', label: 'Judul', html: function (r) { return '<b class="tebal">' + esc(r.judul) + '</b><br><small class="redup">' + esc(r.target) + ' · ' + esc(r.oleh) + '</small>'; } },
            { k: 'prog', label: 'Terkirim', html: function (r) { var p = r.jumlah ? r.terkirim / r.jumlah * 100 : 0; return '<div style="min-width:140px"><div class="progres tipis"><i class="p-lunas" style="width:' + p + '%"></i>' + (r.gagal ? '<i class="p-belum" style="width:' + r.gagal / r.jumlah * 100 + '%"></i>' : '') + '</div><small class="redup">' + r.terkirim + '/' + r.jumlah + (r.gagal ? ' · ' + r.gagal + ' gagal' : '') + '</small></div>'; } },
            { k: 'st', label: 'Status', html: function (r) { return chipStatus(r.status); } }],
          kartu: function (r) { return '<span class="isi"><b>' + esc(r.judul) + '</b><small class="redup">' + esc(F.waktu(r.tanggal)) + ' · ' + r.terkirim + '/' + r.jumlah + '</small></span><span class="kanan">' + chipStatus(r.status) + '</span>'; },
          klik: function (r) { Hal.blast.status(r.id); }, kosong: 'Belum ada pengiriman.',
          ekspor: { judul: 'Riwayat Blast', kolom: [{ label: 'Tanggal', v: function (r) { return r.tanggal; } }, { label: 'Judul', v: function (r) { return r.judul; } }, { label: 'Target', v: function (r) { return r.target; } }, { label: 'Jumlah', v: function (r) { return r.jumlah; } }, { label: 'Terkirim', v: function (r) { return r.terkirim; } }, { label: 'Gagal', v: function (r) { return r.gagal; } }, { label: 'Status', v: function (r) { return r.status; } }, { label: 'Oleh', v: function (r) { return r.oleh; } }] }
        }) + '</div>';
      var area = $('[data-isi]', ctx.el), terakhir = null;
      var payload = function () {
        var t = { mode: st.target.mode };
        if (t.mode === 'blok') t.blok = st.target.blok; if (t.mode === 'huni') t.huni = st.target.huni; if (t.mode === 'belum') t.bulan = st.target.bulan;
        if (st.kategori === 'Darurat') t.darurat = true;
        return { isi: st.isi, target: t };
      };
      var pratinjau = debounce(function () {
        var p = payload(), est = $('[data-estimasi]'), contoh = $('[data-contoh]');
        if (!est) return;
        if (p.target.mode === 'blok' && !p.target.blok.length) { est.textContent = 'Pilih blok'; contoh.firstChild.textContent = st.isi; return; }
        Q('blast.pratinjau', p, { ttl: 15000 }).then(function (r) {
          terakhir = r; if (!$('[data-estimasi]')) return;
          est.textContent = 'Estimasi ' + r.jumlah + ' penerima';
          var c = r.contoh[0]; contoh.firstChild.textContent = c ? c.pesan : st.isi;
          $('[data-untuk]').innerHTML = c ? 'Contoh tampilan untuk <b>' + esc(c.nama) + ' (' + esc(c.rumah) + ')</b>' : '';
          $('[data-catatan]').textContent = (r.tidakValid ? r.tidakValid + ' KK dilewati karena No. WA tidak valid. ' : '') + (r.berhenti ? r.berhenti + ' KK berhenti berlangganan. ' : '') + 'Sisa kuota WA hari ini: ' + r.sisaHariIni + ' dari ' + r.batas + '.' + (r.waAktif ? '' : ' ⚠️ Kirim WA sedang dimatikan di Pengaturan.');
        }, function (er) { est.textContent = er.message; });
      }, 400);
      area.addEventListener('input', function () { st.isi = area.value; $('[data-hitung]').textContent = area.value.length + ' / 1000 karakter'; pratinjau(); });
      ctx.on('input', '[name=judul]', function (e, t) { st.judul = t.value; });
      ctx.on('change', '[name=kategori]', function (e, t) { st.kategori = t.value; pratinjau(); });
      ctx.on('change', '[data-blok]', function () { st.target.blok = $$('[data-blok]:checked', ctx.el).map(function (x) { return x.value; }); pratinjau(); });
      ctx.on('change', '[data-huni]', function (e, t) { st.target.huni = t.value; pratinjau(); });
      ctx.on('change', '[data-bulanT]', function (e, t) { st.target.bulan = t.value || F.bulanIni(); pratinjau(); });
      ctx.nanti(pratinjau);
      var kirim = function (jadwal, btn) {
        var p = payload();
        if (!st.isi.trim()) { UI.toast('Tulis isi pesan dulu.', 'galat'); area.focus(); return; }
        Q('blast.pratinjau', p, { ttl: 0 }).then(function (r) {
          if (!r.jumlah) { UI.toast('Tidak ada penerima pada target ini.', 'galat'); return; }
          var c = r.contoh[0], m = UI.modal({ judul: jadwal ? 'Konfirmasi Jadwal Kirim' : 'Konfirmasi Kirim WA', isi: '<div class="tumpuk"><div class="pita ' + (r.jumlah > r.sisaHariIni ? 'demo' : 'info') + '" style="margin:0">' + ik('send') + '<span>Pesan akan dikirim ke <b>' + r.jumlah + ' nomor</b> (' + esc(r.label) + ')' + (jadwal ? ' mulai <b>' + esc(F.waktu(jadwal.replace('T', ' '))) + '</b>' : '') + '.' + (r.jumlah > r.sisaHariIni ? ' Kuota hari ini tersisa ' + r.sisaHariIni + '; sisanya dikirim besok.' : '') + '</span></div>' +
            '<div class="gelembung" style="align-self:flex-start;max-width:100%">' + esc(c ? c.pesan : st.isi) + '</div><label class="cek"><input type="checkbox" data-yakin> Saya sudah memeriksa isi pesan dan penerimanya.</label></div>',
            kaki: '<button class="btn" data-aksi="__tutup">Periksa lagi</button><button class="btn utama" data-aksi="ok" disabled>' + ik('send') + (jadwal ? ' Jadwalkan' : ' Kirim ke ' + r.jumlah + ' nomor') + '</button>' });
          $('[data-yakin]', m.el).addEventListener('change', function (e) { $('[data-aksi=ok]', m.el).disabled = !e.target.checked; });
          m.on('ok', function (b) {
            UI.sibuk(b, T('blast.kirim', { judul: st.judul, kategori: st.kategori, isi: st.isi, target: p.target, jadwal: jadwal || '', konfirmasiJumlah: r.jumlah }, { sesudah: [['blast.riwayat', {}]] })).then(function (res) {
              m.tutup(true); HST.blast = null; UI.toast(res.jumlah + ' pesan masuk antrean' + (res.jadwal ? ' (terjadwal)' : '') + '. Pantau di Riwayat Blast.', 'sukses'); Router.muatUlang();
            }, function (er) { UI.galat(er); });
          });
        }, UI.galat);
      };
      ctx.aksi({
        tpl: function (t) { var x = tpl.filter(function (y) { return y.id === t.getAttribute('data-id'); })[0]; st.tpl = x.id; st.isi = x.isi; st.kategori = bend ? 'Tagihan' : x.kategori; if (x.kategori === 'Tagihan' && !bend) st.target.mode = 'belum'; Router.tampilkan(true); },
        mode: function (t, e) { if (t.getAttribute('aria-disabled') || e.target.closest('input,select,label') || st.target.mode === t.getAttribute('data-m')) return; st.target.mode = t.getAttribute('data-m'); Router.tampilkan(true); },
        var: function (t) { var v = '{' + t.getAttribute('data-v') + '}', s = area.selectionStart || area.value.length; area.value = area.value.slice(0, s) + v + area.value.slice(area.selectionEnd || s); area.focus(); area.selectionStart = area.selectionEnd = s + v.length; area.dispatchEvent(new Event('input')); },
        kirim: function (b) { kirim('', b); },
        jadwal: function () {
          var d = new Date(Date.now() + 3600e3), awal = d.getFullYear() + '-' + F.dua(d.getMonth() + 1) + '-' + F.dua(d.getDate()) + 'T' + F.dua(d.getHours()) + ':00';
          var m = UI.modal({ judul: 'Jadwalkan Pengiriman', kelas: 'sempit', isi: UI.isian({ k: 'jadwal', label: 'Kirim mulai', tipe: 'datetime-local', nilai: awal, bantuan: 'Pengiriman berjalan bertahap mulai waktu ini.' }), kaki: '<button class="btn" data-aksi="__tutup">Batal</button><button class="btn utama" data-aksi="lanjut">Lanjut</button>' });
          m.on('lanjut', function () { var v = $('[name=jadwal]', m.el).value; if (!v || new Date(v) < new Date()) { UI.toast('Pilih waktu di masa depan.', 'galat'); return; } m.tutup(true); kirim(v); });
        },
        kelola: function () { Hal.blast.kelolaTemplate(tpl); }
      });
    });
  }
});
