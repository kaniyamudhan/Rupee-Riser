export type TxType = 'expense' | 'income' | 'transfer'

export type AccountType =
  | 'cash'
  | 'bank'
  | 'card'
  | 'savings'
  | 'investment'
  | 'loan'
  | 'insurance'
  | 'realestate'
  | 'other'

export type CategoryKind = 'expense' | 'income'

export interface Account {
  last4?:string
  instrument?:"Wallet"|"Debit card"|"Credit card"
  icon?: AccountType
  id: string
  name: string
  type: AccountType
  openingBalance: number
  currency: string
  color: string
  archived?: boolean
  createdAt: number
}

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  icon: string
  color: string
  monthlyBudget?: number
  order?: number
}

export interface Txn {
  favourite?:boolean
  archived?:boolean
  updatedAt?: number
  merchant?: string
  paymentMethod?: string
  time?: string
  id: string
  type: TxType
  amount: number
  accountId: string
  toAccountId?: string
  categoryId?: string
  date: string
  note?: string
  tags?: string[]
  photoId?: string
  createdAt: number
}

export interface Photo {
  id: string
  txnId: string
  blob: Blob
  createdAt: number
}

export interface Setting {
  key: string
  value: unknown
}

export type ThemeMode = 'light' | 'dark' | 'system'

export interface AppSettings {
  personality?:string
  pipLanguage?:string
  primaryAccountId?:string
  currency: string
  theme: ThemeMode
  locale: string
  userName?: string
  firstName?: string
  phoneNumber?: string
  email?: string
  avatarUrl?: string
  hasCompletedOnboarding?: boolean
  reducedMotion?: boolean
  soundEffects?: boolean
  widgetValues?:boolean
  widgetGoal?:string
  noXP?:boolean
  noCelebrations?:boolean
  autoRecord?:boolean
  deviceAuth?:boolean
  panelOrder?:string[]
  hiddenPanels?:string[]
  classic?: boolean
  recovery?: {hash:string; salt:string}
  pinCode?: string
  isPinEnabled?: boolean
  pinSalt?: string
  pinHash?: string
  autoLockTimeMins?: number
  streakReminder4PM?: boolean
  streakReminder10PM?: boolean
  streakReminders?: StreakReminderItem[]
  quietHoursEnabled?: boolean
  quietHoursStart?: string
  quietHoursEnd?: string
  dailyScreenTimeGoalMins?: number
  wakeWordEnabled?: boolean
}

export interface StreakReminderItem {
  id: string
  time: string // HH:MM e.g. "16:00"
  enabled: boolean
  label: string
  weekdays?: number[] // 0=Sun, 1=Mon, ..., 6=Sat
}

// Module C: Savings Goals
export interface Goal {
  id: string
  title: string
  targetAmount: number
  savedAmount: number
  targetDate?: string
  category: string
  color: string
  icon: string
  imageUrl?: string // User-uploaded custom artwork
  isCompleted?: boolean
  notes?: string
  createdAt: number
}

export interface GoalContribution {
  id: string
  goalId: string
  amount: number
  date: string
  note?: string
  createdAt: number
}

// Module D: Habits & Routines
export type HabitFrequency = 'daily' | 'weekdays' | 'custom'
export type HabitTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime'

export interface Habit {
  copiedFromHabitId?: string
  planMonth?: string
  monthlyTarget?: number
  weekdays?: number[]
  id: string
  name: string
  description?: string
  icon: string
  color: string
  imageUrl?: string // User-uploaded custom artwork
  frequency: HabitFrequency
  timeOfDay: HabitTimeOfDay
  targetDaysPerWeek?: number
  currentStreak: number
  bestStreak: number
  reminderTime?: string
  isArchived?: boolean
  createdAt: number
}

export interface HabitLog {
  id: string
  habitId: string
  date: string // YYYY-MM-DD
  completed: boolean
  createdAt: number
}

// Module E: Streaks, Points & Daily Rewards
export interface DailyStreakState {
  activityDates?:string[]
  id: string // 'main'
  currentStreak: number
  bestStreak: number
  lastActivityDate: string // YYYY-MM-DD
  totalDaysCompleted: number
  milestonesUnlocked: number[]
  frozenDates?: string[]
  updatedAt: number
}

export interface RewardClaim {
  id: string
  date: string // YYYY-MM-DD
  type: 'daily_gift' | 'streak_milestone' | 'badge'
  milestoneDay?: number
  points: number
  claimedAt: number
}

export interface PointTransaction {
  id: string
  points: number
  reason: string
  type: 'credit' | 'debit'
  createdAt: number
}

export interface Badge {
  id: string
  title: string
  description: string
  icon: string
  unlocked: boolean
  unlockedAt?: number
}

// Module F: Health & Wellness
export interface HealthLog {
  id: string
  date: string // YYYY-MM-DD
  waterGlasses: number // each ~250ml
  sleepHours: number
  workoutMinutes: number
  weightKg?: number
  mood?: 'super' | 'happy' | 'neutral' | 'tired' | 'stressed'
  screenTimeMinutes?: number
  notes?: string
  createdAt: number
}

export interface HealthScreening {
  id: string
  title: string
  date: string
  doctorNotes?: string
  nextDueDate?: string
  createdAt: number
}

// Module K: Document Vault
export type VaultDocCategory = 'bills' | 'identity' | 'insurance' | 'tax' | 'warranty' | 'other'

export interface VaultDoc {
  id: string
  title: string
  category: VaultDocCategory
  fileType: string // e.g. 'application/pdf', 'image/png'
  fileName: string
  fileSize: number
  fileBlob: Blob
  notes?: string
  expiryDate?: string
  createdAt: number
}

// Daily Diary Notes (Habitica-style journal quest)
export type DiaryMood = 'super' | 'happy' | 'neutral' | 'tired' | 'stressed'

export interface DailyDiaryNote {
  id: string
  date: string // YYYY-MM-DD
  title?: string
  body: string
  tags?: string
  documentId?: string
  mood?: DiaryMood
  xpAwarded?: number
  createdAt: number
  updatedAt: number
}

// Recurring Bills & Payments
export interface RecurringBill {
  id: string
  title: string
  amount: number
  categoryId: string
  accountId: string
  dueDay: number // 1-31
  frequency: 'monthly' | 'quarterly' | 'yearly' | 'weekly' | 'custom'
  anchor?:string
  intervalDays?:number
  payments?:Record<string,{accountId:string;txn?:string;amount:number;at:number}>
  autoPay?: boolean
  lastPaidMonth?: string // YYYY-MM
  createdAt: number
}
