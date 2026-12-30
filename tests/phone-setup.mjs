import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5182,strictPort:true}})
await server.listen()
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='node_modules/.browser/'
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
try {
 for(const personal of [true,false]){
  const p=await browser.newPage({viewport:{width:320,height:680}})
  p.setDefaultTimeout(20000)
  await p.addInitScript(personal=>{
   window.androidBridge={}
   const status={personal,metrics:{},midorima:false,packages:[],access:false,sms:false}
   let mic='prompt'
   window.requests=[]
   window.Capacitor={
    PluginHeaders:['Dictation','Riser','Reminders'].map(name=>({name,methods:['widgetFont','sync','sharedPayment','drain','snapshot','status','sms','access','checkPermissions','requestPermissions'].map(name=>({name,rtype:'promise'}))})),
    async nativePromise(plugin,method,opts){
     if(method==='sync'){window.plan=JSON.parse(opts.plan);return}
     if(method==='sharedPayment')return {}
     if(method==='drain')return {events:[]}
     if(method==='snapshot')return
     if(method==='widgetFont'){status.midorima=!opts.reset;return status}
     if(method==='status')return status
     if(method==='checkPermissions')return {mic}
     window.requests.push([method,opts])
     if(method==='requestPermissions'){mic='denied';return {mic}}
     if(method==='sms')status.sms=opts.enabled
     if(method==='access')status.access=true
     return status
    }
   }
  },personal)
  await p.clock.setFixedTime(new Date(2026,11,30,10))
  await p.goto('http://127.0.0.1:5182/')
  await p.locator('.onboarding-overlay input').first().fill('Test')
  await p.getByText(/Get Started/).click()
  await p.locator('.phone-setup').waitFor()
  const button=name=>p.getByRole('button',{name,exact:true})
  await button('Open notification access').waitFor()
  assert.deepEqual(await p.evaluate(()=>window.requests),[])
  await button('Allow microphone').click()
  await p.getByText(/Microphone off/).waitFor()
  assert.equal(await button('Allow incoming SMS').count(),Number(personal))
  if(personal){
   await button('Allow incoming SMS').click()
   await p.getByText(/SMS enabled/).waitFor()
  }
  await button('Open notification access').click()
  await p.getByText(/Access on/).waitFor()
  assert.deepEqual(await p.evaluate(()=>window.requests.at(-1)),['access',{defaults:false}])
  await button('Continue').click()
  await p.reload()
  await p.waitForSelector('.land')
  assert.equal(await p.locator('.phone-setup').count(),0)
  await p.evaluate(async()=>{
   const {db}=await import('/src/db.ts')
   await db.habits.put({id:'h',name:'Synthetic',frequency:'daily'})
   await db.recurringBills.put({id:'b',anchor:'2026-12-01',frequency:'monthly',dueDay:31,amount:300,title:'Private name'})
  })
  await p.waitForFunction(()=>window.plan?.days['2026-12-30'].habits==='pending'&&window.plan.days['2026-12-30'].bills==='1')
  const plan=await p.evaluate(()=>window.plan)
  assert.equal(plan.days['2026-12-31'].bills,'0')
  assert.equal(plan.days['2027-01-02'].bills,'-2')
  assert(!JSON.stringify(plan).includes('Private name'))
  await p.evaluate(async()=>{
   const {db}=await import('/src/db.ts')
   await db.habitLogs.put({id:'l',habitId:'h',date:'2026-12-30',completed:true})
   await db.recurringBills.update('b',{lastPaidMonth:'2026-12'})
   await db.categories.put({id:'cat',kind:'expense',monthlyBudget:100})
  })
  await p.waitForFunction(()=>!window.plan.days['2026-12-30'].habits&&!window.plan.days['2026-12-30'].bills&&!window.plan.days['2027-01-01'].planning)
  assert.equal(await p.evaluate(()=>window.plan.days['2027-01-31'].bills),'0')
  console.log('Payment, habit and monthly schedule changes passed')
  await button('Personal Home').click()
  await p.getByText('Personalization',{exact:true}).click()
  await button('Choose Midorima TTF').click()
  await button('Restore system font').click()
  await button('Choose Midorima TTF').waitFor()
  console.log('Simulated widget font import and reset passed')
  await p.close()
 }
 console.log('Simulated Android setup passed for both flavors')
} finally {await browser.close();await server.close()}
