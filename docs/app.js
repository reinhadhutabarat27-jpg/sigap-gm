/* SIGAP-GM — antarmuka & alur kerja */
'use strict';
const ICON = {
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  entri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  verif: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/></svg>',
  tugas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg>',
  riwayat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.3"/><path d="M3 4v4h4M12 7v5l3 2"/></svg>',
  pelanggan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 1.7-2.5 2-2.5 4M12 17h.01"/></svg>',
  analitik: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/><circle cx="19" cy="6" r="1.5"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'
};
const NAVS = {
  yantek: [['dash', 'Dasbor'], ['entri', 'Entri'], ['riwayat', 'Riwayat'], ['pelanggan', 'Pelanggan'], ['more', 'Akun']],
  harmet: [['dash', 'Dasbor'], ['tugas', 'Tugas'], ['riwayat', 'Riwayat'], ['pelanggan', 'Pelanggan'], ['more', 'Akun']],
  pengawas: [['dash', 'Dasbor'], ['analitik', 'Analitik'], ['verif', 'Verifikasi'], ['entri', 'Entri'], ['tugas', 'Harmet'], ['riwayat', 'Riwayat'], ['more', 'Lainnya']]
};

const UI = {
  view: null, arg: null, charts: [],
  toast(msg, kind) { const r = $('#toastRoot'); r.innerHTML = `<div class="toast ${kind || ''}" role="status">${esc(msg)}</div>`; clearTimeout(this._tt); this._tt = setTimeout(() => r.innerHTML = '', 3800); },
  modal(title, html, onBind) {
    const root = $('#modalRoot'); const m = document.createElement('div'); m.className = 'mdl';
    m.innerHTML = `<div class="bx" role="dialog" aria-modal="true"><div class="hd"><h3>${esc(title)}</h3><button class="btn sm ghost" data-x>Tutup</button></div><div class="mb">${html}</div></div>`;
    root.appendChild(m);
    const close = () => { m.remove(); m.dispatchEvent(new Event('closed')); };
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); });
    onBind && onBind(m.querySelector('.mb'), close, m);
    return { el: m, close };
  },
  confirm(msg, okTxt = 'Ya, lanjutkan', kind = 'pri') {
    return new Promise(res => { let v = false; const md = this.modal('Konfirmasi', `<p style="margin-top:0">${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x>Batal</button><button class="btn ${kind}" id="cfOk">${esc(okTxt)}</button></div>`, (b, close) => { $('#cfOk', b).onclick = () => { v = true; close(); }; }); md.el.addEventListener('closed', () => res(v)); });
  },
  go(v, arg) { this.view = v; this.arg = arg; LS.set('lastView', v); this.render(); window.scrollTo(0, 0); },
  rerender() { this.render(true); },
  render(keep) {
    const allowed = NAVS[AUTH.role()].map(n => n[0]).concat(['pelanggan', 'settings', 'panduan'], AUTH.isSup() ? ['users', 'backup', 'analitik'] : []); // petugas: hanya menu petugas
    if (!allowed.includes(this.view)) this.view = 'dash';
    this.charts.forEach(c => { try { c.destroy(); } catch (e) { } }); this.charts = [];
    $$('#nav button').forEach(b => b.classList.toggle('act', b.dataset.v === this.view || ['users', 'settings', 'panduan', 'backup'].includes(this.view) && b.dataset.v === 'more'));
    const f = VIEWS[this.view] || VIEWS.dash;
    Promise.resolve(f(this.arg, keep)).catch(e => { console.error(e); $('#main').innerHTML = `<div class="empty">Terjadi kesalahan: ${esc(e.message)}</div>`; });
  },
  buildNav() {
    const role = AUTH.role();
    $('#nav').className = 'nav n' + NAVS[role].length; $('#nav').innerHTML = NAVS[role].map(([v, l]) => `<button data-v="${v}" aria-label="${l}">${ICON[v === 'verif' ? 'verif' : v]}<span>${l}</span><span class="bdg hide" data-b="${v}"></span></button>`).join('');
    $$('#nav button').forEach(b => b.onclick = () => this.go(b.dataset.v));
    const me = AUTH.me;
    $('#userTxt').textContent = (AUTH.isGuest() ? 'Tamu' : me.username) + (AUTH.isSup() && role !== 'pengawas' ? ' · ' + ROLE_NAME[role] : '');
    $('#topSub').textContent = `${AUTH.peran()} · ${AUTH.unit()} · ${CFG.UNIT || ''}`;
  },
  netUI() {
    const on = NET.online(); $('#netDot').classList.toggle('off', !on); $('#netTxt').textContent = on ? 'Online' : 'Offline';
    const nb = $('#netbar'); nb.classList.toggle('on', on); nb.classList.toggle('off', !on);
    $('#simOff').checked = NET.sim; if (!SYNC.busy) this.syncState(false);
    $('#netMsg').textContent = on ? (SYNC.url() ? (SYNC.busy ? 'Online — sedang menyinkron…' : SYNC.err ? `Online — sinkron tertunda (${SYNC.err}), dicoba lagi otomatis` : 'Online — data langsung tersinkron ke server' + (LS.get('lastSync', 0) ? ' · ' + fmtDT(LS.get('lastSync', 0)).slice(-5) : '')) : 'Online — belum tersambung ke server, data tersimpan di perangkat') : (NET.sim ? 'Mode Offline dinyalakan — data masuk antrean lokal' : 'Mode Offline — tidak ada sinyal, data masuk antrean lokal');
  },
  /* kabar dari peran lain: getar + pesan di layar, dan notifikasi sistem bila diizinkan */
  kabar(L) {
    const t = L.length === 1 ? L[0] : `${L.length} pembaruan — ${L[0]}`; this.toast(t, 'ok'); try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) { }
    if (document.hidden && self.Notification && Notification.permission === 'granted') { const o = { body: t, icon: 'icons/icon-192.png', tag: 'sigap-gm' }; (navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.ready.then(g => g.showNotification('SIGAP-GM', o)) : Promise.resolve().then(() => new Notification('SIGAP-GM', o))).catch(() => { }); }
  },
  syncState(b) { const btn = $('#btnSync'); if (btn) { btn.disabled = b; btn.firstChild.textContent = b ? 'Menyinkron… (' : SYNC.url() ? 'Sinkronkan (' : 'Sambungkan ke server ('; } },
  async refreshCounts() {
    const all = await ENT.all(); const p = all.filter(e => e.sync === 'pending').length; $('#pendN').textContent = p;
    const me = AUTH.me; if (!me) return; const sc = ENT.scope(all);
    const setB = (v, n) => { const b = $(`[data-b="${v}"]`); if (b) { b.textContent = n; b.classList.toggle('hide', !n); } };
    setB('verif', sc.filter(e => e.status === ST.BARU).length);
    setB('tugas', sc.filter(e => e.status === ST.TUGAS || e.status === ST.PROSES).length);
  },
  ph(title, sub, right = '') { return `<div class="ph"><div><h2>${esc(title)}</h2>${sub ? `<p>${sub}</p>` : ''}</div><div class="row">${right}</div></div>`; },
  badge(s) { return `<span class="badge ${ST_CLS[s] || 'b-tutup'}">${esc(s)}</span>`; },
  syncBadge(e) { return e.sync === 'pending' ? '<span class="badge b-pend">Menunggu Sinkron</span>' : '<span class="badge b-sync">Tersinkron</span>'; }
};

async function thumbHTML(id) { const d = await PHOTO.get(id); return d ? `<img src="${d}" alt="">` : 'Tanpa foto'; }
async function fillThumbs(root) { for (const el of $$('[data-thumb]', root)) { const id = el.dataset.thumb; if (id) el.innerHTML = await thumbHTML(id); } }
function itemHTML(e) {
  return `<div class="it" data-open="${esc(e.id)}" tabindex="0"><div class="th" data-thumb="${esc(e.fotoAfter || e.fotoBefore || '')}">…</div><div class="bd"><b>${esc(e.nama || '-')} · ${esc(e.idpel)}</b><div class="m">${esc(e.noTiket)} · ${esc(e.jenis)}<br>${fmtDT(e.createdAt)} · ${esc(e.createdByName || e.createdBy)}${e.assignedName ? ' → ' + esc(e.assignedName) : ''}</div><div class="bs">${UI.badge(e.status)}${UI.syncBadge(e)}${[ST.BARU, ST.TUGAS, ST.PROSES].includes(e.status) && Date.now() - e.createdAt > 864e5 ? `<span class="badge b-pend">Lewat ${Math.floor((Date.now() - e.createdAt) / 864e5)} hari</span>` : ''}</div></div></div>`;
}
function bindOpen(root) { $$('[data-open]', root).forEach(el => { const f = () => openDetail(el.dataset.open); el.onclick = f; el.onkeydown = ev => { if (ev.key === 'Enter') f(); }; }); fillThumbs(root); }
const mapsUrl = (a, b) => `https://www.google.com/maps/search/?api=1&query=${a},${b}`;

/* =============== VIEWS =============== */
const VIEWS = {};

