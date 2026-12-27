import {PrimaryAccount} from '../components/PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useMemo, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { useAccounts, useTransactions } from '../data/useLive'
import { addAccount, deleteAccount, updateAccount } from '../data/mutations'
import { accountBalances } from '../lib/calc'
import { ASSET_TYPES, ACCOUNT_TYPE_LABELS, LIABILITY_TYPES } from '../data/defaults'
import { formatMoney } from '../lib/money'
import { useToast } from '../components/toast'
import type { Account, AccountType } from '../types'

interface Props {
  currency: string
  locale: string
}

export function Assets({ currency, locale }: Props) {
  const accounts = useAccounts()
  const txns = useTransactions()
  const toast = useToast()
  const [editing, setEditing] = useState<Account | 'new' | null>(null)

  const balances = useMemo(() => accountBalances(accounts, txns), [accounts, txns])

  const assets = accounts.filter((a) => ASSET_TYPES.includes(a.type))
  const liabilities = accounts.filter((a) => LIABILITY_TYPES.includes(a.type))
  const other = accounts.filter(
    (a) => !ASSET_TYPES.includes(a.type) && !LIABILITY_TYPES.includes(a.type)
  )

  const assetTotal = assets.reduce((s, a) => s + Math.max(0, balances.get(a.id) ?? 0), 0)
  const liabilityTotal = liabilities.reduce((s, a) => s + Math.abs(balances.get(a.id) ?? 0), 0)
  const netWorth = assetTotal - liabilityTotal

  return (
    <div className="page">
      <div className="card" style={{ textAlign: 'center' }}>
        <div className="card-title" style={{ marginBottom: 4 }}>
          Net worth
        </div>
        <div style={{ fontSize: 30, fontWeight: 750, fontVariantNumeric: 'tabular-nums' }}>
          {formatMoney(netWorth, currency, locale)}
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 20, marginTop: 12 }}>
          <div>
            <div className="k dim" style={{ fontSize: 11, textTransform: 'uppercase' }}>
              Assets
            </div>
            <div className="income" style={{ fontWeight: 700 }}>
              {formatMoney(assetTotal, currency, locale)}
            </div>
          </div>
          <div>
            <div className="k dim" style={{ fontSize: 11, textTransform: 'uppercase' }}>
              Liabilities
            </div>
            <div className="expense" style={{ fontWeight: 700 }}>
              {formatMoney(liabilityTotal, currency, locale)}
            </div>
          </div>
        </div>
      </div>

      <PrimaryAccount/>
      <div className="section-head">
        <h2>Accounts</h2>
        <button className="link-btn" onClick={() => setEditing('new')}>
          + Add
        </button>
      </div>

      <div className="card pad-0" style={{ padding: '0 14px' }}>
        <AccountList title="Assets" items={assets} balances={balances} currency={currency} locale={locale} onEdit={setEditing} />
        <AccountList title="Liabilities" items={liabilities} balances={balances} currency={currency} locale={locale} onEdit={setEditing} />
        <AccountList title="Other" items={other} balances={balances} currency={currency} locale={locale} onEdit={setEditing} />
      </div>

      {editing && (
        <AccountSheet
          account={editing === 'new' ? null : editing}
          currency={currency}
          onClose={() => setEditing(null)}
          onDelete={async (id) => {
            if(!await confirmAction('Permanently delete this unused account?'))return
            try{await deleteAccount(id)}catch{toast.show('Accounts with transaction history are protected.');return}
            toast.show('Account deleted')
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}

function AccountList({
  title,
  items,
  balances,
  currency,
  locale,
  onEdit
}: {
  title: string
  items: Account[]
  balances: Map<string, number>
  currency: string
  locale: string
  onEdit: (a: Account) => void
}) {
  if (items.length === 0) return null
  return (
    <>
      <div className="txn-day-head" style={{ position: 'static', background: 'transparent' }}>
        {title}
      </div>
      {items.map((a) => {
        const bal = balances.get(a.id) ?? 0
        const isLiability = LIABILITY_TYPES.includes(a.type)
        return (
          <button key={a.id} className="txn-row" onClick={() => onEdit(a)}>
            <span className="txn-icon" style={{ background: `${a.color}22` }}>
              <SymbolIcon name={isLiability?'CreditCard':'Landmark'}/>
            </span>
            <span className="txn-main">
              <span className="txn-title">{a.name}{a.archived?' (archived)':''}</span>
              <span className="txn-sub">{ACCOUNT_TYPE_LABELS[a.type]}</span>
            </span>
            <span className={`txn-amount ${bal < 0 ? 'expense' : ''}`}>
              {formatMoney(bal, currency, locale)}
            </span>
          </button>
        )
      })}
    </>
  )
}

const TYPES: AccountType[] = [
  'cash',
  'bank',
  'card',
  'savings',
  'investment',
  'loan',
  'insurance',
  'realestate',
  'other'
]
const COLORS = ['#5aa469', '#4a8fd4', '#d75a8a', '#e0a33a', '#7a6ff0', '#3fa7a0', '#e5695f', '#8a8f98']

function AccountSheet({
  account,
  currency,
  onClose,
  onDelete
}: {
  account: Account | null
  currency: string
  onClose: () => void
  onDelete: (id: string) => void
}) {
  const toast=useToast()
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'cash')
  const [opening, setOpening] = useState(account ? String(account.openingBalance) : '0')
  const [color, setColor] = useState(account?.color ?? COLORS[0]!)

  const canSave = name.trim().length > 0

  async function save() {
    if (!canSave) return
    const openingBalance = Number(opening.replace(',', '.'))
    if(!Number.isFinite(openingBalance))return toast.show('Enter a valid opening balance')
    if (account) {
      await updateAccount(account.id, { name: name.trim(), type, openingBalance, color })
    } else {
      await addAccount({ name: name.trim(), type, openingBalance, color, currency })
    }
    onClose()
  }

  return (
    <Sheet title={account ? 'Edit Account' : 'New Account'} onClose={onClose}>
      <div className="field">
        <label>Name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Savings" autoFocus />
      </div>
      <div className="field">
        <label>Type</label>
        <select aria-label="Account type" className="input" value={type} onChange={(e) => setType(e.target.value as AccountType)}>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {ACCOUNT_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Opening balance</label>
        <input
          className="input"
          inputMode="decimal"
          value={opening}
          onChange={(e) => setOpening(e.target.value.replace(/[^0-9.,-]/g, ''))}
        />
      </div>
      <div className="field">
        <label>Color</label>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: c,
                border: color === c ? '2px solid var(--text)' : '2px solid transparent'
              }}
            />
          ))}
        </div>
      </div>
      <div className="btn-row">
        {account && (
          <button className="btn danger" onClick={() => onDelete(account.id)}>
            Delete
          </button>
        )}
        {account&&<button className="btn" onClick={async()=>{
          if(!account.archived&&!await confirmAction('Archive this account? Its balance and records will be retained.'))return
          await updateAccount(account.id,{archived:!account.archived})
          onClose()
        }}>{account.archived?'Reopen':'Archive'}</button>}
        <button className="btn btn-primary grow"  disabled={!canSave} onClick={save}>
          Save
        </button>
      </div>
    </Sheet>
  )
}
