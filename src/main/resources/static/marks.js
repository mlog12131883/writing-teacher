// Positions count UTF-16 characters in the original paragraphs, never screen pixels.
// Each character can have yellow (1), red (2), or both (3).
function createArticleMarks(reader, panel, onSave) {
  const tools = panel.querySelectorAll('[data-pen]')
  const undo = panel.querySelector('#undoMark')
  const redo = panel.querySelector('#redoMark')
  const hint = panel.querySelector('#markHint')
  const styles = ['', 'yellow', 'red', 'yellow red']
  const memory = new Map()
  const history = []
  const future = []
  let lastScroll = -Infinity
  let pen, storageKey, lines, flags, gesture, toolbarSelection, textRuns

  const ink = createFreePen(reader, position, (previousInk) => {
    remember({previousInk})
    save(false)
  })

  function remember(action) {
    future.length = 0
    history.push(action)
    if (history.length > 50) history.shift()
  }

  function activate(next) {
    ink.cancel()
    pen = next
    if (pen) reader.dataset.pen = pen
    else delete reader.dataset.pen
    for (const tool of tools) tool.setAttribute('aria-pressed', String(tool.dataset.pen === pen))
    if (pen === 'ink') {
      hint.textContent = matchMedia('(pointer:coarse)').matches ? '손가락은 스크롤에 사용합니다. 자유펜은 마우스나 전자펜으로 그리세요.' : '클릭하면 ✓ 표시, 마우스로 드래그하면 자유롭게 그릴 수 있어요.'
      return
    }
    if (pen === 'erase') {
      hint.textContent = '손그림은 선을 클릭하고, 밑줄과 형광펜은 지울 글자를 선택하세요.'
      return
    }
    hint.textContent = pen
      ? '단어를 탭하거나 드래그하세요. 길게 선택한 뒤 도구를 눌러도 됩니다.'
      : '도구를 고르거나 본문을 먼저 선택한 뒤 도구를 누르세요.'
  }

  function reset() {
    storageKey = gesture = toolbarSelection = null
    ink.reset()
    history.length = future.length = 0
    undo.disabled = redo.disabled = true
    panel.hidden = true
    activate(null)
  }

  function load(id, paragraphs, saved) {
    lines = paragraphs
    // A changed article must not inherit offsets from an earlier version.
    const text = lines.join('\n')
    let hash = 2166136261
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
    storageKey = 'inmywords:marks:' + id + ':' + (hash >>> 0)
    flags = new Uint8Array(text.length)
    let strokes = []
    try {
      const stored = saved ? saved[storageKey] ?? [] :
        memory.get(storageKey) ?? JSON.parse(localStorage.getItem(storageKey) || '[]')
      // Earlier releases stored only the text ranges.
      const runs = Array.isArray(stored) ? stored : stored.runs
      strokes = stored.strokes ?? []
      for (const [start, end, value] of runs) {
        if ([start,end,value].every(Number.isInteger) && start >= 0 && end <= flags.length &&
            end > start && value > 0 && value < styles.length) flags.fill(value, start, end)
      }
    } catch { /* Reading still works when browser storage is disabled. */ }
    textRuns = render()
    ink.load(strokes)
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
    return runs
  }

  function save(textChanged = true) {
    if (textChanged) textRuns = render()
    undo.disabled = !history.length
    redo.disabled = !future.length
    const state = {runs:textRuns, strokes:ink.strokes()}
    if (onSave && onSave(storageKey,state)) return
    memory.set(storageKey, state)
    try {
      if (textRuns.length || state.strokes.length) localStorage.setItem(storageKey, JSON.stringify(state))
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
    remember({start,previous})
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
      if (next === 'ink') {
        window.getSelection()?.removeAllRanges()
        activate(pen === next ? null : next)
      }
      else if (range) apply(next, range)
      else activate(next === pen ? null : next)
    }
  }
  function step(from, to) {
    const last = from.pop()
    if (!last) return
    gesture = null
    ink.cancel()
    if (last.previousInk) {
      to.push({previousInk:ink.strokes()})
      ink.restore(last.previousInk)
    } else {
      const {start,previous} = last
      to.push({start,previous:flags.slice(start,start+previous.length)})
      flags.set(previous,start)
    }
    save(!last.previousInk)
  }
  undo.onclick = () => step(history,future)
  redo.onclick = () => step(future,history)

  // Only the freehand mouse tool captures input. Touch panning always stays native.
  reader.addEventListener('scroll', () => { lastScroll = performance.now() }, {passive:true})
  reader.addEventListener('pointerdown', event => {
    gesture = null
    if (!pen || !event.isPrimary || event.button !== 0 || !storageKey) return
    if (pen === 'ink') return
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
    if (!range && pen === 'erase' && moved <= 8 && start.top === reader.scrollTop &&
        ink.erase(event.clientX,event.clientY)) return
    if (range && !touch) apply(pen,range)
    else if (!range && moved <= 8 && start.top === reader.scrollTop && start.page === window.scrollY) {
      const word = wordAt(event.clientX,event.clientY)
      if (word) apply(pen,word)
    }
  }, {passive:true})
  document.addEventListener('keydown', event => {
    if (panel.hidden || event.defaultPrevented || document.querySelector('dialog[open]')) return
    if (event.key === 'Escape' && pen) activate(null)
    if (!event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
        (event.code !== 'KeyZ' && event.key.toLowerCase() !== 'z')) return
    if (event.target.isContentEditable || event.target.closest('input,textarea,select')) return
    const button = event.shiftKey ? redo : undo
    if (button.disabled) return
    event.preventDefault()
    button.click()
  })
  return {reset,load,visible(open) {
    panel.hidden = !open || !storageKey
    if (!open) {
      gesture = null
      activate(null)
    }
  }}
}

