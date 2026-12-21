/**
 * SIGAP-GM — server sinkron v2.3 (Google Apps Script → Google Drive + Google Sheets)
 * Lisensi MIT. Dipasang SEKALI di akun Google pengelola (mis. akun Google Drive instansi).
 * Semua data petugas (entri gangguan, foto, pelanggan manual/koreksi, koordinat, akun)
 * tersimpan di Google Drive akun pemasang, di folder "SIGAP-GM Database".
 * Petugas TIDAK perlu login Google — aplikasi cukup tahu URL /exec + kunci sinkron.
 *
 * CARA PASANG (±5 menit, cukup sekali):
 *  1. Buka https://script.google.com dengan akun Google tujuan penyimpanan → "Proyek baru".
 *  2. Hapus isi Code.gs bawaan, tempel SELURUH file ini → Simpan (ikon disket). Beri nama "SIGAP-GM Server".
 *  3. Pilih fungsi `setup` di toolbar → Jalankan → "Tinjau izin" → pilih akun → Lanjutkan/Izinkan.
 *     (Bila muncul "Google belum memverifikasi aplikasi ini": Lanjutan → Buka SIGAP-GM Server.)
 *     Lihat "Log eksekusi": berisi tautan folder Drive, tautan Spreadsheet, dan KUNCI SINKRON.
 *  4. Terapkan → Penerapan baru → ikon gerigi → Aplikasi web.
 *       Jalankan sebagai : Saya (akun pemilik Drive)
 *       Yang memiliki akses: Siapa saja
 *     → Terapkan → salin "URL aplikasi web" (berakhiran /exec).
 *  5. Di aplikasi SIGAP-GM (akun Pengawas): Lainnya → Pengaturan & Sinkron → tempel URL + kunci
 *     → Simpan → Uji koneksi. Tekan "Bagikan ke perangkat lain" untuk menyebarkan pengaturan.
 *
 * Memperbarui kode: Terapkan → Kelola penerapan → ✏️ → Versi: Versi baru → Terapkan (URL tetap sama).
 * Mengganti kunci: jalankan fungsi `gantiKunci` lalu bagikan kunci baru ke semua perangkat.
 */
var APP_NAME = 'SIGAP-GM Database';
var VERSION = '2.3.0';
var TABLES = ['entries', 'users', 'manual', 'coords', 'photos'];
var LAPORAN_HEAD = ['No. Tiket', 'Tanggal Entri', 'ULP', 'IDPEL', 'No. Meter', 'Nama', 'Alamat', 'Tarif/Daya', 'Merek/Tahun',
  'Jenis Gangguan', 'Catatan Yantek', 'Status Kunjungan', 'No. HP', 'Status', 'Yantek', 'Harmet', 'Selesai', 'Tindakan Harmet',
  'Lokasi (Maps)', 'Foto Before', 'Foto BA', 'Foto After', 'Foto BA Pemeliharaan', 'Diperbarui', 'Terhapus'];

/* ---------- pemasangan ---------- */
function setup() {
  var r = init_();
  Logger.log('================ SIGAP-GM SERVER SIAP ================');
  Logger.log('Pemilik Drive   : ' + Session.getEffectiveUser().getEmail());
  Logger.log('Folder Drive    : ' + r.folderUrl);
  Logger.log('Spreadsheet     : ' + r.ssUrl);
  Logger.log('KUNCI SINKRON   : ' + r.key);
  Logger.log('Langkah berikut : Terapkan → Penerapan baru → Aplikasi web (Jalankan sebagai: Saya · Akses: Siapa saja)');
  return r;
}

function gantiKunci() {
  var k = newKey_(); PropertiesService.getScriptProperties().setProperty('SYNC_KEY', k);
  Logger.log('KUNCI SINKRON BARU: ' + k + '  — perbarui di semua perangkat (Pengaturan & Sinkron).');
  return k;
}

function newKey_() { return 'SGM-' + Utilities.getUuid().replace(/-/g, '').slice(0, 16).toUpperCase(); }
function props_() { return PropertiesService.getScriptProperties(); }
function key_() { return props_().getProperty('SYNC_KEY') || ''; }

