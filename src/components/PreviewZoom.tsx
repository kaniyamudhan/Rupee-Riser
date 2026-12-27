import {useRef,useState,type ReactNode,type TouchEvent} from 'react'

export function PreviewZoom({children}:{children:ReactNode}){
  const [scale,set]=useState(1)
  const base=useRef(0)
  function distance(e:TouchEvent){
    const [a,b]=Array.from(e.touches)
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  return <div>
    <label>Preview size <input type="range" min="1" max="4" step=".05" value={scale} onChange={e=>set(+e.target.value)}/></label>
    <div style={{maxHeight:'60dvh',overflow:'auto',touchAction:'pan-x pan-y'}}
      onTouchStart={e=>{if(e.touches.length===2)base.current=distance(e)/scale}}
      onTouchMove={e=>{if(e.touches.length===2&&base.current)set(Math.max(1,Math.min(4,distance(e)/base.current)))}}>
      <div style={{transformOrigin:'top left',transform:'scale('+scale+')'}}>{children}</div>
    </div>
  </div>
}
