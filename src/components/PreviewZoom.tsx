import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import type {PDFDocumentProxy} from 'pdfjs-dist'

export function PdfPreview({file}:{file:Blob}){
 const [doc,set]=useState<PDFDocumentProxy>()
 const [page,go]=useState(1)
 const [error,fail]=useState(false)
 const target=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  let dead=false,dispose=()=>{}
  async function load(){
   const {openPdf}=await import('../lib/pdfStatement')
   const data=new Uint8Array(await file.arrayBuffer())
   if(dead)return
   const task=openPdf(data)
   dispose=()=>{void task.destroy()}
   task.onPassword=()=>{if(!dead)fail(true);dispose()}
   const pdf=await task.promise
   if(!dead)set(pdf)
  }
  load().catch(()=>{if(!dead)fail(true)})
  return ()=>{dead=true;dispose()}
 },[file])
 useLayoutEffect(()=>{
  if(!doc)return
  let dead=false,cancel=()=>{}
  doc.getPage(page).then(async p=>{
   if(dead)return
   const size=p.getViewport({scale:1})
   const viewport=p.getViewport({scale:Math.min(3000/Math.max(size.width,size.height),Math.sqrt(5000000/(size.width*size.height)))})
   const canvas=document.createElement('canvas')
   canvas.width=viewport.width;canvas.height=viewport.height
   const render=p.render({canvas,viewport})
   cancel=()=>render.cancel()
   await render.promise
   if(!dead)target.current?.replaceChildren(canvas)
   p.cleanup()
  }).catch(()=>{if(!dead)fail(true)})
  return ()=>{dead=true;cancel()}
 },[doc,page])
 if(error)return <p role="alert">Cannot read this PDF. Check for damage or password protection.</p>
 if(!doc)return <p>Opening PDF…</p>
 return <><PreviewZoom key={page}><div ref={target}/></PreviewZoom>
 {doc.numPages>1&&<div className="zoom-tools"><button className="btn" disabled={page===1} onClick={()=>go(page-1)}>Previous</button>{page} / {doc.numPages}<button className="btn" disabled={page===doc.numPages} onClick={()=>go(page+1)}>Next</button></div>}</>
}

type Point={x:number;y:number}
export function PreviewZoom({children}:{children:ReactNode}){
 const frame=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null)
 const pointers=useRef(new Map<number,Point>()).current
 const touch=useRef({last:0,x:0,y:0,valid:false})
 const state=useRef({x:0,y:0,z:1,fit:1}).current
 function place(z:number,x:number,y:number){
  const f=frame.current!,c=content.current!
  const clamp=(v:number,n:number)=>n>=0?n/2:Math.min(0,Math.max(n,v))
  state.z=z
  state.x=clamp(x,f.clientWidth-c.offsetWidth*z)
  state.y=clamp(y,f.clientHeight-c.offsetHeight*z)
  c.style.transform='translate3d('+state.x+'px,'+state.y+'px,0) scale('+z+')'
 }
 function zoom(factor:number,a?:Point,b=a){
  const f=frame.current!
  const x=a?.x??f.clientWidth/2,y=a?.y??f.clientHeight/2
  const z=Math.max(state.fit,Math.min(6,state.z*factor))
  place(z,(b?.x??x)-(x-state.x)*z/state.z,(b?.y??y)-(y-state.y)*z/state.z)
 }
 useLayoutEffect(()=>{
  const f=frame.current!,c=content.current!
  const observer=new ResizeObserver(()=>{
   state.fit=Math.min(1,f.clientHeight/(c.offsetHeight||1))
   place(state.fit,0,0)
  })
  observer.observe(f);observer.observe(c)
  return ()=>observer.disconnect()
 },[])
 function measure(){
  const [a,b=a]=Array.from(pointers.values())
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
 }
 function toggle(x:number,y:number){
  const r=frame.current!.getBoundingClientRect()
  if(state.z>state.fit)place(state.fit,0,0)
  else zoom(2,{x:x-r.left,y:y-r.top})
 }
 const release=(e:{pointerId:number})=>{pointers.delete(e.pointerId)}
 return <><div className="zoom-tools">
 <button className="btn" aria-label="Zoom out" onClick={()=>zoom(.8)}>−</button>
 <button className="btn" aria-label="Zoom in" onClick={()=>zoom(1.25)}>+</button>
 <button className="btn" onClick={()=>place(1,0,0)}>Fit width</button>
 <button className="btn" onClick={()=>place(state.fit,0,0)}>Fit screen · Reset</button></div>
 <div ref={frame} className="viewer" onDoubleClick={e=>{
  if(Date.now()-touch.current.last>500)toggle(e.clientX,e.clientY)
 }} onPointerDown={e=>{
  if(e.pointerType==='touch'){
   const t=touch.current
   t.valid=pointers.size===0
   if(!t.valid)t.last=0
   t.x=e.clientX;t.y=e.clientY
  }
  e.currentTarget.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }} onPointerMove={e=>{
  if(!pointers.has(e.pointerId))return
  if(Math.hypot(e.clientX-touch.current.x,e.clientY-touch.current.y)>8)touch.current.valid=false
  const a=measure(),r=e.currentTarget.getBoundingClientRect()
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const b=measure()
  zoom(a.d?b.d/a.d:1,{x:a.x-r.left,y:a.y-r.top},{x:b.x-r.left,y:b.y-r.top})
 }} onLostPointerCapture={release} onPointerUp={e=>{
  const t=touch.current
  if(e.pointerType==='touch'&&t.valid){
   if(Date.now()-t.last<320)toggle(e.clientX,e.clientY)
   t.last=Date.now()
  }
  release(e)
 }} onPointerCancel={release}>
 <div ref={content}>{children}</div></div></>
}
