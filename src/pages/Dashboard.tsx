import { Link } from 'react-router'
import type { CommissionStatus, Dashboard as DashboardData } from '../api'
import { Badge, Card, ErrorMessage, PageHeader, Stat } from '../components/ui'
import { label, money, STUDENT_STATUSES } from '../format'
import { useLoad } from '../hooks'

export default function Dashboard() {
  const { data, error } = useLoad<DashboardData>('/dashboard')
  if (error) return <ErrorMessage>{error}</ErrorMessage>
  if (!data) return <p className="text-slate-500">Loading…</p>

  const count = (s: (typeof STUDENT_STATUSES)[number]) => data.students[s] ?? 0
  const totalStudents = STUDENT_STATUSES.reduce((sum, s) => sum + count(s), 0)
  const commission = (s: CommissionStatus) => data.commissions.find((c) => c.status === s) ?? { amount: 0, count: 0 }
  const commissionCount = (s: CommissionStatus) => {
    const n = commission(s).count
    return n === 1 ? '1 commission' : `${n} commissions`
  }

  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Students" value={totalStudents} note={`${count('ENROLLED')} enrolled`} />
        <Stat label="Active agents" value={data.activeAgents} />
        <Stat
          label="Awaiting approval"
          value={money(commission('PENDING').amount)}
          note={commissionCount('PENDING')}
        />
        <Stat
          label="Ready to pay"
          value={money(commission('APPROVED').amount)}
          note={commissionCount('APPROVED')}
        />
        <Stat label="Paid to agents" value={money(commission('PAID').amount)} note={commissionCount('PAID')} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Students by status">
          <ul className="space-y-3">
            {STUDENT_STATUSES.map((s) => (
              <li key={s} className="grid grid-cols-[6rem_1fr_2.5rem] items-center gap-3 text-sm">
                <span>{label(s)}</span>
                <span className="h-2 rounded-full bg-slate-100">
                  <span
                    className="block h-2 rounded-full bg-brand-600"
                    style={{ width: `${totalStudents ? (count(s) / totalStudents) * 100 : 0}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">{count(s)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Newest students">
          {data.recentStudents.length === 0 ? (
            <p className="text-sm text-slate-500">
              No students yet.{' '}
              <Link to="/students" className="font-medium text-brand-700 hover:underline">
                Add the first one
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentStudents.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="truncate text-xs text-slate-500">{s.course ?? 'No course yet'}</p>
                  </div>
                  <Badge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