/* ---------- DASBOR ---------- */
/* siapa saja yang tersambung ke server yang sama */
function timHTML() {
  const T = LS.get('tim', []) || [], now = SYNC.now(), on = x => now - x.at < 180e3, L = [...T].sort((a, b) => b.at - a.at);
  const lalu = t => { const m = Math.max(0, Math.round((now - t) / 60e3)); return m < 3 ? 'aktif sekarang' : m < 60 ? m + ' menit lalu' : Math.round(m / 60) + ' jam lalu'; };
  return `<details class="card" style="margin-top:12px" id="timCard"><summary><b>Status Sinkron Tim</b> <span class="muted small">${['yantek', 'harmet', 'pengawas', ...(AUTH.isAdmin() ? ['admin', 'owner'] : [])].map(r => `${titleCase(r)} ${L.filter(x => x.r === r && on(x)).length} aktif`).join(' · ')}</span></summary>
   <div class="small" style="margin-top:10px">${L.slice(0, 40).map(x => `<div class="row" style="padding:5px 0"><span class="dot2 ${on(x) ? 'on' : ''}"></span><span class="grow"><b>${esc(x.u)}</b> · ${esc(ROLE_NAME[x.r] || x.r)} · ${esc(titleCase(x.ulp))}</span><span class="muted">${lalu(x.at)}${x.antre ? ` · ${fmtN(x.antre)} belum terkirim` : ''}</span></div>`).join('') || '<span class="muted">Belum ada perangkat lain yang tersambung dalam 6 jam terakhir.</span>'}</div></details>`;
}
/* pantauan semua unit untuk Owner & Admin */
function unitHTML(all, cut) {
  const E = all.filter(e => !e.deleted && e.createdAt >= cut), buka = e => [ST.BARU, ST.TUGAS, ST.PROSES].includes(e.status), n = (L, f) => fmtN(L.filter(f).length);
  const baris = (nama, L, sel) => `<tr><td>${sel ? `<button class="btn sm" data-unit="${esc(sel)}">${nama}</button>` : `<b>${nama}</b>`}</td><td><b>${fmtN(L.length)}</b></td><td>${n(L, e => e.status === ST.BARU)}</td><td>${n(L, e => e.status === ST.TUGAS || e.status === ST.PROSES)}</td><td>${n(L, e => buka(e) && Date.now() - e.createdAt > 864e5)}</td><td>${n(L, e => e.status === ST.SELESAI)}</td></tr>`;
  return `<div class="card" style="margin-top:12px" id="unitCard"><h3 style="font-size:16px">Pantauan Semua Unit</h3><p class="muted small" style="margin:4px 0 10px">Ketuk nama unit untuk melihat datanya saja.</p><div class="scroll"><table class="t"><thead><tr><th>Unit</th><th>Total</th><th>Verifikasi</th><th>Di Harmet</th><th>Lewat 24 jam</th><th>Selesai</th></tr></thead><tbody>${ULPS.map(u => baris('ULP ' + titleCase(u.name), E.filter(e => e.ulp === u.name), u.name)).join('')}${baris('Semua ULP', E, '')}</tbody></table></div></div>`;
}
VIEWS.dash = async () => {
  const me = AUTH.me, role = AUTH.role(); const all = await ENT.all(); const per = LS.get('dashPer', 'all');
  const cut = { today: new Date().setHours(0, 0, 0, 0), d7: Date.now() - 7 * 864e5, d30: Date.now() - 30 * 864e5, all: 0 }[per] || 0;
  const L = ENT.scope(all).filter(e => e.createdAt >= cut);
  const cnt = s => L.filter(e => e.status === s).length;
  const pend = L.filter(e => e.sync === 'pending').length;
  const ulpSel = LS.get('ulpSel', me.ulp);
  const ulpCtl = AUTH.isSup() ? `<select class="in" id="ulpSel" style="min-height:40px;width:auto" aria-label="Pilih ULP">${['SEMUA', ...ULPS.map(u => u.name)].map(u => `<option value="${u}" ${u === ulpSel ? 'selected' : ''}>${u === 'SEMUA' ? 'Semua ULP' : 'ULP ' + titleCase(u)}</option>`).join('')}</select>` : '';
  const yN = L.length, vN = cnt(ST.BARU), hN = cnt(ST.TUGAS) + cnt(ST.PROSES);
  const perCtl = `<div class="seg" role="group" aria-label="Periode">${[['today', 'Hari ini'], ['d7', '7 hari'], ['d30', '30 hari'], ['all', 'Semua']].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-per="${k}">${l}</button>`).join('')}</div>`;
  $('#main').innerHTML = `
  ${AUTH.isGuest() ? `<div class="infobox" style="margin:0 0 12px">Anda memakai <b>Mode Tamu</b> — semua fitur bisa dicoba tanpa akun. Data tersimpan hanya di perangkat ini. Lihat <a href="#" id="dHelp">Panduan</a>.</div>` : ''}
  ${UI.ph('Dasbor Rekap Data Masuk', `${AUTH.peran()} · ${esc(me.nama)} · ${fmtDT(Date.now())}`, perCtl + ulpCtl)}
  <div class="flow">
   <div class="st" style="--c:#22d3ee"><span class="lb">TAHAP 1 · AWAL</span><h3>Yantek — Entri Gangguan</h3><p>Pelanggan, GPS, jenis gangguan, foto before &amp; BA</p><span class="n">${yN}</span></div>
   <div class="st" style="--c:#facc15"><span class="lb">TAHAP 2 · TENGAH</span><h3>Pengawas — Verifikasi</h3><p>Verifikasi laporan &amp; tugaskan ke Harmet</p><span class="n">${vN}</span></div>
   <div class="st" style="--c:#a78bfa"><span class="lb">TAHAP 3 · AKHIR</span><h3>Harmet — Pemeliharaan</h3><p>GPS verifikasi, perbaikan, foto after &amp; BA</p><span class="n">${hN}</span></div>
  </div>
  <div class="kpis" style="margin-top:12px">
   <div class="kpi" style="--c:#38bdf8"><span>Total Data Masuk</span><b>${fmtN(L.length)}</b></div>
   <div class="kpi" style="--c:#ef4444"><span>Menunggu Sinkron</span><b>${fmtN(pend)}</b></div>
   <div class="kpi" style="--c:#f59e0b"><span>Gangguan Terbuka</span><b>${fmtN(cnt(ST.BARU) + cnt(ST.TUGAS))}</b></div>
   <div class="kpi" style="--c:#a78bfa"><span>Proses Harmet</span><b>${fmtN(cnt(ST.PROSES))}</b></div>
   <div class="kpi" style="--c:#22c55e"><span>Selesai Diperbaiki</span><b>${fmtN(cnt(ST.SELESAI))}</b></div>
  </div>
  ${role === 'pengawas' && AUTH.isAdmin() ? unitHTML(all, cut) : ''}
  ${role === 'pengawas' && SYNC.url() ? timHTML() : ''}
  <div class="row" style="margin:14px 0">
   ${role !== 'harmet' ? '<button class="btn pri" id="dNew">+ Entri Gangguan</button>' : '<button class="btn pri" id="dTask">Buka Daftar Tugas</button>'}
   ${AUTH.isSup() ? '<button class="btn ok" id="dXls">Download Excel (.xlsx) + Gambar</button>' : ''}
  </div>
  <div class="grid g2">
   <div class="card"><h3 style="font-size:16px">Rekap per Jenis Gangguan</h3><div class="chartbox"><canvas id="chJ"></canvas></div></div>
   <div class="card"><h3 style="font-size:16px">Persentase Status Penanganan</h3><div class="chartbox"><canvas id="chS"></canvas></div></div>
  </div>
  ${AUTH.isSup() && role === 'pengawas' ? `<div class="card" style="margin-top:12px" id="probCard"><h3 style="font-size:16px">Analitik Probabilistik — Rasio Gangguan per Merek Meter</h3><p class="muted small" style="margin:4px 0 10px">Laju gangguan per 10.000 meter terpasang (populasi dari database DIL yang dimuat) dengan interval kepercayaan Wilson 95%. Batang terang = estimasi, bayangan = rentang ketidakpastian.</p><div class="prob" id="prob"></div><div class="row small muted" style="margin-top:10px" id="probMeta"></div><div style="margin-top:10px"><button class="btn sm pri" id="goAn">Buka Analitik Lengkap →</button></div></div>` : ''}
  <div class="card" style="margin-top:12px"><div class="row"><h3 style="font-size:16px" class="grow">Peta Sebaran Gangguan</h3><span class="muted small" id="mapInfo"></span></div><div id="map" class="mapbox"><div class="empty" style="border:0">Peta memerlukan koneksi internet (OpenStreetMap). <button class="btn sm" id="mapLoad">Tampilkan peta</button></div></div></div>
  <div class="ph" style="margin-top:18px"><div><h2 style="font-size:19px">Data Masuk Terbaru</h2></div><button class="btn sm" id="dAll">Lihat semua</button></div>
  <div class="list" id="recent">${L.slice(0, 8).map(itemHTML).join('') || '<div class="empty">Belum ada data. Laporan dari Yantek akan tampil di sini.</div>'}</div>`;
  bindOpen($('#recent'));
  $$('[data-per]').forEach(b => b.onclick = () => { LS.set('dashPer', b.dataset.per); UI.rerender(); });
  $('#dHelp') && ($('#dHelp').onclick = ev => { ev.preventDefault(); UI.go('panduan'); });
  $('#mapLoad').onclick = () => renderMap(L);
  if (NET.online() && LS.get('autoMap', true)) setTimeout(() => { if (UI.view === 'dash' && $('#mapLoad')) renderMap(L); }, 300);
  $$('[data-unit]').forEach(b => b.onclick = () => { LS.set('ulpSel', b.dataset.unit); UI.rerender(); UI.refreshCounts(); });
  $('#ulpSel') && ($('#ulpSel').onchange = e => { LS.set('ulpSel', e.target.value); UI.rerender(); UI.refreshCounts(); });
  $('#dNew') && ($('#dNew').onclick = () => UI.go('entri'));
  $('#dTask') && ($('#dTask').onclick = () => UI.go('tugas'));
  $('#dAll').onclick = () => UI.go('riwayat');
  $('#dXls') && ($('#dXls').onclick = () => exportExcel(L));
  // grafik
  try {
    if (!self.Chart) await CUST.loadScript('lib/chart.min.js');
    if (UI.view !== 'dash') return;
    chartTheme();
    const jc = JENIS.map(j => [j, L.filter(e => e.jenis === j).length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const cj = $('#chJ'), cs = $('#chS'); if (!cj || !cs) return;
    UI.charts.push(new Chart(cj, { type: 'bar', data: { labels: jc.length ? jc.map(x => x[0]) : ['Belum ada data'], datasets: [{ data: jc.length ? jc.map(x => x[1]) : [0], backgroundColor: '#22d3ee', borderRadius: 6 }] }, options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { precision: 0 } } } } }));
    const sts = [ST.BARU, ST.TUGAS, ST.PROSES, ST.SELESAI, ST.TUTUP], col = ['#f59e0b', '#a78bfa', '#38bdf8', '#22c55e', '#64748b'];
    const sv = sts.map(s => cnt(s)); const tot = sv.reduce((a, b) => a + b, 0);
    UI.charts.push(new Chart(cs, { type: 'doughnut', data: { labels: sts.map((s, i) => `${s} (${tot ? Math.round(sv[i] / tot * 100) : 0}%)`), datasets: [{ data: tot ? sv : [1], backgroundColor: tot ? col : ['#1f3a70'], borderWidth: 0 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: innerWidth < 700 ? 'bottom' : 'right', labels: { boxWidth: 12 } }, tooltip: { enabled: !!tot } } } }));
  } catch (e) { console.warn(e); }
  if ($('#prob')) { renderProb(L); $('#goAn').onclick = () => UI.go('analitik'); }
};
function wilson(k, n, z = 1.96) { if (!n) return [0, 0, 0]; const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [p, Math.max(0, (c - m) / d), (c + m) / d]; }
function renderProb(L) {
  const pop = CUST.countBy('merek'); const g = {};
  L.filter(e => e.jenis !== 'Tidak ada gangguan/Normal' && e.merek).forEach(e => g[e.merek] = (g[e.merek] || 0) + 1);
  const rows = Object.keys(g).map(m => { const n = pop[m] || 0; const [p, lo, hi] = wilson(g[m], n); return { m, k: g[m], n, p, lo, hi }; }).filter(r => r.n > 0).sort((a, b) => b.p - a.p).slice(0, 8);
  const mx = Math.max(...rows.map(r => r.hi), 1e-9);
  $('#prob').innerHTML = rows.length ? rows.map(r => `<div class="pr"><b>${esc(r.m)}</b><div class="tr"><u style="left:${r.lo / mx * 100}%;width:${(r.hi - r.lo) / mx * 100}%"></u><i style="width:${r.p / mx * 100}%"></i></div><span>${(r.p * 1e4).toFixed(2).replace('.', ',')} /10rb <span class="muted">(${r.k}/${fmtN(r.n)})</span></span></div>`).join('') : '<div class="muted small">Belum cukup data gangguan dengan merek meter yang cocok di database yang dimuat.</div>';
  const done = L.filter(e => e.status === ST.SELESAI && e.selesaiAt && e.createdAt);
  const hrs = done.map(e => (e.selesaiAt - e.createdAt) / 36e5).sort((a, b) => a - b);
  const med = hrs.length ? hrs[Math.floor(hrs.length / 2)] : null; const sla = hrs.length ? hrs.filter(h => h <= 24).length / hrs.length : null;
  $('#probMeta').innerHTML = `<span class="chip">Median penyelesaian: <b>${med == null ? '—' : med.toFixed(1).replace('.', ',') + ' jam'}</b></span><span class="chip">Selesai ≤ 24 jam: <b>${sla == null ? '—' : Math.round(sla * 100) + '%'}</b></span><span class="chip">Populasi DB: <b>${fmtN(CUST.total())}</b> meter</span>`;
}


/* ---------- ANALITIK (v2.1) ---------- */
const pct = (v, d = 0) => (v * 100).toFixed(d).replace('.', ',') + '%';
const per10k = v => (v * 1e4).toFixed(2).replace('.', ',');
VIEWS.analitik = async () => {
  const all = await ENT.all(); const per = LS.get('anPer', 'd30'); const sf = LS.get('anSec', 'kec');
  const cut = { d7: Date.now() - 7 * 864e5, d30: Date.now() - 30 * 864e5, d90: Date.now() - 90 * 864e5, all: 0 }[per] || 0;
  const L = ENT.scope(all).filter(e => !e.deleted && e.createdAt >= cut); const F = L.filter(AN.fault);
  NLP.train(ENT.scope(all));
  const pop = CUST.total(); const R = STAT.rate(F.length, Math.max(1, pop)); const T = AN.trend(ENT.scope(all), 30); const fc7 = T.H.fc.reduce((a, b) => a + b, 0);
  const K = AN.sla(L); const S = AN.sectors(L, sf); const hot = S.rows.filter(r => r.flag === 'HOTSPOT').length;
  const agree = L.filter(e => e.ai && e.ai.jenis); const acc = agree.length ? agree.filter(e => e.ai.jenis === e.jenis).length / agree.length : null;
  const perCtl = `<div class="seg" role="group" aria-label="Periode">${[['d7', '7 hari'], ['d30', '30 hari'], ['d90', '90 hari'], ['all', 'Semua']].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-aper="${k}">${l}</button>`).join('')}</div>`;
  const ki = (ic, c, lb, v, sub) => `<div class="kpi kx" style="--c:${c}"><i class="ki">${ic}</i><span>${lb}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  $('#main').innerHTML = `
  ${UI.ph('Analitik Probabilistik & Sektor', `Model statistik Bayesian · dihitung di perangkat · ${fmtN(L.length)} tiket · populasi ${fmtN(pop)} meter`, perCtl + '<button class="btn sm" id="anPrint">Cetak / PDF</button>')}
  ${L.length < 8 ? `<div class="infobox" style="margin:0 0 12px">Data masih sedikit (${L.length} tiket) sehingga interval ketidakpastian lebar.</div>` : ''}
  <div class="kpis">
   ${ki('⚡', '#ef4444', 'Gangguan (periode)', fmtN(F.length), `${fmtN(L.length - F.length)} normal/akses`)}
   ${ki('∑', '#22d3ee', 'Laju gangguan', per10k(R.p) + ' <em>/10rb</em>', `IK 95%: ${per10k(R.lo)}–${per10k(R.hi)}`)}
   ${ki('↗', '#a78bfa', 'Prakiraan 7 hari', fmtN(Math.round(fc7)), 'model Holt (tren)')}
   ${ki('⏱', '#22c55e', 'P(selesai ≤ 24 jam)', K.n ? pct(K.at(24)) : '—', K.med != null ? `median ${K.med.toFixed(1).replace('.', ',')} jam` : 'Kaplan–Meier')}
   ${ki('◎', '#f59e0b', 'Sektor hotspot', fmtN(hot), 'uji Poisson p < 0,01')}
   ${ki('🧠', '#38bdf8', 'Akurasi NLP', acc == null ? '—' : pct(acc), `${fmtN(NLP.model ? NLP.model.n : 0)} catatan dipelajari`)}
  </div>
  <div class="grid g2" style="margin-top:12px">
   <div class="card"><h3 class="ct">Tren Harian & Prakiraan 7 Hari</h3><p class="muted small cs">Holt exponential smoothing dengan pita prediksi 95%.</p><div class="chartbox"><canvas id="anTr"></canvas></div></div>
   <div class="card"><h3 class="ct">Peluang Tiket Selesai (Kaplan–Meier)</h3><p class="muted small cs">Tiket yang masih terbuka dihitung sebagai data tersensor.</p><div class="chartbox"><canvas id="anKm"></canvas></div>
    <div class="row small" style="margin-top:8px">${[24, 48, 72].map(h => `<span class="chip">≤ ${h} jam: <b>${K.n ? pct(K.at(h)) : '—'}</b></span>`).join('')}</div></div>
  </div>
  <div class="card" style="margin-top:12px"><div class="row"><h3 class="ct grow">Analitik Sektor — Deteksi Hotspot</h3><div class="seg" role="group" aria-label="Sektor">${[['ulp', 'ULP'], ['kec', 'Kecamatan'], ['kel', 'Kelurahan'], ['gardu', 'Gardu']].map(([k, l]) => `<button class="${sf === k ? 'on' : ''}" data-sec="${k}">${l}</button>`).join('')}</div></div>
   <p class="muted small cs">Jumlah gangguan dibanding nilai harapan (proporsional populasi meter). Risiko relatif (RR) &gt; 1 = lebih rawan. p-value dari uji Poisson satu sisi; laju disusutkan dengan empirical-Bayes agar sektor kecil tidak menyesatkan.</p>
   <div class="tblw"><table class="tbl"><thead><tr><th>Sektor</th><th>Gangguan</th><th>Populasi</th><th>Harapan</th><th>RR</th><th>Laju EB /10rb</th><th>p-value</th><th>Status</th></tr></thead><tbody>
   ${S.rows.slice(0, 15).map(r => `<tr><td><b>${esc(titleCase(r.k))}</b></td><td>${r.x}</td><td>${r.n ? fmtN(r.n) : '—'}</td><td>${r.E.toFixed(1).replace('.', ',')}</td><td><span class="rr" style="--w:${Math.round(Math.min(60, r.rr * 15))}px;--rc:${r.rr >= 2 ? '#ef4444' : r.rr >= 1.25 ? '#f59e0b' : '#22c55e'}">${r.rr.toFixed(2).replace('.', ',')}</span></td><td>${r.eb != null ? per10k(r.eb) : '—'}</td><td>${r.pv < 0.001 ? '&lt;0,001' : r.pv.toFixed(3).replace('.', ',')}</td><td><span class="badge ${r.flag === 'HOTSPOT' ? 'b-pend' : r.flag === 'WASPADA' ? 'b-baru' : 'b-sync'}">${r.flag}</span></td></tr>`).join('') || '<tr><td colspan="8" class="muted">Belum ada data gangguan pada periode ini.</td></tr>'}
   </tbody></table></div></div>
  <div class="grid g2" style="margin-top:12px">
   <div class="card"><h3 class="ct">Risiko per Merek Meter (Bayesian)</h3><p class="muted small cs">Rata-rata posterior Beta (prior Jeffreys) + interval kredibel 95%, per 10.000 meter.</p><div class="prob wide" id="anBr"></div></div>
   <div class="card"><h3 class="ct">Risiko per Usia Meter (Tahun Tera)</h3><p class="muted small cs">Meter tua umumnya lebih rawan — diuji dari data Anda.</p><div class="prob wide" id="anAg"></div></div>
  </div>
  <div class="card" style="margin-top:12px"><h3 class="ct">Uji Mesin NLP Bahasa Indonesia</h3><p class="muted small cs">Tulis catatan lapangan bebas (boleh singkatan: <i>tdk, gk, blm, konslet</i>). Mesin mengenali jenis gangguan, tingkat urgensi K3, dan menyarankan tindakan Harmet. Model Naive Bayes belajar otomatis dari catatan yang sudah diverifikasi.</p>
   <textarea class="in" id="anNlp" rows="2" placeholder="Misalnya: kwh tdk nyala, terminal bau hangus ada percikan api">kwh tdk nyala, terminal bau hangus ada percikan api</textarea><div id="anNlpOut"></div></div>`;
  $$('[data-aper]').forEach(b => b.onclick = () => { LS.set('anPer', b.dataset.aper); UI.rerender(); });
  $$('[data-sec]').forEach(b => b.onclick = () => { LS.set('anSec', b.dataset.sec); UI.rerender(); });
  $('#anPrint').onclick = () => print();
  const barList = (rows, lab) => { const mx = Math.max(...rows.map(r => r.hi), 1e-9); return rows.length ? rows.map(r => `<div class="pr"><b>${esc(lab(r))}</b><div class="tr"><u style="left:${r.lo / mx * 100}%;width:${(r.hi - r.lo) / mx * 100}%"></u><i style="width:${r.p / mx * 100}%"></i></div><span>${per10k(r.p)} <span class="muted">(${r.k}/${fmtN(r.n)})${r.rr ? ' · RR ' + r.rr.toFixed(1).replace('.', ',') : ''}</span></span></div>`).join('') : '<div class="muted small">Belum cukup data.</div>'; };
  $('#anBr').innerHTML = barList(AN.brands(L).slice(0, 8), r => r.m);
  $('#anAg').innerHTML = barList(AN.ages(L).filter(r => r.n), r => r.label);
  const nl = () => $('#anNlpOut').innerHTML = nlpHTML(NLP.analyze($('#anNlp').value), true); $('#anNlp').oninput = nl; nl();
  try {
    if (!self.Chart) await CUST.loadScript('lib/chart.min.js'); if (UI.view !== 'analitik') return; chartTheme();
    const labs = T.labels.concat(T.fl), n = T.y.length, pad = Array(n - 1).fill(null);
    UI.charts.push(new Chart($('#anTr'), { type: 'line', data: { labels: labs, datasets: [
      { label: 'Aktual', data: T.y, borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,.15)', fill: true, tension: .3, pointRadius: 2 },
      { label: 'Prakiraan', data: pad.concat([T.y[n - 1]], T.H.fc), borderColor: '#a78bfa', borderDash: [6, 4], tension: .3, pointRadius: 2 },
      { label: 'Batas atas 95%', data: pad.concat([T.y[n - 1]], T.H.hi), borderColor: 'transparent', backgroundColor: 'rgba(167,139,250,.18)', fill: '+1', pointRadius: 0 },
      { label: 'Batas bawah 95%', data: pad.concat([T.y[n - 1]], T.H.lo), borderColor: 'transparent', pointRadius: 0, fill: false }] },
      options: { maintainAspectRatio: false, plugins: { legend: { labels: { boxWidth: 12, filter: i => i.datasetIndex < 2 } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { ticks: { maxTicksLimit: 8 } } } } }));
    const st = K.steps.map(([t, s]) => ({ x: t, y: 1 - s })); if (st.length) st.push({ x: Math.max(72, st[st.length - 1].x), y: st[st.length - 1].y });
    UI.charts.push(new Chart($('#anKm'), { type: 'line', data: { datasets: [{ label: 'P(selesai)', data: st, stepped: true, borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,.15)', fill: true, pointRadius: 0 }] }, options: { maintainAspectRatio: false, parsing: true, plugins: { legend: { display: false } }, scales: { x: { type: 'linear', min: 0, max: Math.max(72, ...st.map(p => p.x)), title: { display: true, text: 'jam sejak entri' } }, y: { min: 0, max: 1, ticks: { callback: v => Math.round(v * 100) + '%' } } } } }));
  } catch (e) { console.warn(e); }
};
function chartTheme() { const lt = document.documentElement.dataset.theme === 'light'; Chart.defaults.color = lt ? '#334155' : '#c7d6f5'; Chart.defaults.borderColor = lt ? 'rgba(100,116,139,.22)' : 'rgba(80,110,170,.25)'; Chart.defaults.font.family = '"Segoe UI",Roboto,Arial,sans-serif'; }
function nlpHTML(s, full) {
  if (!s) return '<div class="muted small" style="margin-top:8px">Belum ada kata kunci yang dikenali.</div>';
  const uc = { TINGGI: 'b-pend', SEDANG: 'b-baru', RENDAH: 'b-sync' }[s.urgency];
  const bar = (l, p, on) => `<div class="nb${on ? ' on' : ''}"><span>${esc(l)}</span><i><u style="width:${Math.round(p * 100)}%"></u></i><b>${Math.round(p * 100)}%</b></div>`;
  return `<div class="aibox nlp"><div class="row"><b class="grow">🧠 Saran NLP: ${esc(s.jenis)}</b><span class="badge ${uc}">Urgensi ${s.urgency}</span></div>
   ${bar(s.jenis, s.p, true)}${s.alt.map(a => bar(a[0], a[1])).join('')}
   ${s.keywords.length ? `<div class="small" style="margin-top:6px">Kata kunci: ${s.keywords.map(k => `<span class="tag">${esc(k)}</span>`).join(' ')}</div>` : ''}
   ${s.urgency === 'TINGGI' ? `<div class="small" style="margin-top:6px;color:#fca5a5"><b>⚠ Potensi bahaya K3</b> (${s.urgentWords.map(esc).join(', ')}) — prioritaskan penanganan.</div>` : ''}
   ${full ? `<div class="small" style="margin-top:6px"><b>Saran tindakan:</b><ol style="margin:4px 0 0;padding-left:20px">${s.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ol></div>` : ''}
   <div class="small muted" style="margin-top:4px">${s.usedNB ? `Aturan pakar + Naive Bayes (${fmtN(s.learned)} catatan)` : 'Aturan pakar + normalisasi bahasa'}</div></div>`;
}
/* ---------- ENTRI YANTEK ---------- */
let F = null;
function infoDb() {
  const el = $('#eDbInfo'); if (!el) return;
  const dbn = CUST.total(); el.textContent = dbn ? `Database lokal siap: ${fmtN(dbn)} pelanggan (${CUST.loaded().map(s => ulpBy(s).name).join(', ')}) · offline · IDPEL/No. meter dicari otomatis di semua ULP; data selain koordinat terisi otomatis` : 'Database pelanggan belum ada di perangkat ini. Data pelanggan bisa diisi manual di bawah.';
}
function draftKey() { return 'draft_' + AUTH.me.username; }
function newDraft() { return { cust: null, gps: null, jenis: '', kunj: '', catatan: '', hp: '', noGgn: '', foto: { before: null, ba: null }, t0: Date.now() }; }
function saveDraft() { try { LS.set(draftKey(), F); } catch (e) { try { const c = { ...F, foto: { before: null, ba: null } }; LS.set(draftKey(), c); } catch (e2) { } } }
VIEWS.entri = async (arg) => {
  F = LS.get(draftKey(), null) || newDraft(); if (!F.foto) F.foto = { before: null, ba: null }; if (F.gps && F.gps.sim) F.gps = null;
  if (!F.isi || F.isi.v !== 2) F.isi = F.cust ? isiDari(F.cust) : { v: 2 };
  if (arg && arg.cust) { F.cust = arg.cust; F.isi = isiDari(arg.cust); saveDraft(); }
  const me = AUTH.me; ENT._jm = {}; for (const e of (await IDB.all('entries')).sort((a, b) => a.createdAt - b.createdAt)) if (e.jmeter) ENT._jm[e.idpel] = e.jmeter;
  $('#main').innerHTML = `
  ${UI.ph('Entri Gangguan', `${esc(me.nama)} · ${AUTH.peran()} · ULP ${esc(titleCase(me.ulp))} · <span id="eClock">${fmtDT(Date.now())}</span>`, '<button class="btn sm ghost" id="eReset">Kosongkan</button>')}
  <div class="step" id="s2"><h3><i>1</i>Data Meter Pelanggan</h3>
   <div class="f2">
    <div><label class="f" for="i_idpel">IDPEL *</label><div class="row" style="flex-wrap:nowrap"><input class="in grow" id="i_idpel" data-isi="idpel" inputmode="numeric" maxlength="12" placeholder="12 digit" autocomplete="off"><button class="btn" id="eQBtn" title="Cari">Cari</button></div></div>
    <div><label class="f" for="i_nokwh">No. Meter <span class="muted small">(opsional · ketik / pindai)</span></label><div class="row" style="flex-wrap:nowrap"><input class="in grow" id="i_nokwh" data-isi="nokwh" inputmode="numeric" placeholder="11 digit" autocomplete="off">${TOMBOL_PINDAI('eScan')}</div><div class="small muted" data-ubah="nokwh"></div></div>
   </div>
   <div class="res hide" id="eSar"></div>
   <div id="eStat" class="small" style="margin-top:8px"></div>
   <div class="f2">
    <div><label class="f" for="i_merek">Merek kWh meter</label><button type="button" class="in pil" id="i_merek" data-pil="merek"></button><div class="small muted" data-ubah="merek"></div></div>
    <div><label class="f" for="i_tahun">Tahun meter</label><button type="button" class="in pil" id="i_tahun" data-pil="tahun"></button><div class="small muted" data-ubah="tahun"></div></div>
   </div>
   <label class="f">Jenis meter <span class="muted small">(opsional)</span></label><div class="chips" id="eJm">${JENIS_METER.map(j => `<button type="button" class="opt" data-jm="${esc(j)}">${esc(j)}</button>`).join('')}<button type="button" class="opt lain" id="eJmX">Lainnya…</button></div>
   <label class="f">Jenis pelanggan <span class="muted small">(opsional)</span></label><div class="chips" id="eJl">${['PRABAYAR', 'PASCABAYAR'].map(j => `<button type="button" class="opt" data-jl="${j}">${j}</button>`).join('')}</div><div class="small muted" data-ubah="jenis"></div>
   <div id="eDup"></div></div>
  <div class="step" id="s3"><h3><i>2</i>Koordinat GPS Lapangan *</h3>
   <p class="muted small" style="margin:0 0 8px">Wajib diambil di lokasi pelanggan memakai GPS satelit perangkat. Berdiri di area terbuka; aplikasi menunggu sampai posisi presisi (±10 m atau lebih baik).</p>
   <div class="row"><button class="btn pri" id="eGps">Ambil GPS Satelit</button></div>
   <div id="eGpsOut"></div></div>
  <div class="step" id="s4"><h3><i>3</i>Jenis Gangguan *</h3>
   <input class="in" id="eJCari" placeholder="Cari jenis gangguan… (mis. token, display, terbakar)" autocomplete="off" style="margin-bottom:8px">
   <div id="eJenis"></div>
   <label class="f">Status kunjungan <span class="muted small">(opsional)</span></label><div class="chips" id="eKunj">${KUNJ.map(j => `<button type="button" class="opt" data-k="${esc(j)}">${esc(j)}</button>`).join('')}<button type="button" class="opt lain" id="eKX">Lainnya…</button></div>
   <label class="f" for="eCat">Catatan <span class="muted small">(opsional · pilih atau ketik)</span></label><div class="chips" id="eFr" style="margin-bottom:8px"></div><textarea class="in" id="eCat" rows="2" placeholder="Pilih di atas atau ketik kondisi lapangan"></textarea>
   <div id="eAi"></div>
   <details style="margin-top:10px"><summary class="small muted" style="cursor:pointer">Info tambahan (opsional): No. HP pelanggan, nomor laporan</summary><div class="f2">
    <div><label class="f" for="eHp">No. HP pelanggan</label><input class="in" id="eHp" inputmode="tel" placeholder="08xxxxxxxxxx"></div>
    <div><label class="f" for="eNo">Nomor gangguan / laporan</label><input class="in" id="eNo" placeholder="mis. APKT/123456"></div></div></details></div>
  <div class="step" id="s5"><h3><i>4</i>Foto Temuan (Before) &amp; BA Gangguan</h3>
   <div class="photos"><div class="pbox" data-ph="before"></div><div class="pbox" data-ph="ba"></div></div>
   <p class="muted small">Foto dikompresi otomatis (±150 KB) dan diberi cap waktu, GPS &amp; IDPEL.</p>
   <div class="err" id="eErr"></div>
   <button class="btn pri blk" id="eSave">Simpan &amp; Kirim ke Pengawas</button></div>`;
  const clock = setInterval(() => { const c = $('#eClock'); if (c) c.textContent = fmtDT(Date.now()); else clearInterval(clock); }, 15000);
  const KOL = ['idpel', 'nokwh'];
  const kunci = () => !!F.cust && !F.koreksi; // hanya IDPEL yang terkunci; isian lain langsung bisa dipilih ulang sesuai lapangan
  const tandaUbah = () => $$('#s2 [data-ubah]').forEach(d => { const k = d.dataset.ubah, a = asal(k), v = String(F.isi[k] || '').trim(); d.textContent = a && v && a.toUpperCase() !== v.toUpperCase() ? `Diubah sesuai lapangan · di database: ${a}` : ''; });
  const asal = k => !F.cust ? '' : k === 'jenis' ? layananDari(F.cust.jenis) : String(F.cust[k] || '').trim();
  const isiForm = () => {
    for (const k of KOL) { const el = $('#i_' + k); el.value = F.isi[k] || ''; el.readOnly = k === 'idpel' && kunci(); el.classList.toggle('kunci', el.readOnly); }
    $$('#s2 [data-pil]').forEach(b => { const v = F.isi[b.dataset.pil]; b.innerHTML = `<span>${v ? esc(v) : 'Pilih ' + (b.dataset.pil === 'merek' ? 'merek' : 'tahun')}</span>`; b.classList.toggle('kosong', !v); });
    $$('#eJm .opt[data-jm]').forEach(b => b.classList.toggle('sel', b.dataset.jm === F.isi.jmeter));
    const jx = F.isi.jmeter && !JENIS_METER.includes(F.isi.jmeter); $('#eJmX').textContent = jx ? F.isi.jmeter : 'Lainnya…'; $('#eJmX').classList.toggle('sel', !!jx);
    $$('#eJl .opt').forEach(b => b.classList.toggle('sel', b.dataset.jl === F.isi.jenis));
    tandaUbah();
    const st = $('#eStat'), dg = String(F.isi.idpel || '').replace(/\D/g, '');
    st.innerHTML = F.cust ? `<span class="badge b-sync">✓ Ditemukan di database${F.cust.src === 'MANUAL' ? ' (input petugas)' : F.cust.src === 'EDIT' ? ' (sudah dikoreksi)' : ' DIL'} · ULP ${esc(titleCase(F.cust.ulp || me.ulp))}</span> ${F.koreksi ? '' : '<button class="btn sm ghost" id="eKor">Koreksi IDPEL</button>'} <button class="btn sm ghost" id="eGanti">Ganti pelanggan</button><div class="muted" style="margin-top:4px">Tidak sesuai kondisi lapangan? Ketuk isiannya lalu pilih yang benar.</div>`
      : dg.length === 12 ? '<span class="badge b-baru">Tidak ada di database</span> <span class="muted">Lengkapi data meter di bawah secara manual — tersimpan &amp; ikut tersinkron.</span>'
      : `<span class="muted" id="eDbInfo">${CUST.total() ? `Database ${fmtN(CUST.total())} pelanggan siap offline. Ketik IDPEL atau No. meter / pindai barcode — data terisi otomatis.` : 'Database pelanggan belum ada di perangkat ini; data meter diisi manual.'}</span>`;
    const k = $('#eKor'); if (k) k.onclick = () => { F.koreksi = true; saveDraft(); isiForm(); $('#i_idpel').focus(); };
    const g = $('#eGanti'); if (g) g.onclick = () => { F.cust = null; F.koreksi = false; F.isi = { v: 2 }; saveDraft(); isiForm(); drawJenis(); $('#i_idpel').focus(); };
    $('#s2').classList.toggle('done', /^\d{12}$/.test(dg));
    $('#eDup').innerHTML = ''; if (F.cust) ENT.all().then(all => { const open = all.filter(e => e.idpel === F.cust.idpel && [ST.BARU, ST.TUGAS, ST.PROSES].includes(e.status)); if (open.length && $('#eDup')) $('#eDup').innerHTML = `<div class="warnbox">Pelanggan ini masih punya ${open.length} tiket terbuka (${open.map(o => esc(o.noTiket)).join(', ')}). Pastikan bukan laporan ganda.</div>`; });
  };
  let tmr, tsr;
  const saran = v => { // daftar pilihan pelanggan sambil mengetik IDPEL / No. meter
    const r = $('#eSar'); if (!r) return; const L = F.cust || v.length < 4 ? [] : CUST.search(v, 8).slice(0, 8);
    r.classList.toggle('hide', !L.length); r.innerHTML = L.map((c, i) => `<div class="r" tabindex="0" data-i="${i}"><b>${esc(c.idpel)}</b><span>Meter ${esc(c.nokwh || '-')} · ${esc(c.merek || '-')} ${esc(c.tahun || '')} · ULP ${esc(titleCase(c.ulp || ''))}</span></div>`).join('');
    $$('.r', r).forEach(el => { const f = () => pick(L[+el.dataset.i]); el.onclick = f; el.onkeydown = e => e.key === 'Enter' && f(); });
  };
  const pick = c => { clearTimeout(tmr); clearTimeout(tsr); $('#eSar').classList.add('hide'); F.cust = c; F.koreksi = false; F.isi = isiDari(c); saveDraft(); isiForm(); drawJenis(); UI.toast('Data meter terisi otomatis dari database', 'ok'); };
  const tidakAda = no => { clearTimeout(tsr); $('#eSar').classList.add('hide'); F.cust = null; F.koreksi = false; const keep = { ...F.isi }; F.isi = { v: 2, ...keep, [no.length === 12 ? 'idpel' : 'nokwh']: no }; saveDraft(); isiForm(); };
  let seq = 0;
  const cari = async (no, paksa) => {
    if (F.cust) return; const my = ++seq;
    const ganda = CUST.semua(no); if (ganda.length > 1) return PINDAI.pilih(no, ganda, pick);
    let h = CUST.lookup(no); if (h) return pick(h);
    if (!paksa && no.length !== 12 && no.length !== 11) return;
    $('#eStat').innerHTML = '<span class="muted">Mencari di semua ULP…</span>';
    h = await CUST.lookupAll(no, (n, i, t) => { if (my === seq && $('#eStat')) $('#eStat').innerHTML = `<span class="muted">Membuka database ULP ${esc(titleCase(n))} (${i + 1}/${t})…</span>`; });
    if (my !== seq || !$('#i_idpel')) return;
    if (h) { const g = CUST.semua(no); return g.length > 1 ? PINDAI.pilih(no, g, pick) : pick(h); }
    tidakAda(no); UI.toast(`${no.length === 12 ? 'IDPEL' : 'No. meter'} ${no} tidak ada di database — isi manual`, 'bad');
  };
  $$('#s2 [data-isi]').forEach(el => el.oninput = () => {
    const k = el.dataset.isi; let v = el.value; v = v.replace(/\D/g, ''); if (v !== el.value) el.value = v;
    F.isi[k] = v; saveDraft(); tandaUbah(); if (!F.cust) { clearTimeout(tsr); tsr = setTimeout(() => saran(v), 250); }
    if ((k === 'idpel' || k === 'nokwh') && !F.cust) { clearTimeout(tmr); if ((k === 'idpel' && v.length === 12) || (k === 'nokwh' && v.length === 11)) tmr = setTimeout(() => cari(v), 60); else { const s = $('#eStat'); if (s && /^(Tidak|✓)/.test(s.textContent)) isiForm(); $('#s2').classList.toggle('done', /^\d{12}$/.test(F.isi.idpel || '')); } }
  });
  $('#i_idpel').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#eQBtn').click(); } };
  $('#i_nokwh').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const v = $('#i_nokwh').value; if (v.length >= 5) cari(v, true); } };
  $('#eQBtn').onclick = () => { const a = ($('#i_idpel').value || ''), b = ($('#i_nokwh').value || ''); if (a.length >= 5) cari(a, true); else if (b.length >= 5) cari(b, true); else UI.toast('Ketik IDPEL (12 digit) atau No. meter', 'bad'); };
  $('#eScan').onclick = () => PINDAI.meter('Pindai Barcode Meter', h => {
    if (!$('#i_nokwh')) return; if (h.list.length > 1) return PINDAI.pilih(h.no, h.list, pick);
    if (h.list.length) return pick(h.list[0]);
    if (F.cust) { F.cust = null; F.koreksi = false; F.isi = { v: 2 }; }
    UI.toast(`Meter ${h.no} belum ada di database — lengkapi IDPEL & data meter`, 'bad'); tidakAda(h.no); $('#i_idpel').focus();
  });
  const atur = (k, v) => { F.isi[k] = v; saveDraft(); isiForm(); if (k === 'jenis') drawJenis(); };
  $('#i_merek').onclick = () => pilihan({ judul: 'Merek kWh meter', opsi: daftarMerek(), nilai: F.isi.merek, ph: 'Cari atau ketik merek lain' }, v => atur('merek', v.toUpperCase()));
  $('#i_tahun').onclick = () => { const t = new Date().getFullYear(); pilihan({ judul: 'Tahun meter', opsi: Array.from({ length: 40 }, (_, i) => String(t - i)), nilai: F.isi.tahun, ph: 'Ketik tahun, mis. 1985', cek: v => /^(19|20)\d\d$/.test(v) && +v <= t ? '' : 'Tahun harus 4 digit, mis. 2019.', angka: true }, v => atur('tahun', v)); };
  $$('#eJm .opt[data-jm]').forEach(b => b.onclick = () => atur('jmeter', F.isi.jmeter === b.dataset.jm ? '' : b.dataset.jm));
  $('#eJmX').onclick = () => pilihan({ judul: 'Jenis meter lain', opsi: [], nilai: JENIS_METER.includes(F.isi.jmeter) ? '' : F.isi.jmeter, ph: 'Ketik jenis meter' }, v => atur('jmeter', v.toUpperCase()));
  $$('#eJl .opt').forEach(b => b.onclick = () => atur('jenis', F.isi.jenis === b.dataset.jl ? '' : b.dataset.jl));
  // GPS
  const drawGps = () => { $('#eGpsOut').innerHTML = gpsHTML(F.gps); $('#s3').classList.toggle('done', !!F.gps && F.gps.acc <= GPS_MAKS); };
  $('#eGps').onclick = async () => {
    const b = $('#eGps'); b.disabled = true; b.textContent = 'Mengunci satelit…';
    try { F.gps = await GPS.get((f, ms) => { $('#eGpsOut').innerHTML = gpsHTML(f, `Mengunci posisi satelit… ${Math.round(ms / 1000)} dtk · terbaik ±${f.acc} m`); }, 30000, 5); saveDraft(); drawGps(); UI.toast(F.gps.acc <= GPS_MAKS ? `Koordinat presisi ±${F.gps.acc} m tersimpan` : `Akurasi ±${F.gps.acc} m belum presisi — ambil ulang di area terbuka`, F.gps.acc <= GPS_MAKS ? 'ok' : 'bad'); }
    catch (e) { UI.toast(e.message, 'bad'); $('#eGpsOut').innerHTML = `<div class="warnbox">${esc(e.message)}</div>` + gpsHTML(F.gps); }
    finally { b.disabled = false; b.textContent = F.gps ? 'Ambil Ulang GPS' : 'Ambil GPS Satelit'; }
  };
  drawGps(); if (F.gps) $('#eGps').textContent = 'Ambil Ulang GPS';
  // jenis gangguan: sesuai jenis pelanggan + umum; kotak cari untuk menyaring
  const selJ = () => { $$('#eJenis .opt').forEach(b => b.classList.toggle('sel', b.dataset.j === F.jenis)); $$('#eKunj .opt[data-k]').forEach(b => b.classList.toggle('sel', b.dataset.k === F.kunj)); { const x = F.kunj && !KUNJ.includes(F.kunj); $('#eKX').textContent = x ? F.kunj : 'Lainnya…'; $('#eKX').classList.toggle('sel', !!x); } $('#s4').classList.toggle('done', !!F.jenis); };
  const drawJenis = () => {
    const L = F.isi.jenis || '', q = ($('#eJCari').value || '').trim().toLowerCase();
    const G = JENIS_GRUP.filter(g => !L || g[0] === L || g[0] === 'UMUM' || g[2].includes(F.jenis));
    $('#eJenis').innerHTML = G.map(([k, lab, J]) => { const j = J.filter(x => !q || x.toLowerCase().includes(q) || x === F.jenis); return j.length ? `<div class="small muted" style="margin:8px 0 6px"><b>${esc(lab)}</b></div><div class="chips">${j.map(x => `<button type="button" class="opt" data-j="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''; }).join('') || '<p class="muted small">Tidak ada yang cocok — pilih "Lainnya" lalu jelaskan di catatan.</p>';
    $$('#eJenis .opt').forEach(b => b.onclick = () => { F.jenis = b.dataset.j; saveDraft(); selJ(); ai(); }); selJ();
  };
  $('#eJCari').oninput = drawJenis;
  $('#eKX').onclick = () => pilihan({ judul: 'Status kunjungan lain', opsi: [], nilai: KUNJ.includes(F.kunj) ? '' : F.kunj, ph: 'Ketik status kunjungan' }, v => { F.kunj = v; saveDraft(); selJ(); });
  $$('#eKunj .opt[data-k]').forEach(b => b.onclick = () => { F.kunj = F.kunj === b.dataset.k ? '' : b.dataset.k; saveDraft(); selJ(); });
  $('#eHp').value = F.hp || ''; $('#eNo').value = F.noGgn || ''; $('#eCat').value = F.catatan || '';
  $('#eHp').oninput = e => { F.hp = e.target.value; saveDraft(); };
  $('#eNo').oninput = e => { F.noGgn = e.target.value; saveDraft(); };
  const ai = () => { const s = nlpSuggest(F.catatan); const box = $('#eAi'); if (!s) { box.innerHTML = ''; return; } box.innerHTML = nlpHTML(s, false) + `<div class="row" style="margin-top:6px">${F.jenis !== s.jenis ? '<button class="btn sm pri" id="eAiUse">Pakai saran: ' + esc(s.jenis) + '</button>' : '<span class="badge b-sync">✓ sesuai pilihan</span>'}</div>`; const u = $('#eAiUse'); if (u) u.onclick = () => { F.jenis = s.jenis; saveDraft(); drawJenis(); ai(); }; };
  let at; $('#eCat').oninput = e => { F.catatan = e.target.value; saveDraft(); clearTimeout(at); at = setTimeout(ai, 300); };
  frasaCepat($('#eFr'), $('#eCat'), ['Display mati total', 'Terminal gosong', 'Meter hangus', 'Token tidak bisa masuk', 'Kabel terkelupas', 'Segel putus', 'Rumah terkunci', 'Perlu ganti kWh meter']);
  isiForm(); drawJenis(); ai();
  // foto
  const drawPh = () => { $$('#s5 .pbox').forEach(b => { const k = b.dataset.ph; const lbl = k === 'before' ? 'Foto Awal (Before)' : 'Foto BA Gangguan'; b.innerHTML = F.foto[k] ? `<img src="${F.foto[k]}" alt=""><span class="cap">${lbl} · ganti</span>` : `<span>+ ${lbl}<br><small>ketuk untuk kamera</small></span>`; }); $('#s5').classList.toggle('done', !!F.foto.before); };
  $$('#s5 .pbox').forEach(b => b.onclick = () => camera(b.dataset.ph === 'before' ? 'before' : 'ba', stampLines(F), d => { F.foto[b.dataset.ph] = d; saveDraft(); drawPh(); }));
  drawPh();
  $('#eReset').onclick = async () => { if (await UI.confirm('Kosongkan seluruh isian form?', 'Kosongkan', 'bad')) { F = newDraft(); saveDraft(); UI.rerender(); } };
  $('#eSave').onclick = saveEntry;
  if (!F.cust && !F.isi.idpel) setTimeout(() => { const i = $('#i_idpel'); if (i && matchMedia('(pointer:fine)').matches) i.focus(); }, 50);
};
/* lembar pilihan: ketuk salah satu, atau ketik sendiri bila tidak menggambarkan kondisi lapangan */
function pilihan({ judul, opsi, nilai, ph, cek, angka }, simpan) {
  UI.modal(judul, `<div class="row" style="flex-wrap:nowrap"><input class="in grow" id="plQ" autocomplete="off" maxlength="${angka ? 4 : 40}" ${angka ? 'inputmode="numeric"' : ''} placeholder="${esc(ph)}" aria-label="${esc(ph)}"><button class="btn pri" id="plOk">Pakai</button></div><div class="err" id="plE"></div><div class="chips plL" id="plL" style="margin-top:10px"></div>${nilai ? '<button class="btn sm ghost" id="plX" style="margin-top:10px">Kosongkan isian ini</button>' : ''}`, (b, close) => {
    const q = $('#plQ', b), pakai = v => { close(); simpan(v); };
    const gambar = () => { const t = q.value.trim().toUpperCase(); const L = opsi.filter(o => !t || o.toUpperCase().includes(t)).slice(0, 80); $('#plL', b).innerHTML = L.map(o => `<button type="button" class="opt ${o === nilai ? 'sel' : ''}" data-p="${esc(o)}">${esc(o)}</button>`).join('') || (opsi.length ? '<span class="muted small">Tidak ada di daftar — tekan <b>Pakai</b> untuk memakai ketikan Anda.</span>' : ''); $$('[data-p]', b).forEach(x => x.onclick = () => pakai(x.dataset.p)); };
    const ok = () => { const v = q.value.trim(), e = !v ? 'Pilih dari daftar atau ketik dulu.' : cek ? cek(v) : ''; if (e) return $('#plE', b).textContent = e; pakai(v); };
    if (!opsi.length && nilai) q.value = nilai;
    q.oninput = () => { if (angka) q.value = q.value.replace(/\D/g, ''); $('#plE', b).textContent = ''; gambar(); }; q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
    $('#plOk', b).onclick = ok; if ($('#plX', b)) $('#plX', b).onclick = () => pakai(''); gambar(); if (!opsi.length) q.focus();
  });
}
/* merek terbanyak di database perangkat ini lebih dulu */
function daftarMerek() {
  const n = CUST.countBy('merek'); delete n['-']; delete n[''];
  const L = Object.keys(n).sort((a, b) => n[b] - n[a]); return L.concat(['HEXING', 'ITRON', 'SMARTMETER', 'SANXING', 'CONLOG', 'STAR', 'MELCOINDA', 'FUJI', 'EDMI', 'ACTARIS', 'SCHLUMBERGER', 'LANDIS+GYR'].filter(x => !n[x]));
}
/* kalimat siap pakai untuk catatan: ketuk = tambah, ketuk lagi = hapus; teks tetap bisa diedit */
function frasaCepat(box, ta, L) {
  const bagi = () => ta.value.split(/;\s*/).map(x => x.trim()).filter(Boolean), tanda = () => $$('.opt', box).forEach(b => b.classList.toggle('sel', bagi().includes(b.dataset.f)));
  box.innerHTML = L.map(x => `<button type="button" class="opt" data-f="${esc(x)}">${esc(x)}</button>`).join('');
  $$('.opt', box).forEach(b => b.onclick = () => { const a = bagi(), i = a.indexOf(b.dataset.f); if (i < 0) a.push(b.dataset.f); else a.splice(i, 1); ta.value = a.join('; '); ta.dispatchEvent(new Event('input')); }); ta.addEventListener('input', tanda); tanda();
}
const JENIS_METER = ['PIRINGAN', 'COUNTER / REGISTER', 'SEMI ELEKTRONIK', 'DIGITAL', 'AMI', 'AMR'];
const GPS_MAKS = 20; // meter: batas akurasi yang dianggap presisi
/* isian form dari data database (hanya kolom yang tampil; nama/alamat/tarif/wilayah/gardu ikut tersimpan di tiket dari database) */
function isiDari(c) { const t = (ENT._jm || {})[c.idpel]; return { v: 2, idpel: c.idpel || '', nokwh: c.nokwh || '', merek: c.merek || '', tahun: c.tahun ? String(c.tahun) : '', jenis: layananDari(c.jenis) || '', jmeter: c.jmeter || t || '' }; }
function stampLines(D) { const g = D.gps; return [`SIGAP-GM · ${AUTH.me.username} · ${fmtDT(Date.now())} WIB`, g ? `GPS ${g.lat}, ${g.lon} ±${g.acc} m` : 'GPS belum diambil', D.cust ? `IDPEL ${D.cust.idpel}${D.cust.nama ? ' · ' + D.cust.nama : ''}`.slice(0, 70) : D.isi && D.isi.idpel ? `IDPEL ${D.isi.idpel}${D.isi.nokwh ? ' · meter ' + D.isi.nokwh : ''}`.slice(0, 70) : (D.idpel ? `IDPEL ${D.idpel} · ${D.nama || ''}`.slice(0, 70) : '')].filter(Boolean); }
function gpsHTML(g, note) {
  if (!g) return `<p class="muted small" style="margin:8px 0 0">${note || 'Belum ada koordinat. Aktifkan GPS/Lokasi perangkat untuk hasil presisi (berfungsi tanpa internet).'}</p>`;
  const cls = g.acc <= 10 ? 'acc-good' : g.acc <= 30 ? 'acc-mid' : 'acc-bad';
  return `<div class="gps"><div><small>Latitude</small><b>${g.lat}</b></div><div><small>Longitude</small><b>${g.lon}</b></div><div><small>Akurasi</small><b class="${cls}">±${g.acc} m</b></div></div><div class="row small"><span class="muted">${note || ('Sumber: GPS perangkat · ' + fmtDT(g.at))}</span><a href="${mapsUrl(g.lat, g.lon)}" target="_blank" rel="noopener">Buka di Google Maps</a></div>${g.acc > 30 ? '<div class="warnbox">Akurasi rendah (&gt;30 m). Pindah ke area terbuka lalu ambil ulang untuk hasil presisi.</div>' : ''}`;
}
/* titik pelanggan dari kolom KOORDINAT X/Y di DIL (petunjuk lokasi; GPS lapangan tetap yang dipakai) */
function titikDIL(idpel) { const c = CUST.lookup(idpel), k = c && ((c.dil || c).ko || c.ko); if (!k) return null; const [lat, lon] = k.split(',').map(Number); return lat && lon ? { lat, lon, dil: true } : null; }
async function distanceTo(idpel, gps) {
  const rc = (await IDB.get('coords', idpel)) || titikDIL(idpel);
  if (!rc) return '<span class="muted">Belum ada koordinat referensi — akan dibuat dari GPS entri ini</span>';
  if (!gps) return `<span class="muted">${rc.dil ? 'Titik DIL' : 'Ref'}: ${rc.lat}, ${rc.lon} · ambil GPS untuk hitung jarak</span> · <a href="${mapsUrl(rc.lat, rc.lon)}" target="_blank" rel="noopener">Buka di Maps</a>`;
  const d = haversine(gps.lat, gps.lon, rc.lat, rc.lon);
  return `<b class="${d <= 50 ? 'acc-good' : d <= 200 ? 'acc-mid' : 'acc-bad'}">± ${km(d)}</b> dari ${rc.dil ? `<a href="${mapsUrl(rc.lat, rc.lon)}" target="_blank" rel="noopener">titik DIL</a>` : 'koordinat referensi'}${d > 200 ? ' — periksa kembali lokasi' : ''}`;
}
/* data meter yang tampil di form; kolom lain (nama, alamat, tarif/daya, wilayah, gardu) diambil dari database tanpa ditampilkan */
const ISI = [['idpel', 'IDPEL'], ['nokwh', 'No. meter'], ['merek', 'Merek kWh meter'], ['tahun', 'Tahun meter'], ['jenis', 'Jenis pelanggan']];
/* gabungkan isian dengan data database; perubahan/pelanggan baru disimpan sebagai koreksi/manual dan ikut tersinkron */
async function pelangganDariIsian(D) {
  let c = D.cust; const v = D.isi || {}; const id = String(v.idpel || '').replace(/\D/g, '');
  if (!/^\d{12}$/.test(id)) throw new Error('Langkah 1: IDPEL wajib 12 digit angka.');
  if (!c) { c = await CUST.lookupAll(id) || null; if (c) { D.cust = c; } } // diketik manual tetapi ternyata ada di database
  const base = c ? { ...c } : { idpel: id, nama: '', alamat: '', ulp: AUTH.me.ulp }; delete base.dil; delete base.src;
  const m = { ...base }; let ubah = !c;
  for (const [k] of ISI) {
    const lama = c && c[k] != null ? String(c[k]).trim() : ''; let x = String(v[k] == null ? '' : v[k]).trim();
    x = ['idpel', 'nokwh'].includes(k) ? x.replace(/\D/g, '') : x.toUpperCase();
    if (c && !x) x = lama; // kolom dikosongkan / tidak dipilih = tetap seperti database
    if (k === 'jenis' && c && layananDari(lama) === x) x = lama;
    m[k] = x; if (x !== lama) ubah = true;
  }
  if (m.tahun && (!c || m.tahun !== String(c.tahun || '')) && !/^(19|20)\d\d$/.test(m.tahun)) throw new Error('Langkah 1: tahun meter harus 4 digit, mis. 2019.');
  if (!ubah) return c;
  const dil = c && (c.src === 'DIL' || c.src === 'EDIT'); Object.assign(m, { src: dil ? 'EDIT' : 'MANUAL', by: AUTH.me.username, at: Date.now(), dirty: true }); if (c && !dil && c.at) m.createdAt = c.createdAt || c.at;
  await CUST.saveManual(m); return CUST.lookup(m.idpel) || m;
}
async function saveEntry() {
  const err = m => { $('#eErr').textContent = m; UI.toast(m, 'bad'); };
  if (!/^\d{12}$/.test(String((F.isi || {}).idpel || ''))) return err('Langkah 1: isi IDPEL 12 digit (atau pindai/ketik No. meter).');
  if (!F.gps) return err('Langkah 2: ambil koordinat GPS satelit di lokasi pelanggan.');
  if (F.gps.acc > 50) return err(`Langkah 2: akurasi GPS ±${F.gps.acc} m terlalu jauh. Pindah ke area terbuka lalu tekan "Ambil Ulang GPS".`);
  if (F.gps.acc > GPS_MAKS && !(await UI.confirm(`Akurasi GPS ±${F.gps.acc} m (belum presisi, idealnya ≤${GPS_MAKS} m). Tetap simpan?`, 'Tetap simpan'))) return;
  if (!F.jenis) return err('Langkah 3: pilih jenis gangguan.');
  if (F.jenis === 'Lainnya' && !(F.catatan || '').trim()) return err('Langkah 3: jelaskan kerusakannya di catatan.');
  if (F.hp && !/^(\+?62|0)8\d{7,12}$/.test(F.hp.replace(/[\s-]/g, ''))) return err('No. HP tidak valid (misalnya 081234567890).');
  if (!F.foto.before) return err('Langkah 4: ambil Foto Awal (Before).');
  const b = $('#eSave'); b.disabled = true; b.textContent = 'Menyimpan…';
  try {
    const c = await pelangganDariIsian(F); const e = await createEntry({ ...F, cust: c }, AUTH.me);
    F = newDraft(); saveDraft();
    UI.toast(NET.online() && SYNC.url() ? `Tersimpan ${e.noTiket} — menyinkron…` : `Tersimpan ${e.noTiket} — masuk antrean Menunggu Sinkron`, 'ok');
    UI.refreshCounts(); openDetail(e.id); UI.rerender();
  } catch (x) { err(/^Langkah/.test(x.message) ? x.message : 'Gagal menyimpan: ' + x.message); b.disabled = false; b.textContent = 'Simpan Entri'; }
}
async function createEntry(D, me, extra = {}) {
  const c = D.cust; const id = uid(); const now = Date.now();
  const e = { id, noTiket: ENT.newNo(c.ulp && ULPS.some(u => u.name === c.ulp) ? c.ulp : me.ulp), ulp: c.ulp && ULPS.some(u => u.name === c.ulp) ? c.ulp : me.ulp, createdAt: now, createdBy: me.username, createdByName: me.nama, createdRole: AUTH.role(),
    ulpPetugas: me.ulp, idpel: c.idpel, nokwh: c.nokwh || '', nama: c.nama || '', alamat: c.alamat || '', tarif: c.tarif || '', daya: c.daya || '', merek: c.merek || '', tahun: c.tahun || '', gardu: c.gardu || '', layanan: c.jenis || '', kel: c.kel || '', kec: c.kec || '', kab: c.kab || '', custSrc: c.src || 'DIL', jmeter: (D.isi && D.isi.jmeter) || '',
    hp: (D.hp || '').trim(), noGangguan: (D.noGgn || '').trim(), statusKunjungan: D.kunj || '', jenis: D.jenis, catatan: (D.catatan || '').trim(), ai: (s => s ? { jenis: s.jenis, p: Math.round(s.p * 1000) / 1000, urgency: s.urgency } : null)(nlpSuggest(D.catatan)),
    lat: D.gps.lat, lon: D.gps.lon, acc: D.gps.acc, gpsSim: !!D.gps.sim, gpsAt: D.gps.at,
    status: ST.BARU, fotoBefore: null, fotoBA: null, history: [{ at: now, by: me.username, act: 'Entri gangguan dibuat' }], ...extra };
  e.fotoBefore = D.foto.before ? await PHOTO.save(id, 'before', D.foto.before) : null;
  if (D.foto.ba) e.fotoBA = await PHOTO.save(id, 'ba', D.foto.ba);
  if (!(await IDB.get('coords', c.idpel))) await IDB.put('coords', { idpel: c.idpel, lat: e.lat, lon: e.lon, acc: e.acc, at: now, by: me.username, sim: e.gpsSim, dirty: true });
  await ENT.save(e);
  return e;
}
/* ---------- FORM DATA PELANGGAN (input manual / koreksi DIL) — semua kolom bisa diedit ---------- */
function manualCustomer(q, cb) { return custForm(null, q, cb); }
function custForm(c, q, cb) {
  const d = String(q || '').replace(/\D/g, ''); const isEdit = !!c; c = c || {};
  const U = ulpBy(c.ulp || AUTH.me.ulp); const u = CUST.ulps[U.slug] || Object.values(CUST.ulps)[0];
  const dl = (id, k) => u && u.D[k] ? `<datalist id="${id}">${u.D[k].slice(0, 3000).map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : '';
  const fld = (id, lab, val, extra = '') => `<div><label class="f" for="${id}">${lab}</label><input class="in" id="${id}" value="${esc(val == null ? '' : val)}" ${extra}></div>`;
  const src = c.src === 'DIL' || c.src === 'EDIT';
  UI.modal(isEdit ? 'Edit Data Pelanggan' : 'Input Pelanggan Manual', `<p class="muted small" style="margin-top:0">${isEdit ? (src ? 'Koreksi data DIL bila tidak sesuai kondisi lapangan. Data asli DIL tetap tersimpan; koreksi Anda tersimpan di perangkat &amp; ikut tersinkron.' : 'Ubah data pelanggan manual.') : 'Data tidak ada di database DIL. Isi semua data yang diketahui — tersimpan di perangkat &amp; ikut tersinkron. Koordinat diambil dari GPS saat di lokasi pelanggan.'}</p>
   <div class="f2">${fld('mId', 'IDPEL (12 digit) *', c.idpel || (d.length === 12 ? d : ''), `inputmode="numeric" maxlength="12" ${isEdit && src ? 'readonly' : ''}`)}${fld('mKwh', 'Nomor meter (NOMORKWH)', c.nokwh || (d.length && d.length !== 12 ? d : ''), 'inputmode="numeric"')}</div>
   <div class="row" style="margin-top:8px">${TOMBOL_PINDAI('mScan')}<span class="muted small grow">Isi nomor meter dari barcode</span></div>
   ${fld('mNama', 'Nama pelanggan *', c.nama)}${fld('mAl', 'Alamat *', c.alamat)}
   <div class="f2">${fld('mTar', 'Tarif', c.tarif, 'list="dlTar" placeholder="R1T, R1MT, B2T…"')}${fld('mDaya', 'Daya (VA)', c.daya, 'inputmode="numeric"')}
    ${fld('mMer', 'Merek kWh meter', c.merek, 'list="dlMer"')}${fld('mTh', 'Tahun tera', c.tahun, 'inputmode="numeric" maxlength="4"')}
    <div><label class="f" for="mJl">Jenis layanan</label><select class="in" id="mJl">${['PRABAYAR', 'PASCABAYAR'].map(x => `<option ${x === (c.jenis || 'PRABAYAR') ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div><label class="f" for="mUlp">ULP</label><select class="in" id="mUlp">${ULPS.map(x => `<option ${x.name === U.name ? 'selected' : ''}>${x.name}</option>`).join('')}</select></div>
    ${fld('mKab', 'Kabupaten / Kota', c.kab, 'list="dlKab"')}${fld('mKec', 'Kecamatan', c.kec, 'list="dlKec"')}
    ${fld('mKel', 'Kelurahan / Desa', c.kel, 'list="dlKel"')}${fld('mGd', 'Gardu', c.gardu, 'list="dlGd"')}</div>
   ${dl('dlTar', '6')}${dl('dlMer', '4')}${dl('dlKab', '8')}${dl('dlKec', '9')}${dl('dlKel', '10')}${dl('dlGd', '11')}
   <div class="err" id="mErr"></div>
   <div class="row" style="margin-top:6px"><button class="btn pri grow" id="mSave">${isEdit ? 'Simpan perubahan' : 'Simpan pelanggan'}</button>${c.src === 'EDIT' ? '<button class="btn" id="mRevert">Kembalikan ke data DIL</button>' : ''}</div>`, (b, close) => {
    const v = k => $(k, b).value.trim();
    const rv = $('#mRevert', b); if (rv) rv.onclick = async () => { await IDB.del('manual', c.idpel); CUST.manual.delete(c.idpel); const o = CUST.lookup(c.idpel); close(); UI.toast('Dikembalikan ke data DIL', 'ok'); cb && cb(o || c.dil); };
    $('#mSave', b).onclick = async () => {
      const id = v('#mId').replace(/\D/g, '');
      if (!/^\d{12}$/.test(id)) return $('#mErr', b).textContent = 'IDPEL wajib 12 digit angka.';
      if (!v('#mNama') || !v('#mAl')) return $('#mErr', b).textContent = 'Nama dan alamat wajib diisi.';
      if (v('#mTh') && !/^(19|20)\d\d$/.test(v('#mTh'))) return $('#mErr', b).textContent = 'Tahun tera harus 4 digit, mis. 2019.';
      const bt = $('#mSave', b); bt.disabled = true;
      let base = isEdit ? c : null;
      if (!isEdit) { const ex = await CUST.lookupAll(id); if (ex) { bt.disabled = false; if (await UI.confirm(`IDPEL ${id} sudah ada di database (${ex.nama}). Buka data tersebut untuk diedit?`, 'Buka & edit')) { close(); custForm(ex, '', cb); } return; } }
      const up = s => s.toUpperCase();
      const m = { idpel: id, nokwh: v('#mKwh').replace(/\D/g, ''), nama: up(v('#mNama')), alamat: up(v('#mAl')), tarif: up(v('#mTar')), daya: v('#mDaya').replace(/\D/g, ''), merek: up(v('#mMer')), tahun: v('#mTh'), jenis: v('#mJl'), ulp: v('#mUlp'), kab: up(v('#mKab')), kec: up(v('#mKec')), kel: up(v('#mKel')), gardu: up(v('#mGd')),
        src: base && (base.src === 'DIL' || base.src === 'EDIT') ? 'EDIT' : 'MANUAL', by: AUTH.me.username, at: Date.now(), dirty: true };
      if (base && base.at && base.src === 'MANUAL') m.createdAt = base.createdAt || base.at;
      await CUST.saveManual(m); close(); UI.toast(m.src === 'EDIT' ? 'Koreksi data pelanggan tersimpan' : 'Pelanggan baru tersimpan', 'ok');
      const out = CUST.lookup(id) || m; cb && cb(out); SYNC.kick();
    };
  });
}

/* ---------- KAMERA ---------- */
function camera(kind, stamp, done) {
  let stream = null;
  const lbl = { before: 'Foto Awal (Before)', ba: 'Foto BA Gangguan', after: 'Foto Hasil Perbaikan (After)', bah: 'Foto BA Pemeliharaan' }[kind];
  const md = UI.modal(lbl, `<div class="cam"><video id="cV" autoplay playsinline muted class="hide"></video><div id="cMsg" class="infobox">Membuka kamera…</div></div>
   <div class="row" style="margin-top:12px"><button class="btn pri grow" id="cShot" disabled>Ambil Foto</button><label class="btn grow" for="cFile">Kamera/Galeri HP</label></div>
   <input type="file" id="cFile" accept="image/*" capture="environment" class="hide">`, async (b, close, m) => {
    const fin = d => { done(d); close(); };
    m.addEventListener('closed', () => { stream && stream.getTracks().forEach(t => t.stop()); });
    $('#cFile', b).onchange = async ev => { const f = ev.target.files[0]; if (!f) return; try { const img = await PHOTO.fromFile(f); fin(PHOTO.compress(img, stamp)); } catch (e) { UI.toast(e.message, 'bad'); } };
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Kamera langsung tidak didukung di sini. Gunakan tombol Kamera/Galeri HP.');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (!document.body.contains(m)) { stream.getTracks().forEach(t => t.stop()); return; }
      const v = $('#cV', b); v.srcObject = stream; v.classList.remove('hide'); $('#cMsg', b).remove();
      await new Promise(r => { if (v.readyState >= 2) r(); else v.onloadeddata = r; });
      const s = $('#cShot', b); s.disabled = false; s.onclick = () => fin(PHOTO.compress(v, stamp));
    } catch (e) { const mm = $('#cMsg', b); if (mm) mm.textContent = (e.name === 'NotAllowedError' ? 'Izin kamera ditolak. ' : '') + (e.message || 'Kamera tidak tersedia.') + ' Gunakan tombol Kamera/Galeri HP.'; }
  });
  return md;
}

/* ---------- VERIFIKASI (PENGAWAS) ---------- */
VIEWS.verif = async () => {
  const L = ENT.scope(await ENT.all()); const baru = L.filter(e => e.status === ST.BARU); const aktif = L.filter(e => e.status === ST.TUGAS || e.status === ST.PROSES);
  $('#main').innerHTML = `${UI.ph('Verifikasi & Penugasan', 'Tahap 2 · Pengawas memverifikasi laporan Yantek lalu menugaskan ke Petugas Harmet')}
  <h3 style="font-size:16px;margin:4px 0 8px">Menunggu verifikasi (${baru.length})</h3><div class="list" id="vB">${baru.map(itemHTML).join('') || '<div class="empty">Tidak ada laporan yang menunggu verifikasi.</div>'}</div>
  <h3 style="font-size:16px;margin:18px 0 8px">Sedang ditangani Harmet (${aktif.length})</h3><div class="list" id="vA">${aktif.map(itemHTML).join('') || '<div class="empty">Belum ada tiket aktif.</div>'}</div>`;
  bindOpen($('#main'));
};

/* ---------- TUGAS HARMET ---------- */
let H = null;
VIEWS.tugas = async (arg) => {
  const L = ENT.scope(await ENT.all()); const role = AUTH.role();
  const act = L.filter(e => e.status === ST.TUGAS || e.status === ST.PROSES).sort((a, b) => (a.status === ST.PROSES ? -1 : 1) - (b.status === ST.PROSES ? -1 : 1) || a.assignedAt - b.assignedAt);
  const done = L.filter(e => e.status === ST.SELESAI).slice(0, 10);
  if (arg && arg.id) return harmetForm(arg.id);
  $('#main').innerHTML = `${UI.ph(role === 'pengawas' ? 'Proses Pemeliharaan Harmet' : 'Daftar Tugas Pemeliharaan', 'Tahap 3 · pilih tiket, ambil GPS verifikasi, perbarui status, foto after &amp; BA')}
   <div class="list" id="tA">${act.map(e => itemHTML(e).replace('data-open=', 'data-task=')).join('') || `<div class="empty">Belum ada tiket yang ditugaskan${role === 'harmet' ? ' kepada Anda' : ''}.<br>Tiket muncul setelah Pengawas memverifikasi &amp; menugaskan.</div>`}</div>
   <h3 style="font-size:16px;margin:18px 0 8px">Selesai terbaru</h3><div class="list" id="tD">${done.map(itemHTML).join('') || '<div class="empty">Belum ada.</div>'}</div>`;
  $$('[data-task]').forEach(el => { const f = () => UI.go('tugas', { id: el.dataset.task }); el.onclick = f; el.onkeydown = ev => ev.key === 'Enter' && f(); });
  fillThumbs($('#tA')); bindOpen($('#tD'));
};
async function harmetForm(id) {
  const e = jenisBaku(await IDB.get('entries', id)); if (!e) return UI.go('tugas');
  const hk = 'hdraft_' + id; H = LS.get(hk, null) || { gps: null, status: e.status === ST.PROSES ? ST.PROSES : '', catatan: rapi(e.h_catatan), meterBaru: e.meterBaru || '', foto: { after: null, bah: null } };
  if (H.gps && H.gps.sim) H.gps = null; // titik tiruan dari versi lama tidak dipakai
  const saveH = () => { try { LS.set(hk, H); } catch (x) { } };
  const before = await PHOTO.get(e.fotoBefore); const ba = await PHOTO.get(e.fotoBA);
  $('#main').innerHTML = `${UI.ph('Form Pemeliharaan Harmet', esc(e.noTiket), '<button class="btn sm" id="hBack">← Daftar tugas</button>')}
  <div class="step done"><h3><i>1</i>Tiket Gangguan dari Entri Yantek</h3>
   <div class="row" style="align-items:flex-start"><div class="grow"><div class="kv"><dt>Pelanggan</dt><dd><b>${esc(e.nama)}</b><br>${esc(e.idpel)} · ${esc(e.nokwh)}</dd><dt>Alamat</dt><dd>${esc(e.alamat)}</dd><dt>Wilayah</dt><dd>${esc(wilayah(e))}</dd><dt>Tarif/Daya</dt><dd>${esc(e.tarif)} / ${esc(e.daya)} VA · ${esc(e.merek)} ${esc(e.tahun)}</dd><dt>No. HP</dt><dd>${e.hp ? `<a href="tel:${esc(e.hp)}">${esc(e.hp)}</a>` : '-'}</dd><dt>Jenis</dt><dd><b>${esc(e.jenis)}</b></dd><dt>Kunjungan</dt><dd>${esc(e.statusKunjungan)}</dd><dt>Catatan Yantek</dt><dd>${esc(e.catatan || '-')}</dd>${(() => { const s = NLP.analyze(e.catatan); return s ? `<dt>Analisis NLP</dt><dd>${esc(s.jenis)} (${Math.round(s.p * 100)}%) · urgensi <b>${s.urgency}</b><br><span class="small muted">Saran: ${s.actions.map(esc).join(' → ')}</span></dd>` : ''; })()}<dt>GPS Yantek</dt><dd>${e.lat}, ${e.lon} (±${e.acc} m) · <a href="${mapsUrl(e.lat, e.lon)}" target="_blank" rel="noopener">Navigasi Maps</a></dd><dt>Dilaporkan</dt><dd>${fmtDT(e.createdAt)} · ${esc(e.createdByName)}</dd><dt>Ditugaskan</dt><dd>${fmtDT(e.assignedAt)} · ${esc(e.assignedName || '-')}</dd></div></div></div>
   <div class="photos" style="margin-top:10px"><div class="pbox">${before ? `<img src="${before}" alt=""><span class="cap">Foto Before (Yantek)</span>` : 'Foto before belum tersedia'}</div>${ba ? `<div class="pbox"><img src="${ba}" alt=""><span class="cap">Foto BA Gangguan</span></div>` : ''}</div></div>
  <div class="step"><div class="row"><button class="btn" id="hCek" type="button">Cocokkan meter dengan barcode</button><span class="muted small grow">Opsional: pastikan meter yang dikerjakan sesuai tiket ${esc(e.nokwh || '')}</span></div><div id="hCekOut"></div></div>
  <div class="step" id="h2"><h3><i>2</i>Koordinat GPS Verifikasi Lokasi</h3><div class="row"><button class="btn pri" id="hGps">Ambil GPS Perangkat</button></div><div id="hGpsOut"></div></div>
  <div class="step" id="h3"><h3><i>3</i>Status Perbaikan &amp; Catatan Tindakan</h3>
   <div class="chips" id="hSt">${[ST.PROSES, ST.SELESAI].map(s => `<button type="button" class="opt" data-s="${s}">${s}</button>`).join('')}</div>
   <label class="f" for="hCat">Catatan tindakan teknis Harmet <span class="muted small">(pilih atau ketik)</span></label><div class="chips" id="hFr" style="margin-bottom:8px"></div><textarea class="in" id="hCat" placeholder="Pilih di atas atau ketik tindakan yang dilakukan"></textarea>
   <label class="f" for="hMb">No. meter baru (jika diganti)</label><div class="row"><input class="in grow" id="hMb" inputmode="numeric" placeholder="opsional">${TOMBOL_PINDAI('hScan')}</div></div>
  <div class="step" id="h4"><h3><i>4</i>Foto Hasil Perbaikan (After) &amp; BA Pemeliharaan</h3>
   <div class="photos"><div class="pbox" data-ph="after"></div><div class="pbox" data-ph="bah"></div></div>
   <div class="err" id="hErr"></div><button class="btn pri blk" id="hSave">Simpan Pemeliharaan</button></div>`;
  $('#hBack').onclick = () => UI.go('tugas');
  $('#hScan').onclick = () => PINDAI.meter('Pindai Meter Baru', h => { const i = $('#hMb'); if (!i) return; i.value = H.meterBaru = h.no; saveH(); UI.toast('Nomor meter baru: ' + h.no, 'ok'); });
  $('#hCek').onclick = () => PINDAI.buka('Cocokkan Meter Terpasang', t => {
    const o = $('#hCekOut'); if (!o) return; const c = CUST.calonMeter(t), ok = c.some(x => CUST.normK(x) === CUST.normK(e.nokwh));
    o.innerHTML = ok ? `<div class="infobox">Cocok: meter terpasang ${esc(e.nokwh)} sesuai tiket.</div>` : `<div class="warnbox">Tidak cocok: terbaca <b>${esc(c[0] || String(t).slice(0, 30))}</b>, di tiket <b>${esc(e.nokwh || '-')}</b>. Periksa kembali alamat atau catat di tindakan.</div>`;
  });
  const drawG = () => {
    let extra = ''; if (H.gps) { const d = haversine(H.gps.lat, H.gps.lon, e.lat, e.lon); extra = `<div class="${d > 100 ? 'warnbox' : 'infobox'}">Jarak ke titik laporan Yantek: <b>${km(d)}</b>${d > 100 ? ' — lokasi berbeda jauh, pastikan pelanggan yang benar.' : ' — lokasi sesuai.'}</div>`; }
    $('#hGpsOut').innerHTML = gpsHTML(H.gps) + extra; $('#h2').classList.toggle('done', !!H.gps);
  };
  $('#hGps').onclick = async () => { const b = $('#hGps'); b.disabled = true; b.textContent = 'Mencari satelit…'; try { H.gps = await GPS.get((f, ms) => $('#hGpsOut').innerHTML = gpsHTML(f, `Mengunci posisi… ${Math.round(ms / 1000)} dtk`)); saveH(); drawG(); } catch (x) { UI.toast(x.message, 'bad'); $('#hGpsOut').innerHTML = `<div class="warnbox">${esc(x.message)}</div>`; } finally { b.disabled = false; b.textContent = 'Ambil GPS Perangkat'; } };
  drawG();
  const selS = () => { $$('#hSt .opt').forEach(b => b.classList.toggle('sel', b.dataset.s === H.status)); $('#h3').classList.toggle('done', !!H.status); };
  $$('#hSt .opt').forEach(b => b.onclick = () => { H.status = b.dataset.s; saveH(); selS(); }); selS();
  $('#hCat').value = H.catatan; $('#hMb').value = H.meterBaru;
  $('#hCat').oninput = ev => { H.catatan = ev.target.value; saveH(); }; $('#hMb').oninput = ev => { H.meterBaru = ev.target.value; saveH(); };
  frasaCepat($('#hFr'), $('#hCat'), ['Ganti kWh meter', 'Ganti terminal kWh', 'Kencangkan baut terminal', 'Ganti MCB', 'Perbaiki pengawatan', 'Ganti kabel', 'Pasang segel baru', 'Uji fungsi normal']);
  const stamp = () => [`SIGAP-GM · ${AUTH.me.username} · ${fmtDT(Date.now())} WIB`, H.gps ? `GPS ${H.gps.lat}, ${H.gps.lon} ±${H.gps.acc} m` : 'GPS belum diambil', `${e.noTiket} · IDPEL ${e.idpel}`];
  const drawP = () => { $$('#h4 .pbox').forEach(b => { const k = b.dataset.ph, l = k === 'after' ? 'Foto After (Perbaikan)' : 'Foto BA Pemeliharaan'; b.innerHTML = H.foto[k] ? `<img src="${H.foto[k]}" alt=""><span class="cap">${l} · ganti</span>` : `<span>+ ${l}<br><small>ketuk untuk kamera</small></span>`; }); $('#h4').classList.toggle('done', !!H.foto.after); };
  $$('#h4 .pbox').forEach(b => b.onclick = () => camera(b.dataset.ph, stamp(), d => { H.foto[b.dataset.ph] = d; saveH(); drawP(); })); drawP();
  $('#hSave').onclick = async () => {
    const er = m => { $('#hErr').textContent = m; UI.toast(m, 'bad'); };
    if (!H.gps) return er('Langkah 2: ambil GPS verifikasi.');
    if (!H.status) return er('Langkah 3: pilih status perbaikan.');
    if (!H.catatan.trim()) return er('Langkah 3: isi catatan tindakan teknis.');
    if (H.status === ST.SELESAI && !H.foto.after && !e.fotoAfter) return er('Langkah 4: foto After wajib untuk status Selesai Diperbaiki.');
    const btn = $('#hSave'); btn.disabled = true;
    const cur = await IDB.get('entries', id); const now = Date.now();
    cur.h_lat = H.gps.lat; cur.h_lon = H.gps.lon; cur.h_acc = H.gps.acc; cur.h_gpsSim = !!H.gps.sim; cur.h_catatan = H.catatan.trim(); cur.meterBaru = H.meterBaru.trim(); cur.h_by = AUTH.me.username; cur.h_byName = AUTH.me.nama;
    if (!cur.h_startAt) cur.h_startAt = now;
    if (H.foto.after) cur.fotoAfter = await PHOTO.save(id, 'after', H.foto.after);
    if (H.foto.bah) cur.fotoBAH = await PHOTO.save(id, 'bah', H.foto.bah);
    cur.status = H.status; if (H.status === ST.SELESAI) cur.selesaiAt = now;
    cur.history = (cur.history || []).concat([{ at: now, by: AUTH.me.username, act: H.status === ST.SELESAI ? 'Selesai diperbaiki' : 'Dalam pengerjaan' }]);
    await ENT.save(cur); try { localStorage.removeItem('sigap_' + hk); } catch (x) { }
    UI.toast(`${cur.noTiket}: ${cur.status}`, 'ok'); UI.refreshCounts(); UI.go('tugas');
  };
}

/* ---------- DETAIL TIKET ---------- */
async function openDetail(id) {
  const e = jenisBaku(await IDB.get('entries', id)); if (!e) return;
  const ph = {}; for (const k of ['fotoBefore', 'fotoBA', 'fotoAfter', 'fotoBAH']) ph[k] = await PHOTO.get(e[k]);
  const role = AUTH.role(), sup = AUTH.isSup();
  const harmets = (await IDB.all('users')).filter(u => u.role === 'harmet' && u.active && (u.ulp === e.ulp));
  const beban = {}; for (const x of await ENT.all()) if (x.assignedTo && (x.status === ST.TUGAS || x.status === ST.PROSES)) beban[x.assignedTo] = (beban[x.assignedTo] || 0) + 1;
  harmets.sort((a, b) => (beban[a.username] || 0) - (beban[b.username] || 0) || a.nama.localeCompare(b.nama)); // tugas paling sedikit lebih dulu
  const pbox = (d, l) => d ? `<div class="pbox"><img src="${d}" alt=""><span class="cap">${l}</span></div>` : '';
  UI.modal(e.noTiket, `<div class="row" style="margin-bottom:8px">${UI.badge(e.status)}${UI.syncBadge(e)}${e.gpsSim ? '<span class="tag">GPS tidak diukur di lokasi</span>' : ''}</div>
   <dl class="kv"><dt>Pelanggan</dt><dd><b>${esc(e.nama || '(belum ada di database)')}</b></dd><dt>IDPEL / Meter</dt><dd>${esc(e.idpel)} / ${esc(e.nokwh)}</dd><dt>Alamat</dt><dd>${esc(e.alamat)}</dd><dt>Wilayah</dt><dd>${esc(wilayah(e))}</dd><dt>Tarif/Daya</dt><dd>${esc(e.tarif)} / ${esc(e.daya)} VA · ${esc(e.layanan)}</dd><dt>Merek/Tahun</dt><dd>${esc(e.merek)} / ${esc(e.tahun)}${e.jmeter ? ' · ' + esc(e.jmeter) : ''}</dd><dt>No. HP</dt><dd>${esc(e.hp || '-')}</dd><dt>No. gangguan</dt><dd>${esc(rapi(e.noGangguan) || '-')}</dd>
   <dt>Jenis</dt><dd><b>${esc(e.jenis)}</b></dd><dt>Kunjungan</dt><dd>${esc(e.statusKunjungan)}</dd><dt>Catatan Yantek</dt><dd>${esc(e.catatan || '-')}</dd>${(() => { const s = NLP.analyze(e.catatan); return s ? `<dt>Analisis NLP</dt><dd>${esc(s.jenis)} (${Math.round(s.p * 100)}%) · urgensi <b>${s.urgency}</b><br><span class="small muted">Saran: ${s.actions.map(esc).join(' → ')}</span></dd>` : ''; })()}<dt>GPS Yantek</dt><dd>${e.lat}, ${e.lon} ±${e.acc} m · <a href="${mapsUrl(e.lat, e.lon)}" target="_blank" rel="noopener">Maps</a></dd><dt>Entri</dt><dd>${fmtDT(e.createdAt)} · ${esc(e.createdByName)}</dd>
   <dt>Harmet</dt><dd>${esc(e.assignedName || '-')}${e.assignedAt ? ' · ' + fmtDT(e.assignedAt) : ''}</dd>${e.h_lat ? `<dt>GPS Harmet</dt><dd>${e.h_lat}, ${e.h_lon} ±${e.h_acc} m · <a href="${mapsUrl(e.h_lat, e.h_lon)}" target="_blank" rel="noopener">Maps</a> · selisih ${km(haversine(e.lat, e.lon, e.h_lat, e.h_lon))}</dd>` : ''}${e.h_catatan ? `<dt>Catatan Harmet</dt><dd>${esc(rapi(e.h_catatan))}</dd>` : ''}${e.meterBaru ? `<dt>Meter baru</dt><dd>${esc(e.meterBaru)}</dd>` : ''}<dt>Waktu selesai</dt><dd>${fmtDT(e.selesaiAt)}</dd></dl>
   <div class="photos" style="margin-top:12px">${pbox(ph.fotoBefore, 'Before (Yantek)')}${pbox(ph.fotoBA, 'BA Gangguan')}${pbox(ph.fotoAfter, 'After (Harmet)')}${pbox(ph.fotoBAH, 'BA Pemeliharaan')}</div>
   <h4 style="margin:14px 0 6px">Riwayat tiket</h4><div class="small">${(e.history || []).map(h => `<div>${fmtDT(h.at)} · <b>${esc(h.by)}</b> · ${esc(rapi(h.act))}</div>`).join('')}</div>
   ${sup && (e.status === ST.BARU || e.status === ST.TUGAS || e.status === ST.PROSES) ? `<hr class="s"><h4 style="margin:0 0 6px">Verifikasi &amp; tugaskan ke Petugas Harmet</h4><div class="row"><select class="in grow" id="dH">${harmets.map(u => `<option value="${esc(u.username)}" ${u.username === e.assignedTo ? 'selected' : ''}>${esc(u.nama)} (${esc(u.username)}) · ${beban[u.username] || 0} tugas aktif</option>`).join('') || '<option value="">Belum ada akun Harmet aktif di ULP ini</option>'}</select><button class="btn pri" id="dAssign">${e.assignedTo ? 'Tugaskan ulang' : 'Verifikasi & Tugaskan'}</button></div>${e.status === ST.BARU ? '<div class="row" style="margin-top:8px"><button class="btn" id="dClose">Tutup — tidak perlu pemeliharaan</button></div>' : ''}` : ''}
   ${(role === 'harmet' || sup) && (e.status === ST.TUGAS || e.status === ST.PROSES) ? '<div class="row" style="margin-top:10px"><button class="btn ok blk" id="dWork">Proses Pemeliharaan (Form Harmet)</button></div>' : ''}
   <hr class="s"><div class="row"><a class="btn sm" id="dWa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(waText(e))}">Bagikan ke WhatsApp</a><button class="btn sm" id="dCopy">Salin ringkasan</button>${sup ? '<button class="btn sm" id="dX1">Excel tiket ini</button><button class="btn sm bad" id="dDel">Hapus tiket</button>' : ''}</div>`, (b, close) => {
    const cp = $('#dCopy', b); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(waText(e)); UI.toast('Ringkasan tiket disalin', 'ok'); } catch (x) { UI.toast('Tidak dapat menyalin di perangkat ini', 'bad'); } };
    const as = $('#dAssign', b); if (as) as.onclick = async () => { const un = $('#dH', b).value; if (!un) return UI.toast('Pilih Petugas Harmet', 'bad'); const u = harmets.find(x => x.username === un); const cur = await IDB.get('entries', id); const now = Date.now(); cur.assignedTo = un; cur.assignedName = u.nama; cur.assignedAt = now; cur.verifiedBy = AUTH.me.username; cur.verifiedAt = cur.verifiedAt || now; if (cur.status === ST.BARU) cur.status = ST.TUGAS; cur.history = (cur.history || []).concat([{ at: now, by: AUTH.me.username, act: 'Diverifikasi & ditugaskan ke ' + u.nama }]); await ENT.save(cur); close(); UI.toast(`${cur.noTiket} ditugaskan ke ${u.nama}`, 'ok'); UI.refreshCounts(); UI.rerender(); };
    const cl = $('#dClose', b); if (cl) cl.onclick = async () => { const cur = await IDB.get('entries', id); const now = Date.now(); cur.status = ST.TUTUP; cur.verifiedBy = AUTH.me.username; cur.verifiedAt = now; cur.selesaiAt = now; cur.history = (cur.history || []).concat([{ at: now, by: AUTH.me.username, act: 'Ditutup — tidak perlu pemeliharaan' }]); await ENT.save(cur); close(); UI.toast('Tiket ditutup', 'ok'); UI.refreshCounts(); UI.rerender(); };
    const w = $('#dWork', b); if (w) w.onclick = () => { close(); UI.go('tugas', { id }); };
    const x1 = $('#dX1', b); if (x1) x1.onclick = () => exportExcel([e]);
    const dl = $('#dDel', b); if (dl) dl.onclick = async () => { if (!await UI.confirm(`Hapus tiket ${e.noTiket}? Data ditandai terhapus dan ikut tersinkron.`, 'Hapus', 'bad')) return; const cur = await IDB.get('entries', id); cur.deleted = true; cur.history = (cur.history || []).concat([{ at: Date.now(), by: AUTH.me.username, act: 'Dihapus' }]); await ENT.save(cur); close(); UI.toast('Tiket dihapus'); UI.refreshCounts(); UI.rerender(); };
  });
}

/* ---------- RIWAYAT ---------- */
VIEWS.riwayat = async () => {
  const all = ENT.scope(await ENT.all()); const fl = LS.get('rFilter', { q: '', p: '', s: '', st: '', j: '' });
  const people = [...new Set(all.flatMap(e => [e.createdByName, e.assignedName]).filter(Boolean))].sort();
  $('#main').innerHTML = `${UI.ph('Riwayat & Ekspor', 'Filter data lalu unduh Excel lengkap dengan foto tertanam', AUTH.isSup() || AUTH.role() === 'yantek' || AUTH.role() === 'harmet' ? '<button class="btn ok" id="rXls">Download Excel (.xlsx) + Gambar</button>' : '')}
  <div class="card"><div class="f2">
   <div><label class="f" for="rQ">Cari teks</label><input class="in" id="rQ" placeholder="IDPEL, nama, alamat, no. tiket…" value="${esc(fl.q)}"></div>
   <div><label class="f" for="rP">Peran / nama petugas</label><select class="in" id="rP"><option value="">Semua</option><option value="@yantek">Semua entri Yantek</option><option value="@harmet">Semua proses Harmet</option>${people.map(p => `<option ${fl.p === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
   <div><label class="f" for="rS">Status sinkronisasi</label><select class="in" id="rS"><option value="">Semua</option><option value="pending">Menunggu Sinkron</option><option value="synced">Tersinkron</option></select></div>
   <div><label class="f" for="rSt">Status tiket / pemeliharaan</label><select class="in" id="rSt"><option value="">Semua</option>${Object.values(ST).map(s => `<option>${s}</option>`).join('')}</select></div>
   <div><label class="f" for="rJ">Jenis gangguan</label><select class="in" id="rJ"><option value="">Semua</option>${JENIS.map(s => `<option>${esc(s)}</option>`).join('')}</select></div>
  </div></div>
  <p class="muted small" id="rInfo" style="margin:10px 0"></p><div class="list" id="rList"></div>`;
  if (fl.p) $('#rP').value = fl.p; $('#rS').value = fl.s; $('#rSt').value = fl.st; $('#rJ').value = fl.j;
  let cur = [];
  const apply = () => {
    const f = { q: $('#rQ').value.trim(), p: $('#rP').value, s: $('#rS').value, st: $('#rSt').value, j: $('#rJ').value }; LS.set('rFilter', f);
    const qq = f.q.toUpperCase();
    cur = all.filter(e => (!qq || [e.idpel, e.nokwh, e.nama, e.alamat, e.noTiket, e.catatan, e.h_catatan, e.hp, e.noGangguan].join(' ').toUpperCase().includes(qq))
      && (!f.p || (f.p === '@yantek' ? !!e.createdBy : f.p === '@harmet' ? !!e.assignedTo : (e.createdByName === f.p || e.assignedName === f.p)))
      && (!f.s || e.sync === f.s) && (!f.st || e.status === f.st) && (!f.j || e.jenis === f.j));
    $('#rInfo').textContent = `${fmtN(cur.length)} data ditemukan dari ${fmtN(all.length)}`;
    $('#rList').innerHTML = cur.slice(0, 60).map(itemHTML).join('') + (cur.length > 60 ? `<div class="empty">Menampilkan 60 teratas — persempit filter, atau ekspor Excel untuk seluruh ${fmtN(cur.length)} data.</div>` : '') || '<div class="empty">Tidak ada data sesuai filter.</div>';
    bindOpen($('#rList'));
  };
  let t; $('#rQ').oninput = () => { clearTimeout(t); t = setTimeout(apply, 250); };
  ['#rP', '#rS', '#rSt', '#rJ'].forEach(s => $(s).onchange = apply);
  apply();
  const x = $('#rXls'); if (x) x.onclick = () => exportExcel(cur);
};

/* ---------- PELANGGAN ---------- */
VIEWS.pelanggan = async () => {
  const idx = await CUST.index();
  const me = AUTH.me;
  $('#main').innerHTML = `${UI.ph('Database Pelanggan', `${fmtN(idx.total)} pelanggan · tersimpan di perangkat (offline)`, AUTH.isSup() ? '<button class="btn" id="pImp">Impor DIL (Excel/CSV)</button><button class="btn" id="pMan">+ Pelanggan manual</button>' : '')}
  ${idx.ulp.some(u => u.ada) ? '' : `<div class="infobox" style="margin:0 0 12px">${!SYNC.url() ? '<b>Database pelanggan belum terpasang.</b> Sambungkan sekali saja; setelah itu perangkat ini tersambung permanen dan database asli terunduh otomatis. <button class="btn sm pri" id="pSambung" style="margin-left:6px">Sambungkan ke server</button>' : idx.ulp.some(u => u.diServer) ? 'Database asli sedang diunduh dari server…' : '<b>Server sudah tersambung, tetapi database pelanggan belum dikirim.</b> Pengawas cukup satu kali: <b>Impor DIL</b>, lalu <b>Kirim database ke semua perangkat</b>.'}</div>`}
  <div class="card"><h3 style="font-size:16px">Data per ULP</h3><div class="list" style="margin-top:10px" id="pUlps">${idx.ulp.map(u => `<div class="row ulprow"><div class="grow"><b>ULP ${esc(titleCase(u.ulp))}</b> ${u.imported ? `<span class="badge b-sync">${u.srv ? 'Dari server' : 'Data impor'}</span>` : u.ada ? '<span class="badge b-sync">Database DIL</span>' : u.diServer ? '<span class="badge b-tugas">Ada di server</span>' : ''}<div class="muted small">${!u.n ? 'Belum ada database' : `${fmtN(u.n)} pelanggan · ${(u.bytes / 1048576).toFixed(1).replace('.', ',')} MB${u.imported ? ' · ' + esc(u.source || '') + ' · ' + fmtDT(u.at) : ''}`}</div></div>${CUST.ulps[u.slug] || !u.n ? '' : `<button class="btn sm" data-load="${esc(u.slug)}">${u.ada ? 'Muat' : 'Unduh'}</button>`}${u.imported && AUTH.isSup() ? `<button class="btn sm ghost" data-unimp="${esc(u.slug)}">Hapus</button>` : ''}</div>`).join('')}</div>
   <div class="row" style="margin-top:10px">${idx.ulp.some(u => u.n) ? '<button class="btn sm" id="pAll">Muat semua ULP</button>' : ''}<span class="muted small">Pelanggan manual: ${fmtN(CUST.manual.size)}</span></div><div class="prog hide" id="pProg" style="margin-top:10px"><i></i></div>
   ${SYNC.url() ? `<hr class="s"><b>Database di server</b><p class="muted small" style="margin:4px 0 10px">${Object.keys(DBS.srv()).length ? Object.entries(DBS.srv()).filter(([k]) => ULPS.some(u => u.slug === k)).map(([k, x]) => `${esc(titleCase(ulpBy(k).name))} ${fmtN(x.n)} (${esc(x.tanggal)})`).join(' · ') + '. Database ULP Anda diunduh otomatis.' : 'Belum ada. Pengawas mengimpor DIL satu kali, lalu mengirimnya ke semua perangkat.'}</p><div class="row">${Object.keys(DBS.srv()).length ? '<button class="btn sm" id="pTarik">Unduh semua ULP dari server</button>' : ''}${AUTH.isSup() && !AUTH.isGuest() ? '<button class="btn sm pri" id="pKirim">Kirim database ke semua perangkat</button>' : ''}</div>` : ''}</div>
  <div class="card" style="margin-top:12px"><label class="f" for="pQ" style="margin-top:0">Cari pelanggan (IDPEL, NOMORKWH, nama, alamat)</label><div class="row"><input class="in grow" id="pQ" inputmode="search" autocomplete="off" placeholder="misalnya: 120041199102 atau ASRUL SIDORUKUN">${TOMBOL_PINDAI('pScan')}<button class="btn" id="pGps">Posisi saya</button></div><p class="muted small" id="pFix" style="margin:6px 0 0">${GPS.last ? `Posisi terakhir: ${GPS.last.lat}, ${GPS.last.lon} (±${GPS.last.acc} m)` : 'Ambil posisi untuk melihat jarak ke pelanggan yang memiliki koordinat referensi.'}</p><div class="res hide" id="pRes"></div></div>`;
  $$('[data-load]').forEach(b => b.onclick = () => loadUlps([b.dataset.load]));
  if ($('#pAll')) $('#pAll').onclick = () => loadUlps(idx.ulp.filter(u => u.n).map(u => u.slug));
  if ($('#pMan')) $('#pMan').onclick = () => manualCustomer('', c => custDetail(c));
  if ($('#pImp')) $('#pImp').onclick = importDialog; if ($('#pSambung')) $('#pSambung').onclick = sambungDialog;
  $$('[data-unimp]').forEach(b => b.onclick = async () => { if (!await UI.confirm('Hapus database ULP ini dari perangkat?', 'Hapus', 'bad')) return; await CUST.removeImport(b.dataset.unimp); LS.set('dbUlps', CUST.loaded()); UI.toast('Data impor dihapus', 'ok'); UI.rerender(); });
  $('#pGps').onclick = async () => { const b = $('#pGps'); b.disabled = true; try { const f = await GPS.get(null, 12000); $('#pFix').textContent = `Posisi saya: ${f.lat}, ${f.lon} (±${f.acc} m)`; run(); } catch (e) { UI.toast(e.message, 'bad'); } b.disabled = false; };
  const run = async () => {
    const v = $('#pQ').value.trim(); const res = $('#pRes'); if (v.length < 2) { res.classList.add('hide'); return; }
    const t0 = performance.now(); let ex = CUST.lookup(v); if (!ex && /^\d{8,}$/.test(v)) { res.classList.remove('hide'); res.innerHTML = '<div class="r"><b>Mencari di semua ULP…</b></div>'; ex = await CUST.lookupAll(v); } const list = ex ? [ex, ...CUST.search(v, 50).filter(r => r.idpel !== ex.idpel)] : CUST.search(v, 50);
    const cs = new Map((await IDB.all('coords')).map(c => [c.idpel, c])); const fx = GPS.last;
    res.classList.remove('hide');
    res.innerHTML = `<div class="r" style="cursor:default"><span>${list.length} hasil · ${Math.round(performance.now() - t0)} ms</span></div>` + (list.map((r, i) => { const rc = cs.get(r.idpel); return `<div class="r" tabindex="0" data-i="${i}"><b>${esc(r.idpel)} · ${esc(r.nama)}</b><span>${esc(r.nokwh)} · ${esc(r.alamat)} · ${esc(r.tarif || '')}/${esc(r.daya || '')} · ${esc(r.ulp || '')}${rc ? ' · 📍' + (fx ? ' ± ' + km(haversine(fx.lat, fx.lon, rc.lat, rc.lon)) : ' ada koordinat') : ''}</span></div>`; }).join('') || '<div class="r"><b>Tidak ditemukan</b><span>Gunakan tombol + Pelanggan manual.</span></div>');
    $$('.r[data-i]', res).forEach(el => { const f = () => custDetail(list[+el.dataset.i]); el.onclick = f; el.onkeydown = e => e.key === 'Enter' && f(); });
  };
  let t; $('#pQ').oninput = () => { clearTimeout(t); t = setTimeout(run, 280); };
  $('#pScan').onclick = () => PINDAI.meter('Pindai Barcode Meter', h => {
    if (!$('#pQ')) return; $('#pQ').value = h.no; if (h.list.length > 1) return PINDAI.pilih(h.no, h.list, custDetail); if (h.list.length) return custDetail(h.list[0]);
    UI.toast(`Meter ${h.no} belum ada di database`, 'bad'); run();
  });
  const kirimDb = $('#pKirim'); if (kirimDb) kirimDb.onclick = async () => {
    const L = idx.ulp.filter(u => u.ada); if (!L.length) return UI.toast('Impor DIL dulu, lalu kirim ke semua perangkat.', 'bad');
    if (!await UI.confirm(`Kirim database ${L.map(u => titleCase(u.ulp)).join(', ')} (${fmtN(L.reduce((a, u) => a + u.n, 0))} pelanggan) ke Google Drive pemilik server? Semua perangkat yang memegang kode sambungan akan mengunduhnya otomatis.`, 'Kirim')) return;
    kirimDb.disabled = true; $('#pProg').classList.remove('hide'); let n = 0;
    try { for (let i = 0; i < L.length; i++) { kirimDb.textContent = `Mengirim ${titleCase(L[i].ulp)}…`; n += await DBS.kirim(L[i].slug, v => { const b = $('#pProg i'); if (b) b.style.width = (i + v / 100) / L.length * 100 + '%'; }); } UI.toast(`Database terkirim: ${fmtN(n)} pelanggan`, 'ok'); } catch (e) { UI.toast('Gagal mengirim: ' + e.message, 'bad'); }
    if (UI.view === 'pelanggan') UI.rerender();
  };
  const tarikDb = $('#pTarik'); if (tarikDb) tarikDb.onclick = async () => {
    const L = Object.keys(DBS.srv()).filter(s => ULPS.some(u => u.slug === s)); tarikDb.disabled = true; $('#pProg').classList.remove('hide');
    try { for (let i = 0; i < L.length; i++) { await DBS.ambil(L[i], (v, x) => { tarikDb.textContent = x; const b = $('#pProg i'); if (b) b.style.width = (i + v / 100) / L.length * 100 + '%'; }); delete CUST.ulps[L[i]]; } await loadUlps(L); } catch (e) { UI.toast('Gagal mengunduh: ' + e.message, 'bad'); if (UI.view === 'pelanggan') UI.rerender(); }
  };
};
async function loadUlps(slugs) {
  const p = $('#pProg'); p && p.classList.remove('hide');
  for (let i = 0; i < slugs.length; i++) { try { await CUST.load(slugs[i], v => { const bar = $('#pProg i'); if (bar) bar.style.width = ((i + v / 100) / slugs.length * 100) + '%'; }); } catch (e) { UI.toast(e.message, 'bad'); } await sleep(30); }
  LS.set('dbUlps', CUST.loaded()); UI.toast(`Database siap: ${fmtN(CUST.total())} pelanggan`, 'ok'); if (UI.view === 'pelanggan') UI.rerender();
}
async function custDetail(c) {
  const rc = (await IDB.get('coords', c.idpel)) || titikDIL(c.idpel); const fx = GPS.last;
  UI.modal('Detail Pelanggan', `<dl class="kv"><dt>IDPEL</dt><dd><b>${esc(c.idpel)}</b></dd><dt>NOMORKWH</dt><dd>${esc(c.nokwh)}</dd><dt>Nama</dt><dd>${esc(c.nama)}</dd><dt>Alamat</dt><dd>${esc(c.alamat)}</dd><dt>Kel/Kec</dt><dd>${esc(c.kel || '-')} · ${esc(c.kec || '-')}</dd><dt>Kab/Kota</dt><dd>${esc(c.kab || '-')}</dd><dt>Tarif/Daya</dt><dd>${esc(c.tarif)} / ${esc(c.daya)} VA</dd><dt>Jenis layanan</dt><dd>${esc(c.jenis || '-')}</dd><dt>Merek/Tahun</dt><dd>${esc(c.merek || '-')} / ${esc(c.tahun || '-')}</dd><dt>Gardu</dt><dd>${esc(c.gardu || '-')}</dd><dt>ULP</dt><dd>${esc(c.ulp || '-')}</dd><dt>Sumber</dt><dd>${c.src === 'MANUAL' ? 'Input manual' : c.src === 'EDIT' ? 'Database DIL (dikoreksi petugas)' : 'Database DIL'}</dd>
   <dt>Koordinat ref.</dt><dd id="cdRef">${rc ? `${rc.lat}, ${rc.lon} (${rc.dil ? 'dari DIL' : `±${rc.acc} m`}) · <a href="${mapsUrl(rc.lat, rc.lon)}" target="_blank" rel="noopener">Maps</a>${fx ? ' · jarak ' + km(haversine(fx.lat, fx.lon, rc.lat, rc.lon)) : ''}` : 'Belum ada'}</dd></dl>
   <div class="row" style="margin-top:12px">${AUTH.isSup() ? '<button class="btn" id="cdEdit">Edit data</button>' : ''}<button class="btn" id="cdGps">Set koordinat referensi dari GPS</button>${AUTH.role() !== 'harmet' ? '<button class="btn pri" id="cdNew">Buat entri gangguan</button>' : ''}</div>`, (b, close) => {
    $('#cdGps', b).onclick = async () => { const bt = $('#cdGps', b); bt.disabled = true; bt.textContent = 'Mencari satelit…'; try { const f = await GPS.get(null, 15000); await IDB.put('coords', { idpel: c.idpel, lat: f.lat, lon: f.lon, acc: f.acc, at: Date.now(), by: AUTH.me.username, sim: false, dirty: true }); $('#cdRef', b).textContent = `${f.lat}, ${f.lon} (±${f.acc} m) — tersimpan`; SYNC.kick(); } catch (e) { UI.toast(e.message, 'bad'); } bt.disabled = false; bt.textContent = 'Set koordinat referensi dari GPS'; };
    const n = $('#cdNew', b); if (n) n.onclick = () => { close(); UI.go('entri', { cust: c }); };
    if ($('#cdEdit', b)) $('#cdEdit', b).onclick = () => { close(); custForm(c, '', nc => nc && custDetail(nc)); };
  });
}

/* ---------- LAINNYA / AKUN ---------- */
VIEWS.more = async () => {
  const me = AUTH.me, sup = AUTH.isSup(), role = AUTH.role();
  $('#main').innerHTML = `${UI.ph(sup ? 'Lainnya' : 'Akun', esc(me.nama) + ' · ' + esc(me.username) + (AUTH.isAdmin() ? ' · ' + ROLE_NAME[me.role] : ''))}
  ${me.role === 'owner' ? `<div class="card"><h3 style="font-size:16px">Akses cepat Owner</h3><p class="muted small" style="margin:4px 0 10px">Lihat aplikasi sebagai peran lain tanpa keluar akun.</p><div class="chips">${['pengawas', 'yantek', 'harmet'].map(r => `<button class="opt ${role === r ? 'sel' : ''}" data-role="${r}">${ROLE_NAME[r === 'pengawas' ? me.role : r]}</button>`).join('')}</div></div>` : ''}
  <div class="grid g2" style="margin-top:12px">
   <button class="btn blk" data-go="panduan" style="min-height:64px">Panduan &amp; Video Tutorial</button>
   ${sup && !AUTH.isGuest() ? '<button class="btn blk" data-go="users" style="min-height:64px">Manajemen Akun User</button>' : ''}
   <button class="btn blk" data-go="pelanggan" style="min-height:64px">Database Pelanggan</button>
   ${sup ? '<button class="btn blk" data-go="backup" style="min-height:64px">Cadangkan &amp; Pulihkan Data</button>' : ''}
   <button class="btn blk" data-go="settings" style="min-height:64px">Pengaturan &amp; Sinkron</button>
   <button class="btn blk" id="mTheme" style="min-height:64px">Tema: ${LS.get('theme', 'dark') === 'light' ? 'Terang' : 'Gelap'}</button>
   ${AUTH.isGuest() ? '' : '<button class="btn blk" id="mPw" style="min-height:64px">Ganti Kata Sandi</button>'}
   <button class="btn bad blk" id="mOut" style="min-height:64px">${AUTH.isGuest() ? 'Keluar dari Mode Tamu' : 'Keluar'}</button>
  </div>
  <p class="muted small" style="margin-top:16px">SIGAP-GM v${esc(CFG.APP_VERSION)} (${esc(CFG.BUILD_DATE || '')}) · ${esc(CFG.UNIT)} · Perangkat ${esc(SYNC.device())} · Sumber terbuka (MIT)</p>`;
  $$('[data-role]').forEach(b => b.onclick = () => { AUTH.setView(b.dataset.role); UI.buildNav(); UI.toast('Sekarang melihat sebagai ' + AUTH.peran()); UI.go('dash'); UI.refreshCounts(); });
  $$('[data-go]').forEach(b => b.onclick = () => UI.go(b.dataset.go));
  $('#mOut').onclick = async () => { const p = await SYNC.pending(); if (await UI.confirm(p ? `Masih ada ${p} data menunggu sinkron. Data tetap aman di perangkat ini. Keluar sekarang?` : 'Keluar dari aplikasi?', 'Keluar', 'bad')) { AUTH.logout(); location.reload(); } };
  const pw = $('#mPw'); if (pw) pw.onclick = () => changePw(me);
  $('#mTheme').onclick = () => { setTheme(LS.get('theme', 'dark') === 'light' ? 'dark' : 'light'); UI.rerender(); };
};
function changePw(user, byAdmin) {
  UI.modal(byAdmin ? 'Reset Kata Sandi — ' + user.username : 'Ganti Kata Sandi', `${byAdmin ? '' : '<label class="f">Kata sandi lama</label><input class="in" type="password" id="pwO" autocomplete="current-password">'}<label class="f">Kata sandi baru (min. 6 karakter)</label><input class="in" type="password" id="pwN" autocomplete="new-password"><label class="f">Ulangi kata sandi baru</label><input class="in" type="password" id="pwN2" autocomplete="new-password"><div class="err" id="pwE"></div><button class="btn pri blk" id="pwS">Simpan</button>`, (b, close) => {
    $('#pwS', b).onclick = async () => {
      const n = $('#pwN', b).value, n2 = $('#pwN2', b).value;
      if (!byAdmin && (await passHash(user.username, $('#pwO', b).value)) !== user.hash) return $('#pwE', b).textContent = 'Kata sandi lama salah.';
      if (n.length < 6) return $('#pwE', b).textContent = 'Minimal 6 karakter.'; if (n !== n2) return $('#pwE', b).textContent = 'Ulangan kata sandi tidak sama.';
      const u = await IDB.get('users', user.username); u.hash = await passHash(u.username, n); u.updatedAt = Date.now(); u.dirty = true; await IDB.put('users', u); if (AUTH.me.username === u.username) AUTH.me = u;
      close(); UI.toast('Kata sandi diperbarui', 'ok'); SYNC.kick();
    };
  });
}

/* ---------- MANAJEMEN USER ---------- */
VIEWS.users = async () => {
  if (!AUTH.isSup() || AUTH.isGuest()) return UI.go('dash');
  const atas = u => LEVEL[u.role] > 2 ? LEVEL[u.role] : 0;
  const us = (await IDB.all('users')).filter(u => !u.guest).sort((a, b) => atas(b) - atas(a) || a.role.localeCompare(b.role) || a.ulp.localeCompare(b.ulp) || a.username.localeCompare(b.username));
  const fr = LS.get('uFilter', '');
  $('#main').innerHTML = `${UI.ph('Manajemen Akun User', AUTH.kelola('admin') ? 'Owner: kelola semua akun, termasuk Admin UP3' : 'Tambah, ubah, aktifkan / nonaktifkan akun Yantek, Harmet, dan Pengawas', '<button class="btn pri" id="uAdd">+ Tambah akun</button>')}
   <div class="row" style="margin-bottom:10px"><select class="in" id="uF" style="width:auto"><option value="">Semua peran</option>${Object.keys(ROLE_NAME).map(r => `<option value="${r}" ${fr === r ? 'selected' : ''}>${ROLE_NAME[r]}</option>`).join('')}</select><span class="muted small">${us.length} akun</span></div>
   <div class="scroll card" style="padding:0"><table class="t stack"><thead><tr><th>Pengguna</th><th>Peran</th><th>ULP</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${us.filter(u => !fr || u.role === fr).map(u => `<tr><td><b>${esc(u.username)}</b><br><span class="muted small">${esc(u.nama)}</span></td><td>${esc(ROLE_NAME[u.role] || u.role)}</td><td>${LEVEL[u.role] > 2 ? 'Semua ULP' : esc(u.ulp)}</td><td>${u.active ? '<span class="badge b-sync">Aktif</span>' : '<span class="badge b-pend">Nonaktif</span>'}</td><td>${!AUTH.kelola(u.role) ? '<span class="muted small">Dikelola Owner</span>' : `<div class="row"><button class="btn sm" data-ed="${esc(u.username)}">Ubah</button><button class="btn sm" data-pw="${esc(u.username)}">Reset sandi</button>${u.username !== AUTH.me.username ? `<button class="btn sm ${u.active ? 'bad' : 'ok'}" data-tg="${esc(u.username)}">${u.active ? 'Nonaktifkan' : 'Aktifkan'}</button>` : ''}</div>`}</td></tr>`).join('')}</tbody></table></div>`;
  $('#uF').onchange = e => { LS.set('uFilter', e.target.value); UI.rerender(); };
  $('#uAdd').onclick = () => userForm(null);
  $$('[data-ed]').forEach(b => b.onclick = async () => userForm(await IDB.get('users', b.dataset.ed)));
  $$('[data-pw]').forEach(b => b.onclick = async () => changePw(await IDB.get('users', b.dataset.pw), true));
  $$('[data-tg]').forEach(b => b.onclick = async () => { const u = await IDB.get('users', b.dataset.tg); u.active = !u.active; u.updatedAt = Date.now(); u.dirty = true; await IDB.put('users', u); UI.toast(`${u.username} ${u.active ? 'diaktifkan' : 'dinonaktifkan'}`, 'ok'); SYNC.kick(); UI.rerender(); });
};
function userForm(u) {
  const ed = !!u;
  UI.modal(ed ? 'Ubah Akun' : 'Tambah Akun', `<label class="f">Nama pengguna (huruf kecil, tanpa spasi)</label><input class="in" id="uU" ${ed ? 'disabled' : ''} value="${esc(u ? u.username : '')}" autocapitalize="none">
   <label class="f">Nama lengkap / tampilan</label><input class="in" id="uN" value="${esc(u ? u.nama : '')}">
   <div class="f2"><div><label class="f">Peran</label><select class="in" id="uR">${Object.keys(ROLE_NAME).filter(r => AUTH.kelola(r)).map(r => `<option value="${r}" ${u && u.role === r ? 'selected' : ''}>${ROLE_NAME[r]}</option>`).join('')}</select></div><div><label class="f">ULP</label><select class="in" id="uL">${ULPS.map(x => `<option ${(u ? u.ulp : AUTH.me.ulp) === x.name ? 'selected' : ''}>${x.name}</option>`).join('')}</select></div></div>
   ${ed ? '' : '<label class="f">Kata sandi awal (min. 6)</label><input class="in" id="uP" type="password" autocomplete="new-password">'}
   <div class="err" id="uE"></div><button class="btn pri blk" id="uS">Simpan</button>`, (b, close) => {
    $('#uS', b).onclick = async () => {
      const un = $('#uU', b).value.trim().toLowerCase(), nm = $('#uN', b).value.trim();
      if (!ed && !/^[a-z0-9._@-]{4,32}$/.test(un)) return $('#uE', b).textContent = 'Nama pengguna 4–32 karakter: huruf kecil, angka, titik, minus, @.';
      if (!nm) return $('#uE', b).textContent = 'Nama lengkap wajib.';
      let x = ed ? await IDB.get('users', un) : null; if (!AUTH.kelola($('#uR', b).value) || (x && !AUTH.kelola(x.role))) return $('#uE', b).textContent = 'Akun ini hanya dapat dikelola Owner.';
      if (ed && un === AUTH.me.username && $('#uR', b).value !== x.role) return $('#uE', b).textContent = 'Tidak dapat mengubah peran akun sendiri.';
      if (!ed) { if (await IDB.get('users', un)) return $('#uE', b).textContent = 'Nama pengguna sudah dipakai.'; const pw = $('#uP', b).value; if (pw.length < 6) return $('#uE', b).textContent = 'Kata sandi minimal 6 karakter.'; x = { username: un, active: true, createdAt: Date.now(), by: AUTH.me.username, hash: await passHash(un, pw) }; }
      x.nama = nm; x.role = $('#uR', b).value; x.ulp = $('#uL', b).value; x.updatedAt = Date.now(); x.dirty = true;
      if (ed && un === AUTH.me.username) AUTH.me = x;
      await IDB.put('users', x); close(); UI.toast('Akun tersimpan', 'ok'); SYNC.kick(); UI.rerender();
    };
  });
}

/* ---------- PENGATURAN ---------- */
VIEWS.settings = async () => {
  const sup = AUTH.isSup(); let est = ''; try { const e = await navigator.storage.estimate(); est = `${(e.usage / 1048576).toFixed(1)} MB terpakai dari ±${(e.quota / 1073741824).toFixed(1)} GB`; } catch (x) { }
  const photos = await IDB.all('photos'); const pend = await SYNC.pending();
  const srv = LS.get('srvInfo', null);
  $('#main').innerHTML = `${UI.ph('Pengaturan & Sinkronisasi', 'Server sinkron Google Drive (Google Apps Script). Semua data petugas terkumpul di Google Drive akun pemasang server — petugas tidak perlu login Google. Tanpa server, aplikasi tetap berjalan penuh di perangkat.')}
  <div class="card" id="sInfo">${SYNC.url() ? `<b>☁️ Server sinkron aktif</b>${srv && srv.url === SYNC.url() ? `<br><span class="small">Data tersimpan di Google Drive: <b>${esc(srv.owner || '-')}</b> · server v${esc(srv.version || '?')}${srv.stats ? ` · ${fmtN(srv.stats.entries || 0)} entri, ${fmtN(srv.stats.photos || 0)} foto di server` : ''}</span>${srv.folder ? `<br><a class="small" href="${esc(srv.folder)}" target="_blank" rel="noopener">Buka folder "SIGAP-GM Database" di Google Drive</a> <span class="muted small">(hanya pemilik akun)</span>` : ''}` : '<br><span class="small muted">Tekan "Uji koneksi" untuk melihat akun Google Drive tujuan.</span>'}` : '<b>Server sinkron belum diatur</b><br><span class="small muted">Tempel kode pengaturan dari Pengawas, atau isi URL + kunci di bawah. Cara memasang server: README → "Server sinkron Google Drive".</span>'}</div>
  <div class="card" style="margin-top:12px"><label class="f" for="sCode" style="margin-top:0">Kode / tautan pengaturan dari Pengawas</label><div class="row"><input class="in grow" id="sCode" placeholder="SIGAP1.xxxx… atau tautan #sync=…" autocapitalize="none" spellcheck="false"><button class="btn" id="sApply">Terapkan</button></div></div>
  <div class="card" style="margin-top:12px"><div class="${sup ? '' : 'hide'}"><label class="f" for="sUrl" style="margin-top:0">URL Web App server sinkron</label><input class="in" id="sUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(SYNC.url())}" autocapitalize="none" spellcheck="false">
   <label class="f" for="sKey">Kunci sinkron <span class="muted small">(khusus perangkat pengelola; kosongkan = tersambung lewat akun yang masuk)</span></label><input class="in" id="sKey" value="${esc(SYNC.key())}" autocapitalize="none" spellcheck="false"></div>
   <label class="sw" style="margin-top:12px"><input type="checkbox" id="sAuto" ${LS.get('autoSync', true) ? 'checked' : ''} style="background:#334155"> <span>Sinkron otomatis saat online</span></label>
   <div class="row" style="margin-top:12px"><button class="btn pri" id="sSave">Simpan</button><button class="btn" id="sTest">Uji koneksi</button><button class="btn" id="sNow">Sinkronkan sekarang (${pend})</button>${sup && SYNC.url() ? '<button class="btn" id="sShare">Bagikan ke perangkat lain</button>' : ''}${sup && LS.get('serverUrl', '') ? '<button class="btn ghost" id="sPutus">Putuskan sambungan</button>' : ''}</div>
   <p class="muted small" id="sMsg">Sinkron terakhir: ${fmtDT(LS.get('lastSync', 0))}</p></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Penyimpanan perangkat</h3><p class="muted small">${esc(est)} · ${photos.length} foto · ${fmtN(CUST.total())} pelanggan dimuat</p>
   <div class="row"><button class="btn" id="sSim" style="display:none">Hapus data percobaan lama</button>${sup ? '<button class="btn bad" id="sWipe">Hapus semua entri di perangkat</button>' : ''}</div></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Pasang aplikasi</h3><p class="muted small" style="margin-bottom:0">Android/Windows (Chrome/Edge): menu ⋮ → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>. iPhone (Safari): Bagikan → <b>Tambah ke Layar Utama</b>. Setelah terpasang, aplikasi dapat dibuka tanpa internet.</p><div class="row" style="margin-top:10px"><button class="btn hide" id="sInst">Instal SIGAP-GM</button>${self.Notification && !self.SigapAndroid && Notification.permission === 'default' ? '<button class="btn" id="sNotif">Aktifkan notifikasi tiket</button>' : ''}</div></div>`;
  $('#sSave').onclick = () => { if (!$('#sUrl').value.trim() && SYNC.url()) { $('#sUrl').value = SYNC.url(); $('#sKey').value = SYNC.key(); UI.toast('Sambungan server dipertahankan'); } const u = $('#sUrl').value.trim(); if (u && !/^https:\/\//.test(u)) return UI.toast('URL harus diawali https://', 'bad'); if (u !== SYNC.url()) { LS.set('lastPull', 0); LS.set('rev', 0); LS.set('dbSrv', {}); SYNC.lama = false; } LS.set('serverUrl', u); LS.set('syncKey', $('#sKey').value.trim()); LS.set('autoSync', $('#sAuto').checked); SYNC.simpanSambungan(); UI.netUI(); UI.toast('Pengaturan tersimpan', 'ok'); };
  if ($('#sPutus')) $('#sPutus').onclick = async () => { if (!await UI.confirm('Putuskan perangkat ini dari server? Data baru tidak lagi terkirim sampai disambungkan kembali.', 'Putuskan', 'bad')) return; await SYNC.putuskan(); UI.netUI(); UI.rerender(); };
  $('#sTest').onclick = async () => { $('#sSave').click(); $('#sMsg').textContent = 'Menguji…'; try { const r = await SYNC.call({ action: 'ping' }, 20000); LS.set('srvInfo', { url: SYNC.url(), owner: r.owner || '', version: r.version || '', folder: r.folder || '', stats: r.stats || null, at: Date.now() }); UI.toast('Terhubung ke Google Drive ' + (r.owner || ''), 'ok'); UI.rerender(); } catch (e) { $('#sMsg').textContent = 'Gagal: ' + (e.name === 'AbortError' ? 'waktu habis' : e.message === 'Failed to fetch' ? 'tidak dapat menghubungi server (periksa URL /exec & akses "Siapa saja")' : e.message); } };
  $('#sApply').onclick = async () => { try { SYNC.applyCode($('#sCode').value); UI.netUI(); UI.toast('Pengaturan server diterapkan', 'ok'); UI.rerender(); setTimeout(() => $('#sTest') && $('#sTest').click(), 50); } catch (e) { UI.toast(e.message, 'bad'); } };
  const sh = $('#sShare'); if (sh) sh.onclick = () => { const link = SYNC.link(true), code = SYNC.code(true);
    UI.modal('Bagikan pengaturan server', `<p class="small">Kirim <b>tautan</b> ini lewat WhatsApp ke petugas Yantek/Harmet — dibuka di browser HP/laptop, server langsung tersambung. Untuk APK Android: salin <b>kode</b> lalu tempel di halaman masuk → <b>Sambungkan ke server</b>. Petugas lalu <b>masuk dengan akunnya sendiri</b>; data langsung terkirim ke Pengawas.</p>
      <label class="f">Tautan</label><textarea class="in" id="shL" rows="3" readonly>${esc(link)}</textarea><label class="f">Kode</label><textarea class="in" id="shC" rows="3" readonly>${esc(code)}</textarea>
      <p class="muted small">Tautan ini <b>tidak memuat kunci rahasia</b>: tanpa akun yang terdaftar (dibuat di menu Akun), tidak ada yang bisa mengirim atau membaca data.</p><div class="row"><button class="btn pri" id="shCopyL">Salin tautan</button><button class="btn" id="shCopyC">Salin kode</button>${navigator.share ? '<button class="btn" id="shWa">Bagikan…</button>' : ''}</div>`, (b) => {
      const cp = async t => { try { await navigator.clipboard.writeText(t); UI.toast('Disalin', 'ok'); } catch (x) { UI.toast('Salin manual: tekan lama teks di atas', 'bad'); } };
      $('#shCopyL', b).onclick = () => cp(link); $('#shCopyC', b).onclick = () => cp(code);
      const w = $('#shWa', b); if (w) w.onclick = () => navigator.share({ title: 'Pengaturan server SIGAP-GM', text: 'Buka tautan ini untuk menghubungkan SIGAP-GM ke server sinkron:\n' + link + '\n\nKode (untuk APK): ' + code }).catch(() => { });
    }); };
  const nt = $('#sNotif'); if (nt) nt.onclick = async () => { const p = await Notification.requestPermission(); UI.toast(p === 'granted' ? 'Notifikasi tiket aktif' : 'Notifikasi tidak diizinkan', p === 'granted' ? 'ok' : 'bad'); nt.remove(); };
  $('#sNow').onclick = async () => { $('#sSave').click(); await SYNC.run(false); };
  IDB.all('entries').then(L => { const es = L.filter(e => e.sim && !e.deleted), b = $('#sSim'); if (!b || !es.length) return; b.style.display = ''; b.textContent = `Hapus data percobaan lama (${es.length})`;
    b.onclick = async () => { if (!await UI.confirm(`Hapus ${es.length} data percobaan lama dari versi sebelumnya? Data ini bukan laporan asli.`, 'Hapus', 'bad')) return; for (const e of es) { e.deleted = true; await ENT.save(e); } UI.toast('Data percobaan lama dihapus', 'ok'); UI.refreshCounts(); UI.rerender(); }; });
  const w = $('#sWipe'); if (w) w.onclick = async () => { if (!await UI.confirm('Hapus SEMUA entri & foto di perangkat ini? Data yang sudah tersinkron tetap ada di server. Data yang belum tersinkron akan hilang.', 'Hapus semua', 'bad')) return; await IDB.clear('entries'); await IDB.clear('photos'); LS.set('fotoQ', []); LS.set('lastPull', 0); LS.set('rev', 0); UI.toast('Data perangkat dihapus'); UI.refreshCounts(); };
  if (self._bip) { const b = $('#sInst'); b.classList.remove('hide'); b.onclick = async () => { self._bip.prompt(); self._bip = null; b.classList.add('hide'); }; }
};

/* ---------- EKSPOR EXCEL + GAMBAR ---------- */
const xlDate = ts => new Date(ts - new Date(ts).getTimezoneOffset() * 60000);
/* jalankan fn untuk tiap item dengan n pekerjaan sekaligus */
async function paralel(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const x = items[i++]; try { await fn(x); } catch (e) { console.warn(e); } } })); }
async function exportExcel(list) {
  if (!list || !list.length) return UI.toast('Tidak ada data untuk diekspor', 'bad');
  const md = UI.modal('Membuat Excel', `<p class="muted" id="xMsg" style="margin-top:0">Menyiapkan…</p><div class="prog"><i id="xBar"></i></div>`);
  const msg = t => { const m = $('#xMsg'); if (m) m.textContent = t; }, bar = v => { const m = $('#xBar'); if (m) m.style.width = v + '%'; };
  try {
    if (!self.ExcelJS) { msg('Memuat pustaka Excel…'); await CUST.loadScript('lib/exceljs.min.js'); }
    const wb = new ExcelJS.Workbook(); wb.creator = 'SIGAP-GM'; wb.created = new Date();
    const ws = wb.addWorksheet('Rekap Gangguan', { views: [{ state: 'frozen', ySplit: 4, xSplit: 2 }], pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const cols = [
      ['No', 5], ['No. Tiket', 20], ['Waktu Entri', 17], ['Petugas Yantek', 22], ['ULP', 13], ['ID Pelanggan', 15], ['No. Meter', 15], ['Nama Pelanggan', 24], ['Alamat', 34], ['Desa/Kelurahan', 18], ['Kecamatan', 18], ['Kabupaten/Kota', 18], ['Tarif/Daya', 13], ['Layanan', 13], ['Merek/Tahun', 15], ['No. HP', 15], ['No. Gangguan', 16],
      ['Status Kunjungan', 20], ['Jenis Gangguan', 22], ['Catatan Yantek', 32], ['Latitude', 12], ['Longitude', 12], ['Akurasi (m)', 10], ['Link Google Maps', 16], ['Foto Before (Yantek)', 22], ['Foto BA Gangguan', 22],
      ['Petugas Harmet', 22], ['Status Pemeliharaan', 20], ['Waktu Selesai', 17], ['Catatan Harmet', 32], ['Lat/Lon Harmet', 22], ['Foto After (Harmet)', 22], ['Foto BA Pemeliharaan', 22], ['Status Sinkron', 15]
    ];
    const PC = { before: 25, ba: 26, after: 32, bah: 33 }; // kolom foto (1-based)
    ws.columns = cols.map(([h, w]) => ({ width: w }));
    ws.mergeCells(1, 1, 1, cols.length); ws.getCell(1, 1).value = 'SIGAP-GM — REKAP GANGGUAN & PENANGANAN METER · ' + (CFG.UNIT || '');
    ws.getCell(1, 1).font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }; ws.getCell(1, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF071124' } }; ws.getRow(1).height = 26;
    ws.mergeCells(2, 1, 2, cols.length); ws.getCell(2, 1).value = `Dicetak ${fmtDT(Date.now())} oleh ${AUTH.me.nama} (${AUTH.me.username}) · ${list.length} data · SIGAP-GM v${CFG.APP_VERSION}`; ws.getCell(2, 1).font = { italic: true, color: { argb: 'FF334155' } };
    const hr = ws.getRow(4); cols.forEach(([h], i) => { const c = hr.getCell(i + 1); c.value = h; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2147' } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; c.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }; });
    hr.height = 34; ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: cols.length } };
    const IMG_W = 150, IMG_H = 112, ROW_H = 92; // px/pt
    const placeImg = async (pid, r, c) => {
      const d = await PHOTO.get(pid); if (!d) return false;
      const img = await PHOTO.img(d); const s = Math.min(IMG_W / img.naturalWidth, IMG_H / img.naturalHeight);
      const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
      const id = wb.addImage({ base64: d, extension: 'jpeg' });
      const colPx = (cols[c - 1][1] * 7 + 5), rowPx = ROW_H * 96 / 72;
      ws.addImage(id, { tl: { col: c - 1 + Math.max(0, (colPx - w) / 2) / colPx, row: r - 1 + Math.max(0, (rowPx - h) / 2) / rowPx }, ext: { width: w, height: h }, editAs: 'oneCell' });
      return true;
    };
    // ambil semua foto lebih dulu secara paralel (4 sekaligus) — jauh lebih cepat daripada satu per satu
    const ids = list.flatMap(e => [e.fotoBefore, e.fotoBA, e.fotoAfter, e.fotoBAH]).filter(Boolean); let sdh = 0;
    await paralel(ids, 4, async id => { await PHOTO.get(id); sdh++; if (sdh % 4 === 0 || sdh === ids.length) { msg(`Mengambil foto ${sdh} dari ${ids.length}…`); bar(Math.round(sdh / Math.max(1, ids.length) * 40)); } });
    for (let i = 0; i < list.length; i++) {
      const e = list[i]; const r = 5 + i; msg(`Menyusun baris ${i + 1} dari ${list.length} (dengan foto)…`); bar(40 + Math.round(i / list.length * 55));
      const row = ws.getRow(r);
      const vals = [i + 1, e.noTiket, xlDate(e.createdAt), e.createdByName || e.createdBy, e.ulp, e.idpel, e.nokwh, e.nama, e.alamat, e.kel || '', e.kec || '', e.kab || '', `${e.tarif}/${e.daya}`, e.layanan || '', `${e.merek} ${e.tahun} ${e.jmeter || ''}`.trim(), e.hp, rapi(e.noGangguan), e.statusKunjungan, e.jenis, e.catatan, e.lat, e.lon, e.acc, null, '', '', e.assignedName || '', e.status, e.selesaiAt ? xlDate(e.selesaiAt) : '', rapi(e.h_catatan), e.h_lat ? `${e.h_lat}, ${e.h_lon}` : '', '', '', e.sync === 'pending' ? 'Menunggu Sinkron' : 'Tersinkron'];
      vals.forEach((v, k) => { row.getCell(k + 1).value = v; });
      row.getCell(6).value = String(e.idpel); row.getCell(7).value = String(e.nokwh || '');
      row.getCell(3).numFmt = 'dd/mm/yyyy hh:mm'; row.getCell(29).numFmt = 'dd/mm/yyyy hh:mm';
      row.getCell(24).value = { text: 'Buka Maps', hyperlink: mapsUrl(e.lat, e.lon) }; row.getCell(24).font = { color: { argb: 'FF0563C1' }, underline: true };
      row.height = ROW_H;
      row.eachCell({ includeEmpty: true }, c => { c.alignment = { vertical: 'middle', wrapText: true, horizontal: c.alignment && c.alignment.horizontal }; c.border = { top: { style: 'thin', color: { argb: 'FFCBD5E1' } }, bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } }, left: { style: 'thin', color: { argb: 'FFCBD5E1' } }, right: { style: 'thin', color: { argb: 'FFCBD5E1' } } }; });
      const stc = row.getCell(28); const colr = { [ST.BARU]: 'FFFEF3C7', [ST.TUGAS]: 'FFEDE9FE', [ST.PROSES]: 'FFE0F2FE', [ST.SELESAI]: 'FFDCFCE7', [ST.TUTUP]: 'FFF1F5F9' }[e.status]; if (colr) stc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colr } };
      for (const [k, c] of [['fotoBefore', PC.before], ['fotoBA', PC.ba], ['fotoAfter', PC.after], ['fotoBAH', PC.bah]]) { if (e[k]) { const ok = await placeImg(e[k], r, c); if (!ok) row.getCell(c).value = 'Foto belum terunduh'; } else row.getCell(c).value = '—'; }
      if (i % 5 === 4) await sleep(0);
    }
    // ringkasan
    const s2 = wb.addWorksheet('Ringkasan'); s2.columns = [{ width: 34 }, { width: 14 }, { width: 12 }];
    s2.addRow(['Ringkasan SIGAP-GM', '', '']).font = { bold: true, size: 14 }; s2.addRow([]);
    s2.addRow(['Status', 'Jumlah', '%']).font = { bold: true };
    Object.values(ST).forEach(s => { const n = list.filter(e => e.status === s).length; s2.addRow([s, n, list.length ? n / list.length : 0]).getCell(3).numFmt = '0.0%'; });
    s2.addRow([]); s2.addRow(['Jenis gangguan', 'Jumlah', '%']).font = { bold: true };
    JENIS.forEach(j => { const n = list.filter(e => e.jenis === j).length; if (n) s2.addRow([j, n, n / list.length]).getCell(3).numFmt = '0.0%'; });
    msg('Menulis file…'); bar(97);
    const buf = await wb.xlsx.writeBuffer();
    const name = `SIGAP-GM_Rekap_${ymd(Date.now())}_${pad(new Date().getHours())}${pad(new Date().getMinutes())}.xlsx`;
    await saveFile(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
    bar(100); md.close();
  } catch (e) { console.error(e); msg('Gagal membuat Excel: ' + e.message); }
}
async function saveFile(blob, name) {
  if (self.SigapAndroid && SigapAndroid.saveFile) {
    const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
    const p = SigapAndroid.saveFile(name, b64, blob.type); UI.toast('Tersimpan di folder Download: ' + name, 'ok'); return p;
  }
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  UI.toast('Excel diunduh: ' + name, 'ok');
}

/* ---------- PETA SEBARAN (Leaflet + OpenStreetMap) ---------- */
const ST_COLOR = { [ST.BARU]: '#f59e0b', [ST.TUGAS]: '#a78bfa', [ST.PROSES]: '#38bdf8', [ST.SELESAI]: '#22c55e', [ST.TUTUP]: '#64748b' };
async function renderMap(L) {
  const box = $('#map'); if (!box) return;
  try {
    if (!self.L || !self.L.map) {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'lib/leaflet.css'; document.head.appendChild(css);
      await CUST.loadScript('lib/leaflet.js');
    }
    if (!$('#map')) return;
    box.innerHTML = ''; const lf = self.L;
    const m = lf.map(box, { zoomControl: true, attributionControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false, inertia: false }).setView(ulpBy(AUTH.me.ulp).c, 12);
    lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    const pts = [];
    L.filter(e => isFinite(e.lat) && isFinite(e.lon)).forEach(e => {
      const mk = lf.circleMarker([e.lat, e.lon], { radius: 8, color: '#fff', weight: 2, fillColor: ST_COLOR[e.status] || '#22d3ee', fillOpacity: .9 }).addTo(m);
      mk.bindPopup(`<b>${esc(e.noTiket)}</b><br>${esc(e.nama)} · ${esc(e.idpel)}<br>${esc(e.jenis)}<br><i>${esc(e.status)}</i><br><a href="#" data-pop="${esc(e.id)}">Buka detail</a>`);
      pts.push([e.lat, e.lon]);
    });
    m.on('popupopen', ev => { const a = ev.popup.getElement().querySelector('[data-pop]'); if (a) a.onclick = x => { x.preventDefault(); openDetail(a.dataset.pop); }; });
    if (pts.length > 1) m.fitBounds(pts, { padding: [24, 24], maxZoom: 16 }); else if (pts.length) m.setView(pts[0], 16);
    const lg = lf.control({ position: 'bottomleft' }); lg.onAdd = () => { const d = document.createElement('div'); d.className = 'maplg'; d.innerHTML = Object.entries(ST_COLOR).map(([k, c]) => `<span><i style="background:${c}"></i>${esc(k)}</span>`).join(''); return d; }; lg.addTo(m);
    $('#mapInfo').textContent = `${pts.length} titik gangguan`;
    UI.charts.push({ destroy: () => { m.stop(); m.remove(); } });
  } catch (e) { box.innerHTML = `<div class="empty" style="border:0">Peta tidak dapat dimuat (${esc(e.message)}). Pastikan perangkat online.</div>`; }
}

/* ---------- Ringkasan tiket untuk WhatsApp ---------- */
function waText(e) {
  return [`*SIGAP-GM · ${e.noTiket}*`, `Status: ${e.status}`, `Pelanggan: ${e.nama} (${e.idpel})`, `Alamat: ${e.alamat} (${wilayah(e)})`, `Tarif/Daya: ${e.tarif || '-'} / ${e.daya || '-'} VA${e.layanan ? ' · ' + e.layanan : ''}`, `Jenis: ${e.jenis}`, `Catatan: ${e.catatan || '-'}`,
    `Lokasi: ${mapsUrl(e.lat, e.lon)}`, `Dilaporkan: ${fmtDT(e.createdAt)} · ${e.createdByName || e.createdBy}`, e.assignedName ? `Harmet: ${e.assignedName}` : '', e.h_catatan ? `Tindakan: ${rapi(e.h_catatan)}` : ''].filter(Boolean).join('\n');
}

/* ---------- IMPOR DATABASE PELANGGAN (Excel / CSV / paket SIGAP) ---------- */
const COLMAP = {
  tikor: ['TIKORPELANGGAN', 'TIKOR', 'KOORDINAT'], kx: ['KOORDINATX', 'LONGITUDE'], ky: ['KOORDINATY', 'LATITUDE'],
  idpel: ['IDPEL', 'IDPELANGGAN', 'ID'], nokwh: ['NOMORKWH', 'NOKWH', 'NOMETER', 'NOMORMETER', 'NOMORKWHMETER'], nama: ['NAMA', 'NAMAPELANGGAN', 'NAMAPEL'],
  alamat: ['ALAMAT', 'ALAMATPELANGGAN', 'JALAN'], merek: ['MEREKKWH', 'MERKKWH', 'MEREK', 'MERK', 'MEREKMETER'], tahun: ['TAHUNTERAKWH', 'THTERAKWH', 'TAHUNTERA', 'THTERA', 'TAHUNBUAT', 'TAHUN'],
  tarif: ['TARIF'], daya: ['DAYA'], kab: ['KAB', 'KABUPATENKOTA', 'KABUPATEN', 'KOTA', 'KABKOTA', 'NAMAKAB'], kec: ['KEC', 'KECAMATAN', 'NAMAKEC'], kel: ['KEL', 'KELURAHANDESA', 'KELURAHAN', 'DESA', 'NAMAKEL'],
  gardu: ['NAMAGARDU', 'GARDU', 'KDGARDU', 'KODEGARDU', 'NAMAGD'], jenis: ['JENISLAYANAN', 'JENISPELANGGAN', 'JENIS', 'LAYANAN'], ulp: ['UNITUP', 'ULP', 'NAMAULP', 'UNIT', 'KDULP', 'NAMAUP']
};
const UNIT_CODE = { '12801': 'medan-timur', '12802': 'belawan', '12803': 'helvetia', '12804': 'labuhan', '12805': 'denai' };
function mapHeader(hdr) {
  const n = hdr.map(h => String(h == null ? '' : h).toUpperCase().replace(/[^A-Z0-9]/g, ''));
  const out = {}; for (const [k, al] of Object.entries(COLMAP)) { for (const a of al) { const i = n.indexOf(a); if (i >= 0) { out[k] = i; break; } } }
  return out;
}
function parseCSV(text) {
  const first = text.slice(0, 2000).split(/\r?\n/)[0]; const d = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === d) { row.push(f); f = ''; } else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function slugOfUlp(v, fallback) {
  const s = String(v == null ? '' : v).toUpperCase().trim(); if (!s) return fallback;
  for (const [code, slug] of Object.entries(UNIT_CODE)) if (s.startsWith(code)) return slug;
  const u = ULPS.find(u => s.includes(u.name)); return u ? u.slug : fallback;
}
function importDialog() {
  UI.modal('Impor Database Pelanggan', `<p class="muted small" style="margin-top:0">Pilih file <b>DIL</b> berformat <b>.xlsx</b>, <b>.csv</b>, atau paket <b>SIGAP-GM (.js)</b>. File diproses dan disimpan <b>di perangkat ini</b>. Baru dikirim ke server bila Pengawas menekan "Kirim database ke semua perangkat".</p>
   <div class="infobox small">Kolom yang dikenali otomatis: IDPEL, NOMORKWH, NAMA, ALAMAT, MEREK_KWH, TAHUN_TERA_KWH, TARIF, DAYA, KAB, KECAMATAN, KELURAHAN, GARDU, JENIS_LAYANAN, UNITUP. Minimal wajib: <b>IDPEL, NAMA, ALAMAT</b>. Untuk file sangat besar (&gt;100 ribu baris) gunakan CSV agar lebih ringan.</div>
   <label class="f" for="iUlp">Jika file tidak memiliki kolom ULP/UNITUP, masukkan ke ULP:</label><select class="in" id="iUlp">${ULPS.map(u => `<option value="${u.slug}" ${u.name === AUTH.me.ulp ? 'selected' : ''}>ULP ${titleCase(u.name)}</option>`).join('')}</select>
   <label class="btn pri blk" for="iFile" style="margin-top:12px">Pilih file…</label><input type="file" id="iFile" class="hide" accept=".xlsx,.csv,.txt,.js,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain,application/javascript">
   <p class="muted small" id="iMsg" style="margin:10px 0 0"></p><div class="prog hide" id="iProg"><i></i></div>`, (b, close) => {
    const msg = t => { $('#iMsg', b).textContent = t; }, bar = v => { const p = $('#iProg', b); p.classList.remove('hide'); $('i', p).style.width = v + '%'; };
    $('#iFile', b).onchange = async ev => {
      const file = ev.target.files[0]; if (!file) return; const fb = $('#iUlp', b).value;
      const t0 = Date.now();
      try {
        msg(`Membaca ${file.name} (${(file.size / 1048576).toFixed(1)} MB)…`); bar(5); await sleep(30);
        let total = 0;
        if (/\.js$/i.test(file.name)) { total = await CUST.importPackJs(await file.text()); }
        else {
          let rows;
          if (/\.xlsx$/i.test(file.name)) {
            if (!self.ExcelJS) { msg('Memuat pustaka Excel…'); await CUST.loadScript('lib/exceljs.min.js'); }
            const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); const ws = wb.worksheets[0]; rows = [];
            ws.eachRow({ includeEmpty: false }, r => { const v = r.values.slice(1).map(x => x && typeof x === 'object' ? (x.text || x.result || (x.richText ? x.richText.map(t => t.text).join('') : '')) : x); rows.push(v); });
          } else rows = parseCSV(await file.text());
          bar(35);
          let hi = rows.findIndex(r => { const m = mapHeader(r); return m.idpel != null && m.nama != null; });
          if (hi < 0) throw new Error('Kolom IDPEL dan NAMA tidak ditemukan pada baris judul.');
          const M = mapHeader(rows[hi]); const groups = {};
          for (let i = hi + 1; i < rows.length; i++) {
            const r = rows[i]; if (!r || !r.length) continue; const o = {}; for (const [k, ix] of Object.entries(M)) o[k] = r[ix];
            if (!o.alamat && o.nama) o.alamat = '-';
            const sl = M.ulp != null ? slugOfUlp(o.ulp, fb) : fb; (groups[sl] = groups[sl] || []).push(o);
          }
          const ks = Object.keys(groups); let k = 0;
          for (const sl of ks) { msg(`Menyusun database ULP ${titleCase(ulpBy(sl).name)} (${fmtN(groups[sl].length)} baris)…`); total += await CUST.importRows(sl, groups[sl], file.name); k++; bar(35 + k / ks.length * 60); await sleep(10); }
        }
        bar(100); const pi = (await IDB.kv('packIndex')) || {}; const sl = Object.values(pi).filter(x => x.at >= t0).map(x => x.slug);
        close(); UI.toast(`Impor selesai: ${fmtN(total)} pelanggan tersimpan di perangkat`, 'ok'); await loadUlps(sl);
        if (SYNC.url() && AUTH.isSup() && !AUTH.isGuest() && UI.view === 'pelanggan') setTimeout(() => $('#pKirim') && $('#pKirim').click(), 600);
      } catch (e) { console.error(e); msg('Gagal impor: ' + e.message); }
    };
  });
}

/* ---------- CADANGKAN & PULIHKAN ---------- */
VIEWS.backup = async () => {
  const ents = await IDB.all('entries'), photos = await IDB.all('photos');
  $('#main').innerHTML = `${UI.ph('Cadangkan & Pulihkan Data', 'Pindahkan data antar perangkat tanpa server — cocok untuk area tanpa sinyal')}
  <div class="grid g2">
   <div class="card"><h3 style="font-size:16px">Cadangkan</h3><p class="muted small">${fmtN(ents.filter(e => !e.deleted).length)} tiket · ${fmtN(photos.length)} foto · pelanggan manual · koordinat referensi · akun. Disimpan sebagai file <b>.json</b>.</p><button class="btn pri blk" id="bkSave">Unduh file cadangan</button></div>
   <div class="card"><h3 style="font-size:16px">Pulihkan / gabungkan</h3><p class="muted small">Pilih file cadangan SIGAP-GM. Data digabung: tiket yang lebih baru tidak akan ditimpa oleh yang lebih lama.</p><label class="btn blk" for="bkFile">Pilih file cadangan…</label><input type="file" id="bkFile" class="hide" accept=".json,application/json"><p class="muted small" id="bkMsg"></p></div>
  </div>`;
  $('#bkSave').onclick = async () => {
    const data = { app: 'SIGAP-GM', version: CFG.APP_VERSION, at: Date.now(), device: SYNC.device(), entries: await IDB.all('entries'), photos: await IDB.all('photos'), manual: await IDB.all('manual'), coords: await IDB.all('coords'), users: (await IDB.all('users')).filter(u => !u.guest) };
    await saveFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), `SIGAP-GM_Cadangan_${ymd(Date.now())}_${pad(new Date().getHours())}${pad(new Date().getMinutes())}.json`);
  };
  $('#bkFile').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return; const m = $('#bkMsg');
    try {
      m.textContent = 'Membaca…'; const d = JSON.parse(await f.text()); if (d.app !== 'SIGAP-GM') throw new Error('Bukan file cadangan SIGAP-GM');
      let ne = 0;
      for (const e of d.entries || []) { const cur = await IDB.get('entries', e.id); if (!cur || (e.updatedAt || 0) > (cur.updatedAt || 0)) { await IDB.put('entries', { ...e, sync: e.sync || 'pending' }); ne++; } }
      try { localStorage.removeItem('sigap_fotoQ'); } catch (x) { } // antrean foto dihitung ulang setelah pemulihan
      for (const p of d.photos || []) if (!(await IDB.get('photos', p.id))) await IDB.put('photos', p);
      for (const x of d.manual || []) { await IDB.put('manual', x); CUST.manual.set(x.idpel, x); }
      for (const x of d.coords || []) { const cur = await IDB.get('coords', x.idpel); if (!cur || (x.at || 0) > (cur.at || 0)) await IDB.put('coords', x); }
      for (const u of d.users || []) { const cur = await IDB.get('users', u.username); if (!cur || (u.updatedAt || 0) > (cur.updatedAt || 0)) await IDB.put('users', u); }
      m.textContent = `Selesai: ${ne} tiket dipulihkan/diperbarui.`; UI.toast('Data cadangan berhasil digabung', 'ok'); UI.refreshCounts();
    } catch (e) { m.textContent = 'Gagal: ' + e.message; }
  };
};

