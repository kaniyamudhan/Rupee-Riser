import {buildTransactionsCSV,generateAndPrintPdfReport} from '../lib/backup'
import { useEffect, useMemo, useState } from 'react'
import { TransactionRow } from '../components/TransactionRow'
import { useAccounts, useCategories, useTransactions } from '../data/useLive'
import { formatDayLabel, monthLabel, shiftMonth } from '../lib/date'
import { formatMoney } from '../lib/money'
import type { Txn, TxType } from '../types'

interface Props {
  month: string
  currency: string
  locale: string
  onEdit: (txn: Txn) => void
  onMonthChange?: (month: string) => void
}

type Scope = 'month' | 'all'
type TypeFilter = 'all' | TxType

export function TransactionsPage({ month, currency, locale, onEdit, onMonthChange }: Props) {
  const txns = useTransactions()
  const categories = useCategories()
  const accounts = useAccounts()

  const [activeMonth, setActiveMonth] = useState(month)
  const [archive,showArchive]=useState(false)
  const [from,start]=useState('')
  const [until,end]=useState('')
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<Scope>('month')
  const [type, setType] = useState<TypeFilter>('all')
  const [categoryId, setCategoryId] = useState<string>('')
  const [accountId, setAccountId] = useState<string>('')

  useEffect(() => {
    setActiveMonth(month)
  }, [month])

  function handleMonthShift(delta: number) {
    const next = shiftMonth(activeMonth, delta)
    setActiveMonth(next)
    onMonthChange?.(next)
    if (scope === 'all') setScope('month')
  }

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const accById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return txns
      .filter(t=>!!t.archived===archive&&(!from||t.date>=from)&&(!until||t.date<=until))
      .filter((t) => (scope === 'all' ? true : t.date.slice(0, 7) === activeMonth))
      .filter((t) => (type === 'all' ? true : t.type === type))
      .filter((t) => (categoryId ? t.categoryId === categoryId : true))
      .filter((t) => (accountId ? t.accountId === accountId || t.toAccountId === accountId : true))
      .filter((t) => {
        if (!q) return true
        const cat = catById.get(t.categoryId ?? '')?.name ?? ''
        const acc = accById.get(t.accountId)?.name ?? ''
        return [t.merchant,t.paymentMethod,t.note ?? '', cat, acc, ...(t.tags ?? [])].join(' ').toLowerCase().includes(q)
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  }, [txns,archive,from,until, scope, activeMonth, type, categoryId, accountId, query, catById, accById])

  const total = filtered.reduce(
    (s, t) => s + (t.type === 'expense' ? -t.amount : t.type === 'income' ? t.amount : 0),
    0
  )

  const grouped = useMemo(() => {
    const map = new Map<string, Txn[]>()
    for (const t of filtered) {
      const arr = map.get(t.date) ?? []
      arr.push(t)
      map.set(t.date, arr)
    }
    return [...map.entries()]
  }, [filtered])

  return (
    <div className="page" style={{ maxWidth: '100%', overflowX: 'hidden' }}>
      {/* Gamified Hero Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 16px',
          marginBottom: 12,
          background: 'var(--bg-card)',
          border: '1px solid rgba(22, 214, 192, 0.25)',
          borderRadius: 20
        }}
      >
        <img
          src="/gamified/transaction.png"
          alt="Transactions Ledger"
          style={{ width: 56, height: 56, objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
            Finance Kingdom
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            Choose a transaction to view or edit its details.
          </div>
        </div>
      </div>

      <details><summary>Custom dates and archive</summary>
        <label>From <input type="date" value={from} onChange={e=>{start(e.target.value);setScope('all')}}/></label>
        <label>Through <input type="date" value={until} onChange={e=>{end(e.target.value);setScope('all')}}/></label>
        <label><input type="checkbox" checked={archive} onChange={e=>showArchive(e.target.checked)}/> Archived entries only · still included in balances</label>
        <button className="btn" onClick={()=>{start('');end('');showArchive(false);setScope('month');setQuery('');setAccountId('');setCategoryId('');setType('all')}}>Reset</button>
      </details>
      <details><summary>Export matching records</summary>
      <button className="btn" disabled={!filtered.length} onClick={()=>{
        const url=URL.createObjectURL(new Blob([buildTransactionsCSV(filtered,accounts,categories)],{type:'text/csv'}))
        const link=document.createElement('a');link.href=url;link.download='ledger.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
      }}>CSV</button>
      <button className="btn" disabled={!filtered.length} onClick={()=>generateAndPrintPdfReport(['transactions'],currency,locale,filtered)}>Print / PDF</button></details>
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          marginBottom: 12,
          gap: 10,
          flexWrap: 'wrap'
        }}
      >
        <div className="row" style={{ alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn-icon"
            style={{ width: 34, height: 34, fontSize: 18 }}
            onClick={() => handleMonthShift(-1)}
            aria-label="Previous month"
          >
            ‹
          </button>
          <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>
            {scope === 'all' ? 'All Time' : monthLabel(activeMonth, locale)}
          </div>
          <button
            type="button"
            className="btn-icon"
            style={{ width: 34, height: 34, fontSize: 18 }}
            onClick={() => handleMonthShift(1)}
            aria-label="Next month"
          >
            ›
          </button>
        </div>

        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className={`chip ${scope === 'month' ? 'selected' : ''}`}
            style={{ margin: 0, padding: '5px 12px', fontSize: 12, fontWeight: 700 }}
            onClick={() => setScope('month')}
          >
            This Month
          </button>
          <button
            type="button"
            className={`chip ${scope === 'all' ? 'selected' : ''}`}
            style={{ margin: 0, padding: '5px 12px', fontSize: 12, fontWeight: 700 }}
            onClick={() => setScope('all')}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Search Input */}
      <input
        className="input"
        placeholder="Search notes, categories, tags…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: '100%', boxSizing: 'border-box', marginBottom: 12 }}
      />

      {/* Responsive Filter Bar (No Horizontal Overflow) */}
      <div className="filter-bar" style={{ flexWrap: 'wrap', gap: 8, padding: '0 0 12px' }}>
        {(['all', 'expense', 'income', 'transfer'] as TypeFilter[]).map((t) => (
          <button
            key={t}
            className={`chip ${type === t ? 'selected' : ''}`}
            onClick={() => setType(t)}
            style={{
              padding: '6px 12px',
              fontSize: 12,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5
            }}
          >
            {t === 'expense' && (
              <img
                src="/gamified/loss.png"
                alt="Expense"
                style={{ width: 14, height: 14, objectFit: 'contain' }}
              />
            )}
            {t === 'income' && (
              <img
                src="/gamified/income.png"
                alt="Income"
                style={{ width: 14, height: 14, objectFit: 'contain' }}
              />
            )}
            <span>{t[0]!.toUpperCase() + t.slice(1)}</span>
          </button>
        ))}
        <select
          className="chip"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          style={{ maxWidth: '100%', fontSize: 12, padding: '6px 10px' }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="chip"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          style={{ maxWidth: '100%', fontSize: 12, padding: '6px 10px' }}
        >
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {/* Count & Net Total Header */}
      <div className="row between" style={{ margin: '0 4px 10px', alignItems: 'center' }}>
        <span className="dim" style={{ fontSize: 13, fontWeight: 650 }}>
          {filtered.length} transaction{filtered.length === 1 ? '' : 's'}
        </span>
        <span style={{ fontWeight: 800, fontSize: 15, color: total < 0 ? 'var(--error-red)' : 'var(--success-green)' }}>
          Net: {formatMoney(total, currency, locale)}
        </span>
      </div>

      {grouped.length === 0 ? (
        <div className="card empty" style={{ textAlign: 'center', padding: '36px 16px' }}>
          <img
            src="/gamified/transaction.png"
            alt="No transactions found"
            style={{ width: 110, height: 75, objectFit: 'contain', margin: '0 auto 12px' }}
          />
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 14 }}>
            No matching transactions found
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 4 }}>
            Try clearing filters or switching months.
          </div>
        </div>
      ) : (
        <div className="card pad-0" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="txn-list">
            {grouped.map(([date, list]) => (
              <div key={date}>
                <div
                  className="txn-day-head"
                  style={{
                    position: 'static',
                    background: 'var(--bg-card-subtle)',
                    padding: '10px 14px'
                  }}
                >
                  <span>{formatDayLabel(date, locale)}</span>
                  <span>
                    {formatMoney(
                      list.reduce((s, t) => s + (t.type === 'expense' ? -t.amount : t.type === 'income' ? t.amount : 0), 0),
                      currency,
                      locale
                    )}
                  </span>
                </div>
                {list.map((t) => (
                  <TransactionRow
                    key={t.id}
                    txn={t}
                    category={catById.get(t.categoryId ?? '')}
                    account={accById.get(t.accountId)}
                    currency={currency}
                    locale={locale}
                    onClick={() => onEdit(t)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

