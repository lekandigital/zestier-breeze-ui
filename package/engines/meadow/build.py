# Builds the meadow engine from src/: meadow.js (classic script, sets ZestierBreeze.engines.meadow)
# and meadow.mjs (ES module, exports mount). Run: python3 build.py
from pathlib import Path
import json

here = Path(__file__).resolve().parent
src = here / 'src'
shaders = {f.stem: f.read_text() for f in sorted(src.glob('*.glsl'))}
bevel = json.loads((src / 'bevels.json').read_text())['Bevel']
engine = (src / 'engine.js').read_text()
head = engine[:engine.index('\n\n')]          # the comment block at the top
body = engine[len(head):].lstrip('\n')
parts = [(src / f).read_text() for f in ('runtime.js', 'tokens.js')]
banner = head + '\n// Built from src/ by build.py. Edit the sources, not this file.\n'
tables = ('const SHADERS = ' + json.dumps(shaders, indent=0) + '\n' +
          '// Fitted rim profiles (winner materials.json Bevel rows: frame, nav, account, composer, feed, side, lower)\n'
          'const BEVEL = ' + json.dumps(bevel, separators=(',', ':')) + '\n')
code = '\n'.join(parts) + '\n' + body
names = 'mount, KINDS, numbers, colour, createRuntime'
classic = (banner + '(function () {\n"use strict"\n' + tables + code +
           '\nconst zb = globalThis.ZestierBreeze = globalThis.ZestierBreeze || {}\n'
           'zb.engines = zb.engines || {}\nzb.engines.meadow = {' + names + '}\n})()\n')
module = banner + tables + code + '\nexport {' + names + '}\n'
(here / 'meadow.js').write_text(classic)
(here / 'meadow.mjs').write_text(module)
print('meadow.js', len(classic), 'meadow.mjs', len(module), 'shaders', ', '.join(shaders))
