"""Assemble the test APK and verify its embedded game byte for byte."""
import pathlib
import struct
import sys
import zipfile

base = pathlib.Path(__file__).resolve().parents[1]
web = base / 'web'
build = base / 'target' / 'android'

def bundle():
    with zipfile.ZipFile(build / 'resources.apk') as old, \
            zipfile.ZipFile(build / 'unsigned.apk', 'w') as new:
        def add(name, payload, mode):
            entry = zipfile.ZipInfo(name)
            entry.compress_type = mode
            entry.external_attr = 0o100644 << 16
            if mode == zipfile.ZIP_STORED:
                # Align every uncompressed data stream including classes.dex
                # and resources.arsc. The private ZIP extra field is well formed.
                start = new.fp.tell() + 30 + len(name.encode())
                pad = (-start) % 4
                if pad:
                    entry.extra = struct.pack('<HH', 0xCAFE, pad) + bytes(pad)
            new.writestr(entry, payload)
        for meta in old.infolist():
            add(meta.filename, old.read(meta), meta.compress_type)
        add('classes.dex', (build / 'dex' / 'classes.dex').read_bytes(), zipfile.ZIP_STORED)

def verify(file):
    with open(file, 'rb') as raw, zipfile.ZipFile(raw) as z:
        assert z.testzip() is None
        assert z.read('classes.dex').startswith(b'dex\n')
        assert b'Lio/enzocage/nullgrad/GameActivity;' in z.read('classes.dex')
        assert len(z.namelist()) == len(set(z.namelist()))
        assert not any(n.endswith(('.p12', '.jks', '.pem', '.wav', '.dat')) for n in z.namelist())
        assert z.getinfo('resources.arsc').compress_type == zipfile.ZIP_STORED
        for meta in z.infolist():
            if meta.compress_type == zipfile.ZIP_STORED:
                raw.seek(meta.header_offset + 26)
                name, extra = struct.unpack('<HH', raw.read(4))
                assert (raw.tell() + name + extra) % 4 == 0, meta.filename
        files = {f'assets/{f.relative_to(web).as_posix()}': f for f in web.rglob('*') if f.is_file()}
        assert {k for k in z.namelist() if k.startswith('assets/')} == set(files)
        for name, f in files.items():
            assert z.read(name) == f.read_bytes(), name
        print(f'Verified {len(files)} game assets and APK alignment.')

if __name__ == '__main__':
    if len(sys.argv) > 1:
        verify(sys.argv[1])
    else:
        bundle()
