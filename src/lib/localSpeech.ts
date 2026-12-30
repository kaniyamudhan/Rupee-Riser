async function createModel(){
 const {pipeline}=await import('@xenova/transformers')
 return pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en')
}
let loading:ReturnType<typeof createModel>|undefined
export async function loadLocalSpeech(){
 const transcribe=await (loading??=createModel().catch(error=>{loading=undefined;throw error}))
 return async(blob:Blob)=>{
  const ac=new AudioContext({sampleRate:16000})
  try{
   const samples=(await ac.decodeAudioData(await blob.arrayBuffer())).getChannelData(0)
   const result=await transcribe(samples)
   return (Array.isArray(result)?result[0]?.text:result.text)?.trim()||''
  }finally{await ac.close()}
 }
}
