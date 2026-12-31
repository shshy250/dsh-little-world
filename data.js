const empty = {kind:'idle',error:false,files:[],history:[]}
export function useWorld(props, id) {
  id ||= props.sessionId
  const here = id === props.sessionId
  const local = props.useProjection('littleWorld')
  const plan = props.useProjection('timeline')
  const status = props.useSessionStatus(s=>s.get(id))
  const live = props.useSession(s=>s.running)
  const {ids,byId,projectionsBySession} = props.useSessions(s=>s)
  const row = byId[id]
  const projected = projectionsBySession[id]?.values ?? row?.projectionValues
  const state = (here && local) || projected?.littleWorld || empty
  const timeline = here ? plan : projected?.timeline
  const tree = timeline?.trees?.find(t=>t.id===timeline.activeTreeId)
  const parents = new Set(tree?.tasks.map(t=>t.parent))
  const tasks = tree?.tasks.filter(t=>!parents.has(t.id)).map(t=>({title:t.title,done:t.status==='done'})) ?? []
  const running = status?.running ?? (here ? live : row?.running) ?? false
  const workers = Object.values(byId).filter(r=>r.parentId===id && r.origin==='subagent' && r.running).length
  const others = ids.map(k=>byId[k]).filter(r=>r.id!==id && r.origin!=='subagent' && !r.blank)
    .sort((a,b)=>Number(b.running)-Number(a.running) || b.updatedAt-a.updatedAt)
  const sessions = [{id,title:row?.displayTitle || '当前会话',running},...others.slice(0,5).map(r=>({id:r.id,title:r.displayTitle,running:r.running}))]
  const kind = status?.pendingInteraction ? 'wait'
    : running ? (['idle','done'].includes(state.kind)?'plan':state.kind)
    : (['done','error'].includes(state.kind)?state.kind:'idle')
  return {...state,kind,waiting:!!status?.pendingInteraction,error:kind==='error',sessions,tasks,workers,running}
}
