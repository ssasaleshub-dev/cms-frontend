import { createContext, useContext } from 'react'
import type { User } from './api'

export interface Session {
  user: User
  isAdmin: boolean
  signOut: () => Promise<void>
}

export const SessionContext = createContext<Session | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession needs a signed-in user')
  return session
}
