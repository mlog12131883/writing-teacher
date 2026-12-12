// Browser fixtures intercept all article, AI and study requests, including writes.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8097/'
const source='https://www.donga.com/en/article/all/20261212/'
const articles=['123','456','789'].map(id=>({id,title:'A long headline about the city and its public libraries '+id,date:'20261212',url:source+id+'/1'}))
const response={revised:'She runs.',edits:[{before:'run',after:'runs',reason:'단수 주어'}],strength:'명확합니다.',hint:'다시 써 보세요.'}
async function check(browser,width){
 const page=await browser.newPage({viewport:{width,height:800}})
 page.setDefaultTimeout(6000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const data=new Map()
 let fail=false, conflict=false, release
 let review=new Promise(resolve=>release=resolve)
 await page.route('**/api/**',async route=>{
  const req=route.request()
  const path=new URL(req.url()).pathname
  const id=path.split('/')[3]
  const reply=json=>route.fulfill({json})
  if(path==='/api/articles') return reply({day:'2026-12-12',articles:articles.slice(0,2)})
  if(path==='/api/articles/draw') return reply({day:'2026-12-12',articles:articles.slice(2)})
  if(path.endsWith('/info')) return reply(articles.find(a=>a.id===id))
  if(path.startsWith('/api/articles/')) return reply(Array(30).fill('A quiet place to read. A library for the whole city.'))
  if(path==='/api/study') return reply([{article:articles[1],updated:'2026-12-12T00:00:00Z',reviews:1}])
  if(path.endsWith('/versions')) return reply([{created:'2026-12-12T00:00:00Z',draft:'Previous draft.'}])
  if(path.endsWith('/reviews')) return reply([])
  if(path.startsWith('/api/study/')){
   if(req.method()==='PUT'){
    if(fail||conflict) return route.fulfill({status:fail?503:409})
    const body=req.postDataJSON()
    data.set(id,{...body,revision:body.revision+1})
   }
   return reply(data.get(id)??{revision:0,draft:'',marks:{}})
  }
  if(path==='/api/review'){
   if(req.method()==='GET') return reply({provider:'local',configured:true})
   await review
   return reply(response)
  }
  return route.abort()
 })
 await page.goto(url)
 await page.click('#theme')
 const theme=await page.getAttribute('html','data-theme')
 await page.waitForSelector('#feed .tag')
 await page.click('#redraw')
 await page.waitForSelector('#feed a[data-article="789"]')
 await page.click('#previous')
 assert.equal(await page.locator('#feed a').count(),2)
 await page.fill('#articleId','not valid')
 await page.click('#openId')
 assert.equal(await page.getAttribute('#articleId','aria-invalid'),'true')
 await page.fill('#articleId',source+'123/1?utm_source=news')
 await page.press('#articleId','Enter')
 await page.waitForSelector('#reader p')
 assert(await page.isDisabled('#review'))
 await page.locator('#reader').evaluate(r=>r.scrollTop=400)
 if(width<940) await page.click('#toDraft')
 else{
  await page.click('#focusReader')
  assert(await page.isHidden('#writing'))
  await page.keyboard.press('Escape')
  assert(await page.isVisible('#writing'))
 }
 fail=true
 await page.fill('#draft','She run.')
 await page.press('#draft','Control+s')
 await page.waitForSelector('#retrySave')
 fail=false
 await page.click('#retrySave')
 await page.waitForSelector('#retrySave',{state:'hidden'})
 assert.equal(data.get('123').draft,'She run.')
 await page.click('#review')
 await page.fill('#draft','A new version.')
 release()
 await page.waitForSelector('#reopen')
 assert(await page.isHidden('#feedback'))
 await page.click('#reopen')
 assert.equal(await page.innerText('#corrected mark'),'runs')
 await page.click('#revise')
 assert.equal(await page.inputValue('#draft'),'A new version.')
 await page.click('#revisions summary')
 await page.click('#revisionRows summary')
 await page.getByText('이 버전으로 다시 쓰기',{exact:true}).click()
 await page.click('#confirmRestore')
 await page.waitForFunction(()=>document.getElementById('draft').value==='Previous draft.')
 await page.waitForFunction(()=>document.getElementById('notice').innerText.includes('저장됨'))
 await page.reload()
 await page.waitForSelector('#reader p')
 assert.equal(await page.getAttribute('html','data-theme'),theme)
 assert.equal(await page.inputValue('#draft'),'Previous draft.')
 assert(await page.locator('#reader').evaluate(r=>r.scrollTop>300))
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 review=new Promise(resolve=>release=resolve)
 await Promise.all([
  page.waitForRequest(req=>req.method()==='POST' && req.url().endsWith('/api/review')),
  page.click('#review')
 ])
 await page.click('#archive')
 await page.fill('#searchHistory','456')
 await page.waitForSelector('#archiveList [data-article="456"]')
 await page.click('#clearSearch')
 await page.click('#archiveList a')
 await page.waitForSelector('#reader p')
 release()
 await page.waitForSelector('#reviewNotice a')
 assert.equal(await page.getAttribute('#reviewNotice a','href'),'#history/123')
 assert(await page.isHidden('#feedback'))
 assert(await page.isHidden('#reopen'))
 assert.equal(await page.inputValue('#draft'),'')
 conflict=true
 await page.fill('#draft','Do not overwrite')
 await page.click('#save')
 await page.waitForSelector('#recovery')
 assert(await page.isDisabled('#save'))
 assert(await page.isDisabled('#review'))
 assert.deepEqual(errors,[])
 console.log('UX scenarios passed',width)
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const width of [1360,768,390,320]) await check(browser,width)}
 finally{await browser.close()}
})()
