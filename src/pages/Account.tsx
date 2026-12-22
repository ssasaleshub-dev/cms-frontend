import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { api } from '../api'
import { Button, Card, ErrorMessage, Field, PageHeader } from '../components/ui'
import { useSubmit } from '../hooks'
import { useSession } from '../session'

export const PASSWORD_HINT = 'At least 10 characters. A short sentence is easy to remember.'

/** Changes the signed-in user's password. Other devices are signed out. */
export function PasswordForm({ onChanged }: { onChanged: () => void }) {
  const { busy, error, fields, submit } = useSubmit()

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    if (data.get('newPassword') !== data.get('repeat')) {
      void submit(() => Promise.reject(new Error('The two new passwords are not the same')))
      return
    }
    const body = { currentPassword: data.get('currentPassword'), newPassword: data.get('newPassword') }
    if (await submit(() => api('/auth/password', { method: 'POST', body }))) {
      form.reset()
      onChanged()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        plain
        error={fields.currentPassword}
      />
      <Field
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        plain
        minLength={10}
        maxLength={72}
        hint={PASSWORD_HINT}
        error={fields.newPassword}
      />
      <Field label="New password again" name="repeat" type="password" autoComplete="new-password" required plain />
      <ErrorMessage>{error}</ErrorMessage>
      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {busy ? 'Please wait…' : 'Change password'}
      </Button>
    </form>
  )
}

export default function Account() {
  const { user } = useSession()
  const [saved, setSaved] = useState(false)

  return (
    <div className="max-w-md">
      <PageHeader title="Account" />
      <Card title="Change password">
        <p className="mb-4 text-sm text-slate-600">
          Signed in as {user.username}. Changing your password signs you out on other devices.
        </p>
        <PasswordForm onChanged={() => setSaved(true)} />
        {saved && (
          <p role="status" className="mt-3 text-sm text-green-800">
            Password changed.
          </p>
        )}
      </Card>
    </div>
  )
}
