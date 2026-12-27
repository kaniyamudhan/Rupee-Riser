import {SymbolIcon} from '../components/Symbol'
import type { DailyStreakState } from '../types'

interface Props {
  streakState?: DailyStreakState
  onClose: () => void
}

interface MilestoneItem {
  day: number
  title: string
  reward: string
  icon: string
  color: string
}

const MILESTONES: MilestoneItem[] = [
  { day: 1, title: 'First Spark', reward: '10 RR Pts', icon: 'Flame', color: '#FF9F43' },
  { day: 3, title: 'Gift Box Unlocked', reward: '25 RR Pts + Daily Gift Box', icon: 'Gift', color: '#397655' },
  { day: 7, title: '7-Day Titan', reward: '50 RR Pts + Titan Badge', icon: 'Zap', color: '#22C55E' },
  { day: 14, title: 'Fortnight Champion', reward: '100 RR Pts + Chest', icon: 'Shield', color: '#37877A' },
  { day: 30, title: 'Monthly Legend', reward: '250 RR Pts + Crown', icon: 'Crown', color: '#F59E0B' },
  { day: 60, title: 'Diamond Habit', reward: '500 RR Pts + Gem', icon: 'Gem', color: '#EC4899' },
  { day: 100, title: 'Centurion Master', reward: '1000 RR Pts + Trophy', icon: 'Trophy', color: '#A76839' },
  { day: 365, title: '365-Day Grand Hero', reward: '5000 RR Pts + Rare Star', icon: 'Sun', color: '#EAB308' }
]

export function MilestoneModal({ streakState, onClose }: Props) {
  const currentStreak = streakState?.currentStreak ?? 0
  const bestStreak = streakState?.bestStreak ?? 0
  const totalDays = streakState?.totalDaysCompleted ?? 0

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        style={{ maxHeight: '88vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="row between" style={{ marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
              365-Day Streak Journey
            </h2>
            <div className="dim" style={{ fontSize: 13 }}>
              Consistency is the secret to building life-changing wealth
            </div>
          </div>
          <button className="link-btn" onClick={onClose} style={{ fontSize: 18 }}>
            <SymbolIcon name="X"/>
          </button>
        </div>

        {/* Gamified Milestone Journey Graphic */}
        <div style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 16 }}>
          <img
            src="/trophy.svg"
            alt="Milestone Journey"
            style={{ width: '100%', height: 85, objectFit: 'cover' }}
          />
        </div>

        {/* Stats Summary Card */}
        <div
          style={{
            background: 'linear-gradient(135deg, #397655 0%, #235442 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '18px 20px',
            marginBottom: 20,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            textAlign: 'center',
            gap: 8
          }}
        >
          <div>
            <div style={{ fontSize: 11, opacity: 0.8, textTransform: 'uppercase', fontWeight: 700 }}>
              Current
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
              <SymbolIcon name="Flame"/> {currentStreak}d
            </div>
          </div>
          <div style={{ borderLeft: '1px solid rgba(255,255,255,0.2)', borderRight: '1px solid rgba(255,255,255,0.2)' }}>
            <div style={{ fontSize: 11, opacity: 0.8, textTransform: 'uppercase', fontWeight: 700 }}>
              Best Streak
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
              <SymbolIcon name="Zap"/> {bestStreak}d
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, opacity: 0.8, textTransform: 'uppercase', fontWeight: 700 }}>
              Total Days
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
              <SymbolIcon name="Target"/> {totalDays}d
            </div>
          </div>
        </div>

        {/* Milestone Milestones List */}
        <div style={{ fontSize: 14, fontWeight: 800, margin: '0 0 12px', color: 'var(--text-primary)' }}>
          Major Milestones & Rewards
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
          {MILESTONES.map((m) => {
            const isUnlocked = currentStreak >= m.day
            const progress = Math.min(100, Math.round((currentStreak / m.day) * 100))
            return (
              <div
                key={m.day}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: isUnlocked ? 'var(--bg-card)' : 'var(--bg-card-subtle)',
                  border: isUnlocked ? `1.5px solid ${m.color}` : '1px solid var(--border-subtle)',
                  boxShadow: isUnlocked ? 'var(--shadow-sm)' : 'none',
                  opacity: isUnlocked ? 1 : 0.85
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: `${m.color}1A`,
                    color: m.color,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 22,
                    flexShrink: 0
                  }}
                >
                  <SymbolIcon name={m.icon}/>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row between">
                    <span style={{ fontWeight: 800, fontSize: 14 }}>
                      Day {m.day} · {m.title}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full)',
                        background: isUnlocked ? 'var(--success-soft)' : 'var(--bg-card)',
                        color: isUnlocked ? 'var(--success-green)' : 'var(--text-secondary)'
                      }}
                    >
                      {isUnlocked ? ' Unlocked' : `${progress}%`}
                    </span>
                  </div>
                  <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
                    Reward: {m.reward}
                  </div>
                  {!isUnlocked && (
                    <div className="bar" style={{ height: 4, marginTop: 8, background: 'var(--border-subtle)', borderRadius: 2 }}>
                      <span style={{ width: `${progress}%`, background: m.color, display: 'block', height: '100%', borderRadius: 2 }} />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* 365-Day Progression Matrix View (Sample 52-week micro dots) */}
        <div style={{ fontSize: 14, fontWeight: 800, margin: '0 0 10px', color: 'var(--text-primary)' }}>
          Annual Heatmap Progression
        </div>
        <p className="dim" style={{ fontSize: 12, margin: '0 0 12px' }}>
          Every completed day colors a golden pixel on your 365-day map to financial mastery.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(26, 1fr)',
            gap: 4,
            padding: 12,
            background: 'var(--bg-card-subtle)',
            borderRadius: 'var(--radius-md)',
            overflowX: 'auto',
            marginBottom: 20
          }}
        >
          {Array.from({ length: 156 }, (_, i) => {
            const isDone = i < currentStreak
            return (
              <div
                key={i}
                title={`Day ${i + 1}`}
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  background: isDone ? 'var(--primary-purple)' : 'var(--border-subtle)'
                }}
              />
            )
          })}
        </div>

        <button className="btn btn-primary" style={{ width: '100%', padding: '14px' }} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
