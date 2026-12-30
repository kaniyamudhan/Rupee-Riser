import {shiftDay,shiftMonth,parseISO,toISO} from './date.ts'
import {formatMoney} from './money.ts'
import {occurrences} from './occurrences.ts'
import type {Account,Category,Txn,Goal,HabitLog,RecurringBill,DailyStreakState} from '../types'
type Range=[string,string]
type Data={txns:Txn[];categories:Category[];accounts:Account[];goals:Goal[];bills:RecurringBill[];habitLogs:HabitLog[];streak?:DailyStreakState;currency:string;locale:string}
const rules=[
 ['streak',/streak/],['habits',/habits?/],['goals',/goal/],['bills',/bills?|subscriptions?/],
 ['budget',/budget|overspent|overspending/],['merchants',/merchant|frequent/],
 ['largest',/biggest|largest|highest|most expensive/],['categories',/categor|where.*money/],
 ['cash flow',/cash ?flow|\bnet\b/],['savings',/sav(ed|ings?)/],['income',/income|earn|salary/],
 ['expense',/spend|spent|expense|outflow|cost|trend/]
] as const
type Intent=typeof rules[number][0]
export type Context={intent:Intent;range:Range;before?:Range;compare?:Range;category?:string;account?:string}
const full=(m:string):Range=>[m+'-01',shiftDay(shiftMonth(m,1)+'-01',-1)]
function resolve(q:string,today:string):Range|undefined{
 const dates=q.match(/\d{4}-\d\d-\d\d/g)
 if(dates){
  if(dates.length>2||dates.some(d=>toISO(parseISO(d))!==d)||dates[0]>dates[dates.length-1])throw Error()
  return [dates[0],dates[dates.length-1]]
 }
 const m=today.slice(0,7),year=+m.slice(0,4)
 const named=q.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december) (\d{4})\b/)
 if(named)return full(named[2]+'-'+String('january february march april may june july august september october november december'.split(' ').indexOf(named[1])+1).padStart(2,'0'))
 if(/yesterday/.test(q))return [shiftDay(today,-1),shiftDay(today,-1)]
 if(/today/.test(q))return [today,today]
 const days=q.match(/last (7|30) days/)
 if(days)return [shiftDay(today,1-Number(days[1])),today]
 const token=q.match(/(last|previous|this|current) (week|month|year)/)
 if(!token)return
 const n=['last','previous'].includes(token[1])?-1:0
 if(token[2]==='year')return [(year+n)+'-01-01',(year+n)+'-12-31']
 if(token[2]==='month')return full(shiftMonth(m,n))
 const start=shiftDay(today,n*7-(parseISO(today).getDay()+6)%7)
 return [start,shiftDay(start,6)]
}
function entity(rows:{name:string;id:string}[],q:string){
 return rows.filter(r=>r.name.trim()&&(' '+q+' ').includes(' '+r.name.toLowerCase()+' ')).sort((a,b)=>b.name.length-a.name.length)[0]
}
export function answer(raw:string,d:Data,today:string,prev?:Context):{text:string;context?:Context}{
 const q=raw.normalize('NFKC').toLowerCase().replace(/[?.,!]/g,' ').replace(/\s+/g,' ').trim()
 const clarify={text:'Which measure and dates? Try “expenses last month” or a YYYY-MM-DD to YYYY-MM-DD range.',context:prev}
 const cat=entity(d.categories,q),acc=entity(d.accounts,q.replace(/cash flow/g,''))
 const measure=acc?q.replace(acc.name.toLowerCase(),''):q
 const explicit=rules.find(([,r])=>r.test(measure))?.[0]
 let dates:Range|undefined
 try{dates=resolve(q,today)}catch{return clarify}
 const compare=/compare|versus|\bvs\b|trend|comparison/.test(q)
 if(!explicit&&!dates&&!cat&&!acc&&!compare||/forecast|predict|next year|last (?!7 days|30 days)\d+ days/.test(q))return clarify
 if(/\bonly\b/.test(q)&&!cat&&!acc&&!explicit)return clarify
 const intent=explicit||prev?.intent||(cat||acc?'expense':undefined)
 if(!intent||(!explicit&&!cat&&!acc&&!compare&&!/^(what about |how about |and |for )?(yesterday|today|this |last |previous |current |[a-z]+ \d{4}|\d{4}-)/.test(q)))return clarify
 if(/tomorrow|next (week|month)|last quarter|future|stock price|weather|crypto|exchange rate/.test(q))return clarify
 const periods=q.split(/\s+(?:versus|vs|and|with|to)\s+/)
 let pair:Range[]=[]
 try{if(compare&&periods.length===2)pair=periods.map(v=>resolve(v,today)).filter((r):r is Range=>!!r)}catch{return clarify}
 const range=pair[0]||dates||(!explicit&&prev?.range)||full(today.slice(0,7))
 const filter=!explicit||/only/.test(q)
 const category=cat?.id||(filter?prev?.category:undefined),account=acc?.id||(filter?prev?.account:undefined)
 const before=prev?.range
 const other=pair[1]||(compare?(dates&&before?before:prev?.before||full(shiftMonth(range[0].slice(0,7),-1))):!dates&&!explicit?prev?.compare:undefined)
 const context:Context={intent,range,before,compare:other,category,account}
 const result=(text:string)=>({text,context})
 const money=(x:number)=>formatMoney(x,d.currency,d.locale)
 const inside=(date:string,r:Range)=>date>=r[0]&&date<=r[1]
 const label=(r:Range)=>r.map(v=>parseISO(v).toLocaleDateString(d.locale,{month:'short',year:'numeric',day:'numeric'})).filter((a,i,l)=>l.indexOf(a)===i).join(' – ')
 const name=[d.accounts.find(a=>a.id===account)?.name,d.categories.find(c=>c.id===category)?.name,intent].filter(Boolean).join(' ')
 const none='No matching records · '+label(range)
 if(intent==='streak')return result('Current '+(d.streak?.currentStreak||0)+' days · Best '+(d.streak?.bestStreak||0))
 if(intent==='goals')return result(d.goals.map(g=>g.title+' '+money(g.savedAmount)+' / '+money(g.targetAmount)).join('\n')||'No goals yet.')
 if(intent==='habits')return result(label(range)+' · '+d.habitLogs.filter(l=>l.completed&&inside(l.date,range)).length+' habit completions')
 if(intent==='bills'){
  const list=[]
  for(let m=range[0].slice(0,7);m<=range[1].slice(0,7);m=shiftMonth(m,1)){
   if(+m.slice(0,4)-Number(range[0].slice(0,4))>10)return clarify
   list.push(...occurrences(d.bills,m).filter(b=>!b.paid&&(!category||category===b.categoryId)&&(!account||account===b.accountId)&&inside(b.date,range)&&(!/upcoming/.test(q)||b.date>=today)))
  }
  return result(list.map(b=>b.date+' · '+b.title+' '+money(b.amount)).join('\n')||none)
 }
 const limits=d.categories.filter(c=>c.kind==='expense'&&c.monthlyBudget&&(!category||category===c.id))
 const rows=(r:Range)=>d.txns.filter(t=>inside(t.date,r)&&(!category||category===t.categoryId)&&(!account||account===t.accountId)&&
  (intent==='budget'?t.type==='expense'&&limits.some(c=>c.id===t.categoryId):intent==='cash flow'||intent==='savings'?t.type!=='transfer':t.type===(intent==='income'?'income':'expense')))
 const data=rows(range)
 const currencies=new Set([...data,...(other?rows(other):[]),...(/trend/.test(q)&&!dates?rows([shiftMonth(range[0].slice(0,7),-5)+'-01',range[1]]):[])].map(t=>d.accounts.find(a=>a.id===t.accountId)?.currency||d.currency))
 if(currencies.size>1)return result('Choose one account currency to compare.')
 const amount=(v:number)=>formatMoney(v,[...currencies][0]||d.currency,d.locale)
 const sum=(ts:Txn[])=>ts.reduce((n,t)=>n+Math.round(t.amount*100)*(t.type==='expense'&&['cash flow','savings'].includes(intent)?-1:1),0)/100
 const total=sum(data)
 if(intent==='budget'){
  if(currencies.size&&![...currencies].includes(d.currency))return clarify
  if(!limits.length)return result('No category limits set.')
  if(range.join()!==full(range[0].slice(0,7)).join())return clarify
  const remaining=limits.reduce((s,c)=>s+(c.monthlyBudget||0),0)-total
  return result(label(range)+' · '+amount(Math.abs(remaining))+(remaining<0?' over budget':' remaining'))
 }
 if(!data.length)return result(none)
 if(/trend/.test(q)&&!dates){
  return result(Array.from({length:6},(_,i)=>{
   const month=full(shiftMonth(range[0].slice(0,7),i-5))
   const items=rows(month)
   return label(month)+' · '+(items.length?amount(sum(items)):'No records')
  }).join('\n'))
 }
 if(intent==='largest')return result(label(range)+' · '+data.sort((a,b)=>b.amount-a.amount).slice(0,3).map(t=>(t.merchant||t.note||t.date)+' '+amount(t.amount)).join(', '))
 if(intent==='categories'||intent==='merchants'){
  const groups=new Map<string,number>()
  for(const t of data){
   const key=intent==='categories'?d.categories.find(c=>c.id===t.categoryId)?.name||'Other':t.merchant
   if(key)groups.set(key,(groups.get(key)||0)+(intent==='categories'?t.amount:1))
  }
  return result([...groups].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>k+' '+(intent==='categories'?amount(n):n+' payments')).join(', ')||none)
 }
 const line=name+' · '+label(range)+' · '+amount(total)
 if(!other)return result(line)
 const second=rows(other)
 if(!second.length)return result(line+' · No records for '+label(other))
 const [recent,old]=range[0]>=other[0]?[total,sum(second)]:[sum(second),total]
 const delta=Math.round((recent-old)*100)/100
 return result(line+' vs '+label(other)+' · '+amount(sum(second))+'\n'+(delta===0?'Unchanged':amount(Math.abs(delta))+(delta>0?' higher':' lower')+(old?' ('+Math.abs(delta/old*100).toFixed(1)+'%)':'')))
}
