import {android,native} from './Native'
import { useState } from 'react'
import { guarded, hashPin, secret, verifyPin } from '../lib/security'
import { useAppSettings } from '../theme'
import { db, getSettings } from '../db'
import type { AppSettings } from '../types'

type Props = {settings:AppSettings; onUnlock?:()=>void; onClose?:()=>void; disable?:boolean}
export function PinLockModal({settings:s,onUnlock,onClose,disable}:Props) {
  const {update}=useAppSettings()
  const [step,go]=useState(s.isPinEnabled?'Verify PIN':'Choose PIN')
  const [value,input]=useState('')
  const [device,opt]=useState(false)
  const [first,remember]=useState('')
  const [code,reveal]=useState('')
  const [error,show]=useState('')
  const [busy,work]=useState(false)
  const recovery=step==='Verify recovery code'
  const erase=step==='Erase local data'
  function move(next:string){go(next);input('');show('')}
  async function submit(){
    if(busy)return
    work(true);show('')
    try{
      const current=await getSettings()
      if(current.pinHash!==s.pinHash || current.isPinEnabled!==s.isPinEnabled || current.pinCode!==s.pinCode) return location.reload()
      if(erase){
        if(value!=='ERASE ALL')throw Error('Type ERASE ALL to proceed.')
        if(android)await native.reset()
        await db.transaction('rw',db.tables,()=>Promise.all(db.tables.map(t=>t.clear())))
        location.reload()
      }else if(recovery){
        await guarded(()=>verifyPin(value.trim(),s.recovery?.hash||'',s.recovery?.salt||''))
        move('Choose PIN')
      }else if(step==='Verify PIN'){
        await guarded(async()=>s.pinHash ? verifyPin(value,s.pinHash,s.pinSalt||'') : !!s.pinCode && value===s.pinCode)
        if(disable){
          await update({deviceAuth:false,isPinEnabled:false,pinCode:undefined,pinHash:undefined,pinSalt:undefined,recovery:undefined})
          onClose?.()
        }else if(onUnlock){
          if(!s.pinSalt?.startsWith('v2.') || s.pinCode){
            const {hash,salt}=await hashPin(value)
            await update({pinHash:hash,pinSalt:salt,pinCode:undefined})
          }
          if(!document.hidden)onUnlock()
        }else move('Choose PIN')
      }else if(step==='Choose PIN'){
        if(!/^\d{4,8}$/.test(value)) throw Error('Use 4 to 8 digits.')
        remember(value);move('Confirm PIN')
      }else if(step==='Confirm PIN'){
        if(value!==first)throw Error('PINs do not match.')
        reveal(secret());move('Save your recovery code')
      }else if(code){
        const {hash,salt}=await hashPin(first)
        if(device)await native.authenticate()
        await update({deviceAuth:device,isPinEnabled:true,pinHash:hash,pinSalt:salt,pinCode:undefined,recovery:await hashPin(code)})
        location.reload()
      }
    }catch(e){input('');show(e instanceof Error?e.message:'Unable to verify.')}
    finally{work(false)}
  }
  return <div className="pin-lock-overlay"><form className="card cottage" style={{width:'min(92vw,390px)'}} onSubmit={e=>{e.preventDefault();void submit()}}>
    <h2>{step}</h2>
    {disable && <p>Verify to turn off the app lock and remove recovery.</p>}
    {erase && <p>All records, documents and settings in this app on this device will be permanently deleted. Type ERASE ALL.</p>}
    {recovery && !s.recovery && <p>No recovery code was configured. Use your current PIN or erase local data.</p>}
    {code?<p>Keep this code somewhere private. It will only appear once.<br/><strong style={{overflowWrap:'anywhere'}}>{code}</strong></p>:
    <input disabled={busy} autoFocus className="input" aria-label={step} type={erase?'text':'password'} autoComplete="off" inputMode={erase||recovery?'text':'numeric'} value={value} onChange={e=>{show('');input(e.target.value)}} placeholder={erase?'ERASE ALL':recovery?'Recovery code':'4–8 digits'} />}
    {android&&code&&<label><input type="checkbox" checked={device} onChange={e=>opt(e.target.checked)}/> Allow strong biometrics or device screen lock to unlock and reset this PIN (Android 11+). Anyone with the device credential can use this.</label>}
    {android&&s.deviceAuth&&(recovery||(step==='Verify PIN'&&onUnlock))&&<button className="btn" type="button" disabled={busy} onClick={async()=>{
      work(true)
      try{
        await native.authenticate()
        const live=await getSettings()
        if(!live.deviceAuth||s.pinHash!==live.pinHash||document.hidden)return
        if(recovery)move('Choose PIN')
        else onUnlock?.()
      }catch{show('Device verification cancelled or unavailable.')}
      finally{work(false)}
    }}>Verify with Android</button>}
    <p role="alert">{error}</p>
    <button className="btn btn-primary" disabled={busy||(!code&&!value)||(recovery&&!s.recovery)}>{erase?'Permanently erase everything':code?'I saved it • Lock now':disable?'Disable lock':'Continue'}</button>
    {onUnlock && step==='Verify PIN' && <button className="btn" type="button" disabled={busy} onClick={()=>move('Verify recovery code')}>Forgot PIN?</button>}
    {recovery && <button type="button" className="btn" disabled={busy} onClick={()=>move('Erase local data')}>Erase local data…</button>}
    {(onClose||step!=='Verify PIN')&&<button className="btn" type="button" disabled={busy} onClick={()=>onClose?onClose():location.reload()}>Cancel</button>}
  </form></div>
}
