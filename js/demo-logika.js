/* demo-logika.js — DIBANGUN OTOMATIS oleh tools/build-demo.js dari backend/Aturan.gs, Logika_Auth.gs, Logika_Warga.gs, Logika_Iuran.gs, Logika_Kegiatan.gs, Logika_Blast.gs, Logika_Laporan.gs (+ katalog AI.gs).
   Logika yang sama persis dengan server; hanya dimuat saat mode demo. Jangan diedit manual. */
/* ===== Aturan.gs ===== */
/* =====================================================================
 * Aturan.gs — WargaHuma
 * Skema tabel, peran, setelan bawaan, dan fungsi bantu MURNI.
 * Berkas ini (dan semua Logika_*.gs) tidak memanggil layanan Google
 * secara langsung; semuanya lewat CC.env, sehingga logika yang sama
 * jalan di server GAS, di mode demo browser, dan di uji Node.
 * ===================================================================== */
var CC = CC || {};
CC.A = CC.A || {};            // registry aksi: { roles, tulis, publik, fn, pra }
CC.APP_VERSION = '1.1.0';

/* ---------- Peran ---------- */
CC.PERAN = ['Admin', 'Bendahara', 'Koordinator', 'Warga'];
CC.PENGURUS = ['Admin', 'Bendahara', 'Koordinator'];
CC.SEMUA = ['Admin', 'Bendahara', 'Koordinator', 'Warga'];

/* ---------- Skema Google Sheets ----------
 * key   : kolom kunci unik (dipakai indeks memori)
 * teks  : kolom yang wajib disimpan sebagai teks (nol di depan tidak hilang)
 * angka : kolom angka
 * tambahSaja : tabel log (tidak dimuat saat menulis)                       */
CC.SKEMA = {
  Warga_KK: { key: 'ID_KK', kolom: ['ID_KK', 'Nama_Kepala', 'Blok', 'No_Rumah', 'No_WA', 'Email', 'Status_Huni', 'Status_Rumah', 'Jumlah_Jiwa', 'NIK', 'No_KK', 'Link_Dokumen', 'Terima_Info', 'Aktif', 'Catatan', 'Tgl_Update'],
    teks: ['No_Rumah', 'No_WA', 'NIK', 'No_KK'], angka: ['Jumlah_Jiwa'] },
  Anggota_Keluarga: { key: 'ID_Anggota', kolom: ['ID_Anggota', 'ID_KK', 'Nama', 'Hubungan', 'Tgl_Lahir', 'Jenis_Kelamin', 'Pekerjaan', 'NIK'], teks: ['NIK', 'Tgl_Lahir'] },
  Jenis_Iuran: { key: 'ID_Jenis', kolom: ['ID_Jenis', 'Nama', 'Nominal', 'Periode', 'Aktif', 'Keterangan'], angka: ['Nominal'] },
  Potongan: { key: 'ID_Potongan', kolom: ['ID_Potongan', 'ID_KK', 'ID_Jenis', 'Tipe', 'Nilai', 'Alasan', 'Aktif', 'Dibuat_Oleh', 'Tgl_Dibuat'], angka: ['Nilai'] },
  Tagihan: { key: 'ID_Tagihan', kolom: ['ID_Tagihan', 'ID_KK', 'ID_Jenis', 'Bulan', 'Nama_Tagihan', 'Nominal', 'Potongan', 'Status', 'Jatuh_Tempo', 'Tgl_Terbit', 'Tgl_Lunas', 'ID_Bayar', 'Catatan'],
    teks: ['Bulan', 'Jatuh_Tempo', 'Tgl_Terbit', 'Tgl_Lunas'], angka: ['Nominal', 'Potongan'] },
  Pembayaran: { key: 'ID_Bayar', kolom: ['ID_Bayar', 'ID_KK', 'Daftar_ID_Tagihan', 'Total', 'Metode', 'Link_Bukti', 'Status', 'Dicatat_Oleh', 'Diverifikasi_Oleh', 'Tanggal', 'Tgl_Verifikasi', 'No_Kwitansi', 'Kode_QR', 'Alasan_Tolak', 'Catatan',
    'AI_Status', 'AI_Sidik', 'AI_Ref', 'AI_Hasil', 'AI_Catatan'],   // v1.1: hasil baca bukti oleh AI
    teks: ['Tanggal', 'Tgl_Verifikasi'], angka: ['Total'] },
  Kas_Keluar: { key: 'ID', kolom: ['ID', 'Tanggal', 'Kategori', 'Keperluan', 'Nominal', 'Link_Nota', 'Dicatat_Oleh', 'Tgl_Catat'], teks: ['Tanggal'], angka: ['Nominal'] },
  Kegiatan: { key: 'ID_Kegiatan', kolom: ['ID_Kegiatan', 'Judul', 'Kategori', 'Tanggal', 'Jam', 'Jam_Selesai', 'Lokasi', 'Deskripsi', 'Target_Blok', 'Iuran_Khusus', 'Pengingat_H_Minus', 'Link_Dokumentasi', 'Status', 'Dibuat_Oleh'],
    teks: ['Tanggal', 'Jam', 'Jam_Selesai'], angka: ['Iuran_Khusus', 'Pengingat_H_Minus'] },
  Kehadiran: { key: 'ID_Hadir', kolom: ['ID_Hadir', 'ID_Kegiatan', 'ID_KK', 'Status_Hadir', 'Catatan', 'Dicatat_Oleh', 'Waktu'] },
  Foto_Kegiatan: { key: 'ID_Foto', kolom: ['ID_Foto', 'ID_Kegiatan', 'File_ID', 'Nama', 'Diunggah_Oleh', 'Tanggal'] },
  Template_Pesan: { key: 'ID_Template', kolom: ['ID_Template', 'Nama', 'Kategori', 'Isi'] },
  Antrean_Blast: { key: 'ID_Antre', kolom: ['ID_Antre', 'ID_Blast', 'Jenis', 'Kanal', 'No_WA', 'Nama', 'ID_KK', 'Subjek', 'Isi', 'Status', 'Percobaan', 'Waktu_Kirim', 'Dikirim_Pada', 'Respon'],
    teks: ['No_WA', 'Waktu_Kirim', 'Dikirim_Pada'], angka: ['Percobaan'] },
  Riwayat_Blast: { key: 'ID_Blast', kolom: ['ID_Blast', 'Judul', 'Kategori', 'Isi', 'Target', 'Jumlah_Target', 'Terkirim', 'Gagal', 'Status', 'Jadwal', 'Dikirim_Oleh', 'Tanggal'],
    teks: ['Jadwal', 'Tanggal'], angka: ['Jumlah_Target', 'Terkirim', 'Gagal'] },
  Pengguna: { key: 'ID_Pengguna', kolom: ['ID_Pengguna', 'Nama', 'No_WA', 'Email', 'Peran', 'Blok_Tanggung_Jawab', 'ID_KK', 'Hash_PIN', 'Salt', 'Aktif', 'Wajib_Ganti_PIN', 'Gagal_Login', 'Kunci_Sampai', 'Login_Terakhir', 'Tgl_Dibuat', 'Minta_Reset_PIN'],
    teks: ['No_WA', 'Kunci_Sampai', 'Login_Terakhir'], angka: ['Gagal_Login'] },
  Perubahan_Kontak: { key: 'ID_Ubah', kolom: ['ID_Ubah', 'ID_KK', 'Data_Baru', 'Status', 'Diajukan_Oleh', 'Tgl_Ajuan', 'Diproses_Oleh', 'Tgl_Proses', 'Catatan'] },
  Pengaturan: { key: 'Kunci', kolom: ['Kunci', 'Nilai'] },
  Pengaturan_AI: { key: 'ID_AI', kolom: ['ID_AI', 'Penyedia', 'Model', 'Urutan_Prioritas', 'Status_Aktif', 'Pemakaian_Hari_Ini', 'Batas_Harian_Catatan', 'Jenis_API', 'Endpoint',
    'Tanggal_Pemakaian', 'Total_Berhasil', 'Total_Gagal', 'Rata_ms', 'Terakhir_Error', 'Diperbarui'], teks: ['Tanggal_Pemakaian', 'Diperbarui'],
    angka: ['Urutan_Prioritas', 'Pemakaian_Hari_Ini', 'Total_Berhasil', 'Total_Gagal', 'Rata_ms'] },   // v1.1: penyedia AI (kunci API di Script Properties)
  Log_Audit: { key: null, kolom: ['Waktu', 'Pengguna', 'Aksi', 'Sheet', 'ID_Data', 'Ringkasan'], tambahSaja: true }
};
CC.URUTAN_TABEL = ['Warga_KK', 'Anggota_Keluarga', 'Jenis_Iuran', 'Potongan', 'Tagihan', 'Pembayaran', 'Kas_Keluar', 'Kegiatan', 'Kehadiran', 'Foto_Kegiatan',
  'Template_Pesan', 'Antrean_Blast', 'Riwayat_Blast', 'Pengguna', 'Perubahan_Kontak', 'Pengaturan', 'Pengaturan_AI', 'Log_Audit'];

/* ---------- Setelan bawaan (kelas C: boleh dibaca di sheet Pengaturan) ---------- */
CC.SETELAN_BAWAAN = {
  NAMA_PERUMAHAN: 'Huma Langu Estate',
  ALAMAT: '',
  NAMA_KALING: 'Kepala Lingkungan',
  NAMA_BENDAHARA: 'Bendahara',
  DAFTAR_BLOK: 'A,B,C,D,E',
  ZONA: 'WITA',
  REKENING: '',
  KONTAK_PENGURUS: '',
  APP_URL: '',
  JATUH_TEMPO_HARI: '10',
  TERBIT_OTOMATIS: 'Ya',
  INGATKAN_H3: 'Ya',
  INGATKAN_H0: 'Ya',
  NOTIF_BENDAHARA: 'Ya',
  KIRIM_KWITANSI_WA: 'Ya',
  FIELD_NIK: 'Tidak',
  FIELD_NOKK: 'Tidak',
  FIELD_DOKUMEN: 'Tidak',
  OPT_OUT_AKTIF: 'Tidak',
  SALDO_AWAL: '0',
  WA_AKTIF: 'Ya',
  WA_BATAS_HARIAN: '300',
  WA_BATCH: '25',
  WA_JEDA_MIN: '3',
  WA_JEDA_MAKS: '8',
  EMAIL_AKTIF: 'Ya',
  KATEGORI_KAS: 'Kebersihan,Keamanan,Sosial,Fasilitas,Kegiatan,Lainnya',
  KATEGORI_KEGIATAN: 'Kerja Bakti,Rapat,Perayaan,Sosial,Lainnya',
  AI_BACA_BUKTI: 'Ya',          // v1.1: AI membaca foto bukti transfer yang diunggah
  AI_LUNAS_OTOMATIS: 'Ya'       // v1.1: bila hasil baca AI cocok semua, tagihan langsung lunas + kwitansi
};
CC.SETELAN_PUBLIK = ['NAMA_PERUMAHAN', 'ALAMAT', 'ZONA', 'KONTAK_PENGURUS', 'APP_URL'];   // boleh tampil sebelum login

CC.TEMPLATE_BAWAAN = [
  { ID_Template: 'TP-01', Nama: 'Tagihan', Kategori: 'Tagihan', Isi: '{sapaan} Bapak/Ibu {nama} ({blok}),\n\nKami mengingatkan iuran {perumahan} yang belum tercatat lunas sebesar *{tagihan}*:\n{rincian}\n\nPembayaran melalui Bendahara atau transfer ke:\n{rekening}\n\nBukti transfer dapat diunggah di WargaHuma: {link}\nTerima kasih atas kerja samanya. 🙏' },
  { ID_Template: 'TP-02', Nama: 'Kerja Bakti', Kategori: 'Kegiatan', Isi: '{sapaan} Bapak/Ibu {nama} ({blok}),\n\nKami mengundang warga {perumahan} mengikuti *kerja bakti* pada:\n🗓 [hari, tanggal]\n⏰ [jam]\n📍 [lokasi]\n\nMohon membawa peralatan kebersihan. Terima kasih.' },
  { ID_Template: 'TP-03', Nama: 'Info Darurat', Kategori: 'Darurat', Isi: '⚠️ *INFO PENTING* ⚠️\n\nBapak/Ibu warga {perumahan},\n[tulis informasi di sini]\n\n— Pengurus {perumahan}' },
  { ID_Template: 'TP-04', Nama: 'Pengumuman Umum', Kategori: 'Umum', Isi: '{sapaan} Bapak/Ibu {nama},\n\n[tulis pengumuman di sini]\n\nTerima kasih.\n— Pengurus {perumahan}' },
  { ID_Template: 'SYS_KWITANSI', Nama: 'Kwitansi (otomatis)', Kategori: 'Sistem', Isi: '{sapaan} Bapak/Ibu {nama} ({blok}),\n\nPembayaran sebesar *{total}* sudah kami terima dan diverifikasi. ✅\nNo. Kwitansi: *{kwitansi}*\n{rincian}\n\nLihat & unduh kwitansi: {link}\nTerima kasih. — Bendahara {perumahan}' },
  { ID_Template: 'SYS_TOLAK', Nama: 'Bukti ditolak (otomatis)', Kategori: 'Sistem', Isi: '{sapaan} Bapak/Ibu {nama} ({blok}),\n\nMohon maaf, bukti pembayaran sebesar {total} belum dapat kami verifikasi.\nAlasan: {alasan}\n\nSilakan unggah ulang bukti di WargaHuma: {link}\n— Bendahara {perumahan}' },
  { ID_Template: 'SYS_BUKTI', Nama: 'Bukti masuk ke Bendahara (otomatis)', Kategori: 'Sistem', Isi: 'Bukti transfer baru dari {nama} ({blok}) sebesar {total} menunggu verifikasi.\nBuka WargaHuma: {link}' },
  { ID_Template: 'SYS_KEGIATAN', Nama: 'Pengingat kegiatan (otomatis)', Kategori: 'Sistem', Isi: '{sapaan} Bapak/Ibu {nama},\n\nPengingat kegiatan *{judul}*\n🗓 {tanggal}\n⏰ {jam}\n📍 {lokasi}\n\n{deskripsi}\n— Pengurus {perumahan}' },
  { ID_Template: 'SYS_PIN', Nama: 'PIN akun baru (otomatis)', Kategori: 'Sistem', Isi: '{sapaan} Bapak/Ibu {nama},\n\nAkun WargaHuma Anda siap.\nNo. WA: {wa}\nPIN awal: *{pin}*\nMasuk di: {link}\n\nSegera ganti PIN setelah masuk dan jangan bagikan PIN kepada siapa pun.' },
  { ID_Template: 'SYS_LUPA_PIN', Nama: 'Permintaan reset PIN (otomatis)', Kategori: 'Sistem', Isi: '🔑 *Permintaan reset PIN*\n\n{nama} ({keterangan}) dengan No. WA {wa} lupa PIN WargaHuma.\n\nReset di menu Pengaturan → Pengguna & Peran → Reset PIN: {link}\nSetelah direset, PIN kembali ke *{pinawal}* dan wajib diganti saat masuk.' }
];

CC.JENIS_BAWAAN = [
  { ID_Jenis: 'JI-01', Nama: 'Iuran Keamanan & Kebersihan', Nominal: 150000, Periode: 'Bulanan', Aktif: 'Ya', Keterangan: 'Satpam, petugas kebersihan, angkut sampah' },
  { ID_Jenis: 'JI-02', Nama: 'Kas Lingkungan', Nominal: 50000, Periode: 'Bulanan', Aktif: 'Ya', Keterangan: 'Kas umum lingkungan' }
];

/* ---------- Galat ---------- */
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
CC.wajib = function (obj, daftar) {
  var kurang = {};
  daftar.forEach(function (k) { if (obj[k] === undefined || obj[k] === null || String(obj[k]).trim() === '') kurang[k] = 'Wajib diisi'; });
  if (Object.keys(kurang).length) throw CC.galat('VALIDATION', 'Lengkapi isian yang wajib.', kurang);
};

/* ---------- Teks & angka ---------- */
CC.str = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
CC.num = function (v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var n = Number(String(v || '').replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };
CC.ya = function (v) { return /^(ya|y|true|1|aktif|on)$/i.test(String(v === undefined ? '' : v).trim()); };
CC.rp = function (n) { n = Math.round(CC.num(n)); var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '-Rp ' : 'Rp ') + s; };
CC.normWA = function (v) {
  var s = String(v || '').replace(/\D/g, '');
  if (!s) return '';
  if (s.indexOf('62') === 0) return s;
  if (s.charAt(0) === '0') return '62' + s.slice(1);
  if (s.charAt(0) === '8') return '62' + s;
  return s;
};
CC.waValid = function (v) { return /^62\d{8,13}$/.test(String(v || '')); };
CC.emailValid = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); };
CC.samar = function (v) { v = CC.str(v); if (!v) return ''; if (v.length <= 8) return '••••••'; return v.slice(0, 4) + '••••••••' + v.slice(-4); };
CC.samarNama = function (v) { return CC.str(v).split(/\s+/).map(function (w) { return w ? w.charAt(0) + '***' : ''; }).join(' '); };
CC.inisial = function (v) { var p = CC.str(v).replace(/^(bpk|bapak|ibu|bu|pak|sdr|sdri)\.?\s+/i, '').split(/\s+/).filter(Boolean); return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase(); };
CC.daftar = function (v) { return CC.str(v).split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean); };
CC.isiTemplate = function (t, vars) {
  return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m; });
};
CC.sapaan = function (d) {
  var j = d.getHours(), waktu = j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam';
  var pilihan = [waktu, waktu, 'Halo', 'Salam sejahtera', 'Hai'];
  return pilihan[Math.floor(Math.random() * pilihan.length)];
};

/* ---------- Tanggal (waktu lokal = zona waktu skrip) ---------- */
CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
CC.BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
CC.HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
CC.dua = function (n) { return (n < 10 ? '0' : '') + n; };
CC.tgl = function (d) { d = d || CC.env.now(); return d.getFullYear() + '-' + CC.dua(d.getMonth() + 1) + '-' + CC.dua(d.getDate()); };
CC.waktu = function (d) { d = d || CC.env.now(); return CC.tgl(d) + ' ' + CC.dua(d.getHours()) + ':' + CC.dua(d.getMinutes()) + ':' + CC.dua(d.getSeconds()); };
CC.bulan = function (d) { d = d || CC.env.now(); return d.getFullYear() + '-' + CC.dua(d.getMonth() + 1); };
CC.keDate = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) : null; };
CC.tambahHari = function (s, n) { var d = CC.keDate(s) || CC.env.now(); d.setDate(d.getDate() + n); return CC.tgl(d); };
CC.geserBulan = function (b, n) { var y = +b.slice(0, 4), m = +b.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + CC.dua(m + 1); };
CC.namaBulan = function (b) { var m = String(b || '').match(/^(\d{4})-(\d{2})$/); return m ? CC.BULAN[+m[2] - 1] + ' ' + m[1] : String(b || ''); };
CC.tglPanjang = function (s) { var d = CC.keDate(s); return d ? CC.HARI[d.getDay()] + ', ' + d.getDate() + ' ' + CC.BULAN[d.getMonth()] + ' ' + d.getFullYear() : String(s || ''); };
CC.tglPendek = function (s) { var d = CC.keDate(s); return d ? d.getDate() + ' ' + CC.BLN[d.getMonth()] + ' ' + d.getFullYear() : String(s || ''); };
CC.jatuhTempo = function (bulan, hari) {
  var y = +bulan.slice(0, 4), m = +bulan.slice(5, 7), akhir = new Date(y, m, 0).getDate();
  return bulan + '-' + CC.dua(Math.min(Math.max(1, hari || 10), akhir));
};

/* ---------- Setelan ---------- */
CC.setelan = function () {
  var s = {}; Object.keys(CC.SETELAN_BAWAAN).forEach(function (k) { s[k] = CC.SETELAN_BAWAAN[k]; });
  CC.env.db.all('Pengaturan').forEach(function (r) { if (r.Kunci) s[r.Kunci] = CC.str(r.Nilai); });
  return s;
};
CC.daftarBlok = function (s) { return CC.daftar((s || CC.setelan()).DAFTAR_BLOK); };
/** Kolom ada di sheet? (sheet lama sebelum setupAwal diulang belum punya kolom versi baru) */
CC.adaKolom = function (t, k) { var db = CC.env.db; try { return !db.kolom || db.kolom(t).indexOf(k) >= 0; } catch (e) { return false; } };

/* ---------- ID berurutan (dihitung dari isi tabel, tahan edit manual) ---------- */
CC.idBaru = function (tabel, awalan, lebar, jumlah) {
  var key = CC.SKEMA[tabel].key, maks = 0, pola = new RegExp('^' + awalan.replace(/[-]/g, '\\-') + '(\\d+)$');
  CC.env.db.all(tabel).forEach(function (r) { var m = String(r[key] || '').match(pola); if (m && +m[1] > maks) maks = +m[1]; });
  var out = [];
  for (var i = 1; i <= (jumlah || 1); i++) { var s = String(maks + i); while (s.length < lebar) s = '0' + s; out.push(awalan + s); }
  return jumlah ? out : out[0];
};

/* ---------- Lingkup data per peran ---------- */
CC.bolehKK = function (u, kk) {
  if (!kk) return false;
  if (u.peran === 'Admin' || u.peran === 'Bendahara') return true;
  if (u.peran === 'Koordinator') return u.blok.indexOf(String(kk.Blok)) >= 0;
  return u.kk === kk.ID_KK;
};
CC.bisaUbahKK = function (u, kk) { return u.peran === 'Admin' || (u.peran === 'Koordinator' && CC.bolehKK(u, kk)); };
CC.petaKK = function () { var m = {}; CC.env.db.all('Warga_KK').forEach(function (r) { m[r.ID_KK] = r; }); return m; };
CC.petaJenis = function () { var m = {}; CC.env.db.all('Jenis_Iuran').forEach(function (r) { m[r.ID_Jenis] = r; }); return m; };
CC.labelRumah = function (kk) { return kk ? 'Blok ' + kk.Blok + (kk.No_Rumah ? '-' + kk.No_Rumah : '') : ''; };

/* ---------- Audit (NIK dan PIN tidak pernah dicatat) ---------- */
CC.POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|pin|nik|no_kk|otp)/i;
CC.audit = function (ctx, aksi, sheet, id, ringkasan) {
  var r = String(ringkasan || '').replace(/\b\d{16}\b/g, '[disamarkan]').slice(0, 400);
  CC.env.db.tambah('Log_Audit', [{ Waktu: CC.waktu(ctx.now), Pengguna: ctx.u ? ctx.u.nama + ' (' + ctx.u.peran + ')' : 'Publik', Aksi: aksi, Sheet: sheet || '', ID_Data: id || '', Ringkasan: r }]);
};
CC.kolomBerubah = function (lama, baru) {
  return Object.keys(baru).filter(function (k) { return String(lama[k] === undefined ? '' : lama[k]) !== String(baru[k]); })
    .map(function (k) { return CC.POLA_RAHASIA.test(k) ? k + ' (disamarkan)' : k; }).join(', ');
};