/* ---------- PANDUAN ---------- */
VIEWS.panduan = async () => {
  const link = (u, t) => u ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : '';
  $('#main').innerHTML = `${UI.ph('Panduan Penggunaan', 'SIGAP-GM — Sistem Informasi Gangguan &amp; Penanganan Meter · v' + esc(CFG.APP_VERSION))}
  <div class="card"><h3 style="font-size:16px">Video tutorial (suara Bahasa Indonesia)</h3>
   <video id="pvid" controls preload="none" playsinline poster="video/poster.jpg" style="width:100%;max-height:70vh;border-radius:12px;background:#000;margin-top:10px"><source src="video/panduan-sigap-gm.mp4" type="video/mp4"></video>
   <p class="muted small" id="pvMsg" style="margin:6px 0 0">Durasi 6 menit: pasang aplikasi, lalu satu laporan diikuti dari Yantek, Pengawas, Harmet, sampai selesai dan diunduh ke Excel.</p></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Video: Database pelanggan — isi otomatis &amp; bila data tidak ditemukan</h3>
   <video controls preload="none" playsinline poster="${self.SigapAndroid ? esc(CFG.WEB_URL || '') : ''}download/video-database.jpg" style="width:100%;max-height:70vh;border-radius:12px;background:#000;margin-top:10px"><source src="${self.SigapAndroid ? esc(CFG.WEB_URL || '') : ''}download/video-database.mp4" type="video/mp4"></video>
   <p class="muted small" style="margin:6px 0 0">Ketik IDPEL / No. meter → data terisi otomatis · data tidak ada → isi manual, edit &amp; simpan.${self.SigapAndroid ? ' (diputar dari internet)' : ''}</p></div>
  <div class="grid g2" style="margin-top:12px">
   <div class="card"><h3 style="font-size:16px">1 · Yantek — Entri gangguan</h3><ol class="small guide"><li>Buka menu <b>Entri</b>.</li><li>Cari pelanggan dengan IDPEL, nomor meter, nama, atau alamat, atau tekan <b>Pindai</b> untuk membaca barcode meter.</li><li>Tekan <b>Ambil GPS Satelit</b> (di luar ruangan untuk akurasi terbaik).</li><li>Pilih <b>jenis gangguan</b> &amp; <b>status kunjungan</b>, tulis catatan — saran AI muncul otomatis.</li><li>Ambil <b>Foto Before</b> dan <b>Foto BA</b>, lalu <b>Simpan &amp; Kirim ke Pengawas</b>.</li></ol></div>
   <div class="card"><h3 style="font-size:16px">2 · Pengawas — Verifikasi</h3><ol class="small guide"><li>Buka menu <b>Verifikasi</b>.</li><li>Ketuk laporan untuk melihat detail, foto, dan lokasi.</li><li>Pilih Petugas Harmet lalu tekan <b>Verifikasi &amp; Tugaskan</b>, atau <b>Tutup</b> bila normal.</li><li>Pantau dasbor, peta sebaran, dan unduh <b>Excel bergambar</b>.</li></ol></div>
   <div class="card"><h3 style="font-size:16px">3 · Harmet — Pemeliharaan</h3><ol class="small guide"><li>Buka menu <b>Tugas</b> dan pilih tiket.</li><li>Gunakan <b>Navigasi Maps</b> menuju lokasi, lalu <b>Cocokkan meter dengan barcode</b> (opsional).</li><li>Ambil <b>GPS verifikasi</b>, pilih status &amp; tulis tindakan teknis.</li><li>Ambil <b>Foto After</b> &amp; <b>BA Pemeliharaan</b>, lalu <b>Simpan</b>.</li></ol></div>
   <div class="card"><h3 style="font-size:16px">Offline &amp; sinkron</h3><ul class="small guide"><li>Semua data tersimpan di perangkat — aplikasi bekerja <b>tanpa internet</b>.</li><li>Bila server sinkron diatur (menu Pengaturan), data terkirim otomatis ke Google Drive pengelola saat online.</li><li>Perangkat baru: buka <b>tautan pengaturan</b> dari Pengawas, atau tempel <b>kode</b> di Pengaturan &amp; Sinkron → Terapkan.</li><li>Tanpa server: gunakan <b>Cadangkan &amp; Pulihkan</b> untuk memindahkan data antar perangkat.</li></ul></div>
  </div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Pasang di HP &amp; komputer</h3><ul class="small guide"><li><b>Android (APK)</b>: unduh APK → buka → izinkan "Instal dari sumber ini" → izinkan Lokasi &amp; Kamera.</li><li><b>Android / Windows / Mac / Linux (Chrome atau Edge)</b>: buka alamat web → menu ⋮ → <b>Instal aplikasi</b>.</li><li><b>iPhone/iPad (Safari)</b>: Bagikan → <b>Tambah ke Layar Utama</b>.</li><li><b>Windows tanpa internet</b>: unduh ZIP Windows → ekstrak → klik dua kali <b>Jalankan SIGAP-GM.bat</b> (terbuka di Edge/Chrome seperti aplikasi).</li><li><b>Database DIL di perangkat mana pun</b>: menu <b>Pelanggan → Impor DIL</b> → pilih file <code>SIGAP-GM-DIL-….sigap.js</code> atau Excel DIL. Diproses di perangkat; terkirim ke server hanya bila Pengawas menekan <b>Kirim database ke semua perangkat</b>.</li><li>Tanpa akun Google/Gmail dan tanpa akun lain — cukup buka tautan, lalu pilih <b>Masuk sebagai Tamu</b> atau akun petugas.</li></ul>
   <div class="row" style="margin-top:10px">${link(CFG.WEB_URL, 'Buka versi web')}${link(CFG.APK_URL, 'Unduh APK Android')}${link(CFG.SOURCE_URL, 'Kode sumber (open source)')}</div></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Yang baru di v2.7.0</h3><ul class="small guide"><li><b>Isian entri tinggal pilih</b>: merek, tahun, jenis meter, jenis pelanggan, gangguan, kunjungan, dan catatan cukup diketuk. Tidak sesuai lapangan? Ketuk lagi, pilih yang benar atau ketik sendiri; data asli dari database tetap ditampilkan.</li><li>Ketik sebagian IDPEL / No. meter untuk memunculkan daftar pelanggan yang cocok.</li><li>Jenis gangguan baru di urutan teratas: <b>Meter terbakar</b> dan <b>Terminal kWh terbakar</b>. "CT/PT rusak" dihapus.</li><li><b>Akses petugas dibatasi</b>: Yantek dan Harmet hanya melihat menu petugas. Isi cepat akun dan Mode Tamu dihapus dari halaman masuk.</li><li><b>Owner</b> punya wewenang penuh, termasuk melihat aplikasi sebagai peran lain.</li></ul></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Yang baru di v2.6.0</h3><ul class="small guide"><li><b>Sinkron otomatis lewat akun</b>: HP petugas cukup tahu alamat server, lalu masuk dengan akunnya sendiri — tanpa kode rahasia. Akun yang dibuat Pengawas langsung bisa dipakai di HP mana pun.</li><li>Entri Yantek <b>langsung terlihat di akun Pengawas</b> ULP petugas tersebut (walau pelanggannya di ULP lain) dan tugas langsung masuk ke Harmet; pantauan tiap 15 detik.</li><li><b>Form entri disederhanakan</b>: IDPEL, No. meter (ketik/pindai barcode), merek, tahun meter, jenis meter, jenis pelanggan, GPS satelit presisi (wajib), jenis gangguan dengan kotak cari, status kunjungan (opsional). Data dari database terkunci; tombol <b>Koreksi data</b> bila tidak sesuai lapangan.</li><li>Unggah foto 2× lebih cepat; unduh Excel mengambil foto secara paralel.</li></ul></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Yang baru di v2.5.2</h3><ul class="small guide"><li><b>Sambungkan dari halaman masuk</b>: Owner, Admin, dan akun baru bisa langsung dipakai di perangkat baru.</li><li><b>Sambungan server permanen</b>: cukup disambungkan satu kali per perangkat.</li><li><b>Database pelanggan asli dari server</b>: data pelanggan tiruan dihapus. Perangkat yang tersambung mengunduh database asli secara otomatis.</li><li><b>Hanya data lapangan</b>: pembuat data, GPS, dan foto tiruan dihapus dari aplikasi. Titik lokasi selalu dari GPS perangkat, foto selalu dari kamera atau galeri.</li><li><b>Akun Owner dan Admin UP3</b>: Owner mengelola seluruh akun; Admin UP3 mengelola Yantek, Harmet, dan Pengawas. Keduanya memantau semua unit dari satu dasbor.</li><li><b>Data pelanggan lengkap di form Entri</b>: tarif, daya, nama, alamat, desa/kelurahan, kecamatan, dan kabupaten/kota terisi otomatis dari database. Pelanggan di luar database diisi manual di tempat yang sama.</li><li><b>41 jenis kerusakan kWh meter</b>, dikelompokkan untuk prabayar, pascabayar, dan keduanya.</li><li>Tautan penyambung server kini juga bekerja saat aplikasi sudah terbuka.</li><li><b>Satu sinkron untuk Yantek, Harmet, dan Pengawas</b>: perubahan tiap peran digabung per kolom, tidak saling menimpa walau jam HP berbeda atau sempat offline. Data peran lain masuk ±20 detik, lengkap dengan kabar tiket/tugas baru.</li><li><b>Pindai barcode/QR meter</b> (opsional) di form Yantek, pencarian pelanggan, pelanggan manual, dan meter baru Harmet. Bisa dari kamera atau foto, bekerja offline.</li><li><b>Database pelanggan dari server</b>: Pengawas mengirim DIL sekali, perangkat lain mengunduh otomatis.</li><li>Titik lokasi pelanggan dari DIL, status sinkron tim, saran Harmet dengan tugas paling sedikit, dan penanda tiket lewat 24 jam.</li></ul></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Yang baru di v2.3.0</h3><ul class="small guide"><li><b>Server sinkron Google Drive</b>: data semua petugas terkumpul di Google Drive pengelola (lembar Laporan + folder foto), tanpa login Google bagi petugas.</li><li><b>Bagikan ke perangkat lain</b>: Pengawas mengirim satu tautan/kode, perangkat lain langsung terhubung ke server.</li><li>Pengaturan menampilkan akun Drive tujuan, jumlah data di server, dan tautan folder.</li></ul></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">Yang baru di v2.2.0</h3><ul class="small guide"><li><b>Isi otomatis dari DIL</b>: ketik IDPEL atau No. meter → semua data pelanggan (nama, alamat, tarif/daya, merek/tahun, gardu, kelurahan/kecamatan) langsung terisi; dicari di <b>semua ULP</b> secara otomatis. Koordinat tetap diambil dari GPS di lokasi.</li><li><b>Tidak ada di database?</b> Form isian manual terbuka otomatis — semua kolom bisa diisi &amp; disimpan.</li><li><b>Edit data</b>: data DIL yang salah bisa dikoreksi petugas (data asli tetap tersimpan, bisa dikembalikan).</li><li>Pencarian lebih cepat (IDPEL di ULP yang sudah dimuat terisi &lt; 0,1 detik).</li></ul></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">v2.1.0</h3><ul class="small guide"><li><b>Halaman Analitik</b>: laju gangguan Bayesian (interval kredibel 95%), risiko per merek &amp; usia meter, deteksi hotspot sektor (ULP/kecamatan/kelurahan/gardu, uji Poisson + empirical-Bayes), prakiraan 7 hari (Holt), peluang selesai Kaplan–Meier.</li><li><b>NLP Bahasa Indonesia baru</b>: normalisasi singkatan/slang (tdk, gk, blm, konslet), penanganan negasi, toleran salah ketik, Naive Bayes yang belajar dari data, deteksi urgensi K3 &amp; saran tindakan Harmet.</li><li>Tampilan lebih modern, video panduan Full HD dengan suara narasi Bahasa Indonesia baru.</li></ul></div>
  <div class="card" style="margin-top:12px"><h3 style="font-size:16px">v2.0.0</h3><ul class="small guide"><li>Mode Tamu — langsung pakai tanpa akun.</li><li>Peta sebaran gangguan, filter periode dasbor, tema terang/gelap.</li><li>Impor DIL dari Excel/CSV langsung di perangkat (data tidak diunggah).</li><li>Cadangkan &amp; pulihkan data, bagikan tiket ke WhatsApp.</li><li>Notifikasi versi baru, penanganan galat yang lebih aman, APK mendukung pilih file Excel/CSV.</li></ul></div>`;
  const v = $('#pvid'); if (v) v.addEventListener('error', () => { $('#pvMsg').textContent = 'Video belum tersedia di perangkat ini — tonton di halaman unduhan.'; }, true);
};

