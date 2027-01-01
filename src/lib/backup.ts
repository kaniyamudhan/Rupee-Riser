import {history} from '../data/activity'
import {summarize,type Activity,type Session} from './engagement'
import {todayISO} from './date'
import type {AlertItem} from './alerts'
import {backupFile,onAndroid,saveFile} from './fileTransfer'
import {seal,unseal} from './envelope'
import { db } from '../db'
import { formatMoney } from './money'
import { applyBudgetBackup } from './budgetRestore'
import type {
  Account,
  AppSettings,
  Category,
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
  Photo,
  RecurringBill,
  Txn,
  VaultDoc,
  DailyDiaryNote
} from '../types'

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function dataURLToBlob(dataUrl: string): Promise<Blob> {
  if(!/^data:[^,]*;base64,/i.test(dataUrl)||dataUrl.length>70000000)throw Error('Invalid local attachment')
  const comma=dataUrl.indexOf(',')
  const mime=dataUrl.slice(5,comma).split(';')[0]||'application/octet-stream'
  const bytes:Uint8Array<ArrayBuffer>[]=[]
  for(let i=comma+1;i<dataUrl.length;i+=65536){
    const raw=atob(dataUrl.slice(i,i+65536))
    const chunk=new Uint8Array(raw.length)
    for(let j=0;j<raw.length;j++)chunk[j]=raw.charCodeAt(j)
    bytes.push(chunk)
  }
  if(!bytes.length)throw Error('Missing attachment content')
  return new Blob(bytes,{type:mime})
}

export interface EncodedVaultDoc extends Omit<VaultDoc, 'fileBlob'> {
  dataUrl: string
}

export interface EncodedPhoto {
  id: string
  txnId: string
  createdAt: number
  dataUrl: string
}

export type BackupModuleId =
  | 'inbox'
  | 'transactions'
  | 'accounts'
  | 'categories'
  | 'budgets'
  | 'bills'
  | 'goals'
  | 'habits'
  | 'streaks'
  | 'rewards'
  | 'wellness'
  | 'diary'
  | 'vault'
  | 'settings'

export const BACKUP_MODULE_NAMES: Record<BackupModuleId, string> = {
  inbox:'Smart Inbox and local mappings',
  transactions: 'Transactions & Receipts',
  accounts: 'Bank & Cash Accounts',
  categories: 'Categories',
  budgets: 'Monthly Budget Limits',
  bills: 'Archived schedules',
  goals: 'Savings Goals & Contributions',
  habits: 'Habits & Habit Completion Logs',
  streaks: 'Daily Streaks & Milestones',
  rewards: 'Rewards, Badges & RR Points',
  wellness: 'Legacy health archive',
  diary: 'Daily Diary Notes',
  vault: 'Document Vault (Files & Metadata)',
  settings: 'Profile, Theme & App Preferences'
}

export const ALL_BACKUP_MODULES: BackupModuleId[] = [
  'inbox',
  'transactions',
  'accounts',
  'categories',
  'budgets',
  'bills',
  'goals',
  'habits',
  'streaks',
  'rewards',
  'wellness',
  'diary',
  'vault',
  'settings'
]

export interface FullBackupV2 {
  app: 'rupee-raiser' | 'money-manager'
  version: 2
  exportedAt: string
  metadata: {
    recordCount: number
    appName: string
    modules: BackupModuleId[]
  }
  events?:AlertItem[]
  rules?:{key:string;value:unknown}[]
  accounts?: Account[]
  categories?: Category[]
  transactions?: Txn[]
  photos?: EncodedPhoto[]
  goals?: Goal[]
  goalContributions?: GoalContribution[]
  habits?: Habit[]
  habitLogs?: HabitLog[]
  companion?: {key:string;value:unknown}[]
  streaks?: DailyStreakState[]
  rewardClaims?: RewardClaim[]
  pointTransactions?: PointTransaction[]
  badges?: Badge[]
  healthLogs?: HealthLog[]
  healthScreenings?: HealthScreening[]
  diaryNotes?: DailyDiaryNote[]
  vaultDocs?: EncodedVaultDoc[]
  recurringBills?: RecurringBill[]
  extras?: {key:string;value:unknown}[]
  settings?: AppSettings
}

