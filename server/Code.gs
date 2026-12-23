/**
 * SIGAP-GM — Server Sinkron opsional (Google Apps Script)
 * Aplikasi berjalan penuh tanpa server ini. Pasang hanya bila tiket ingin tergabung otomatis di Google Sheets & Drive.
 *
 * CARA PASANG (sekali saja):
 *  1. Buka https://script.google.com dengan akun kantor → Proyek baru.
 *  2. Ganti isi Code.gs bawaan dengan seluruh isi berkas ini, lalu Simpan.
 *  3. Pilih fungsi "setup" → Jalankan → izinkan akses. Kunci sinkron acak dibuat dan disimpan di server.
 *  4. Terapkan → Penerapan baru → Aplikasi web. Jalankan sebagai: Saya. Akses: Siapa saja. Buka alamat /exec sekali.
 *  5. Google Drive → folder SIGAP-GM → "KODE SAMBUNGAN (RAHASIA).txt": salin kodenya ke aplikasi, Akun → Pengaturan & Sinkron → Uji koneksi.
 *  Kunci bocor? Jalankan "gantiKunci", lalu pasang kode sambungan baru di tiap perangkat. Periksa server: jalankan "ujiServer".
 *
 * v2.6 — SAMBUNG LEWAT AKUN: HP petugas tidak perlu kode rahasia. Cukup alamat /exec (Pengaturan & Sinkron → "Bagikan ke
 *  perangkat lain" membuat tautan tanpa kunci), lalu petugas masuk dengan akunnya. Server mencocokkan akun di lembar USERS.
 *  MEMPERBARUI: tempel ulang file ini → Simpan → Terapkan → Kelola penerapan → ✏️ → Versi: Versi baru → Terapkan (alamat tetap).
 */
var APP_NAME = 'SIGAP-GM Server';
var APP_URL = 'https://reinhadhutabarat27-jpg.github.io/sigap-gm/';

