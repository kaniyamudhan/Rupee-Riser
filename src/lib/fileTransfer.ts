import {Capacitor,registerPlugin} from '@capacitor/core'

export const onAndroid=Capacitor.getPlatform()==='android'
export const backupFile=registerPlugin<{
 choose(options:{read:boolean;csv?:boolean;name?:string}):Promise<{token:string}>
 chunk(data:{token:string;data?:string;done?:boolean;cancel?:boolean}):Promise<{done?:boolean;data?:string}>
 printReport(options:{html:string}):Promise<void>
}>('BackupFile')

function encode(bytes:Uint8Array){
 let value=''
 for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(value)
}

export async function saveFile(blob:Blob,name:string){
 if(!onAndroid){
  const url=URL.createObjectURL(blob)
  const link=document.createElement('a')
  link.href=url;link.download=name
  document.body.appendChild(link)
  try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
  return
 }
 const {token}=await backupFile.choose({read:false,csv:name.endsWith('.csv'),name})
 try{
  const size=98304
  for(let start=0;start<blob.size;start+=size){
   const bytes=new Uint8Array(await blob.slice(start,start+size).arrayBuffer())
   await backupFile.chunk({token,data:encode(bytes),done:start+size>=blob.size})
  }
 }catch(error){
  await backupFile.chunk({token,cancel:true}).catch(()=>{})
  throw error
 }
}

export async function selectAndroidBackup(){
 const {token}=await backupFile.choose({read:true})
 try{
  const decoder=new TextDecoder('utf-8',{fatal:true})
  const parts:string[]=[]
  while(true){
   const {done,data}=await backupFile.chunk({token})
   if(done)break
   const raw=atob(data!)
   const bytes=new Uint8Array(raw.length)
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
   parts.push(decoder.decode(bytes,{stream:true}))
  }
  parts.push(decoder.decode())
  return parts.join('')
 }catch(error){
  await backupFile.chunk({token,cancel:true}).catch(()=>{})
  throw error
 }
}

// The lock screen can unmount Settings while Android's picker is in front.
// Retain only the selected file contents in memory until preview or cancellation.
let selected:string|null=null
const listeners=new Set<()=>void>()
export function subscribeBackup(fn:()=>void){
 listeners.add(fn)
 return ()=>{listeners.delete(fn)}
}
export const getSelection=()=>selected
export function setSelection(text:string|null){
 selected=text
 listeners.forEach(fn=>fn())
}