function preferences(value?:AppSettings) {
  if(!value)return undefined
  const {autoRecord,deviceAuth,widgetValues,pinCode,pinSalt,pinHash,recovery,isPinEnabled,autoLockTimeMins,...prefs}=value
  return prefs
}
export async function buildSelectiveBackup(
  selectedModules: BackupModuleId[] = ALL_BACKUP_MODULES
): Promise<FullBackupV2> {
  const isMod = (m: BackupModuleId) => selectedModules.includes(m)

  const [
    accounts,
    categories,
    transactions,
    photos,
    goals,
    goalContributions,
    habits,
    habitLogs,
    streaks,
    rewardClaims,
    pointTransactions,
    badges,
    healthLogs,
    healthScreenings,
    diaryNotes,
    vaultDocs,
    recurringBills,
    settingRow,events,rules,companion,extras
  ] = await db.transaction('r',db.tables,()=>Promise.all([
    isMod('accounts') ? db.accounts.toArray() : Promise.resolve([]),
    isMod('categories') || isMod('budgets') ? db.categories.toArray() : Promise.resolve([]),
    isMod('transactions') ? db.transactions.toArray() : Promise.resolve([]),
    isMod('transactions') ? db.photos.toArray() : Promise.resolve([]),
    isMod('goals') ? db.goals.toArray() : Promise.resolve([]),
    isMod('goals') ? db.goalContributions.toArray() : Promise.resolve([]),
    isMod('habits') ? db.habits.toArray() : Promise.resolve([]),
    isMod('habits') ? db.habitLogs.toArray() : Promise.resolve([]),
    isMod('streaks') ? db.streaks.toArray() : Promise.resolve([]),
    isMod('rewards') ? db.rewardClaims.toArray() : Promise.resolve([]),
    isMod('rewards') ? db.pointTransactions.toArray() : Promise.resolve([]),
    isMod('rewards') ? db.badges.toArray() : Promise.resolve([]),
    isMod('wellness') ? db.healthLogs.toArray() : Promise.resolve([]),
    isMod('wellness') ? db.healthScreenings.toArray() : Promise.resolve([]),
    isMod('diary') ? db.diaryNotes.toArray() : Promise.resolve([]),
    isMod('vault') ? db.vaultDocs.toArray() : Promise.resolve([]),
    isMod('bills') ? db.recurringBills.toArray() : Promise.resolve([]),
    isMod('settings') ? db.settings.get('app') : Promise.resolve(undefined),
    isMod('inbox')?db.events.toArray():undefined,
    isMod('inbox')?db.settings.where('key').startsWithAnyOf('mapping:','merchant:').toArray():undefined,
    isMod('streaks')?db.settings.where('key').startsWithAnyOf('active:','journey:').toArray():undefined,
    isMod('settings')?db.settings.where('key').anyOf('paper','matchSeconds','reminders.v1').toArray():undefined
  ]))

  // Encode binary photos
  const encodedPhotos: EncodedPhoto[] = await Promise.all(
    photos.map(async (p) => ({
      id: p.id,
      txnId: p.txnId,
      createdAt: p.createdAt,
      dataUrl: await blobToDataURL(p.blob)
    }))
  )

  // Encode binary vault documents
  const encodedVaultDocs: EncodedVaultDoc[] = await Promise.all(
    vaultDocs.map(async (doc) => ({
      id: doc.id,
      title: doc.title,
      category: doc.category,
      fileType: doc.fileType,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      notes: doc.notes,
      expiryDate: doc.expiryDate,
      createdAt: doc.createdAt,
      dataUrl: await blobToDataURL(doc.fileBlob)
    }))
  )

  const totalRecords=(companion?.length||0)+ (events?.length||0)+(rules?.length||0)+
    (isMod('accounts') ? accounts.length : 0) +
    (isMod('categories') || isMod('budgets') ? categories.length : 0) +
    (isMod('transactions') ? transactions.length + photos.length : 0) +
    (isMod('goals') ? goals.length + goalContributions.length : 0) +
    (isMod('habits') ? habits.length + habitLogs.length : 0) +
    (isMod('streaks') ? streaks.length : 0) +
    (isMod('rewards') ? rewardClaims.length + pointTransactions.length + badges.length : 0) +
    (isMod('wellness') ? healthLogs.length + healthScreenings.length : 0) +
    (isMod('diary') ? diaryNotes.length : 0) +
    (isMod('vault') ? vaultDocs.length : 0) +
    (isMod('bills') ? recurringBills.length : 0) +
    (isMod('settings') && settingRow ? 1 : 0)

  return {
    app: 'rupee-raiser',
    version: 2,
    exportedAt: new Date().toISOString(),
    metadata: {
      recordCount: totalRecords,
      appName: 'Rupee Raiser',
      modules: selectedModules
    },
    events,rules,companion,extras,
    accounts: isMod('accounts') ? accounts : undefined,
    categories: isMod('budgets') ? categories : isMod('categories') ? categories.map(c=>({...c,monthlyBudget:undefined})) : undefined,
    transactions: isMod('transactions') ? transactions : undefined,
    photos: isMod('transactions') ? encodedPhotos : undefined,
    goals: isMod('goals') ? goals : undefined,
    goalContributions: isMod('goals') ? goalContributions : undefined,
    habits: isMod('habits') ? habits : undefined,
    habitLogs: isMod('habits') ? habitLogs : undefined,
    streaks: isMod('streaks') ? streaks : undefined,
    rewardClaims: isMod('rewards') ? rewardClaims : undefined,
    pointTransactions: isMod('rewards') ? pointTransactions : undefined,
    badges: isMod('rewards') ? badges : undefined,
    healthLogs: isMod('wellness') ? healthLogs : undefined,
    healthScreenings: isMod('wellness') ? healthScreenings : undefined,
    diaryNotes: isMod('diary') ? diaryNotes : undefined,
    vaultDocs: isMod('vault') ? encodedVaultDocs : undefined,
    recurringBills: isMod('bills') ? recurringBills : undefined,
    settings: isMod('settings') ? preferences(settingRow?.value as AppSettings | undefined) : undefined
  }
}


