const units='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const values:Record<string,number>=Object.fromEntries(units.map((v,i)=>[v,i]))
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((v,i)=>values[v]=20+i*10)
const scales:Record<string,number>={thousand:1000,lakh:100000,lakhs:100000}
function spoken(s:string){
 let total=0,part=0
 for(const word of s.split(/[^a-z]+/)){
  if(Object.hasOwnProperty.call(values,word))part+=values[word]
  else if(word==='hundred')part=(part||1)*100
  else if(Object.hasOwnProperty.call(scales,word)){total+=(part||1)*scales[word];part=0}
  else if(word!=='and'&&(part||total))break
 }
 return total+part
}
const rules:[RegExp,string][]=[
 [/சம்பளம்|\b(salary|paycheck|wages)\b/,'salary'],
 [/\b(client|project|freelance|freelancing)\b/,'freelance'],
 [/\b(cashback|reward|rewards)\b/,'cashback'],
 [/\b(dividend|dividends)\b/,'dividends'],
 [/\b(business|sales)\b/,'business'],
 [/வாடகை|\b(rent|rental|housing)\b/,'rent'],
 [/பால்|மளிகை|\b(groceries|grocery|ration|milk|vegetables|zepto|blinkit|dmart)\b/,'grocer'],
 [/உணவு|சாப்பாடு|டீ|\b(meal|lunch|dinner|breakfast|food|tea|coffee|snacks?|swiggy|zomato|biryani|pizza|restaurant|dosa|idli)\b/,'food'],
 [/பெட்ரோல்|பேருந்து|\b(fuel|petrol|diesel|uber|ola|auto|bus|train|metro|cab|rapido|taxi)\b/,'transport'],
 [/\b(emi|loan)\b/,'emi'],[/\b(medicines?|doctor|hospital|pharmacy)\b/,'health'],
 [/\b(school|college|tuition|course)\b/,'education'],[/\b(movie|netflix|cinema)\b/,'entertainment'],
 [/\b(shopping|clothes|amazon|flipkart)\b/,'shopping'],
 [/மின்சாரம்|\b(electricity|bills?|wifi|recharge|eb|internet)\b/,'electricity']
]
export function parseVoice<T extends {name:string;kind:string}>(text:string,categories:T[]){
 const s=text.toLowerCase().replace(/(\d),(?=\d)/g,'$1')
 if(/\b(otp|password|pin|failed|pending|request|verification|saved|savings)\b/.test(s))return null
 const digits=s.match(/(?:₹|rs\.?|inr|rupees)\s*(\d+(?:\.\d+)?)|([0-9]+(?:\.\d+)?)\s*(?:rupees|rs\b|inr|ரூபாய்)/)
 const numeric=s.match(/(\d+(?:\.\d+)?)\s*(thousand|lakhs?|hundred|k)\b/)
 const scaled=numeric?Number(numeric[1])*({k:1000,hundred:100,...scales} as Record<string,number>)[numeric[2]]:0
 const amount=Number(scaled||digits?.[1]||digits?.[2]||s.match(/\d+(?:\.\d+)?/)?.[0]||spoken(s))
 if(!Number.isFinite(amount)||amount<=0)return null
 const expense=/செலவு|செலுத்தினேன்|\b(spent|paid|expense|bought|debited|sent|purchased|paying)\b/.test(s)
 const income=/வரவு|சம்பளம்|பெற்றேன்|\b(paid me|received|salary|earned|income|credited|cashback|refund|wages|paycheck|dividends?|sold|freelance|got paid|got|deposit|profit|bonus)\b/.test(s)
 const type=income&&(!expense||/\b(got paid|paid me)\b/.test(s))?'income':'expense'
 const available=categories.filter(c=>c.kind===type)
 const tag=rules.find(([pattern])=>pattern.test(s))?.[1]
 const words=' '+s.replace(/[^\p{L}\p{M}]+/gu,' ')+' '
 const category=available.find(c=>words.includes(' '+c.name.toLowerCase()+' '))||
  (tag&&available.find(c=>c.name.toLowerCase().startsWith(tag)))||
  available.find(c=>/^(miscellaneous|other income|others?)$/i.test(c.name))
 return {type,amount,category} as const
}
