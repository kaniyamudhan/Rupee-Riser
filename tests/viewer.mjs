import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='node_modules/.browser/'
const server=await createServer({server:{host:'127.0.0.1',port:5178,strictPort:true}})
await server.listen()
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
try{
 const p=await browser.newPage({viewport:{width:320,height:680},hasTouch:true})
 p.setDefaultTimeout(9000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<div style="break-after:page">Page one</div>Page two')
 const one=await p.pdf({pageRanges:'1'}),two=await p.pdf()
 await p.goto('http://127.0.0.1:5178/')
 await p.locator('.onboarding-overlay input').first().fill('Test')
 await p.getByText(/Get Started/).click()
 await p.locator('.land').waitFor()
 await p.evaluate(async ([one,two])=>{
  const {db}=await import('/src/db.ts')
  const docs=[await (await fetch('/logo.png')).blob(),new Blob([new Uint8Array(one)],{type:'application/pdf'}),new Blob([new Uint8Array(two)],{type:'application/pdf'}),new Blob(['broken'],{type:'application/pdf'}),new Blob(['broken'],{type:'image/png'})]
  const canvas=document.createElement('canvas');canvas.width=3800;canvas.height=5000
  docs.push(await new Promise(resolve=>canvas.toBlob(resolve)))
  for(const [i,fileBlob] of docs.entries()){
   const fileName='வணக்கம் 📁 Statement '+('x'.repeat(300))+'.archive.'+(fileBlob.type==='image/png'?'png':'pdf')
   await db.vaultDocs.put({id:String(i),title:'File '+i,category:'bills',fileBlob,fileName,fileType:fileBlob.type,fileSize:fileBlob.size,createdAt:i})
  }
 },[[...one],[...two]])
 await p.getByLabel('Document Library').click()
 await p.locator('.vault-row').first().waitFor()
 for(const [width,height] of [[320,680],[720,360],[390,844]]){
  await p.setViewportSize({width,height})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('.vault-row')).every(el=>el.querySelector('.filename').getBoundingClientRect().bottom<=el.querySelector('button').getBoundingClientRect().top)))
 }
 await p.screenshot({path:'evidence/v1-vault.png'})
 for(const i of [0,1,2,3,4,5]){
  await p.locator('.vault-row').filter({hasText:'File '+i}).getByText('View',{exact:true}).click()
  if(i===3||i===4)await p.getByText(i===3?/Cannot read this PDF/:/Image unavailable/).waitFor()
  else{
   const child=p.locator('.viewer img,.viewer canvas')
   await child.waitFor()
   await p.waitForTimeout(180)
   const centered=()=>child.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=el.closest('.viewer').getBoundingClientRect()
    return Math.abs(a.left+a.right-b.left-b.right)<3&&Math.abs(a.top+a.bottom-b.top-b.bottom)<3
   })
   assert(await centered(),'initial '+i)
   await p.getByLabel('Zoom in').click()
   assert(await centered(),'zoom '+i)
   if(i===0){
    const frame=p.locator('.viewer')
    await frame.scrollIntoViewIfNeeded()
    const {x,y,width,height}=await frame.boundingBox()
    const cx=x+width/2,cy=y+height/2
    const client=await p.context().newCDPSession(p)
    const gesture=(type,r)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{x:cx-r,y:cy,id:1},{x:cx+r,y:cy,id:2}]:[]})
    await gesture('touchStart',35)
    await gesture('touchMove',105)
    await gesture('touchEnd',0)
    assert((await child.boundingBox()).width>width*2)
    await p.mouse.move(cx,cy);await p.mouse.down()
    await p.mouse.move(cx+800,cy+800);await p.mouse.up()
    const box=await child.boundingBox()
    assert(box.x<=x+1&&box.y<=y+1&&box.x+box.width>=x+width-1)
    await p.getByText('Fit screen · Reset').click()
    assert(await centered())
    await frame.tap();await frame.tap()
    assert((await child.boundingBox()).width>width*1.5)
   }
   if(i===2){await p.getByText('Next',{exact:true}).click();await child.waitFor();await p.screenshot({path:'evidence/v1-preview.png'})}
  }
  await p.getByText('Close',{exact:true}).last().click()
 }
 assert.deepEqual(errors,[])
 console.log('Vault layout, zoom, large PNG, single and multipage PDF and corrupt files passed')
}finally{await browser.close();await server.close()}