export async function downloadSelectiveBackup(
  selectedModules: BackupModuleId[] = ALL_BACKUP_MODULES, password=""
): Promise<void> {
  const backup = await buildSelectiveBackup(selectedModules)
  const jsonStr = JSON.stringify(backup)
  inspectBackupJSON(jsonStr)
  const sealed=await seal(jsonStr,password)
  if(await unseal(sealed,password)!==jsonStr)throw Error('Backup verification failed')
  const blob = new Blob([sealed], { type: 'application/json' })
  const suffix = selectedModules.length === ALL_BACKUP_MODULES.length ? 'full' : 'selective'
  await saveFile(blob, `rupee-raiser-${suffix}-backup-${new Date().toISOString().slice(0, 10)}.json`)
}

export async function downloadFullBackup(password:string): Promise<void> {
  return downloadSelectiveBackup(ALL_BACKUP_MODULES,password)
}

export interface RestorePreview {
  valid: boolean
  version: number
  exportedAt: string
  availableModules: BackupModuleId[]
  counts: Record<BackupModuleId, number>
}

export function inspectBackupJSON(text: string): RestorePreview {
  const data = JSON.parse(text)
  if(!data||typeof data!=='object')throw Error('Invalid backup file')
  for(const field of ['accounts','transactions','categories','photos','goals','goalContributions','habits','habitLogs','events','rules','companion','streaks','badges','pointTransactions','rewardClaims','healthLogs','healthScreenings','diaryNotes','vaultDocs','recurringBills','extras']){
    const rows=data[field]
    if(rows===undefined)continue
    const key=['rules','companion','extras'].includes(field)?'key':'id'
    const ids=new Set<string>()
    if(!Array.isArray(rows))throw Error('Invalid backup table: '+field)
    for(const row of rows){
      if(!row||typeof row[key]!=='string'||!row[key]||ids.has(row[key]))throw Error('Invalid or duplicate record in '+field)
      ids.add(row[key])
      if(field==='diaryNotes'&&(typeof row.body!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)))throw Error('Invalid diary entry')
      if((field==='photos'||field==='vaultDocs')&&typeof row.dataUrl!=='string')throw Error('Missing attachment in '+field)
    }
  }
  if(data.settings!==undefined&&(!data.settings||typeof data.settings!=='object'||Array.isArray(data.settings)))throw Error('Invalid backup settings')
  if(data.metadata?.modules!==undefined&&!Array.isArray(data.metadata.modules))throw Error('Invalid backup module list')
  if(data.version!==undefined&&![1,2].includes(data.version))throw Error('Unsupported backup version')
  if (data.app !== 'rupee-raiser' && data.app !== 'money-manager') {
    throw new Error('Invalid backup file. Missing Rupee Raiser identifier.')
  }

  const counts: Record<BackupModuleId, number> = {
    inbox:(data.events?.length||0)+(data.rules?.length||0),
    transactions: (data.transactions || []).length + (data.photos || []).length,
    accounts: (data.accounts || []).length,
    categories: (data.categories || []).length,
    budgets: (data.categories || []).filter((c: Category) => Boolean(c.monthlyBudget)).length,
    bills: (data.recurringBills || []).length,
    goals: (data.goals || []).length + (data.goalContributions || []).length,
    habits: (data.habits || []).length + (data.habitLogs || []).length,
    streaks: (data.streaks || []).length+(data.companion?.length||0),
    rewards:
      (data.badges || []).length +
      (data.rewardClaims || []).length +
      (data.pointTransactions || []).length,
    wellness: (data.healthLogs || []).length + (data.healthScreenings || []).length,
    diary: (data.diaryNotes || []).length,
    vault: (data.vaultDocs || []).length,
    settings: data.settings ? 1 : 0
  }

  const availableModules: BackupModuleId[] = ALL_BACKUP_MODULES.filter(
    (m) => counts[m] > 0 && (!data.metadata?.modules || data.metadata.modules.includes(m))
  )

  if(!availableModules.length)throw Error('This backup contains no restorable records.')
  return {
    valid: true,
    version: data.version || 1,
    exportedAt: data.exportedAt || 'Unknown',
    availableModules,
    counts
  }
}

