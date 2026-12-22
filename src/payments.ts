import type { Payment } from './api'
import type { Flow } from './format'
import { MODES, PAYMENT_TYPES } from './format'

/** Who the money came from or went to, in a few words. */
export function partyOf(p: Payment) {
  if (p.type === 'TRANSFER') return `${p.fromAccountName} → ${p.toAccountName}`
  return p.studentName ?? p.collegeName ?? p.agentName ?? p.counterparty ?? PAYMENT_TYPES[p.type].label
}

/** In or out. When looking at one account, a transfer is in or out of that account. */
export function flowOf(p: Payment, accountId?: number): Flow {
  if (accountId && p.type === 'TRANSFER') return p.toAccountId === accountId ? 'IN' : 'OUT'
  return PAYMENT_TYPES[p.type].flow
}

export const accountOf = (p: Payment) =>
  p.type === 'TRANSFER' ? `${MODES[p.mode]}` : `${MODES[p.mode]}, ${p.toAccountName ?? p.fromAccountName}`
