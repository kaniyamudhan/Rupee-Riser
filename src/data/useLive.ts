import {useEffect,useState} from 'react'
import {history} from './activity'
import {todayISO} from '../lib/date'
import {summarize} from '../lib/engagement'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type {
  Account,
  Category,
  Txn,
  Goal,
  GoalContribution,
  Habit,
  HabitLog,
  DailyStreakState,
  RewardClaim,
  PointTransaction,
  Badge,
  HealthLog,
  HealthScreening,
  VaultDoc,
  RecurringBill,
  DailyDiaryNote
} from '../types'
import { accountBalances } from '../lib/calc'

export function useAccounts(): Account[] {
  return useLiveQuery(() => db.accounts.toArray(), [], []) ?? []
}

export function useCategories(): Category[] {
  return useLiveQuery(() => db.categories.toArray(), [], []) ?? []
}

export function useTransactions(): Txn[] {
  return useLiveQuery(() => db.transactions.toArray(), [], []) ?? []
}

export function useBalances(accounts: Account[], txns: Txn[]): Map<string, number> {
  return accountBalances(accounts, txns)
}

export function usePhoto(photoId?: string): Blob | undefined {
  const result = useLiveQuery<Blob | undefined>(
    () => (photoId ? db.photos.get(photoId).then((p) => p?.blob) : Promise.resolve(undefined)),
    [photoId]
  )
  return result as Blob | undefined
}

export function useGoals(): Goal[] {
  return useLiveQuery(() => db.goals.toArray(), [], []) ?? []
}

export function useGoalContributions(goalId?: string): GoalContribution[] {
  return (
    useLiveQuery(
      () =>
        goalId
          ? db.goalContributions.where('goalId').equals(goalId).reverse().sortBy('date')
          : db.goalContributions.reverse().sortBy('date'),
      [goalId],
      []
    ) ?? []
  )
}

export function useHabits(): Habit[] {
  return (
    useLiveQuery(() => db.habits.filter((h) => !h.isArchived).toArray(), [], []) ?? []
  )
}

export function useHabitLogs(date?: string): HabitLog[] {
  return (
    useLiveQuery(
      () => (date ? db.habitLogs.where('date').equals(date).toArray() : db.habitLogs.toArray()),
      [date],
      []
    ) ?? []
  )
}

export function useStreakState(): DailyStreakState | undefined {
  const [day,setDay]=useState(todayISO)
  useEffect(()=>{
    const tick=()=>setDay(todayISO())
    const timer=setInterval(tick,60000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  return useLiveQuery(async()=>{
    const [legacy,events]=await Promise.all([db.streaks.get('main'),history()])
    const s=summarize(events,day)
    return {id:'main',updatedAt:0,milestonesUnlocked:[],...legacy,currentStreak:s.current,
      lastActivityDate:s.last,bestStreak:Math.max(s.longest,legacy?.bestStreak||0),totalDaysCompleted:s.total,activityDates:s.dates}
  },[day])
}

export function useRewardClaims(): RewardClaim[] {
  return useLiveQuery(() => db.rewardClaims.reverse().sortBy('claimedAt'), [], []) ?? []
}

export function usePointTransactions(): PointTransaction[] {
  return (
    useLiveQuery(() => db.pointTransactions.reverse().sortBy('createdAt'), [], []) ?? []
  )
}

export function useBadges(): Badge[] {
  return useLiveQuery(() => db.badges.toArray(), [], []) ?? []
}

export function useHealthLogs(): HealthLog[] {
  return useLiveQuery(() => db.healthLogs.reverse().sortBy('date'), [], []) ?? []
}

export function useHealthScreenings(): HealthScreening[] {
  return useLiveQuery(() => db.healthScreenings.reverse().sortBy('date'), [], []) ?? []
}

export function useVaultDocs(): VaultDoc[] {
  return useLiveQuery(() => db.vaultDocs.reverse().sortBy('createdAt'), [], []) ?? []
}

export function useRecurringBills(): RecurringBill[] {
  return useLiveQuery(() => db.recurringBills.toArray(), [], []) ?? []
}

export function useDiaryNotes(date?: string): DailyDiaryNote[] {
  return (
    useLiveQuery(
      () =>
        date
          ? db.diaryNotes.where('date').equals(date).reverse().sortBy('createdAt')
          : db.diaryNotes.reverse().sortBy('date'),
      [date],
      []
    ) ?? []
  )
}
