/* SIGAP-GM core: utilitas, IndexedDB, database pelanggan, autentikasi, GPS, foto, sinkron */
'use strict';
const CFG = self.SIGAP_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pad = n => String(n).padStart(2, '0');
function fmtDT(ts) { if (!ts) return '—'; const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fmtD(ts) { const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }
function ymd(ts) { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function uid() { const a = new Uint8Array(10); (self.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256 | 0); return Date.now().toString(36) + Array.from(a, b => b.toString(36).padStart(2, '0')).join('').slice(0, 12); }
function rnd4() { const s = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; let o = ''; for (let i = 0; i < 4; i++) o += s[Math.random() * s.length | 0]; return o; }
const nf = new Intl.NumberFormat('id-ID');
function fmtN(n) { return nf.format(n || 0); }
function km(m) { if (m == null || !isFinite(m)) return ''; return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1).replace('.', ',')} km`; }
function haversine(a, b, c, d) { const R = 6371000, t = x => x * Math.PI / 180; const dLat = t(c - a), dLon = t(d - b); const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }

/* ---------- SHA-256 (fallback murni JS untuk konteks non-aman) ---------- */
function sha256js(ascii) {
  function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
  const mp = Math.pow, mw = mp(2, 32); let i, j, res = '';
  const words = [], abl = ascii.length * 8; let hash = [], k = [], pc = 0; const ic = {};
  for (let c = 2; pc < 64; c++) { if (!ic[c]) { for (i = 0; i < 313; i += c) ic[i] = c; hash[pc] = (mp(c, .5) * mw) | 0; k[pc++] = (mp(c, 1 / 3) * mw) | 0; } }
  hash = hash.slice(0, 8);
  ascii += '\x80'; while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
  words[words.length] = ((abl / mw) | 0); words[words.length] = (abl);
  for (j = 0; j < words.length;) {
    const w = words.slice(j, j += 16), oh = hash; hash = hash.slice(0, 8);
    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
      const t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + oh[i]) | 0;
  }
  for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { const b = (hash[i] >> (j * 8)) & 255; res += ((b < 16) ? 0 : '') + b.toString(16); }
  return res;
}
async function sha256(str) {
  const utf8 = unescape(encodeURIComponent(str));
  try { if (self.crypto && crypto.subtle) { const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join(''); } } catch (e) { }
  return sha256js(utf8);
}
const passHash = (u, p) => sha256('sigapgm:' + u.toLowerCase() + ':' + p);

/* ---------- IndexedDB ---------- */
const IDB = {
  db: null, mem: null,
  open() {
    return new Promise(res => {
      let req;
      try { req = indexedDB.open('sigap-gm', 1); } catch (e) { this.mem = {}; return res(); }
      req.onupgradeneeded = () => {
        const d = req.result;
        for (const s of ['users', 'entries', 'photos', 'coords', 'manual', 'kv']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: s === 'users' ? 'username' : (s === 'coords' || s === 'manual') ? 'idpel' : s === 'kv' ? 'k' : 'id' });
      };
      req.onsuccess = () => { this.db = req.result; res(); };
      req.onerror = () => { this.mem = {}; res(); };
      req.onblocked = () => { this.mem = {}; res(); };
    });
  },
  _m(s) { return (this.mem[s] = this.mem[s] || new Map()); },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode); const os = t.objectStore(store); let out;
      const r = fn(os); if (r) r.onsuccess = () => out = r.result;
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  key(s, v) { return s === 'users' ? v.username : (s === 'coords' || s === 'manual') ? v.idpel : s === 'kv' ? v.k : v.id; },
  async get(s, k) { if (this.mem) return this._m(s).get(k); return this.tx(s, 'readonly', os => os.get(k)); },
  async all(s) { if (this.mem) return [...this._m(s).values()]; return (await this.tx(s, 'readonly', os => os.getAll())) || []; },
  async put(s, v) { if (this.mem) { this._m(s).set(this.key(s, v), v); return; } return this.tx(s, 'readwrite', os => os.put(v)); },
  async putMany(s, arr) { if (!arr.length) return; if (this.mem) { arr.forEach(v => this._m(s).set(this.key(s, v), v)); return; } return this.tx(s, 'readwrite', os => { arr.forEach(v => os.put(v)); }); },
  async del(s, k) { if (this.mem) { this._m(s).delete(k); return; } return this.tx(s, 'readwrite', os => os.delete(k)); },
  async clear(s) { if (this.mem) { this._m(s).clear(); return; } return this.tx(s, 'readwrite', os => os.clear()); },
  async kv(k, v) { if (v === undefined) { const r = await this.get('kv', k); return r ? r.v : undefined; } return this.put('kv', { k, v }); }
};
const LS = {
  get(k, d) { try { const v = localStorage.getItem('sigap_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sigap_' + k, JSON.stringify(v)); } catch (e) { } }
};

/* ---------- Referensi ---------- */
const ULPS = [
  { key: 'medantimur', name: 'MEDAN TIMUR', slug: 'medan-timur', code: 'MT', c: [3.6085, 98.6935] },
  { key: 'belawan', name: 'BELAWAN', slug: 'belawan', code: 'BLW', c: [3.7755, 98.6832] },
  { key: 'helvetia', name: 'HELVETIA', slug: 'helvetia', code: 'HLV', c: [3.6180, 98.6370] },
  { key: 'labuhan', name: 'LABUHAN', slug: 'labuhan', code: 'LBH', c: [3.7140, 98.6740] },
  { key: 'denai', name: 'DENAI', slug: 'denai', code: 'DNI', c: [3.5600, 98.7150] }
];
const ulpBy = n => ULPS.find(u => u.name === n || u.key === n || u.slug === n) || ULPS[0];
/* jenis kerusakan kWh meter per layanan; nama lama dipertahankan supaya riwayat & statistik tetap cocok */
const JENIS_GRUP = [
  ['UMUM', 'Terbakar (utamakan keselamatan)', ['Meter terbakar', 'Terminal kWh terbakar']],
  ['PRABAYAR', 'Meter prabayar (token)', ['Tombol rusak', 'Display blank', 'Display error', 'Display minus', 'Relai lemah/rusak', 'Token ditolak/gagal masuk', 'Token masuk, kredit tidak bertambah', 'Kredit tidak berkurang', 'Kredit cepat habis', 'Listrik padam, kredit masih ada', 'Kode PERIKSA/tamper', 'Perlu pembaruan KRN (token lama)', 'Alarm berbunyi terus', 'Lampu indikator mati']],
  ['PASCABAYAR', 'Meter pascabayar', ['Piringan tidak berputar', 'Piringan berputar mundur', 'Piringan tersendat', 'Angka stand macet', 'Angka stand buram/tidak terbaca', 'Display meter elektronik mati', 'Pemakaian tidak wajar/meter boros', 'Jam atau tarif WBP/LWBP tidak sesuai']],
  ['UMUM', 'Prabayar & pascabayar', ['Gangguan sinyal/koneksi (AMR)', 'Terminal longgar/kendor', 'kWh meter mati total', 'Kaca/tutup meter pecah', 'Kemasukan air/serangga', 'Segel rusak/putus', 'kWh meter hilang', 'kWh meter tua/lewat masa tera', 'Salah pengawatan', 'MCB rusak', 'MCB sering trip', 'Kotak APP rusak', 'Kabel/Jaringan putus', 'Akses lokasi terkendala', 'Tidak ada gangguan/Normal', 'Lainnya']]
];
const JENIS = JENIS_GRUP.flatMap(g => g[2]);
/* tiket lama memakai nama lama; disamakan saat dibaca supaya statistik & filter tetap utuh */
const JENIS_LAMA = { 'Terminal terbakar': 'Terminal kWh terbakar', 'kWh meter terbakar': 'Meter terbakar' };
const jenisBaku = e => { if (e && JENIS_LAMA[e.jenis]) e.jenis = JENIS_LAMA[e.jenis]; return e; };
const layananDari = t => /^PRA/i.test(t || '') ? 'PRABAYAR' : /^PAS[CK]A/i.test(t || '') ? 'PASCABAYAR' : '';
const wilayah = e => [e.kel && 'Kel. ' + e.kel, e.kec && 'Kec. ' + e.kec, e.kab].filter(Boolean).join(', ') || '-';
const KUNJ = ['Bertemu pelanggan', 'Rumah kosong / tidak ada orang', 'Ditolak pelanggan', 'Alamat tidak ditemukan', 'Meter di luar jangkauan'];
const ST = { BARU: 'Menunggu Verifikasi', TUGAS: 'Ditugaskan', PROSES: 'Dalam Pengerjaan', SELESAI: 'Selesai Diperbaiki', TUTUP: 'Ditutup (Normal)' };
const ST_CLS = { [ST.BARU]: 'b-baru', [ST.TUGAS]: 'b-tugas', [ST.PROSES]: 'b-proses', [ST.SELESAI]: 'b-selesai', [ST.TUTUP]: 'b-tutup' };
const ROLE_NAME = { yantek: 'Petugas Yantek', harmet: 'Petugas Harmet', pengawas: 'Pengawas', admin: 'Admin UP3', owner: 'Owner Aplikasi' };
/* tiket lama masih menyimpan istilah lama pada catatannya; samakan saat ditampilkan */
const rapi = t => String(t || '').replace(/simulasi/gi, m => m === 'SIMULASI' ? 'PERCOBAAN' : m[0] === 'S' ? 'Percobaan' : 'percobaan');
const LEVEL = { yantek: 1, harmet: 1, pengawas: 2, admin: 3, owner: 4 };

/* NLP: klasifikasi jenis gangguan dari catatan (kata kunci berbobot + softmax) */
const NLP_RULES = [
  ['Display blank', /\b(blank|mati total|gelap|tidak menyala|tdk menyala|lcd mati|layar mati|display mati|padam)\b/g, 3],
  ['Display error', /\b(error|eror|err\d*|kode error|periksa|check|tamper)\b/g, 3],
  ['Display minus', /\b(minus|negatif|kredit minus|sisa minus)\b/g, 3.2],
  ['Terminal kWh terbakar', /\b(terbakar|gosong|meleleh|hangus|bau hangus|terminal panas|percikan|loss contact|lepas kontak)\b/g, 3.4],
  ['Meter terbakar', /\b((kwh )?meter (ikut |habis |sudah )?(terbakar|hangus|gosong|meleleh)|kwh (terbakar|hangus|gosong|meleleh))\b/g, 7],
  ['Tombol rusak', /\b(tombol|keypad|key pad|tidak bisa ditekan|tdk bisa input|tidak bisa input token|tombol macet)\b/g, 3],
  ['Relai lemah/rusak', /\b(relai|relay|rele|trip|jeglek|klik|putus sambung|byar pet)\b/g, 3],
  ['Piringan tidak berputar', /\b(piringan|tidak berputar|tdk berputar|macet|stand tetap|stan tidak naik)\b/g, 3],
  ['MCB rusak', /\b(mcb|pembatas|breaker|turun terus|mcb jatuh)\b/g, 3],
  ['Kabel/Jaringan putus', /\b(kabel|putus|sr putus|jaringan|tiang|konektor|twisted)\b/g, 2.4],
  ['Gangguan sinyal/koneksi (AMR)', /\b(sinyal|signal|modem|koneksi|amr|komunikasi|offline|gsm|tidak terbaca)\b/g, 2.6],
  ['Akses lokasi terkendala', /\b(anjing|pagar|terkunci|kunci|tidak ada orang|kosong|akses|ditolak|tinggi|plafon)\b/g, 2.4],
  ['Tidak ada gangguan/Normal', /\b(normal|baik|tidak ada gangguan|aman|berfungsi)\b/g, 2]
];
function nlpSuggest(text) {
  const t = (' ' + (text || '').toLowerCase() + ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ');
  if (t.trim().length < 3) return null;
  const sc = {};
  for (const [j, re, w] of NLP_RULES) { const m = t.match(re); if (m) sc[j] = (sc[j] || 0) + w * m.length; }
  const keys = Object.keys(sc); if (!keys.length) return null;
  const ex = keys.map(k => [k, Math.exp(sc[k] / 2.2)]); const sum = ex.reduce((a, b) => a + b[1], 0) + Math.exp(1.1);
  ex.sort((a, b) => b[1] - a[1]);
  return { jenis: ex[0][0], p: ex[0][1] / sum, alt: ex.slice(1, 3).map(x => [x[0], x[1] / sum]) };
}

/* ---------- Database pelanggan (DIL) ---------- */
const CUST = {
  ulps: {}, // slug -> {head, cols arrays, map}
  loaded() { return Object.keys(this.ulps); },
  b64ToBytes(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; },
  async gunzip(bytes) {
    if (self.DecompressionStream) { try { const ds = new DecompressionStream('gzip'); const stream = new Blob([bytes]).stream().pipeThrough(ds); return await new Response(stream).text(); } catch (e) { } }
    return new TextDecoder().decode(fflate.gunzipSync(bytes));
  },
  loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(s); }); },
  bawaan(slug) { return ((self.SIGAP_INDEX || {}).ulp || []).find(x => x.slug === slug && x.n) || null; }, // paket yang ikut terpasang bersama aplikasi (edisi internal)
  async load(slug, onp, lokal) { // lokal: jangan menunggu unduhan dari server (saat aplikasi dibuka)
    if (this.ulps[slug]) return this.ulps[slug];
    self.SIGAP_DATA = self.SIGAP_DATA || {};
    onp && onp(5, 'Membaca data ' + slug);
    let txt;
    let imp = await IDB.kv('pack:' + slug);
    if (!lokal && !imp && !this.bawaan(slug) && DBS.perlu(slug, null)) { await DBS.ambil(slug, (v, t) => onp && onp(v * .35, t)); imp = await IDB.kv('pack:' + slug); }
    if (!(imp && imp.bytes) && !this.bawaan(slug)) throw new Error(`Database ULP ${titleCase(ulpBy(slug).name)} belum ada di perangkat ini. ` + (SYNC.url() ? 'Tunggu Pengawas mengirim database, atau impor DIL.' : 'Sambungkan ke server atau impor DIL.'));
    if (imp && imp.bytes) { onp && onp(40, 'Membuka data impor'); txt = await this.gunzip(imp.bytes); }
    else {
      if (!self.SIGAP_DATA[slug]) await this.loadScript('data/' + slug + '.js');
      onp && onp(40, 'Membuka data');
      txt = await this.gunzip(this.b64ToBytes(self.SIGAP_DATA[slug]));
      delete self.SIGAP_DATA[slug]; this.keepOffline(slug);
    }
    onp && onp(70, 'Menyusun indeks');
    const nl = txt.indexOf('\n'); const head = JSON.parse(txt.slice(0, nl));
    const lines = txt.slice(nl + 1).split('\n'); const n = lines.length;
    const C = { idpel: new Array(n), nokwh: new Array(n), nama: new Array(n), alamat: new Array(n), merek: new Uint16Array(n), tahun: new Array(n), tarif: new Uint16Array(n), daya: new Array(n), kab: new Uint16Array(n), kec: new Uint16Array(n), kel: new Uint16Array(n), gardu: new Uint32Array(n), jenis: new Uint16Array(n), ko: new Array(n) };
    for (let i = 0; i < n; i++) {
      const p = lines[i].split('\t');
      C.idpel[i] = p[0]; C.nokwh[i] = p[1]; C.nama[i] = p[2]; C.alamat[i] = p[3]; C.merek[i] = +p[4]; C.tahun[i] = p[5]; C.tarif[i] = +p[6]; C.daya[i] = p[7]; C.kab[i] = +p[8]; C.kec[i] = +p[9]; C.kel[i] = +p[10]; C.gardu[i] = +p[11]; C.jenis[i] = +p[12]; C.ko[i] = p[13] || '';
    }
    const D = head.dict; const u = { slug, head, n, C, D, mi: null, mk: null, mg: null };
    this.ulps[slug] = u; onp && onp(100, 'Selesai');
    return u;
  },
  /* pastikan paket data ikut tersimpan untuk offline walau dimuat sebelum service worker aktif (kunjungan pertama) */
  keepOffline(slug) {
    const sw = navigator.serviceWorker; if (!sw || !/^https?:$/.test(location.protocol)) return;
    const go = () => fetch('data/' + slug + '.js', { cache: 'no-cache' }).catch(() => { });
    if (sw.controller) go(); else sw.addEventListener('controllerchange', go, { once: true });
  },
  normK(s) { return String(s || '').replace(/\D/g, '').replace(/^0+/, ''); },
  idx(u) {
    if (u.mi) return;
    u.mi = new Map(); u.mk = new Map(); u.mg = new Map(); // mg: nomor meter yang tercatat di lebih dari satu pelanggan
    for (let i = 0; i < u.n; i++) { u.mi.set(u.C.idpel[i], i); const k = this.normK(u.C.nokwh[i]); if (!k) continue; if (u.mk.has(k)) { const g = u.mg.get(k) || [u.mk.get(k)]; g.push(i); u.mg.set(k, g); } else u.mk.set(k, i); }
  },
  rec(u, i) {
    const C = u.C, D = u.D;
    const r = { idpel: C.idpel[i], nokwh: C.nokwh[i], nama: C.nama[i], alamat: C.alamat[i], merek: D['4'][C.merek[i]], tahun: C.tahun[i], tarif: D['6'][C.tarif[i]], daya: C.daya[i], kab: D['8'][C.kab[i]], kec: D['9'][C.kec[i]], kel: D['10'][C.kel[i]], gardu: D['11'][C.gardu[i]], jenis: D['12'][C.jenis[i]], ko: C.ko[i], ulp: u.head.ulp, src: 'DIL' };
    const m = this.manual.get(r.idpel); // koreksi petugas menimpa data DIL
    return m ? { ...r, ...m, dil: r, src: 'EDIT' } : r;
  },
  /* indeks efektif: paket bawaan, ditimpa paket hasil impor (tersimpan di IndexedDB) */
  async index() {
    const base = self.SIGAP_INDEX || { ulp: [], total: 0 }; const imp = (await IDB.kv('packIndex')) || {};
    const srv = SYNC.url() ? DBS.srv() : {};
    const ulp = ULPS.map(U => {
      const b = this.bawaan(U.slug), s = srv[U.slug], x = { ulp: U.name, slug: U.slug, n: 0, bytes: 0, ...(b || {}) };
      if (imp[U.slug]) return { ...x, ...imp[U.slug], imported: true, ada: true };
      return b ? { ...x, ada: true } : s ? { ...x, n: s.n, bytes: s.bytes, diServer: true } : x;
    });
    return { source: base.source, ulp, total: ulp.reduce((a, u) => a + (u.ada ? u.n : 0), 0) };
  },
  /* Bangun paket dari baris objek {idpel,nokwh,nama,alamat,merek,tahun,tarif,daya,kab,kec,kel,gardu,jenis} */
  async importRows(slug, rows, source) {
    const U = ulpBy(slug); const dk = ['4', '6', '8', '9', '10', '11', '12'], dn = { '4': 'merek', '6': 'tarif', '8': 'kab', '9': 'kec', '10': 'kel', '11': 'gardu', '12': 'jenis' };
    const dict = {}, dmap = {}; dk.forEach(k => { dict[k] = []; dmap[k] = new Map(); });
    const di = (k, v) => { v = String(v == null ? '' : v).trim().toUpperCase(); let i = dmap[k].get(v); if (i == null) { i = dict[k].length; dict[k].push(v); dmap[k].set(v, i); } return i; };
    const clean = v => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim().toUpperCase();
    const titik = r => { // TIKOR "lat,lon" atau kolom X/Y terpisah; di luar wilayah Medan Utara diabaikan
      let t = String(r.tikor || '').split(/[,;]/); if (t.length !== 2) t = [String(r.kx || '').replace(',', '.'), String(r.ky || '').replace(',', '.')];
      let [a, b] = t.map(Number); if (a > 97 && b < 5) [a, b] = [b, a]; return a > 3.3 && a < 4.1 && b > 98.3 && b < 99.1 ? a.toFixed(6) + ',' + b.toFixed(6) : '';
    };
    const lines = []; const seen = new Set();
    for (const r of rows) {
      const id = String(r.idpel || '').replace(/\D/g, ''); if (!id || seen.has(id)) continue; seen.add(id);
      lines.push([id, String(r.nokwh || '').replace(/\D/g, ''), clean(r.nama), clean(r.alamat), di('4', r.merek), clean(r.tahun), di('6', r.tarif), clean(r.daya), di('8', r.kab), di('9', r.kec), di('10', r.kel), di('11', r.gardu), di('12', r.jenis || 'PRABAYAR'), titik(r)].join('\t'));
    }
    if (!lines.length) throw new Error('Tidak ada baris dengan IDPEL yang valid.');
    const head = { ulp: U.name, unit: '', n: lines.length, cols: ['idpel', 'nokwh', 'nama', 'alamat', 'merek', 'tahun', 'tarif', 'daya', 'kab', 'kec', 'kel', 'gardu', 'jenis', 'koordinat'], dict };
    const bytes = fflate.gzipSync(new TextEncoder().encode(JSON.stringify(head) + '\n' + lines.join('\n')), { level: 6 });
    await IDB.kv('pack:' + U.slug, { bytes });
    const pi = (await IDB.kv('packIndex')) || {}; pi[U.slug] = { ulp: U.name, slug: U.slug, n: lines.length, bytes: bytes.length, source: source || 'Impor', at: Date.now() }; await IDB.kv('packIndex', pi);
    delete this.ulps[U.slug];
    return lines.length;
  },
  async importPackJs(text) { // paket SIGAP (.js) dari versi sebelumnya / internal
    const re = /\["([a-z-]+)"\]\s*=\s*"([A-Za-z0-9+/=]+)"/g; let m, n = 0; const pi = (await IDB.kv('packIndex')) || {};
    while ((m = re.exec(text))) {
      const slug = m[1]; if (!ULPS.some(u => u.slug === slug)) continue;
      const bytes = this.b64ToBytes(m[2]); const txt = await this.gunzip(bytes); const head = JSON.parse(txt.slice(0, txt.indexOf('\n')));
      await IDB.kv('pack:' + slug, { bytes }); pi[slug] = { ulp: head.ulp, slug, n: head.n, bytes: bytes.length, source: 'Paket SIGAP (.js)', tanggal: head.tanggal || '', at: Date.now() }; delete this.ulps[slug]; n += head.n;
    }
    if (!n) throw new Error('File bukan paket data SIGAP-GM.');
    await IDB.kv('packIndex', pi); return n;
  },
  async removeImport(slug) { await IDB.del('kv', 'pack:' + slug); const pi = (await IDB.kv('packIndex')) || {}; delete pi[slug]; await IDB.kv('packIndex', pi); delete this.ulps[slug]; },
  manual: new Map(),
  async loadManual() { (await IDB.all('manual')).forEach(m => this.manual.set(m.idpel, m)); },
  lookup(q) {
    const raw = String(q || '').trim(); if (!raw) return null;
    const d = raw.replace(/\D/g, '');
    if (!d) return null;
    for (const u of Object.values(this.ulps)) { this.idx(u); if (u.mi.has(d)) return this.rec(u, u.mi.get(d)); }
    if (this.manual.has(d)) return this.manual.get(d);
    const k0 = this.normK(d); for (const m of this.manual.values()) if (k0 && this.normK(m.nokwh) === k0) return m;
    for (const u of Object.values(this.ulps)) {
      this.idx(u);
      if (u.mi.has(d)) return this.rec(u, u.mi.get(d));
      const k = this.normK(d); if (k && u.mk.has(k)) return this.rec(u, u.mk.get(k));
    }
    return null;
  },
  /* cari IDPEL/No. meter di SEMUA ULP: ULP yang belum dimuat dibuka otomatis */
  /* semua pelanggan dengan IDPEL / nomor meter persis q (nomor meter bisa ganda di DIL) */
  semua(q) {
    const d = String(q || '').replace(/\D/g, ''), k = this.normK(d), out = new Map(); if (!k) return [];
    for (const u of Object.values(this.ulps)) { this.idx(u); if (u.mi.has(d)) return [this.rec(u, u.mi.get(d))]; }
    for (const m of this.manual.values()) if (m.idpel === d || this.normK(m.nokwh) === k) out.set(m.idpel, m);
    for (const u of Object.values(this.ulps)) for (const i of u.mg.get(k) || (u.mk.has(k) ? [u.mk.get(k)] : [])) { const r = this.rec(u, i); if (!out.has(r.idpel)) out.set(r.idpel, r); }
    return [...out.values()];
  },
  /* calon nomor meter dari isi barcode: bisa diawali/diakhiri kode pabrik, jadi dicocokkan ke database */
  calonMeter(teks) {
    const s = String(teks || ''), out = []; const add = x => { if (x.length >= 5 && !out.includes(x)) out.push(x); };
    const run = (s.match(/\d{5,}/g) || []).sort((a, b) => b.length - a.length); run.filter(x => x.length === 11).forEach(add); run.forEach(add);
    const d = s.replace(/\D/g, ''); if (d.length <= 12) add(d);
    for (const x of run) if (x.length > 11) for (let i = 0; i + 11 <= x.length; i++) add(x.slice(i, i + 11));
    return out;
  },
  adaMeter(teks) { return this.calonMeter(teks).some(c => this.semua(c).length); },
  async dariBarcode(teks, onp) {
    const c = this.calonMeter(teks); if (!c.length) return { no: '', list: [] };
    for (const x of c) { const l = this.semua(x); if (l.length) return { no: x, list: l }; }
    for (const x of c.slice(0, 2)) if (await this.lookupAll(x, onp)) return { no: x, list: this.semua(x) };
    return { no: c[0], list: [] };
  },
  async lookupAll(q, onp) {
    let r = this.lookup(q); if (r) return r;
    const d = String(q || '').replace(/\D/g, ''); if (d.length < 6) return null;
    const idx = await this.index(); const todo = idx.ulp.filter(x => x.n && !this.ulps[x.slug]);
    // urutkan: ULP yang kode unitnya cocok dengan awalan IDPEL lebih dulu
    todo.sort((a, b) => (d.startsWith(b.unit || '~') ? 1 : 0) - (d.startsWith(a.unit || '~') ? 1 : 0));
    for (let i = 0; i < todo.length; i++) {
      onp && onp(todo[i].ulp, i, todo.length);
      try { await this.load(todo[i].slug); } catch (e) { console.warn(e); continue; }
      r = this.lookup(q); if (r) { LS.set('dbUlps', this.loaded()); return r; }
    }
    LS.set('dbUlps', this.loaded()); return null;
  },
  async saveManual(m) { await IDB.put('manual', m); this.manual.set(m.idpel, m); return m; },
  norm(q) { return q.toUpperCase().replace(/\bJALAN\b|\bJLN\b/g, 'JL').replace(/\bGANG\b/g, 'GG').replace(/\bNOMOR\b/g, 'NO').replace(/[^\p{L}\p{N}\s.\/-]/gu, ' ').split(/\s+/).filter(Boolean); },
  search(q, lim = 40) {
    q = String(q || '').trim(); if (q.length < 2) return [];
    const out = []; const digits = /^\d+$/.test(q);
    for (const m of this.manual.values()) {
      const hay = (m.idpel + ' ' + m.nokwh + ' ' + m.nama + ' ' + m.alamat).toUpperCase();
      if (this.norm(q).every(t => hay.includes(t))) out.push({ ...m, score: 5 });
    }
    for (const u of Object.values(this.ulps)) {
      const C = u.C;
      if (digits) {
        const k = q.replace(/^0+/, '');
        for (let i = 0; i < u.n && out.length < lim * 3; i++) {
          const a = C.idpel[i], b = C.nokwh[i];
          if (a.startsWith(q) || (k && b.startsWith(k)) || b.startsWith(q)) out.push({ ...this.rec(u, i), score: a === q || b === q ? 10 : 4 });
          else if (q.length >= 6 && (a.includes(q) || b.includes(q))) out.push({ ...this.rec(u, i), score: 2 });
        }
      } else {
        const toks = this.norm(q); if (!toks.length) continue;
        const kel = u.D['10'];
        for (let i = 0; i < u.n && out.length < lim * 4; i++) {
          const nm = C.nama[i]; const al = C.alamat[i];
          let ok = true, sc = 0;
          for (const t of toks) { if (nm.includes(t)) sc += 2; else if (al.includes(t)) sc += 1; else if (kel[C.kel[i]].includes(t)) sc += .5; else { ok = false; break; } }
          if (ok) { if (nm.startsWith(toks[0])) sc += 2; out.push({ ...this.rec(u, i), score: sc }); }
        }
      }
    }
    out.sort((a, b) => b.score - a.score);
    const seen = new Set(); return out.filter(r => !seen.has(r.idpel) && seen.add(r.idpel)).slice(0, lim);
  },
  countBy(field) { // populasi per merek/tahun untuk analitik
    const m = {};
    for (const u of Object.values(this.ulps)) {
      if (field === 'merek') { const D = u.D['4']; for (let i = 0; i < u.n; i++) { const k = D[u.C.merek[i]] || '-'; m[k] = (m[k] || 0) + 1; } }
    }
    return m;
  },
  total() { let m = 0; for (const x of this.manual.values()) if (x.src === 'MANUAL') m++; return Object.values(this.ulps).reduce((a, u) => a + u.n, 0) + m; }
};

/* ---------- Database pelanggan di server: Pengawas mengirim sekali, semua perangkat mengunduh otomatis ---------- */
const DBS = {
  BAGIAN: 1048576,
  srv() { return LS.get('dbSrv', {}) || {}; },
  set(db) { if (db) LS.set('dbSrv', db); },
  perlu(slug, imp) {
    const s = this.srv()[slug]; if (!s || !SYNC.url() || !NET.online()) return false;
    if (imp) return imp.srv !== s.ver && (!!imp.srv || (imp.at || 0) < s.at);
    const b = self.SIGAP_INDEX || {}; return !CUST.bawaan(slug) || String(b.tanggal || '') < String(s.tanggal || '');
  },
  async ambil(slug, onp) {
    const s = this.srv()[slug]; if (!s) throw new Error('Database ULP ini belum ada di server.');
    const parts = []; let len = 0;
    for (let i = 0; i < s.np; i++) { // tiap potongan disimpan, jadi sinyal putus tidak mengulang dari awal
      const k = `dbp:${slug}:${i}`; let p = await IDB.kv(k);
      if (!p || p.ver !== s.ver) {
        let g; for (let c = 0; c < 3; c++) { try { p = { ver: s.ver, b: CUST.b64ToBytes((await SYNC.call({ action: 'dbPart', slug, ver: s.ver, i }, 90000)).data) }; g = null; break; } catch (e) { g = e; await sleep(1500 * (c + 1)); } }
        if (g) throw g; await IDB.kv(k, p);
      }
      parts.push(p.b); len += p.b.length; onp && onp((i + 1) / s.np * 100, `Mengunduh database ${titleCase(ulpBy(slug).name)} ${i + 1}/${s.np}`);
    }
    const bytes = new Uint8Array(len); let o = 0; for (const b of parts) { bytes.set(b, o); o += b.length; }
    const hapus = async () => { for (let i = 0; i < s.np; i++) await IDB.del('kv', `dbp:${slug}:${i}`); };
    let head; try { const t = await CUST.gunzip(bytes); head = JSON.parse(t.slice(0, t.indexOf('\n'))); } catch (e) { await hapus(); throw new Error('Unduhan database rusak, akan diulang otomatis.'); }
    if (len !== s.bytes || head.n !== s.n) { await hapus(); throw new Error('Unduhan database tidak lengkap, akan diulang otomatis.'); }
    await IDB.kv('pack:' + slug, { bytes });
    const pi = (await IDB.kv('packIndex')) || {}; pi[slug] = { ulp: ulpBy(slug).name, slug, n: s.n, bytes: len, source: 'Server', tanggal: s.tanggal || '', srv: s.ver, at: Date.now() }; await IDB.kv('packIndex', pi);
    await hapus(); return s.n;
  },
  jalan: null,
  /* latar belakang: ULP petugas ini + ULP lain yang sudah pernah dimuat */
  auto() {
    if (this.jalan || !AUTH.me) return this.jalan;
    return this.jalan = (async () => {
      const want = new Set([ulpBy(AUTH.me.ulp).slug, ...CUST.loaded()]);
      for (const slug of want) {
        const pi = (await IDB.kv('packIndex')) || {}; if (!this.perlu(slug, pi[slug])) continue;
        try { const n = await this.ambil(slug); delete CUST.ulps[slug]; await CUST.load(slug); UI.toast(`Database pelanggan ${titleCase(ulpBy(slug).name)} diperbarui: ${fmtN(n)} pelanggan`, 'ok'); LS.set('dbUlps', CUST.loaded()); if (['dash', 'pelanggan'].includes(UI.view) && !$('.mdl')) UI.rerender(); else infoDb(); } catch (e) { console.warn(e); }
      }
    })().finally(() => { this.jalan = null; });
  },
  async kirim(slug, onp) {
    let p = await IDB.kv('pack:' + slug), b = p && p.bytes;
    if (!b) { if (!CUST.bawaan(slug)) throw new Error('Database belum ada di perangkat ini. Impor DIL dulu.'); self.SIGAP_DATA = self.SIGAP_DATA || {}; await CUST.loadScript('data/' + slug + '.js'); b = CUST.b64ToBytes(self.SIGAP_DATA[slug]); delete self.SIGAP_DATA[slug]; }
    const t = await CUST.gunzip(b), head = JSON.parse(t.slice(0, t.indexOf('\n'))), ver = uid(), np = Math.ceil(b.length / this.BAGIAN);
    for (let i = 0; i < np; i++) {
      const u = b.subarray(i * this.BAGIAN, (i + 1) * this.BAGIAN); let bin = ''; for (let j = 0; j < u.length; j += 32768) bin += String.fromCharCode.apply(null, u.subarray(j, j + 32768));
      const data = btoa(bin); let g; for (let c = 0; c < 3; c++) { try { await SYNC.call({ action: 'dbPut', slug, ver, i, data }, 120000); g = null; break; } catch (e) { g = e; await sleep(2000 * (c + 1)); } } if (g) throw g;
      onp && onp((i + 1) / np * 100);
    }
    const r = await SYNC.call({ action: 'dbSet', slug, ver, np, n: head.n, bytes: b.length, tanggal: head.tanggal || ymd(Date.now()) }, 60000); this.set(r.db);
    const pi = (await IDB.kv('packIndex')) || {}; if (pi[slug]) { pi[slug].srv = ver; await IDB.kv('packIndex', pi); }
    return head.n;
  }
};

/* ---------- Koneksi ---------- */
const NET = {
  sim: LS.get('simOff', false),
  online() { return navigator.onLine && !this.sim; },
  setSim(v) { this.sim = v; LS.set('simOff', v); this.fire(); },
  fns: [], on(f) { this.fns.push(f); }, fire() { this.fns.forEach(f => { try { f(this.online()); } catch (e) { console.error(e); } }); }
};
addEventListener('online', () => NET.fire()); addEventListener('offline', () => NET.fire());

/* ---------- Pengguna & sesi ---------- */
const SEED = [];
for (const u of ULPS) {
  SEED.push(['yantek' + u.key, 'yantek' + u.key + '@123', 'yantek', u.name, 'Yantek ' + titleCase(u.name)]);
  SEED.push(['harmet' + u.key, 'harmet' + u.key + '@123', 'harmet', u.name, 'Harmet ' + titleCase(u.name)]);
}
SEED.push(['plnmedantimur', 'plntimur@123', 'pengawas', 'MEDAN TIMUR', 'Pengawas Medan Timur']);
SEED.push(['plnbelawan', 'plnbelawan@123', 'pengawas', 'BELAWAN', 'Pengawas Belawan']);
SEED.push(['plnhelvetia', 'plnhelvetia@123', 'pengawas', 'HELVETIA', 'Pengawas Helvetia']);
SEED.push(['plnlabuhan', 'plnlabuhan@123', 'pengawas', 'LABUHAN', 'Pengawas Labuhan']);
SEED.push(['plndenai', 'plndenai@123', 'pengawas', 'DENAI', 'Pengawas Denai']);
SEED.push(['petugasmedantimur', 'plntimur@123', 'yantek', 'MEDAN TIMUR', 'Petugas Survey Medan Timur']);
function titleCase(s) { return String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); }

const AUTH = {
  me: null,
  async seed() {
    const have = await IDB.all('users');
    for (const u of have) if (u.username === 'petugasmedantimur' && u.role === 'pengawas' && !u.updatedAt) { u.role = 'yantek'; await IDB.put('users', u); } // akun petugas hanya sebagai petugas
    /* akun tertanam dari paket internal yang lebih baru (mis. sandi Owner diatur ulang) menggantikan yang lama; perubahan sesudahnya tetap menang */
    for (const a of self.SIGAP_AKUN || []) { const u = have.find(x => x.username === a.username); if (u && LEVEL[a.role] && a.updatedAt > (u.updatedAt || 0)) { Object.assign(u, a, { active: true, dirty: true }); await IDB.put('users', u); } }
    for (const u of have) if (/ \((Demo All Role|Mode Demo)\)$/.test(u.nama || '')) { u.nama = u.nama.replace(/ \([^)]*\)$/, ''); await IDB.put('users', u); } // nama bawaan versi lama
    const names = new Set(have.map(u => u.username));
    const add = [];
    for (const [username, pw, role, ulp, nama] of SEED) if (!names.has(username)) add.push({ username, nama, role, ulp, active: true, hash: await passHash(username, pw), createdAt: 0, updatedAt: 0, by: 'system' });
    /* akun utama (Owner/Admin) hanya ada di paket internal: self.SIGAP_AKUN = [{username,nama,role,ulp,hash}]. updatedAt 1 = kalah dari perubahan apa pun di server */
    for (const a of self.SIGAP_AKUN || []) if (!names.has(a.username) && LEVEL[a.role]) add.push({ updatedAt: 1, ...a, active: true, createdAt: 0, by: 'system', dirty: true });
    await IDB.putMany('users', add);
  },
  async login(u, p) {
    let un = String(u || '').trim().toLowerCase(); const pw = String(p || '');
    let user = await IDB.get('users', un);
    if (!user && /@\d+$/.test(un)) { un = un.replace(/@\d+$/, ''); user = await IDB.get('users', un); }
    if (!user) throw new Error(SYNC.url() ? 'Nama pengguna ini tidak terdaftar di server.' : 'Nama pengguna tidak terdaftar.');
    if (!user.active) throw new Error('Akun dinonaktifkan. Hubungi Pengawas.');
    if (user.guest) throw new Error('Gunakan tombol "Masuk sebagai Tamu".');
    if (user.hash !== await passHash(un, pw)) throw new Error('Kata sandi salah.');
    this.me = user; LS.set('session', { u: un, at: Date.now(), viewAs: null }); LS.set('ulpSel', this.isAdmin() ? 'SEMUA' : user.ulp);
    return user;
  },
  async guest() {
    let u = await IDB.get('users', 'tamu');
    if (!u) { u = { username: 'tamu', nama: 'Tamu', role: 'pengawas', ulp: 'MEDAN TIMUR', active: true, guest: true, hash: '-', createdAt: 0, updatedAt: 0, by: 'system' }; await IDB.put('users', u); }
    this.me = u; LS.set('session', { u: 'tamu', at: Date.now(), viewAs: null }); return u;
  },
  isGuest() { return !!(this.me && this.me.guest); },
  async restore() { const s = LS.get('session', null); if (!s) return null; const u = await IDB.get('users', s.u); if (!u || !u.active || (u.guest && CFG.GUEST_MODE === false)) return null; this.me = u; return u; },
  logout() { this.me = null; LS.set('session', null); },
  /* peran tampilan: Owner & Admin memakai layar Pengawas; hanya Owner boleh melihat sebagai peran lain */
  role() { const s = LS.get('session', {}) || {}; return this.isSup() ? (this.me.role === 'owner' && s.viewAs) || 'pengawas' : (this.me ? this.me.role : null); },
  setView(r) { const s = LS.get('session', {}) || {}; s.viewAs = r === 'pengawas' ? null : r; LS.set('session', s); },
  level() { return this.me ? LEVEL[this.me.role] || 0 : 0; },
  isSup() { return this.level() >= 2; },
  isAdmin() { return this.level() >= 3; },
  /* Owner mengelola semua akun; Admin & Pengawas mengelola Yantek, Harmet, dan Pengawas */
  kelola(role) { return !this.isGuest() && this.isSup() && (this.me.role === 'owner' || (LEVEL[role] || 9) <= 2); },
  peran() { const r = this.role(); return ROLE_NAME[this.isSup() && r === 'pengawas' ? this.me.role : r]; },
  unit() { return this.isAdmin() ? 'Semua ULP' : 'ULP ' + titleCase(this.me.ulp); }
};

/* ---------- GPS ---------- */
const GPS = {
  last: (g => g && g.sim ? null : g)(LS.get('lastFix', null)),
  get(onp, maxMs = 15000, target = 8) {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('GPS tidak tersedia di perangkat/browser ini. Aktifkan Lokasi atau pakai perangkat lain.'));
      let best = null, wid = null; const t0 = Date.now();
      const done = () => { if (wid != null) navigator.geolocation.clearWatch(wid); clearTimeout(to); if (best) { this.last = best; LS.set('lastFix', best); res(best); } else rej(new Error('Sinyal GPS belum didapat. Pastikan Lokasi/GPS aktif & izin diberikan, lalu coba di area terbuka.')); };
      const to = setTimeout(done, maxMs);
      try {
        wid = navigator.geolocation.watchPosition(p => {
          const f = { lat: +p.coords.latitude.toFixed(7), lon: +p.coords.longitude.toFixed(7), acc: Math.round(p.coords.accuracy * 10) / 10, alt: p.coords.altitude, at: Date.now(), sim: false };
          if (!best || f.acc < best.acc) best = f;
          onp && onp(best, Date.now() - t0);
          if (best.acc <= target) done();
        }, e => { if (!best) { clearTimeout(to); if (wid != null) navigator.geolocation.clearWatch(wid); rej(new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin Lokasi untuk aplikasi/browser ini.' : 'GPS gagal: ' + e.message)); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: maxMs });
      } catch (e) { rej(e); }
    });
  }
};

/* ---------- Foto: kompresi & cap waktu ---------- */
const PHOTO = {
  async fromFile(file) { const url = URL.createObjectURL(file); try { const img = await this.img(url); return img; } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); } },
  img(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak dapat dibaca')); i.src = src; }); },
  compress(source, stamp, max = 1280, q = 0.72) {
    const w0 = source.videoWidth || source.naturalWidth || source.width, h0 = source.videoHeight || source.naturalHeight || source.height;
    const s = Math.min(1, max / Math.max(w0, h0)); const w = Math.round(w0 * s), h = Math.round(h0 * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.drawImage(source, 0, 0, w, h);
    if (stamp && stamp.length) {
      const fs = Math.max(13, Math.round(w / 48)); x.font = `600 ${fs}px "Segoe UI",Roboto,Arial,sans-serif`;
      const lh = fs * 1.35, bh = lh * stamp.length + fs * .8;
      x.fillStyle = 'rgba(7,17,36,.72)'; x.fillRect(0, h - bh, w, bh);
      x.fillStyle = '#facc15'; x.fillRect(0, h - bh, Math.max(4, w / 160), bh);
      x.fillStyle = '#fff'; stamp.forEach((t, i) => x.fillText(t, fs * .9, h - bh + fs * .4 + lh * (i + .8), w - fs * 1.5));
    }
    return c.toDataURL('image/jpeg', q);
  },
  async save(entryId, kind, data) { const p = { id: uid(), entryId, kind, data, size: Math.round(data.length * .75), driveId: null, uploaded: false, at: Date.now() }; await IDB.put('photos', p); if (LS.get('fotoQ', null)) LS.set('fotoQ', [...LS.get('fotoQ', []), p.id]); return p.id; },
  async antre() { let q = LS.get('fotoQ', null); if (!q) { q = (await IDB.all('photos')).filter(p => !p.uploaded && p.data).map(p => p.id); LS.set('fotoQ', q); } return q; },
  /* foto lama memuat cap "SIMULASI" di gambarnya: diganti saat ditampilkan/diekspor, file asli tidak diubah */
  async bersih(d, p) {
    try {
      const e = p.entryId ? await IDB.get('entries', p.entryId) : null, h = /^(after|bah)$/.test(p.kind || ''); if (!e) return d;
      const im = await this.img(d), w = im.naturalWidth, t = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = t;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const px = (a, b, k = 1, l = 1) => x.getImageData(a, b, k, l).data; let ubah = false;
      const u = px(12, 12); if (w === 960 && t === 720 && Math.abs(u[0] - 136) < 25 && Math.abs(u[1] - 81) < 25 && u[2] > 205) { x.fillStyle = 'rgb(136,81,232)'; x.fillRect(0, 0, 960, 54); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 28px Arial'; x.fillText('BUKAN FOTO LAPANGAN', 480, 37); x.textAlign = 'left'; ubah = true; }
      if (h ? e.h_gpsSim : e.gpsSim) {
        const fs = Math.max(13, Math.round(w / 48)), lh = fs * 1.35, kol = px(1, 0, 1, t); let y = t - 1; while (y > 0 && kol[y * 4] > 180 && kol[y * 4 + 1] > 140 && kol[y * 4 + 2] < 120) y--;
        const bh = t - 1 - y; if (bh > lh * 2) {
          const dasar = Math.round(t - bh + fs * .4 + lh * 1.8), y0 = Math.round(dasar - fs * .72), th = Math.round(fs * .7), D = px(0, y0, w, th), ada = q => { for (let r = 0; r < th; r++) { const o = (r * w + q) * 4; if (D[o] > 165 && D[o + 1] > 165 && D[o + 2] > 165) return true; } return false; };
          let a = w - 1; while (a > 0 && !ada(a)) a--; let b = a, k = 0; while (b > 0 && k < Math.round(fs * .25)) { b--; k = ada(b) ? 0 : k + 1; }
          if (a - b > fs * 4 && a - b < fs * 8) { const g = px(Math.min(w - 1, a + Math.round(fs * .8)), dasar - Math.round(fs * .3)); x.fillStyle = `rgb(${g[0]},${g[1]},${g[2]})`; x.fillRect(b + 1, Math.round(dasar - fs), a - b + 3, Math.round(fs * 1.3)); x.fillStyle = '#fff'; x.font = `600 ${fs}px "Segoe UI",Roboto,Arial,sans-serif`; x.fillText('(TANPA GPS)', b + k, dasar); ubah = true; }
        }
      }
      return ubah ? c.toDataURL('image/jpeg', .8) : d;
    } catch (x) { return d; }
  },
  cache: new Map(),
  async get(id) {
    if (!id) return null; if (this.cache.has(id)) return this.cache.get(id);
    const p = await IDB.get('photos', id);
    if (p && p.data) { const d = await this.bersih(p.data, p); this.cache.set(id, d); return d; }
    if (NET.online() && SYNC.url()) { try { const r = await SYNC.call({ action: 'photo', id }); if (r && r.data) { await IDB.put('photos', { id, entryId: r.entryId || '', kind: r.kind || '', data: r.data, driveId: r.driveId || null, uploaded: true, at: Date.now() }); const d = await this.bersih(r.data, r); this.cache.set(id, d); return d; } } catch (e) { } }
    return null;
  }
};

/* ---------- Entri / Tiket ---------- */
const TANPA_T = new Set(['_t', 'updatedAt', 'sync', 'syncedAt', 'history']);
/* Gabung dua versi tiket per kolom: perubahan terbaru tiap kolom menang, riwayat disatukan. Sama dengan gabung_ di server/Code.gs. */
function gabungTiket(a, b) {
  if (!a || !b) return a || b;
  const n = (b.updatedAt || 0) >= (a.updatedAt || 0) ? b : a, o = n === b ? a : b, tn = n._t || {}, to = o._t || {}, r = { ...o, ...n }, t = { ...to, ...tn };
  for (const k of Object.keys(to)) if (to[k] > (tn[k] || 0)) { if (k in o) r[k] = o[k]; else delete r[k]; t[k] = to[k]; }
  const h = new Map(); for (const x of [...(o.history || []), ...(n.history || [])]) h.set(x.at + '|' + x.by + '|' + x.act, x);
  r.history = [...h.values()].sort((x, y) => x.at - y.at); r._t = t; return r;
}
const ENT = {
  async all() { return (await IDB.all('entries')).filter(e => !e.deleted && !e.sim).map(jenisBaku).sort((a, b) => b.createdAt - a.createdAt); },
  async save(e, markDirty = true) {
    // catat waktu ubah PER KOLOM; waktu selalu maju walau jam HP salah, jadi perubahan tidak pernah kalah oleh versi lama
    const lama = await IDB.get('entries', e.id), t = Math.max(SYNC.now(), ((lama && lama.updatedAt) || 0) + 1); e._t = { ...((lama && lama._t) || {}), ...(e._t || {}) };
    if (lama) for (const k of new Set([...Object.keys(lama), ...Object.keys(e)])) if (!TANPA_T.has(k) && JSON.stringify(lama[k]) !== JSON.stringify(e[k])) e._t[k] = t;
    e.updatedAt = t; if (markDirty) e.sync = 'pending'; await IDB.put('entries', e); SYNC.kick(); return e;
  },
  newNo(ulp) { const d = new Date(); return `GM-${ulpBy(ulp).code}-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${rnd4()}`; },
  uu: new Map(), // nama pengguna → ULP petugas
  async petaPetugas() { this.uu = new Map((await IDB.all('users')).map(u => [u.username, u.ulp])); },
  scope(list) {
    const me = AUTH.me, role = AUTH.role(); if (!me) return [];
    const ulpSel = LS.get('ulpSel', me.ulp);
    // Pengawas melihat tiket pelanggan di ULP-nya DAN semua tiket petugas ULP-nya (pelanggan bisa di ULP lain)
    if (AUTH.isSup()) return list.filter(e => ulpSel === 'SEMUA' || e.ulp === ulpSel || (e.ulpPetugas || this.uu.get(e.createdBy)) === ulpSel || (e.assignedTo && this.uu.get(e.assignedTo) === ulpSel));
    if (role === 'yantek') return list.filter(e => e.createdBy === me.username);
    if (role === 'harmet') return list.filter(e => e.assignedTo === me.username);
    return [];
  }
};

/* ---------- Sinkronisasi (Google Apps Script → Google Sheets + Drive) ---------- */
const SYNC = {
  busy: false, lagi: false, timer: null, lama: false, gagal: 0, err: '',
  now() { return Date.now() + (LS.get('geser', 0) || 0); }, // waktu server (jam HP bisa salah)
  url() { let u = LS.get('serverUrl', null); if (u && CFG.SERVER_URL && (CFG.SERVER_LAMA || []).some(x => u.includes(x))) { u = CFG.SERVER_URL; LS.set('serverUrl', u); LS.set('lastPull', 0); LS.set('rev', 0); } return (u || CFG.SERVER_URL || '').trim(); }, // HP yang masih memakai alamat server lama pindah sendiri
  key() { return (LS.get('serverUrl', null) ? LS.get('syncKey', null) || '' : CFG.SYNC_KEY || '').trim(); },
  /* tersambung lewat akun: perangkat hanya tahu alamat server; izin diperiksa server dari akun yang masuk */
  lewatAkun() { return !!this.url() && !this.key(); },
  bisa() { return !!this.url() && (!!this.key() || !!(AUTH.me && !AUTH.me.guest)); },
  // Kode pengaturan: satu teks/tautan berisi URL server + kunci, agar perangkat lain cukup tempel/klik
  code(akun) { const j = JSON.stringify(akun ? { u: this.url() } : { u: this.url(), k: this.key() }); return 'SIGAP1.' + btoa(unescape(encodeURIComponent(j))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  link(akun) { return (CFG.WEB_URL || location.href.split('#')[0]) + '#sync=' + this.code(akun); },
  applyCode(txt) {
    const ex = String(txt || '').match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/); // alamat server saja: izin lewat akun
    if (ex && !/SIGAP1\./.test(txt)) { LS.set('serverUrl', ex[0]); LS.set('syncKey', ''); LS.set('autoSync', true); LS.set('lastPull', 0); LS.set('rev', 0); LS.set('dbSrv', {}); this.lama = false; this.simpanSambungan(); return { u: ex[0] }; }
    const m = String(txt || '').match(/SIGAP1\.([A-Za-z0-9_-]+)/); if (!m) throw new Error('Kode pengaturan tidak dikenali');
    let b = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
    let o; try { o = JSON.parse(decodeURIComponent(escape(atob(b)))); } catch (x) { throw new Error('Kode pengaturan rusak/terpotong — salin ulang seluruhnya'); }
    if (!o || !/^https:\/\/script\.google(usercontent)?\.com\//.test(o.u || '')) throw new Error('Kode pengaturan tidak valid');
    LS.set('serverUrl', o.u.trim()); LS.set('syncKey', String(o.k || '').trim()); LS.set('autoSync', true); LS.set('lastPull', 0); LS.set('rev', 0); LS.set('dbSrv', {}); this.lama = false; this.simpanSambungan(); return o;
  },
  /* sambungan permanen: salinan kedua di IndexedDB + minta peramban tidak menghapus penyimpanan aplikasi */
  simpanSambungan() { const u = LS.get('serverUrl', ''); if (u) IDB.kv('sambungan', { u, k: LS.get('syncKey', '') }).catch(() => { }); try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { } },
  async pulihkanSambungan() { if (LS.get('serverUrl', '')) return this.simpanSambungan(); const s = await IDB.kv('sambungan'); if (s && s.u) { LS.set('serverUrl', s.u); LS.set('syncKey', s.k); LS.set('lastPull', 0); LS.set('rev', 0); } },
  async putuskan() { await IDB.del('kv', 'sambungan'); LS.set('serverUrl', ''); LS.set('syncKey', ''); LS.set('lastPull', 0); LS.set('rev', 0); LS.set('dbSrv', {}); },
  device() { let d = LS.get('device', null); if (!d) { d = 'DEV-' + rnd4() + rnd4(); LS.set('device', d); } return d; },
  async call(body, ms = 45000) {
    const u = this.url(); if (!u) throw new Error('URL server sinkron belum diatur (Pengaturan).');
    const ctl = self.AbortController ? new AbortController() : null; const to = setTimeout(() => ctl && ctl.abort(), ms);
    try {
      const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: this.key(), device: this.device(), user: AUTH.me ? AUTH.me.username : '', auth: AUTH.me && !AUTH.me.guest ? AUTH.me.hash : '', ...body, role: !AUTH.me ? '' : AUTH.isSup() && /^db/.test(body.action) ? 'pengawas' : AUTH.me.role, ulp: !AUTH.me ? '' : AUTH.isAdmin() ? 'SEMUA ULP' : AUTH.me.ulp, v: CFG.APP_VERSION }), signal: ctl ? ctl.signal : undefined, redirect: 'follow' });
      const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Server menolak'); return j;
    } finally { clearTimeout(to); }
  },
  kick() { clearTimeout(this.timer); this.timer = setTimeout(() => { if (LS.get('autoSync', true) && NET.online() && this.url()) this.run(true); }, 1200); },
  async pending() { return (await IDB.all('entries')).filter(e => e.sync === 'pending').length; },
  /* pantau ringan: hanya menanyakan nomor versi data; sinkron penuh dijalankan bila ada yang berubah */
  async cek() {
    if (this.busy || this.lama || !AUTH.me || !NET.online() || !this.bisa() || !LS.get('autoSync', true)) return;
    try {
      const t0 = Date.now(), r = await this.call({ action: 'cek', antre: await this.pending() }, 20000); this.jam(r, t0); if (r.tim) LS.set('tim', r.tim);
      if (r.rev !== LS.get('rev', 0) || r.dbRev !== LS.get('dbRev', 0)) this.run(true); else if (this.err) { this.err = ''; UI.netUI(); }
    } catch (e) { if (/tidak dikenal/i.test(e.message)) this.lama = true; }
  },
  jam(r, t0) { if (r.serverTime) LS.set('geser', Math.round(r.serverTime - (t0 + Date.now()) / 2)); },
  async run(silent) {
    if (this.busy) { this.lagi = true; return; }
    if (!NET.online()) { if (!silent) UI.toast('Mode Offline — data tetap aman di antrean lokal.', 'bad'); return; }
    if (!this.url()) { if (!silent) UI.toast('Server sinkron belum diatur. Pengawas dapat mengisinya di menu Pengaturan.', 'bad'); return; }
    if (!this.bisa()) { this.err = 'akun Tamu tidak tersinkron — masuk dengan akun petugas'; if (!silent) UI.toast('Akun Tamu tidak tersinkron ke server. Masuk dengan akun petugas.', 'bad'); UI.netUI(); return; }
    this.busy = true; this.lagi = false; UI.syncState(true); let kabar = [], baru = 0;
    try {
      // 1) tiket, akun, pelanggan manual, koordinat — lebih dulu, supaya peran lain segera menerima
      const ents = (await IDB.all('entries')).filter(e => e.sync === 'pending');
      const users = (await IDB.all('users')).filter(u => u.dirty && !u.guest);
      const manual = (await IDB.all('manual')).filter(m => m.dirty);
      const coords = (await IDB.all('coords')).filter(m => m.dirty);
      const since = LS.get('lastPull', 0), bersih = (m, ...x) => { const o = { ...m }; x.forEach(k => delete o[k]); return o; };
      const t0 = Date.now(), r = await this.call({ action: 'sync', since, antre: 0, entries: ents.map(e => bersih(e, 'sync', 'syncedAt')), users: users.map(u => bersih(u, 'dirty')), manual: manual.map(m => bersih(m, 'dirty')), coords: coords.map(m => bersih(m, 'dirty')) }, 90000);
      this.jam(r, t0);
      for (const e of ents) { const cur = await IDB.get('entries', e.id); if (cur && cur.updatedAt === e.updatedAt) { cur.sync = 'synced'; cur.syncedAt = Date.now(); await IDB.put('entries', cur); } }
      for (const u of users) { const cur = await IDB.get('users', u.username); if (cur && cur.updatedAt === u.updatedAt) { delete cur.dirty; await IDB.put('users', cur); } }
      for (const [s, L] of [['manual', manual], ['coords', coords]]) for (const m of L) { const cur = await IDB.get(s, m.idpel); if (cur && cur.at === m.at) { cur.dirty = false; await IDB.put(s, cur); } }
      kabar = await this.merge(r, !since); baru = (r.entries || []).length;
      LS.set('lastPull', r.serverTime || Date.now()); LS.set('lastSync', Date.now()); if (r.rev != null) LS.set('rev', r.rev); if (r.dbRev != null) { LS.set('dbRev', r.dbRev); DBS.set(r.db); } if (r.tim) LS.set('tim', r.tim);
      // 2) foto menyusul bertahap; satu foto bermasalah tidak menahan data lain
      let ids = await PHOTO.antre(), gagalFoto = 0;
      const kel = []; for (let i = 0; i < ids.length; i += 3) kel.push(ids.slice(i, i + 3));
      const kirimFoto = async g => { // dua kiriman berjalan bersamaan: unggah foto ±2× lebih cepat di sinyal lapangan
        const chunk = (await Promise.all(g.map(x => IDB.get('photos', x)))).filter(p => p && p.data && !p.uploaded); let ok = g;
        if (chunk.length) try {
          const f = await this.call({ action: 'photos', photos: chunk.map(p => ({ id: p.id, entryId: p.entryId, kind: p.kind, data: p.data })) }, 90000);
          for (const p of chunk) { p.uploaded = true; p.driveId = (f.map || {})[p.id] || p.driveId; await IDB.put('photos', p); }
        } catch (e) { console.warn(e); gagalFoto += chunk.length; ok = []; }
        const s = new Set(ok); LS.set('fotoQ', LS.get('fotoQ', []).filter(x => !s.has(x)));
      };
      let ki = 0; await Promise.all([0, 1].map(async () => { while (ki < kel.length) await kirimFoto(kel[ki++]); }));
      if (gagalFoto) throw new Error(`${gagalFoto} foto belum terkirim`);
      this.gagal = 0; this.err = '';
      if (!silent) UI.toast(`Sinkron berhasil · ${ents.length} data terkirim · ${baru} data diterima`, 'ok');
    } catch (e) {
      console.warn(e); this.err = e.name === 'AbortError' ? 'waktu habis' : e.message === 'Failed to fetch' ? 'server tidak terjangkau' : e.message; this.gagal++;
      if (!silent) UI.toast('Sinkron gagal: ' + this.err, 'bad');
      clearTimeout(this.timer); this.timer = setTimeout(() => { if (LS.get('autoSync', true)) this.run(true); }, Math.min(300e3, 5000 * 3 ** (this.gagal - 1))); // coba lagi: 5, 15, 45 dtk … maks 5 menit
    } finally {
      this.busy = false; UI.syncState(false); UI.netUI(); UI.refreshCounts();
      const formOpen = UI.view === 'entri' || (UI.view === 'tugas' && UI.arg && UI.arg.id) || UI.view === 'settings' || document.querySelector('.mdl');
      if (!formOpen && ['dash', 'verif', 'tugas', 'riwayat'].includes(UI.view)) UI.rerender();
      if (kabar.length) UI.kabar(kabar);
      if (this.lagi && !this.err) this.kick();
      DBS.auto();
    }
  },
  /* simpan data dari server; kembalikan kabar yang penting bagi peran yang sedang masuk */
  async merge(r, pertama) {
    const kabar = [], me = AUTH.me, role = me && AUTH.role(), sel = me && LS.get('ulpSel', me.ulp);
    for (const e of r.entries || []) {
      const cur = await IDB.get('entries', e.id), tunggu = cur && cur.sync === 'pending';
      const x = tunggu ? gabungTiket(e, cur) : e; x.sync = tunggu ? 'pending' : 'synced'; await IDB.put('entries', x);
      const akhir = (e.history || [])[(e.history || []).length - 1];
      if (!me || pertama || e.deleted || (akhir && akhir.by === me.username)) continue;
      const ubah = !cur || cur.status !== e.status;
      if (e.sim) continue;
      if (role === 'pengawas' && (sel === 'SEMUA' || e.ulp === sel || (e.ulpPetugas || ENT.uu.get(e.createdBy)) === sel)) { if (!cur && e.status === ST.BARU) kabar.push(`Laporan baru: ${e.noTiket} · ${e.nama}`); else if (cur && ubah) kabar.push(`${e.noTiket}: ${e.status}`); }
      if (role === 'harmet' && e.assignedTo === me.username && (!cur || cur.assignedTo !== me.username)) kabar.push(`Tugas baru: ${e.noTiket} · ${e.nama}`);
      if (role === 'yantek' && e.createdBy === me.username && cur && ubah) kabar.push(`${e.noTiket}: ${e.status}`);
    }
    await this.akun(r.users);
    for (const m of r.manual || []) { const cur = await IDB.get('manual', m.idpel); if (!cur || !cur.dirty || (m.at || 0) > (cur.at || 0)) { await IDB.put('manual', m); CUST.manual.set(m.idpel, m); } }
    for (const m of r.coords || []) { const cur = await IDB.get('coords', m.idpel); if (!cur || (m.at || 0) > (cur.at || 0)) await IDB.put('coords', m); }
    return kabar;
  },
  /* simpan daftar akun dari server; sidik kata sandi akun lain tidak dikirim server, jadi yang lama dipertahankan */
  async akun(L) { if (L && L.length) setTimeout(() => ENT.petaPetugas(), 0); for (const u of L || []) { const cur = await IDB.get('users', u.username); if (!cur || (u.updatedAt || 0) > (cur.updatedAt || 0) || (!cur.hash && u.hash)) await IDB.put('users', { ...u, hash: u.hash || (cur && cur.hash) || '' }); } },
  async pullUsers(ms = 8000) { if (!NET.online() || !this.url() || (this.lewatAkun() && !AUTH.me)) return null; try { const r = await this.call({ action: 'users' }, ms); DBS.set(r.db); await this.akun(r.users); return true; } catch (e) { return false; } },
  /* masuk lewat server: akun dibuat Pengawas di HP lain langsung bisa dipakai di HP ini */
  async masuk(un, hash, ms = 25000) { const r = await this.call({ action: 'masuk', user: un, auth: hash }, ms); DBS.set(r.db); if (r.user) { const b = r.user.bawaan && SEED.find(x => x[0] === un); if (b) r.user.role = b[2]; await IDB.put('users', { ...r.user, hash }); } await this.akun((r.users || []).filter(u => u.username !== un)); return r.user; },
};
/* pantau tiap 15 dtk saat aplikasi terlihat, 60 dtk di latar; server versi lama: sinkron penuh tiap 90 dtk */
setInterval(() => { const t = Date.now(), jeda = SYNC.lama ? 90e3 : document.hidden ? 60e3 : 15e3; if (t - (SYNC._cek || 0) < jeda - 500) return; SYNC._cek = t; if (SYNC.lama) { if (AUTH.me && NET.online() && SYNC.url() && LS.get('autoSync', true)) SYNC.run(true); } else SYNC.cek(); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { SYNC._cek = Date.now(); SYNC.cek(); } });

/* ---------- Penanganan galat global: tampil sebagai notifikasi, tidak membuat aplikasi macet ---------- */
addEventListener('error', e => { try { console.error(e.error || e.message); if (self.UI && UI.toast && e.message && !/ResizeObserver|Script error/i.test(e.message)) UI.toast('Terjadi kesalahan: ' + e.message, 'bad'); } catch (x) { } });
addEventListener('unhandledrejection', e => { try { const m = (e.reason && e.reason.message) || String(e.reason || ''); console.error(e.reason); if (self.UI && UI.toast && m && !/AbortError/i.test(m)) UI.toast('Terjadi kesalahan: ' + m, 'bad'); } catch (x) { } });
