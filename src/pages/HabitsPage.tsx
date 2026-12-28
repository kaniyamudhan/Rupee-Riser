import {DateNav,useSwipe} from '../components/DateNav'
import {Landscape} from '../components/Landscape'
import {FilePicker} from '../components/FilePicker'
import {SymbolIcon} from '../components/Symbol'
import {scheduled,weekdays} from '../lib/schedule'
import {shiftMonth,monthGrid,monthLabel} from '../lib/date'
import {db} from '../db'
import {confirmAction} from '../lib/dialog'
import { useState, useMemo, useEffect } from 'react'
import {PipCard} from '../components/PipCard'
import { StreakCard } from '../components/StreakCard'
import { useHabitLogs, useHabits } from '../data/useLive'
import { updateHabit, addHabit, deleteHabit, toggleHabitCompletion } from '../data/mutations'
import { todayISO } from '../lib/date'
import type { Habit, HabitTimeOfDay } from '../types'
import { useToast } from '../components/toast'
import { Sheet } from '../components/Sheet'

export function HabitsPage({expense,diary}:{expense:()=>void;diary:()=>void}) {
  const all=useHabits()
  const [todayStr,select]=useState(todayISO)
  const month=todayStr.slice(0,7)
  const swipe=useSwipe(month,select)
  const plan=all.filter(h=>!h.planMonth||h.planMonth===month)
  const habits=plan.filter(h=>scheduled(h,todayStr))
  const previous=all.filter(h=>h.planMonth===shiftMonth(month,-1))
  const history=useHabitLogs()
  const completed=(id:string)=>new Set(history.filter(l=>l.habitId===id&&l.completed&&l.date.startsWith(month)).map(l=>l.date)).size
  const [target,setTarget]=useState(20)
  const [days,setDays]=useState([0,1,2,3,4,5,6])
  const todayLogs = useHabitLogs(todayStr)
  const toast = useToast()

  const [editing,setEditing]=useState<Habit>()
  const [fresh,startFresh]=useState('')
  const [copying,setCopying]=useState(false)
  function editor(h?:Habit){
    setEditing(h)
    setDays(h?weekdays(h):[0,1,2,3,4,5,6])
    setTarget(h?.monthlyTarget||20)
    setAddOpen(true)
  }
  async function copyHabits(source:Habit[]){
    if(copying)return
    setCopying(true)
    try{
      await db.transaction('rw',db.habits,async()=>{
        const existing=await db.habits.filter(h=>!h.isArchived&&(!h.planMonth||h.planMonth===month)).toArray()
        const names=new Set(existing.map(h=>h.name.trim().toLowerCase()))
        for(const h of source){
          const key=h.name.trim().toLowerCase()
          if(names.has(key)||existing.some(n=>n.copiedFromHabitId===h.id))continue
          await addHabit({...h,id:undefined,copiedFromHabitId:h.id,planMonth:month})
          names.add(key)
        }
      })
      toast.show('Garden ready. Select a plant to edit this month.')
    }catch{toast.show('Could not copy the plan. Try again.')}
    finally{setCopying(false)}
  }
  const [addOpen, setAddOpen] = useState(false)
  useEffect(()=>{
    let previousDay=todayISO()
    function refresh(){
      const today=todayISO()
      if(today!==previousDay&&!addOpen){
        const old=previousDay
        previousDay=today
        select(date=>date===old?today:date)
      }
    }
    const timer=setInterval(refresh,60000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[addOpen])
  const [filterTime, setFilterTime] = useState<'all' | HabitTimeOfDay>('all')

  const logMap = useMemo(() => {
    const map = new Map<string, boolean>()
    for (const log of todayLogs) {
      map.set(log.habitId, log.completed)
    }
    return map
  }, [todayLogs])

  const completedCount = habits.filter((h) => logMap.get(h.id)).length
  const progressPct = habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0

  const filteredHabits = useMemo(() => {
    if (filterTime === 'all') return habits
    return habits.filter((h) => h.timeOfDay === filterTime || h.timeOfDay === 'anytime')
  }, [habits, filterTime])

  async function handleToggle(habit: Habit) {
    if(todayStr>todayISO())return toast.show("Future dates are for planning only.")
    const res = await toggleHabitCompletion(habit.id, todayStr)
    if (res.completed) {
      toast.show(
        res.pointsAwarded
          ? ` Completed: ${habit.name}! (+10 RR pts)`
          : ` Completed: ${habit.name}! You already earned today’s points for this habit.`
      )
    }
  }

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      <h2>Habit Garden</h2><PipCard/><div className="row"><button className="btn" onClick={expense}>+ Expense</button><button className="btn" onClick={diary}>Write in diary</button></div>
      <DateNav date={todayStr} select={select}/>
      {!plan.some(h=>h.planMonth===month)&&fresh!==month&&<section className="plant-plan">
        <SymbolIcon name="Sprout" size={38}/><h3>A new month, a new garden.</h3>
        {!!previous.length&&<><p>Continue your {monthLabel(shiftMonth(month,-1))} habits? Edit them here without changing last month.</p>
          <button className="btn btn-primary" disabled={copying} onClick={()=>copyHabits(previous)}>Yes, copy previous plan</button></>}
        <button className="btn" onClick={()=>{startFresh(month);editor()}}>Start fresh</button>
      </section>}
      {!!previous.length&&<details><summary>Choose previous habits</summary>
        {previous.map(h=><button key={h.id} className="btn" disabled={copying||plan.some(n=>n.copiedFromHabitId===h.id||n.name.trim().toLowerCase()===h.name.trim().toLowerCase())} onClick={()=>copyHabits([h])}>{h.name}</button>)}
      </details>}
      <div className="garden">{plan.map(h=>{
        const count=completed(h.id),target=h.monthlyTarget||20
        return <button type="button" key={h.id} onClick={()=>editor(h)} aria-label={"Edit habit "+h.name}><span key={count}><SymbolIcon name={count>=target?'TreeDeciduous':count>=target/2?'Flower':count?'Sprout':'Vegan'} size={38}/></span>{h.name}<br/>{count}/{target} · Edit</button>
      })}</div>

      <details><summary>Schedule · {todayStr}</summary>
      <Landscape><div className="days" key={month} {...swipe}>{monthGrid(month).map(d=>{
        const scheduledIds=all.filter(h=>scheduled(h,d.iso)).map(h=>h.id)
        const done=history.filter(l=>l.date===d.iso&&l.completed&&scheduledIds.includes(l.habitId)).length
        return <button aria-current={d.iso===todayISO()?'date':undefined} key={d.iso} data-progress={!scheduledIds.length?'off':done===scheduledIds.length?'complete':done?'partial':d.iso<todayISO()?'missed':'due'} aria-pressed={d.iso===todayStr} onClick={()=>select(d.iso)}>{d.day}<br/>{scheduledIds.length?done+'/'+scheduledIds.length:'–'}</button>
      })}</div></Landscape></details>
      <details open><summary>Reward streak and gifts</summary><StreakCard /></details>

      {/* Daily Habit Completion Progress Banner */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row between" style={{ marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{todayStr} · Scheduled habits</div>
            <div className="dim" style={{ fontSize: 12 }}>
              {completedCount} of {habits.length} completed {todayStr<todayISO()?' · '+(habits.length-completedCount)+' missed':''}
            </div>
          </div>
          <span
            style={{
              fontSize: 16,
              fontWeight: 800,
              color: progressPct === 100 ? 'var(--success-green)' : 'var(--primary-purple)'
            }}
          >
            {progressPct}%
          </span>
        </div>

        <div className="bar" style={{ height: 8, borderRadius: 4, background: 'var(--bg-card-subtle)' }}>
          <span
            style={{
              width: `${progressPct}%`,
              background: progressPct === 100 ? 'var(--success-green)' : 'linear-gradient(90deg, #397655, #A1C96D)',
              display: 'block',
              height: '100%',
              borderRadius: 4,
              transition: 'width 0.4s ease'
            }}
          />
        </div>
      </div>

      {/* 100% Habits Done Celebration Card */}
      {progressPct === 100 && habits.length > 0 && (
        <div
          className="card"
          style={{
            textAlign: 'center',
            marginBottom: 16,
            background: 'linear-gradient(135deg, rgba(39, 221, 160, 0.18) 0%, rgba(16, 172, 132, 0.25) 100%)',
            border: '1.5px solid var(--success-green)',
            borderRadius: 20,
            padding: '16px'
          }}
        >
          <img
            src="/gamified/done.png"
            alt="All Habits Done!"
            style={{ width: 140, height: 90, objectFit: 'contain', margin: '0 auto 8px' }}
          />
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--success-green)' }}>
            <SymbolIcon name="PartyPopper"/> Garden complete!
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
            Mastery unlocked! Keep this winning streak alive tomorrow!
          </div>
        </div>
      )}

      {/* Routine Filter Banners */}
      {filterTime === 'morning' && (
        <div style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}>
          <img
            src="/gamified/morning.png"
            alt="Morning Routine"
            style={{ width: '100%', height: 80, objectFit: 'cover' }}
          />
        </div>
      )}
      {filterTime === 'evening' && (
        <div style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}>
          <img
            src="/gamified/evening.png"
            alt="Evening Routine"
            style={{ width: '100%', height: 80, objectFit: 'cover' }}
          />
        </div>
      )}

      <div className="section-head">
        <div>
          <h2>Build your routine</h2>
          <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
            Add a habit to your daily checklist.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => editor()}
          style={{ flexShrink: 0 }}
        >
          + Add Habit
        </button>
      </div>

      {/* Routine Tabs */}
      <div style={{ marginBottom: 12 }}>
        <div className="filter-bar" style={{ padding: '4px 0 12px', margin: 0 }}>
          {(['all', 'morning', 'afternoon', 'evening'] as const).map((t) => (
            <button
              key={t}
              className={`chip ${filterTime === t ? 'selected' : ''}`}
              onClick={() => setFilterTime(t)}
            >
              {t === 'all' ? 'All Routines' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Habit Items */}
      {filteredHabits.length === 0 ? (
        <div className="card empty">
          <span className="big"><SymbolIcon name="Sprout"/></span>
          No habits configured for this routine.
          <br />
          Tap "+ Add Habit" to build your daily rituals.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredHabits.map((h) => {
            const isDone = !!logMap.get(h.id)
            return (
              <div
                key={h.id}
                className={`habit-item ${isDone ? 'completed' : ''}`}
                onClick={() => handleToggle(h)}
                style={{ cursor: 'pointer' }}
              >
                <button
                  className="habit-checkbox"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleToggle(h)
                  }}
                  aria-label={`Mark ${h.name} as ${isDone ? 'incomplete' : 'complete'}`}
                >
                  {isDone&&<SymbolIcon name="Check"/>}
                </button>

                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 'var(--radius-md)',
                    background: `${h.color}18`,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 20,
                    flexShrink: 0,
                    overflow: 'hidden'
                  }}
                >
                  {h.imageUrl ? (
                    <img
                      src={h.imageUrl}
                      alt={h.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        ;(e.target as HTMLElement).style.display = 'none'
                      }}
                    />
                  ) : (
                    <span><SymbolIcon name={h.icon}/></span>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 750,
                      fontSize: 15,
                      textDecoration: isDone ? 'line-through' : 'none',
                      color: isDone ? 'var(--text-secondary)' : 'var(--text-primary)'
                    }}
                  >
                    {h.name}
                  </div>
                  {h.description && (
                    <div className="dim" style={{ fontSize: 12 }}>
                      {h.description}
                    </div>
                  )}
                </div>

                <div className="row" style={{ gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  {isDone && (
                    <SymbolIcon name="CircleCheck" size={22}/>
                  )}
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#FF9F43',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <SymbolIcon name="Flame"/> {h.currentStreak}d
                  </span>
                  <button
                    className="link-btn"
                    style={{ color: 'var(--text-secondary)', padding: '2px 4px' }}
                    onClick={async (e) => {
                      e.stopPropagation()
                      if (await confirmAction(`Delete habit "${h.name}"?`)) {
                        await deleteHabit(h.id)
                        toast.show('Habit deleted')
                      }
                    }}
                    title="Delete habit"
                  >
                    <SymbolIcon name="X"/>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {addOpen && (
        <AddHabitSheet initial={editing}
          schedule={<><label>Monthly target <input className="input" required type="number" min="1" max="31" value={target} onChange={e=>setTarget(+e.target.value)}/></label>
          <div className="days" key={month} {...swipe}>{'SMTWTFS'.split('').map((d,i)=><button type="button" key={i} aria-pressed={days.includes(i)} onClick={()=>setDays(days.includes(i)?days.length>1?days.filter(n=>n!==i):days:[...days,i])}>{d}</button>)}</div></>}
          onClose={() => setAddOpen(false)}
          onAdd={async (input) => {
            const changes={...input,monthlyTarget:target,weekdays:days}
            if(editing)await updateHabit(editing.id,changes)
            else await addHabit({...changes,planMonth:month})
            toast.show(editing?'Habit updated':'Habit created!')
            setAddOpen(false)
          }}
        />
      )}
    </div>
  )
}

function AddHabitSheet({schedule,initial,
  onClose,
  onAdd
}: {
  initial?:Habit
  schedule:React.ReactNode
  onClose: () => void
  onAdd: (input: {
    name: string
    description?: string
    icon: string
    color: string
    imageUrl?: string
    frequency: 'daily'
    timeOfDay: HabitTimeOfDay
    reminderTime?: string
  }) => Promise<void>
}) {
  const [name, setName] = useState(initial?.name??'')
  const [description, setDescription] = useState(initial?.description??'')
  const [icon, setIcon] = useState(initial?.icon??'Star')
  const [color, setColor] = useState(initial?.color??'#397655')
  const [imageUrl, setImageUrl] = useState<string | undefined>(initial?.imageUrl??undefined)
  const [timeOfDay, setTimeOfDay] = useState<HabitTimeOfDay>(initial?.timeOfDay??'morning')
  const feedback=useToast()
  const [iconSearch, setIconSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'icons' | 'upload'>('icons')

  const ICON_GROUPS = [
    { label: 'Wellness', icons: ['Droplet', 'Activity', 'Flower2', 'Salad', 'Zap', 'Bed', 'Pill', 'Apple'] },
    { label: 'Productivity', icons: ['BookOpen', 'Wallet', 'Target', 'Laptop', 'PenTool', 'Timer', 'Brain'] },
    { label: 'Lifestyle', icons: ['Star', 'Sprout', 'Sun', 'Footprints', 'Bike', 'CupSoda', 'ShowerHead'] }
  ]

  const COLORS = ['#397655', '#22C55E', '#FF9F43', '#55A58E', '#F472B6', '#14B8A6', '#FFB800']

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      feedback.show('Please upload a valid image file.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      feedback.show('Image size exceeds 2MB limit. Please choose a smaller image.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const src = event.target?.result as string
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const size = 320
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const crop=Math.min(img.naturalWidth,img.naturalHeight)
          ctx.drawImage(img,(img.naturalWidth-crop)/2,(img.naturalHeight-crop)/2,crop,crop,0,0,size,size)
          setImageUrl(canvas.toDataURL('image/jpeg', 0.88))
        }
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await onAdd({
      name: name.trim(),
      description: description.trim() || undefined,
      icon,
      color,
      imageUrl,
      frequency: 'daily',
      timeOfDay
    })
  }

  return (
    <Sheet title={initial?"Edit habit":"New Daily Habit"} onClose={onClose}>
      {initial&&!initial.planMonth&&<p>This older habit is shared across months. Edits apply to every month.</p>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="label">Habit Name</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Drink 8 glasses of water"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="label">Description (Optional)</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Keep a water bottle at desk"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Routine / Time of Day</label>
          <div className="seg">
            {(['morning', 'afternoon', 'evening', 'anytime'] as HabitTimeOfDay[]).map((t) => (
              <button
                type="button"
                key={t}
                className={timeOfDay === t ? 'active' : ''}
                onClick={() => setTimeOfDay(t)}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Habit Artwork Selection: Built-in Icons vs Custom Upload */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <label className="label" style={{ margin: 0 }}>Habit Icon / Artwork</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`chip ${activeTab === 'icons' ? 'selected' : ''}`}
                onClick={() => setActiveTab('icons')}
                style={{ fontSize: 11, padding: '3px 8px' }}
              >
                Built-in Icons
              </button>
              <button
                type="button"
                className={`chip ${activeTab === 'upload' ? 'selected' : ''}`}
                onClick={() => setActiveTab('upload')}
                style={{ fontSize: 11, padding: '3px 8px' }}
              >
                Custom Photo
              </button>
            </div>
          </div>

          {activeTab === 'upload' ? (
            <div
              style={{
                border: '1.5px dashed var(--border)',
                borderRadius: 14,
                padding: '14px',
                textAlign: 'center',
                background: 'var(--bg-card-subtle)'
              }}
            >
              {imageUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <img
                    src={imageUrl}
                    alt="Custom Habit Preview"
                    style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover', border: '2px solid var(--primary-purple)' }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => setImageUrl(undefined)}
                    style={{ fontSize: 11, padding: '4px 8px' }}
                  >
                    Remove Photo
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 22, marginBottom: 4 }}><SymbolIcon name="Camera"/></div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Upload Custom Habit Photo
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '4px 0 8px' }}>
                    JPG, PNG or WebP under 2MB.
                  </div>
                  <FilePicker title="Choose artwork" hint="JPG, PNG or WebP · 2 MB" accept="image/png,image/jpeg,image/webp" onChange={handleFileSelect}/>
                </div>
              )}
            </div>
          ) : (
            <div>
              <input
                type="text"
                className="input"
                placeholder="Search icons (e.g. water, run, book)..."
                value={iconSearch}
                onChange={(e) => setIconSearch(e.target.value)}
                style={{ width: '100%', fontSize: 12, padding: '6px 10px', marginBottom: 8 }}
              />

              <div style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {ICON_GROUPS.map((grp) => {
                  const filtered = grp.icons.filter((ic) => !iconSearch || ic.toLowerCase().includes(iconSearch.toLowerCase()))
                  if (filtered.length === 0) return null
                  return (
                    <div key={grp.label}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>
                        {grp.label}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {filtered.map((ic) => (
                          <button
                            type="button"
                            key={ic} aria-label={ic} aria-pressed={icon===ic&&!imageUrl}
                            onClick={() => {
                              setIcon(ic)
                              setImageUrl(undefined)
                            }}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 'var(--radius-md)',
                              fontSize: 18,
                              background: icon === ic && !imageUrl ? 'var(--primary-soft)' : 'var(--bg-card-subtle)',
                              border: icon === ic && !imageUrl ? '2px solid var(--primary-purple)' : '1px solid var(--border-subtle)',
                              cursor: 'pointer'
                            }}
                          >
                            <SymbolIcon name={ic}/>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="label">Select Color</label>
          <div style={{ display: 'flex', gap: 10 }}>
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 'var(--radius-full)',
                  background: c,
                  border: color === c ? '3px solid #FFFFFF' : 'none',
                  boxShadow: color === c ? '0 0 0 2px var(--primary-purple)' : 'none',
                  cursor: 'pointer'
                }}
              />
            ))}
          </div>
        </div>

        {schedule}<button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          {initial?"Save changes":"Save Habit"}
        </button>
      </form>
    </Sheet>
  )
}
