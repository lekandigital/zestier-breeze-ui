import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const url = new URL('compare/',process.env.DOCS_URL || 'http://localhost:8183/docs/')
const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const errors = []
try {
  const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('response',async response=>{
    if(response.status()>=400) errors.push(response.url())
  })
  const stage = page.locator('#stage'), slider = page.locator('#split')
  for (const [name,hash] of [
    ['dusk','b410191d3caf26bc8e1815711d429fee2aef41677798676167941d0810166b92'],
    ['meadow','255cf72cfb92d8c187e361fe4a1cc94d69f4899d380a4c9addbd60379ab9a8b1'],
    ['aqua','24014679163eace15683183b4655ed5cc9d253ce866e642830979d460dd48aa8']
  ]) {
    if(name==='dusk') await page.goto(url.href+'#dusk')
    else await page.locator('[data-style='+name+']').click()
    await page.waitForSelector('#stage[aria-busy=false] #live[data-zb-preset='+name+']')
    assert.equal(await slider.inputValue(),'50')
    const src = await page.locator('#art').getAttribute('src')
    const data = await (await page.request.get(new URL(src,url).href)).body()
    assert.equal(createHash('sha256').update(data).digest('hex'),hash)
    await page.frameLocator('iframe').locator('[data-zb-engine=active]').waitFor()
    for (const [width,height] of [[1440,900],[390,844]]) {
      await page.setViewportSize({width,height})
      await page.waitForFunction(()=>{
        const frame=document.querySelector('iframe'), art=document.querySelector('#art')
        return art.style.transform===frame.style.transform &&
          Math.abs(art.getBoundingClientRect().width-document.querySelector('#stage').clientWidth)<1
      })
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      const box = await stage.boundingBox()
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
      await page.mouse.down()
      await page.mouse.move(box.x+box.width*.25,box.y+box.height/2,{steps:6})
      await page.mouse.up()
      assert.equal(await slider.inputValue(),'25')
      await slider.press('Home')
      assert.equal(await slider.inputValue(),'0')
      await slider.press('End')
      assert.equal(await slider.inputValue(),'100')
      await page.locator('[data-position="0"]').click()
      assert.equal(await page.locator('#live').evaluate(el=>el.inert),false)
      await page.locator('[data-position="50"]').click()
      await page.locator('#focus').click()
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('body.focus').count(),0)
    }
    console.log(name,'original, active WebGL, slider and both viewports passed')
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
