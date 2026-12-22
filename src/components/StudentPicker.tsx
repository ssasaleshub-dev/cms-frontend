import { useId, useState } from 'react'
import { query } from '../api'
import type { Page, StudentRow } from '../api'
import { useDebounced, useLoad } from '../hooks'
import { INPUT } from './ui'

/** Finds a student by name, father's name, phone or application number. */
export default function StudentPicker({
  value,
  onChange,
  required,
  error,
}: {
  value: StudentRow | null
  onChange: (student: StudentRow | null) => void
  required?: boolean
  error?: string
}) {
  const id = useId()
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const results = useLoad<Page<StudentRow>>(q && !value ? `/students${query({ q, size: 8 })}` : null)

  return (
    <div className="sm:col-span-2">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        Student
        {required && <span className="text-red-600"> *</span>}
      </label>
      {value ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-brand-600 bg-brand-100/40 px-3 py-2 text-sm">
          <div>
            <p className="font-medium">{value.name}</p>
            <p className="text-xs text-slate-600">
              {[value.collegeName, value.courseName, value.agentName && `Agent: ${value.agentName}`]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
          <button
            type="button"
            className="text-sm font-medium text-brand-700 hover:underline"
            onClick={() => {
              onChange(null)
              setSearch('')
            }}
          >
            Change
          </button>
        </div>
      ) : (
        <>
          <input
            id={id}
            type="search"
            className={INPUT}
            placeholder="Type a name, phone or application number"
            value={search}
            autoComplete="off"
            aria-invalid={!!error}
            onChange={(e) => setSearch(e.target.value)}
          />
          {q && (
            <ul className="mt-1 max-h-64 overflow-y-auto rounded-md border border-slate-200 bg-white text-sm shadow-sm">
              {!results.data && <li className="px-3 py-2 text-slate-500">Searching…</li>}
              {results.data?.items.length === 0 && <li className="px-3 py-2 text-slate-500">No student found.</li>}
              {results.data?.items.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 focus:bg-slate-50"
                    onClick={() => onChange(s)}
                  >
                    <span className="font-medium">{s.name}</span>
                    {s.fatherName && <span className="text-slate-500"> S/o {s.fatherName}</span>}
                    <span className="block text-xs text-slate-500">
                      {[s.collegeName, s.phone, s.applicationNo].filter(Boolean).join(', ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  )
}
