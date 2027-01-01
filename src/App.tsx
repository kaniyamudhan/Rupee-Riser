import {InboxNotice} from './components/InboxNotice'
import {SymbolIcon} from './components/Symbol'
import {Awards} from './components/Awards'
import {android,NativeSync,PhoneSetup} from './components/Native'
import {World} from './pages/World'
import { lazy, Suspense, useState, useMemo, useEffect } from 'react'
import { Home } from './pages/Home'
const Inbox=lazy(()=>import('./pages/Inbox'))
const Calendar = lazy(() => import('./pages/Calendar').then((m) => ({ default: m.Calendar })))
const Charts = lazy(() => import('./pages/Charts').then((m) => ({ default: m.Charts })))
const Assets = lazy(() => import('./pages/Assets').then((m) => ({ default: m.Assets })))
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })))
const TransactionsPage = lazy(() => import('./pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage })))
const AIInsightsPage = lazy(() => import('./pages/AIInsightsPage').then((m) => ({ default: m.AIInsightsPage })))
const Budgets = lazy(() => import('./pages/Budgets').then((m) => ({ default: m.Budgets })))
const GoalsPage = lazy(() => import('./pages/GoalsPage').then((m) => ({ default: m.GoalsPage })))
const HabitsPage = lazy(() => import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage })))
const RecurringBillsPage = lazy(() => import('./pages/RecurringBillsPage').then((m) => ({ default: m.RecurringBillsPage })))
const DiaryPage = lazy(() => import('./pages/DiaryPage').then((m) => ({ default: m.DiaryPage })))
const VaultPage = lazy(() => import('./pages/VaultPage').then((m) => ({ default: m.VaultPage })))
const BadgesPage = lazy(() => import('./pages/BadgesPage').then((m) => ({ default: m.BadgesPage })))
import { AddTransactionSheet } from './pages/AddTransactionSheet'
import { VoiceAssistantModal } from './components/VoiceAssistantModal'
import { ProfileModal } from './components/ProfileModal'
import { PinLockModal } from './components/PinLockModal'
import { OnboardingModal } from './components/OnboardingModal'
import { NavigationDrawer } from './components/NavigationDrawer'
import { IconHome, IconBarChart, IconTarget, IconPlus, IconMoney } from './components/VectorIcons'
import { useAppSettings } from './theme'
import { usePointTransactions } from './data/useLive'
import { currentMonthKey, monthLabel, shiftMonth } from './lib/date'
import type { Txn, TxType } from './types'

export type AppPage =
  | 'inbox'
  | 'home'
  | 'transactions'
  | 'ai-insights'
  | 'habits'
  | 'goals'
  | 'charts'
  | 'budgets'
  | 'calendar'
  | 'assets'
  | 'bills'
  | 'diary'
  | 'vault'
  | 'badges'
  | 'settings'

interface NavItemDef {
  id: AppPage
  label: string
  icon: string
  mobileNav?: boolean
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'inbox',label:'Smart Inbox',icon:'Inbox' },
  { id: 'home', label: 'Home', icon: 'House', mobileNav: true },
  { id: 'transactions', label: 'Money', icon: 'Wallet', mobileNav: true },
  { id: 'ai-insights', label: 'Money insights', icon: 'Sparkles' },
  { id: 'habits', label: 'Habits', icon: 'Zap', mobileNav: true },
  { id: 'goals', label: 'Goals', icon: 'Target', mobileNav: true },
  { id: 'charts', label: 'Charts', icon: 'ChartColumn' },
  { id: 'budgets', label: 'Budgets', icon: 'ChartPie' },
  { id: 'calendar', label: 'Calendar', icon: 'CalendarDays' },
  { id: 'assets', label: 'Net Worth', icon: 'BriefcaseBusiness' },
  { id: 'bills', label: 'Bills', icon: 'AlarmClock' },
  { id: 'diary', label: 'Daily Diary', icon: 'BookOpen' },
  { id: 'vault', label: 'Vault', icon: 'ShieldCheck' },
  { id: 'badges', label: 'Rewards', icon: 'Trophy' },
  { id: 'settings', label: 'More', icon: 'Settings', mobileNav: true }
]

