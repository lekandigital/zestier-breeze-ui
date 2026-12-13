import {chromium} from 'playwright'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'

const url = process.env.DOCS_URL || 'http://localhost:8183/docs/'
const browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist', ...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const errors = []
async function run(width, height, dpr, colorScheme) {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,colorScheme})
  page.setDefaultTimeout(30000)
  page.on('pageerror',e => errors.push(String(e)))
  page.on('console',m => {if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto(url)
  const loc = s => page.locator(s)
  const stage = loc('#preview')
  const frame = page.frameLocator('#preview iframe')
  const loaded = async (name,status='active')=>{
    await loc('#preview[data-zb-preset='+name+'][aria-busy=false]').waitFor()
    await frame.locator('[data-zb-engine='+status+']').waitFor()
  }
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
    await loaded(name)
    await settle()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    assert.equal(await frame.locator('canvas.zb-engine').count(),1)
    const info=await stage.evaluate(el=>{
      const w=el.firstChild.contentWindow, z=w.zb
      return [w.innerWidth,w.innerHeight,z.registered??z.scene]
    })
    console.log(width,colorScheme,name,info)
    assert.deepEqual(info,{dusk:[1920,1080,true],meadow:[1535,1024,'on'],aqua:[1184,875,true]}[name])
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
    await loaded(name)
    assert.equal(await loc('#background').inputValue(),'default')
    await loc('[name=engine]').uncheck()
    await loaded(name,'css')
    assert.equal(await frame.locator('canvas.zb-engine').count(),0)
    await loc('[name=engine]').check()
    await loaded(name)
    if(name==='meadow') {
      await frame.locator('#composer').fill('Fresh post')
      await frame.locator('#post').click()
      await frame.locator('#feed').getByText('Fresh post',{exact:true}).first().waitFor()
    } else {
      const play = frame.locator(name==='aqua'?'#play':'[data-zb-icon=play]')
      await play.click()
      await frame.locator('[aria-label^=Pause][aria-pressed=true]').first().waitFor()
      await play.click()
    }
    await loc('#expand').click()
    await page.keyboard.press('Escape')
    assert.equal(await loc('.expanded').count(),0)
  }
  if (width===1280 || width===390) {
    await loc('#background').selectOption('grid')
    await loc('[data-code=JavaScript]').click()
    for (const style of ['dusk','meadow','aqua']) {
      await loc('[data-style='+style+']').click()
      await loaded(style)
      assert.equal(await loc('#background').inputValue(),'grid')
      assert.match(await loc('#source code').textContent(),/grid\.svg/)
      await loc('[name=engine]').uncheck()
      await loaded(style,'css')
      const image = await frame.locator('.zb-app').evaluate(root=>
        root.querySelector('.zb-backdrop')?.src || root.style.backgroundImage)
      assert.match(image,/grid\.svg/)
      await loc('[name=engine]').check()
      await loaded(style)
    }
    await loc('#background').selectOption('meadow')
    await loc('[data-style=meadow]').click()
    await loaded('meadow')
    assert.equal(await loc('#background').inputValue(),'meadow')
    assert.equal(await stage.evaluate(el=>el.firstChild.contentWindow.zb.scene),'on')
    await loc('[type=reset]').click()
    await loaded('meadow')
    await loc('[data-style=aqua]').click()
    await loaded('aqua')
    assert.equal(await loc('#background').inputValue(),'default')
    assert.doesNotMatch(await loc('#source code').textContent(),/background/)
    console.log(width,'shared wallpaper and reset passed')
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