function init_() {
  var p = props_();
  if (!p.getProperty('SYNC_KEY')) p.setProperty('SYNC_KEY', newKey_());
  var root = p.getProperty('ROOT') && tryFolder_(p.getProperty('ROOT'));
  if (!root) { root = DriveApp.createFolder(APP_NAME); p.setProperty('ROOT', root.getId()); }
  var ss = p.getProperty('SS') && trySS_(p.getProperty('SS'));
  if (!ss) {
    ss = SpreadsheetApp.create(APP_NAME);
    try { DriveApp.getFileById(ss.getId()).moveTo(root); } catch (x) { }
    p.setProperty('SS', ss.getId());
  }
  ensureSheets_(ss);
  var foto = p.getProperty('FOTO') && tryFolder_(p.getProperty('FOTO'));
  if (!foto) { foto = root.createFolder('Foto'); p.setProperty('FOTO', foto.getId()); }
  p.setProperty('READY', VERSION);
  return { key: p.getProperty('SYNC_KEY'), folderUrl: root.getUrl(), ssUrl: ss.getUrl() };
}

function ensureSheets_(ss) {
  var first = ss.getSheets()[0];
  if (!ss.getSheetByName('Laporan')) {
    var lap = first.getName() === 'Sheet1' || first.getName() === 'Lembar1' ? first.setName('Laporan') : ss.insertSheet('Laporan', 0);
    lap.appendRow(LAPORAN_HEAD); lap.setFrozenRows(1);
    lap.getRange(1, 1, 1, LAPORAN_HEAD.length).setFontWeight('bold').setBackground('#0b3b8c').setFontColor('#ffffff');
  }
  TABLES.forEach(function (n) {
    if (!ss.getSheetByName(n)) {
      var sh = ss.insertSheet(n); sh.appendRow(['key', 'updatedAt', 'json', 'info']); sh.setFrozenRows(1);
      try { sh.hideSheet(); } catch (x) { }
    }
  });
}

