/**
 * Image upload utilities: reads a File, resizes using Canvas,
 * and returns a base64 data-URL ready to embed in the editor.
 */

export interface ResizePreset {
  label: string
  maxWidth: number
  quality: number
}

export interface ResizeResult {
  dataUrl: string
  width: number
  height: number
  /** Approximate KB */
  sizeKb: number
}

export const RESIZE_PRESETS: ResizePreset[] = [
  { label: 'Original',       maxWidth: Infinity, quality: 0.92 },
  { label: 'Grande (1200px)',  maxWidth: 1200,     quality: 0.85 },
  { label: 'Mediano (800px)',  maxWidth: 800,      quality: 0.80 },
  { label: 'Pequeño (400px)', maxWidth: 400,      quality: 0.75 },
]

/** Load a File into an HTMLImageElement */
export function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`El archivo "${file.name}" no es una imagen.`))
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('No se pudo cargar la imagen.'))
      img.src = e.target!.result as string
    }
    reader.onerror = () => reject(new Error('Error al leer el archivo.'))
    reader.readAsDataURL(file)
  })
}

/** Resize (or keep original) and return a data-URL */
export function processImage(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number,
  outputFormat: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
): ResizeResult {
  let { naturalWidth: w, naturalHeight: h } = img

  // Scale down proportionally if wider than maxWidth
  if (w > maxWidth) {
    h = Math.round((h * maxWidth) / w)
    w = maxWidth
  }

  const canvas = document.createElement('canvas')
  canvas.width  = w
  canvas.height = h

  const ctx = canvas.getContext('2d')!
  // White background for transparent PNGs converted to JPEG
  if (outputFormat === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.drawImage(img, 0, 0, w, h)

  const dataUrl = canvas.toDataURL(outputFormat, quality)
  const sizeKb  = Math.round((dataUrl.length * 3) / 4 / 1024)

  return { dataUrl, width: w, height: h, sizeKb }
}

/** Open a native file picker and resolve with the selected File */
export function pickImageFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.style.display = 'none'

    let resolved = false
    const done = (file: File | null) => {
      if (resolved) return
      resolved = true
      resolve(file)
      input.remove()
    }

    // File selected
    input.addEventListener('change', () => done(input.files?.[0] ?? null))

    // Modern browsers: picker dismissed without selection
    input.addEventListener('cancel', () => done(null))

    // Fallback for older browsers: window focus fires when OS picker closes.
    // Use a timeout so the 'change' event (if a file was selected) fires first.
    const onFocus = () => setTimeout(() => done(null), 400)
    window.addEventListener('focus', onFocus, { once: true })

    document.body.appendChild(input)
    input.click()
  })
}
