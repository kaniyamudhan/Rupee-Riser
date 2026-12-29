import {PrimaryAccount} from '../components/PrimaryAccount'
import {AccountArt,art} from '../components/AccountArt'
import {confirmAction} from '../lib/dialog'
import { useMemo, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { useAccounts, useTransactions } from '../data/useLive'
import { addAccount, deleteAccount, updateAccount } from '../data/mutations'
import { accountBalances, netWorth as calculateWorth } from '../lib/calc'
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

  const active=accounts.filter(a=>!a.archived)
  const assetTotal=active.reduce((n,a)=>n+Math.max(0,balances.get(a.id)??0),0)
  const liabilityTotal=active.reduce((n,a)=>n-Math.min(0,balances.get(a.id)??0),0)
  const netWorth=calculateWorth(accounts,txns)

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

        return (
          <button key={a.id} className="txn-row" onClick={() => onEdit(a)}>
            <span className="txn-icon" style={{ background: `${a.color}22` }}>
              <AccountArt type={a.icon&&TYPES.includes(a.icon)?a.icon:a.type}/>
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

export function AccountSheet({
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
  const [last4,setDigits]=useState(account?.last4||"")
  const [instrument,setInstrument]=useState<Account["instrument"]>(account?.instrument)
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'cash')
  const [icon,setIcon]=useState(account?.icon)
  const [opening, setOpening] = useState(account ? String(LIABILITY_TYPES.includes(account.type)?Math.abs(account.openingBalance):account.openingBalance) : '0')
  const [color, setColor] = useState(account?.color ?? COLORS[0]!)

  const canSave = name.trim().length > 0

  async function save() {
    if (!canSave) return
    const amount = Number(opening.replace(',', '.'))
    const openingBalance=LIABILITY_TYPES.includes(type)?-Math.abs(amount):amount
    if(!Number.isFinite(openingBalance))return toast.show('Enter a valid opening balance')
    if (account) {
      await updateAccount(account.id, { last4:last4.length===4?last4:undefined,instrument,name: name.trim(), type, icon, openingBalance, color })
    } else {
      await addAccount({ last4:last4.length===4?last4:undefined,instrument,name: name.trim(), type, icon, openingBalance, color, currency })
    }
    onClose()
  }

  return (
    <Sheet title={account ? 'Edit Account' : 'New Account'} onClose={onClose}>
      <div className="field">
        <label>Payment link<select value={instrument||""} onChange={e=>setInstrument(e.target.value as Account["instrument"]||undefined)}><option value="">None</option><option>Wallet</option><option>Debit card</option><option>Credit card</option></select></label>
        <label>Last four digits (optional)<input className="input" inputMode="numeric" value={last4} maxLength={4} onChange={e=>setDigits(e.target.value.replace(/[^0-9]/g,""))}/></label>
        <label>Name</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Savings" autoFocus />
      </div>
      <div className="field">
        <label>Type</label>
        <div className="account-art" role="group" aria-label="Account type">
          {TYPES.map(t=><button type="button" key={t} aria-pressed={t===type} onClick={()=>setType(t)}>
            <AccountArt type={t}/><strong>{t===type?'✓ ':''}{ACCOUNT_TYPE_LABELS[t]}</strong><small>{art[t][0]}</small>
          </button>)}
        </div>
        {type==='card'&&<small>For a debit card, use its bank account directly. Enter only credit debt here.</small>}
      </div>
      <div className="field">
        <label>{LIABILITY_TYPES.includes(type)?'Opening debt (amount owed)':'Opening balance'}</label>
        <input
          className="input"
          inputMode="decimal"
          value={opening}
          onChange={(e) => setOpening(e.target.value.replace(/[^0-9.,-]/g, ''))}
        />
      </div>
      <div className="field">
        <details><summary>Account icon</summary>
          <div className="account-art icons">{TYPES.map(t=><button type="button" key={t} aria-label={ACCOUNT_TYPE_LABELS[t]+' icon'} aria-pressed={t===(icon||type)} onClick={()=>setIcon(t)}><AccountArt type={t}/></button>)}</div>
        </details>
        <label>Color</label>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {COLORS.map((c) => (
            <button
              key={c} aria-label={"Color "+c} aria-pressed={c===color}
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