/* ---------- Tema & pembaruan ---------- */
function setTheme(t) { LS.set('theme', t); document.documentElement.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'light' ? '#f4f7fc' : '#071124'; }
function showUpdate() {
  const r = $('#toastRoot'); r.innerHTML = `<div class="toast ok" role="status">Versi baru SIGAP-GM tersedia. <button class="btn sm pri" id="upd" style="margin-left:8px">Muat ulang</button></div>`;
  $('#upd').onclick = () => location.reload();
}

/* sambungkan perangkat ke server: cukup satu kali, tersimpan permanen */
function sambungDialog() {
  UI.modal('Sambungkan ke Server', `<p class="muted small" style="margin-top:0">Tempel tautan atau kode sambungan dari Pengawas. Cukup <b>satu kali</b>: perangkat ini tetap tersambung walaupun aplikasi ditutup, akun keluar, atau aplikasi diperbarui.</p>
   <textarea class="in" id="sbKode" rows="3" placeholder="SIGAP1.… atau tautan" autocapitalize="none" autocomplete="off" spellcheck="false"></textarea>
   <div class="err" id="sbErr"></div><button class="btn pri blk" id="sbOk" style="margin-top:10px">Sambungkan</button>`, (b, close) => {
    $('#sbOk', b).onclick = async () => {
      const bt = $('#sbOk', b), er = $('#sbErr', b); er.textContent = ''; bt.disabled = true; bt.textContent = 'Menghubungi server…';
      try {
        SYNC.applyCode($('#sbKode', b).value);
        try { await SYNC.call({ action: 'ping' }, 20000); } catch (e) { if (/Masuk dengan akun|belum terdaftar|Kata sandi/i.test(e.message)) { /* server terjangkau; izin lewat akun */ } else if (/kunci|key|tolak/i.test(e.message)) { await SYNC.putuskan(); throw new Error('Kode ditolak server. Minta kode terbaru dari Pengawas.'); } }
        if (!AUTH.me) { await SYNC.pullUsers(30000); close(); lgServer(); $('#lgErr').textContent = ''; return UI.toast('Tersambung permanen ke server. Silakan masuk.', 'ok'); }
        close(); UI.toast('Tersambung permanen ke server', 'ok'); UI.netUI(); await SYNC.run(true); await DBS.auto(); UI.netUI(); UI.rerender();
      } catch (e) { er.textContent = e.message; bt.disabled = false; bt.textContent = 'Sambungkan'; UI.netUI(); }
    };
  });
}

