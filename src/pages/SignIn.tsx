import type { SubmitEvent } from 'react'
import { api } from '../api'
import type { User } from '../api'
import { Button, ErrorMessage, Field } from '../components/ui'
import { useSubmit } from '../hooks'

export default function SignIn({
  needsSetup,
  onSignedIn,
}: {
  needsSetup: boolean
  onSignedIn: (user: User) => void
}) {
  const { busy, error, fields, submit } = useSubmit()

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    const path = needsSetup ? '/auth/setup' : '/auth/login'
    void submit(async () => onSignedIn(await api<User>(path, { method: 'POST', body })))
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-8 shadow-sm"
      >
        <div>
          <p className="text-sm font-medium text-teal-700">SSA Client Management</p>
          <h1 className="mt-1 text-xl font-semibold">{needsSetup ? 'Create the admin account' : 'Sign in'}</h1>
          {needsSetup && (
            <p className="mt-1 text-sm text-slate-600">This first account can add other users and manage commissions.</p>
          )}
        </div>
        {needsSetup && <Field label="Name" name="name" autoComplete="name" required maxLength={120} error={fields.name} />}
        <Field label="Email" name="email" type="email" autoComplete="username" required error={fields.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={needsSetup ? 'new-password' : 'current-password'}
          required
          minLength={needsSetup ? 10 : undefined}
          hint={needsSetup ? 'At least 10 characters' : undefined}
          error={fields.password}
        />
        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Please wait…' : needsSetup ? 'Create account' : 'Sign in'}
        </Button>
      </form>
    </main>
  )
}
