import {SymbolIcon} from '../components/Symbol'
import { useState } from 'react'
import {
  useDiaryNotes,
  useGoalContributions,
  useHabitLogs,
  useHealthLogs,
  useRewardClaims,
  useStreakState,
  useTransactions,
  useVaultDocs
} from '../data/useLive'
import { shiftDay, todayISO, toISO } from '../lib/date'
import { MAX_STREAK_FREEZE_DAYS, STREAK_FREEZE_COST } from '../data/mutations'
import { DailyGiftModal } from './DailyGiftModal'
import { MilestoneModal } from './MilestoneModal'

interface Props {
  onAddTransaction?: () => void
}

export function StreakCard({ onAddTransaction }: Props) {
  const streak = useStreakState()
  const claims = useRewardClaims()
  const txns = useTransactions()
  const habitLogs = useHabitLogs()
  const healthLogs = useHealthLogs()
  const diaryNotes = useDiaryNotes()
  const goalContributions = useGoalContributions()
  const vaultDocs = useVaultDocs()
  const todayStr = todayISO()

  const [giftOpen, setGiftOpen] = useState(false)
  const [milestoneOpen, setMilestoneOpen] = useState(false)

  const isClaimedToday = claims.some((c) => c.date === todayStr && c.type === 'daily_gift')
  const hasActivityOn = (date: string) =>
    txns.some((txn) => txn.date === date) ||
    habitLogs.some((log) => log.date === date && log.completed) ||
    healthLogs.some((log) => log.date === date) ||
    diaryNotes.some((note) => note.date === date) ||
    goalContributions.some((contribution) => contribution.date === date) ||
    vaultDocs.some((doc) => toISO(new Date(doc.createdAt)) === date)
  const currentStreak =
    streak && hasActivityOn(streak.lastActivityDate) ? streak.currentStreak : 0
  const bestStreak = streak?.bestStreak ?? currentStreak
  const isCompletedToday = hasActivityOn(todayStr)

  // Calculate actual dates for the 7 days of the current week (Mon to Sun)
  const currentDayOfWeek = (new Date(`${todayStr}T12:00:00`).getDay() + 6) % 7
  const mondayDate = shiftDay(todayStr, -currentDayOfWeek)

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, idx) => {
    const dateStr = shiftDay(mondayDate, idx)
    const isToday = dateStr === todayStr
    const isFuture = dateStr > todayStr

    const hasActivity = hasActivityOn(dateStr)
    const isCompleted = !isFuture && hasActivity
    const isFrozen = !isCompleted && Boolean(streak?.frozenDates?.includes(dateStr))

    return {
      label,
      dateStr,
      isToday,
      isFuture,
      isCompleted,
      isFrozen
    }
  })

  return (
    <>
      <div className="streak-banner-card">
        <button className="streak-hero" onClick={()=>setMilestoneOpen(true)}>
          <span className="live-fire">
            <svg viewBox="0 0 100 120" aria-hidden="true">
              <path fill="#cf522d" d="M50 117C5 117 0 68 24 37Q24 52 34 55Q57 32 44 2Q82 18 76 57L86 41C108 82 88 117 50 117"/>
              <path fill="#ffab28" d="M50 113Q7 109 29 63L39 75Q62 53 58 30Q100 101 50 113"/>
              <ellipse cx="50" cy="86" rx="23" ry="25" fill="#fff5c7"/>
            </svg>
            <strong>{currentStreak}</strong>
          </span>
          <span><b>{currentStreak} day streak</b><small>Personal best · {bestStreak} days</small>View milestones →</span>
        </button>
        {/* 7-Day Gold Circular Progress Indicators (Matching Artwork) */}
        <div
          className="streak-interactive-bar"
          style={{
            flexDirection: 'column',
            gap: 12,
            background: 'var(--bg-card)',
            padding: '14px 16px'
          }}
        >
          {/* Circular Gold Progress Capsule */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0,1fr))',
              gap: 3,
              width: '100%',
              background: '#fff5de',
              padding: '10px 8px',
              borderRadius: 16,
              border: '1px solid rgba(255, 184, 0, 0.25)',
              boxSizing: 'border-box'
            }}
          >
            {weekDays.map((day) => {
              return (
                <div
                  key={day.label}
                  onClick={day.isToday ? () => setGiftOpen(true) : () => setMilestoneOpen(true)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: 'pointer',
                    gap: 6
                  }}
                  title={`${day.label}: ${day.isCompleted ? 'Activity logged' : day.isFrozen ? 'Streak frozen with RR points' : day.isToday ? 'Today' : 'No activity logged'}`}
                >
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 750,
                      color: day.isToday
                        ? '#974609'
                        : day.isCompleted
                        ? '#845214'
                          : day.isFrozen
                          ? '#286887'
                          : '#766143'
                    }}
                  >
                    {day.label}
                  </span>

                  {/* Circular Indicator: Gold with checkmark if completed, dark circle with subtle outline if incomplete */}
                  <div
                    style={{
                      width: 'min(32px,100%)',
                      aspectRatio:'1',
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 14,
                      fontWeight: 800,
                      transition: 'all 0.2s ease',
                      ...(day.isCompleted
                        ? {
                            background: 'linear-gradient(135deg, #FFB800 0%, #FF9F43 100%)',
                            color: '#1E1200',
                            boxShadow: '0 0 12px rgba(255, 184, 0, 0.6)',
                            border: '1.5px solid #FFE082'
                          }
                        : day.isFrozen
                        ? {
                            background: 'rgba(125, 211, 252, 0.12)',
                            border: '1.5px solid rgba(125, 211, 252, 0.65)',
                            color: '#286887'
                          }
                        : day.isToday
                        ? {
                            background: 'rgba(255, 184, 0, 0.12)',
                            border: '2px solid #FFB800',
                            color: '#974609',
                            boxShadow: '0 0 8px rgba(255, 184, 0, 0.4)'
                          }
                        : {
                            background: 'rgba(255, 255, 255, 0.04)',
                            border: '1.5px solid rgba(255, 255, 255, 0.16)',
                            color: '#766143'
                          })
                    }}
                  >
                    <SymbolIcon name={day.isCompleted?'Check':day.isFrozen?'Snowflake':day.isToday?'Flame':'CalendarDays'} size={14}/>
                  </div>
                </div>
              )
            })}
          </div>

          <div style={{ width: '100%', fontSize: 11, color: 'var(--text-secondary)', textAlign: 'center' }}>
            Miss up to {MAX_STREAK_FREEZE_DAYS} days? Your streak can freeze automatically for {STREAK_FREEZE_COST} RR points per day.
          </div>

          {/* Action Row */}
          <div className="row between" style={{ width: '100%', alignItems: 'center' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
              {isCompletedToday
                ? ' You protected your streak today!'
                : ' Add a transaction, habit, note, wellness log, goal contribution, or document to keep your flame!'}
            </div>

            <div className="row" style={{ gap: 8 }}>
              {!isCompletedToday && onAddTransaction && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ padding: '5px 12px', fontSize: 12, fontWeight: 750 }}
                  onClick={onAddTransaction}
                >
                  + Log Today
                </button>
              )}

              <button
                type="button"
                className={`btn btn-sm ${isClaimedToday ? 'btn-secondary' : 'btn-primary'}`}
                style={{ padding: '5px 12px', fontSize: 12, fontWeight: 750 }}
                onClick={() => setGiftOpen(true)}
              >
                {isClaimedToday ? ' Claimed' : ' Open Gift'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {giftOpen && (
        <DailyGiftModal
          dateStr={todayStr}
          alreadyClaimed={isClaimedToday}
          onClose={() => setGiftOpen(false)}
        />
      )}

      {milestoneOpen && (
        <MilestoneModal
          streakState={streak ? { ...streak, currentStreak } : undefined}
          onClose={() => setMilestoneOpen(false)}
        />
      )}
    </>
  )
}
