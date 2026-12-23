# SIGAP-GM — Sistem Informasi Gangguan & Penanganan Meter

**v2.5.2 · Open source (MIT) · Web + Android · Offline-first · Tanpa akun Google / Gmail**

Aplikasi lapangan untuk mencatat gangguan kWh meter, verifikasi Pengawas, penugasan ke Petugas Harmet, dan pemantauan penyelesaian — lengkap dengan GPS, foto ber-cap waktu, peta sebaran, dan ekspor Excel dengan foto di dalam sel.

| | |
|---|---|
| Aplikasi web | https://reinhadhutabarat27-jpg.github.io/sigap-gm/ |
| Halaman unduhan | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/ |
| APK Android | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/SIGAP-GM-v2.7.0.apk |
| Windows (pemasang) | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/SIGAP-GM-v2.7.0-Setup.exe — klik dua kali, ikon muncul di Desktop, tanpa hak administrator |
| Windows (ZIP) | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/SIGAP-GM-v2.7.0-Windows.zip — ekstrak, klik dua kali `Jalankan SIGAP-GM.bat` |
| Video database pelanggan | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/video-database.mp4 |
| Video panduan | `docs/video/panduan-sigap-gm.mp4` (Full HD 1920×1080, alur lengkap Yantek → Pengawas → Harmet di v2.7.0, narasi suara Bahasa Indonesia, ±6 menit) |

## Akun
Setiap orang masuk memakai akunnya sendiri. Akun dibuat Pengawas, Admin, atau Owner di menu **Lainnya → Manajemen Akun User**. Mode Tamu dimatikan (`GUEST_MODE: false` di `config.js`).

| Peran | Akses |
|---|---|
| Yantek | Dasbor, Entri, Riwayat miliknya, cari pelanggan, akun sendiri |
| Harmet | Dasbor, Tugas miliknya, Riwayat, cari pelanggan, akun sendiri |
| Pengawas | Verifikasi, penugasan, analitik, akun petugas ULP, impor database, cadangan |
| Admin | Seperti Pengawas untuk semua ULP |
| Owner | Wewenang penuh, termasuk mengelola Admin dan melihat aplikasi sebagai peran lain |

> Kata sandi akun bawaan ada di kode sumber publik. Ganti semuanya sebelum dipakai sungguhan.

## Alur kerja
1. **Yantek** — pelanggan → GPS → jenis gangguan/kunjungan/catatan (saran AI otomatis) → foto before & BA → simpan.
2. **Pengawas** — verifikasi → tugaskan ke Harmet (atau tutup bila normal) → dasbor, peta, Excel.
3. **Harmet** — tiket → navigasi Maps → GPS verifikasi → status & tindakan → foto after & BA → simpan.

## Yang baru di v2.7.0
- **Isian entri tinggal pilih** (merek, tahun, jenis meter, jenis pelanggan, gangguan, kunjungan, catatan) dan bisa diketik sendiri bila tidak menggambarkan kondisi lapangan; nilai asli dari database tetap ditampilkan.
- Ketik sebagian IDPEL / No. meter untuk memunculkan daftar pelanggan.
- Jenis gangguan **Meter terbakar** dan **Terminal kWh terbakar** di urutan teratas (nama lama di tiket lama disamakan otomatis); "CT/PT rusak" dihapus.
- Petugas hanya mendapat menu petugas; isi cepat akun dan Mode Tamu dihapus dari halaman masuk; `petugasmedantimur` kini berperan Yantek.
- Hanya Owner yang bisa melihat aplikasi sebagai peran lain.
- `SERVER_LAMA` di `config.js`: perangkat yang masih memakai alamat server lama pindah sendiri ke `SERVER_URL`.

