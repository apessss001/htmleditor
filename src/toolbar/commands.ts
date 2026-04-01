/**
 * Formatting commands — wrappers over document.execCommand plus
 * modern helpers for inserting links and images.
 */

export type CommandName =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'paragraph'
  | 'blockquote'
  | 'ul'
  | 'ol'
  | 'link'
  | 'image'
  | 'code'
  | 'codeblock'
  | 'table'
  | 'fontfamily'
  | 'hr'
  | 'download'
  | 'indent'
  | 'outdent'

/** Execute a formatting command on the editable element */
export function execCommand(cmd: CommandName, value?: string): void {
  switch (cmd) {
    case 'bold':
      document.execCommand('bold', false)
      break
    case 'italic':
      document.execCommand('italic', false)
      break
    case 'underline':
      document.execCommand('underline', false)
      break
    case 'strikethrough':
      document.execCommand('strikeThrough', false)
      break
    case 'h1':
      document.execCommand('formatBlock', false, '<h1>')
      break
    case 'h2':
      document.execCommand('formatBlock', false, '<h2>')
      break
    case 'h3':
      document.execCommand('formatBlock', false, '<h3>')
      break
    case 'paragraph':
      document.execCommand('formatBlock', false, '<p>')
      break
    case 'blockquote':
      document.execCommand('formatBlock', false, '<blockquote>')
      break
    case 'ul':
      document.execCommand('insertUnorderedList', false)
      break
    case 'ol':
      document.execCommand('insertOrderedList', false)
      break
    case 'hr':
      document.execCommand('insertHorizontalRule', false)
      break
    case 'indent':
      document.execCommand('indent', false)
      break
    case 'outdent':
      document.execCommand('outdent', false)
      break
    case 'code':
      wrapSelectionWith('code')
      break
    case 'codeblock':
      insertCodeBlock()
      break
    case 'link':
      insertLink(value)
      break
    case 'image':
      insertImage(value)
      break
    default:
      break
  }
}

/** Wrap the current selection with a tag (e.g. <code>) */
function wrapSelectionWith(tag: string): void {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return
  const range = sel.getRangeAt(0)
  if (range.collapsed) return

  const el = document.createElement(tag)
  try {
    range.surroundContents(el)
  } catch {
    // surroundContents can throw if selection spans multiple elements
    el.appendChild(range.extractContents())
    range.insertNode(el)
  }
}

/** Return true if a URL is safe to use as href/src */
function isSafeUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase()
  return /^(https?:|mailto:|#|\/)/.test(trimmed)
}

/** Prompt for URL and insert a link */
function insertLink(url?: string): void {
  const href = url ?? window.prompt('URL del enlace:', 'https://')
  if (!href) return
  if (!isSafeUrl(href)) {
    console.warn('[HTMLEditor] insertLink: URL rechazada por protocolo inseguro:', href)
    return
  }
  document.execCommand('createLink', false, href)
  // Make the link open in a new tab
  const sel = window.getSelection()
  if (sel && sel.rangeCount > 0) {
    const anchor = sel.getRangeAt(0).commonAncestorContainer
    const link =
      anchor instanceof HTMLAnchorElement
        ? anchor
        : (anchor as Element).closest?.('a')
    if (link) link.setAttribute('target', '_blank')
  }
}

/** Prompt for image URL and insert */
function insertImage(src?: string): void {
  const url = src ?? window.prompt('URL de la imagen:', 'https://')
  if (!url) return
  if (!isSafeUrl(url)) {
    console.warn('[HTMLEditor] insertImage: URL rechazada por protocolo inseguro:', url)
    return
  }
  const alt = window.prompt('Texto alternativo:', '') ?? ''
  document.execCommand('insertImage', false, url)
  // Set alt on the freshly inserted image
  const sel = window.getSelection()
  if (sel && sel.rangeCount > 0) {
    const node = sel.getRangeAt(0).commonAncestorContainer
    const img =
      node instanceof HTMLImageElement
        ? node
        : (node as Element).querySelector?.(`img[src="${CSS.escape(url)}"]`)
    if (img) img.setAttribute('alt', alt)
  }
}

