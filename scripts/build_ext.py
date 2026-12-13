"""Builds the Coach VGC browser extension (Chrome, Edge, Firefox) from docs/live.user.js.
The extension is the same script, run in Showdown's page (world MAIN) so it can read PS/app, with no Tampermonkey.
Output: extension/ (load it unpacked) and docs/coach-vgc-extension.zip (what goes to the stores and the download link)."""
import io, json, os, re, shutil, zipfile
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
EXT, DOCS = os.path.join(ROOT, 'extension'), os.path.join(ROOT, 'docs')
src = open(os.path.join(DOCS, 'live.user.js'), encoding='utf-8').read()
version = re.search(r'@version\s+([\d.]+)', src).group(1)
manifest = {
    'manifest_version': 3,
    'name': 'Coach VGC para Showdown',
    'version': version,
    'description': 'Apunta y analiza tus combates de Pokémon Showdown con Coach VGC, gratis. Records and analyses your Showdown battles.',
    'homepage_url': 'https://jhidalgo17.github.io/coach-vgc/',
    'icons': {str(n): f'icon-{n}.png' for n in (16, 48, 128)},
    'content_scripts': [{'matches': ['https://play.pokemonshowdown.com/*', 'https://*.psim.us/*'], 'js': ['coach-vgc.js'], 'run_at': 'document_end', 'world': 'MAIN'}],
    'browser_specific_settings': {'gecko': {'id': 'coach-vgc@jhidalgo17.github.io', 'strict_min_version': '128.0', 'data_collection_permissions': {'required': ['none']}}},
}
files = {'manifest.json': json.dumps(manifest, ensure_ascii=False, indent=2).encode('utf-8'), 'coach-vgc.js': (f"window.__cvgcExt = '{version}';   // tells the script it runs as the extension, which doesn't update itself\n" + src).encode('utf-8')}
icon = Image.open(os.path.join(DOCS, 'icons', 'icon-512.png')).convert('RGBA')
for n in (16, 48, 128):
    b = io.BytesIO(); icon.resize((n, n), Image.LANCZOS).save(b, 'PNG', optimize=True); files[f'icon-{n}.png'] = b.getvalue()
shutil.rmtree(EXT, ignore_errors=True); os.makedirs(EXT)
for k, v in files.items(): open(os.path.join(EXT, k), 'wb').write(v)
with zipfile.ZipFile(os.path.join(DOCS, 'coach-vgc-extension.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for k in sorted(files):   # fixed dates so the zip only changes when its content does
        zi = zipfile.ZipInfo(k, (2026, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED; z.writestr(zi, files[k])
print('extension', version, '->', os.path.relpath(EXT, ROOT), '+ docs/coach-vgc-extension.zip')
