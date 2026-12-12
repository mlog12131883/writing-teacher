document.body.insertAdjacentHTML("beforeend",`<main>
<header><strong>In My Words</strong><small id="edition">오늘의 영문 뉴스</small><button id="archive" class="archiveButton">학습 기록</button><button class="sample">AI 첨삭 예시 보기</button></header>
<section><div><h2>오늘의 기사 <span id="total"></span></h2><p class="muted">한 편을 골라 내 말로 정리해 보세요.</p><nav aria-label="기사 선택"></nav></div>
<article hidden><div class="bar"><small id="source"></small><a id="link" target="_blank" rel="noopener noreferrer">동아일보에서 보기 ↗</a></div>
<h1 id="headline"></h1>
<div class="bar tools">
<button id="toggle" aria-controls="reader" aria-expanded="true">본문 접기 ↑</button>
<small id="length"></small>
<button id="size" aria-pressed="false">글자 크게</button>
</div>
<div id="marking" hidden>
<div class="pens" role="group" aria-label="본문 표시 도구">
<button data-pen="yellow" aria-pressed="false">형광펜</button>
<button data-pen="red" aria-pressed="false">빨간 밑줄</button>
<button data-pen="ink" aria-pressed="false"><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 12 Q5 14 6 17 Q10 9 18 3" stroke="currentColor" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>자유펜</button>
<button data-pen="erase" aria-pressed="false">지우개</button>
<button id="undoMark" title="실행 취소 (Ctrl+Z)" aria-keyshortcuts="Control+Z" disabled>↶ 실행 취소</button>
<button id="redoMark" title="다시 실행 (Ctrl+Shift+Z)" aria-keyshortcuts="Control+Shift+Z" disabled>↷ 다시 실행</button>
</div>
<small id="markHint" role="status"></small>
</div>
<div id="reader" tabindex="0" aria-label="기사 본문" lang="en"></div>
<div id="writing">
<label for="draft"><b>나의 영어 요약</b></label>
<p class="muted">원문을 잠시 덮고, 무슨 일이 있었는지와 그 일이 왜 중요한지 떠올려 보세요.</p>
<textarea id="draft" lang="en" placeholder="What happened? Why does it matter?"></textarea>
<div class="bar"><small id="count"></small><button class="primary" id="save">초안 저장</button></div>
<small id="notice" role="status"></small>
<button id="recovery" hidden>저장되지 않은 사본 다운로드</button>
<details id="revisions" hidden><summary>이전 요약 보기</summary><div id="revisionRows"></div></details>
<details id="reviews" hidden><summary>첨삭 기록</summary><div id="reviewRows"></div></details>
<div class="reviewBox">
<div class="bar"><b>AI 첨삭</b><button class="sample">예시 보기</button></div>
<p class="muted" id="privacy">첨삭 설정을 확인하고 있습니다…</p>
<div id="credentials" hidden>
<label for="token">OpenAI API 키</label> · <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">키 발급 ↗</a>
<input id="token" type="password" autocomplete="off" placeholder="sk-…" spellcheck="false">
<small>키는 저장하지 않으며 요청 후 입력란에서 지웁니다.</small>
</div>
<div class="bar"><button class="primary" id="review" disabled>AI 첨삭 받기</button><button id="reopen" hidden>결과 다시 보기</button></div>
<p role="status" id="status"></p>
</div>
</div></article></section>
<dialog id="feedback" aria-labelledby="feedbackTitle">
<div class="bar"><h2 id="feedbackTitle"></h2><form method="dialog"><button autofocus>닫기 ✕</button></form></div>
<small id="context"></small>
<h3>초안</h3><p id="original" lang="en"></p>
<h3>교정문</h3><aside id="corrected" lang="en"></aside>
<h3>잘한 점</h3><p id="strength"></p>
<h3>수정 이유</h3><div id="changes"></div>
<h3>다시 쓰기 힌트</h3><p id="hint"></p>
<form method="dialog"><button class="primary">돌아가기</button></form>
</dialog>
<dialog id="historyDialog" aria-labelledby="archiveTitle">
<div class="bar"><h2 id="archiveTitle">학습 기록</h2><form method="dialog"><button>닫기 ✕</button></form></div>
<div id="archiveList"></div>
</dialog><footer><small>기사 출처　<a href="https://www.donga.com/en">The Dong-A Ilbo</a></small><small><span id="storageInfo">요약 · 필기 · 첨삭 기록 자동 저장</span></small></footer>
</main>`)
const el=id=>document.getElementById(id), input=el('draft'), nav=document.querySelector('nav'), drafts=new Map()
let key, current
const studies=createStudyStore((state,message,saved)=>{
 if(current!==state) return
 el("notice").textContent=message
 if(state.conflict) lockConflict(state)
 else if(saved && state.draft.trim()) el('revisions').hidden=false
})
function lockConflict(state){
 input.readOnly=true
 el("save").disabled=true
 el("marking").inert=true
 marks.visible(false)
 el("notice").textContent="저장 충돌이 있습니다. 사본을 내려받고 새로고침하세요."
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
function count(){el('count').textContent=(input.value.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[]).length+' words　·　권장 60–100단어'}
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
async function select(a,button){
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
 for(const item of nav.children)item.setAttribute('aria-current',item===button)
 el('link').href=a.url
 el('headline').textContent=a.title
 el('source').textContent='The Dong-A Ilbo　·　'+a.date.replace(/(....)(..)(..)/,'$1.$2.$3')
 el('notice').textContent=''
 count()
 updateReview()
 if(!local){
  const selectedKey=key
  try{
   const state=await studies.open(a.id)
   if(key!==selectedKey) return
   current=state
   input.value=state.draft
   input.readOnly=state.conflict
   el('save').disabled=state.conflict
   if(state.conflict) lockConflict(state)
   loadReader(a)
   void refreshRecords(a.id)
   count()
  }catch{
   if(key===selectedKey) retry(reader,'학습 기록을 열 수 없습니다.',()=>select(a,button))
  }
  return
 }
 input.readOnly=el('save').disabled=false
 loadReader(a)
 input.value=drafts.get(key)??''
 try{if(!drafts.has(key)) input.value=localStorage.getItem(key)??''}catch{}
 updateReview()
 el('notice').textContent=''
 count()
}
function showList(articles) {
nav.replaceChildren()
el('total').textContent=articles.length+'편'
articles.forEach((a,i)=>{
 const button=document.createElement('button')
 const label=document.createElement('small'),title=document.createElement('b')
 button.dataset.article=a.id
 label.textContent='0'+(i+1)+'　/　'+a.date.slice(4,6)+'.'+a.date.slice(6)
 title.textContent=a.title
 button.append(label,title)
 button.onclick=()=>select(a,button)
 nav.append(button)
})
input.oninput=()=>{count();save();updateReview()}
el('save').onclick=async()=>{await save(true); if(current) void refreshRecords(current.id)}
nav.firstElementChild.click()
}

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
let request

async function getJson(url, signal){
 const response=await fetch(url,{signal, cache:'no-store'})
 if(!response.ok) throw new Error(String(response.status))
 return response.json()
}

function expand(open){
 reader.hidden=!open
 marks.visible(open)
 el('toggle').setAttribute('aria-expanded',String(open))
 el('toggle').textContent=open?'본문 접기 ↑':'본문 펼치기 ↓'
 el('size').hidden=!open
}

el('toggle').onclick=()=>expand(reader.hidden)
el('size').onclick=()=>{
 const big=reader.classList.toggle('large')
 el('size').setAttribute('aria-pressed',String(big))
 el('size').textContent=big?'기본 크기':'글자 크게'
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
  el('length').textContent=words+' words · 약 '+Math.ceil(words/150)+'분'
 }catch(error){
  if(!signal.aborted) retry(reader,'본문을 불러오지 못했습니다. 위의 동아일보 링크에서 원문을 볼 수 있습니다.',()=>loadReader(article))
 }
}

