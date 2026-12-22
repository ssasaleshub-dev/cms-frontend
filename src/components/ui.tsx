import { useEffect, useId, useRef } from 'react'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  SubmitEvent,
  TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router'
import { money } from '../format'

export const INPUT =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/30 disabled:bg-slate-100'

const BUTTONS = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  accent: 'bg-accent text-brand-950 hover:brightness-95',
}

type Variant = keyof typeof BUTTONS

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap disabled:opacity-50 ${BUTTONS[variant]} ${className}`}
      {...props}
    />
  )
}

/** A link that looks like a button. */
export function ButtonLink({
  to,
  variant = 'primary',
  className = '',
  children,
}: {
  to: string
  variant?: Variant
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className={`inline-block rounded-md px-4 py-2 text-center text-sm font-medium whitespace-nowrap ${BUTTONS[variant]} ${className}`}
    >
      {children}
    </Link>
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

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="font-medium text-brand-700 hover:underline">
      {children}
    </Link>
  )
}

interface FieldInfo {
  label: string
  error?: string
  hint?: ReactNode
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

export function TextAreaField({
  label,
  error,
  hint,
  wide = true,
  ...props
}: FieldInfo & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <FieldShell {...{ id, label, error, hint, wide }} required={props.required}>
      <textarea
        id={id}
        rows={3}
        className={INPUT}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...props}
      />
    </FieldShell>
  )
}

/** A row of options where exactly one is chosen, shown as buttons. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  wide,
}: {
  label: string
  value: T | ''
  options: { value: T; label: string; hint?: string }[]
  onChange: (value: T) => void
  wide?: boolean
}) {
  const name = useId()
  return (
    <fieldset className={wide ? 'sm:col-span-2' : ''}>
      <legend className="mb-1 text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer rounded-md border px-3 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-brand-600 ${
              value === o.value
                ? 'border-brand-700 bg-brand-700 font-medium text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
            {o.hint && <span className="sr-only">: {o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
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

export function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{children}</p>
}

function useModal() {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return ref
}

const DIALOG = 'm-auto w-[calc(100%-2rem)] max-w-2xl rounded-lg p-0 shadow-xl backdrop:bg-slate-900/50'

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
  const ref = useModal()
  const titleId = useId()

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
      className={DIALOG}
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

/** A dialog that only shows information, with its own actions. */
export function Modal({
  title,
  onClose,
  actions,
  children,
}: {
  title: string
  onClose: () => void
  actions?: ReactNode
  children: ReactNode
}) {
  const ref = useModal()
  const titleId = useId()
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className={DIALOG}
    >
      <div className="flex max-h-[90vh] flex-col">
        <h2 id={titleId} className="border-b border-slate-200 px-6 py-4 text-lg font-semibold">
          {title}
        </h2>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 px-6 py-4">
          {actions}
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </dialog>
  )
}

const TONES = {
  green: 'bg-green-100 text-green-800',
  red: 'bg-red-100 text-red-800',
  amber: 'bg-amber-100 text-amber-900',
  sky: 'bg-sky-100 text-sky-800',
  slate: 'bg-slate-100 text-slate-600',
}

export function Badge({ tone = 'slate', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  )
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge tone={active ? 'green' : 'slate'}>{active ? 'Active' : 'Inactive'}</Badge>
}

/** An amount, green when money came in and red when it went out. */
export function Amount({ value, flow, strike }: { value: number; flow?: 'IN' | 'OUT' | 'TRANSFER'; strike?: boolean }) {
  const color = flow === 'IN' ? 'text-green-800' : flow === 'OUT' ? 'text-red-700' : ''
  const sign = flow === 'IN' ? '+ ' : flow === 'OUT' ? '− ' : ''
  return (
    <span className={`tabular-nums whitespace-nowrap ${strike ? 'text-slate-400 line-through' : color}`}>
      {sign}
      {money(value)}
    </span>
  )
}

export function PageHeader({ title, back, children }: { title: string; back?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {back && <div className="mb-2 text-sm">{back}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  )
}

export function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({
  label,
  value,
  note,
  tone,
}: {
  label: string
  value: ReactNode
  note?: ReactNode
  tone?: 'good' | 'bad'
}) {
  const color = tone === 'good' ? 'text-green-800' : tone === 'bad' ? 'text-red-700' : ''
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
      <p className="text-sm text-slate-600">{label}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${color}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  )
}

/** Label and value pairs, for detail pages. */
export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([term, value]) => (
        <div key={term}>
          <dt className="text-slate-500">{term}</dt>
          <dd className="font-medium break-words">{value || <span className="font-normal text-slate-400">-</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A row of filters above a list. */
export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
}

export function FilterInput({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <input className={`${INPUT} mt-1`} {...props} />
    </label>
  )
}

export function FilterSelect({ label, ...props }: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <select className={`${INPUT} mt-1`} {...props} />
    </label>
  )
}

/** A table that scrolls sideways on small screens. Rows are <tr> elements with <Cell>s. */
export function Table({
  columns,
  empty,
  loading,
  footer,
  children,
}: {
  columns: string[]
  empty: string
  loading: boolean
  footer?: ReactNode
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
        {footer && children.length > 0 && (
          <tfoot className="border-t border-slate-200 bg-slate-50 font-medium">{footer}</tfoot>
        )}
      </table>
    </div>
  )
}

export function Cell({ main, sub, right }: { main: ReactNode; sub?: ReactNode; right?: boolean }) {
  return (
    <td className={`px-4 py-3 align-top ${right ? 'text-right' : ''}`}>
      {main ?? <span className="text-slate-400">-</span>}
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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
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
