// Run only on the reference Chrome/Vulkan system. Hash decoded RGB, ignoring
// alpha and PNG encoding. No experiment files or screenshots are required.
import {chromium} from 'playwright'
import {PNG} from 'pngjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const docs = new URL(process.env.DOCS_URL || 'http://localhost:8183/docs/')
const captures = [
  ['dusk','music-player',1920,1080,2,'5b497b22f6fa1d95d65ba5d31118a49f4910b8189f5db571d662adcc72aa7efd'],
  ['meadow','twitter',1535,1024,1,'4bc99da5c8dcd972f4edad327c1ef420d7589ca69dac1953e9195d1f49c05f0c'],
  ['aqua','spotify',1184,875,2,'3124202662827222441cf4b03c6bcc9f926deecb9cccd5b97edcadb14273ac07']
]
function hash(bytes) {
  const {data,width,height} = PNG.sync.read(bytes)
  const rgb = Buffer.alloc(width*height*3)
  for (let i=0, j=0; i<data.length; i+=4) {
    rgb[j++]=data[i]
    rgb[j++]=data[i+1]
    rgb[j++]=data[i+2]
  }
  return createHash('sha256').update(rgb).digest('hex')
}
const browser = await chromium.launch({channel:'chrome',args:[
  '--headless=new','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface',
  '--disable-gpu-sandbox','--enable-gpu','--ignore-gpu-blocklist','--force-color-profile=srgb',
  '--hide-scrollbars','--no-first-run'
]})
try {
  for (const [style,app,width,height,deviceScaleFactor,expected] of captures) {
    for (const embed of [false,true]) {
      const page = await browser.newPage({viewport:{width,height},deviceScaleFactor})
      const errors = []
      page.on('pageerror',e=>errors.push(String(e)))
      await page.goto(new URL(embed?'#'+style:'../examples/'+app+'/',docs).href)
      if (embed) {
        await page.addStyleTag({content:'#preview{position:fixed!important;z-index:9999;width:100vw;height:100vh;inset:0;min-height:0}'})
        await page.waitForSelector('#preview[aria-busy=false]')
      }
      const target = embed ? page.frameLocator('#preview iframe') : page
      await target.locator('html[data-ready=true] [data-zb-engine=active]').waitFor()
      await page.waitForTimeout(7000)
      const result = hash(await page.screenshot())
      console.log(style,embed?'playground':'standalone',result)
      assert.deepEqual(errors,[])
      assert.equal(result,expected)
      await page.close()
    }
  }
} finally {
  await browser.close()
}
