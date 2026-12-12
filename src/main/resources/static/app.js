document.body.insertAdjacentHTML("beforeend",`<main>
<header><strong>In My Words</strong><small><span id="edition">오늘의 영문 뉴스</span></small></header>
<section><div><h2>오늘의 기사 <span id="total"></span></h2><p class="muted">한 편을 골라 내 말로 정리해 보세요.</p><nav aria-label="기사 선택"></nav></div>
<article hidden><div class="bar"><small id="source"></small><a id="link" target="_blank" rel="noopener noreferrer">동아일보에서 보기 ↗</a></div>
<h1 id="headline"></h1>
<div class="bar tools">
<button id="toggle" aria-controls="reader" aria-expanded="true">본문 접기 ↑</button>
<small id="length"></small>
<button id="size" aria-pressed="false">글자 크게</button>
</div>
<div id="reader" tabindex="0" aria-label="기사 본문" lang="en"></div>
<div id="writing">
<label for="draft"><b>나의 영어 요약</b></label>
<p class="muted">원문을 잠시 덮고, 무슨 일이 있었는지와 그 일이 왜 중요한지 떠올려 보세요.</p>
<textarea id="draft" lang="en" placeholder="What happened? Why does it matter?"></textarea>
<div class="bar"><small id="count"></small><button class="primary" id="save">초안 저장</button></div>
<small id="notice" role="status"></small>
</div><details><summary>AI 첨삭 예시 보기</summary>
<p class="muted">아래는 가상 문장의 첨삭 예시입니다. 입력한 글은 전송되지 않습니다.</p>
<aside lang="en">The city <del>plan</del> <ins>plans</ins> to <del>opening</del> <ins>open</ins> a new library next year.</aside>
<p><b>주어와 동사의 수</b>　The city는 단수 주어라서 현재형 동사에 -s를 붙여요.</p>
<p><b>동사 형태</b>　‘~할 계획이다’는 plan to 뒤에 동사원형을 써요.</p>
<b>다시 쓰기 힌트</b>　도서관이 생기면 주민에게 어떤 변화가 있을까요? 기사에서 근거를 찾아 한 문장 덧붙여 보세요.
</details></article></section>
<footer><small>기사 출처　<a href="https://www.donga.com/en">The Dong-A Ilbo</a></small><small>초안은 이 브라우저에만 저장됩니다.</small></footer>
</main>`)
const el=id=>document.getElementById(id), input=el('draft'), nav=document.querySelector('nav'), drafts=new Map()
let key
function count(){el('count').textContent=(input.value.match(/[a-z]+(?:['’-][a-z]+)*/gi)||[]).length+' words　·　권장 60–100단어'}
function save(){
 drafts.set(key,input.value)
 try{localStorage.setItem(key,input.value);el('notice').textContent='이 브라우저에 저장했습니다.'}
 catch{el('notice').textContent='저장소를 사용할 수 없어 현재 탭에서만 유지됩니다.'}
}
function select(a,button){
 document.querySelector("article").hidden=false
 loadReader(a)
 key='inmywords:'+a.id
 for(const item of nav.children)item.setAttribute('aria-current',item===button)
 el('link').href=a.url
 el('headline').textContent=a.title
 el('source').textContent='The Dong-A Ilbo　·　'+a.date.replace(/(....)(..)(..)/,'$1.$2.$3')
 input.value=drafts.get(key)??''
 try{if(!drafts.has(key)) input.value=localStorage.getItem(key)??''}catch{}
 document.querySelector('details').open=false
 el('notice').textContent=''
 count()
}
function showList(articles) {
nav.replaceChildren()
el('total').textContent=articles.length+'편'
articles.forEach((a,i)=>{
 const button=document.createElement('button')
 const label=document.createElement('small'),title=document.createElement('b')
 label.textContent='0'+(i+1)+'　/　'+a.date.slice(4,6)+'.'+a.date.slice(6)
 title.textContent=a.title
 button.append(label,title)
 button.onclick=()=>select(a,button)
 nav.append(button)
})
input.oninput=()=>{count();save()}
el('save').onclick=save
nav.firstElementChild.click()
}

const reader=el('reader')
const local=location.protocol==='file:'
let request

async function getJson(url, signal){
 const response=await fetch(url,{signal, cache:'no-store'})
 if(!response.ok) throw new Error(String(response.status))
 return response.json()
}

function expand(open){
 reader.hidden=!open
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
   el('edition').textContent='저장된 기사 · 오프라인 읽기'
   showList(articles)
  }else{
   const feed=await getJson('/api/articles')
   el('edition').textContent=feed.day+'  /  영문 뉴스'
   showList(feed.articles)
  }
 }catch(error){
  retry(nav,'기사 목록을 불러오지 못했습니다.',start)
 }
}
start()
