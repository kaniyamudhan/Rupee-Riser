import {SymbolIcon} from "./Symbol"
import {ChevronUp,ChevronDown} from "lucide-react"
import {useAppSettings} from '../theme'
export const panels=['Balance','Shortcuts','Spending','Goals and habits','Recent activity','Daily diary','Streak and rewards','Motivation','Insights']
export function usePanels(){
  const {settings,update}=useAppSettings()
  const order=[...new Set([...(settings.panelOrder||[]),...panels])].filter(x=>panels.includes(x))
  const hidden=settings.hiddenPanels||[]
  return {order,hidden,update}
}
export function DashboardOptions(){
  const {order,hidden,update}=usePanels()
  function move(i:number,delta:number){
    const next=order.slice()
    next.splice(i+delta,0,next.splice(i,1)[0]!)
    void update({panelOrder:next})
  }
  const {settings}=useAppSettings()
  const icons=['Wallet','Zap','Coins','Target','ReceiptText','NotebookPen','Flame','Sprout','Lightbulb']
  const count=order.filter(n=>!hidden.includes(n)).length
  return <section className="quest-options">
    <div className="card">
      <div className="quest-banner">
        <strong>Level up</strong>
        <img src={settings.noCelebrations?'/pip_happy.webp':'/pip_celebrating.webp'} alt="Pip"/>
      </div>
      <label className="quest-option">
        <i><SymbolIcon name="Star"/></i>
        <span>Show level and earn habit and diary XP</span>
        <input type="checkbox" checked={!settings.noXP} onChange={e=>update({noXP:!e.target.checked})}/>
      </label>
      <label className="quest-option">
        <i><SymbolIcon name="Trophy"/></i>
        <span>Badge celebrations</span>
        <input type="checkbox" checked={!settings.noCelebrations} onChange={e=>update({noCelebrations:!e.target.checked})}/>
      </label>
    </div>
    <details className="card">
      <summary><span>Customize financial dashboard<small aria-live="polite">{count} of {order.length} sections shown</small></span><ChevronDown aria-hidden/></summary>
      {order.map((name,i)=><div className="quest-panel" key={name}>
        <label className="quest-option">
          <i><SymbolIcon name={icons[panels.indexOf(name)]}/></i>
          <span>{name}</span>
          <input type="checkbox" checked={!hidden.includes(name)} onChange={e=>update({hiddenPanels:e.target.checked?hidden.filter(n=>n!==name):[...hidden,name]})}/>
        </label>
        <button aria-label={'Raise '+name} disabled={!i} onClick={()=>move(i,-1)}><ChevronUp size={19}/></button>
        <button aria-label={'Lower '+name} disabled={i===order.length-1} onClick={()=>move(i,1)}><ChevronDown size={19}/></button>
      </div>)}
      <button className="btn" onClick={()=>update({panelOrder:panels,hiddenPanels:[]})}>Restore default layout</button>
    </details>
  </section>
}