function doGet(e) {
  try { var u = ScriptApp.getService().getUrl(), p = PropertiesService.getScriptProperties(); if (/\/exec$/.test(u) && p.getProperty('SYNC_KEY') && u !== p.getProperty('URL')) { p.setProperty('URL', u); withLock_(tulisKode_); } } catch (err) { console.error(err); }
  var info = { ok: true, name: APP_NAME, serverTime: Date.now(), info: 'Gunakan POST dari aplikasi SIGAP-GM.' };
  return ContentService.createTextOutput(JSON.stringify(info)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var kunci = PropertiesService.getScriptProperties().getProperty('SYNC_KEY');
    if (!kunci) throw new Error('Server belum disiapkan: jalankan fungsi setup');
    var siapa = pemanggil_(req, kunci); // kunci sambungan ATAU akun petugas (nama pengguna + sidik kata sandi)
    if (!siapa.kunci) { req.role = siapa.role; req.ulp = siapa.ulp; req.user = siapa.username; } // peran dari server, bukan dari perangkat
    switch (req.action) {
      case 'masuk': out = { ok: true, user: tanpaSandi_(siapa.akun, true), users: akunUntuk_(siapa), db: dbInfo_(), rev: rev_(), serverTime: Date.now() }; break;
      case 'ping': out = { ok: true, name: APP_NAME, version: '2.4', serverTime: Date.now(), spreadsheet: ss_().getUrl(), owner: 'folder SIGAP-GM', folder: folder_('SIGAP-GM').getUrl(), stats: { entries: readRows_('TIKET').length, photos: readRows_('FOTO').length } }; break;
      case 'users': out = { ok: true, users: akunUntuk_(siapa), db: dbInfo_(), serverTime: Date.now() }; break;
      case 'cek': out = { ok: true, rev: rev_(), dbRev: dbRev_(), tim: hadir_(req), serverTime: Date.now() }; break;
      case 'dbPart': out = dbPart_(req); break;
      case 'dbPut': out = withLock_(function () { return dbPut_(req); }); break;
      case 'dbSet': out = withLock_(function () { return dbSet_(req); }); break;
      case 'photos': out = withLock_(function () { return savePhotos_(req.photos || []); }); break;
      case 'photo': out = getPhoto_(req.id); break;
      case 'sync': out = withLock_(function () { req.users = saringAkun_(req.users, siapa); var o = sync_(req); o.users = akunUntuk_(siapa); return o; }); break;
      default: throw new Error('Aksi tidak dikenal: ' + req.action);
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- penyimpanan ---------- */
var HEAD = {
  TIKET: ['id', '_srv', 'updatedAt', 'noTiket', 'ulp', 'waktuEntri', 'petugasYantek', 'idpel', 'nokwh', 'nama', 'alamat', 'tarifDaya', 'hp', 'noGangguan', 'statusKunjungan', 'jenis', 'catatanYantek', 'lat', 'lon', 'akurasi', 'linkMaps', 'petugasHarmet', 'status', 'waktuSelesai', 'catatanHarmet', 'hapus', 'percobaan', 'json'],
  USERS: ['id', '_srv', 'updatedAt', 'username', 'nama', 'role', 'ulp', 'aktif', 'json'],
  MANUAL: ['id', '_srv', 'updatedAt', 'idpel', 'nokwh', 'nama', 'alamat', 'ulp', 'json'],
  KOORDINAT: ['id', '_srv', 'updatedAt', 'idpel', 'lat', 'lon', 'akurasi', 'oleh', 'json'],
  FOTO: ['id', 'entryId', 'kind', 'driveId', 'url', 'waktu']
};
function withLock_(fn) { var l = LockService.getScriptLock(); l.waitLock(30000); try { return fn(); } finally { l.releaseLock(); } }
function folder_(name, parent) {
  var it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : (parent ? parent.createFolder(name) : DriveApp.createFolder(name));
}
var SS_ = null;
function ss_() {
  if (SS_) return SS_;
  var p = PropertiesService.getScriptProperties(); var id = p.getProperty('SS_ID'); var ss = null;
  if (id) ss = SpreadsheetApp.openById(id); // gagal dibuka = laporkan, jangan membuat database kosong baru
  else {
    ss = SpreadsheetApp.create('SIGAP-GM Database');
    var root = folder_('SIGAP-GM'); DriveApp.getFileById(ss.getId()).moveTo(root);
    p.setProperty('SS_ID', ss.getId());
  }
  Object.keys(HEAD).forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh) { sh = ss.insertSheet(n); sh.getRange(1, 1, 1, HEAD[n].length).setValues([HEAD[n]]).setFontWeight('bold').setBackground('#0f2147').setFontColor('#ffffff'); sh.setFrozenRows(1); }
  });
  var s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1'); if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  return SS_ = ss;
}
function photoFolder_() { return folder_('Foto', folder_('SIGAP-GM')); }
function sheet_(n) { return ss_().getSheetByName(n); }
function readRows_(n) { var sh = sheet_(n); var last = sh.getLastRow(); if (last < 2) return []; return sh.getRange(2, 1, last - 1, HEAD[n].length).getValues(); }
function readJson_(n, since, juga) {
  var jc = HEAD[n].length - 1; return readRows_(n).filter(function (r) { return !since || Number(r[1]) > since || (juga && juga[r[0]]); }).map(function (r) { try { return JSON.parse(r[jc]); } catch (e) { return null; } }).filter(Boolean);
}
/* ---------- akun petugas: masuk ke server tanpa kode sambungan ----------
   Perangkat cukup tahu alamat /exec. Setiap permintaan membawa nama pengguna + sidik kata sandi (SHA-256, sama dengan
   yang disimpan aplikasi). Akun dicocokkan dengan lembar USERS; akun bawaan aplikasi dikenali dari daftar di bawah. */
