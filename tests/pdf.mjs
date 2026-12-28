import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5183,strictPort:true}})
await server.listen()
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='node_modules/.browser/'
const browser=await chromium.launch({executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
try{
 const p=await browser.newPage()
 await p.setContent('<p>2026-12-01 Cafe -12.50</p>')
 const bytes=await p.pdf()
 await p.goto('http://127.0.0.1:5183/')
 const rows=await p.evaluate(async bytes=>{
    const {pdfRows}=await import('/src/lib/pdfStatement.ts')
    return pdfRows(new File([new Uint8Array(bytes)],'sample.pdf'))
 },[...bytes])
 assert.deepEqual(rows[1],['2026-12-01','-12.50','Cafe'])
 console.log('Local PDF extraction passed')
}finally{await browser.close();await server.close()}
