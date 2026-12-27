import type {
  Account,
  Category,
  DailyDiaryNote,
  DailyStreakState,
  GoalContribution,
  HabitLog,
  HealthLog,
  Txn,
  VaultDoc
} from '../types'
import { round2, sum } from './money'
import { shiftDay, toISO, todayISO } from './date'

export function accountBalances(accounts: Account[], txns: Txn[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const a of accounts) map.set(a.id, Math.round(a.openingBalance*100))
  for (const t of txns) {
    if (t.type === 'expense') {
      map.set(t.accountId, (map.get(t.accountId) ?? 0) - Math.round(t.amount*100))
    } else if (t.type === 'income') {
      map.set(t.accountId, (map.get(t.accountId) ?? 0) + Math.round(t.amount*100))
    } else if (t.type === 'transfer') {
      map.set(t.accountId, (map.get(t.accountId) ?? 0) - Math.round(t.amount*100))
      if (t.toAccountId) map.set(t.toAccountId, (map.get(t.toAccountId) ?? 0) + Math.round(t.amount*100))
    }
  }
  for (const [k, v] of map) map.set(k, v/100)
  return map
}

export function txnsInMonth(txns: Txn[], month: string): Txn[] {
  return txns.filter((t) => t.date.slice(0, 7) === month)
}

export interface MonthTotals {
  income: number
  expense: number
  net: number
}

export function monthTotals(txns: Txn[], month: string): MonthTotals {
  const inMonth = txnsInMonth(txns, month)
  const income = sum(inMonth.filter((t) => t.type === 'income').map((t) => t.amount))
  const expense = sum(inMonth.filter((t) => t.type === 'expense').map((t) => t.amount))
  return { income: round2(income), expense: round2(expense), net: round2(income - expense) }
}

export function spendByCategory(
  txns: Txn[],
  month: string,
  kind: 'expense' | 'income' = 'expense'
): Map<string, number> {
  const map = new Map<string, number>()
  for (const t of txnsInMonth(txns, month)) {
    if (t.type !== kind) continue
    const key = t.categoryId ?? 'uncategorized'
    map.set(key, (map.get(key) ?? 0) + t.amount)
  }
  for (const [k, v] of map) map.set(k, round2(v))
  return map
}

export function dailyTotals(txns: Txn[], month: string): Map<string, { income: number; expense: number; count:number }> {
  const map = new Map<string, { income: number; expense: number; count:number }>()
  for (const t of txnsInMonth(txns, month)) {
    const cur = map.get(t.date) ?? { income: 0, expense: 0,count:0 }
    cur.count++
    if (t.type === 'income') cur.income=round2(cur.income+t.amount)
    else if (t.type === 'expense') cur.expense=round2(cur.expense+t.amount)
    map.set(t.date, cur)
  }
  return map
}

export function netWorth(accounts: Account[], txns: Txn[]): number {
  const balances = accountBalances(accounts, txns)
  let total = 0
  for (const a of accounts) {
    if (a.archived) continue
    total += balances.get(a.id) ?? 0
  }
  return round2(total)
}

export function categoryName(categories: Category[], id?: string): string {
  if (!id) return 'Uncategorized'
  return categories.find((c) => c.id === id)?.name ?? 'Uncategorized'
}

export function categoryById(categories: Category[], id?: string): Category | undefined {
  if (!id) return undefined
  return categories.find((c) => c.id === id)
}

// -------------------------------------------------------------
// Authoritative Multi-Screen Calculation Layer
// Ensures Home, AI Insights, Analytics, Calendar, and Profile
// all reflect the EXACT same totals, streak counts, and breakdowns.
// -------------------------------------------------------------

export interface AuthoritativeMetrics {
  month: string
  monthlyIncome: number
  monthlyExpense: number
  netCashFlow: number
  savingsRate: number // 0-100 percentage
  totalBalance: number
  currentStreak: number
  bestStreak: number
  isCompletedToday: boolean
  totalBudget: number
  totalBudgetSpent: number
  budgetUtilizationPct: number
  categoriesBreakdown: Array<{
    id: string
    name: string
    amount: number
    pct: number
    color: string
    icon: string
  }>
  weeklyDailyExpenses: Array<{
    day: string
    amount: number
    date: string
  }>
  weeklyTotalExpense: number
  weekDays: Array<{
    day: string
    date: string
    completed: boolean
    frozen: boolean
    isToday: boolean
  }>
}

