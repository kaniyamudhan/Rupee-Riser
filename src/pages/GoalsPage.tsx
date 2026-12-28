import {FilePicker} from '../components/FilePicker'
import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useState } from 'react'
import { useGoalContributions, useGoals } from '../data/useLive'
import { updateGoal,addGoal, addGoalContribution, deleteGoal } from '../data/mutations'
import { formatMoney } from '../lib/money'
import { todayISO } from '../lib/date'
import type { Goal } from '../types'
import { useToast } from '../components/toast'
import { Sheet } from '../components/Sheet'

interface Props {
  currency: string
  locale: string
}

export function GoalsPage({ currency, locale }: Props) {
  const goals = useGoals()
  const toast = useToast()

  const [editing,edit]=useState<Goal>()
  const [addOpen, setAddOpen] = useState(false)
  const [contributeGoal, setContributeGoal] = useState<Goal | null>(null)

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0)
  const totalSaved = goals.reduce((s, g) => s + g.savedAmount, 0)
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      {/* Gamified Goals Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 16px',
          marginBottom: 14,
          background: 'var(--bg-card)',
          border: '1px solid rgba(184, 134, 63, 0.25)',
          borderRadius: 20
        }}
      >
        <img
          src="/gamified/goal.png"
          alt="Goal Quest"
          style={{ width: 56, height: 56, objectFit: 'contain', flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
            Savings Quests & Targets
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
            Every deposit brings you closer to your milestone dreams!
          </div>
        </div>
      </div>

      {/* Overview Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #397655 0%, #235442 100%)',
          color: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 22px',
          marginBottom: 18,
          boxShadow: '0 12px 32px rgba(62, 119, 84, 0.3)'
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, textTransform: 'uppercase' }}>
          Total Savings Progress
        </div>
        <div style={{ fontSize: 32, fontWeight: 800, margin: '6px 0 12px', fontVariantNumeric: 'tabular-nums' }}>
          {formatMoney(totalSaved, currency, locale)}
          <span style={{ fontSize: 16, opacity: 0.8, fontWeight: 600 }}>
            {' '}
            of {formatMoney(totalTarget, currency, locale)}
          </span>
        </div>

        <div className="bar" style={{ height: 10, background: 'rgba(255,255,255,0.25)', borderRadius: 5 }}>
          <span
            style={{
              width: `${overallPct}%`,
              background: 'linear-gradient(90deg, #A1C96D 0%, #22C55E 100%)',
              display: 'block',
              height: '100%',
              borderRadius: 5
            }}
          />
        </div>

        <div className="row between" style={{ marginTop: 8, fontSize: 12, opacity: 0.9 }}>
          <span>{overallPct}% Achieved</span>
          <span>{formatMoney(Math.max(0, totalTarget - totalSaved), currency, locale)} Remaining</span>
        </div>
      </div>

      <div className="section-head">
        <h2>Your Savings Goals</h2>
        <button className="btn btn-sm btn-primary" onClick={() => setAddOpen(true)}>
          + New Goal
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="card empty" style={{ textAlign: 'center', padding: '36px 16px' }}>
          <img
            src="/gamified/notyetgoaladded.png"
            alt="No goals added yet"
            style={{ width: 140, height: 95, objectFit: 'contain', margin: '0 auto 12px' }}
          />
          <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-primary)' }}>
            No savings goals yet!
          </div>
          <div className="dim" style={{ fontSize: 12, marginTop: 4 }}>
            Set a target for an emergency fund, travel, vehicle, or electronics!
          </div>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => setAddOpen(true)}
            style={{ marginTop: 14 }}
          >
            + Create Your First Goal
          </button>
        </div>
      ) : (
        goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0
          const remaining = Math.max(0, g.targetAmount - g.savedAmount)
          const isDone = g.savedAmount >= g.targetAmount

          return (
            <div key={g.id} className="goal-card">
              {isDone && (
                <div style={{ textAlign: 'center', marginBottom: 10 }}>
                  <img
                    src="/gamified/victory.png"
                    alt="Victory!"
                    style={{ width: 140, height: 46, objectFit: 'contain', margin: '0 auto' }}
                  />
                </div>
              )}
              <div className="row between">
                <div className="row" style={{ gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 'var(--radius-md)',
                      background: `${g.color}1A`,
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 22,
                      overflow: 'hidden'
                    }}
                  >
                    {g.imageUrl ? (
                      <img
                        src={g.imageUrl}
                        alt={g.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          ;(e.target as HTMLImageElement).src = '/gamified/waiting-for-goal.png'
                        }}
                      />
                    ) : (
                      <SymbolIcon name={g.icon} size={26}/>
                    )}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{g.title}</div>
                    <div className="dim" style={{ fontSize: 12 }}>
                      {g.category} {g.targetDate && `· Target: ${g.targetDate}`}
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    background: isDone ? 'var(--success-soft)' : 'var(--primary-soft)',
                    color: isDone ? 'var(--success-green)' : 'var(--primary-purple)'
                  }}
                >
                  {isDone ? ' Target Reached!' : `${pct}%`}
                </span>
              </div>

              <div className="trail"><span style={{left:pct+'%'}}><SymbolIcon name="Flag"/></span></div>
              <div className="goal-progress-bar">
                <div
                  className="goal-progress-fill"
                  style={{
                    width: `${pct}%`,
                    background: isDone ? 'var(--success-green)' : `linear-gradient(90deg, ${g.color}, #A1C96D)`
                  }}
                />
              </div>

              <div className="row between" style={{ fontSize: 13, marginBottom: 12 }}>
                <span style={{ fontWeight: 750 }}>{formatMoney(g.savedAmount, currency, locale)} saved</span>
                <span className="dim">
                  {isDone ? 'Goal Complete!' : `${formatMoney(remaining, currency, locale)} left`}
                </span>
              </div>

              {g.notes && (
                <div className="dim" style={{ fontSize: 12, marginBottom: 12, fontStyle: 'italic' }}>
                  "{g.notes}"
                </div>
              )}

              <div className="row between">
                <button
                  className="btn btn-sm btn-outline"
                  onClick={async () => {
                    if (await confirmAction(`Delete goal "${g.title}"?`)) {
                      await deleteGoal(g.id)
                      toast.show('Goal deleted')
                    }
                  }}
                  style={{ color: 'var(--error-red)', borderColor: 'var(--border-subtle)' }}
                >
                  Delete
                </button>
                <button className="btn" onClick={()=>{edit(g);setAddOpen(true)}}>Edit</button>

                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => setContributeGoal(g)}
                  style={{ padding: '8px 16px' }}
                >
                  + Add Savings
                </button>
              </div>
            </div>
          )
        })
      )}

      {addOpen && (
        <AddGoalSheet goal={editing}
          onClose={() => {edit(undefined);setAddOpen(false)}}
          onAdd={async (input) => {
            if(editing)await updateGoal(editing.id,{...input,isCompleted:editing.savedAmount>=input.targetAmount})
            else await addGoal(input)
            toast.show('Goal saved')
            edit(undefined)
            setAddOpen(false)
          }}
        />
      )}

      {contributeGoal && (
        <ContributeGoalSheet
          goal={contributeGoal}
          currency={currency}
          locale={locale}
          onClose={() => setContributeGoal(null)}
          onContribute={async (amount, note) => {
            await addGoalContribution(contributeGoal.id, amount, todayISO(), note)
            toast.show(`Progress updated for ${contributeGoal.title}`)
            setContributeGoal(null)
          }}
        />
      )}
    </div>
  )
}

function AddGoalSheet({goal,
  onClose,
  onAdd
}: {
  onClose: () => void
  goal?:Goal
  onAdd: (input: {
    title: string
    targetAmount: number
    category: string
    targetDate?: string
    color: string
    icon: string
    imageUrl?: string
    notes?: string
  }) => Promise<void>
}) {
  const [title, setTitle] = useState(goal?.title||'')
  const [targetAmount, setTargetAmount] = useState(goal?String(goal.targetAmount):'')
  const custom=goal?.category&&!['Safety','Vehicle','Gadgets','Travel','Home','Education','Other'].includes(goal.category)?goal.category:''
  const [category,setCategory]=useState(custom?'Other':goal?.category||'Safety')
  const [purpose,setPurpose]=useState(custom)
  const [targetDate, setTargetDate] = useState(goal?.targetDate||'')
  const [icon, setIcon] = useState(goal?.icon||'Target')
  const [color, setColor] = useState(goal?.color||'#367765')
  const [imageUrl, setImageUrl] = useState<string | undefined>(goal?.imageUrl)
  const [notes, setNotes] = useState(goal?.notes||'')
  const feedback=useToast()
  const [iconSearch, setIconSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'icons' | 'upload'>('icons')

  const ICON_GROUPS = [
    { label: 'Popular', icons: ['Target', 'Car', 'Laptop', 'Plane', 'House', 'Gem', 'GraduationCap', 'Umbrella', 'TrendingUp', 'Rocket'] },
    { label: 'Finance', icons: ['Banknote', 'CreditCard', 'WalletCards', 'Coins', 'Landmark', 'Gem', 'Shield', 'ChartColumn'] },
    { label: 'Vehicle', icons: ['Car', 'Gauge', 'CarFront', 'Bike', 'Truck', 'Route'] },
    { label: 'Tech & Gadgets', icons: ['Laptop', 'Smartphone', 'Headphones', 'Camera', 'Monitor', 'Gamepad2', 'Watch'] },
    { label: 'Travel & Trips', icons: ['Plane', 'Umbrella', 'Tent', 'Earth', 'MountainSnow', 'TrainFront'] },
    { label: 'Home & Living', icons: ['House', 'Sofa', 'HousePlus', 'Baby', 'Dog', 'Gift'] }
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
        const size = 240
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
    const amount = Number(targetAmount.replace(',', '.'))
    if (!title.trim() || !amount || amount <= 0) return
    await onAdd({
      title: title.trim(),
      targetAmount: amount,
      category:category==='Other'?purpose.trim():category,
      targetDate: targetDate || undefined,
      color,
      icon,
      imageUrl,
      notes: notes.trim() || undefined
    })
  }

  return (
    <Sheet title={goal?'Edit goal':'Create Savings Goal'} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="label">Goal Title</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Dream Car, Emergency Fund"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="label">Target Amount</label>
          <input
            className="input"
            style={{ width: '100%', fontSize: 18, fontWeight: 700 }}
            type="number"
            placeholder="50000"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label">Category</label>
          <select
            className="input"
            style={{ width: '100%' }}
            aria-label="Goal category" value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="Safety">Safety & Emergency</option>
            <option value="Vehicle">Vehicle / Car / Bike</option>
            <option value="Gadgets">Gadgets & Tech</option>
            <option value="Travel">Travel & Trips</option>
            <option value="Home">Home & Family</option>
            <option value="Education">Education & Courses</option>
            <option value="Other">Other</option>
          </select>
          {category==='Other'&&<label className="custom-purpose">What is this goal for?
            <input className="input" required pattern=".*\S.*" maxLength={64} value={purpose} onChange={e=>setPurpose(e.target.value)} placeholder="For example, music lessons"/>
          </label>}
        </div>

        <div>
          <label className="label">Target Date (Optional)</label>
          <input
            className="input"
            type="date"
            style={{ width: '100%' }}
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>

        {/* Goal Artwork Selection: Built-in Icons vs Custom Upload */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <label className="label" style={{ margin: 0 }}>Goal Artwork</label>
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
                padding: '16px',
                textAlign: 'center',
                background: 'var(--bg-card-subtle)'
              }}
            >
              {imageUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <img
                    src={imageUrl}
                    alt="Custom Goal Preview"
                    style={{ width: 80, height: 80, borderRadius: 14, objectFit: 'cover', border: '2px solid var(--primary-purple)' }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setImageUrl(undefined)}
                      style={{ fontSize: 12, padding: '4px 10px' }}
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: 24, marginBottom: 6 }}><SymbolIcon name="Camera"/></div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Upload Goal Photo
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
                    JPG, PNG or WebP under 2MB. Auto-cropped to square.
                  </div>
                  <FilePicker title="Choose artwork" hint="JPG, PNG or WebP · 2 MB" accept="image/png,image/jpeg,image/webp" onChange={handleFileSelect}/>
                </div>
              )}
            </div>
          ) : (
            <div>
              {/* Searchable input */}
              <input
                type="text"
                className="input"
                placeholder="Search icons (e.g. car, trip, book)..."
                value={iconSearch}
                onChange={(e) => setIconSearch(e.target.value)}
                style={{ width: '100%', fontSize: 12, padding: '6px 10px', marginBottom: 8 }}
              />

              <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                              width: 38,
                              height: 38,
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
          <label className="label">Color Accent</label>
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

        <div>
          <label className="label">Notes / Motivation (Optional)</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="Why is this goal important to you?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          {goal?'Save changes':'Create Goal'}
        </button>
      </form>
    </Sheet>
  )
}

