#!/usr/bin/env python3
"""Mengubah file DIL Excel (DIL AKTIF UP3 ... .xlsx) menjadi database pelanggan SIGAP-GM.

Keluaran (di <folder_keluaran>):
  data/<ulp>.js   paket per ULP (base64 gzip; baris 1 = header JSON, berikutnya TSV)
  data/index.js   daftar paket + total pelanggan
  SIGAP-GM-DIL-<tanggal>.sigap.js   satu file gabungan untuk menu Pelanggan → Impor
                                    (bisa dipakai di versi web/APK publik)

PENTING: DIL berisi data pribadi pelanggan. JANGAN taruh hasilnya di folder docs/
repositori publik. Simpan di folder private/ (tidak ikut git) atau bagikan langsung
ke petugas.

Pemakaian:
  python3 tools/make_dil_pack.py "DIL AKTIF UP3 MU 14 DES 26.xlsx" private/dil 2026-12-14
"""
import base64, gzip, json, os, re, sys, time
import openpyxl

SRC, OUT = sys.argv[1], sys.argv[2]
TANGGAL = sys.argv[3] if len(sys.argv) > 3 else time.strftime('%Y-%m-%d')
UNIT = {'12801': ('MEDAN TIMUR', 'medan-timur'), '12802': ('BELAWAN', 'belawan'), '12803': ('HELVETIA', 'helvetia'),
        '12804': ('LABUHAN', 'labuhan'), '12805': ('DENAI', 'denai')}
ALIAS = {'UNITUP': 'unit', 'ULP': 'ulp', 'IDPEL': 'idpel', 'MEREKKWH': 'merek', 'THTERAKWH': 'tahun', 'NOMORKWH': 'nokwh',
         'NAMA': 'nama', 'ALAMAT': 'alamat', 'KABUPATEN KOTA': 'kab', 'KECAMATAN': 'kec', 'KELURAHAN DESA': 'kel',
         'TARIF': 'tarif', 'DAYA': 'daya', 'NAMAGARDU': 'gardu', 'JENIS PELANGGAN': 'jenis',
         'KOORDINAT X': 'kx', 'KOORDINAT Y': 'ky', 'TIKOR PELANGGAN': 'tikor', 'TIKOR': 'tikor'}
DICT_COLS = {'merek': '4', 'tarif': '6', 'kab': '8', 'kec': '9', 'kel': '10', 'gardu': '11', 'jenis': '12'}


def txt(v):
    if v is None:
        return ''
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return re.sub(r'\s+', ' ', str(v).replace('\t', ' ')).strip().upper()


def digits(v):
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return re.sub(r'\D', '', str(v if v is not None else ''))


def alamat(v):
    s = txt(v)
    s = re.sub(r'\bRT/RW\s*/\s*', ' ', s)                       # RT/RW kosong
    s = re.sub(r'\bRT/RW\s*(\d+)\s*/\s*(\d+)', r'RT \1/RW \2', s)  # RT/RW berisi
    return re.sub(r'\s+', ' ', s).strip(' /')


def koordinat(a, b):
    """Pasangan KOORDINAT X/Y yang masuk akal untuk wilayah Medan Utara -> 'lat,lon'; selain itu kosong."""
    try:
        a, b = float(str(a).replace(',', '.')), float(str(b).replace(',', '.'))
    except (TypeError, ValueError):
        return ''
    if 97 < a < 101 and 0 < b < 5:
        a, b = b, a
    return '%.6f,%.6f' % (a, b) if 3.3 < a < 4.1 and 98.3 < b < 99.1 else ''


sys.stdout.reconfigure(encoding='utf-8')
t0 = time.time()
wb = openpyxl.load_workbook(SRC, read_only=True)
ws = wb.worksheets[0]
rows = ws.iter_rows(values_only=True)
hdr = [txt(h) for h in next(rows)]
col = {ALIAS[h]: i for i, h in enumerate(hdr) if h in ALIAS}
miss = [k for k in ('unit', 'idpel', 'nama', 'alamat') if k not in col]
if miss:
    sys.exit('Kolom wajib tidak ditemukan: %s (header: %s)' % (miss, hdr))

packs = {code: {'lines': [], 'dict': {k: [] for k in DICT_COLS.values()}, 'map': {k: {} for k in DICT_COLS.values()}, 'seen': set()}
         for code in UNIT}
skip = dup = nk = 0
for r in rows:
    g = lambda k: r[col[k]] if k in col and col[k] < len(r) else None
    code = digits(g('unit'))[:5]
    if code not in packs:
        skip += 1
        continue
    P = packs[code]
    idpel = digits(g('idpel')).zfill(12)
    if len(idpel) != 12 or idpel == '0' * 12:
        skip += 1
        continue
    if idpel in P['seen']:
        dup += 1
        continue
    P['seen'].add(idpel)

    def di(k, v):
        d = DICT_COLS[k]; v = txt(v); m = P['map'][d]
        if v not in m:
            m[v] = len(P['dict'][d]); P['dict'][d].append(v)
        return str(m[v])
    jenis = txt(g('jenis')) or 'PRABAYAR'
    tk = re.split(r'\s*[,;]\s*', str(g('tikor') or '').strip()); ko = koordinat(*tk) if len(tk) == 2 else koordinat(g('kx'), g('ky')); nk += bool(ko)
    P['lines'].append('\t'.join([idpel, digits(g('nokwh')).lstrip('0') or '', txt(g('nama')), alamat(g('alamat')),
                                 di('merek', g('merek')), digits(g('tahun')), di('tarif', g('tarif')), digits(g('daya')),
                                 di('kab', g('kab')), di('kec', g('kec')), di('kel', g('kel')), di('gardu', g('gardu')),
                                 di('jenis', jenis), ko]))

os.makedirs(os.path.join(OUT, 'data'), exist_ok=True)
idx, combined = [], []
for code, (ulp, slug) in UNIT.items():
    P = packs[code]
    head = {'ulp': ulp, 'unit': code, 'n': len(P['lines']), 'tanggal': TANGGAL,
            'cols': ['idpel', 'nokwh', 'nama', 'alamat', 'merek', 'tahun', 'tarif', 'daya', 'kab', 'kec', 'kel', 'gardu', 'jenis', 'koordinat'],
            'dict': P['dict']}
    body = json.dumps(head, ensure_ascii=False, separators=(',', ':')) + '\n' + '\n'.join(P['lines'])
    b64 = base64.b64encode(gzip.compress(body.encode(), 9, mtime=0)).decode()
    js = '(self.SIGAP_DATA=self.SIGAP_DATA||{})["%s"]="%s";' % (slug, b64)
    open(os.path.join(OUT, 'data', slug + '.js'), 'w').write(js)
    combined.append(js)
    idx.append({'ulp': ulp, 'slug': slug, 'unit': code, 'n': head['n'], 'bytes': len(b64)})
    print('  %-12s %7d pelanggan  %5.1f MB' % (ulp, head['n'], len(b64) / 1e6))

index = {'source': os.path.basename(SRC), 'tanggal': TANGGAL, 'total': sum(u['n'] for u in idx), 'ulp': idx}
open(os.path.join(OUT, 'data', 'index.js'), 'w').write('self.SIGAP_INDEX=' + json.dumps(index, ensure_ascii=False) + ';')
open(os.path.join(OUT, 'SIGAP-GM-DIL-%s.sigap.js' % TANGGAL), 'w').write('\n'.join(combined))
print('Pelanggan berkoordinat: %d' % nk)
print('OK %d pelanggan (dilewati %d, duplikat %d) dalam %.0f dtk → %s' % (index['total'], skip, dup, time.time() - t0, OUT))
