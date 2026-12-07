"""Build a self-contained copy of the browser demo using only the Python standard library."""
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parent
source = ROOT/'dist'
html = (source/'index.html').read_text(encoding='utf-8')
parts = []
for name in ('fixture','service','ui','app'):
    js = (source/(name+'.js')).read_text(encoding='utf-8')
    js = re.sub(r'^import .*?;\n', '', js, flags=re.M)
    js = re.sub(r'^export ', '', js, flags=re.M)
    parts.append(js)
html = html.replace('<link rel="stylesheet" href="./app.css">','<style>'+(source/'app.css').read_text(encoding='utf-8')+'</style>')
html = html.replace('<script type="module" src="./app.js"></script>','<script type="module">\n'+'\n'.join(parts)+'\n</script>')
(ROOT/'Open_DegreePath.html').write_text(html,encoding='utf-8')
