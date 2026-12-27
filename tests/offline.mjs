import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readdirSync} from 'node:fs'
import {preview} from 'vite'
const root='node_modules/.browser/'
const server=await preview({preview:{host:'127.0.0.1',port:5195,strictPort:true}})
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
try{
 const context=await browser.newContext({viewport:{width:360,height:820}})
 const p=await context.newPage()
 p.setDefaultTimeout(8000)
 const url='http://127.0.0.1:5195'
 await p.goto(url+'/favicon.svg')
 await p.evaluate(()=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('money-manager',30)
   req.onupgradeneeded=()=>{
     const db=req.result
     for(const [name,indexes] of Object.entries({
       accounts:'type name archived',categories:'kind name order',transactions:'date type accountId categoryId toAccountId',
       photos:'txnId',settings:'',goals:'category isCompleted createdAt',goalContributions:'goalId date',habits:'timeOfDay frequency isArchived',
       habitLogs:'habitId date completed',streaks:'',rewardClaims:'date type',pointTransactions:'date createdAt',badges:'unlocked',
       healthLogs:'date',healthScreenings:'date',vaultDocs:'category createdAt',recurringBills:'dueDay categoryId',diaryNotes:'date createdAt'
     })){
       const store=db.createObjectStore(name,{keyPath:name==='settings'?'key':'id'})
       if(indexes)for(const key of indexes.split(' '))store.createIndex(key,key)
       if(name==='settings')store.put({key:'app',value:{hasCompletedOnboarding:true,userName:'Legacy',pinCode:'5271',isPinEnabled:true}})
       if(name==='diaryNotes'){
         store.put({id:'legacy',date:'2026-12-24',body:'legacy body',createdAt:1})
         store.put({id:'undated',body:'recover me',createdAt:2})
       }
       if(name==='accounts')store.put({id:'one',name:'Legacy account',type:'bank',openingBalance:540,currency:'INR',createdAt:1})
       if(name==='transactions')store.put({id:'example',date:'2026-12-24',type:'expense',amount:40,accountId:'one',createdAt:1})
     }
   }
   req.onsuccess=()=>{req.result.close();resolve()}
   req.onerror=()=>reject(req.error)
 }))
 await p.goto(url)
 const unlock=async()=>{
   await p.getByLabel('Verify PIN').fill('5271')
   await p.getByRole('button',{name:'Continue'}).click()
   await p.locator('.land').waitFor()
 }
 await unlock()
 console.log('Production migration and unlock in',Math.round(await p.evaluate(()=>performance.now())),'ms including automation')
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await context.setOffline(true)
 await p.reload()
 await unlock()
 await p.getByRole('button',{name:'Diary Cottage'}).click()
 await p.getByLabel('Diary date').fill('2026-12-24')
 await p.locator('article').filter({hasText:'legacy body'}).waitFor()
 await p.getByText(/Bookshelf/).click()
 await p.getByText(/recover me/).waitFor()
 const state=await p.evaluate(()=>new Promise(resolve=>{
   const r=indexedDB.open('money-manager')
   r.onsuccess=()=>{
     const tx=r.result.transaction(['settings','accounts','transactions'])
     const settings=tx.objectStore('settings').get('app')
     const a=tx.objectStore('accounts').get('one'),t=tx.objectStore('transactions').get('example')
     tx.oncomplete=()=>resolve([r.result.version,!!settings.result.value.pinCode,settings.result.value.pinSalt.startsWith('v2.'),a.result.openingBalance,t.result.amount])
   }
 }))
 assert.deepEqual(state,[40,false,true,540,40])
 console.log('Production PWA offline reload, legacy PIN upgrade, v3 data, diary and undated recovery passed')
}finally{await browser.close();await server.close()}
