document.body.insertAdjacentHTML("beforeend",`<main>
<header>
 <a class="brand" href="#today" aria-label="In My Words 홈"><svg width="33" height="33" viewBox="0 0 36 36" fill="none" aria-hidden="true"><rect width="36" height="36" rx="9" fill="#126456"/><path d="M6 10q7-1 12 3 6-4 12-3v16q-8-1-12 3-5-4-12-3z" fill="#fff9e8"/><path d="M18 13v16" stroke="#126456" stroke-width="1.6"/><path d="M22 4v14l3-3 3 2V4" fill="#f2af53"/></svg>In My Words</a>
 <nav aria-label="주 메뉴"><a id="todayTab" href="#today">오늘의 기사</a><a id="archive" href="#history">학습 기록</a></nav>
 <div class="headerActions"><button class="sample">첨삭 예시</button><button id="theme" class="icon" aria-label="어두운 화면" aria-pressed="false" title="어두운 화면"><svg viewBox="0 0 24 24"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/></svg></button></div>
</header>
<div id="connection" role="status" hidden></div>
<div id="unsynced" role="status" hidden></div>
<div id="reviewNotice" role="status" hidden></div>
<section id="today">
 <div class="homeGrid">
  <div class="news">
   <small id="edition" class="eyebrow"></small>
   <div class="pageTitle"><h1>오늘의 기사 <span id="total"></span></h1>
    <button id="redraw" class="outline" hidden><svg viewBox="0 0 24 24"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4"/></svg>다시 뽑기</button>
   </div>
   <div class="pickLine"><button id="lookupJump">ID로 열기</button><p id="pickInfo" role="status"></p><button id="previous" hidden>이전 목록</button></div>
   <div id="feed" class="stories" aria-label="기사 선택"></div>
  </div>
  <aside class="sidebar" aria-label="학습 바로가기">
   <div class="continue">
    <div class="book" aria-hidden="true"></div>
    <div class="continueBody"><small id="resumeLabel">나의 학습</small><h2 id="resumeTitle">한 편씩, 내 말로 쓰기</h2>
    <p id="resumeText">기사를 읽고 기억에 남은 내용을 영어로 정리해 보세요.</p>
    <a id="resume" href="#history">학습 기록 보기 →</a></div>
   </div>
   <form id="lookup" novalidate>
    <label for="articleId">원하는 기사 열기</label>
    <p id="lookupHelp">동아일보 영문 기사 ID 또는 링크를 입력하세요.</p>
    <input id="articleId" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="lookupHelp lookupStatus" placeholder="기사 ID 또는 URL" required>
    <small id="lookupStatus" role="status"></small>
    <button class="primary" id="openId">기사 열기 <span aria-hidden="true">→</span></button>
   </form>
  </aside>
 </div>
</section>
<section id="historyPage" hidden>
 <div class="pageTitle"><h1>학습 기록 <span id="historyCount"></span></h1></div>
 <div id="searchBox"><input type="search" id="searchHistory" placeholder="제목 또는 기사 ID 검색" aria-label="학습 기록 제목 또는 기사 ID 검색">
 <label><input type="checkbox" id="reviewedOnly"> 첨삭 받은 기사만</label>
 <select id="order" aria-label="학습 기록 정렬"><option value="new">최근 저장순</option><option value="old">오래된 순</option><option value="reviews">첨삭 많은 순</option></select>
 <button id="clearSearch" hidden>초기화</button></div>
 <div id="archiveList" class="stories" aria-live="polite"></div>
</section>
<section id="editor" hidden>
<div class="editorTop"><a id="backToList" href="#today">← 오늘의 기사</a><small id="notice" role="status"></small><button id="retrySave" hidden>저장 재시도</button></div>
<button id="recovery" hidden>저장되지 않은 사본 다운로드</button>
<div id="editorStatus" role="status"></div><article hidden>
<div id="reading">
<div class="bar"><small id="source"></small><a id="link" target="_blank" rel="noopener noreferrer" aria-label="동아일보 원문 새 창에서 열기">원문 ↗</a></div>
<h1 id="headline" lang="en" tabindex="-1"></h1>
<div class="bar tools">
<button id="toggle" aria-controls="reader" aria-expanded="true">본문 접기 ↑</button>
<small id="length"></small>
<button id="size" aria-pressed="false">글자 크게</button>
<button id="focusReader" aria-pressed="false">집중 읽기</button>
<button id="toDraft">요약 쓰기 ↓</button>
</div>
<div id="marking" hidden>
<div class="pens" role="group" aria-label="본문 표시 도구">
<button data-pen="yellow" aria-pressed="false">형광펜</button>
<button data-pen="red" aria-pressed="false">빨간 밑줄</button>
<button data-pen="ink" aria-pressed="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 12 Q5 14 6 17 Q10 9 18 3"/></svg>자유펜</button>
<button data-pen="erase" aria-pressed="false">지우개</button>
<button id="undoMark" title="실행 취소 (Ctrl+Z)" aria-keyshortcuts="Control+Z" disabled>↶ 실행 취소</button>
<button id="redoMark" title="다시 실행 (Ctrl+Shift+Z)" aria-keyshortcuts="Control+Shift+Z" disabled>↷ 다시 실행</button>
</div>
<small id="markHint" role="status"></small>
</div>
<progress id="readProgress" max="100" value="0" aria-label="본문 스크롤 위치"></progress>
<div id="reader" tabindex="0" aria-label="기사 본문" lang="en"></div>
</div>
<div id="writing">
<div class="bar"><label for="draft"><b>나의 영어 요약</b></label><button id="toReader">기사로 ↑</button><button id="copyDraft">복사</button></div>
<p class="muted" id="draftHelp">무슨 일이 있었나요? 왜 중요한지 내 말로 써 보세요.</p>
<textarea id="draft" lang="en" spellcheck="true" aria-describedby="draftHelp count" placeholder="What happened? Why does it matter?"></textarea>
<div class="bar"><small id="count"></small><button id="save" title="저장 (Ctrl+S)" aria-keyshortcuts="Control+S">초안 저장</button></div>
<small id="lengthWarning" role="status"></small>
<div id="restoreOptions" hidden><span>지금 쓴 글을 저장하고 이 버전을 불러올까요?</span>
<button id="confirmRestore">불러오기</button><button id="cancelRestore">취소</button></div>
<div class="reviewBox">
<div class="bar"><b>AI 첨삭</b><button class="sample">예시 보기</button></div>
<p class="muted" id="privacy">첨삭 설정을 확인하고 있습니다…</p>
<div id="credentials" hidden>
<label for="token">OpenAI API 키</label> · <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">키 발급 ↗</a>
<input id="token" type="password" autocomplete="off" placeholder="sk-…" spellcheck="false">
<small>키는 저장하지 않으며 요청 후 입력란에서 지웁니다.</small>
</div>
<button class="primary" id="review" disabled>AI 첨삭 받기</button><button id="reopen" hidden>최근 첨삭 보기 →</button>
<small id="elapsed" aria-live="off" hidden></small><p role="status" id="status"></p>
<button id="retryConfig" hidden>연결 다시 시도</button>
</div>
<details id="reviews" hidden><summary>첨삭 기록</summary><div id="reviewRows"></div></details>
<details id="revisions" hidden><summary>이전 요약 보기</summary><div id="revisionRows"></div></details>
<small id="recordError" role="status"></small><button id="retryRecords" hidden>기록 다시 불러오기</button>
</div></article></section>
<dialog id="feedback" aria-labelledby="feedbackTitle">
<div class="bar"><h2 id="feedbackTitle"></h2><form method="dialog"><button autofocus>닫기 ✕</button></form></div>
<small id="context"></small>
<h3>초안</h3><p id="original" lang="en"></p>
<div class="bar"><h3>교정문</h3><button id="copyFeedback">교정문 복사</button></div><aside id="corrected" lang="en"></aside>
<h3>잘한 점</h3><p id="strength"></p>
<h3>수정 이유</h3><div id="changes"></div>
<h3>다시 쓰기 힌트</h3><p id="hint"></p>
<div class="bar"><button id="revise" class="primary">직접 다시 쓰기</button><form method="dialog"><button>닫기</button></form></div>
</dialog>
<footer><small>기사 출처　<a href="https://www.donga.com/en">The Dong-A Ilbo</a></small><small><span id="storageInfo">요약 · 필기 · 첨삭 기록 자동 저장</span></small></footer>
</main>`)
const el=id=>document.getElementById(id), input=el('draft'), feedList=el('feed'), drafts=new Map()
let key, current, activeArticle, latestFeed, previousFeed
const positions=new Map()
function prefer(name,fallback=''){
 try{return localStorage.getItem('imw:'+name)??fallback}catch{return fallback}
}
function remember(name,value){
 try{localStorage.setItem('imw:'+name,value)}catch{}
}
function setTheme(dark){
 document.documentElement.dataset.theme=dark?'dark':'light'
 el('theme').title=dark?'밝은 화면으로 변경':'어두운 화면으로 변경'
 el('theme').setAttribute('aria-pressed',String(dark))
 el('theme').querySelector('path').setAttribute('d',dark?'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0':'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z')
}
setTheme(prefer('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')==='dark')
el('theme').onclick=()=>{
 setTheme(document.documentElement.dataset.theme!=='dark')
 remember('theme',document.documentElement.dataset.theme)
}
function connection(){
 el('connection').hidden=navigator.onLine || local
 el('connection').textContent='네트워크가 끊겼습니다. 저장 상태를 확인한 뒤 이동하세요.'
}
window.addEventListener('offline',connection)
window.addEventListener('online',connection)
function setNotice(message,failed=false){
 el('notice').textContent=message
 el('notice').toggleAttribute('data-error',failed)
 el('retrySave').hidden=!failed || !!current?.conflict
}
const failures=new Set()
function showFailures(){
 const list=el('unsynced')
 list.replaceChildren()
 list.hidden=!failures.size
 if(!failures.size) return
 list.append('저장되지 않은 기사 '+failures.size+'편이 있어요. ')
 for(const id of failures){
  const link=document.createElement('a')
  link.href='#today/'+id
  link.textContent='ID '+id+' 열기'
  list.append(link)
 }
}
const studies=createStudyStore((state,message,saved)=>{
 if(state.saveFailed || state.conflict) failures.add(state.id)
 if(saved) failures.delete(state.id)
 showFailures()
 if(current!==state) return
 setNotice(message,state.saveFailed || state.conflict)
 if(state.conflict){lockConflict(state);updateReview()}
 else if(saved && state.draft.trim()) el('revisions').hidden=false
})
function lockConflict(state){
 input.readOnly=true
 el("save").disabled=true
 el("marking").inert=true
 marks.visible(false)
 setNotice("저장 충돌 · 사본을 내려받은 후 새로고침하세요.",true)
 el("recovery").hidden=false
 el("recovery").onclick=()=>{
  const a=document.createElement("a")
  a.download="study-"+state.id+".json"
  a.href=URL.createObjectURL(new Blob([JSON.stringify(state.pending)],{type:"application/json"}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  try{localStorage.removeItem("inmywords:pending:"+state.id)}catch{}
 }
}
function count(){
 const words=(input.value.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[]).length
 el('count').textContent=words+'단어 · 권장 60–100'
 el('count').toggleAttribute('data-ready',words>=60 && words<=100)
 el('copyDraft').disabled=!input.value.trim()
 const excess=input.value.length-3000
 el('lengthWarning').textContent=excess>0?'첨삭하려면 '+excess+'자를 줄여 주세요.':excess>-200?'첨삭 한도까지 '+(-excess)+'자 남음':''
}
function save(immediate=false){
 if(!local){
  if(!current) return
  current.draft=input.value
  return studies.change(current,immediate)
 }
 drafts.set(key,input.value)
 try{localStorage.setItem(key,input.value);el('notice').textContent='이 브라우저에 저장했습니다.'}
 catch{el('notice').textContent='저장소를 사용할 수 없어 현재 탭에서만 유지됩니다.'}
}
async function select(a){
 activeArticle=a
 el('length').textContent=''
 el('recordError').textContent=''
 el('restoreOptions').hidden=true
 el('retryRecords').hidden=true
 el('readProgress').value=0
 el('revisionRows').replaceChildren()
 el('reviewRows').replaceChildren()
 if(current) studies.flush(current)
 current=null
 input.readOnly=true
 input.value=""
 el("save").disabled=true
 el("marking").inert=false
 el("recovery").hidden=true
 for(const name of ["reviews","revisions"]){
  el(name).hidden=true
  el(name).open=false
 }
 request?.abort()
 marks.reset()
 reader.textContent="학습 기록을 불러오는 중입니다…"
 expand(true)
 document.querySelector("article").hidden=false
 key='inmywords:'+a.id
 document.title=a.title+' · In My Words'
 el('link').href=a.url
 el('headline').textContent=a.title
 el('source').textContent='The Dong-A Ilbo　·　ID '+a.id+'　·　'+a.date.replace(/(....)(..)(..)/,'$1.$2.$3')
 setNotice('')
 count()
 updateReview()
 if(!local){
  const selectedKey=key,selectedTicket=navigation
  try{
   const state=await studies.open(a.id)
   if(key!==selectedKey || selectedTicket!==navigation) return
   current=state
   input.value=state.draft
   input.readOnly=state.conflict
   el('save').disabled=state.conflict
   if(state.conflict){failures.add(state.id);showFailures();lockConflict(state)}
   else if(state.saveFailed) setNotice('저장 실패 · 연결을 확인해 주세요.',true)
   else if(state.revision) setNotice('저장됨')
   updateReview()
   loadReader(a)
   if(el('reviewNotice').dataset.id===a.id) el('reviewNotice').hidden=true
   void refreshRecords(a.id)
   count()
  }catch{
   if(key===selectedKey && selectedTicket===navigation) retry(reader,'학습 기록을 열 수 없습니다.',()=>select(a))
  }
  return
 }
 input.readOnly=el('save').disabled=false
 loadReader(a)
 input.value=drafts.get(key)??''
 try{if(!drafts.has(key)) input.value=localStorage.getItem(key)??''}catch{}
 updateReview()
 setNotice('')
 count()
}
function displayEdition(feed){
 latestFeed=feed
 el('edition').textContent=new Date(feed.day+'T12:00:00+09:00').toLocaleDateString('ko-KR',{dateStyle:'full',timeZone:'Asia/Seoul'})
 const today=feed.day.replaceAll('-','')
 const recent=feed.articles.filter(a=>a.date!==today).length
 el('pickInfo').textContent=feed.articles.length
  ? (recent ? '오늘 기사 '+(feed.articles.length-recent)+'편 · 최근 7일 내 다른 기사 '+recent+'편'
            : '오늘 발행된 기사입니다. 제목을 눌러 공부를 시작하세요.')
  : '오늘 발행된 기사가 아직 없습니다. 기사 ID로도 열 수 있습니다.'
 el('redraw').hidden=false

 showList(feed.articles)
}
el('previous').onclick=()=>{
 const next=previousFeed
 previousFeed=latestFeed
 displayEdition(next)
 const old=el('previous').textContent==='이전 목록'
 el('previous').textContent=old?'새 목록':'이전 목록'
 if(old) el('pickInfo').textContent='이전 목록 미리보기 · 새로고침하면 새 목록이 표시됩니다.'
}
el('redraw').onclick=async()=>{
 el('redraw').setAttribute('aria-busy','true')
 el('previous').disabled=true
 const button=el('redraw')
 button.disabled=true
 el('pickInfo').textContent='동아일보에서 최신 기사를 가져오고 있습니다…'
 try{
  const ids=[...feedList.querySelectorAll('[data-article]')].map(row=>row.dataset.article)
  const query=ids.length?'?exclude='+ids.join(','):''
  const response=await fetch('/api/articles/draw'+query,{method:'POST',signal:AbortSignal.timeout(16000),cache:'no-store',headers:{'X-Writing-Helper':'draw'}})
  if(response.status===409){
   el('pickInfo').textContent='현재 목록 외에 추천할 기사가 없습니다. 잠시 후 다시 시도해 주세요.'
   return
  }
  if(!response.ok) throw new Error('draw')
  const feed=await response.json()
  previousFeed=latestFeed
  el('previous').hidden=!previousFeed?.articles.length
  el('previous').textContent='이전 목록'
  displayEdition(feed)
  if(feed.articles.length) el('pickInfo').textContent+=' · '+new Date().toLocaleTimeString('ko-KR')+' 갱신'
 }catch{
  el('pickInfo').textContent='동아일보에서 최신 목록을 가져오지 못했습니다. 다시 시도해 주세요.'
 }finally{button.disabled=false; button.removeAttribute('aria-busy'); el('previous').disabled=false}
}
el('lookup').onsubmit=async event=>{
 event.preventDefault()
 const raw=el('articleId').value.trim()
 const link=raw.match(/^https:\/\/www\.donga\.com\/en\/article\/all\/\d{8}\/(\d+)\/1\/?(?:[?#].*)?$/i)
 const id=link?.[1]??raw
 const message=el('lookupStatus')
 if(!/^[1-9][0-9]{0,11}$/.test(id)){
  message.textContent='숫자 ID 또는 동아일보 영문 기사 링크를 입력하세요.'
  el('articleId').setAttribute('aria-invalid','true')
  el('articleId').focus()
  return
 }
 const ticket=navigation
 el('openId').disabled=true
 el('openId').setAttribute('aria-busy','true')
 message.textContent='기사를 확인하고 있습니다…'
 try{
  const response=await fetch('/api/articles/'+id+'/info',{cache:'no-store',signal:AbortSignal.timeout(25000)})
  if(ticket!==navigation || el('articleId').value.trim()!==raw) return
  if(response.status===404){
   message.textContent='해당 ID의 영문 기사가 없습니다.'
   return
  }
  if(!response.ok) throw new Error('lookup')
  const article=await response.json()
  articlesById.set(id,article)
  message.textContent=''
  if(ticket===navigation && el('articleId').value.trim()===raw) location.hash='today/'+id
 }catch{
  message.textContent='기사를 가져올 수 없습니다. 잠시 후 다시 시도해 주세요.'
 }finally{el('openId').disabled=false;el('openId').removeAttribute('aria-busy')}
}
el('articleId').oninput=()=>{
 el('lookupStatus').textContent=''
 el('articleId').removeAttribute('aria-invalid')
}
el('lookupJump').onclick=()=>{
 el('articleId').focus()
 el('lookup').scrollIntoView({block:'center'})
}
const articlesById=new Map()
let records=[], navigation=0
function story(container,a,index,from,meta,action){
 articlesById.set(a.id,a)
 const link=document.createElement('a')
 link.href='#'+from+'/'+a.id
 link.dataset.article=a.id
 const number=document.createElement('span'),body=document.createElement('div')
 const title=document.createElement('b'),label=document.createElement('small'),open=document.createElement('span')
 number.className='storyNumber'
 number.textContent=String(index+1).padStart(2,'0')
 title.lang='en'
 title.textContent=a.title
 label.textContent=meta+'  ·  ID '+a.id
 open.className='openStory'
 open.textContent=action+' →'
 if(from==='today') decorate(label,open,a.id)
 body.append(label,title)
 link.append(number,body,open)
 container.append(link)
}

function decorate(label,action,id){
 const record=records.find(item=>item.article.id===id)
 if(!record) return
 const tag=document.createElement('span')
 tag.className=record.reviews?'tag reviewed':'tag'
 tag.textContent=record.reviews?'첨삭 '+record.reviews+'건':'학습 중'
 label.prepend(tag)
 action.textContent='이어서 →'
}
function resume(){
 const item=records[0]
 if(!item) return
 el('resumeLabel').textContent='최근 학습한 기사'
 el('resumeTitle').lang='en'
 el('resumeTitle').textContent=item.article.title
 el('resumeText').textContent=formatDate(item.updated)+(item.reviews?' · 첨삭 '+item.reviews+'건':' 저장')
 el('resume').href='#history/'+item.article.id
 el('resume').textContent='이어서 공부하기 →'
}
async function refreshHome(){
 if(local) return
 const ticket=navigation
 try{
  await studies.flushAll()
  const entries=await getJson('/api/study')
  if(ticket!==navigation) return
  records=entries
  resume()
  for(const row of feedList.querySelectorAll('a[data-article]')){
   const label=row.querySelector('small')
   label.querySelector('.tag')?.remove()
   decorate(label,row.querySelector('.openStory'),row.dataset.article)
  }
 }catch{el('resumeText').textContent='최근 기록은 학습 기록 메뉴에서 다시 확인하세요.'}
}
function showList(articles){
 feedList.replaceChildren()
 el('total').textContent=articles.length+'편'
 articles.forEach((a,i)=>{
  const date=a.date.replace(/(....)(..)(..)/,'$1.$2.$3')
  story(feedList,a,i,'today',date,'읽고 쓰기')
 })
}
input.oninput=()=>{reviewMessages.delete(key);count();save();updateReview()}
el('save').onclick=async()=>{await save(true); if(current) void refreshRecords(current.id)}
const reader=el('reader')
const marks=createArticleMarks(reader,el('marking'),(markKey,value)=>{
 if(local) return false
 if(current && !current.conflict){
  current.marks[markKey]=value
  studies.change(current,true)
 }
 return true
})
const local=location.protocol==='file:'
connection()
el('retrySave').onclick=()=>el('save').click()
document.addEventListener('keydown',event=>{
 if((event.ctrlKey||event.metaKey) && event.code==='KeyS' && !el('editor').hidden &&
    !document.querySelector('dialog[open]') && !el('save').disabled){
  event.preventDefault()
  if(!event.repeat) el('save').click()
 }
})
function focusDraft(){
 readingMode(false)
 input.focus({preventScroll:true})
 el('writing').scrollIntoView({block:'start'})
}
function readingMode(on){
 el('editor').classList.toggle('focused',on)
 el('focusReader').textContent=on?'집중 읽기 종료':'집중 읽기'
 el('focusReader').setAttribute('aria-pressed',String(on))
}
el('focusReader').onclick=()=>{
 const ratio=scrollRatio()
 const on=!el('editor').classList.contains('focused')
 readingMode(on)
 restorePosition(ratio)
 if(on) el('reading').scrollIntoView({block:'start'})
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && !document.querySelector('dialog[open]') && !reader.dataset.pen && el('editor').classList.contains('focused')){
  readingMode(false)
  el('focusReader').focus({preventScroll:true})
 }
},true)
el('toDraft').onclick=focusDraft
el('toReader').onclick=()=>{
 if(reader.hidden) expand(true)
 reader.focus({preventScroll:true})
 el('marking').scrollIntoView({block:'start'})
}
const copyTimers=new Map()
async function copyText(button,text){
 const caption=button.dataset.caption??button.textContent
 button.dataset.caption=caption
 clearTimeout(copyTimers.get(button))
 try{
  await navigator.clipboard.writeText(text)
  button.textContent='복사됨 ✓'
 }catch{
  button.textContent='선택 후 직접 복사하세요'
  if(button===el('copyDraft')) input.select()
  else window.getSelection().selectAllChildren(el('corrected'))
 }
 copyTimers.set(button,setTimeout(()=>{button.textContent=caption},2000))
}
el('copyDraft').onclick=()=>copyText(el('copyDraft'),input.value)
el('copyFeedback').onclick=()=>copyText(el('copyFeedback'),el('corrected').textContent)
el('revise').onclick=()=>{
 el('feedback').close()
 focusDraft()
}
function progress(){
 if(!activeArticle || reader.hidden || !reader.querySelector('p')) return
 const limit=reader.scrollHeight-reader.clientHeight
 const ratio=limit>0?Math.max(0,Math.min(1,reader.scrollTop/limit)):1
 el('readProgress').value=ratio*100
}
reader.addEventListener('scroll',progress,{passive:true})
new ResizeObserver(progress).observe(reader)
function scrollRatio(){
 return reader.scrollTop/Math.max(1,reader.scrollHeight-reader.clientHeight)
}
function restorePosition(ratio){
 reader.scrollTop=ratio*(reader.scrollHeight-reader.clientHeight)
 progress()
}
function rememberPosition(){
 if(!activeArticle || reader.hidden || !reader.querySelector('p')) return
 remember('scroll:'+activeArticle.id,String(scrollRatio()))
}
window.addEventListener('pagehide',rememberPosition)

let request

async function getJson(url, signal){
 const response=await fetch(url,{signal:signal??AbortSignal.timeout(18000), cache:'no-store'})
 if(!response.ok) throw new Error(String(response.status))
 return response.json()
}

function expand(open){
 if(!open) rememberPosition()
 reader.hidden=!open
 el('readProgress').hidden=!open
 marks.visible(open)
 el('toggle').setAttribute('aria-expanded',String(open))
 el('toggle').textContent=open?'본문 접기 ↑':'본문 펼치기 ↓'
 el('size').hidden=!open
 el('focusReader').hidden=!open
 if(!open) readingMode(false)
}

el('toggle').onclick=()=>{
 expand(reader.hidden)
 if(!reader.hidden && activeArticle) restorePosition(Number(prefer('scroll:'+activeArticle.id,'0')))
}
function setSize(big){
 const ratio=scrollRatio()
 reader.classList.toggle('large',big)
 el('size').setAttribute('aria-pressed',String(big))
 el('size').textContent=big?'기본 크기':'글자 크게'
 if(!reader.hidden) restorePosition(ratio)
}
setSize(prefer('size')==='large')
el('size').onclick=()=>{
 const big=!reader.classList.contains('large')
 setSize(big)
 remember('size',big?'large':'normal')
}
function retry(container,message,action){
 const button=document.createElement('button')
 button.textContent='다시 시도'
 button.onclick=action
 container.replaceChildren(message+' ',button)
}

async function loadReader(article){
 request?.abort()
 marks.reset()
 request=new AbortController()
 const {signal}=request
 expand(true)
 reader.textContent='본문을 불러오는 중입니다…'
 el('length').textContent=''
 try{
  const lines=local ? window.readerData?.[article.id] : await getJson('/api/articles/'+article.id,signal)
  if(signal.aborted) return
  if(!lines?.length) throw new Error('Empty')
  reader.replaceChildren(...lines.map(line=>{
   const p=document.createElement('p')
   p.textContent=line
   return p
  }))
  reader.scrollTop=0
  marks.load(article.id,lines,current?.marks)
  if(current?.conflict) marks.visible(false)
  const words=lines.join(' ').trim().split(/\s+/).length
  restorePosition(Number(prefer('scroll:'+article.id,'0')))
  el('length').textContent=words+'단어 · 약 '+Math.ceil(words/150)+'분'
 }catch(error){
  if(!signal.aborted) retry(reader,'본문을 불러오지 못했습니다. 위의 동아일보 링크에서 원문을 볼 수 있습니다.',()=>loadReader(article))
 }
}

async function start(){
 feedList.textContent='기사 목록을 불러오는 중입니다…'
 try{
  if(local){
   el('archive').hidden=true
   el('lookupJump').hidden=true
   el('resume').hidden=true
   el('lookup').hidden=true
   el('storageInfo').textContent='파일 시안 · 브라우저에만 저장'
   el('edition').textContent='저장된 기사 · 오프라인 읽기'
   el('pickInfo').textContent='기사 한 편을 골라 읽고, 내 말로 요약해 보세요.'
   showList(articles)
  }else{
   const feed=await getJson('/api/articles')
   displayEdition(feed)
   // Only import legacy browser copies. The editor fetches other work on demand.
   try{
    const legacy=Object.keys(localStorage)
    for(const {id} of feed.articles){
     if(legacy.some(k=>k==='inmywords:'+id || k.startsWith('inmywords:marks:'+id+':') || k==='inmywords:pending:'+id))
      studies.open(id).catch(()=>{})
    }
   }catch{}
  }
 }catch(error){
  retry(feedList,'기사 목록을 불러오지 못했습니다.',start)
 }
}

const example={
 original:'The city plan to opening a new library next year. It will offer free classes for local students.',
 revised:'The city plans to open a new library next year. It will offer free classes for local students.',
 strength:'첫 문장에서 사업과 일정을 소개하고, 다음 문장에서 학생들이 받을 혜택을 구체적으로 설명했어요.',
 edits:[
  {before:'The city plan',after:'The city plans',reason:'주어인 The city가 단수이므로 현재형 동사에 -s를 붙여요.'},
  {before:'to opening',after:'to open',reason:'‘~할 계획이다’라는 뜻의 plan to 다음에는 동사원형을 써요.'}
 ],
 hint:'두 문장을 한 문장으로 연결해 보세요. 도서관을 설명할 때 which will offer를 쓸 수 있어요.'
}
const results=new Map()
const statusLine=el('status')
const reviewButton=el('review')
let pending=null, freeMode=false, configured=false
const reviewMessages=new Map()
let reviewTimer
function setReviewMessage(articleKey,text){
 reviewMessages.set(articleKey,text)
 if(key===articleKey) updateReview()
}

function showPassage(target,text,edits,side){
 // Use only unambiguous excerpts. Model text must never become markup.
 const ranges=[]
 for(const edit of edits){
  const phrase=edit[side]
  if(!phrase) continue
  const start=text.indexOf(phrase)
  if(start<0 || text.indexOf(phrase,start+1)!==-1) continue
  ranges.push({start,end:start+phrase.length})
 }
 target.replaceChildren()
 let offset=0
 for(const {start,end} of ranges.sort((a,b)=>a.start-b.start)){
  if(start<offset) continue
  const highlight=document.createElement('mark')
  highlight.textContent=text.slice(start,end)
  target.append(text.slice(offset,start),highlight)
  offset=end
 }
 target.append(text.slice(offset))
}
function displayFeedback(data,sample=false){
 el('feedbackTitle').textContent=sample?'AI 첨삭 예시':'나의 AI 첨삭'
 el('context').textContent=sample?'가상의 요약문입니다. 내 초안은 그대로 유지됩니다.':'제출한 요약문의 영어 표현을 검토했습니다. 기사와의 사실 대조는 포함되지 않습니다.'
 for(const name of ['strength','hint']) el(name).textContent=data[name]
 el('strength').previousElementSibling.hidden=el('strength').hidden=!data.strength
 showPassage(el('original'),data.original,data.edits,'before')
 showPassage(el('corrected'),data.revised,data.edits,'after')
 if(!sample && data.original!==input.value) el('context').textContent='이전 초안의 첨삭입니다. 현재 작성 중인 요약은 그대로 유지됩니다.'
 el('changes').replaceChildren()
 if(!data.edits.length) el('changes').textContent='별도로 표시할 수정 사항이 없습니다.'
 for(const edit of data.edits){
  const before=document.createElement('del'),after=document.createElement('ins'),why=document.createElement('p')
  before.textContent=edit.before
  after.textContent=edit.after
  why.textContent=edit.reason
  el('changes').append(before,' → ',after,why)
 }
 el('revise').hidden=sample || !key || input.readOnly
 el('feedback').showModal()
 el('feedback').scrollTop=0
}
document.querySelectorAll('.sample').forEach(button=>button.onclick=()=>displayFeedback(example,true))

el('feedback').onclose=()=>{if(location.hash==='#example') history.replaceState(null,'',location.pathname+location.search)}
function updateReview(){
 const busy=!!pending
 const waiting=busy && pending.key===key
 reviewButton.disabled=!configured || busy || !current || current.conflict || !input.value.trim() || input.value.length>3000
 reviewButton.setAttribute('aria-busy',String(waiting))
 reviewButton.textContent=waiting?'첨삭 중…':freeMode?'무료 AI 첨삭 받기':'AI 첨삭 받기'
 el('elapsed').hidden=!waiting
 if(waiting){
  el('elapsed').textContent=Math.floor((Date.now()-pending.time)/1000)+'초 경과'
  statusLine.textContent=(pending.original!==input.value?'제출한 버전을 첨삭하고 있어요. 지금 수정한 글은 유지됩니다.':'다른 기사를 읽어도 결과는 첨삭 기록에 저장됩니다.')
 }else if(busy) statusLine.textContent='다른 기사의 첨삭을 마치면 요청할 수 있어요.'
 else statusLine.textContent=reviewMessages.get(key)??''
 el('reopen').hidden=!results.has(key)
}
el('reopen').onclick=()=>displayFeedback(results.get(key))

el('retryConfig').onclick=configure
async function configure(){
 el('retryConfig').hidden=true
 if(local){
  el('privacy').innerHTML='실제 첨삭은 <a href="http://127.0.0.1:8097/">로컬 앱</a>에서 사용할 수 있습니다. 파일에서 쓴 글은 직접 복사해 주세요.'
  reviewButton.hidden=true
  return
 }
 try{
  const config=await getJson('/api/review')
  if(config.provider==='local'){
   freeMode=true
   el('privacy').textContent=config.configured
    ? '무료 · Qwen3 4B가 이 PC에서 첨삭합니다. 작성한 글은 외부로 보내지 않습니다.'
    : '무료 모델 설치가 필요합니다. 프로젝트에서 setup-local-ai.ps1을 실행한 후 새로고침해 주세요.'
   reviewButton.textContent='무료 AI 첨삭 받기'
   configured=config.configured
   el('retryConfig').hidden=!configured
  }else if(config.provider==='openai'){
   el('privacy').textContent='영어 요약문을 OpenAI로 전송합니다. API 사용료가 발생할 수 있습니다.'
   el('credentials').hidden=config.configured
   configured=true
  }
  updateReview()
 }catch{ el('privacy').textContent='첨삭 설정을 확인하지 못했습니다.';el('retryConfig').hidden=false }
}

reviewButton.onclick=async()=>{
 const original=input.value, articleKey=key
 if(!original.trim()||original.length>3000){
  statusLine.textContent='영어 요약을 1~3,000자 이내로 입력해 주세요.'
  input.focus()
  return
 }
 if(!current || current.conflict) return
 const articleId=current.id
 const headers={'Content-Type':'application/json','X-Writing-Helper':'review','X-Article-Id':articleId}
 if(!el('credentials').hidden){
  const token=el('token').value.trim()
  if(!/^[!-~]{1,512}$/.test(token)){
   statusLine.textContent='OpenAI API 키를 입력해 주세요.'
   el('token').focus()
   return
  }
  headers['X-OpenAI-Key']=token
  el('token').value=''
 }
 pending={key:articleKey,time:Date.now(),original}
 reviewMessages.delete(articleKey)
 reviewTimer=setInterval(()=>{
  if(pending?.key===key) el('elapsed').textContent=Math.floor((Date.now()-pending.time)/1000)+'초 경과'
 },1000)
 void studies.flush(current)
 updateReview()
 try{
  const response=await fetch('/api/review',{method:'POST',headers,body:JSON.stringify({text:original}),redirect:'error',signal:AbortSignal.timeout(freeMode?300000:70000)})
  const data=await response.json()
  if(!response.ok){
   setReviewMessage(articleKey,data.error||'첨삭을 요청하지 못했습니다.')
   return
  }
  const result={...data,original}
  results.set(articleKey,result)
  if(key===articleKey) void refreshRecords(articleId)
  setReviewMessage(articleKey,'첨삭이 완료되었습니다. 제출한 초안을 기준으로 확인하세요.')
  if(key!==articleKey){
   const alert=el('reviewNotice')
   const link=document.createElement('a')
   link.href='#history/'+articleId
   link.textContent='첨삭 확인하기 →'
   alert.dataset.id=articleId
   alert.replaceChildren('다른 기사에서 요청한 첨삭이 끝났어요. ',link)
   alert.hidden=false
   if(!key && el('historyPage').hidden) void refreshHome()
   else if(!key){
    const ticket=navigation
    getJson('/api/study').then(entries=>{
     if(ticket===navigation){records=entries;showHistory()}
    }).catch(()=>{})
   }
  }
  if(key===articleKey && input.value===original && !document.querySelector('dialog[open]')) displayFeedback(result)
 }catch{
  setReviewMessage(articleKey,'연결이 끊겼습니다. 다시 요청하기 전에 첨삭 기록을 확인하세요.')
 }finally{
  clearInterval(reviewTimer)
  pending=null
  updateReview()
 }
}
function formatDate(time){
 return new Date(time).toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'})
}
function recordButton(parent,title,subtitle,action){
 const button=document.createElement('button')
 const description=document.createElement('small')
 description.textContent=subtitle
 button.append(title,description)
 button.onclick=action
 parent.append(button)
}
function offerRestore(draft){
 if(!current || current.conflict) return
 const original=current
 const options=el('restoreOptions')
 options.hidden=false
 el('cancelRestore').onclick=()=>{options.hidden=true}
 el('confirmRestore').onclick=async()=>{
  el('confirmRestore').disabled=true
  try{
   await studies.flush(original)
   if(original!==current || current.dirty || current.conflict || options.hidden) return
   input.value=draft
   input.dispatchEvent(new Event('input'))
   options.hidden=true
   focusDraft()
   await studies.flush(current)
   if(current===original) void refreshRecords(current.id)
  }finally{el('confirmRestore').disabled=false}
 }
 options.scrollIntoView({block:'nearest'})
 el('confirmRestore').focus({preventScroll:true})
}
let recordRequest=0
async function refreshRecords(id){
 const ticket=++recordRequest
 try{
  const [reviews,versions]=await Promise.all(['reviews','versions'].map(type=>getJson('/api/study/'+id+'/'+type)))
  if(current?.id!==id || ticket!==recordRequest) return
  el('recordError').textContent=''
  el('retryRecords').hidden=true
  const rows=el('reviewRows')
  rows.replaceChildren()
  el('reviews').hidden=!reviews.length
  el('reviews').querySelector('summary').textContent='첨삭 기록 '+reviews.length+'건'
  for(const item of reviews){
   const result={...item.feedback,original:item.original}
   recordButton(rows,formatDate(item.created),item.original.slice(0,100),()=>displayFeedback(result))
  }
  if(reviews.length){
   results.set(key,{...reviews[0].feedback,original:reviews[0].original})
   el('reopen').hidden=false
  }
  const older=el('revisionRows')
  older.replaceChildren()
  el('revisions').hidden=!versions.length
  for(const item of versions){
   const details=document.createElement('details'), summary=document.createElement('summary'), text=document.createElement('p')
   summary.textContent='버전 '+(versions.length-older.childElementCount)+' · '+formatDate(item.created)+' · '+item.draft.slice(0,45)+(item.draft.length>45?'…':'')
   text.textContent=item.draft
   text.lang='en'
   const copy=document.createElement('button')
   copy.textContent='이 버전 복사'
   copy.onclick=()=>copyText(copy,item.draft)
   const restore=document.createElement('button')
   restore.textContent='이 버전으로 다시 쓰기'
   restore.onclick=()=>offerRestore(item.draft)
   details.append(summary,text,copy)
   if(!current.conflict) details.append(restore)
   older.append(details)
  }
 }catch{
  if(current?.id===id){
   el('recordError').textContent='이전 기록을 불러오지 못했습니다.'
   el('retryRecords').hidden=false
   el('retryRecords').onclick=()=>refreshRecords(id)
  }
 }
}
el('revisions').ontoggle=()=>{if(el('revisions').open && current) void refreshRecords(current.id)}
function showHistory(){
 const query=el('searchHistory').value.trim().toLowerCase()
 const order=el('order').value
 el('clearSearch').hidden=!(query || el('reviewedOnly').checked || order!=='new')
 const filtered=records.filter(({article,reviews})=>
  (article.title.toLowerCase().includes(query) || article.id.includes(query)) && (!el('reviewedOnly').checked || reviews>0))
 if(order==='old') filtered.reverse()
 if(order==='reviews') filtered.sort((a,b)=>b.reviews-a.reviews)
 const list=el('archiveList')
 list.replaceChildren()
 el('historyCount').textContent=filtered.length+'편'
 if(!records.length){
  list.textContent='아직 저장한 기록이 없어요. '
  const today=document.createElement('a')
  today.href='#today'
  today.textContent='오늘의 기사 선택하기 →'
  list.append(today)
 }else if(!filtered.length) list.textContent='조건에 맞는 기록이 없습니다.'
 filtered.forEach(({article,updated,reviews},i)=>{
  story(list,article,i,'history',formatDate(updated)+' 저장  ·  첨삭 '+reviews+'건','기록 열기')
 })
}
el('searchHistory').oninput=el('reviewedOnly').onchange=el('order').onchange=showHistory
el('clearSearch').onclick=()=>{
 el('searchHistory').value=''
 el('reviewedOnly').checked=false
 el('order').value='new'
 showHistory()
 el('searchHistory').focus()
}

let previousList
history.scrollRestoration='manual'
function returnToList(name){
 const last=positions.get(name)
 previousList=name
 if(last){
  const row=el(name).querySelector('[data-article="'+last.id+'"]')
  row?.focus({preventScroll:true})
  window.scrollTo(0,last.top)
 }
}
async function route(){
 rememberPosition()
 activeArticle=null
 if(previousList){
  const focused=document.activeElement?.closest('a[data-article]')
  positions.set(previousList,{id:focused?.dataset.article,top:window.scrollY})
  previousList=null
 }
 el('lookupStatus').textContent=''
 const ticket=++navigation
 readingMode(false)
 const match=location.hash.match(/^#(today|history)(?:\/(\d+))?$/)
 const archive=match?.[1]==='history' && !local
 const id=match?.[2]
 if(current) void studies.flush(current)
 current=null
 key=null
 request?.abort()
 marks.reset()
 if(el('feedback').open) el('feedback').close()
 el('today').hidden=archive || !!id
 el('historyPage').hidden=!archive || !!id
 el('editor').hidden=!id
 document.querySelector('article').hidden=true
 el('todayTab').setAttribute('aria-current',archive?'false':'page')
 el('archive').setAttribute('aria-current',archive?'page':'false')
 el('token').value=''
 const label=archive?'학습 기록':'오늘의 기사'
 document.title=label+' · In My Words'
 el('backToList').href=archive?'#history':'#today'
 el('backToList').textContent='← '+label
 window.scrollTo(0,0)
 if(location.hash==='#example') displayFeedback(example,true)
 if(!id && !archive){
  returnToList('today')
  return refreshHome()
 }
 const status=el(id?'editorStatus':'archiveList')
 status.textContent='불러오는 중…'
 try{
  if(!id){
   await studies.flushAll()
   const entries=await getJson('/api/study')
   if(ticket!==navigation) return
   records=entries
   for(const entry of entries) articlesById.set(entry.article.id,entry.article)
  }
  if(!id){showHistory();returnToList('historyPage');return}
  if(!articlesById.has(id) && !local){
   const info=await getJson('/api/articles/'+id+'/info')
   if(ticket!==navigation) return
   articlesById.set(id,info)
  }
  const article=articlesById.get(id)
  if(!article){
   status.textContent='해당 기사를 찾을 수 없습니다. 목록에서 다른 기사를 선택해 주세요.'
   return
  }
  status.textContent=''
  await select(article)
  if(ticket===navigation && document.activeElement===document.body) el('headline').focus({preventScroll:true})
 }catch{
  if(ticket===navigation) retry(status,'기록을 불러오지 못했습니다.',route)
 }
}
configure()
window.addEventListener('hashchange',route)
const boot=start()
if(!local && /^#(history|today\/)/.test(location.hash)) route()
else boot.then(()=>{if(!navigation) route()})
