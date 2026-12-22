import type { Dashboard as DashboardData } from '../api'
import { partyOf } from '../payments'
import { Amount, ButtonLink, Card, ErrorMessage, PageHeader, Stat, TextLink } from '../components/ui'
import { date, money, PAYMENT_TYPES } from '../format'
import { useLoad } from '../hooks'

export default function Dashboard() {
  const { data, error } = useLoad<DashboardData>('/dashboard')

  return (
    <>
      <PageHeader title="Dashboard">
        <ButtonLink to="/students/new">+ New admission</ButtonLink>
        <ButtonLink to="/payments/new" variant="accent">
          + Add payment
        </ButtonLink>
      </PageHeader>
      <ErrorMessage>{error}</ErrorMessage>
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat
              label="Admissions this month"
              value={data.admissionsThisMonth}
              note={`${data.admissionsTotal} in total`}
            />
            <Stat
              label="Fees collected this month"
              value={money(data.thisMonth.feesCollected)}
              note={`${money(data.overall.feesCollected)} in total`}
            />
            <Stat
              label="Paid to colleges this month"
              value={money(data.thisMonth.paidToColleges)}
              note={`${money(data.overall.paidToColleges)} in total`}
            />
            <Stat
              label="Net this month"
              value={money(data.thisMonth.net)}
              tone={data.thisMonth.net < 0 ? 'bad' : 'good'}
              note={`${money(data.overall.net)} in total. Fees and service charges, less college and agent payments.`}
            />
            <Stat label="Cash in hand" value={money(data.cashInHand)} />
            <Stat label="In bank" value={money(data.inBank)} />
            <Stat label="Cash and bank together" value={money(data.cashInHand + data.inBank)} />
            <Stat
              label="Agent commission this month"
              value={money(data.thisMonth.agentCommission)}
              note={`${money(data.overall.agentCommission)} in total`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Recent payments" action={<TextLink to="/payments">All payments</TextLink>}>
              {data.recentPayments.length === 0 ? (
                <p className="text-sm text-slate-500">No payments yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {data.recentPayments.map((p) => (
                    <li key={p.id} className="flex items-start justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{partyOf(p)}</p>
                        <p className="text-xs text-slate-500">
                          {PAYMENT_TYPES[p.type].label}, {date(p.paymentDate)}
                          {p.cancelledAt && ', cancelled'}
                        </p>
                      </div>
                      <Amount value={p.amount} flow={PAYMENT_TYPES[p.type].flow} strike={!!p.cancelledAt} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Recent admissions" action={<TextLink to="/students">All admissions</TextLink>}>
              {data.recentAdmissions.length === 0 ? (
                <p className="text-sm text-slate-500">No admissions yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {data.recentAdmissions.map((s) => (
                    <li key={s.id} className="flex items-start justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <TextLink to={`/students/${s.id}`}>{s.name}</TextLink>
                        <p className="truncate text-xs text-slate-500">
                          {[s.collegeName, s.courseName].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <span className="text-xs whitespace-nowrap text-slate-500">{date(s.admissionDate)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card title="Cash and bank" action={<TextLink to="/accounts">Manage</TextLink>}>
            {data.accounts.length === 0 ? (
              <p className="text-sm text-slate-500">
                No cash or bank accounts yet. An admin adds them under Cash & bank, before payments are entered.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.accounts
                  .filter((a) => a.active || a.balance !== 0)
                  .map((a) => (
                    <li key={a.id} className="rounded-md border border-slate-200 p-3">
                      <TextLink to={`/payments?accountId=${a.id}`}>{a.name}</TextLink>
                      <p className="text-xs text-slate-500">{a.type === 'CASH' ? 'Cash' : (a.bankName ?? 'Bank')}</p>
                      <p className={`mt-1 font-semibold tabular-nums ${a.balance < 0 ? 'text-red-700' : ''}`}>
                        {money(a.balance)}
                      </p>
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  )
}
