import type {AlertItem} from './alerts'
export function csvRows(input:string) {
  const rows:string[][]=[]
  let row:string[]=[],quoted=false,field=''
  for(let i=0;i<=input.length;i++){
    const c=input[i]??'\n'
    if(c==='"'){
      if(quoted&&input[i+1]==='"'){field+='"';i++}
      else quoted=!quoted
    }else if(!quoted&&(c===','||c==='\n')){
      row.push(field.trim());field=''
      if(c==='\n'){
        if(row.some(Boolean))rows.push(row)
        row=[]
      }
    }else field+=c
  }
  if(quoted||rows.length<2||rows.some(r=>r.length!==rows[0]!.length))throw Error('Use a CSV with a header and consistent columns.')
  return rows
}
export async function statementRow(fields:string[],mapping:number[],accountId:string,index:number):Promise<AlertItem>{
  const [day='',signed='',description='',ref='']=mapping.map(i=>fields[i]||'')
  const at=new Date(day+'T12:00:00').getTime()
  const amount=Number(signed.replace(/,/g,''))
  if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(at)||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day||
    !/^[+-]?(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(signed)||!amount||Math.abs(amount)>1e12||
    /otp|pass.?word|pass.?code|cvv|cvc|upi.?pin|(?:security|auth|login|access).?code|one.?time|\bpin\b|verification|pending|failed|declined|request/i.test(description+ref))throw Error('Check date, amount and status on row '+(index+2))
  const merchant=description.slice(0,64).toLowerCase()
  const reference=ref.toLowerCase()
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([accountId,day,amount,merchant,reference,index])))
  return {id:'csv-'+Array.from(new Uint8Array(digest)).join('-'),source:'CSV',amount:Math.abs(amount),type:amount<0?'expense':'income',at,merchant,reference,accountId,state:'Review'}
}
