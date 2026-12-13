import {chromium} from 'playwright'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'

const url = process.env.DOCS_URL || 'http://localhost:8183/docs/'
const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist', ...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const errors = []
async function run(width, height, dpr, colorScheme) {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,colorScheme})
  page.setDefaultTimeout(8000)
  page.on('pageerror',e => errors.push(String(e)))
  page.on('console',m => {if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(url)
  const loc = s => page.locator(s)
  const stage = loc('#preview .zb-stage')
  const settle = () => page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)})
  const snap = async() => {
    await settle()
    return PNG.sync.read(await stage.screenshot({scale:'css'})).data
  }
  const set = (k,v) => loc('[name="'+k+'"]').evaluate((el,val)=>{
    el.value = val
    el.dispatchEvent(new Event('input',{bubbles:true}))
  },v)
  for (const name of ['dusk','meadow','aqua']) {
    await loc('[data-style='+name+']').click()
    await loc('[data-zb-style='+name+'][data-zb-engine=active]').waitFor()
    await settle()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    assert.equal(await stage.locator('canvas').count(),1)
    assert.equal(await stage.locator('.zb-sidebar').isVisible(),name!=='dusk' && (await stage.boundingBox()).width>550)
    await set('scale',1.1)
    await settle()
    const margin = await stage.evaluate(el=>{
      const a=el.getBoundingClientRect(), b=el.querySelector('.zb-player,.zb-feed,.zb-library').getBoundingClientRect()
      return [b.left-a.left,a.right-b.right,b.top-a.top,a.bottom-b.bottom].map(Math.round)
    })
    console.log(width,colorScheme,name,margin)
    assert.ok(Math.min(...margin)>=-1)
    await set('scale',1)
    if (width===1280) {
      await loc('#background').selectOption('grid')
      await page.waitForTimeout(450)
      await page.mouse.move(1,1)
      for (const [k,v] of Object.entries({scale:.75,radius:6,blur:70,refraction:5,accent:'#ff2244',tint:'rgb(154 90 244 / .32)'})) {
        const prev=await loc('[name='+k+']').inputValue(), before=await snap()
        await set(k,v)
        const after=await snap()
        let sum=0
        for(let j=0;j<after.length;j++) sum+=Math.abs(after[j]-before[j])
        console.log(k,(sum*4/(after.length*3)).toFixed(3))
        assert.ok(sum>after.length*.002,k+' made no visible difference')
        await set(k,prev)
      }
    }
    await loc('[type=reset]').click()
    await loc('[data-code=CSS]').click()
    assert.ok((await loc('#source code').innerText()).includes('--zb-scale'))
    await loc('[data-code=HTML]').click()
    assert.ok((await loc('#source code').innerText()).includes('styles/'+name+'.css'))
    await loc('[name=engine]').uncheck()
    assert.equal(await stage.locator('canvas').count(),0)
    await loc('[name=engine]').check()
    await loc('#preview [data-zb-engine=active]').waitFor()
    if(name==='meadow') {
      await stage.locator('form input').fill('Fresh post')
      await stage.locator('form button').click()
      assert.equal(await stage.locator('.zb-text').first().innerText(),'Fresh post')
      await stage.locator('[type=search]').fill('Fresh post')
      assert.equal(await stage.locator('.zb-row:visible').count(),1)
      await stage.locator('[aria-label=Like]:visible').click()
    } else {
      const play = stage.locator('[data-zb-icon=play]')
      await play.click()
      assert.equal(await play.getAttribute('aria-pressed'),'true')
      await stage.locator('[data-zb-icon=next]').click()
      await play.click()
    }
    await loc('#expand').click()
    await page.keyboard.press('Escape')
    assert.equal(await loc('.expanded').count(),0)
  }
  await loc('#theme').click()
  await loc('#find').click()
  await loc('#search input').fill('transmission')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/#surfaces')
  await page.close()
}
try {
  for(const args of [[1280,800,1,'light'],[1440,950,2,'dark'],[390,844,3,'dark'],[360,760,2,'light']]) await run(...args)
  assert.deepEqual(errors,[])
} finally {console.log('Errors:',errors);await browser.close()}
