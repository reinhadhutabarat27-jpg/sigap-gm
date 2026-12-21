/**
 * SIGAP-GM — server sinkron opsional (Google Apps Script → Google Sheets + Google Drive)
 * Lisensi MIT. Dipasang di akun Google milik instansi/pengelola (BUKAN wajib).
 *
 * Cara pasang:
 *  1. https://script.google.com → Proyek baru → tempel file ini → Simpan.
 *  2. Ubah SYNC_KEY di bawah (harus sama dengan isian "Kunci sinkron" di aplikasi).
 *  3. Pilih fungsi `setup` → Jalankan → izinkan akses.
 *  4. Terapkan → Penerapan baru → Aplikasi web → Jalankan sebagai: Saya · Akses: Siapa saja → salin URL /exec.
 *  5. Di aplikasi: Lainnya → Pengaturan & Sinkron → tempel URL → Simpan → Uji koneksi.
 */
var SYNC_KEY = 'SIGAPGM-UP3MU-2026';
var APP_NAME = 'SIGAP-GM Database';

function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SS')) {
    var ss = SpreadsheetApp.create(APP_NAME);
    ['entries', 'users', 'manual', 'coords', 'photos'].forEach(function (n, i) {
      var sh = i === 0 ? ss.getSheets()[0].setName(n) : ss.insertSheet(n);
      sh.appendRow(['key', 'updatedAt', 'json', 'info']);
      sh.setFrozenRows(1);
    });
    p.setProperty('SS', ss.getId());
  }
  if (!p.getProperty('FOLDER')) {
    var root = DriveApp.createFolder('SIGAP-GM');
    p.setProperty('FOLDER', root.createFolder('Foto').getId());
  }
  Logger.log('Spreadsheet: https://docs.google.com/spreadsheets/d/' + p.getProperty('SS'));
}

function ss_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SS')); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ ok: true, name: APP_NAME, info: 'Gunakan POST dari aplikasi SIGAP-GM' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var b = JSON.parse(e.postData.contents || '{}');
    if (b.key !== SYNC_KEY) return out_({ ok: false, error: 'Kunci sinkron salah' });
    lock.waitLock(25000);
    var now = Date.now();
    switch (b.action) {
      case 'ping': return out_({ ok: true, name: APP_NAME, owner: Session.getEffectiveUser().getEmail(), serverTime: now });
      case 'users': return out_({ ok: true, users: readAll_('users', 0) });
      case 'photos': return out_({ ok: true, map: savePhotos_(b.photos || []) });
      case 'photo': return out_(getPhoto_(b.id));
      case 'sync':
        upsert_('entries', b.entries || [], 'id', function (x) { return [x.noTiket, x.status, x.idpel, x.nama].join(' | '); });
        upsert_('users', b.users || [], 'username', function (x) { return x.role + ' | ' + x.ulp; });
        upsert_('manual', b.manual || [], 'idpel', function (x) { return x.nama; });
        upsert_('coords', b.coords || [], 'idpel', function (x) { return x.lat + ',' + x.lon; }, 'at');
        var since = +b.since || 0;
        return out_({ ok: true, serverTime: now, entries: readAll_('entries', since), users: readAll_('users', since), manual: readAll_('manual', since), coords: readAll_('coords', since) });
      default: return out_({ ok: false, error: 'Aksi tidak dikenal' });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  } finally { try { lock.releaseLock(); } catch (x) { } }
}

function upsert_(name, items, keyField, info, tsField) {
  if (!items.length) return;
  tsField = tsField || 'updatedAt';
  var sh = ss_().getSheetByName(name); var data = sh.getDataRange().getValues(); var idx = {};
  for (var i = 1; i < data.length; i++) idx[data[i][0]] = i + 1;
  items.forEach(function (x) {
    var k = String(x[keyField]); var ts = +x[tsField] || Date.now(); x._srv = Date.now();
    var row = [k, ts, JSON.stringify(x), info(x)];
    if (idx[k]) { if (ts >= +sh.getRange(idx[k], 2).getValue()) sh.getRange(idx[k], 1, 1, 4).setValues([row]); }
    else { sh.appendRow(row); idx[k] = sh.getLastRow(); }
  });
}

function readAll_(name, since) {
  var data = ss_().getSheetByName(name).getDataRange().getValues(); var out = [];
  for (var i = 1; i < data.length; i++) { try { var o = JSON.parse(data[i][2]); if (!since || (o._srv || 0) > since) out.push(o); } catch (x) { } }
  return out;
}

function savePhotos_(photos) {
  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER'));
  var sh = ss_().getSheetByName('photos'); var map = {};
  photos.forEach(function (p) {
    var m = String(p.data).match(/^data:(image\/\w+);base64,(.*)$/); if (!m) return;
    var f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], p.entryId + '_' + p.kind + '_' + p.id + '.jpg'));
    sh.appendRow([p.id, Date.now(), JSON.stringify({ id: p.id, entryId: p.entryId, kind: p.kind, driveId: f.getId() }), p.kind]);
    map[p.id] = f.getId();
  });
  return map;
}

function getPhoto_(id) {
  var data = ss_().getSheetByName('photos').getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (data[i][0] === id) {
    var o = JSON.parse(data[i][2]); var blob = DriveApp.getFileById(o.driveId).getBlob();
    return { ok: true, id: id, entryId: o.entryId, kind: o.kind, driveId: o.driveId, data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
  }
  return { ok: false, error: 'Foto tidak ditemukan' };
}
