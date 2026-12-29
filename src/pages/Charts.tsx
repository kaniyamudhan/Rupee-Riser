import { useMemo, useState } from 'react'
import { Bars, Donut, TrendLine, type Slice } from '../components/charts'
import { useAccounts, useCategories } from '../data/useLive'
import { netWorth, monthTotals, spendByCategory } from '../lib/calc'
import { shiftMonth } from '../lib/date'
import { formatMoney } from '../lib/money'

import {db} from '../db'
import {useLiveQuery} from 'dexie-react-hooks'
import type {Txn} from '../types'
interface Props {
  onEdit:(t:Txn)=>void
  month: string
  currency: string
  locale: string
}

export function Charts({ onEdit,month, currency, locale }: Props) {
  const result=useLiveQuery(()=>db.transactions.toArray().catch(()=>null))
  const all=result??[]
  const [account,choose]=useState('')
  const [focus,setFocus]=useState({expense:'',income:''})
  const txns=useMemo(()=>all.filter(t=>(!account||t.accountId===account||t.toAccountId===account)),[all,account])
  const categories = useCategories()
  const accounts = useAccounts()
  const [summary,selectSummary]=useState('Net worth')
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
    return Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(month, i - 5)
      return netWorth(accounts.filter(a=>!account||a.id===account),all.filter(t=>t.date.slice(0,7)<=m))
    })
  }, [all, accounts, month,account])

  if(result===undefined)return <p role="status">Loading report…</p>
  if(result===null)return <p role="alert">Could not read the ledger.</p>
  const selected=slices.find(s=>s.id===focus[mode])
  const category=selected?.id||''
  const filter=(id:string)=>setFocus({...focus,[mode]:category===id?'':id})
  const trend=monthlyBars.map(({label},i)=>({label,value:spendByCategory(txns,shiftMonth(month,i-5),mode).get(category)||0}))
  const money=(n:number)=>formatMoney(n,currency,locale)
  const flows=monthTotals(txns,month)
  return (
    <div className="page">
      <div className="filters"><select aria-label="Account" value={account} onChange={e=>choose(e.target.value)}><option value="">All accounts</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <button className="btn" onClick={()=>filter('')}>All Categories</button>
      <button className="btn" onClick={()=>{choose('');setFocus({expense:'',income:''})}}>Reset</button></div>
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
              <Donut selected={category} data={slices} select={filter} />
              <div style={{ pointerEvents:'none',position: 'absolute', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Total</div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {formatMoney(total, currency, locale)}
                </div>
              </div>
            </div>
            <div className="grow" style={{ minWidth: 180 }}>
              {slices.map((s) => (
                <button onClick={()=>filter(s.id||'')} key={s.id} className="row between" style={{ minHeight:44,width:'100%',fontWeight:s.id===category?800:400 }}>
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

      {selected&&<section className="card rapi-detail" key={mode+category}>
        <button className="btn" onClick={()=>filter('')}>Close ×</button>
        <h3>{selected.label} · {money(selected.value)} ({(100*selected.value/total).toFixed(1)}%)</h3>
        <p>Previous month {money(trend[4]?.value||0)} · Change {money(selected.value-(trend[4]?.value||0))}</p>
        <Bars data={trend} color={selected.color}/>
        <h3>Matching entries</h3>
        {txns.filter(t=>t.date.startsWith(month)&&t.type===mode&&(t.categoryId??'uncategorized')===category).map(t=><button className="txn-row" key={t.id} onClick={()=>onEdit(t)}>{t.date} · {t.merchant||t.note||selected.label} · {money(t.amount)} · Edit</button>)}
      </section>}
      <section className="card">Cash flow · {money(flows.income)} in · {money(flows.expense)} out<br/>Net savings · {money(flows.net)}</section>
      <div className="card">
        <div className="card-title">Last 6 months · {mode}</div>
        <Bars data={monthlyBars} color={mode === 'expense' ? 'var(--expense)' : 'var(--income)'} />
      </div>

      <div className="card">
        <div className="filters">{['Net worth','Savings','Cash flow'].map(label=>
          <button key={label} className="btn" aria-pressed={summary===label} onClick={()=>selectSummary(label)}>{summary===label?'✓ ':''}{label}</button>)}</div>
        <h3>{summary} · {month}</h3>
        {summary==='Net worth'?<><strong>{money(netWorthTrend[5]||0)}</strong><TrendLine points={netWorthTrend}/></>:
          summary==='Savings'?<TrendLine points={monthlyBars.map((_,i)=>monthTotals(txns,shiftMonth(month,i-5)).net)}/>:
          monthlyBars.map((_,i)=>{
            const period=shiftMonth(month,i-5)
            const totals=monthTotals(txns,period)
            return <p key={period}>{period} · In {money(totals.income)} · Out {money(totals.expense)}</p>
          })}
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
