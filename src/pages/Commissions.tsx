import { useState } from 'react'
import { Link } from 'react-router'
import { api, query } from '../api'
import type { Commission, Page } from '../api'
import {
  Badge,
  Cell,
  ErrorMessage,
  Field,
  Filters,
  FormModal,
  LinkButton,
  NotesField,
  PageHeader,
  Pager,
  Table,
} from '../components/ui'
import { COMMISSION_STATUSES, date, money, today } from '../format'
import { useDebounced, useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

type Action = 'edit' | 'approve' | 'pay' | 'cancel' | 'recreate'

const ACTIONS: Record<Commission['status'], { action: Action; text: string; danger?: boolean }[]> = {
  PENDING: [
    { action: 'approve', text: 'Approve' },
    { action: 'edit', text: 'Edit' },
    { action: 'cancel', text: 'Cancel', danger: true },
  ],
  APPROVED: [
    { action: 'pay', text: 'Mark as paid' },
    { action: 'cancel', text: 'Cancel', danger: true },
  ],
  PAID: [],
  CANCELLED: [{ action: 'recreate', text: 'Create again' }],
}

export default function Commissions() {
  return (
    <>
      <PageHeader title="Commissions" />
      <CommissionTable />
    </>
  )
}

export function CommissionTable({ agentId, onChanged }: { agentId?: number; onChanged?: () => void }) {
  const { isAdmin } = useSession()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<{ commission: Commission; action: Action }>()
  const q = useDebounced(search)
  const { data, error, reload } = useLoad<Page<Commission>>(`/commissions${query({ q, status, agentId, page })}`)

  return (
    <>
      <Filters
        search={search}
        onSearch={(v) => {
          setSearch(v)
          setPage(0)
        }}
        placeholder="Search student, agent or payment reference"
        status={status}
        onStatus={(v) => {
          setStatus(v)
          setPage(0)
        }}
        statuses={COMMISSION_STATUSES}
      />
      <ErrorMessage>{error}</ErrorMessage>
      <Table
        columns={['Student', 'Agent', 'Commission', 'Status', 'Dates', ...(isAdmin ? ['Actions'] : [])]}
        loading={!data}
        empty={
          q || status
            ? 'No commissions match your search.'
            : 'No commissions yet. One is created when a student with an agent enrols.'
        }
      >
        {(data?.items ?? []).map((c) => (
          <tr key={c.id}>
            <Cell main={<span className="font-medium">{c.studentName}</span>} sub={c.notes} />
            <Cell
              main={
                <Link to={`/agents/${c.agentId}`} className="text-brand-700 hover:underline">
                  {c.agentName}
                </Link>
              }
            />
            <Cell
              main={<span className="font-medium tabular-nums">{money(c.amount)}</span>}
              sub={`${c.rate}% of ${money(c.baseAmount)}`}
            />
            <Cell main={<Badge status={c.status} />} />
            <Cell main={<Dates commission={c} />} sub={c.paymentReference && `Ref: ${c.paymentReference}`} />
            {isAdmin && (
              <Cell
                main={
                  ACTIONS[c.status].length > 0 && (
                    <div className="flex gap-4 whitespace-nowrap">
                      {ACTIONS[c.status].map(({ action, text, danger }) => (
                        <LinkButton
                          key={action}
                          danger={danger}
                          aria-label={`${text}: ${c.studentName}`}
                          onClick={() => setOpen({ commission: c, action })}
                        >
                          {text}
                        </LinkButton>
                      ))}
                    </div>
                  )
                }
              />
            )}
          </tr>
        ))}
      </Table>
      {data && <Pager {...data} onPage={setPage} />}
      {open && (
        <CommissionDialog
          {...open}
          onClose={() => setOpen(undefined)}
          onDone={() => {
            setOpen(undefined)
            reload()
            onChanged?.()
          }}
        />
      )}
    </>
  )
}

function Dates({ commission: c }: { commission: Commission }) {
  if (c.paidDate) return <>Paid {date(c.paidDate)}</>
  if (!c.dueDate || c.status === 'CANCELLED') return null
  const overdue = c.dueDate < today()
  return (
    <span className={overdue ? 'font-medium text-red-700' : ''}>
      {overdue ? 'Overdue since' : 'Due'} {date(c.dueDate)}
    </span>
  )
}

const DIALOGS: Record<Action, { title: string; submit: string }> = {
  edit: { title: 'Edit commission', submit: 'Save' },
  approve: { title: 'Approve commission', submit: 'Approve' },
  pay: { title: 'Mark commission as paid', submit: 'Mark as paid' },
  cancel: { title: 'Cancel commission', submit: 'Cancel commission' },
  recreate: { title: 'Create commission again', submit: 'Create commission' },
}

function CommissionDialog({
  commission: c,
  action,
  onClose,
  onDone,
}: {
  commission: Commission
  action: Action
  onClose: () => void
  onDone: () => void
}) {
  const { busy, error, fields, submit } = useSubmit()
  const hasTerms = action === 'edit' || action === 'recreate'

  function send(data: FormData) {
    if (hasTerms) {
      const terms = { rate: data.get('rate'), dueDate: data.get('dueDate') || null, notes: data.get('notes') }
      return action === 'edit'
        ? api(`/commissions/${c.id}`, { method: 'PUT', body: terms })
        : api('/commissions', { method: 'POST', body: { ...terms, studentId: c.studentId } })
    }
    const body = action === 'pay' ? Object.fromEntries(data) : undefined
    return api(`/commissions/${c.id}/${action}`, { method: 'POST', body })
  }

  return (
    <FormModal
      title={DIALOGS[action].title}
      submitLabel={DIALOGS[action].submit}
      danger={action === 'cancel'}
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async (data) => {
        if (await submit(() => send(data))) onDone()
      }}
    >
      <p className="text-sm text-slate-600 sm:col-span-2">
        {action === 'recreate'
          ? `Creates a new pending commission for ${c.agentName}, or the student's current agent if that has changed, using ${c.studentName}'s current fee.`
          : `${money(c.amount)} to ${c.agentName} for ${c.studentName}.`}
        {action === 'pay' && ' This records a payment you have already made. It cannot be undone.'}
        {action === 'cancel' && ' You can create a new commission later if needed.'}
      </p>
      {hasTerms && (
        <>
          <Field
            label="Rate (%)"
            name="rate"
            type="number"
            min="0"
            max="100"
            step="0.01"
            required
            defaultValue={c.rate}
            error={fields.rate}
          />
          <Field label="Due date" name="dueDate" type="date" defaultValue={c.dueDate ?? ''} error={fields.dueDate} />
          <NotesField defaultValue={c.notes} error={fields.notes} />
        </>
      )}
      {action === 'pay' && (
        <>
          <Field
            label="Payment date"
            name="paidDate"
            type="date"
            required
            max={today()}
            defaultValue={today()}
            error={fields.paidDate}
          />
          <Field label="Payment reference" name="paymentReference" maxLength={120} error={fields.paymentReference} />
        </>
      )}
    </FormModal>
  )
}
