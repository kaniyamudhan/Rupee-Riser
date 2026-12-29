export type AlertItem={
  id:string;source:string;type:'expense'|'income';amount:number;at:number
  currency?:string;bank?:string;merchant?:string;reference?:string;last4?:string;method?:string
  state:'Auto-saved'|'Review'|'Duplicate'|'Ignored'|'Confirmed'
  sources?:string[];aliases?:string[];fingerprint?:string;notificationKey?:string;notificationKeys?:string[];accountId?:string;categoryId?:string;match?:string
}
export function parseAlert(text:string,at=Date.now()):AlertItem|null {
  if(text.length>4096||/o[.\s-]*t[.\s-]*p\b|(?:confirmation|validation|sign[ -]?in)[\s-]*code|\bcode\s*(?:is|:|-)?\s*\d{4,8}\b|\b\d{4,8} is your code/i.test(text)||/pass.?word|pass.?code|upi.?pin|cvv|cvc|(?:security|auth|login|access).?code|one.?time|[0-9]{6} is your code/i.test(text))return null
  let s=text.toLowerCase().replace(/\u200b/g,'').replace(/\s+/g,' ').trim()
  s=s.replace(/\b(?:if )?not (?:you|u|done by you|authori[sz]ed by you)(?:[?.,:! ]|$)/,' ')
  if(/otp|password|passcode|\bpin\b|verification|security code|one.time|authenticat|failed|failure|unsuccessful|declined|could not|rejected|expired|awaiting|in progress|win cash|eligible|pre-approved|reward|pay now|refund expected|unsuccessful|pending|request|offer|cashback|processing|due|scheduled|will be|attempt|initiat|\bnot\b(?! (?:you|done by you|share|authorized by you)\b)|collect|mandate|win prizes|limit|cancelled|unsent|couldn't|promo/.test(s))return null
  s=s.split(/\b(?:available|avail|avl|balance|bal)\b/)[0]!
  if(/upi|a\/c|acct|account/.test(s))s=s.replace(/\b(debited|credited) by (?=\d)/,'$1 by INR ')
  s=s.replace(/\b(debit|credit) card\b/g,'card')
  const amounts=[...s.matchAll(/(?:₹|\brs\.?|\b(?:inr|usd|gbp|eur|cad|aud|sgd))[.:]?\s*([\d,]+(?:\.\d+)?)/g)]
  const raw=amounts[0]?.[1]
  if(amounts.length!==1||!raw||! /^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw))return null
  const amount=Number(raw.replace(/,/g,''))
  if(!amount||amount>1e12)return null
  const debit=/\b(debit(?:ed)?|transferred|spent|sent|paid|withdrawn)\b/.test(s)
  let credit=/\b(credit(?:ed)?|received|reversed|refund(?:ed)?|reversal)\b/.test(s)
  if(debit&&credit&&/debited.*(?:and|&) .*credited/.test(s))credit=false
  if(debit===credit)return null
  const reference=s.match(/\b(?:utr|rrn|upi txn id|transaction id|txn id|ref(?:erence)?(?:[ .]*(?:no|id|number))?)[ .:#-]*([a-z0-9]{8,32})\b/)?.[1]
  const merchant=s.match(/\b(?:to|from|at) ([a-z]{2,28})\b/)?.[1]
  const last4=s.match(/(?:a\/c|acct|account|card)(?: no[.]?| ending(?: in)?)?[ :.-]*[x*]*[ -]*(\d{4})\b/)?.[1]
  const method=s.match(/\b(upi|card|atm|neft|imps|rtgs)\b/)?.[1]
  const bank=s.match(/sbi|hdfc|icici|axis|kotak|canara|bob|pnb|idfc|indusind|yes bank/)?.[0].toUpperCase()
  const currency=amounts[0]?.[0].match(/^(usd|gbp|eur|cad|aud|sgd)/)?.[0].toUpperCase()||'INR'
  return {currency,bank,id:crypto.randomUUID(),source:'Paste',amount,type:debit?'expense':'income',at,merchant,reference,last4,method,state:'Review'}
}

export function fingerprint(a:AlertItem){
  return JSON.stringify([a.currency||'INR',Math.round(a.amount*100),a.type,a.last4,
    a.merchant?.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'')])
}
export function duplicate(a:AlertItem,b:AlertItem,windowMs=180000){
  if((a.currency||'INR')!==(b.currency||'INR')||a.amount!==b.amount||a.type!==b.type)return false
  if(a.accountId&&b.accountId&&a.accountId!==b.accountId)return false
  if(a.last4&&b.last4&&a.last4!==b.last4)return false
  if(a.reference&&b.reference)return a.reference.toLowerCase()===b.reference.toLowerCase()
  if(a.bank&&b.bank&&a.bank!==b.bank)return false
  return Math.abs(a.at-b.at)<=windowMs && !!(a.last4&&a.last4===b.last4||a.merchant&&a.merchant===b.merchant||a.notificationKey&&a.notificationKey===b.notificationKey)
}
export function strong(a:AlertItem,b:AlertItem){
  if(a.reference&&b.reference)return true // caller has checked compatibility
  if(a.source==='CSV'||b.source==='CSV')return false
  const same=fingerprint(a)===fingerprint(b)
  if(same&&b.notificationKey&&(a.notificationKeys||[a.notificationKey]).includes(b.notificationKey)&&!!(a.merchant||a.last4))return true
  return same&&!!a.last4&&!!a.merchant&&!['bank','account','card','upi','your','the'].includes(a.merchant)
    && !(a.sources||[a.source]).includes(b.source)
}
