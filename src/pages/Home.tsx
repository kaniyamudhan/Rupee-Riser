import {Valley} from "../components/Valley"
import {SymbolIcon} from '../components/Symbol'
import {usePanels} from '../components/DashboardOptions'
import {scheduled} from '../lib/schedule'
import { useState, useMemo } from 'react'
import { TransactionRow } from '../components/TransactionRow'
import {
  useAccounts,
  useCategories,
  useGoals,
  useGoalContributions,
  useDiaryNotes,
  useHabits,
  useHealthLogs,
  useHabitLogs,
  useRewardClaims,
  useStreakState,
  useVaultDocs,
  useTransactions
} from '../data/useLive'
import { claimDailyGiftReward } from '../data/mutations'
import { getAuthoritativeMetrics, txnsInMonth } from '../lib/calc'
import { formatDayLabel, shiftDay, todayISO } from '../lib/date'
import { formatMoney } from '../lib/money'
import { useToast } from '../components/toast'
import {
  IconHamburger,
  IconEye,
  IconEyeOff,
  IconChevronRight,
  IconPlus,
  IconReceipt,
  IconTarget,
  IconHeartPulse,
  IconCalendarCheck,
  IconBook,
  IconSettings,
  IconBarChart,
  IconPieChart,
  IconMicrophone,
  IconSend
} from '../components/VectorIcons'
import type { Txn } from '../types'
import type { AppPage } from '../App'

interface Props {
  month: string
  currency: string
  locale: string
  userName?: string
  onEdit: (txn: Txn) => void
  onSeeAll: () => void
  onBudgets: () => void
  onGoals: () => void
  onVoice: () => void
  onAddTransaction: (type?: 'expense' | 'income') => void
  onNavigate?: (page: AppPage) => void
  onOpenProfile?: () => void
  onOpenDrawer?: () => void
}

const MOTIVATIONAL_QUOTES = [
  'Discipline today creates the life you want tomorrow.',
  'Small steps today, big future tomorrow.',
  'Track every rupee today to fuel tomorrow’s dreams.',
  'A budget is telling your money where to go instead of wondering where it went.',
  'Wealth consists not in having great possessions, but in having few wants.',
  'Small daily improvements over time lead to stunning results.'
]