const TITLES: Record<AppPage, string> = {
  inbox:'Smart Inbox',
  home: 'Rupee Raiser',
  transactions: 'All Transactions',
  'ai-insights': 'Money insights',
  habits: 'Daily Habits & Streaks',
  goals: 'Savings Goals',
  charts: 'Financial Analytics',
  budgets: 'Monthly Budgets',
  calendar: 'Calendar Activity',
  assets: 'Accounts & Net Worth',
  bills: 'Recurring Bills',
  diary: 'Daily Diary Notes',
  vault: 'Document Vault',
  badges: 'Badges & Rewards',
  settings: 'Settings & Data'
}

export default function App() {
  const { settings, ready } = useAppSettings()
  const ptxs = usePointTransactions()

  const [dashboard,showDashboard]=useState(false)
  const [page, navigate] = useState<AppPage>('home')
  const [setupDone,finishSetup]=useState(()=>!android||!!localStorage.getItem('phone-setup-v1'))
  function setPage(next:AppPage,detail=false){
    if(page===next&&dashboard===detail)return
    history.pushState({page:next,dashboard:detail},'')
    navigate(next);showDashboard(detail)
  }
  useEffect(()=>{
    history.replaceState({page:"home",dashboard:false},"")
    const pop=(event:PopStateEvent)=>{
      navigate(event.state?.page||'home')
      showDashboard(!!event.state?.dashboard)
    }
    window.addEventListener('popstate',pop)
    return ()=>window.removeEventListener('popstate',pop)
  },[])
  useEffect(()=>{
    function back(e:Event){
      const overlays=document.querySelectorAll<HTMLElement>('.sheet-backdrop,.drawer-backdrop,.tour')
      if(overlays.length){e.preventDefault();overlays[overlays.length-1].click()}
      else if(page!=='home'||dashboard){e.preventDefault();history.back()}
    }
    window.addEventListener('app-back',back)
    return ()=>window.removeEventListener('app-back',back)
  },[page,dashboard])
  const [month, setMonth] = useState(currentMonthKey())
  const [addOpen, setAddOpen] = useState(false)
  const [addDefaultType, setAddDefaultType] = useState<TxType>('expense')
  const [prefilledDate, setPrefilledDate] = useState<string | undefined>(undefined)
  const [editTxn, setEditTxn] = useState<Txn | null>(null)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [fabMenuOpen, setFabMenuOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Security Lock & First-Launch States
  const [unlockedSession, setUnlockedSession] = useState(false)
  const [onboardingDismissed, setOnboardingDismissed] = useState(false)

  const isLocked = Boolean(
    ready &&
    settings.isPinEnabled &&
    !unlockedSession
  )

  const showOnboarding = Boolean(
    ready &&
    !settings.hasCompletedOnboarding &&
    (!settings.userName || settings.userName === 'Raiser') &&
    !onboardingDismissed
  )

  const totalPoints = useMemo(
    () => ptxs.reduce((s, p) => (p.type === 'credit' ? s + p.points : s - p.points), 0),
    [ptxs]
  )

  // Contextual month navigator ONLY on date-specific financial/calendar screens
  const showMonthNav = page === 'charts' || page === 'transactions' || page === 'budgets'

  function openEdit(txn: Txn) {
    setEditTxn(txn)
    setPrefilledDate(undefined)
    setAddOpen(true)
  }

  function closeSheet() {
    setAddOpen(false)
    setEditTxn(null)
    setPrefilledDate(undefined)
  }

  function handleQuickAdd(type: TxType = 'expense', dateOverride?: string) {
    setEditTxn(null)
    setAddDefaultType(type)
    setPrefilledDate(dateOverride)
    setAddOpen(true)
    setFabMenuOpen(false)
  }

  useEffect(()=>{
    if(!ready||isLocked)return
    const launch=()=>{
      const hash=location.hash
      if(!['#calendar','#add-expense','#voice','#streaks'].includes(hash))return
      history.replaceState(history.state,'',location.pathname+location.search)
      switch(hash){
        case '#calendar':setPage('calendar');break
        case '#add-expense':handleQuickAdd();break
        case '#voice':setVoiceOpen(true);break
        case '#streaks':setPage('habits');break
        default:return
      }

    }
    launch()
    window.addEventListener('hashchange',launch)
    return ()=>window.removeEventListener('hashchange',launch)
  },[ready,isLocked])

  // Phase 11: Auto-lock timer when app is backgrounded
  useEffect(() => {
    if (!settings.isPinEnabled) return

    function handleVisibility() {
      if (document.hidden) {
        if (!settings.autoLockTimeMins) setUnlockedSession(false)
        sessionStorage.setItem('rr_bg_timestamp', String(Date.now()))
      } else {
        const bgTime = Number(sessionStorage.getItem('rr_bg_timestamp') || 0)
        const autoLockMs = (settings.autoLockTimeMins ?? 0) * 60 * 1000
        if (bgTime && Date.now() - bgTime > autoLockMs) {
          setUnlockedSession(false)
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [settings.isPinEnabled, settings.autoLockTimeMins])

  if (!ready) {
    return (
      <div className="app-container" style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <img
            src="/logo.png"
            alt="Rupee Raiser"
            style={{ width: 64, height: 64, borderRadius: 'var(--radius-lg)', marginBottom: 12 }}
          />
          <div style={{ fontWeight: 800, fontSize: 18 }}>Rupee Raiser</div>
          <div className="dim" style={{ fontSize: 13, marginTop: 4 }}>Loading your financial sanctuary…</div>
        </div>
      </div>
    )
  }

  if (isLocked) {
    return (
      <div className={`app-container ${settings.reducedMotion ? 'reduced-motion' : ''}`}>
        <PinLockModal settings={settings} onUnlock={() => setUnlockedSession(true)} />
      </div>
    )
  }

  return (
    <div className={`app-container ${settings.reducedMotion ? 'reduced-motion' : ''}`}>

      {/* First-Launch Profile Onboarding (Phase 8) */}
      {showOnboarding && (
        <OnboardingModal
          currentSettings={settings}
          onComplete={() => setOnboardingDismissed(true)}
        />
      )}

      {/* =========================================================
          DESKTOP SIDEBAR NAVIGATION (Visible on >= 860px)
          ========================================================= */}
      <aside className="desktop-sidebar">
        <div className="sidebar-brand" onClick={() => {showDashboard(false);setPage('home')}} style={{ cursor: 'pointer' }}>
          <img src="/logo.png" alt="Rupee Raiser" className="brand-logo-img" />
          <div>
            <div className="brand-name">Rupee Raiser</div>
            <div className="brand-tagline">Finance & Habit Companion</div>
          </div>
        </div>

        <nav className="sidebar-nav-list" style={{ overflowY: 'auto' }}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`sidebar-nav-item ${page === item.id ? 'active' : ''}`}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-ico"><SymbolIcon name={item.icon}/></span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="points-pill" onClick={() => setPage('badges')} style={{ cursor: 'pointer' }}>
            <span><SymbolIcon name="Coins"/></span>
            <span>{totalPoints} RR Points</span>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px' }}
            onClick={() => handleQuickAdd('expense')}
          >
            + Add Transaction
          </button>
        </div>
      </aside>

      {/* =========================================================
          MAIN CONTENT AREA (Desktop + Mobile)
          ========================================================= */}
      <div className="desktop-main-wrapper">
        {/* Desktop Sticky Header */}
        <header className="desktop-header">
          <div className="row" style={{ gap: 16 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{TITLES[page]}</h1>
            {showMonthNav && (
              <div className="month-nav">
                <button aria-label="Previous month" onClick={() => setMonth((m) => shiftMonth(m, -1))}>
                  ‹
                </button>
                <span className="label">{monthLabel(month, settings.locale)}</span>
                <button aria-label="Next month" onClick={() => setMonth((m) => shiftMonth(m, 1))}>
                  ›
                </button>
              </div>
            )}
          </div>

          <div className="row" style={{ gap: 12 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setVoiceOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <span><SymbolIcon name="Mic"/></span>
              <span>Hey Rupee Raiser</span>
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={() => handleQuickAdd('expense')}
            >
              + Record
            </button>

            <button
              className="btn-icon"
              style={{ width: 38, height: 38 }}
              onClick={() => setProfileOpen(true)}
              aria-label="Profile and Hub"
            >
              <SymbolIcon name="UserRound"/>
            </button>
          </div>
        </header>

        {/* Mobile Sticky Topbar */}
        {/* Mobile Top App Bar (Only for non-home pages; Home has integrated top bar) */}
        {page !== 'home' && (
          <header className="mobile-topbar mobile-only">
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="btn-icon"
              aria-label="Back"
              onClick={() => history.back()}
              style={{ width: 36, height: 36, padding: 0, color: 'var(--text-primary)' }}
            >
              <SymbolIcon name="ArrowLeft"/>
            </button>

            <div className="brand-badge" onClick={() => {showDashboard(false);setPage('home')}} style={{ cursor: 'pointer' }}>
              <img src="/logo.png" alt="Rupee Raiser" className="brand-logo-img" style={{ width: 30, height: 30 }} />
              <span className="brand-name" style={{ fontSize: 16 }}>
                {TITLES[page]}
              </span>
            </div>
          </div>

          <div className="row" style={{ gap: 6, alignItems: 'center' }}>
            {/* Money insights Page Shortcut */}
            <button
              type="button"
              className="btn-icon"
              style={{ width: 34, height: 34, fontSize: 16 }}
              onClick={() => setPage('ai-insights')}
              aria-label="Money insights"
              title="Money insights"
            >
              <SymbolIcon name="Sparkles"/>
            </button>

            {/* Voice Shortcut Button */}
            <button
              type="button"
              className="btn-icon"
              style={{ width: 34, height: 34, fontSize: 16 }}
              onClick={() => setVoiceOpen(true)}
              aria-label="Voice Assistant"
              title="Voice Assistant"
            >
              <SymbolIcon name="Mic"/>
            </button>

            {/* User Profile / Hub Shortcut Button */}
            <button
              type="button"
              className="btn-icon"
              style={{ width: 34, height: 34, fontSize: 16 }}
              onClick={() => setProfileOpen(true)}
              aria-label="Profile and Menu Hub"
              title="Profile & Hub"
            >
              <SymbolIcon name="UserRound"/>
            </button>
          </div>
        </header>
        )}

        {/* Slide-out Navigation Drawer */}
        <NavigationDrawer
          isOpen={drawerOpen}
          currentPage={page}
          onClose={() => setDrawerOpen(false)}
          onNavigate={(p) => setPage(p)}
          onLockApp={() => setUnlockedSession(false)}
        />

        {/* Page Content Body */}
        <Awards/>
        {!showOnboarding&&<InboxNotice active={page==='inbox'} open={()=>setPage('inbox')}/>}
        {android&&!showOnboarding&&<PhoneSetup done={()=>finishSetup(true)}/>}
        {android&&<NativeSync route={action=>{
          if(action==='expense'||action==='income')handleQuickAdd(action)
          if(action==='settings')setPage('settings')
          if(action==='streak')setPage('habits')
          if(action==='voice')setVoiceOpen(true)
          if(action==='dashboard'){setPage('home',true)}
          if(action==='bills'||action==='budgets'||action==='inbox'||action==='transactions'||action==='diary'||action==='habits'||action==='goals')setPage(action)
        }}/>}
        <main className="desktop-content">
          <Suspense fallback={
            <div role="status" aria-live="polite" className="card" style={{ margin: 16 }}>
              Opening {TITLES[page]}…
            </div>
          }>
          {page==='inbox'?<Inbox/>:page==='home'&&!dashboard?<World go={setPage} menu={()=>setDrawerOpen(true)} tour={!showOnboarding&&setupDone} dashboard={()=>setPage('home',true)} add={()=>handleQuickAdd()} voice={()=>setVoiceOpen(true)} profile={()=>setProfileOpen(true)}/> : page === 'home' ? (
            <>
            <button className="btn" onClick={()=>history.back()}>← Back</button>
            <Home
              month={month}
              currency={settings.currency}
              locale={settings.locale}
              userName={settings.userName}
              onNavigate={(p) => setPage(p)}
              onOpenProfile={() => setProfileOpen(true)}
              onOpenDrawer={() => setDrawerOpen(true)}
            />
            </>
          ) : page === 'transactions' ? (
            <TransactionsPage
              month={month}
              currency={settings.currency}
              locale={settings.locale}
              onEdit={openEdit}
              onMonthChange={setMonth}
            />
          ) : page === 'ai-insights' ? (
            <AIInsightsPage
              currency={settings.currency}
              locale={settings.locale}
              onNavigate={(p) => setPage(p)}
              onAddTransaction={() => handleQuickAdd('expense')}
            />
          ) : page === 'habits' ? (
            <HabitsPage expense={()=>handleQuickAdd()} diary={()=>setPage('diary')}/>
          ) : page === 'goals' ? (
            <GoalsPage currency={settings.currency} locale={settings.locale} />
          ) : page === 'charts' ? (
            <Charts onEdit={openEdit} month={month} currency={settings.currency} locale={settings.locale} />
          ) : page === 'budgets' ? (
            <Budgets month={month} currency={settings.currency} locale={settings.locale} />
          ) : page === 'calendar' ? (
            <Calendar onMonth={setMonth}
              month={month}
              currency={settings.currency}
              locale={settings.locale}
              onEdit={openEdit}
              onAddForDate={(d) => handleQuickAdd('expense', d)}
            />
          ) : page === 'assets' ? (
            <Assets currency={settings.currency} locale={settings.locale} />
          ) : page === 'bills' ? (
            <RecurringBillsPage currency={settings.currency} locale={settings.locale} />
          ) : page === 'diary' ? (
            <DiaryPage />
          ) : page === 'vault' ? (
            <VaultPage />
          ) : page === 'badges' ? (
            <BadgesPage />
          ) : (
            <Settings go={setPage} onPinConfigured={() => setUnlockedSession(true)} />
          )}
          </Suspense>
        </main>
      </div>

      {/* =========================================================
          MOBILE BOTTOM NAVIGATION (Visible on < 860px)
          ========================================================= */}
      {/* =========================================================
          MOBILE BOTTOM NAVIGATION (Matching Image 1 & Design System)
          ========================================================= */}
      <nav
        className="bottom-nav mobile-only"
        style={{
          background: 'var(--bg-card)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderTop: '1px solid var(--border-subtle)',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.15)'
        }}
      >
        <div className="nav-inner">
          <button
            type="button"
            className={`nav-item ${page === 'home' ? 'active' : ''}`}
            aria-current={page === 'home' ? 'page' : undefined}
            onClick={() => {showDashboard(false);setPage('home')}}
            style={{ color: page === 'home' ? 'var(--gold)' : 'var(--text-secondary)' }}
          >
            <span className="nav-icon"><IconHome width="20" height="20" /></span>
            <span style={{ fontWeight: page === 'home' ? 800 : 600 }}>Home</span>
            {page === 'home' && (
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--gold)', marginTop: 2 }} />
            )}
          </button>

          <button
            type="button"
            className={`nav-item ${page === 'transactions' ? 'active' : ''}`}
            aria-current={page === 'transactions' ? 'page' : undefined}
            onClick={() => setPage('transactions')}
            style={{ color: page === 'transactions' ? 'var(--gold)' : 'var(--text-secondary)' }}
          >
            <span className="nav-icon"><IconMoney width="20" height="20" /></span>
            <span style={{ fontWeight: page === 'transactions' ? 800 : 600 }}>Money</span>
            {page === 'transactions' && (
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--gold)', marginTop: 2 }} />
            )}
          </button>

          {/* Central Plus Floating Action Button (Glowing Gold Circle from Image 1) */}
          <button
            type="button"
            className="fab-center"
            aria-label="Quick Action Menu"
            onClick={() => setFabMenuOpen((o) => !o)}
            style={{
              background: 'linear-gradient(135deg, #FFC83D 0%, #FFAA24 100%)',
              color: '#0B0D20',
              boxShadow: '0 4px 20px rgba(255, 200, 61, 0.45)',
              border: '3px solid var(--bg-card)'
            }}
          >
            <IconPlus width="26" height="26" strokeWidth="3" />
          </button>

          <button
            type="button"
            className={`nav-item ${page === 'charts' ? 'active' : ''}`}
            aria-current={page === 'charts' ? 'page' : undefined}
            onClick={() => setPage('charts')}
            style={{ color: page === 'charts' ? 'var(--gold)' : 'var(--text-secondary)' }}
          >
            <span className="nav-icon"><IconBarChart width="20" height="20" /></span>
            <span style={{ fontWeight: page === 'charts' ? 800 : 600 }}>Reports</span>
            {page === 'charts' && (
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--gold)', marginTop: 2 }} />
            )}
          </button>

          <button
            type="button"
            className={`nav-item ${page === 'goals' ? 'active' : ''}`}
            aria-current={page === 'goals' ? 'page' : undefined}
            onClick={() => setPage('goals')}
            style={{ color: page === 'goals' ? 'var(--gold)' : 'var(--text-secondary)' }}
          >
            <span className="nav-icon"><IconTarget width="20" height="20" /></span>
            <span style={{ fontWeight: page === 'goals' ? 800 : 600 }}>Goals</span>
            {page === 'goals' && (
              <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--gold)', marginTop: 2 }} />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Floating Action Radial/Sheet Menu */}
      {fabMenuOpen && (
        <div className="sheet-backdrop mobile-only" onClick={() => setFabMenuOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />

            {/* Modal Header with Top-Left Close Button */}
            <div className="sheet-header">
              <button
                type="button"
                className="sheet-close-btn"
                onClick={() => setFabMenuOpen(false)}
                aria-label="Close"
              >
                <SymbolIcon name="X"/>
              </button>
              <h2 className="sheet-title">Quick Actions</h2>
              <div className="sheet-header-spacer" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleQuickAdd('expense')}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="Wallet"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Add Expense</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleQuickAdd('income')}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="Banknote"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Add Income</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setFabMenuOpen(false)
                  setVoiceOpen(true)
                }}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="Mic"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Voice Entry</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setFabMenuOpen(false)
                  setPage('calendar')
                }}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="CalendarDays"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Calendar Activity</span>
              </button>


              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setFabMenuOpen(false)
                  setPage('diary')
                }}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="BookOpen"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Daily Diary</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setFabMenuOpen(false)
                  setPage('vault')
                }}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="ShieldCheck"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Document Vault</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setFabMenuOpen(false)
                  setPage('settings')
                }}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="Settings"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Settings & Data</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setFabMenuOpen(false)
                  setProfileOpen(true)
                }}
                style={{ padding: '16px 12px', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 24 }}><SymbolIcon name="UserRound"/></span>
                <span style={{ fontWeight: 750, fontSize: 13 }}>Profile & Hub</span>
              </button>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%' }}
              onClick={() => setFabMenuOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Global Modals */}
      {addOpen && (
        <AddTransactionSheet onVoice={()=>{closeSheet();setVoiceOpen(true)}}
          onClose={closeSheet}
          editTxn={editTxn}
          defaultType={addDefaultType}
          initialDate={prefilledDate}
        />
      )}

      {voiceOpen && (
        <VoiceAssistantModal
          currency={settings.currency}
          locale={settings.locale}
          onClose={() => setVoiceOpen(false)}
        />
      )}

      {profileOpen && (
        <ProfileModal
          onClose={() => setProfileOpen(false)}
          onNavigate={(p) => setPage(p)}
        />
      )}
    </div>
  )
}
