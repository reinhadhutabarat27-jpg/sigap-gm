"""Menyusun APK (belum ditandatangani) dari manifest/resource terkompilasi + classes.dex + aset web.
Entri tanpa kompresi diratakan 4 byte (syarat Android 11+ untuk resources.arsc)."""
import os, sys, zipfile
www, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
SKIP = {'.DS_Store'}
items = [('AndroidManifest.xml', os.path.join(here, 'AndroidManifest.v2.bin'), True),
         ('classes.dex', os.path.join(here, 'build/dex/classes.dex'), True),
         ('resources.arsc', os.path.join(here, 'resources.arsc'), False)]
for d, _, fs in os.walk(os.path.join(here, 'res-compiled')):
    for f in sorted(fs):
        p = os.path.join(d, f); items.append(('res/' + os.path.relpath(p, os.path.join(here, 'res-compiled')), p, False))
for d, _, fs in sorted(os.walk(www)):
    for f in sorted(fs):
        if f in SKIP or f.endswith('.map') or os.path.relpath(d, www).split(os.sep)[0] in ('download', 'pena-lbkb'): continue
        p = os.path.join(d, f); rel = os.path.relpath(p, www).replace(os.sep, '/')
        items.append(('assets/www/' + rel, p, not f.endswith(('.png', '.jpg', '.mp4'))))
with zipfile.ZipFile(out, 'w') as z:
    for name, path, comp in items:
        data = open(path, 'rb').read()
        zi = zipfile.ZipInfo(name, (2026, 12, 21, 0, 0, 0))
        if comp:
            zi.compress_type = zipfile.ZIP_DEFLATED
        else:
            zi.compress_type = zipfile.ZIP_STORED
            off = z.fp.tell() + 30 + len(name.encode())
            pad = (4 - off % 4) % 4
            zi.extra = b'\x00' * pad
        z.writestr(zi, data)
print('unsigned apk:', out, len(items), 'entries')