export async function restoreSelectiveBackup(
  text: string,
  selectedModules: BackupModuleId[],
  mode: 'replace' | 'merge' = 'replace'
): Promise<{ success: boolean; message: string }> {
  const preview=inspectBackupJSON(text)
  if(!selectedModules.length||selectedModules.some(m=>!preview.availableModules.includes(m)))throw Error('Selected data is missing from this backup. No changes made.')
  const data = JSON.parse(text) as Partial<FullBackupV2>
  if(data.version!==undefined&&![1,2].includes(data.version))throw Error('Unsupported backup version')
  if (data.app !== 'rupee-raiser' && data.app !== 'money-manager') {
    throw new Error('Not a valid Rupee Raiser backup file.')
  }

  if(data.transactions?.some(t=>!['expense','income','transfer'].includes(t.type)||!Number.isFinite(t.amount)||t.amount<=0||!t.id||!t.date))throw Error('Invalid transaction in backup')
  const isMod = (m: BackupModuleId) => selectedModules.includes(m)

  // Decode photos if transactions module is selected
  const restoredPhotos: Photo[] = []
  if (isMod('transactions')) {
    for (const p of data.photos ?? []) {
      if(!p.dataUrl)throw Error("Missing receipt")
      {
        restoredPhotos.push({
          id: p.id,
          txnId: p.txnId,
          createdAt: p.createdAt,
          blob: await dataURLToBlob(p.dataUrl)
        })
      }
    }
  }

  // Decode vault documents if vault module is selected
  const restoredVaultDocs: VaultDoc[] = []
  if (isMod('vault')) {
    for (const doc of data.vaultDocs ?? []) {
      if(!doc.dataUrl)throw Error("Missing document")
      {
        restoredVaultDocs.push({
          id: doc.id,
          title: doc.title,
          category: doc.category,
          fileType: doc.fileType,
          fileName: doc.fileName,
          fileSize: doc.fileSize,
          notes: doc.notes,
          expiryDate: doc.expiryDate,
          createdAt: doc.createdAt,
          fileBlob: await dataURLToBlob(doc.dataUrl)
        })
      }
    }
  }

  const allTables = [
    db.events,db.accounts,
    db.categories,
    db.transactions,
    db.photos,
    db.goals,
    db.goalContributions,
    db.habits,
    db.habitLogs,
    db.streaks,
    db.rewardClaims,
    db.pointTransactions,
    db.badges,
    db.healthLogs,
    db.healthScreenings,
    db.diaryNotes,
    db.vaultDocs,
    db.recurringBills,
    db.settings
  ]

  await db.transaction('rw', allTables, async () => {
    if(isMod('categories')&&!isMod('budgets')&&data.categories){
      const local=new Map((await db.categories.toArray()).map(c=>[c.id,c.monthlyBudget]))
      data.categories=data.categories.map(c=>({...c,monthlyBudget:local.get(c.id)}))
    }
    if (mode === 'replace') {
      // Clear only the selected tables
      const clearTasks: Promise<void>[] = []
      if (isMod('accounts')) clearTasks.push(db.accounts.clear())
      if (isMod('categories')) clearTasks.push(db.categories.clear())
      if (isMod('transactions')) {
        clearTasks.push(db.transactions.clear())
        clearTasks.push(db.photos.clear())
      }
      if (isMod('goals')) {
        clearTasks.push(db.goals.clear())
        clearTasks.push(db.goalContributions.clear())
      }
      if (isMod('habits')) {
        clearTasks.push(db.habits.clear())
        clearTasks.push(db.habitLogs.clear())
      }
      if (isMod('streaks')) clearTasks.push(db.streaks.clear())
      if (isMod('rewards')) {
        clearTasks.push(db.rewardClaims.clear())
        clearTasks.push(db.pointTransactions.clear())
        clearTasks.push(db.badges.clear())
      }
      if (isMod('wellness')) {
        clearTasks.push(db.healthLogs.clear())
        clearTasks.push(db.healthScreenings.clear())
      }
      if (isMod('diary')) clearTasks.push(db.diaryNotes.clear())
      if (isMod('vault')) clearTasks.push(db.vaultDocs.clear())
      if (isMod('bills')) clearTasks.push(db.recurringBills.clear())

      await Promise.all(clearTasks)
    }

    // Add or merge records using bulkPut for idempotent, collision-free restoration
    if (isMod('accounts') && data.accounts?.length) await db.accounts.bulkPut(data.accounts)
    if (isMod('categories') && data.categories?.length) {
      await db.categories.bulkPut(data.categories)
    } else if (isMod('budgets') && data.categories) {
      // Budget-only restore must not replace category names, colors, or icons.
      const localCategories = await db.categories.toArray()
      const matches=data.categories.some(c=>c.monthlyBudget&&localCategories.some(l=>l.id===c.id))
      if(!matches)throw Error('No matching budget categories. Restore categories first or include them with budgets.')
      await db.categories.bulkPut(applyBudgetBackup(localCategories, data.categories, mode))
    }
    if (isMod('transactions') && data.transactions?.length) await db.transactions.bulkPut(data.transactions)
    if (isMod('transactions') && restoredPhotos.length) await db.photos.bulkPut(restoredPhotos)
    if (isMod('goals') && data.goals?.length) await db.goals.bulkPut(data.goals)
    if (isMod('goals') && data.goalContributions?.length) await db.goalContributions.bulkPut(data.goalContributions)
    if (isMod('habits') && data.habits?.length) await db.habits.bulkPut(data.habits)
    if (isMod('habits') && data.habitLogs?.length) await db.habitLogs.bulkPut(data.habitLogs)
    if(isMod('streaks')&&Array.isArray(data.companion)){
      if(mode==='replace')await db.settings.where('key').startsWithAnyOf('active:','journey:').delete()
      for(const row of data.companion){
        const v=row.value as Activity&Session
        if(!v?.id||typeof v.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||!Number.isFinite(Date.parse(v.date)))throw Error('Invalid activity date')
        if(row.key==='journey:'+v.id){
          if(!Number.isFinite(v.start)||v.end!==undefined&&(!Number.isFinite(v.end)||v.end<v.start))throw Error('Invalid journey time')
          const existing=(await db.settings.get(row.key))?.value as Session|undefined
          if(existing?.end&&v.end===undefined)continue
        }else if(row.key!==['active',v.date,v.kind,v.id].join(':')||!Number.isFinite(v.at)||!['in','out','habit','transaction','goal','confirmation','diary','review'].includes(v.kind))throw Error('Invalid engagement event')
        await db.settings.put(row)
      }
      await db.settings.put({key:'activitySummary',value:summarize(await history(),todayISO())})
      const rows=await db.settings.where('key').startsWith('journey:').toArray()
      if(rows.filter(r=>(r.value as {end?:number}).end===undefined).length>1)throw Error('Close the active journey before merging')
    }
    if (isMod('streaks') && data.streaks?.length) await db.streaks.bulkPut(data.streaks)
    if (isMod('rewards') && data.rewardClaims?.length) await db.rewardClaims.bulkPut(data.rewardClaims)
    if (isMod('rewards') && data.pointTransactions?.length) await db.pointTransactions.bulkPut(data.pointTransactions)
    if (isMod('rewards') && data.badges?.length) await db.badges.bulkPut(data.badges)
    if (isMod('wellness') && data.healthLogs?.length) await db.healthLogs.bulkPut(data.healthLogs)
    if (isMod('wellness') && data.healthScreenings?.length) await db.healthScreenings.bulkPut(data.healthScreenings)
    if (isMod('diary') && data.diaryNotes?.length) await db.diaryNotes.bulkPut(data.diaryNotes)
    if (isMod('vault') && restoredVaultDocs.length) await db.vaultDocs.bulkPut(restoredVaultDocs)
    if (isMod('bills') && data.recurringBills?.length) await db.recurringBills.bulkPut(data.recurringBills)

    if(isMod('inbox')){
      if(mode==='replace'){
        if(data.events)await db.events.clear()
        if(data.rules)await db.settings.where('key').startsWithAnyOf('mapping:','merchant:').delete()
      }
      if(data.events)await db.events.bulkPut(data.events)
      if(data.rules)await db.settings.bulkPut(data.rules.filter(r=>/^(mapping|merchant):/.test(r.key)&&typeof r.value==='string'))
    }
    if (isMod('settings') && data.settings) {
      for(const row of data.extras||[]){
        if(row.key==='matchSeconds'&&[30,60,180,300].includes(Number(row.value)))await db.settings.put({key:row.key,value:Number(row.value)})
        if(row.key==='paper'){
          const wallpaper=row.value as {image:string;opacity:number;visible:boolean}
          if(typeof wallpaper?.image!=='string'||(wallpaper.image&&!/^data:image\/(webp|jpeg|png);base64,/.test(wallpaper.image))||!Number.isFinite(wallpaper.opacity))throw Error('Invalid calendar wallpaper')
          await db.settings.put(row)
        }
        if(row.key==='reminders.v1'){
          const prefs=row.value as Record<string,unknown>
          if(!['start','end'].every(k=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(prefs?.[k])))||!['habits','bills','planning','achievements','inbox'].every(k=>typeof prefs[k]==='boolean'))throw Error('Invalid reminder preferences')
          await db.settings.put(row)
        }
      }
      await db.settings.put({ key: 'app', value: {...((await db.settings.get('app'))?.value as AppSettings),...preferences(data.settings)} })
    }
  })

  return {
    success: true,
    message: `Successfully restored ${selectedModules.length} selected modules!`
  }
}

