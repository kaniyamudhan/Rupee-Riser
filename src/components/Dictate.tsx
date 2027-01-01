import {registerPlugin,type PluginListenerHandle} from '@capacitor/core'
import {useEffect,useRef,useState} from 'react'
import {Mic} from 'lucide-react'
import {android} from './Native'

type Result={token:string;code:number;text:string;done:boolean;error:boolean}
const native=registerPlugin<{
 start(opts:{token:string;lang:string;network:boolean}):Promise<void>
 finish(opts:{token:string;cancel:boolean}):Promise<void>
 addListener(name:'speech',cb:(r:Result)=>void):Promise<PluginListenerHandle>
}>('Dictation')
type BrowserSpeech={
 lang:string;interimResults:boolean;start():void;stop():void;abort():void
 onresult:(e:{results:ArrayLike<[{transcript:string}]>})=>void
 onend:()=>void;onerror:()=>void
}
type Engine=new()=>BrowserSpeech
const browser=window as Window & {SpeechRecognition?:Engine;webkitSpeechRecognition?:Engine}
const Speech=browser.SpeechRecognition||browser.webkitSpeechRecognition

export function Dictate({insert}:{insert:(text:string)=>void}){
 const [lang,language]=useState(()=>localStorage.getItem('dictation-lang')||'en-IN')
 const [phase,stage]=useState('')
 const [busy,listening]=useState(false)
 const [text,preview]=useState('')
 const [error,warn]=useState('')
 const onInsert=useRef(insert)
 onInsert.current=insert
 const latest=useRef('')
 function transcript(value:string){latest.current=value;preview(value)}
 const active=useRef<{stop:()=>void;cancel:()=>void}>()
 function cancel(){
  const job=active.current
  active.current=undefined
  job?.cancel()
  listening(false);transcript('');warn('');stage('')
 }
 useEffect(()=>{
  const hide=()=>{if(document.hidden&&active.current)cancel()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);cancel()}
 },[])
 async function begin(network=false,local=false){
  cancel()
  listening(true)
  let listener:PluginListenerHandle|undefined
  const token=crypto.randomUUID()
  const job={stop:()=>{},cancel:()=>{}}
  active.current=job
  function finish(failure=false,message="Speech unavailable. Retry or type instead."){
   if(active.current!==job)return
   active.current=undefined
   void listener?.remove()
   listening(false);stage('')
   if(failure)warn(message)
   else if(latest.current.trim()){onInsert.current(latest.current.trim());transcript('')}
   else warn('No speech heard. Please retry.')
  }
  try{
   if(local){
    stage('Loading English speech model…')
    const {loadLocalSpeech}=await import('../lib/localSpeech')
    const decode=await loadLocalSpeech()
    if(active.current!==job)return
    const stream=await navigator.mediaDevices.getUserMedia({audio:true})
    const release=()=>stream.getTracks().forEach(t=>t.stop())
    if(active.current!==job){release();return}
    try{
     const recorder=new MediaRecorder(stream)
     const parts:Blob[]=[]
     recorder.ondataavailable=e=>parts.push(e.data)
     job.stop=()=>{if(recorder.state==='recording')recorder.stop()}
     job.cancel=()=>{job.stop();release()}
     recorder.onerror=()=>{release();finish(true)}
     recorder.onstop=async()=>{
      release()
      if(active.current!==job)return
      stage('Transcribing locally…')
      try{
       const value=await decode(new Blob(parts,{type:recorder.mimeType}))
       if(active.current===job)transcript(value)
       finish(!value,'No words detected. Speak closer and try again.')
      }catch{finish(true,'Local transcription failed. Retry or type instead.')}
     }
     recorder.start();stage('')
     window.setTimeout(job.stop,30000)
    }catch{release();finish(true,'Audio capture unavailable. Try typing.')}
   }else if(android){
    const end=(cancel:boolean)=>void native.finish({token,cancel}).catch(()=>finish(true))
    job.cancel=()=>{void listener?.remove();end(true)}
    job.stop=()=>end(false)
    listener=await native.addListener('speech',r=>{
     if(r.token!==token||active.current!==job)return
     if(r.text)transcript(r.text)
     if(r.done)finish(r.error,({1:"Network timeout",2:"Network unavailable",3:"Microphone busy. Close other recording apps.",6:"No speech heard. Try again.",7:"No match. Check the language and retry.",8:"Recognizer busy. Wait a moment.",9:"Allow microphone access in Android Settings.",12:"Choose another speech language.",13:"Download this offline language in Android speech settings."} as Record<number,string>)[r.code])
    })
    if(active.current!==job){void listener.remove();return}
    await native.start({token,lang,network})
   }else if(Speech){
    const speech=new Speech()
    speech.lang=lang;speech.interimResults=true
    speech.onresult=e=>{if(active.current===job)transcript(Array.from(e.results,r=>r[0].transcript).join(' '))}
    speech.onend=()=>finish()
    speech.onerror=()=>finish(true)
    job.stop=()=>speech.stop()
    job.cancel=()=>speech.abort()
    speech.start()
   }else finish(true)
  }catch(e){finish(true,e instanceof Error?e.message:undefined)}
 }
 if(!android&&!Speech&&!window.MediaRecorder)return <small>Voice unavailable in this browser. Type your entry above.</small>
 return <div className="dictate">
  <small>{android?'Android speech':'Your browser'} may send audio to its speech provider. This app saves no audio.</small>
  <div className="row" style={{flexWrap:'wrap'}}>
   <select disabled={busy} aria-label="Speech language" value={lang} onChange={e=>{language(e.target.value);localStorage.setItem('dictation-lang',e.target.value)}}>
    <option value="en-IN">English</option><option value="en-US">English (US)</option><option value="ta-IN">தமிழ்</option>
   </select>
   {busy&&phase?<><span role="status">{phase}</span><button className="btn" onClick={cancel}>Cancel</button></>:busy?<><button className="btn listening" onClick={()=>active.current?.stop()}><Mic/> Listening · Stop</button><button className="btn" onClick={cancel}>Cancel</button></>:
    (android||Speech)&&<button className="btn btn-primary" onClick={()=>begin(android)}><Mic/>{error||text?'Retry':'Dictate'}</button>}
   {android&&error&&!busy&&<button className="btn" onClick={()=>begin(false)}>Try offline speech</button>}
  </div>
  {!busy&&window.MediaRecorder&&lang.startsWith('en')&&<details><summary>Offline English alternative</summary><p>Whisper downloads model files on first use. Audio stays on this device. Record up to 30 seconds.</p><button className="btn" onClick={()=>begin(false,true)}>Load Whisper and record</button></details>}
  <span role="status">{error}</span>
  {text&&<><textarea className="input" aria-label="Voice preview" readOnly={busy} value={text} onChange={e=>preview(e.target.value)}/>
   <button className="btn" disabled={busy||!text.trim()} onClick={()=>{insert(text.trim());cancel()}}>Insert at cursor</button>
   <button className="btn" onClick={cancel}>Clear</button></>}
 </div>
}
