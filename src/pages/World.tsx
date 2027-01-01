import {useTransactions} from '../data/useLive'
import {formatMoney} from '../lib/money'
import {Sunrise,Sun,Sunset,Moon} from 'lucide-react'
import {createPortal} from 'react-dom'
import {Valley} from '../components/Valley'
import {useEffect,useState} from 'react'
import {SymbolIcon} from '../components/Symbol'
import {scheduled} from '../lib/schedule'
import {db} from '../db'
import {useLiveQuery} from 'dexie-react-hooks'
import type {AppPage} from '../App'
import {useAppSettings} from '../theme'
import {useDiaryNotes,useGoals,useHabitLogs,useHabits,usePointTransactions} from '../data/useLive'
import {todayISO} from '../lib/date'
const places=[
 ['transactions','Transactions','#308882'],['goals','Goal Mountain','#5c987b'],
 ['habits','Habit Garden','#77a53c'],['assets','Savings Vault','#579da8'],
 ['diary','Diary Cottage','#bf6747'],['badges','Achievement Palace','#d99232'],
 ['vault','Document Library','#347874'],['settings','Personal Home','#e18251']
] as const
function Landmark({i,color}:{i:number;color:string}){
  return <svg aria-hidden="true" viewBox="0 0 120 86">
    <ellipse cx="60" cy="74" rx="54" ry="10" fill="#376448" opacity=".28"/>
    <ellipse cx="60" cy="70" rx="50" ry="10" fill="#e9cd82"/>
    {i===1?<><path fill="#7c9389" d="M8 71L36 24 49 42 74 8 112 71Z"/><path fill="#537e74" d="M74 8L64 71H112Z"/><path fill="#fff" d="M53 37L74 8 94 41 77 32 67 43 65 32Z"/><path d="M52 73Q84 62 62 56L71 47" fill="none" stroke="#ffd881" strokeWidth="5"/></>:
    i===2?<>{[28,60,92].map((x,k)=><g transform={'translate('+x+' '+(k===1?0:9)+')'} key={x}><path d="M-15 46H15L11 64H-10Z" fill="#bb603a"/><path d="M0 49V22" stroke="#337652" strokeWidth="5"/><path d="M0 44Q-25 42-18 26Q0 26 0 44Q18 44 19 24Q3 26 0 44" fill="#458749"/><circle cy="17" r="13" fill={['#ed9167','#fff9e3','#ffc24a'][k]}/><circle cy="17" r="6" fill="#e69c32"/></g>)}</>:
    <>
    <path fill="#c58a4d" d="M17 34H103V69L87 77H17Z"/>
    <path fill="#ffedbd" d="M17 34H87V74H17Z"/>
    <path fill={color} d="M6 38L37 9H77L114 38V44H6Z"/>
    <path fill="#502c27" opacity=".25" d="M60 9H77L114 38H92Z"/>
    <path d="M8 38H112" stroke="#ffcc69" strokeWidth="5" strokeLinecap="round"/>
    {i===0||i===6?<>{[26,43,60,77].map(x=><path key={x} d={'M'+x+' 44v26'} stroke="#c99c61" strokeWidth="8"/>)}</>:
    <><path d="M41 74V57A11 11 0 0 1 63 57V74" fill="#7f5036"/><path d="M23 55H35M70 55H82" stroke="#61aaa8" strokeWidth="13"/></>}
    {i===5&&[17,95].map(x=><g key={x}><rect x={x-7} y="24" width="17" height="47" fill="#ffcd61"/><path d={'M'+(x-11)+' 25l12-25 12 25Z'} fill="#bc5335"/></g>)}
    {i===3&&<circle cx="52" cy="54" r="22" fill="#326678" stroke="#77bfbd" strokeWidth="6"/>}
    <circle cx="52" cy={i===3?54:25} r="12" fill="#ffbf40" stroke="#ffe894" strokeWidth="3"/>
    <text x="52" y={i===3?60:31} textAnchor="middle" fontSize="17" fontWeight="bold" fill="#7d4122">{['✦','','','✦','D','R','L','H'][i]}</text>
    </>}
  </svg>
}
export function World({tour,go,menu,dashboard,add,voice,profile}:{tour:boolean;go:(p:AppPage)=>void;menu:()=>void;dashboard:()=>void;add:()=>void;voice:()=>void;profile:()=>void}){
  const {settings:s}=useAppSettings()
  const tamil=s.locale==='ta-IN'
  const labels=['நிதி','இலக்கு','பழக்கம்','சேமிப்பு','நாட்குறிப்பு','சாதனைகள்','ஆவணங்கள்','அமைப்புகள்']
  const count=useLiveQuery(()=>db.events.where('state').anyOf('Review','Duplicate').count(),[],0)
  const [clock,tick]=useState(()=>new Date())
  useEffect(()=>{
    const refresh=()=>{if(!document.hidden)tick(new Date())}
    const timer=setInterval(refresh,60000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[])
  const date=todayISO(),hour=clock.getHours()
  const [step,move]=useState(()=>localStorage.getItem('tour.v1')?3:0)
  const active=tour&&step<3
  const tips=[
    ['.money-overview','Financial dashboard','Check balances and monthly spending.'],
    ['.land button','Transactions','Tap here to see income and expenses.'],
    ['.world aside .btn-primary','Add expense','Record a payment here or use Voice & text.']
  ]
  const finish=()=>{localStorage.setItem('tour.v1','done');move(3)}
  useEffect(()=>{
    if(!active)return
    const target=document.querySelector<HTMLElement>(tips[step][0])
    const popup=document.querySelector<HTMLElement>('.tour')
    if(!target||!popup)return
    function place(){
      if(!target||!popup)return
      const box=target.getBoundingClientRect()
      const x=box.left+box.width/2
      const left=Math.max(10,Math.min(x-popup.offsetWidth/2,innerWidth-popup.offsetWidth-10))
      const above=box.bottom+popup.offsetHeight+100>innerHeight
      popup.dataset.above=String(above)
      popup.style.left=left+'px'
      popup.style.top=(above?box.top-popup.offsetHeight-18:box.bottom+18)+'px'
      popup.style.setProperty('--pointer',x-left+'px')
    }
    target.classList.add('tour-target')
    target.scrollIntoView({block:'center',behavior:'instant'})
    place()
    window.addEventListener('resize',place)
    window.addEventListener('scroll',place,true)
    return ()=>{
      target.classList.remove('tour-target')
      window.removeEventListener('resize',place)
      window.removeEventListener('scroll',place,true)
    }
  },[active,step])
  const tx=useTransactions().filter(t=>t.date.startsWith(date.slice(0,7))&&t.date<=date)
  const sum=(kind:string)=>formatMoney(tx.reduce((n,t)=>t.type===kind?n+t.amount:n,0),s.currency,s.locale)
  const sky=hour<5||hour>=19?'night':hour<8?'dawn':hour>=17?'sunset':'day'
  const SkyIcon={dawn:Sunrise,day:Sun,sunset:Sunset,night:Moon}[sky]
  const logs=useHabitLogs(date),habits=useHabits().filter(h=>scheduled(h,date))
  const done=habits.filter(h=>logs.some(l=>l.completed&&l.habitId===h.id)).length
  const journal=useDiaryNotes(date).length
  const finished=useGoals().filter(g=>g.savedAmount>=g.targetAmount).length
  const xp=usePointTransactions().reduce((v,p)=>v+(p.type==='credit'&&!p.reason.startsWith('Recorded transaction:')?p.points:0),0)
  return <section className={'world'+(s.noXP?'':' levels')}>
    <header><button aria-label="Open menu" onClick={menu}><img className="world-brand" src="/logo.png" alt="Rupee Raiser"/><SymbolIcon name="Menu" size={13}/></button>
      <div><small>{tamil?'வணக்கம்':'Good '+(hour<12?'morning':hour<17?'afternoon':'evening')}</small>
      <h2>{s.userName||'Explorer'}</h2></div>
      {!s.noXP&&<button className="level" onClick={()=>go('badges')}><SymbolIcon name="Star"/> Lv {1+Math.floor(xp/100)}</button>}
      <button aria-label="Profile" onClick={profile}>{s.avatarUrl?.startsWith('data:image/')?<img src={s.avatarUrl} alt=""/>:<SymbolIcon name={s.avatarUrl||"UserRound"} size={22}/>}</button>
    </header>
    {active&&createPortal(<div key={step} className="tour" role="region" aria-label="Quick tour" onClick={e=>{if(e.target===e.currentTarget)finish()}}>
      <strong>{step+1}/3 · {tips[step][1]}</strong><p>{tips[step][2]}</p>
      <button className="btn" onClick={finish}>Skip tour</button>
      <button className="btn btn-primary" onClick={()=>step===2?finish():move(step+1)}>{step===2?'Finish':'Next →'}</button>
    </div>,document.body)}
    <button aria-label="Financial dashboard" className="money-overview" data-sky={sky} onClick={dashboard}>
      <strong>Financial dashboard →</strong><SkyIcon className="sky-symbol" size={36} aria-hidden="true"/><small>This month</small>
      <span>Income<b>{sum('income')}</b></span><span>Spent<b>{sum('expense')}</b></span>
    </button>

    <div className="land"  data-sky={sky}><Valley/><i key={sky} aria-hidden="true" className="orb"/>{places.map(([page,label,color],i)=>
      <button aria-label={tamil?labels[i]:label} key={page} onClick={()=>go(page)}>
        <Landmark i={i} color={color}/>
        <span>{tamil?labels[i]:label}</span>
        {i===1&&finished>0?<b><SymbolIcon name="Flag"/> {finished}</b>:i===2&&done>0?<b><SymbolIcon name="Leaf"/> {done}</b>:i===4&&journal>0?<b><SymbolIcon name="BookOpen"/> {journal}</b>:null}
      </button>)}</div>
    <aside><h2>{tamil?'இன்று':'Today'}</h2><button className="btn" onClick={()=>go('habits')}>{habits.length?done+' of '+habits.length+' habits complete':'Plant a habit'} →</button>
      <button className="btn btn-primary" onClick={add}>{tamil?'＋ செலவு':'＋ Add expense'}</button>

      <button className="btn" onClick={()=>go('inbox')}>Smart Inbox · {count}</button>
      <button className="btn" onClick={voice}>Voice & text</button>
      <button className="btn" onClick={()=>go('calendar')}>Calendar</button>
    </aside>
  </section>
}
