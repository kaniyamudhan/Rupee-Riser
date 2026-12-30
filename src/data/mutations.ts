import {engage} from './activity'
import {scheduled,weekdays} from '../lib/schedule'
import { db,getSettings } from '../db'
import { uid } from '../lib/id'
import { daysInMonth, todayISO } from '../lib/date'
import { calculateHabitStreak } from '../lib/habitStreak'
import type {
  Account,
  Category,
  Txn,
  Goal,
  GoalContribution,
  Habit,
  HealthLog,
  HealthScreening,
  VaultDoc,
  RecurringBill,
  DailyDiaryNote
} from '../types'

export type TxnInput = Omit<Txn, 'id' | 'createdAt'> & { id?: string; photoBlobs?: Blob[] }

function money(amount:number){
  if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(Math.round(amount*100)))throw Error('Invalid amount')
  const value=Math.round((amount+Number.EPSILON)*100)/100
  if(!value)throw Error('Amount below one paisa')
  return value
}
async function validate(t:Txn){
  t.amount=money(t.amount)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(t.date)||new Date(t.date+'T00:00:00Z').toISOString().slice(0,10)!==t.date)throw Error('Invalid date')
  if(!await db.accounts.get(t.accountId))throw Error('Unknown account')
  if(t.type==='transfer'&&(!t.toAccountId||t.toAccountId===t.accountId||!await db.accounts.get(t.toAccountId)))throw Error('Invalid transfer')
}
export async function addTransaction(input: TxnInput,origin:'manual'|'automatic'|'confirmation'='manual'): Promise<Txn> {
  return db.transaction('rw',[db.settings,db.accounts,db.transactions,db.photos,db.streaks,db.pointTransactions],async()=>{
    const {photoBlobs,...rest}=input
    const now=Date.now()
    const txn={...rest,id:rest.id??uid('txn'),createdAt:now,updatedAt:now}
    await validate(txn)
    await db.transactions.add(txn)
    if(origin!=='automatic')await engage(origin==='confirmation'?'confirmation':'transaction',txn.id)
    if(photoBlobs?.[0])txn.photoId=await setTransactionPhoto(txn.id,photoBlobs[0])
    return txn
  })
}

export async function updateTransaction(id:string,patch:Partial<Txn>,photo?:Blob){
  await db.transaction('rw',db.settings,db.accounts,db.transactions,db.photos,async()=>{
    const prev=await db.transactions.get(id)
    if(!prev)throw Error('Transaction missing')
    const next={...prev,...patch,id,createdAt:prev.createdAt,updatedAt:Date.now()}
    await validate(next)
    await db.transactions.put(next)
    if(photo)await setTransactionPhoto(id,photo,prev.photoId)
  })
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.transaction('rw',[db.transactions,db.photos,db.recurringBills,db.events],async()=>{
    await db.recurringBills.toCollection().modify(b=>{
      for(const [key,p] of Object.entries(b.payments||{}))if(p.txn===id){
        delete b.payments![key]
        if(b.lastPaidMonth===key)delete b.lastPaidMonth
      }
    })
    if(id.startsWith('bill_')){
      const billId=id.slice(5,-8)
      const bill=await db.recurringBills.get(billId)
      if(bill?.lastPaidMonth===id.slice(-7))await db.recurringBills.update(billId,{lastPaidMonth:undefined})
    }
    if(id.startsWith('alert_'))await db.events.update(id.slice(6),{state:'Ignored'})
    await db.photos.where('txnId').equals(id).delete()
    await db.transactions.delete(id)
  })
}

export async function setTransactionPhoto(
  txnId: string,
  blob: Blob | null,
  oldPhotoId?: string
): Promise<string | undefined> {
  if (oldPhotoId) await db.photos.delete(oldPhotoId)
  if (!blob) {
    await db.transactions.update(txnId, { photoId: undefined })
    return undefined
  }
  const photoId = uid('pho')
  await db.photos.put({ id: photoId, txnId, blob, createdAt: Date.now() })
  await db.transactions.update(txnId, { photoId })
  return photoId
}

export async function addAccount(
  input: Omit<Account, 'id' | 'createdAt'> & { id?: string }
): Promise<Account> {
  const account: Account = { ...input, id: input.id ?? uid('acc'), createdAt: Date.now() }
  await db.accounts.put(account)
  return account
}

