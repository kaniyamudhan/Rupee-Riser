import {useEffect} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {db} from '../db'
import {useBadges,useGoals,useHabits,useStreakState} from '../data/useLive'
import {useAppSettings} from '../theme'
import {useToast} from './toast'

export function Awards(){
  const badges=useBadges(),goals=useGoals(),habits=useHabits(),streak=useStreakState()
  const hasTransactions=useLiveQuery(()=>db.transactions.count())
  const hasDocs=useLiveQuery(()=>db.vaultDocs.count())
  const {settings}=useAppSettings()
  const toast=useToast()
  useEffect(()=>{
    if(settings.noXP)return
    const longest=Math.max(streak?.bestStreak||0,...habits.map(h=>h.bestStreak))
    const earned:Record<string,boolean>={
      first_transaction:!!hasTransactions,vault_keeper:!!hasDocs,
      streak_3:longest>=3,streak_7:longest>=7,streak_30:longest>=30,
      goal_getter:goals.some(g=>g.targetAmount>0&&g.savedAmount>=g.targetAmount)
    }
    const newly=badges.filter(b=>!b.unlocked&&earned[b.id])
    if(!newly.length)return
    void db.transaction('rw',db.badges,async()=>{
      const titles=[]
      for(const badge of newly){
        const stored=await db.badges.get(badge.id)
        if(stored&&!stored.unlocked){
          await db.badges.update(badge.id,{unlocked:true,unlockedAt:Date.now()})
          if(badge.id!=='first_transaction')titles.push(badge.title)
        }
      }
      return titles
    }).then(titles=>{if(titles.length&&!settings.noCelebrations)toast.show('Achievement · '+titles.join(' · '))})
  },[badges,goals,habits,streak,hasTransactions,hasDocs,settings.noXP,settings.noCelebrations])
  return null
}
