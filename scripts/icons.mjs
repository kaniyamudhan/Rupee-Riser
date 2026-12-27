import sharp from 'sharp'
const source='images/rupee-riser-original.png'
// Package the supplied image with a transparent, inset rounded mask.
async function icon(path,side,radius){
 const mask=Buffer.from(`<svg width="${side}" height="${side}"><rect x="0" y="0" width="${side}" height="${side}" rx="${side*radius}" fill="white"/></svg>`)
 await sharp(source).extract({left:21,top:22,width:1208,height:1208}).resize(side,side)
   .ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toFile(path+'.png')
}
await icon('public/logo',512,.31)
for(const [density,n] of Object.entries({m:48,h:72,xh:96,xxh:144,xxxh:192})){
 const dir='android/app/src/main/res/mipmap-'+density+'dpi/ic_launcher'
 await icon(dir,n,.31)
 await icon(dir+'_round',n,.5)
 await icon(dir+'_foreground',n*1.5,.31)
}
