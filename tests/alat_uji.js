/* Alat uji pengembang: membuat tiket tiruan untuk pengujian otomatis. TIDAK dimuat oleh aplikasi. */
Object.assign(GPS, {
  sim(base) {
    const b = base || [3.6085, 98.6935];
    const r = 0.00025 + Math.random() * 0.0006, a = Math.random() * Math.PI * 2;
    const f = { lat: +(b[0] + Math.sin(a) * r).toFixed(7), lon: +(b[1] + Math.cos(a) * r).toFixed(7), acc: Math.round((3 + Math.random() * 6) * 10) / 10, at: Date.now(), sim: false };
    this.last = f; LS.set('lastFix', f); return f;
  }
});
Object.assign(PHOTO, {
  sample(kind, label) {
    const c = document.createElement('canvas'); c.width = 960; c.height = 720; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#cbd5e1'); g.addColorStop(1, '#94a3b8'); x.fillStyle = g; x.fillRect(0, 0, 960, 720);
    x.fillStyle = '#e2e8f0'; x.fillRect(0, 520, 960, 200);
    // kotak meter
    x.fillStyle = '#f8fafc'; x.strokeStyle = '#334155'; x.lineWidth = 6; rr(x, 300, 110, 360, 460, 24); x.fill(); x.stroke();
    x.fillStyle = '#0f172a'; rr(x, 340, 160, 280, 110, 10); x.fill();
    const bad = kind === 'before';
    x.fillStyle = bad ? '#111827' : '#22c55e'; x.font = 'bold 56px monospace'; x.textAlign = 'center';
    x.fillText(bad ? (label || 'E-07') : '0123,45', 480, 238);
    x.fillStyle = '#334155'; for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { rr(x, 360 + k * 85, 300 + r * 55, 70, 42, 8); x.fill(); }
    x.fillStyle = '#ef4444'; x.beginPath(); x.arc(600, 135, 10, 0, 7); x.fill();
    if (bad) { x.strokeStyle = 'rgba(220,38,38,.9)'; x.lineWidth = 10; x.beginPath(); x.ellipse(480, 215, 190, 90, 0, 0, 7); x.stroke(); }
    if (kind === 'ba' || kind === 'bah') {
      x.fillStyle = '#fff'; x.fillRect(80, 60, 800, 600); x.fillStyle = '#0f172a'; x.textAlign = 'left'; x.font = 'bold 34px Arial';
      x.fillText(kind === 'ba' ? 'BERITA ACARA GANGGUAN METER' : 'BERITA ACARA PEMELIHARAAN', 120, 130);
      x.font = '24px Arial'; ['Nomor : ............', 'IDPEL : ............', 'Nama  : ............', 'Temuan / Tindakan : ............', '', 'Petugas                    Pelanggan', '', '(............)            (............)'].forEach((t, i) => x.fillText(t, 120, 200 + i * 52));
    }
    return c;
    function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  }
});
/* data riwayat contoh (30 hari) agar analitik bisa dicoba — ditandai Contoh */
async function simulateHistory(N) {
  const b = $('#anDemo'); if (b) { b.disabled = true; b.textContent = 'Membuat data…'; }
  try {
    const me = AUTH.me; const ulp = LS.get('ulpSel', me.ulp) === 'SEMUA' ? me.ulp : LS.get('ulpSel', me.ulp); const U = ulpBy(ulp);
    let u = CUST.ulps[U.slug]; if (!u) u = await CUST.load(U.slug);
    const users = await IDB.all('users'); const yt = users.find(x => x.role === 'yantek' && x.ulp === U.name) || me; const hm = users.find(x => x.role === 'harmet' && x.ulp === U.name);
    const notes = [['Display blank', 'kwh tdk nyala sama sekali, layar gelap'], ['Display blank', 'display mati total sejak pagi'], ['Terminal kWh terbakar', 'terminal gosong bau hangus'], ['Terminal kWh terbakar', 'ada percikan api di terminal, kabel meleleh'], ['Relai lemah/rusak', 'listrik byar pet, relay bunyi klik klik'], ['Tombol rusak', 'keypad gk bisa ditekan, token tdk masuk'], ['Display error', 'muncul kode error periksa di layar'], ['Display minus', 'sisa kwh minus padahal sudah isi token'], ['MCB rusak', 'mcb jatuh terus tidak bisa dinaikkan'], ['Kabel/Jaringan putus', 'kabel sr putus kena dahan pohon'], ['Akses lokasi terkendala', 'pagar terkunci rumah kosong'], ['Tidak ada gangguan/Normal', 'setelah dicek meter normal berfungsi']];
    // gardu "rawan" agar hotspot terlihat
    const hotG = u.C.gardu[Math.floor(Math.random() * u.n)];
    for (let i = 0; i < N; i++) {
      let k = Math.floor(Math.random() * u.n); if (i % 4 === 0) { for (let t = 0; t < 400; t++) { const j = Math.floor(Math.random() * u.n); if (u.C.gardu[j] === hotG) { k = j; break; } } }
      const c = CUST.rec(u, k); const [jenis, cat] = notes[Math.floor(Math.random() * notes.length)];
      const t0 = Math.round(Date.now() - Math.random() * 29 * 864e5 - 3600e3); const g = GPS.sim([U.c[0] + (Math.random() - .5) * .04, U.c[1] + (Math.random() - .5) * .04]); g.at = t0;
      const D = { cust: c, gps: g, jenis, kunj: jenis.startsWith('Akses') ? 'Rumah kosong / tidak ada orang' : 'Bertemu pelanggan', catatan: cat, hp: '', noGgn: '', foto: { before: null, ba: null } };
      const e = await createEntry(D, yt, { createdAt: t0, history: [{ at: t0, by: yt.username, act: 'Entri gangguan dibuat' }] });
      const r = Math.random();
      if (hm && r < 0.8) { e.status = ST.TUGAS; e.assignedTo = hm.username; e.assignedName = hm.nama; e.assignedAt = t0 + 1800e3; e.verifiedBy = me.username; e.verifiedAt = e.assignedAt;
        if (r < 0.62) { const hrs = Math.min(-Math.log(1 - Math.random()) * 20 + 1, (Date.now() - t0) / 36e5); e.status = ST.SELESAI; e.selesaiAt = Math.round(t0 + hrs * 3600e3); e.h_byName = hm.nama; e.h_catatan = 'Perbaikan selesai'; e.history.push({ at: e.selesaiAt, by: hm.username, act: 'Selesai diperbaiki' }); }
        await ENT.save(e); }
    }
    UI.toast(N + ' data riwayat contoh dibuat', 'ok'); UI.refreshCounts(); UI.rerender();
  } catch (e) { console.error(e); UI.toast('Gagal: ' + e.message, 'bad'); }
}

