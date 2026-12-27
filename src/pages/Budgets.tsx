import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useMemo, useState } from 'react'
import { useCategories, useTransactions } from '../data/useLive'
import { addCategory, updateCategory } from '../data/mutations'
import { spendByCategory } from '../lib/calc'
import { formatMoney } from '../lib/money'
import { useToast } from '../components/toast'
import { IconPieChart } from '../components/VectorIcons'

interface Props {
  month: string
  currency: string
  locale: string
}

export function Budgets({ month, currency, locale }: Props) {
  const [adding,setAdding]=useState(false)
  const categories = useCategories()
  const transactions = useTransactions()
  const toast = useToast()
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({})

  const spend = useMemo(() => spendByCategory(transactions, month, 'expense'), [transactions, month])
  const expenseCategories = useMemo(
    () => categories
      .filter((category) => category.kind === 'expense')
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [categories]
  )

  const totals = useMemo(() => {
    const budgeted = expenseCategories.filter((category) => (category.monthlyBudget ?? 0) > 0)
    const limit = budgeted.reduce((sum, category) => sum + (category.monthlyBudget ?? 0), 0)
    const budgetedSpending = budgeted.reduce((sum, category) => sum + (spend.get(category.id) ?? 0), 0)
    const recordedSpending = expenseCategories.reduce((sum, category) => sum + (spend.get(category.id) ?? 0), 0)
    const percent = limit > 0 ? Math.round((budgetedSpending / limit) * 100) : 0
    return { limit, budgetedSpending, recordedSpending, remaining: limit - budgetedSpending, percent }
  }, [expenseCategories, spend])

  async function saveBudget(categoryId: string, remove=false) {
    const category = expenseCategories.find((item) => item.id === categoryId)
    const raw = budgetDrafts[categoryId]
    if (!category || (!remove && raw === undefined)) return

    const value = remove ? undefined : Number(raw.replace(',', '.'))
    if (value !== undefined && (!Number.isFinite(value) || value <= 0)) {
      toast.show('Enter a valid positive budget amount.')
      return
    }

    const monthlyBudget = value && value > 0 ? value : undefined
    if(remove&&!await confirmAction('Remove the monthly limit for '+category.name+'? Your category and transactions will stay.'))return
    await updateCategory(categoryId, { monthlyBudget })
    setBudgetDrafts((drafts) => {
      const next = { ...drafts }
      delete next[categoryId]
      return next
    })
    toast.show(monthlyBudget ? `Monthly limit saved for ${category.name}.` : `Monthly limit removed for ${category.name}.`)
  }

  const hasLimits = totals.limit > 0

  return (
    <div className="page" style={{ maxWidth: 620, margin: '0 auto', padding: '14px 14px 96px' }}>
      <section className="card" aria-labelledby="budget-summary-title" style={{ marginBottom: 16 }}>
        <div className="row between" style={{ gap: 12, marginBottom: 12 }}>
          <div className="row" style={{ gap: 10 }}>
            <span style={{ width: 38, height: 38, display: 'grid', placeItems: 'center', borderRadius: 12, background: 'var(--primary-soft)' }}>
              <IconPieChart width="20" height="20" />
            </span>
            <div>
              <h2 id="budget-summary-title" style={{ margin: 0, fontSize: 17 }}>Monthly budgets</h2>
              <div className="dim" style={{ fontSize: 12 }}>{month}</div>
            </div>
          </div>
          {hasLimits && (
            <span style={{ fontSize: 13, fontWeight: 800, color: totals.percent >= 100 ? 'var(--expense-red)' : 'var(--success-green)' }}>
              {totals.percent}% used
            </span>
          )}
        </div>

        <div className="row between" style={{ alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <div className="dim" style={{ fontSize: 11 }}>Recorded spending</div>
            <strong style={{ fontSize: 25 }}>{formatMoney(totals.recordedSpending, currency, locale)}</strong>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="dim" style={{ fontSize: 11 }}>{hasLimits ? 'Category limits total' : 'Category limits'}</div>
            <strong style={{ fontSize: 18 }}>{hasLimits ? formatMoney(totals.limit, currency, locale) : 'Not set'}</strong>
          </div>
        </div>

          {hasLimits ? (
          <>
            <div className="dim" style={{ fontSize: 11, marginTop: 8 }}>
              Budgeted categories: {formatMoney(totals.budgetedSpending, currency, locale)} of {formatMoney(totals.limit, currency, locale)}
            </div>
            <div
              role="progressbar"
              aria-label="Monthly budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(totals.percent, 100)}
              style={{ height: 8, borderRadius: 999, background: 'var(--bg-card-subtle)', overflow: 'hidden', margin: '12px 0 8px' }}
            >
              <div style={{ width: `${Math.min(totals.percent, 100)}%`, height: '100%', background: totals.percent >= 100 ? 'var(--expense-red)' : 'var(--primary-purple)' }} />
            </div>
            <div className="row between dim" style={{ fontSize: 12 }}>
              <span>{totals.percent >= 100 ? 'Over limit' : 'Remaining'}</span>
              <strong style={{ color: totals.remaining < 0 ? 'var(--expense-red)' : 'var(--text-primary)' }}>
                {formatMoney(totals.remaining, currency, locale)}
              </strong>
            </div>
          </>
        ) : (
          <p className="dim" style={{ fontSize: 13, margin: '12px 0 0' }}>
            Set a monthly limit beside a category below. Spending is calculated from your transactions for this month.
          </p>
        )}
      </section>

      {hasLimits && totals.percent >= 100 && (
        <div className="card" role="status" style={{ marginBottom: 16, border: '1px solid var(--expense-red)' }}>
          <strong style={{ color: 'var(--expense-red)' }}>Your category limits have been reached.</strong>
          <div className="dim" style={{ fontSize: 12, marginTop: 4 }}>
            Spending in budgeted categories is {formatMoney(totals.budgetedSpending, currency, locale)} against {formatMoney(totals.limit, currency, locale)} in limits.
          </div>
        </div>
      )}

      <div className="section-head">
        <div>
          <h2 style={{ margin: 0 }}>Category limits</h2>
          <div className="dim" style={{ fontSize: 12 }}>Set a monthly cap for each expense category.</div>
        </div>
      </div>

      <button className="btn btn-primary" onClick={()=>setAdding(!adding)}>{adding?'Cancel':'Add category limit'}</button>
      {adding&&<form className="card new-limit" onSubmit={async e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        const name=String(data.get('category')).trim()
        const monthlyBudget=Number(data.get('limit'))
        if(!name||!Number.isFinite(monthlyBudget)||monthlyBudget<=0)return
        if(expenseCategories.some(c=>c.name.toLowerCase()===name.toLowerCase()))return toast.show('Use the existing category below.')
        await addCategory({name,monthlyBudget,kind:'expense',color:'#367765',icon:'Wallet'})
        setAdding(false)
      }}>
        <input className="input" name="category" aria-label="Category name" placeholder="Category name" required/>
        <input className="input" name="limit" aria-label="New monthly limit" type="number" min=".01" step=".01" placeholder="Monthly limit" required/>
        <button className="btn btn-primary">Create limit</button>
      </form>}
      {expenseCategories.length === 0 ? (
        <div className="card empty">No expense categories yet. Add one in Settings to start setting limits.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {expenseCategories.map((category) => {
            const categorySpent = spend.get(category.id) ?? 0
            const limit = category.monthlyBudget ?? 0
            const percent = limit > 0 ? Math.round((categorySpent / limit) * 100) : 0
            const overLimit = limit > 0 && categorySpent > limit
            const inputValue = budgetDrafts[category.id] ?? (limit > 0 ? String(limit) : '')

            return (
              <section key={category.id} className="card" style={{ padding: 14 }}>
                <div className="budget-row">
                  <div className="row" style={{ gap: 10, minWidth: 0 }}>
                    <span style={{ width: 36, height: 36, display: 'grid', placeItems: 'center', flexShrink: 0, borderRadius: 11, background: `${category.color}22` }}>
                      <SymbolIcon name={category.icon} size={22}/>
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: 14 }}>{category.name}</strong>
                      <div className="dim" style={{ fontSize: 12 }}>
                        {formatMoney(categorySpent, currency, locale)} spent{limit > 0 ? ` of ${formatMoney(limit, currency, locale)}` : ''}
                      </div>
                    </div>
                  </div>
                  <input
                      className="input"
                      type="number"
                      min="0"
                      inputMode="decimal"
                      aria-label={`Monthly limit for ${category.name}`}
                      placeholder="No limit"
                      value={inputValue}
                      onChange={(event) => setBudgetDrafts((drafts) => ({ ...drafts, [category.id]: event.target.value }))}

                      onKeyDown={(event) => {
                        if (event.key === 'Enter') void saveBudget(category.id)
                      }}
                      style={{ width: 112, padding: '8px 9px', textAlign: 'right', fontSize: 13, flexShrink: 0 }}
                  />
                  <button className="btn btn-primary" disabled={budgetDrafts[category.id]===undefined} onClick={()=>saveBudget(category.id)}>{limit?'Save':'Set limit'}</button>
                  {limit>0&&<button className="btn remove-limit" onClick={()=>saveBudget(category.id,true)}>Remove</button>}
                </div>

                {limit > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <div role="progressbar" aria-label={`${category.name} budget used`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)} style={{ height: 5, borderRadius: 999, overflow: 'hidden', background: 'var(--bg-card-subtle)' }}>
                      <div style={{ width: `${Math.min(percent, 100)}%`, height: '100%', background: overLimit ? 'var(--expense-red)' : category.color }} />
                    </div>
                    <div className="row between dim" style={{ fontSize: 11, marginTop: 4 }}>
                      <span>{percent}% used</span>
                      <span style={{ color: overLimit ? 'var(--expense-red)' : undefined }}>
                        {overLimit ? `${formatMoney(categorySpent - limit, currency, locale)} over` : `${formatMoney(limit - categorySpent, currency, locale)} left`}
                      </span>
                    </div>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
