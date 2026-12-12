// Exercise menu state against fixture history; never edit the user's database.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8097/'
async function test(browser,width){
 const page=await browser.newPage({viewport:{width,height:820}})
 page.setDefaultTimeout(6000)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 const older={id:'101',date:'20250101',title:'A story from last year',url:'https://www.donga.com/en'}
 const other={...older,id:'102',title:'Another headline'}
 const entries=[older,other].map((article,i)=>({article,updated:'2026-01-04T00:00:00Z',reviews:1-i}))
 await page.route('**/api/study**',route=>{
  const path=new URL(route.request().url()).pathname
  let json={revision:1,draft:path.endsWith('/101')?'Saved summary':'',marks:{}}
  if(path==='/api/study') json=entries
  if(path.endsWith('/versions')) json=[{draft:'Earlier version',created:entries[0].updated}]
  if(path.endsWith('/reviews')) json=[{original:'My first draft',created:entries[0].updated,
    feedback:{revised:'My revised draft',strength:'',edits:[],hint:'힌트'}}]
  return route.fulfill({json})
 })
 let requests=0
 await page.route('**/api/articles/**',route=>{
  if(route.request().url().endsWith('/info')) return route.fulfill({json:older})
  requests++
  return route.fulfill({json:['A sample article for the navigation test.']})
 })
 await page.goto(url)
 await page.waitForSelector('#feed [data-article]')
 assert(await page.isHidden('#editor'))
 assert.equal(requests,0)
 const selected=page.locator('#feed a').nth(1)
 const title=await selected.locator('b').innerText()
 await selected.click()
 await page.waitForSelector('#reader p')
 assert.equal(await page.innerText('#headline'),title)
 assert(await page.isHidden('#today'))
 await page.goBack()
 await page.waitForSelector('#today')
 await page.click('#archive')
 await page.waitForSelector('#archiveList a')
 await page.fill('#searchHistory','last year')
 assert.equal(await page.locator('#archiveList a').count(),1)
 await page.fill('#searchHistory','')
 await page.check('#reviewedOnly')
 assert.equal(await page.locator('#archiveList a').count(),1)
 await page.click('#archiveList a')
 await page.waitForSelector('#reader p')
 assert.equal(await page.inputValue('#draft'),'Saved summary')
 await page.click('#reviews summary')
 await page.click('#reviewRows button')
 assert.equal(await page.innerText('#corrected'),'My revised draft')
 await page.keyboard.press('Escape')
 await page.click('#backToList')
 await page.waitForSelector('#archiveList a')
 assert(await page.isChecked('#reviewedOnly'))
 await page.click('#archiveList a')
 await page.waitForSelector('#reader p')
 await page.reload()
 await page.waitForSelector('#reader p')
 assert.equal(await page.inputValue('#draft'),'Saved summary')
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 await page.close()
 console.log(width,'navigation passed')
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{for(const width of [1280,375])await test(browser,width)}
 finally{await browser.close()}
})()
