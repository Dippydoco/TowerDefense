"""Stamps the current version onto every file URL, so browsers fetch new files after an update.

Run it before committing any game change (after adding the changelog entry):
    python3 tools/stamp.py
It reads the newest version from js/data/changelog.js and
  · adds ?v=<version> to every script and stylesheet in index.html,
  · sets window.G = { VER: '<version>' } there (js/core/assets.js adds it to every image URL),
  · writes version.json, which the running game checks to notice a newer version.
"""
import json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
log = (root / 'js/data/changelog.js').read_text(encoding='utf-8')
m = re.search(r"G\.CHANGELOG\s*=\s*\[.*?\bat:\s*'([^']+)'.*?\bv:\s*'([^']+)'", log, re.S)
at, ver = m.group(1), m.group(2)
p = root / 'index.html'
html = p.read_text(encoding='utf-8')
html = re.sub(r'((?:src|href)="(?:js|css)/[^"?]+\.(?:js|css))(?:\?v=[^"]*)?"', lambda x: f'{x.group(1)}?v={ver}"', html)
html = re.sub(r"<script>window\.G = \{[^<]*\};</script>", f"<script>window.G = {{ VER: '{ver}' }};</script>", html)
p.write_text(html, encoding='utf-8')
(root / 'version.json').write_text(json.dumps({'v': ver, 'at': at}) + '\n', encoding='utf-8')
print('stamped', ver)
