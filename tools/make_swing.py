"""Pack P01.jpg..P10.jpg into one swing file for the app's Swing section.
python make_swing.py PHOTO_DIR OUT.json --date 2026-12-30 --club Driver --angle "Face-on" [--kind chip] [--thought "..."]
For a chip, use P01 setup, P04 top, P07 impact, P08 just after."""
import argparse, base64, io, json, pathlib, re
from PIL import Image
a = argparse.ArgumentParser()
a.add_argument('photos', type=pathlib.Path); a.add_argument('out', type=pathlib.Path)
a.add_argument('--date', required=True); a.add_argument('--club', required=True)
a.add_argument('--angle', choices=['Face-on', 'Down the line'], required=True)
a.add_argument('--kind', choices=['full', 'chip'], default='full'); a.add_argument('--thought', default='')
o = a.parse_args(); photos = {}
for i in range(1, 11):
    f = o.photos / f'P{i:02}.jpg'
    if f.exists():
        im = Image.open(f).convert('RGB'); im.thumbnail((1400, 1400)); b = io.BytesIO(); im.save(b, 'JPEG', quality=88)
        photos[f'P{i}'] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
assert photos, 'no P01.jpg..P10.jpg found'
sid = re.sub(r'[^a-z0-9]+', '-', f'{o.date}-{o.club}-{o.angle}-{o.kind}'.lower())
o.out.write_text(json.dumps({'type': 'golf-swing', 'v': 1, 'swing': {'id': sid, 'date': o.date, 'club': o.club, 'angle': o.angle, 'kind': o.kind, 'thought': o.thought}, 'photos': photos}))
print(o.out, len(photos), 'photos')
