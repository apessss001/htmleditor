# HTMLEditor

> Lightweight inline HTML editor — WYSIWYG + code view. Zero runtime dependencies. MIT License.

## Features

- **3 modos**: Visual (WYSIWYG), Código HTML, Preview
- **Sin dependencias** en runtime — vanilla JS/CSS
- **Distribución universal**: UMD (`<script>`), ESM (`import`), TypeScript types
- **API simple** con callbacks `onChange` / `onSave` / `onReady`
- **Theming** via variables CSS
- **Seguro**: sanitizador HTML con allowlist integrado

## Quickstart

### Via `<script>` (UMD)

```html
<link rel="stylesheet" href="dist/htmleditor.css" />
<script src="dist/htmleditor.js"></script>

<div id="editor"></div>
<script>
  const editor = new HTMLEditor('#editor', {
    content: '<p>Hola mundo</p>',
    onChange: (html) => console.log(html),
    onSave:   (html) => fetch('/api/save', { method: 'POST', body: html }),
  })
</script>
```

### Via npm / ESM

```bash
npm install @htmleditor/core
```

```js
import { HTMLEditor } from '@htmleditor/core'
import '@htmleditor/core/dist/htmleditor.css'

const editor = new HTMLEditor('#editor', {
  content: '<p>Hola mundo</p>',
  mode: 'visual',
  toolbar: ['bold', 'italic', '|', 'h1', 'h2', '|', 'link', 'image'],
  onChange: (html) => console.log(html),
})
```

## API

### Constructor

```ts
new HTMLEditor(target: string | HTMLElement, options?: HTMLEditorOptions)
```

| Opción | Tipo | Default | Descripción |
|---|---|---|---|
| `content` | `string` | `''` | HTML inicial |
| `mode` | `'visual'\|'code'\|'preview'` | `'visual'` | Modo inicial |
| `toolbar` | `ToolbarItem[]` | full toolbar | Botones a mostrar (usa `'|'` como separador) |
| `placeholder` | `string` | `'Empieza a escribir...'` | Placeholder |
| `onChange` | `(html: string) => void` | — | Se llama en cada cambio |
| `onSave` | `(html: string) => void` | — | Se llama con Ctrl+S |
| `onReady` | `(editor: HTMLEditor) => void` | — | Se llama al inicializar |

### Métodos

```ts
editor.getHTML(): string              // HTML actual
editor.setHTML(html: string): void    // Carga nuevo contenido
editor.setMode(mode: EditorMode): void
editor.getMode(): EditorMode
editor.focus(): void
editor.destroy(): void

// Eventos
editor.on('change', handler)
editor.on('save', handler)
editor.off('change', handler)
```

### Toolbar items disponibles

`bold`, `italic`, `underline`, `strikethrough`, `h1`, `h2`, `h3`, `paragraph`, `blockquote`, `ul`, `ol`, `link`, `image`, `code`, `hr`, `|` (separador)

## Theming

Sobreescribe variables CSS:

```css
#mi-editor {
  --he-primary: #7c3aed;
  --he-border: #e5e7eb;
  --he-bg-toolbar: #f5f3ff;
}
```

## Desarrollo

```bash
git clone https://github.com/tu-usuario/htmleditor
cd htmleditor
npm install
npm run dev      # abre demo con HMR
npm run build    # genera dist/
npm run test     # unit tests
```

## Licencia

MIT
