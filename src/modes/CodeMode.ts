/** Code mode — plain textarea showing raw HTML */
export class CodeMode {
  readonly el: HTMLTextAreaElement
  private _onChange: (html: string) => void

  constructor(placeholder: string, onChange: (html: string) => void) {
    this._onChange = onChange
    this.el = document.createElement('textarea')
    this.el.className = 'he-code'
    this.el.placeholder = placeholder
    this.el.spellcheck = false
    this.el.autocomplete = 'off'
    this.el.setAttribute('autocorrect', 'off')
    this.el.setAttribute('autocapitalize', 'off')
    this._attach()
  }

  private _attach(): void {
    this.el.addEventListener('input', () => {
      this._onChange(this.el.value)
    })

    // Tab key inserts two spaces instead of moving focus
    this.el.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        const start = this.el.selectionStart
        const end = this.el.selectionEnd
        this.el.value =
          this.el.value.slice(0, start) + '  ' + this.el.value.slice(end)
        this.el.selectionStart = this.el.selectionEnd = start + 2
      }
    })
  }

  getHTML(): string {
    return this.el.value
  }

  setHTML(html: string): void {
    this.el.value = html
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