/* ---------- Antrean pesan (WA / email) — tidak pernah dikirim di jalur respons ---------- */
CC.antre = function (rows, ctx) {
  if (!rows.length) return 0;
  var ids = CC.idBaru('Antrean_Blast', 'AQ-', 6, rows.length), sekarang = CC.waktu(ctx ? ctx.now : CC.env.now());
  rows.forEach(function (r, i) {
    r.ID_Antre = ids[i]; r.Status = 'Antre'; r.Percobaan = 0; r.Kanal = r.Kanal || 'WA';
    r.Waktu_Kirim = r.Waktu_Kirim || sekarang; r.Dikirim_Pada = ''; r.Respon = '';
    r.Jenis = r.Jenis || 'Sistem'; r.ID_Blast = r.ID_Blast || ''; r.Subjek = r.Subjek || ''; r.ID_KK = r.ID_KK || ''; r.Nama = r.Nama || '';
  });
  CC.env.db.insert('Antrean_Blast', rows);
  CC.env.antreAda(rows.some(function (r) { return r.Jenis !== 'Blast'; }));
  return rows.length;
};
CC.template = function (id) { var t = CC.env.db.get('Template_Pesan', id); if (t) return t.Isi; var b = CC.TEMPLATE_BAWAAN.filter(function (x) { return x.ID_Template === id; })[0]; return b ? b.Isi : ''; };
CC.varsDasar = function (s, now) {
  return { perumahan: s.NAMA_PERUMAHAN, rekening: s.REKENING || '(hubungi Bendahara)', link: s.APP_URL || '', tanggal: CC.tglPanjang(CC.tgl(now)), bulan: CC.namaBulan(CC.bulan(now)), sapaan: CC.sapaan(now) };
};
/** Kirim pesan sistem ke satu KK (WA bila nomor valid). */
CC.pesanKK = function (ctx, kk, idTemplate, vars, jenis) {
  if (!kk || !CC.waValid(kk.No_WA)) return 0;
  var s = CC.setelan(); if (!CC.ya(s.WA_AKTIF)) return 0;
  var v = CC.varsDasar(s, ctx.now); v.nama = kk.Nama_Kepala; v.blok = CC.labelRumah(kk);
  Object.keys(vars || {}).forEach(function (k) { v[k] = vars[k]; });
  return CC.antre([{ Jenis: jenis || 'Sistem', Kanal: 'WA', No_WA: kk.No_WA, Nama: kk.Nama_Kepala, ID_KK: kk.ID_KK, Isi: CC.isiTemplate(CC.template(idTemplate), v) }], ctx);
};
/** Kirim pesan ke pengurus berperan tertentu (WA, atau email sebagai cadangan). */
CC.pesanPengurus = function (ctx, peran, idTemplate, vars, subjek) {
  var s = CC.setelan(), v = CC.varsDasar(s, ctx.now), rows = [];
  Object.keys(vars || {}).forEach(function (k) { v[k] = vars[k]; });
  CC.env.db.all('Pengguna').forEach(function (p) {
    if (p.Peran !== peran || !CC.ya(p.Aktif)) return;
    var isi = CC.isiTemplate(CC.template(idTemplate), v);
    if (CC.ya(s.WA_AKTIF) && CC.waValid(p.No_WA)) rows.push({ Jenis: 'Sistem', Kanal: 'WA', No_WA: p.No_WA, Nama: p.Nama, Isi: isi });
    else if (CC.ya(s.EMAIL_AKTIF) && CC.emailValid(p.Email)) rows.push({ Jenis: 'Sistem', Kanal: 'EMAIL', No_WA: p.Email, Nama: p.Nama, Subjek: subjek || 'WargaHuma', Isi: isi });
  });
  return CC.antre(rows, ctx);
};

/* ---------- Pintu eksekusi aksi (RBAC di setiap aksi) ---------- */
CC.handle = function (req) {
  var a = CC.A[req.action], p = req.payload || {}, sesi = {};
  if (!a) return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi tidak dikenal: ' + req.action } };
  try {
    var u = null, ctx;
    if (!a.publik) {
      u = CC.verifikasiToken(req.token, sesi);
      if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk kembali.' } };
      ctx = { u: u, now: CC.env.now() };
      if (a.roles && a.roles.indexOf(u.peran) < 0) {
        CC.audit(ctx, 'AKSES_DITOLAK', '', '', req.action);
        return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses untuk fitur ini.' } };
      }
      if (u.wajibGanti && !a.saatGantiPin) return { ok: false, error: { code: 'GANTI_PIN', message: 'Ganti PIN terlebih dahulu.' } };
    } else ctx = { u: null, now: CC.env.now() };
    var pra = a.pra ? a.pra(ctx, p) : null;
    var data = a.tulis ? CC.env.lock(function () { ctx.now = CC.env.now(); return a.fn(ctx, p, pra); }) : a.fn(ctx, p, pra);
    if (data && data.__gagal) return { ok: false, error: data.__gagal };   // gagal TANPA membatalkan tulisan (mis. hitung salah PIN)
    var res = { ok: true, data: data === undefined ? null : data };
    if (sesi.tokenBaru) res.tokenBaru = sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code) console.error((req.action || '') + ': ' + (e.stack || e.message));
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan server: ' + e.message, fields: e.fields || null } };
  }
};
/** Daftarkan aksi. roles: daftar peran; opsi: { tulis, publik, pra, saatGantiPin } */
CC.aksi = function (nama, roles, fn, opsi) {
  opsi = opsi || {};
  if (!roles && !opsi.publik) roles = ['Admin'];                       // aman-gagal: tanpa daftar peran = khusus Admin
  CC.A[nama] = { roles: roles, fn: fn, tulis: !!opsi.tulis, publik: !!opsi.publik, pra: opsi.pra || null, saatGantiPin: !!opsi.saatGantiPin };
};
/* aksi yang terdaftar sebelum berkas ini dimuat (urutan berkas di editor bebas) */
(function () { var q = CC._antri || []; CC._antri = []; q.forEach(function (a) { CC.aksi.apply(null, a); }); })();

/* ===== Logika_Auth.gs ===== */
/* =====================================================================
 * Logika_Auth.gs — login No. WA + PIN, sesi HMAC, boot, kelola pengguna.
 * PIN disimpan sebagai hash HMAC ber-salt + pepper (PIN_PEPPER di Script
 * Properties), sehingga isi sheet Pengguna saja tidak cukup untuk menebak PIN.
 * ===================================================================== */
var CC = CC || {};
CC.aksi = CC.aksi || function () { (CC._antri = CC._antri || []).push(arguments); };   // urutan berkas bebas
CC.SEMUA = CC.SEMUA || ['Admin', 'Bendahara', 'Koordinator', 'Warga']; CC.PENGURUS = CC.PENGURUS || ['Admin', 'Bendahara', 'Koordinator'];
CC.SESI_HARI = 7;
CC.MENU = {
  Admin: ['dashboard', 'warga', 'iuran', 'kas', 'kegiatan', 'blast', 'laporan', 'pengaturan'],
  Bendahara: ['dashboard', 'warga', 'iuran', 'kas', 'kegiatan', 'blast', 'laporan'],
  Koordinator: ['dashboard', 'warga', 'iuran', 'kas', 'kegiatan', 'blast', 'laporan'],
  Warga: ['beranda', 'tagihan', 'kegiatan', 'info', 'akun']
};

CC.samaAman = function (a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
};
/** v1.1: akun baru & reset PIN memakai PIN awal ini (tanpa perlu WA). Wajib diganti saat masuk; PIN baru tidak boleh sama. */
CC.PIN_AWAL = '123456';
CC.pinLemah = function (pin) {
  return /^(\d)\1{5}$/.test(pin) || ['123456', '654321', '012345', '543210', '123123', '112233', '121212'].indexOf(pin) >= 0;
};

/* ---------- Token sesi stateless: payload.base64url + "." + HMAC(SESSION_SECRET) ---------- */
CC.buatToken = function (u, now) {
  var t = now.getTime();
  var p = { u: u.id, r: u.peran, n: u.nama, b: (u.blok || []).join(','), k: u.kk || '', i: t, x: t + CC.SESI_HARI * 864e5, d: u.darurat ? 1 : 0, g: u.wajibGanti ? 1 : 0 };
  var body = CC.env.b64url(JSON.stringify(p));
  return body + '.' + CC.env.hmac(body, 'SESSION_SECRET');
};
CC.verifikasiToken = function (token, sesi) {
  try {
    var parts = String(token || '').split('.');
    if (parts.length !== 2 || !CC.samaAman(CC.env.hmac(parts[0], 'SESSION_SECRET'), parts[1])) return null;
    var p = JSON.parse(CC.env.unb64url(parts[0])), now = CC.env.now().getTime();
    if (!p.x || p.x < now) return null;
    var rev = Number(CC.env.prop('REV_' + p.u, '0')) || 0;
    if (p.i < rev) return null;                                     // sesi dicabut (PIN direset / peran diubah)
    var u = { id: p.u, peran: p.r, nama: p.n, blok: p.b ? String(p.b).split(',') : [], kk: p.k || '', darurat: !!p.d, wajibGanti: !!p.g };
    if (sesi && now - p.i > CC.SESI_HARI * 864e5 / 2) sesi.tokenBaru = CC.buatToken(u, CC.env.now());   // sesi bergeser
    return u;
  } catch (e) { return null; }
};
CC.cabutSesi = function (id, now) { CC.env.setProp('REV_' + id, String(now.getTime())); };
CC.userDariBaris = function (r) {
  return { id: r.ID_Pengguna, peran: r.Peran, nama: r.Nama, blok: CC.daftar(r.Blok_Tanggung_Jawab), kk: CC.str(r.ID_KK), darurat: false, wajibGanti: CC.ya(r.Wajib_Ganti_PIN) };
};

/* ---------- Login ---------- */
CC.aksi('auth.login', null, function (ctx, p) {
  var now = ctx.now;
  if (p.darurat) return CC.loginDarurat(ctx, p);
  var wa = CC.normWA(p.wa), pin = CC.str(p.pin);
  if (!CC.waValid(wa) || !/^\d{6}$/.test(pin)) return { __gagal: { code: 'VALIDATION', message: 'Isi No. WhatsApp dan PIN 6 digit.' } };
  var u = CC.env.db.all('Pengguna').filter(function (r) { return r.No_WA === wa; })[0];
  var salah = { __gagal: { code: 'AUTH_FAILED', message: 'No. WhatsApp atau PIN salah.' } };
  if (!u) return salah;
  if (!CC.ya(u.Aktif)) return { __gagal: { code: 'AUTH_FAILED', message: 'Akun Anda dinonaktifkan. Hubungi pengurus.' } };
  var kunci = CC.keDate(u.Kunci_Sampai);
  if (kunci && kunci > now) return { __gagal: { code: 'LOCKED', message: 'Akun terkunci karena 5 kali salah PIN. Coba lagi pukul ' + CC.dua(kunci.getHours()) + ':' + CC.dua(kunci.getMinutes()) + '.' } };
  if (!u.Hash_PIN) return { __gagal: { code: 'AUTH_FAILED', message: 'PIN akun ini belum diatur. Minta pengurus untuk reset PIN.' } };
  if (!CC.samaAman(CC.env.hashPin(pin, u.Salt), u.Hash_PIN)) {
    var gagal = CC.num(u.Gagal_Login) + 1, patch = { Gagal_Login: gagal };
    if (gagal >= 5) { var k = new Date(now.getTime() + 15 * 60000); patch = { Gagal_Login: 0, Kunci_Sampai: CC.waktu(k) }; CC.audit(ctx, 'LOGIN_TERKUNCI', 'Pengguna', u.ID_Pengguna, u.Nama); }
    CC.env.db.update('Pengguna', u.ID_Pengguna, patch);
    return gagal >= 5 ? { __gagal: { code: 'LOCKED', message: 'PIN salah 5 kali. Akun dikunci 15 menit.' } }
      : { __gagal: { code: 'AUTH_FAILED', message: 'No. WhatsApp atau PIN salah. Sisa percobaan: ' + (5 - gagal) + '.' } };
  }
  var sukses = { Gagal_Login: 0, Kunci_Sampai: '', Login_Terakhir: CC.waktu(now) };
  if (CC.str(u.Minta_Reset_PIN)) sukses.Minta_Reset_PIN = '';           // ternyata ingat PIN: permintaan reset selesai
  CC.env.db.update('Pengguna', u.ID_Pengguna, sukses);
  CC.audit({ u: { nama: u.Nama, peran: u.Peran }, now: now }, 'LOGIN', 'Pengguna', u.ID_Pengguna, '');
  var me = CC.userDariBaris(u);
  return { token: CC.buatToken(me, now), me: me };
}, { tulis: true, publik: true });

CC.loginDarurat = function (ctx, p) {
  var now = ctx.now.getTime(), sampai = Number(CC.env.prop('DARURAT_KUNCI_SAMPAI', '0')) || 0;
  if (sampai > now) return { __gagal: { code: 'LOCKED', message: 'Akses darurat terkunci 15 menit karena terlalu banyak percobaan.' } };
  var user = CC.str(p.user), ok = user && user === CC.env.prop('EMERGENCY_USER') && CC.env.prop('EMERGENCY_PASS_HASH') &&
    CC.samaAman(CC.env.hashSandi(CC.str(p.sandi), CC.env.prop('EMERGENCY_SALT')), CC.env.prop('EMERGENCY_PASS_HASH'));
  if (!ok) {
    var n = (Number(CC.env.prop('DARURAT_GAGAL', '0')) || 0) + 1;
    if (n >= 5) { CC.env.setProp('DARURAT_KUNCI_SAMPAI', String(now + 15 * 60000)); CC.env.setProp('DARURAT_GAGAL', '0'); }
    else CC.env.setProp('DARURAT_GAGAL', String(n));
    CC.audit(ctx, 'DARURAT_GAGAL', '', '', 'percobaan ke-' + n);
    return { __gagal: { code: 'AUTH_FAILED', message: 'Nama pengguna atau kata sandi darurat salah.' } };
  }
  CC.env.setProp('DARURAT_GAGAL', '0');
  var me = { id: 'darurat', peran: 'Admin', nama: 'Akses Darurat', blok: [], kk: '', darurat: true, wajibGanti: false };
  CC.audit({ u: me, now: ctx.now }, 'LOGIN_DARURAT', '', '', '');
  return { token: CC.buatToken(me, ctx.now), me: me };
};

CC.aksi('auth.gantiPin', CC.SEMUA, function (ctx, p) {
  if (ctx.u.darurat) throw CC.galat('VALIDATION', 'Akses darurat tidak memakai PIN. Buat akun Admin di Pengaturan → Pengguna.');
  var u = CC.env.db.get('Pengguna', ctx.u.id); if (!u) throw CC.galat('NOT_FOUND', 'Akun tidak ditemukan.');
  var lama = CC.str(p.lama), baru = CC.str(p.baru);
  if (!CC.samaAman(CC.env.hashPin(lama, u.Salt), u.Hash_PIN)) throw CC.galat('VALIDATION', 'PIN lama salah.', { lama: 'PIN lama salah' });
  if (!/^\d{6}$/.test(baru)) throw CC.galat('VALIDATION', 'PIN baru harus 6 digit angka.', { baru: 'Harus 6 digit' });
  if (baru === lama) throw CC.galat('VALIDATION', 'PIN baru harus berbeda dari PIN lama.', { baru: 'Sama dengan PIN lama' });
  if (CC.pinLemah(baru)) throw CC.galat('VALIDATION', 'PIN terlalu mudah ditebak. Pilih kombinasi lain.', { baru: 'Terlalu mudah ditebak' });
  var salt = CC.env.uuid();
  CC.env.db.update('Pengguna', u.ID_Pengguna, { Salt: salt, Hash_PIN: CC.env.hashPin(baru, salt), Wajib_Ganti_PIN: 'Tidak' });
  CC.cabutSesi(u.ID_Pengguna, new Date(ctx.now.getTime() - 1));  // perangkat lain keluar
  CC.audit(ctx, 'GANTI_PIN', 'Pengguna', u.ID_Pengguna, '');
  var me = CC.userDariBaris(CC.env.db.get('Pengguna', u.ID_Pengguna));
  return { token: CC.buatToken(me, ctx.now), me: me };
}, { tulis: true, saatGantiPin: true });

/* ---------- Info publik untuk layar masuk ---------- */
CC.aksi('auth.info', null, function () {
  var s = CC.setelan(), o = {};
  CC.SETELAN_PUBLIK.forEach(function (k) { o[k] = s[k]; });
  o.versi = CC.APP_VERSION;
  return o;
}, { publik: true });
/* ---------- Lupa PIN (v1.1): beri tahu Admin lewat WA. Jawaban selalu sama agar tidak membocorkan nomor terdaftar. ---------- */
CC.aksi('auth.lupaPin', null, function (ctx, p) {
  var wa = CC.normWA(p.wa), s = CC.setelan(), now = ctx.now.getTime();
  if (!CC.waValid(wa)) throw CC.galat('VALIDATION', 'Isi No. WhatsApp yang benar.', { wa: 'Isi No. WhatsApp yang benar' });
  var balas = { pesan: 'Permintaan terkirim ke Admin. Setelah PIN direset, Admin akan memberi tahu Anda PIN awal untuk masuk.', kontak: s.KONTAK_PENGURUS || '' };
  var log = {}; try { log = JSON.parse(CC.env.prop('LUPA_PIN_LOG', '{}')) || {}; } catch (e) { log = {}; }
  Object.keys(log).forEach(function (k) { if (now - log[k] > 3600000) delete log[k]; });
  if ((log[wa] && now - log[wa] < 10 * 60000) || Object.keys(log).length >= 30) return balas;   // anti-spam: 1×/10 menit per nomor, maks. 30/jam
  log[wa] = now; CC.env.setProp('LUPA_PIN_LOG', JSON.stringify(log));
  var u = CC.env.db.all('Pengguna').filter(function (r) { return r.No_WA === wa; })[0];
  if (!u || !CC.ya(u.Aktif)) { CC.audit(ctx, 'LUPA_PIN', 'Pengguna', '', 'nomor tidak terdaftar / nonaktif'); return balas; }
  if (CC.adaKolom('Pengguna', 'Minta_Reset_PIN')) CC.env.db.update('Pengguna', u.ID_Pengguna, { Minta_Reset_PIN: CC.waktu(ctx.now) });
  var kk = u.ID_KK ? CC.env.db.get('Warga_KK', u.ID_KK) : null;
  var ket = u.Peran + (kk ? ' · ' + CC.labelRumah(kk) : u.Peran === 'Koordinator' && u.Blok_Tanggung_Jawab ? ' · Blok ' + u.Blok_Tanggung_Jawab : '');
  var link = s.APP_URL ? s.APP_URL.replace(/\/+$/, '') + '/#/pengaturan?tab=pengguna' : '';
  var n = CC.pesanPengurus(ctx, 'Admin', 'SYS_LUPA_PIN', { nama: u.Nama, keterangan: ket, wa: '+' + u.No_WA, link: link, pinawal: CC.PIN_AWAL }, 'Permintaan reset PIN');
  CC.audit(ctx, 'LUPA_PIN', 'Pengguna', u.ID_Pengguna, u.Nama + ' · ' + n + ' pesan ke Admin');
  return balas;
}, { tulis: true, publik: true });
CC.aksi('sistem.ping', null, function () { return { pesan: 'WargaHuma aktif', versi: CC.APP_VERSION }; }, { publik: true });

/* ---------- Boot: satu panggilan untuk seluruh kerangka aplikasi ---------- */
CC.badge = function (ctx) {
  var u = ctx.u, b = { verifikasi: 0, persetujuan: 0, tagihan: 0, agenda: 0 }, kk = null;
  var hariIni = CC.tgl(ctx.now), tiga = CC.tambahHari(hariIni, 3);
  if (u.peran === 'Admin' || u.peran === 'Bendahara')
    b.verifikasi = CC.env.db.all('Pembayaran').filter(function (r) { return r.Status === 'Menunggu'; }).length;
  if (u.peran === 'Admin' || u.peran === 'Koordinator') {
    var peta = CC.petaKK();
    b.persetujuan = CC.env.db.all('Perubahan_Kontak').filter(function (r) { return r.Status === 'Menunggu' && CC.bolehKK(u, peta[r.ID_KK]); }).length;
  }
  if (u.peran === 'Admin') b.resetPin = CC.env.db.all('Pengguna').filter(function (r) { return CC.str(r.Minta_Reset_PIN) !== ''; }).length;
  if (u.peran === 'Warga') b.tagihan = CC.env.db.all('Tagihan').filter(function (r) { return r.ID_KK === u.kk && r.Status === 'Belum'; }).length;
  b.agenda = CC.env.db.all('Kegiatan').filter(function (r) { return r.Status !== 'Batal' && r.Tanggal >= hariIni && r.Tanggal <= tiga; }).length;
  return b;
};
CC.aksi('auth.badge', CC.SEMUA, function (ctx) { return CC.badge(ctx); });
CC.aksi('auth.boot', CC.SEMUA, function (ctx) {
  var s = CC.setelan(), u = ctx.u, kk = u.kk ? CC.env.db.get('Warga_KK', u.kk) : null;
  return {
    me: { id: u.id, nama: u.nama, peran: u.peran, blok: u.blok, kk: u.kk, darurat: u.darurat, wajibGanti: u.wajibGanti,
      rumah: kk ? CC.labelRumah(kk) : '', namaKK: kk ? kk.Nama_Kepala : '' },
    menu: CC.MENU[u.peran] || [],
    app: {
      nama: s.NAMA_PERUMAHAN, alamat: s.ALAMAT, zona: s.ZONA, rekening: s.REKENING, kontak: s.KONTAK_PENGURUS, appUrl: s.APP_URL,
      kaling: s.NAMA_KALING, bendahara: s.NAMA_BENDAHARA, blok: CC.daftarBlok(s), kategoriKas: CC.daftar(s.KATEGORI_KAS),
      kategoriKegiatan: CC.daftar(s.KATEGORI_KEGIATAN), jatuhTempo: CC.num(s.JATUH_TEMPO_HARI) || 10,
      field: { nik: CC.ya(s.FIELD_NIK), nokk: CC.ya(s.FIELD_NOKK), dokumen: CC.ya(s.FIELD_DOKUMEN) }, optOut: CC.ya(s.OPT_OUT_AKTIF), versi: CC.APP_VERSION
    },
    jenis: CC.env.db.all('Jenis_Iuran').map(function (r) { return { id: r.ID_Jenis, nama: r.Nama, nominal: CC.num(r.Nominal), periode: r.Periode, aktif: CC.ya(r.Aktif) }; }),
    badge: CC.badge(ctx)
  };
}, { saatGantiPin: true });

