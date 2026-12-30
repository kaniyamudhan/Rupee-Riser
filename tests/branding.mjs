import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='node_modules/.browser/'
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:5197,strictPort:true}})
try{
 const p=await browser.newPage({viewport:{width:410,height:1330}})
 await p.goto('http://127.0.0.1:5197/')
 await p.locator('.onboarding-overlay input').first().fill('Mira')
 await p.getByText(/Get Started/).click()
 assert.equal(await p.locator('.world-brand').evaluate(async img=>{await img.decode();return img.naturalWidth}),512)
 await p.getByRole('button',{name:'Personal Home',exact:true}).click()
await p.getByText('Personalization',{exact:true}).click()
 await p.locator('.quest-options summary').click()
 await p.locator('.quest-options').evaluate(el=>el.scrollIntoView({block:'center'}))
 await p.waitForTimeout(550)
 await p.locator('.quest-options').screenshot({path:'evidence/appearance.png'})
}finally{await browser.close();server.httpServer.close()}
