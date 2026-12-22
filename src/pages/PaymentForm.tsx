import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import type { Account, Agent, College, Payment, PaymentMode, PaymentType, StudentDetail, StudentRow } from '../api'
import { FilePicker } from '../components/Documents'
import { uploadDocument } from '../files'
import StudentPicker from '../components/StudentPicker'
import {
  Button,
  Card,
  Choice,
  ErrorMessage,
  Field,
  Notice,
  PageHeader,
  SelectField,
  TextAreaField,
  TextLink,
} from '../components/ui'
import { MODES, money, PAYMENT_TYPE_LIST, PAYMENT_TYPES, today } from '../format'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

/** What each type can be linked to. */
const LINKS: Record<PaymentType, { student?: 'required' | 'optional'; college?: 'required' | 'optional'; agent?: 'required' }> = {
  FEE_COLLECTED: { student: 'required' },
  SERVICE_CHARGE: { student: 'optional', college: 'optional' },
  PAID_TO_COLLEGE: { student: 'optional', college: 'required' },
  ADVANCE_TO_COLLEGE: { college: 'required' },
  AGENT_COMMISSION: { student: 'optional', agent: 'required' },
  TRANSFER: {},
}

const accountName = (a: Account) => `${a.name}${a.lastDigits ? ` ••${a.lastDigits}` : ''}`

export default function PaymentForm() {
  const [params] = useSearchParams()
  const studentId = params.get('studentId')
  const accounts = useLoad<Account[]>('/accounts')
  const colleges = useLoad<College[]>('/colleges')
  const agents = useLoad<Agent[]>('/agents')
  const student = useLoad<StudentDetail>(studentId ? `/students/${studentId}` : null)
  const error = accounts.error || colleges.error || agents.error || student.error
  const ready = accounts.data && colleges.data && agents.data && (!studentId || student.data)

  return (
    <>
      <PageHeader
        title="Add payment"
        back={<TextLink to={studentId ? `/students/${studentId}` : '/payments'}>← Back</TextLink>}
      />
      <ErrorMessage>{error}</ErrorMessage>
      {!ready && !error && <p className="text-slate-500">Loading…</p>}
      {ready && (
        <Form
          accounts={accounts.data!.filter((a) => a.active)}
          colleges={colleges.data!}
          agents={agents.data!}
          initialStudent={student.data?.student ?? null}
          initialType={(params.get('type') as PaymentType) || 'FEE_COLLECTED'}
        />
      )}
    </>
  )
}

