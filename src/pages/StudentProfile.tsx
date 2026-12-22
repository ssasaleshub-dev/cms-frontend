import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import type { StudentDetail } from '../api'
import { DocumentList, DocumentUploader } from '../components/Documents'
import PaymentDetail from '../components/PaymentDetail'
import { accountOf } from '../payments'
import {
  Amount,
  Badge,
  Button,
  ButtonLink,
  Card,
  Cell,
  Details,
  ErrorMessage,
  FormModal,
  LinkButton,
  Notice,
  PageHeader,
  Stat,
  Table,
  TextLink,
} from '../components/ui'
import { date, dateTime, money, PAYMENT_TYPES } from '../format'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

export default function StudentProfile() {
  const { id } = useParams()
  const { isAdmin } = useSession()
  const location = useLocation()
  const warning = (location.state as { warning?: string } | null)?.warning
  const { data, error, reload } = useLoad<StudentDetail>(`/students/${id}`)
  const [payment, setPayment] = useState<number>()
  const [deleting, setDeleting] = useState(false)
  const s = data?.student
  const sum = data?.summary

  return (
    <>
      <PageHeader title={s?.name ?? 'Student'} back={<TextLink to="/students">← Admissions</TextLink>}>
        {s && (
          <>
            <ButtonLink to={`/payments/new?studentId=${s.id}`} variant="accent">
              + Add payment
            </ButtonLink>
            <ButtonLink to={`/students/${s.id}/edit`} variant="secondary">
              Edit
            </ButtonLink>
            {isAdmin && (
              <Button variant="secondary" onClick={() => setDeleting(true)}>
                Delete
              </Button>
            )}
          </>
        )}
      </PageHeader>
      <ErrorMessage>{error}</ErrorMessage>
      {warning && <Notice>{warning}</Notice>}
      {s && sum && data && (
        <div className="mt-4 space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <Stat label="Total fee agreed" value={sum.totalFee == null ? 'Not set' : money(sum.totalFee)} />
            <Stat label="Fees collected" value={money(sum.collected)} />
            <Stat
              label="Balance due"
              value={sum.balanceDue == null ? '-' : money(sum.balanceDue)}
              tone={sum.balanceDue != null && sum.balanceDue > 0 ? 'bad' : undefined}
              note={sum.balanceDue != null && sum.balanceDue < 0 ? 'Paid more than the agreed fee' : undefined}
            />
            <Stat label="Paid to college" value={money(sum.paidToCollege)} />
            <Stat label="Agent commission paid" value={money(sum.agentCommission)} />
            <Stat
              label="Net for SSA"
              value={money(sum.net)}
              tone={sum.net < 0 ? 'bad' : 'good'}
              note={sum.serviceCharge ? `Includes ${money(sum.serviceCharge)} service charge` : undefined}
            />
          </div>

          <Card title="Admission details">
            <Details
              items={[
                ['Admission date', date(s.admissionDate)],
                ['Application number', s.applicationNo],
                ["Father's name (S/o)", s.fatherName],
                ['Phone', s.phone && <a className="text-brand-700 hover:underline" href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a>],
                ['College', s.collegeName],
                ['Course', s.courseName],
                ['Agent', s.agentName ?? 'Direct (no agent)'],
                ['Address', data.address],
                ['Notes', data.notes && <span className="whitespace-pre-line">{data.notes}</span>],
                ['Added by', `${data.createdBy ?? '-'}, ${dateTime(data.createdAt)}`],
              ]}
            />
          </Card>

          <Card title="Payments">
            <Table
              columns={['Date', 'Type', 'Amount', 'Mode', 'Reference', '']}
              loading={false}
              empty="No payments yet. Use Add payment when the student pays, or when you pay the college or agent."
            >
              {data.payments.map((p) => (
                <tr key={p.id} className={p.cancelledAt ? 'bg-slate-50' : ''}>
                  <Cell main={<span className="whitespace-nowrap">{date(p.paymentDate)}</span>} />
                  <Cell main={PAYMENT_TYPES[p.type].label} sub={p.cancelledAt && <Badge>Cancelled</Badge>} />
                  <Cell main={<Amount value={p.amount} flow={PAYMENT_TYPES[p.type].flow} strike={!!p.cancelledAt} />} />
                  <Cell main={accountOf(p)} />
                  <Cell main={p.referenceNo} sub={p.documents > 0 && `${p.documents} receipt${p.documents > 1 ? 's' : ''}`} />
                  <Cell main={<LinkButton onClick={() => setPayment(p.id)}>View</LinkButton>} />
                </tr>
              ))}
            </Table>
          </Card>

          <Card title="Documents">
            <div className="space-y-4">
              <DocumentUploader path={`/students/${s.id}/documents`} withType onUploaded={reload} />
              <DocumentList documents={data.documents} onChanged={reload} />
            </div>
          </Card>
        </div>
      )}
      {payment && <PaymentDetail id={payment} onClose={() => setPayment(undefined)} onChanged={reload} />}
      {deleting && s && <DeleteStudent id={s.id} name={s.name} onClose={() => setDeleting(false)} />}
    </>
  )
}

function DeleteStudent({ id, name, onClose }: { id: number; name: string; onClose: () => void }) {
  const navigate = useNavigate()
  const { busy, error, submit } = useSubmit()
  return (
    <FormModal
      title={`Delete ${name}?`}
      submitLabel="Delete admission"
      danger
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async () => {
        if (await submit(() => api(`/students/${id}`, { method: 'DELETE' }))) navigate('/students')
      }}
    >
      <p className="text-sm text-slate-600 sm:col-span-2">
        Only for an admission entered by mistake. A student with payments, even cancelled ones, cannot be deleted, and
        documents must be deleted first. The change history keeps a copy of the details.
      </p>
    </FormModal>
  )
}
