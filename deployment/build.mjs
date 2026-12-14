// Only the hosted site gets analytics. Keep the toolkit and example sources portable.
import {cpSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

for (const entry of ['docs', 'examples', 'package', 'LICENSE']) {
  cpSync(entry, join('dist', entry), {recursive: true})
}
cpSync('deployment/posthog-static.js', 'dist/posthog-static.js')
const tag = '<script defer src="/posthog-static.js"></script>'
for (const dir of ['dist/docs', 'dist/examples']) {
  for (const file of readdirSync(dir, {recursive: true})) {
    if (!file.endsWith('.html')) continue
    const path = join(dir, file)
    const html = readFileSync(path, 'utf8')
    if (!html.includes('</head>')) throw new Error('Missing head in ' + path)
    writeFileSync(path, html.replace('</head>', tag + '\n</head>'))
  }
}
