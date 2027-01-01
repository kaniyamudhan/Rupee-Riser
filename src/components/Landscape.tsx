import type {ReactNode} from 'react'
import {useAppSettings} from '../theme'
export function Landscape({children}:{children:ReactNode}){
  const {resolvedTheme}=useAppSettings()
  return <div className="landscape">
    <img className="backdrop" style={{opacity:.85}} alt="" src={resolvedTheme==='dark'?'/dusk.webp':'/meadow.webp'}/>
    {children}
  </div>
}
