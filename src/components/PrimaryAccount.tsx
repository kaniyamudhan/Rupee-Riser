import {useAccounts} from '../data/useLive'
import {useAppSettings} from '../theme'
import {SymbolIcon} from './Symbol'

export function usePaymentAccounts(){
  const {settings}=useAppSettings()
  const accounts=useAccounts().filter(a=>!a.archived)
  const primary=accounts.find(a=>a.id===settings.primaryAccountId)
    ??accounts.find(a=>a.type==='bank')??accounts[0]
  return primary?[primary,...accounts.filter(a=>a.id!==primary.id)]:[]
}

export function PrimaryAccount({manage}:{manage?:()=>void}){
  const accounts=usePaymentAccounts()
  const {update}=useAppSettings()
  return <section className="account-choice">
    <div className="panel-title"><SymbolIcon name="Landmark" size={24}/><strong>Primary account</strong></div>
    {accounts.length?<select className="input" aria-label="Primary account" value={accounts[0]?.id} onChange={e=>update({primaryAccountId:e.target.value})}>
      {accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
    </select>:<p>No active accounts</p>}
    <small>Used for new payments. Existing entries stay on their original account.</small>
    {manage&&<button className="btn btn-primary" onClick={manage}>Add or edit accounts</button>}
  </section>
}
