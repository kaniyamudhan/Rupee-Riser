import {useRef} from 'react'
import {shiftDay,shiftMonth,todayISO,monthLabel} from '../lib/date'
import {ChevronLeft,ChevronRight} from 'lucide-react'

export function DateNav({date,select,label='Selected date'}:{date:string;select:(d:string)=>void;label?:string}){
 const month=date.slice(0,7)
 const change=(n:number)=>select(shiftMonth(month,n)+'-01')
 return <div className="date-nav">
   <button aria-label="Previous month" onClick={()=>change(-1)}><ChevronLeft/></button>
   <label>{monthLabel(month)}<input type="month" aria-label="Month and year" value={month} onChange={e=>e.target.value&&select(e.target.value+'-01')}/></label>
   <button aria-label="Next month" onClick={()=>change(1)}><ChevronRight/></button>
   <button aria-label="Previous day" onClick={()=>select(shiftDay(date,-1))}>←</button>
   <input type="date" aria-label={label} value={date} onChange={e=>e.target.value&&select(e.target.value)}/>
   <button aria-label="Next day" onClick={()=>select(shiftDay(date,1))}>→</button>
   <button className="return-today" onClick={()=>select(todayISO())}>Today</button>
 </div>
}

export function useSwipe(month:string,select:(d:string)=>void){
 const start=useRef<React.Touch>()
 return {
   onTouchStart:(e:React.TouchEvent)=>{start.current=e.touches.length===1?e.touches[0]:undefined},
   onTouchEnd:(e:React.TouchEvent)=>{
     const a=start.current,b=e.changedTouches[0]
     start.current=undefined
     if(!a||!b)return
     const x=b.clientX-a.clientX
     if(Math.abs(x)>55&&Math.abs(x)>2*Math.abs(b.clientY-a.clientY))select(shiftMonth(month,x<0?1:-1)+'-01')
   }
 }
}
