import {PrimaryAccount} from './PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import { useState } from 'react'
import { useAppSettings } from '../theme'
import { usePointTransactions, useStreakState, useTransactions, useGoals, useBadges } from '../data/useLive'
import { useToast } from './toast'
import { IconShare, IconCopy } from './VectorIcons'
import type { AppPage } from '../App'

interface Props {
  onClose: () => void
  onNavigate: (page: AppPage) => void
}

export function ProfileModal({ onClose, onNavigate }: Props) {
  const { settings, update } = useAppSettings()
  const streak = useStreakState()
  const ptxs = usePointTransactions()
  const txns = useTransactions()
  const goals = useGoals()
  const badges = useBadges()
  const toast = useToast()

  const [name, setName] = useState(settings.userName || 'Raiser')
  const [email, setEmail] = useState(settings.email || '')
  const [phone, setPhone] = useState(settings.phoneNumber || '')
  const [isEditing, setIsEditing] = useState(false)

  const totalPoints = ptxs.reduce(
    (s, p) => (p.type === 'credit' ? s + p.points : s - p.points),
    0
  )

  const activeGoalsCount = goals.filter((g) => !g.isCompleted).length
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length

  // Profile completion calculation
  const completionScore = [
    Boolean(settings.userName && settings.userName !== 'Raiser'),
    Boolean(settings.email),
    Boolean(settings.phoneNumber),
    txns.length > 0,
    goals.length > 0,
    Boolean(settings.isPinEnabled)
  ].filter(Boolean).length

  const completionPct = Math.round((completionScore / 6) * 100)

  async function handleSaveProfile() {
    await update({
      userName: name.trim() || 'Raiser',
      email: email.trim(),
      phoneNumber: phone.trim()
    })
    setIsEditing(false)
    toast.show(' Profile details updated successfully!')
  }

  function handleSelect(p: AppPage) {
    onNavigate(p)
    onClose()
  }

  async function handleShareApp() {
    const appUrl = window.location.origin
    const shareMessage = `Hey! I'm using Rupee Riser to track my expenses, build better habits, and maintain daily streaks. Try it here: ${appUrl}`
    const shareData = {
      title: 'Rupee Riser — Smart Finance & Daily Growth',
      text: shareMessage,
      url: appUrl
    }
    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData)
        toast.show(' Thanks for sharing Rupee Riser!')
      } else {
        await navigator.clipboard.writeText(shareMessage)
        toast.show(' Share message and link copied to clipboard!')
      }
    } catch {
      // User cancelled
    }
  }

  const HUB_ITEMS: Array<{ id: AppPage; title: string; desc: string; icon: string; color: string }> = [
    { id: 'calendar', title: 'Calendar', desc: 'Day-by-day activity', icon: 'CalendarDays', color: '#397655' },
    { id: 'charts', title: 'Analytics', desc: 'Spending & net worth', icon: 'ChartColumn', color: '#37877A' },
    { id: 'budgets', title: 'Budgets', desc: 'Category monthly limits', icon: 'ChartPie', color: '#EF4444' },
    { id: 'assets', title: 'Accounts', desc: 'Bank, UPI & cash accounts', icon: 'BriefcaseBusiness', color: '#10B981' },
    { id: 'bills', title: 'Bills', desc: 'Recurring subscriptions', icon: 'AlarmClock', color: '#F59E0B' },
    { id: 'health', title: 'Wellness', desc: 'Water, sleep, mood, workout', icon: 'Leaf', color: '#059669' },
    { id: 'diary', title: 'Daily Diary', desc: 'Nightly journal quest & notes', icon: 'BookOpen', color: '#F59E0B' },
    { id: 'vault', title: 'Vault', desc: 'Secure PDF & documents', icon: 'ShieldCheck', color: '#235442' },
    { id: 'badges', title: 'Rewards', desc: 'Badges & points ledger', icon: 'Trophy', color: '#EAB308' },
    { id: 'settings', title: 'Settings', desc: 'Backup, PIN & preferences', icon: 'Settings', color: '#6B7280' }
  ]

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '92vh' }}>
        <div className="sheet-handle" />

        {/* Modal Header with Top-Left Close Button */}
        <div className="sheet-header">
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <SymbolIcon name="X"/>
          </button>
          <h2 className="sheet-title">Profile & Hub</h2>
          <div className="sheet-header-spacer" />
        </div>

        {/* Profile Hero Card */}
        <div
          style={{
            background: '#285b51',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-xl)',
            padding: '20px 22px',
            marginBottom: 16,
            boxShadow: 'var(--shadow-card)'
          }}
        >
          <div className="row" style={{ gap: 14 }}>
            <div style={{ position: 'relative' }}>
              {settings.avatarUrl?.startsWith("data:image/")?<img
                src={settings.avatarUrl}
                alt="Avatar"
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 'var(--radius-md)',
                  objectFit:"cover",
                  border: '2px solid rgba(255, 255, 255, 0.4)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)'
                }}
              />:<span className="profile-avatar"><SymbolIcon name={settings.avatarUrl||"UserRound"} size={32}/></span>}
              <span
                style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  background: '#22C55E',
                  borderRadius: '50%',
                  width: 16,
                  height: 16,
                  border: '2px solid #FFFFFF'
                }}
                title="Active"
              />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              {isEditing ? (
                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '14px',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--text-primary)' }}>
                    Edit Profile Sanctuary
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                      DISPLAY NAME
                    </label>
                    <input
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Stuart"
                      style={{
                        padding: '8px 10px',
                        fontSize: 13,
                        width: '100%',
                        boxSizing: 'border-box',
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border)'
                      }}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                      EMAIL ADDRESS
                    </label>
                    <input
                      className="input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. user@example.com"
                      style={{
                        padding: '8px 10px',
                        fontSize: 13,
                        width: '100%',
                        boxSizing: 'border-box',
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border)'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                      PHONE NUMBER
                    </label>
                    <input
                      className="input"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      style={{
                        padding: '8px 10px',
                        fontSize: 13,
                        width: '100%',
                        boxSizing: 'border-box',
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border)'
                      }}
                    />
                  </div>
                  <div className="row" style={{ gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm grow"
                      onClick={() => {
                        setName(settings.userName || 'Raiser')
                        setEmail(settings.email || '')
                        setPhone(settings.phoneNumber || '')
                        setIsEditing(false)
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm grow"
                      onClick={handleSaveProfile}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="row between" style={{ alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 800 }}>{settings.userName || 'Raiser'}</div>
                      <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>
                        <SymbolIcon name="Mail"/> {settings.email || 'No email added'}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>
                        <SymbolIcon name="Phone"/> {settings.phoneNumber || 'No phone added'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="link-btn"
                      style={{
                        color: '#FFFFFF',
                        background: 'rgba(255, 255, 255, 0.2)',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700
                      }}
                      onClick={() => setIsEditing(true)}
                    >
                      <SymbolIcon name="Pencil"/> Edit Profile
                    </button>
                  </div>
                </div>
              )}

              <div className="row" style={{ gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: 12,
                    fontWeight: 750
                  }}
                >
                  <SymbolIcon name="Flame"/> {streak?.currentStreak ?? 0}d Streak
                </span>
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: 12,
                    fontWeight: 750
                  }}
                >
                  <SymbolIcon name="Coins"/> {totalPoints} RR Pts
                </span>
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: 12,
                    fontWeight: 750
                  }}
                >
                  <SymbolIcon name="Trophy"/> {unlockedBadgesCount} Badges
                </span>
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: 12,
                    fontWeight: 750
                  }}
                >
                  <SymbolIcon name="Target"/> {activeGoalsCount} Goals
                </span>
              </div>
            </div>
          </div>

          {/* Profile Progress Bar */}
          <div style={{ marginTop: 14, paddingTop: 10, borderTop: '1px solid rgba(255, 255, 255, 0.16)' }}>
            <div className="row between" style={{ fontSize: 11, marginBottom: 4, opacity: 0.9 }}>
              <span>Profile Sanctuary Setup</span>
              <span>{completionPct}% Complete</span>
            </div>
            <div style={{ height: 6, background: 'rgba(255, 255, 255, 0.25)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${completionPct}%`, height: '100%', background: '#A1C96D', borderRadius: 3 }} />
            </div>
          </div>
        </div>

        {/* Quick Social & Widget Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '10px 8px', fontSize: 12, fontWeight: 750, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            onClick={handleShareApp}
          >
            <IconShare width="15" height="15" />
            <span>Invite</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '10px 8px', fontSize: 12, fontWeight: 750, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.origin)
              toast.show(' App link copied to clipboard!')
            }}
          >
            <IconCopy width="15" height="15" />
            <span>Copy Link</span>
          </button>
        </div>

        {/* Feature Hub Navigation Grid */}
        <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 12, color: 'var(--text-primary)' }}>
          All Application Modules
        </div>

        <PrimaryAccount manage={()=>handleSelect('assets')}/>
        <div className="hub-grid">
          {HUB_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="card"
              style={{
                padding: '14px',
                margin: 0,
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
                border: '1px solid var(--border)'
              }}
              onClick={() => handleSelect(item.id)}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--radius-md)',
                  background: `${item.color}18`,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 18,
                  flexShrink: 0
                }}
              >
                <SymbolIcon name={item.icon}/>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text-primary)' }}>
                  {item.title}
                </div>
                <div className="dim" style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.desc}
                </div>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-outline"
          style={{ width: '100%', padding: '12px' }}
          onClick={onClose}
        >
          Close Hub
        </button>
      </div>
    </div>
  )
}
