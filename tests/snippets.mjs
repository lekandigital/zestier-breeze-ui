import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {PNG} from 'pngjs'

// Render the three copyable snippets without docs.css or the application shell.
const url = process.env.DOCS_URL || 'http://localhost:8183/docs/'
const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist', ...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const docs = await browser.newPage({viewport:{width:1400,height:950}})
try {
  await docs.goto(url)
  // Pin to an integer pixel boundary to avoid subpixel screenshot clipping.
  await docs.addStyleTag({content:'#preview{position:fixed;inset:120px auto auto 0;width:782px;height:490px;z-index:100;pointer-events:none}'})
  for (const name of ['dusk','meadow','aqua']) {
    await docs.locator('[data-style='+name+']').evaluate(el=>el.click())
    await docs.waitForSelector('#preview [data-zb-style='+name+'][data-zb-engine=active]')
    const parts = {}
    for (const code of ['HTML','CSS','JavaScript']) {
      await docs.locator('[data-code='+code+']').evaluate(el=>el.click())
      parts[code] = await docs.locator('#source code').textContent()
    }
    const page = await browser.newPage({viewport:{width:782,height:490}})
    const errors = []
    page.on('pageerror',e=>errors.push(String(e)))
    const snippet = new URL('copy.html',url).href
    await page.route(snippet,route=>route.fulfill({
      contentType:'text/html',
      body:'<!doctype html><style>body{margin:0}'+parts.CSS+'</style>'+parts.HTML+
        '<script type="module">'+parts.JavaScript+'</script>'
    }))
    await page.goto(snippet)
    await page.waitForSelector('.zb-stage[data-zb-engine=active]')
    await page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)})
    const a=PNG.sync.read(await docs.locator('#preview .zb-stage').screenshot()).data
    const b=PNG.sync.read(await page.screenshot()).data
    assert.deepEqual(errors,[])
    assert.equal(a.length,b.length)
    let diff=0
    for(let j=0;j<a.length;j++)diff+=Math.abs(a[j]-b[j])
    const mean=diff/a.length*4/3
    console.log(name,'mean RGB difference on 0–255 scale',mean.toFixed(4))
    assert.ok(mean<.5, 'Snippet rendering differs from playground')
    await page.close()
  }
} finally { await browser.close() }
