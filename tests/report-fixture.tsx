import {createRoot} from 'react-dom/client'
import {Charts} from '../src/pages/Charts'
import {db} from '../src/db'
import {enqueue} from '../src/lib/inbox'
import {parseAlert} from '../src/lib/alerts'
const root=createRoot(document.body.appendChild(document.createElement('div')))
export function show(month:string){
 root.render(<Charts month={month} currency="INR" locale="en-IN" onEdit={t=>document.title=t.id}/>)
}
export {db,enqueue,parseAlert}
