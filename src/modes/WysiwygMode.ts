/** WYSIWYG mode — contenteditable div */
import { loadImageFile } from '../utils/imageUpload'
import { showResizeDialog } from '../utils/resizeDialog'

const COPY_ICON = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
  <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11
           c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
</svg>`

export class WysiwygMode {
  readonly el: HTMLDivElement
  private _onChange: (html: string) => void
  /** Saved selection range, used to restore caret before inserting image */
  private _savedRange: Range | null = null
  private _observer: MutationObserver | null = null

  constructor(placeholder: string, onChange: (html: string) => void) {
    this._onChange = onChange
    this.el = document.createElement('div')
    this.el.className = 'he-wysiwyg'
    this.el.contentEditable = 'true'
    this.el.setAttribute('data-placeholder', placeholder)
    this.el.setAttribute('spellcheck', 'true')
    this._attach()
    this._startObserver()
  }

  private _attach(): void {
    // Input → notify change
    this.el.addEventListener('input', () => {
      this._ensureTrailingParagraph()
      this._onChange(this.getHTML())
    })

    this.el.addEventListener('keydown', (e: KeyboardEvent) => {
      // Tab inside a table cell → navigate cells; Tab at last cell → add row
      if (e.key === 'Tab' && this._handleTabInTable(e)) return

      // Ctrl/Cmd+Enter inside <pre> → jump to paragraph after it
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        const sel = window.getSelection()
        if (!sel || sel.rangeCount === 0) return
        const node = sel.getRangeAt(0).startContainer
        const pre  = (node instanceof HTMLPreElement ? node : (node as Element).closest?.('pre')) as HTMLPreElement | null
        if (!pre || !this.el.contains(pre)) return
        e.preventDefault()
        this._jumpAfterBlock(pre)
      }
    })

    // Paste: allow image paste, strip rich text styles
    this.el.addEventListener('paste', (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (items) {
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            e.preventDefault()
            const file = item.getAsFile()
            if (file) this._handleImageFile(file)
            return
          }
        }
      }
      // No image — strip rich text, keep plain text
      e.preventDefault()
      const text = e.clipboardData?.getData('text/plain') ?? ''
      document.execCommand('insertText', false, text)
    })

    // Save selection whenever user clicks / types inside
    this.el.addEventListener('mouseup', () => this._saveSelection())
    this.el.addEventListener('keyup',   () => this._saveSelection())

    // ── Drag-and-drop ──────────────────────────────────────────────────────
    this.el.addEventListener('dragover', (e: DragEvent) => {
      if (this._hasDragImage(e)) {
        e.preventDefault()
        e.dataTransfer!.dropEffect = 'copy'
        this.el.classList.add('he-drag-over')
      }
    })

    this.el.addEventListener('dragleave', (e: DragEvent) => {
      // Only remove if leaving the editor area entirely
      if (!this.el.contains(e.relatedTarget as Node)) {
        this.el.classList.remove('he-drag-over')
      }
    })

    this.el.addEventListener('drop', (e: DragEvent) => {
      this.el.classList.remove('he-drag-over')
      if (!this._hasDragImage(e)) return
      e.preventDefault()

      const file = e.dataTransfer!.files[0]
      if (file) {
        // Position caret where the drop occurred
        this._positionCaretAtDrop(e)
        this._handleImageFile(file)
      }
    })
  }

  // ── Image handling ─────────────────────────────────────────────────────────

  /** Entry point for any image file (drop, paste, or picker) */
  async _handleImageFile(file: File): Promise<void> {
    try {
      const img = await loadImageFile(file)
      const dataUrl = await showResizeDialog(img, file.name)
      if (!dataUrl) return   // user cancelled

      this._restoreSelection()
      this._insertImageDataUrl(dataUrl, file.name)
      this._onChange(this.getHTML())
    } catch (err) {
      console.error('[HTMLEditor] image error:', err)
    }
  }

  private _insertImageDataUrl(dataUrl: string, alt: string): void {
    const img = document.createElement('img')
    img.src = dataUrl
    img.alt = alt
    img.style.maxWidth = '100%'

    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0)
      range.deleteContents()
      range.insertNode(img)
      // Move caret after the image
      range.setStartAfter(img)
      range.collapse(true)
      sel.removeAllRanges()
      sel.addRange(range)
    } else {
      this.el.appendChild(img)
    }
  }

  // ── Selection helpers ──────────────────────────────────────────────────────

  private _saveSelection(): void {
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0 && this.el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      this._savedRange = sel.getRangeAt(0).cloneRange()
    }
  }

  private _restoreSelection(): void {
    if (!this._savedRange) {
      // Place caret at end of editor
      this.el.focus()
      const range = document.createRange()
      range.selectNodeContents(this.el)
      range.collapse(false)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      return
    }
    this.el.focus()
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(this._savedRange)
  }

  private _positionCaretAtDrop(e: DragEvent): void {
    this.el.focus()
    // caretRangeFromPoint / caretPositionFromPoint
    let range: Range | null = null
    if (document.caretRangeFromPoint) {
      range = document.caretRangeFromPoint(e.clientX, e.clientY)
    } else if ((document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null }).caretPositionFromPoint) {
      const pos = (document as Document & { caretPositionFromPoint: (x: number, y: number) => { offsetNode: Node; offset: number } | null }).caretPositionFromPoint(e.clientX, e.clientY)
      if (pos) {
        range = document.createRange()
        range.setStart(pos.offsetNode, pos.offset)
        range.collapse(true)
      }
    }
    if (range) {
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      this._savedRange = range.cloneRange()
    }
  }

  // ── Utilities ──────────────────────────────────────────────────────────────

  private _hasDragImage(e: DragEvent): boolean {
    return Array.from(e.dataTransfer?.types ?? []).includes('Files')
  }

  // ── Table helpers ──────────────────────────────────────────────────────────

  /** Returns true (and handles the event) when Tab is pressed inside a table cell */
  private _handleTabInTable(e: KeyboardEvent): boolean {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return false
    const node = sel.getRangeAt(0).startContainer
    const cell = (node instanceof HTMLTableCellElement
      ? node
      : (node as Element).closest?.('td, th')) as HTMLTableCellElement | null
    if (!cell || !this.el.contains(cell)) return false

    e.preventDefault()
    const table    = cell.closest('table') as HTMLTableElement
    const allCells = Array.from(table.querySelectorAll('td, th')) as HTMLTableCellElement[]
    const idx      = allCells.indexOf(cell)

    if (e.shiftKey) {
      if (idx > 0) this._selectCell(allCells[idx - 1])
    } else {
      if (idx < allCells.length - 1) {
        this._selectCell(allCells[idx + 1])
      } else {
        // Last cell → add a new row
        this._addTableRow(table)
      }
    }
    return true
  }

  private _selectCell(cell: HTMLTableCellElement): void {
    const range = document.createRange()
    range.selectNodeContents(cell)
    range.collapse(false)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }

  private _addTableRow(table: HTMLTableElement): void {
    const body   = table.querySelector('tbody') ?? table
    const lastRow = body.querySelector('tr:last-child') as HTMLTableRowElement | null
    const cols   = lastRow ? lastRow.querySelectorAll('td, th').length : 1
    const newRow = document.createElement('tr')
    for (let i = 0; i < cols; i++) {
      const td = document.createElement('td'); td.innerHTML = '<br>'
      newRow.appendChild(td)
    }
    body.appendChild(newRow)
    this._selectCell(newRow.querySelector('td') as HTMLTableCellElement)
    this._onChange(this.getHTML())
  }

  private _addTableCol(table: HTMLTableElement): void {
    table.querySelectorAll<HTMLTableRowElement>('tr').forEach((row, ri) => {
      const cell = ri === 0 ? document.createElement('th') : document.createElement('td')
      cell.innerHTML = '<br>'
      row.appendChild(cell)
    })
    this._onChange(this.getHTML())
  }

  // ── Table controls (+ Fila / + Columna buttons) ────────────────────────────

  private _injectTableControls(): void {
    this.el.querySelectorAll<HTMLTableElement>('table').forEach((table) => {
      if (table.nextElementSibling?.classList.contains('he-table-controls')) return

      const bar = document.createElement('div')
      bar.className = 'he-table-controls'
      bar.contentEditable = 'false'

      const btnRow = document.createElement('button')
      btnRow.type = 'button'
      btnRow.className = 'he-table-ctrl-btn'
      btnRow.textContent = '+ Fila'
      btnRow.addEventListener('mousedown', (e) => e.preventDefault())
      btnRow.addEventListener('click', () => {
        this._addTableRow(table)
        this._onChange(this.getHTML())
      })

      const btnCol = document.createElement('button')
      btnCol.type = 'button'
      btnCol.className = 'he-table-ctrl-btn'
      btnCol.textContent = '+ Columna'
      btnCol.addEventListener('mousedown', (e) => e.preventDefault())
      btnCol.addEventListener('click', () => {
        this._addTableCol(table)
        this._onChange(this.getHTML())
      })

      // Border toggle — state lives as class on the <table> itself
      const btnBorder = document.createElement('button')
      btnBorder.type = 'button'
      btnBorder.className = 'he-table-ctrl-btn he-table-ctrl-btn--toggle'
      const updateBorderBtn = () => {
        const on = !table.classList.contains('he-no-border')
        btnBorder.textContent = on ? '▦ Bordes: ON' : '▢ Bordes: OFF'
        btnBorder.classList.toggle('he-table-ctrl-btn--off', !on)
      }
      updateBorderBtn()
      btnBorder.addEventListener('mousedown', (e) => e.preventDefault())
      btnBorder.addEventListener('click', () => {
        table.classList.toggle('he-no-border')
        updateBorderBtn()
        this._onChange(this.getHTML())
      })

      bar.appendChild(btnRow)
      bar.appendChild(btnCol)
      bar.appendChild(btnBorder)
      table.insertAdjacentElement('afterend', bar)
    })
  }

  // ── Copy buttons ───────────────────────────────────────────────────────────

  /** Inject a copy button into every <pre> that doesn't already have one */
  private _injectCopyButtons(): void {
    this.el.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
      if (pre.querySelector('.he-copy-btn')) return
      const code = pre.querySelector('code')
      if (!code) return

      // Language badge (top-left)
      const lang = pre.dataset.lang ?? code.className.replace('language-', '') ?? ''
      if (lang && !pre.querySelector('.he-lang-badge')) {
        const badge = document.createElement('span')
        badge.className = 'he-lang-badge'
        badge.contentEditable = 'false'
        badge.textContent = lang
        pre.appendChild(badge)
      }

      // Copy button (top-right)
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'he-copy-btn'
      btn.contentEditable = 'false'
      btn.setAttribute('aria-label', 'Copiar código')
      btn.innerHTML = `${COPY_ICON} Copiar`
      btn.addEventListener('mousedown', (e) => e.preventDefault())
      btn.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        const text = code.innerText ?? code.textContent ?? ''
        navigator.clipboard.writeText(text).then(() => {
          btn.innerHTML = '✓ Copiado'
          btn.classList.add('he-copy-btn--done')
          setTimeout(() => {
            btn.innerHTML = `${COPY_ICON} Copiar`
            btn.classList.remove('he-copy-btn--done')
          }, 2000)
        })
      })
      pre.appendChild(btn)
    })
  }

  /** Watch for new <pre> nodes added to the editor */
  private _startObserver(): void {
    this._observer = new MutationObserver(() => {
      this._injectCopyButtons()
      this._injectTableControls()
      this._ensureTrailingParagraph()
    })
    this._observer.observe(this.el, { childList: true, subtree: true })
  }

  /**
   * Guarantee that every <pre> has a sibling <p> immediately after it.
   * This prevents the cursor from getting trapped inside a code block
   * at the end of the editor.
   */
  private _ensureTrailingParagraph(): void {
    this.el.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
      const next = pre.nextElementSibling
      if (!next || next.tagName === 'PRE') {
        const p = document.createElement('p')
        p.innerHTML = '<br>'
        pre.insertAdjacentElement('afterend', p)
      }
    })
  }

  /** Move the caret to the paragraph that follows a block element */
  private _jumpAfterBlock(block: HTMLElement): void {
    let target = block.nextElementSibling as HTMLElement | null
    if (!target) {
      target = document.createElement('p')
      target.innerHTML = '<br>'
      block.insertAdjacentElement('afterend', target)
    }
    const range = document.createRange()
    range.setStart(target, 0)
    range.collapse(true)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
    this.el.focus()
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /** Public: insert a data-URL image at current caret position */
  insertImage(dataUrl: string, alt: string): void {
    this._restoreSelection()
    this._insertImageDataUrl(dataUrl, alt)
  }

  /** Public: insert a file-attachment card at current caret position */
  insertFile(name: string, size: number, ext: string, dataUrl: string): void {
    this._restoreSelection()
    const safeExt  = ext.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6)
    const safeName = name.replace(/"/g, '&quot;')
    const sizeStr  = size < 1024 * 1024
      ? `${(size / 1024).toFixed(1)} KB`
      : `${(size / (1024 * 1024)).toFixed(1)} MB`
    const html =
      `<div class="he-file" contenteditable="false">` +
        `<a class="he-file-link" href="${dataUrl}" download="${safeName}">` +
          `<span class="he-file-icon" data-ext="${safeExt.toLowerCase()}">${safeExt}</span>` +
          `<span class="he-file-info">` +
            `<span class="he-file-name">${safeName}</span>` +
            `<span class="he-file-size">${sizeStr}</span>` +
          `</span>` +
          `<span class="he-file-dl" aria-label="Descargar">↓</span>` +
        `</a>` +
      `</div><p><br></p>`
    document.execCommand('insertHTML', false, html)
  }

  /** Disconnect observer and release resources */
  destroy(): void {
    this._observer?.disconnect()
  }

  /** Public: save current selection (call before opening external dialogs) */
  saveSelection(): void {
    this._saveSelection()
  }

  /** Public: restore previously saved selection */
  restoreSelection(): void {
    this._restoreSelection()
  }

  getHTML(): string {
    const clone = this.el.cloneNode(true) as HTMLElement
    clone.querySelectorAll('.he-copy-btn, .he-lang-badge, .he-table-controls').forEach((el) => el.remove())
    return clone.innerHTML
  }

  setHTML(html: string): void {
    this.el.innerHTML = html
    this._injectCopyButtons()
    this._injectTableControls()
  }

  focus(): void {
    this.el.focus()
  }

  show(): void {
    this.el.classList.remove('he-hidden')
  }

  hide(): void {
    this.el.classList.add('he-hidden')
  }
}
