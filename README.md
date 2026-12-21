# SIGAP-GM — Sistem Informasi Gangguan & Penanganan Meter

**v2.0.0 · Open source (MIT) · Web + Android · Offline-first · Tanpa akun Google / Gmail**

Aplikasi lapangan untuk mencatat gangguan kWh meter, verifikasi Pengawas, penugasan ke Petugas Harmet, dan pemantauan penyelesaian — lengkap dengan GPS, foto ber-cap waktu, peta sebaran, dan ekspor Excel dengan foto di dalam sel.

| | |
|---|---|
| Aplikasi web | https://reinhadhutabarat27-jpg.github.io/sigap-gm/ (setelah GitHub Pages aktif) |
| Halaman unduhan | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/ |
| APK Android | https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/SIGAP-GM-v2.0.0.apk |
| Video panduan | `web/video/panduan-sigap-gm.mp4` (suara Bahasa Indonesia, ±3 menit) |

## Masuk tanpa akun
Tekan **Masuk sebagai Tamu — tanpa akun**. Semua fitur bisa dicoba; data tersimpan di perangkat itu saja.

Akun petugas bawaan (segera ganti kata sandi lewat **Akun → Ganti Kata Sandi**):

| Peran | Nama pengguna | Kata sandi |
|---|---|---|
| Yantek | yantekmedantimur / yantekbelawan / yantekhelvetia / yanteklabuhan / yantekdenai | (nama pengguna)@123 |
| Harmet | harmetmedantimur / harmetbelawan / harmethelvetia / harmetlabuhan / harmetdenai | (nama pengguna)@123 |
| Pengawas | plnmedantimur | plntimur@123 |
| Pengawas | plnbelawan / plnhelvetia / plnlabuhan / plndenai | (nama pengguna)@123 |
| Demo semua peran | petugasmedantimur | plntimur@123 |

> Kata sandi akun bawaan tercantum di kode sumber publik. Untuk pemakaian sungguhan, ganti semua kata sandi dan aktifkan server sinkron dengan `SYNC_KEY` baru.

## Alur kerja
1. **Yantek** — pelanggan → GPS → jenis gangguan/kunjungan/catatan (saran AI otomatis) → foto before & BA → simpan.
2. **Pengawas** — verifikasi → tugaskan ke Harmet (atau tutup bila normal) → dasbor, peta, Excel.
3. **Harmet** — tiket → navigasi Maps → GPS verifikasi → status & tindakan → foto after & BA → simpan.

## Yang baru di v2.0.0
- Mode Tamu (tanpa akun apa pun) dan isi cepat akun contoh di layar masuk.
- Peta sebaran gangguan (Leaflet + OpenStreetMap), filter periode dasbor, tema terang/gelap.
- Impor database DIL dari **Excel (.xlsx) / CSV / paket SIGAP (.js)** — diproses di perangkat, tidak diunggah.
- Cadangkan & pulihkan data (file .json) untuk pindah perangkat tanpa server.
- Bagikan tiket ke WhatsApp / salin ringkasan.
- Menu Panduan + video tutorial bersuara Bahasa Indonesia (juga ada di dalam APK).
- Notifikasi versi baru (PWA), penanganan galat global, APK bisa memilih file Excel/CSV.
- Server sinkron `server/Code.gs` (Google Apps Script) ditulis ulang & disertakan.

## Struktur
```
web/        aplikasi web (PWA) — inilah yang di-online-kan
  data/     paket pelanggan DEMO (fiktif); DIL asli diimpor di perangkat
  lib/      Chart.js, ExcelJS, fflate, Leaflet (tanpa CDN)
  video/    video panduan
  download/ halaman unduhan + APK
android/    pembungkus WebView Android (MainActivity.java) + skrip build tanpa Gradle
server/     Code.gs — server sinkron opsional Google Sheets + Drive
tools/      make_demo_data.py — pembuat data demo
```

## Meng-online-kan (gratis, tanpa server)
- **GitHub Pages**: repositori publik → Settings → Pages → Source: *Deploy from a branch* → `main` / `/docs`. Folder `docs/` = salinan folder `web/`.
- **Netlify Drop**: buka https://app.netlify.com/drop → seret folder `web/`.

GPS & kamera hanya diizinkan browser pada alamat **https** (atau localhost).

## Sinkron antarperangkat (opsional)
Lihat petunjuk di kepala `server/Code.gs`. Pasang di akun Google **milik instansi**, salin URL `/exec`, lalu isi di aplikasi (**Lainnya → Pengaturan & Sinkron**) atau di `web/config.js` (`SERVER_URL`).

## Membangun APK
```bash
TOOLS=/path/ke/tools WWW=../web ./android/build.sh
```
Alat yang dibutuhkan tercantum di kepala `android/build.sh`. Kunci penanda tangan (`sigapgm.keystore`) **tidak** disertakan di repositori publik; simpan baik-baik, karena pembaruan APK harus ditandatangani dengan kunci yang sama.

## Privasi data
Versi publik **tidak** memuat data pelanggan asli. Database DIL berisi data pribadi pelanggan — jangan unggah ke repositori/hosting publik. Gunakan menu **Pelanggan → Impor DIL** di tiap perangkat, atau distribusikan APK internal secara terbatas.

## Lisensi
MIT — lihat `LICENSE`. Pustaka pihak ketiga: Chart.js (MIT), ExcelJS (MIT), fflate (MIT), Leaflet (BSD-2).
