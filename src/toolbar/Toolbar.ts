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

/** Button definitions — label shown in the toolbar */
const BUTTON_DEFS: Record<string, { label: string; title: string }> = {
  bold:          { label: 'B',        title: 'Negrita (Ctrl+B)' },
  italic:        { label: 'I',        title: 'Cursiva (Ctrl+I)' },
  underline:     { label: 'U',        title: 'Subrayado (Ctrl+U)' },
  strikethrough: { label: 'S̶',       title: 'Tachado' },
  h1:            { label: 'H1',       title: 'Encabezado 1' },
  h2:            { label: 'H2',       title: 'Encabezado 2' },
  h3:            { label: 'H3',       title: 'Encabezado 3' },
  paragraph:     { label: 'P',        title: 'Párrafo' },
  blockquote:    { label: '❝',        title: 'Cita' },
  ul:            { label: '• Lista',  title: 'Lista sin orden' },
  ol:            { label: '1. Lista', title: 'Lista ordenada' },
  link:          { label: '🔗',       title: 'Insertar enlace' },
  image:         { label: '🖼 Imagen', title: 'Insertar imagen desde archivo' },
  code:          { label: '</>',      title: 'Código inline' },
  codeblock:     { label: '{ }',      title: 'Bloque de código' },
  table:         { label: '⊞ Tabla',  title: 'Insertar tabla' },
  hr:            { label: '—',        title: 'Línea horizontal' },
  emoji:         { label: '😊',       title: 'Insertar emoji' },
  attachment:    { label: '📎 Archivo', title: 'Adjuntar archivo (PDF, XLS, PPT, TXT…)' },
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
      btn.textContent = def.label
      btn.title = def.title
      btn.setAttribute('aria-label', def.title)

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
    btn.textContent = '↓ HTML'
    btn.style.marginLeft = '4px'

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
