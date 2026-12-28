import {Sessions,useSessions} from '../components/Sessions'
import {DateNav,useSwipe} from '../components/DateNav'
import {db} from "../db"
import {engage} from "../data/activity"
import {useLiveQuery} from "dexie-react-hooks"
import {Landscape} from '../components/Landscape'
import {SymbolIcon} from '../components/Symbol'
import { useMemo, useState } from 'react'
import { TransactionRow } from '../components/TransactionRow'
import { useAccounts, useCategories, useHabitLogs, useTransactions } from '../data/useLive'
import { dailyTotals, monthTotals } from '../lib/calc'
import { formatDayLabel, monthGrid, monthLabel, todayISO, weekdayLabels } from '../lib/date'
import { formatCompact, formatMoney } from '../lib/money'
import type { Txn } from '../types'

interface Props {
  month: string
  currency: string
  locale: string
  onMonth:(month:string)=>void
  onEdit: (txn: Txn) => void
  onAddForDate?: (date: string) => void
}

export function Calendar({ onMonth,month, currency, locale, onEdit, onAddForDate }: Props) {
  const all = useTransactions()
  const [account,choose]=useState('')
  const [category,filter]=useState('')
  const txns=useMemo(()=>all.filter(t=>(!account||t.accountId===account||t.toAccountId===account)&&(!category||t.categoryId===category)),[all,account,category])
  const categories = useCategories()
  const accounts = useAccounts()
  const habitLogs = useHabitLogs()

  const today = todayISO()
  const [selected, setSelected] = useState<string>(today.startsWith(month)?today:month+'-01')

  const sessions=useSessions()
  const marked=new Set(sessions.map(r=>r.date))
  function pick(d:string){setSelected(d);onMonth(d.slice(0,7))}
  const swipe=useSwipe(month,pick)
  const days = useMemo(() => monthGrid(month), [month])
  const daily = useMemo(() => dailyTotals(txns, month), [txns, month])
  const totals = useMemo(() => monthTotals(txns, month), [txns, month])
  const weekdays = useMemo(() => weekdayLabels(locale), [locale])

  const habitsByDate = useMemo(() => {
    const map = new Map<string, number>()
    for (const log of habitLogs) {
      if (log.completed) {
        map.set(log.date, (map.get(log.date) ?? 0) + 1)
      }
    }
    return map
  }, [habitLogs])

  const reviewed=useLiveQuery(()=>db.settings.get("active:"+today+":review:"+today),[today])
  const selectedTxns = useMemo(
    () =>
      txns
        .filter((t) => t.date === selected)
        .sort((a, b) => a.createdAt - b.createdAt),
    [txns, selected]
  )

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const accById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])

  const selectedDayTotal = useMemo(
    () =>
      selectedTxns.reduce(
        (s, t) => s + (t.type === 'expense' ? -t.amount : t.type === 'income' ? t.amount : 0),
        0
      ),
    [selectedTxns]
  )

  return (
    <div className="page">
      <div className="filters"><select aria-label="Account" value={account} onChange={e=>choose(e.target.value)}><option value="">All accounts</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <select aria-label="Category" value={category} onChange={e=>filter(e.target.value)}><option value="">All categories</option>{categories.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <button className="btn" onClick={()=>{choose('');filter('')}}>Reset</button></div>
      {/* Gamified Calendar Hero Banner */}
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
          src="/gamified/calender.png"
          alt="Calendar Schedule"
          style={{ width: 56, height: 56, objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
            Daily Financial Calendar
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            Review past transactions, completed habits, and upcoming cashflow across the month.
          </div>
        </div>
      </div>

      {/* Month Summary Metrics Bar */}
      <div className="card" style={{ padding: '12px 16px', marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
            {monthLabel(month, locale)}
          </span>
          <span
            style={{
              fontSize: 13,
              fontWeight: 800,
              color: totals.net >= 0 ? 'var(--success)' : 'var(--expense)'
            }}
          >
            Net: {formatMoney(totals.net, currency, locale)}
          </span>
        </div>

        <div className="row between" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ color: 'var(--success)', fontWeight: 700 }}>
            +{formatMoney(totals.income, currency, locale)} income
          </span>
          <span style={{ color: 'var(--expense)', fontWeight: 700 }}>
            -{formatMoney(totals.expense, currency, locale)} expense
          </span>
        </div>
      </div>

      {/* Real Visual Interactive Calendar Grid */}
      <div className="card" style={{ padding: '10px 12px 14px' }}>
        <DateNav date={selected} select={pick}/><Landscape><div className="cal-head">
          {weekdays.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>
        <div className="cal-grid" key={month} {...swipe}>
          {days.map((d) => {
            const v = daily.get(d.iso)
            const completedHabits = habitsByDate.get(d.iso) ?? 0

            return (
              <button
                aria-label={d.iso+' · '+(v?.count||0)+' transactions'}
                aria-pressed={d.iso===selected}
                key={d.iso}
                type="button"
                className={`cal-cell ${d.inMonth ? '' : 'out'} ${d.iso === today ? 'today' : ''} ${
                  d.iso === selected ? 'selected' : ''
                }`}
                onClick={() => pick(d.iso)}
              >
                <div className="row between" style={{ width: '100%', padding: '0 3px' }}>
                  <span className="dnum">{d.day}{marked.has(d.iso)?' ◷':''}{v?' · '+v.count:''}</span>
                  {completedHabits > 0 && (
                    <span style={{ fontSize: 8, color: 'var(--primary-purple)' }} title={`${completedHabits} habits completed`}>
                      <SymbolIcon name="Zap"/>
                    </span>
                  )}
                </div>

                {v && (
                  <span className="vals">
                    {v.income > 0 && <div className="income">+{formatCompact(v.income, currency, locale)}</div>}
                    {v.expense > 0 && <div className="expense">-{formatCompact(v.expense, currency, locale)}</div>}
                  </span>
                )}
              </button>
            )
          })}
        </div></Landscape><Sessions date={selected} rows={sessions}/>
      </div>

      {/* Selected Day Transaction Breakdown */}
      {selected && (
        <div className="card pad-0" style={{ padding: '0 14px 10px' }}>
          <div
            className="txn-day-head"
            style={{ position: 'static', background: 'transparent', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{formatDayLabel(selected, locale)}</div>
              <div className="dim" style={{ fontSize: 11 }}>
                +{formatMoney(selectedTxns.filter(t=>t.type==='income').reduce((n,t)=>n+t.amount,0),currency,locale)} / −{formatMoney(selectedTxns.filter(t=>t.type==='expense').reduce((n,t)=>n+t.amount,0),currency,locale)}<br/>
                {selectedTxns.length} transaction{selectedTxns.length === 1 ? '' : 's'} recorded
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: 15,
                  color: selectedDayTotal >= 0 ? 'var(--success)' : 'var(--expense)'
                }}
              >
                {formatMoney(selectedDayTotal, currency, locale)}
              </div>
              {onAddForDate && (
                <button
                  type="button"
                  className="link-btn"
                  style={{ fontSize: 11, fontWeight: 700 }}
                  onClick={() => onAddForDate(selected)}
                >
                  + Add on this date
                </button>
              )}
            </div>
          </div>

          {selected===today&&<button className="btn" disabled={!!reviewed} onClick={()=>db.transaction("rw",db.settings,db.streaks,db.pointTransactions,()=>engage("review",today))}>{reviewed?"Reviewed today ✓":"Finish today’s financial review"}</button>}
          {selectedTxns.length === 0 ? (
            <div className="empty" style={{ padding: '24px 0' }}>
              <span><SymbolIcon name="Leaf"/></span>
              <div>No transactions recorded on this day.</div>
            </div>
          ) : (
            <div className="txn-list">
              {selectedTxns.map((t) => (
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
          )}
        </div>
      )}
    </div>
  )
}