function Form({
  accounts,
  colleges,
  agents,
  initialStudent,
  initialType,
}: {
  accounts: Account[]
  colleges: College[]
  agents: Agent[]
  initialStudent: StudentRow | null
  initialType: PaymentType
}) {
  const navigate = useNavigate()
  const { isAdmin } = useSession()
  const { busy, error, fields, submit } = useSubmit()
  const [type, setType] = useState<PaymentType>(PAYMENT_TYPES[initialType] ? initialType : 'FEE_COLLECTED')
  const [mode, setMode] = useState<PaymentMode>('CASH')
  const [student, setStudent] = useState<StudentRow | null>(initialStudent)
  const [collegeId, setCollegeId] = useState('')
  const [agentId, setAgentId] = useState('')
  // Picks the only account of the chosen kind, to save a tap
  const onlyAccount = (m: PaymentMode) => {
    const list = accounts.filter((a) => (m === 'CASH') === (a.type === 'CASH'))
    return list.length === 1 ? String(list[0].id) : ''
  }
  const [accountId, setAccountId] = useState(() => onlyAccount('CASH'))
  const chooseMode = (m: PaymentMode) => {
    setMode(m)
    setAccountId(onlyAccount(m))
  }
  const [fromId, setFromId] = useState('')
  const [toId, setToId] = useState('')
  const [amount, setAmount] = useState('')
  const [receipts, setReceipts] = useState<File[]>([])
  const [progress, setProgress] = useState('')

  const links = LINKS[type]
  const flow = PAYMENT_TYPES[type].flow
  const isTransfer = flow === 'TRANSFER'
  const linkedStudent = links.student ? student : null
  // Paid to the student's own college and agent
  const fixedCollege = type === 'PAID_TO_COLLEGE' || (type === 'SERVICE_CHARGE' && linkedStudent) ? linkedStudent?.collegeId : undefined
  const fixedAgent = type === 'AGENT_COMMISSION' ? linkedStudent?.agentId : undefined
  const ownAccounts = accounts.filter((a) => (mode === 'CASH') === (a.type === 'CASH'))
  const from = accounts.find((a) => String(a.id) === fromId)
  const to = accounts.find((a) => String(a.id) === toId)
  const transferMode: PaymentMode = from?.type === 'CASH' || to?.type === 'CASH' ? 'CASH' : 'BANK'


  const own = accounts.find((a) => String(a.id) === accountId)
  const summary = !amount
    ? ''
    : isTransfer
      ? from && to && `${money(Number(amount))} moves from ${from.name} to ${to.name}.`
      : own && `${money(Number(amount))} ${flow === 'IN' ? 'comes into' : 'goes out of'} ${own.name}.`

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const college = fixedCollege ?? (links.college && collegeId ? Number(collegeId) : null)
    const agent = fixedAgent ?? (links.agent && agentId ? Number(agentId) : null)
    const body = {
      paymentDate: text('paymentDate'),
      amount: Number(amount),
      type,
      mode: isTransfer ? transferMode : mode,
      fromAccountId: isTransfer ? Number(fromId) || null : flow === 'OUT' ? Number(accountId) || null : null,
      toAccountId: isTransfer ? Number(toId) || null : flow === 'IN' ? Number(accountId) || null : null,
      studentId: linkedStudent?.id ?? null,
      collegeId: college,
      agentId: agent,
      referenceNo: text('referenceNo'),
      counterparty: text('counterparty'),
      remarks: text('remarks'),
    }
    const ok = await submit(async () => {
      if (links.student === 'required' && !linkedStudent) throw new Error('Choose the student')
      setProgress('Saving…')
      const saved = await api<Payment>('/payments', { method: 'POST', body })
      const failed: string[] = []
      for (const [i, file] of receipts.entries()) {
        setProgress(`Uploading receipt ${i + 1} of ${receipts.length}…`)
        try {
          await uploadDocument(`/payments/${saved.id}/documents`, file)
        } catch (e) {
          failed.push(`${file.name}: ${e instanceof Error ? e.message : 'not uploaded'}`)
        }
      }
      const warning = failed.length ? `The payment is saved, but a receipt was not uploaded. ${failed.join(' ')}` : ''
      if (saved.studentId) navigate(`/students/${saved.studentId}`, { state: { warning } })
      else navigate('/payments', { state: { warning } })
    })
    if (!ok) setProgress('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card title="What happened?">
        <Choice
          label="Type of payment"
          value={type}
          onChange={setType}
          options={PAYMENT_TYPE_LIST.map((t) => ({ value: t, label: PAYMENT_TYPES[t].label, hint: PAYMENT_TYPES[t].hint }))}
          wide
        />
        <p className="mt-2 text-sm text-slate-600">{PAYMENT_TYPES[type].hint}.</p>
      </Card>

      {(links.student || links.college || links.agent) && (
        <Card title={type === 'FEE_COLLECTED' ? 'From which student?' : 'Linked to'}>
          <div className="grid gap-4 sm:grid-cols-2">
            {links.student && (
              <StudentPicker
                value={student}
                onChange={setStudent}
                required={links.student === 'required'}
                error={fields.studentId}
              />
            )}
            {links.college &&
              (fixedCollege ? (
                <p className="text-sm text-slate-600 sm:col-span-2">
                  College: <span className="font-medium text-slate-900">{linkedStudent?.collegeName}</span>
                </p>
              ) : (
                <SelectField
                  label="College"
                  required={links.college === 'required'}
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  error={fields.collegeId}
                >
                  <option value="">{links.college === 'required' ? 'Choose a college' : 'Not for one college'}</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectField>
              ))}
            {links.agent &&
              (linkedStudent ? (
                <p className="text-sm text-slate-600 sm:col-span-2">
                  Agent:{' '}
                  {linkedStudent.agentName ? (
                    <span className="font-medium text-slate-900">{linkedStudent.agentName}</span>
                  ) : (
                    <span className="text-red-700">this student came directly, without an agent</span>
                  )}
                </p>
              ) : (
                <SelectField
                  label="Agent"
                  required
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                  error={fields.agentId}
                >
                  <option value="">Choose an agent</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </SelectField>
              ))}
          </div>
        </Card>
      )}

      <Card title="Amount and account">
        {accounts.length === 0 && (
          <div className="mb-4">
            <Notice>
              There are no cash or bank accounts yet.{' '}
              {isAdmin ? <TextLink to="/accounts">Add them under Cash & bank.</TextLink> : 'Ask an admin to add them.'}
            </Notice>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Date"
            name="paymentDate"
            type="date"
            required
            max={today()}
            defaultValue={today()}
            error={fields.paymentDate}
          />
          <Field
            label="Amount (₹)"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={fields.amount}
          />
          {isTransfer ? (
            <>
              <SelectField label="From account" required value={fromId} onChange={(e) => setFromId(e.target.value)}>
                <option value="">Choose</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {accountName(a)}
                  </option>
                ))}
              </SelectField>
              <SelectField label="To account" required value={toId} onChange={(e) => setToId(e.target.value)}>
                <option value="">Choose</option>
                {accounts
                  .filter((a) => String(a.id) !== fromId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {accountName(a)}
                    </option>
                  ))}
              </SelectField>
            </>
          ) : (
            <>
              <Choice
                label="Mode"
                value={mode}
                onChange={chooseMode}
                options={(Object.keys(MODES) as PaymentMode[]).map((m) => ({ value: m, label: MODES[m] }))}
              />
              <SelectField
                label={
                  mode === 'CASH'
                    ? flow === 'IN'
                      ? 'Cash kept at'
                      : 'Cash paid from'
                    : flow === 'IN'
                      ? 'Received in our account'
                      : 'Paid from our account'
                }
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                hint={ownAccounts.length === 0 ? `No ${mode === 'CASH' ? 'cash' : 'bank'} account has been added.` : undefined}
              >
                <option value="">Choose</option>
                {ownAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {accountName(a)}
                  </option>
                ))}
              </SelectField>
              <Field
                label={
                  mode === 'CASH'
                    ? flow === 'IN'
                      ? 'Received from (name)'
                      : 'Handed to (name)'
                    : flow === 'IN'
                      ? 'Their account or UPI ID'
                      : 'Paid to account or UPI ID'
                }
                name="counterparty"
                maxLength={200}
                hint={mode === 'CASH' ? 'Optional' : 'For example name@okbank, or bank and last digits'}
                error={fields.counterparty}
              />
            </>
          )}
          {(isTransfer || mode !== 'CASH') && (
            <Field label="Reference or UTR number" name="referenceNo" maxLength={80} error={fields.referenceNo} />
          )}
          <TextAreaField label="Remarks" name="remarks" maxLength={500} rows={2} error={fields.remarks} />
        </div>
        {summary && <p className="mt-4 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">{summary}</p>}
      </Card>

      <Card title="Receipt">
        <div className="space-y-3">
          <FilePicker onFiles={(files) => setReceipts((r) => [...r, ...files])} />
          <p className="text-xs text-slate-500">Optional. A photo of the receipt, bank slip or UPI screenshot.</p>
          {receipts.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 text-sm">
              {receipts.map((file, i) => (
                <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    className="text-sm font-medium text-red-700 hover:underline"
                    onClick={() => setReceipts((r) => r.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <div className="space-y-3">
        <ErrorMessage>{error}</ErrorMessage>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy} className="w-full sm:w-auto">
            {busy ? progress || 'Please wait…' : 'Save payment'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(-1)} disabled={busy}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  )
}
