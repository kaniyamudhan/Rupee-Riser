import {db} from '../db'
import {toISO} from '../lib/date'
import {summarize,type Activity} from '../lib/engagement'
export async function history(){
  return (await db.settings.where('key').startsWith('active:').toArray()).map(r=>r.value as Activity)
}
// Called inside the same read/write transaction as the underlying action.
export async function engage(kind:Activity['kind'],id:string){
  const at=Date.now(),date=toISO(new Date(at)),key=['active',date,kind,id].join(':')
  if(await db.settings.get(key))return
  await db.settings.add({key,value:{kind,id,date,at}})
  await db.settings.put({key:'activitySummary',value:summarize(await history(),date)})
}
