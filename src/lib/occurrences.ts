import {daysInMonth,pad2,toISO,shiftDay} from './date.ts'
import type {RecurringBill} from '../types'
export function occurrences(bills:RecurringBill[],month:string){
 const end=month+'-'+pad2(daysInMonth(month))
 return bills.flatMap(b=>{
  const first=b.anchor||toISO(new Date(b.createdAt))
  if(!Number.isFinite(Date.parse(first)))return []
  const dates:string[]=[]
  const interval=b.frequency==='weekly'?7:b.frequency==='custom'?Math.max(1,Math.floor(b.intervalDays||1)):0
  if(interval){
   const start=month+'-01'
   const step=Math.max(0,Math.ceil((Date.parse(start)-Date.parse(first))/86400000/interval))
   for(let d=shiftDay(first,step*interval);d<=end&&dates.length<31;d=shiftDay(d,interval))dates.push(d)
  }else{
   const diff=(Number(month.slice(0,4))-Number(first.slice(0,4)))*12+Number(month.slice(5))-Number(first.slice(5,7))
   if(diff>=0&&diff%(b.frequency==='yearly'?12:b.frequency==='quarterly'?3:1)===0)
    dates.push(month+'-'+pad2(Math.min(daysInMonth(month),b.dueDay)))
  }
  return dates.map(date=>{
   const key=interval?date:month
   return {...b,date,key,paid:!!b.payments?.[key]||b.lastPaidMonth===key}
  })
 }).sort((a,b)=>a.date.localeCompare(b.date))
}
