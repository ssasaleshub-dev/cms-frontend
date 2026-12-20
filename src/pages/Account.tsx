import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { api } from '../api'
import { Button, Card, ErrorMessage, Field, PageHeader } from '../components/ui'
import { useSubmit } from '../hooks'
import { useSession } from '../session'

export default function Account() {
  const { user } = useSession()
  const { busy, error, fields, submit } = useSubmit()
  const [saved, setSaved] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setSaved(false)
    if (await submit(() => api('/auth/password', { method: 'POST', body }))) {
      form.reset()
      setSaved(true)
    }
  }

  return (
    <div className="max-w-md">
      <PageHeader title="Account" />
      <Card title="Change password">
        <p className="mb-4 text-sm text-slate-600">
          Signed in as {user.username}. Changing your password signs you out on other devices.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            label="Current password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            error={fields.currentPassword}
          />
          <Field
            label="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={5}
            maxLength={72}
            hint="At least 5 characters"
            error={fields.newPassword}
          />
          <ErrorMessage>{error}</ErrorMessage>
          {saved && (
            <p role="status" className="text-sm text-green-800">
              Password changed.
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? 'Please wait…' : 'Change password'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