/* ---------- Kelola pengguna (Admin) ---------- */
CC.barisPengguna = function (r, peta) {
  var kk = peta[r.ID_KK];
  return { ID_Pengguna: r.ID_Pengguna, Nama: r.Nama, No_WA: r.No_WA, Email: r.Email, Peran: r.Peran, Blok_Tanggung_Jawab: r.Blok_Tanggung_Jawab, ID_KK: r.ID_KK,
    rumah: kk ? CC.labelRumah(kk) : '', Aktif: CC.ya(r.Aktif), punyaPin: !!r.Hash_PIN, wajibGanti: CC.ya(r.Wajib_Ganti_PIN), Login_Terakhir: r.Login_Terakhir,
    terkunci: !!(CC.keDate(r.Kunci_Sampai) && CC.keDate(r.Kunci_Sampai) > CC.env.now()), mintaReset: CC.str(r.Minta_Reset_PIN) };
};
CC.aksi('pengguna.list', ['Admin'], function () {
  var peta = CC.petaKK();
  return CC.env.db.all('Pengguna').map(function (r) { return CC.barisPengguna(r, peta); });
});
CC.pinBaru = function () { var p; do { p = CC.env.angkaAcak(6); } while (CC.pinLemah(p)); return p; };
CC.kirimPin = function (ctx, row, pin) {
  var s = CC.setelan(), v = CC.varsDasar(s, ctx.now);
  v.nama = row.Nama; v.wa = row.No_WA; v.pin = pin;
  return CC.antre([{ Jenis: 'PIN', Kanal: 'WA', No_WA: row.No_WA, Nama: row.Nama, ID_KK: row.ID_KK || '', Isi: CC.isiTemplate(CC.template('SYS_PIN'), v) }], ctx);
};
CC.aksi('pengguna.simpan', ['Admin'], function (ctx, p) {
  CC.wajib(p, ['Nama', 'No_WA', 'Peran']);
  var wa = CC.normWA(p.No_WA), id = CC.str(p.ID_Pengguna), lama = id ? CC.env.db.get('Pengguna', id) : null;
  if (!CC.waValid(wa)) throw CC.galat('VALIDATION', 'No. WA harus berformat 62xxx.', { No_WA: 'Format 62xxx' });
  if (CC.PERAN.indexOf(p.Peran) < 0) throw CC.galat('VALIDATION', 'Peran tidak dikenal.', { Peran: 'Pilih peran' });
  if (p.Email && !CC.emailValid(p.Email)) throw CC.galat('VALIDATION', 'Format email salah.', { Email: 'Format email salah' });
  var ganda = CC.env.db.all('Pengguna').filter(function (r) { return r.No_WA === wa && r.ID_Pengguna !== id; })[0];
  if (ganda) throw CC.galat('VALIDATION', 'No. WA sudah dipakai akun ' + ganda.Nama + '.', { No_WA: 'Sudah terdaftar' });
  var blok = CC.daftar(p.Blok_Tanggung_Jawab).join(','), idKK = CC.str(p.ID_KK);
  if (p.Peran === 'Koordinator' && !blok) throw CC.galat('VALIDATION', 'Koordinator wajib punya blok tanggung jawab.', { Blok_Tanggung_Jawab: 'Pilih blok' });
  if (p.Peran === 'Warga' && !idKK) {
    var cocok = CC.env.db.all('Warga_KK').filter(function (k) { return k.No_WA === wa; })[0];
    if (!cocok) throw CC.galat('VALIDATION', 'Akun Warga harus terhubung ke data KK.', { ID_KK: 'Pilih KK' });
    idKK = cocok.ID_KK;
  }
  var row = { Nama: CC.str(p.Nama), No_WA: wa, Email: CC.str(p.Email), Peran: p.Peran, Blok_Tanggung_Jawab: p.Peran === 'Koordinator' ? blok : '', ID_KK: idKK, Aktif: p.Aktif === false || p.Aktif === 'Tidak' ? 'Tidak' : 'Ya' };
  var pin = '';
  if (lama) {
    CC.env.db.update('Pengguna', id, row);
    if (lama.Peran !== row.Peran || lama.Blok_Tanggung_Jawab !== row.Blok_Tanggung_Jawab || lama.Aktif !== row.Aktif || lama.No_WA !== row.No_WA || lama.ID_KK !== row.ID_KK) CC.cabutSesi(id, ctx.now);
    CC.audit(ctx, 'UBAH_PENGGUNA', 'Pengguna', id, CC.kolomBerubah(lama, row));
  } else {
    id = CC.idBaru('Pengguna', 'US-', 3); pin = CC.PIN_AWAL; var salt = CC.env.uuid();
    row.ID_Pengguna = id; row.Salt = salt; row.Hash_PIN = CC.env.hashPin(pin, salt); row.Wajib_Ganti_PIN = 'Ya'; row.Gagal_Login = 0; row.Kunci_Sampai = ''; row.Login_Terakhir = ''; row.Tgl_Dibuat = CC.waktu(ctx.now);
    CC.env.db.insert('Pengguna', [row]);
    CC.audit(ctx, 'TAMBAH_PENGGUNA', 'Pengguna', id, row.Nama + ' · ' + row.Peran);
    if (p.kirimWA) CC.kirimPin(ctx, row, pin);
  }
  return { id: id, pin: pin };
}, { tulis: true });
CC.aksi('pengguna.resetPin', ['Admin'], function (ctx, p) {
  var r = CC.env.db.get('Pengguna', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
  var pin = CC.PIN_AWAL, salt = CC.env.uuid(), patch = { Salt: salt, Hash_PIN: CC.env.hashPin(pin, salt), Wajib_Ganti_PIN: 'Ya', Gagal_Login: 0, Kunci_Sampai: '' };
  if (CC.adaKolom('Pengguna', 'Minta_Reset_PIN')) patch.Minta_Reset_PIN = '';
  CC.env.db.update('Pengguna', r.ID_Pengguna, patch);
  CC.cabutSesi(r.ID_Pengguna, ctx.now);
  CC.audit(ctx, 'RESET_PIN', 'Pengguna', r.ID_Pengguna, r.Nama);
  if (p.kirimWA) CC.kirimPin(ctx, r, pin);
  return { pin: pin, nama: r.Nama, wa: r.No_WA };
}, { tulis: true });
CC.aksi('pengguna.hapus', ['Admin'], function (ctx, p) {
  if (p.id === ctx.u.id) throw CC.galat('VALIDATION', 'Tidak bisa menghapus akun yang sedang dipakai.');
  var r = CC.env.db.get('Pengguna', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
  CC.env.db.remove('Pengguna', r.ID_Pengguna); CC.cabutSesi(r.ID_Pengguna, ctx.now);
  CC.audit(ctx, 'HAPUS_PENGGUNA', 'Pengguna', r.ID_Pengguna, r.Nama);
  return { id: r.ID_Pengguna };
}, { tulis: true });
CC.aksi('pengguna.buatMassal', ['Admin'], function (ctx, p) {
  var blok = CC.str(p.blok), punya = {}, hasil = [], baris = [];
  CC.env.db.all('Pengguna').forEach(function (r) { punya[r.No_WA] = 1; if (r.ID_KK) punya['kk_' + r.ID_KK] = 1; });
  var calon = CC.env.db.all('Warga_KK').filter(function (k) {
    return CC.ya(k.Aktif) && CC.waValid(k.No_WA) && (!blok || blok === 'Semua' || k.Blok === blok) && !punya[k.No_WA] && !punya['kk_' + k.ID_KK];
  });
  if (!calon.length) return { dibuat: [], pesan: 'Semua KK di pilihan ini sudah punya akun (atau No. WA belum valid).' };
  var ids = CC.idBaru('Pengguna', 'US-', 3, calon.length);
  calon.forEach(function (k, i) {
    if (punya[k.No_WA]) return; punya[k.No_WA] = 1;
    var pin = CC.PIN_AWAL, salt = CC.env.uuid();
    var row = { ID_Pengguna: ids[i], Nama: k.Nama_Kepala, No_WA: k.No_WA, Email: k.Email || '', Peran: 'Warga', Blok_Tanggung_Jawab: '', ID_KK: k.ID_KK, Salt: salt, Hash_PIN: CC.env.hashPin(pin, salt),
      Aktif: 'Ya', Wajib_Ganti_PIN: 'Ya', Gagal_Login: 0, Kunci_Sampai: '', Login_Terakhir: '', Tgl_Dibuat: CC.waktu(ctx.now) };
    baris.push(row); hasil.push({ nama: k.Nama_Kepala, rumah: CC.labelRumah(k), wa: k.No_WA, pin: pin });
    if (p.kirimWA) CC.kirimPin(ctx, row, pin);
  });
  CC.env.db.insert('Pengguna', baris);
  CC.audit(ctx, 'BUAT_AKUN_MASSAL', 'Pengguna', '', baris.length + ' akun warga · blok ' + (blok || 'Semua'));
  return { dibuat: hasil };
}, { tulis: true });

/* ===== Logika_Warga.gs ===== */
/* =====================================================================
 * Logika_Warga.gs — data KK & anggota keluarga, impor massal,
 * persetujuan perubahan kontak, dokumen identitas (opsional).
 * NIK / No. KK hanya tampil penuh untuk Admin; peran lain tersamar.
 * ===================================================================== */
var CC = CC || {};
CC.aksi = CC.aksi || function () { (CC._antri = CC._antri || []).push(arguments); };   // urutan berkas bebas
CC.SEMUA = CC.SEMUA || ['Admin', 'Bendahara', 'Koordinator', 'Warga']; CC.PENGURUS = CC.PENGURUS || ['Admin', 'Bendahara', 'Koordinator'];
CC.HUNI = ['Tetap', 'Kontrak'];
CC.RUMAH = ['Milik', 'Sewa'];
CC.HUBUNGAN = ['Istri', 'Suami', 'Anak', 'Orang Tua', 'Mertua', 'Cucu', 'Saudara', 'Lainnya'];

/** Status iuran per KK untuk satu bulan: Lunas | Menunggu | Belum | '' (belum ada tagihan) */
CC.statusKKBulan = function (bulan) {
  var m = {};
  CC.env.db.all('Tagihan').forEach(function (t) {
    if (t.Bulan !== bulan) return;
    var s = m[t.ID_KK] || (m[t.ID_KK] = { lunas: 0, tunggu: 0, belum: 0 });
    if (t.Status === 'Lunas') s.lunas++; else if (t.Status === 'Menunggu Verifikasi') s.tunggu++; else s.belum++;
  });
  var out = {};
  Object.keys(m).forEach(function (k) { var s = m[k]; out[k] = s.belum ? 'Belum' : s.tunggu ? 'Menunggu' : 'Lunas'; });
  return out;
};
CC.tampilSensitif = function (u, nilai, aktif) { if (!aktif) return undefined; return u.peran === 'Admin' ? CC.str(nilai) : CC.samar(nilai); };
CC.barisKK = function (u, r, s, st) {
  return { ID_KK: r.ID_KK, Nama_Kepala: r.Nama_Kepala, Blok: r.Blok, No_Rumah: r.No_Rumah, No_WA: r.No_WA, Email: r.Email, Status_Huni: r.Status_Huni, Status_Rumah: r.Status_Rumah,
    Jumlah_Jiwa: CC.num(r.Jumlah_Jiwa), Aktif: CC.ya(r.Aktif), Terima_Info: r.Terima_Info !== 'Tidak',
    NIK: CC.tampilSensitif(u, r.NIK, CC.ya(s.FIELD_NIK)), No_KK: CC.tampilSensitif(u, r.No_KK, CC.ya(s.FIELD_NOKK)),
    adaDokumen: CC.ya(s.FIELD_DOKUMEN) ? !!r.Link_Dokumen : undefined, iuran: st ? (st[r.ID_KK] || '') : undefined, Tgl_Update: r.Tgl_Update };
};

CC.aksi('warga.list', CC.SEMUA, function (ctx) {
  var s = CC.setelan(), st = CC.statusKKBulan(CC.bulan(ctx.now));
  return CC.env.db.all('Warga_KK').filter(function (r) { return CC.bolehKK(ctx.u, r); })
    .map(function (r) { return CC.barisKK(ctx.u, r, s, st); })
    .sort(function (a, b) { return (a.Blok + CC.dua(+a.No_Rumah || 0) + a.No_Rumah).localeCompare(b.Blok + CC.dua(+b.No_Rumah || 0) + b.No_Rumah); });
});

CC.aksi('warga.detail', CC.SEMUA, function (ctx, p) {
  var kk = CC.env.db.get('Warga_KK', p.id), s = CC.setelan(), u = ctx.u;
  if (!kk || !CC.bolehKK(u, kk)) throw CC.galat('NOT_FOUND', 'Data KK tidak ditemukan atau di luar wewenang Anda.');
  var jenis = CC.petaJenis(), keg = {};
  CC.env.db.all('Kegiatan').forEach(function (k) { keg[k.ID_Kegiatan] = k; });
  var umur = function (t) { var d = CC.keDate(t); if (!d) return ''; var n = ctx.now.getFullYear() - d.getFullYear(); if (ctx.now < new Date(ctx.now.getFullYear(), d.getMonth(), d.getDate())) n--; return n; };
  return {
    kk: CC.barisKK(u, kk, s, CC.statusKKBulan(CC.bulan(ctx.now))),
    catatan: u.peran === 'Warga' ? '' : kk.Catatan,
    anggota: CC.env.db.all('Anggota_Keluarga').filter(function (a) { return a.ID_KK === kk.ID_KK; }).map(function (a) {
      return { ID_Anggota: a.ID_Anggota, Nama: a.Nama, Hubungan: a.Hubungan, Tgl_Lahir: a.Tgl_Lahir, umur: umur(a.Tgl_Lahir), Jenis_Kelamin: a.Jenis_Kelamin, Pekerjaan: a.Pekerjaan, NIK: CC.tampilSensitif(u, a.NIK, CC.ya(s.FIELD_NIK)) };
    }),
    tagihan: CC.env.db.all('Tagihan').filter(function (t) { return t.ID_KK === kk.ID_KK; }).sort(function (a, b) { return b.Bulan.localeCompare(a.Bulan); }).slice(0, 48).map(function (t) {
      return { ID_Tagihan: t.ID_Tagihan, Bulan: t.Bulan, nama: t.Nama_Tagihan || (jenis[t.ID_Jenis] || {}).Nama, jumlah: CC.num(t.Nominal) - CC.num(t.Potongan), Status: t.Status, Jatuh_Tempo: t.Jatuh_Tempo, Tgl_Lunas: t.Tgl_Lunas };
    }),
    kehadiran: CC.env.db.all('Kehadiran').filter(function (h) { return h.ID_KK === kk.ID_KK; }).map(function (h) {
      var k = keg[h.ID_Kegiatan] || {}; return { judul: k.Judul || h.ID_Kegiatan, tanggal: k.Tanggal || '', status: h.Status_Hadir, catatan: h.Catatan };
    }).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); }).slice(0, 30),
    akun: CC.env.db.all('Pengguna').filter(function (x) { return x.ID_KK === kk.ID_KK; }).map(function (x) { return { nama: x.Nama, aktif: CC.ya(x.Aktif), login: x.Login_Terakhir }; })[0] || null,
    ajuan: CC.env.db.all('Perubahan_Kontak').filter(function (x) { return x.ID_KK === kk.ID_KK && x.Status === 'Menunggu'; }).map(function (x) { return { id: x.ID_Ubah, data: JSON.parse(x.Data_Baru || '{}'), tgl: x.Tgl_Ajuan }; })[0] || null,
    bisaUbah: CC.bisaUbahKK(u, kk)
  };
});

