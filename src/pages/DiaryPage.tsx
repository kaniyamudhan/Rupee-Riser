import {Dictate} from '../components/Dictate'
import {DateNav,useSwipe} from '../components/DateNav'
import {Landscape} from '../components/Landscape'
import {useEffect,useRef,useState} from 'react'
import {useDiaryNotes,useVaultDocs} from '../data/useLive'
import {saveDiaryNote,deleteDiaryNote} from '../data/mutations'
import {todayISO,monthGrid,monthLabel} from '../lib/date'
import {uid} from '../lib/id'
import {confirmAction} from '../lib/dialog'
import type {DailyDiaryNote,DiaryMood} from '../types'

const moods: DiaryMood[]=['super','happy','neutral','tired','stressed']
type Draft=Parameters<typeof saveDiaryNote>[0]
function blank(date:string):Draft{return {date,id:uid('dry'),body:''}}
export function DiaryPage(){
  const notes=useDiaryNotes()
  const docs=useVaultDocs()
  const [today,clock]=useState(todayISO)
  const [draft,display]=useState(()=>blank(today))
  const [status,label]=useState('')
  const [search,query]=useState('')
  const {date,id}=draft
  const month=date.slice(0,7)
  const swipe=useSwipe(month,open)
  const marked=new Set(notes.map(n=>n.date))
  const entries=notes.filter(n=>n.date===date)
  const editor=useRef<HTMLTextAreaElement>(null)
  const current=useRef(draft)
  const pending=useRef<Draft>()
  const timer=useRef<number>()
  const chain=useRef(Promise.resolve(true))
  function flush(){
    clearTimeout(timer.current)
    const snapshot=pending.current
    if(!snapshot)return chain.current
    pending.current=undefined
    chain.current=chain.current.then(async()=>{
      try{
        await saveDiaryNote(snapshot)
        if(current.current===snapshot)label('Saved')
        return true
      }catch{
        if(current.current===snapshot){pending.current=snapshot;label('Save failed • Try again')}
        return false
      }
    })
    return chain.current
  }
  function edit(change:Partial<Draft>){
    const next={...current.current,...change}
    current.current=next
    display(next)
    pending.current=next.body.trim()?next:undefined
    label(pending.current?'Saving…':'Write a note to save')
    clearTimeout(timer.current)
    if(pending.current)timer.current=window.setTimeout(flush,450)
  }
  async function open(day:string,entry?:DailyDiaryNote){
    const previous=current.current
    if(!await flush() || current.current!==previous)return
    if(entry?.id===previous.id)return
    current.current=entry?{...entry,date:day}:blank(day)
    display(current.current)
    label(entry?'Saved':'')
    query('')
  }
  useEffect(()=>{
    let last=todayISO()
    const tick=()=>{
      const day=todayISO()
      if(document.hidden)void flush()
      if(day!==last){
        if(current.current.date===last)void open(day)
        last=day;clock(day)
      }
    }
    const interval=setInterval(tick,10000)
    document.addEventListener('visibilitychange',tick)
    window.addEventListener('pagehide',flush)
    return ()=>{clearInterval(interval);document.removeEventListener('visibilitychange',tick);window.removeEventListener('pagehide',flush);void flush()}
  },[])
  return <div className="page cottage journal">
    <h2>Diary Cottage</h2>
    <DateNav date={date} select={open} label="Diary date"/>
    <details><summary>{monthLabel(month)} · Calendar</summary>
      <Landscape><div className="days" key={month} {...swipe}>{'SMTWTFS'.split('').map((c,i)=><b key={i}>{c}</b>)}
      {monthGrid(month).map(d=><button aria-current={d.iso===todayISO()?'date':undefined} key={d.iso} aria-label={d.iso} aria-pressed={date===d.iso} onClick={()=>open(d.iso)}>{d.day}{marked.has(d.iso)?' •':''}</button>)}</div></Landscape>
    </details>

    <section className="card notebook" key={date+id}>
      <small>{new Date(date+"T12:00").toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"})}</small>
      <input aria-label="Entry title" className="input" placeholder="Optional title" value={draft.title||''} onChange={e=>edit({title:e.target.value})}/>
      <textarea ref={editor} aria-label="Diary entry" className="input" rows={5} placeholder="What will you remember about this day?" value={draft.body} onChange={e=>edit({body:e.target.value})}/>
      <Dictate key={id+date} insert={text=>{
        if(current.current.id!==id||current.current.date!==date)return
        const pos=editor.current?.selectionStart??draft.body.length
        const before=draft.body.slice(0,pos),after=draft.body.slice(pos)
        const prefix=before+(/\S$/.test(before)?' ':'')+text
        edit({body:prefix+(/^\S/.test(after)?' ':'')+after})
        editor.current?.focus()
        queueMicrotask(()=>editor.current?.setSelectionRange(prefix.length,prefix.length))
      }}/>
      <select aria-label="Mood" value={draft.mood||''} onChange={e=>edit({mood:e.target.value as DiaryMood||undefined})}><option value="">Mood</option>{moods.map(m=><option key={m}>{m}</option>)}</select>
      <details><summary>Tags</summary>
        <input className="input" placeholder="Tags" value={draft.tags||''} onChange={e=>edit({tags:e.target.value})}/>
      </details>
      <div className="row between"><span role="status">{status}</span><button className="btn btn-primary" disabled={!draft.body.trim()} onClick={()=>open(date)}>Save & new entry</button></div>
    </section>
    {!entries.length&&<p>No entries for {date} yet.</p>}
    {entries.map(n=><article className="card" key={n.id}>
      <strong>{n.title||'Journal entry'} · {n.mood}</strong><p style={{whiteSpace:'pre-wrap'}}>{n.body}</p>
      <small>{n.tags} {docs.find(d=>d.id===n.documentId)?.title}</small>
      <button className="btn" onClick={()=>open(date,n)}>Edit</button>
      <button className="btn" onClick={async()=>{
        if(!await confirmAction('Permanently delete '+(n.title||'this note')+' from '+date+'?'))return
        if(!await flush())return
        await deleteDiaryNote(n.id)
        if(n.id===id)await open(date)
      }}>Delete</button>
    </article>)}
    <details><summary>Bookshelf · Search all dates and recover undated notes</summary>
      <input className="input" placeholder="Search history" value={search} onChange={e=>query(e.target.value)}/>
      {notes.filter(n=>[n.title,n.body,n.tags,n.date].join(' ').toLowerCase().includes(search.toLowerCase())).map(n=>
        <button key={n.id} className="btn" onClick={()=>open(n.date||date,n)}>{n.date||'Undated • Edit on '+date} · {(n.title||n.body).slice(0,38)}</button>)}
    </details>
  </div>
}
