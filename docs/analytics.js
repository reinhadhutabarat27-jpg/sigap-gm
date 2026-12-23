/* SIGAP-GM v2.1 — mesin analitik probabilistik, analitik sektor, dan NLP Bahasa Indonesia.
   Semua dihitung di perangkat (offline), tanpa layanan AI luar. Lisensi MIT. */
'use strict';

/* =====================================================================
   1. STATISTIK DASAR
   ===================================================================== */
const STAT = {
  lgamma(x) { // Lanczos
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - this.lgamma(1 - x);
    x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  },
  betacf(a, b, x) {
    const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  },
  ibeta(x, a, b) { // regularized incomplete beta I_x(a,b)
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(this.lgamma(a + b) - this.lgamma(a) - this.lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * this.betacf(a, b, x) / a : 1 - bt * this.betacf(b, a, 1 - x) / b;
  },
  betaQ(p, a, b) { // kuantil distribusi Beta (bisection pada skala log untuk laju kecil)
    let lo = 0, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (this.ibeta(m, a, b) < p) lo = m; else hi = m; } return (lo + hi) / 2;
  },
  /* Laju Bayesian dengan prior Jeffreys Beta(0.5,0.5) → rata-rata posterior + interval kredibel 95% */
  rate(k, n) { if (!n) return { p: 0, lo: 0, hi: 0 }; const a = k + 0.5, b = n - k + 0.5; return { p: a / (a + b), lo: this.betaQ(0.025, a, b), hi: this.betaQ(0.975, a, b) }; },
  /* P(X ≥ k) untuk X ~ Poisson(λ) — uji hotspot */
  poisUpper(k, lam) { if (k <= 0) return 1; if (lam <= 0) return 0; let s = 0, t = Math.exp(-lam); for (let i = 0; i < k; i++) { s += t; t *= lam / (i + 1); } return Math.max(0, 1 - s); },
  /* Holt linear exponential smoothing + pita prakiraan 95% */
  holt(y, h = 7, al = 0.45, be = 0.2) {
    if (y.length < 3) return { fit: y.slice(), fc: Array(h).fill(y.length ? y[y.length - 1] : 0), lo: Array(h).fill(0), hi: Array(h).fill(0) };
    let L = y[0], T = y[1] - y[0]; const fit = [y[0]]; let se = 0;
    for (let t = 1; t < y.length; t++) { const f = L + T; fit.push(f); se += (y[t] - f) ** 2; const L1 = al * y[t] + (1 - al) * (L + T); T = be * (L1 - L) + (1 - be) * T; L = L1; }
    const sd = Math.sqrt(se / Math.max(1, y.length - 2)); const fc = [], lo = [], hi = [];
    for (let i = 1; i <= h; i++) { const f = Math.max(0, L + i * T); fc.push(f); const w = 1.96 * sd * Math.sqrt(1 + (i - 1) * al * al); lo.push(Math.max(0, f - w)); hi.push(f + w); }
    return { fit, fc, lo, hi, sd };
  },
  /* Kaplan–Meier: peluang tiket SUDAH selesai dalam t jam (tiket terbuka = tersensor) */
  km(items) { // items: [{t: jam, done: bool}]
    const s = items.filter(x => isFinite(x.t) && x.t >= 0).sort((a, b) => a.t - b.t); let n = s.length, S = 1; const steps = [[0, 1]];
    for (let i = 0; i < s.length;) { const t = s[i].t; let d = 0, c = 0; while (i < s.length && s[i].t === t) { s[i].done ? d++ : c++; i++; } if (d && n) { S *= (1 - d / n); steps.push([t, S]); } n -= d + c; }
    const at = h => { let v = 1; for (const [t, sv] of steps) { if (t <= h) v = sv; else break; } return 1 - v; };
    let med = null; for (const [t, sv] of steps) if (sv <= 0.5) { med = t; break; }
    return { at, med, steps, n: s.length };
  }
};

/* =====================================================================
   2. NLP BAHASA INDONESIA — normalisasi slang, frasa berbobot, negasi,
      toleransi salah ketik, + Naive Bayes yang belajar dari data entri.
   ===================================================================== */
