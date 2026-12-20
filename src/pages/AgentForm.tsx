import { api } from '../api'
import type { Agent } from '../api'
import { Field, FormModal, NotesField, SelectField } from '../components/ui'
import { useSubmit } from '../hooks'

export default function AgentForm({
  agent,
  onClose,
  onSaved,
}: {
  agent?: Agent
  onClose: () => void
  onSaved: () => void
}) {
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
      <Field label="Email" name="email" type="email" maxLength={190} defaultValue={agent?.email ?? ''} error={fields.email} />
      <Field label="Phone" name="phone" type="tel" maxLength={40} defaultValue={agent?.phone ?? ''} error={fields.phone} />
      <Field
        label="Commission rate (%)"
        name="commissionRate"
        type="number"
        min="0"
        max="100"
        step="0.01"
        required
        defaultValue={agent?.commissionRate}
        hint="Applies to new commissions only"
        error={fields.commissionRate}
      />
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
      <NotesField defaultValue={agent?.notes} error={fields.notes} />
    </FormModal>
  )
}