## Yang baru di v2.6.0
- **Sinkron lewat akun (perbaikan "Menunggu Sinkron")**: sebelumnya setiap HP harus ditempeli kode rahasia; HP yang belum ditempeli menyimpan entri selamanya sebagai *Menunggu Sinkron* dan Pengawas tidak melihatnya. Sekarang HP cukup tahu alamat server (`…/exec`) lalu petugas **masuk dengan akunnya sendiri**. Server memeriksa nama pengguna + sidik kata sandi di lembar `USERS`, jadi akun yang dibuat Pengawas langsung bisa dipakai di HP mana pun.
- Peran ditentukan server: Yantek/Harmet hanya bisa mengubah akunnya sendiri; Pengawas mengelola akun sampai tingkat Pengawas; sidik kata sandi akun lain tidak dikirim ke HP.
- **Tautan bagikan tanpa kunci**: Pengaturan & Sinkron → *Bagikan ke perangkat lain* sekarang hanya berisi alamat server.
- Pengawas melihat semua tiket petugas ULP-nya, termasuk pelanggan di ULP lain; pantauan tiap 15 detik.
- **Form entri sederhana**: IDPEL, No. meter (ketik/pindai barcode), merek, tahun meter, jenis meter (piringan, counter/register, semi elektronik, digital, AMI, AMR), jenis pelanggan (prabayar/pascabayar), GPS satelit presisi (wajib, ±20 m), jenis gangguan dengan kotak cari, status kunjungan opsional. Nama, alamat, tarif/daya, wilayah, dan gardu tidak ditampilkan lagi tetapi tetap tersimpan di tiket dari database.
- Unggah foto berjalan paralel; ekspor Excel mengambil foto secara paralel.
- **Wajib**: perbarui kode server (`server/Code.gs`) → *Terapkan → Kelola penerapan → ✏️ → Versi baru*.

## Yang baru di v2.5.2
- **v2.5.2**: tombol sambungkan ke server di halaman masuk.
- **v2.5.1**: data pelanggan tiruan dihapus, database asli diunduh dari server; pembuat data, GPS, dan foto tiruan dihapus dari aplikasi; alat uji pengembang ada di `tests/alat_uji.js`.
- **Peran Owner dan Admin UP3**: Owner mengelola seluruh akun; Admin mengelola Yantek, Harmet, dan Pengawas; keduanya memantau semua ULP (kartu *Pantauan Semua Unit*).
- Akun Owner/Admin **tidak ada di kode publik**. Tambahkan di build internal pada `data/index.js`: `self.SIGAP_AKUN=[{username,nama,role:'owner',ulp:'MEDAN TIMUR',hash}]` dengan `hash = sha256('sigapgm:' + username + ':' + kata_sandi)`. Setelah perangkat itu tersambung, akun tersebar lewat server pribadi.
- **Data pelanggan lengkap di form Entri** (tarif, daya, layanan, nama, alamat, desa/kelurahan, kecamatan, kabupaten/kota, merek, tahun, gardu): otomatis dari database, manual bila di luar database.
- **41 jenis kerusakan kWh meter** untuk prabayar, pascabayar, dan keduanya.
- Tautan penyambung server bekerja saat aplikasi sudah terbuka.

