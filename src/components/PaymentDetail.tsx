import { useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../api'
import type { Doc, Payment } from '../api'
import { date, dateTime, MODES, money, PAYMENT_TYPES } from '../format'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'
import { DocumentList, DocumentUploader } from './Documents'
import { Badge, Button, Details, ErrorMessage, Field, Modal, TextLink } from './ui'

function detailsOf(p: Payment) {
  const items: [string, ReactNode][] = [
    ['Date', date(p.paymentDate)],
    ['Amount', money(p.amount)],
    ['Type', PAYMENT_TYPES[p.type].label],
    ['Mode', MODES[p.mode]],
  ]
  if (p.fromAccountName) items.push(['Paid from', p.fromAccountName])
  if (p.toAccountName) items.push(['Received in', p.toAccountName])
  if (p.studentId) items.push(['Student', <TextLink key="student" to={`/students/${p.studentId}`}>{p.studentName}</TextLink>])
  if (p.collegeName) items.push(['College', p.collegeName])
  if (p.agentName) items.push(['Agent', p.agentName])
  items.push(
    ['Their account, UPI ID or name', p.counterparty],
    ['Reference or UTR', p.referenceNo],
    ['Remarks', p.remarks],
    ['Entered by', `${p.createdBy}, ${dateTime(p.createdAt)}`],
  )
  return items
}

export default function PaymentDetail({
  id,
  onClose,
  onChanged,
}: {
  id: number
  onClose: () => void
  onChanged: () => void
}) {
  const { isAdmin } = useSession()
  const { data, error, reload } = useLoad<{ payment: Payment; documents: Doc[] }>(`/payments/${id}`)
  const [cancelling, setCancelling] = useState(false)
  const p = data?.payment
  const changed = () => {
    reload()
    onChanged()
  }

  return (
    <Modal
      title={p ? `${PAYMENT_TYPES[p.type].label}, ${money(p.amount)}` : 'Payment'}
      onClose={onClose}
      actions={
        p &&
        !p.cancelledAt &&
        isAdmin &&
        !cancelling && (
          <Button variant="danger" onClick={() => setCancelling(true)}>
            Cancel this payment
          </Button>
        )
      }
    >
      <ErrorMessage>{error}</ErrorMessage>
      {p && data && (
        <div className="space-y-6">
          {p.cancelledAt && (
            <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <Badge>Cancelled</Badge> by {p.cancelledBy} on {dateTime(p.cancelledAt)}. Reason: {p.cancelReason}. It no
              longer counts in any total.
            </p>
          )}
          <Details items={detailsOf(p)} />
          {cancelling && (
            <CancelForm
              payment={p}
              onClose={() => setCancelling(false)}
              onDone={() => {
                setCancelling(false)
                changed()
              }}
            />
          )}
          <section className="space-y-3">
            <h3 className="font-semibold">Receipts</h3>
            {!p.cancelledAt && <DocumentUploader path={`/payments/${p.id}/documents`} withType={false} onUploaded={changed} />}
            <DocumentList documents={data.documents} onChanged={changed} />
          </section>
        </div>
      )}
    </Modal>
  )
}

function CancelForm({ payment, onClose, onDone }: { payment: Payment; onClose: () => void; onDone: () => void }) {
  const { busy, error, fields, submit } = useSubmit()
  const [reason, setReason] = useState('')
  return (
    <div className="space-y-3 rounded-md border border-red-200 bg-red-50 p-4">
      <p className="text-sm text-red-900">
        Payments are never deleted. Cancelling keeps this entry, marked as cancelled, and removes it from all totals. If
        something was entered wrongly, cancel it and enter it again.
      </p>
      <Field
        label="Reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        required
        maxLength={300}
        placeholder="For example: entered twice"
        error={fields.reason}
      />
      <ErrorMessage>{error}</ErrorMessage>
      <div className="flex gap-3">
        <Button
          variant="danger"
          disabled={busy || reason.trim().length < 3}
          onClick={async () => {
            if (await submit(() => api(`/payments/${payment.id}/cancel`, { method: 'POST', body: { reason } }))) onDone()
          }}
        >
          {busy ? 'Please wait…' : 'Cancel payment'}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Keep it
        </Button>
      </div>
    </div>
  )
}
