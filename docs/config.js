/* SIGAP-GM — konfigurasi bawaan (boleh diubah sebelum di-online-kan).
   SERVER_URL : URL Web App Google Apps Script (lihat server/Code.gs). Kosongkan = aplikasi berjalan mandiri
                di perangkat. Dapat juga diisi lewat menu Pengaturan di dalam aplikasi (tanpa edit kode).
   SYNC_KEY   : kunci rahasia yang sama dengan SYNC_KEY di Code.gs. GANTI sebelum dipakai sungguhan.
   SOURCE_URL / WEB_URL / APK_URL : tautan kode sumber, aplikasi web, dan unduhan APK (tampil di menu Panduan). */
self.SIGAP_CONFIG = {
  APP_VERSION: "2.7.0",
  BUILD_DATE: "2026-12-23",
  SERVER_URL: "",
  SYNC_KEY: "",
  SERVER_LAMA: [],
  OWNER_EMAIL: "",
  UNIT: "UP3 MEDAN UTARA",
  GUEST_MODE: false,
  SOURCE_URL: "https://github.com/reinhadhutabarat27-jpg/sigap-gm",
  WEB_URL: "https://reinhadhutabarat27-jpg.github.io/sigap-gm/",
  APK_URL: "https://reinhadhutabarat27-jpg.github.io/sigap-gm/download/SIGAP-GM-v2.7.0.apk"
};
