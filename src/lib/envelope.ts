const encoder=new TextEncoder()
function encode(bytes:Uint8Array){
  const chunks=[]
  for(let i=0;i<bytes.length;i+=24576)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
  return chunks.join('')
}
function decode(text:string){
  const bytes=new Uint8Array(Math.floor(text.length*3/4))
  let pos=0
  for(let i=0;i<text.length;i+=65536){
    const raw=atob(text.slice(i,i+65536))
    for(let j=0;j<raw.length;j++)bytes[pos++]=raw.charCodeAt(j)
  }
  return bytes.subarray(0,pos)
}
async function key(password:string,salt:BufferSource){
  const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(json:string,password:string){
  if(password.length<12)throw Error('Use at least 12 characters for your backup passphrase.')
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(password,salt),encoder.encode(json))
  return JSON.stringify({envelope:'rr-aes-gcm-1',salt:encode(salt),iv:encode(iv),payload:encode(new Uint8Array(bytes))})
}
export async function unseal(text:string,password:string){
  const data=JSON.parse(text)
  if(!data.envelope)return text
  if(data.envelope!=='rr-aes-gcm-1')throw Error('Unsupported backup format')
  try{
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(data.iv)},await key(password,decode(data.salt)),decode(data.payload))
    return new TextDecoder().decode(bytes)
  }catch{throw Error('Incorrect backup passphrase or damaged file.')}
}
