import { useId, useState } from 'react'
import { api, fileUrl } from '../api'
import type { Doc, DocumentType } from '../api'
import { uploadDocument } from '../files'
import { dateTime, DOC_TYPES, fileSize } from '../format'
import { useSubmit } from '../hooks'
import { useSession } from '../session'
import { ErrorMessage, FormModal, INPUT, LinkButton } from './ui'

const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf'

/** Two ways to add files: the phone's camera, or files and photos already on the device. */
export function FilePicker({ onFiles, disabled }: { onFiles: (files: File[]) => void; disabled?: boolean }) {
  const id = useId()
  const pick = (list: FileList | null) => {
    if (list?.length) onFiles([...list])
  }
  const button =
    'cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-600'
  return (
    <div className={`flex flex-wrap gap-2 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
      <label htmlFor={`${id}-camera`} className={button}>
        Take photo
        <input
          id={`${id}-camera`}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            pick(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
      <label htmlFor={`${id}-files`} className={button}>
        Choose files
        <input
          id={`${id}-files`}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            pick(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

export function DocTypeSelect({
  value,
  onChange,
  label = 'Document type',
}: {
  value: DocumentType
  onChange: (value: DocumentType) => void
  label?: string
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as DocumentType)}
      className={`${INPUT} w-auto`}
    >
      {(Object.keys(DOC_TYPES) as DocumentType[])
        .filter((t) => t !== 'RECEIPT')
        .map((t) => (
          <option key={t} value={t}>
            {DOC_TYPES[t]}
          </option>
        ))}
    </select>
  )
}

/** Choose a type, then take a photo or choose files. Each one is uploaded at once. */
export function DocumentUploader({
  path,
  withType,
  onUploaded,
}: {
  path: string
  withType: boolean
  onUploaded: () => void
}) {
  const [type, setType] = useState<DocumentType>('AADHAAR')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function upload(files: File[]) {
    setError('')
    const failed: string[] = []
    for (const [i, file] of files.entries()) {
      setBusy(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : 'Uploading…')
      try {
        await uploadDocument(path, file, withType ? type : undefined)
      } catch (e) {
        failed.push(`${file.name}: ${e instanceof Error ? e.message : 'not uploaded'}`)
      }
    }
    setBusy('')
    setError(failed.join(' '))
    onUploaded()
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {withType && <DocTypeSelect value={type} onChange={setType} />}
        <FilePicker onFiles={upload} disabled={!!busy} />
        {busy && (
          <span role="status" className="text-sm text-slate-600">
            {busy}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500">Photos (JPEG, PNG, WebP) or PDF, up to 10 MB. Photos are made smaller.</p>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  )
}

export function DocumentList({ documents, onChanged }: { documents: Doc[]; onChanged: () => void }) {
  const { isAdmin } = useSession()
  const [deleting, setDeleting] = useState<Doc>()

  if (documents.length === 0) return <p className="text-sm text-slate-500">No documents yet.</p>
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {documents.map((d) => {
          const image = d.contentType.startsWith('image/')
          return (
            <li key={d.id} className="overflow-hidden rounded-md border border-slate-200 bg-white">
              <a
                href={fileUrl(d, !image)}
                target={image ? '_blank' : undefined}
                rel="noopener"
                className="block aspect-[4/3] bg-slate-100"
                aria-label={`${image ? 'Open' : 'Download'} ${d.originalName}`}
              >
                {image ? (
                  <img src={fileUrl(d)} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-lg font-semibold text-slate-500">
                    PDF
                  </span>
                )}
              </a>
              <div className="space-y-0.5 p-2 text-xs">
                <p className="font-medium text-slate-800">{DOC_TYPES[d.docType]}</p>
                <p className="truncate text-slate-500" title={d.originalName}>
                  {d.originalName} · {fileSize(d.sizeBytes)}
                </p>
                <p className="text-slate-500">
                  {d.uploadedBy}, {dateTime(d.uploadedAt)}
                </p>
                <div className="flex gap-3 pt-1">
                  <a href={fileUrl(d, true)} className="font-medium text-brand-700 hover:underline">
                    Download
                  </a>
                  {isAdmin && (
                    <LinkButton danger onClick={() => setDeleting(d)}>
                      Delete
                    </LinkButton>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {deleting && (
        <DeleteDocument
          doc={deleting}
          onClose={() => setDeleting(undefined)}
          onDeleted={() => {
            setDeleting(undefined)
            onChanged()
          }}
        />
      )}
    </>
  )
}

function DeleteDocument({ doc, onClose, onDeleted }: { doc: Doc; onClose: () => void; onDeleted: () => void }) {
  const { busy, error, submit } = useSubmit()
  return (
    <FormModal
      title={`Delete ${DOC_TYPES[doc.docType].toLowerCase()}?`}
      submitLabel="Delete document"
      danger
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async () => {
        if (await submit(() => api(`/documents/${doc.id}`, { method: 'DELETE' }))) onDeleted()
      }}
    >
      <p className="text-sm text-slate-600 sm:col-span-2">
        {doc.originalName} is removed for good. The change history keeps a note that it was deleted.
      </p>
    </FormModal>
  )
}
