import {chromium} from 'playwright-core'
import {readdirSync,writeFileSync,mkdirSync} from 'node:fs'
const root='node_modules/.browser/'
const browser=await chromium.launch({args:['--no-sandbox'],executablePath:root+readdirSync(root).find(x=>x.startsWith('chromium_headless'))+'/chrome-headless-shell-linux64/chrome-headless-shell'})
const page=await browser.newPage()
const out='android/app/src/main/res/drawable-nodpi/'
mkdirSync(out,{recursive:true})
async function draw(name,w,h,body){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>'
 const data=await page.evaluate(async({svg,w,h})=>{
  const c=document.createElement('canvas'),i=new Image()
  c.width=w;c.height=h;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await i.decode();c.getContext('2d').drawImage(i,0,0)
  return c.toDataURL('image/webp',.94).split(',')[1]
 },{svg,w,h})
 for(const dir of ['public/',out])writeFileSync(dir+name+'.webp',Buffer.from(data,'base64'))
}
const oval=(x,y,a,b,c)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`
const grad=(k,a,b,c)=>`<radialGradient id="${k}" cx=".36" cy=".26" r=".76"><stop stop-color="${a}"/><stop offset=".7" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
const stroke=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`
const gold='url(#g)',cream='url(#c)',leaf='url(#l)',ink='#542c28'
const palette=grad('g','#fff6a1','#ffb126','#d76619')+grad('c','#fffef6','#fff0c3','#efad66')+grad('l','#d6f584','#67b767','#268061')
const star=(x,y)=>`<g transform="translate(${x} ${y})">${path('M0 -19 Q3 -3 15 0 Q3 3 0 19 Q-3 3 -15 0 Q-3 -3 0 -19',gold)}</g>`
for(const [n,name] of ['happy','excited','curious','waiting','sleepy','proud','celebrating','pout','welcome'].entries()){
 let face=''
 for(const x of [96,160]){
  face+=oval(x<128?77:179,153,15,8,'#ff9572')
  face+=[1,4,5,6].includes(n)?stroke('M'+(x-11)+' 133 q11 '+(n===4?15:-19)+' 22 0',ink,7):oval(x,132,10,n===2&&x===96?17:13,ink)+oval(x-3,127,4,5,'white')
  if(n===7||n===2&&x===96)face+=stroke('M'+(x-8)+' 108 l16 '+(x<128?5:-5),ink,4)
 }
 face+=n===3||n===4?oval(128,153,6,7,ink):[1,6,8].includes(n)?path('M109 146 Q128 151 147 146 Q128 190 109 146',ink)+oval(128,160,8,4,'#fd8675'):stroke('M115 150 q13 '+(n===7?-11:16)+' 26 0',ink,5)
 const up=[1,6,8].includes(n)
 await draw('pip_'+name,256,256,palette+oval(128,230,88,13,'#61331135')+
 oval(90,221,27,15,gold)+oval(166,221,27,15,gold)+oval(128,168,74,57,gold)+oval(128,195,43,28,cream)+
 oval(128,127,98,83,gold)+oval(128,141,82,55,cream)+
 path('M129 56 Q74 59 73 16 Q124 8 129 56',leaf)+path('M125 56 Q126 0 184 8 Q179 57 125 56',leaf)+
 oval(39,up?151:183,19,27,gold)+oval(217,up?143:183,19,27,gold)+face+
 star(128,200)+(up?star(25,61)+star(224,45):''))
}
for(const night of [false,true]){
 let scene=palette+grad('sky',night?'#9181ab':'#fffad6',night?'#404976':'#a3dcf7',night?'#222e53':'#68bdeb')+path('M0 0H960V720H0Z','url(#sky)')+oval(745,122,79,79,'#ffefac52')+oval(745,122,57,57,cream)
 for(const [x,y] of [[145,111],[398,197],[856,245]]){
  scene+='<g opacity="'+(night?.17:.85)+'">'+oval(x,y,118,29,cream)+oval(x-45,y-18,40,33,cream)+oval(x+12,y-26,56,49,cream)+'</g>'
 }
 scene+=oval(198,653,660,330,night?'#3f5868':'#71bb99')+oval(810,697,642,330,night?'#304e54':leaf)+oval(95,823,1100,365,night?'#223e44':leaf)
 scene+=path('M500 465 Q810 502 521 585 Q330 640 641 720 H360 Q220 599 480 553 Q723 504 500 465',night?'#877467':'#ffdf96')
 for(const x of [86,180,764,864]){
  scene+=stroke('M'+x+' 469v-98','#70442e',16)+oval(x,354,52,91,night?'#1d4146':leaf)
 }
 scene+=path('M205 520L310 354L465 504Z',gold)+path('M205 520L310 354L382 513Z',cream)+path('M245 518L310 391L348 515Z','#93482b')+oval(390,510,42,42,'#ffe5894f')+oval(390,510,13,19,gold)
 for(let i=0;i<80;i++){
  let x=i*163%960,y=530+i*73%190
  if(x>260&&x<670)continue
  scene+=oval(x,y,8,8,i%3?cream:gold)+oval(x,y,3,3,'#f99830')
 }
 await draw(night?'dusk':'meadow',960,720,scene)
}
await browser.close()
