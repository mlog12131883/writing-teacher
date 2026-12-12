// Per-article queues serialize autosaves. A pending copy survives lost connections.
function createStudyStore(notify) {
  const sessions = new Map()
  const pendingKey = id => 'inmywords:pending:' + id
  const url = id => '/api/study/' + encodeURIComponent(id)

  async function open(id) {
    if (!sessions.has(id)) {
      const load = read(id).catch(error => { sessions.delete(id); throw error })
      sessions.set(id,load)
    }
    return sessions.get(id)
  }

  async function read(id) {
    const response = await fetch(url(id),{cache:'no-store'})
    if (!response.ok) throw new Error('study')
    const server = await response.json()
    const state = {id,...server,dirty:false,conflict:false}
    try {
      const pending = JSON.parse(localStorage.getItem(pendingKey(id)))
      if (pending) {
        if (server.revision === pending.revision) {
          Object.assign(state,pending)
          change(state)
        } else if (pending.draft===server.draft && JSON.stringify(pending.marks)===JSON.stringify(server.marks)) {
          localStorage.removeItem(pendingKey(id))
        } else {
          state.conflict=true
          state.pending=pending
        }
      } else if (!server.revision) {
        // Import only when the database has no existing study for this article.
        state.draft=localStorage.getItem('inmywords:'+id) || ''
        const prefix='inmywords:marks:'+id+':'
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith(prefix)) state.marks[key]=JSON.parse(localStorage.getItem(key))
        }
        if (state.draft || Object.keys(state.marks).length) change(state)
      }
    } catch { /* Database reads and writes work even without browser storage. */ }
    return state
  }

  function snapshot(state) {
    const {revision,draft,marks}=state
    return JSON.stringify({revision,draft,marks})
  }

  function backup(state) {
    try { localStorage.setItem(pendingKey(state.id),snapshot(state)) } catch {}
  }

  function change(state,immediate=false) {
    if (!state || state.conflict) return
    state.dirty=true
    backup(state)
    clearTimeout(state.timer)
    state.saveFailed=false
    notify(state,'저장 중…')
    if (immediate) return flush(state)
    state.timer=setTimeout(()=>flush(state),400)
  }

  async function flush(state) {
    clearTimeout(state.timer)
    if (state.inFlight) return state.inFlight
    if (state.conflict || !state.dirty) return
    state.inFlight=write(state)
    try { await state.inFlight } finally { state.inFlight=null }
  }

  async function write(state) {
    try {
      while(state.dirty) {
        state.dirty=false
        const body=snapshot(state)
        const response=await fetch(url(state.id),{
          method:'PUT',headers:{'Content-Type':'application/json','X-Writing-Helper':'save'},
          body,keepalive: new Blob([body]).size<50000,signal:AbortSignal.timeout(15000)
        })
        if (response.status===409) {
          state.conflict=true
          state.pending=JSON.parse(snapshot(state))
          notify(state,'다른 탭에서 저장한 내용이 있습니다. 이 탭의 사본을 내려받고 새로고침하세요.')
          return
        }
        if (!response.ok) throw new Error('save')
        state.revision=(await response.json()).revision
        if (state.dirty) backup(state)
      }
      try { localStorage.removeItem(pendingKey(state.id)) } catch {}
      state.saveFailed=false
      notify(state,'저장됨 · '+new Date().toLocaleTimeString('ko-KR'),true)
    } catch {
      state.dirty=true
      state.saveFailed=true
      notify(state,'서버에 저장하지 못했습니다.')
    }
  }
  function flushAll() {
    return Promise.all([...sessions.values()].map(async session=>flush(await session)))
  }
  window.addEventListener('pagehide',flushAll)
  window.addEventListener('online',flushAll)
  return {open,change,flush,flushAll}
}
