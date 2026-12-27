import {SymbolIcon} from '../components/Symbol'
import { useState, useRef, useEffect, useMemo } from 'react'
import {
  useTransactions,
  useCategories,
  useRecurringBills,
  useStreakState,
  useHabits,
  useHabitLogs
} from '../data/useLive'
import { currentMonthKey, monthLabel, todayISO } from '../lib/date'
import { formatMoney } from '../lib/money'
import { getAuthoritativeMetrics } from '../lib/calc'
import { useToast } from '../components/toast'
import type { AppPage } from '../App'

interface Props {
  currency: string
  locale: string
  onNavigate?: (page: AppPage) => void
  onAddTransaction?: () => void
}

interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  timestamp: number
  badgeType?: 'verified' | 'ai_recommendation' | 'hybrid'
  metrics?: Array<{
    label: string
    value: string
    sub?: string
    color?: string
  }>
  categories?: Array<{
    name: string
    amount: number
    pct: number
    icon?: string
    color?: string
  }>
  recommendations?: string[]
}

const INITIAL_PROMPTS = [
  { label: ' Spending summary', text: 'How much did I spend this month?' },
  { label: ' Why is my balance negative?', text: 'Why is my monthly balance negative?' },
  { label: ' Current streak', text: 'What is my current streak count?' },
  { label: ' Top categories', text: 'Where is most of my money going?' },
  { label: ' Budget limits', text: 'Analyze my budget limits and headroom' },
  { label: ' How to save more', text: 'Give me smart advice to save more money' }
]

