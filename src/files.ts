import { api } from './api'
import type { Doc, DocumentType } from './api'

const MAX_SIDE = 1800

/**
 * Makes phone photos smaller before upload, and turns formats the server does not take, such
 * as iPhone HEIC photos where the browser can read them, into JPEG. Other files are unchanged.
 */
export async function prepareFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // The browser cannot read it, so let the server say whether it is accepted
    return file
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
  const accepted = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  if (!blob || (accepted && blob.size >= file.size)) return file
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`, { type: 'image/jpeg' })
}

type CsvValue = string | number | null | undefined

/** Saves rows as a CSV file that Excel opens with the right characters. */
export function downloadCsv(name: string, header: string[], rows: CsvValue[][]) {
  const cell = (value: CsvValue) => {
    if (value == null) return ''
    if (typeof value === 'number') return String(value)
    // A leading = + - or @ would make a spreadsheet run the text as a formula
    const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  const csv = [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

/** Uploads one file to a student or a payment. */
export async function uploadDocument(path: string, file: File, docType?: DocumentType) {
  const form = new FormData()
  form.set('file', await prepareFile(file))
  if (docType) form.set('docType', docType)
  return api<Doc>(path, { method: 'POST', body: form })
}
