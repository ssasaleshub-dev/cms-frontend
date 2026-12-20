import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, query } from '../api'
import type { Agent, CommissionStatus, CommissionTotal, Page, Student } from '../api'
import { Badge, Button, Card, Cell, ErrorMessage, FormModal, PageHeader, Pager, Stat, Table } from '../components/ui'
import { money } from '../format'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'
import AgentForm from './AgentForm'
import { CommissionTable } from './Commissions'

export default function AgentDetail() {
  const { id } = useParams()
  // The key starts fresh when moving from one agent to another
  return <AgentPage key={id} id={Number(id)} />
}

function AgentPage({ id }: { id: number }) {
  const { isAdmin } = useSession()
  const navigate = useNavigate()
  const [studentPage, setStudentPage] = useState(0)
  const [dialog, setDialog] = useState<'edit' | 'delete'>()
  const agent = useLoad<Agent>(`/agents/${id}`)
  const totals = useLoad<CommissionTotal[]>(`/commissions/totals${query({ agentId: id })}`)
  const students = useLoad<Page<Student>>(`/students${query({ agentId: id, page: studentPage, size: 10 })}`)
  const { busy, error, submit } = useSubmit()

  if (agent.error) return <ErrorMessage>{agent.error}</ErrorMessage>
  if (!agent.data) return <p className="text-slate-500">Loading…</p>
  const a = agent.data
  const amount = (s: CommissionStatus) => money(totals.data?.find((t) => t.status === s)?.amount ?? 0)

  const details = [
    ['Company', a.company],
    ['Email', a.email],
    ['Phone', a.phone],
    ['Address', a.address],
    ['Commission rate', `${a.commissionRate}%`],
    ['Notes', a.notes],
  ]

  return (
    <div className="space-y-6">
      <div>
        <Link to="/agents" className="text-sm text-brand-700 hover:underline">
          Back to agents
        </Link>
        <PageHeader title={a.name}>
          <div className="flex items-center gap-3">
            <Badge status={a.active ? 'ACTIVE' : 'INACTIVE'} />
            <Button variant="secondary" onClick={() => setDialog('edit')}>
              Edit
            </Button>
            {isAdmin && (
              <Button variant="secondary" onClick={() => setDialog('delete')}>
                Delete
              </Button>
            )}
          </div>
        </PageHeader>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Awaiting approval" value={amount('PENDING')} />
          <Stat label="Ready to pay" value={amount('APPROVED')} />
          <Stat label="Paid" value={amount('PAID')} />
        </div>
      </div>
      <ErrorMessage>{totals.error || students.error}</ErrorMessage>
      <Card title="Details">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          {details.map(([name, value]) => (
            <div key={name}>
              <dt className="text-slate-500">{name}</dt>
              <dd className="mt-0.5 break-words whitespace-pre-wrap">{value ?? '-'}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <section>
        <h2 className="mb-3 font-semibold">Students</h2>
        <Table columns={['Student', 'Course', 'Fee', 'Status']} loading={!students.data} empty="No students from this agent yet.">
          {(students.data?.items ?? []).map((s) => (
            <tr key={s.id}>
              <Cell main={<span className="font-medium">{s.name}</span>} sub={s.email} />
              <Cell main={s.course} sub={s.institution} />
              <Cell main={<span className="tabular-nums">{money(s.fee)}</span>} />
              <Cell main={<Badge status={s.status} />} />
            </tr>
          ))}
        </Table>
        {students.data && <Pager {...students.data} onPage={setStudentPage} />}
      </section>
      <section>
        <h2 className="mb-3 font-semibold">Commissions</h2>
        <CommissionTable agentId={id} onChanged={totals.reload} />
      </section>
      {dialog === 'edit' && (
        <AgentForm
          agent={a}
          onClose={() => setDialog(undefined)}
          onSaved={() => {
            setDialog(undefined)
            agent.reload()
          }}
        />
      )}
      {dialog === 'delete' && (
        <FormModal
          title={`Delete ${a.name}?`}
          submitLabel="Delete agent"
          danger
          busy={busy}
          error={error}
          onClose={() => setDialog(undefined)}
          onSubmit={async () => {
            if (await submit(() => api(`/agents/${id}`, { method: 'DELETE' }))) navigate('/agents')
          }}
        >
          <p className="text-sm text-slate-600 sm:col-span-2">
            This permanently removes the agent's details. Agents with students or commissions cannot be deleted.
          </p>
        </FormModal>
      )}
    </div>
  )
}
