import assert from 'node:assert/strict'
import {parseAlert,duplicate} from '../src/lib/alerts.ts'
import {amountValue} from '../src/lib/amount.ts'
import {seal,unseal} from '../src/lib/envelope.ts'
import {hashPin,verifyPin} from '../src/lib/security.ts'
import {calculateHabitStreak} from '../src/lib/habitStreak.ts'
import {scheduled} from '../src/lib/schedule.ts'
let fixtures=0
for(const [currency,value,expected] of [['₹','125',125],['INR ','1,25,000.05',125000.05],['Rs. ','250.25',250.25]]){
 for(const [verb,direction] of Object.entries({'UPI paid':'expense','card spent':'expense','ATM withdrawn':'expense','NEFT debited':'expense','salary credited':'income','payment received':'income','refunded':'income','payment reversed':'income'})){
   const row=parseAlert(verb+' '+currency+value+' at Swiggy A/c XX1234 Ref 123456789012 Avl bal Rs.1000')
   assert.equal(row.type,direction);assert.equal(row.amount,expected);assert.equal(row.last4,'1234');assert.equal(row.merchant,'swiggy')
   fixtures++
 }
 for(const flag of ['failed','pending','OTP','request','UPI PIN','offer','cashback','declined','processing','password','scheduled','not debited','verification','mandate','unsuccessful']){
   assert.equal(parseAlert(flag+' payment paid '+currency+value),null)
   fixtures++
 }
 assert.equal(parseAlert('Balance '+currency+value),null);fixtures++
}
const a=parseAlert('Paid ₹100 Ref 1234567890')
assert.equal(a.merchant,undefined)
assert(duplicate(a,{...a,source:'SMS'}))
assert(!duplicate(a,{...a,reference:'1234567891'}))
assert(!duplicate(a,{...a,type:'income'}))
assert(!duplicate({...a,last4:'1111'},{...a,last4:'2222'}))
assert.equal(parseAlert('paid ₹100 received ₹100'),null)
assert.equal(parseAlert('credited ₹100 debited'),null)
console.log(fixtures+' synthetic alerts plus duplicate and ambiguous cases passed')
for(const [expr,amount] of [['120+80+45',245],['0.1+0.2',.3],['250*10%',25],['1/8',.13],['1+2*3-4/2',5],['1.005',1.01]])assert.equal(amountValue(expr),amount)
for(const invalid of ['1/0','1..2','2++3','x','1+','5-7','1e7'])assert(Number.isNaN(amountValue(invalid)))
const hash=await hashPin('2468')
assert(await verifyPin('2468',hash.hash,hash.salt));assert(!await verifyPin('8642',hash.hash,hash.salt))
const json='{"note":"தமிழ்"}'
const sealed=await seal(json,'my test password')
assert(!sealed.includes('தமிழ்'))
assert.equal(await unseal(sealed,'my test password'),json)
await assert.rejects(unseal(sealed,'wrong password'))
const h={planMonth:'2026-12',weekdays:[1,2,3,4,5]}
assert(scheduled(h,'2026-12-25'));assert(!scheduled(h,'2026-12-26'));assert(!scheduled(h,'2027-01-01'))
assert.equal(calculateHabitStreak(['25','28'].map(day=>({date:'2026-12-'+day,completed:true})),'2026-12-28',h.weekdays).currentStreak,2)
console.log('calculator, PIN, backup and schedule checks passed')
const {csvRows,statementRow}=await import('../src/lib/statement.ts')
const rows=csvRows('Date,Amount,Merchant\r\n2026-12-25,"-1,200.00","Local, Store"\r\n')
const csv=await statementRow(rows[1],[0,1,2,-1],'bank',0)
assert.equal(csv.amount,1200)
assert.equal(csv.type,'expense')
assert.equal(csv.merchant,'local, store')
await assert.rejects(statementRow(['2026-02-31','-50','abc'],[0,1,2,-1],'bank',0))
console.log('statement mapping passed')

const {summarize}=await import('../src/lib/engagement.ts')
const records=['2026-12-30','2026-12-30','2026-12-31','2027-01-01','2027-01-03'].map(date=>({date}))
for(const [today,count,done] of [['2026-12-30',1,true],['2026-12-31',2,true],['2027-01-01',3,true],['2027-01-02',3,false],['2027-01-03',1,true],['2027-01-05',0,false]]){
 const s=summarize(JSON.parse(JSON.stringify(records)),today)
 assert.equal(s.current,count);assert.equal(s.done,done)
}
assert.equal(summarize(records,'2027-01-05').longest,3)
assert.equal(summarize(records,'2027-01-05').total,4)
const tiny=parseAlert('SBI A/c XX1122 debited ₹1 to Tara UPI Ref No. 123456789012 Avl bal Rs.2000')
assert.equal(tiny.amount,1);assert.equal(tiny.reference,'123456789012')
for(const source of ['SMS','com.truecaller','com.google.android.apps.messaging','com.samsung.android.messaging','other.sms'])assert(duplicate(tiny,{...tiny,source}))
console.log('Engagement boundaries and ₹1 source matching passed')
for (const currency of ['USD','CAD','EUR','AUD','GBP','SGD']){
 const foreign=parseAlert('Card spent '+currency+' 1.00')
 assert.equal(foreign.currency,currency)
 assert(!duplicate(foreign,tiny))
}
for(const secret of ['auth code','UPIPIN','CVV','pass code','login code','one time code']){
 assert.equal(parseAlert('Paid ₹1 '+secret+' 123456'),null)
}
for(const marker of ['O.T.P 1234','code is 9876','sign-in code','confirmation code','1234 is your code']){
 assert.equal(parseAlert('SBI paid ₹1 '+marker),null)
}
assert.equal(parseAlert("SBI A/c XX1122 debited by INR. 1.00 via UPI Ref.No. 123456789012. Not U? Call bank")?.reference,'123456789012')
assert.equal(parseAlert('UPI paid ₹1. Not you? Payment failed'),null)