export async function restoreFullBackup(
  text: string,
  mode: 'replace' | 'merge' = 'replace'
): Promise<{ success: boolean; message: string }> {
  return restoreSelectiveBackup(text, inspectBackupJSON(text).availableModules, mode)
}

// -------------------------------------------------------------
// CSV EXPORTS & IMPORTS
// -------------------------------------------------------------

function csvEscape(v: string | number | undefined): string {
  const str = (typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'":'')+String(v ?? '')
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
  return str
}

export function buildTransactionsCSV(
  txns: Txn[],
  accounts: Account[],
  categories: Category[]
): string {
  const header = ['date', 'type', 'amount', 'currency', 'category', 'account', 'note', 'tags', 'merchant', 'transfer_to', 'payment_method', 'time', 'archived']
  const catMap = new Map(categories.map((c) => [c.id, c.name]))
  const accMap = new Map(accounts.map((a) => [a.id, a.name]))
  const rows = txns.map((t) => [
    t.date,
    t.type,
    t.amount,
    accounts.find(a=>a.id===t.accountId)?.currency||'INR',
    t.categoryId ? catMap.get(t.categoryId) ?? '' : '',
    accMap.get(t.accountId) ?? '',
    t.note ?? '',
    (t.tags ?? []).join(';'), t.merchant??'', accMap.get(t.toAccountId||'')??'', t.paymentMethod??'', t.time??'', t.archived?'YES':'NO'
  ])
  return [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
}

export function buildHabitsCSV(habits: Habit[], habitLogs: HabitLog[]): string {
  const header = ['habit_name', 'time_of_day', 'current_streak', 'best_streak', 'date', 'completed']
  const habitMap = new Map(habits.map((h) => [h.id, h]))
  const logged=new Set(habitLogs.map(l=>l.habitId))
  const rows = habitLogs.map((log) => {
    const h = habitMap.get(log.habitId)
    return [
      h?.name ?? 'Unknown',
      h?.timeOfDay ?? '',
      h?.currentStreak ?? 0,
      h?.bestStreak ?? 0,
      log.date,
      log.completed ? 'YES' : 'NO'
    ]
  })
  for(const h of habits)if(!logged.has(h.id))rows.push([h.name,h.timeOfDay||'',h.currentStreak,h.bestStreak,'',''])
  return [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
}

export function buildGoalsCSV(goals: Goal[], contributions: GoalContribution[]): string {
  const header = ['goal_title', 'target_amount', 'saved_amount', 'category', 'target_date', 'contributions_count', 'status']
  const contribMap = new Map<string, GoalContribution[]>()
  for (const c of contributions) {
    const list = contribMap.get(c.goalId) ?? []
    list.push(c)
    contribMap.set(c.goalId, list)
  }

  const rows = goals.map((g) => {
    const goalContribs = contribMap.get(g.id) ?? []
    return [
      g.title,
      g.targetAmount,
      g.savedAmount,
      g.category,
      g.targetDate ?? '',
      goalContribs.length,
      g.savedAmount >= g.targetAmount ? 'Completed' : 'Active'
    ]
  })
  return [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
}

export function buildWellnessCSV(logs: HealthLog[]): string {
  const header = ['date', 'water_glasses', 'sleep_hours', 'workout_minutes', 'mood', 'screen_time_mins', 'notes']
  const rows = logs
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => [
      l.date,
      l.waterGlasses,
      l.sleepHours,
      l.workoutMinutes,
      l.mood ?? '',
      l.screenTimeMinutes ?? '',
      l.notes ?? ''
    ])
  return [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
}

export function buildDiaryCSV(notes: DailyDiaryNote[]): string {
  const header = ['date', 'title', 'mood', 'body', 'xp']
  const rows = notes
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((n) => [n.date, n.title ?? '', n.mood ?? '', n.body, n.xpAwarded ?? 0])
  return [header.join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n')
}

export async function downloadCSV(type: 'transactions' | 'habits' | 'goals' | 'wellness' | 'diary' = 'transactions'): Promise<void> {
  const today = new Date().toISOString().slice(0, 10)
  if (type === 'transactions') {
    const [txns, accounts, categories] = await Promise.all([
      db.transactions.toArray(),
      db.accounts.toArray(),
      db.categories.toArray()
    ])
    const csv = buildTransactionsCSV(txns, accounts, categories)
    await saveCSV(csv, `rupee-raiser-transactions-${today}.csv`)
  } else if (type === 'habits') {
    const [habits, logs] = await Promise.all([db.habits.toArray(), db.habitLogs.toArray()])
    const csv = buildHabitsCSV(habits, logs)
    await saveCSV(csv, `rupee-raiser-habits-${today}.csv`)
  } else if (type === 'goals') {
    const [goals, contributions] = await Promise.all([db.goals.toArray(), db.goalContributions.toArray()])
    const csv = buildGoalsCSV(goals, contributions)
    await saveCSV(csv, `rupee-raiser-goals-${today}.csv`)
  } else if (type === 'wellness') {
    const logs = await db.healthLogs.toArray()
    const csv = buildWellnessCSV(logs)
    await saveCSV(csv, `rupee-raiser-wellness-${today}.csv`)
  } else if (type === 'diary') {
    const notes = await db.diaryNotes.toArray()
    const csv = buildDiaryCSV(notes)
    await saveCSV(csv, `rupee-raiser-diary-${today}.csv`)
  }
}

export async function saveCSV(csv:string,name:string){
  await saveFile(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}),name)
}

export async function generateAndPrintPdfReport(
  selectedModules: BackupModuleId[] = ALL_BACKUP_MODULES,
  currency = 'INR',
  locale = 'en-IN', selection?:Txn[]
): Promise<void> {
  const [settingRow, txns, categories, accounts, goals, habits, streak] = await Promise.all([
    db.settings.get('app'),
    selection??db.transactions.toArray(),
    db.categories.toArray(),
    db.accounts.toArray(),
    db.goals.toArray(),
    db.habits.toArray(),
    history().then(events=>({currentStreak:summarize(events,todayISO()).current}))
  ])

  const settings = (settingRow?.value as AppSettings) || ({} as AppSettings)
  const userName = settings.userName || 'Raiser'
  const userEmail = settings.email || 'Member'
  const today = new Date().toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  const catMap = new Map(categories.map((c) => [c.id, c]))
  const accMap = new Map(accounts.map((a) => [a.id, a]))

  let totalIncome = 0
  let totalExpense = 0
  for (const t of txns) {
    if (t.type === 'income') totalIncome += t.amount
    else if (t.type === 'expense') totalExpense += t.amount
  }
  const netSavings = totalIncome - totalExpense

  const sortedTxns = [...txns].sort((a, b) => b.date.localeCompare(a.date))

  const isMod = (m: BackupModuleId) => selectedModules.includes(m)

  const escape=(v:unknown)=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  if(!selectedModules.some(m=>['transactions','goals','habits','streaks'].includes(m)))throw Error('Choose transactions, goals, habits or streaks for a PDF.')
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Rupee Raiser — Financial & Habit Statement Report</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 32px;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.5;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #635bff;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 800;
      color: #4338ca;
      letter-spacing: -0.02em;
    }
    .brand-sub {
      font-size: 13px;
      color: #64748b;
      margin-top: 2px;
    }
    .report-meta {
      text-align: right;
      font-size: 12px;
      color: #64748b;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 28px;
    }
    .kpi-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
    }
    .kpi-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .kpi-value {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 4px;
    }
    .section-title {
      font-size: 16px;
      font-weight: 800;
      color: #1e293b;
      margin: 24px 0 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      margin-bottom: 24px;
    }
    th, td {
      border: 1px solid #e2e8f0;
      padding: 8px 10px;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      font-weight: 750;
      color: #334155;
    }
    .text-right { text-align: right; }
    .expense { color: #dc2626; font-weight: 700; }
    .income { color: #16a34a; font-weight: 700; }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      background: #e0e7ff;
      color: #4338ca;
    }
    .footer {
      margin-top: 36px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #94a3b8;
      text-align: center;
    }
    @media print {
      body { padding: 12px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 16px; text-align: right;">
    <button onclick="window.print()" style="background: #635bff; color: #fff; border: none; padding: 10px 18px; border-radius: 6px; font-weight: bold; cursor: pointer;">
      Print / Save as PDF
    </button>
  </div>

  <div class="header">
    <div>
      <div class="brand-title">Rupee Raiser Statement Report</div>
      <div class="brand-sub">Smart Personal Finance & Daily Growth Sanctuary</div>
    </div>
    <div class="report-meta">
      <div><strong>Member:</strong> ${escape(userName)}</div>
      <div><strong>Email:</strong> ${escape(userEmail)}</div>
      <div><strong>Generated:</strong> ${today}</div>
    </div>
  </div>

  <div class="kpi-grid">
    ${isMod('transactions')?`
    <div class="kpi-card">
      <div class="kpi-label">Total Income</div>
      <div class="kpi-value" style="color: #16a34a;">${formatMoney(totalIncome, currency, locale)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Expenses</div>
      <div class="kpi-value" style="color: #dc2626;">${formatMoney(totalExpense, currency, locale)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Net Savings</div>
      <div class="kpi-value">${formatMoney(netSavings, currency, locale)}</div>
    </div>
    `:''}
    ${isMod('streaks')?`<div class="kpi-card">
      <div class="kpi-label">Current Streak</div>
      <div class="kpi-value" style="color: #d97706;"> ${escape(streak?.currentStreak ?? 0)} Days</div>
    </div>`:''}
  </div>

  ${
    isMod('transactions')
      ? `
  <div class="section-title">Recent Transactions Ledger (${sortedTxns.length} records)</div>
  <table>
    <thead>
      <tr>
        <th style="width: 90px;">Date</th>
        <th>Type</th>
        <th>Category</th>
        <th>Account</th>
        <th>Note</th>
        <th class="text-right">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${sortedTxns
        .map((t) => {
          const cat = catMap.get(t.categoryId || '')
          const acc = accMap.get(t.accountId)
          const sign = t.type === 'expense' ? '-' : t.type === 'income' ? '+' : ''
          const cls = t.type === 'expense' ? 'expense' : t.type === 'income' ? 'income' : ''
          return `<tr>
          <td>${escape(t.date)}</td>
          <td><span class="badge">${escape(t.type.toUpperCase())}</span></td>
          <td>${escape(cat?.name || '—')}</td>
          <td>${escape(acc?.name || '—')}</td>
          <td>${escape(t.note || '—')}</td>
          <td class="text-right ${cls}">${sign}${formatMoney(t.amount, currency, locale)}</td>
        </tr>`
        })
        .join('')}
    </tbody>
  </table>`
      : ''
  }

  ${
    isMod('goals') && goals.length > 0
      ? `
  <div class="section-title">Savings Goals Progress</div>
  <table>
    <thead>
      <tr>
        <th>Goal Title</th>
        <th>Category</th>
        <th class="text-right">Saved</th>
        <th class="text-right">Target</th>
        <th class="text-right">Progress</th>
      </tr>
    </thead>
    <tbody>
      ${goals
        .map((g) => {
          const pct = g.targetAmount > 0 ? Math.round((g.savedAmount / g.targetAmount) * 100) : 0
          return `<tr>
          <td><strong>${escape(g.title)}</strong></td>
          <td>${escape(g.category)}</td>
          <td class="text-right">${formatMoney(g.savedAmount, currency, locale)}</td>
          <td class="text-right">${formatMoney(g.targetAmount, currency, locale)}</td>
          <td class="text-right"><strong>${pct}%</strong></td>
        </tr>`
        })
        .join('')}
    </tbody>
  </table>`
      : ''
  }

  ${
    isMod('habits') && habits.length > 0
      ? `
  <div class="section-title">Daily Habits & Routines</div>
  <table>
    <thead>
      <tr>
        <th>Habit</th>
        <th>Time of Day</th>
        <th>Frequency</th>
        <th class="text-right">Current Streak</th>
      </tr>
    </thead>
    <tbody>
      ${habits
        .map(
          (h) => `<tr>
        <td><strong>${escape(h.name)}</strong></td>
        <td>${escape(h.timeOfDay)}</td>
        <td>${escape(h.frequency)}</td>
        <td class="text-right"> ${escape(h.currentStreak)}d</td>
      </tr>`
        )
        .join('')}
    </tbody>
  </table>`
      : ''
  }

  <div class="footer">
    Generated securely by Rupee Raiser Personal Finance Companion • 100% Client-Side Private Storage
  </div>
</body>
</html>`

  if(onAndroid){
    await backupFile.printReport({html})
    return
  }
  const printWindow = window.open('', '_blank')
  if (printWindow) {
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      try {
        printWindow.print()
      } catch {
        // print dialog handling
      }
    }, 400)
  } else {
    throw Error('Allow pop-ups for this app to print or save a PDF.')
  }
}
