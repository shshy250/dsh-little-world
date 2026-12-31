import React,{useState,useEffect,useRef} from 'react'
import {stage} from './stage.js'
import {useWorld} from './data.js'
import styles from './world.css'
import {Settings,labels,openView} from './settings.jsx'
import {subscribe,snapshot} from './preferences.js'
import {viewOptions,mirrorView} from './popout.js'
const zh={name:'鲸屿',open:'打开鲸屿 · 小小世界',room:'工作室',town:'小镇',mind:'星图',idle:'休息中',read:'阅读文件',search:'检索资料',write:'修改文件',run:'运行工具',error:'操作异常',plan:'整理计划',wait:'等待确认',reply:'生成回复',done:'本轮结束',zoom:'跟随',reset:'复位',close:'关闭',size:'切换大小',live:'实时',replay:'回放',log:'足迹',files:'文件',tasks:'计划',workers:'协作中',empty:'还没有记录',hint:'拖动旋转 · 滚轮缩放 · 点击电脑进入星图',townHint:'点击房屋查看会话 · 亮灯表示运行中',mindHint:'点击星点查看文件 · 点击核心返回',unsupported:'无法显示三维画面，请检查 WebGL 2 和硬件加速。',current:'当前会话',more:'查看记录',back:'回到当前会话',sample:'动作演示',stop:'回到实时',count:'次操作'}
const en={name:'Whale island',open:'Open Little world',room:'Studio',town:'Town',mind:'Stars',idle:'Resting',read:'Reading',search:'Searching',write:'Editing',run:'Running a tool',error:'Operation failed',plan:'Planning',wait:'Waiting',reply:'Responding',done:'Turn ended',zoom:'Follow',reset:'Reset',close:'Close',size:'Resize',live:'Live',replay:'Replay',log:'Activity',files:'Files',tasks:'Plan',workers:'helpers',empty:'No records yet',hint:'Drag to orbit · Scroll to zoom · Select the computer for stars',townHint:'Select a house · Lit windows mean running',mindHint:'Select a file · Select the core to return',unsupported:'Cannot render this scene. Check WebGL 2 and hardware acceleration.',current:'This chat',more:'Show activity',back:'Back to current chat',sample:'Animation demo',stop:'Go live',count:'operations'}
Object.assign(zh,{busy:'处理中',recent:'刚刚',note:'仅重演动作 · 文件和计划仍为实时数据',unfollow:'退出跟随'})
Object.assign(en,{busy:'Processing',recent:'Recent',note:'Actions only · Files and plan stay live',unfollow:'Stop following'})
const modes=['town','room','mind']
Object.assign(zh,{video:'视频画中画',document:'交互画中画',noView:'此客户端未提供可用的独立窗口接口。可使用右上角的放大按钮。',denied:'窗口请求被拒绝',notReady:'画面尚未就绪，请稍后重试',unavailable:'当前客户端不支持此模式',otherError:'打开窗口失败',sharing:'画中画播放中 · 在这里控制镜头',enlarge:'在 DSH 内放大'})
Object.assign(en,{video:'Video PiP',document:'Interactive PiP',noView:'No pop-out API is available. Use the expand button instead.',denied:'Window request denied',notReady:'View not ready. Try again shortly',unavailable:'Mode not supported by this client',otherError:'Could not open window',sharing:'Picture in picture · Control the camera here',enlarge:'Expand inside DSH'})
Object.assign(zh,labels.zh);Object.assign(en,labels.en)
Object.assign(zh,{character:'角色',display:'画面',loadError:'模型加载失败',loadingWhale:'正在加载大肥鱼…'})
Object.assign(en,{character:'Character',display:'Graphics',loadError:'Could not load the model',loadingWhale:'Loading the whale maid…'})
const tour=['idle','read','plan','write','run','error','write','run','done'].map(kind=>({kind,label:''}))
function Whale(){return <svg width="22" height="22" viewBox="0 0 36 36" aria-hidden="true"><path fill="#619dfa" d="M4 18a10 10 0 0 1 20 0q3-4 8-3-1 4-5 5l3 4q-3 1-6-1c-5 9-20 4-20-5"/><circle cx="10" cy="17" r="1.7" fill="white"/><path d="M14 7q-1-3-4-3m5 3q1-3 4-3" stroke="#48becf" strokeWidth="2.5" strokeLinecap="round" fill="none"/></svg>}
function Panel({host,t,close}){
  const [id,setId]=useState(host.sessionId),[mode,setMode]=useState('room'),[big,expand]=useState(false),[detail,show]=useState(''),[play,playback]=useState(null),[failed,fail]=useState(false)
  const live=useWorld(host,id),canvas=useRef(null),engine=useRef(null),ref=useRef(null),box=useRef(null),drag=useRef(null)
  const [following,follow]=useState(false),[,refresh]=useState(0)
  const prefs=React.useSyncExternalStore(subscribe,snapshot)
  const [status,setStatus]=useState('loading'),[external,setExternal]=useState(null),[blocked,block]=useState(false),[retry,bump]=useState(0)
  const busy=useRef(false),alive=useRef(true),video=useRef(null)
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false}},[])
  function dock(){setExternal(null)}
  async function detach(choice){
    if(external){dock();return}
    if(busy.current)return
    const choices=viewOptions(window,canvas.current,video.current)
    const selected=choice||choices[0]
    if(!selected){block({message:'noView',alternatives:[]});show('');return}
    block(false);busy.current=true
    try{
      const view=selected==='video'?await mirrorView(canvas.current,video.current,dock):await openView(selected,t,dock)
      if(!alive.current){if(view.video)view.close();else view.child.close()}else{setExternal(view);show('')}
    }catch(err){
      const message=({NotAllowedError:'denied',SecurityError:'denied',InvalidStateError:'notReady',TimeoutError:'notReady',NotSupportedError:'unavailable'})[err.name]||'otherError'
      console.warn('Little world pop-out',selected,err)
      block({message,selected,reason:err.name,alternatives:choices.filter(v=>v!==selected)});show('')
    }finally{busy.current=false}
  }
  useEffect(()=>{
    if(!external)return
    if(external.video)return external.close
    const w=external.child
    w.addEventListener('pagehide',dock)
    const check=setInterval(()=>{if(w.closed)dock()},1000)
    return ()=>{clearInterval(check);w.removeEventListener('pagehide',dock);if(!w.closed)w.close()}
  },[external])
  const expires=(live.at||0)+3000,settled=!live.active&&!live.waiting
  useEffect(()=>{
    const ms=expires-Date.now()
    if(!settled||ms<0||ms>60000)return
    const timer=setTimeout(()=>refresh(n=>n+1),ms+10);return ()=>clearTimeout(timer)
  },[expires,settled])
  const stale=settled&&Date.now()>=expires
  const step=play?.list[play.i],kind=step?.kind||(stale?(live.running?'busy':'idle'):live.kind)
  const state=ref.current={...live,...prefs,mirroring:!!external?.video,revision:prefs.revision+':'+retry,id,mode,kind,error:kind==='error',workers:step?0:live.workers}
  useEffect(()=>engine.current?.reschedule(),[state.mirroring])
  function reset(){engine.current?.reset();follow(false)}
  function focus(){if(engine.current?.focus())follow(true)}
  function change(m){if(m!==mode)reset();setMode(m);show('');if(m!=='room')playback(null)}
  function visit(next){setId(next);playback(null);change('room')}
  function select(hit){
    if(hit.startsWith('session:'))return visit(hit.slice(8))
    if(hit==='desk')return change('mind')
    if(hit==='home')return change('room')
    if(hit==='maid')return focus()
    show(({shelf:'files',board:'tasks',lab:'log',rest:'log'})[hit]||hit)
  }
  useEffect(()=>{
    fail(false);follow(false)
    try{engine.current=stage(external?.canvas||canvas.current,ref,select,err=>{console.error('Little world',err);fail(true)},setStatus)}catch(err){console.error('Little world',err);fail(true)}
    return ()=>{engine.current?.close();engine.current=null}
  },[external?.canvas])
  useEffect(()=>{if(!play)return;const timer=setTimeout(()=>playback(play.i+1<play.list.length?{...play,i:play.i+1}:null),2400);return ()=>clearTimeout(timer)},[play])
  function start(type){change('room');playback({type,list:type==='sample'?tour:live.history.slice(-20),i:0})}
  const title=state.sessions.find(x=>x.id===id)?.title||t('current'),file=state.files.find(f=>'file:'+f.name===detail)
  function clamp(){const el=box.current;if(!el)return;const r=el.getBoundingClientRect();el.style.left=Math.max(0,Math.min(innerWidth-r.width,r.x))+'px';el.style.top=Math.max(0,Math.min(innerHeight-r.height,r.y))+'px'}
  React.useLayoutEffect(()=>{clamp();window.addEventListener('resize',clamp);return ()=>window.removeEventListener('resize',clamp)},[big,external,detail])
  const rows=detail==='files'?state.files.map(f=>[f.name,t(f.kind)+' · '+f.count,'file:'+f.name]):detail==='tasks'?state.tasks.map(x=>[x.title,x.done?'✓':'○']):state.history.slice().reverse().map(x=>[x.label||t(x.kind),t(x.kind)])
  return <section ref={box} className={'whale-world '+mode+(big?' big':'')+(external?.child&&!detail?' ww-compact':'')} aria-label={t('name')} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();detail?show(''):external?dock():close()}}}>
    <header onPointerDown={e=>{if(e.target.closest('button'))return;const r=box.current.getBoundingClientRect();drag.current=[e.clientX-r.left,e.clientY-r.top];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current){box.current.style.left=e.clientX-drag.current[0]+'px';box.current.style.top=e.clientY-drag.current[1]+'px';clamp()}}} onLostPointerCapture={()=>drag.current=null}>
      <Whale/><strong>{t('name')}</strong><span className="ww-title" title={title}>{title}</span>
      {id!==host.sessionId&&<button title={t('back')} onClick={()=>visit(host.sessionId)}>↩</button>}
      <button title={t(external?'dock':'detach')} aria-label={t(external?'dock':'detach')} onClick={()=>detach(false)}>{external?'↙':'↗'}</button>
      {!external&&<button title={t('size')} aria-label={t('size')} onClick={()=>expand(!big)}>{big?'⤡':'⤢'}</button>}<button title={t('close')} aria-label={t('close')} onClick={close}>×</button>
    </header>
    <div className="ww-view">
      <canvas ref={canvas} aria-label={t(mode)} style={{visibility:external?.child?'hidden':'visible'}} />
      <video ref={video} aria-hidden="true" muted playsInline style={{position:'absolute',width:1,height:1,opacity:0,pointerEvents:'none',top:0}}/>
      {external?.child&&detail&&<button className="ww-outside" onClick={dock}>{t('outside')}<br/>{t('dock')} ↙</button>}
      <nav>{modes.map(m=><button key={m} aria-pressed={mode===m} onClick={()=>change(m)}>{t(m)}</button>)}</nav>
      <div className="ww-tools">{mode==='room'&&<button disabled={!following&&['loading','loadError'].includes(status)} aria-pressed={following} onClick={following?reset:focus}>{t(following?'unfollow':'zoom')}</button>}<button onClick={reset}>{t('reset')}</button></div>
      <small>{t(external?.video?'sharing':play?'note':mode==='room'?'hint':mode+'Hint')}</small>
      {!failed&&mode==='room'&&status==='loading'&&<div className="ww-loading" role="status"><progress/>{t(prefs.model==='whale'?'loadingWhale':'loading')}</div>}
      {!failed&&mode==='room'&&status==='loadError'&&<div className="ww-loading" role="alert">{t('loadError')}<button onClick={()=>bump(n=>n+1)}>{t('retry')}</button></div>}
      {blocked&&<aside role="alert"><button className="ww-x" aria-label={t('close')} onClick={()=>block(false)}>×</button><p>{blocked.selected&&t(blocked.selected)+' · '}{t(blocked.message)} {blocked.reason}</p>{blocked.alternatives.map(v=><button key={v} onClick={()=>detach(v)}>{t(v)}</button>)}<button onClick={()=>{expand(true);block(false)}}>{t('enlarge')}</button></aside>}
      {failed&&<aside role="alert">{t('unsupported')}</aside>}
      {detail&&<aside><button className="ww-x" aria-label={t('close')} onClick={()=>show('')}>×</button>
        {file?<><b>{file.name}</b><p>{t(file.kind)} · {file.count} {t('count')}</p></>:<><b>{t(detail.startsWith('file:')?'files':detail)}</b>
        {!rows.length&&<p>{t('empty')}</p>}{rows.map(([name,info,hit],i)=><button className="ww-row" key={i} disabled={!hit} onClick={()=>select(hit)}><span>{name}</span><em>{info}</em></button>)}</>}
      </aside>}
    </div>
    <footer><div><b data-kind={state.kind}>{play?t(play.type)+' '+(play.i+1)+'/'+play.list.length:t(settled&&!stale?'recent':'live')}</b><strong>{t(state.kind)}</strong><span className="ww-title">{step?step.label:state.workers?state.workers+' '+t('workers'):stale?'':state.history.at(-1)?.label}</span></div>
      <div>{['log','files','tasks'].map(d=><button key={d} aria-pressed={detail===d} onClick={()=>show(detail===d?'':d)}>{t(d)} {d==='files'?state.files.length:d==='tasks'?state.tasks.length:''}</button>)}<span style={{flex:1}}/>
      {play?<button onClick={()=>playback(null)}>{t('stop')}</button>:<>{!!state.history.length&&<button onClick={()=>start('replay')}>{t('replay')}</button>}<button onClick={()=>start('sample')}>{t('sample')}</button></>}</div>
    </footer>
  </section>
}
class Boundary extends React.Component{
  state={bad:false};static getDerivedStateFromError(){return {bad:true}}
  render(){return this.state.bad?<button onClick={this.props.close}>鲸屿 · 加载失败 ×</button>:this.props.children}
}
export default {inject:['slots','locale','uiSession','uiSession:sessionStatus'],apply(ctx){
  const ns='local-little-world';ctx.effect(()=>ctx.locale.register(ns,{zh,en,'zh-CN':zh}));const t=ctx.locale.bind(ns)
  function Entry(p){
    const Portal=p.useDocumentPortal()
    const [open,toggle]=useState(()=>{try{return sessionStorage.getItem('little-world:open')==='yes'||(innerWidth>=1250&&!localStorage.getItem('little-world:welcomed'))}catch{return false}})
    useEffect(()=>{try{sessionStorage.setItem('little-world:open',open?'yes':'no');if(open)localStorage.setItem('little-world:welcomed','1')}catch{}},[open])
    const close=()=>toggle(false)
    const hint=React.useMemo(()=>{
      const modes=viewOptions(window,document.createElement('canvas'),document.createElement('video'))
      return t('open')+' · '+(modes.length?modes.map(tKey=>t(tKey)).join(' / '):t('noView'))
    },[t('open')])
    return <><style>{styles}</style><button type="button" className="whale-trigger" title={hint} aria-label={t('open')} aria-expanded={open} onClick={()=>toggle(!open)}><Whale/></button>
    {open&&<Portal><Boundary close={close}><Panel key={p.sessionId} host={p} t={t} close={close}/></Boundary></Portal>}</>
  }
  const id='little-world',order=35
  ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id,order,label:()=>t('settings')},()=> <><style>{styles}</style><Settings t={t}/></>))
  ctx.slots.inject('settings.section.icon',()=>ctx.slots.register({name:'settings.section.icon',id,order},Whale))
  ctx.slots.inject('conversation.input.right',()=>ctx.slots.register({name:'conversation.input.right',id,order,label:()=>t('open')},Entry))
}}
