export type Role = 'ADMIN' | 'STAFF'
export type PaymentType =
  | 'FEE_COLLECTED'
  | 'SERVICE_CHARGE'
  | 'PAID_TO_COLLEGE'
  | 'ADVANCE_TO_COLLEGE'
  | 'AGENT_COMMISSION'
  | 'TRANSFER'
export type PaymentMode = 'CASH' | 'BANK' | 'UPI'
export type AccountType = 'CASH' | 'BANK'
export type DocumentType = 'AADHAAR' | 'ID_PROOF' | 'PHOTO' | 'APPLICATION_FORM' | 'MARKSHEET' | 'RECEIPT' | 'OTHER'

export interface User {
  id: number
  username: string
  role: Role
  active: boolean
  mustChangePassword: boolean
}

export interface AuthStatus {
  needsSetup: boolean
  user: User | null
}

export interface Course {
  id: number
  collegeId: number
  name: string
  active: boolean
}

export interface College {
  id: number
  name: string
  city: string | null
  contactPerson: string | null
  phone: string | null
  active: boolean
  courses: Course[]
}

export interface Agent {
  id: number
  name: string
  company: string | null
  phone: string | null
  email: string | null
  address: string | null
  active: boolean
  notes: string | null
}

export interface Account {
  id: number
  name: string
  type: AccountType
  bankName: string | null
  lastDigits: string | null
  openingBalance: number
  active: boolean
  notes: string | null
  balance: number
}

export interface StudentRow {
  id: number
  admissionDate: string
  name: string
  fatherName: string | null
  phone: string | null
  applicationNo: string | null
  collegeId: number
  collegeName: string
  courseId: number | null
  courseName: string | null
  agentId: number | null
  agentName: string | null
  totalFee: number | null
  collected: number
  paidToCollege: number
  balance: number | null
}

export interface Summary {
  totalFee: number | null
  collected: number
  balanceDue: number | null
  serviceCharge: number
  paidToCollege: number
  agentCommission: number
  net: number
}

export interface Payment {
  id: number
  paymentDate: string
  amount: number
  type: PaymentType
  mode: PaymentMode
  fromAccountId: number | null
  fromAccountName: string | null
  toAccountId: number | null
  toAccountName: string | null
  studentId: number | null
  studentName: string | null
  collegeId: number | null
  collegeName: string | null
  agentId: number | null
  agentName: string | null
  referenceNo: string | null
  counterparty: string | null
  remarks: string | null
  createdBy: string
  createdAt: string
  cancelledAt: string | null
  cancelledBy: string | null
  cancelReason: string | null
  documents: number
}

export interface Doc {
  id: number
  studentId: number | null
  paymentId: number | null
  docType: DocumentType
  originalName: string
  contentType: string
  sizeBytes: number
  uploadedBy: string
  uploadedAt: string
}

export interface StudentDetail {
  student: StudentRow
  address: string | null
  notes: string | null
  createdBy: string | null
  createdAt: string
  summary: Summary
  payments: Payment[]
  documents: Doc[]
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pages: number
}

export interface PaymentPage extends Page<Payment> {
  moneyIn: number
  moneyOut: number
}

export interface Totals {
  feesCollected: number
  serviceCharge: number
  paidToColleges: number
  agentCommission: number
  net: number
}

export interface Dashboard {
  admissionsThisMonth: number
  admissionsTotal: number
  thisMonth: Totals
  overall: Totals
  cashInHand: number
  inBank: number
  accounts: Account[]
  recentPayments: Payment[]
  recentAdmissions: StudentRow[]
}

export interface CollegeReport {
  id: number
  name: string
  active: boolean
  admissions: number
  feesCollected: number
  paidToCollege: number
  advances: number
  serviceCharge: number
}

export interface AgentReport {
  id: number
  name: string
  active: boolean
  admissions: number
  feesCollected: number
  commissionPaid: number
}

export interface AuditEntry {
  id: number
  createdAt: string
  username: string | null
  action: string
  entityType: string
  entityId: number | null
  summary: string
  beforeData: string | null
  afterData: string | null
}

export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}, code = '') {
    super(message)
    this.status = status
    this.fields = fields
    this.code = code
  }
}

/** Sent on window when the server says the session has ended. */
export const SIGNED_OUT = 'ssa:signed-out'

/** Sent on window when the server asks the user to choose a new password first. */
export const PASSWORD_CHANGE = 'ssa:password-change'

const FALLBACK: Record<number, string> = {
  401: 'Please sign in again',
  403: 'You do not have permission to do this',
  404: 'Not found',
  413: 'The file is too large. The limit is 10 MB.',
}

function csrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

/** Calls the backend. A FormData body is sent as a file upload, anything else as JSON. */
export async function api<T = void>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = 'GET', body, signal } = options
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken()
  const isUpload = body instanceof FormData
  if (body !== undefined && !isUpload) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: isUpload ? body : JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new ApiError(0, 'Cannot reach the server. Check your connection.')
  }

  const text = await response.text()
  if (response.ok) return (text ? JSON.parse(text) : undefined) as T

  if (response.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event(SIGNED_OUT))
  let problem: { detail?: string; errors?: Record<string, string>; code?: string } = {}
  try {
    problem = JSON.parse(text)
  } catch {
    // Not every error has a JSON body, for example when the backend is not running
  }
  if (problem.code === 'PASSWORD_CHANGE_REQUIRED') window.dispatchEvent(new Event(PASSWORD_CHANGE))
  const message =
    problem.detail ?? FALLBACK[response.status] ?? 'The server is not responding. Make sure the backend is running.'
  throw new ApiError(response.status, message, problem.errors, problem.code)
}

/** Builds "?a=1&b=2", leaving out empty values. */
export function query(params: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value != null && value !== false) search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

/** Loads every page of a list, for exports. */
export async function loadAll<T>(path: string, params: Record<string, string | number | boolean | null | undefined>) {
  const items: T[] = []
  for (let page = 0; ; page++) {
    const result = await api<Page<T>>(path + query({ ...params, page, size: 100 }))
    items.push(...result.items)
    if (page + 1 >= result.pages) return items
  }
}

export const fileUrl = (doc: Doc, download = false) => `/api/documents/${doc.id}/file${download ? '?download=true' : ''}`