export function getAuthoritativeMetrics(params: {
  txns: Txn[]
  accounts?: Account[]
  categories?: Category[]
  streak?: DailyStreakState | null
  habitLogs?: HabitLog[]
  healthLogs?: HealthLog[]
  diaryNotes?: DailyDiaryNote[]
  goalContributions?: GoalContribution[]
  vaultDocs?: VaultDoc[]
  month: string
  today?: string
}): AuthoritativeMetrics {
  const {
    txns,
    accounts = [],
    categories = [],
    streak,
    habitLogs = [],
    healthLogs = [],
    diaryNotes = [],
    goalContributions = [],
    vaultDocs = [],
    month,
    today = todayISO()
  } = params

  // 1. Authoritative Month Financials
  const { income: monthlyIncome, expense: monthlyExpense, net: netCashFlow } = monthTotals(txns, month)

  const savingsRate =
    monthlyIncome > 0
      ? Math.max(0, Math.min(100, Math.round((netCashFlow / monthlyIncome) * 100)))
      : 0

  // 2. Authoritative Account Balances / Net Worth
  const totalBalance = netWorth(accounts, txns)

  // 3. Authoritative Streak State
  const hasActivityOn = (date: string) =>
    txns.some((t) => t.date === date) ||
    habitLogs.some((log) => log.date === date && log.completed) ||
    healthLogs.some((log) => log.date === date) ||
    diaryNotes.some((note) => note.date === date) ||
    goalContributions.some((contribution) => contribution.date === date) ||
    vaultDocs.some((doc) => toISO(new Date(doc.createdAt)) === date)
  const currentStreak =
    streak && hasActivityOn(streak.lastActivityDate) ? streak.currentStreak : 0
  const bestStreak = streak?.bestStreak ?? currentStreak
  const isCompletedToday = hasActivityOn(today)

  // 4. Authoritative Budget Calculations
  const catSpend = spendByCategory(txns, month, 'expense')
  const budgeted = categories.filter((c) => c.kind === 'expense' && Boolean(c.monthlyBudget && c.monthlyBudget > 0))
  const totalBudget = round2(budgeted.reduce((s, c) => s + (c.monthlyBudget ?? 0), 0))
  const totalBudgetSpent = round2(budgeted.reduce((s, c) => s + (catSpend.get(c.id) ?? 0), 0))
  const budgetUtilizationPct = totalBudget > 0 ? Math.round((totalBudgetSpent / totalBudget) * 100) : 0

  // 5. Authoritative Category Breakdown
  const catMap = new Map(categories.map((c) => [c.id, c]))
  const categoriesBreakdown = [...catSpend.entries()]
    .map(([id, amount]) => {
      const cat = catMap.get(id)
      return {
        id,
        name: cat?.name ?? 'Other Expenses',
        amount,
        pct: monthlyExpense > 0 ? Math.round((amount / monthlyExpense) * 100) : 0,
        color: cat?.color ?? '#FF9F43',
        icon: cat?.icon ?? 'Package'
      }
    })
    .sort((a, b) => b.amount - a.amount)

  // 6. Authoritative 7-Day Weekly Expense Bar Chart
  // Computes the current week's Mon-Sun expenses
  const dayOfWeek = (new Date(`${today}T12:00:00`).getDay() + 6) % 7 // 0=Mon, 1=Tue... 6=Sun
  const monday = shiftDay(today, -dayOfWeek)

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const weeklyDailyExpenses: Array<{ day: string; amount: number; date: string }> = []
  let weeklyTotalExpense = 0

  for (let i = 0; i < 7; i++) {
    const dIso = shiftDay(monday, i)
    const daySpend = txns
      .filter((t) => t.date === dIso && t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0)
    weeklyDailyExpenses.push({
      day: dayNames[i],
      amount: round2(daySpend),
      date: dIso
    })
    weeklyTotalExpense += daySpend
  }

  // 7. Authoritative 7-Day Streak Week Days (Mon..Sun)
  const weekDays = weeklyDailyExpenses.map((w) => {
    const completed = hasActivityOn(w.date)
    return {
      day: w.day.charAt(0),
      date: w.date,
      completed,
      frozen: !completed && Boolean(streak?.frozenDates?.includes(w.date)),
      isToday: w.date === today
    }
  })

  return {
    month,
    monthlyIncome,
    monthlyExpense,
    netCashFlow,
    savingsRate,
    totalBalance,
    currentStreak,
    bestStreak,
    isCompletedToday,
    totalBudget,
    totalBudgetSpent,
    budgetUtilizationPct,
    categoriesBreakdown,
    weeklyDailyExpenses,
    weeklyTotalExpense: round2(weeklyTotalExpense),
    weekDays
  }
}
