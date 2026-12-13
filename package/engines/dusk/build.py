# Builds the dusk engine from src/: dusk.js (classic script, sets ZestierBreeze.engines.dusk)
# and dusk.mjs (ES module, exports mount). Run: python3 build.py
from pathlib import Path
import json

here = Path(__file__).resolve().parent
src = here / 'src'
shaders = {f.stem: f.read_text() for f in sorted(src.glob('*.glsl'))}
engine = (src / 'engine.js').read_text()
head = engine[:engine.index('\n\n')]          # the comment block at the top
body = engine[len(head):].lstrip('\n')
banner = head + '\n// Built from src/ by build.py. Edit the sources, not this file.\n'
table = 'const SHADERS = ' + json.dumps(shaders, indent=0) + '\n'

classic = (banner + '(function () {\n"use strict"\n' + table +
           "const GLYPHS = new URL('glyphs.png', document.currentScript && document.currentScript.src || location.href).href\n" +
           body + '\nconst zb = globalThis.ZestierBreeze = globalThis.ZestierBreeze || {}\n'
           'zb.engines = zb.engines || {}\nzb.engines.dusk = {mount, SHADERS}\n})()\n')
module = (banner + table + "const GLYPHS = new URL('./glyphs.png', import.meta.url).href\n" + body +
          '\nexport {mount, SHADERS}\n')
(here / 'dusk.js').write_text(classic)
(here / 'dusk.mjs').write_text(module)
print('dusk.js', len(classic), 'dusk.mjs', len(module), 'shaders', ', '.join(shaders))