// SVG shares the reader's scroll container. Each stroke follows a nearby character
// when text wraps, while its shape and distances are stored in font-relative units.
function createFreePen(reader, position, changed) {
  const svg = name => document.createElementNS('http://www.w3.org/2000/svg', name)
  const layer = svg('svg')
  layer.classList.add('ink-layer')
  layer.setAttribute('aria-hidden','true')
  let strokes = [], active, paragraphs = [], hitLines = []
  const resize = new ResizeObserver(redraw)
  const fontSize = () => parseFloat(getComputedStyle(reader).fontSize)
  const rounded = n => Math.round(n*1000)/1000
  const pathData = points => 'M' + points.map(([x,y]) => x+','+y).join(' L')

  function cancel() {
    if (!active) return
    const {id,path} = active
    active = null
    path.remove()
    if (reader.hasPointerCapture(id)) reader.releasePointerCapture(id)
  }

  function reset() {
    cancel()
    resize.disconnect()
    layer.remove()
    layer.replaceChildren()
    strokes = []
    hitLines = []
    paragraphs = []
  }

  function load(saved) {
    paragraphs = Array.from(reader.querySelectorAll('p'))
    reader.append(layer)
    resize.observe(reader)
    for (const p of paragraphs) resize.observe(p)
    restore(Array.isArray(saved) ? saved.filter(s =>
      s && Number.isInteger(s.anchor) && s.anchor >= 0 && Array.isArray(s.points) &&
      s.points.length >= 2 && s.points.every(pt => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite))
    ) : [])
  }

  function restore(value) {
    cancel()
    strokes = value
    redraw()
  }

  function origin(anchor, box) {
    const p = paragraphs.findLast(p => Number(p.dataset.offset) <= anchor)
    if (!p) return null
    let index = anchor - Number(p.dataset.offset)
    const nodes = document.createTreeWalker(p,NodeFilter.SHOW_TEXT)
    while (nodes.nextNode()) {
      const node = nodes.currentNode
      if (index < node.length) {
        const range = document.createRange()
        range.setStart(node,index)
        range.setEnd(node,index+1)
        const rect = range.getBoundingClientRect()
        return [rect.left-box.left,rect.top-box.top]
      }
      index -= node.length
    }
    return null
  }

  function nearest(x,y) {
    const caret = document.caretPositionFromPoint?.(x,y) ?? document.caretRangeFromPoint?.(x,y)
    const node = caret?.offsetNode ?? caret?.startContainer
    if (node?.nodeType === Node.TEXT_NODE && reader.contains(node)) {
      return position(node,Math.min(caret.offset ?? caret.startOffset,node.length-1))
    }
    // A check in the margin can fall in the gap between paragraphs.
    let best = Infinity, anchor = 0
    for (const p of paragraphs) {
      const rect = p.getBoundingClientRect()
      const distance = Math.max(rect.top-y, y-rect.bottom, 0)
      if (distance < best) {
        best = distance
        anchor = Number(p.dataset.offset) + (y > rect.bottom ? p.textContent.length-1 : 0)
      }
    }
    return anchor
  }

  function redraw() {
    if (!layer.isConnected || !reader.clientWidth || !paragraphs.length) return
    cancel()
    const box = layer.getBoundingClientRect()
    const size = fontSize()
    const last = paragraphs.at(-1)
    layer.setAttribute('height',Math.ceil(last.offsetTop + last.offsetHeight + size))
    hitLines = []
    const fragment = document.createDocumentFragment()
    for (const stroke of strokes) {
      const start = origin(stroke.anchor,box)
      if (!start) continue
      const points = stroke.points.map(([x,y]) => [start[0]+x*size,start[1]+y*size])
      const path = svg('path')
      path.setAttribute('d',pathData(points))
      fragment.append(path)
      hitLines.push({stroke,points})
    }
    layer.replaceChildren(fragment)
  }

  // Test distance to the line segments, not the bounding box of a drawing.
  function erase(clientX,clientY) {
    const box = layer.getBoundingClientRect()
    const x = clientX-box.left, y = clientY-box.top
    const hit = hitLines.findLast(({points}) => points.some(([bx,by],i) => {
      if (!i) return false
      const [ax,ay] = points[i-1]
      const dx = bx-ax, dy = by-ay
      const t = Math.max(0, Math.min(1, ((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1)))
      return Math.hypot(x-ax-t*dx,y-ay-t*dy) <= 6
    }))
    if (!hit) return false
    const previous = strokes
    restore(strokes.filter(s => s !== hit.stroke))
    changed(previous)
    return true
  }

  reader.addEventListener('pointerdown', event => {
    if (reader.dataset.pen !== 'ink' || event.pointerType === 'touch' ||
        !event.isPrimary || event.button !== 0 || !layer.isConnected) return
    const box = layer.getBoundingClientRect()
    const x = event.clientX-box.left, y = event.clientY-box.top
    if (x < 0 || x >= reader.clientWidth) return // scrollbar
    event.preventDefault()
    reader.focus({preventScroll:true})
    reader.setPointerCapture(event.pointerId)
    const path = svg('path')
    layer.append(path)
    active = {id:event.pointerId, path, points:[[x,y]], box}
  })

  function move(event) {
    if (!active || active.id !== event.pointerId) return
    const {points,box,path} = active
    const x = event.clientX-box.left, y = event.clientY-box.top
    const [lastX,lastY] = points.at(-1)
    if (Math.hypot(x-lastX,y-lastY) < 1.5) return
    points.push([x,y])
    path.setAttribute('d',pathData(points))
  }
  reader.addEventListener('pointermove',move)
  reader.addEventListener('pointerup',event => {
    if (!active || active.id !== event.pointerId) return
    move(event)
    let {points,box} = active
    const [x,y] = points[0]
    if (points.every(([a,b]) => Math.hypot(a-x,b-y)<4)) {
      points = [[x-8,y],[x-2,y+6],[x+9,y-8]]
    }
    const bounds = points.reduce(([l,t,r,b],[x,y]) =>
      [Math.min(l,x),Math.min(t,y),Math.max(r,x),Math.max(b,y)], [x,y,x,y])
    const [l,t,r,b] = bounds
    const anchor = nearest(box.left+(l+r)/2,box.top+(t+b)/2)
    const start = origin(anchor,box)
    cancel()
    if (!start) return
    const size = fontSize()
    const previous = strokes
    restore([...strokes,{anchor,points:points.map(([a,b]) =>
      [rounded((a-start[0])/size),rounded((b-start[1])/size)])}])
    changed(previous)
  })
  reader.addEventListener('lostpointercapture',cancel)
  reader.addEventListener('pointercancel',cancel)
  reader.addEventListener('scroll',cancel,{passive:true})
  window.addEventListener('scroll',cancel,{passive:true})
  return {reset,load,restore,erase,cancel,strokes:()=>strokes}
}
