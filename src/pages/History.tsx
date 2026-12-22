import { useState } from 'react'
import { query } from '../api'
import type { AuditEntry, Page } from '../api'
import { Badge, ErrorMessage, FilterBar, FilterInput, FilterSelect, PageHeader, Pager } from '../components/ui'
import { dateTime, label } from '../format'
import { useDebounced, useFilters, useLoad } from '../hooks'

const TYPES = ['STUDENT', 'PAYMENT', 'DOCUMENT', 'COLLEGE', 'COURSE', 'AGENT', 'ACCOUNT', 'USER']

const TONES: Record<string, 'green' | 'red' | 'amber' | 'sky' | 'slate'> = {
  CREATE: 'green',
  UPLOAD: 'green',
  UPDATE: 'sky',
  CANCEL: 'red',
  DELETE: 'red',
  LOGIN_FAILED: 'amber',
  PASSWORD: 'amber',
}

type Data = Record<string, unknown>

function parse(text: string | null): Data | null {
  if (!text) return null
  try {
    return JSON.parse(text) as Data
  } catch {
    return null
  }
}

const show = (value: unknown) => (value == null || value === '' ? '-' : String(value))

/** The fields that changed, or all fields of something added or removed. */
function Changes({ entry }: { entry: AuditEntry }) {
  const before = parse(entry.beforeData)
  const after = parse(entry.afterData)
  if (!before && !after) return null
  const keys = Object.keys(after ?? before ?? {}).filter(
    (k) => !before || !after || JSON.stringify(before[k]) !== JSON.stringify(after[k]),
  )
  if (keys.length === 0) return <p className="text-xs text-slate-500">Saved without changes.</p>
  return (
    <table className="mt-2 w-full text-xs">
      <thead className="text-left text-slate-500">
        <tr>
          <th className="py-1 pr-3 font-medium">Field</th>
          {before && <th className="py-1 pr-3 font-medium">Before</th>}
          {after && <th className="py-1 font-medium">After</th>}
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => (
          <tr key={k} className="border-t border-slate-100 align-top">
            <td className="py-1 pr-3 text-slate-600">{k}</td>
            {before && <td className="py-1 pr-3 break-all">{show(before[k])}</td>}
            {after && <td className="py-1 break-all">{show(after[k])}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function History() {
  const { values, page, set } = useFilters(['q', 'entityType', 'from', 'to'] as const)
  const q = useDebounced(values.q)
  const { data, error } = useLoad<Page<AuditEntry>>(`/audit${query({ ...values, q, page })}`)
  const [open, setOpen] = useState<number>()

  return (
    <>
      <PageHeader title="History" />
      <p className="mb-4 max-w-2xl text-sm text-slate-600">
        Every change and sign-in, with who made it and when. Nobody can change or delete these entries, not even an
        admin.
      </p>
      <FilterBar>
        <FilterInput label="Search" type="search" placeholder="User or description" value={values.q} onChange={(e) => set({ q: e.target.value })} />
        <FilterSelect label="About" value={values.entityType} onChange={(e) => set({ entityType: e.target.value })}>
          <option value="">Everything</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {label(t)}
            </option>
          ))}
        </FilterSelect>
        <FilterInput label="From" type="date" value={values.from} onChange={(e) => set({ from: e.target.value })} />
        <FilterInput label="To" type="date" value={values.to} onChange={(e) => set({ to: e.target.value })} />
      </FilterBar>
      <ErrorMessage>{error}</ErrorMessage>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {!data && <li className="px-4 py-12 text-center text-slate-500">Loading…</li>}
        {data?.items.length === 0 && <li className="px-4 py-12 text-center text-slate-500">Nothing found.</li>}
        {data?.items.map((e) => {
          const hasData = !!(e.beforeData || e.afterData)
          return (
            <li key={e.id} className="px-4 py-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <Badge tone={TONES[e.action] ?? 'slate'}>{label(e.action)}</Badge>{' '}
                  <span className="font-medium">{e.summary}</span>
                  <p className="text-xs text-slate-500">
                    {e.username ?? 'Unknown user'}, {dateTime(e.createdAt)}
                  </p>
                </div>
                {hasData && (
                  <button
                    type="button"
                    className="text-sm font-medium text-brand-700 hover:underline"
                    aria-expanded={open === e.id}
                    onClick={() => setOpen(open === e.id ? undefined : e.id)}
                  >
                    {open === e.id ? 'Hide details' : 'Details'}
                  </button>
                )}
              </div>
              {open === e.id && <Changes entry={e} />}
            </li>
          )
        })}
      </ul>
      {data && <Pager {...data} onPage={(p) => set({ page: String(p) })} />}
    </>
  )
}