export function AIInsightsPage({
  currency,
  locale,
  onNavigate: _onNavigate,
  onAddTransaction: _onAddTransaction
}: Props) {
  const txns = useTransactions()
  const categories = useCategories()
  const bills = useRecurringBills()
  const streak = useStreakState()
  const habits = useHabits()
  const habitLogs = useHabitLogs()
  const toast = useToast()

  const month = currentMonthKey()
  const today = todayISO()

  const [input, setInput] = useState('')
  const [isListening, setIsListening] = useState(false)
  const chatBottomRef = useRef<HTMLDivElement>(null)

  // Use authoritative calculations shared with Home, Calendar, Analytics
  const authMetrics = useMemo(
    () =>
      getAuthoritativeMetrics({
        txns,
        accounts: [],
        categories,
        streak,
        habitLogs,
        month,
        today
      }),
    [txns, categories, streak, habitLogs, month, today]
  )

  const activeHabits = useMemo(() => habits.filter((h) => !h.isArchived), [habits])
  const todayLogs = useMemo(() => habitLogs.filter((l) => l.date === today && l.completed), [habitLogs, today])
  const habitCompletionPct =
    activeHabits.length > 0 ? Math.round((todayLogs.length / activeHabits.length) * 100) : 0

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello! I'm your Rupee Riser Financial & Habits AI Companion. I combine verified calculations from your local database with smart, conversational coaching. Ask me anything about your spending, budgets, streaks, or savings!`,
      timestamp: Date.now(),
      badgeType: 'hybrid'
    }
  ])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const pending = sessionStorage.getItem('rr_pending_ai_query')
    if (pending) {
      sessionStorage.removeItem('rr_pending_ai_query')
      processQuery(pending)
    }
  }, [])

  function handleVoiceInput() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.show(' Speech recognition not supported on this browser.')
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.lang = locale.replace('_', '-') || 'en-US'
      recognition.interimResults = false

      recognition.onstart = () => setIsListening(true)
      recognition.onend = () => setIsListening(false)
      recognition.onerror = () => setIsListening(false)
      recognition.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript
        if (transcript) {
          setInput(transcript)
          processQuery(transcript)
        }
      }
      recognition.start()
    } catch {
      setIsListening(false)
    }
  }

  function processQuery(queryText: string) {
    const q = queryText.trim().toLowerCase()
    if (!q) return

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: Date.now()
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')

    // Generate intelligent AI response based on authoritative calculations
    setTimeout(() => {
      let botResponse: ChatMessage

      // 1. Natural Greeting ("Hi", "Hello", "Hey")
      if (
        q === 'hi' ||
        q === 'hello' ||
        q === 'hey' ||
        q.startsWith('hi ') ||
        q.startsWith('hello ') ||
        q === 'good morning' ||
        q === 'good evening' ||
        q === 'good afternoon'
      ) {
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `Hello!  Great to see you. What would you like to explore today? You can ask me how much you spent this month, check your streak flame, analyze your budget limits, or ask why your balance is negative.`,
          timestamp: Date.now(),
          badgeType: 'hybrid'
        }
      }
      // 2. Negative Balance Inquiry
      else if (
        (q.includes('negative') || q.includes('balance') || q.includes('why')) &&
        (q.includes('negative') || q.includes('below zero') || q.includes('less than') || q.includes('minus') || (q.includes('why') && q.includes('balance')))
      ) {
        const isNegative = authMetrics.netCashFlow < 0
        const diff = Math.abs(authMetrics.netCashFlow)
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: isNegative
            ? `Your monthly net balance is **-${formatMoney(diff, currency, locale)}** because your recorded expenses exceed your recorded income.`
            : `Your monthly net balance is currently positive at **+${formatMoney(authMetrics.netCashFlow, currency, locale)}**!`,
          timestamp: Date.now(),
          badgeType: 'verified',
          metrics: [
            {
              label: 'Recorded Expenses',
              value: formatMoney(authMetrics.monthlyExpense, currency, locale),
              color: 'var(--expense)'
            },
            {
              label: 'Recorded Income',
              value: formatMoney(authMetrics.monthlyIncome, currency, locale),
              color: 'var(--income)'
            },
            {
              label: 'Net Cash Flow',
              value: formatMoney(authMetrics.netCashFlow, currency, locale),
              color: authMetrics.netCashFlow >= 0 ? 'var(--income)' : 'var(--expense)'
            }
          ],
          recommendations: isNegative
            ? [
                `1. You spent ${formatMoney(authMetrics.monthlyExpense, currency, locale)} while earning ${formatMoney(authMetrics.monthlyIncome, currency, locale)} this month.`,
                authMetrics.categoriesBreakdown[0]
                  ? `2. Your highest outflow was in **${authMetrics.categoriesBreakdown[0].name}** (${formatMoney(authMetrics.categoriesBreakdown[0].amount, currency, locale)}).`
                  : '2. Check your latest recorded transactions.',
                '3. Log your salary or freelance income using "+ Add Income" to bring your net balance into the green.'
              ]
            : ['Keep recording all transactions to ensure your balance calculations stay 100% accurate!']
        }
      }
      // 3. Current Streak Inquiry
      else if (q.includes('streak') || q.includes('flame') || q.includes('night') || q.includes('day streak')) {
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `Here is your authoritative streak report:`,
          timestamp: Date.now(),
          badgeType: 'verified',
          metrics: [
            {
              label: 'Current Streak',
              value: `${authMetrics.currentStreak} Nights`,
              color: '#FFB800'
            },
            {
              label: 'All-Time Best',
              value: `${authMetrics.bestStreak} Days`,
              color: 'var(--primary-purple)'
            },
            {
              label: "Today's Status",
              value: authMetrics.isCompletedToday ? 'Completed ' : 'Pending ',
              color: authMetrics.isCompletedToday ? 'var(--income)' : '#FFB800'
            }
          ],
          recommendations: [
            authMetrics.isCompletedToday
              ? ' Fantastic job! You have already protected your streak for today. Your flame is burning bright!'
              : ' You have not completed today\'s activity yet. Record a transaction, complete a habit, write a note, add a wellness log or document, or contribute to a goal before midnight to protect your streak.'
          ]
        }
      }
      // 4. Spending Summary Inquiry
      else if (q.includes('spend') || q.includes('expense') || q.includes('spent') || q.includes('how much')) {
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `Here is your authoritative financial breakdown for ${monthLabel(month, locale)}:`,
          timestamp: Date.now(),
          badgeType: 'verified',
          metrics: [
            {
              label: 'Total Expenses',
              value: formatMoney(authMetrics.monthlyExpense, currency, locale),
              color: 'var(--expense)'
            },
            {
              label: 'Total Income',
              value: formatMoney(authMetrics.monthlyIncome, currency, locale),
              color: 'var(--income)'
            },
            {
              label: 'Net Cash Flow',
              value: formatMoney(authMetrics.netCashFlow, currency, locale),
              color: authMetrics.netCashFlow >= 0 ? 'var(--income)' : 'var(--expense)'
            },
            {
              label: 'Savings Rate',
              value: `${authMetrics.savingsRate}%`,
              color: 'var(--primary-purple)'
            }
          ],
          categories: authMetrics.categoriesBreakdown.slice(0, 4),
          recommendations: [
            authMetrics.monthlyExpense === 0
              ? 'You have no recorded expenses yet this month. Tap "+ Add Expense" to start tracking!'
              : `Your largest expense category this month is ${authMetrics.categoriesBreakdown[0]?.name || 'uncategorized'} (${authMetrics.categoriesBreakdown[0]?.pct || 0}% of all spending).`
          ]
        }
      }
      // 5. Category Breakdown Inquiry
      else if (q.includes('categor') || q.includes('where') || q.includes('going') || q.includes('most')) {
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `Here is the breakdown of your spending across categories in ${monthLabel(month, locale)}:`,
          timestamp: Date.now(),
          badgeType: 'verified',
          categories: authMetrics.categoriesBreakdown.slice(0, 5),
          recommendations: authMetrics.categoriesBreakdown[0]
            ? [
                `Your biggest expense domain is **${authMetrics.categoriesBreakdown[0].name}** at ${formatMoney(
                  authMetrics.categoriesBreakdown[0].amount,
                  currency,
                  locale
                )} (${authMetrics.categoriesBreakdown[0].pct}% of total spending).`,
                'Trimming 10% from this domain could free up capital for your highest priority goal.'
              ]
            : ['No expenses logged yet this month!']
        }
      }
      // 6. Budget Limits Inquiry
      else if (q.includes('budget') || q.includes('limit') || q.includes('headroom')) {
        const isOver = authMetrics.totalBudget > 0 && authMetrics.totalBudgetSpent > authMetrics.totalBudget
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text:
            authMetrics.totalBudget === 0
              ? 'You have not set any category monthly budgets yet. Go to Budgets to configure spending limits!'
              : isOver
              ? ` Attention: You have exceeded your budgeted categories this month (${authMetrics.budgetUtilizationPct}% utilized).`
              : ` Great news! Your category budgets are currently within safe limits (${authMetrics.budgetUtilizationPct}% utilized).`,
          timestamp: Date.now(),
          badgeType: 'verified',
          metrics: [
            {
              label: 'Total Budgeted',
              value: formatMoney(authMetrics.totalBudget, currency, locale),
              color: 'var(--text-primary)'
            },
            {
              label: 'Total Spent in Budgets',
              value: formatMoney(authMetrics.totalBudgetSpent, currency, locale),
              color: isOver ? 'var(--expense)' : 'var(--income)'
            },
            {
              label: 'Utilization',
              value: `${authMetrics.budgetUtilizationPct}%`,
              color: isOver ? 'var(--expense)' : 'var(--primary-purple)'
            }
          ],
          recommendations: [
            isOver
              ? 'Consider holding discretionary spending until next month to realign with your budget.'
              : 'You have comfortable headroom. Keep up this disciplined pacing!'
          ]
        }
      }
      // 6.5. Recurring Bills & Subscriptions
      else if (q.includes('bill') || q.includes('recurring') || q.includes('subscription')) {
        const activeBills = bills
        const totalRecurring = activeBills.reduce((acc, b) => acc + b.amount, 0)
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `You have ${activeBills.length} active recurring bills/subscriptions totaling ${formatMoney(totalRecurring, currency, locale)} per month:`,
          timestamp: Date.now(),
          badgeType: 'verified',
          metrics: [
            {
              label: 'Active Bills',
              value: `${activeBills.length}`,
              color: 'var(--text-primary)'
            },
            {
              label: 'Monthly Total',
              value: formatMoney(totalRecurring, currency, locale),
              color: '#FFB800'
            }
          ],
          recommendations:
            activeBills.length > 0
              ? activeBills.map((b) => `• ${b.title}: ${formatMoney(b.amount, currency, locale)} (due day ${b.dueDay})`)
              : ['No recurring bills tracked yet. You can add them in the Bills section.']
        }
      }
      // 7. Habits & Routines
      else if (q.includes('habit') || q.includes('routine')) {
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `Here is your verified habit status for today:`,
          timestamp: Date.now(),
          badgeType: 'verified',
          metrics: [
            {
              label: "Today's Habits",
              value: `${todayLogs.length} / ${activeHabits.length}`,
              sub: `${habitCompletionPct}% complete`,
              color: 'var(--primary-purple)'
            },
            {
              label: 'Current Streak',
              value: `${authMetrics.currentStreak} Days`,
              color: '#FFB800'
            }
          ],
          recommendations: [
            habitCompletionPct < 100
              ? ' Complete your remaining habits before 10 PM to protect your flame!'
              : ' You have completed 100% of your habits today. Well done Raiser!'
          ]
        }
      }
      // 8. Advice on Saving More
      else if (q.includes('save') || q.includes('advice') || q.includes('smart') || q.includes('tips')) {
        const topCat = authMetrics.categoriesBreakdown[0]
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `Based on your actual records, here are customized steps to save more money:`,
          timestamp: Date.now(),
          badgeType: 'ai_recommendation',
          metrics: [
            {
              label: 'Current Net Savings',
              value: formatMoney(authMetrics.netCashFlow, currency, locale),
              color: authMetrics.netCashFlow >= 0 ? 'var(--income)' : 'var(--expense)'
            },
            {
              label: 'Savings Rate',
              value: `${authMetrics.savingsRate}%`,
              color: 'var(--primary-purple)'
            }
          ],
          recommendations: [
            topCat
              ? `1. **Target ${topCat.name}**: This is your highest spending category at ${formatMoney(topCat.amount, currency, locale)} (${topCat.pct}% of expenses). Reducing it by just 10% saves ${formatMoney(topCat.amount * 0.1, currency, locale)}!`
              : '1. **Track Every Rupee**: Make it a daily ritual to log every purchase, including UPI and micro-payments.',
            '2. **Pay Yourself First**: Channel a minimum 10% of every income directly into your primary Goal before paying other expenses.',
            '3. **Review Subscriptions**: Audit recurring monthly bills to eliminate dormant subscriptions.'
          ]
        }
      }
      // 9. Natural fallback
      else {
        botResponse = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: `I'm here to help you manage your money and habits. You can ask me:
• "How much did I spend this month?"
• "Why is my balance negative?"
• "What is my current streak?"
• "Where is most of my money going?"
• "How can I save more?"`,
          timestamp: Date.now(),
          badgeType: 'hybrid'
        }
      }

      setMessages((prev) => [...prev, botResponse])
    }, 300)
  }

  function handleSend() {
    if (!input.trim()) return
    processQuery(input)
  }

  return (
    <div className="page ai-insights-page" style={{ maxWidth: '100%', overflowX: 'hidden' }}>
      <section className="insights-hero">
        <div className="panel-title"><SymbolIcon name="Sparkles" size={26}/>Rupee Riser AI Insights</div>
        <div className="insight-stats">
          <div><SymbolIcon name="Wallet"/>Spent this month<strong>{formatMoney(authMetrics.monthlyExpense,currency,locale)}</strong></div>
          <div><SymbolIcon name="Coins"/>Net savings<strong>{formatMoney(authMetrics.netCashFlow,currency,locale)}</strong></div>
          <div><SymbolIcon name="Flame"/>Streak<strong>{authMetrics.currentStreak} days</strong></div>
        </div>
      </section>
      {/* Suggested Quick Prompts */}
      <div style={{ marginBottom: 16 }}>
        <div className="dim" style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
          SUGGESTED QUESTIONS
        </div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {INITIAL_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              className="chip"
              onClick={() => processQuery(p.text)}
              style={{
                whiteSpace: 'nowrap',
                fontSize: 12,
                padding: '6px 12px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)'
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Log */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
        {messages.map((m) => {
          const isUser = m.sender === 'user'
          return (
            <div
              key={m.id}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: '88%',
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}
            >
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: isUser ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                  background: isUser ? 'linear-gradient(135deg, #FFB800 0%, #FF9F43 100%)' : 'var(--bg-card)',
                  color: isUser ? '#071A1E' : 'var(--text-primary)',
                  fontWeight: isUser ? 700 : 400,
                  fontSize: 14,
                  lineHeight: 1.5,
                  border: isUser ? 'none' : '1px solid var(--border)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}
              >
                {m.text}

                {/* Metrics Cards in Assistant Response */}
                {m.metrics && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: m.metrics.length > 2 ? '1fr 1fr' : '1fr',
                      gap: 8,
                      marginTop: 10
                    }}
                  >
                    {m.metrics.map((met, i) => (
                      <div
                        key={i}
                        style={{
                          background: 'var(--bg-card-subtle)',
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid var(--border)'
                        }}
                      >
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{met.label}</div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: met.color || 'var(--text-primary)' }}>
                          {met.value}
                        </div>
                        {met.sub && <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{met.sub}</div>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Categories in Assistant Response */}
                {m.categories && m.categories.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                    {m.categories.map((c, i) => (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'var(--bg-card-subtle)',
                          padding: '6px 10px',
                          borderRadius: 6,
                          fontSize: 13
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span><SymbolIcon name={c.icon}/></span>
                          <span style={{ fontWeight: 600 }}>{c.name}</span>
                        </div>
                        <div style={{ fontWeight: 700 }}>
                          {formatMoney(c.amount, currency, locale)} ({c.pct}%)
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Recommendations in Assistant Response */}
                {m.recommendations && m.recommendations.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {m.recommendations.map((rec, i) => (
                      <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {rec}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
        <div ref={chatBottomRef} />
      </div>

      {/* Input Bar */}
      <div
        className="ai-chat-input"
        style={{
          display: 'flex',
          gap: 8,
          background: 'var(--bg-card)',
          padding: '8px 12px',
          borderRadius: 14,
          border: '1px solid var(--border)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
        }}
      >
        <input
          type="text"
          className="input"
          placeholder="Ask AI anything about your money or streaks..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend()
          }}
          style={{ flex: 1, border: 'none', background: 'transparent' }}
        />
        <button
          type="button"
          className="btn-icon"
          onClick={handleVoiceInput}
          style={{
            color: isListening ? '#FF5A5F' : 'var(--text-secondary)',
            animation: isListening ? 'pulse 1.2s infinite' : 'none'
          }}
          title="Voice input"
        >
          <SymbolIcon name="Mic"/>
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!input.trim()}
          onClick={handleSend}
          style={{
            padding: '6px 14px',
            fontSize: 13,
            fontWeight: 700,
            background: 'linear-gradient(135deg, #FFB800 0%, #FF9F43 100%)',
            color: '#071A1E',
            border: 'none',
            borderRadius: 8
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}
