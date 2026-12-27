// Rational operands keep decimals exact until the final half-up rounding to paise.
export function amountValue(raw:string):number {
  const text=raw.replace(/,/g,'.')
  if(!text||text.length>100)return NaN
  let i=0
  type Ratio=[bigint,bigint]
  function number():Ratio {
    const digits=/^(?:\d+(?:\.\d+)?|\.\d+)/.exec(text.slice(i))?.[0]
    if(!digits)throw Error()
    i+=digits.length
    const scale=10n**BigInt(digits.split('.')[1]?.length||0)
    const percent=text[i]==='%'
    if(percent)i++
    return [BigInt(digits.replace('.','')),scale*(percent?100n:1n)]
  }
  function term():Ratio {
    let [a,b]=number()
    while(text[i]==='*'||text[i]==='/'){
      const multiply=text[i++]==='*'
      const [x,y]=number()
      a*=multiply?x:y
      b*=multiply?y:x
    }
    return [a,b]
  }
  try{
    let [a,b]=term()
    while(i<text.length){
      const op=text[i++]
      if(op!=='+'&&op!=='-')return NaN
      const [x,y]=term()
      a=a*y+(op==='+'?1n:-1n)*b*x
      b*=y
    }
    if(!b||a<0)return NaN
    const cents=(200n*a+b)/(2n*b)
    return cents<=4503599627370495n?Number(cents)/100:NaN
  }catch{return NaN}
}