/* ---------- CONTOH 5 DATA ---------- */
async function simulate5() {
  const b = $('#dSim'); if (b) { b.disabled = true; b.textContent = 'Membuat data…'; }
  try {
    const me = AUTH.me; const ulp = LS.get('ulpSel', me.ulp) === 'SEMUA' ? me.ulp : LS.get('ulpSel', me.ulp); const U = ulpBy(ulp);
    let u = CUST.ulps[U.slug]; if (!u) u = await CUST.load(U.slug);
    const users = await IDB.all('users');
    const yt = users.find(x => x.role === 'yantek' && x.ulp === U.name) || me; const hm = users.find(x => x.role === 'harmet' && x.ulp === U.name);
    const scen = [
      ['Display blank', 'Display kWh meter blank, tidak menyala sama sekali', 'Bertemu pelanggan', null],
      ['Terminal kWh terbakar', 'Terminal kWh meter tampak gosong dan bau hangus', 'Bertemu pelanggan', ST.TUGAS],
      ['Relai lemah/rusak', 'Relai sering trip, listrik putus sambung saat beban', 'Bertemu pelanggan', ST.PROSES],
      ['Tombol rusak', 'Tombol keypad tidak bisa ditekan, token tidak bisa diinput', 'Bertemu pelanggan', ST.SELESAI],
      ['Display error', 'Muncul kode error periksa pada layar meter', 'Rumah kosong / tidak ada orang', null]
    ];
    const made = [];
    for (let i = 0; i < 5; i++) {
      const k = Math.floor(Math.random() * u.n); const c = CUST.rec(u, k); const [jenis, cat, kunj, target] = scen[i];
      const rc = await IDB.get('coords', c.idpel); const g = GPS.sim(rc ? [rc.lat, rc.lon] : [U.c[0] + (Math.random() - .5) * .03, U.c[1] + (Math.random() - .5) * .03]);
      const D = { cust: c, gps: g, jenis, kunj, catatan: cat, hp: '08' + (1100000000 + Math.floor(Math.random() * 8e8)), noGgn: 'UJI/' + (100000 + Math.floor(Math.random() * 9e5)), foto: {} };
      const st = { idpel: c.idpel, nama: c.nama, gps: g };
      D.foto.before = PHOTO.compress(PHOTO.sample('before', ['', 'BURN', 'RLY', 'KEY', 'E-07'][i] || 'E-07'), stampLines(st));
      D.foto.ba = PHOTO.compress(PHOTO.sample('ba'), stampLines(st));
      const t0 = Date.now() - (5 - i) * 3600e3 * (1 + Math.random() * 3);
      const e = await createEntry(D, yt, { createdAt: Math.round(t0), history: [{ at: Math.round(t0), by: yt.username, act: 'Entri gangguan dibuat' }] });
      if (target && hm) {
        const now = Date.now(); e.status = ST.TUGAS; e.assignedTo = hm.username; e.assignedName = hm.nama; e.assignedAt = Math.round(t0 + 1800e3); e.verifiedBy = me.username; e.verifiedAt = e.assignedAt; e.history.push({ at: e.assignedAt, by: me.username, act: 'Diverifikasi & ditugaskan ke ' + hm.nama });
        if (target === ST.PROSES || target === ST.SELESAI) { const hg = GPS.sim([e.lat, e.lon]); Object.assign(e, { h_lat: hg.lat, h_lon: hg.lon, h_acc: hg.acc, h_by: hm.username, h_byName: hm.nama, h_startAt: Math.round(t0 + 3600e3), h_catatan: target === ST.SELESAI ? 'Ganti keypad/kWh meter, uji input token normal' : 'Pengecekan relai, menunggu material pengganti', status: target }); e.history.push({ at: e.h_startAt, by: hm.username, act: 'Dalam pengerjaan' }); }
        if (target === ST.SELESAI) { e.selesaiAt = Math.min(now, Math.round(t0 + 3 * 3600e3)); e.fotoAfter = await PHOTO.save(e.id, 'after', PHOTO.compress(PHOTO.sample('after'), stampLines({ idpel: e.idpel, nama: e.nama, gps: { lat: e.h_lat, lon: e.h_lon, acc: e.h_acc, sim: true } }))); e.fotoBAH = await PHOTO.save(e.id, 'bah', PHOTO.compress(PHOTO.sample('bah'), [])); e.history.push({ at: e.selesaiAt, by: hm.username, act: 'Selesai diperbaiki' }); }
        await ENT.save(e);
      }
      made.push(e);
    }
    UI.toast('5 data contoh masuk (Yantek → Pengawas → Harmet)', 'ok'); UI.refreshCounts(); UI.rerender();
  } catch (e) { console.error(e); UI.toast('Data contoh gagal dibuat: ' + e.message, 'bad'); if (b) { b.disabled = false; b.textContent = 'Tambah 5 Data Contoh'; } }
}

window.simulate5 = simulate5; window.simulateHistory = simulateHistory;
