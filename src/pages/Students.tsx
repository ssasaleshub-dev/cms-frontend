import { useState } from 'react'
import { Link } from 'react-router'
import { api, query } from '../api'
import type { AgentOption, Page, Student } from '../api'
import {
  Badge,
  Button,
  Cell,
  ErrorMessage,
  Field,
  Filters,
  FormModal,
  LinkButton,
  NotesField,
  PageHeader,
  Pager,
  SelectField,
  Table,
} from '../components/ui'
import { label, money, STUDENT_STATUSES } from '../format'
import { useDebounced, useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

export default function Students() {
  const { isAdmin } = useSession()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<Student | 'new'>()
  const [deleting, setDeleting] = useState<Student>()
  const q = useDebounced(search)
  const { data, error, reload } = useLoad<Page<Student>>(`/students${query({ q, status, page })}`)

  function finish() {
    setEditing(undefined)
    setDeleting(undefined)
    reload()
  }

  return (
    <>
      <PageHeader title="Students">
        <Button onClick={() => setEditing('new')}>Add student</Button>
      </PageHeader>
      <Filters
        search={search}
        onSearch={(v) => {
          setSearch(v)
          setPage(0)
        }}
        placeholder="Search name, email, phone or course"
        status={status}
        onStatus={(v) => {
          setStatus(v)
          setPage(0)
        }}
        statuses={STUDENT_STATUSES}
      />
      <ErrorMessage>{error}</ErrorMessage>
      <Table
        columns={['Student', 'Course', 'Fee', 'Agent', 'Status', 'Actions']}
        loading={!data}
        empty={q || status ? 'No students match your search.' : 'No students yet. Add your first student to get started.'}
      >
        {(data?.items ?? []).map((s) => (
          <tr key={s.id}>
            <Cell
              main={<span className="font-medium">{s.name}</span>}
              sub={[s.email, s.phone].filter(Boolean).join(', ')}
            />
            <Cell main={s.course} sub={[s.institution, s.intake].filter(Boolean).join(', ')} />
            <Cell main={<span className="tabular-nums">{money(s.fee)}</span>} />
            <Cell
              main={
                s.agentId && (
                  <Link to={`/agents/${s.agentId}`} className="text-brand-700 hover:underline">
                    {s.agentName}
                  </Link>
                )
              }
            />
            <Cell main={<Badge status={s.status} />} />
            <Cell
              main={
                <div className="flex gap-4">
                  <LinkButton aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}>
                    Edit
                  </LinkButton>
                  {isAdmin && (
                    <LinkButton danger aria-label={`Delete ${s.name}`} onClick={() => setDeleting(s)}>
                      Delete
                    </LinkButton>
                  )}
                </div>
              }
            />
          </tr>
        ))}
      </Table>
      {data && <Pager {...data} onPage={setPage} />}
      {editing && (
        <StudentForm
          student={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={finish}
        />
      )}
      {deleting && <DeleteStudent student={deleting} onClose={() => setDeleting(undefined)} onDeleted={finish} />}
    </>
  )
}

function StudentForm({
  student,
  onClose,
  onSaved,
}: {
  student?: Student
  onClose: () => void
  onSaved: () => void
}) {
  const { busy, error, fields, submit } = useSubmit()
  const agents = useLoad<AgentOption[]>('/agents/options')
  const [agentId, setAgentId] = useState(student?.agentId?.toString() ?? '')
  const options = agents.data ?? []
  const currentIsMissing = student?.agentId != null && !options.some((a) => a.id === student.agentId)

  async function save(data: FormData) {
    const body = { ...Object.fromEntries(data), agentId: agentId ? Number(agentId) : null }
    const ok = await submit(() =>
      student ? api(`/students/${student.id}`, { method: 'PUT', body }) : api('/students', { method: 'POST', body }),
    )
    if (ok) onSaved()
  }

  return (
    <FormModal
      title={student ? `Edit ${student.name}` : 'Add student'}
      busy={busy}
      error={error || agents.error}
      onClose={onClose}
      onSubmit={save}
    >
      <Field label="Full name" name="name" required maxLength={120} defaultValue={student?.name} error={fields.name} wide />
      <Field label="Email" name="email" type="email" maxLength={190} defaultValue={student?.email ?? ''} error={fields.email} />
      <Field label="Phone" name="phone" type="tel" maxLength={40} defaultValue={student?.phone ?? ''} error={fields.phone} />
      <Field label="Institution" name="institution" maxLength={160} defaultValue={student?.institution ?? ''} error={fields.institution} />
      <Field label="Course" name="course" maxLength={160} defaultValue={student?.course ?? ''} error={fields.course} />
      <Field label="Intake" name="intake" maxLength={60} placeholder="September 2027" defaultValue={student?.intake ?? ''} error={fields.intake} />
      <Field label="Country" name="country" maxLength={80} defaultValue={student?.country ?? ''} error={fields.country} />
      <Field
        label="Course fee"
        name="fee"
        type="number"
        min="0"
        step="0.01"
        required
        defaultValue={student?.fee ?? 0}
        hint="Used to calculate the agent's commission"
        error={fields.fee}
      />
      <SelectField
        label="Agent"
        value={agentId}
        onChange={(e) => setAgentId(e.target.value)}
        error={fields.agentId}
      >
        <option value="">No agent</option>
        {currentIsMissing && <option value={student.agentId!}>{student.agentName}</option>}
        {options.map((a) => (
          <option key={a.id} value={a.id}>
            {a.company ? `${a.name} (${a.company})` : a.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Status"
        name="status"
        defaultValue={student?.status ?? 'ENQUIRY'}
        hint="Enrolling a student with an agent and a fee creates the commission. Moving them back or withdrawing them cancels it if unpaid."
        error={fields.status}
        wide
      >
        {STUDENT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {label(s)}
          </option>
        ))}
      </SelectField>
      <NotesField defaultValue={student?.notes} error={fields.notes} />
    </FormModal>
  )
}

function DeleteStudent({
  student,
  onClose,
  onDeleted,
}: {
  student: Student
  onClose: () => void
  onDeleted: () => void
}) {
  const { busy, error, submit } = useSubmit()
  return (
    <FormModal
      title={`Delete ${student.name}?`}
      submitLabel="Delete student"
      danger
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async () => {
        if (await submit(() => api(`/students/${student.id}`, { method: 'DELETE' }))) onDeleted()
      }}
    >
      <p className="text-sm text-slate-600 sm:col-span-2">This permanently removes the student's details.</p>
    </FormModal>
  )
}
