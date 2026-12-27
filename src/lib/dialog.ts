export function confirmAction(message:string,strong=false) {
  return new Promise<boolean>(resolve=>{
    const dialog=document.createElement('dialog')
    dialog.className='card decision'
    const title=document.createElement('h2')
    title.textContent='Confirm change'
    const text=document.createElement('p')
    text.textContent=message
    const cancel=document.createElement('button')
    cancel.className='btn'
    cancel.textContent='Cancel'
    cancel.onclick=()=>dialog.close()
    const yes=document.createElement('button')
    yes.className='btn'
    yes.textContent='Confirm'
    yes.onclick=()=>dialog.close('yes')
    dialog.append(title,text)
    if(strong){
      const field=document.createElement('input')
      field.placeholder='Type CONFIRM'
      field.className='input'
      yes.disabled=true
      field.oninput=()=>yes.disabled=field.value!=='CONFIRM'
      dialog.append(field)
    }
    const hide=()=>{if(document.hidden)dialog.close()}
    document.addEventListener('visibilitychange',hide)
    dialog.onclose=()=>{
      document.removeEventListener('visibilitychange',hide)
      dialog.remove()
      resolve(dialog.returnValue==='yes')
    }
    dialog.append(cancel,yes)
    document.body.append(dialog)
    dialog.showModal()
    cancel.focus()
  })
}