CC.validasiKK = function (u, d, s, idSendiri) {
  var err = {};
  if (!CC.str(d.Nama_Kepala)) err.Nama_Kepala = 'Wajib diisi';
  var blok = CC.daftarBlok(s);
  if (blok.indexOf(CC.str(d.Blok)) < 0) err.Blok = 'Pilih blok dari daftar';
  else if (u.peran === 'Koordinator' && u.blok.indexOf(CC.str(d.Blok)) < 0) err.Blok = 'Di luar blok tanggung jawab Anda';
  if (!CC.str(d.No_Rumah)) err.No_Rumah = 'Wajib diisi';
  var wa = CC.normWA(d.No_WA);
  if (!CC.waValid(wa)) err.No_WA = 'Format 62xxx (contoh 6281234567890)';
  else {
    var ganda = CC.env.db.all('Warga_KK').filter(function (r) { return r.No_WA === wa && r.ID_KK !== idSendiri && CC.ya(r.Aktif); })[0];
    if (ganda) err.No_WA = 'Sudah dipakai ' + ganda.Nama_Kepala + ' (' + CC.labelRumah(ganda) + ')';
  }
  if (d.Email && !CC.emailValid(d.Email)) err.Email = 'Format email salah';
  if (d.Status_Huni && CC.HUNI.indexOf(d.Status_Huni) < 0) err.Status_Huni = 'Tetap atau Kontrak';
  if (d.Status_Rumah && CC.RUMAH.indexOf(d.Status_Rumah) < 0) err.Status_Rumah = 'Milik atau Sewa';
  if (u.peran === 'Admin' && CC.ya(s.FIELD_NIK) && CC.str(d.NIK) && !/^\d{16}$/.test(CC.str(d.NIK))) err.NIK = 'NIK harus 16 digit';
  if (u.peran === 'Admin' && CC.ya(s.FIELD_NOKK) && CC.str(d.No_KK) && !/^\d{16}$/.test(CC.str(d.No_KK))) err.No_KK = 'No. KK harus 16 digit';
  return err;
};
CC.aksi('warga.simpan', ['Admin', 'Koordinator'], function (ctx, p) {
  var s = CC.setelan(), id = CC.str(p.ID_KK), lama = id ? CC.env.db.get('Warga_KK', id) : null, u = ctx.u;
  if (id && !lama) throw CC.galat('NOT_FOUND', 'Data KK tidak ditemukan.');
  if (lama && !CC.bisaUbahKK(u, lama)) throw CC.galat('FORBIDDEN', 'KK ini di luar blok tanggung jawab Anda.');
  var err = CC.validasiKK(u, p, s, id);
  if (Object.keys(err).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', err);
  var nAnggota = id ? CC.env.db.all('Anggota_Keluarga').filter(function (a) { return a.ID_KK === id; }).length : 0;
  var row = { Nama_Kepala: CC.str(p.Nama_Kepala), Blok: CC.str(p.Blok), No_Rumah: CC.str(p.No_Rumah), No_WA: CC.normWA(p.No_WA), Email: CC.str(p.Email),
    Status_Huni: p.Status_Huni || 'Tetap', Status_Rumah: p.Status_Rumah || 'Milik', Jumlah_Jiwa: nAnggota ? nAnggota + 1 : Math.max(1, CC.num(p.Jumlah_Jiwa) || 1),
    Terima_Info: p.Terima_Info === false || p.Terima_Info === 'Tidak' ? 'Tidak' : 'Ya', Catatan: CC.str(p.Catatan), Tgl_Update: CC.waktu(ctx.now) };
  if (u.peran === 'Admin') { if (CC.ya(s.FIELD_NIK) && p.NIK !== undefined && !/•/.test(p.NIK)) row.NIK = CC.str(p.NIK); if (CC.ya(s.FIELD_NOKK) && p.No_KK !== undefined && !/•/.test(p.No_KK)) row.No_KK = CC.str(p.No_KK); }
  if (lama) {
    CC.env.db.update('Warga_KK', id, row);
    CC.audit(ctx, 'UBAH_KK', 'Warga_KK', id, CC.kolomBerubah(lama, row));
  } else {
    id = CC.idBaru('Warga_KK', 'KK-', 4); row.ID_KK = id; row.Aktif = 'Ya'; row.Link_Dokumen = '';
    if (row.NIK === undefined) row.NIK = ''; if (row.No_KK === undefined) row.No_KK = '';
    CC.env.db.insert('Warga_KK', [row]);
    CC.audit(ctx, 'TAMBAH_KK', 'Warga_KK', id, row.Nama_Kepala + ' · ' + CC.labelRumah(row));
  }
  return { id: id };
}, { tulis: true });

CC.aksi('warga.aktif', ['Admin', 'Koordinator'], function (ctx, p) {
  var kk = CC.env.db.get('Warga_KK', p.id);
  if (!kk || !CC.bisaUbahKK(ctx.u, kk)) throw CC.galat('NOT_FOUND', 'Data KK tidak ditemukan atau di luar wewenang Anda.');
  var aktif = p.aktif ? 'Ya' : 'Tidak';
  if (aktif === 'Ya') {
    var ganda = CC.env.db.all('Warga_KK').filter(function (r) { return r.No_WA === kk.No_WA && r.ID_KK !== kk.ID_KK && CC.ya(r.Aktif); })[0];
    if (ganda) throw CC.galat('VALIDATION', 'No. WA KK ini sudah dipakai ' + ganda.Nama_Kepala + ' yang aktif.');
  }
  CC.env.db.update('Warga_KK', kk.ID_KK, { Aktif: aktif, Tgl_Update: CC.waktu(ctx.now) });
  CC.audit(ctx, aktif === 'Ya' ? 'AKTIFKAN_KK' : 'NONAKTIFKAN_KK', 'Warga_KK', kk.ID_KK, kk.Nama_Kepala);
  return { id: kk.ID_KK, aktif: aktif === 'Ya' };
}, { tulis: true });

CC.aksi('warga.hapus', ['Admin'], function (ctx, p) {
  var kk = CC.env.db.get('Warga_KK', p.id); if (!kk) throw CC.galat('NOT_FOUND', 'Data KK tidak ditemukan.');
  var ada = CC.env.db.all('Tagihan').some(function (t) { return t.ID_KK === kk.ID_KK; }) || CC.env.db.all('Pembayaran').some(function (t) { return t.ID_KK === kk.ID_KK; });
  if (ada) throw CC.galat('VALIDATION', 'KK ini sudah punya riwayat tagihan/pembayaran. Gunakan Nonaktifkan agar riwayat kas tetap utuh.');
  CC.env.db.all('Anggota_Keluarga').filter(function (a) { return a.ID_KK === kk.ID_KK; }).forEach(function (a) { CC.env.db.remove('Anggota_Keluarga', a.ID_Anggota); });
  CC.env.db.remove('Warga_KK', kk.ID_KK);
  CC.audit(ctx, 'HAPUS_KK', 'Warga_KK', kk.ID_KK, kk.Nama_Kepala);
  return { id: kk.ID_KK };
}, { tulis: true });

CC.hitungJiwa = function (idKK, now) {
  var n = CC.env.db.all('Anggota_Keluarga').filter(function (a) { return a.ID_KK === idKK; }).length;
  CC.env.db.update('Warga_KK', idKK, { Jumlah_Jiwa: n + 1, Tgl_Update: CC.waktu(now) });
};
CC.aksi('anggota.simpan', ['Admin', 'Koordinator'], function (ctx, p) {
  var kk = CC.env.db.get('Warga_KK', p.ID_KK), s = CC.setelan();
  if (!kk || !CC.bisaUbahKK(ctx.u, kk)) throw CC.galat('NOT_FOUND', 'Data KK tidak ditemukan atau di luar wewenang Anda.');
  var err = {};
  if (!CC.str(p.Nama)) err.Nama = 'Wajib diisi';
  if (!CC.str(p.Hubungan)) err.Hubungan = 'Wajib dipilih';
  if (p.Tgl_Lahir && !CC.keDate(p.Tgl_Lahir)) err.Tgl_Lahir = 'Format tanggal salah';
  if (ctx.u.peran === 'Admin' && CC.ya(s.FIELD_NIK) && CC.str(p.NIK) && !/•/.test(p.NIK) && !/^\d{16}$/.test(CC.str(p.NIK))) err.NIK = 'NIK harus 16 digit';
  if (Object.keys(err).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', err);
  var row = { ID_KK: kk.ID_KK, Nama: CC.str(p.Nama), Hubungan: CC.str(p.Hubungan), Tgl_Lahir: CC.str(p.Tgl_Lahir), Jenis_Kelamin: CC.str(p.Jenis_Kelamin), Pekerjaan: CC.str(p.Pekerjaan) };
  if (ctx.u.peran === 'Admin' && CC.ya(s.FIELD_NIK) && p.NIK !== undefined && !/•/.test(p.NIK)) row.NIK = CC.str(p.NIK);
  var id = CC.str(p.ID_Anggota);
  if (id) {
    var lama = CC.env.db.get('Anggota_Keluarga', id); if (!lama || lama.ID_KK !== kk.ID_KK) throw CC.galat('NOT_FOUND', 'Anggota tidak ditemukan.');
    CC.env.db.update('Anggota_Keluarga', id, row);
  } else { id = CC.idBaru('Anggota_Keluarga', 'AG-', 5); row.ID_Anggota = id; if (row.NIK === undefined) row.NIK = ''; CC.env.db.insert('Anggota_Keluarga', [row]); }
  CC.hitungJiwa(kk.ID_KK, ctx.now);
  CC.audit(ctx, 'SIMPAN_ANGGOTA', 'Anggota_Keluarga', id, row.Nama + ' · ' + kk.ID_KK);
  return { id: id };
}, { tulis: true });
CC.aksi('anggota.hapus', ['Admin', 'Koordinator'], function (ctx, p) {
  var a = CC.env.db.get('Anggota_Keluarga', p.id), kk = a ? CC.env.db.get('Warga_KK', a.ID_KK) : null;
  if (!a || !CC.bisaUbahKK(ctx.u, kk)) throw CC.galat('NOT_FOUND', 'Anggota tidak ditemukan atau di luar wewenang Anda.');
  CC.env.db.remove('Anggota_Keluarga', a.ID_Anggota); CC.hitungJiwa(a.ID_KK, ctx.now);
  CC.audit(ctx, 'HAPUS_ANGGOTA', 'Anggota_Keluarga', a.ID_Anggota, a.Nama);
  return { id: a.ID_Anggota };
}, { tulis: true });

/* ---------- Impor massal (pindai dulu, lalu simpan; aman diulang) ---------- */
CC.ALIAS_KK = {
  Nama_Kepala: ['namakepala', 'namakepalakeluarga', 'kepalakeluarga', 'nama', 'namalengkap', 'namakk'],
  Blok: ['blok', 'blk'], No_Rumah: ['norumah', 'nomorrumah', 'rumah', 'no', 'nomor'],
  No_WA: ['nowa', 'wa', 'whatsapp', 'nowhatsapp', 'nohp', 'hp', 'telepon', 'notelp', 'telp', 'nomorwa', 'nomorhp'],
  Email: ['email', 'surel'], Status_Huni: ['statushuni', 'huni', 'statushunian', 'statustinggal'], Status_Rumah: ['statusrumah', 'kepemilikan', 'statuskepemilikan'],
  Jumlah_Jiwa: ['jumlahjiwa', 'jiwa', 'jumlahanggota'], NIK: ['nik'], No_KK: ['nokk', 'nomorkk', 'nomorkartukeluarga'], Catatan: ['catatan', 'keterangan', 'ket']
};
CC.kunciHeader = function (h) { return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
CC.petakanBaris = function (obj, alias) {
  var peta = {}, out = {};
  Object.keys(alias).forEach(function (k) { alias[k].forEach(function (a) { if (!peta[a]) peta[a] = k; }); peta[CC.kunciHeader(k)] = k; });
  Object.keys(obj).forEach(function (h) { var k = peta[CC.kunciHeader(h)]; if (k && out[k] === undefined) out[k] = obj[h]; });
  return out;
};
CC.rapikanImpor = function (d) {
  var huni = CC.str(d.Status_Huni).toLowerCase(), rumah = CC.str(d.Status_Rumah).toLowerCase();
  d.Status_Huni = /kontrak|sewa/.test(huni) ? 'Kontrak' : 'Tetap';
  d.Status_Rumah = /sewa|kontrak/.test(rumah) ? 'Sewa' : 'Milik';
  d.Blok = CC.str(d.Blok).replace(/^blok\s*/i, '').toUpperCase();
  d.No_WA = CC.normWA(d.No_WA);
  return d;
};
CC.aksi('warga.impor', ['Admin', 'Koordinator'], function (ctx, p) {
  var s = CC.setelan(), rows = (p.rows || []).slice(0, 2000), perbarui = !!p.perbarui, simpan = !!p.simpan;
  var adaWA = {}; CC.env.db.all('Warga_KK').forEach(function (r) { if (r.No_WA) adaWA[r.No_WA] = r; });
  var lihatFile = {}, hasil = [], baru = [], ubah = [], ringkas = { baru: 0, perbarui: 0, lewati: 0, galat: 0 };
  rows.forEach(function (mentah, i) {
    var d = CC.rapikanImpor(CC.petakanBaris(mentah, CC.ALIAS_KK)), lama = adaWA[d.No_WA];
    var err = CC.validasiKK(ctx.u, d, s, lama ? lama.ID_KK : '__baru__');
    delete err.No_WA; if (!CC.waValid(d.No_WA)) err.No_WA = 'No. WA tidak valid';
    var st;
    if (Object.keys(err).length) { st = 'galat'; }
    else if (lihatFile[d.No_WA]) { st = 'lewati'; err = { No_WA: 'Ganda di dalam berkas (baris ' + lihatFile[d.No_WA] + ')' }; }
    else if (lama) { st = perbarui && CC.bisaUbahKK(ctx.u, lama) ? 'perbarui' : 'lewati'; if (st === 'lewati') err = { No_WA: 'Sudah ada: ' + lama.Nama_Kepala }; }
    else st = 'baru';
    if (d.No_WA && !lihatFile[d.No_WA]) lihatFile[d.No_WA] = i + 2;
    ringkas[st]++;
    hasil.push({ baris: i + 2, status: st, nama: d.Nama_Kepala || '', rumah: d.Blok ? 'Blok ' + d.Blok + '-' + CC.str(d.No_Rumah) : '', wa: d.No_WA, galat: Object.keys(err).map(function (k) { return k + ': ' + err[k]; }).join('; ') });
    if (st === 'baru') baru.push(d); else if (st === 'perbarui') ubah.push({ id: lama.ID_KK, d: d });
  });
  if (simpan) {
    var ids = baru.length ? CC.idBaru('Warga_KK', 'KK-', 4, baru.length) : [], t = CC.waktu(ctx.now);
    var admin = ctx.u.peran === 'Admin';
    CC.env.db.insert('Warga_KK', baru.map(function (d, i) {
      return { ID_KK: ids[i], Nama_Kepala: CC.str(d.Nama_Kepala), Blok: d.Blok, No_Rumah: CC.str(d.No_Rumah), No_WA: d.No_WA, Email: CC.str(d.Email), Status_Huni: d.Status_Huni, Status_Rumah: d.Status_Rumah,
        Jumlah_Jiwa: Math.max(1, CC.num(d.Jumlah_Jiwa) || 1), NIK: admin && CC.ya(s.FIELD_NIK) ? CC.str(d.NIK) : '', No_KK: admin && CC.ya(s.FIELD_NOKK) ? CC.str(d.No_KK) : '', Link_Dokumen: '', Terima_Info: 'Ya', Aktif: 'Ya', Catatan: CC.str(d.Catatan), Tgl_Update: t };
    }));
    ubah.forEach(function (x) {
      var patch = { Nama_Kepala: CC.str(x.d.Nama_Kepala), Blok: x.d.Blok, No_Rumah: CC.str(x.d.No_Rumah), Status_Huni: x.d.Status_Huni, Status_Rumah: x.d.Status_Rumah, Tgl_Update: t };
      if (x.d.Email) patch.Email = CC.str(x.d.Email);
      if (x.d.Jumlah_Jiwa) patch.Jumlah_Jiwa = CC.num(x.d.Jumlah_Jiwa);
      CC.env.db.update('Warga_KK', x.id, patch);
    });
    CC.audit(ctx, 'IMPOR_KK', 'Warga_KK', '', baru.length + ' baru, ' + ubah.length + ' diperbarui');
  }
  return { ringkas: ringkas, hasil: hasil, disimpan: simpan };
}, { tulis: true });

/* ---------- Perubahan kontak oleh warga → persetujuan koordinator ---------- */
CC.aksi('warga.ajukanKontak', ['Warga'], function (ctx, p) {
  var kk = CC.env.db.get('Warga_KK', ctx.u.kk); if (!kk) throw CC.galat('NOT_FOUND', 'Data KK Anda belum terhubung. Hubungi pengurus.');
  var wa = CC.normWA(p.No_WA), email = CC.str(p.Email), err = {};
  if (!CC.waValid(wa)) err.No_WA = 'Format 62xxx';
  if (email && !CC.emailValid(email)) err.Email = 'Format email salah';
  if (Object.keys(err).length) throw CC.galat('VALIDATION', 'Periksa kembali isian.', err);
  if (wa === kk.No_WA && email === CC.str(kk.Email)) throw CC.galat('VALIDATION', 'Tidak ada perubahan.');
  CC.env.db.all('Perubahan_Kontak').filter(function (x) { return x.ID_KK === kk.ID_KK && x.Status === 'Menunggu'; })
    .forEach(function (x) { CC.env.db.update('Perubahan_Kontak', x.ID_Ubah, { Status: 'Diganti', Tgl_Proses: CC.waktu(ctx.now) }); });
  var id = CC.idBaru('Perubahan_Kontak', 'UK-', 4);
  CC.env.db.insert('Perubahan_Kontak', [{ ID_Ubah: id, ID_KK: kk.ID_KK, Data_Baru: JSON.stringify({ No_WA: wa, Email: email }), Status: 'Menunggu', Diajukan_Oleh: ctx.u.nama, Tgl_Ajuan: CC.waktu(ctx.now), Diproses_Oleh: '', Tgl_Proses: '', Catatan: '' }]);
  CC.audit(ctx, 'AJUKAN_KONTAK', 'Perubahan_Kontak', id, kk.ID_KK);
  return { id: id };
}, { tulis: true });
CC.aksi('warga.preferensi', ['Warga'], function (ctx, p) {
  var s = CC.setelan(); if (!CC.ya(s.OPT_OUT_AKTIF)) throw CC.galat('VALIDATION', 'Pengaturan berhenti berlangganan tidak diaktifkan pengurus.');
  CC.env.db.update('Warga_KK', ctx.u.kk, { Terima_Info: p.terimaInfo ? 'Ya' : 'Tidak' });
  CC.audit(ctx, 'PREFERENSI_INFO', 'Warga_KK', ctx.u.kk, p.terimaInfo ? 'Terima' : 'Berhenti');
  return { terimaInfo: !!p.terimaInfo };
}, { tulis: true });
CC.aksi('warga.persetujuan', ['Admin', 'Koordinator'], function (ctx) {
  var peta = CC.petaKK();
  return CC.env.db.all('Perubahan_Kontak').filter(function (x) { return x.Status === 'Menunggu' && CC.bolehKK(ctx.u, peta[x.ID_KK]); }).map(function (x) {
    var kk = peta[x.ID_KK], baru = JSON.parse(x.Data_Baru || '{}');
    return { id: x.ID_Ubah, ID_KK: x.ID_KK, nama: kk.Nama_Kepala, rumah: CC.labelRumah(kk), lama: { No_WA: kk.No_WA, Email: kk.Email }, baru: baru, tgl: x.Tgl_Ajuan };
  });
});
CC.aksi('warga.prosesKontak', ['Admin', 'Koordinator'], function (ctx, p) {
  var x = CC.env.db.get('Perubahan_Kontak', p.id), kk = x ? CC.env.db.get('Warga_KK', x.ID_KK) : null;
  if (!x || x.Status !== 'Menunggu' || !CC.bisaUbahKK(ctx.u, kk)) throw CC.galat('NOT_FOUND', 'Ajuan tidak ditemukan atau sudah diproses.');
  if (p.setuju) {
    var d = JSON.parse(x.Data_Baru || '{}');
    var ganda = CC.env.db.all('Warga_KK').filter(function (r) { return r.No_WA === d.No_WA && r.ID_KK !== kk.ID_KK && CC.ya(r.Aktif); })[0];
    if (ganda) throw CC.galat('VALIDATION', 'No. WA baru sudah dipakai ' + ganda.Nama_Kepala + '.');
    CC.env.db.update('Warga_KK', kk.ID_KK, { No_WA: d.No_WA, Email: d.Email || '', Tgl_Update: CC.waktu(ctx.now) });
    CC.env.db.all('Pengguna').filter(function (u) { return u.ID_KK === kk.ID_KK; }).forEach(function (u) {
      CC.env.db.update('Pengguna', u.ID_Pengguna, { No_WA: d.No_WA, Email: d.Email || u.Email }); CC.cabutSesi(u.ID_Pengguna, ctx.now);
    });
  }
  CC.env.db.update('Perubahan_Kontak', x.ID_Ubah, { Status: p.setuju ? 'Disetujui' : 'Ditolak', Diproses_Oleh: ctx.u.nama, Tgl_Proses: CC.waktu(ctx.now), Catatan: CC.str(p.catatan) });
  CC.audit(ctx, p.setuju ? 'SETUJUI_KONTAK' : 'TOLAK_KONTAK', 'Perubahan_Kontak', x.ID_Ubah, kk.ID_KK);
  return { id: x.ID_Ubah };
}, { tulis: true });

/* ---------- Dokumen identitas (hanya bila diaktifkan; hanya Admin yang bisa melihat) ---------- */
CC.aksi('warga.unggahDokumen', ['Admin', 'Koordinator', 'Warga'], function (ctx, p, berkas) {
  var kk = CC.env.db.get('Warga_KK', p.id);
  if (!kk || !(CC.bisaUbahKK(ctx.u, kk) || ctx.u.kk === kk.ID_KK)) throw CC.galat('NOT_FOUND', 'Data KK tidak ditemukan.');
  if (kk.Link_Dokumen) CC.env.hapusBerkas(kk.Link_Dokumen);
  CC.env.db.update('Warga_KK', kk.ID_KK, { Link_Dokumen: berkas.url, Tgl_Update: CC.waktu(ctx.now) });
  CC.audit(ctx, 'UNGGAH_DOKUMEN', 'Warga_KK', kk.ID_KK, 'dokumen identitas');
  return { ok: true };
}, { tulis: true, pra: function (ctx, p) {
  if (!CC.ya(CC.setelan().FIELD_DOKUMEN)) throw CC.galat('VALIDATION', 'Fitur unggah dokumen identitas belum diaktifkan Admin.');
  return CC.env.simpanBerkas(p.berkas, 'IDENTITAS', 'ID_' + p.id + '_' + CC.tgl(ctx.now));
} });
CC.aksi('warga.dokumen', ['Admin'], function (ctx, p) {
  var kk = CC.env.db.get('Warga_KK', p.id);
  if (!kk || !kk.Link_Dokumen) throw CC.galat('NOT_FOUND', 'Dokumen belum diunggah.');
  CC.audit(ctx, 'LIHAT_DOKUMEN', 'Warga_KK', kk.ID_KK, '');
  return { dataUrl: CC.env.bacaBerkas(kk.Link_Dokumen) };
});

/* ===== Logika_Iuran.gs ===== */
/* =====================================================================
 * Logika_Iuran.gs — jenis iuran, potongan, terbit tagihan, catat bayar,
 * unggah bukti (1 bukti → banyak tagihan), verifikasi semua-atau-tidak,
 * kwitansi ber-QR HMAC, tunggakan & pengingat, kas keluar, laporan kas.
 * ===================================================================== */
var CC = CC || {};
CC.aksi = CC.aksi || function () { (CC._antri = CC._antri || []).push(arguments); };   // urutan berkas bebas
CC.SEMUA = CC.SEMUA || ['Admin', 'Bendahara', 'Koordinator', 'Warga']; CC.PENGURUS = CC.PENGURUS || ['Admin', 'Bendahara', 'Koordinator'];
CC.netto = function (t) { return Math.max(0, CC.num(t.Nominal) - CC.num(t.Potongan)); };
CC.KELOLA_IURAN = ['Admin', 'Bendahara'];

/* ---------- Jenis iuran ---------- */
CC.aksi('iuran.jenisSimpan', ['Admin'], function (ctx, p) {
  CC.wajib(p, ['Nama', 'Nominal', 'Periode']);
  if (['Bulanan', 'Sekali'].indexOf(p.Periode) < 0) throw CC.galat('VALIDATION', 'Periode harus Bulanan atau Sekali.', { Periode: 'Pilih periode' });
  if (CC.num(p.Nominal) < 0) throw CC.galat('VALIDATION', 'Nominal tidak boleh negatif.', { Nominal: 'Tidak boleh negatif' });
  var row = { Nama: CC.str(p.Nama), Nominal: CC.num(p.Nominal), Periode: p.Periode, Aktif: p.Aktif === false || p.Aktif === 'Tidak' ? 'Tidak' : 'Ya', Keterangan: CC.str(p.Keterangan) };
  var id = CC.str(p.ID_Jenis);
  if (id && CC.env.db.get('Jenis_Iuran', id)) CC.env.db.update('Jenis_Iuran', id, row);
  else { id = CC.idBaru('Jenis_Iuran', 'JI-', 2); row.ID_Jenis = id; CC.env.db.insert('Jenis_Iuran', [row]); }
  CC.audit(ctx, 'SIMPAN_JENIS_IURAN', 'Jenis_Iuran', id, row.Nama + ' ' + CC.rp(row.Nominal));
  return { id: id };
}, { tulis: true });

/* ---------- Potongan khusus per KK ---------- */
CC.aksi('iuran.potonganList', CC.KELOLA_IURAN, function () {
  var kk = CC.petaKK(), jenis = CC.petaJenis();
  return CC.env.db.all('Potongan').map(function (r) {
    var k = kk[r.ID_KK] || {};
    return { ID_Potongan: r.ID_Potongan, ID_KK: r.ID_KK, nama: k.Nama_Kepala || r.ID_KK, rumah: CC.labelRumah(k), ID_Jenis: r.ID_Jenis, jenis: r.ID_Jenis === 'Semua' ? 'Semua jenis' : (jenis[r.ID_Jenis] || {}).Nama || r.ID_Jenis,
      Tipe: r.Tipe, Nilai: CC.num(r.Nilai), Alasan: r.Alasan, Aktif: CC.ya(r.Aktif) };
  });
});
CC.aksi('iuran.potonganSimpan', ['Admin'], function (ctx, p) {
  CC.wajib(p, ['ID_KK', 'ID_Jenis', 'Tipe', 'Alasan']);
  if (!CC.env.db.get('Warga_KK', p.ID_KK)) throw CC.galat('VALIDATION', 'KK tidak ditemukan.', { ID_KK: 'Pilih KK' });
  if (['Persen', 'Nominal', 'Gratis'].indexOf(p.Tipe) < 0) throw CC.galat('VALIDATION', 'Tipe potongan tidak dikenal.', { Tipe: 'Pilih tipe' });
  if (p.Tipe === 'Persen' && (CC.num(p.Nilai) <= 0 || CC.num(p.Nilai) > 100)) throw CC.galat('VALIDATION', 'Persen harus 1–100.', { Nilai: '1–100' });
  if (p.Tipe === 'Nominal' && CC.num(p.Nilai) <= 0) throw CC.galat('VALIDATION', 'Nominal potongan harus lebih dari 0.', { Nilai: 'Lebih dari 0' });
  var row = { ID_KK: p.ID_KK, ID_Jenis: p.ID_Jenis, Tipe: p.Tipe, Nilai: p.Tipe === 'Gratis' ? 100 : CC.num(p.Nilai), Alasan: CC.str(p.Alasan), Aktif: p.Aktif === false ? 'Tidak' : 'Ya' };
  var id = CC.str(p.ID_Potongan);
  if (id && CC.env.db.get('Potongan', id)) CC.env.db.update('Potongan', id, row);
  else { id = CC.idBaru('Potongan', 'PT-', 3); row.ID_Potongan = id; row.Dibuat_Oleh = ctx.u.nama; row.Tgl_Dibuat = CC.waktu(ctx.now); CC.env.db.insert('Potongan', [row]); }
  CC.audit(ctx, 'SIMPAN_POTONGAN', 'Potongan', id, p.ID_KK + ' · ' + row.Tipe + ' ' + row.Nilai);
  return { id: id };
}, { tulis: true });
CC.aksi('iuran.potonganHapus', ['Admin'], function (ctx, p) {
  if (!CC.env.db.get('Potongan', p.id)) throw CC.galat('NOT_FOUND', 'Potongan tidak ditemukan.');
  CC.env.db.remove('Potongan', p.id); CC.audit(ctx, 'HAPUS_POTONGAN', 'Potongan', p.id, '');
  return { id: p.id };
}, { tulis: true });
CC.hitungPotongan = function (aturan, idKK, idJenis, nominal) {
  var maks = 0;
  (aturan[idKK] || []).forEach(function (r) {
    if (r.ID_Jenis !== 'Semua' && r.ID_Jenis !== idJenis) return;
    var v = r.Tipe === 'Gratis' ? nominal : r.Tipe === 'Persen' ? Math.round(nominal * CC.num(r.Nilai) / 100) : CC.num(r.Nilai);
    if (v > maks) maks = v;
  });
  return Math.min(maks, nominal);
};

/* ---------- Daftar tagihan ---------- */
CC.barisTagihan = function (t, kk, jenis) {
  return { ID_Tagihan: t.ID_Tagihan, ID_KK: t.ID_KK, nama: kk ? kk.Nama_Kepala : t.ID_KK, Blok: kk ? kk.Blok : '', No_Rumah: kk ? kk.No_Rumah : '', ID_Jenis: t.ID_Jenis,
    jenis: t.Nama_Tagihan || (jenis[t.ID_Jenis] || {}).Nama || t.ID_Jenis, Bulan: t.Bulan, Nominal: CC.num(t.Nominal), Potongan: CC.num(t.Potongan), jumlah: CC.netto(t),
    Status: t.Status, Jatuh_Tempo: t.Jatuh_Tempo, Tgl_Lunas: t.Tgl_Lunas, ID_Bayar: t.ID_Bayar, Catatan: t.Catatan };
};
CC.aksi('iuran.tagihan', CC.SEMUA, function (ctx, p) {
  var kk = CC.petaKK(), jenis = CC.petaJenis(), bulan = CC.str(p.bulan), u = ctx.u;
  return CC.env.db.all('Tagihan').filter(function (t) {
    if (u.peran === 'Warga') return t.ID_KK === u.kk;
    if (bulan && t.Bulan !== bulan) return false;
    return CC.bolehKK(u, kk[t.ID_KK]);
  }).map(function (t) { return CC.barisTagihan(t, kk[t.ID_KK], jenis); });
});
CC.aksi('iuran.tagihanKK', CC.SEMUA, function (ctx, p) {
  var idKK = ctx.u.peran === 'Warga' ? ctx.u.kk : p.id, kk = CC.env.db.get('Warga_KK', idKK), jenis = CC.petaJenis();
  if (!kk || !CC.bolehKK(ctx.u, kk)) throw CC.galat('NOT_FOUND', 'KK tidak ditemukan.');
  return { kk: { ID_KK: kk.ID_KK, nama: kk.Nama_Kepala, rumah: CC.labelRumah(kk) },
    belum: CC.env.db.all('Tagihan').filter(function (t) { return t.ID_KK === kk.ID_KK && t.Status === 'Belum'; })
      .sort(function (a, b) { return a.Bulan.localeCompare(b.Bulan); }).map(function (t) { return CC.barisTagihan(t, kk, jenis); }) };
});

/* ---------- Terbitkan tagihan (banyak bulan sekali klik = baris terpisah per bulan) ---------- */
CC.rencanaTerbit = function (ctx, p) {
  var s = CC.setelan(), jenis = CC.petaJenis(), daftarJenis = (p.jenis || []).map(function (id) { return jenis[id]; }).filter(Boolean);
  if (!daftarJenis.length) throw CC.galat('VALIDATION', 'Pilih minimal satu jenis iuran.', { jenis: 'Pilih jenis' });
  var bulanList = (p.bulan || []).filter(function (b) { return /^\d{4}-\d{2}$/.test(b); });
  if (!bulanList.length) throw CC.galat('VALIDATION', 'Pilih minimal satu bulan.', { bulan: 'Pilih bulan' });
  if (bulanList.length > 24) throw CC.galat('VALIDATION', 'Maksimal 24 bulan sekali terbit.');
  var t = p.target || { mode: 'semua' }, kkList = CC.env.db.all('Warga_KK').filter(function (k) {
    if (!CC.ya(k.Aktif)) return false;
    if (t.mode === 'blok') return (t.blok || []).indexOf(k.Blok) >= 0;
    if (t.mode === 'kk') return (t.kk || []).indexOf(k.ID_KK) >= 0;
    return true;
  });
  var ada = {}; CC.env.db.all('Tagihan').forEach(function (x) { ada[x.ID_KK + '|' + x.ID_Jenis + '|' + x.Bulan] = 1; });
  var aturan = {}; CC.env.db.all('Potongan').forEach(function (r) { if (CC.ya(r.Aktif)) (aturan[r.ID_KK] = aturan[r.ID_KK] || []).push(r); });
  var hariJT = CC.num(p.jatuhTempoHari) || CC.num(s.JATUH_TEMPO_HARI) || 10, rencana = [], lewati = 0, total = 0, kkTerkena = {};
  daftarJenis.forEach(function (j) {
    var bl = j.Periode === 'Sekali' ? [bulanList[0]] : bulanList;
    bl.forEach(function (b) {
      kkList.forEach(function (k) {
        if (ada[k.ID_KK + '|' + j.ID_Jenis + '|' + b]) { lewati++; return; }
        var nominal = CC.num(j.Nominal), pot = CC.hitungPotongan(aturan, k.ID_KK, j.ID_Jenis, nominal);
        var jt = j.Periode === 'Sekali' && p.jatuhTempo ? p.jatuhTempo : CC.jatuhTempo(b, hariJT);
        rencana.push({ ID_KK: k.ID_KK, ID_Jenis: j.ID_Jenis, Bulan: b, Nama_Tagihan: j.Nama + (j.Periode === 'Bulanan' ? '' : ''), Nominal: nominal, Potongan: pot, Jatuh_Tempo: jt });
        total += nominal - pot; kkTerkena[k.ID_KK] = 1;
      });
    });
  });
  if (rencana.length > 20000) throw CC.galat('VALIDATION', 'Terlalu banyak tagihan (' + rencana.length + ') dalam sekali terbit. Pecah per blok atau per beberapa bulan.');
  return { rencana: rencana, lewati: lewati, total: total, jumlahKK: Object.keys(kkTerkena).length };
};
CC.aksi('iuran.pratinjauTerbit', CC.KELOLA_IURAN, function (ctx, p) {
  var r = CC.rencanaTerbit(ctx, p), kk = CC.petaKK(), jenis = CC.petaJenis();
  return { akanDibuat: r.rencana.length, dilewati: r.lewati, total: r.total, jumlahKK: r.jumlahKK,
    gratis: r.rencana.filter(function (x) { return x.Nominal - x.Potongan <= 0; }).length,
    contoh: r.rencana.slice(0, 8).map(function (x) { return { nama: (kk[x.ID_KK] || {}).Nama_Kepala, rumah: CC.labelRumah(kk[x.ID_KK]), jenis: (jenis[x.ID_Jenis] || {}).Nama, bulan: x.Bulan, jumlah: x.Nominal - x.Potongan, potongan: x.Potongan }; }) };
});
CC.terbitkan = function (ctx, p, oleh) {
  var r = CC.rencanaTerbit(ctx, p);
  if (!r.rencana.length) return { dibuat: 0, dilewati: r.lewati, total: 0 };
  var ids = CC.idBaru('Tagihan', 'TG-', 6, r.rencana.length), hariIni = CC.tgl(ctx.now);
  CC.env.db.insert('Tagihan', r.rencana.map(function (x, i) {
    var gratis = x.Nominal - x.Potongan <= 0;
    return { ID_Tagihan: ids[i], ID_KK: x.ID_KK, ID_Jenis: x.ID_Jenis, Bulan: x.Bulan, Nama_Tagihan: x.Nama_Tagihan, Nominal: x.Nominal, Potongan: x.Potongan,
      Status: gratis ? 'Lunas' : 'Belum', Jatuh_Tempo: x.Jatuh_Tempo, Tgl_Terbit: hariIni, Tgl_Lunas: gratis ? hariIni : '', ID_Bayar: '', Catatan: gratis ? 'Gratis (potongan 100%)' : '' };
  }));
  CC.audit(ctx, 'TERBIT_TAGIHAN', 'Tagihan', '', r.rencana.length + ' tagihan · ' + (p.bulan || []).join(',') + ' · oleh ' + (oleh || ctx.u.nama));
  return { dibuat: r.rencana.length, dilewati: r.lewati, total: r.total };
};
CC.aksi('iuran.terbit', CC.KELOLA_IURAN, function (ctx, p) { return CC.terbitkan(ctx, p); }, { tulis: true });
CC.aksi('iuran.batal', ['Admin'], function (ctx, p) {
  var n = 0, tolak = 0;
  (p.ids || []).forEach(function (id) {
    var t = CC.env.db.get('Tagihan', id);
    if (!t) return;
    if (t.Status === 'Belum' || (t.Status === 'Lunas' && CC.netto(t) === 0 && !t.ID_Bayar)) { CC.env.db.remove('Tagihan', id); n++; } else tolak++;
  });
  CC.audit(ctx, 'BATAL_TAGIHAN', 'Tagihan', '', n + ' dibatalkan, ' + tolak + ' ditolak');
  return { dibatalkan: n, ditolak: tolak };
}, { tulis: true });
CC.aksi('iuran.ubahNominal', CC.KELOLA_IURAN, function (ctx, p) {
  var t = CC.env.db.get('Tagihan', p.id);
  if (!t || t.Status !== 'Belum') throw CC.galat('VALIDATION', 'Hanya tagihan berstatus Belum yang bisa dikoreksi.');
  var nominal = CC.num(p.Nominal), pot = CC.num(p.Potongan);
  if (nominal < 0 || pot < 0 || pot > nominal) throw CC.galat('VALIDATION', 'Nominal/potongan tidak valid.', { Potongan: 'Tidak boleh melebihi nominal' });
  var patch = { Nominal: nominal, Potongan: pot, Catatan: CC.str(p.Catatan) };
  if (nominal - pot === 0) { patch.Status = 'Lunas'; patch.Tgl_Lunas = CC.tgl(ctx.now); patch.Catatan = patch.Catatan || 'Gratis (potongan 100%)'; }
  CC.env.db.update('Tagihan', t.ID_Tagihan, patch);
  CC.audit(ctx, 'KOREKSI_TAGIHAN', 'Tagihan', t.ID_Tagihan, CC.rp(t.Nominal) + '→' + CC.rp(nominal) + ', potongan ' + CC.rp(pot));
  return { id: t.ID_Tagihan };
}, { tulis: true });

/* ---------- Pembayaran ---------- */
CC.kwitansiBaru = function (now) {
  var th = now.getFullYear(), awal = 'KW-' + th + '-', maks = 0;
  CC.env.db.all('Pembayaran').forEach(function (r) { var m = String(r.No_Kwitansi || '').match(/^KW-\d{4}-(\d+)$/); if (m && String(r.No_Kwitansi).indexOf(awal) === 0 && +m[1] > maks) maks = +m[1]; });
  var s = String(maks + 1); while (s.length < 5) s = '0' + s;
  return awal + s;
};
CC.kodeQR = function (no) { return CC.env.hmac(no, 'QR_SECRET').slice(0, 12); };
CC.ambilTagihanBayar = function (ctx, idKK, ids, statusBoleh) {
  if (!ids || !ids.length) throw CC.galat('VALIDATION', 'Pilih minimal satu tagihan.', { tagihan: 'Pilih tagihan' });
  return ids.map(function (id) {
    var t = CC.env.db.get('Tagihan', id);
    if (!t || t.ID_KK !== idKK) throw CC.galat('VALIDATION', 'Tagihan ' + id + ' bukan milik KK ini.');
    if (statusBoleh.indexOf(t.Status) < 0) throw CC.galat('VALIDATION', 'Tagihan ' + (t.Nama_Tagihan || id) + ' ' + CC.namaBulan(t.Bulan) + ' sudah berstatus ' + t.Status + '.');
    return t;
  });
};
CC.lunaskan = function (ctx, bayar, tagihan, oleh) {
  var no = CC.kwitansiBaru(ctx.now), hariIni = CC.tgl(ctx.now);
  CC.env.db.update('Pembayaran', bayar.ID_Bayar, { Status: 'Terverifikasi', Diverifikasi_Oleh: oleh, Tgl_Verifikasi: CC.waktu(ctx.now), No_Kwitansi: no, Kode_QR: CC.kodeQR(no) });
  tagihan.forEach(function (t) { CC.env.db.update('Tagihan', t.ID_Tagihan, { Status: 'Lunas', Tgl_Lunas: hariIni, ID_Bayar: bayar.ID_Bayar }); });
  var s = CC.setelan(), kk = CC.env.db.get('Warga_KK', bayar.ID_KK), jenis = CC.petaJenis();
  if (CC.ya(s.KIRIM_KWITANSI_WA)) {
    CC.pesanKK(ctx, kk, 'SYS_KWITANSI', { total: CC.rp(bayar.Total), kwitansi: no, link: CC.linkKwitansi(s, no),
      rincian: tagihan.map(function (t) { return '• ' + (t.Nama_Tagihan || (jenis[t.ID_Jenis] || {}).Nama) + ' ' + CC.namaBulan(t.Bulan) + ': ' + CC.rp(CC.netto(t)); }).join('\n') }, 'Kwitansi');
  }
  return no;
};
CC.linkKwitansi = function (s, no) { return (s.APP_URL ? s.APP_URL.replace(/\/+$/, '') + '/' : '') + '#/kwitansi/' + no + '.' + CC.kodeQR(no); };

/** Bendahara mencatat pembayaran (tunai / transfer yang sudah dicek) → langsung lunas + kwitansi. */
CC.aksi('iuran.catatBayar', CC.KELOLA_IURAN, function (ctx, p, berkas) {
  var kk = CC.env.db.get('Warga_KK', p.id_kk); if (!kk) throw CC.galat('NOT_FOUND', 'KK tidak ditemukan.');
  var tagihan = CC.ambilTagihanBayar(ctx, kk.ID_KK, p.tagihan, ['Belum']);
  var total = tagihan.reduce(function (a, t) { return a + CC.netto(t); }, 0), dibayar = p.total ? CC.num(p.total) : total;
  if (dibayar < total) throw CC.galat('VALIDATION', 'Jumlah dibayar kurang dari total tagihan terpilih (' + CC.rp(total) + ').', { total: 'Kurang dari total' });
  var id = CC.idBaru('Pembayaran', 'BY-', 6);
  var row = { ID_Bayar: id, ID_KK: kk.ID_KK, Daftar_ID_Tagihan: tagihan.map(function (t) { return t.ID_Tagihan; }).join(','), Total: dibayar, Metode: p.metode === 'Transfer' ? 'Transfer' : 'Tunai',
    Link_Bukti: berkas ? berkas.url : '', Status: 'Menunggu', Dicatat_Oleh: ctx.u.nama, Diverifikasi_Oleh: '', Tanggal: CC.waktu(ctx.now), Tgl_Verifikasi: '', No_Kwitansi: '', Kode_QR: '', Alasan_Tolak: '',
    Catatan: CC.str(p.catatan) + (dibayar > total ? (p.catatan ? ' · ' : '') + 'Kelebihan ' + CC.rp(dibayar - total) : '') };
  CC.env.db.insert('Pembayaran', [row]);
  var no = CC.lunaskan(ctx, row, tagihan, ctx.u.nama);
  CC.audit(ctx, 'CATAT_BAYAR', 'Pembayaran', id, kk.ID_KK + ' · ' + CC.rp(dibayar) + ' · ' + row.Metode + ' · ' + no);
  return { id: id, kwitansi: no };
}, { tulis: true, pra: function (ctx, p) { return p.bukti ? CC.env.simpanBerkas(p.bukti, 'BUKTI', 'BY_' + CC.tgl(ctx.now) + '_' + p.id_kk) : null; } });

/** Warga mengunggah 1 bukti transfer untuk satu atau beberapa tagihan → Menunggu Verifikasi. */
CC.aksi('iuran.kirimBukti', ['Warga', 'Admin', 'Bendahara'], function (ctx, p, berkas) {
  var idKK = ctx.u.peran === 'Warga' ? ctx.u.kk : p.id_kk, kk = CC.env.db.get('Warga_KK', idKK);
  if (!kk) throw CC.galat('NOT_FOUND', 'Data KK Anda belum terhubung. Hubungi pengurus.');
  var tagihan = CC.ambilTagihanBayar(ctx, kk.ID_KK, p.tagihan, ['Belum']);
  var total = tagihan.reduce(function (a, t) { return a + CC.netto(t); }, 0), dibayar = p.total ? CC.num(p.total) : total;
  var id = CC.idBaru('Pembayaran', 'BY-', 6);
  CC.env.db.insert('Pembayaran', [{ ID_Bayar: id, ID_KK: kk.ID_KK, Daftar_ID_Tagihan: tagihan.map(function (t) { return t.ID_Tagihan; }).join(','), Total: dibayar, Metode: 'Transfer',
    Link_Bukti: berkas.url, Status: 'Menunggu', Dicatat_Oleh: ctx.u.nama, Diverifikasi_Oleh: '', Tanggal: CC.waktu(ctx.now), Tgl_Verifikasi: '', No_Kwitansi: '', Kode_QR: '', Alasan_Tolak: '', Catatan: CC.str(p.catatan) }]);
  tagihan.forEach(function (t) { CC.env.db.update('Tagihan', t.ID_Tagihan, { Status: 'Menunggu Verifikasi', ID_Bayar: id }); });
  if (CC.ya(CC.setelan().NOTIF_BENDAHARA)) CC.pesanPengurus(ctx, 'Bendahara', 'SYS_BUKTI', { nama: kk.Nama_Kepala, blok: CC.labelRumah(kk), total: CC.rp(dibayar) }, 'Bukti transfer baru');
  CC.audit(ctx, 'KIRIM_BUKTI', 'Pembayaran', id, kk.ID_KK + ' · ' + CC.rp(dibayar) + ' · ' + tagihan.length + ' tagihan');
  return { id: id, total: dibayar, selisih: dibayar - total, ai: CC.aiBuktiAktif() };   // ai: klien lanjut memanggil iuran.bacaBukti
}, { tulis: true, pra: function (ctx, p) {
  if (!p.bukti) throw CC.galat('VALIDATION', 'Unggah foto bukti transfer.', { bukti: 'Wajib diunggah' });
  return CC.env.simpanBerkas(p.bukti, 'BUKTI', 'BY_' + CC.tgl(ctx.now) + '_' + (ctx.u.kk || p.id_kk));
} });

CC.ringkasBayar = function (b, kk, peta, jenis) {
  var ids = CC.daftar(b.Daftar_ID_Tagihan), items = ids.map(function (id) { var t = peta[id] || {}; return { id: id, nama: t.Nama_Tagihan || (jenis[t.ID_Jenis] || {}).Nama || id, bulan: t.Bulan || '', jumlah: CC.netto(t) }; });
  return { ID_Bayar: b.ID_Bayar, ID_KK: b.ID_KK, nama: kk ? kk.Nama_Kepala : b.ID_KK, Blok: kk ? kk.Blok : '', rumah: CC.labelRumah(kk), Total: CC.num(b.Total), tagihan: items,
    totalTagihan: items.reduce(function (a, x) { return a + x.jumlah; }, 0), Metode: b.Metode, adaBukti: !!b.Link_Bukti, Status: b.Status, Tanggal: b.Tanggal, Tgl_Verifikasi: b.Tgl_Verifikasi,
    No_Kwitansi: b.No_Kwitansi, Dicatat_Oleh: b.Dicatat_Oleh, Diverifikasi_Oleh: b.Diverifikasi_Oleh, Alasan_Tolak: b.Alasan_Tolak, Catatan: b.Catatan,
    aiStatus: CC.str(b.AI_Status), aiCatatan: CC.str(b.AI_Catatan), aiHasil: CC.jsonAman(b.AI_Hasil) };
};
CC.jsonAman = function (v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
CC.petaTagihan = function () { var m = {}; CC.env.db.all('Tagihan').forEach(function (t) { m[t.ID_Tagihan] = t; }); return m; };
CC.aksi('iuran.antrean', CC.KELOLA_IURAN, function () {
  var kk = CC.petaKK(), peta = CC.petaTagihan(), jenis = CC.petaJenis();
  return CC.env.db.all('Pembayaran').filter(function (b) { return b.Status === 'Menunggu'; }).map(function (b) { return CC.ringkasBayar(b, kk[b.ID_KK], peta, jenis); })
    .sort(function (a, b) { return a.Tanggal.localeCompare(b.Tanggal); });
});
CC.aksi('iuran.pembayaran', CC.SEMUA, function (ctx, p) {
  var kk = CC.petaKK(), peta = CC.petaTagihan(), jenis = CC.petaJenis(), u = ctx.u, dari = CC.str(p.dari), sampai = CC.str(p.sampai);
  return CC.env.db.all('Pembayaran').filter(function (b) {
    if (u.peran === 'Warga') return b.ID_KK === u.kk;
    if (!CC.bolehKK(u, kk[b.ID_KK])) return false;
    var t = String(b.Tanggal).slice(0, 10);
    return (!dari || t >= dari) && (!sampai || t <= sampai);
  }).map(function (b) { return CC.ringkasBayar(b, kk[b.ID_KK], peta, jenis); }).sort(function (a, b) { return b.Tanggal.localeCompare(a.Tanggal); });
});
CC.aksi('iuran.bukti', CC.SEMUA, function (ctx, p) {
  var b = CC.env.db.get('Pembayaran', p.id);
  if (!b || !(ctx.u.peran === 'Admin' || ctx.u.peran === 'Bendahara' || ctx.u.kk === b.ID_KK)) throw CC.galat('NOT_FOUND', 'Bukti tidak ditemukan.');
  if (!b.Link_Bukti) throw CC.galat('NOT_FOUND', 'Pembayaran ini tidak memiliki foto bukti.');
  return { dataUrl: CC.env.bacaBerkas(b.Link_Bukti) };
});
CC.aksi('iuran.verifikasi', CC.KELOLA_IURAN, function (ctx, p) {
  var b = CC.env.db.get('Pembayaran', p.id);
  if (!b || b.Status !== 'Menunggu') throw CC.galat('VALIDATION', 'Pembayaran ini sudah diproses atau tidak ditemukan.');
  var tagihan = CC.daftar(b.Daftar_ID_Tagihan).map(function (id) { return CC.env.db.get('Tagihan', id); });
  if (tagihan.some(function (t) { return !t || t.Status !== 'Menunggu Verifikasi' || t.ID_Bayar !== b.ID_Bayar; }))
    throw CC.galat('VALIDATION', 'Data tagihan pada bukti ini berubah. Muat ulang lalu periksa kembali.');
  var kk = CC.env.db.get('Warga_KK', b.ID_KK);
  if (p.setuju) {
    var no = CC.lunaskan(ctx, b, tagihan, ctx.u.nama);
    CC.audit(ctx, 'VERIFIKASI_SETUJU', 'Pembayaran', b.ID_Bayar, b.ID_KK + ' · ' + CC.rp(b.Total) + ' · ' + no);
    return { id: b.ID_Bayar, kwitansi: no };
  }
  var alasan = CC.str(p.alasan);
  if (alasan.length < 5) throw CC.galat('VALIDATION', 'Tuliskan alasan penolakan (minimal 5 huruf).', { alasan: 'Wajib diisi' });
  CC.env.db.update('Pembayaran', b.ID_Bayar, { Status: 'Ditolak', Diverifikasi_Oleh: ctx.u.nama, Tgl_Verifikasi: CC.waktu(ctx.now), Alasan_Tolak: alasan });
  tagihan.forEach(function (t) { CC.env.db.update('Tagihan', t.ID_Tagihan, { Status: 'Belum', ID_Bayar: '' }); });
  var s = CC.setelan();
  CC.pesanKK(ctx, kk, 'SYS_TOLAK', { total: CC.rp(b.Total), alasan: alasan, link: s.APP_URL }, 'Kwitansi');
  CC.audit(ctx, 'VERIFIKASI_TOLAK', 'Pembayaran', b.ID_Bayar, b.ID_KK + ' · ' + alasan);
  return { id: b.ID_Bayar };
}, { tulis: true });

/* ---------- v1.1: Baca bukti transfer dengan AI → lunas otomatis bila semua pemeriksaan cocok ----------
 * Alur: warga unggah bukti (iuran.kirimBukti) → klien memanggil iuran.bacaBukti → foto dibaca AI DI LUAR kunci (pra)
 * → hasil dicocokkan dengan tagihan, tanggal, dan rekening perumahan → cocok semua = Lunas + kwitansi (sama seperti
 * persetujuan Bendahara), selain itu tetap "Menunggu" dengan catatan AI untuk Bendahara. Pemicu 5 menit membaca bukti
 * yang terlewat. Nominal tagihan TIDAK dikirim ke AI agar AI tidak "menyesuaikan" bacaannya. */
CC.AI_MAKS_HARI = 7;                  // tanggal transfer paling lama 7 hari sebelum bukti diunggah
CC.AI_YAKIN_MIN = 0.75;               // keyakinan minimal yang dilaporkan AI
CC.AI_KATA_UMUM = ['bank', 'bca', 'bri', 'bni', 'btn', 'bsi', 'mandiri', 'cimb', 'niaga', 'permata', 'danamon', 'syariah', 'atas', 'nama', 'rekening', 'rek', 'tbk', 'persero', 'kcp'];
CC.promptBukti = function (now) {
  return 'Anda memeriksa foto bukti pembayaran (transfer bank, m-banking, ATM, e-wallet, atau QRIS) untuk iuran perumahan.\n' +
    'Baca HANYA yang tertulis di gambar. Jangan menebak atau mengarang angka.\n' +
    'Hari ini ' + CC.tgl(now) + '. Bila tahun tidak tertulis, pakai tahun ini.\n' +
    'Balas HANYA JSON dengan bentuk persis:\n' +
    '{"jenis":"bukti_transfer","status":"berhasil","nominal":0,"tanggal":"YYYY-MM-DD","jam":"HH:MM","bank_pengirim":"","nama_pengirim":"","bank_tujuan":"","rekening_tujuan":"","nama_penerima":"","no_referensi":"","berita":"","keyakinan":0,"catatan":""}\n' +
    'Aturan: jenis = "bukti_transfer" atau "bukan_bukti". status = "berhasil", "gagal", "diproses", atau "tidak_jelas". ' +
    'nominal = jumlah uang yang ditransfer dalam rupiah, angka bulat tanpa titik atau koma, tanpa biaya admin. ' +
    'tanggal = tanggal transaksi format YYYY-MM-DD. rekening_tujuan = nomor rekening/akun tujuan persis seperti terlihat (boleh sebagian tersamar). ' +
    'Kosongkan isian yang tidak terlihat. keyakinan = angka 0 sampai 1, seberapa yakin seluruh pembacaan benar. ' +
    'Isi catatan bila gambar buram, terpotong, atau tampak diedit.';
};
CC.angkaRp = function (v) {
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : 0;
  var t = String(v || '').replace(/rp/ig, '').trim().replace(/[.,]\d{2}$/, '');   // buang sen ",00"
  var n = Number(t.replace(/\D/g, ''));
  return isFinite(n) ? n : 0;
};
CC.kataPenting = function (t) {
  return CC.str(t).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 3 && CC.AI_KATA_UMUM.indexOf(w) < 0 && !/^\d+$/.test(w); });
};
/** Tujuan transfer harus ke rekening perumahan (Pengaturan → Profil → Info rekening): 4 digit akhir, atau nama penerima. */
CC.cocokTujuan = function (h, rekening) {
  var rek = CC.str(rekening);
  if (!rek) return { ok: false, pesan: 'Info rekening perumahan belum diisi di Pengaturan, tujuan transfer tidak bisa dicocokkan' };
  var nomor = (rek.match(/\d[\d\s.-]{4,}\d/g) || []).map(function (x) { return x.replace(/\D/g, ''); }).filter(function (x) { return x.length >= 6; });
  var r = String(h.rekening_tujuan || '').replace(/\D/g, '');
  if (r.length >= 4 && nomor.length) {
    var akhir = r.slice(-4);
    return nomor.some(function (n) { return n.slice(-4) === akhir; }) ? { ok: true, pesan: 'rekening tujuan …' + akhir + ' cocok' }
      : { ok: false, pesan: 'Rekening tujuan …' + akhir + ' bukan rekening perumahan' };
  }
  var penerima = CC.kataPenting(h.nama_penerima), dasar = CC.kataPenting(rek);
  if (penerima.length) {
    var sama = penerima.filter(function (w) { return dasar.indexOf(w) >= 0; });
    return sama.length >= Math.ceil(penerima.length / 2) ? { ok: true, pesan: 'penerima "' + CC.str(h.nama_penerima) + '" cocok' }
      : { ok: false, pesan: 'Penerima "' + CC.str(h.nama_penerima) + '" bukan rekening perumahan' };
  }
  return { ok: false, pesan: 'Rekening atau nama penerima tidak terbaca' };
};
/** Pemeriksaan murni hasil baca AI. Semua harus lolos agar lunas otomatis. */
CC.nilaiBuktiAI = function (b, tagihan, h, s, lain, sidik, ref) {
  var alasan = [], ok = [], total = tagihan.reduce(function (a, t) { return a + CC.netto(t); }, 0), klaim = CC.num(b.Total), nominal = CC.angkaRp(h.nominal);
  if (!tagihan.length) alasan.push('Data tagihan pada bukti ini berubah');
  if (!/bukti/i.test(CC.str(h.jenis)) || /bukan/i.test(CC.str(h.jenis))) alasan.push('Gambar tidak dikenali sebagai bukti transfer');
  if (!/^(berhasil|sukses|success|successful|berhasil dikirim)$/i.test(CC.str(h.status))) alasan.push('Status transaksi tidak terbaca "berhasil"' + (CC.str(h.status) ? ' (' + CC.str(h.status) + ')' : ''));
  if (!nominal) alasan.push('Nominal tidak terbaca');
  else if (tagihan.length && nominal < total) alasan.push('Nominal ' + CC.rp(nominal) + ' kurang dari total tagihan ' + CC.rp(total));
  else if (nominal < klaim) alasan.push('Nominal ' + CC.rp(nominal) + ' kurang dari jumlah yang diisi warga ' + CC.rp(klaim));
  else ok.push('nominal ' + CC.rp(nominal) + (nominal > Math.max(total, klaim) ? ' (lebih ' + CC.rp(nominal - Math.max(total, klaim)) + ')' : ' cocok'));
  var tgl = CC.str(h.tanggal), kirim = String(b.Tanggal).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || !CC.keDate(tgl)) alasan.push('Tanggal transfer tidak terbaca');
  else if (tgl > CC.tambahHari(kirim, 1)) alasan.push('Tanggal transfer ' + CC.tglPendek(tgl) + ' sesudah bukti diunggah');
  else if (tgl < CC.tambahHari(kirim, -CC.AI_MAKS_HARI)) alasan.push('Tanggal transfer ' + CC.tglPendek(tgl) + ' lebih dari ' + CC.AI_MAKS_HARI + ' hari sebelum bukti diunggah');
  else ok.push('tanggal ' + CC.tglPendek(tgl));
  var tuj = CC.cocokTujuan(h, s.REKENING); (tuj.ok ? ok : alasan).push(tuj.pesan);
  var yakin = Number(h.keyakinan); if (!(yakin >= 0)) yakin = 0; if (yakin > 1 && yakin <= 100) yakin = yakin / 100;
  if (yakin < CC.AI_YAKIN_MIN) alasan.push('Keyakinan AI rendah (' + Math.round(yakin * 100) + '%)');
  if (/edit|rekayasa|palsu|manipul|terpotong|buram|blur|crop/i.test(CC.str(h.catatan))) alasan.push('Catatan AI: ' + CC.str(h.catatan).slice(0, 120));
  (lain || []).forEach(function (x) {
    if (sidik && x.AI_Sidik === sidik) alasan.push('Foto bukti yang sama sudah dipakai di ' + x.ID_Bayar);
    else if (ref && ref.length >= 6 && CC.str(x.AI_Ref) === ref) alasan.push('No. referensi ' + ref + ' sudah dipakai di ' + x.ID_Bayar);
  });
  return { cocok: !alasan.length, alasan: alasan, ok: ok, nominal: nominal, yakin: yakin };
};
CC.aiBuktiAktif = function () { return CC.ya(CC.setelan().AI_BACA_BUKTI) && CC.adaKolom('Pembayaran', 'AI_Status') && !!(CC.env.aiSiap && CC.env.aiSiap()); };
/** Bagian lambat, dijalankan DI LUAR kunci: ambil foto bukti lalu minta AI membacanya (failover antarpenyedia di CC.env.ai). */
CC.bacaBuktiPra = function (ctx, p) {
  var b = CC.env.db.get('Pembayaran', CC.str(p.id)), pengurus = ctx.u.peran === 'Admin' || ctx.u.peran === 'Bendahara';
  if (!b || !(pengurus || ctx.u.kk === b.ID_KK)) throw CC.galat('NOT_FOUND', 'Bukti tidak ditemukan.');
  if (b.Status !== 'Menunggu') return { lewat: 'Bukti ini sudah diproses.' };
  if (!b.Link_Bukti) return { lewat: 'Pembayaran ini tidak memiliki foto bukti.' };
  if (CC.str(b.AI_Status) && !(pengurus && p.ulang)) return { lewat: 'Bukti ini sudah dibaca AI.' };
  if (!CC.ya(CC.setelan().AI_BACA_BUKTI)) return { lewat: 'Baca bukti dengan AI dimatikan di Pengaturan → Penyedia AI.' };
  if (!CC.adaKolom('Pembayaran', 'AI_Status')) return { lewat: 'Kolom AI belum ada. Jalankan setupAwal sekali lagi di Apps Script.' };
  if (!(CC.env.aiSiap && CC.env.aiSiap())) return { lewat: 'Belum ada penyedia AI aktif dengan kunci API. Atur di Pengaturan → Penyedia AI.' };
  var m = String(CC.env.bacaBerkas(b.Link_Bukti) || '').match(/^data:([\w\/+.-]+);base64,(.+)$/);
  if (!m) return { galat: 'Foto bukti tidak terbaca.' };
  var sidik = CC.env.hmac(m[2], 'BUKTI_SECRET').slice(0, 24);            // sidik jari foto: deteksi foto yang dipakai ulang
  try {
    var r = CC.env.ai(CC.promptBukti(ctx.now), { gambar: m[2], mime: m[1], json: true,
      simulasi: { nominal: CC.num(b.Total), rekening: CC.setelan().REKENING, tanggal: String(b.Tanggal).slice(0, 10) } });   // simulasi: hanya dipakai mode demo
    return { hasil: r.data || {}, penyedia: r.penyedia, model: r.model, ms: r.ms, sidik: sidik };
  } catch (e) { return { galat: e.message, sidik: sidik }; }
};
CC.aksi('iuran.bacaBukti', ['Warga', 'Admin', 'Bendahara'], function (ctx, p, baca) {
  if (baca.lewat) return { status: 'dilewati', pesan: baca.lewat };
  var b = CC.env.db.get('Pembayaran', CC.str(p.id));
  if (!b || b.Status !== 'Menunggu') return { status: 'dilewati', pesan: 'Bukti ini sudah diproses.' };
  if (baca.galat) {
    CC.env.db.update('Pembayaran', b.ID_Bayar, { AI_Status: 'Gagal', AI_Sidik: baca.sidik || '', AI_Catatan: ('AI gagal membaca: ' + baca.galat).slice(0, 300) });
    CC.audit(ctx, 'AI_BACA_GAGAL', 'Pembayaran', b.ID_Bayar, baca.galat);
    return { status: 'gagal', pesan: 'AI belum bisa membaca bukti ini. Bendahara akan memeriksa manual.' };
  }
  var tagihan = CC.daftar(b.Daftar_ID_Tagihan).map(function (id) { return CC.env.db.get('Tagihan', id); });
  if (tagihan.some(function (t) { return !t || t.Status !== 'Menunggu Verifikasi' || t.ID_Bayar !== b.ID_Bayar; })) tagihan = [];
  var h = baca.hasil || {}, ref = CC.str(h.no_referensi).replace(/\s/g, '').toUpperCase(), s = CC.setelan();
  var lain = CC.env.db.all('Pembayaran').filter(function (x) { return x.ID_Bayar !== b.ID_Bayar && x.Status !== 'Ditolak'; });
  var n = CC.nilaiBuktiAI(b, tagihan, h, s, lain, baca.sidik, ref);
  var ai = { nominal: n.nominal, tanggal: CC.str(h.tanggal), jam: CC.str(h.jam), bank: CC.str(h.bank_pengirim), pengirim: CC.str(h.nama_pengirim), tujuan: CC.str(h.bank_tujuan),
    rek: CC.str(h.rekening_tujuan), penerima: CC.str(h.nama_penerima), ref: ref, yakin: Math.round(n.yakin * 100) / 100, penyedia: baca.penyedia, model: baca.model, ms: baca.ms };
  var catatan = (n.cocok ? n.ok : n.alasan).join(' · ').slice(0, 500);
  CC.env.db.update('Pembayaran', b.ID_Bayar, { AI_Status: n.cocok ? 'Cocok' : 'Perlu dicek', AI_Sidik: baca.sidik || '', AI_Ref: ref, AI_Hasil: JSON.stringify(ai), AI_Catatan: catatan });
  if (n.cocok && CC.ya(s.AI_LUNAS_OTOMATIS)) {
    var no = CC.lunaskan(ctx, b, tagihan, 'AI · ' + baca.penyedia);
    CC.audit(ctx, 'VERIFIKASI_AI', 'Pembayaran', b.ID_Bayar, b.ID_KK + ' · ' + CC.rp(b.Total) + ' · ' + no + ' · ' + baca.penyedia + ' ' + baca.model);
    return { status: 'lunas', kwitansi: no, pesan: 'Bukti terbaca dan cocok. Tagihan lunas, kwitansi ' + no + ' terbit.', ai: ai, catatan: n.ok };
  }
  CC.audit(ctx, 'AI_BACA_BUKTI', 'Pembayaran', b.ID_Bayar, (n.cocok ? 'Cocok' : 'Perlu dicek') + ' · ' + catatan.slice(0, 200));
  return { status: n.cocok ? 'cocok' : 'perlu_cek', pesan: n.cocok ? 'Bukti terbaca dan cocok. Menunggu persetujuan Bendahara.' : 'Bukti diterima. Bendahara akan memeriksa: ' + n.alasan[0] + '.',
    ai: ai, alasan: n.alasan, catatan: n.ok };
}, { tulis: true, pra: function (ctx, p) { return CC.bacaBuktiPra(ctx, p); } });

/* ---------- Kwitansi ---------- */
CC.dataKwitansi = function (b, samar) {
  var s = CC.setelan(), kk = CC.env.db.get('Warga_KK', b.ID_KK) || {}, peta = CC.petaTagihan(), jenis = CC.petaJenis();
  var r = CC.ringkasBayar(b, kk, peta, jenis);
  return { no: b.No_Kwitansi, kode: b.No_Kwitansi + '.' + b.Kode_QR, tanggal: b.Tgl_Verifikasi || b.Tanggal, nama: samar ? CC.samarNama(kk.Nama_Kepala) : kk.Nama_Kepala, rumah: CC.labelRumah(kk),
    items: r.tagihan, total: CC.num(b.Total), metode: b.Metode, dicatat: b.Dicatat_Oleh, diverifikasi: b.Diverifikasi_Oleh, catatan: samar ? '' : b.Catatan,
    perumahan: s.NAMA_PERUMAHAN, alamat: s.ALAMAT, bendahara: s.NAMA_BENDAHARA, kaling: s.NAMA_KALING, link: CC.linkKwitansi(s, b.No_Kwitansi) };
};
CC.aksi('iuran.kwitansi', CC.SEMUA, function (ctx, p) {
  var b = CC.env.db.get('Pembayaran', p.id);
  if (!b || b.Status !== 'Terverifikasi' || !(ctx.u.peran === 'Admin' || ctx.u.peran === 'Bendahara' || ctx.u.kk === b.ID_KK))
    throw CC.galat('NOT_FOUND', 'Kwitansi tidak ditemukan.');
  return CC.dataKwitansi(b, false);
});
CC.aksi('kwitansi.cek', null, function (ctx, p) {
  var kode = CC.str(p.kode), m = kode.match(/^(KW-\d{4}-\d{5,})\.([A-Za-z0-9_-]{12})$/);
  if (!m || !CC.samaAman(CC.kodeQR(m[1]), m[2])) return { valid: false, pesan: 'Kode kwitansi tidak dikenali atau telah diubah.' };
  var b = CC.env.db.all('Pembayaran').filter(function (x) { return x.No_Kwitansi === m[1]; })[0];
  if (!b || b.Status !== 'Terverifikasi') return { valid: false, pesan: 'Kwitansi tidak ditemukan di catatan bendahara.' };
  var d = CC.dataKwitansi(b, true); d.valid = true; return d;
}, { publik: true });

/* ---------- Tunggakan & pengingat ---------- */
CC.tunggakan = function (ctx) {
  var kk = CC.petaKK(), jenis = CC.petaJenis(), bulanIni = CC.bulan(ctx.now), m = {};
  CC.env.db.all('Tagihan').forEach(function (t) {
    if (t.Status !== 'Belum' || t.Bulan > bulanIni) return;
    var k = kk[t.ID_KK]; if (!k || !CC.ya(k.Aktif) || !CC.bolehKK(ctx.u, k)) return;
    var x = m[t.ID_KK] || (m[t.ID_KK] = { ID_KK: t.ID_KK, nama: k.Nama_Kepala, Blok: k.Blok, No_Rumah: k.No_Rumah, rumah: CC.labelRumah(k), No_WA: k.No_WA, waValid: CC.waValid(k.No_WA), jumlah: 0, total: 0, tertua: t.Bulan, rincian: [] });
    x.jumlah++; x.total += CC.netto(t); if (t.Bulan < x.tertua) x.tertua = t.Bulan;
    x.rincian.push({ nama: t.Nama_Tagihan || (jenis[t.ID_Jenis] || {}).Nama, bulan: t.Bulan, jumlah: CC.netto(t) });
  });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return (a.Blok + a.No_Rumah).localeCompare(b.Blok + b.No_Rumah); });
};
CC.aksi('iuran.tunggakan', ['Admin', 'Bendahara', 'Koordinator'], function (ctx) { return CC.tunggakan(ctx); });
CC.pesanTunggakan = function (ctx, x, s, isiTemplate) {
  var v = CC.varsDasar(s, ctx.now);
  v.nama = x.nama; v.blok = x.rumah; v.tagihan = CC.rp(x.total);
  v.rincian = x.rincian.sort(function (a, b) { return a.bulan.localeCompare(b.bulan); }).map(function (r) { return '• ' + r.nama + ' ' + CC.namaBulan(r.bulan) + ': ' + CC.rp(r.jumlah); }).join('\n');
  return CC.isiTemplate(isiTemplate, v);
};
CC.aksi('iuran.ingatkan', ['Admin', 'Bendahara', 'Koordinator'], function (ctx, p) {
  var s = CC.setelan(); if (!CC.ya(s.WA_AKTIF)) throw CC.galat('VALIDATION', 'Kirim WA sedang dimatikan di Pengaturan → WhatsApp.');
  var pilih = {}; (p.kk || []).forEach(function (id) { pilih[id] = 1; });
  var isi = CC.template('TP-01'), rows = [];
  CC.tunggakan(ctx).forEach(function (x) { if (pilih[x.ID_KK] && x.waValid) rows.push({ Jenis: 'Pengingat', Kanal: 'WA', No_WA: x.No_WA, Nama: x.nama, ID_KK: x.ID_KK, Isi: CC.pesanTunggakan(ctx, x, s, isi) }); });
  if (!rows.length) throw CC.galat('VALIDATION', 'Tidak ada penerima dengan No. WA valid.');
  var idBlast = CC.catatBlast(ctx, { Judul: 'Pengingat tagihan (' + rows.length + ' KK)', Kategori: 'Tagihan', Isi: isi, Target: 'Pengingat tunggakan', Jumlah_Target: rows.length, Jadwal: '' });
  rows.forEach(function (r) { r.ID_Blast = idBlast; r.Jenis = 'Blast'; });
  CC.antre(rows, ctx);
  CC.audit(ctx, 'KIRIM_PENGINGAT', 'Antrean_Blast', idBlast, rows.length + ' KK');
  return { antre: rows.length, idBlast: idBlast };
}, { tulis: true });
/** Dipanggil pemicu harian: pengingat H-3 dan hari H (1 pesan per KK, digabung). */
CC.pengingatJatuhTempo = function (ctx) {
  var s = CC.setelan(), hariIni = CC.tgl(ctx.now), h3 = CC.tambahHari(hariIni, 3), kk = CC.petaKK(), jenis = CC.petaJenis(), per = {};
  if (!CC.ya(s.WA_AKTIF)) return 0;
  CC.env.db.all('Tagihan').forEach(function (t) {
    if (t.Status !== 'Belum') return;
    var jenisIngat = t.Jatuh_Tempo === h3 && CC.ya(s.INGATKAN_H3) ? 'H-3' : t.Jatuh_Tempo === hariIni && CC.ya(s.INGATKAN_H0) ? 'H' : '';
    if (!jenisIngat) return;
    var k = kk[t.ID_KK]; if (!k || !CC.ya(k.Aktif) || !CC.waValid(k.No_WA)) return;
    var x = per[t.ID_KK] || (per[t.ID_KK] = { ID_KK: k.ID_KK, nama: k.Nama_Kepala, rumah: CC.labelRumah(k), No_WA: k.No_WA, total: 0, rincian: [] });
    x.total += CC.netto(t); x.rincian.push({ nama: t.Nama_Tagihan || (jenis[t.ID_Jenis] || {}).Nama, bulan: t.Bulan, jumlah: CC.netto(t) });
  });
  var isi = CC.template('TP-01'), rows = Object.keys(per).map(function (id) { var x = per[id]; return { Jenis: 'Pengingat', Kanal: 'WA', No_WA: x.No_WA, Nama: x.nama, ID_KK: x.ID_KK, Isi: CC.pesanTunggakan(ctx, x, s, isi) }; });
  if (rows.length) { CC.antre(rows, ctx); CC.audit(ctx, 'PENGINGAT_OTOMATIS', 'Antrean_Blast', '', rows.length + ' KK jatuh tempo ' + h3 + '/' + hariIni); }
  return rows.length;
};

