// Positions count UTF-16 characters in the original paragraphs, never screen pixels.
// Each character can have yellow (1), red (2), or both (3).
function createArticleMarks(reader, panel) {
  const tools = panel.querySelectorAll('[data-pen]')
  const undo = panel.querySelector('#undoMark')
  const hint = panel.querySelector('#markHint')
  const styles = ['', 'yellow', 'red', 'yellow red']
  const memory = new Map()
  const history = []
  let lastScroll = -Infinity
  let pen, storageKey, lines, flags, gesture, toolbarSelection

  function activate(next) {
    pen = next
    if (pen) reader.dataset.pen = pen
    else delete reader.dataset.pen
    for (const tool of tools) tool.setAttribute('aria-pressed', String(tool.dataset.pen === pen))
    hint.textContent = pen
      ? '단어를 탭하거나 드래그하세요. 길게 선택한 뒤 도구를 눌러도 됩니다.'
      : '도구를 고르거나 본문을 먼저 선택한 뒤 도구를 누르세요.'
  }

  function reset() {
    storageKey = gesture = toolbarSelection = null
    history.length = 0
    undo.disabled = true
    panel.hidden = true
    activate(null)
  }

  function load(id, paragraphs) {
    lines = paragraphs
    // A changed article must not inherit offsets from an earlier version.
    const text = lines.join('\n')
    let hash = 2166136261
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
    storageKey = 'inmywords:marks:' + id + ':' + (hash >>> 0)
    flags = new Uint8Array(text.length)
    try {
      const runs = memory.get(storageKey) ?? JSON.parse(localStorage.getItem(storageKey) || '[]')
      for (const [start, end, value] of runs) {
        if ([start,end,value].every(Number.isInteger) && start >= 0 && end <= flags.length &&
            end > start && value > 0 && value < styles.length) flags.fill(value, start, end)
      }
    } catch { /* Reading still works when browser storage is disabled. */ }
    render()
    panel.hidden = reader.hidden
  }

  function render() {
    let offset = 0
    const runs = []
    const top = reader.scrollTop
    lines.forEach((text, index) => {
      const fragment = document.createDocumentFragment()
      for (let start = 0, end; start < text.length; start = end) {
        const value = flags[offset + start]
        end = start + 1
        while (end < text.length && flags[offset + end] === value) end++
        const piece = text.slice(start, end)
        if (value) {
          const span = document.createElement('span')
          span.className = styles[value]
          span.textContent = piece
          fragment.append(span)
          runs.push([offset + start, offset + end, value])
        } else fragment.append(piece)
      }
      const p = reader.children[index]
      p.dataset.offset = offset
      p.replaceChildren(fragment)
      offset += text.length + 1
    })
    reader.scrollTop = top
    undo.disabled = !history.length
    return runs
  }

  function save() {
    const runs = render()
    memory.set(storageKey, runs)
    try {
      if (runs.length) localStorage.setItem(storageKey, JSON.stringify(runs))
      else localStorage.removeItem(storageKey)
    } catch { hint.textContent = '저장 공간을 사용할 수 없어 이 탭에서만 표시가 유지됩니다.' }
  }

  function position(node, index) {
    if (node === reader) return Number(reader.children[index]?.dataset.offset ?? flags.length)
    const p = (node.parentElement === reader ? node : node.parentElement?.closest('p'))
    if (!p || p.parentElement !== reader) return null
    const range = document.createRange()
    range.selectNodeContents(p)
    range.setEnd(node, index)
    return Number(p.dataset.offset) + range.toString().length
  }

  function selected() {
    const selection = window.getSelection()
    if (!storageKey || !selection?.rangeCount || selection.isCollapsed) return null
    const range = selection.getRangeAt(0)
    if (!reader.contains(range.commonAncestorContainer) || !range.toString().trim()) return null
    const start = position(range.startContainer, range.startOffset)
    const end = position(range.endContainer, range.endOffset)
    return start !== null && end !== null && end > start ? [start, end] : null
  }

  function wordAt(x, y) {
    const caret = document.caretPositionFromPoint?.(x,y) ?? document.caretRangeFromPoint?.(x,y)
    const node = caret?.offsetNode ?? caret?.startContainer
    if (!node || node.nodeType !== Node.TEXT_NODE || !reader.contains(node)) return null
    const p = node.parentElement.closest('p')
    const base = Number(p.dataset.offset)
    const offset = position(node, caret.offset ?? caret.startOffset) - base
    // Hit-test actual glyphs so tapping a paragraph margin never marks its last word.
    const rect = document.createRange()
    rect.selectNodeContents(node)
    if (![...rect.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) return null
    for (const match of p.textContent.matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)) {
      const end = match.index + match[0].length
      if (offset >= match.index && offset <= end) return [base + match.index, base + end]
    }
    return null
  }

  function apply(tool, [start,end]) {
    const previous = flags.slice(start,end)
    const bit = tool === 'yellow' ? 1 : 2
    for (let i=start; i<end; i++) flags[i] = tool === 'erase' ? 0 : flags[i] | bit
    window.getSelection()?.removeAllRanges()
    if (previous.every((value,i) => flags[start+i] === value)) return
    history.push({start,previous})
    if (history.length > 50) history.shift()
    save()
  }

  for (const tool of tools) {
    // Capture native selection before the button receives focus, including touch handles.
    tool.onpointerdown = () => { toolbarSelection = selected() }
    tool.onpointercancel = () => { toolbarSelection = null }
    tool.onclick = event => {
      const range = (event.detail && toolbarSelection) || selected()
      toolbarSelection = null
      const next = tool.dataset.pen
      if (range) apply(next, range)
      else activate(next === pen ? null : next)
    }
  }
  undo.onclick = () => {
    const last = history.pop()
    if (!last) return
    flags.set(last.previous,last.start)
    save()
  }

  // Never capture the pointer or cancel native scrolling, zooming or text selection.
  reader.addEventListener('scroll', () => { lastScroll = performance.now() }, {passive:true})
  reader.addEventListener('pointerdown', event => {
    gesture = null
    if (!pen || !event.isPrimary || event.button !== 0 || !storageKey) return
    // A tap stopping momentum scrolling is not a request to mark a word.
    if (event.pointerType !== 'mouse' && performance.now() - lastScroll < 150) return
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, time:event.timeStamp,
      top:reader.scrollTop, page:window.scrollY, hadSelection:!!selected()}
  }, {passive:true})
  reader.addEventListener('pointercancel', () => { gesture = null }, {passive:true})
  document.addEventListener('pointerup', event => {
    const start = gesture
    gesture = null
    if (!start || event.pointerId !== start.id || !pen || reader.hidden) return
    const touch = event.pointerType !== 'mouse'
    const moved = Math.hypot(event.clientX-start.x,event.clientY-start.y)
    if (touch && (moved > 8 || event.timeStamp-start.time > 400 || start.hadSelection)) return
    const range = selected()
    if (range && !touch) apply(pen,range)
    else if (!range && moved <= 8 && start.top === reader.scrollTop && start.page === window.scrollY) {
      const word = wordAt(event.clientX,event.clientY)
      if (word) apply(pen,word)
    }
  }, {passive:true})
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && pen && !document.querySelector('dialog[open]')) activate(null)
  })
  return {reset,load,visible(open) {
    panel.hidden = !open || !storageKey
    if (!open) {
      gesture = null
      activate(null)
    }
  }}
}
