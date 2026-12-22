import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { api, PASSWORD_CHANGE, SIGNED_OUT } from './api'
import type { AuthStatus, User } from './api'
import Layout from './components/Layout'
import { Button, ErrorMessage } from './components/ui'
import Account, { PasswordForm } from './pages/Account'
import Accounts from './pages/Accounts'
import Agents from './pages/Agents'
import Colleges from './pages/Colleges'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import PaymentForm from './pages/PaymentForm'
import Payments from './pages/Payments'
import Reports from './pages/Reports'
import SignIn from './pages/SignIn'
import StudentForm from './pages/StudentForm'
import StudentProfile from './pages/StudentProfile'
import Students from './pages/Students'
import Users from './pages/Users'
import Brand from './components/Brand'
import { SessionContext } from './session'

export default function App() {
  const [status, setStatus] = useState<AuthStatus>()
  const [error, setError] = useState('')

  const check = useCallback(() => {
    api<AuthStatus>('/auth/status')
      .then((s) => {
        setStatus(s)
        setError('')
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  useEffect(() => {
    check()
    const signedOut = () => setStatus({ needsSetup: false, user: null })
    window.addEventListener(SIGNED_OUT, signedOut)
    window.addEventListener(PASSWORD_CHANGE, check)
    return () => {
      window.removeEventListener(SIGNED_OUT, signedOut)
      window.removeEventListener(PASSWORD_CHANGE, check)
    }
  }, [check])

  const user = status?.user
  const session = useMemo(
    () =>
      user && {
        user,
        isAdmin: user.role === 'ADMIN',
        signOut: async () => {
          try {
            await api('/auth/logout', { method: 'POST' })
            setStatus({ needsSetup: false, user: null })
          } catch {
            // Show the real state rather than pretending the session ended
            check()
          }
        },
      },
    [user, check],
  )

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-8 pt-24 text-center">
        <ErrorMessage>{error}</ErrorMessage>
        <Button onClick={check}>Try again</Button>
      </div>
    )
  }
  if (!status) return <p className="p-8 text-center text-slate-500">Loading…</p>
  if (!session) {
    return (
      <SignIn needsSetup={status.needsSetup} onSignedIn={(u: User) => setStatus({ needsSetup: false, user: u })} />
    )
  }
  if (session.user.mustChangePassword) {
    return (
      <SessionContext value={session}>
        <main className="flex min-h-screen items-center justify-center p-4">
          <div className="w-full max-w-sm space-y-4 rounded-lg border border-slate-200 border-t-4 border-t-brand-700 bg-white p-8 shadow-sm">
            <Brand />
            <h1 className="pt-2 text-lg font-semibold">Choose a new password</h1>
            <p className="text-sm text-slate-600">
              Hello {session.user.username}. Before you continue, replace your password with one that only you know,
              at least 10 characters long.
            </p>
            <PasswordForm onChanged={check} />
            <button type="button" onClick={session.signOut} className="text-sm text-slate-600 hover:underline">
              Sign out
            </button>
          </div>
        </main>
      </SessionContext>
    )
  }

  return (
    <SessionContext value={session}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/new" element={<StudentForm />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="students/:id/edit" element={<StudentForm />} />
          <Route path="payments" element={<Payments />} />
          <Route path="payments/new" element={<PaymentForm />} />
          <Route path="reports" element={<Reports />} />
          <Route path="colleges" element={<Colleges />} />
          <Route path="agents" element={<Agents />} />
          <Route path="accounts" element={<Accounts />} />
          {session.isAdmin && <Route path="users" element={<Users />} />}
          {session.isAdmin && <Route path="history" element={<History />} />}
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SessionContext>
  )
}