/* ---------- Kas keluar & laporan kas ---------- */
CC.aksi('kas.list', CC.SEMUA, function (ctx, p) {
  var tahun = CC.str(p.tahun) || String(ctx.now.getFullYear()), lengkap = ctx.u.peran === 'Admin' || ctx.u.peran === 'Bendahara';
  return CC.env.db.all('Kas_Keluar').filter(function (r) { return !p.tahun || String(r.Tanggal).indexOf(tahun) === 0; }).map(function (r) {
    return { ID: r.ID, Tanggal: r.Tanggal, Kategori: r.Kategori, Keperluan: r.Keperluan, Nominal: CC.num(r.Nominal), adaNota: !!r.Link_Nota, Dicatat_Oleh: lengkap ? r.Dicatat_Oleh : '' };
  }).sort(function (a, b) { return b.Tanggal.localeCompare(a.Tanggal); });
});
CC.aksi('kas.simpan', CC.KELOLA_IURAN, function (ctx, p, berkas) {
  CC.wajib(p, ['Tanggal', 'Kategori', 'Keperluan', 'Nominal']);
  if (!CC.keDate(p.Tanggal)) throw CC.galat('VALIDATION', 'Tanggal tidak valid.', { Tanggal: 'Format tanggal salah' });
  if (CC.num(p.Nominal) <= 0) throw CC.galat('VALIDATION', 'Nominal harus lebih dari 0.', { Nominal: 'Lebih dari 0' });
  var row = { Tanggal: CC.str(p.Tanggal).slice(0, 10), Kategori: CC.str(p.Kategori), Keperluan: CC.str(p.Keperluan), Nominal: CC.num(p.Nominal) };
  var id = CC.str(p.ID);
  if (id) {
    var lama = CC.env.db.get('Kas_Keluar', id); if (!lama) throw CC.galat('NOT_FOUND', 'Catatan tidak ditemukan.');
    if (berkas) row.Link_Nota = berkas.url;
    CC.env.db.update('Kas_Keluar', id, row); CC.audit(ctx, 'UBAH_KAS_KELUAR', 'Kas_Keluar', id, CC.kolomBerubah(lama, row));
  } else {
    id = CC.idBaru('Kas_Keluar', 'KS-', 4); row.ID = id; row.Link_Nota = berkas ? berkas.url : ''; row.Dicatat_Oleh = ctx.u.nama; row.Tgl_Catat = CC.waktu(ctx.now);
    CC.env.db.insert('Kas_Keluar', [row]); CC.audit(ctx, 'CATAT_KAS_KELUAR', 'Kas_Keluar', id, row.Keperluan + ' ' + CC.rp(row.Nominal));
  }
  return { id: id };
}, { tulis: true, pra: function (ctx, p) { return p.nota ? CC.env.simpanBerkas(p.nota, 'NOTA', 'NOTA_' + CC.str(p.Tanggal) + '_' + CC.str(p.Kategori)) : null; } });
CC.aksi('kas.hapus', ['Admin'], function (ctx, p) {
  var r = CC.env.db.get('Kas_Keluar', p.id); if (!r) throw CC.galat('NOT_FOUND', 'Catatan tidak ditemukan.');
  CC.env.db.remove('Kas_Keluar', r.ID); CC.audit(ctx, 'HAPUS_KAS_KELUAR', 'Kas_Keluar', r.ID, r.Keperluan + ' ' + CC.rp(r.Nominal));
  return { id: r.ID };
}, { tulis: true });
CC.aksi('kas.nota', CC.KELOLA_IURAN, function (ctx, p) {
  var r = CC.env.db.get('Kas_Keluar', p.id); if (!r || !r.Link_Nota) throw CC.galat('NOT_FOUND', 'Nota tidak ditemukan.');
  return { dataUrl: CC.env.bacaBerkas(r.Link_Nota) };
});
/** Arus kas per bulan + saldo berjalan (pemasukan = pembayaran terverifikasi). */
CC.arusKas = function () {
  var s = CC.setelan(), bulan = {};
  var tambah = function (b, k, v) { var x = bulan[b] || (bulan[b] = { masuk: 0, keluar: 0 }); x[k] += v; };
  CC.env.db.all('Pembayaran').forEach(function (b) { if (b.Status === 'Terverifikasi') tambah(String(b.Tgl_Verifikasi || b.Tanggal).slice(0, 7), 'masuk', CC.num(b.Total)); });
  CC.env.db.all('Kas_Keluar').forEach(function (k) { tambah(String(k.Tanggal).slice(0, 7), 'keluar', CC.num(k.Nominal)); });
  var saldo = CC.num(s.SALDO_AWAL), daftar = Object.keys(bulan).filter(function (b) { return /^\d{4}-\d{2}$/.test(b); }).sort();
  var out = {}; daftar.forEach(function (b) { saldo += bulan[b].masuk - bulan[b].keluar; out[b] = { masuk: bulan[b].masuk, keluar: bulan[b].keluar, saldo: saldo }; });
  return { perBulan: out, saldo: saldo, saldoAwal: CC.num(s.SALDO_AWAL) };
};
CC.aksi('kas.laporan', CC.SEMUA, function (ctx, p) {
  var a = CC.arusKas(), akhir = CC.str(p.sampai) || CC.bulan(ctx.now), bulan = [], saldoSebelum = a.saldoAwal;
  Object.keys(a.perBulan).sort().forEach(function (b) { if (b < CC.geserBulan(akhir, -11)) saldoSebelum = a.perBulan[b].saldo; });
  var saldo = saldoSebelum;
  for (var i = 11; i >= 0; i--) {
    var b = CC.geserBulan(akhir, -i), x = a.perBulan[b] || { masuk: 0, keluar: 0 };
    saldo += x.masuk - x.keluar;
    bulan.push({ bulan: b, label: CC.BLN[+b.slice(5, 7) - 1], masuk: x.masuk, keluar: x.keluar, saldo: saldo });
  }
  var ini = bulan[11], lalu = bulan[10];
  return { bulan: bulan, saldo: a.saldo, masukIni: ini.masuk, keluarIni: ini.keluar,
    tahun: bulan.reduce(function (t, x) { t.masuk += x.masuk; t.keluar += x.keluar; return t; }, { masuk: 0, keluar: 0 }),
    ubahMasuk: lalu.masuk ? Math.round((ini.masuk - lalu.masuk) / lalu.masuk * 100) : null, ubahKeluar: lalu.keluar ? Math.round((ini.keluar - lalu.keluar) / lalu.keluar * 100) : null };
});

