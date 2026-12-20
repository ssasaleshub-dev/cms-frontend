import { useEffect, useId, useRef } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, SubmitEvent } from 'react'
import { label as statusLabel } from '../format'

const INPUT =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/30'

const BUTTONS = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTONS }) {
  return (
    <button
      type="button"
      className={`rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap disabled:opacity-50 ${BUTTONS[variant]} ${className}`}
      {...props}
    />
  )
}

/** A small text button for actions inside a table row. */
export function LinkButton({ danger, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { danger?: boolean }) {
  return (
    <button
      type="button"
      className={`text-sm font-medium hover:underline ${danger ? 'text-red-700' : 'text-brand-700'}`}
      {...props}
    />
  )
}

interface FieldInfo {
  label: string
  error?: string
  hint?: string
  wide?: boolean
  /** Hides the required star, for forms where everything is required. */
  plain?: boolean
}

function FieldShell({
  id,
  label,
  error,
  hint,
  wide,
  plain,
  required,
  children,
}: FieldInfo & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && !plain && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1 text-xs ${error ? 'text-red-700' : 'text-slate-500'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

export function Field({ label, error, hint, wide, plain, ...props }: FieldInfo & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldShell {...{ id, label, error, hint, wide, plain }} required={props.required}>
      <input
        id={id}
        className={INPUT}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...props}
      />
    </FieldShell>
  )
}

export function SelectField({
  label,
  error,
  hint,
  wide,
  ...props
}: FieldInfo & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldShell {...{ id, label, error, hint, wide }} required={props.required}>
      <select
        id={id}
        className={INPUT}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...props}
      />
    </FieldShell>
  )
}

export function NotesField({ defaultValue, error }: { defaultValue?: string | null; error?: string }) {
  const id = useId()
  return (
    <FieldShell id={id} label="Notes" error={error} wide>
      <textarea
        id={id}
        name="notes"
        rows={3}
        maxLength={2000}
        className={INPUT}
        defaultValue={defaultValue ?? ''}
      />
    </FieldShell>
  )
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {children}
    </p>
  )
}

export function FormModal({
  title,
  submitLabel = 'Save',
  danger,
  busy,
  error,
  onClose,
  onSubmit,
  children,
}: {
  title: string
  submitLabel?: string
  danger?: boolean
  busy: boolean
  error: string
  onClose: () => void
  onSubmit: (data: FormData) => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit(new FormData(e.currentTarget))
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-lg p-0 shadow-xl backdrop:bg-slate-900/50"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[90vh] flex-col">
        <h2 id={titleId} className="border-b border-slate-200 px-6 py-4 text-lg font-semibold">
          {title}
        </h2>
        <div className="grid gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">{children}</div>
        <div className="space-y-3 border-t border-slate-200 px-6 py-4">
          <ErrorMessage>{error}</ErrorMessage>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={busy}>
              {busy ? 'Please wait…' : submitLabel}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  )
}

const BADGES: Record<string, string> = {
  ENQUIRY: 'bg-slate-100 text-slate-700',
  APPLIED: 'bg-sky-100 text-sky-800',
  OFFERED: 'bg-violet-100 text-violet-800',
  ENROLLED: 'bg-teal-100 text-teal-800',
  COMPLETED: 'bg-green-100 text-green-800',
  WITHDRAWN: 'bg-red-100 text-red-800',
  PENDING: 'bg-amber-100 text-amber-900',
  APPROVED: 'bg-sky-100 text-sky-800',
  PAID: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-100 text-slate-600',
  ACTIVE: 'bg-green-100 text-green-800',
  INACTIVE: 'bg-slate-100 text-slate-600',
}

export function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGES[status]}`}>
      {statusLabel(status)}
    </span>
  )
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children}
    </div>
  )
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      {title && <h2 className="mb-4 font-semibold">{title}</h2>}
      {children}
    </section>
  )
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  )
}

export function Filters({
  search,
  onSearch,
  placeholder,
  status,
  onStatus,
  statuses,
}: {
  search: string
  onSearch: (value: string) => void
  placeholder: string
  status?: string
  onStatus?: (value: string) => void
  statuses?: string[]
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      <input
        type="search"
        aria-label="Search"
        placeholder={placeholder}
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        className={`${INPUT} sm:max-w-sm`}
      />
      {statuses && (
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => onStatus?.(e.target.value)}
          className={`${INPUT} sm:max-w-44`}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

/** A table that scrolls sideways on small screens. Rows are <tr> elements with <Cell>s. */
export function Table({
  columns,
  empty,
  loading,
  children,
}: {
  columns: string[]
  empty: string
  loading: boolean
  children: ReactNode[]
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {children.length > 0 ? (
            children
          ) : (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-500">
                {loading ? 'Loading…' : empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function Cell({ main, sub }: { main: ReactNode; sub?: ReactNode }) {
  return (
    <td className="px-4 py-3 align-top">
      {main || <span className="text-slate-400">-</span>}
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </td>
  )
}

export function Pager({
  page,
  pages,
  total,
  onPage,
}: {
  page: number
  pages: number
  total: number
  onPage: (page: number) => void
}) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span>{total === 1 ? '1 record' : `${total} records`}</span>
      {pages > 1 && (
        <div className="flex items-center gap-3">
          <Button variant="secondary" disabled={page === 0} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <span>
            Page {page + 1} of {pages}
          </span>
          <Button variant="secondary" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
