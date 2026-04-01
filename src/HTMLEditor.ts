import { Toolbar } from './toolbar/Toolbar'
import { WysiwygMode } from './modes/WysiwygMode'
import { CodeMode } from './modes/CodeMode'
import { PreviewMode } from './modes/PreviewMode'
import { sanitize } from './utils/sanitize'
import { applyFont } from './toolbar/commands'
import type {
  EditorMode,
  HTMLEditorOptions,
  HTMLEditorEventName,
  HTMLEditorEventHandler,
  ToolbarItem,
} from './types'

const DEFAULT_TOOLBAR: ToolbarItem[] = [
  'h1', 'h2', 'h3', 'paragraph', '|',
  'bold', 'italic', 'underline', 'strikethrough', '|',
  'ul', 'ol', 'indent', 'outdent', 'blockquote', '|',
  'link', 'image', 'table', 'hr', '|',
  'code', 'codeblock', '|',
  'fontfamily', '|',
  'emoji', 'attachment',
]

export class HTMLEditor {
  private _root: HTMLElement
  private _container: HTMLDivElement
  private _toolbar: Toolbar
  private _wysiwyg: WysiwygMode
  private _code: CodeMode
  private _preview: PreviewMode
  private _mode: EditorMode
  private _opts: Required<Omit<HTMLEditorOptions, 'onReady'>> & { onReady?: HTMLEditorOptions['onReady'] }
  private _listeners: Map<HTMLEditorEventName, Set<HTMLEditorEventHandler>> = new Map()
  private _keyHandler: (e: KeyboardEvent) => void

  constructor(target: string | HTMLElement, options: HTMLEditorOptions = {}) {
    // Resolve target element
    if (typeof target === 'string') {
      const el = document.querySelector<HTMLElement>(target)
      if (!el) throw new Error(`HTMLEditor: target "${target}" not found`)
      this._root = el
    } else {
      this._root = target
    }

    this._opts = {
      content: options.content ?? '',
      mode: options.mode ?? 'visual',
      toolbar: options.toolbar ?? DEFAULT_TOOLBAR,
      placeholder: options.placeholder ?? 'Empieza a escribir...',
      onChange: options.onChange ?? (() => undefined),
      onSave: options.onSave ?? (() => undefined),
      onReady: options.onReady,
    }

    // Build DOM
    this._container = document.createElement('div')
    this._container.className = 'he-editor'

    const contentArea = document.createElement('div')
    contentArea.className = 'he-content-area'

    // Modes
    this._wysiwyg = new WysiwygMode(this._opts.placeholder, (html) =>
      this._handleChange(html),
    )
    this._code = new CodeMode(this._opts.placeholder, (html) =>
      this._handleChange(html),
    )
    this._preview = new PreviewMode()

    contentArea.appendChild(this._wysiwyg.el)
    contentArea.appendChild(this._code.el)
    contentArea.appendChild(this._preview.el)

    // Toolbar
    this._toolbar = new Toolbar({
      items: this._opts.toolbar,
      onModeChange: (mode) => this.setMode(mode),
      onDownload: () => this._downloadHTML(),
      onInsertImage: (dataUrl) => {
        this._wysiwyg.insertImage(dataUrl, 'image')
        this._handleChange(this._wysiwyg.getHTML())
      },
      onSaveSelection: () => {
        this._wysiwyg.saveSelection()
      },
      onApplyFont: (stack: string) => {
        this._wysiwyg.restoreSelection()
        applyFont(stack)
        this._handleChange(this._wysiwyg.getHTML())
      },
      onInsertEmoji: (emoji: string) => {
        this._wysiwyg.restoreSelection()
        document.execCommand('insertText', false, emoji)
        this._handleChange(this._wysiwyg.getHTML())
      },
      onInsertFile: (name, size, ext, dataUrl) => {
        this._wysiwyg.insertFile(name, size, ext, dataUrl)
        this._handleChange(this._wysiwyg.getHTML())
      },
    })

    this._container.appendChild(this._toolbar.el)
    this._container.appendChild(contentArea)

    this._root.appendChild(this._container)

    // Set initial content & mode
    const safeContent = sanitize(this._opts.content)
    this._wysiwyg.setHTML(safeContent)
    this._code.setHTML(safeContent)
    this._preview.setHTML(safeContent)

    this._mode = this._opts.mode
    this._applyMode(this._mode)

    // Keyboard shortcuts
    this._keyHandler = (e: KeyboardEvent) => this._onKeyDown(e)
    this._container.addEventListener('keydown', this._keyHandler)

    // Notify ready
    this._opts.onReady?.(this)
  }

