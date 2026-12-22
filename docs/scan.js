/* SIGAP-GM: pindai barcode / QR nomor meter. Memakai pemindai bawaan perangkat bila ada, selain itu ZXing (lib/zxing.min.js) — keduanya bekerja offline. */
'use strict';
const PINDAI = {
  FORMAT: ['code_128', 'code_39', 'code_93', 'codabar', 'itf', 'ean_13', 'ean_8', 'upc_a', 'qr_code', 'data_matrix', 'pdf417'],
  _m: null,
  /* mesin: fungsi (kanvas) -> daftar teks yang terbaca */
  async mesin() {
    if (this._m) return this._m;
    if (self.BarcodeDetector) try {
      const f = (await BarcodeDetector.getSupportedFormats()).filter(x => this.FORMAT.includes(x));
      if (f.includes('code_128')) {
        const d = new BarcodeDetector({ formats: f }), uji = document.createElement('canvas'); uji.width = uji.height = 16; uji.getContext('2d').fillRect(0, 0, 16, 16);
        await d.detect(uji); // sebagian WebView mengaku mendukung tetapi gagal saat dipakai
        return this._m = async c => { try { return (await d.detect(c)).map(x => x.rawValue).filter(Boolean); } catch (e) { return []; } };
      }
    } catch (e) { }
    if (!self.ZXing) await CUST.loadScript('lib/zxing.min.js');
    const Z = self.ZXing, B = Z.BarcodeFormat, h = new Map();
    h.set(Z.DecodeHintType.POSSIBLE_FORMATS, [B.CODE_128, B.CODE_39, B.CODE_93, B.ITF, B.EAN_13, B.EAN_8, B.UPC_A, B.CODABAR, B.QR_CODE, B.DATA_MATRIX, B.PDF_417].filter(x => x != null)); h.set(Z.DecodeHintType.TRY_HARDER, true);
    const rd = new Z.MultiFormatReader(); rd.setHints(h);
    return this._m = async c => { try { const t = rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText(); return t ? [t] : []; } catch (e) { return []; } finally { rd.reset(); } };
  },
  /* salin sebagian gambar (x,y,w,h dalam 0..1) ke kanvas dengan sisi terpanjang maksimum */
  potong(src, x, y, w, h, maks) {
    const W = src.videoWidth || src.naturalWidth || src.width, H = src.videoHeight || src.naturalHeight || src.height, s = Math.min(1, maks / Math.max(W * w, H * h));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * w * s)); c.height = Math.max(1, Math.round(H * h * s));
    c.getContext('2d', { willReadFrequently: true }).drawImage(src, W * x, H * y, W * w, H * h, 0, 0, c.width, c.height); return c;
  },
  putar(c) { const k = document.createElement('canvas'); k.width = c.height; k.height = c.width; const x = k.getContext('2d', { willReadFrequently: true }); x.translate(k.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); return k; },
  /* foto: coba beberapa ukuran dan potongan sampai terbaca */
  async dariFoto(img) {
    const m = await this.mesin(), semua = [];
    for (const [x, y, w, h, mx] of [[0, 0, 1, 1, 1600], [0, 0, 1, 1, 1000], [.05, .25, .9, .5, 1600], [0, 0, 1, .5, 1600], [0, .5, 1, .5, 1600], [0, 0, 1, 1, 640], [.2, .2, .6, .6, 1400], [0, 0, 1, 1, 2600]]) {
      const c = this.potong(img, x, y, w, h, mx); let t = await m(c); if (!t.length) t = await m(this.putar(c)); semua.push(...t); const ada = t.find(z => CUST.adaMeter(z)); if (ada) return ada;
      await sleep(0);
    }
    return semua[0] || null;
  },
  /* buka kamera; hasil(teks) dipanggil sekali */
  buka(judul, hasil) {
    let aliran = null, selesai = false;
    UI.modal(judul || 'Pindai Barcode Meter', `<div class="cam scan"><video id="pV" autoplay playsinline muted class="hide"></video><div class="bidik hide" id="pB"><i></i></div><div id="pM" class="infobox">Membuka kamera…</div></div>
     <p class="muted small" id="pH" style="margin:10px 0">Arahkan barcode atau QR pada kWh meter ke dalam kotak. Jarak ±10–20 cm, hindari pantulan cahaya.</p>
     <div class="row"><button class="btn grow hide" id="pL" aria-pressed="false">Nyalakan senter</button><button class="btn grow hide" id="pZ">Zoom 2×</button><label class="btn grow" for="pF">Dari foto</label><button class="btn grow" data-x>Ketik manual</button></div>
     <input type="file" id="pF" accept="image/*" capture="environment" class="hide">`, async (b, close, m) => {
      const beres = t => { if (selesai) return; selesai = true; try { navigator.vibrate && navigator.vibrate(80); } catch (e) { } close(); hasil(t); };
      m.addEventListener('closed', () => { selesai = true; aliran && aliran.getTracks().forEach(t => t.stop()); });
      $('#pF', b).onchange = async ev => {
        const f = ev.target.files[0]; if (!f) return; $('#pH', b).textContent = 'Membaca barcode dari foto…';
        try { const t = await this.dariFoto(await PHOTO.fromFile(f)); if (t) return beres(t); $('#pH', b).textContent = 'Barcode tidak terbaca dari foto. Coba lebih dekat, tegak lurus, dan tidak buram.'; } catch (e) { $('#pH', b).textContent = e.message; }
        ev.target.value = '';
      };
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Kamera langsung tidak didukung di sini.');
        aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        if (selesai) { aliran.getTracks().forEach(t => t.stop()); return; }
        const v = $('#pV', b); v.srcObject = aliran; v.classList.remove('hide'); $('#pB', b).classList.remove('hide'); $('#pM', b).classList.add('hide'); await v.play().catch(() => { });
        const tr = aliran.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {};
        if (cap.focusMode && cap.focusMode.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { });
        if (cap.torch) { const l = $('#pL', b); let on = false; l.classList.remove('hide'); l.onclick = async () => { try { await tr.applyConstraints({ advanced: [{ torch: !on }] }); on = !on; l.textContent = on ? 'Matikan senter' : 'Nyalakan senter'; l.setAttribute('aria-pressed', on); } catch (e) { UI.toast('Senter tidak dapat dinyalakan', 'bad'); } }; }
        if (cap.zoom && cap.zoom.max >= 2) { const z = $('#pZ', b); let on = false; z.classList.remove('hide'); z.onclick = async () => { try { await tr.applyConstraints({ advanced: [{ zoom: on ? cap.zoom.min : 2 }] }); on = !on; z.textContent = on ? 'Zoom 1×' : 'Zoom 2×'; } catch (e) { } }; }
        const baca = await this.mesin(), hit = new Map(); let n = 0;
        while (!selesai) {
          if (!document.body.contains(m)) { selesai = true; aliran.getTracks().forEach(t => t.stop()); break; }
          if (v.readyState >= 2 && !document.hidden) {
            const g = n++ % 4, c = g % 2 === 0 ? this.potong(v, .05, .3, .9, .4, 1200) : g === 1 ? this.potong(v, 0, 0, 1, 1, 1000) : this.putar(this.potong(v, 0, 0, 1, 1, 1000)); // bidang kotak, seluruh gambar, lalu barcode tegak
            for (const t of await baca(c)) { // cocok dengan database: langsung; selain itu harus terbaca dua kali agar tidak salah baca
              const k = (hit.get(t) || 0) + 1; hit.set(t, k); if (CUST.adaMeter(t) || k >= 2) return beres(t);
            }
            if (n === 60) $('#pH', b).textContent = 'Belum terbaca. Dekatkan perlahan, nyalakan senter bila gelap, atau pakai "Dari foto".';
          }
          await sleep(90);
        }
      } catch (e) {
        const x = $('#pM', b); if (!x) return; x.classList.remove('hide');
        x.textContent = (e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Aktifkan izin Kamera untuk aplikasi/browser ini. ' : e.name === 'NotFoundError' ? 'Kamera tidak ditemukan. ' : (e.message || 'Kamera tidak tersedia.') + ' ') + 'Anda bisa memakai tombol "Dari foto" atau ketik manual.';
      }
    });
  },
  /* pindai lalu cocokkan ke database; hasil({no, list}) */
  meter(judul, hasil) {
    this.buka(judul, async t => {
      UI.toast('Barcode terbaca, mencari pelanggan…'); const r = await CUST.dariBarcode(t);
      if (!r.no) return UI.toast('Kode terbaca tetapi tidak memuat nomor meter: ' + String(t).slice(0, 40), 'bad'); hasil(r);
    });
  },
  /* satu nomor meter milik beberapa pelanggan: petugas memilih */
  pilih(no, list, cb) {
    UI.modal('Pilih Pelanggan', `<div class="warnbox" style="margin-top:0">Nomor meter <b>${esc(no)}</b> tercatat pada ${list.length} pelanggan. Pilih yang sesuai dengan alamat di lokasi.</div><div class="res" id="pPil">${list.map((r, i) => `<div class="r" tabindex="0" data-i="${i}"><b>${esc(r.idpel)} · ${esc(r.nama)}</b><span>${esc(r.alamat)} · ${esc(r.merek || '-')} · ${esc(r.ulp || '')}</span></div>`).join('')}</div>`, (b, close) => $$('.r', b).forEach(el => { const f = () => { close(); cb(list[+el.dataset.i]); }; el.onclick = f; el.onkeydown = e => e.key === 'Enter' && f(); }));
  }
};
const TOMBOL_PINDAI = id => `<button class="btn" type="button" id="${id}" title="Pindai barcode meter" aria-label="Pindai barcode meter"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="vertical-align:-4px"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10.5 8v8M13.5 8v8M17 8v8"/></svg> Pindai</button>`;
