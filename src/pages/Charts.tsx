import { useMemo, useState } from 'react'
import { Bars, Donut, TrendLine, type Slice } from '../components/charts'
import { useAccounts, useCategories, useTransactions } from '../data/useLive'
import { monthTotals, spendByCategory } from '../lib/calc'
import { shiftMonth } from '../lib/date'
import { formatMoney } from '../lib/money'

interface Props {
  month: string
  currency: string
  locale: string
}

export function Charts({ month, currency, locale }: Props) {
  const all = useTransactions()
  const [account,choose]=useState('')
  const [category,filter]=useState('')
  const txns=useMemo(()=>all.filter(t=>(!account||t.accountId===account||t.toAccountId===account)&&(!category||t.categoryId===category)),[all,account,category])
  const categories = useCategories()
  const accounts = useAccounts()
  const [mode, setMode] = useState<'expense' | 'income'>('expense')

  const slices: Slice[] = useMemo(() => {
    const spend = spendByCategory(txns, month, mode)
    const catById = new Map(categories.map((c) => [c.id, c]))
    const list = [...spend.entries()].map(([id, value]) => {
      const c = catById.get(id)
      return {
        id, label: c?.name ?? 'Uncategorized',
        value,
        color: c?.color ?? 'var(--text-faint)'
      }
    })
    return list.sort((a, b) => b.value - a.value)
  }, [txns, categories, month, mode])

  const total = slices.reduce((s, x) => s + x.value, 0)

  const monthlyBars = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(month, i - 5)
      const t = monthTotals(txns, m)
      return {
        label: m.slice(5),
        value: mode === 'expense' ? t.expense : t.income
      }
    })
  }, [txns, month, mode])

  const netWorthTrend = useMemo(() => {
    const opening = accounts.filter(a=>!account||a.id===account).reduce((s, a) => s + a.openingBalance, 0)
    return Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(month, i - 5)
      let val = opening
      for (const t of all) {
        if (t.date.slice(0, 7) > m) continue
        if(account&&t.accountId!==account&&t.toAccountId!==account)continue
        if (account&&t.type==='transfer')val+=t.accountId===account?-t.amount:t.amount
        if (t.type === 'income') val += t.amount
        else if (t.type === 'expense') val -= t.amount
      }
      return val
    })
  }, [all, accounts, month,account])

  return (
    <div className="page">
      <div className="filters"><select aria-label="Account" value={account} onChange={e=>choose(e.target.value)}><option value="">All accounts</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <select aria-label="Category" value={category} onChange={e=>filter(e.target.value)}><option value="">All categories</option>{categories.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <button className="btn" onClick={()=>{choose('');filter('')}}>Reset</button></div>
      {/* Gamified Analytics Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 16px',
          marginBottom: 12,
          background: 'var(--bg-card)',
          border: '1px solid rgba(255, 200, 61, 0.25)',
          borderRadius: 20
        }}
      >
        <img
          src="/gamified/analyse.png"
          alt="Analytics & Insights"
          style={{ width: 56, height: 56, objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
            Financial Analytics
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            Deep dive into spending distributions, category shares, and net worth trajectory.
          </div>
        </div>
      </div>

      <div className="seg">
        <button className={mode === 'expense' ? 'active expense' : ''} onClick={() => setMode('expense')}>
          Expenses
        </button>
        <button className={mode === 'income' ? 'active income' : ''} onClick={() => setMode('income')}>
          Income
        </button>
      </div>

      <div className="card">
        <div className="card-title">By category</div>
        {total <= 0 ? (
          <div className="empty" style={{ textAlign: 'center', padding: '32px 16px' }}>
            <img
              src="/gamified/notyetfilled.png"
              alt="Not yet filled"
              style={{ width: 120, height: 120, objectFit: 'contain', margin: '0 auto 10px' }}
            />
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
              No {mode}s recorded this month.
            </div>
            <div className="dim" style={{ fontSize: 12, marginTop: 4 }}>
              Add records to see category charts and monthly trend visualizations.
            </div>
          </div>
        ) : (
          <div className="row" style={{ gap: 18, flexWrap: 'wrap', justifyContent: 'center' }}>
            <div style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
              <Donut data={slices} select={filter} />
              <div style={{ position: 'absolute', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Total</div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {formatMoney(total, currency, locale)}
                </div>
              </div>
            </div>
            <div className="grow" style={{ minWidth: 180 }}>
              {slices.map((s) => (
                <button onClick={()=>filter(s.id||'')} key={s.id} className="row between" style={{ padding: '5px 0' }}>
                  <span className="row" style={{ gap: 8 }}>
                    <span className="dot" style={{ background: s.color }} />
                    <span style={{ fontSize: 13 }}>{s.label}</span>
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    {formatMoney(s.value, currency, locale)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {category&&<section className="card"><h3>Matching entries</h3>{txns.filter(t=>t.date.startsWith(month)&&t.type===mode).map(t=><p key={t.id}>{t.date} · {t.merchant||t.note} · {formatMoney(t.amount,currency,locale)}</p>)}</section>}
      <div className="card">
        <div className="card-title">Last 6 months · {mode}</div>
        <Bars data={monthlyBars} color={mode === 'expense' ? 'var(--expense)' : 'var(--income)'} />
      </div>

      <div className="card">
        <div className="card-title">Net worth trend</div>
        <TrendLine points={netWorthTrend} />
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="dim" style={{ fontSize: 12 }}>
            {shiftMonth(month, -5).slice(0, 7)}
          </span>
          <span className="dim" style={{ fontSize: 12 }}>
            {month}
          </span>
        </div>
      </div>
    </div>
  )
}
