// Writes data. Run against a disposable verification database only.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url='http://127.0.0.1:8098/'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  if(!process.argv.includes('--restore-only')){
  const p=await browser.newPage()
  p.on('pageerror',console.error)
  const id=(await (await fetch(url+'api/articles')).json()).articles[0].id
  await p.addInitScript(id=>localStorage.setItem('inmywords:'+id,'Old draft'),id)
  await p.goto(url)
  await p.locator("#feed [data-article]").first().click()
  await p.waitForSelector('#reader p')
  assert.equal(await p.inputValue('#draft'),'Old draft')
  await p.click('[data-pen=red]')
  const first=p.locator('#reader p').first()
  await first.click({position:{x:10,y:16}})
  await p.waitForSelector('#reader .red')
  await p.click('[data-pen=yellow]')
  await first.click({position:{x:10,y:16}})
  await p.click('[data-pen=ink]')
  await first.click({position:{x:90,y:15}})
  await p.waitForSelector('.ink-layer path')
  for (const text of ['The city plan to open a school.','Students needs a new library.']) {
   await p.fill('#draft',text)
   await p.click('#save')
   const result=p.waitForResponse(r=>r.url().endsWith('/api/review')&&r.request().method()==='POST',{timeout:280000})
   await p.click('#review')
   const response=await result
   console.log('AI',response.status(),(await response.text()).slice(0,125))
   assert.equal(response.status(),200)
   await p.waitForSelector('#feedback[open]')
   await p.keyboard.press('Escape')
  }
  await p.close()
  }
  const fresh=await browser.newPage()
  await fresh.goto(url)
  await fresh.click("#archive")
  await fresh.click("#archiveList [data-article]")
  await fresh.waitForSelector('#reader .yellow.red')
  await fresh.waitForSelector('.ink-layer path')
  assert.equal(await fresh.inputValue('#draft'),'Students needs a new library.')
  await fresh.click('#reviews summary')
  assert.equal(await fresh.locator('#reviewRows button').count(),2)
  await fresh.locator('#reviewRows button').last().click()
  assert.equal(await fresh.innerText('#original'),'The city plan to open a school.')
  await fresh.keyboard.press('Escape')
  await fresh.click('#archive')
  await fresh.click('#archiveList [data-article]')
  console.log('History and cross-browser restore passed')
 }finally{await browser.close()}
})()
