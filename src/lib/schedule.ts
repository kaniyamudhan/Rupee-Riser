import type {Habit} from '../types'
export function weekdays(h:Habit){
  return h.weekdays?.length?h.weekdays:h.frequency==='weekdays'?[1,2,3,4,5]:[0,1,2,3,4,5,6]
}
export function scheduled(h:Habit,date:string){
  return !h.isArchived&&(!h.planMonth||date.startsWith(h.planMonth+'-'))&&weekdays(h).includes(new Date(date+'T12:00:00').getDay())
}
