import type {ReactNode} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {db} from '../db'
import {useAppSettings} from '../theme'
import {useToast} from './toast'

const defaults={visible:true,opacity:85,image:''}
function usePaper(){
  return useLiveQuery(async()=> (await db.settings.get('paper'))?.value as typeof defaults)||defaults
}
export function Landscape({children}:{children:ReactNode}){
  const p=usePaper(),{resolvedTheme}=useAppSettings()
  return <div className="landscape">
    {p.visible&&<img className="backdrop" style={{opacity:p.opacity/100}} alt="" src={p.image||(resolvedTheme==='dark'?'/dusk.webp':'/meadow.webp')}/>}
    {children}
  </div>
}
export function Wallpaper(){
  const p=usePaper(),toast=useToast()
  const save=(patch:Partial<typeof defaults>)=>db.settings.put({key:'paper',value:{...p,...patch}}).catch(()=>toast.show('Could not save wallpaper'))
  async function pick(file?:File){
    if(!file)return
    try{
      const image=await createImageBitmap(file)
      const scale=Math.min(1,1280/Math.max(image.width,image.height))
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(1,image.width*scale);canvas.height=Math.max(1,image.height*scale)
      canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height)
      image.close()
      await save({image:canvas.toDataURL('image/webp',.8),visible:true})
    }catch{toast.show('Choose a readable photo')}
  }
  return <details className="card"><summary>Calendar wallpaper</summary>
    <p><label><input type="checkbox" checked={p.visible} onChange={e=>save({visible:e.target.checked})}/> Show wallpaper</label></p>
    <label>Opacity {p.opacity}% <input type="range" value={p.opacity} onChange={e=>save({opacity:+e.target.value})}/></label>
    <p><label>Local photo <input style={{maxWidth:'100%'}} type="file" accept="image/*" onChange={e=>pick(e.target.files?.[0])}/></label></p>
    <button className="btn" onClick={()=>save(defaults)}>Reset wallpaper</button>
  </details>
}
