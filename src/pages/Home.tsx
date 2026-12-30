import {useState} from 'react'
import {Eye,EyeOff,Menu,UserRound} from 'lucide-react'
import {useAccounts,useCategories,useTransactions,useRecurringBills,useStreakState,useGoalContributions} from '../data/useLive'
import {monthTotals,spendByCategory,netWorth} from '../lib/calc'
import {monthLabel,shiftMonth} from '../lib/date'
import {occurrences} from '../lib/occurrences'
import {formatMoney} from '../lib/money'
import {Bars,Donut} from '../components/charts'
import {usePanels} from '../components/DashboardOptions'
import type {AppPage} from '../App'

type Props={month:string;currency:string;locale:string;userName?:string;onNavigate:(p:AppPage)=>void;onOpenDrawer:()=>void;onOpenProfile:()=>void}
export function Home({month,currency,locale,userName,onNavigate:go,onOpenDrawer,onOpenProfile}:Props){
 const tx=useTransactions(),cats=useCategories(),accounts=useAccounts(),streak=useStreakState()
 const [privateMode,hide]=useState(false)
 const {order,hidden}=usePanels()
 const money=(v:number)=>privateMode?'••••':formatMoney(v,currency,locale)
 const {income,expense,net}=monthTotals(tx,month)
 const saved=useGoalContributions().filter(c=>c.date.startsWith(month)).reduce((n,c)=>n+c.amount,0)
 const spend=spendByCategory(tx,month)
 const limits=cats.filter(c=>c.kind==='expense'&&c.monthlyBudget)
 const limit=limits.reduce((n,c)=>n+c.monthlyBudget!,0)
 const used=limits.reduce((n,c)=>n+(spend.get(c.id)||0),0)
 const slices=Array.from(spend,([id,value])=>{
  const cat=cats.find(c=>c.id===id)
  return {id,value,label:cat?.name||'Other',color:cat?.color||'#268e91'}
 }).sort((a,b)=>b.value-a.value)
 const trend=Array.from({length:6},(_,i)=>{
  const key=shiftMonth(month,i-5)
  return {label:monthLabel(key,locale).slice(0,3),value:monthTotals(tx,key).expense}
 })
 const bills=useRecurringBills()
 const upcoming=[...occurrences(bills,month),...occurrences(bills,shiftMonth(month,1))].filter(b=>!b.paid).slice(0,3)
 const link=(page:AppPage,label:string)=><button className="btn btn-sm" onClick={()=>go(page)}>{label} ›</button>
 return <div className="page overview">
 <header className="row between"><button className="btn" aria-label="Menu" onClick={onOpenDrawer}><Menu/></button><strong>{monthLabel(month,locale)}</strong><button className="btn" aria-label="Profile" onClick={onOpenProfile}><UserRound/></button></header>
 <div className="dashboard-sections">
 {!hidden.includes('Balance')&&<section className="orbit" style={{order:order.indexOf('Balance')}}>
 <div className="row between">Account balance<button className="link-btn" style={{color:'inherit'}} aria-label="Toggle balance visibility" onClick={()=>hide(!privateMode)}>{privateMode?<EyeOff/>:<Eye/>}</button></div>
 <h2>{money(netWorth(accounts,tx))}</h2>
 <div className="overview-grid">{Object.entries({'Income':income,'Expenses':expense,'Net cash flow':net,'Goal savings':saved}).map(([label,value])=><div key={label}><small>{label}</small><strong>{money(value)}</strong></div>)}</div>
 </section>}
 {!hidden.includes('Shortcuts')&&<section className="zoom-tools" style={{order:order.indexOf('Shortcuts')}}>{link('transactions','View transactions')}{link('assets','View accounts')}</section>}
 {!hidden.includes('Spending')&&<section style={{order:order.indexOf('Spending')}}>
 <div className="row between"><h3>Budget</h3>{link('budgets','See all')}</div>
 {limit?<>{money(used)} of {money(limit)}<progress max={limit} value={used}/></>:<p>No category limits set</p>}
 <div className="row between"><h3>Expenses</h3>{link('charts','View report')}</div>
 {!!slices.length&&<div className="distribution"><Donut data={slices} size={106} thickness={15}/><div>{slices.slice(0,4).map(c=><div key={c.id} style={{borderLeft:'3px solid '+c.color,paddingLeft:8,marginBlock:6}}>{c.label} · {money(c.value)}</div>)}</div></div>}
 {trend.some(t=>t.value)&&!privateMode?<Bars data={trend} color="#24ad9f"/>:<p>{privateMode?'Values hidden':'No recent expenses'}</p>}
 <div className="row between"><h3>Next payments</h3>{link('bills','View bills')}</div>
 {upcoming.map(b=><p key={b.id+b.key}>{b.date} · {b.title} · {money(b.amount)}</p>)}{!upcoming.length&&'Nothing pending'}
 </section>}
 {!hidden.includes('Recent activity')&&<section style={{order:order.indexOf('Recent activity')}}><h3>Recent activity</h3>
 {tx.filter(t=>t.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt).slice(0,3).map(t=><p key={t.id}>{t.date} · {t.merchant||t.type} · {money(t.amount)}</p>)}{link('transactions','See all')}</section>}
 {!hidden.includes('Streak and rewards')&&<section style={{order:order.indexOf('Streak and rewards')}}><img className="ember" src="/ember.svg" alt=""/> {streak?.currentStreak||0} days · Best {streak?.bestStreak||0} {link('badges','Awards')}</section>}
 {!hidden.includes('Goals and habits')&&<section style={{order:order.indexOf('Goals and habits')}}>{link('goals','Savings goals')} {link('habits','Habits')}</section>}
 {!hidden.includes('Daily diary')&&<section style={{order:order.indexOf('Daily diary')}}>{link('diary','Diary')}</section>}
 {!hidden.includes('Insights')&&<section style={{order:order.indexOf('Insights')}}>{link('ai-insights','Local insights')}</section>}
 {!hidden.includes('Motivation')&&<section style={{order:order.indexOf('Motivation')}}>Small steps count, {userName||'legend'}.</section>}
 </div></div>
}
