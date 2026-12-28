import {usePaymentAccounts} from '../components/PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useState, useRef, useEffect } from 'react'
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

  const [account,choose]=useState('')
  const [language,changeLanguage]=useState('en-IN')
  const [engine, setEngine] = useState<'webspeech' | 'whisper'>('webspeech')
  const [input, setInput] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [isWhisperLoading, setIsWhisperLoading] = useState(false)
  const [whisperProgress, setWhisperProgress] = useState<string | null>(null)
  const [parsed, setParsed] = useState<ParsedAction | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  // MediaRecorder refs for local Whisper audio recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const whisperPipelineRef = useRef<any>(null)

  const speech=useRef<{abort():void,stop():void}>()
  const generation=useRef(0)
  useEffect(()=>{
    function cancel(){
      generation.current++
      speech.current?.abort()
      speech.current=undefined
      const recorder=mediaRecorderRef.current
      if(recorder){
        recorder.onstop=null
        recorder.ondataavailable=null
        recorder.stream.getTracks().forEach(t=>t.stop())
      }
      audioChunksRef.current=[]
      setIsListening(false)
    }
    function hide(){if(document.hidden)cancel()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{document.removeEventListener('visibilitychange',hide);cancel()}
  },[])

  function parseNaturalLanguage(text: string): ParsedAction | null {
    const clean = text.trim().toLowerCase()
    if (!clean || /otp|password|\bpin\b|failed|pending|request|verification|saved|savings/i.test(clean)) return null

    // Determine type: expense vs income
    let type: TxType = 'expense'
    if (
      /வரவு|சம்பளம்|பெற்றேன்/.test(clean)||clean.includes('received') ||
      clean.includes('salary') ||
      clean.includes('earned') ||
      clean.includes('income') ||
      clean.includes('got') ||
      clean.includes('credited')
    ) {
      type = 'income'
    }

    // Extract amount: find numbers (e.g. 250, 1,500, 800)
    const amountMatch = clean.match(/(?:rs\.?|inr|₹|rupees)?\s*([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)/i)
    if (!amountMatch || !amountMatch[1]) {
      return null
    }
    const amount = Number(amountMatch[1].replace(/,/g, ''))
    if (!Number.isFinite(amount) || amount <= 0) return null

    // Extract date
    let date = todayISO()
    if (clean.includes('yesterday')||clean.includes('நேற்று')) {
      date = shiftDay(date, -1)
    }

    // Match category
    let matchedCat = categories.find((c) => {
      const name = c.name.toLowerCase()
      return clean.includes(name) || name.split('&').some((p) => clean.includes(p.trim().toLowerCase()))
    })

    if (!matchedCat) {
      if (
        clean.includes('lunch') ||
        clean.includes('dinner') ||
        clean.includes('food') ||
        clean.includes('tea') ||
        clean.includes('coffee') ||
        clean.includes('snack') ||
        clean.includes('swiggy') ||
        clean.includes('zomato')
      ) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('food'))
      } else if (
        clean.includes('grocer') ||
        clean.includes('ration') ||
        clean.includes('milk') ||
        clean.includes('vegetable') ||
        clean.includes('zepto') ||
        clean.includes('blinkit')
      ) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('grocer'))
      } else if (
        clean.includes('fuel') ||
        clean.includes('petrol') ||
        clean.includes('diesel') ||
        clean.includes('uber') ||
        clean.includes('ola') ||
        clean.includes('auto') ||
        clean.includes('bus') ||
        clean.includes('train')
      ) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('transport'))
      } else if (
        clean.includes('electricity') ||
        clean.includes('bill') ||
        clean.includes('wifi') ||
        clean.includes('recharge') ||
        clean.includes('eb')
      ) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('bill'))
      } else if (clean.includes('rent') || clean.includes('house') || clean.includes('room')) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('rent'))
      } else if (clean.includes('salary')) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('salary'))
      } else if (clean.includes('freelance') || clean.includes('client') || clean.includes('project')) {
        matchedCat = categories.find((c) => c.name.toLowerCase().includes('freelance'))
      }
    }

    if (!matchedCat) {
      matchedCat = categories.find((c) => c.kind === type)
    }

    return {
      type,
      amount,
      categoryName: matchedCat?.name ?? 'Miscellaneous',
      categoryId: matchedCat?.id,
      date,
      note: text.trim()
    }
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

  // Engine 1: Web Speech API
  async function startWebSpeech() {
    if(!await confirmAction('Your browser speech service may send audio to its provider. Continue with voice recognition? Typed entry stays local.'))return
    try {
      const SpeechRecognition =
        (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition

      if (!SpeechRecognition) {
        setErrorMsg('Web Speech API is not supported in this browser. Try the Local Whisper Model or type below.')
        setEngine('whisper')
        return
      }

      const recognition = new SpeechRecognition()
      speech.current=recognition
      recognition.lang = language
      recognition.continuous = false
      recognition.interimResults = false

      recognition.onstart = () => {
        setIsListening(true)
        setErrorMsg(null)
      }

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        setInput(transcript)
        handleProcessText(transcript)
      }

      recognition.onerror = (e: any) => {
        setIsListening(false)
        if (e.error === 'not-allowed') {
          setErrorMsg('Microphone access denied. Please grant microphone permission in your browser address bar.')
        } else if (e.error === 'no-speech') {
          setErrorMsg('No speech detected. Please try speaking closer to the microphone.')
        } else {
          setErrorMsg(`Voice input error (${e.error}). Switch to Local Whisper or type below.`)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognition.start()
    } catch {
      setIsListening(false)
      setErrorMsg('Microphone initialization failed. Please use text fallback below.')
    }
  }

  // Engine 2: Local Whisper Model
  async function startWhisperRecording() {
    let stream:MediaStream|undefined
    const attempt=++generation.current
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg('Microphone recording is not supported in this browser.')
        return
      }

      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if(attempt!==generation.current||document.hidden){
        stream.getTracks().forEach(track=>track.stop())
        return
      }
      audioChunksRef.current = []
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        recorder.stream.getTracks().forEach((track) => track.stop())
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        audioChunksRef.current=[]
        await transcribeWithLocalWhisper(audioBlob)
      }

      recorder.start()
      setIsListening(true)
      setErrorMsg(null)
    } catch {
      setIsListening(false)
      stream?.getTracks().forEach(track=>track.stop())
      setErrorMsg('Microphone permission denied for local Whisper. Please allow mic access.')
    }
  }

  function stopWhisperRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop()
      setIsListening(false)
    }
  }

  async function transcribeWithLocalWhisper(audioBlob: Blob) {
    setIsWhisperLoading(true)
    setWhisperProgress('Loading local neural Whisper model…')

    try {
      const { pipeline } = await import('@xenova/transformers')

      if (!whisperPipelineRef.current) {
        whisperPipelineRef.current = await pipeline(
          'automatic-speech-recognition',
          'Xenova/whisper-tiny.en',
          {
            progress_callback: (p: any) => {
              if (p.status === 'progress' && p.file) {
                setWhisperProgress(`Downloading neural weights: ${Math.round(p.progress || 0)}%`)
              }
            }
          }
        )
      }

      setWhisperProgress('Transcribing speech locally on device…')

      // Convert audioBlob to Float32Array AudioBuffer at 16kHz
      const arrayBuffer = await audioBlob.arrayBuffer()
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 })
      const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer)
      const channelData = decodedBuffer.getChannelData(0)

      const output = await whisperPipelineRef.current(channelData)
      const transcript = (output.text || '').trim()

      if (transcript) {
        setInput(transcript)
        handleProcessText(transcript)
        toast.show('Speech transcribed with local Whisper model!')
      } else {
        setErrorMsg('Whisper could not detect words in audio. Try speaking louder.')
      }
    } catch {
      // Fallback
      setErrorMsg('Local Whisper model was interrupted. You can type your command below.')
    } finally {
      setIsWhisperLoading(false)
      setWhisperProgress(null)
    }
  }

  function toggleListening() {
    if (isListening) {
      if (engine === 'whisper') stopWhisperRecording()
      else speech.current?.stop()
    } else {
      if (engine === 'whisper') startWhisperRecording()
      else startWebSpeech()
    }
  }

  async function handleConfirmSave() {
    if (!parsed) return
    const defaultAccount = accounts.find(a=>a.id===account)||accounts[0]
    if (!defaultAccount) {
      toast.show('No bank account found')
      return
    }

    await addTransaction({
      type: parsed.type,
      amount: parsed.amount,
      accountId: defaultAccount.id,
      categoryId: parsed.categoryId,
      date: parsed.date,
      note: parsed.note
    })

    toast.show(` Saved ${formatMoney(parsed.amount,currency,locale)} for ${parsed.categoryName}!`)
    onClose()
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <select aria-label="Speech language" value={language} onChange={e=>changeLanguage(e.target.value)}><option value="en-IN">English</option><option value="ta-IN">தமிழ்</option></select>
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
          <h2 className="sheet-title">Hey Rupee Raiser</h2>
          <div className="sheet-header-spacer" />
        </div>

        {/* Engine Switcher */}
        <div className="seg" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={engine === 'webspeech' ? 'active' : ''}
            onClick={() => setEngine('webspeech')}
          >
            <SymbolIcon name="Zap"/> Web Speech API
          </button>
          <button
            type="button"
            className={engine === 'whisper' ? 'active' : ''}
            onClick={() => setEngine('whisper')}
          >
            <SymbolIcon name="Brain"/> Local Whisper AI
          </button>
        </div>

        {/* Microphone Button with Active Wave Pulse */}
        <div style={{ textAlign: 'center', margin: '14px 0 20px' }}>
          <button
            type="button"
            onClick={toggleListening}
            disabled={isWhisperLoading}
            style={{
              width: 82,
              height: 82,
              borderRadius: 'var(--radius-full)',
              background: isListening
                ? 'linear-gradient(135deg, #DC2626 0%, #EF4444 100%)'
                : 'linear-gradient(135deg, #397655 0%, #235442 100%)',
              color: '#FFFFFF',
              fontSize: 34,
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 12px',
              boxShadow: isListening
                ? '0 0 0 14px rgba(220, 38, 38, 0.25)'
                : '0 8px 24px rgba(62, 119, 84, 0.4)',
              transition: 'all 0.2s ease',
              animation: isListening ? 'pulse-flame 1s infinite' : 'none'
            }}
            aria-label={isListening ? 'Stop Listening' : 'Start Voice Input'}
          >
            <SymbolIcon name={isListening?'Square':'Mic'} size={28}/>
          </button>

          <div style={{ fontWeight: 800, fontSize: 15 }}>
            {isListening
              ? engine === 'whisper'
                ? 'Recording… Tap stop when done'
                : 'Listening… speak now'
              : isWhisperLoading
              ? whisperProgress || 'Processing Whisper AI…'
              : 'Tap microphone to speak'}
          </div>

          <div className="dim" style={{ fontSize: 12, marginTop: 4 }}>
            {engine === 'whisper'
              ? 'Whisper downloads model files for local transcription. Network required on first use.'
              : 'Your speech provider may process audio online.'}
          </div>
        </div>

        {/* Manual Input Fallback */}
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
                Parsed {parsed.type}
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
                  <label className="label">Category</label>
                  <select
                    className="input"
                    style={{ width: '100%' }}
                    value={parsed.categoryId}
                    onChange={(e) => {
                      const c = categories.find((cat) => cat.id === e.target.value)
                      setParsed({
                        ...parsed,
                        categoryId: e.target.value,
                        categoryName: c?.name || 'Category'
                      })
                    }}
                  >
                    {categories.map((c) => (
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
                onClick={handleConfirmSave}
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
