#!/usr/bin/env python3
"""Membuat paket data pelanggan DEMO (fiktif) untuk versi publik SIGAP-GM.

Format paket sama dengan paket DIL asli: JavaScript yang berisi string base64
dari teks gzip.  Baris pertama teks = header JSON, baris berikutnya = TSV:
idpel, nokwh, nama, alamat, merek, tahun, tarif, daya, kab, kec, kel, gardu, jenis
(kolom 4,6,8,9,10,11,12 berupa indeks ke kamus di header).

Nama, alamat, IDPEL dan nomor meter dibuat acak (tidak ada data pelanggan asli).
IDPEL demo selalu diawali 99 agar tidak tertukar dengan IDPEL asli.

Pemakaian:  python3 make_demo_data.py <folder_keluaran> [jumlah_per_ulp]
"""
import base64, gzip, json, random, sys, os

OUT = sys.argv[1] if len(sys.argv) > 1 else 'web/data'
N = int(sys.argv[2]) if len(sys.argv) > 2 else 4000
random.seed(20261221)

ULPS = [
    ('MEDAN TIMUR', 'medan-timur', '12801', ['127106 - MEDAN TIMUR', '127107 - MEDAN PERJUANGAN', '127104 - MEDAN AREA'],
     ['GAHARU', 'GANG BUNTU', 'PULO BRAYAN DARAT I', 'DURIAN', 'SIDODADI', 'GLUGUR DARAT I', 'SEI KERA HILIR I', 'PANDAU HILIR']),
    ('BELAWAN', 'belawan', '12802', ['127113 - MEDAN BELAWAN', '127112 - MEDAN LABUHAN', '120724 - HAMPARAN PERAK'],
     ['BELAWAN I', 'BELAWAN II', 'BAGAN DELI', 'BELAWAN BAHARI', 'SICANANG', 'KLAMBIR LIMA KEBUN']),
    ('HELVETIA', 'helvetia', '12803', ['127103 - MEDAN HELVETIA', '127105 - MEDAN BARAT', '120723 - SUNGGAL'],
     ['HELVETIA', 'HELVETIA TENGAH', 'DWI KORA', 'TANJUNG GUSTA', 'SEI SIKAMBING C II', 'CINTA DAMAI']),
    ('LABUHAN', 'labuhan', '12804', ['127112 - MEDAN LABUHAN', '127111 - MEDAN MARELAN', '120725 - LABUHAN DELI'],
     ['MARTUBUNG', 'TANGKAHAN', 'PEKAN LABUHAN', 'RENGAS PULAU', 'TERJUN', 'LABUHAN DELI']),
    ('DENAI', 'denai', '12805', ['127102 - MEDAN DENAI', '127108 - MEDAN TEMBUNG', '127101 - MEDAN AMPLAS'],
     ['BINJAI', 'TEGAL SARI MANDALA I', 'MEDAN TENGGARA', 'BANTAN', 'BANDAR SELAMAT', 'HARJOSARI I']),
]
MEREK = ['HEXING', 'ITRON', 'SANXING', 'EDMI', 'STAR', 'CANNET', 'GLOMET', 'MELCOINDA', 'SMARTMETER', 'FUJI']
TARIF = ['R1T', 'R1MT', 'R2T', 'R3T', 'B1T', 'B2T', 'S1T', 'S2T', 'P1T']
TARIF_W = [40, 30, 8, 3, 8, 4, 2, 3, 2]
DAYA = {'R1T': ['900', '1300', '2200'], 'R1MT': ['900'], 'R2T': ['3500', '4400', '5500'], 'R3T': ['6600', '7700', '10600'],
        'B1T': ['1300', '2200', '3500', '4400'], 'B2T': ['6600', '11000', '16500'], 'S1T': ['450', '900'], 'S2T': ['1300', '2200'], 'P1T': ['2200', '3500']}
DEPAN = ['AHMAD', 'BUDI', 'SITI', 'DEWI', 'RUDI', 'NURUL', 'AGUS', 'RINA', 'HENDRA', 'YUSUF', 'FITRI', 'JOKO', 'MARIA', 'ANDI',
         'LINDA', 'IWAN', 'SARI', 'DEDI', 'RATNA', 'HERMAN', 'TONO', 'WATI', 'BAMBANG', 'LESTARI', 'FAJAR', 'INDAH', 'RIZKY', 'PUTRI',
         'DANI', 'YANTI', 'SURYA', 'MELATI', 'ARIF', 'NOVI', 'HADI', 'TIKA', 'IMAN', 'ROSA', 'FIRMAN', 'LIA']
