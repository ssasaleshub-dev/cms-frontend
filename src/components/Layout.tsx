import { NavLink, Outlet } from 'react-router'
import { label } from '../format'
import { useSession } from '../session'
import Brand from './Brand'

const LINKS = [
  { to: '/', text: 'Dashboard' },
  { to: '/students', text: 'Students' },
  { to: '/agents', text: 'Agents' },
  { to: '/commissions', text: 'Commissions' },
]

export default function Layout() {
  const { user, isAdmin, signOut } = useSession()
  const links = isAdmin ? [...LINKS, { to: '/users', text: 'Users' }] : LINKS

  return (
    <div className="min-h-screen lg:flex">
      <aside className="flex flex-col bg-brand-950 text-brand-100 lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0">
        <div className="px-5 pt-5 pb-3 lg:pb-6">
          <Brand onDark />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-accent text-brand-950' : 'hover:bg-brand-900 hover:text-white'}`
              }
            >
              {l.text}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-3 border-t border-brand-900 px-5 py-3 text-sm lg:mt-auto lg:block lg:py-4">
          <p className="truncate text-white">
            {user.username} <span className="text-xs text-brand-100">{label(user.role)}</span>
          </p>
          <div className="flex gap-4 lg:mt-2">
            <NavLink to="/account" className="hover:text-white">
              Account
            </NavLink>
            <button type="button" onClick={signOut} className="hover:text-white">
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
