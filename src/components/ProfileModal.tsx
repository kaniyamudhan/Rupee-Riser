import {Sheet} from './Sheet'
import {PrimaryAccount} from './PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import { useState } from 'react'
import { useAppSettings } from '../theme'
import { usePointTransactions, useStreakState, useTransactions, useGoals, useBadges } from '../data/useLive'
import { useToast } from './toast'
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


  const HUB_ITEMS: Array<{ id: AppPage; title: string; desc: string; icon: string; color: string }> = [
    { id: 'calendar', title: 'Calendar', desc: 'Day-by-day activity', icon: 'CalendarDays', color: '#397655' },
    { id: 'charts', title: 'Analytics', desc: 'Spending & net worth', icon: 'ChartColumn', color: '#37877A' },
    { id: 'budgets', title: 'Budgets', desc: 'Category monthly limits', icon: 'ChartPie', color: '#EF4444' },
    { id: 'assets', title: 'Accounts', desc: 'Bank, UPI & cash accounts', icon: 'BriefcaseBusiness', color: '#10B981' },
    { id: 'diary', title: 'Daily Diary', desc: 'Nightly journal quest & notes', icon: 'BookOpen', color: '#F59E0B' },
    { id: 'vault', title: 'Vault', desc: 'Secure PDF & documents', icon: 'ShieldCheck', color: '#235442' },
    { id: 'badges', title: 'Rewards', desc: 'Badges & points ledger', icon: 'Trophy', color: '#EAB308' },
    { id: 'settings', title: 'Settings', desc: 'Backup, PIN & preferences', icon: 'Settings', color: '#6B7280' }
  ]

  return <Sheet title="Profile & Hub" onClose={onClose}>
    <div className="profile-hub">
      <div className="identity">
        {settings.avatarUrl?.startsWith('data:image/')?<img src={settings.avatarUrl} alt=""/>:<SymbolIcon name={settings.avatarUrl||'UserRound'} size={32}/>}
        <strong>{settings.userName||'Raiser'}</strong>
        <button className="btn" onClick={()=>{setName(settings.userName||'');setPhone(settings.phoneNumber||'');setEmail(settings.email||'');setIsEditing(!isEditing)}}>{isEditing?'Cancel':'Edit'}</button>
      </div>
      {isEditing?<form onSubmit={e=>{e.preventDefault();void handleSaveProfile()}}>
        <label>Name<input className="input" value={name} onChange={e=>setName(e.target.value)} required/></label>
        <label>Email<input type="email" className="input" value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <label>Phone<input type="tel" className="input" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
        <button className="btn btn-primary">Save profile</button>
      </form>:<>
        <div className="profile-stats"><span>{txns.length} records</span><span>{activeGoalsCount} goals</span>
          {!settings.noXP&&<span>{totalPoints} pts</span>}
        </div>
        <details><summary>Account preferences</summary><PrimaryAccount manage={()=>handleSelect('assets')}/></details>
        <div className="hub-grid">
          {HUB_ITEMS.map(item=><button key={item.id} onClick={()=>handleSelect(item.id)}>
            <SymbolIcon name={item.icon} size={20}/>{item.title}
          </button>)}
        </div>
        <small>{streak?.currentStreak||0} day streak · {unlockedBadgesCount} {unlockedBadgesCount===1?'reward':'rewards'} unlocked</small>
      </>}
    </div>
  </Sheet>
}