BELAKANG = ['SIREGAR', 'NASUTION', 'LUBIS', 'HARAHAP', 'SIMANJUNTAK', 'PANJAITAN', 'SITORUS', 'PURBA', 'GINTING', 'TARIGAN',
            'SEMBIRING', 'SURBAKTI', 'HASIBUAN', 'DAULAY', 'PRATAMA', 'SAPUTRA', 'WIJAYA', 'KUSUMA', 'SANTOSO', 'HIDAYAT',
            'RAHMAN', 'SALIM', 'MANURUNG', 'SIAGIAN', 'BATUBARA', 'POHAN', 'RITONGA', 'MATONDANG', 'DAMANIK', 'SARAGIH']
JALAN = ['JL. MERDEKA', 'JL. MELATI', 'JL. MAWAR', 'JL. KENANGA', 'JL. PEMBANGUNAN', 'JL. PERSATUAN', 'JL. SEJAHTERA', 'JL. GARUDA',
         'JL. CEMARA', 'JL. BERINGIN', 'JL. KARYA', 'JL. BAKTI', 'JL. RAKYAT', 'JL. ANGGREK', 'JL. FLAMBOYAN', 'JL. PELITA',
         'JL. KAPTEN DEMO', 'JL. SETIA BUDI', 'JL. BUNGA', 'JL. PANCASILA', 'GG. DAMAI', 'GG. RUKUN', 'GG. SEPAKAT', 'GG. AMAL']


def pack(ulp, slug, unit, kecs, kels):
    kel_full = []
    for i, k in enumerate(kels):
        kel_full.append(f'{unit}{i:03d} - {k}')
    gardu = [f'DEMO-{unit}-GD{g:04d} - GD DEMO {slug.upper()} {g}' for g in range(1, 121)]
    head = {'ulp': ulp, 'unit': unit, 'n': N, 'demo': True,
            'cols': ['idpel', 'nokwh', 'nama', 'alamat', 'merek', 'tahun', 'tarif', 'daya', 'kab', 'kec', 'kel', 'gardu', 'jenis'],
            'dict': {'4': MEREK, '6': TARIF, '8': ['1271 - KOTA MEDAN', '1207 - KAB. DELI SERDANG'], '9': kecs, '10': kel_full,
                     '11': gardu, '12': ['PRABAYAR', 'PASCABAYAR']}}
    rows, used = [], set()
    for i in range(N):
        while True:
            idpel = '99' + unit[-1] + f'{random.randrange(10**9):09d}'
            if idpel not in used:
                used.add(idpel); break
        nokwh = '56' + f'{random.randrange(10**9):09d}'
        nama = random.choice(DEPAN) + ' ' + random.choice(BELAKANG)
        kel_i = random.randrange(len(kels))
        alamat = f'{random.choice(JALAN)} NO. {random.randint(1, 250)} {kels[kel_i]}'
        tarif_i = random.choices(range(len(TARIF)), TARIF_W)[0]
        daya = random.choice(DAYA[TARIF[tarif_i]])
        rows.append('\t'.join([idpel, nokwh, nama, alamat, str(random.randrange(len(MEREK))), str(random.randint(2008, 2025)),
                               str(tarif_i), daya, str(0 if random.random() < .8 else 1), str(random.randrange(len(kecs))),
                               str(kel_i), str(random.randrange(len(gardu))), str(0 if random.random() < .85 else 1)]))
    txt = json.dumps(head, ensure_ascii=False, separators=(',', ':')) + '\n' + '\n'.join(rows)
    gz = gzip.compress(txt.encode(), 9, mtime=0)
    b64 = base64.b64encode(gz).decode()
    with open(os.path.join(OUT, slug + '.js'), 'w') as f:
        f.write('(self.SIGAP_DATA=self.SIGAP_DATA||{})["%s"]="%s";' % (slug, b64))
    return {'ulp': ulp, 'slug': slug, 'unit': unit, 'n': N, 'bytes': len(b64)}


os.makedirs(OUT, exist_ok=True)
idx = [pack(*u) for u in ULPS]
index = {'source': 'DATA DEMO (fiktif) — impor DIL asli lewat menu Pelanggan', 'tanggal': '2026-12-21', 'demo': True,
         'total': sum(u['n'] for u in idx), 'ulp': idx}
with open(os.path.join(OUT, 'index.js'), 'w') as f:
    f.write('self.SIGAP_INDEX=' + json.dumps(index, ensure_ascii=False) + ';')
print('OK', index['total'], 'pelanggan demo →', OUT)
