/** Preview mode — sandboxed iframe rendering the current HTML */
export class PreviewMode {
  readonly el: HTMLIFrameElement

  constructor() {
    this.el = document.createElement('iframe')
    this.el.className = 'he-preview'
    // No allow-same-origin: prevents the iframe from accessing the parent window.
    // allow-popups lets links open in new tabs when clicked.
    this.el.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox')
    this.el.setAttribute('title', 'HTML Preview')
    this.el.setAttribute('aria-label', 'Vista previa')
  }

  /** Update the iframe content */
  setHTML(html: string): void {
    // Use srcdoc for safe rendering without a separate URL
    this.el.srcdoc = `<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
               font-size: 14px; line-height: 1.6; color: #111827;
               padding: 16px; margin: 0; }
        img { max-width: 100%; }
        a { color: #2563eb; }
        pre { background: #f3f4f6; border-radius: 4px; padding: 12px 16px;
              overflow-x: auto; font-family: monospace; font-size: 13px; }
        code { background: #f3f4f6; border-radius: 3px; padding: 1px 5px;
               font-family: monospace; font-size: 0.875em; }
        blockquote { border-left: 3px solid #d1d5db; margin: 0.5em 0;
                     padding: 0.25em 1em; color: #6b7280; }
      </style>
    </head><body>${html}</body></html>`
  }

  show(): void {
    this.el.classList.remove('he-hidden')
  }

  hide(): void {
    this.el.classList.add('he-hidden')
  }
}
