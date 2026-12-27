import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useState, useMemo, useEffect } from 'react'
import { useHealthLogs, useHealthScreenings } from '../data/useLive'
import { addHealthScreening, deleteHealthScreening, saveHealthLog } from '../data/mutations'
import { todayISO, shiftDay, formatDayLabel } from '../lib/date'
import type { HealthLog } from '../types'
import { useToast } from '../components/toast'
import { Sheet } from '../components/Sheet'

export function HealthPage() {
  const healthLogs = useHealthLogs()
  const screenings = useHealthScreenings()
  const toast = useToast()

  const [date, setDate] = useState(todayISO())
  const todayStr = todayISO()

  const currentLog = useMemo(
    () => healthLogs.find((l) => l.date === date),
    [healthLogs, date]
  )

  const [water, setWater] = useState(4)
  const [sleep, setSleep] = useState(7)
  const [workout, setWorkout] = useState(30)
  const [mood, setMood] = useState<HealthLog['mood']>('happy')
  const [screenTime, setScreenTime] = useState(120)
  const [notes, setNotes] = useState('')
  const [screeningsOpen, setScreeningsOpen] = useState(false)

  // Sync state whenever selected date's record loads or changes
  useEffect(() => {
    if (currentLog) {
      setWater(currentLog.waterGlasses ?? 4)
      setSleep(currentLog.sleepHours ?? 7)
      setWorkout(currentLog.workoutMinutes ?? 30)
      setMood(currentLog.mood ?? 'happy')
      setScreenTime(currentLog.screenTimeMinutes ?? 120)
      setNotes(currentLog.notes ?? '')
    } else {
      setWater(4)
      setSleep(7)
      setWorkout(30)
      setMood('happy')
      setScreenTime(120)
      setNotes('')
    }
  }, [currentLog])

  async function handleSave() {
    await saveHealthLog({
      date,
      waterGlasses: water,
      sleepHours: sleep,
      workoutMinutes: workout,
      mood,
      screenTimeMinutes: screenTime,
      notes: notes.trim() || undefined
    })
    toast.show(` Wellness saved for ${formatDayLabel(date)}!`)
  }

  // Quick hydration adjuster that also saves immediately for 1-tap mobile ease
  async function adjustWater(delta: number) {
    const nextWater = Math.max(0, water + delta)
    setWater(nextWater)
    await saveHealthLog({
      date,
      waterGlasses: nextWater,
      sleepHours: sleep,
      workoutMinutes: workout,
      mood,
      screenTimeMinutes: screenTime,
      notes: notes.trim() || undefined
    })
  }

  const moods: Array<{ id: HealthLog['mood']; label: string; icon: string }> = [
    { id: 'super', label: 'Energized', icon: 'Zap' },
    { id: 'happy', label: 'Good', icon: 'Smile' },
    { id: 'neutral', label: 'Okay', icon: 'Meh' },
    { id: 'tired', label: 'Tired', icon: 'CloudMoon' },
    { id: 'stressed', label: 'Stressed', icon: 'Frown' }
  ]

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
          color: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          padding: '20px 22px',
          marginBottom: 16,
          boxShadow: '0 12px 32px rgba(5, 150, 105, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 16
        }}
      >
        <img
          src="/gamified/meditation.png"
          alt="Meditation & Wellness"
          style={{ width: 68, height: 68, objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85, textTransform: 'uppercase' }}>
            Personal Wellness & Habits
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, margin: '4px 0 2px' }}>
            <SymbolIcon name="Leaf"/> Healthy Body, Wealthy Mind
          </div>
          <div className="dim" style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>
            Track hydration, restorative sleep, screen time balance, and workouts.
          </div>
        </div>
      </div>

      {/* Date Navigation Bar (Allows logging & viewing yesterday or past days) */}
      <div className="card" style={{ padding: '10px 16px', marginBottom: 14 }}>
        <div className="row between">
          <button
            className="link-btn"
            onClick={() => setDate((d) => shiftDay(d, -1))}
            style={{ fontSize: 18 }}
            aria-label="Previous Day"
          >
            ‹
          </button>
          <div style={{ textAlign: 'center' }}>
            <span style={{ fontWeight: 800, fontSize: 15 }}>
              {formatDayLabel(date)} ({date})
            </span>
            {date !== todayStr && (
              <button
                className="link-btn"
                style={{ fontSize: 11, marginLeft: 8, padding: '2px 6px' }}
                onClick={() => setDate(todayStr)}
              >
                Jump to Today
              </button>
            )}
          </div>
          <button
            className="link-btn"
            onClick={() => setDate((d) => shiftDay(d, 1))}
            style={{ fontSize: 18 }}
            disabled={date >= todayStr}
            aria-label="Next Day"
          >
            ›
          </button>
        </div>
      </div>

      {/* Keep daily notes immediately accessible before the wellness trackers. */}
      <div
        className="card"
        style={{
          border: '1px solid rgba(62, 117, 82, 0.32)',
          boxShadow: 'var(--shadow-card)',
          marginBottom: 16
        }}
      >
        <div className="row" style={{ gap: 10, marginBottom: 6 }}>
          <span style={{ fontSize: 22 }}><SymbolIcon name="NotebookPen"/></span>
          <div>
            <div className="card-title" style={{ margin: 0 }}>Daily Reflection Notes</div>
            <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
              Your notes are saved with this day’s wellness log.
            </div>
          </div>
        </div>
        <textarea
          className="input"
          rows={6}
          style={{ width: '100%', resize: 'vertical', lineHeight: 1.55 }}
          placeholder="How are you feeling? Note anything about your body, mood, habits, or spending."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="row between" style={{ gap: 10, marginTop: 8 }}>
          <span className="dim" style={{ fontSize: 11 }}>{notes.length} characters</span>
          <button type="button" className="btn btn-sm btn-primary" onClick={handleSave}>
            Save Notes
          </button>
        </div>
      </div>

      {/* Water Intake Tracker */}
      <div className="card">
        <div className="row between" style={{ marginBottom: 12 }}>
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 26 }}><SymbolIcon name="Droplet"/></span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>Hydration Tracker</div>
              <div className="dim" style={{ fontSize: 12 }}>Daily Target: 8 glasses (2 Litres)</div>
            </div>
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--blue-accent)' }}>
            {water} / 8 <SymbolIcon name="GlassWater"/>
          </span>
        </div>

        <div className="row between" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => adjustWater(-1)}
            style={{ width: 44, fontSize: 20, height: 40 }}
            aria-label="Decrease water"
          >
            -
          </button>
          <div className="bar" style={{ height: 12, flex: 1, background: 'var(--bg-card-subtle)', borderRadius: 6 }}>
            <span
              style={{
                width: `${Math.min(100, (water / 8) * 100)}%`,
                background: 'linear-gradient(90deg, #55A58E, #37877A)',
                display: 'block',
                height: '100%',
                borderRadius: 6,
                transition: 'width 0.3s ease'
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => adjustWater(1)}
            style={{ width: 44, fontSize: 20, height: 40 }}
            aria-label="Increase water"
          >
            +
          </button>
        </div>
      </div>

      {/* Sleep & Workout */}
      <div className="grid-2">
        <div className="card">
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 20 }}><SymbolIcon name="Bed"/></span>
            <span style={{ fontWeight: 800, fontSize: 15 }}>Sleep</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
            {sleep} <span style={{ fontSize: 14, fontWeight: 600 }}>hrs</span>
          </div>
          <input
            type="range"
            min="3"
            max="12"
            step="0.5"
            value={sleep}
            onChange={(e) => setSleep(Number(e.target.value))}
            style={{ width: '100%', marginTop: 8 }}
          />
        </div>

        <div className="card">
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 20 }}><SymbolIcon name="Activity"/></span>
            <span style={{ fontWeight: 800, fontSize: 15 }}>Workout</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
            {workout} <span style={{ fontSize: 14, fontWeight: 600 }}>mins</span>
          </div>
          <input
            type="range"
            min="0"
            max="120"
            step="5"
            value={workout}
            onChange={(e) => setWorkout(Number(e.target.value))}
            style={{ width: '100%', marginTop: 8 }}
          />
        </div>
      </div>

      {/* Mood Selector */}
      <div className="card">
        <div className="card-title">Daily Mood & Energy</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {moods.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMood(m.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '10px 4px',
                borderRadius: 'var(--radius-md)',
                background: mood === m.id ? 'var(--primary-soft)' : 'var(--bg-card-subtle)',
                border: mood === m.id ? '2px solid var(--primary-purple)' : '1px solid var(--border-subtle)',
                fontSize: 12,
                fontWeight: 700,
                color: mood === m.id ? 'var(--primary-purple)' : 'var(--text-secondary)'
              }}
            >
              <span style={{ fontSize: 24, marginBottom: 4 }}><SymbolIcon name={m.icon}/></span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Screen Time Awareness */}
      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <div className="row" style={{ gap: 8 }}>
            <span style={{ fontSize: 20 }}><SymbolIcon name="Smartphone"/></span>
            <span style={{ fontWeight: 800, fontSize: 15 }}>Screen Time Awareness</span>
          </div>
          <span style={{ fontSize: 16, fontWeight: 800 }}>{screenTime} mins</span>
        </div>
        <p className="dim" style={{ fontSize: 12, margin: '0 0 10px' }}>
          Mindful screen usage keeps your mind calm and focused on financial growth.
        </p>
        <input
          type="range"
          min="15"
          max="360"
          step="15"
          value={screenTime}
          onChange={(e) => setScreenTime(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <button
        type="button"
        className="btn btn-primary"
        style={{ width: '100%', padding: '14px', marginBottom: 24 }}
        onClick={handleSave}
      >
        <SymbolIcon name="Check"/> Save Wellness Log for {date}
      </button>

      {/* Health Screenings & Medical Reminders */}
      <div className="card">
        <div className="row between" style={{ marginBottom: 12 }}>
          <div className="card-title" style={{ margin: 0 }}>
            Health Screenings & Appointments
          </div>
          <button type="button" className="link-btn" onClick={() => setScreeningsOpen(true)}>
            + Add
          </button>
        </div>

        {screenings.length === 0 ? (
          <div className="dim" style={{ fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
            No medical appointments or checkups logged.
          </div>
        ) : (
          screenings.map((sc) => (
            <div key={sc.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--divider)' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{sc.title}</div>
                <div className="dim" style={{ fontSize: 12 }}>
                  Date: {sc.date} {sc.nextDueDate && `· Next due: ${sc.nextDueDate}`}
                </div>
                {sc.doctorNotes && (
                  <div className="dim" style={{ fontSize: 11, fontStyle: 'italic', marginTop: 2 }}>
                    Notes: {sc.doctorNotes}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="link-btn"
                style={{ color: 'var(--error-red)' }}
                onClick={async () => {
                  if(!await confirmAction('Permanently remove this screening?'))return
                  await deleteHealthScreening(sc.id)
                  toast.show('Screening removed')
                }}
              >
                <SymbolIcon name="Trash2"/>
              </button>
            </div>
          ))
        )}
      </div>

      {screeningsOpen && (
        <AddScreeningSheet
          onClose={() => setScreeningsOpen(false)}
          onAdd={async (input) => {
            await addHealthScreening(input)
            toast.show('Health screening saved!')
            setScreeningsOpen(false)
          }}
        />
      )}
    </div>
  )
}

function AddScreeningSheet({
  onClose,
  onAdd
}: {
  onClose: () => void
  onAdd: (input: { title: string; date: string; doctorNotes?: string; nextDueDate?: string }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(todayISO())
  const [nextDueDate, setNextDueDate] = useState('')
  const [notes, setNotes] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    await onAdd({
      title: title.trim(),
      date,
      nextDueDate: nextDueDate || undefined,
      doctorNotes: notes.trim() || undefined
    })
  }

  return (
    <Sheet title="New Health Screening" onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="label">Checkup Title</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Annual Blood Test, Dental Cleaning"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="label">Date Conducted</label>
          <input
            type="date"
            className="input"
            style={{ width: '100%' }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label">Next Due Date (Optional)</label>
          <input
            type="date"
            className="input"
            style={{ width: '100%' }}
            value={nextDueDate}
            onChange={(e) => setNextDueDate(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Doctor Notes / Recommendations (Optional)</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="Advice or medicine prescribed"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          Save Screening
        </button>
      </form>
    </Sheet>
  )
}
