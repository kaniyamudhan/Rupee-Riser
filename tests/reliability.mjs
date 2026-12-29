import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5198,strictPort:true}})
await server.listen()
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='node_modules/.browser/'
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
try{
const p=await browser.newPage({viewport:{width:390,height:844}})
p.setDefaultTimeout(5000)
p.on('pageerror',e=>console.error(e))
await p.goto('http://127.0.0.1:5198/')
await p.waitForSelector('.onboarding-overlay')
await p.evaluate(async()=>{
 document.getElementById('root').hidden=true
 const f=window.fixture=await import('/tests/report-fixture.tsx')
 const {db,enqueue,parseAlert}=f
 const entry=parseAlert('SBI A/c XX1234 paid ₹23 to Tara via UPI')
 await Promise.all(['com.truecaller','messages','bank'].map(source=>enqueue({...entry,id:source,source,notificationKey:source})))
 await enqueue({...entry,id:'update',source:'bank',notificationKey:'bank',at:entry.at+1000})
 await enqueue({...entry,id:'second',source:'bank',merchant:'cafe'})
})
await p.reload()
await p.waitForSelector('.onboarding-overlay')
assert.deepEqual(await p.evaluate(async()=>{
 document.getElementById('root').hidden=true
 const f=window.fixture=await import('/tests/report-fixture.tsx')
 const {db,enqueue}=f
 const first=await db.events.get('com.truecaller')
 await enqueue({...first,id:'update'})
 for(const accountId of ['alpha','beta']){
  await db.accounts.put({id:accountId,name:accountId,currency:'INR',type:'bank',openingBalance:0})
  for(const month of ['2026-01','2026-02'])for(const type of ['income','expense'])for(const n of [1,2]){
   const categoryId=type+n
   await db.categories.put({id:categoryId,kind:type,name:categoryId,color:'#227755'})
   const amount=n*(type==='income'?100:10)+(accountId==='alpha'?1:2)+Number(month.slice(-1))
   await db.transactions.add({id:[month,type,n,accountId].join('-'),accountId,categoryId,type,date:month+'-01',amount})
  }
 }
 f.show('2026-01')
 return [await db.events.count(),first.sources.length,first.aliases.length]
}),[2,3,3])
for(const [account,month] of [['alpha','2026-01'],['beta','2026-02']]){
 await p.evaluate(m=>fixture.show(m),month)
 await p.getByLabel('Account',{exact:true}).selectOption(account)
 for(let i=0;i<30;i++){
  const type=i%2?'expense':'income'
  await p.locator('.seg button').nth(i%2?0:1).click()
  const expected=await p.evaluate(async({account,month,type})=>(await fixture.db.transactions.toArray()).filter(t=>t.date.startsWith(month)&&t.accountId===account&&t.type===type).reduce((s,t)=>s+t.amount,0),{account,month,type})
  const total=p.getByText('Total',{exact:true}).locator('..')
  assert.equal(await total.textContent(),'Total₹'+expected)
  const category=p.getByRole('button',{name:new RegExp(type+'1')}).first()
  if(i<2)await category.click()
  await p.locator('.rapi-detail').waitFor()
  assert.equal(await total.textContent(),'Total₹'+expected)
 }
 await p.locator('.rapi-detail .txn-row').first().click()
 assert((await p.title()).endsWith(account))
 await p.getByText('All Categories',{exact:true}).click()
 await p.locator('.rapi-detail').waitFor({state:'detached'})
 await p.getByText('Reset',{exact:true}).click()
}
console.log('Restart replay, 3 sources, same amount, 60 chart switches, drill-down, edit callback and reset passed')
}finally{await browser.close();await server.close()}