/* ===== Logika_Kegiatan.gs ===== */
/* =====================================================================
 * Logika_Kegiatan.gs — kalender kegiatan, kehadiran per KK,
 * dokumentasi foto (Drive), iuran khusus kegiatan, pengingat H-n.
 * ===================================================================== */
var CC = CC || {};
CC.aksi = CC.aksi || function () { (CC._antri = CC._antri || []).push(arguments); };   // urutan berkas bebas
CC.SEMUA = CC.SEMUA || ['Admin', 'Bendahara', 'Koordinator', 'Warga']; CC.PENGURUS = CC.PENGURUS || ['Admin', 'Bendahara', 'Koordinator'];
CC.STATUS_HADIR = ['Hadir', 'Izin', 'Tidak Hadir'];

CC.targetKegiatan = function (k) { var t = CC.daftar(k.Target_Blok); return !t.length || t.indexOf('Semua') >= 0 ? [] : t; };
CC.bisaUbahKegiatan = function (u, k) {
  if (u.peran === 'Admin') return true;
  if (u.peran !== 'Koordinator') return false;
  var t = CC.targetKegiatan(k);
  return t.length > 0 && t.every(function (b) { return u.blok.indexOf(b) >= 0; });
};
CC.barisKegiatan = function (k, u, rekap) {
  var r = rekap && rekap[k.ID_Kegiatan];
  return { ID_Kegiatan: k.ID_Kegiatan, Judul: k.Judul, Kategori: k.Kategori, Tanggal: k.Tanggal, Jam: k.Jam, Jam_Selesai: k.Jam_Selesai, Lokasi: k.Lokasi, Deskripsi: k.Deskripsi,
    Target_Blok: CC.targetKegiatan(k), Iuran_Khusus: CC.num(k.Iuran_Khusus), Pengingat_H_Minus: CC.num(k.Pengingat_H_Minus), Status: k.Status || 'Terjadwal',
    adaFoto: !!k.Link_Dokumentasi, bisaUbah: u ? CC.bisaUbahKegiatan(u, k) : false, hadir: r ? r.Hadir : 0, izin: r ? r.Izin : 0, tidak: r ? r['Tidak Hadir'] : 0 };
};
CC.rekapHadir = function () {
  var m = {};
  CC.env.db.all('Kehadiran').forEach(function (h) { var x = m[h.ID_Kegiatan] || (m[h.ID_Kegiatan] = { Hadir: 0, Izin: 0, 'Tidak Hadir': 0 }); if (x[h.Status_Hadir] !== undefined) x[h.Status_Hadir]++; });
  return m;
};
CC.aksi('kegiatan.list', CC.SEMUA, function (ctx) {
  var rekap = CC.rekapHadir();
  return CC.env.db.all('Kegiatan').map(function (k) { return CC.barisKegiatan(k, ctx.u, rekap); }).sort(function (a, b) { return (a.Tanggal + a.Jam).localeCompare(b.Tanggal + b.Jam); });
});
CC.aksi('kegiatan.detail', CC.SEMUA, function (ctx, p) {
  var k = CC.env.db.get('Kegiatan', p.id); if (!k) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  var u = ctx.u, target = CC.targetKegiatan(k), hadir = {};
  CC.env.db.all('Kehadiran').forEach(function (h) { if (h.ID_Kegiatan === k.ID_Kegiatan) hadir[h.ID_KK] = h; });
  var daftar = [];
  if (u.peran !== 'Warga') {
    daftar = CC.env.db.all('Warga_KK').filter(function (kk) {
      return CC.ya(kk.Aktif) && CC.bolehKK(u, kk) && (!target.length || target.indexOf(kk.Blok) >= 0);
    }).map(function (kk) {
      var h = hadir[kk.ID_KK] || {};
      return { ID_KK: kk.ID_KK, nama: kk.Nama_Kepala, Blok: kk.Blok, No_Rumah: kk.No_Rumah, status: h.Status_Hadir || '', catatan: h.Catatan || '', oleh: h.Dicatat_Oleh || '', waktu: h.Waktu || '' };
    }).sort(function (a, b) { return (a.Blok + CC.dua(+a.No_Rumah || 0)).localeCompare(b.Blok + CC.dua(+b.No_Rumah || 0)); });
  }
  var saya = u.kk && hadir[u.kk] ? hadir[u.kk].Status_Hadir : '';
  var foto = CC.env.db.all('Foto_Kegiatan').filter(function (f) { return f.ID_Kegiatan === k.ID_Kegiatan; }).map(function (f) { return { id: f.ID_Foto, fileId: f.File_ID, thumb: CC.env.urlThumb(f.File_ID), nama: f.Nama, oleh: f.Diunggah_Oleh, tanggal: f.Tanggal }; });
  return { kegiatan: CC.barisKegiatan(k, u, CC.rekapHadir()), daftar: daftar, saya: saya, foto: foto, linkFolder: k.Link_Dokumentasi || '' };
});
CC.aksi('kegiatan.simpan', ['Admin', 'Koordinator'], function (ctx, p) {
  CC.wajib(p, ['Judul', 'Tanggal', 'Jam', 'Lokasi']);
  if (!CC.keDate(p.Tanggal)) throw CC.galat('VALIDATION', 'Tanggal tidak valid.', { Tanggal: 'Format tanggal salah' });
  if (!/^\d{2}:\d{2}$/.test(CC.str(p.Jam))) throw CC.galat('VALIDATION', 'Jam harus berformat HH:MM.', { Jam: 'Contoh 07:00' });
  var target = (p.Target_Blok || []).filter(Boolean), u = ctx.u, s = CC.setelan();
  if (u.peran === 'Koordinator') {
    if (!target.length) target = u.blok.slice();
    if (!target.every(function (b) { return u.blok.indexOf(b) >= 0; })) throw CC.galat('FORBIDDEN', 'Koordinator hanya bisa membuat kegiatan untuk blok tanggung jawabnya.', { Target_Blok: 'Di luar blok Anda' });
  }
  var row = { Judul: CC.str(p.Judul), Kategori: CC.str(p.Kategori) || 'Lainnya', Tanggal: CC.str(p.Tanggal).slice(0, 10), Jam: CC.str(p.Jam), Jam_Selesai: CC.str(p.Jam_Selesai), Lokasi: CC.str(p.Lokasi),
    Deskripsi: CC.str(p.Deskripsi), Target_Blok: target.join(','), Iuran_Khusus: Math.max(0, CC.num(p.Iuran_Khusus)), Pengingat_H_Minus: Math.max(0, Math.min(7, CC.num(p.Pengingat_H_Minus))), Status: p.Status || 'Terjadwal' };
  var id = CC.str(p.ID_Kegiatan), hasil = { tagihan: 0 };
  if (id) {
    var lama = CC.env.db.get('Kegiatan', id);
    if (!lama || !CC.bisaUbahKegiatan(u, lama)) throw CC.galat('FORBIDDEN', 'Kegiatan ini di luar wewenang Anda.');
    CC.env.db.update('Kegiatan', id, row); CC.audit(ctx, 'UBAH_KEGIATAN', 'Kegiatan', id, CC.kolomBerubah(lama, row));
  } else {
    id = CC.idBaru('Kegiatan', 'KG-', 4); row.ID_Kegiatan = id; row.Link_Dokumentasi = ''; row.Dibuat_Oleh = u.nama;
    CC.env.db.insert('Kegiatan', [row]); CC.audit(ctx, 'BUAT_KEGIATAN', 'Kegiatan', id, row.Judul + ' · ' + row.Tanggal);
  }
  if (p.terbitIuran && row.Iuran_Khusus > 0) {
    if (u.peran !== 'Admin') throw CC.galat('FORBIDDEN', 'Hanya Admin yang dapat menerbitkan iuran kegiatan.');
    var idJenis = CC.idBaru('Jenis_Iuran', 'JI-', 2);
    CC.env.db.insert('Jenis_Iuran', [{ ID_Jenis: idJenis, Nama: 'Iuran ' + row.Judul, Nominal: row.Iuran_Khusus, Periode: 'Sekali', Aktif: 'Tidak', Keterangan: 'Iuran khusus kegiatan ' + id }]);
    hasil.tagihan = CC.terbitkan(ctx, { jenis: [idJenis], bulan: [row.Tanggal.slice(0, 7)], jatuhTempo: row.Tanggal, target: target.length ? { mode: 'blok', blok: target } : { mode: 'semua' } }).dibuat;
  }
  hasil.id = id;
  return hasil;
}, { tulis: true });
CC.aksi('kegiatan.hapus', ['Admin', 'Koordinator'], function (ctx, p) {
  var k = CC.env.db.get('Kegiatan', p.id); if (!k || !CC.bisaUbahKegiatan(ctx.u, k)) throw CC.galat('FORBIDDEN', 'Kegiatan ini di luar wewenang Anda.');
  if (CC.env.db.all('Kehadiran').some(function (h) { return h.ID_Kegiatan === k.ID_Kegiatan; })) {
    CC.env.db.update('Kegiatan', k.ID_Kegiatan, { Status: 'Batal' }); CC.audit(ctx, 'BATAL_KEGIATAN', 'Kegiatan', k.ID_Kegiatan, k.Judul);
    return { id: k.ID_Kegiatan, dibatalkan: true };
  }
  CC.env.db.remove('Kegiatan', k.ID_Kegiatan); CC.audit(ctx, 'HAPUS_KEGIATAN', 'Kegiatan', k.ID_Kegiatan, k.Judul);
  return { id: k.ID_Kegiatan };
}, { tulis: true });
CC.aksi('kegiatan.hadir', ['Admin', 'Koordinator'], function (ctx, p) {
  var k = CC.env.db.get('Kegiatan', p.id); if (!k) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  var kk = CC.petaKK(), baru = [], n = 0, waktu = CC.waktu(ctx.now);
  (p.data || []).forEach(function (d) {
    var w = kk[d.ID_KK]; if (!w || !CC.bolehKK(ctx.u, w)) return;
    var key = k.ID_Kegiatan + '|' + w.ID_KK, lama = CC.env.db.get('Kehadiran', key);
    if (!d.status) { if (lama) { CC.env.db.remove('Kehadiran', key); n++; } return; }
    if (CC.STATUS_HADIR.indexOf(d.status) < 0) return;
    var row = { Status_Hadir: d.status, Catatan: CC.str(d.catatan), Dicatat_Oleh: ctx.u.nama, Waktu: waktu };
    if (lama) { if (lama.Status_Hadir !== d.status || CC.str(lama.Catatan) !== row.Catatan) { CC.env.db.update('Kehadiran', key, row); n++; } }
    else { row.ID_Hadir = key; row.ID_Kegiatan = k.ID_Kegiatan; row.ID_KK = w.ID_KK; baru.push(row); n++; }
  });
  if (baru.length) CC.env.db.insert('Kehadiran', baru);
  if (n) CC.audit(ctx, 'CATAT_KEHADIRAN', 'Kehadiran', k.ID_Kegiatan, n + ' KK');
  if (n && k.Tanggal <= CC.tgl(ctx.now) && (k.Status || 'Terjadwal') === 'Terjadwal') CC.env.db.update('Kegiatan', k.ID_Kegiatan, { Status: 'Selesai' });
  return { disimpan: n };
}, { tulis: true });
CC.aksi('kegiatan.unggahFoto', ['Admin', 'Koordinator'], function (ctx, p, berkas) {
  var k = CC.env.db.get('Kegiatan', p.id); if (!k) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  var id = CC.idBaru('Foto_Kegiatan', 'FT-', 5);
  CC.env.db.insert('Foto_Kegiatan', [{ ID_Foto: id, ID_Kegiatan: k.ID_Kegiatan, File_ID: berkas.id, Nama: CC.str(p.nama) || berkas.nama || '', Diunggah_Oleh: ctx.u.nama, Tanggal: CC.waktu(ctx.now) }]);
  if (!k.Link_Dokumentasi && berkas.folderUrl) CC.env.db.update('Kegiatan', k.ID_Kegiatan, { Link_Dokumentasi: berkas.folderUrl });
  CC.audit(ctx, 'UNGGAH_FOTO', 'Foto_Kegiatan', id, k.Judul);
  return { id: id, fileId: berkas.id };
}, { tulis: true, pra: function (ctx, p) {
  var k = CC.env.db.get('Kegiatan', p.id); if (!k) throw CC.galat('NOT_FOUND', 'Kegiatan tidak ditemukan.');
  return CC.env.simpanBerkas(p.foto, 'DOKUMENTASI', (CC.str(p.nama) || 'foto') + '_' + CC.waktu(ctx.now).replace(/[: ]/g, ''), k.ID_Kegiatan + ' ' + k.Judul);
} });
CC.aksi('kegiatan.hapusFoto', ['Admin', 'Koordinator'], function (ctx, p) {
  var f = CC.env.db.get('Foto_Kegiatan', p.id); if (!f) throw CC.galat('NOT_FOUND', 'Foto tidak ditemukan.');
  CC.env.db.remove('Foto_Kegiatan', f.ID_Foto); CC.env.hapusBerkas(f.File_ID);
  CC.audit(ctx, 'HAPUS_FOTO', 'Foto_Kegiatan', f.ID_Foto, '');
  return { id: f.ID_Foto };
}, { tulis: true });
CC.aksi('kegiatan.foto', CC.SEMUA, function (ctx, p) {
  var f = CC.env.db.get('Foto_Kegiatan', p.id); if (!f) throw CC.galat('NOT_FOUND', 'Foto tidak ditemukan.');
  return { dataUrl: CC.env.bacaBerkas(f.File_ID) };
});
/** Dipanggil pemicu harian: kirim pengingat kegiatan H-n ke KK target. */
CC.pengingatKegiatan = function (ctx) {
  var s = CC.setelan(), hariIni = CC.tgl(ctx.now), n = 0;
  if (!CC.ya(s.WA_AKTIF)) return 0;
  CC.env.db.all('Kegiatan').forEach(function (k) {
    var h = CC.num(k.Pengingat_H_Minus);
    if (!h || (k.Status || 'Terjadwal') !== 'Terjadwal' || CC.tambahHari(hariIni, h) !== k.Tanggal) return;
    var target = CC.targetKegiatan(k), v = CC.varsDasar(s, ctx.now), isi = CC.template('SYS_KEGIATAN'), rows = [];
    v.judul = k.Judul; v.tanggal = CC.tglPanjang(k.Tanggal); v.jam = k.Jam + (k.Jam_Selesai ? '–' + k.Jam_Selesai : '') + ' ' + s.ZONA; v.lokasi = k.Lokasi; v.deskripsi = k.Deskripsi || '';
    CC.env.db.all('Warga_KK').forEach(function (kk) {
      if (!CC.ya(kk.Aktif) || !CC.waValid(kk.No_WA) || (target.length && target.indexOf(kk.Blok) < 0)) return;
      if (CC.ya(s.OPT_OUT_AKTIF) && kk.Terima_Info === 'Tidak') return;
      v.nama = kk.Nama_Kepala; v.blok = CC.labelRumah(kk); v.sapaan = CC.sapaan(ctx.now);
      rows.push({ Jenis: 'Blast', Kanal: 'WA', No_WA: kk.No_WA, Nama: kk.Nama_Kepala, ID_KK: kk.ID_KK, Isi: CC.isiTemplate(isi, v) });
    });
    if (!rows.length) return;
    var idBlast = CC.catatBlast(ctx, { Judul: 'Pengingat: ' + k.Judul, Kategori: 'Kegiatan', Isi: isi, Target: target.length ? 'Blok ' + target.join(', ') : 'Semua warga', Jumlah_Target: rows.length, Jadwal: '' }, 'Sistem (otomatis)');
    rows.forEach(function (r) { r.ID_Blast = idBlast; });
    CC.antre(rows, ctx); n += rows.length;
  });
  return n;
};

