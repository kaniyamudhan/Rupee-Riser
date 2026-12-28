import {uid} from '../lib/id'
import {db,getSettings} from '../db'
import {toISO} from '../lib/date'
import {summarize,type Activity} from '../lib/engagement'
const STREAK_MILESTONE_REWARDS = [
  { day: 1, points: 10 },
  { day: 3, points: 25 },
  { day: 7, points: 50 },
  { day: 14, points: 100 },
  { day: 30, points: 250 },
  { day: 60, points: 500 },
  { day: 100, points: 1000 },
  { day: 365, points: 5000 }
]

export async function history(){
  return (await db.settings.where('key').startsWith('active:').toArray()).map(r=>r.value as Activity)
}
// Called inside the same read/write transaction as the underlying action.
export async function engage(kind:Activity['kind'],id:string){
  const at=Date.now(),date=toISO(new Date(at)),key=['active',date,kind,id].join(':')
  if(await db.settings.get(key))return
  await db.settings.add({key,value:{kind,id,date,at}})
  const summary=summarize(await history(),date)
  await db.settings.put({key:'activitySummary',value:summary})
  const old=await db.streaks.get('main')
  const unlocked=new Set(old?.milestonesUnlocked||[])
  if(!(await getSettings()).noXP){
    for(const {day,points} of STREAK_MILESTONE_REWARDS){
      if(summary.current<day||unlocked.has(day))continue
      const reason='Streak milestone reward: day '+day
      if(!await db.pointTransactions.filter(t=>t.reason===reason).first())
        await db.pointTransactions.add({id:uid('ptx'),points,reason,type:'credit',createdAt:at})
      unlocked.add(day)
    }
  }
  await db.streaks.put({...old,id:'main',currentStreak:summary.current,
    bestStreak:Math.max(summary.longest,old?.bestStreak||0),lastActivityDate:date,
    totalDaysCompleted:Math.max(summary.total,old?.totalDaysCompleted||0),
    milestonesUnlocked:[...unlocked],updatedAt:at})
}