function ContributeGoalSheet({
  goal,
  currency,
  locale,
  onClose,
  onContribute
}: {
  goal: Goal
  currency: string
  locale: string
  onClose: () => void
  onContribute: (amount: number, note?: string) => Promise<void>
}) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [message,setMessage]=useState('')
  const [withdraw,toggle]=useState(false)
  const contributions = useGoalContributions(goal.id)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(amount.replace(',', '.'))
    if (!n || n <= 0) return
    if(withdraw&&n>goal.savedAmount){setMessage('Amount exceeds saved progress.');return}
    if(withdraw&&(!await confirmAction('Withdraw from goal progress? Your ledger will stay unchanged.')))return
    await onContribute(withdraw?-n:n, note.trim() || undefined)
  }

  return (
    <Sheet title={`Add Savings: ${goal.title}`} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center', margin: '4px 0 12px' }}>
          <div style={{ fontSize: 32 }}><SymbolIcon name={goal.icon}/></div>
          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
            Current: {formatMoney(goal.savedAmount, currency, locale)} / {formatMoney(goal.targetAmount, currency, locale)}
          </div>
        </div>

        <div>
          <label className="label">Contribution Amount</label>
          <input
            className="input"
            type="number"
            style={{ width: '100%', fontSize: 22, fontWeight: 800, textAlign: 'center' }}
            placeholder="e.g. 2000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          {[500, 1000, 2000, 5000].map((v) => (
            <button
              type="button"
              key={v}
              className="chip"
              onClick={() => setAmount(String(v))}
            >
              +{formatMoney(v,currency,locale)}
            </button>
          ))}
        </div>

        <div>
          <label className="label">Note (Optional)</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Monthly salary transfer"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          {withdraw?"Withdraw":"Save Contribution"}
        </button>

        <div role="alert">{message}</div><label><input type="checkbox" checked={withdraw} onChange={e=>toggle(e.target.checked)}/> Withdraw · available {formatMoney(goal.savedAmount,currency,locale)}</label>
        {contributions.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Recent Contributions</div>
            <div style={{ maxHeight: 160, overflowY: 'auto' }}>
              {contributions.map((c) => (
                <div key={c.id} className="row between" style={{ padding: '6px 0', borderBottom: '1px solid var(--divider)', fontSize: 13 }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>{c.date}</span>
                    {c.note && <span className="dim"> · {c.note}</span>}
                  </div>
                  <span className="income bold">{formatMoney(c.amount, currency, locale)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </Sheet>
  )
}
