/** File attachment helpers */

const ACCEPTED = '.pdf,.xls,.xlsx,.ppt,.pptx,.txt,.doc,.docx,.csv'
const MAX_BYTES = 8 * 1024 * 1024 // 8 MB

export interface FileAttachment {
  name:    string
  size:    number
  ext:     string
  dataUrl: string
}

/** Open a native file picker and resolve with the chosen file or null */
export function pickAttachmentFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = ACCEPTED
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.click()
  })
}

/** Read a File as a base64 data URL */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload  = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/** Human-readable file size */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024)               return `${bytes} B`
  if (bytes < 1024 * 1024)        return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Pick a file, read it and return attachment data, or null on cancel / too large */
export async function loadAttachmentFile(): Promise<FileAttachment | null> {
  const file = await pickAttachmentFile()
  if (!file) return null
  if (file.size > MAX_BYTES) {
    alert(`El archivo supera el límite de ${formatFileSize(MAX_BYTES)}.\nElige un archivo más pequeño.`)
    return null
  }
  const dataUrl = await readFileAsDataUrl(file)
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return { name: file.name, size: file.size, ext, dataUrl }
}
