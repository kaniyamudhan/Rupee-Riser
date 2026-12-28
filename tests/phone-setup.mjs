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
  p.setDefaultTimeout(6000)
  await p.addInitScript(personal=>{
   window.androidBridge={}
   const status={personal,packages:[],access:false,sms:false}
   let mic='prompt'
   window.requests=[]
   window.Capacitor={
    PluginHeaders:['Dictation','Riser'].map(name=>({name,methods:['sharedPayment','drain','snapshot','status','sms','access','checkPermissions','requestPermissions'].map(name=>({name,rtype:'promise'}))})),
    async nativePromise(plugin,method,opts){
     if(method==='sharedPayment')return {}
     if(method==='drain')return {events:[]}
     if(method==='snapshot')return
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
  await p.close()
 }
 console.log('Simulated Android setup passed for both flavors')
} finally {await browser.close();await server.close()}
