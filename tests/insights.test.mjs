import assert from 'node:assert/strict'
import {answer} from '../src/lib/insights.ts'
import {occurrences} from '../src/lib/occurrences.ts'
const today='2026-12-30'
const accounts=[{id:'a',name:'Cash',currency:'INR'},{id:'b',name:'Savings bank',currency:'INR'}]
const categories=[{id:'f',name:'Food',monthlyBudget:3000,kind:'expense'}]
const txns=[['2026-12-30',1450],['2026-12-29',7000],['2026-11-30',1200],['2026-11-01',6000],['2025-12-30',800],['2026-12-22',0]].flatMap(([date,amount],i)=>[
 {date,type:'expense',amount,categoryId:i%2?'x':'f',accountId:i%2?'b':'a',merchant:'Cafe'},
 {date,type:'income',amount:amount*2,accountId:'a'},
 {date,type:'transfer',amount:30000,accountId:'a'}])
const data={accounts,categories,txns,habitLogs:[],goals:[],bills:[],currency:'INR',locale:'en-IN'}
let count=0
function ask(q,prev){count++;return answer(q,data,today,prev)}
for(const [when,expected] of Object.entries({'today':1450,'yesterday':7000,'this week':8450,'last week':0,'this month':8450,'last month':7200,'previous month':7200,'this year':15650,'last year':800,'last 7 days':8450,'last 30 days':8450,'November 2026':7200,'2026-11-30 to 2026-12-29':8200})){
 for(const [phrase,mult] of [['How much did I spend',1],['Total expenses for',1],['What was my spending',1],['How much income did I earn',2],['Total income',2],['What is my net cash flow for',1],['Savings for',1],['How much have I saved',1]]){
  const q=phrase+' '+when+'?',r=ask(q)
  assert.equal(r.text.split(' · ').at(-1),'₹'+(expected*mult).toLocaleString('en-IN'),q+' '+r.text)
 }
}
let ctx
for(const [q,pattern] of [['What is this month’s expense?',/8,450/],['What about last month?',/7,200/],['Compare both.',/1,250 higher \(17.4%\)/],['Only food.',/250 higher/]]){
 const r=ask(q,ctx);assert.match(r.text,pattern);ctx=r.context
}
for(const q of ['What about last month?','Why?','weather today','Compare both','last 70 days spending','expenses 2026-02-30','income 2026-12-15 to 2026-03-01','predict my income'])assert.match(ask(q).text,/Which measure/)
for(const [q,r] of [['Cash expenses',/1,450/],['Food budget remaining',/1,550/],['Largest expenses',/7,000/],['Frequent merchants',/Cafe 3 payments/],['expenses March 2020',/No matching/],['streak statistics',/Best/],['upcoming bills',/No matching/],['habit completion',/0 habit/],['goal progress',/No goals/]])assert.match(ask(q).text,r)
const bill={frequency:'monthly',anchor:'2024-01-01',dueDay:31,lastPaidMonth:'2024-01'}
assert.deepEqual(occurrences([bill],'2024-02').map(b=>[b.date,b.paid]),[['2024-02-29',false]])
assert.equal(occurrences([bill],'2025-02')[0].date,'2025-02-28')
assert.equal(occurrences([{...bill,frequency:'weekly'}],'2024-01').length,5)
assert.equal(occurrences([{...bill,frequency:'custom',intervalDays:10}],'2024-01').length,4)
assert.equal(occurrences([{...bill,frequency:'yearly'}],'2024-02').length,0)
assert.match(ask('Expenses from Savings bank this month').text,/7,000/)
assert.match(ask('Compare November 2026 and December 2026 expenses').text,/1,250 higher/)
assert.match(ask('Spending trends').text,/7,200/)
console.log(count,'insight assertions and recurrence checks passed')
