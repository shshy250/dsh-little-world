const key='little-world:settings:1'
export function preferences(){
  let p
  try{p=JSON.parse(localStorage.getItem(key))}catch{}
  return {model:['custom','simple'].includes(p?.model)?p.model:'whale',size:p?.size>=.75&&p.size<=1.4?Number(p.size):1,fps:[15,30,60].includes(p?.fps)?p.fps:30,shadows:p?.shadows!==false,revision:0}
}

// The root settings page and the session viewport can mount independently.
let current
const listeners=new Set()
export const snapshot=()=>current??=preferences()
export function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function configure(patch){
  current={...snapshot(),...patch}
  try{localStorage.setItem(key,JSON.stringify(current))}catch{}
  for(const notify of listeners)notify()
}
