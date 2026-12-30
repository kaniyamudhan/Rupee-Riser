import {answer,type Context} from '../lib/insights'
import {useAccounts,useGoals} from '../data/useLive'
import {SymbolIcon} from '../components/Symbol'
import { useState, useRef, useEffect, useMemo } from 'react'
import {
  useTransactions,
  useCategories,
  useRecurringBills,
  useStreakState,
  useHabitLogs
} from '../data/useLive'
import { currentMonthKey, todayISO } from '../lib/date'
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
  { label: ' Net cash flow', text: 'Net cash flow this month' },
  { label: ' Current streak', text: 'What is my current streak count?' },
  { label: ' Top categories', text: 'Where is most of my money going?' },
  { label: ' Budget limits', text: 'Analyze my budget limits and headroom' },
  { label: ' Upcoming bills', text: 'Upcoming bills' }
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
  const context=useRef<Context>()
  const accounts=useAccounts(),goals=useGoals()
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Ask about your local records. Try “Expenses this month”, then “What about last month?”`,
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
    if(!window.confirm("Browser speech may send audio to a network provider. Continue?"))return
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

    const reply=answer(q,{txns,categories,bills,accounts,goals,habitLogs,streak,currency,locale},todayISO(),context.current)
    context.current=reply.context
    setMessages(prev=>[...prev,{id:crypto.randomUUID(),sender:'assistant',text:reply.text,timestamp:Date.now()}])
  }
  function handleSend() {
    if (!input.trim()) return
    processQuery(input)
  }

  return (
    <div className="page ai-insights-page" style={{ maxWidth: '100%', overflowX: 'hidden' }}>
      <section className="insights-hero">
        <div className="panel-title"><SymbolIcon name="Sparkles" size={26}/>Local financial insights</div>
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
          placeholder="Ask about spending, income or habits…"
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
