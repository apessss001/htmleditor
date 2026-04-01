/**
 * Modal dialog for selecting language + background theme before inserting a code block.
 * Returns { lang, bg, text, border } or null if cancelled.
 */

export interface CodeBlockConfig {
  lang:   string
  bg:     string
  text:   string
  border: string
}

const LANGUAGES = [
  { label: 'HTML',       value: 'html'       },
  { label: 'CSS',        value: 'css'        },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'Python',     value: 'python'     },
  { label: 'Java',       value: 'java'       },
  { label: 'C#',         value: 'csharp'     },
  { label: 'PHP',        value: 'php'        },
  { label: 'Go',         value: 'go'         },
  { label: 'Rust',       value: 'rust'       },
  { label: 'SQL',        value: 'sql'        },
  { label: 'Bash',       value: 'bash'       },
  { label: 'CLI',        value: 'cli'        },
  { label: 'JSON',       value: 'json'       },
]

interface ColorPreset {
  label:  string
  bg:     string
  text:   string
  border: string
}

const COLOR_PRESETS: ColorPreset[] = [
  { label: 'Oscuro',       bg: '#1e1e2e', text: '#cdd6f4', border: '#313244' },
  { label: 'VS Code',      bg: '#1e1e1e', text: '#d4d4d4', border: '#3c3c3c' },
  { label: 'GitHub Dark',  bg: '#0d1117', text: '#e6edf3', border: '#30363d' },
  { label: 'Dracula',      bg: '#282a36', text: '#f8f8f2', border: '#44475a' },
  { label: 'Night Owl',    bg: '#011627', text: '#d6deeb', border: '#1d3b53' },
  { label: 'Claro',        bg: '#f6f8fa', text: '#24292f', border: '#d0d7de' },
  { label: 'Solarizado',   bg: '#fdf6e3', text: '#657b83', border: '#eee8d5' },
  { label: 'Papel',        bg: '#fffef5', text: '#333',    border: '#e0d8c0' },
]

/** Validate that a value is a safe hex color */
function safeColor(c: string, fallback: string): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(c.trim()) ? c.trim() : fallback
}

