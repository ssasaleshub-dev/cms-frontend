import { useState } from 'react'
import { api } from '../api'
import type { Account, AccountType } from '../api'
import {
  ActiveBadge,
  Button,
  Cell,
  Choice,
  ErrorMessage,
  Field,
  FormModal,
  LinkButton,
  PageHeader,
  SelectField,
  Stat,
  Table,
  TextAreaField,
  TextLink,
} from '../components/ui'
import { money } from '../format'
import { useLoad, useSubmit } from '../hooks'
import { useSession } from '../session'

export default function Accounts() {
  const { isAdmin } = useSession()
  const { data, error, reload } = useLoad<Account[]>('/accounts')
  const [editing, setEditing] = useState<Account | 'new'>()
  const total = (type: AccountType) =>
    (data ?? []).filter((a) => a.type === type).reduce((sum, a) => sum + a.balance, 0)

  return (
    <>
      <PageHeader title="Cash and bank">
        {isAdmin && <Button onClick={() => setEditing('new')}>+ Add account</Button>}
      </PageHeader>
      <p className="mb-4 max-w-2xl text-sm text-slate-600">
        Every place that holds the business's money: each cash location, such as the office drawer, and each bank
        account. Balances are the opening balance plus every payment in, less every payment out.
        {!isAdmin && ' Only an admin can add or change accounts.'}
      </p>
      <ErrorMessage>{error}</ErrorMessage>
      {data && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-lg sm:gap-4">
          <Stat label="Cash in hand" value={money(total('CASH'))} />
          <Stat label="In bank" value={money(total('BANK'))} />
        </div>
      )}
      <Table
        columns={['Account', 'Kind', 'Opening balance', 'Balance now', 'Status', '']}
        loading={!data}
        empty={isAdmin ? 'No accounts yet. Add your cash locations and bank accounts.' : 'No accounts yet.'}
      >
        {(data ?? []).map((a) => (
          <tr key={a.id}>
            <Cell main={<TextLink to={`/payments?accountId=${a.id}`}>{a.name}</TextLink>} sub={a.notes} />
            <Cell main={a.type === 'CASH' ? 'Cash' : 'Bank'} sub={a.type === 'BANK' && [a.bankName, a.lastDigits && `••${a.lastDigits}`].filter(Boolean).join(' ')} />
            <Cell main={<span className="tabular-nums">{money(a.openingBalance)}</span>} />
            <Cell main={<span className={`font-medium tabular-nums ${a.balance < 0 ? 'text-red-700' : ''}`}>{money(a.balance)}</span>} />
            <Cell main={<ActiveBadge active={a.active} />} />
            <Cell main={isAdmin && <LinkButton aria-label={`Edit ${a.name}`} onClick={() => setEditing(a)}>Edit</LinkButton>} />
          </tr>
        ))}
      </Table>
      {editing && (
        <AccountForm
          account={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            reload()
          }}
        />
      )}
    </>
  )
}

function AccountForm({ account, onClose, onSaved }: { account?: Account; onClose: () => void; onSaved: () => void }) {
  const { busy, error, fields, submit } = useSubmit()
  const [type, setType] = useState<AccountType>(account?.type ?? 'CASH')

  async function save(data: FormData) {
    const body = {
      ...Object.fromEntries(data),
      type,
      lastDigits: String(data.get('lastDigits') ?? '') || null,
      openingBalance: Number(data.get('openingBalance') || 0),
      active: data.get('active') === 'true',
    }
    const ok = await submit(() =>
      account ? api(`/accounts/${account.id}`, { method: 'PUT', body }) : api('/accounts', { method: 'POST', body }),
    )
    if (ok) onSaved()
  }

  return (
    <FormModal title={account ? `Edit ${account.name}` : 'Add account'} busy={busy} error={error} onClose={onClose} onSubmit={save}>
      <Choice
        label="Kind"
        value={type}
        onChange={setType}
        options={[
          { value: 'CASH', label: 'Cash' },
          { value: 'BANK', label: 'Bank account (also for UPI)' },
        ]}
        wide
      />
      <Field
        label="Name"
        name="name"
        required
        maxLength={80}
        placeholder={type === 'CASH' ? 'Office cash' : 'Indian Bank current account'}
        defaultValue={account?.name}
        error={fields.name}
      />
      <Field
        label="Opening balance (₹)"
        name="openingBalance"
        type="number"
        step="0.01"
        defaultValue={account?.openingBalance ?? 0}
        hint="What it held before you started using SSA-CMS"
        error={fields.openingBalance}
      />
      {type === 'BANK' && (
        <>
          <Field label="Bank name" name="bankName" maxLength={80} defaultValue={account?.bankName ?? ''} error={fields.bankName} />
          <Field
            label="Last 4 digits of the account number"
            name="lastDigits"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            defaultValue={account?.lastDigits ?? ''}
            hint="Only the last 4 digits are kept, never the full number"
            error={fields.lastDigits}
          />
        </>
      )}
      <SelectField label="Status" name="active" defaultValue={String(account?.active ?? true)} hint="Inactive accounts cannot be used for new payments">
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </SelectField>
      <TextAreaField label="Notes" name="notes" maxLength={500} rows={2} defaultValue={account?.notes ?? ''} error={fields.notes} />
    </FormModal>
  )
}
