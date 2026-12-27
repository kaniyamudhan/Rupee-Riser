import type { AppSettings } from '../types'
import { PinLockModal } from './PinLockModal'
export function PinSetupModal(props:{settings:AppSettings;onClose:()=>void;onSaved?:()=>void;disable?:boolean}){
  return <PinLockModal {...props}/>
}
