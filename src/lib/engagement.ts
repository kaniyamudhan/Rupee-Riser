export type Activity={date:string;kind:'habit'|'transaction'|'confirmation'|'diary'|'goal'|'in'|'out'|'review';id:string;at:number}
export function summarize(events:Activity[],today:string){
  const dates=[...new Set(events.map(e=>e.date))].sort()
  let previous=-Infinity,current=0,longest=0,bestBefore=0
  for(const date of dates){
    if(date>today)break
    const day=Date.parse(date)/86400000
    current=day===previous+1?current+1:1
    previous=day
    longest=Math.max(current,longest)
    if(date<today)bestBefore=longest
  }
  if(Date.parse(today)/86400000-previous>1)current=0
  return {dates,current,longest,bestBefore,total:dates.length,last:dates.filter(d=>d<=today).pop()||'',done:dates.includes(today)}
}
export type Session={id:string;start:number;end?:number;date:string}
