/**
 * Modal dialog that lets the user choose resize options before inserting
 * an image into the editor.
 *
 * Returns a Promise that resolves with the final data-URL,
 * or null if the user cancelled.
 */

import {
  RESIZE_PRESETS,
  processImage,
  type ResizeResult,
} from './imageUpload'

const DIALOG_ID = 'he-resize-dialog'

export function showResizeDialog(
  img: HTMLImageElement,
  _originalName: string,
): Promise<string | null> {
  return new Promise((resolve) => {
    // Remove any previous dialog
    document.getElementById(DIALOG_ID)?.remove()

    // ── Helpers ────────────────────────────────────────────────────────────
    const originalKb = Math.round((img.src.length * 3) / 4 / 1024)

    // State
    let selectedPresetIdx = 1          // default: Grande
    let quality      = 82              // 0-100 int
    let useCustom    = false
    let outputFormat: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg'
    let currentResult: ResizeResult | null = null

    // ── Build DOM ──────────────────────────────────────────────────────────
    const overlay = document.createElement('div')
    overlay.id = DIALOG_ID
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.setAttribute('aria-label', 'Redimensionar imagen')

    overlay.innerHTML = `
<div class="he-rd-backdrop"></div>
<div class="he-rd-box">
  <div class="he-rd-header">
    <span class="he-rd-title">📐 Insertar imagen</span>
    <button class="he-rd-close" aria-label="Cerrar">✕</button>
  </div>

  <div class="he-rd-body">
    <!-- Preview -->
    <div class="he-rd-preview-wrap">
      <img class="he-rd-preview-img" src="${img.src}" alt="preview"/>
    </div>

    <!-- Original info -->
    <p class="he-rd-original-info">
      Original: <strong>${img.naturalWidth} × ${img.naturalHeight} px</strong>
      &nbsp;·&nbsp; ~<strong>${originalKb} KB</strong>
    </p>

    <!-- Preset buttons -->
    <div class="he-rd-section-label">Tamaño</div>
    <div class="he-rd-presets" role="group" aria-label="Presets de tamaño">
      ${RESIZE_PRESETS.map((p, i) => `
        <button class="he-rd-preset${i === 1 ? ' he-rd-preset-active' : ''}"
                data-idx="${i}" type="button">${p.label}</button>
      `).join('')}
      <button class="he-rd-preset" data-idx="custom" type="button">Personalizado</button>
    </div>

    <!-- Custom width (hidden by default) -->
    <div class="he-rd-custom he-rd-hidden">
      <label class="he-rd-label">Ancho máximo (px)
        <input type="number" class="he-rd-custom-w" min="50" max="8000"
               value="${img.naturalWidth}" />
      </label>
    </div>

    <!-- Quality slider -->
    <div class="he-rd-section-label">Calidad
      <span class="he-rd-quality-val">82%</span>
    </div>
    <input type="range" class="he-rd-quality-slider" min="10" max="100" value="82" />

    <!-- Format selector -->
    <div class="he-rd-section-label">Formato de salida</div>
    <div class="he-rd-formats" role="group" aria-label="Formato">
      <button class="he-rd-fmt he-rd-fmt-active" data-fmt="image/jpeg" type="button">JPEG</button>
      <button class="he-rd-fmt" data-fmt="image/png"  type="button">PNG</button>
      <button class="he-rd-fmt" data-fmt="image/webp" type="button">WebP</button>
    </div>

    <!-- Result info -->
    <div class="he-rd-result-info">
      <span class="he-rd-result-dims">—</span>
      &nbsp;·&nbsp; ~<span class="he-rd-result-size">—</span> KB
    </div>
  </div>

  <div class="he-rd-footer">
    <button class="he-rd-btn-cancel" type="button">Cancelar</button>
    <button class="he-rd-btn-insert" type="button">Insertar imagen</button>
  </div>
</div>`

    injectStyles()
    document.body.appendChild(overlay)

    // ── Refs ───────────────────────────────────────────────────────────────
    const presetBtns   = overlay.querySelectorAll<HTMLButtonElement>('.he-rd-preset')
    const customWrap   = overlay.querySelector<HTMLDivElement>('.he-rd-custom')!
    const customWInput = overlay.querySelector<HTMLInputElement>('.he-rd-custom-w')!
    const qualitySlider= overlay.querySelector<HTMLInputElement>('.he-rd-quality-slider')!
    const qualityVal   = overlay.querySelector<HTMLSpanElement>('.he-rd-quality-val')!
    const fmtBtns      = overlay.querySelectorAll<HTMLButtonElement>('.he-rd-fmt')
    const dimsEl       = overlay.querySelector<HTMLSpanElement>('.he-rd-result-dims')!
    const sizeEl       = overlay.querySelector<HTMLSpanElement>('.he-rd-result-size')!
    const previewImg   = overlay.querySelector<HTMLImageElement>('.he-rd-preview-img')!

    // ── Update preview ─────────────────────────────────────────────────────
    function updatePreview() {
      const maxW = useCustom
        ? Math.min(8000, Math.max(50, parseInt(customWInput.value) || img.naturalWidth))
        : RESIZE_PRESETS[selectedPresetIdx].maxWidth
      const q = quality / 100

      currentResult = processImage(img, maxW, q, outputFormat)
      previewImg.src   = currentResult.dataUrl
      dimsEl.textContent = `${currentResult.width} × ${currentResult.height} px`
      sizeEl.textContent = String(currentResult.sizeKb)
    }

    // Initial render
    updatePreview()

    // ── Preset click ───────────────────────────────────────────────────────
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        presetBtns.forEach((b) => b.classList.remove('he-rd-preset-active'))
        btn.classList.add('he-rd-preset-active')

        if (btn.dataset.idx === 'custom') {
          useCustom = true
          customWrap.classList.remove('he-rd-hidden')
        } else {
          useCustom = false
          selectedPresetIdx = parseInt(btn.dataset.idx!)
          customWrap.classList.add('he-rd-hidden')
        }
        updatePreview()
      })
    })

    // ── Custom width ───────────────────────────────────────────────────────
    customWInput.addEventListener('input', updatePreview)

    // ── Quality slider ─────────────────────────────────────────────────────
    qualitySlider.addEventListener('input', () => {
      quality = parseInt(qualitySlider.value)
      qualityVal.textContent = `${quality}%`
      updatePreview()
    })

    // ── Format buttons ─────────────────────────────────────────────────────
    fmtBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        fmtBtns.forEach((b) => b.classList.remove('he-rd-fmt-active'))
        btn.classList.add('he-rd-fmt-active')
        outputFormat = btn.dataset.fmt as typeof outputFormat
        updatePreview()
      })
    })

    // ── Close / cancel ─────────────────────────────────────────────────────
    const cleanup = () => document.removeEventListener('keydown', onKey)
    const closeDialog = () => { cleanup(); overlay.remove(); resolve(null) }

    overlay.querySelector('.he-rd-close')!.addEventListener('click', closeDialog)
    overlay.querySelector('.he-rd-btn-cancel')!.addEventListener('click', closeDialog)
    overlay.querySelector('.he-rd-backdrop')!.addEventListener('click', closeDialog)

    // ESC to close
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDialog() }
    document.addEventListener('keydown', onKey)

    // ── Insert ─────────────────────────────────────────────────────────────
    overlay.querySelector('.he-rd-btn-insert')!.addEventListener('click', () => {
      cleanup(); overlay.remove()
      resolve(currentResult?.dataUrl ?? null)
    })
  })
}

