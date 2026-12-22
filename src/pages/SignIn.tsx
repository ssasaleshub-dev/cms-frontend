import type { SubmitEvent } from 'react'
import { api } from '../api'
import type { User } from '../api'
import Brand from '../components/Brand'
import { Button, ErrorMessage, Field } from '../components/ui'
import { useSubmit } from '../hooks'
import { PASSWORD_HINT } from './Account'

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
        className="w-full max-w-sm space-y-4 rounded-lg border border-slate-200 border-t-4 border-t-brand-700 bg-white p-8 shadow-sm"
      >
        <Brand />
        <h1 className="pt-2 text-lg font-semibold">{needsSetup ? 'Choose your login' : 'Sign in'}</h1>
        <Field
          label="Username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
          plain
          error={fields.username}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={needsSetup ? 'new-password' : 'current-password'}
          required
          plain
          minLength={needsSetup ? 10 : undefined}
          maxLength={needsSetup ? 72 : undefined}
          hint={needsSetup ? PASSWORD_HINT : undefined}
          error={fields.password}
        />
        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Please wait…' : needsSetup ? 'Save and continue' : 'Sign in'}
        </Button>
      </form>
    </main>
  )
}
