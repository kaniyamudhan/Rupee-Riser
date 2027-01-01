import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
const root='node_modules/.browser/'
const server=await createServer({server:{host:'127.0.0.1',port:5186,strictPort:true}})
await server.listen()
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
try{
 for(const android of [false,true]){
 const p=await browser.newPage({viewport:{width:360,height:780},acceptDownloads:true})
 p.setDefaultTimeout(14000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 if(android)await p.addInitScript(()=>{
  window.androidBridge={}
  window.localStorage.setItem('phone-setup-v1','done')
  let pieces=[],read=false,index=0
  window.Capacitor={
   PluginHeaders:['Dictation','Riser','Reminders','BackupFile'].map(name=>({name,methods:['choose','chunk','printReport','sync','sharedPayment','drain','snapshot','status','checkPermissions'].map(name=>({name,rtype:'promise'}))})),
   async nativePromise(plugin,method,opts){
    if(method==='choose'){
     read=opts.read;index=0
     if(!read)pieces=[]
     return {token:'test'}
    }
    if(method==='chunk'){
     if(read)return index===pieces.length?{done:true}:{data:pieces[index++]}
     if(opts.data.length>131072)throw Error('Oversized bridge call')
     pieces.push(opts.data)
     if(opts.done)window.exported=pieces.map(v=>atob(v)).join('')
     return {}
    }
    if(method==='printReport'){window.printed=opts.html;return}
    if(method==='drain')return {events:[]}
    if(method==='status')return {packages:[],metrics:{},allowed:false}
    return {}
   }
  }
 })
 await p.goto('http://127.0.0.1:5186/')
 await p.locator('.onboarding-overlay input').first().fill('Test')
 await p.getByText(/Get Started/).click()
 await p.locator('.land').waitFor()
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 await p.evaluate(async()=>{
  const {db}=await import('/src/db.ts')
  const a=await db.accounts.toCollection().first()
  await db.transactions.put({id:'expense',date:'2026-12-15',accountId:a.id,amount:245,type:'expense',merchant:'Tea, shop',note:'=1+2',createdAt:1})
  await db.diaryNotes.put({id:'test',date:'2026-12-15',body:'தமிழ் 🎉',createdAt:1})
  const fileBlob=new Blob([new Uint8Array(1048577).fill(42)],{type:'application/pdf'})
  await db.vaultDocs.put({id:'doc',fileName:'பணம்.pdf',fileBlob,fileSize:fileBlob.size,fileType:fileBlob.type,createdAt:1,title:'Test',category:'bills'})
  await db.photos.put({id:'pic',txnId:'expense',createdAt:1,blob:new Blob(['abc'],{type:'image/png'})})
  await db.settings.put({key:'matchSeconds',value:60})
 })
 await click('Personal Home')
 await p.getByText('Security and data',{exact:true}).click()
 await click('Export backup')
 await click("Save encrypted backup")
 assert.equal(await p.evaluate(()=>document.activeElement.id),"backup-password")
 await p.getByPlaceholder('At least 12 characters').fill('test passphrase')
 const wait=android?null:p.waitForEvent('download')
 await click('Save encrypted backup')
 let bytes
 if(android)await p.waitForFunction(()=>window.exported?.startsWith('{"envelope"'))
 else bytes=readFileSync(await (await wait).path())
 await p.getByRole('dialog',{name:'Export backup'}).waitFor({state:'hidden'})
 const text=android?await p.evaluate(()=>window.exported):bytes.toString()
 assert.equal(JSON.parse(text).envelope,'rr-aes-gcm-1')
 assert(!text.includes('Tea, shop'))
 const clear=()=>p.evaluate(async()=>{
  const {db}=await import('/src/db.ts')
  for(const table of [db.transactions,db.diaryNotes,db.vaultDocs,db.photos])await table.clear()
  await db.settings.delete('matchSeconds')
 })
 await clear()
 if(android)await click('Restore backup')
 else await p.getByLabel('Restore backup',{exact:true}).setInputFiles({name:'saved.json',mimeType:'application/json',buffer:bytes})
 const field=p.getByRole('dialog',{name:'Open backup'}).locator('input')
 await field.fill('wrong passphrase')
 await click('Preview backup')
 await p.getByRole('alert').filter({hasText:/Incorrect/}).waitFor()
 await field.fill('test passphrase')
 await click('Preview backup')
 await click('Confirm Merge')
 await p.getByRole('dialog',{name:'Selective Backup Restore'}).waitFor({state:'hidden'})
 assert.deepEqual(await p.evaluate(async()=>{
  const {db}=await import('/src/db.ts')
  return [(await db.transactions.get('expense')).amount,(await db.diaryNotes.get('test')).body,(await db.vaultDocs.get('doc')).fileBlob.size,await (await db.photos.get('pic')).blob.text(),(await db.settings.get('matchSeconds')).value]
 }),[245,'தமிழ் 🎉',1048577,'abc',60])
 const download=android?null:p.waitForEvent('download')
 await click('Transactions CSV')
 if(android)await p.waitForFunction(()=>window.exported?.includes('Tea, shop'))
 const csv=android?await p.evaluate(()=>window.exported):readFileSync(await (await download).path(),'utf8')
 assert(csv.includes('"Tea, shop"')&&csv.includes("'=1+2"))
 if(android){
  await click('Export backup')
 await click("Save encrypted backup")
 assert.equal(await p.evaluate(()=>document.activeElement.id),"backup-password")
  await click('Print / PDF');await click('Open print dialog')
  await p.waitForFunction(()=>window.printed?.includes('245'))
 }
 assert.deepEqual(await p.evaluate(async()=>{
  const {db}=await import('/src/db.ts')
  const {buildSelectiveBackup,restoreFullBackup,inspectBackupJSON}=await import('/src/lib/backup.ts')
  const cat=await db.categories.toCollection().first()
  await db.categories.update(cat.id,{monthlyBudget:999})
  const selective=await buildSelectiveBackup(['budgets'])
  const modules=inspectBackupJSON(JSON.stringify(selective)).availableModules
  await db.categories.update(cat.id,{name:'Preserve me',monthlyBudget:500})
  await restoreFullBackup(JSON.stringify(selective))
  let errors=0
  for(const bad of [{diaryNotes:[{id:'x'},{id:'x'}]},{vaultDocs:[{id:'missing'}]},{transactions:[{id:'t',amount:-2}]},{diaryNotes:[{id:'no'}]},{diaryNotes:[{id:'test',date:'2026-12-01',body:'must roll back'}],settings:{},extras:[{key:'paper',value:{}}]}]){
   try{await restoreFullBackup(JSON.stringify({app:'rupee-raiser',version:2,...bad}))}catch{errors++}
  }
  const restored=await db.categories.get(cat.id)
  return [modules,restored.name,restored.monthlyBudget,await db.transactions.count(),await db.vaultDocs.count(),(await db.diaryNotes.get('test')).body,errors]
 }),[['budgets'],'Preserve me',999,1,1,'தமிழ் 🎉',5])
 assert.deepEqual(errors,[])
 console.log(android?'Simulated Android':'Web','encrypted UI round trip, attachment, retry, CSV, selective restore and rollback passed')
 await p.close()
 }
}finally{await browser.close();await server.close()}
