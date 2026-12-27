const encode = (s:string) => new TextEncoder().encode(s)
const hex = (bytes:ArrayBuffer) => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('')
export const secret = () => hex(crypto.getRandomValues(new Uint8Array(16)).buffer)
export async function hashPin(pin:string, salt = 'v2.'+secret()) {
  const key = await crypto.subtle.importKey('raw',encode(pin),'PBKDF2',false,['deriveBits'])
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt:encode(salt),iterations:600000,hash:'SHA-256'},key,256)
  return {salt,hash:hex(bits)}
}
export async function verifyPin(pin:string, hash:string, salt:string) {
  if (!hash || !salt) return false
  const actual = salt.startsWith('v2.') ? (await hashPin(pin,salt)).hash :
    hex(await crypto.subtle.digest('SHA-256',encode(salt+':'+pin)))
  return actual === hash
}
export async function guarded(check:()=>Promise<boolean>) {
  const key = 'rr-attempts'
  const attempt = async () => {
    const {count=0,until=0} = JSON.parse(localStorage.getItem(key) || '{}')
    if (until>Date.now()) throw Error('Try again in '+Math.ceil((until-Date.now())/1000)+' seconds.')
    localStorage.setItem(key, JSON.stringify({count:count+1,until:Date.now()+(count<2?0:Math.min(3600,5*2**(count-2))*1000)}))
    if (!await check()) throw Error('Verification failed.')
    localStorage.removeItem(key)
  }
  return navigator.locks ? navigator.locks.request(key,attempt) : attempt()
}