export async function updateAccount(id: string, patch: Partial<Account>): Promise<void> {
  await db.accounts.update(id, patch)
}

export async function deleteAccount(id: string): Promise<void> {
  await db.transaction('rw',db.accounts,db.transactions,async()=>{
    if(await db.transactions.filter(t=>t.accountId===id||t.toAccountId===id).first())throw Error('This account has transaction history.')
    await db.accounts.delete(id)
  })
}

export async function addCategory(
  input: Omit<Category, 'id'> & { id?: string }
): Promise<Category> {
  const category: Category = { ...input, id: input.id ?? uid('cat') }
  await db.categories.put(category)
  return category
}

export async function updateCategory(id: string, patch: Partial<Category>): Promise<void> {
  await db.categories.update(id, patch)
}

export async function deleteCategory(id: string): Promise<void> {
  await db.transaction('rw', db.categories, db.transactions, async () => {
    const txns = await db.transactions.where('categoryId').equals(id).toArray()
    for (const t of txns) await db.transactions.update(t.id, { categoryId: undefined })
    await db.categories.delete(id)
  })
}

// -------------------------------------------------------------
// MODULE C: GOALS MUTATIONS
// -------------------------------------------------------------
export async function addGoal(
  input: Omit<Goal, 'id' | 'savedAmount' | 'createdAt'> & { id?: string }
): Promise<Goal> {
  const goal: Goal = {
    ...input,
    id: input.id ?? uid('gol'),
    savedAmount: 0,
    isCompleted: false,
    createdAt: Date.now()
  }
  await db.goals.put(goal)
  return goal
}

export async function updateGoal(id: string, patch: Partial<Goal>): Promise<void> {
  await db.transaction('rw',db.goals,db.settings,db.streaks,db.pointTransactions,async()=>{
    const prev=await db.goals.get(id)
    await db.goals.update(id,patch)
    if(prev&&patch.savedAmount!==undefined&&Number.isFinite(patch.savedAmount)&&patch.savedAmount!==prev.savedAmount)await engage('goal',id)
  })
}

export async function deleteGoal(id: string): Promise<void> {
  await db.transaction('rw', db.goals, db.goalContributions, db.settings, db.streaks, db.pointTransactions, async () => {
    await db.goals.delete(id)
    await db.goalContributions.where('goalId').equals(id).delete()
  })
}

export async function addGoalContribution(
  goalId: string,
  amount: number,
  date: string,
  note?: string
): Promise<GoalContribution> {
  amount=money(Math.abs(amount))*Math.sign(amount)
  const contribution: GoalContribution = {
    id: uid('gct'),
    goalId,
    amount,
    date,
    note,
    createdAt: Date.now()
  }
  await db.transaction('rw', db.goals, db.goalContributions, db.settings, db.streaks, db.pointTransactions, async () => {
    await db.goalContributions.put(contribution)
    const goal = await db.goals.get(goalId)
    if(!goal||goal.savedAmount+amount<0)throw Error("Invalid goal contribution")
    if (goal) {
      const nextSaved = Math.round((goal.savedAmount + amount)*100)/100
      const isCompleted = nextSaved >= goal.targetAmount
      if(nextSaved!==goal.savedAmount)await engage('goal',contribution.id)
      await db.goals.update(goalId, { savedAmount: nextSaved, isCompleted })
    }
  })


  return contribution
}

// -------------------------------------------------------------
// MODULE D: HABITS MUTATIONS
// -------------------------------------------------------------
export async function addHabit(
  input: Omit<Habit, 'id' | 'currentStreak' | 'bestStreak' | 'createdAt'> & { id?: string }
): Promise<Habit> {
  const habit: Habit = {
    ...input,
    id: input.id ?? uid('hbt'),
    currentStreak: 0,
    bestStreak: 0,
    createdAt: Date.now()
  }
  await db.habits.put(habit)
  return habit
}

export async function updateHabit(id: string, patch: Partial<Habit>): Promise<void> {
  await db.habits.update(id, patch)
}

export async function deleteHabit(id: string): Promise<void> {
  await db.transaction('rw', db.habits, db.habitLogs, async () => {
    await db.habits.delete(id)
    await db.habitLogs.where('habitId').equals(id).delete()
  })
}

