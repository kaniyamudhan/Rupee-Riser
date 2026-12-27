import {useState,type ComponentProps} from 'react'
import {SymbolIcon} from './Symbol'
type PickerProps=Omit<ComponentProps<'input'>,'type'|'className'|'style'|'title'> & {title:string;hint?:string}
export function FilePicker({title,hint,onChange,...props}:PickerProps){
  const [name,setName]=useState('')
  return <label className="file-pick">
    <span className="pick-seal"><SymbolIcon name={name?'Check':'Upload'} size={22}/></span>
    <span><strong>{title}</strong><small>{name||hint||'Browse this device'}</small></span>
    <SymbolIcon name="Folder" size={21}/>
    <input {...props} type="file" aria-label={title} onChange={e=>{
      setName(e.target.files?.[0]?.name||'')
      onChange?.(e)
    }}/>
  </label>
}
