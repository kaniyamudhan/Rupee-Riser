import {unlink,access} from 'node:fs/promises'
// Vite copies a legacy APK from public. Never ship it inside another APK.
const apk='dist/rupee-raiser-latest.apk'
try {await access(apk);await unlink(apk)} catch(error){if(error.code!=='ENOENT')throw error}
