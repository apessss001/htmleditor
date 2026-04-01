import { execCommand, isCommandActive, insertCodeBlock, CommandName } from './commands'
import { pickImageFile, loadImageFile } from '../utils/imageUpload'
import { loadAttachmentFile } from '../utils/fileUpload'
import { showEmojiPicker } from '../utils/emojiPicker'
import { showResizeDialog } from '../utils/resizeDialog'
import { showCodeBlockDialog } from '../utils/codeBlockDialog'
import { showTableDialog } from '../utils/tableDialog'
import { insertTable } from './commands'
import { FONTS, loadFont, fontStack } from '../utils/fontLoader'
import type { EditorMode, ToolbarItem } from '../types'

interface ToolbarConfig {
  items: ToolbarItem[]
  onModeChange: (mode: EditorMode) => void
  onDownload: () => void
  onInsertImage: (dataUrl: string) => void
  onSaveSelection: () => void
  /** Restore saved selection then apply font */
  onApplyFont: (stack: string) => void
  /** Restore saved selection then insert emoji */
  onInsertEmoji: (emoji: string) => void
  /** Restore saved selection then insert file attachment card */
  onInsertFile: (name: string, size: number, ext: string, dataUrl: string) => void
}

/** SVG icons for each toolbar button */
const ICONS: Record<string, string> = {
  bold:
    `<svg viewBox="0 0 24 24"><path d="M6 4h8a4 4 0 0 1 0 8H6zm0 8h9a4 4 0 0 1 0 8H6z"/></svg>`,
  italic:
    `<svg viewBox="0 0 24 24"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>`,
  underline:
    `<svg viewBox="0 0 24 24"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" y1="20" x2="20" y2="20"/></svg>`,
  strikethrough:
    `<svg viewBox="0 0 24 24"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/></svg>`,
  h1:
    `<svg viewBox="0 0 24 24"><path d="M4 12h8M4 6v12"/><path d="M12 6v12"/><path d="M17 10l2-2v8"/></svg>`,
  h2:
    `<svg viewBox="0 0 24 24"><path d="M4 12h8M4 6v12M12 6v12"/><path d="M15 10c0-1.1.9-2 2-2h1a2 2 0 0 1 2 2c0 .6-.3 1.1-.7 1.5L15 18h5"/></svg>`,
  h3:
    `<svg viewBox="0 0 24 24"><path d="M4 12h8M4 6v12M12 6v12"/><path d="M15 8h4l-2 4c1.1 0 2 .9 2 2s-.9 2-2 2h-2"/></svg>`,
  paragraph:
    `<svg viewBox="0 0 24 24"><path d="M13 4v16"/><path d="M17 4v16"/><path d="M7 4h7a4 4 0 0 1 0 8H7V4z"/></svg>`,
  blockquote:
    `<svg viewBox="0 0 24 24"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>`,
  ul:
    `<svg viewBox="0 0 24 24"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  ol:
    `<svg viewBox="0 0 24 24"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>`,
  indent:
    `<svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><polyline points="3 12 7 16 3 20"/><line x1="11" y1="12" x2="21" y2="12"/><line x1="11" y1="18" x2="21" y2="18"/></svg>`,
  outdent:
    `<svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><polyline points="7 12 3 16 7 20"/><line x1="11" y1="12" x2="21" y2="12"/><line x1="11" y1="18" x2="21" y2="18"/></svg>`,
  link:
    `<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  image:
    `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  code:
    `<svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  codeblock:
    `<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M8 10l-3 3 3 3"/><path d="M16 10l3 3-3 3"/><line x1="12" y1="8" x2="12" y2="16"/></svg>`,
  table:
    `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/><line x1="15" y1="9" x2="15" y2="21"/></svg>`,
  hr:
    `<svg viewBox="0 0 24 24"><line x1="3" y1="12" x2="21" y2="12"/><polyline points="8 8 3 12 8 16"/><polyline points="16 8 21 12 16 16"/></svg>`,
  emoji:
    `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`,
  attachment:
    `<svg viewBox="0 0 24 24"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
}

/** Button definitions */
const BUTTON_DEFS: Record<string, { label: string; title: string }> = {
  bold:          { label: 'B',   title: 'Negrita (Ctrl+B)' },
  italic:        { label: 'I',   title: 'Cursiva (Ctrl+I)' },
  underline:     { label: 'U',   title: 'Subrayado (Ctrl+U)' },
  strikethrough: { label: 'S',   title: 'Tachado' },
  h1:            { label: 'H1',  title: 'Encabezado 1' },
  h2:            { label: 'H2',  title: 'Encabezado 2' },
  h3:            { label: 'H3',  title: 'Encabezado 3' },
  paragraph:     { label: 'P',   title: 'Párrafo normal' },
  blockquote:    { label: 'Q',   title: 'Cita' },
  ul:            { label: 'UL',  title: 'Lista sin orden' },
  ol:            { label: 'OL',  title: 'Lista ordenada' },
  link:          { label: '↗',   title: 'Insertar enlace' },
  image:         { label: 'IMG', title: 'Insertar imagen' },
  code:          { label: '‹›',  title: 'Código inline' },
  codeblock:     { label: '{}',  title: 'Bloque de código' },
  table:         { label: 'TB',  title: 'Insertar tabla' },
  hr:            { label: '—',   title: 'Línea horizontal' },
  emoji:         { label: '☺',   title: 'Insertar emoji' },
  attachment:    { label: '⏏',   title: 'Adjuntar archivo' },
  indent:        { label: '→',   title: 'Aumentar sangría' },
  outdent:       { label: '←',   title: 'Reducir sangría' },
}

const MODE_LABELS: Record<EditorMode, string> = {
  visual:  'Visual',
  code:    'Código',
  preview: 'Preview',
}

export class Toolbar {
  readonly el: HTMLDivElement
  private _buttons: Map<string, HTMLButtonElement> = new Map()
  private _modeTabs: Map<EditorMode, HTMLButtonElement> = new Map()
  private _fontSelect: HTMLSelectElement | null = null
  private _currentMode: EditorMode = 'visual'
  private _onModeChange: (mode: EditorMode) => void
  private _onDownload: () => void
  private _onInsertImage: (dataUrl: string) => void
  private _onSaveSelection: () => void
  private _onApplyFont: (stack: string) => void
  private _onInsertEmoji: (emoji: string) => void
  private _onInsertFile: (name: string, size: number, ext: string, dataUrl: string) => void
  private _items: ToolbarItem[]

  constructor(config: ToolbarConfig) {
    this._onModeChange    = config.onModeChange
    this._onDownload      = config.onDownload
    this._onInsertImage   = config.onInsertImage
    this._onSaveSelection = config.onSaveSelection
    this._onApplyFont     = config.onApplyFont
    this._onInsertEmoji   = config.onInsertEmoji
    this._onInsertFile    = config.onInsertFile
    this._items           = config.items

    this.el = document.createElement('div')
    this.el.className = 'he-toolbar'
    this.el.setAttribute('role', 'toolbar')
    this.el.setAttribute('aria-label', 'Barra de herramientas del editor')

    this._buildButtons()
    this._buildModeTabs()
    this._buildDownloadBtn()
    this._listenSelection()
  }

  private _buildButtons(): void {
    for (const item of this._items) {
      if (item === '|') {
        const sep = document.createElement('span')
        sep.className = 'he-sep'
        sep.setAttribute('role', 'separator')
        this.el.appendChild(sep)
        continue
      }

      if (item === 'fontfamily') {
        this._fontSelect = this._buildFontSelect()
        this.el.appendChild(this._fontSelect)
        continue
      }

      const def = BUTTON_DEFS[item]
      if (!def) continue

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'he-btn'
      btn.dataset.cmd = item
      btn.title = def.title
      btn.setAttribute('aria-label', def.title)
      if (ICONS[item]) {
        btn.innerHTML = ICONS[item]
      } else {
        btn.textContent = def.label
      }

      if (item === 'image') {
        // Image button: open file picker (mousedown → save selection, click → open picker)
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          this._onSaveSelection()
        })
        btn.addEventListener('click', () => {
          this._openImagePicker()
        })
      } else if (item === 'table') {
        btn.addEventListener('mousedown', (e) => e.preventDefault())
        btn.addEventListener('click', () => {
          this._onSaveSelection()
          showTableDialog().then((size) => {
            if (!size) return
            insertTable(size.rows, size.cols)
            this._updateButtonStates()
          })
        })
      } else if (item === 'attachment') {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          this._onSaveSelection()
        })
        btn.addEventListener('click', () => {
          loadAttachmentFile().then((att) => {
            if (!att) return
            this._onInsertFile(att.name, att.size, att.ext, att.dataUrl)
            this._updateButtonStates()
          })
        })
      } else if (item === 'emoji') {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          this._onSaveSelection()
        })
        btn.addEventListener('click', () => {
          showEmojiPicker(btn, (emoji) => {
            this._onInsertEmoji(emoji)
            this._updateButtonStates()
          })
        })
      } else if (item === 'codeblock') {
        // Codeblock: save selection, show language modal, then insert
        btn.addEventListener('mousedown', (e) => e.preventDefault())
        btn.addEventListener('click', () => {
          this._onSaveSelection()
          showCodeBlockDialog().then((cfg) => {
            if (cfg === null) return   // cancelled
            insertCodeBlock(cfg.lang, cfg.bg, cfg.text, cfg.border)
            this._updateButtonStates()
          })
        })
      } else {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          execCommand(item as CommandName)
          this._updateButtonStates()
        })
      }

      this._buttons.set(item, btn)
      this.el.appendChild(btn)
    }
  }

  private _buildFontSelect(): HTMLSelectElement {
    const select = document.createElement('select')
    select.className = 'he-font-select'
    select.title = 'Familia tipográfica'
    select.setAttribute('aria-label', 'Familia tipográfica')

    // Placeholder option
    const placeholder = document.createElement('option')
    placeholder.value = ''
    placeholder.textContent = 'Fuente…'
    placeholder.disabled = true
    placeholder.selected = true
    select.appendChild(placeholder)

    // Group fonts by category
    const categories: Array<{ key: string; label: string }> = [
      { key: 'sans-serif', label: 'Sans-serif' },
      { key: 'serif',      label: 'Serif' },
      { key: 'monospace',  label: 'Monospace' },
      { key: 'display',    label: 'Display' },
    ]

    for (const cat of categories) {
      const group = document.createElement('optgroup')
      group.label = cat.label
      const fonts = FONTS.filter((f) => f.category === cat.key)
      for (const font of fonts) {
        const opt = document.createElement('option')
        opt.value = fontStack(font)
        opt.textContent = font.name
        opt.dataset.fontId = font.id
        group.appendChild(opt)
      }
      select.appendChild(group)
    }

    // Save selection before the select steals focus
    select.addEventListener('mousedown', () => {
      this._onSaveSelection()
    })

    select.addEventListener('change', () => {
      const stack = select.value
      if (!stack) return
      // Load the font CSS if not already loaded
      const opt = select.selectedOptions[0]
      const fontId = opt?.dataset.fontId
      if (fontId) loadFont(fontId)
      // Restore selection and apply font
      this._onApplyFont(stack)
    })

    return select
  }

  private async _openImagePicker(): Promise<void> {
    const file = await pickImageFile()
    if (!file) return
    try {
      const img = await loadImageFile(file)
      const dataUrl = await showResizeDialog(img, file.name)
      if (dataUrl) this._onInsertImage(dataUrl)
    } catch (err) {
      console.error('[HTMLEditor] image picker error:', err)
    }
  }

  private _buildModeTabs(): void {
    const wrap = document.createElement('div')
    wrap.className = 'he-mode-tabs'
    wrap.setAttribute('role', 'tablist')
    wrap.setAttribute('aria-label', 'Modo del editor')

    const modes: EditorMode[] = ['visual', 'code', 'preview']
    for (const mode of modes) {
      const tab = document.createElement('button')
      tab.type = 'button'
      tab.className = 'he-mode-tab'
      tab.textContent = MODE_LABELS[mode]
      tab.dataset.mode = mode
      tab.setAttribute('role', 'tab')
      tab.setAttribute('aria-selected', mode === 'visual' ? 'true' : 'false')
      if (mode === 'visual') tab.classList.add('he-active')

      tab.addEventListener('click', () => {
        this._onModeChange(mode)
      })

      this._modeTabs.set(mode, tab)
      wrap.appendChild(tab)
    }

    this.el.appendChild(wrap)
  }

  private _buildDownloadBtn(): void {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'he-btn'
    btn.title = 'Descargar HTML'
    btn.setAttribute('aria-label', 'Descargar HTML')
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`
    btn.classList.add('he-btn--download')

    btn.addEventListener('click', () => {
      this._onDownload()
    })

    this.el.appendChild(btn)
  }

  private _listenSelection(): void {
    document.addEventListener('selectionchange', () => {
      this._updateButtonStates()
    })
  }

  private _updateButtonStates(): void {
    for (const [cmd, btn] of this._buttons) {
      const active = isCommandActive(cmd as CommandName)
      btn.classList.toggle('he-active', active)
      btn.setAttribute('aria-pressed', String(active))
    }
    this._updateFontSelect()
  }

  /** Detect the font-family at the current cursor position and sync the select */
  private _updateFontSelect(): void {
    if (!this._fontSelect || this._currentMode !== 'visual') return

    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) {
      this._fontSelect.selectedIndex = 0
      return
    }

    // Walk up the DOM from anchor node looking for an inline font-family
    let node: Node | null = sel.anchorNode
    let detectedStack: string | null = null

    while (node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const ff = (node as HTMLElement).style.fontFamily
        if (ff) { detectedStack = ff; break }
      }
      node = node.parentNode
    }

    if (!detectedStack) {
      this._fontSelect.selectedIndex = 0
      return
    }

    // Browsers normalize font-family: strip quotes and compare only the first font name
    // e.g. "'Raleway', sans-serif" → "Raleway" or "Raleway, sans-serif" → "Raleway"
    const firstName = detectedStack.split(',')[0].trim().replace(/^['"]|['"]$/g, '').trim()
    const match = FONTS.find((f) => f.name.toLowerCase() === firstName.toLowerCase())
    if (match) {
      this._fontSelect.value = fontStack(match)
    } else {
      this._fontSelect.selectedIndex = 0
    }
  }

  /** Update which mode tab is highlighted */
  setMode(mode: EditorMode): void {
    this._currentMode = mode
    const isVisual = mode === 'visual'

    for (const btn of this._buttons.values()) {
      btn.disabled = !isVisual
    }

    if (this._fontSelect) {
      this._fontSelect.disabled = !isVisual
    }

    for (const [m, tab] of this._modeTabs) {
      const active = m === mode
      tab.classList.toggle('he-active', active)
      tab.setAttribute('aria-selected', String(active))
    }
  }

  getMode(): EditorMode {
    return this._currentMode
  }
}