  // ─── Public API ────────────────────────────────────────────────────────────

  /** Get the current HTML content */
  getHTML(): string {
    return this._mode === 'code'
      ? this._code.getHTML()
      : this._wysiwyg.getHTML()
  }

  /** Set the HTML content (sanitized) */
  setHTML(html: string): void {
    const safe = sanitize(html)
    this._wysiwyg.setHTML(safe)
    this._code.setHTML(safe)
    this._preview.setHTML(safe)
  }

  /** Switch editor mode */
  setMode(mode: EditorMode): void {
    if (mode === this._mode) return
    // Sync content before switching
    this._syncContent(this._mode, mode)
    this._mode = mode
    this._applyMode(mode)
    this._toolbar.setMode(mode)
  }

  /** Get current mode */
  getMode(): EditorMode {
    return this._mode
  }

  /** Focus the active editing area */
  focus(): void {
    if (this._mode === 'visual') this._wysiwyg.focus()
    else if (this._mode === 'code') this._code.focus()
  }

  /** Remove the editor from the DOM and clean up listeners */
  destroy(): void {
    this._container.removeEventListener('keydown', this._keyHandler)
    this._wysiwyg.destroy()
    this._listeners.clear()
    this._root.removeChild(this._container)
  }

  /** Subscribe to an event */
  on(event: HTMLEditorEventName, handler: HTMLEditorEventHandler): void {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set())
    }
    this._listeners.get(event)!.add(handler)
  }

  /** Unsubscribe from an event */
  off(event: HTMLEditorEventName, handler: HTMLEditorEventHandler): void {
    this._listeners.get(event)?.delete(handler)
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  private _applyMode(mode: EditorMode): void {
    if (mode === 'visual') {
      this._wysiwyg.show()
      this._code.hide()
      this._preview.hide()
    } else if (mode === 'code') {
      this._wysiwyg.hide()
      this._code.show()
      this._preview.hide()
    } else {
      this._wysiwyg.hide()
      this._code.hide()
      this._preview.show()
    }
  }

  /** Sync content between modes when switching */
  private _syncContent(from: EditorMode, to: EditorMode): void {
    const html = from === 'code' ? this._code.getHTML() : this._wysiwyg.getHTML()
    if (to === 'code') this._code.setHTML(html)
    if (to === 'visual') this._wysiwyg.setHTML(html)
    if (to === 'preview') this._preview.setHTML(html)
  }

  private _handleChange(html: string): void {
    this._opts.onChange(html)
    this._emit('change', html)
  }

  private _emit(event: HTMLEditorEventName, html: string): void {
    this._listeners.get(event)?.forEach((h) => h(html))
  }

  private _onKeyDown(e: KeyboardEvent): void {
    // Ctrl+S / Cmd+S → save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault()
      const html = this.getHTML()
      this._opts.onSave(html)
      this._emit('save', html)
    }
  }

  private _downloadHTML(): void {
    const html = this.getHTML()
    const full = `<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Document</title>\n</head>\n<body>\n${html}\n</body>\n</html>`
    const blob = new Blob([full], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'document.html'
    a.click()
    URL.revokeObjectURL(url)
  }
}