/* ===== Logika_Blast.gs ===== */
/* =====================================================================
 * Logika_Blast.gs — WA Blast & pengumuman.
 * Pesan tidak pernah dikirim di jalur respons: semua masuk Antrean_Blast,
 * lalu dikirim bertahap oleh pemicu (20–30 nomor per putaran, jeda acak).
 * ===================================================================== */
var CC = CC || {};
CC.aksi = CC.aksi || function () { (CC._antri = CC._antri || []).push(arguments); };   // urutan berkas bebas
CC.SEMUA = CC.SEMUA || ['Admin', 'Bendahara', 'Koordinator', 'Warga']; CC.PENGURUS = CC.PENGURUS || ['Admin', 'Bendahara', 'Koordinator'];
CC.KATEGORI_BLAST = ['Tagihan', 'Kegiatan', 'Darurat', 'Umum'];

CC.aksi('blast.template', CC.PENGURUS, function (ctx) {
  var ada = {}, out = CC.env.db.all('Template_Pesan').map(function (t) { ada[t.ID_Template] = 1; return { id: t.ID_Template, nama: t.Nama, kategori: t.Kategori, isi: t.Isi }; });
  CC.TEMPLATE_BAWAAN.forEach(function (t) { if (!ada[t.ID_Template]) out.push({ id: t.ID_Template, nama: t.Nama, kategori: t.Kategori, isi: t.Isi }); });
  return ctx.u.peran === 'Admin' ? out : out.filter(function (t) { return t.kategori !== 'Sistem'; });
});
CC.aksi('blast.templateSimpan', ['Admin'], function (ctx, p) {
  CC.wajib(p, ['nama', 'isi']);
  if (CC.str(p.isi).length > 1000) throw CC.galat('VALIDATION', 'Isi pesan maksimal 1000 karakter.', { isi: 'Terlalu panjang' });
  var id = CC.str(p.id), row = { Nama: CC.str(p.nama), Kategori: CC.str(p.kategori) || 'Umum', Isi: CC.str(p.isi) };
  if (id && CC.env.db.get('Template_Pesan', id)) CC.env.db.update('Template_Pesan', id, row);
  else {
    if (!id || !/^SYS_/.test(id)) id = CC.idBaru('Template_Pesan', 'TP-', 2);
    else row.Kategori = 'Sistem';
    row.ID_Template = id; CC.env.db.insert('Template_Pesan', [row]);
  }
  CC.audit(ctx, 'SIMPAN_TEMPLATE', 'Template_Pesan', id, row.Nama);
  return { id: id };
}, { tulis: true });
CC.aksi('blast.templateHapus', ['Admin'], function (ctx, p) {
  if (/^SYS_/.test(p.id)) throw CC.galat('VALIDATION', 'Template sistem tidak bisa dihapus, hanya diubah isinya.');
  if (!CC.env.db.get('Template_Pesan', p.id)) throw CC.galat('NOT_FOUND', 'Template tidak ditemukan.');
  CC.env.db.remove('Template_Pesan', p.id); CC.audit(ctx, 'HAPUS_TEMPLATE', 'Template_Pesan', p.id, '');
  return { id: p.id };
}, { tulis: true });

/** Tentukan penerima sesuai target + wewenang peran. */
CC.penerimaBlast = function (ctx, target) {
  var s = CC.setelan(), u = ctx.u, t = target || {}, mode = t.mode || 'semua', darurat = !!t.darurat;
  if (u.peran === 'Bendahara' && mode !== 'belum') throw CC.galat('FORBIDDEN', 'Bendahara hanya dapat mengirim pengingat tagihan (target: belum lunas).');
  var belum = {}, tunggak = {}, bulan = CC.str(t.bulan) || CC.bulan(ctx.now);
  CC.tunggakan(ctx).forEach(function (x) { tunggak[x.ID_KK] = x; if (x.rincian.some(function (r) { return r.bulan === bulan; })) belum[x.ID_KK] = 1; });   // {tagihan} & {rincian} selalu benar
  var lihat = {}, hasil = { penerima: [], tidakValid: 0, berhenti: 0 };
  CC.env.db.all('Warga_KK').forEach(function (kk) {
    if (!CC.ya(kk.Aktif) || !CC.bolehKK(u, kk)) return;
    if (mode === 'blok' && (t.blok || []).indexOf(kk.Blok) < 0) return;
    if (mode === 'huni' && kk.Status_Huni !== t.huni) return;
    if (mode === 'belum' && !belum[kk.ID_KK]) return;
    if (mode === 'kk' && (t.kk || []).indexOf(kk.ID_KK) < 0) return;
    if (!CC.waValid(kk.No_WA)) { hasil.tidakValid++; return; }
    if (!darurat && CC.ya(s.OPT_OUT_AKTIF) && kk.Terima_Info === 'Tidak') { hasil.berhenti++; return; }
    if (lihat[kk.No_WA]) return; lihat[kk.No_WA] = 1;
    hasil.penerima.push({ kk: kk, tunggak: tunggak[kk.ID_KK] || null });
  });
  return hasil;
};
CC.pesanBlast = function (ctx, isi, x, s) {
  var v = CC.varsDasar(s, ctx.now), t = x.tunggak;
  v.nama = x.kk.Nama_Kepala; v.blok = CC.labelRumah(x.kk); v.rumah = x.kk.No_Rumah;
  v.tagihan = t ? CC.rp(t.total) : CC.rp(0);
  v.rincian = t ? t.rincian.map(function (r) { return '• ' + r.nama + ' ' + CC.namaBulan(r.bulan) + ': ' + CC.rp(r.jumlah); }).join('\n') : '-';
  return CC.isiTemplate(isi, v);
};
CC.labelTarget = function (t) {
  t = t || {};
  return t.mode === 'blok' ? 'Blok ' + (t.blok || []).join(', ') : t.mode === 'huni' ? 'Status huni ' + t.huni : t.mode === 'belum' ? 'Belum lunas ' + CC.namaBulan(t.bulan) :
    t.mode === 'kk' ? (t.kk || []).length + ' KK terpilih' : 'Semua warga';
};
CC.aksi('blast.pratinjau', CC.PENGURUS, function (ctx, p) {
  var s = CC.setelan(), r = CC.penerimaBlast(ctx, p.target), isi = CC.str(p.isi);
  return { jumlah: r.penerima.length, tidakValid: r.tidakValid, berhenti: r.berhenti, label: CC.labelTarget(p.target),
    contoh: r.penerima.slice(0, 5).map(function (x) { return { nama: x.kk.Nama_Kepala, rumah: CC.labelRumah(x.kk), wa: x.kk.No_WA, pesan: isi ? CC.pesanBlast(ctx, isi, x, s) : '' }; }),
    sisaHariIni: Math.max(0, CC.num(s.WA_BATAS_HARIAN) - CC.num(CC.env.prop('WA_HARI_' + CC.tgl(ctx.now).replace(/-/g, ''), '0'))), batas: CC.num(s.WA_BATAS_HARIAN), waAktif: CC.ya(s.WA_AKTIF) };
});
CC.catatBlast = function (ctx, d, oleh) {
  var id = CC.idBaru('Riwayat_Blast', 'BL-', 4);
  CC.env.db.insert('Riwayat_Blast', [{ ID_Blast: id, Judul: d.Judul, Kategori: d.Kategori || 'Umum', Isi: d.Isi, Target: d.Target, Jumlah_Target: d.Jumlah_Target, Terkirim: 0, Gagal: 0,
    Status: d.Jadwal ? 'Terjadwal' : 'Antre', Jadwal: d.Jadwal || '', Dikirim_Oleh: oleh || (ctx.u ? ctx.u.nama : 'Sistem'), Tanggal: CC.waktu(ctx.now) }]);
  return id;
};
CC.aksi('blast.kirim', CC.PENGURUS, function (ctx, p) {
  var s = CC.setelan(), isi = CC.str(p.isi), judul = CC.str(p.judul);
  if (!CC.ya(s.WA_AKTIF)) throw CC.galat('VALIDATION', 'Kirim WA sedang dimatikan di Pengaturan → WhatsApp.');
  if (!isi) throw CC.galat('VALIDATION', 'Tulis isi pesan.', { isi: 'Wajib diisi' });
  if (isi.length > 1000) throw CC.galat('VALIDATION', 'Isi pesan maksimal 1000 karakter.', { isi: 'Terlalu panjang' });
  var jadwal = CC.str(p.jadwal).replace('T', ' ');
  if (jadwal) { var dj = CC.keDate(jadwal); if (!dj) throw CC.galat('VALIDATION', 'Waktu jadwal tidak valid.', { jadwal: 'Format salah' }); jadwal = CC.waktu(dj); }
  var target = p.target || { mode: 'semua' };
  if (p.kategori === 'Darurat') target.darurat = true;
  var r = CC.penerimaBlast(ctx, target);
  if (!r.penerima.length) throw CC.galat('VALIDATION', 'Tidak ada penerima pada target ini.');
  if (r.penerima.length !== CC.num(p.konfirmasiJumlah)) throw CC.galat('VALIDATION', 'Jumlah penerima berubah menjadi ' + r.penerima.length + '. Periksa pratinjau lalu kirim lagi.');
  var idBlast = CC.catatBlast(ctx, { Judul: judul || CC.labelTarget(target), Kategori: p.kategori || 'Umum', Isi: isi, Target: CC.labelTarget(target), Jumlah_Target: r.penerima.length, Jadwal: jadwal });
  CC.antre(r.penerima.map(function (x) {
    return { ID_Blast: idBlast, Jenis: 'Blast', Kanal: 'WA', No_WA: x.kk.No_WA, Nama: x.kk.Nama_Kepala, ID_KK: x.kk.ID_KK, Isi: CC.pesanBlast(ctx, isi, x, s), Waktu_Kirim: jadwal || '' };
  }), ctx);
  CC.audit(ctx, 'KIRIM_BLAST', 'Riwayat_Blast', idBlast, CC.labelTarget(target) + ' · ' + r.penerima.length + ' nomor' + (jadwal ? ' · jadwal ' + jadwal : ''));
  return { id: idBlast, jumlah: r.penerima.length, jadwal: jadwal };
}, { tulis: true });
CC.lingkupBlast = function (u, b) { return u.peran === 'Admin' || b.Dikirim_Oleh === u.nama || (u.peran === 'Bendahara' && b.Kategori === 'Tagihan'); };
CC.aksi('blast.riwayat', CC.PENGURUS, function (ctx) {
  return CC.env.db.all('Riwayat_Blast').filter(function (b) { return CC.lingkupBlast(ctx.u, b); }).map(function (b) {
    return { id: b.ID_Blast, judul: b.Judul, kategori: b.Kategori, target: b.Target, jumlah: CC.num(b.Jumlah_Target), terkirim: CC.num(b.Terkirim), gagal: CC.num(b.Gagal), status: b.Status, jadwal: b.Jadwal, oleh: b.Dikirim_Oleh, tanggal: b.Tanggal };
  }).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); });
});
CC.aksi('blast.status', CC.PENGURUS, function (ctx, p) {
  var b = CC.env.db.get('Riwayat_Blast', p.id); if (!b || !CC.lingkupBlast(ctx.u, b)) throw CC.galat('NOT_FOUND', 'Riwayat blast tidak ditemukan.');
  var rows = CC.env.db.all('Antrean_Blast').filter(function (r) { return r.ID_Blast === b.ID_Blast; });
  return { blast: { id: b.ID_Blast, judul: b.Judul, isi: b.Isi, target: b.Target, status: b.Status, jadwal: b.Jadwal, tanggal: b.Tanggal, oleh: b.Dikirim_Oleh },
    nomor: rows.map(function (r) { return { id: r.ID_Antre, nama: r.Nama, wa: r.No_WA, status: r.Status, percobaan: CC.num(r.Percobaan), waktu: r.Dikirim_Pada, respon: r.Respon }; }),
    hitung: rows.reduce(function (h, r) { h[r.Status] = (h[r.Status] || 0) + 1; return h; }, {}) };
});
CC.aksi('blast.ulang', CC.PENGURUS, function (ctx, p) {
  var b = CC.env.db.get('Riwayat_Blast', p.id); if (!b || !CC.lingkupBlast(ctx.u, b)) throw CC.galat('NOT_FOUND', 'Riwayat blast tidak ditemukan.');
  var n = 0, w = CC.waktu(ctx.now);
  CC.env.db.all('Antrean_Blast').forEach(function (r) { if (r.ID_Blast === b.ID_Blast && r.Status === 'Gagal') { CC.env.db.update('Antrean_Blast', r.ID_Antre, { Status: 'Antre', Percobaan: 0, Waktu_Kirim: w, Respon: '' }); n++; } });
  if (!n) throw CC.galat('VALIDATION', 'Tidak ada nomor gagal untuk dikirim ulang.');
  CC.env.db.update('Riwayat_Blast', b.ID_Blast, { Gagal: Math.max(0, CC.num(b.Gagal) - n), Status: 'Antre' });
  CC.env.antreAda(false);
  CC.audit(ctx, 'ULANG_BLAST', 'Riwayat_Blast', b.ID_Blast, n + ' nomor');
  return { antre: n };
}, { tulis: true });
CC.aksi('blast.batal', CC.PENGURUS, function (ctx, p) {
  var b = CC.env.db.get('Riwayat_Blast', p.id); if (!b || !CC.lingkupBlast(ctx.u, b)) throw CC.galat('NOT_FOUND', 'Riwayat blast tidak ditemukan.');
  var n = 0;
  CC.env.db.all('Antrean_Blast').forEach(function (r) { if (r.ID_Blast === b.ID_Blast && r.Status === 'Antre') { CC.env.db.update('Antrean_Blast', r.ID_Antre, { Status: 'Batal' }); n++; } });
  CC.env.db.update('Riwayat_Blast', b.ID_Blast, { Status: 'Dibatalkan' });
  CC.audit(ctx, 'BATAL_BLAST', 'Riwayat_Blast', b.ID_Blast, n + ' nomor dibatalkan');
  return { dibatalkan: n };
}, { tulis: true });
/** Klien memanggil ini diam-diam saat respons membawa nq: kirim pesan sistem kecil (kwitansi, PIN) tanpa menunggu pemicu. */
CC.aksi('notif.kuras', CC.SEMUA, function () { return { diproses: CC.env.kuras(5) }; }, { saatGantiPin: true });

