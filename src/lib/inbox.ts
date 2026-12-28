import {toISO} from './date'
import {db,getSettings} from '../db'
import {addTransaction} from '../data/mutations'
import {duplicate,type AlertItem} from './alerts'
export async function enqueue(event:AlertItem,native=false){
  const pending=await db.transaction('rw',db.events,db.settings,async()=>{
    if(await db.events.get(event.id))return null
    const item:AlertItem={...event,amount:Number(event.amount),state:'Review'}
    const match=await db.events.where('amount').equals(item.amount).filter(a=>duplicate(a,item)).first()
    if(match){item.state='Duplicate';item.match=match.id}
    if(item.merchant)item.categoryId=(await db.settings.get('merchant:'+item.type+':'+item.merchant))?.value as string
    if(item.last4&&!item.accountId)item.accountId=(await db.settings.get('mapping:'+(item.bank||item.source)+':'+item.last4))?.value as string
    await db.events.add(item)
    return item
  })
  if(native&&pending?.state==='Review'&&pending.accountId&&pending.categoryId&&pending.reference&&pending.method==='upi'&&pending.last4&&pending.merchant&&pending.type==='expense'&&(await getSettings()).autoRecord){
    try{await confirmEvent(pending,toISO(new Date(pending.at)),true)}catch{/* Preserve review item if mapping changed or another source posted first. */}
  }
  return pending==null||pending.state==="Duplicate"
}
export async function confirmEvent(item:AlertItem,date:string,automatic=false){
  await db.transaction('rw',[db.events,db.settings,db.transactions,db.photos,db.accounts,db.categories,db.streaks,db.pointTransactions],async()=>{
    const current=await db.events.get(item.id)
    if(!current||!['Review','Duplicate'].includes(current.state))throw Error('Already handled')
    if(!item.accountId||!item.categoryId||(await db.categories.get(item.categoryId))?.kind!==item.type)throw Error('Choose an account and category')
    if(item.reference&&await db.events.where('reference').equals(item.reference).filter(a=>['Confirmed','Auto-saved'].includes(a.state)&&a.type===item.type&&(a.currency||'INR')===(item.currency||'INR')).first())throw Error('Reference already confirmed')
    const account=await db.accounts.get(item.accountId)
    if(!account||account.currency!==(item.currency||'INR')||account.archived)throw Error('Choose an active account in the payment currency')
    if(automatic&&(!(await getSettings()).autoRecord||await db.transactions.where('date').equals(date).filter(t=>t.amount===item.amount&&t.accountId===item.accountId&&t.type===item.type).first()))throw Error('Needs review')
    await addTransaction({id:'alert_'+item.id,accountId:item.accountId,categoryId:item.categoryId,type:item.type,amount:item.amount,date,merchant:item.merchant,paymentMethod:item.method},automatic?'automatic':'confirmation')
    if(item.merchant)await db.settings.put({key:'merchant:'+item.type+':'+item.merchant,value:item.categoryId})
    if(item.last4)await db.settings.put({key:'mapping:'+(item.bank||item.source)+':'+item.last4,value:item.accountId})
    await db.events.put({...item,state:automatic?'Auto-saved':'Confirmed'})
  })
}