/** Insert a <pre><code> block, optionally tagged with a language and styled with colors */
export function insertCodeBlock(lang?: string, bg?: string, text?: string, border?: string): void {
  // Sanitize: only allow alphanumeric + hyphens/underscores (valid language identifiers)
  const language = (lang ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
  const langAttr  = language ? ` data-lang="${language}"` : ''
  const langClass = language ? ` class="language-${language}"` : ''
  const styleAttr = bg
    ? ` style="background:${bg};color:${text ?? '#cdd6f4'};border-color:${border ?? bg}"`
    : ''
  // Insert block + trailing paragraph so the user can continue typing after it
  document.execCommand(
    'insertHTML',
    false,
    `<pre${langAttr}${styleAttr}><code${langClass}><br></code></pre><p><br></p>`,
  )
  // Place caret at the start of the new code block
  const allPre = document.querySelectorAll('.he-wysiwyg pre code')
  const lastCode = allPre[allPre.length - 1] as HTMLElement | undefined
  if (lastCode) {
    const range = document.createRange()
    range.setStart(lastCode, 0)
    range.collapse(true)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }
}

/** Apply font-family to the current selection without breaking the DOM structure.
 *  - Multi-cell table selections: style each cell directly.
 *  - Single-container selections: surroundContents.
 *  - Cross-element selections: walk text nodes and wrap each individually. */
export function applyFont(fontStack: string): void {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return
  const range = sel.getRangeAt(0)

  // ── Table multi-cell ──────────────────────────────────────────────────────
  const ancestor = range.commonAncestorContainer
  const ancestorEl = ancestor instanceof Element ? ancestor : ancestor.parentElement
  const table = ancestorEl?.closest('table')
  if (table) {
    const cells = Array.from(table.querySelectorAll<HTMLElement>('td, th')).filter((cell) =>
      range.intersectsNode(cell),
    )
    if (cells.length > 1) {
      cells.forEach((cell) => { cell.style.fontFamily = fontStack })
      return
    }
  }

  // ── Simple single-container selection ────────────────────────────────────
  const span = document.createElement('span')
  span.style.fontFamily = fontStack
  try {
    range.surroundContents(span)
    return
  } catch {
    // Selection partially crosses element boundaries — fall through to text-node walk
  }

  // ── Cross-element selection: operate on each text node individually ───────
  _applyFontToTextNodes(range, fontStack)
}

/** Walk all Text nodes that intersect `range` and wrap each in a font span. */
function _applyFontToTextNodes(range: Range, fontStack: string): void {
  const root = (() => {
    const n = range.commonAncestorContainer
    return n.nodeType === Node.TEXT_NODE ? n.parentElement! : (n as Element)
  })()

  // Collect intersecting text nodes in document order
  const textNodes: Text[] = []
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (range.intersectsNode(node)) textNodes.push(node as Text)
    } else {
      node.childNodes.forEach(walk)
    }
  }
  walk(root)

  // Wrap each text node (or partial text node) in a span
  for (const textNode of textNodes) {
    const nr = document.createRange()
    const isStart = textNode === range.startContainer
    const isEnd   = textNode === range.endContainer

    if (isStart && isEnd) {
      nr.setStart(textNode, range.startOffset)
      nr.setEnd(textNode, range.endOffset)
    } else if (isStart) {
      nr.setStart(textNode, range.startOffset)
      nr.setEndAfter(textNode)
    } else if (isEnd) {
      nr.setStartBefore(textNode)
      nr.setEnd(textNode, range.endOffset)
    } else {
      nr.selectNode(textNode)
    }

    const s = document.createElement('span')
    s.style.fontFamily = fontStack
    // surroundContents is safe on a range that contains only a (partial) text node
    nr.surroundContents(s)
  }
}

/** Insert an HTML table with the given dimensions */
export function insertTable(rows: number, cols: number): void {
  let html = '<table><thead><tr>'
  for (let c = 0; c < cols; c++) html += '<th><br></th>'
  html += '</tr></thead><tbody>'
  for (let r = 1; r < rows; r++) {
    html += '<tr>'
    for (let c = 0; c < cols; c++) html += '<td><br></td>'
    html += '</tr>'
  }
  html += '</tbody></table><p><br></p>'
  document.execCommand('insertHTML', false, html)

  // Place cursor in first cell
  const tables = document.querySelectorAll('.he-wysiwyg table')
  const last   = tables[tables.length - 1] as HTMLTableElement | undefined
  const first  = last?.querySelector('th, td') as HTMLElement | undefined
  if (first) {
    const range = document.createRange()
    range.setStart(first, 0)
    range.collapse(true)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }
}

/** Check whether a simple execCommand state is active */
export function isCommandActive(cmd: CommandName): boolean {
  switch (cmd) {
    case 'bold':
      return document.queryCommandState('bold')
    case 'italic':
      return document.queryCommandState('italic')
    case 'underline':
      return document.queryCommandState('underline')
    case 'strikethrough':
      return document.queryCommandState('strikeThrough')
    case 'ul':
      return document.queryCommandState('insertUnorderedList')
    case 'ol':
      return document.queryCommandState('insertOrderedList')
    case 'h1':
    case 'h2':
    case 'h3':
    case 'paragraph':
    case 'blockquote': {
      const tag = cmd === 'paragraph' ? 'p' : cmd
      const block = document.queryCommandValue('formatBlock').toLowerCase()
      return block === tag
    }
    default:
      return false
  }
}