export async function toggleHabitCompletion(
  habitId: string,
  date: string
): Promise<{ completed: boolean; pointsAwarded: boolean }> {
  let nextCompleted = true
  let pointsAwarded = false
  await db.transaction('rw', db.habits, db.habitLogs, db.pointTransactions, db.settings, db.streaks, async () => {
    const scheduledHabit=await db.habits.get(habitId)
    if(!scheduledHabit||!scheduled(scheduledHabit,date)||date>todayISO())throw Error('Date outside habit schedule')
    const existing = await db.habitLogs
      .where('habitId')
      .equals(habitId)
      .and((l) => l.date === date)
      .first()

    if (existing) {
      nextCompleted = !existing.completed
      await db.habitLogs.update(existing.id, { completed: nextCompleted })
    } else {
      nextCompleted = true
      await db.habitLogs.put({
        id: uid('hlg'),
        habitId,
        date,
        completed: true,
        createdAt: Date.now()
      })
    }

    const habit = await db.habits.get(habitId)
    if (habit) {
      const logs = await db.habitLogs.where('habitId').equals(habitId).toArray()
      const streak = calculateHabitStreak(logs, todayISO(),weekdays(habit))
      await db.habits.update(habitId, streak)
    }

    if(nextCompleted)await engage('habit',habitId+':'+date)
    if (nextCompleted&&!(await getSettings()).noXP) {
      const reason = `Habit completion reward: ${habitId} on ${date}`
      const alreadyRewarded = await db.pointTransactions
        .filter((transaction) => transaction.reason === reason)
        .first()
      if (!alreadyRewarded) {
        await db.pointTransactions.add({
          id: uid('ptx'),
          points: 10,
          reason,
          type: 'credit',
          createdAt: Date.now()
        })
        pointsAwarded = true
      }
    }
  })



  return { completed: nextCompleted, pointsAwarded }
}

// -------------------------------------------------------------
// MODULE E: STREAKS & REWARDS MUTATIONS
// -------------------------------------------------------------

export async function addPointTransaction(
  points: number,
  reason: string,
  type: 'credit' | 'debit'
): Promise<void> {
  await db.pointTransactions.put({
    id: uid('ptx'),
    points,
    reason,
    type,
    createdAt: Date.now()
  })
}

// -------------------------------------------------------------
// MODULE F: HEALTH MUTATIONS
// -------------------------------------------------------------
export async function saveHealthLog(
  log: Omit<HealthLog, 'id' | 'createdAt'> & { id?: string }
): Promise<HealthLog> {
  const existing = await db.healthLogs.where('date').equals(log.date).first()
  const id = existing?.id ?? log.id ?? uid('hlth')
  const record: HealthLog = {
    ...log,
    id,
    createdAt: existing?.createdAt ?? Date.now()
  }
  await db.healthLogs.put(record)
  return record
}

export async function addHealthScreening(
  input: Omit<HealthScreening, 'id' | 'createdAt'>
): Promise<HealthScreening> {
  const screening: HealthScreening = {
    ...input,
    id: uid('hsc'),
    createdAt: Date.now()
  }
  await db.healthScreenings.put(screening)
  return screening
}

export async function deleteHealthScreening(id: string): Promise<void> {
  await db.healthScreenings.delete(id)
}

// -------------------------------------------------------------
// MODULE K: VAULT MUTATIONS
// -------------------------------------------------------------
export async function addVaultDoc(
  doc: Omit<VaultDoc, 'id' | 'createdAt'> & { id?: string }
): Promise<VaultDoc> {
  const vaultDoc: VaultDoc = {
    ...doc,
    id: doc.id ?? uid('vlt'),
    createdAt: Date.now()
  }
  await db.vaultDocs.put(vaultDoc)
  await addPointTransaction(20, `Stored document: ${doc.title}`, 'credit')
  return vaultDoc
}

export async function deleteVaultDoc(id: string): Promise<void> {
  await db.vaultDocs.delete(id)
}

// -------------------------------------------------------------
// RECURRING BILLS MUTATIONS
// -------------------------------------------------------------
export async function addRecurringBill(
  input: Omit<RecurringBill, 'id' | 'createdAt'> & { id?: string }
): Promise<RecurringBill> {
  const bill: RecurringBill = {
    ...input,
    id: input.id ?? uid('bil'),
    createdAt: Date.now()
  }
  return db.transaction('rw',db.categories,db.recurringBills,async()=>{
    if(bill.categoryId==='__other__'){
      const existing=await db.categories.where('kind').equals('expense').filter(c=>c.name.trim().toLowerCase()==='others').first()
      const other=existing??await addCategory({name:'Others',kind:'expense',icon:'Package',color:'#437769'})
      bill.categoryId=other.id
    }
    await db.recurringBills.put(bill)
    return bill
  })
}