// ── Styles (injected once) ────────────────────────────────────────────────────
let stylesInjected = false
function injectStyles() {
  if (stylesInjected) return
  stylesInjected = true

  const style = document.createElement('style')
  style.textContent = `
/* ── He Resize Dialog ── */
#he-resize-dialog {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
}
.he-rd-backdrop {
  position: absolute; inset: 0;
  background: rgba(0,0,0,.45);
  backdrop-filter: blur(2px);
}
.he-rd-box {
  position: relative; z-index: 1;
  background: #fff; border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0,0,0,.25);
  width: min(480px, 95vw);
  max-height: 90vh; overflow-y: auto;
  display: flex; flex-direction: column;
}
.he-rd-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px 12px;
  border-bottom: 1px solid #e5e7eb;
}
.he-rd-title { font-weight: 700; font-size: 15px; color: #111827; }
.he-rd-close {
  background: none; border: none; cursor: pointer;
  color: #6b7280; font-size: 16px; line-height: 1; padding: 4px;
  border-radius: 4px; transition: background .15s;
}
.he-rd-close:hover { background: #f3f4f6; color: #111827; }

.he-rd-body { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; }

.he-rd-preview-wrap {
  width: 100%; height: 160px;
  background: repeating-conic-gradient(#e5e7eb 0% 25%, #f9fafb 0% 50%) 0 0 / 16px 16px;
  border-radius: 8px; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  border: 1px solid #e5e7eb;
}
.he-rd-preview-img {
  max-width: 100%; max-height: 160px;
  object-fit: contain; display: block;
}

.he-rd-original-info { margin: 0; color: #6b7280; font-size: 13px; }

.he-rd-section-label {
  font-size: 12px; font-weight: 600; color: #374151;
  text-transform: uppercase; letter-spacing: .04em;
  display: flex; align-items: center; justify-content: space-between;
}

.he-rd-presets { display: flex; flex-wrap: wrap; gap: 6px; }
.he-rd-preset {
  padding: 5px 12px; border: 1px solid #d1d5db;
  border-radius: 6px; background: #fff; cursor: pointer;
  font-size: 13px; color: #374151; transition: all .15s;
}
.he-rd-preset:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff; }
.he-rd-preset-active { border-color: #2563eb !important; background: #eff6ff !important; color: #2563eb !important; font-weight: 600; }

.he-rd-custom { display: flex; flex-direction: column; gap: 4px; }
.he-rd-hidden { display: none !important; }
.he-rd-label { font-size: 13px; color: #374151; display: flex; flex-direction: column; gap: 4px; }
.he-rd-custom-w {
  padding: 6px 10px; border: 1px solid #d1d5db; border-radius: 6px;
  font-size: 14px; width: 120px; outline: none;
}
.he-rd-custom-w:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.12); }

.he-rd-quality-slider {
  width: 100%; accent-color: #2563eb; cursor: pointer; height: 4px;
}

.he-rd-formats { display: flex; gap: 6px; }
.he-rd-fmt {
  padding: 5px 14px; border: 1px solid #d1d5db;
  border-radius: 6px; background: #fff; cursor: pointer;
  font-size: 13px; color: #374151; transition: all .15s;
}
.he-rd-fmt:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff; }
.he-rd-fmt-active { border-color: #2563eb !important; background: #eff6ff !important; color: #2563eb !important; font-weight: 600; }

.he-rd-result-info {
  background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px;
  padding: 8px 12px; font-size: 13px; color: #374151; text-align: center;
}

.he-rd-footer {
  display: flex; justify-content: flex-end; gap: 8px;
  padding: 12px 20px 16px;
  border-top: 1px solid #e5e7eb;
}
.he-rd-btn-cancel {
  padding: 8px 18px; border: 1px solid #d1d5db; border-radius: 8px;
  background: #fff; cursor: pointer; font-size: 14px; font-weight: 500;
  color: #374151; transition: all .15s;
}
.he-rd-btn-cancel:hover { border-color: #9ca3af; }
.he-rd-btn-insert {
  padding: 8px 18px; border: 1px solid #2563eb; border-radius: 8px;
  background: #2563eb; cursor: pointer; font-size: 14px; font-weight: 600;
  color: #fff; transition: all .15s;
}
.he-rd-btn-insert:hover { background: #1d4ed8; border-color: #1d4ed8; }
`
  document.head.appendChild(style)
}
