import type {AlertItem} from './lib/alerts'
import Dexie, { type Table } from 'dexie'
import type {
  Account,
  AppSettings,
  Category,
  Photo,
  Setting,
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
} from './types'
import {
  buildDefaultAccounts,
  buildDefaultBadges,
  buildDefaultCategories
} from './data/defaults'
import { shiftDay, toISO, todayISO } from './lib/date'
import { isUntouchedStarterGoal, isUntouchedStarterHabit } from './lib/starterCleanup'

export class MoneyDB extends Dexie {
  events!:Table<AlertItem,string>
  accounts!: Table<Account, string>
  categories!: Table<Category, string>
  transactions!: Table<Txn, string>
  photos!: Table<Photo, string>
  settings!: Table<Setting, string>
  goals!: Table<Goal, string>
  goalContributions!: Table<GoalContribution, string>
  habits!: Table<Habit, string>
  habitLogs!: Table<HabitLog, string>
  streaks!: Table<DailyStreakState, string>
  rewardClaims!: Table<RewardClaim, string>
  pointTransactions!: Table<PointTransaction, string>
  badges!: Table<Badge, string>
  healthLogs!: Table<HealthLog, string>
  healthScreenings!: Table<HealthScreening, string>
  vaultDocs!: Table<VaultDoc, string>
  recurringBills!: Table<RecurringBill, string>
  diaryNotes!: Table<DailyDiaryNote, string>

  constructor() {
    super('money-manager')
    this.version(1).stores({
      accounts: 'id, type, name, archived',
      categories: 'id, kind, name, order',
      transactions: 'id, date, type, accountId, categoryId, toAccountId',
      photos: 'id, txnId',
      settings: 'key'
    })

    this.version(2).stores({
      goals: 'id, category, isCompleted, createdAt',
      goalContributions: 'id, goalId, date',
      habits: 'id, timeOfDay, frequency, isArchived',
      habitLogs: 'id, habitId, date, completed',
      streaks: 'id',
      rewardClaims: 'id, date, type',
      pointTransactions: 'id, date, createdAt',
      badges: 'id, unlocked',
      healthLogs: 'id, date',
      healthScreenings: 'id, date',
      vaultDocs: 'id, category, createdAt',
      recurringBills: 'id, dueDay, categoryId'
    })

    this.version(3).stores({
      diaryNotes: 'id, date, createdAt'
    })
    this.version(4).stores({events:'id,state,at,reference,amount',habitLogs:'id,habitId,date,completed,[habitId+date]',habits:'id,timeOfDay,frequency,isArchived,planMonth'})
  }
}

export const db = new MoneyDB()

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'INR',
  theme: 'light',
  locale: 'en-IN',
  userName: undefined,
  reducedMotion: false,
  soundEffects: true,
  dailyScreenTimeGoalMins: 120
}

export async function seedIfEmpty(): Promise<void> {
  await removeUntouchedStarterSamples()
  const [
    accounts,
    categories,
    setting,
    badgesCount,
    streakState
  ] = await Promise.all([
    db.accounts.count(),
    db.categories.count(),
    db.settings.get('app'),
    db.badges.count(),
    db.streaks.get('main')
  ])

  if (accounts === 0) await db.accounts.bulkAdd(buildDefaultAccounts())
  if (categories === 0) await db.categories.bulkAdd(buildDefaultCategories())
  if (!setting) await db.settings.put({ key: 'app', value: DEFAULT_SETTINGS })
  if (badgesCount === 0) await db.badges.bulkAdd(buildDefaultBadges())
  if (!streakState) {
    await db.streaks.put({
      id: 'main',
      currentStreak: 0,
      bestStreak: 0,
      lastActivityDate: shiftDay(todayISO(), -1),
      totalDaysCompleted: 0,
      milestonesUnlocked: [],
      updatedAt: Date.now()
    })
  } else if (
    streakState.currentStreak === 1 &&
    streakState.bestStreak === 1 &&
    streakState.totalDaysCompleted === 1
  ) {
    const activityDate = streakState.lastActivityDate
    const [transactions, habits, health, diary, contributions, vaultDocs] = await Promise.all([
      db.transactions.where('date').equals(activityDate).count(),
      db.habitLogs.where('date').equals(activityDate).filter((log) => log.completed).count(),
      db.healthLogs.where('date').equals(activityDate).count(),
      db.diaryNotes.where('date').equals(activityDate).count(),
      db.goalContributions.where('date').equals(activityDate).count(),
      db.vaultDocs.filter((doc) => toISO(new Date(doc.createdAt)) === activityDate).count()
    ])

    if (transactions + habits + health + diary + contributions + vaultDocs === 0) {
      await db.streaks.update('main', {
        currentStreak: 0,
        bestStreak: 0,
        lastActivityDate: shiftDay(todayISO(), -1),
        totalDaysCompleted: 0,
        milestonesUnlocked: [],
        updatedAt: Date.now()
      })
    }
  }
}

async function removeUntouchedStarterSamples(): Promise<void> {
  const migrationKey = 'migration:remove-untouched-starter-samples:v1'
  if (await db.settings.get(migrationKey)) return

  await db.transaction('rw', db.settings, db.goals, db.goalContributions, db.habits, db.habitLogs, async () => {
    if (await db.settings.get(migrationKey)) return

    const [goals, habits] = await Promise.all([db.goals.toArray(), db.habits.toArray()])
    for (const goal of goals) {
      if (!isUntouchedStarterGoal(goal)) continue
      const contributionCount = await db.goalContributions.where('goalId').equals(goal.id).count()
      if (contributionCount === 0) await db.goals.delete(goal.id)
    }
    for (const habit of habits) {
      if (!isUntouchedStarterHabit(habit)) continue
      const logCount = await db.habitLogs.where('habitId').equals(habit.id).count()
      if (logCount === 0) await db.habits.delete(habit.id)
    }

    await db.settings.put({ key: migrationKey, value: true })
  })
}

export async function getSettings(): Promise<AppSettings> {
  const row = await db.settings.get('app')
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<AppSettings>) ?? {}) }
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  return db.transaction('rw',db.settings,async()=>{
  const current = await getSettings()
  const next = { ...current, ...patch }
  await db.settings.put({ key: 'app', value: next })
  return next
  })
}
