import {usePaymentAccounts} from '../components/PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import {Dictate} from './Dictate'
import {parseVoice} from '../lib/voice'
import {useState} from 'react'
import { addTransaction } from '../data/mutations'
import { useCategories } from '../data/useLive'
import { todayISO, shiftDay } from '../lib/date'
import { formatMoney } from '../lib/money'
import { useToast } from '../components/toast'
import type { TxType } from '../types'

interface Props {
  currency: string
  locale: string
  onClose: () => void
}

interface ParsedAction {
  type: TxType
  amount: number
  categoryName: string
  categoryId?: string
  date: string
  note: string
}

export function VoiceAssistantModal({ currency, locale, onClose }: Props) {
  const categories = useCategories()
  const accounts = usePaymentAccounts()
  const toast = useToast()

  const [saving,busy]=useState(false)
  const [account,choose]=useState('')

  const [input, setInput] = useState('')

  const [parsed, setParsed] = useState<ParsedAction | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  function parseNaturalLanguage(text:string):ParsedAction|null{
    const parsed=parseVoice(text,categories)
    if(!parsed)return null
    const {type,amount,category}=parsed
    return {type,amount,categoryId:category?.id,categoryName:category?.name||'Uncategorized',
      date:/yesterday|நேற்று/i.test(text)?shiftDay(todayISO(),-1):todayISO(),note:text.trim()}
  }
  function handleProcessText(textToProcess: string) {
    setErrorMsg(null)
    const result = parseNaturalLanguage(textToProcess)
    if (!result) {
      setErrorMsg(
        'Could not identify an amount and category. Try saying the amount and what it was for.'
      )
      setParsed(null)
    } else {
      setParsed(result)
    }
  }


  async function handleConfirmSave() {
    if (!parsed||saving) return
    if(!(parsed.amount>0))return setErrorMsg('Enter a positive amount.')
    const defaultAccount = accounts.find(a=>a.id===account)||accounts[0]
    if (!defaultAccount) {
      toast.show('No bank account found')
      return
    }

    busy(true)
    try{await addTransaction({
      type: parsed.type,
      amount: parsed.amount,
      accountId: defaultAccount.id,
      categoryId: parsed.categoryId,
      date: parsed.date,
      note: parsed.note
    })

    toast.show(` Saved ${formatMoney(parsed.amount,currency,locale)} for ${parsed.categoryName}!`)
    onClose()
    }catch{setErrorMsg('Check your amount and account, then try again.')}
    finally{busy(false)}
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />


        <select aria-label="Voice entry account" value={account||accounts[0]?.id||""} onChange={e=>choose(e.target.value)}>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
        {/* Modal Header with Top-Left Close Button */}
        <div className="sheet-header">
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <SymbolIcon name="X"/>
          </button>
          <h2 className="sheet-title">Voice entry</h2>
          <div className="sheet-header-spacer" />
        </div>

        <p>Try “Spent fifty on tea” or “Received salary ₹25,000”.</p>
        <Dictate insert={value=>{setInput(value);handleProcessText(value)}}/>
        <div style={{ marginBottom: 14 }}>
          <input
            className="input"
            style={{ width: '100%', fontSize: 15 }}
            placeholder="Describe an amount and what it was for"
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              handleProcessText(e.target.value)
            }}
          />
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--error-soft)',
              color: 'var(--error-red)',
              fontSize: 13,
              marginBottom: 16,
              fontWeight: 600
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Parsed Result Confirmation Card */}
        {parsed && (
          <div
            style={{
              background: 'var(--bg-card-subtle)',
              border: '1.5px solid var(--primary-purple)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 20px',
              marginBottom: 20
            }}
          >
            <div className="row between" style={{ marginBottom: 10 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  color: parsed.type === 'expense' ? 'var(--error-red)' : 'var(--success-green)'
                }}
              >
                {parsed.type}
              </span>
              <button
                type="button"
                className="link-btn"
                style={{ fontSize: 12 }}
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Done Editing' : ' Edit Fields'}
              </button>
            </div>

            {isEditing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                <div>
                  <label className="label">Amount ({currency})</label>
                  <input
                    type="number"
                    className="input"
                    style={{ width: '100%' }}
                    value={parsed.amount}
                    onChange={(e) => setParsed({ ...parsed, amount: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <select aria-label="Entry type" className="input" value={parsed.type} onChange={e=>{
                    const type=e.target.value as TxType
                    setParsed({...parsed,type,categoryId:undefined,categoryName:'Uncategorized'})
                  }}><option value="expense">Expense</option><option value="income">Income</option></select>
                  <label className="label">Category</label>
                  <select
                    className="input"
                    style={{ width: '100%' }}
                    value={parsed.categoryId||''}
                    onChange={(e) => {
                      const c = categories.find((cat) => cat.id === e.target.value)
                      setParsed({
                        ...parsed,
                        categoryId: e.target.value,
                        categoryName: c?.name || 'Category'
                      })
                    }}
                  >
                    <option value="">Uncategorized</option>
                    {categories.filter(c=>c.kind===parsed.type).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Note</label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    value={parsed.note}
                    onChange={(e) => setParsed({ ...parsed, note: e.target.value })}
                  />
                </div>
              </div>
            ) : (
              <div className="row between" style={{ marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {formatMoney(parsed.amount, currency, locale)}
                  </div>
                  <div className="dim" style={{ fontSize: 13, marginTop: 4 }}>
                    Category: <strong style={{ color: 'var(--text-primary)' }}>{parsed.categoryName}</strong> · Date: {parsed.date}
                  </div>
                  <div className="dim" style={{ fontSize: 12, marginTop: 2, fontStyle: 'italic' }}>
                    "{parsed.note}"
                  </div>
                </div>
              </div>
            )}

            <div className="row" style={{ gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline grow"
                onClick={() => setParsed(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary grow"
                disabled={saving} onClick={handleConfirmSave}
              >
                <SymbolIcon name="Check"/> Confirm & Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
