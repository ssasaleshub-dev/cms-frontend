import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api } from '../api'
import type { Account, Agent, College, DocumentType, PaymentMode, StudentDetail, StudentRow } from '../api'
import { DocTypeSelect, FilePicker } from '../components/Documents'
import { uploadDocument } from '../files'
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
import { MODES, today } from '../format'
import { useLoad, useSubmit } from '../hooks'

interface Pending {
  file: File
  type: DocumentType
}

export default function StudentForm() {
  const { id } = useParams()
  const existing = useLoad<StudentDetail>(id ? `/students/${id}` : null)
  const colleges = useLoad<College[]>('/colleges')
  const agents = useLoad<Agent[]>('/agents')
  const accounts = useLoad<Account[]>('/accounts')
  const error = colleges.error || agents.error || accounts.error || (id ? existing.error : '')

  const ready = colleges.data && agents.data && accounts.data && (!id || existing.data)
  return (
    <>
      <PageHeader
        title={id ? 'Edit admission' : 'New admission'}
        back={<TextLink to={id ? `/students/${id}` : '/students'}>← Back</TextLink>}
      />
      <ErrorMessage>{error}</ErrorMessage>
      {!ready && !error && <p className="text-slate-500">Loading…</p>}
      {ready && colleges.data!.length === 0 && (
        <Notice>
          Add the colleges you work with first, under <TextLink to="/colleges">Colleges</TextLink>.
        </Notice>
      )}
      {ready && colleges.data!.length > 0 && (
        <AdmissionForm
          detail={id ? existing.data : undefined}
          colleges={colleges.data!}
          agents={agents.data!}
          accounts={accounts.data!.filter((a) => a.active)}
        />
      )}
    </>
  )
}

