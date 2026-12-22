import { query } from '../api'
import type { Account, AgentReport, CollegeReport, Totals } from '../api'
import { Button, Card, Cell, ErrorMessage, FilterInput, PageHeader, Stat, Table, TextLink } from '../components/ui'
import { downloadCsv } from '../files'
import { date, money, periods } from '../format'
import { useFilters, useLoad } from '../hooks'

const num = 'tabular-nums whitespace-nowrap'

export default function Reports() {
  const { values, set } = useFilters(['from', 'to'] as const)
  const range = query(values)
  const totals = useLoad<{ totals: Totals }>(`/reports/totals${range}`)
  const colleges = useLoad<CollegeReport[]>(`/reports/colleges${range}`)
  const agents = useLoad<AgentReport[]>(`/reports/agents${range}`)
  const accounts = useLoad<Account[]>('/accounts')
  const t = totals.data?.totals
  const error = totals.error || colleges.error || agents.error || accounts.error
  const period =
    values.from || values.to
      ? `${values.from ? date(values.from) : 'the start'} to ${values.to ? date(values.to) : 'today'}`
      : 'all time'
  const collegeRows = (colleges.data ?? []).filter((c) => c.active || c.admissions || c.feesCollected || c.paidToCollege || c.advances || c.serviceCharge)
  const agentRows = (agents.data ?? []).filter((a) => a.active || a.admissions || a.feesCollected || a.commissionPaid)
  const cash = (accounts.data ?? []).filter((a) => a.type === 'CASH')
  const bank = (accounts.data ?? []).filter((a) => a.type === 'BANK')
  const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0)
  const file = (name: string) => `${name}-${values.from || 'start'}-to-${values.to || 'today'}.csv`

  return (
    <>
      <PageHeader title="Reports" />
      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap gap-2">
          {periods().map((p) => {
            const active = p.from === values.from && p.to === values.to
            return (
              <Button key={p.label} variant={active ? 'primary' : 'secondary'} onClick={() => set({ from: p.from, to: p.to })}>
                {p.label}
              </Button>
            )
          })}
        </div>
        <div className="grid max-w-md grid-cols-2 gap-3">
          <FilterInput label="From" type="date" value={values.from} onChange={(e) => set({ from: e.target.value })} />
          <FilterInput label="To" type="date" value={values.to} onChange={(e) => set({ to: e.target.value })} />
        </div>
        <p className="text-sm text-slate-600">
          Showing {period}. Cancelled payments are not counted.
        </p>
      </div>
      <ErrorMessage>{error}</ErrorMessage>

      <div className="space-y-6">
        {t && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            <Stat label="Fees collected" value={money(t.feesCollected)} />
            <Stat label="Service charges" value={money(t.serviceCharge)} />
            <Stat label="Paid to colleges" value={money(t.paidToColleges)} note="Including advances" />
            <Stat label="Agent commission" value={money(t.agentCommission)} />
            <Stat label="Net" value={money(t.net)} tone={t.net < 0 ? 'bad' : 'good'} />
          </div>
        )}

        <Card
          title="By college"
          action={
            <Button
              variant="secondary"
              disabled={!collegeRows.length}
              onClick={() =>
                downloadCsv(
                  file('colleges'),
                  ['College', 'Admissions', 'Fees collected', 'Paid to college', 'Advances', 'Service charge'],
                  collegeRows.map((c) => [c.name, c.admissions, c.feesCollected, c.paidToCollege, c.advances, c.serviceCharge]),
                )
              }
            >
              Export to Excel
            </Button>
          }
        >
          <Table
            columns={['College', 'Admissions', 'Fees collected', 'Paid to college', 'Advances', 'Service charge']}
            loading={!colleges.data}
            empty="No colleges yet."
            footer={
              <tr>
                <Cell main="Total" />
                <Cell main={sum(collegeRows, (c) => c.admissions)} />
                <Cell main={<span className={num}>{money(sum(collegeRows, (c) => c.feesCollected))}</span>} />
                <Cell main={<span className={num}>{money(sum(collegeRows, (c) => c.paidToCollege))}</span>} />
                <Cell main={<span className={num}>{money(sum(collegeRows, (c) => c.advances))}</span>} />
                <Cell main={<span className={num}>{money(sum(collegeRows, (c) => c.serviceCharge))}</span>} />
              </tr>
            }
          >
            {collegeRows.map((c) => (
              <tr key={c.id}>
                <Cell main={<TextLink to={`/payments${query({ collegeId: c.id, ...values })}`}>{c.name}</TextLink>} />
                <Cell main={<TextLink to={`/students${query({ collegeId: c.id, ...values })}`}>{String(c.admissions)}</TextLink>} />
                <Cell main={<span className={num}>{money(c.feesCollected)}</span>} />
                <Cell main={<span className={num}>{money(c.paidToCollege)}</span>} />
                <Cell main={<span className={num}>{money(c.advances)}</span>} />
                <Cell main={<span className={num}>{money(c.serviceCharge)}</span>} />
              </tr>
            ))}
          </Table>
        </Card>

        <Card
          title="By agent"
          action={
            <Button
              variant="secondary"
              disabled={!agentRows.length}
              onClick={() =>
                downloadCsv(
                  file('agents'),
                  ['Agent', 'Admissions', 'Fees collected from their students', 'Commission paid'],
                  agentRows.map((a) => [a.name, a.admissions, a.feesCollected, a.commissionPaid]),
                )
              }
            >
              Export to Excel
            </Button>
          }
        >
          <Table
            columns={['Agent', 'Admissions', 'Fees collected from their students', 'Commission paid']}
            loading={!agents.data}
            empty="No agents yet."
            footer={
              <tr>
                <Cell main="Total" />
                <Cell main={sum(agentRows, (a) => a.admissions)} />
                <Cell main={<span className={num}>{money(sum(agentRows, (a) => a.feesCollected))}</span>} />
                <Cell main={<span className={num}>{money(sum(agentRows, (a) => a.commissionPaid))}</span>} />
              </tr>
            }
          >
            {agentRows.map((a) => (
              <tr key={a.id}>
                <Cell main={<TextLink to={`/payments${query({ agentId: a.id, ...values })}`}>{a.name}</TextLink>} />
                <Cell main={<TextLink to={`/students${query({ agentId: a.id, ...values })}`}>{String(a.admissions)}</TextLink>} />
                <Cell main={<span className={num}>{money(a.feesCollected)}</span>} />
                <Cell main={<span className={num}>{money(a.commissionPaid)}</span>} />
              </tr>
            ))}
          </Table>
        </Card>

        <Card title="By student">
          <p className="text-sm text-slate-600">
            Each student's fee, what has been collected and the balance due are in{' '}
            <TextLink to={`/students${query(values)}`}>Admissions</TextLink>, with the same period applied to the
            admission date. Use Export to Excel there for the full list.
          </p>
        </Card>

        <Card title="Cash in hand and bank, today">
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              { title: 'Cash in hand', list: cash },
              { title: 'In bank', list: bank },
            ].map((group) => (
              <div key={group.title}>
                <p className="text-sm text-slate-600">{group.title}</p>
                <p className="text-2xl font-semibold tabular-nums">{money(sum(group.list, (a) => a.balance))}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {group.list.map((a) => (
                    <li key={a.id} className="flex justify-between gap-3">
                      <TextLink to={`/payments?accountId=${a.id}`}>{a.name}</TextLink>
                      <span className={num}>{money(a.balance)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}
