import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { api, SIGNED_OUT } from './api'
import type { AuthStatus, User } from './api'
import Layout from './components/Layout'
import { Button, ErrorMessage } from './components/ui'
import Account from './pages/Account'
import AgentDetail from './pages/AgentDetail'
import Agents from './pages/Agents'
import Commissions from './pages/Commissions'
import Dashboard from './pages/Dashboard'
import SignIn from './pages/SignIn'
import Students from './pages/Students'
import Users from './pages/Users'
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
    return () => window.removeEventListener(SIGNED_OUT, signedOut)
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

  return (
    <SessionContext value={session}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="agents" element={<Agents />} />
          <Route path="agents/:id" element={<AgentDetail />} />
          <Route path="commissions" element={<Commissions />} />
          {session.isAdmin && <Route path="users" element={<Users />} />}
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SessionContext>
  )
}
