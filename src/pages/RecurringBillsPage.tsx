import {usePaymentAccounts} from '../components/PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useState } from 'react'
import { useCategories, useRecurringBills } from '../data/useLive'
import { addRecurringBill, deleteRecurringBill, markBillPaid } from '../data/mutations'
import { formatMoney } from '../lib/money'
import { currentMonthKey } from '../lib/date'
import { useToast } from '../components/toast'
import { Sheet } from '../components/Sheet'

interface Props {
  currency: string
  locale: string
}

export function RecurringBillsPage({ currency, locale }: Props) {
  const bills = useRecurringBills()
  const categories = useCategories()
  const accounts = usePaymentAccounts()
  const toast = useToast()
  const thisMonth = currentMonthKey()

  const [addOpen, setAddOpen] = useState(false)

  const catById = new Map(categories.map((c) => [c.id, c]))
  const accById = new Map(accounts.map((a) => [a.id, a]))

  const totalMonthlyBills = bills.reduce((s, b) => s + b.amount, 0)
  const paidCount = bills.filter((b) => b.lastPaidMonth === thisMonth).length

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      {/* Overview Card */}
      <div
        style={{
          background: '#305f52',
          color: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 22px',
          marginBottom: 18,
          boxShadow: '0 12px 32px rgba(67, 56, 202, 0.35)'
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, textTransform: 'uppercase' }}>
          Monthly Recurring Bills & Subscriptions
        </div>
        <div style={{ fontSize: 32, fontWeight: 800, margin: '6px 0 10px', fontVariantNumeric: 'tabular-nums' }}>
          {formatMoney(totalMonthlyBills, currency, locale)}
          <span style={{ fontSize: 14, opacity: 0.8, fontWeight: 600 }}> / month</span>
        </div>
        <div className="dim" style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
          {paidCount} of {bills.length} bills settled for {thisMonth}
        </div>
      </div>

      <div className="section-head">
        <h2>Your Recurring Payments</h2>
        <button className="btn btn-sm btn-primary" onClick={() => setAddOpen(true)}>
          + Add Bill
        </button>
      </div>

      {bills.length === 0 ? (
        <div className="card empty">
          <span className="big"><SymbolIcon name="CalendarDays"/></span>
          No recurring bills set up.
          <br />
          Add rent, electricity, mobile recharges, or EMIs to never miss a due date.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {bills.map((bill) => {
            const isPaid = bill.lastPaidMonth === thisMonth
            const cat = catById.get(bill.categoryId)
            const acc = accById.get(bill.accountId)

            return (
              <div
                key={bill.id}
                className="card"
                style={{ padding: '16px 18px', margin: 0, display: 'flex', alignItems: 'center', gap: 14 }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: `${cat?.color || '#397655'}1A`,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 22,
                    flexShrink: 0
                  }}
                >
                  <SymbolIcon name={cat?.icon||"ReceiptText"}/>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row between">
                    <span style={{ fontWeight: 800, fontSize: 15 }}>{bill.title}</span>
                    <span style={{ fontWeight: 800, fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>
                      {formatMoney(bill.amount, currency, locale)}
                    </span>
                  </div>
                  <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
                    Due every month on the {bill.dueDay}th · {acc?.name || 'Account'}
                  </div>
                </div>

                <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                  <button
                    className={`btn btn-sm ${isPaid ? 'btn-secondary' : 'btn-success'}`}
                    disabled={isPaid}
                    onClick={async () => {
                      await markBillPaid(bill.id, thisMonth)
                      toast.show(` Marked "${bill.title}" as paid and logged expense!`)
                    }}
                  >
                    {isPaid ? ' Paid' : 'Mark paid'}
                  </button>

                  <button
                    className="link-btn"
                    style={{ color: 'var(--error-red)' }}
                    onClick={async () => {
                      if (await confirmAction(`Remove bill "${bill.title}"?`)) {
                        await deleteRecurringBill(bill.id)
                        toast.show('Bill removed')
                      }
                    }}
                  >
                    <SymbolIcon name="Trash2"/>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {addOpen && (
        <AddBillSheet
          categories={categories.filter(c=>c.kind==="expense")}
          accounts={accounts}
          onClose={() => setAddOpen(false)}
          onAdd={async (input) => {
            await addRecurringBill(input)
            toast.show('Recurring bill added!')
            setAddOpen(false)
          }}
        />
      )}
    </div>
  )
}

function AddBillSheet({
  categories,
  accounts,
  onClose,
  onAdd
}: {
  categories: any[]
  accounts: any[]
  onClose: () => void
  onAdd: (input: {
    title: string
    amount: number
    categoryId: string
    accountId: string
    dueDay: number
    frequency: 'monthly'
  }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '__other__')
  const [accountId, setAccountId] = useState(accounts[0]?.id || '')
  const [dueDay, setDueDay] = useState('5')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(amount.replace(',', '.'))
    if (!title.trim() || !Number.isFinite(n) || n <= 0 || !accountId) return

    await onAdd({
      title: title.trim(),
      amount: n,
      categoryId,
      accountId,
      dueDay: Math.min(31, Math.max(1, Number(dueDay))),
      frequency: 'monthly'
    })
  }

  return (
    <Sheet title="New Recurring Bill" onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="label">Bill Title</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Electricity Bill, WiFi, Rent, Netflix"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="label">Amount (₹)</label>
          <input
            className="input"
            type="number"
            style={{ width: '100%', fontSize: 20, fontWeight: 750 }}
            placeholder="1500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label">Due Day of Month (1 - 31)</label>
          <input
            className="input"
            type="number"
            min="1"
            max="31"
            style={{ width: '100%' }}
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label">Category</label>
          <select
            className="input"
            style={{ width: '100%' }}
            aria-label="Bill category" value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {!categories.some(c=>c.name.trim().toLowerCase()==='others')&&<option value="__other__">Others</option>}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Pay From Account</label>
          <select
            className="input"
            style={{ width: '100%' }}
            aria-label="Bill account" required value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          Save Recurring Bill
        </button>
      </form>
    </Sheet>
  )
}
