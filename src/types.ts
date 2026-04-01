/** Available editor modes */
export type EditorMode = 'visual' | 'code' | 'preview'

/** Built-in toolbar button names */
export type ToolbarButton =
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
  | 'emoji'
  | 'attachment'
  | 'indent'
  | 'outdent'

/** '|' is a visual separator in the toolbar */
export type ToolbarItem = ToolbarButton | '|'

/** Options passed to the HTMLEditor constructor */
export interface HTMLEditorOptions {
  /** Initial HTML content */
  content?: string
  /** Initial mode (default: 'visual') */
  mode?: EditorMode
  /**
   * Toolbar items to show.
   * Use '|' as a separator.
   * Default: full toolbar.
   */
  toolbar?: ToolbarItem[]
  /** Placeholder text shown when empty */
  placeholder?: string
  /** Called on every change with the current HTML */
  onChange?: (html: string) => void
  /** Called when Ctrl+S / Cmd+S is pressed */
  onSave?: (html: string) => void
  /** Called once the editor is fully initialized */
  onReady?: (editor: import('./HTMLEditor').HTMLEditor) => void
}

/** Event names the editor emits */
export type HTMLEditorEventName = 'change' | 'save' | 'ready'

/** Handler signature */
export type HTMLEditorEventHandler = (html: string) => void
