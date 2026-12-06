"""import_trainer_kit.py — imports the Gen 4 trainer customisation kit into the game.

Usage:  python3 tools/import_trainer_kit.py "<path to the kit's 'pokemon png' folder>"

The kit: "Trainer battlers - Character Customization Resources (Gen 4)" by Coffee Cup / Poltergeist
(eeveeexpo.com/resources/317), free to edit, use and share; credit appreciated.

It copies the overworld WALK and RUN sheets into assets/trainer/{walk,run}/{part}/{style}/{colour}.png, halved:
the kit's sheets are drawn at double size (256x256, every pixel a 2x2 block), so they're stored at their real size
(128x128: 4 rows down/left/right/up x 4 frames of 32x32), which matches the Pokémon sprites and writes js/data/trainer-kit.js, the list of every
part, style and colour the game's trainer screen offers. Bike and battle sprites aren't imported (yet).
Needs Pillow (pip install pillow).
"""
import json, os, re, shutil, sys
from PIL import Image

KIT = sys.argv[1] if len(sys.argv) > 1 else None
if not KIT or not os.path.isdir(KIT):
    sys.exit('usage: python3 tools/import_trainer_kit.py "<kit folder containing overworld walk/ and overworld run/>"')
ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'assets', 'trainer')
MODES = {'walk': 'overworld walk', 'run': 'overworld run'}
PARTS = {'bottoms': 'bottom', 'tops': 'top', 'hair': 'hair', 'hats': 'hat', 'carrying stuff': 'bag'}

slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
words = lambda s: re.sub(r'\s+', ' ', s.replace('.png', '')).strip().split(' ')


def gender_of(style):
    """'beach top f' → ('Beach top', 'f'); 'school uniform fm' → ('School uniform', None)."""
    w = style.strip().split(' ')
    if w[-1] in ('f', 'm', 'w'):
        return ' '.join(w[:-1]), 'f' if w[-1] in ('f', 'w') else 'm'
    if w[-1] == 'fm':
        return ' '.join(w[:-1]), None
    return style.strip(), None


COLOURS = {'black', 'blue', 'green', 'pink', 'red', 'aqua', 'beige', 'navy', 'grey', 'wine', 'brown', 'light', 'dark',
           'yellow', 'purple', 'white', 'orange', 'cyan', 'ginger', 'blond', 'blonde', 'violet', 'gold', 'silver', 'magenta'}


def colours_in(folder):
    """Files in a style folder → [(colour name, file)]: the colour words at the end of each name. If that makes two
    the same (school uniforms: "schoolboy pants dark" / "schoolgirl skirt dark"), the words that differ instead."""
    files = sorted(f for f in os.listdir(folder) if f.endswith('.png'))
    if len(files) == 1:
        return [('default', files[0])]
    out = []
    for f in files:
        w = words(f)
        i = len(w)
        while i > 0 and w[i - 1] in COLOURS:
            i -= 1
        out.append((' '.join(w[i:]), f))
    if all(c for c, _ in out) and len({c for c, _ in out}) == len(out):
        return out
    return colours_shared(folder, files)


def colours_shared(folder, files):
    """Files in a style folder → [(colour name, file)], the colour being what's left after the shared words."""
    ws = [words(f) for f in files]
    n = 0
    while all(len(w) > n + 1 for w in ws) and len({w[n] for w in ws}) == 1:
        n += 1
    return [(' '.join(w[n:]), f) for w, f in zip(ws, files)]


def half(src, dst):
    """Saves the sheet at half size (the kit draws every pixel as a 2x2 block)."""
    im = Image.open(src).convert('RGBA')
    im.resize((im.width // 2, im.height // 2), Image.NEAREST).save(dst, optimize=True)


if os.path.isdir(OUT):
    shutil.rmtree(OUT)
kit = {'cell': 32, 'skins': [], 'bases': {'m': {}, 'f': {}}, 'parts': {p: {} for p in PARTS.values()}}
files = 0
for mode, src in MODES.items():
    base = os.path.join(KIT, src)
    # Bodies: "m base light.png" → gender m, skin light.
    for f in sorted(os.listdir(os.path.join(base, 'bases mf'))):
        g, _, skin = words(f)[0], None, ' '.join(words(f)[2:])
        dst = os.path.join(OUT, mode, 'base', g, slug(skin) + '.png')
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        half(os.path.join(base, 'bases mf', f), dst); files += 1
        kit['bases'][g][slug(skin)] = skin
        if slug(skin) not in kit['skins']:
            kit['skins'].append(slug(skin))
    # Clothes, hair, hats, bags.
    for folder, part in PARTS.items():
        pdir = os.path.join(base, folder)
        for style in sorted(os.listdir(pdir)):
            sp = os.path.join(pdir, style)
            if os.path.isdir(sp):
                name, g = gender_of(style)
                cols = colours_in(sp)
                src_of = lambda f: os.path.join(sp, f)
            else:                                   # a single file: one style with no colour choice
                name, g = gender_of(style.replace('.png', ''))
                cols = [('default', style)]
                src_of = lambda f: os.path.join(pdir, f)
            sid = slug(style.replace('.png', ''))
            entry = kit['parts'][part].setdefault(sid, {'name': name[0].upper() + name[1:], 'g': g, 'colours': {}})
            for colour, f in cols:
                dst = os.path.join(OUT, mode, part, sid, slug(colour) + '.png')
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                half(src_of(f), dst); files += 1
                entry['colours'][slug(colour)] = colour

# Where the feet are in a cell: the lowest solid row of the first frame of a body.
im = Image.open(os.path.join(OUT, 'walk', 'base', 'm', kit['skins'][0] + '.png')).convert('RGBA')
cell = im.crop((0, 0, kit['cell'], kit['cell']))
bbox = cell.getbbox()
kit['feet'] = bbox[3]
kit['top'] = bbox[1]

js = ('/* ============ trainer-kit.js — GENERATED by tools/import_trainer_kit.py, do not edit by hand ============\n'
      ' * Every part of the Gen 4 trainer customisation kit (Coffee Cup / Poltergeist): bodies by gender and skin, and\n'
      ' * for each part (top, bottom, hair, hat, bag) its styles: { name, g (only for that gender, or null), colours }.\n'
      ' * Sheets: assets/trainer/{walk,run}/{part}/{style}/{colour}.png, 4 rows (down, left, right, up) x 4 frames of\n'
      ' * `cell` px; `feet` / `top` = the lowest / highest solid row of a body in its cell.\n */\n'
      'G.TRAINER_KIT = ' + json.dumps(kit, indent=1, ensure_ascii=False) + ';\n')
with open(os.path.join(ROOT, 'js', 'data', 'trainer-kit.js'), 'w') as fh:
    fh.write(js)
print(files, 'sheets ·', {p: len(v) for p, v in kit['parts'].items()}, '· feet', kit['feet'], 'top', kit['top'])
