import {registerPlugin,type PluginListenerHandle} from '@capacitor/core'
import {useEffect,useRef,useState} from 'react'
import {Mic} from 'lucide-react'
import {android} from './Native'

type Result={token:string;text:string;done:boolean;error:boolean}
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
 const [busy,listening]=useState(false)
 const [text,preview]=useState('')
 const [error,warn]=useState('')
 const active=useRef<{stop:()=>void;cancel:()=>void}>()
 function cancel(){
  const job=active.current
  active.current=undefined
  job?.cancel()
  listening(false);preview('');warn('')
 }
 useEffect(()=>{
  const hide=()=>{if(document.hidden&&active.current)cancel()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);cancel()}
 },[])
 async function begin(network=false){
  cancel()
  listening(true)
  let listener:PluginListenerHandle|undefined
  const token=crypto.randomUUID()
  const job={stop:()=>{},cancel:()=>{}}
  active.current=job
  function finish(failure=false){
   if(active.current!==job)return
   active.current=undefined
   void listener?.remove()
   listening(false)
   if(failure)warn('Check microphone permission and language availability, retry or type instead.')
  }
  try{
   if(android){
    const end=(cancel:boolean)=>void native.finish({token,cancel}).catch(()=>finish(true))
    job.cancel=()=>{void listener?.remove();end(true)}
    job.stop=()=>end(false)
    listener=await native.addListener('speech',r=>{
     if(r.token!==token||active.current!==job)return
     if(r.text)preview(r.text)
     if(r.done)finish(r.error)
    })
    if(active.current!==job){void listener.remove();return}
    await native.start({token,lang,network})
   }else if(Speech){
    const speech=new Speech()
    speech.lang=lang;speech.interimResults=true
    speech.onresult=e=>{if(active.current===job)preview(Array.from(e.results,r=>r[0].transcript).join(' '))}
    speech.onend=()=>finish()
    speech.onerror=()=>finish(true)
    job.stop=()=>speech.stop()
    job.cancel=()=>speech.abort()
    speech.start()
   }else finish(true)
  }catch{finish(true)}
 }
 if(!android&&!Speech)return <small>Voice unavailable in this browser. Type your entry above.</small>
 return <div className="dictate">
  <small>{android?'Android uses on-device speech when available. Otherwise the system':'Your browser'} may send audio to its speech provider. This app saves no audio.</small>
  <div className="row" style={{flexWrap:'wrap'}}>
   <select disabled={busy} aria-label="Speech language" value={lang} onChange={e=>{language(e.target.value);localStorage.setItem('dictation-lang',e.target.value)}}>
    <option value="en-IN">English</option><option value="ta-IN">தமிழ்</option>
   </select>
   {busy?<><button className="btn listening" onClick={()=>active.current?.stop()}><Mic/> Listening · Stop</button><button className="btn" onClick={cancel}>Cancel</button></>:
    <button className="btn btn-primary" onClick={()=>begin()}><Mic/>{error||text?'Retry':'Dictate'}</button>}
   {android&&error&&!busy&&<button className="btn" onClick={()=>begin(true)}>Try system speech (may use network)</button>}
  </div>
  <span role="status">{error}</span>
  {text&&<><textarea className="input" aria-label="Voice preview" readOnly={busy} value={text} onChange={e=>preview(e.target.value)}/>
   <button className="btn" disabled={busy||!text.trim()} onClick={()=>{insert(text.trim());cancel()}}>Insert at cursor</button>
   <button className="btn" onClick={cancel}>Clear</button></>}
 </div>
}