## Yang baru di v2.4.0
- **Satu sinkron untuk Yantek, Harmet, dan Pengawas**: perubahan digabung per kolom (terbaru menang), riwayat disatukan. Tidak ada perubahan yang hilang walau jam HP salah, dua peran mengubah tiket yang sama, atau perangkat sempat offline. Perubahan peran lain masuk ±20 detik, dengan kabar laporan/tugas baru; gagal sinkron dicoba lagi otomatis.
- **Pindai barcode / QR nomor meter** (opsional): form Yantek, pencarian pelanggan, pelanggan manual, meter baru Harmet, dan pencocokan meter terpasang. Kamera langsung atau foto, bekerja offline (BarcodeDetector bawaan, cadangan [ZXing](https://github.com/zxing-js/library), Apache-2.0).
- **Database pelanggan lewat server**: Pengawas mengimpor DIL sekali → *Kirim database ke semua perangkat*; perangkat lain mengunduh otomatis dari Drive pribadi pemasang. Data asli tidak pernah ada di repositori ini.
- Koordinat pelanggan dari DIL (`TIKOR PELANGGAN` / `KOORDINAT X,Y`), pilihan bila satu nomor meter tercatat di beberapa pelanggan, status sinkron tim, saran Harmet dengan tugas paling sedikit, penanda tiket lewat 24 jam.
- **Memperbarui server**: ganti isi `Code.gs` → Simpan → Terapkan → Kelola penerapan → Edit → Versi baru → Terapkan (URL dan kunci tetap). Uji: `node tests/uji_server.cjs` atau jalankan `ujiServer` di editor.

## Yang baru di v2.3.0
- **Server sinkron Google Drive** ditulis ulang (`server/Code.gs` v2.3): data semua perangkat terkumpul di Google Drive akun pemasang; lembar **Laporan** siap baca dengan tautan foto & lokasi Maps; foto per bulan; unggah ulang tidak membuat foto dobel; IDPEL berawalan nol aman; kunci sinkron acak (tidak ada di kode publik).
- **Bagikan pengaturan** server ke perangkat lain dengan satu tautan atau kode — petugas tidak perlu mengetik URL/kunci.
- Halaman Pengaturan menampilkan akun Google Drive tujuan, jumlah data di server, dan tautan folder.

## Yang baru di v2.2.0
- **DIL sebagai database aplikasi**: ketik **IDPEL** atau **No. meter** → nama, alamat, tarif/daya, merek/tahun tera, gardu, kelurahan, kecamatan, kab/kota & jenis layanan **terisi otomatis**. Bila pelanggan ada di ULP lain, database ULP itu dibuka otomatis (±1 detik). **Koordinat tidak diambil dari database** — selalu dari GPS di lokasi pelanggan.
- **Tidak ada di database** → form isian manual langsung terbuka; **semua kolom** bisa diisi dan disimpan (tersimpan di perangkat & ikut tersinkron).
- **Edit data**: data DIL yang tidak sesuai bisa dikoreksi petugas (tombol *Edit data*); data asli DIL tetap ada dan bisa dikembalikan.
- **Pemasang Windows**: `tools/make_windows_setup.sh <paket.zip> <keluaran.exe>` (NSIS) membuat Setup.exe dari paket ZIP.
- **Windows offline**: paket ZIP dengan peluncur `Jalankan SIGAP-GM.bat` (server lokal PowerShell bawaan Windows, tanpa instalasi) → terbuka di Edge/Chrome seperti aplikasi, GPS/kamera/offline berfungsi. Buat dengan `tools/make_windows_zip.sh <folder_app> <zip>`.
- **iPhone / perangkat apa pun**: buka versi web → menu Pelanggan → Impor DIL (file `.sigap.js` atau Excel DIL).
- Perbaikan: database pelanggan kini ikut tersimpan offline sejak kunjungan pertama.
- Kinerja: IDPEL yang sudah dimuat terisi < 0,1 detik; pencarian nama di 611 rb pelanggan ±3 ms.

### Membuat database dari file DIL Excel
```
python3 tools/make_dil_pack.py "DIL AKTIF UP3 MU 14 DES 26.xlsx" private/dil 2026-12-14
```
Hasil: `private/dil/data/*.js` (untuk build internal: `WWW=<salinan docs dengan data/ diganti> ./android/build.sh`) dan satu file `SIGAP-GM-DIL-<tanggal>.sigap.js` yang bisa diimpor di menu **Pelanggan → Impor DIL** pada versi web/APK publik. **Jangan** taruh hasilnya di `docs/` — berisi data pribadi pelanggan.

## v2.1.0
- **Analitik probabilistik** (menu *Analitik*, Pengawas): laju gangguan Bayesian dengan interval kredibel 95% (prior Jeffreys), risiko relatif per **merek** dan **usia meter**, **prakiraan 7 hari** (Holt exponential smoothing + pita prediksi), **peluang tiket selesai ≤24/48/72 jam** (Kaplan–Meier, tiket terbuka sebagai data tersensor).
- **Analitik sektor**: per ULP / kecamatan / kelurahan / gardu — nilai harapan proporsional populasi meter, risiko relatif, uji hotspot **Poisson** (p-value), dan laju **empirical-Bayes** agar sektor kecil tidak menyesatkan.
- **NLP Bahasa Indonesia baru** (`docs/analytics.js`): normalisasi singkatan/slang (tdk, gk, blm, udh, konslet…), frasa berbobot, **penanganan negasi** ("tidak terbakar"), toleran **salah ketik** (Levenshtein), **Naive Bayes** yang belajar otomatis dari catatan yang sudah diverifikasi, deteksi **urgensi K3**, dan **saran tindakan** untuk Harmet.
- Tampilan lebih modern (kartu KPI berikon, animasi halus, tabel sektor, mode cetak/PDF), video panduan baru Full HD.
- Semua perhitungan berjalan **di perangkat** (offline), tanpa layanan AI/cloud luar.

## v2.0.0
- Mode Tamu (tanpa akun apa pun) dan isi cepat akun di layar masuk.
- Peta sebaran gangguan (Leaflet + OpenStreetMap), filter periode dasbor, tema terang/gelap.
- Impor database DIL dari **Excel (.xlsx) / CSV / paket SIGAP (.js)** — diproses di perangkat, tidak diunggah.
- Cadangkan & pulihkan data (file .json) untuk pindah perangkat tanpa server.
- Bagikan tiket ke WhatsApp / salin ringkasan.
- Menu Panduan + video tutorial bersuara Bahasa Indonesia (juga ada di dalam APK).
- Notifikasi versi baru (PWA), penanganan galat global, APK bisa memilih file Excel/CSV.
- Server sinkron `server/Code.gs` (Google Apps Script) ditulis ulang & disertakan.

## Struktur
```
docs/       aplikasi web (PWA) — dilayani GitHub Pages (main /docs)
  data/     kosong di versi publik; database asli diunduh dari server atau diimpor (DIL)
  lib/      Chart.js, ExcelJS, fflate, Leaflet (tanpa CDN)
  video/    video panduan
  download/ halaman unduhan + APK
windows/    peluncur Windows offline (Jalankan SIGAP-GM.bat + sigap-server.ps1)
android/    pembungkus WebView Android (MainActivity.java) + skrip build tanpa Gradle
server/     Code.gs — server sinkron opsional Google Sheets + Drive
docs/analytics.js  mesin statistik + NLP (tanpa dependensi)
tests/      data uji fiktif, alat uji, uji server
```

## Meng-online-kan (gratis, tanpa server)
- **GitHub Pages**: repositori publik → Settings → Pages → Source: *Deploy from a branch* → `main` / `/docs`.
- **Netlify Drop**: buka https://app.netlify.com/drop → seret folder `docs/`.

GPS & kamera hanya diizinkan browser pada alamat **https** (atau localhost).

## Server sinkron Google Drive
Semua data dari semua perangkat (entri gangguan, foto before/after/BA, pelanggan manual & koreksi DIL, koordinat, akun petugas) dikumpulkan ke **Google Drive akun pemasang server**, di folder **`SIGAP-GM Database`**:

```
SIGAP-GM Database/
├── SIGAP-GM Database   (Google Sheets: lembar "Laporan" yang mudah dibaca + tabel data sinkron)
└── Foto/2026-12/…      (foto JPG per bulan, ditautkan dari lembar Laporan)
```

Petugas **tidak perlu login Google**. Aplikasi hanya perlu URL server + kunci sinkron.

**Pasang (sekali, ±5 menit, di komputer, login dengan akun Google tujuan penyimpanan):**
1. Buka <https://script.google.com> → **Proyek baru** → hapus isinya → tempel seluruh [`server/Code.gs`](server/Code.gs) → **Simpan**.
2. Pilih fungsi **`setup`** → **Jalankan** → **Tinjau izin** → pilih akun → *Lanjutan → Buka SIGAP-GM Server (tidak aman)* → **Izinkan**. (Peringatan ini wajar untuk skrip buatan sendiri.)
3. Buka **Log eksekusi** → catat **KUNCI SINKRON** (contoh `SGM-1A2B…`).
4. **Terapkan → Penerapan baru → Aplikasi web** · *Jalankan sebagai*: **Saya** · *Yang memiliki akses*: **Siapa saja** → **Terapkan** → salin URL yang berakhiran **`/exec`**.
5. Di aplikasi (akun Pengawas): **Lainnya → Pengaturan & Sinkron** → tempel URL + kunci → **Simpan** → **Uji koneksi** (muncul email akun Google Drive tujuan).
6. Tekan **Bagikan ke perangkat lain** → kirim *tautan* (untuk browser/Windows/iPhone) atau *kode* (tempel di APK Android: Pengaturan & Sinkron → Terapkan) ke petugas.

Catatan:
- Kunci dibuat acak oleh server dan **tidak** tersimpan di kode sumber publik. Ganti kapan saja dengan fungsi `gantiKunci`.
- Memperbarui kode server: **Terapkan → Kelola penerapan → ✏️ → Versi baru** (URL tetap sama).
- Batas gratis Google Apps Script cukup untuk ratusan petugas (lihat kuota Google).

## Membangun APK
```bash
TOOLS=/path/ke/tools WWW=../docs ./android/build.sh
```
Alat yang dibutuhkan tercantum di kepala `android/build.sh`. Kunci penanda tangan (`sigapgm.keystore`) **tidak** disertakan di repositori publik; simpan baik-baik, karena pembaruan APK harus ditandatangani dengan kunci yang sama.

## Privasi data
Versi publik **tidak** memuat data pelanggan asli. Database DIL berisi data pribadi pelanggan — jangan unggah ke repositori/hosting publik. Gunakan menu **Pelanggan → Impor DIL** di tiap perangkat, atau distribusikan APK internal secara terbatas.

## Lisensi
MIT — lihat `LICENSE`. Pustaka pihak ketiga: Chart.js (MIT), ExcelJS (MIT), fflate (MIT), Leaflet (BSD-2).