/* =============== BOOT =============== */
/* tautan #sync= dibuka saat aplikasi sudah terbuka: muat ulang supaya boot() menerapkannya dan menghapus kode dari alamat */
addEventListener('hashchange', () => { if (/^#sync=SIGAP1\./.test(location.hash)) location.reload(); });
async function boot() {
  setTheme(LS.get('theme', 'dark'));
  const bm = t => { const e = $('#bootMsg'); if (e) e.textContent = t; }, bb = v => { const e = $('#bootBar'); if (e) e.style.width = v + '%'; };
  try {
    bm('Menyiapkan penyimpanan offline…'); bb(10); await IDB.open();
    const hs = (location.hash || '').match(/^#sync=(SIGAP1\.[A-Za-z0-9_-]+)/);
    if (hs) { try { SYNC.applyCode(hs[1]); self._syncApplied = true; } catch (x) { console.warn(x); } history.replaceState(null, '', location.pathname + location.search); } await SYNC.pulihkanSambungan(); await AUTH.seed(); await CUST.loadManual(); bb(25);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !self.SigapAndroid) {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(); }); });
        setInterval(() => reg.update().catch(() => { }), 30 * 60e3);
      }).catch(() => { });
    }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); self._bip = e; });
    const me = await AUTH.restore();
    if (!me) { showLogin(); return; }
    await enterApp(bm, bb);
  } catch (e) { console.error(e); bm('Gagal memulai: ' + e.message); }
}
function lgServer() {
  const ada = !!SYNC.url(); $('#lgSambung').classList.toggle('hide', ada);
  $('#lgInfo').textContent = ada ? (SYNC.lewatAkun() ? 'Tersambung ke server. Masuk dengan akun Anda — data langsung terkirim ke Pengawas.' : 'Tersambung ke server.') : 'Perangkat ini belum tersambung ke server. Akun Owner, Admin, dan akun buatan Pengawas baru bisa dipakai setelah tersambung (cukup satu kali).';
}
function showLogin() {
  $('#lgSambung').onclick = sambungDialog;
  $('#boot').classList.add('hide'); $('#app').classList.add('hide'); $('#login').classList.remove('hide');
  const gb = $('#lgGuest'); if (gb) { gb.classList.toggle('hide', CFG.GUEST_MODE === false); gb.onclick = async () => { gb.disabled = true; try { await AUTH.guest(); $('#login').classList.add('hide'); $('#boot').classList.remove('hide'); await enterApp(t => { const e = $('#bootMsg'); if (e) e.textContent = t; }, v => { const e = $('#bootBar'); if (e) e.style.width = v + '%'; }); } catch (e) { $('#lgErr').textContent = e.message; } finally { gb.disabled = false; } }; }
  $('#lgVer') && ($('#lgVer').textContent = 'v' + CFG.APP_VERSION);
  $('#lgTheme') && ($('#lgTheme').onclick = () => setTheme(LS.get('theme', 'dark') === 'light' ? 'dark' : 'light'));
  lgServer();
  $('#lgEye').onclick = () => { const p = $('#lgPass'); p.type = p.type === 'password' ? 'text' : 'password'; $('#lgEye').textContent = p.type === 'password' ? 'Lihat' : 'Sembunyi'; };
  $('#loginForm').onsubmit = async ev => {
    ev.preventDefault(); const b = $('#lgBtn'); b.disabled = true; b.textContent = 'Memeriksa…'; $('#lgErr').textContent = '';
    try { const un = $('#lgUser').value.trim().toLowerCase(), ada = !!(await IDB.get('users', un));
      if (SYNC.lewatAkun()) { // tersambung lewat akun: server memeriksa akun ini, akun buatan Pengawas langsung bisa dipakai
        b.textContent = 'Menghubungi server…';
        try { await SYNC.masuk(un, await passHash(un, $('#lgPass').value), ada ? 12000 : 30000); }
        catch (e) { const jaringan = e.name === 'AbortError' || /fetch|network|load failed/i.test(e.message); if (!jaringan) {
            const lok = /belum terdaftar|Kata sandi akun berbeda/i.test(e.message) && await IDB.get('users', un); // Owner/Admin dari build internal: perlu didaftarkan sekali memakai kode pengelola
            if (lok && (lok.role === 'owner' || lok.role === 'admin') && lok.hash === await passHash(un, $('#lgPass').value)) { const s = $('#lgSambung'); s.textContent = 'Tempel kode pengelola'; s.classList.remove('hide'); throw new Error('Akun pengelola ini belum terdaftar (atau sandinya belum diperbarui) di server. Tekan "Tempel kode pengelola" sekali di perangkat ini, lalu masuk lagi. Kodenya ada di Google Drive: SIGAP-GM → KODE SAMBUNGAN (RAHASIA).'); }
            throw new Error(e.message);
          } if (!ada) throw new Error('Server belum menjawab, jadi akun ini belum bisa diperiksa. Periksa sinyal lalu tekan Masuk lagi.'); }
        await AUTH.login(un, $('#lgPass').value); $('#lgPass').value = ''; $('#login').classList.add('hide'); $('#boot').classList.remove('hide'); return await enterApp(t => { const e = $('#bootMsg'); if (e) e.textContent = t; }, v => { const e = $('#bootBar'); if (e) e.style.width = v + '%'; });
      }
      let dapat = await SYNC.pullUsers(ada ? 8000 : 30000); if (dapat === false && !ada) { b.textContent = 'Menghubungi server…'; dapat = await SYNC.pullUsers(30000); }
      if (dapat === false && !(await IDB.get('users', un)) && !(await IDB.get('users', un.replace(/@\d+$/, '')))) throw new Error('Server belum menjawab, jadi akun ini belum bisa diperiksa. Periksa sinyal lalu tekan Masuk lagi.');
      if (!SYNC.url() && !(await IDB.get('users', un)) && !(await IDB.get('users', un.replace(/@\d+$/, '')))) throw new Error('Akun ini belum ada di perangkat karena belum tersambung ke server. Tekan "Sambungkan ke server" di bawah, lalu masuk lagi.');
      await AUTH.login($('#lgUser').value, $('#lgPass').value); $('#lgPass').value = ''; $('#login').classList.add('hide'); $('#boot').classList.remove('hide'); await enterApp(t => { const e = $('#bootMsg'); if (e) e.textContent = t; }, v => { const e = $('#bootBar'); if (e) e.style.width = v + '%'; }); }
    catch (e) { $('#lgErr').textContent = e.message; } finally { b.disabled = false; b.textContent = 'Masuk'; }
  };
  if (!/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) $('#lgUser').focus(); // jangan merebut kursor saat orang sudah mengetik
}
async function enterApp(bm, bb) {
  await ENT.petaPetugas();
  const me = AUTH.me; const want = new Set([...(LS.get('dbUlps', []) || []), ulpBy(me.ulp).slug]);
  let i = 0; for (const s of want) { bm(`Memuat database pelanggan ULP ${titleCase(ulpBy(s).name)}…`); try { await CUST.load(s, v => bb(30 + (i + v / 100) / want.size * 65), true); } catch (e) { console.warn(e); } i++; }
  LS.set('dbUlps', CUST.loaded());
  if (!LS.get('ulpSel', null) || !AUTH.isSup()) LS.set('ulpSel', AUTH.isAdmin() ? 'SEMUA' : me.ulp);
  bb(100); $('#boot').classList.add('hide'); $('#login').classList.add('hide'); $('#app').classList.remove('hide');
  addEventListener('storage', () => { UI.netUI(); UI.refreshCounts(); }); // tab lain mengubah pengaturan server
  setTimeout(() => DBS.auto(), 1500);
  UI.buildNav(); UI.netUI(); NET.on(on => { UI.netUI(); if (on) SYNC.kick(); });
  $('#simOff').onchange = e => { NET.setSim(e.target.checked); UI.toast(e.target.checked ? 'Mode Offline aktif — data masuk antrean lokal' : 'Kembali Online', e.target.checked ? 'bad' : 'ok'); };
  $('#btnSync').onclick = () => SYNC.url() ? SYNC.run(false) : sambungDialog();
  $('#userChip').onclick = () => UI.go('more');
  $('#helpBtn').onclick = () => UI.go('panduan');
  ENT.all().then(a => NLP.train(a)).catch(() => { });
  if (self._syncApplied) { self._syncApplied = false; setTimeout(() => UI.toast('Server sinkron teratur dari tautan Pengawas', 'ok'), 400); }
  const hv = (location.hash || '').slice(1); UI.view = hv && VIEWS[hv] ? hv : LS.get('lastView', 'dash'); UI.render(); UI.refreshCounts(); SYNC.kick();
}
boot();
