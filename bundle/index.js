import { z } from 'zod'
import {readFile} from 'node:fs/promises'
export const inject = ['sessionProjections','webServer']
const kind = z.enum(['idle','read','search','write','run','error','plan','wait','reply','done'])
const viewSchema = z.object({
  kind, at:z.number(), error:z.boolean(), active:z.boolean(),
  files:z.array(z.object({name:z.string(),kind,count:z.number()})),
  history:z.array(z.object({kind,label:z.string()})),
})
const pending = z.object({id:z.string(),kind,names:z.array(z.string()),label:z.string()})
const stateSchema = z.object({view:viewSchema,calls:z.array(pending),inherited:z.number()})
const init = (_,inherited=0)=>({inherited,calls:[],view:{kind:'idle',active:false,error:false,at:0,files:[],history:[]}})

// Never forward paths, contents, command text, model messages or tool outputs.
const basename = path=>typeof path==='string'?path.trim().split(/[\\/]/).at(-1).slice(-96):''
function action(data) {
  const raw = data.name.split('.').at(-1)
  const kind = /^(read|read_image)$/.test(raw)?'read'
    : /^(glob|grep|web_search|web_fetch|cordis_inspect)$/.test(raw)?'search'
    : /^(edit|write|apply_patch)$/.test(raw)?'write'
    : /^(timeline_|create_goal|update_goal|get_goal|subagent)/.test(raw)?'plan'
    : /^(ask_user_question|wait_agent)$/.test(raw)?'wait':'run'
  let names=[]
  if(kind==='read'||kind==='write') {
    let args
    try { args=JSON.parse(data.arguments) } catch { /* malformed calls still show the tool */ }
    if(raw==='apply_patch' && typeof args?.input==='string') {
      for(const match of args.input.matchAll(/^\*\*\* (?:Add|Update|Delete) File: ([^\r\n]+)/gm)) {
        names.push(basename(match[1]))
        if(names.length===16)break
      }
    } else names.push(basename(args?.file_path))
  }
  names=[...new Set(names.filter(Boolean))]
  const label=raw.slice(0,50)+(names.length?' · '+names[0]+(names.length>1?' +'+(names.length-1):''):'')
  return {id:data.callId,kind,label,names}
}

function fold(state,{type,data,time,seq}) {
  if(seq<state.inherited)return state
  const {view,calls}=state
  function change(kind,label,files=view.files,next=calls) {
    const history=label?[...view.history.slice(-23),{kind,label}]:view.history
    return {...state,calls:next,view:{kind,active:next.length>0,at:time,files,error:kind==='error',history}}
  }
  switch(type){
    case 'turn/start':return {...state,calls:[],view:{kind:'plan',active:false,at:time,error:false,files:[],history:[]}}
    case 'tool/call': {
      const a=action(data)
      return change(a.kind,a.label,view.files,[...calls.slice(-63),a])
    }
    case 'tool/result': {
      const id=data.message.toolCallId??data.message.source?.callId
      const a=calls.find(x=>x.id===id)
      if(!a)return state
      const next=calls.filter(x=>x.id!==id)
      if(data.error||data.message.isError)return change('error',a.label,view.files,next)
      let files=view.files
      for(const name of a.names){
        const old=files.find(f=>f.name===name)
        files=[{name,kind:a.kind,count:(old?.count||0)+1},...files.filter(f=>f!==old).slice(0,15)]
      }
      return change(next.at(-1)?.kind||(a.kind==='wait'?'plan':a.kind),null,files,next)
    }
    case 'assistant/message':return data.message.content?.some?.(b=>b.type==='text')?change('reply'):state
    case 'turn/end': {
      const reason=data.reason.kind
      return change(reason==='completed'?'done':reason==='error'?'error':'idle',null,view.files,[])
    }
    default:return state
  }
}

export async function apply(ctx) {
  if(ctx.webServer)ctx.effect(()=>ctx.webServer.register({
    kind:'exact',path:'/little-world/whale.glb',auth:'required',
    async resource(){
      return new Response(await readFile(new URL('./whale.glb',import.meta.url)),{headers:{
        'Content-Type':'model/gltf-binary','Cache-Control':'private, max-age=3600',
        'X-Content-Type-Options':'nosniff'
      }})
    }
  }))
  await ctx.sessionProjections.register({
    key:'littleWorld',stateVersion:2,stateSchema,init,apply:fold,
    wire:{viewSchema,view:state=>state.view},
  })
}