/* ---------- Pengumuman untuk portal warga (dari riwayat blast) ---------- */
CC.aksi('info.pengumuman', CC.SEMUA, function (ctx) {
  var u = ctx.u, kk = u.kk ? CC.env.db.get('Warga_KK', u.kk) : null;
  return CC.env.db.all('Riwayat_Blast').filter(function (b) {
    if (['Umum', 'Kegiatan', 'Darurat'].indexOf(b.Kategori) < 0 || b.Status === 'Dibatalkan') return false;
    if (u.peran !== 'Warga' || !kk) return true;
    return /^Semua/.test(b.Target) || (/^Blok /.test(b.Target) && b.Target.replace(/^Blok /, '').split(/,\s*/).indexOf(kk.Blok) >= 0) || b.Target === 'Status huni ' + kk.Status_Huni;
  }).sort(function (a, b) { return b.Tanggal.localeCompare(a.Tanggal); }).slice(0, 20).map(function (b) {
    var isi = String(b.Isi || '').replace(/\{sapaan\}\s*/g, '').replace(/Bapak\/Ibu \{nama\}( \(\{blok\}\))?,?/g, 'Bapak/Ibu warga,').replace(/\{\w+\}/g, '');
    return { id: b.ID_Blast, judul: b.Judul, kategori: b.Kategori, isi: isi.trim(), tanggal: b.Tanggal };
  });
});

/* ===== Logika_Laporan.gs ===== */
/* =====================================================================
 * Logika_Laporan.gs — dashboard per peran, laporan & analitik,
 * ekspor data, log audit, pengaturan (setelan + rahasia), backup, migrasi.
 * ===================================================================== */
var CC = CC || {};
CC.aksi = CC.aksi || function () { (CC._antri = CC._antri || []).push(arguments); };   // urutan berkas bebas
CC.SEMUA = CC.SEMUA || ['Admin', 'Bendahara', 'Koordinator', 'Warga']; CC.PENGURUS = CC.PENGURUS || ['Admin', 'Bendahara', 'Koordinator'];

CC.ringkasIuran = function (ctx, bulan, kkList) {
  var st = CC.statusKKBulan(bulan), per = {}, tot = { lunas: 0, menunggu: 0, belum: 0, tanpa: 0 };
  kkList.forEach(function (k) {
    var b = per[k.Blok] || (per[k.Blok] = { blok: k.Blok, kk: 0, lunas: 0, menunggu: 0, belum: 0 }), s = st[k.ID_KK];
    b.kk++;
    if (s === 'Lunas') { b.lunas++; tot.lunas++; } else if (s === 'Menunggu') { b.menunggu++; tot.menunggu++; } else if (s === 'Belum') { b.belum++; tot.belum++; } else tot.tanpa++;
  });
  var blok = CC.daftarBlok().filter(function (b) { return per[b]; }).map(function (b) { return per[b]; });
  Object.keys(per).forEach(function (b) { if (blok.indexOf(per[b]) < 0) blok.push(per[b]); });
  blok.forEach(function (b) { var dasar = b.lunas + b.menunggu + b.belum; b.persen = dasar ? Math.round(b.lunas / dasar * 100) : 0; });
  var dasar = tot.lunas + tot.menunggu + tot.belum;
  tot.persen = dasar ? Math.round(tot.lunas / dasar * 100) : 0;
  return { total: tot, blok: blok.sort(function (a, b) { return b.persen - a.persen || a.blok.localeCompare(b.blok); }) };
};
CC.komposisi = function (kkList) {
  var c = { tetap: 0, kontrak: 0, milik: 0, sewa: 0, kombinasi: {} };
  kkList.forEach(function (k) {
    if (k.Status_Huni === 'Kontrak') c.kontrak++; else c.tetap++;
    if (k.Status_Rumah === 'Sewa') c.sewa++; else c.milik++;
    var kunci = (k.Status_Huni || 'Tetap') + ' (' + (k.Status_Rumah || 'Milik') + ')'; c.kombinasi[kunci] = (c.kombinasi[kunci] || 0) + 1;
  });
  return c;
};
CC.agenda = function (ctx, n) {
  var hariIni = CC.tgl(ctx.now), kk = ctx.u.kk ? CC.env.db.get('Warga_KK', ctx.u.kk) : null;
  return CC.env.db.all('Kegiatan').filter(function (k) {
    if (k.Status === 'Batal' || k.Tanggal < hariIni) return false;
    var t = CC.targetKegiatan(k); return !kk || !t.length || t.indexOf(kk.Blok) >= 0;
  }).sort(function (a, b) { return (a.Tanggal + a.Jam).localeCompare(b.Tanggal + b.Jam); }).slice(0, n || 3).map(function (k) {
    var sisa = Math.round((CC.keDate(k.Tanggal) - CC.keDate(hariIni)) / 864e5);
    return { id: k.ID_Kegiatan, judul: k.Judul, kategori: k.Kategori, tanggal: k.Tanggal, jam: k.Jam, jamSelesai: k.Jam_Selesai, lokasi: k.Lokasi, sisaHari: sisa };
  });
};

CC.aksi('dash.data', CC.SEMUA, function (ctx, p) {
  var u = ctx.u, bulan = CC.str(p.bulan) || CC.bulan(ctx.now), s = CC.setelan();
  var kkList = CC.env.db.all('Warga_KK').filter(function (k) { return CC.ya(k.Aktif) && CC.bolehKK(u, k); });
  var arus = CC.arusKas(), kas = CC.A['kas.laporan'].fn(ctx, {});
  if (u.peran === 'Warga') {
    var jenis = CC.petaJenis(), saya = CC.env.db.all('Tagihan').filter(function (t) { return t.ID_KK === u.kk; });
    var belum = saya.filter(function (t) { return t.Status === 'Belum'; }).sort(function (a, b) { return a.Bulan.localeCompare(b.Bulan); });
    var tunggu = saya.filter(function (t) { return t.Status === 'Menunggu Verifikasi'; });
    var lunasIni = saya.filter(function (t) { return t.Bulan === bulan; });
    return {
      tagihan: belum.map(function (t) { return CC.barisTagihan(t, null, jenis); }), totalBelum: belum.reduce(function (a, t) { return a + CC.netto(t); }, 0),
      menunggu: tunggu.length, statusBulan: lunasIni.length ? (lunasIni.every(function (t) { return t.Status === 'Lunas'; }) ? 'Lunas' : lunasIni.some(function (t) { return t.Status === 'Belum'; }) ? 'Belum' : 'Menunggu') : '',
      agenda: CC.agenda(ctx, 3), pengumuman: CC.A['info.pengumuman'].fn(ctx).slice(0, 3),
      kas: { saldo: arus.saldo, masukIni: kas.masukIni, keluarIni: kas.keluarIni }, rekening: s.REKENING
    };
  }
  var iuran = CC.ringkasIuran(ctx, bulan, kkList), tunggak = CC.tunggakan(ctx);
  return {
    bulan: bulan, totalKK: kkList.length, totalJiwa: kkList.reduce(function (a, k) { return a + Math.max(1, CC.num(k.Jumlah_Jiwa)); }, 0),
    iuran: iuran.total, perBlok: iuran.blok, saldo: arus.saldo, tunggakan: tunggak.reduce(function (a, x) { return a + x.total; }, 0), kkMenunggak: tunggak.length,
    agenda: CC.agenda(ctx, 3), komposisi: CC.komposisi(kkList), kas: kas.bulan,
    blast: CC.env.db.all('Riwayat_Blast').filter(function (b) { return CC.lingkupBlast(u, b); }).sort(function (a, b) { return b.Tanggal.localeCompare(a.Tanggal); }).slice(0, 3)
      .map(function (b) { return { id: b.ID_Blast, judul: b.Judul, jumlah: CC.num(b.Jumlah_Target), terkirim: CC.num(b.Terkirim), gagal: CC.num(b.Gagal), status: b.Status, tanggal: b.Tanggal }; }),
    verifikasi: u.peran === 'Koordinator' ? 0 : CC.env.db.all('Pembayaran').filter(function (b) { return b.Status === 'Menunggu'; }).length
  };
});

CC.aksi('laporan.ringkas', CC.PENGURUS, function (ctx, p) {
  var bulan = CC.str(p.bulan) || CC.bulan(ctx.now), u = ctx.u;
  var kkList = CC.env.db.all('Warga_KK').filter(function (k) { return CC.ya(k.Aktif) && CC.bolehKK(u, k); });
  return { bulan: bulan, perBlok: CC.ringkasIuran(ctx, bulan, kkList).blok, komposisi: CC.komposisi(kkList), totalKK: kkList.length,
    kehadiran: CC.A['laporan.kehadiran'].fn(ctx, {}).slice(0, 6), kas: CC.A['kas.laporan'].fn(ctx, { sampai: bulan }) };
});
CC.aksi('laporan.kehadiran', CC.PENGURUS, function (ctx, p) {
  var u = ctx.u, hariIni = CC.tgl(ctx.now), rekap = {}, kk = CC.petaKK();
  CC.env.db.all('Kehadiran').forEach(function (h) {
    if (!CC.bolehKK(u, kk[h.ID_KK])) return;
    var x = rekap[h.ID_Kegiatan] || (rekap[h.ID_Kegiatan] = { Hadir: 0, Izin: 0, 'Tidak Hadir': 0 }); if (x[h.Status_Hadir] !== undefined) x[h.Status_Hadir]++;
  });
  var aktif = Object.keys(kk).map(function (k) { return kk[k]; }).filter(function (k) { return CC.ya(k.Aktif) && CC.bolehKK(u, k); });
  return CC.env.db.all('Kegiatan').filter(function (k) { return k.Tanggal <= hariIni && k.Status !== 'Batal' && (!p.tahun || k.Tanggal.indexOf(p.tahun) === 0); }).map(function (k) {
    var t = CC.targetKegiatan(k), sasaran = aktif.filter(function (x) { return !t.length || t.indexOf(x.Blok) >= 0; }).length, r = rekap[k.ID_Kegiatan] || { Hadir: 0, Izin: 0, 'Tidak Hadir': 0 };
    return { id: k.ID_Kegiatan, judul: k.Judul, kategori: k.Kategori, tanggal: k.Tanggal, sasaran: sasaran, hadir: r.Hadir, izin: r.Izin, tidak: r['Tidak Hadir'], persen: sasaran ? Math.round(r.Hadir / sasaran * 100) : 0 };
  }).sort(function (a, b) { return b.tanggal.localeCompare(a.tanggal); });
});

/* ---------- Ekspor data mentah (RBAC + data sensitif tersamar) ---------- */
CC.EKSPOR = {
  Admin: ['Warga_KK', 'Anggota_Keluarga', 'Jenis_Iuran', 'Potongan', 'Tagihan', 'Pembayaran', 'Kas_Keluar', 'Kegiatan', 'Kehadiran', 'Template_Pesan', 'Riwayat_Blast', 'Pengguna', 'Pengaturan', 'Log_Audit'],
  Bendahara: ['Jenis_Iuran', 'Potongan', 'Tagihan', 'Pembayaran', 'Kas_Keluar'],
  Koordinator: ['Warga_KK', 'Anggota_Keluarga', 'Tagihan', 'Kehadiran']
};
CC.aksi('data.ekspor', CC.PENGURUS, function (ctx, p) {
  var u = ctx.u, boleh = CC.EKSPOR[u.peran] || [], s = CC.setelan(), kk = CC.petaKK();
  var tabel = (p.tabel && p.tabel !== 'semua' ? [p.tabel] : boleh).filter(function (t) { return boleh.indexOf(t) >= 0; });
  if (!tabel.length) throw CC.galat('FORBIDDEN', 'Tabel ini tidak boleh diekspor oleh peran Anda.');
  var out = {};
  tabel.forEach(function (t) {
    var kol = CC.SKEMA[t].kolom.filter(function (k) { return ['Hash_PIN', 'Salt', 'Link_Dokumen'].indexOf(k) < 0; });
    if (!CC.ya(s.FIELD_NIK)) kol = kol.filter(function (k) { return k !== 'NIK'; });
    if (!CC.ya(s.FIELD_NOKK)) kol = kol.filter(function (k) { return k !== 'No_KK'; });
    var rows = CC.env.db.all(t).filter(function (r) { return u.peran !== 'Koordinator' || CC.bolehKK(u, kk[r.ID_KK]); });
    out[t] = { kolom: kol, baris: rows.map(function (r) { return kol.map(function (k) { return (k === 'NIK' || k === 'No_KK') && u.peran !== 'Admin' ? CC.samar(r[k]) : r[k] === undefined ? '' : r[k]; }); }) };
  });
  CC.audit(ctx, 'EKSPOR_DATA', '', '', tabel.join(', '));
  return out;
});
CC.aksi('audit.list', ['Admin'], function () {
  return CC.env.db.all('Log_Audit').slice(-800).reverse();
});

/* ---------- Pengaturan ---------- */
CC.RAHASIA_BOLEH = ['FONNTE_TOKEN', 'FONNTE_SENDER'];
CC.aksi('atur.ambil', ['Admin'], function () {
  var s = CC.setelan(), r = {};
  CC.RAHASIA_BOLEH.forEach(function (k) { var v = CC.env.prop(k); r[k] = { ada: !!v, samar: k === 'FONNTE_SENDER' ? v : CC.samar(v) }; });
  var antre = CC.env.db.all('Antrean_Blast').reduce(function (h, x) { h[x.Status] = (h[x.Status] || 0) + 1; return h; }, {});
  return { setelan: s, rahasia: r, sistem: CC.env.infoSistem(), antrean: antre };
});
CC.aksi('atur.simpan', ['Admin'], function (ctx, p) {
  var nilai = p.nilai || {}, err = {}, ubah = [];
  Object.keys(nilai).forEach(function (k) {
    if (!Object.prototype.hasOwnProperty.call(CC.SETELAN_BAWAAN, k)) err[k] = 'Kunci tidak dikenal';
  });
  if (nilai.DAFTAR_BLOK !== undefined && !CC.daftar(nilai.DAFTAR_BLOK).length) err.DAFTAR_BLOK = 'Isi minimal satu blok';
  ['JATUH_TEMPO_HARI', 'WA_BATAS_HARIAN', 'WA_BATCH', 'WA_JEDA_MIN', 'WA_JEDA_MAKS', 'SALDO_AWAL'].forEach(function (k) { if (nilai[k] !== undefined && !/^-?\d+$/.test(CC.str(nilai[k]))) err[k] = 'Harus angka'; });
  if (nilai.WA_BATCH !== undefined && (CC.num(nilai.WA_BATCH) < 5 || CC.num(nilai.WA_BATCH) > 30)) err.WA_BATCH = '5–30 nomor per putaran';
  if (nilai.WA_JEDA_MIN !== undefined && CC.num(nilai.WA_JEDA_MIN) < 2) err.WA_JEDA_MIN = 'Minimal 2 detik';
  if (nilai.APP_URL && !/^https:\/\/[^\s]+$/.test(CC.str(nilai.APP_URL))) err.APP_URL = 'Harus diawali https://';
  if (Object.keys(err).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', err);
  var ada = {}; CC.env.db.all('Pengaturan').forEach(function (r) { ada[r.Kunci] = r; });
  var baru = [];
  Object.keys(nilai).forEach(function (k) {
    var v = CC.str(nilai[k]); if (k === 'DAFTAR_BLOK') v = CC.daftar(v).map(function (b) { return b.toUpperCase(); }).join(',');
    if (ada[k]) { if (CC.str(ada[k].Nilai) !== v) { CC.env.db.update('Pengaturan', k, { Nilai: v }); ubah.push(k); } }
    else { baru.push({ Kunci: k, Nilai: v }); ubah.push(k); }
  });
  if (baru.length) CC.env.db.insert('Pengaturan', baru);
  if (ubah.length) CC.audit(ctx, 'UBAH_PENGATURAN', 'Pengaturan', '', ubah.join(', '));
  return { diubah: ubah };
}, { tulis: true });
CC.aksi('atur.rahasia', ['Admin'], function (ctx, p) {
  var ubah = [];
  Object.keys(p || {}).forEach(function (k) {
    if (CC.RAHASIA_BOLEH.indexOf(k) < 0) throw CC.galat('FORBIDDEN', 'Kunci ' + k + ' tidak boleh diubah dari aplikasi.');
    var v = CC.str(p[k]); if (!v) return;
    if (v === '__HAPUS__') CC.env.delProp(k); else CC.env.setProp(k, k === 'FONNTE_SENDER' ? CC.normWA(v) : v);
    ubah.push(k);
  });
  if (ubah.length) CC.audit(ctx, 'UBAH_RAHASIA', 'Script Properties', '', ubah.join(', '));
  return { diubah: ubah };
}, { tulis: true });
CC.aksi('atur.tesWA', ['Admin'], function (ctx, p) {
  var wa = CC.normWA(p.no); if (!CC.waValid(wa)) throw CC.galat('VALIDATION', 'No. WA tujuan tidak valid.', { no: 'Format 62xxx' });
  if (!CC.env.prop('FONNTE_TOKEN')) throw CC.galat('VALIDATION', 'Token Fonnte belum diisi.');
  CC.antre([{ Jenis: 'Sistem', Kanal: 'WA', No_WA: wa, Nama: 'Tes', Isi: 'Tes kirim dari WargaHuma (' + CC.setelan().NAMA_PERUMAHAN + ') — ' + CC.waktu(ctx.now) + '. Jika pesan ini sampai, pengaturan WhatsApp sudah benar. ✅' }], ctx);
  return { antre: 1 };
}, { tulis: true });
CC.aksi('data.backup', ['Admin'], function (ctx) {
  var r = CC.env.backup(); CC.audit(ctx, 'BACKUP_MANUAL', '', '', r.nama || ''); return r;
}, { tulis: true });
CC.aksi('data.bersihkanCache', ['Admin'], function (ctx) {
  CC.env.bersihkanCache(); CC.audit(ctx, 'BERSIHKAN_CACHE', '', '', ''); return { ok: true };
});
CC.aksi('migrasi.pindai', ['Admin'], function (ctx, p) { return CC.env.migrasi(p, true); });
CC.aksi('migrasi.impor', ['Admin'], function (ctx, p) { var r = CC.env.migrasi(p, false); CC.audit(ctx, 'MIGRASI_IMPOR', p.tabel || '', '', JSON.stringify(r.ringkas || {}).slice(0, 300)); return r; });

/* ===== AI.gs (katalog penyedia saja) ===== */
var AI_PRESET = {
  gemini: {
    penyedia: 'Google Gemini', jenis: 'gemini', endpoint: 'https://generativelanguage.googleapis.com/v1beta',
    kunciUrl: 'https://aistudio.google.com/apikey', batas: 'Paket gratis AI Studio: cek kuota harian di aistudio.google.com',
    model: [
      { id: 'gemini-flash-latest', ket: 'Flash terbaru (alias, ikut diperbarui Google)', gambar: true },
      { id: 'gemini-flash-lite-latest', ket: 'Flash-Lite terbaru (alias) — paling hemat & cepat', gambar: true },
      { id: 'gemini-3.7-flash', ket: 'Gemini 3.7 Flash (versi tetap)', gambar: true },
      { id: 'gemini-3.5-flash', ket: 'Gemini 3.5 Flash (versi tetap)', gambar: true },
      { id: 'gemini-3.5-flash-lite', ket: 'Gemini 3.5 Flash-Lite (versi tetap)', gambar: true }
    ]
  },
  groq: {
    penyedia: 'Groq', jenis: 'openai', endpoint: 'https://api.groq.com/openai/v1',
    kunciUrl: 'https://console.groq.com/keys', batas: 'Cek batas per menit/hari di console.groq.com',
    model: [
      { id: 'qwen/qwen3.8-27b', ket: 'Qwen 3.8 27B — teks + gambar (preview)', gambar: true },
      { id: 'openai/gpt-oss-120b', ket: 'GPT-OSS 120B — teks saja', gambar: false },
      { id: 'openai/gpt-oss-20b', ket: 'GPT-OSS 20B — teks saja, cepat', gambar: false }
    ]
  },
  openrouter: {
    penyedia: 'OpenRouter', jenis: 'openai', endpoint: 'https://openrouter.ai/api/v1',
    kunciUrl: 'https://openrouter.ai/settings/keys', batas: 'Model gratis (:free) dibatasi per hari; cek openrouter.ai/models',
    model: [
      { id: 'openrouter/free', ket: 'Router model gratis — teks + gambar', gambar: true, gratis: true },
      { id: 'openrouter/auto', ket: 'Router otomatis (berbayar)', gambar: true, gratis: false },
      { id: 'google/gemini-2.5-flash', ket: 'Gemini 2.5 Flash via OpenRouter (berbayar)', gambar: true, gratis: false }
    ]
  },
  mistral: {
    penyedia: 'Mistral', jenis: 'openai', endpoint: 'https://api.mistral.ai/v1',
    kunciUrl: 'https://console.mistral.ai/api-keys', batas: 'Cek batas paket di console.mistral.ai',
    model: [
      { id: 'mistral-small-latest', ket: 'Mistral Small terbaru — teks + gambar, hemat', gambar: true },
      { id: 'mistral-medium-latest', ket: 'Mistral Medium terbaru — teks + gambar', gambar: true },
      { id: 'mistral-large-latest', ket: 'Mistral Large terbaru — teks + gambar', gambar: true },
      { id: 'ministral-14b-latest', ket: 'Ministral 14B — teks + gambar, ringan', gambar: true }
    ]
  }
};
var AI_URUTAN_PRESET = ['gemini', 'groq', 'openrouter', 'mistral'];
CC.AI_PRESET = AI_PRESET; CC.AI_URUTAN_PRESET = AI_URUTAN_PRESET;
