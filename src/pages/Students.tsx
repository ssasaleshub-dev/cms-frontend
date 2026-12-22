import { useState } from 'react'
import { loadAll, query } from '../api'
import type { Agent, College, Page, StudentRow } from '../api'
import {
  Button,
  ButtonLink,
  Cell,
  ErrorMessage,
  FilterBar,
  FilterInput,
  FilterSelect,
  PageHeader,
  Pager,
  Table,
  TextLink,
} from '../components/ui'
import { downloadCsv } from '../files'
import { date, money } from '../format'
import { useDebounced, useFilters, useLoad } from '../hooks'

const KEYS = ['q', 'collegeId', 'courseId', 'agentId', 'from', 'to'] as const

export default function Students() {
  const { values, page, set } = useFilters(KEYS)
  const q = useDebounced(values.q)
  const params = { ...values, q }
  const { data, error } = useLoad<Page<StudentRow>>(`/students${query({ ...params, page })}`)
  const colleges = useLoad<College[]>('/colleges')
  const agents = useLoad<Agent[]>('/agents')
  const courses = colleges.data?.find((c) => String(c.id) === values.collegeId)?.courses ?? []
  const [exporting, setExporting] = useState('')
  const filtered = Object.values(values).some(Boolean)

  async function exportCsv() {
    setExporting('Preparing…')
    try {
      const rows = await loadAll<StudentRow>('/students', params)
      downloadCsv(
        `admissions-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Admission date', 'Student', "Father's name", 'Phone', 'Application no', 'College', 'Course', 'Agent', 'Total fee', 'Collected', 'Paid to college', 'Balance due'],
        rows.map((s) => [s.admissionDate, s.name, s.fatherName, s.phone, s.applicationNo, s.collegeName, s.courseName, s.agentName, s.totalFee, s.collected, s.paidToCollege, s.balance]),
      )
      setExporting('')
    } catch (e) {
      setExporting(e instanceof Error ? e.message : 'Export failed')
    }
  }

  return (
    <>
      <PageHeader title="Admissions">
        <Button variant="secondary" onClick={exportCsv} disabled={exporting === 'Preparing…'}>
          {exporting === 'Preparing…' ? exporting : 'Export to Excel'}
        </Button>
        <ButtonLink to="/students/new">+ New admission</ButtonLink>
      </PageHeader>
      <FilterBar>
        <FilterInput
          label="Search"
          type="search"
          placeholder="Name, father, phone or application no"
          value={values.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <FilterSelect label="College" value={values.collegeId} onChange={(e) => set({ collegeId: e.target.value, courseId: '' })}>
          <option value="">All colleges</option>
          {colleges.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label="Course"
          value={values.courseId}
          disabled={!values.collegeId}
          onChange={(e) => set({ courseId: e.target.value })}
        >
          <option value="">{values.collegeId ? 'All courses' : 'Choose a college first'}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Agent" value={values.agentId} onChange={(e) => set({ agentId: e.target.value })}>
          <option value="">All agents</option>
          {agents.data?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </FilterSelect>
        <FilterInput label="Admitted from" type="date" value={values.from} onChange={(e) => set({ from: e.target.value })} />
        <FilterInput label="Admitted to" type="date" value={values.to} onChange={(e) => set({ to: e.target.value })} />
        {filtered && (
          <div className="flex items-end">
            <Button variant="secondary" onClick={() => set({ q: '', collegeId: '', courseId: '', agentId: '', from: '', to: '' })}>
              Clear filters
            </Button>
          </div>
        )}
      </FilterBar>
      <ErrorMessage>{error || colleges.error || (exporting !== 'Preparing…' && exporting)}</ErrorMessage>
      <Table
        columns={['Admitted', 'Student', 'College and course', 'Agent', 'Total fee', 'Collected', 'Balance due']}
        loading={!data}
        empty={filtered ? 'No admissions match these filters.' : 'No admissions yet. Add the first one with New admission.'}
      >
        {(data?.items ?? []).map((s) => (
          <tr key={s.id}>
            <Cell main={<span className="whitespace-nowrap">{date(s.admissionDate)}</span>} sub={s.applicationNo} />
            <Cell
              main={<TextLink to={`/students/${s.id}`}>{s.name}</TextLink>}
              sub={[s.fatherName && `S/o ${s.fatherName}`, s.phone].filter(Boolean).join(', ')}
            />
            <Cell main={s.collegeName} sub={s.courseName} />
            <Cell main={s.agentName ?? <span className="text-slate-400">Direct</span>} />
            <Cell main={s.totalFee == null ? null : <span className="tabular-nums">{money(s.totalFee)}</span>} />
            <Cell main={<span className="tabular-nums">{money(s.collected)}</span>} />
            <Cell
              main={
                s.balance == null ? null : (
                  <span className={`tabular-nums ${s.balance > 0 ? 'font-medium text-amber-800' : 'text-green-800'}`}>
                    {money(s.balance)}
                  </span>
                )
              }
            />
          </tr>
        ))}
      </Table>
      {data && <Pager {...data} onPage={(p) => set({ page: String(p) })} />}
    </>
  )
}
