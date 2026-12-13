import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {PNG} from 'pngjs'

// Render the three copyable snippets without docs.css or the application shell.
const url = process.env.DOCS_URL || 'http://localhost:8183/docs/'
const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist', ...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const docs = await browser.newPage()
try {
  await docs.goto(url)
  // Compare at native layout size so the compositor never resamples the frames.
  await docs.addStyleTag({content:'#preview{position:fixed;inset:0;width:100vw;height:100vh;min-height:0;z-index:100;pointer-events:none;background:white}'})
  for (const [name,width,height] of [['dusk',1920,1080],['meadow',1535,1024],['aqua',1184,875]]) {
    await docs.setViewportSize({width,height})
    await docs.locator('[data-style='+name+']').evaluate(el=>el.click())
    await docs.waitForSelector('#preview[data-zb-preset='+name+'][aria-busy=false]')
    const parts = {}
    for (const code of ['HTML','CSS','JavaScript']) {
      await docs.locator('[data-code='+code+']').evaluate(el=>el.click())
      parts[code] = await docs.locator('#source code').textContent()
    }
    const page = await browser.newPage({viewport:{width,height}})
    const errors = []
    page.on('pageerror',e=>errors.push(String(e)))
    const snippet = new URL('copy.html',url).href
    await page.route(snippet,route=>route.fulfill({
      contentType:'text/html',
      body:'<!doctype html><style>body{margin:0}'+parts.CSS+'</style>'+parts.HTML+
        '<script type="module">'+parts.JavaScript+'</script>'
    }))
    await page.goto(snippet)
    await page.frameLocator('#demo iframe').locator('html[data-ready=true] [data-zb-engine=active]').waitFor()
    await page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)})
    const a=PNG.sync.read(await docs.screenshot()).data
    const b=PNG.sync.read(await page.screenshot()).data
    assert.deepEqual(errors,[])
    assert.equal(a.length,b.length)
    let diff=0
    for(let j=0;j<a.length;j++)diff+=Math.abs(a[j]-b[j])
    const mean=diff/a.length*4/3
    console.log(name,'mean RGB difference on 0–255 scale',mean.toFixed(7))
    assert.equal(diff,0,'Snippet rendering differs from playground')
    await page.close()
  }
} finally { await browser.close() }
