export type Role = 'ADMIN' | 'STAFF'
export type StudentStatus = 'ENQUIRY' | 'APPLIED' | 'OFFERED' | 'ENROLLED' | 'COMPLETED' | 'WITHDRAWN'
export type CommissionStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'CANCELLED'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  active: boolean
}

export interface AuthStatus {
  needsSetup: boolean
  user: User | null
}

export interface Agent {
  id: number
  name: string
  company: string | null
  email: string | null
  phone: string | null
  address: string | null
  commissionRate: number
  active: boolean
  notes: string | null
}

export interface AgentOption {
  id: number
  name: string
  company: string | null
}

export interface Student {
  id: number
  name: string
  email: string | null
  phone: string | null
  country: string | null
  institution: string | null
  course: string | null
  intake: string | null
  fee: number
  status: StudentStatus
  agentId: number | null
  agentName: string | null
  notes: string | null
}

export interface Commission {
  id: number
  studentId: number
  studentName: string
  agentId: number
  agentName: string
  baseAmount: number
  rate: number
  amount: number
  status: CommissionStatus
  dueDate: string | null
  paidDate: string | null
  paymentReference: string | null
  notes: string | null
}

export interface CommissionTotal {
  status: CommissionStatus
  count: number
  amount: number
}

export interface Dashboard {
  students: Partial<Record<StudentStatus, number>>
  activeAgents: number
  commissions: CommissionTotal[]
  recentStudents: Student[]
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pages: number
}

export class ApiError extends Error {
  status: number
  fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

/** Sent on window when the server says the session has ended. */
export const SIGNED_OUT = 'ssa:signed-out'

const FALLBACK: Record<number, string> = {
  401: 'Please sign in again',
  403: 'You do not have permission to do this',
  404: 'Not found',
}

function csrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

export async function api<T = void>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = 'GET', body, signal } = options
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken()
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`/api${path}`, { method, headers, body: JSON.stringify(body), signal })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new ApiError(0, 'Cannot reach the server. Check your connection.')
  }

  const text = await response.text()
  if (response.ok) return (text ? JSON.parse(text) : undefined) as T

  if (response.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event(SIGNED_OUT))
  let problem: { detail?: string; errors?: Record<string, string> } = {}
  try {
    problem = JSON.parse(text)
  } catch {
    // Not every error has a JSON body, for example when the backend is not running
  }
  const message =
    problem.detail ?? FALLBACK[response.status] ?? 'The server is not responding. Make sure the backend is running.'
  throw new ApiError(response.status, message, problem.errors)
}

/** Builds "?a=1&b=2", leaving out empty values. */
export function query(params: Record<string, string | number | null | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value != null) search.set(key, String(value))
  }
  return `?${search}`
}
