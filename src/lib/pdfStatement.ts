import {GlobalWorkerOptions,getDocument} from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc=worker
export async function pdfRows(file:File){
  const task=getDocument({data:new Uint8Array(await file.arrayBuffer()),useWorkerFetch:false,useWasm:false,disableFontFace:true})
  const rows=[['Date','Signed amount','Merchant']]
  try{
    const doc=await task.promise
    if(doc.numPages>40)throw Error()
    for(let i=1;i<=doc.numPages;i++){
      const page=await doc.getPage(i)
      const text=await page.getTextContent()
      const lines=new Map<number,string[]>()
      for(const item of text.items){
        if(!('str' in item))continue
        const y=Math.round(item.transform[5])
        if(!lines.has(y))lines.set(y,[])
        lines.get(y)!.push(item.str)
      }
      for(const parts of lines.values()){
        const line=parts.join(' ').trim()
        if(!/^\d{4}-\d\d-\d\d\s/.test(line))continue
        const match=line.match(/^(\d{4}-\d\d-\d\d)\s+([^\d]{1,64}?)\s+([+-][\d,]+(?:\.\d{1,2})?)$/)
        if(!match||rows.length>1000)throw Error()
        rows.push([match[1]!,match[3]!,match[2]!.trim()])
      }
      page.cleanup()
    }
    if(rows.length===1)throw Error()
    return rows
  }finally{await task.destroy()}
}
export const openPdf=(data:Uint8Array)=>getDocument({data,useWorkerFetch:false,useWasm:false})