const NLP = {
  SLANG: { tdk: 'tidak', tak: 'tidak', gk: 'tidak', ga: 'tidak', gak: 'tidak', nggak: 'tidak', ngga: 'tidak', enggak: 'tidak', g: 'tidak', blm: 'belum', blum: 'belum', sdh: 'sudah', udh: 'sudah', udah: 'sudah', dah: 'sudah', yg: 'yang', dgn: 'dengan', dg: 'dengan', krn: 'karena', karna: 'karena', utk: 'untuk', tsb: 'tersebut', sy: 'saya', mtr: 'meter', kwh: 'kwh', kwhm: 'kwh meter', lcd: 'layar', displai: 'display', disply: 'display', dsplay: 'display', layarnya: 'layar', plg: 'pelanggan', pel: 'pelanggan', plgn: 'pelanggan', rmh: 'rumah', org: 'orang', bs: 'bisa', bsa: 'bisa', msk: 'masuk', tkn: 'token', tokennya: 'token', mati2: 'mati', nyala: 'menyala', nyla: 'menyala', idup: 'hidup', konslet: 'korsleting', konsleting: 'korsleting', korslet: 'korsleting', kebakar: 'terbakar', kbakar: 'terbakar', gosong2: 'gosong', eror: 'error', erorr: 'error', err: 'error', kabelnya: 'kabel', mcbnya: 'mcb', jeglek2: 'jeglek', anjg: 'anjing', mines: 'minus', minus2: 'minus', tombolnya: 'tombol', keypadnya: 'keypad', relaynya: 'relay', berputar2: 'berputar' },
  NEG: new Set(['tidak', 'belum', 'bukan', 'tanpa']),
  /* [kelas, [frasa, bobot] ...] — frasa boleh multi-kata; '!' di depan = hanya dihitung bila TIDAK dinegasi */
  LEX: [
    ['Display blank', [['layar mati', 4], ['display mati', 4], ['tidak menyala', 3.5], ['mati total', 4], ['blank', 4], ['gelap', 2.5], ['layar kosong', 3.5], ['display kosong', 3.5], ['padam', 1.5], ['tidak ada tampilan', 3.5], ['lampu indikator mati', 2.5]]],
    ['Display error', [['error', 4], ['kode error', 4.5], ['periksa', 2.5], ['check', 2], ['tamper', 3.5], ['err', 3], ['e07', 3], ['e-07', 3], ['gangguan display', 2], ['muncul tulisan', 2]]],
    ['Display minus', [['minus', 4.5], ['negatif', 4], ['kredit minus', 5], ['sisa minus', 5], ['saldo minus', 5], ['kwh minus', 5]]],
    ['Terminal kWh terbakar', [['terbakar', 5], ['gosong', 4.5], ['meleleh', 4.5], ['hangus', 4.5], ['bau hangus', 5], ['terminal panas', 4.5], ['percikan', 4], ['berasap', 4.5], ['asap', 3], ['korsleting', 4], ['loss contact', 3.5], ['lepas kontak', 3.5], ['kendor', 2], ['longgar', 2]]],
    ['Meter terbakar', [['meter terbakar', 12], ['kwh terbakar', 12], ['meter hangus', 12], ['meter gosong', 12], ['meter meleleh', 12]]],
    ['Tombol rusak', [['tombol', 3.5], ['keypad', 4], ['tidak bisa ditekan', 4], ['tidak bisa input', 4], ['tidak bisa memasukkan token', 4.5], ['token tidak masuk', 3.5], ['tombol macet', 4.5], ['tombol keras', 4], ['angka tidak muncul', 3]]],
    ['Relai lemah/rusak', [['relai', 4], ['relay', 4], ['rele', 3.5], ['trip', 3], ['jeglek', 4], ['putus sambung', 4], ['byar pet', 4], ['klik klik', 3], ['bunyi klik', 3.5], ['sering padam', 2.5]]],
    ['Piringan tidak berputar', [['piringan', 4.5], ['tidak berputar', 4.5], ['stand tetap', 4], ['stan tidak naik', 4.5], ['stand tidak naik', 4.5], ['angka tidak bertambah', 3.5], ['macet', 2]]],
    ['MCB rusak', [['mcb', 4.5], ['pembatas', 3.5], ['breaker', 4], ['mcb jatuh', 5], ['mcb turun', 5], ['turun terus', 3], ['tidak bisa dinaikkan', 3.5]]],
    ['Kabel/Jaringan putus', [['kabel putus', 5], ['sr putus', 5], ['putus', 2], ['kabel', 2.5], ['jaringan', 2.5], ['tiang', 2.5], ['konektor', 3], ['twisted', 3], ['kabel terkelupas', 4], ['sambungan rumah', 3]]],
    ['Gangguan sinyal/koneksi (AMR)', [['sinyal', 4], ['signal', 4], ['modem', 4.5], ['koneksi', 3.5], ['amr', 4.5], ['komunikasi', 3], ['offline', 3], ['gsm', 3.5], ['tidak terbaca', 3.5], ['tidak terkirim', 3], ['amr offline', 5]]],
    ['Akses lokasi terkendala', [['anjing', 4], ['pagar terkunci', 5], ['terkunci', 3.5], ['dikunci', 3.5], ['pagar', 2], ['tidak ada orang', 4], ['rumah kosong', 4.5], ['ditolak', 3.5], ['menolak', 3.5], ['meter tinggi', 3.5], ['plafon', 3], ['tidak bisa masuk', 3.5], ['akses', 2.5]]],
    ['Token ditolak/gagal masuk', [['token ditolak', 6], ['token gagal', 5.5], ['token salah', 5], ['token tidak diterima', 6]]],
    ['Token masuk, kredit tidak bertambah', [['kredit tidak bertambah', 6], ['pulsa tidak bertambah', 6], ['kwh tidak bertambah', 6]]],
    ['Kredit tidak berkurang', [['kredit tidak berkurang', 6], ['pulsa tidak berkurang', 6], ['kwh tidak berkurang', 6]]],
    ['Kredit cepat habis', [['cepat habis', 5], ['pulsa boros', 5], ['kredit boros', 5]]],
    ['Kode PERIKSA/tamper', [['kode periksa', 6], ['tulisan periksa', 6], ['muncul periksa', 6]]],
    ['Alarm berbunyi terus', [['alarm', 4], ['bunyi terus', 5], ['berbunyi terus', 5]]],
    ['Piringan berputar mundur', [['berputar mundur', 7], ['putar balik', 6], ['putaran terbalik', 6]]],
    ['Angka stand buram/tidak terbaca', [['buram', 4.5], ['stand tidak terbaca', 6], ['angka tidak terbaca', 6]]],
    ['Kaca/tutup meter pecah', [['kaca pecah', 6], ['pecah', 3.5], ['retak', 4], ['tutup meter', 3]]],
    ['Kemasukan air/serangga', [['kemasukan air', 6], ['berembun', 4.5], ['semut', 4.5], ['serangga', 5], ['tawon', 4.5]]],
    ['Segel rusak/putus', [['segel', 5], ['segel putus', 5]]],
    ['kWh meter hilang', [['meter hilang', 6], ['dicuri', 5]]],
    ['Kotak APP rusak', [['kotak app', 5], ['box app', 5], ['kotak meter', 4.5], ['box meter', 4.5]]],
    ['Tidak ada gangguan/Normal', [['tidak ada gangguan', 6], ['!normal', 3.5], ['!baik', 2], ['!berfungsi', 3], ['!aman', 2], ['!lancar', 2.5], ['sudah normal', 4], ['kembali normal', 3.5]]]
  ],
  URGENT: [['terbakar', 3], ['berasap', 3], ['asap', 2], ['percikan', 3], ['hangus', 3], ['meleleh', 3], ['korsleting', 3], ['kabel putus', 2.5], ['sr putus', 2.5], ['tersengat', 3], ['setrum', 3], ['bau hangus', 3], ['panas', 1.5], ['padam', 1], ['mati total', 1.2], ['anak', .5], ['rumah sakit', 2], ['fasilitas umum', 1.5]],
  ACT: {
    'Display blank': ['Ukur tegangan input kWh meter', 'Periksa terminal & kabel suplai', 'Ganti kWh meter bila tegangan normal tetapi display tetap mati'],
    'Display error': ['Catat kode error pada display', 'Reset / cek tamper sesuai petunjuk pabrikan', 'Ganti kWh meter bila error berulang'],
    'Display minus': ['Cek riwayat pembelian token', 'Koordinasi dengan bagian Niaga / AP2T', 'Periksa kemungkinan pemakaian tidak sah'],
    'Terminal kWh terbakar': ['UTAMAKAN K3 — padamkan suplai terlebih dahulu', 'Ganti terminal / kWh meter yang terbakar', 'Periksa beban berlebih & kabel instalasi pelanggan'],
    'Meter terbakar': ['UTAMAKAN K3 — padamkan suplai terlebih dahulu', 'Amankan sisa meter & foto sebagai bukti', 'Ganti kWh meter, periksa terminal, MCB & kabel instalasi'],
    'Tombol rusak': ['Uji semua tombol keypad', 'Bersihkan / ganti keypad bila memungkinkan', 'Ganti kWh meter bila token tetap tidak bisa diinput'],
    'Relai lemah/rusak': ['Uji relai dengan beban', 'Periksa kekencangan terminal', 'Ganti kWh meter bila relai lemah'],
    'Piringan tidak berputar': ['Uji putaran dengan beban', 'Ganti kWh meter elektromekanik yang macet'],
    'MCB rusak': ['Uji MCB dengan beban nominal', 'Ganti MCB sesuai daya tersambung'],
    'Kabel/Jaringan putus': ['Amankan lokasi (K3)', 'Sambung / ganti SR & konektor', 'Koordinasi dengan regu jaringan bila JTR bermasalah'],
    'Gangguan sinyal/koneksi (AMR)': ['Cek modem & antena', 'Cek SIM / kuota & kekuatan sinyal', 'Uji komunikasi ke head-end AMR'],
    'Akses lokasi terkendala': ['Jadwalkan ulang kunjungan', 'Hubungi pelanggan melalui nomor HP', 'Dokumentasikan kendala akses dengan foto'],
    'Tidak ada gangguan/Normal': ['Konfirmasi ke pelanggan', 'Tutup tiket sebagai Normal'],
    'Token ditolak/gagal masuk': ['Cocokkan nomor meter pada struk token', 'Masukkan ulang 20 digit token', 'Cek status KRN dan kode error, lalu koordinasi Niaga'],
    'Token masuk, kredit tidak bertambah': ['Catat sisa kredit sebelum dan sesudah token', 'Koordinasi dengan bagian Niaga / AP2T', 'Ganti kWh meter bila register rusak'],
    'Kredit tidak berkurang': ['Uji meter dengan beban', 'Periksa pengawatan', 'Laporkan ke Pengawas untuk pemeriksaan lanjutan'],
    'Kredit cepat habis': ['Uji akurasi meter', 'Periksa kebocoran arus pada instalasi pelanggan'],
    'Kode PERIKSA/tamper': ['Periksa segel dan tutup terminal', 'Catat kode pada display', 'Ajukan clear tamper melalui Pengawas'],
    'Piringan berputar mundur': ['Periksa pengawatan fase dan beban', 'Laporkan ke Pengawas'],
    'Kaca/tutup meter pecah': ['Amankan bagian bertegangan (K3)', 'Ganti tutup atau kWh meter'],
    'Kemasukan air/serangga': ['Padamkan suplai terlebih dahulu (K3)', 'Bersihkan dan keringkan, ganti meter bila korosi'],
    'Segel rusak/putus': ['Foto kondisi segel', 'Laporkan ke Pengawas sebelum meter dibuka', 'Pasang segel baru sesuai prosedur'],
    'kWh meter hilang': ['Amankan ujung kabel bertegangan (K3)', 'Buat berita acara kehilangan', 'Laporkan ke Pengawas'],
    'Kotak APP rusak': ['Amankan bagian bertegangan (K3)', 'Perbaiki atau ganti kotak APP'],
    'Lainnya': ['Uraikan temuan secara rinci', 'Konsultasikan dengan Pengawas']
  },
  model: null,
  norm(text) {
    let t = String(text || '').toLowerCase().replace(/[’']/g, '').replace(/(\p{L})\1{2,}/gu, '$1$1').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
    return t.split(' ').map(w => this.SLANG[w] || w).join(' ').split(' ').filter(Boolean);
  },
  lev(a, b) { if (Math.abs(a.length - b.length) > 1) return 2; const m = a.length, n = b.length; let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; },
  /* cari frasa di token (toleran salah ketik 1 huruf utk kata ≥5 huruf); kembalikan posisi-posisi awal */
  find(tok, phrase) {
    const ph = phrase.split(' '), out = [];
    for (let i = 0; i + ph.length <= tok.length; i++) {
      let ok = true; for (let j = 0; j < ph.length; j++) { const a = tok[i + j], b = ph[j]; if (a === b) continue; if (b.length >= 5 && a.length >= 4 && this.lev(a, b) <= 1) continue; ok = false; break; }
      if (ok) out.push(i);
    }
    return out;
  },
  negated(tok, i) { for (let k = Math.max(0, i - 2); k < i; k++) if (this.NEG.has(tok[k])) return true; return false; },
  feats(tok) { const f = tok.filter(w => w.length > 2 && !['dan', 'yang', 'ini', 'itu', 'ada', 'pada', 'dari', 'untuk', 'dengan', 'sudah', 'saat', 'juga'].includes(w)); const out = f.slice(); for (let i = 0; i + 1 < tok.length; i++) out.push(tok[i] + '_' + tok[i + 1]); return out; },
  /* latih Naive Bayes multinomial dari entri yang sudah dipilih jenisnya oleh petugas */
  train(entries) {
    const cls = {}, voc = new Set(); let n = 0;
    for (const e of entries || []) {
      if (!e || e.deleted || !e.catatan || !e.jenis || e.catatan.length < 4) continue;
      const f = this.feats(this.norm(e.catatan)); if (!f.length) continue;
      const c = cls[e.jenis] = cls[e.jenis] || { n: 0, tot: 0, w: {} }; c.n++; n++;
      for (const w of f) { c.w[w] = (c.w[w] || 0) + 1; c.tot++; voc.add(w); }
    }
    this.model = { cls, V: voc.size || 1, n };
    return n;
  },
  nb(tok) {
    const M = this.model; if (!M || M.n < 5) return null; const f = this.feats(tok); if (!f.length) return null;
    const ks = Object.keys(M.cls); const lp = {};
    for (const k of ks) { const c = M.cls[k]; let s = Math.log((c.n + 1) / (M.n + ks.length)); for (const w of f) s += Math.log(((c.w[w] || 0) + 1) / (c.tot + M.V)); lp[k] = s; }
    const mx = Math.max(...Object.values(lp)); let z = 0; for (const k of ks) z += Math.exp(lp[k] - mx); const P = {}; for (const k of ks) P[k] = Math.exp(lp[k] - mx) / z; return P;
  },
  analyze(text) {
    const tok = this.norm(text); if (tok.join('').length < 3) return null;
    const sc = {}, hits = {};
    for (const [k, list] of this.LEX) {
      for (let [ph, w] of list) {
        const posOnly = ph[0] === '!'; if (posOnly) ph = ph.slice(1);
        for (const i of this.find(tok, ph)) {
          if (posOnly && this.negated(tok, i)) continue;
          if (!posOnly && ph.split(' ')[0] !== 'tidak' && k !== 'Tidak ada gangguan/Normal' && this.negated(tok, i) && !['mati', 'menyala'].includes(ph.split(' ')[0])) { /* "tidak terbakar" → abaikan */ continue; }
          sc[k] = (sc[k] || 0) + w; (hits[k] = hits[k] || new Set()).add(ph);
        }
      }
    }
    // gabungkan dengan Naive Bayes (bobot naik sesuai jumlah data latih)
    const nb = this.nb(tok); const wnb = nb ? Math.min(0.55, this.model.n / 150) : 0;
    const keys = new Set([...Object.keys(sc), ...(nb && wnb ? Object.keys(nb) : [])]); if (!keys.size) return null;
    const T = 2.0; let z = Math.exp(1.2); const rule = {}; for (const k of keys) { rule[k] = Math.exp((sc[k] || 0) / T); z += rule[k]; } for (const k of keys) rule[k] /= z;
    const P = {}; let zz = 0; for (const k of keys) { P[k] = (1 - wnb) * rule[k] + wnb * (nb ? (nb[k] || 0) : 0); zz += P[k]; }
    const ranked = [...keys].map(k => [k, P[k] / (zz || 1) * (Object.keys(sc).length ? 1 : 0.8)]).sort((a, b) => b[1] - a[1]);
    // urgensi K3
    let u = 0; const uk = []; for (const [ph, w] of this.URGENT) if (this.find(tok, ph).length && !(this.find(tok, ph).every(i => this.negated(tok, i)))) { u += w; uk.push(ph); }
    const urg = u >= 3 ? 'TINGGI' : u >= 1.5 ? 'SEDANG' : 'RENDAH';
    const top = ranked[0][0];
    return { jenis: top, p: ranked[0][1], alt: ranked.slice(1, 3), keywords: [...(hits[top] || [])], urgency: urg, urgentWords: uk, actions: this.ACT[top] || this.ACT.Lainnya, learned: this.model ? this.model.n : 0, usedNB: wnb > 0 };
  }
};
/* ganti klasifikasi lama di core.js dengan NLP v2 (format hasil tetap kompatibel) */
nlpSuggest = function (text) { return NLP.analyze(text); };

/* =====================================================================
   3. ANALITIK: risiko merek & usia meter, sektor (hotspot), SLA, tren
   ===================================================================== */
const AN = {
  fault: e => !e.deleted && e.jenis && !/Normal|Akses lokasi/.test(e.jenis),
  popBy(field) { // populasi meter per kunci dari database DIL yang dimuat
    const m = {}; const idx = { merek: '4', kec: '9', kel: '10', gardu: '11' };
    for (const u of Object.values(CUST.ulps)) {
      if (field === 'ulp') { m[u.head.ulp] = (m[u.head.ulp] || 0) + u.n; continue; }
      if (field === 'tahun') { for (let i = 0; i < u.n; i++) { const k = u.C.tahun[i] || '-'; m[k] = (m[k] || 0) + 1; } continue; }
      const D = u.D[idx[field]], col = u.C[field]; for (let i = 0; i < u.n; i++) { const k = D[col[i]] || '-'; m[k] = (m[k] || 0) + 1; }
    }
    return m;
  },
  key(e, field) { return field === 'ulp' ? e.ulp : (e[field] || '-'); },
  /* analitik sektor: laju per 10rb pelanggan + uji hotspot Poisson + empirical-Bayes smoothing */
  sectors(L, field) {
    const F = L.filter(this.fault); const pop = this.popBy(field); const cnt = {};
    F.forEach(e => { const k = this.key(e, field); cnt[k] = (cnt[k] || 0) + 1; });
    const keys = Object.keys(cnt); const totK = F.length; const totN = Object.values(pop).reduce((a, b) => a + b, 0) || 1;
    const g = totK / totN; const ns = Object.values(pop).sort((x, y) => x - y); const prior = Math.max(10, ns[Math.floor(ns.length / 2)] || 10); // kekuatan prior = median populasi sektor
    const rows = keys.map(k => {
      const n = pop[k] || 0, x = cnt[k]; const E = n ? g * n : totK / Math.max(1, keys.length);
      const pv = STAT.poisUpper(x, E); const eb = n ? (x + g * prior) / (n + prior) : null; const r = n ? STAT.rate(x, n) : null;
      return { k, x, n, E, rr: E ? x / E : 0, pv, eb, r, flag: x >= 2 && pv < 0.01 ? 'HOTSPOT' : x >= 2 && pv < 0.05 ? 'WASPADA' : 'NORMAL' };
    }).sort((a, b) => (a.pv - b.pv) || (b.x - a.x));
    return { rows, totK, g };
  },
  brands(L) {
    const pop = this.popBy('merek'), g = {}; L.filter(this.fault).forEach(e => { if (e.merek) g[e.merek] = (g[e.merek] || 0) + 1; });
    const totK = Object.values(g).reduce((a, b) => a + b, 0), totN = Object.keys(g).reduce((a, k) => a + (pop[k] || 0), 0) || 1; const base = totK / totN;
    return Object.keys(g).filter(m => pop[m]).map(m => { const r = STAT.rate(g[m], pop[m]); return { m, k: g[m], n: pop[m], ...r, rr: base ? r.p / base : 0 }; }).sort((a, b) => b.p - a.p);
  },
  ages(L) {
    const yr = new Date().getFullYear(); const B = [['≤ 5 th', 0, 5], ['6–10 th', 6, 10], ['11–15 th', 11, 15], ['> 15 th', 16, 99]];
    const pop = this.popBy('tahun'); const pb = B.map(() => 0), kb = B.map(() => 0);
    const bi = t => { const a = yr - (+t); if (!isFinite(a) || +t < 1950) return -1; return B.findIndex(b => a >= b[1] && a <= b[2]); };
    for (const [t, n] of Object.entries(pop)) { const i = bi(t); if (i >= 0) pb[i] += n; }
    L.filter(this.fault).forEach(e => { const i = bi(e.tahun); if (i >= 0) kb[i]++; });
    return B.map((b, i) => ({ label: b[0], k: kb[i], n: pb[i], ...STAT.rate(kb[i], pb[i]) }));
  },
  sla(L) {
    const now = Date.now(); const it = L.filter(e => !e.deleted && e.status !== ST.TUTUP).map(e => ({ t: ((e.selesaiAt || now) - e.createdAt) / 36e5, done: e.status === ST.SELESAI && !!e.selesaiAt }));
    return STAT.km(it);
  },
  trend(L, days = 30) {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const start = d0.getTime() - (days - 1) * 864e5; const y = Array(days).fill(0);
    L.filter(e => !e.deleted && e.createdAt >= start).forEach(e => { const i = Math.floor((new Date(e.createdAt).setHours(0, 0, 0, 0) - start) / 864e5); if (i >= 0 && i < days) y[i]++; });
    const labels = y.map((_, i) => fmtD(start + i * 864e5).slice(0, 5)); const H = STAT.holt(y, 7);
    const fl = H.fc.map((_, i) => fmtD(start + (days + i) * 864e5).slice(0, 5));
    return { y, labels, H, fl };
  },
  /* skor risiko pelanggan: laju dasar × risiko relatif merek × usia × gardu (dibatasi) */
  riskOf(c, L) {
    if (!c || !Object.keys(CUST.ulps).length) return null; const F = L.filter(this.fault); if (F.length < 3) return null;
    const totN = CUST.total() || 1; const base = F.length / totN;
    const rrOf = (field, val) => { if (!val) return 1; const pop = this.popBy(field)[val] || 0; if (!pop) return 1; const k = F.filter(e => this.key(e, field) === val).length; return Math.min(5, Math.max(0.3, ((k + base * 20000) / (pop + 20000)) / base)); };
    const ag = (() => { const a = this.ages(L); const yr = new Date().getFullYear() - (+c.tahun); const b = a.find(x => (x.label.startsWith('≤') && yr <= 5) || (x.label.startsWith('6') && yr >= 6 && yr <= 10) || (x.label.startsWith('11') && yr >= 11 && yr <= 15) || (x.label.startsWith('>') && yr > 15)); const all = a.reduce((s, x) => s + x.k, 0) / Math.max(1, a.reduce((s, x) => s + x.n, 0)); return b && b.n && all ? Math.min(4, Math.max(0.4, b.p / all)) : 1; })();
    const rr = rrOf('merek', c.merek) * ag * rrOf('gardu', c.gardu);
    const p = Math.min(0.99, base * rr * 1e4) / 1e4; // per-meter probability for the observed period
    const level = rr >= 2 ? 'TINGGI' : rr >= 1.25 ? 'SEDANG' : 'RENDAH';
    return { rr, p, level };
  }
};
