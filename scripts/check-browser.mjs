import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5194,strictPort:true}})
await server.listen()
try{await import('../tests/browser.mjs')}finally{await server.close()}