export async function updateRecurringBill(
  id: string,
  patch: Partial<RecurringBill>
): Promise<void> {
  await db.recurringBills.update(id, patch)
}

export async function deleteRecurringBill(id: string): Promise<void> {
  await db.recurringBills.delete(id)
}

export async function markBillPaid(billId: string, key:string, option?:{accountId:string;link:string}): Promise<void> {
  return db.transaction('rw',[db.settings,db.recurringBills,db.accounts,db.transactions,db.photos,db.streaks,db.pointTransactions],async()=>{
    const bill=await db.recurringBills.get(billId)
    if(!bill||bill.lastPaidMonth===key||bill.payments?.[key])return
    const accountId=option?.accountId||bill.accountId
    const account=await db.accounts.get(accountId)
    if(!account||account.archived)throw Error('Select an active account')
    const month=key.slice(0,7)
    const day=Math.min(daysInMonth(month),bill.dueDay)
    const payments={...bill.payments}
    const previous=bill.lastPaidMonth
    if(previous&&!payments[previous])payments[previous]={accountId:bill.accountId,amount:bill.amount,at:0,txn:'bill_'+billId+'_'+previous}
    let txn=option?.link??'new'
    if(txn==='new'){
      txn='bill_'+billId+'_'+key
      await addTransaction({id:txn,type:'expense',amount:bill.amount,accountId,categoryId:bill.categoryId,
        date:option?todayISO():month+'-'+String(day).padStart(2,'0'),note:'Bill: '+bill.title})
    }else if(txn){
      const t=await db.transactions.get(txn)
      if(!t||t.type!=='expense'||t.accountId!==accountId||t.amount!==bill.amount||txn.startsWith('bill_')||
        await db.recurringBills.filter(b=>Object.values(b.payments||{}).some(p=>p.txn===txn)).count())throw Error('Payment missing or already linked')
    }
    payments[key]={accountId,amount:bill.amount,at:Date.now(),txn}
    await db.recurringBills.update(billId,{payments,lastPaidMonth:key.length===7?key:previous})
  })
}

// -------------------------------------------------------------
// DAILY DIARY NOTES
// -------------------------------------------------------------
export async function saveDiaryNote(
  input: Omit<DailyDiaryNote, 'id' | 'createdAt' | 'updatedAt' | 'xpAwarded'> & {
    id?: string
  }
): Promise<DailyDiaryNote> {
  return db.transaction('rw',db.diaryNotes,db.pointTransactions,db.streaks,db.settings,async()=>{
  const reason = 'Daily diary quest completed for '+input.date
  const now = Date.now()
  const existing = input.id ? await db.diaryNotes.get(input.id) : undefined
  const notesToday = await db.diaryNotes.where('date').equals(input.date).toArray()
  const isFirstToday = !(await getSettings()).noXP && !existing && notesToday.length === 0 && !await db.pointTransactions.filter(p=>p.reason===reason).first()
  const xpAwarded = existing?.xpAwarded ?? (isFirstToday ? 15 : 0)

  const record: DailyDiaryNote = {
    id: existing?.id ?? input.id ?? uid('dry'),
    date: input.date,
    title: input.title?.trim() || undefined,
    body: input.body.trim(),
    mood: input.mood, tags:input.tags, documentId:input.documentId,
    xpAwarded,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  }

  await db.diaryNotes.put(record)
  const content=(s:string)=>s.trim().replace(/\s+/g,' ')
  if(record.body&&content(record.body)!==content(existing?.body||''))await engage('diary',record.id)

  if (isFirstToday && xpAwarded > 0) {
    await addPointTransaction(xpAwarded, reason, 'credit')
  }

  return record
  })
}

export async function deleteDiaryNote(id: string): Promise<void> {
  await db.diaryNotes.delete(id)
}

// -------------------------------------------------------------
// WIPE ALL
// -------------------------------------------------------------
export async function wipeAll(): Promise<void> {
  await db.transaction('rw',db.tables,()=>Promise.all(db.tables.map(table=>table.clear())))
}
