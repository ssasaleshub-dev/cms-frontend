import type { CommissionStatus, StudentStatus } from './api'

// Change these two to use another currency
const CURRENCY = 'INR'
const LOCALE = 'en-IN'

const moneyFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY })
const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })

export const money = (value: number) => moneyFormat.format(value)

/** Formats a yyyy-mm-dd date without shifting it between time zones. */
export const date = (value: string) => dateFormat.format(new Date(`${value}T00:00:00`))

/** Today in local time as yyyy-mm-dd. */
export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const STUDENT_STATUSES: StudentStatus[] = [
  'ENQUIRY',
  'APPLIED',
  'OFFERED',
  'ENROLLED',
  'COMPLETED',
  'WITHDRAWN',
]
export const COMMISSION_STATUSES: CommissionStatus[] = ['PENDING', 'APPROVED', 'PAID', 'CANCELLED']

export const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase()
