import {loadAvatar} from './avatar.js'

// Never use the legacy character as a placeholder, even on a failed GLB load.
export function characterSlot(simple,notify,load=getAvatar){
  let key,controller,ready
  function clear(){controller?.abort();ready?.dispose();ready=null}
  return {clear,get ready(){return ready},sync({model='whale',revision}){
    const next=model+':'+revision
    if(next===key)return ready
    clear();key=next
    if(model==='simple'){ready=simple();notify(model);return ready}
    controller=new AbortController();const {signal}=controller
    notify('loading')
    load(model,signal).then(a=>{
      if(signal.aborted){a.dispose();return}
      ready=a;notify(model)
    }).catch(err=>{if(!signal.aborted){console.warn('Whale island GLB',err);notify('loadError')}})
    return null
  }}
}

// One user-selected file per local browser origin, never sent to the host.
export async function localModel(file){
  const db=await new Promise((resolve,reject)=>{
    const open=indexedDB.open('little-world-avatars',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('models')
    open.onerror=()=>reject(open.error);open.onsuccess=()=>resolve(open.result)
  })
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction('models',file===undefined?'readonly':'readwrite'),store=tx.objectStore('models')
    const req=file===undefined?store.get('current'):file===null?store.delete('current'):store.put(file,'current')
    tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
  })}finally{db.close()}
}
export async function getAvatar(model,signal){
  let buffer
  if(model==='custom'){
    const file=await localModel();if(!file)throw Error('No saved GLB')
    buffer=await file.arrayBuffer()
  }else{
    const response=await fetch('/little-world/whale.glb?v=54f8e2b2',{signal,credentials:'same-origin'})
    if(!response.ok)throw Error('GLB '+response.status)
    buffer=await response.arrayBuffer()
  }
  signal.throwIfAborted()
  return loadAvatar(buffer)
}
