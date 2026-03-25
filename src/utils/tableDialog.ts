/**
 * Modal dialog: ask for rows × columns before inserting a table.
 * Returns { rows, cols } or null if cancelled.
 */
export interface TableSize { rows: number; cols: number }

export function showTableDialog(): Promise<TableSize | null> {
  return new Promise((resolve) => {
    const overlay = document.createElement('div')
    overlay.className = 'he-dialog-overlay'

    const panel = document.createElement('div')
    panel.className = 'he-dialog'
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-label', 'Insertar tabla')

    const title = document.createElement('h3')
    title.className = 'he-dialog-title'
    title.textContent = 'Insertar tabla'

    // Grid preview (visual selector)
    const previewWrap = document.createElement('div')
    previewWrap.className = 'he-table-preview-wrap'

    const GRID = 8
    const cells: HTMLButtonElement[][] = []
    let hoverRow = 0, hoverCol = 0

    const hint = document.createElement('span')
    hint.className = 'he-table-preview-hint'
    hint.textContent = '1 × 1'

    for (let r = 0; r < GRID; r++) {
      cells[r] = []
      const rowEl = document.createElement('div')
      rowEl.className = 'he-table-preview-row'
      for (let c = 0; c < GRID; c++) {
        const cell = document.createElement('button')
        cell.type = 'button'
        cell.className = 'he-table-preview-cell'
        cell.addEventListener('mouseenter', () => {
          hoverRow = r + 1
          hoverCol = c + 1
          hint.textContent = `${hoverRow} × ${hoverCol}`
          rowsInput.value = String(hoverRow)
          colsInput.value = String(hoverCol)
          updatePreview()
        })
        cell.addEventListener('click', () => close({ rows: r + 1, cols: c + 1 }))
        cells[r][c] = cell
        rowEl.appendChild(cell)
      }
      previewWrap.appendChild(rowEl)
    }
    previewWrap.appendChild(hint)

    function updatePreview() {
      const r = parseInt(rowsInput.value, 10) || 1
      const c = parseInt(colsInput.value, 10) || 1
      for (let ri = 0; ri < GRID; ri++) {
        for (let ci = 0; ci < GRID; ci++) {
          cells[ri][ci].classList.toggle('he-table-preview-cell--on', ri < r && ci < c)
        }
      }
      hint.textContent = `${r} × ${c}`
    }

    // Manual inputs
    const inputsRow = document.createElement('div')
    inputsRow.className = 'he-table-inputs'

    const makeField = (labelText: string, defaultVal: number) => {
      const wrap = document.createElement('div')
      wrap.className = 'he-table-field'
      const lbl = document.createElement('label')
      lbl.className = 'he-dialog-label'
      lbl.textContent = labelText
      const inp = document.createElement('input')
      inp.type = 'number'
      inp.min = '1'
      inp.max = '20'
      inp.value = String(defaultVal)
      inp.className = 'he-dialog-input he-table-num'
      inp.addEventListener('input', () => {
        hoverRow = parseInt(rowsInput.value, 10) || 1
        hoverCol = parseInt(colsInput.value, 10) || 1
        updatePreview()
      })
      wrap.appendChild(lbl)
      wrap.appendChild(inp)
      return { wrap, inp }
    }

    const { wrap: rowsWrap, inp: rowsInput } = makeField('Filas', 3)
    const { wrap: colsWrap, inp: colsInput } = makeField('Columnas', 3)
    inputsRow.appendChild(rowsWrap)
    inputsRow.appendChild(colsWrap)

    updatePreview()

    // Actions
    const actions = document.createElement('div')
    actions.className = 'he-dialog-actions'

    const btnCancel = document.createElement('button')
    btnCancel.type = 'button'
    btnCancel.className = 'he-dialog-btn he-dialog-btn--cancel'
    btnCancel.textContent = 'Cancelar'

    const btnInsert = document.createElement('button')
    btnInsert.type = 'button'
    btnInsert.className = 'he-dialog-btn he-dialog-btn--primary'
    btnInsert.textContent = 'Insertar tabla'

    actions.appendChild(btnCancel)
    actions.appendChild(btnInsert)

    panel.appendChild(title)
    panel.appendChild(previewWrap)
    panel.appendChild(inputsRow)
    panel.appendChild(actions)
    overlay.appendChild(panel)
    document.body.appendChild(overlay)

    const close = (value: TableSize | null) => {
      overlay.remove()
      resolve(value)
    }

    btnCancel.addEventListener('click', () => close(null))
    btnInsert.addEventListener('click', () => {
      const rows = Math.min(20, Math.max(1, parseInt(rowsInput.value, 10) || 3))
      const cols = Math.min(20, Math.max(1, parseInt(colsInput.value, 10) || 3))
      close({ rows, cols })
    })
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(null) })
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(null) }
      if (e.key === 'Enter' && e.target !== btnCancel) {
        e.preventDefault()
        const rows = Math.max(1, parseInt(rowsInput.value, 10) || 3)
        const cols = Math.max(1, parseInt(colsInput.value, 10) || 3)
        close({ rows, cols })
      }
    })
  })
}