function AdmissionForm({
  detail,
  colleges,
  agents,
  accounts,
}: {
  detail?: StudentDetail
  colleges: College[]
  agents: Agent[]
  accounts: Account[]
}) {
  const navigate = useNavigate()
  const s = detail?.student
  const { busy, error, fields, submit } = useSubmit()
  const [collegeId, setCollegeId] = useState(s ? String(s.collegeId) : '')
  const [courseId, setCourseId] = useState(s?.courseId ? String(s.courseId) : '')
  const [mode, setMode] = useState<PaymentMode>('CASH')
  const [files, setFiles] = useState<Pending[]>([])
  const [docType, setDocType] = useState<DocumentType>('AADHAAR')
  const [progress, setProgress] = useState('')

  // Inactive choices stay visible only when this student already has them
  const collegeOptions = colleges.filter((c) => c.active || c.id === s?.collegeId)
  const college = colleges.find((c) => String(c.id) === collegeId)
  const courseOptions = (college?.courses ?? []).filter((c) => c.active || c.id === s?.courseId)
  const agentOptions = agents.filter((a) => a.active || a.id === s?.agentId)
  const payAccounts = accounts.filter((a) => (mode === 'CASH') === (a.type === 'CASH'))

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const number = (name: string) => (text(name) ? Number(text(name)) : null)
    const body = {
      admissionDate: text('admissionDate'),
      name: text('name'),
      fatherName: text('fatherName'),
      phone: text('phone'),
      address: text('address'),
      collegeId: Number(collegeId),
      courseId: courseId ? Number(courseId) : null,
      applicationNo: text('applicationNo'),
      agentId: number('agentId'),
      totalFee: number('totalFee'),
      notes: text('notes'),
    }
    const paid = number('paidNow')
    const warnings: string[] = []

    const ok = await submit(async () => {
      if (paid && !text('accountId')) throw new Error('Choose where the fees paid now were received')
      setProgress('Saving…')
      const saved = s
        ? await api<StudentRow>(`/students/${s.id}`, { method: 'PUT', body })
        : await api<StudentRow>('/students', { method: 'POST', body })
      if (!s && paid) {
        setProgress('Saving the payment…')
        try {
          await api('/payments', {
            method: 'POST',
            body: {
              paymentDate: body.admissionDate,
              amount: paid,
              type: 'FEE_COLLECTED',
              mode,
              toAccountId: Number(text('accountId')),
              studentId: saved.id,
              referenceNo: text('referenceNo'),
              remarks: 'Paid at admission',
            },
          })
        } catch (e) {
          warnings.push(`The fees paid now were not saved: ${e instanceof Error ? e.message : ''} Add them as a payment.`)
        }
      }
      for (const [i, p] of files.entries()) {
        setProgress(`Uploading document ${i + 1} of ${files.length}…`)
        try {
          await uploadDocument(`/students/${saved.id}/documents`, p.file, p.type)
        } catch (e) {
          warnings.push(`${p.file.name} was not uploaded: ${e instanceof Error ? e.message : ''}`)
        }
      }
      navigate(`/students/${saved.id}`, { state: { warning: warnings.join(' ') } })
    })
    if (!ok) setProgress('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card title="Student">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Admission date"
            name="admissionDate"
            type="date"
            required
            max={today()}
            defaultValue={s?.admissionDate ?? today()}
            error={fields.admissionDate}
          />
          <Field
            label="Application number"
            name="applicationNo"
            maxLength={60}
            defaultValue={s?.applicationNo ?? ''}
            error={fields.applicationNo}
          />
          <Field label="Student name" name="name" required maxLength={120} defaultValue={s?.name} error={fields.name} />
          <Field
            label="Father's name (S/o)"
            name="fatherName"
            maxLength={120}
            defaultValue={s?.fatherName ?? ''}
            error={fields.fatherName}
          />
          <Field
            label="Phone"
            name="phone"
            type="tel"
            inputMode="tel"
            maxLength={20}
            defaultValue={s?.phone ?? ''}
            error={fields.phone}
          />
          <TextAreaField
            label="Address"
            name="address"
            maxLength={500}
            rows={2}
            defaultValue={detail?.address ?? ''}
            error={fields.address}
          />
        </div>
      </Card>

      <Card title="College and fees">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="College"
            required
            value={collegeId}
            onChange={(e) => {
              setCollegeId(e.target.value)
              setCourseId('')
            }}
            error={fields.collegeId}
          >
            <option value="">Choose a college</option>
            {collegeOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.city ? `, ${c.city}` : ''}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Course"
            value={courseId}
            disabled={!collegeId}
            onChange={(e) => setCourseId(e.target.value)}
            hint={collegeId && courseOptions.length === 0 ? 'This college has no courses yet. Add them under Colleges.' : undefined}
            error={fields.courseId}
          >
            <option value="">{collegeId ? 'Choose a course' : 'Choose a college first'}</option>
            {courseOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Agent" name="agentId" defaultValue={s?.agentId ?? ''} error={fields.agentId}>
            <option value="">Direct (no agent)</option>
            {agentOptions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.company ? `${a.name} (${a.company})` : a.name}
              </option>
            ))}
          </SelectField>
          <Field
            label="Total fee agreed"
            name="totalFee"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            defaultValue={s?.totalFee ?? ''}
            hint="Optional. When it is set, the balance due is shown."
            error={fields.totalFee}
          />
          <TextAreaField label="Notes" name="notes" maxLength={2000} defaultValue={detail?.notes ?? ''} error={fields.notes} />
        </div>
      </Card>

      {!s && (
        <Card title="Fees paid now">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Amount paid at admission"
              name="paidNow"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              hint="Leave empty if nothing was paid. Later payments are added from the student's page."
            />
            <Choice
              label="Paid by"
              value={mode}
              onChange={setMode}
              options={(Object.keys(MODES) as PaymentMode[]).map((m) => ({ value: m, label: MODES[m] }))}
            />
            <SelectField label={mode === 'CASH' ? 'Cash kept at' : 'Received in account'} name="accountId" key={mode}>
              <option value="">Choose</option>
              {payAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                  {a.lastDigits ? ` ••${a.lastDigits}` : ''}
                </option>
              ))}
            </SelectField>
            {mode !== 'CASH' && <Field label="Reference or UTR number" name="referenceNo" maxLength={80} />}
          </div>
          {payAccounts.length === 0 && (
            <p className="mt-3 text-sm text-amber-800">
              There is no {mode === 'CASH' ? 'cash' : 'bank'} account yet. An admin adds them under Cash & bank.
            </p>
          )}
        </Card>
      )}

      {!s && (
        <Card title="Documents">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <DocTypeSelect value={docType} onChange={setDocType} />
              <FilePicker onFiles={(list) => setFiles((f) => [...f, ...list.map((file) => ({ file, type: docType }))])} />
            </div>
            <p className="text-xs text-slate-500">
              Aadhaar, ID proof, the filled application form and others. Photos (JPEG, PNG, WebP) or PDF, up to 10 MB.
              They are uploaded when you save.
            </p>
            {files.length > 0 && (
              <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 text-sm">
                {files.map((p, i) => (
                  <li key={`${p.file.name}-${i}`} className="flex flex-wrap items-center gap-3 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate">{p.file.name}</span>
                    <DocTypeSelect
                      label={`Type of ${p.file.name}`}
                      value={p.type}
                      onChange={(type) => setFiles((f) => f.map((x, j) => (j === i ? { ...x, type } : x)))}
                    />
                    <button
                      type="button"
                      className="text-sm font-medium text-red-700 hover:underline"
                      onClick={() => setFiles((f) => f.filter((_, j) => j !== i))}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      )}

      <div className="space-y-3">
        <ErrorMessage>{error}</ErrorMessage>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy} className="w-full sm:w-auto">
            {busy ? progress || 'Please wait…' : s ? 'Save changes' : 'Save admission'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(-1)} disabled={busy}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  )
}