export function Home({
  month,
  currency,
  locale,
  userName = 'Raiser',
  onEdit,
  onSeeAll,
  onBudgets,
  onGoals,
  onVoice,
  onAddTransaction,
  onNavigate,
  onOpenProfile,
  onOpenDrawer
}: Props) {
  const txns = useTransactions()
  const categories = useCategories()
  const accounts = useAccounts()
  const goals = useGoals()
  const habits = useHabits()
  const habitLogs = useHabitLogs()
  const healthLogs = useHealthLogs()
  const diaryNotes = useDiaryNotes()
  const goalContributions = useGoalContributions()
  const vaultDocs = useVaultDocs()
  const rewardClaims = useRewardClaims()
  const streak = useStreakState()
  const today = todayISO()
  const toast = useToast()

  const [hideBalance, setHideBalance] = useState(false)
  const [quoteIdx, setQuoteIdx] = useState(0)
  const [aiPrompt, setAiPrompt] = useState('')
  const [claimingReward, setClaimingReward] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const rewardClaimed = rewardClaims.some(
    (claim) => claim.date === today && claim.type === 'daily_gift'
  )
  const todayHealthLog = healthLogs.find((log) => log.date === today)

  // Unified authoritative calculations matching AI Insights, Analytics, Calendar
  const auth = useMemo(
    () =>
      getAuthoritativeMetrics({
        txns,
        accounts,
        categories,
        streak,
        habitLogs,
        healthLogs,
        diaryNotes,
        goalContributions,
        vaultDocs,
        month,
        today
      }),
    [txns, accounts, categories, streak, habitLogs, healthLogs, diaryNotes, goalContributions, vaultDocs, month, today]
  )

  const monthTxns = useMemo(
    () =>
      txnsInMonth(txns, month).sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
      ),
    [txns, month]
  )

  // Show the user's next goal, or the empty-state card when no goals exist.
  const activeGoal = useMemo(() => {
    return goals.find((g) => !g.isCompleted) ?? goals[0]
  }, [goals])

  const goalPct = Math.min(
    100,
    Math.round(((activeGoal?.savedAmount ?? 0) / (activeGoal?.targetAmount || 1)) * 100)
  )

  // Habits summary
  const activeHabitsList = useMemo(() => habits.filter((h) => scheduled(h,today)), [habits,today])
  const completedHabitsToday = useMemo(
    () => activeHabitsList.filter(h=>habitLogs.some(l=>l.habitId===h.id&&l.date===today&&l.completed)).length,
    [habitLogs, today,activeHabitsList]
  )
  const totalHabitsCount = activeHabitsList.length
  const habitDoneCount = Math.min(completedHabitsToday, totalHabitsCount)
  const habitCompletionPct =
    totalHabitsCount > 0 ? Math.round((habitDoneCount / totalHabitsCount) * 100) : 0
  const recentHabitDays = useMemo(
    () =>
      Array.from({ length: 5 }, (_, index) => {
        const date = shiftDay(today, index - 4)
        return {
          date,
          completed: habitLogs.some((log) => log.date === date && log.completed)
        }
      }),
    [habitLogs, today]
  )

  // Category breakdown is based only on the user's recorded transactions.
  const budgetCategories = useMemo(() => {
    return auth.categoriesBreakdown.slice(0, 5)
  }, [auth.categoriesBreakdown])

  // Scale the real weekly expenses for the chart; empty days stay empty.
  const weeklyBars = useMemo(() => {
    const max = Math.max(...auth.weeklyDailyExpenses.map((w) => w.amount), 1)
    return auth.weeklyDailyExpenses.map((w) => ({
      day: w.day,
      amount: w.amount > 0 ? Math.max(16, Math.round((w.amount / max) * 100)) : 0,
      isPeak: w.amount > 0 && w.amount === max
    }))
  }, [auth.weeklyDailyExpenses])

  // Dynamic greeting based on local time
  const greeting = useMemo(() => {
    const hr = new Date().getHours()
    if (hr < 12) return 'Good Morning,'
    if (hr < 17) return 'Good Afternoon,'
    return 'Good Evening,'
  }, [])

  const {order,hidden}=usePanels()
  const displayBalanceAmount = auth.totalBalance
  const displayIncomeAmount = auth.monthlyIncome
  const displayExpenseAmount = auth.monthlyExpense
  const displayBudgetLimit = auth.totalBudget
  const displayBudgetSpent = auth.totalBudgetSpent
  const displayWeeklyExpense = auth.weeklyTotalExpense
  const budgetPct = Math.min(
    100,
    displayBudgetLimit > 0 ? Math.round((displayBudgetSpent / displayBudgetLimit) * 100) : 0
  )

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const accById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])

  const groupedTxns = useMemo(() => {
    const map = new Map<string, Txn[]>()
    for (const t of monthTxns.slice(0, 10)) {
      const arr = map.get(t.date) ?? []
      arr.push(t)
      map.set(t.date, arr)
    }
    return [...map.entries()]
  }, [monthTxns])

  const handleAiSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (aiPrompt.trim()) {
      sessionStorage.setItem('rr_pending_ai_query', aiPrompt.trim())
    }
    onNavigate?.('ai-insights')
  }

  const handleClaimReward = async () => {
    if (rewardClaimed || claimingReward) return
    setClaimingReward(true)
    try {
      const claimed = await claimDailyGiftReward(today)
      if (!claimed) return
      setCelebrating(true)
      window.setTimeout(() => setCelebrating(false), 3500)
    } catch (error) {
      console.error('Unable to claim daily gift reward', error)
      toast.show('Could not claim your daily reward. Please try again.')
    } finally {
      setClaimingReward(false)
    }
  }

  return (
    <div
      className="page home-page-container"
      style={{
        maxWidth: 900,
        margin: '0 auto',
        padding: '12px 14px 104px',
        color: 'var(--text-primary)',
        position: 'relative',
        backgroundColor:'var(--bg-primary)',
        minHeight: '100vh'
      }}
    >
      {/* =========================================================
          1. APP HEADER (Matching Image 1)
          ========================================================= */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          padding: '6px 8px',
          background: 'var(--bg-card)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderRadius: 16,
          border: '1px solid rgba(255, 255, 255, 0.08)'
        }}
      >
        {/* Left: Hamburger + Mascot Circle Avatar + Rupee Riser Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => onOpenDrawer?.()}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            aria-label="Navigation Drawer"
          >
            <IconHamburger width="20" height="20" />
          </button>

          <div
            onClick={() => onOpenProfile?.()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer'
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '30%',
                overflow: 'hidden',
                background: 'transparent',
                border: '2px solid var(--gold)',
                boxShadow: '0 0 10px rgba(255, 200, 61, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <img
                src="/logo.png"
                alt="Rupee Riser logo"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  ;(e.target as HTMLImageElement).src = '/illustrations/hero-trex-orb.png'
                }}
              />
            </div>
            <span
              style={{
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)'
              }}
            >
              Rupee Riser
            </span>
          </div>
        </div>

        {/* Settings shortcut */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => onNavigate?.('settings')}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            aria-label="Settings"
          >
            <IconSettings width="18" height="18" />
          </button>
        </div>
      </div>

      {/* =========================================================
          2. PERSONALIZED GREETING (Matching Image 1)
          ========================================================= */}
      <div className="bank-greeting" style={{ marginBottom: 14 }}><Valley/>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--text-secondary)',
            letterSpacing: '0.02em'
          }}
        >
          {greeting}
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 850,
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em',
            margin: '2px 0 3px',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          <span>{userName}</span>
          <span style={{ fontSize: 20 }}><SymbolIcon name="Hand"/></span>
        </div>
        <div
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--text-secondary)'
          }}
        >
          Small steps today, big future tomorrow.
        </div>
      </div>

      <div className="dashboard-sections">
      {!hidden.includes("Motivation")&&<section style={{order:order.indexOf("Motivation")}}>

      <div
        style={{
          position: 'relative',
          borderRadius: 24,
          overflow: 'hidden',
          marginBottom: 16,
          minHeight: 210,
          background: 'transparent',
          border: 'none',
          boxShadow: 'none'
        }}
      >
        {/* Keep the daily quote on the shared full-screen home artwork. */}
        <div
          onClick={() => setQuoteIdx((i) => (i + 1) % MOTIVATIONAL_QUOTES.length)}
          style={{
            position: 'absolute',
            bottom: 14,
            left: 14,
            maxWidth: '58%',
            background: 'rgba(20, 22, 51, 0.85)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 200, 61, 0.35)',
            borderRadius: 16,
            padding: '10px 12px',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.4)',
            cursor: 'pointer'
          }}
          title="Tap to view another quote"
        >
          <div
            style={{
              fontSize: 14,
              color: 'var(--gold)',
              fontWeight: 800,
              lineHeight: 1,
              marginBottom: 4
            }}
          >
            “
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 650,
              color: '#F7F7FF',
              lineHeight: 1.35
            }}
          >
            {MOTIVATIONAL_QUOTES[quoteIdx]}
          </div>
          <div
            style={{
              fontSize: 14,
              color: 'var(--gold)',
              fontWeight: 800,
              lineHeight: 1,
              textAlign: 'right',
              marginTop: 2
            }}
          >
            ”
          </div>
        </div>
      </div>

      </section>}
      {!hidden.includes("Balance")&&<section style={{order:order.indexOf("Balance")}}>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.25fr 1fr',
          gap: 10,
          marginBottom: 16
        }}
      >
        {/* Total Balance Card (Large Left Card) */}
        <div
          style={{
            background: 'var(--bg-card-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 20,
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-card)',
            position: 'relative'
          }}
        >
          <div>
            {/* Top row: 3D Gold Wallet Icon + Eye Mask Toggle */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  background: 'rgba(255, 200, 61, 0.15)',
                  border: '1px solid rgba(255, 200, 61, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden'
                }}
              >
                <img
                  src="/illustrations/elem-wallet.png"
                  alt="Wallet"
                  style={{ width: 26, height: 26, objectFit: 'contain' }}
                  onError={(e) => {
                    ;(e.target as HTMLElement).style.display = 'none'
                  }}
                />
              </div>

              <button
                type="button"
                className="link-btn"
                onClick={() => setHideBalance((h) => !h)}
                style={{
                  color: 'var(--text-secondary)',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
                aria-label={hideBalance ? 'Show Balance' : 'Hide Balance'}
              >
                <span style={{ fontSize: 11, fontWeight: 600 }}>Total Balance</span>
                {hideBalance ? (
                  <IconEyeOff width="14" height="14" />
                ) : (
                  <IconEye width="14" height="14" />
                )}
              </button>
            </div>

            {/* Total Balance Amount */}
            <div
              style={{
                fontSize: 22,
                fontWeight: 850,
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                marginBottom: 6
              }}
            >
              {hideBalance ? '••••••' : formatMoney(displayBalanceAmount, currency, locale)}
            </div>
          </div>

          {/* Current month cash flow */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              fontWeight: 700,
              color: auth.netCashFlow >= 0 ? 'var(--success-green)' : 'var(--expense-red)'
            }}
          >
            <span>{auth.netCashFlow >= 0 ? '↑' : '↓'}</span>
            <span>Monthly cash flow {formatMoney(auth.netCashFlow, currency, locale)}</span>
          </div>
        </div>

        {/* Right Stack: Income & Expense Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Income Card */}
          <div
            onClick={() => onSeeAll()}
            style={{
              background: 'var(--bg-card-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 16,
              padding: '10px 12px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    overflow: 'hidden',
                    background: 'rgba(39, 221, 160, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <img
                    src="/gamified/income.png"
                    alt="Income"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    onError={(e) => {
                      ;(e.target as HTMLElement).style.display = 'none'
                    }}
                  />
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Income
                </span>
              </div>
              <IconChevronRight width="12" height="12" color="var(--text-secondary)" />
            </div>
            <div
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginTop: 2
              }}
            >
              {formatMoney(displayIncomeAmount, currency, locale)}
            </div>
          </div>

          {/* Expense Card */}
          <div
            onClick={() => onSeeAll()}
            style={{
              background: 'var(--bg-card-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 16,
              padding: '10px 12px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    overflow: 'hidden',
                    background: 'rgba(255, 96, 120, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <img
                    src="/gamified/loss.png"
                    alt="Expense"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    onError={(e) => {
                      ;(e.target as HTMLElement).style.display = 'none'
                    }}
                  />
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Expense
                </span>
              </div>
              <IconChevronRight width="12" height="12" color="var(--text-secondary)" />
            </div>
            <div
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginTop: 2
              }}
            >
              {formatMoney(displayExpenseAmount, currency, locale)}
            </div>
          </div>
        </div>
      </div>

      </section>}
      {!hidden.includes("Shortcuts")&&<section style={{order:order.indexOf("Shortcuts")}}>

      <div className="quick-grid">
        <button onClick={()=>onAddTransaction('expense')}><IconReceipt width="24" height="24"/>Expense</button>
        <button onClick={()=>onAddTransaction('income')}><IconPlus width="24" height="24"/>Income</button>
        <button onClick={()=>onNavigate?.('goals')}><IconTarget width="24" height="24"/>Goals</button>
        <button onClick={()=>onNavigate?.('health')}><IconHeartPulse width="24" height="24"/>Health</button>
        <button onClick={()=>onNavigate?.('habits')}><IconCalendarCheck width="24" height="24"/>Habits</button>
        <button onClick={()=>onNavigate?.('diary')}><IconBook width="24" height="24"/>Diary</button>
      </div>
      </section>}
      {!hidden.includes("Streak and rewards")&&<section style={{order:order.indexOf("Streak and rewards")}}>

      <div
        style={{
          background: 'var(--bg-card-elevated)',
          border: '1px solid rgba(255, 200, 61, 0.25)',
          borderRadius: 20,
          padding: '12px 14px',
          marginBottom: 16,
          boxShadow: 'var(--shadow-card)',
          position: 'relative'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 16 }}><SymbolIcon name="Flame"/></span>
            <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--gold)' }}>
            {auth.currentStreak} Day STREAK
            </span>
            <span
              style={{
                fontSize: 10,
                color: 'var(--text-secondary)',
                fontWeight: 600,
                marginLeft: 4
              }}
            >
              (Best: {auth.bestStreak}d)
            </span>
          </div>

          {/* Daily Gift Claim Button */}
          <button
            type="button"
            onClick={handleClaimReward}
            disabled={rewardClaimed || claimingReward}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              cursor: rewardClaimed || claimingReward ? 'default' : 'pointer',
              background: rewardClaimed
                ? 'rgba(39, 221, 160, 0.15)'
                : 'linear-gradient(135deg, rgba(255, 200, 61, 0.25) 0%, rgba(255, 170, 36, 0.15) 100%)',
              border: `1px solid ${rewardClaimed ? 'rgba(39, 221, 160, 0.3)' : 'rgba(255, 200, 61, 0.4)'}`,
              borderRadius: 12,
              padding: '4px 8px',
              boxShadow: rewardClaimed ? 'none' : '0 0 10px rgba(255, 200, 61, 0.3)',
              opacity: claimingReward ? 0.7 : 1
            }}
          >
            <SymbolIcon name="Gift" size={19}/>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: rewardClaimed ? 'var(--success-green)' : 'var(--gold)'
              }}
            >
              {rewardClaimed ? 'Claimed ' : claimingReward ? 'Claiming…' : 'Daily Gift · 25 XP'}
            </span>
          </button>
        </div>

        {/* 7-Day Gold Circle Indicators */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-card)',
            borderRadius: 14,
            padding: '8px 10px',
            border: '1px solid var(--border-subtle)'
          }}
        >
          {auth.weekDays.map((wd, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 650,
                  color: wd.isToday ? 'var(--gold)' : 'var(--text-secondary)'
                }}
              >
                {wd.day}
              </span>
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: wd.completed
                    ? 'linear-gradient(135deg, #FFC83D 0%, #FFAA24 100%)'
                    : wd.frozen
                    ? 'rgba(125, 211, 252, 0.18)'
                    : 'transparent',
                  border: wd.completed
                    ? 'none'
                    : wd.frozen
                    ? '1.5px solid #7DD3FC'
                    : wd.isToday
                    ? '1.5px solid var(--gold)'
                    : '1.5px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: wd.frozen ? '#7DD3FC' : '#0B0D20',
                  fontSize: 10,
                  fontWeight: 900,
                  boxShadow: wd.completed
                    ? '0 0 8px rgba(255, 200, 61, 0.4)'
                    : wd.frozen
                    ? '0 0 8px rgba(125, 211, 252, 0.3)'
                    : wd.isToday
                    ? '0 0 6px rgba(255, 200, 61, 0.25)'
                    : 'none'
                }}
              >
                {(wd.completed||wd.frozen)&&<SymbolIcon name={wd.completed?'Check':'Snowflake'}/>}
              </div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 10, textAlign: 'center', color: 'var(--text-secondary)', marginTop: 6 }}>
          Miss up to 2 days? Freeze each automatically for 25 RR points.
        </div>

        {/* Celebration Banner Modal */}
        {celebrating && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(20, 22, 51, 0.95)',
              borderRadius: 20,
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'pop-in 0.3s ease'
            }}
          >
            <img
              src="/trophy.svg"
              alt="Reward Celebration"
              style={{ width: 88, height: 58, objectFit: 'contain', marginBottom: 6 }}
            />
            <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--gold)' }}>
              <SymbolIcon name="PartyPopper"/> Daily Streak Reward Unlocked!
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              +25 Rupee Riser XP credited! Keep the flame alive!
            </div>
          </div>
        )}
      </div>

      </section>}
      {!hidden.includes("Daily diary")&&<section style={{order:order.indexOf("Daily diary")}}>

      <div
        onClick={() => onNavigate?.('diary')}
        style={{
          background: 'var(--bg-card-elevated)',
          border: '1px solid rgba(184, 134, 63, 0.28)',
          borderRadius: 20,
          padding: '12px 14px',
          marginBottom: 16,
          boxShadow: 'var(--shadow-card)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}
      >
        <img
          src={
            diaryNotes.some((n) => n.date === today)
              ? '/gamified/done.png'
              : '/gamified/evening.png'
          }
          alt="Daily diary"
          style={{
            width: 72,
            height: 56,
            objectFit: 'cover',
            borderRadius: 12,
            flexShrink: 0
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>
            {diaryNotes.some((n) => n.date === today)
              ? 'Daily diary quest complete'
              : 'Tonight’s diary quest'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            {diaryNotes.some((n) => n.date === today)
              ? `${diaryNotes.filter((n) => n.date === today).length} note${
                  diaryNotes.filter((n) => n.date === today).length === 1 ? '' : 's'
                } written today · keep the journal streak`
              : 'Write a short note about money, mood, or habits. +15 XP'}
          </div>
        </div>
        <IconChevronRight width="14" height="14" color="var(--text-secondary)" />
      </div>

      </section>}
      {!hidden.includes("Spending")&&<section style={{order:order.indexOf("Spending")}}>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          marginBottom: 16
        }}
      >
        {/* Card 1: Monthly Budget */}
        <div
          onClick={() => onBudgets()}
          style={{
            background: 'var(--bg-card-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 20,
            padding: '12px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: 'rgba(184, 134, 63, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary-violet)'
                  }}
                >
                  <IconPieChart width="13" height="13" />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Monthly Budget
                </span>
              </div>
              <IconChevronRight width="13" height="13" color="var(--text-secondary)" />
            </div>

            <div style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '8px 0 6px' }}>
              {displayBudgetLimit > 0 ? (
                <>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(displayBudgetSpent, currency, locale)}
                  </strong>{' '}
                  spent of {formatMoney(displayBudgetLimit, currency, locale)}
                </>
              ) : (
                'Set category budgets to track your monthly progress.'
              )}
            </div>

            {/* Smooth Progress Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 999,
                  background: 'rgba(62, 117, 82, 0.25)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${budgetPct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background:
                      budgetPct > 90
                        ? 'var(--expense-red)'
                        : budgetPct > 75
                        ? 'var(--soft-amber)'
                        : 'var(--gold)'
                  }}
                />
              </div>
              <span style={{ fontSize: 11, fontWeight: 750, color: 'var(--gold)' }}>
                {budgetPct}%
              </span>
            </div>
          </div>

          {/* Category Breakdown Rows matching Image 1 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {budgetCategories.length > 0 ? budgetCategories.map((cat) => (
              <div key={cat.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 10
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: 11 }}><SymbolIcon name={cat.icon}/></span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                      {cat.name}
                    </span>
                  </div>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>
                    {cat.pct}%
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 4,
                    borderRadius: 999,
                    background: 'var(--bg-card-subtle)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${cat.pct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: cat.color
                    }}
                  />
                </div>
              </div>
            )) : (
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', padding: '8px 0' }}>
                Add expenses to see your category breakdown.
              </div>
            )}
          </div>
        </div>

        {/* Card 2: This Week Spending */}
        <div
          onClick={() => onNavigate?.('charts')}
          style={{
            background: 'var(--bg-card-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 20,
            padding: '12px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: 'rgba(255, 200, 61, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--gold)'
                  }}
                >
                  <IconBarChart width="13" height="13" />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                  This Week Spending
                </span>
              </div>
              <IconChevronRight width="13" height="13" color="var(--text-secondary)" />
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, margin: '8px 0 12px' }}>
              <span style={{ fontSize: 17, fontWeight: 900, color: 'var(--text-primary)' }}>
                {formatMoney(displayWeeklyExpense, currency, locale)}
              </span>
            </div>
          </div>

          {/* 7-Day Vertical Bar Chart with Saturday Peak in Gold */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              height: 110,
              paddingTop: 8
            }}
          >
            {weeklyBars.map((bar, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  flex: 1
                }}
              >
                <div
                  style={{
                    width: 9,
                    height: `${bar.amount * 0.75}px`,
                    maxHeight: 75,
                    minHeight: bar.amount > 0 ? 12 : 0,
                    borderRadius: 999,
                    background: bar.amount === 0
                      ? 'transparent'
                      : bar.isPeak
                      ? 'linear-gradient(180deg, #FFC83D 0%, #FFAA24 100%)'
                      : 'linear-gradient(180deg, #B36931 0%, #34705C 100%)',
                    boxShadow: bar.isPeak ? '0 0 8px rgba(255, 200, 61, 0.5)' : 'none'
                  }}
                />
                <span style={{ fontSize: 8, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      </section>}
      {!hidden.includes("Goals and habits")&&<section style={{order:order.indexOf("Goals and habits")}}>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
          marginBottom: 16
        }}
      >
        {/* Card 1: Goals */}
        <div
          onClick={() => onGoals()}
          style={{
            background: 'var(--bg-card-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 18,
            padding: '10px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: 'rgba(255, 96, 120, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--expense-red)'
                  }}
                >
                  <IconTarget width="11" height="11" />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Goals
                </span>
              </div>
              <IconChevronRight width="11" height="11" color="var(--text-secondary)" />
            </div>

            <div style={{ marginTop: 6 }}>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600 }}>
                {activeGoal?.title ?? 'No goal yet'}
              </div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>
                {activeGoal
                  ? formatMoney(activeGoal.targetAmount, currency, locale)
                  : 'Start saving for something you love'}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 6 }}>
            {/* Car Thumbnail */}
            <div
              style={{
                width: '100%',
                height: 38,
                borderRadius: 8,
                overflow: 'hidden',
                background: 'rgba(0,0,0,0.2)',
                marginBottom: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <img
                src={activeGoal?.imageUrl || '/gamified/waiting-for-goal.png'}
                alt="Goal preview"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={(e) => {
                  ;(e.target as HTMLImageElement).src = '/gamified/notyetgoaladded.png'
                }}
              />
            </div>

            {/* Green Progress Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 999,
                  background: 'var(--bg-card-subtle)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${goalPct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: 'var(--success-green)'
                  }}
                />
              </div>
              <span style={{ fontSize: 9, fontWeight: 750, color: 'var(--success-green)' }}>
                {goalPct}%
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Health */}
        <div
          onClick={() => onNavigate?.('health')}
          style={{
            background: 'var(--bg-card-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 18,
            padding: '10px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: 'rgba(255, 96, 120, 0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--expense-red)'
                }}
              >
                <IconHeartPulse width="11" height="11" />
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>
                Health
              </span>
            </div>
            <IconChevronRight width="11" height="11" color="var(--text-secondary)" />
          </div>

          {/* Today's recorded hydration */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              margin: '6px 0 4px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 12 }}><SymbolIcon name="Droplet"/></span>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {todayHealthLog?.waterGlasses ?? '—'}
                </div>
                <div style={{ fontSize: 8, color: 'var(--text-secondary)' }}>glasses</div>
              </div>
            </div>
            <svg width="22" height="22" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" fill="none" stroke="var(--bg-card-subtle)" strokeWidth="4" />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="var(--teal-accent)"
                strokeWidth="4"
                strokeDasharray={`${Math.min(88, ((todayHealthLog?.waterGlasses ?? 0) / 8) * 88)} 100`}
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Today's recorded sleep */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 12 }}><SymbolIcon name="Moon"/></span>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {todayHealthLog?.sleepHours ?? '—'}
                </div>
                <div style={{ fontSize: 8, color: 'var(--text-secondary)' }}>hours sleep</div>
              </div>
            </div>
            <svg width="22" height="22" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" fill="none" stroke="var(--bg-card-subtle)" strokeWidth="4" />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="var(--soft-amber)"
                strokeWidth="4"
                strokeDasharray={`${Math.min(88, ((todayHealthLog?.sleepHours ?? 0) / 8) * 88)} 100`}
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 3: Habits */}
        <div
          onClick={() => onNavigate?.('habits')}
          style={{
            background: 'var(--bg-card-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 18,
            padding: '10px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: 'rgba(255, 96, 120, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--expense-red)'
                  }}
                >
                  <IconCalendarCheck width="11" height="11" />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Habits
                </span>
              </div>
              <IconChevronRight width="11" height="11" color="var(--text-secondary)" />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                margin: '6px 0 6px'
              }}
            >
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {totalHabitsCount > 0 ? `${habitDoneCount}/${totalHabitsCount}` : '—'}
                </div>
                <div style={{ fontSize: 8, color: 'var(--text-secondary)' }}>
                  {totalHabitsCount > 0 ? 'done today' : 'add a habit'}
                </div>
              </div>

              {/* Emerald Ring Progress */}
              <svg width="24" height="24" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="14" fill="none" stroke="var(--bg-card-subtle)" strokeWidth="4" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="var(--success-green)"
                  strokeWidth="4"
                  strokeDasharray={`${habitCompletionPct * 0.88} 100`}
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* 5 Day Streak Indicator Circles */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {recentHabitDays.map((day) => {
              const isChecked = day.completed
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${isChecked ? 'habits completed' : 'no habits completed'}`}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    background: isChecked ? 'var(--success-green)' : 'transparent',
                    border: isChecked ? 'none' : '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 8,
                    fontWeight: 900,
                    color: '#0B0D20'
                  }}
                >
                  {isChecked&&<SymbolIcon name="Check"/>}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      </section>}
      {!hidden.includes("Insights")&&<section style={{order:order.indexOf("Insights")}}>

      <form
        onSubmit={handleAiSubmit}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--bg-card-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 999,
          padding: '6px 8px 6px 10px',
          boxShadow: 'var(--shadow-card)',
          marginBottom: 20
        }}
      >
        {/* Robot/Mascot Head Icon */}
        <div
          onClick={() => onNavigate?.('ai-insights')}
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: '#274a49',
            border: '1.5px solid var(--primary-violet)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            flexShrink: 0,
            cursor: 'pointer'
          }}
        >
          <img
            src="/gamified/ai-chat.png"
            alt="AI Mascot"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              ;(e.target as HTMLImageElement).src = '/illustrations/mod-ai-assistant.png'
            }}
          />
        </div>

        {/* Input Field */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 13, color: 'var(--gold)' }}><SymbolIcon name="Sparkles"/></span>
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask Rupee Riser AI anything..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-primary)',
              padding: 0
            }}
          />
        </div>

        {/* Microphone Button */}
        <button
          type="button"
          onClick={() => onVoice()}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          aria-label="Voice Input"
        >
          <IconMicrophone width="18" height="18" />
        </button>

        {/* Send Button */}
        <button
          type="submit"
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: '#317969',
            border: 'none',
            color: '#FFFFFF',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(62, 117, 82, 0.4)'
          }}
          aria-label="Send Query to AI"
        >
          <IconSend width="15" height="15" />
        </button>
      </form>

      </section>}
      {!hidden.includes("Recent activity")&&<section style={{order:order.indexOf("Recent activity")}}>

      <div style={{ marginTop: 8 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
            Recent Activity
          </div>
          <button
            type="button"
            className="link-btn"
            onClick={onSeeAll}
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--primary-purple)',
              display: 'flex',
              alignItems: 'center',
              gap: 2
            }}
          >
            <span>See All</span>
            <IconChevronRight width="13" height="13" />
          </button>
        </div>

        {monthTxns.length === 0 ? (
          <div
            style={{
              background: 'var(--bg-card-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 18,
              padding: '24px 16px',
              textAlign: 'center',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <img
              src="/gamified/transaction.png"
              alt="No transactions"
              style={{ width: 68, height: 68, margin: '0 auto 8px', objectFit: 'contain' }}
              onError={(e) => {
                ;(e.target as HTMLElement).style.display = 'none'
              }}
            />
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              No transactions yet this month
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
              Tap “+ Add Expense” above to log your first record!
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {groupedTxns.map(([date, items]) => (
              <div key={date}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    marginBottom: 6,
                    paddingLeft: 4
                  }}
                >
                  {formatDayLabel(date, locale)}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {items.map((t) => (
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
              </div>
            ))}
          </div>
        )}
      </div>
      </section>}
      </div>
    </div>
  )
}