var LV_ = { yantek: 1, harmet: 1, pengawas: 2, admin: 3, owner: 4 };
var BAWAAN_ = (function () {
  var o = {}, U = [['medantimur', 'MEDAN TIMUR'], ['belawan', 'BELAWAN'], ['helvetia', 'HELVETIA'], ['labuhan', 'LABUHAN'], ['denai', 'DENAI']];
  function t(x) { return x.toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
  U.forEach(function (u) { o['yantek' + u[0]] = ['yantek' + u[0] + '@123', 'yantek', u[1], 'Yantek ' + t(u[1])]; o['harmet' + u[0]] = ['harmet' + u[0] + '@123', 'harmet', u[1], 'Harmet ' + t(u[1])]; });
  o.plnmedantimur = ['plntimur@123', 'pengawas', 'MEDAN TIMUR', 'Pengawas Medan Timur']; o.plnbelawan = ['plnbelawan@123', 'pengawas', 'BELAWAN', 'Pengawas Belawan'];
  o.plnhelvetia = ['plnhelvetia@123', 'pengawas', 'HELVETIA', 'Pengawas Helvetia']; o.plnlabuhan = ['plnlabuhan@123', 'pengawas', 'LABUHAN', 'Pengawas Labuhan'];
  o.plndenai = ['plndenai@123', 'pengawas', 'DENAI', 'Pengawas Denai']; o.petugasmedantimur = ['plntimur@123', 'pengawas', 'MEDAN TIMUR', 'Petugas Survey Medan Timur'];
  return o;
})();
function sha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function akunMap_() {
  var c = CacheService.getScriptCache(), k = 'AKUN_' + (PropertiesService.getScriptProperties().getProperty('UREV') || 0), m = null;
  try { m = JSON.parse(c.get(k) || 'null'); } catch (e) { }
  if (!m) { m = {}; readJson_('USERS').forEach(function (u) { if (u && u.username) m[String(u.username).toLowerCase()] = u; }); try { c.put(k, JSON.stringify(m), 21600); } catch (e) { } }
  return m;
}
function pemanggil_(req, kunci) {
  if (req.key && req.key === kunci) return { kunci: true, role: req.role || 'owner', ulp: req.ulp || '', username: req.user || '', akun: null };
  var un = String(req.user || '').toLowerCase(), auth = String(req.auth || '');
  if (!un || !/^[0-9a-f]{64}$/.test(auth)) throw new Error(req.key ? 'Kunci sinkron salah' : 'Masuk dengan akun petugas untuk tersambung ke server');
  var a = akunMap_()[un];
  if (!a && BAWAAN_[un] && auth === sha_('sigapgm:' + un + ':' + BAWAAN_[un][0])) { var b = BAWAAN_[un]; a = { username: un, nama: b[3], role: b[1], ulp: b[2], active: true, hash: auth, updatedAt: 0, by: 'system', bawaan: true }; }
  if (!a) throw new Error('Akun "' + un + '" belum terdaftar di server. Minta Pengawas membuat akun Anda (menu Akun), lalu masuk lagi.');
  if (a.active === false) throw new Error('Akun dinonaktifkan. Hubungi Pengawas.');
  if (a.hash !== auth) throw new Error('Kata sandi akun berbeda dengan di server. Masuk dengan kata sandi terbaru.');
  return { kunci: false, role: a.role, ulp: a.ulp, username: un, akun: a };
}
/** Data akun yang dikirim ke perangkat: sidik kata sandi hanya untuk akun sendiri (dan semua akun bagi pemegang kunci). */
function tanpaSandi_(u, milikSendiri) { if (!u) return u; var o = Object.assign({}, u); if (!milikSendiri) delete o.hash; return o; }
function akunUntuk_(siapa) {
  var L = readJson_('USERS'); if (siapa.kunci) return L;
  return L.map(function (u) { return tanpaSandi_(u, String(u.username).toLowerCase() === siapa.username); });
}
/** Petugas hanya boleh mengubah akunnya sendiri (ganti kata sandi); Pengawas mengelola akun sampai tingkat Pengawas; Admin/Owner semua. */
function saringAkun_(list, siapa) {
  if (!list || !list.length || siapa.kunci) return list || [];
  var m = akunMap_(), lv = LV_[siapa.role] || 0;
  return list.filter(function (u) {
    var un = String(u.username || '').toLowerCase(), lama = m[un];
    if (lv >= 3) return siapa.role === 'owner' || (LV_[u.role] || 9) <= 3;
    if (lv === 2) return (LV_[u.role] || 9) <= 2 && (!lama || (LV_[lama.role] || 9) <= 2);
    if (un !== siapa.username) return false;
    if (lama) { u.role = lama.role; u.ulp = lama.ulp; u.active = lama.active; } else { u.role = siapa.role; u.ulp = siapa.ulp; }
    return true;
  });
}
/* ---------- penanda perubahan & perangkat aktif (dipantau aplikasi, tanpa membuka spreadsheet) ---------- */
function rev_() { return Number(PropertiesService.getScriptProperties().getProperty('REV') || 0); }
function naikRev_() { PropertiesService.getScriptProperties().setProperty('REV', String(Date.now())); }
function hadir_(req) {
  var c = CacheService.getScriptCache(), h = {}, t = Date.now(); try { h = JSON.parse(c.get('HADIR') || '{}'); } catch (e) { }
  Object.keys(h).forEach(function (k) { if (t - h[k].at > 216e5) delete h[k]; });
  if (req.device && req.user) h[String(req.device).slice(0, 20)] = { u: String(req.user).slice(0, 40), r: String(req.role || '').slice(0, 12), ulp: String(req.ulp || '').slice(0, 20), v: String(req.v || '').slice(0, 10), antre: Number(req.antre || 0), at: t };
  try { c.put('HADIR', JSON.stringify(h), 21600); } catch (e) { }
  return Object.keys(h).map(function (k) { return h[k]; });
}
/* ---------- database pelanggan (paket per ULP, dipotong-potong, tersimpan di Drive pribadi pemasang) ---------- */
var DB_SLUG = ['medan-timur', 'belawan', 'helvetia', 'labuhan', 'denai', 'uji'];
function dbBaca_(k) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(k) || '{}'); } catch (e) { return {}; } }
function dbTulis_(k, v) { PropertiesService.getScriptProperties().setProperty(k, JSON.stringify(v)); }
function dbRev_() { return Number(PropertiesService.getScriptProperties().getProperty('DBREV') || 0); }
function dbInfo_() { var d = dbBaca_('DB'), o = {}; Object.keys(d).forEach(function (k) { var x = d[k]; o[k] = { ver: x.ver, n: x.n, bytes: x.bytes, tanggal: x.tanggal, np: x.parts.length, at: x.at }; }); return o; }
function dbBuang_(ids) { (ids || []).forEach(function (id) { if (id) try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { } }); }
function dbCek_(req) { if (DB_SLUG.indexOf(req.slug) < 0) throw new Error('ULP tidak dikenal'); if (req.role && (LV_[req.role] || 0) < 2) throw new Error('Hanya Pengawas yang dapat mengirim database'); }
function dbPut_(req) {
  dbCek_(req); var k = 'DBU_' + req.slug, u = dbBaca_(k), i = Number(req.i);
  if (u.ver !== req.ver) { dbBuang_(u.parts); u = { ver: String(req.ver).slice(0, 40), parts: [] }; }
  if (!(i >= 0 && i < 40)) throw new Error('Potongan tidak valid');
  var f = folder_('Database Pelanggan', folder_('SIGAP-GM')).createFile(Utilities.newBlob(Utilities.base64Decode(req.data), 'application/octet-stream', req.slug + '.' + u.ver + '.' + i + '.bin'));
  dbBuang_([u.parts[i]]); u.parts[i] = f.getId(); dbTulis_(k, u); return { ok: true, i: i };
}
function dbSet_(req) {
  dbCek_(req); var k = 'DBU_' + req.slug, u = dbBaca_(k), np = Number(req.np), t = Date.now();
  if (u.ver !== req.ver || !np || u.parts.length !== np || u.parts.some(function (x) { return !x; })) throw new Error('Potongan database belum lengkap');
  var d = dbBaca_('DB'), lama = d[req.slug]; d[req.slug] = { ver: u.ver, n: Number(req.n), bytes: Number(req.bytes), tanggal: String(req.tanggal || '').slice(0, 10), parts: u.parts, at: t };
  dbTulis_('DB', d); PropertiesService.getScriptProperties().deleteProperty(k); PropertiesService.getScriptProperties().setProperty('DBREV', String(t)); if (lama) dbBuang_(lama.parts); // versi lama masih bisa dipulihkan dari Sampah Drive 30 hari
  return { ok: true, db: dbInfo_(), dbRev: t };
}
function dbPart_(req) {
  var x = dbBaca_('DB')[req.slug]; if (!x || x.ver !== req.ver || !x.parts[Number(req.i)]) throw new Error('Database sudah diperbarui, ulangi unduhan');
  return { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(x.parts[Number(req.i)]).getBlob().getBytes()) };
}
/** Gabung dua versi tiket per kolom: perubahan terbaru tiap kolom menang, riwayat disatukan. Sama dengan gabungTiket di docs/core.js. */
function gabung_(a, b) {
  var n = (b.updatedAt || 0) >= (a.updatedAt || 0) ? b : a, o = n === b ? a : b, tn = n._t || {}, to = o._t || {}, r = Object.assign({}, o, n), t = Object.assign({}, to, tn), h = {};
  Object.keys(to).forEach(function (k) { if (to[k] > (tn[k] || 0)) { if (k in o) r[k] = o[k]; else delete r[k]; t[k] = to[k]; } });
  (o.history || []).concat(n.history || []).forEach(function (x) { h[x.at + '|' + x.by + '|' + x.act] = x; });
  r.history = Object.keys(h).map(function (k) { return h[k]; }).sort(function (x, y) { return x.at - y.at; }); r._t = t; return r;
}
function upsert_(n, items, keyFn, rowFn, gabung) {
  if (!items || !items.length) return 0;
  var sh = sheet_(n); var rows = readRows_(n); var idx = {}; rows.forEach(function (r, i) { idx[String(r[0])] = i; });
  var now = Date.now(), changed = 0, appends = [];
  items.forEach(function (it) {
    var k = String(keyFn(it)); var i = idx[k];
    if (i === -1) return; // ganda dalam satu kiriman
    if (i !== undefined && gabung && it._t) { var lama = null; try { lama = JSON.parse(rows[i][HEAD[n].length - 1]); } catch (e) { } if (lama) { it = gabung(lama, it); if (JSON.stringify(it) === JSON.stringify(lama)) return; } }
    else if (i !== undefined && Number(rows[i][2] || 0) > Number(it.updatedAt || it.at || 0)) return; // versi server lebih baru
    var row = [k, now, Number(it.updatedAt || it.at || now)].concat(rowFn(it)).concat([JSON.stringify(it)]).map(aman_);
    if (i !== undefined) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); rows[i] = row; }
    else { appends.push(row); idx[k] = -1; }
    changed++;
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, appends[0].length).setValues(appends);
  if (changed) naikRev_();
  return changed;
}
/** Teks yang diawali = + - @ bisa dijalankan sebagai rumus; paksa menjadi teks biasa. */
function aman_(v) { return typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function d_(t) { return t ? Utilities.formatDate(new Date(Number(t)), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm') : ''; }
function sync_(req) {
  var since = Number(req.since || 0), kirim = {}, ada = false; (req.entries || []).forEach(function (e) { kirim[e.id] = 1; });
  ['entries', 'users', 'manual', 'coords'].forEach(function (k) { if (req[k] && req[k].length) ada = true; });
  var dasar = { ok: true, tim: hadir_(req), dbRev: dbRev_(), db: dbInfo_() };
  if (!ada && since && rev_() && rev_() < since) return Object.assign(dasar, { rev: rev_(), serverTime: Date.now() - 1, entries: [], users: [], manual: [], coords: [] }); // tidak ada yang berubah
  upsert_('TIKET', req.entries, function (e) { return e.id; }, function (e) {
    return [e.noTiket, e.ulp, d_(e.createdAt), e.createdByName || e.createdBy, "'" + e.idpel, "'" + (e.nokwh || ''), e.nama, [e.alamat, e.kel && 'KEL. ' + e.kel, e.kec && 'KEC. ' + e.kec, e.kab].filter(Boolean).join(', '), (e.tarif || '') + '/' + (e.daya || '') + (e.layanan ? ' ' + e.layanan : ''), e.hp ? "'" + e.hp : '', e.noGangguan || '', e.statusKunjungan, e.jenis, e.catatan || '', e.lat, e.lon, e.acc,
      'https://www.google.com/maps/search/?api=1&query=' + e.lat + ',' + e.lon, e.assignedName || '', e.status, d_(e.selesaiAt), e.h_catatan || '', e.deleted ? 'YA' : '', e.sim ? 'YA' : ''];
  }, gabung_);
  upsert_('USERS', req.users, function (u) { return u.username; }, function (u) { return [u.username, u.nama, u.role, u.ulp, u.active ? 'YA' : 'TIDAK']; });
  if (req.users && req.users.length) { var pp = PropertiesService.getScriptProperties(); pp.setProperty('UREV', String(Math.max(Date.now(), Number(pp.getProperty('UREV') || 0) + 1))); } // selalu naik: cache akun lama tidak terpakai lagi
  upsert_('MANUAL', (req.manual || []).map(function (m) { m.updatedAt = m.updatedAt || m.at; return m; }), function (m) { return m.idpel; }, function (m) { return ["'" + m.idpel, "'" + (m.nokwh || ''), m.nama, m.alamat, m.ulp]; });
  upsert_('KOORDINAT', (req.coords || []).map(function (c) { c.updatedAt = c.updatedAt || c.at; return c; }), function (c) { return c.idpel; }, function (c) { return ["'" + c.idpel, c.lat, c.lon, c.acc, c.by]; });
  // tiket yang baru dikirim selalu dikembalikan, jadi perangkat memegang hasil gabungan yang sama dengan server
  return Object.assign(dasar, { rev: rev_(), serverTime: Date.now() - 1, entries: readJson_('TIKET', since, kirim), users: readJson_('USERS'), manual: readJson_('MANUAL', since), coords: readJson_('KOORDINAT', since) });
}
function savePhotos_(list) {
  var sh = sheet_('FOTO'); var have = {}; readRows_('FOTO').forEach(function (r) { have[String(r[0])] = String(r[3]); });
  var folder = photoFolder_(); var map = {}; var rows = [];
  list.forEach(function (p) {
    if (have[p.id]) { map[p.id] = have[p.id]; return; }
    var b64 = String(p.data).split(',')[1]; var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', p.kind + '_' + p.entryId + '_' + p.id + '.jpg');
    var f = folder.createFile(blob); map[p.id] = f.getId();
    rows.push([p.id, p.entryId, p.kind, f.getId(), f.getUrl(), d_(Date.now())]);
  });
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  if (rows.length) naikRev_();
  return { ok: true, map: map };
}
function getPhoto_(id) {
  var r = readRows_('FOTO').filter(function (x) { return String(x[0]) === String(id); })[0];
  if (!r) return { ok: true, data: null };
  var f = DriveApp.getFileById(String(r[3]));
  return { ok: true, data: 'data:image/jpeg;base64,' + Utilities.base64Encode(f.getBlob().getBytes()), entryId: r[1], kind: r[2], driveId: r[3] };
}
/** Jalankan sekali dari editor: membuat Spreadsheet, folder Drive, dan kunci sinkron acak. */
function setup() {
  ss_(); photoFolder_(); if (!PropertiesService.getScriptProperties().getProperty('SYNC_KEY')) gantiKunci(); else tulisKode_();
  var p = PropertiesService.getScriptProperties(), url = p.getProperty('URL');
  Logger.log('Setup selesai. Database "SIGAP-GM Database" dan folder SIGAP-GM siap di Google Drive: ' + ss_().getUrl());
  Logger.log(url ? 'Alamat server (aman dibagikan ke petugas): ' + url : 'LANGKAH BERIKUTNYA: Terapkan → Penerapan baru → Aplikasi web (Jalankan sebagai: Saya · Akses: Siapa saja), lalu buka alamat /exec sekali di browser. Setelah itu jalankan "setup" lagi untuk melihat alamatnya di sini.');
}
function gantiKunci() {
  PropertiesService.getScriptProperties().setProperty('SYNC_KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40));
  tulisKode_();
}
function tulisKode_() {
  var p = PropertiesService.getScriptProperties(), url = p.getProperty('URL'); if (!url) return;
  var kode = 'SIGAP1.' + Utilities.base64EncodeWebSafe(JSON.stringify({ u: url, k: p.getProperty('SYNC_KEY') })).replace(/=+$/, '');
  var isi = 'KODE SAMBUNGAN SIGAP-GM (RAHASIA)\n\n1. BROWSER HP/LAPTOP: buka tautan ini, server langsung tersambung.\n' + APP_URL + '#sync=' + kode + '\n\n2. APK ANDROID: salin kode ini, tempel di Lainnya > Pengaturan & Sinkron > Kode pengaturan, tekan Terapkan.\n' + kode + '\n\n3. MANUAL (alamat#kunci)\n' + url + '#' + p.getProperty('SYNC_KEY') + '\n\nPemegang kode ini bisa membaca data pelanggan. Berikan hanya kepada petugas.\n';
  tombol_(APP_URL + '#sync=' + kode);
  var id = p.getProperty('KODE_ID');
  var f = null; if (id) try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; } // berkas terhapus = buat baru, bukan error
  if (f) f.setContent(isi); else p.setProperty('KODE_ID', folder_('SIGAP-GM').createFile('KODE SAMBUNGAN (RAHASIA).txt', isi, 'text/plain').getId());
}
/** Tombol sekali klik di lembar MULAI (spreadsheet ini pribadi milik pemasang). */
function tombol_(link) {
  var ss = ss_(), m = ss.getSheetByName('MULAI') || ss.insertSheet('MULAI', 0);
  m.getRange(1, 1, 3, 1).setValues([['Klik sel kuning di bawah, lalu klik tautan yang muncul.'], [''], ['Rahasia: tautan ini memuat kunci server. Jangan bagikan spreadsheet ini.']]);
  var t = SpreadsheetApp.newRichTextValue().setText('SAMBUNGKAN SIGAP-GM DI BROWSER INI').setLinkUrl(link).build(); // tanpa rumus: aman di semua bahasa Sheets
  m.getRange(2, 1).setRichTextValue(t).setFontSize(18).setFontWeight('bold').setBackground('#fff59d');
  m.setColumnWidth(1, 620); m.setRowHeight(2, 70);
}
/** Uji mandiri memakai Sheets & Drive asli. Data uji dihapus lagi. Kunci tidak ditampilkan. */
function ujiServer() {
  var key = PropertiesService.getScriptProperties().getProperty('SYNC_KEY'), id = 'uji-' + Date.now(), t = Date.now(), gagal = 0;
  function kirim(b) { return JSON.parse(doPost({ postData: { contents: JSON.stringify(b) } }).getContent()); }
  function cek(n, c) { if (!c) gagal++; Logger.log((c ? 'LULUS ' : 'GAGAL ') + n); }
  try {
    cek('kunci salah ditolak', !kirim({ action: 'ping', key: 'salah' }).ok);
    cek('ping', kirim({ action: 'ping', key: key }).ok);
    var r = kirim({ action: 'sync', key: key, since: t - 1, entries: [{ id: id, noTiket: 'UJI', createdAt: t, updatedAt: t, idpel: '990100000001', nama: '=1+1', status: 'Menunggu Verifikasi', sim: true }] });
    var e = (r.entries || []).filter(function (x) { return x.id === id; })[0]; cek('tiket tersimpan dan terbaca', e && e.nama === '=1+1');
    var f = kirim({ action: 'photos', key: key, photos: [{ id: id, entryId: id, kind: 'before', data: 'data:image/jpeg;base64,/9j/2Q==' }] }); cek('foto tersimpan', f.ok && f.map[id]);
    cek('foto terbaca', String(kirim({ action: 'photo', key: key, id: id }).data).slice(-8) === '/9j/2Q==');
    kirim({ action: 'sync', key: key, since: t, entries: [{ id: id, updatedAt: t + 5, _t: { h_catatan: t + 5 }, h_catatan: 'harmet', history: [] }] });
    r = kirim({ action: 'sync', key: key, since: t, entries: [{ id: id, updatedAt: t + 4, _t: { assignedTo: t + 4 }, assignedTo: 'pengawas', history: [] }] });
    e = r.entries.filter(function (x) { return x.id === id; })[0]; cek('perubahan dua peran tergabung', e && e.h_catatan === 'harmet' && e.assignedTo === 'pengawas' && e.noTiket === 'UJI');
    cek('pantauan versi', kirim({ action: 'cek', key: key }).rev >= t);
    kirim({ action: 'dbPut', key: key, slug: 'uji', ver: id, i: 0, data: 'AAEC' }); cek('database terdaftar', kirim({ action: 'dbSet', key: key, slug: 'uji', ver: id, np: 1, n: 1, bytes: 3 }).ok);
    cek('database terunduh', kirim({ action: 'dbPart', key: key, slug: 'uji', ver: id, i: 0 }).data === 'AAEC');
  } finally {
    withLock_(function () { var d = dbBaca_('DB'); if (d.uji) { dbBuang_(d.uji.parts); delete d.uji; dbTulis_('DB', d); } });
    ['TIKET', 'FOTO'].forEach(function (n) { var rows = readRows_(n); for (var i = rows.length - 1; i >= 0; i--) if (rows[i][0] === id) { if (n === 'FOTO') DriveApp.getFileById(rows[i][3]).setTrashed(true); sheet_(n).deleteRow(i + 2); } });
  }
  Logger.log(gagal ? 'HASIL: ADA MASALAH (' + gagal + ')' : 'HASIL: SEMUA LULUS');
}
