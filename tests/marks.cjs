// Run with Node and playwright-core installed, against a running instance.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8097/'
const yellow = '.pens [data-pen=yellow]'
const red = '.pens [data-pen=red]'
const erase = '.pens [data-pen=erase]'

async function load(page) {
  await page.waitForSelector('#reader p')
  await page.evaluate(()=> document.querySelector('#marking').scrollIntoView())
}
async function drag(page, distance) {
  const box = await page.locator('#reader p').first().boundingBox()
  await page.mouse.move(box.x+1,box.y+15)
  await page.mouse.down()
  await page.mouse.move(box.x+distance,box.y+15,{steps:15})
  await page.mouse.up()
}
async function desktop(browser) {
  const page=await browser.newPage()
  await page.goto(url)
  await load(page)
  const original=await page.innerText('#reader')
  await page.click(yellow)
  await drag(page,190)
  const phrase=await page.innerText('#reader .yellow')
  assert(phrase.length>5)
  await page.click(red)
  await drag(page,100)
  assert(await page.locator('#reader .yellow.red').count())
  await page.click(erase)
  await drag(page,100)
  assert.equal(await page.locator('#reader .red').count(),0)
  await page.click('#undoMark')
  assert(await page.locator('#reader .yellow.red').count())
  await page.click('#size')
  assert.equal(await page.innerText('#reader'),original)
  await page.keyboard.press('Escape')
  await drag(page,65)
  await page.click(red)
  assert.equal(await page.locator('.pens [aria-pressed=true]').count(),0)
  await page.locator('nav button').nth(1).click()
  await load(page)
  assert.equal(await page.locator('#reader span').count(),0)
  await page.reload()
  await load(page)
  assert.equal((await page.locator('#reader .yellow').allTextContents()).join(''),phrase)
  await page.evaluate(()=>{
    const [a,b]=document.querySelectorAll('#reader p')
    const range=document.createRange()
    range.setStart(a,a.childNodes.length-1)
    range.setEnd(b.firstChild,5)
    window.getSelection().removeAllRanges()
    window.getSelection().addRange(range)
  })
  await page.click(yellow)
  assert.equal(await page.locator('#reader p:nth-child(2) .yellow').count(),1)
  await page.click('#toggle')
  assert(await page.isHidden('#marking'))
  await page.close()
}
async function mobile(browser) {
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:375,height:800}})
  await page.goto(url)
  await load(page)
  await page.tap(yellow)
  const box=await page.locator('#reader').boundingBox()
  const client=await page.context().newCDPSession(page)
  const swipe=(type,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:box.x+80,y:box.y+y}]:[]})
  await swipe('touchStart',240)
  for(let y=230;y>50;y-=15) {
    await swipe('touchMove',y)
    await page.waitForTimeout(25)
  }
  await swipe('touchEnd')
  await page.waitForTimeout(450)
  const top=()=>page.locator('#reader').evaluate(r=>r.scrollTop)
  assert(await top()>50)
  assert.equal(await page.locator('#reader span').count(),0)
  await page.locator('#reader').evaluate(r=>r.scrollTop=0)
  await page.waitForTimeout(200)
  const p=await page.locator('#reader p').first().boundingBox()
  await page.touchscreen.tap(p.x+10,p.y+15)
  assert.equal(await page.locator('#reader span.yellow').count(),1)
  assert.equal(await top(),0)
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.close()
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    browser.on('context',ctx=>ctx.on('page',p=>p.on('pageerror',console.error)))
    await desktop(browser)
    console.log('Desktop passed')
    await mobile(browser)
    console.log('Mobile passed')
  }finally{await browser.close()}
})()
