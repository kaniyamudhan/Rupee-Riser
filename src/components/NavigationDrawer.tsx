import {useAttention} from './Reminders'
import {SymbolIcon} from '../components/Symbol'
import { useMemo } from 'react'
import type { AppPage } from '../App'
import { useAppSettings } from '../theme'
import { usePointTransactions, useStreakState } from '../data/useLive'
import {
  IconClose,
  IconHome,
  IconMoney,
  IconSparkles,
  IconFlame,
  IconTarget,
  IconBarChart,
  IconPieChart,
  IconCalendar,
  IconBriefcase,
  IconBell,
  IconBook,
  IconShield,
  IconTrophy,
  IconSettings
} from './VectorIcons'

interface Props {
  isOpen: boolean
  currentPage: AppPage
  onClose: () => void
  onNavigate: (page: AppPage) => void
  onLockApp?: () => void
}

interface DrawerItemDef {
  id: AppPage
  label: string
  icon: (props: any) => JSX.Element
  color: string
  badge?: string
}

const DRAWER_ITEMS: DrawerItemDef[] = [
  { id: 'home', label: 'Home Dashboard', icon: IconHome, color: '#34705C' },

  { id:'inbox',label:'Smart Inbox',icon:IconBell,color:'#43866b' },
  { id: 'transactions', label: 'Transactions & Records', icon: IconMoney, color: '#27DDA0' },
  { id: 'ai-insights' as AppPage, label: 'AI Financial Insights', icon: IconSparkles, color: '#B36931', badge: 'AI' },
  { id: 'habits', label: 'Daily Habits & Streaks', icon: IconFlame, color: '#FFAA24' },
  { id: 'goals', label: 'Savings Goals', icon: IconTarget, color: '#16D6C0' },
  { id: 'budgets', label: 'Monthly Budgets', icon: IconPieChart, color: '#FF6078' },
  { id: 'charts', label: 'Financial Analytics', icon: IconBarChart, color: '#34705C' },
  { id: 'calendar', label: 'Calendar Activity', icon: IconCalendar, color: '#FFC83D' },
  { id: 'bills', label: 'Recurring Subscriptions', icon: IconBell, color: '#FFAA24' },
  { id: 'diary', label: 'Daily Diary Notes', icon: IconBook, color: '#FFC83D' },
  { id: 'assets', label: 'Accounts & Net Worth', icon: IconBriefcase, color: '#27DDA0' },
  { id: 'vault', label: 'Document Vault', icon: IconShield, color: '#B36931' },
  { id: 'badges', label: 'Rewards & Milestones', icon: IconTrophy, color: '#FFC83D' },
  { id: 'settings', label: 'Settings & Security', icon: IconSettings, color: '#A8AEC9' }
]

export function NavigationDrawer({ isOpen, currentPage, onClose, onNavigate, onLockApp }: Props) {
  const { settings, update, resolvedTheme } = useAppSettings()
  const streak = useStreakState()
  const dots=useAttention()
  const ptxs = usePointTransactions()

  const totalPoints = useMemo(
    () => ptxs.reduce((s, p) => (p.type === 'credit' ? s + p.points : s - p.points), 0),
    [ptxs]
  )

  if (!isOpen) return null

  return (
    <div
      className="drawer-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 950,
        display: 'flex',
        animation: 'fade-in 0.2s ease'
      }}
    >
      <div
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 310,
          maxWidth: '84vw',
          height: '100%',
          background: 'var(--bg-card)',
          boxShadow: '4px 0 24px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 951,
          animation: 'slide-right 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Drawer Brand Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #175343 0%, #36765b 100%)',
            color: '#FFFFFF',
            padding: '24px 18px 18px',
            position: 'relative'
          }}
        >
          <button
            type="button"
            className="link-btn"
            onClick={onClose}
            aria-label="Close Drawer"
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              color: '#FFFFFF',
              opacity: 0.85,
              padding: 4,
              borderRadius: 6
            }}
          >
            <IconClose width={20} height={20} />
          </button>

          <div className="row" style={{ alignItems: 'center', gap: 12 }}>
            <img
              src="/logo.png"
              alt="Rupee Raiser Mascot"
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius-md)',
                border: '2px solid rgba(255, 255, 255, 0.4)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)'
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>Rupee Raiser</div>
              <div style={{ fontSize: 12, opacity: 0.88, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {settings.userName || 'Raiser'}
              </div>
            </div>
          </div>

          {/* Quick Badges in Header */}
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 750,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span><SymbolIcon name="Flame"/></span>
              <span>{streak?.currentStreak ?? 0}d Streak</span>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 750,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span><SymbolIcon name="Coins"/></span>
              <span>{totalPoints} Pts</span>
            </div>
          </div>
        </div>

        {/* Navigation Items List */}
        <nav
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '10px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 2
          }}
        >
          {DRAWER_ITEMS.map((item) => {
            const isActive = currentPage === item.id
            const Icon = item.icon

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id)
                  onClose()
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: isActive ? 'var(--bg-card-subtle)' : 'transparent',
                  color: isActive ? 'var(--primary-purple)' : 'var(--text-primary)',
                  fontWeight: isActive ? 800 : 650,
                  fontSize: 14,
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: isActive ? `${item.color}22` : 'var(--bg-input)',
                    color: item.color,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0
                  }}
                >
                  <Icon width={18} height={18} />
                </div>

                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <span>{item.label}</span> {dots[item.id]&&<span role="img" aria-label="Needs attention" style={{color:"#ed9050"}}>●</span>}
                </span>

                {item.badge && (
                  <span
                    style={{
                      background: 'linear-gradient(135deg, #36765b 0%, #175343 100%)',
                      color: '#FFFFFF',
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: 999
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Drawer Footer Actions */}
        <div
          style={{
            padding: '12px 14px',
            borderTop: '1px solid var(--divider)',
            background: 'var(--bg-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <div className="row between" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-sm btn-outline"
              style={{ fontSize: 12, padding: '6px 12px' }}
              onClick={() => update({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
            >
              {resolvedTheme === 'dark' ? ' Light Mode' : ' Dark Mode'}
            </button>

            {settings.isPinEnabled && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                style={{ fontSize: 12, padding: '6px 12px' }}
                onClick={() => {
                  onClose()
                  if (onLockApp) onLockApp()
                  else window.location.reload()
                }}
              >
                <SymbolIcon name="Lock"/> Lock App
              </button>
            )}
          </div>

          <div
            style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              textAlign: 'center',
              marginTop: 2
            }}
          >
            Rupee Raiser v2.4.0 • Offline-First PWA
          </div>
        </div>
      </div>
    </div>
  )
}
