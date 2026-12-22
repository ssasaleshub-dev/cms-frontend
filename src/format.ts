import type { DocumentType, PaymentMode, PaymentType } from './api'

// Change these two to use another currency
const CURRENCY = 'INR'
const LOCALE = 'en-IN'

const moneyFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY })
const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })

export const money = (value: number) => moneyFormat.format(value)

/** Formats a yyyy-mm-dd date without shifting it between time zones. */
export const date = (value: string) => dateFormat.format(new Date(`${value}T00:00:00`))

export const dateTime = (value: string) => dateTimeFormat.format(new Date(value))

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Today in local time as yyyy-mm-dd. */
export const today = () => iso(new Date())

/** Quick choices for report periods. */
export function periods() {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  // The Indian financial year starts on 1 April
  const fyStart = m >= 3 ? y : y - 1
  return [
    { label: 'This month', from: iso(new Date(y, m, 1)), to: today() },
    { label: 'Last month', from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) },
    { label: 'This financial year', from: iso(new Date(fyStart, 3, 1)), to: today() },
    { label: 'All time', from: '', to: '' },
  ]
}

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

export type Flow = 'IN' | 'OUT' | 'TRANSFER'

export const PAYMENT_TYPES: Record<PaymentType, { label: string; flow: Flow; hint: string }> = {
  FEE_COLLECTED: { label: 'Fee collected', flow: 'IN', hint: 'A student paid you' },
  PAID_TO_COLLEGE: { label: 'Paid to college', flow: 'OUT', hint: "You paid a college, usually a student's fee" },
  ADVANCE_TO_COLLEGE: { label: 'Advance to college', flow: 'OUT', hint: 'Paid ahead, not for one student' },
  AGENT_COMMISSION: { label: 'Agent commission', flow: 'OUT', hint: 'You paid an agent' },
  SERVICE_CHARGE: { label: 'Service charge received', flow: 'IN', hint: 'A college or student paid your charge' },
  TRANSFER: { label: 'Transfer', flow: 'TRANSFER', hint: 'Between your own accounts, such as a cash deposit' },
}

export const PAYMENT_TYPE_LIST = Object.keys(PAYMENT_TYPES) as PaymentType[]

export const MODES: Record<PaymentMode, string> = { CASH: 'Cash', BANK: 'Bank transfer', UPI: 'UPI' }

export const DOC_TYPES: Record<DocumentType, string> = {
  AADHAAR: 'Aadhaar',
  ID_PROOF: 'ID proof',
  PHOTO: 'Photo',
  APPLICATION_FORM: 'Application form',
  MARKSHEET: 'Marksheet',
  RECEIPT: 'Receipt',
  OTHER: 'Other',
}

export const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ')
