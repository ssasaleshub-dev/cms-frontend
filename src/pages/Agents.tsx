import { useState } from 'react'
import { api } from '../api'
import type { Agent } from '../api'
import {
  ActiveBadge,
  Button,
  Cell,
  ErrorMessage,
  Field,
  FormModal,
  LinkButton,
  PageHeader,
  SelectField,
  Table,
  TextAreaField,
  TextLink,
} from '../components/ui'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

export default function Agents() {
  const { isAdmin } = useSession()
  const { data, error, reload } = useLoad<Agent[]>('/agents')
  const [editing, setEditing] = useState<Agent | 'new'>()
  const [deleting, setDeleting] = useState<Agent>()
  const done = () => {
    setEditing(undefined)
    setDeleting(undefined)
    reload()
  }

  return (
    <>
      <PageHeader title="Agents">
        <Button onClick={() => setEditing('new')}>+ Add agent</Button>
      </PageHeader>
      <ErrorMessage>{error}</ErrorMessage>
      <Table
        columns={['Agent', 'Contact', 'Status', 'Records', 'Actions']}
        loading={!data}
        empty="No agents yet. Add the people who refer students to you."
      >
        {(data ?? []).map((a) => (
          <tr key={a.id}>
            <Cell main={<span className="font-medium">{a.name}</span>} sub={a.company} />
            <Cell main={a.phone ?? a.email} sub={a.phone && a.email} />
            <Cell main={<ActiveBadge active={a.active} />} />
            <Cell
              main={
                <span className="flex gap-3">
                  <TextLink to={`/students?agentId=${a.id}`}>Admissions</TextLink>
                  <TextLink to={`/payments?agentId=${a.id}`}>Payments</TextLink>
                </span>
              }
            />
            <Cell
              main={
                <div className="flex gap-4">
                  <LinkButton aria-label={`Edit ${a.name}`} onClick={() => setEditing(a)}>
                    Edit
                  </LinkButton>
                  {isAdmin && (
                    <LinkButton danger aria-label={`Delete ${a.name}`} onClick={() => setDeleting(a)}>
                      Delete
                    </LinkButton>
                  )}
                </div>
              }
            />
          </tr>
        ))}
      </Table>
      {editing && <AgentForm agent={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} onSaved={done} />}
      {deleting && <DeleteAgent agent={deleting} onClose={() => setDeleting(undefined)} onDeleted={done} />}
    </>
  )
}

function AgentForm({ agent, onClose, onSaved }: { agent?: Agent; onClose: () => void; onSaved: () => void }) {
  const { busy, error, fields, submit } = useSubmit()

  async function save(data: FormData) {
    const body = { ...Object.fromEntries(data), active: data.get('active') === 'true' }
    const ok = await submit(() =>
      agent ? api(`/agents/${agent.id}`, { method: 'PUT', body }) : api('/agents', { method: 'POST', body }),
    )
    if (ok) onSaved()
  }

  return (
    <FormModal title={agent ? `Edit ${agent.name}` : 'Add agent'} busy={busy} error={error} onClose={onClose} onSubmit={save}>
      <Field label="Full name" name="name" required maxLength={120} defaultValue={agent?.name} error={fields.name} />
      <Field label="Company" name="company" maxLength={160} defaultValue={agent?.company ?? ''} error={fields.company} />
      <Field label="Phone" name="phone" type="tel" maxLength={20} defaultValue={agent?.phone ?? ''} error={fields.phone} />
      <Field label="Email" name="email" type="email" maxLength={190} defaultValue={agent?.email ?? ''} error={fields.email} />
      <SelectField
        label="Status"
        name="active"
        defaultValue={String(agent?.active ?? true)}
        hint="Inactive agents cannot be given new students"
      >
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </SelectField>
      <Field label="Address" name="address" maxLength={500} defaultValue={agent?.address ?? ''} error={fields.address} wide />
      <TextAreaField label="Notes" name="notes" maxLength={2000} defaultValue={agent?.notes ?? ''} error={fields.notes} />
    </FormModal>
  )
}

function DeleteAgent({ agent, onClose, onDeleted }: { agent: Agent; onClose: () => void; onDeleted: () => void }) {
  const { busy, error, submit } = useSubmit()
  return (
    <FormModal
      title={`Delete ${agent.name}?`}
      submitLabel="Delete agent"
      danger
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async () => {
        if (await submit(() => api(`/agents/${agent.id}`, { method: 'DELETE' }))) onDeleted()
      }}
    >
      <p className="text-sm text-slate-600 sm:col-span-2">
        Only possible when the agent has no admissions or payments. Otherwise mark them inactive.
      </p>
    </FormModal>
  )
}
