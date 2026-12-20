import { useState } from 'react'
import { api } from '../api'
import type { User } from '../api'
import {
  Badge,
  Button,
  Cell,
  ErrorMessage,
  Field,
  FormModal,
  LinkButton,
  PageHeader,
  SelectField,
  Table,
} from '../components/ui'
import { label } from '../format'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

type Dialog = { type: 'new' } | { type: 'edit' | 'password'; user: User }

export default function Users() {
  const session = useSession()
  const { data, error, reload } = useLoad<User[]>('/users')
  const [dialog, setDialog] = useState<Dialog>()

  return (
    <>
      <PageHeader title="Users">
        <Button onClick={() => setDialog({ type: 'new' })}>Add user</Button>
      </PageHeader>
      <ErrorMessage>{error}</ErrorMessage>
      <Table columns={['Username', 'Role', 'Status', 'Actions']} loading={!data} empty="No users.">
        {(data ?? []).map((u) => (
          <tr key={u.id}>
            <Cell main={<span className="font-medium">{u.username}</span>} />
            <Cell main={label(u.role)} />
            <Cell main={<Badge status={u.active ? 'ACTIVE' : 'INACTIVE'} />} />
            <Cell
              main={
                u.id === session.user.id ? (
                  <span className="text-slate-500">This is you</span>
                ) : (
                  <div className="flex gap-4">
                    <LinkButton aria-label={`Edit ${u.username}`} onClick={() => setDialog({ type: 'edit', user: u })}>
                      Edit
                    </LinkButton>
                    <LinkButton
                      aria-label={`Reset password for ${u.username}`}
                      onClick={() => setDialog({ type: 'password', user: u })}
                    >
                      Reset password
                    </LinkButton>
                  </div>
                )
              }
            />
          </tr>
        ))}
      </Table>
      {dialog && (
        <UserDialog
          dialog={dialog}
          onClose={() => setDialog(undefined)}
          onDone={() => {
            setDialog(undefined)
            reload()
          }}
        />
      )}
    </>
  )
}

function UserDialog({ dialog, onClose, onDone }: { dialog: Dialog; onClose: () => void; onDone: () => void }) {
  const { busy, error, fields, submit } = useSubmit()
  const user = dialog.type === 'new' ? undefined : dialog.user
  const title =
    dialog.type === 'new' ? 'Add user' : dialog.type === 'edit' ? `Edit ${user?.username}` : `Reset password for ${user?.username}`

  function send(data: FormData) {
    const body = Object.fromEntries(data)
    if (dialog.type === 'new') return api('/users', { method: 'POST', body })
    if (dialog.type === 'password') return api(`/users/${dialog.user.id}/password`, { method: 'POST', body })
    return api(`/users/${dialog.user.id}`, { method: 'PUT', body: { ...body, active: body.active === 'true' } })
  }

  return (
    <FormModal
      title={title}
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async (data) => {
        if (await submit(() => send(data))) onDone()
      }}
    >
      {dialog.type === 'new' && (
        <Field
          label="Username"
          name="username"
          required
          maxLength={40}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={fields.username}
        />
      )}
      {dialog.type !== 'password' && (
        <SelectField
          label="Role"
          name="role"
          defaultValue={user?.role ?? 'STAFF'}
          hint="Staff manage students and agents. Admins also manage commissions and users."
        >
          <option value="STAFF">Staff</option>
          <option value="ADMIN">Admin</option>
        </SelectField>
      )}
      {dialog.type === 'edit' && (
        <SelectField label="Status" name="active" defaultValue={String(user?.active)} hint="Inactive users cannot sign in">
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </SelectField>
      )}
      {dialog.type !== 'edit' && (
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={5}
          maxLength={72}
          autoComplete="new-password"
          hint={dialog.type === 'password' ? 'At least 5 characters. This signs the user out.' : 'At least 5 characters'}
          error={fields.password}
        />
      )}
    </FormModal>
  )
}