async function start(){
 nav.textContent='기사 목록을 불러오는 중입니다…'
 try{
  if(local){
   el('archive').hidden=true
   el('storageInfo').textContent='파일 시안 · 브라우저에만 저장'
   el('edition').textContent='저장된 기사 · 오프라인 읽기'
   showList(articles)
  }else{
   const feed=await getJson('/api/articles')
   el('edition').textContent=feed.day+'  /  영문 뉴스'
   showList(feed.articles)
   for(const article of feed.articles) studies.open(article.id).catch(()=>{})
  }
 }catch(error){
  retry(nav,'기사 목록을 불러오지 못했습니다.',start)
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
let pending=false, freeMode=false

function displayFeedback(data,sample=false){
 el('feedbackTitle').textContent=sample?'AI 첨삭 예시':'나의 AI 첨삭'
 el('context').textContent=sample?'가상의 요약문입니다. 내 초안은 그대로 유지됩니다.':'제출한 요약문의 영어 표현을 검토했습니다. 기사와의 사실 대조는 포함되지 않습니다.'
 for(const name of ['original','strength','hint']) el(name).textContent=data[name]
 el('strength').previousElementSibling.hidden=el('strength').hidden=!data.strength
 el('corrected').textContent=data.revised
 el('changes').replaceChildren()
 if(!data.edits.length) el('changes').textContent='별도로 표시할 수정 사항이 없습니다.'
 for(const edit of data.edits){
  const before=document.createElement('del'),after=document.createElement('ins'),why=document.createElement('p')
  before.textContent=edit.before
  after.textContent=edit.after
  why.textContent=edit.reason
  el('changes').append(before,' → ',after,why)
 }
 el('feedback').showModal()
 el('feedback').scrollTop=0
}
document.querySelectorAll('.sample').forEach(button=>button.onclick=()=>displayFeedback(example,true))
if(location.hash==='#example') displayFeedback(example,true)
window.addEventListener('hashchange',()=>{if(location.hash==='#example') displayFeedback(example,true)})
el('feedback').onclose=()=>{if(location.hash==='#example') history.replaceState(null,'',location.pathname+location.search)}
function updateReview(){
 statusLine.textContent=pending?(freeMode?'이 PC에서 첨삭 중입니다. 첫 요청은 모델 준비로 조금 더 걸릴 수 있어요.':'첨삭을 진행하고 있습니다…'):''
 el('reopen').hidden=!results.has(key)
}
el('reopen').onclick=()=>displayFeedback(results.get(key))

async function configure(){
 if(local){
  el('privacy').innerHTML='실제 첨삭은 <a href="http://127.0.0.1:8080/">로컬 앱</a>에서 사용할 수 있습니다. 파일에서 쓴 글은 직접 복사해 주세요.'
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
   reviewButton.disabled=!config.configured
  }else if(config.provider==='openai'){
   el('privacy').textContent='영어 요약문을 OpenAI로 전송합니다. API 사용료가 발생할 수 있습니다.'
   el('credentials').hidden=config.configured
   reviewButton.disabled=false
  }
 }catch{ el('privacy').textContent='설정을 확인하지 못했습니다. 새로고침해 주세요.' }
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
 pending=reviewButton.disabled=true
 updateReview()
 try{
  const response=await fetch('/api/review',{method:'POST',headers,body:JSON.stringify({text:original}),redirect:'error',signal:AbortSignal.timeout(freeMode?300000:70000)})
  const data=await response.json()
  if(!response.ok){
   statusLine.textContent=data.error||'첨삭을 요청하지 못했습니다.'
   return
  }
  const result={...data,original}
  results.set(articleKey,result)
  if(key===articleKey) void refreshRecords(articleId)
  statusLine.textContent='첨삭이 완료되었습니다. 제출한 초안 기준으로 확인해 주세요.'
  if(key===articleKey && input.value===original && !document.querySelector('dialog[open]')) displayFeedback(result)
 }catch{
  statusLine.textContent='서버 연결을 확인한 후 다시 시도해 주세요.'
 }finally{
  pending=reviewButton.disabled=false
  el('reopen').hidden=!results.has(key)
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
async function refreshRecords(id){
 try{
  const [reviews,versions]=await Promise.all(['reviews','versions'].map(type=>getJson('/api/study/'+id+'/'+type)))
  if(current?.id!==id) return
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
   summary.textContent=formatDate(item.created)+' · '+item.draft.slice(0,45)
   text.textContent=item.draft
   details.append(summary,text)
   older.append(details)
  }
 }catch{if(current?.id===id) statusLine.textContent='이전 기록을 불러오지 못했습니다.'}
}
el('revisions').ontoggle=()=>{if(el('revisions').open && current) void refreshRecords(current.id)}
el('archive').onclick=async()=>{
 const list=el('archiveList')
 list.textContent='불러오는 중…'
 el('historyDialog').showModal()
 try{
  await studies.flushAll()
  const entries=await getJson('/api/study')
  list.textContent=entries.length?'':'저장된 학습 기록이 없습니다.'
  for(const entry of entries){
   recordButton(list,entry.article.title,formatDate(entry.updated)+' · 첨삭 '+entry.reviews+'건',()=>{
    el('historyDialog').close()
    const button=[...nav.children].find(b=>b.dataset.article===entry.article.id)
    select(entry.article,button)
    document.querySelector('article').scrollIntoView()
   })
  }
 }catch{list.textContent='학습 기록을 불러오지 못했습니다.'}
}
configure()
start()
