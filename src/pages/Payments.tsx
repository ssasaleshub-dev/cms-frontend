import { useState } from 'react'
import { api, query } from '../api'
import type { Account, Agent, College, Payment, PaymentMode, PaymentPage, PaymentType } from '../api'
import { useLocation } from 'react-router'
import PaymentDetail from '../components/PaymentDetail'
import { accountOf, flowOf, partyOf } from '../payments'
import {
  Amount,
  Badge,
  Notice,
  Button,
  ButtonLink,
  Cell,
  ErrorMessage,
  FilterBar,
  FilterInput,
  FilterSelect,
  LinkButton,
  PageHeader,
  Pager,
  Stat,
  Table,
  TextLink,
} from '../components/ui'
import { downloadCsv } from '../files'
import { date, MODES, money, PAYMENT_TYPE_LIST, PAYMENT_TYPES } from '../format'
import { useDebounced, useFilters, useLoad } from '../hooks'

const KEYS = ['q', 'type', 'mode', 'accountId', 'collegeId', 'agentId', 'from', 'to', 'cancelled'] as const

export default function Payments() {
  const { values, page, set } = useFilters(KEYS)
  const q = useDebounced(values.q)
  const params = { ...values, q }
  const { data, error, reload } = useLoad<PaymentPage>(`/payments${query({ ...params, page })}`)
  const accounts = useLoad<Account[]>('/accounts')
  const colleges = useLoad<College[]>('/colleges')
  const agents = useLoad<Agent[]>('/agents')
  const [open, setOpen] = useState<number>()
  const warning = (useLocation().state as { warning?: string } | null)?.warning
  const [exportError, setExportError] = useState('')
  const accountId = values.accountId ? Number(values.accountId) : undefined
  const account = accounts.data?.find((a) => a.id === accountId)
  const filtered = Object.values(values).some(Boolean)

  async function exportCsv() {
    setExportError('')
    try {
      const rows: Payment[] = []
      for (let p = 0; ; p++) {
        const result = await api<PaymentPage>(`/payments${query({ ...params, page: p, size: 100 })}`)
        rows.push(...result.items)
        if (p + 1 >= result.pages) break
      }
      downloadCsv(
        `payments-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Date', 'Type', 'In', 'Out', 'Mode', 'From account', 'To account', 'Student', 'College', 'Agent', 'Their account or name', 'Reference', 'Remarks', 'Entered by', 'Cancelled', 'Cancel reason'],
        rows.map((p) => {
          const flow = flowOf(p, accountId)
          return [p.paymentDate, PAYMENT_TYPES[p.type].label, flow === 'IN' ? p.amount : null, flow === 'OUT' ? p.amount : null, MODES[p.mode], p.fromAccountName, p.toAccountName, p.studentName, p.collegeName, p.agentName, p.counterparty, p.referenceNo, p.remarks, p.createdBy, p.cancelledAt ? 'Yes' : '', p.cancelReason]
        }),
      )
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Export failed')
    }
  }

  return (
    <>
      <PageHeader title={account ? `Payments: ${account.name}` : 'Payments'}>
        <Button variant="secondary" onClick={exportCsv}>
          Export to Excel
        </Button>
        <ButtonLink to="/payments/new" variant="accent">
          + Add payment
        </ButtonLink>
      </PageHeader>
      <FilterBar>
        <FilterInput
          label="Search"
          type="search"
          placeholder="Student, reference, UPI ID or remarks"
          value={values.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <FilterSelect label="Type" value={values.type} onChange={(e) => set({ type: e.target.value })}>
          <option value="">All types</option>
          {PAYMENT_TYPE_LIST.map((t: PaymentType) => (
            <option key={t} value={t}>
              {PAYMENT_TYPES[t].label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Mode" value={values.mode} onChange={(e) => set({ mode: e.target.value })}>
          <option value="">Cash, bank and UPI</option>
          {(Object.keys(MODES) as PaymentMode[]).map((m) => (
            <option key={m} value={m}>
              {MODES[m]}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Cash or bank account" value={values.accountId} onChange={(e) => set({ accountId: e.target.value })}>
          <option value="">All accounts</option>
          {accounts.data?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="College" value={values.collegeId} onChange={(e) => set({ collegeId: e.target.value })}>
          <option value="">All colleges</option>
          {colleges.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Agent" value={values.agentId} onChange={(e) => set({ agentId: e.target.value })}>
          <option value="">All agents</option>
          {agents.data?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </FilterSelect>
        <FilterInput label="From" type="date" value={values.from} onChange={(e) => set({ from: e.target.value })} />
        <FilterInput label="To" type="date" value={values.to} onChange={(e) => set({ to: e.target.value })} />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={values.cancelled === 'true'}
            onChange={(e) => set({ cancelled: e.target.checked ? 'true' : '' })}
            className="size-4 accent-brand-700"
          />
          Show cancelled payments
        </label>
        {filtered && (
          <div className="flex items-end">
            <Button variant="secondary" onClick={() => set(Object.fromEntries(KEYS.map((k) => [k, ''])))}>
              Clear filters
            </Button>
          </div>
        )}
      </FilterBar>
      {warning && <div className="mb-4"><Notice>{warning}</Notice></div>}
      <ErrorMessage>{error || exportError}</ErrorMessage>
      {data && (
        <div className="mb-4 grid grid-cols-3 gap-3 sm:gap-4">
          <Stat label="Money in" value={money(data.moneyIn)} tone="good" />
          <Stat label="Money out" value={money(data.moneyOut)} tone="bad" />
          <Stat
            label={account ? 'Balance now' : 'Difference'}
            value={money(account ? account.balance : data.moneyIn - data.moneyOut)}
            note={account ? `Opening balance ${money(account.openingBalance)}` : 'For the payments shown, without transfers'}
          />
        </div>
      )}
      <Table
        columns={['Date', 'Details', 'Amount', 'Mode and account', 'Reference', 'Entered by', '']}
        loading={!data}
        empty={filtered ? 'No payments match these filters.' : 'No payments yet.'}
      >
        {(data?.items ?? []).map((p) => (
          <tr key={p.id} className={p.cancelledAt ? 'bg-slate-50' : ''}>
            <Cell main={<span className="whitespace-nowrap">{date(p.paymentDate)}</span>} />
            <Cell
              main={p.studentId ? <TextLink to={`/students/${p.studentId}`}>{partyOf(p)}</TextLink> : partyOf(p)}
              sub={
                <>
                  {PAYMENT_TYPES[p.type].label}
                  {p.studentId && p.collegeName && `, ${p.collegeName}`}
                  {p.cancelledAt && (
                    <>
                      {' '}
                      <Badge>Cancelled</Badge>
                    </>
                  )}
                </>
              }
            />
            <Cell main={<Amount value={p.amount} flow={flowOf(p, accountId)} strike={!!p.cancelledAt} />} />
            <Cell main={accountOf(p)} sub={p.counterparty} />
            <Cell main={p.referenceNo} sub={p.documents > 0 && `${p.documents} receipt${p.documents > 1 ? 's' : ''}`} />
            <Cell main={p.createdBy} />
            <Cell main={<LinkButton onClick={() => setOpen(p.id)}>View</LinkButton>} />
          </tr>
        ))}
      </Table>
      {data && <Pager {...data} onPage={(p) => set({ page: String(p) })} />}
      {open && (
        <PaymentDetail
          id={open}
          onClose={() => setOpen(undefined)}
          onChanged={() => {
            reload()
            accounts.reload()
          }}
        />
      )}
    </>
  )
}