export function showCodeBlockDialog(): Promise<CodeBlockConfig | null> {
  return new Promise((resolve) => {
    // ── Overlay ────────────────────────────────────────────────────────────
    const overlay = document.createElement('div')
    overlay.className = 'he-dialog-overlay'

    const panel = document.createElement('div')
    panel.className = 'he-dialog'
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-label', 'Insertar bloque de código')

    // ── Title ──────────────────────────────────────────────────────────────
    const title = document.createElement('h3')
    title.className = 'he-dialog-title'
    title.textContent = 'Insertar bloque de código'

    // ── Language grid ─────────────────────────────────────────────────────
    const langLabel = document.createElement('p')
    langLabel.className = 'he-dialog-label'
    langLabel.textContent = 'Lenguaje'

    const grid = document.createElement('div')
    grid.className = 'he-lang-grid'

    let selectedLang = ''

    for (const lang of LANGUAGES) {
      const chip = document.createElement('button')
      chip.type = 'button'
      chip.className = 'he-lang-chip'
      chip.textContent = lang.label
      chip.dataset.value = lang.value
      chip.addEventListener('click', () => {
        grid.querySelectorAll('.he-lang-chip').forEach((c) =>
          c.classList.remove('he-lang-chip--active'),
        )
        if (selectedLang === lang.value) {
          selectedLang = ''
        } else {
          selectedLang = lang.value
          chip.classList.add('he-lang-chip--active')
        }
        customInput.value = selectedLang
      })
      grid.appendChild(chip)
    }

    // Custom language input
    const inputWrap = document.createElement('div')
    inputWrap.className = 'he-dialog-input-wrap'

    const inputLabel = document.createElement('label')
    inputLabel.textContent = 'Otro lenguaje:'
    inputLabel.className = 'he-dialog-label'

    const customInput = document.createElement('input')
    customInput.type = 'text'
    customInput.className = 'he-dialog-input'
    customInput.placeholder = 'ej: kotlin, swift, xml…'
    customInput.addEventListener('input', () => {
      selectedLang = customInput.value.trim()
      grid.querySelectorAll('.he-lang-chip').forEach((c) =>
        c.classList.remove('he-lang-chip--active'),
      )
    })

    inputWrap.appendChild(inputLabel)
    inputWrap.appendChild(customInput)

    // ── Color palette ─────────────────────────────────────────────────────
    const colorLabel = document.createElement('p')
    colorLabel.className = 'he-dialog-label'
    colorLabel.style.marginTop = '14px'
    colorLabel.textContent = 'Color de fondo'

    const palette = document.createElement('div')
    palette.className = 'he-cb-palette'

    let selectedPreset: ColorPreset = COLOR_PRESETS[0]
    let customBg   = COLOR_PRESETS[0].bg
    let customText = COLOR_PRESETS[0].text

    const updateActive = (idx: number | 'custom') => {
      palette.querySelectorAll<HTMLElement>('.he-cb-swatch').forEach((s, i) => {
        s.classList.toggle('he-cb-swatch--active',
          idx === 'custom' ? s.dataset.idx === 'custom' : i === idx)
        s.setAttribute('aria-pressed', String(
          idx === 'custom' ? s.dataset.idx === 'custom' : i === idx))
      })
    }

    COLOR_PRESETS.forEach((preset, i) => {
      const swatch = document.createElement('button')
      swatch.type = 'button'
      swatch.className = 'he-cb-swatch' + (i === 0 ? ' he-cb-swatch--active' : '')
      swatch.title = preset.label
      swatch.setAttribute('aria-pressed', String(i === 0))
      swatch.style.background = preset.bg
      swatch.style.border = `2px solid ${preset.border}`
      swatch.style.color = preset.text

      const dot = document.createElement('span')
      dot.className = 'he-cb-swatch-label'
      dot.textContent = preset.label
      swatch.appendChild(dot)

      swatch.addEventListener('click', () => {
        selectedPreset = preset
        customBg   = preset.bg
        customText = preset.text
        colorPicker.value = preset.bg
        updateActive(i)
      })
      palette.appendChild(swatch)
    })

    // Custom color swatch (native picker)
    const customSwatch = document.createElement('button')
    customSwatch.type = 'button'
    customSwatch.className = 'he-cb-swatch he-cb-swatch--custom'
    customSwatch.title = 'Color personalizado'
    customSwatch.dataset.idx = 'custom'
    customSwatch.setAttribute('aria-pressed', 'false')

    const colorPicker = document.createElement('input')
    colorPicker.type = 'color'
    colorPicker.value = COLOR_PRESETS[0].bg
    colorPicker.className = 'he-cb-color-input'
    colorPicker.setAttribute('aria-label', 'Color personalizado')
    colorPicker.addEventListener('input', () => {
      customBg   = colorPicker.value
      // Pick contrasting text automatically
      const r = parseInt(colorPicker.value.slice(1, 3), 16)
      const g = parseInt(colorPicker.value.slice(3, 5), 16)
      const b = parseInt(colorPicker.value.slice(5, 7), 16)
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      customText = lum > 0.5 ? '#1a1a1a' : '#f0f0f0'
      customSwatch.style.background = customBg
      selectedPreset = { label: 'Custom', bg: customBg, text: customText, border: customBg }
      updateActive('custom')
    })
    colorPicker.addEventListener('click', () => updateActive('custom'))

    customSwatch.innerHTML = '🎨'
    customSwatch.appendChild(colorPicker)
    customSwatch.addEventListener('click', () => colorPicker.click())
    palette.appendChild(customSwatch)

    // ── Actions ───────────────────────────────────────────────────────────
    const actions = document.createElement('div')
    actions.className = 'he-dialog-actions'

    const btnCancel = document.createElement('button')
    btnCancel.type = 'button'
    btnCancel.className = 'he-dialog-btn he-dialog-btn--cancel'
    btnCancel.textContent = 'Cancelar'

    const btnInsert = document.createElement('button')
    btnInsert.type = 'button'
    btnInsert.className = 'he-dialog-btn he-dialog-btn--primary'
    btnInsert.textContent = 'Insertar'

    actions.appendChild(btnCancel)
    actions.appendChild(btnInsert)

    panel.appendChild(title)
    panel.appendChild(langLabel)
    panel.appendChild(grid)
    panel.appendChild(inputWrap)
    panel.appendChild(colorLabel)
    panel.appendChild(palette)
    panel.appendChild(actions)
    overlay.appendChild(panel)
    document.body.appendChild(overlay)

    requestAnimationFrame(() => (grid.firstElementChild as HTMLElement)?.focus())

    // ── Handlers ──────────────────────────────────────────────────────────
    const close = (value: CodeBlockConfig | null) => {
      overlay.remove()
      resolve(value)
    }

    btnCancel.addEventListener('click', () => close(null))
    btnInsert.addEventListener('click', () => {
      close({
        lang:   selectedLang || (customInput.value.trim()),
        bg:     safeColor(customBg,        COLOR_PRESETS[0].bg),
        text:   safeColor(customText,      COLOR_PRESETS[0].text),
        border: safeColor(selectedPreset.border, COLOR_PRESETS[0].border),
      })
    })
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(null) })

    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(null) }
      if (e.key === 'Enter' && e.target !== btnCancel) { e.preventDefault(); btnInsert.click() }
    })
  })
}