function tryFolder_(id) { try { var f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (x) { return null; } }
function trySS_(id) { try { if (DriveApp.getFileById(id).isTrashed()) return null; return SpreadsheetApp.openById(id); } catch (x) { return null; } }
function ss_() { return SpreadsheetApp.openById(props_().getProperty('SS')); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- HTTP ---------- */
function doGet() {
  return out_({ ok: true, name: APP_NAME, version: VERSION, ready: !!props_().getProperty('READY'), info: 'Server sinkron SIGAP-GM aktif. Aplikasi mengirim data lewat POST.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!props_().getProperty('READY')) init_();
    if (!b.key || b.key !== key_()) return out_({ ok: false, error: 'Kunci sinkron salah' });
    if (!lock.tryLock(28000)) return out_({ ok: false, error: 'Server sibuk, coba lagi' });
    var now = Date.now();
    switch (b.action) {
      case 'ping': return out_({ ok: true, name: APP_NAME, version: VERSION, owner: Session.getEffectiveUser().getEmail(), serverTime: now, folder: tryFolder_(props_().getProperty('ROOT')).getUrl(), stats: stats_() });
      case 'users': return out_({ ok: true, users: readAll_('users', 0) });
      case 'photos': return out_({ ok: true, map: savePhotos_(b.photos || []) });
      case 'photo': return out_(getPhoto_(b.id));
      case 'sync':
        var ents = b.entries || [];
        upsert_('entries', ents, 'id', function (x) { return [x.noTiket, x.status, x.idpel, x.nama].join(' | '); });
        upsert_('users', b.users || [], 'username', function (x) { return x.role + ' | ' + x.ulp; });
        upsert_('manual', b.manual || [], 'idpel', function (x) { return x.nama; });
        upsert_('coords', b.coords || [], 'idpel', function (x) { return x.lat + ',' + x.lon; }, 'at');
        if (ents.length) laporan_(ents);
        var since = +b.since || 0;
        return out_({ ok: true, serverTime: now, entries: readAll_('entries', since), users: readAll_('users', since), manual: readAll_('manual', since), coords: readAll_('coords', since) });
      default: return out_({ ok: false, error: 'Aksi tidak dikenal' });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  } finally { try { lock.releaseLock(); } catch (x) { } }
}

/* ---------- tabel data (JSON per baris) ---------- */
function upsert_(name, items, keyField, info, tsField) {
  if (!items.length) return;
  tsField = tsField || 'updatedAt';
  var sh = ss_().getSheetByName(name); var data = sh.getDataRange().getValues(); var idx = {};
  for (var i = 1; i < data.length; i++) idx[String(data[i][0])] = i + 1;
  var srv = Date.now(); var add = [];
  items.forEach(function (x) {
    if (!x || x[keyField] == null || x[keyField] === '') return;
    var k = String(x[keyField]); var ts = +x[tsField] || srv; x._srv = srv;
    var row = ["'" + k, ts, JSON.stringify(x), String(info(x)).slice(0, 300)];
    if (idx[k]) { if (ts >= +data[idx[k] - 1][1]) { sh.getRange(idx[k], 1, 1, 4).setValues([row]); data[idx[k] - 1] = row; } }
    else if (idx['+' + k] != null) { add[idx['+' + k]] = row; }
    else { idx['+' + k] = add.length; add.push(row); }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 4).setValues(add);
}

function readAll_(name, since) {
  var data = ss_().getSheetByName(name).getDataRange().getValues(); var out = [];
  for (var i = 1; i < data.length; i++) { try { var o = JSON.parse(data[i][2]); if (!since || (o._srv || 0) > since) out.push(o); } catch (x) { } }
  return out;
}

function stats_() {
  var ss = ss_(); var s = {};
  TABLES.forEach(function (n) { s[n] = Math.max(0, ss.getSheetByName(n).getLastRow() - 1); });
  return s;
}

/* ---------- lembar "Laporan" yang mudah dibaca manusia ---------- */
function laporan_(ents) {
  var sh = ss_().getSheetByName('Laporan'); var data = sh.getDataRange().getValues(); var idx = {};
  for (var i = 1; i < data.length; i++) idx[String(data[i][0])] = i + 1;
  var links = photoLinks_(); var add = [];
  ents.forEach(function (e) {
    if (!e || !e.noTiket) return;
    var ft = function (id) { return id && links[id] ? links[id] : (id ? 'menunggu unggah' : ''); };
    var row = [e.noTiket, d_(e.createdAt), e.ulp || '', "'" + (e.idpel || ''), "'" + (e.nokwh || ''), e.nama || '', e.alamat || '',
      (e.tarif || '') + '/' + (e.daya || ''), ((e.merek || '') + ' ' + (e.tahun || '')).trim(), e.jenis || '', e.catatan || '', e.statusKunjungan || '', "'" + (e.hp || ''),
      e.status || '', e.createdByName || e.createdBy || '', e.assignedName || '', d_(e.selesaiAt), e.h_catatan || '',
      e.lat ? 'https://www.google.com/maps?q=' + e.lat + ',' + e.lon : '', ft(e.fotoBefore), ft(e.fotoBA), ft(e.fotoAfter), ft(e.fotoBAH), d_(e.updatedAt), e.deleted ? 'YA' : ''];
    if (idx[e.noTiket]) sh.getRange(idx[e.noTiket], 1, 1, row.length).setValues([row]);
    else if (idx['+' + e.noTiket] != null) add[idx['+' + e.noTiket]] = row;
    else { idx['+' + e.noTiket] = add.length; add.push(row); }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, LAPORAN_HEAD.length).setValues(add);
}

function d_(t) { return t ? Utilities.formatDate(new Date(+t), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm') : ''; }

function photoLinks_() {
  var data = ss_().getSheetByName('photos').getDataRange().getValues(); var m = {};
  for (var i = 1; i < data.length; i++) { try { var o = JSON.parse(data[i][2]); m[o.id] = 'https://drive.google.com/file/d/' + o.driveId + '/view'; } catch (x) { } }
  return m;
}

/* ---------- foto → Google Drive: SIGAP-GM Database/Foto/<tahun-bulan>/ ---------- */
function subFolder_(parent, name) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }

function savePhotos_(photos) {
  var sh = ss_().getSheetByName('photos'); var data = sh.getDataRange().getValues(); var have = {}; var map = {};
  for (var i = 1; i < data.length; i++) { try { have[String(data[i][0])] = JSON.parse(data[i][2]).driveId; } catch (x) { } }
  var month = subFolder_(tryFolder_(props_().getProperty('FOTO')), Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM'));
  photos.forEach(function (p) {
    if (!p || !p.id) return;
    if (have[p.id]) { map[p.id] = have[p.id]; return; }           // unggah ulang → tidak dobel
    var m = String(p.data || '').match(/^data:(image\/[\w+.-]+);base64,(.*)$/); if (!m) return;
    var f = month.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], (p.entryId || 'x') + '_' + (p.kind || 'foto') + '_' + p.id + '.jpg'));
    sh.appendRow(["'" + p.id, Date.now(), JSON.stringify({ id: p.id, entryId: p.entryId, kind: p.kind, driveId: f.getId() }), p.kind]);
    map[p.id] = have[p.id] = f.getId();
  });
  return map;
}

function getPhoto_(id) {
  var data = ss_().getSheetByName('photos').getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (String(data[i][0]) === String(id)) {
    var o = JSON.parse(data[i][2]); var blob = DriveApp.getFileById(o.driveId).getBlob();
    return { ok: true, id: id, entryId: o.entryId, kind: o.kind, driveId: o.driveId, data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
  }
  return { ok: false, error: 'Foto tidak ditemukan' };
}
