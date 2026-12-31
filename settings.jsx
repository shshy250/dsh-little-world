import React,{useState,useEffect,useRef} from 'react'
import {localModel} from './models.js'
import {loadAvatar} from './avatar.js'

import {subscribe,snapshot,configure as set} from './preferences.js'
export const labels={
  zh:{settings:'鲸屿设置',detach:'独立窗口',dock:'收回窗口',blocked:'当前宿主阻止了独立窗口。可在支持画中画的浏览器中打开 DSH 后重试。',outside:'画面已移到独立窗口 · 拖动系统标题栏即可移出 DSH',model:'工作室主角',whale:'大肥鱼 · 蓝鲸女仆',simple:'轻量版 · 初代女仆',custom:'自定义模型',upload:'导入 GLB',loading:'正在加载模型…',fallback:'加载失败，已显示轻量版。请检查模型或切回默认角色。',invalid:'导入失败，请检查 GLB 格式、贴图和本机存储空间。',limit:'仅限自带贴图的 GLB 2.0，最大 64 MiB。仅保存在本机，新导入会替换旧模型。',sizeLabel:'角色大小',rate:'帧率上限',shadow:'实时阴影',credits:'模型与许可',credit:'溟月原型：上善无形 · 女仆鲸鱼娘：ZipZipPipe · 三维与服装：PekolandBBQ · 动作参考：merzlin / dsh-pet。运行时适配大小、朝向和动作。仅限非商业用途，改编须署名并相同方式共享。',source:'上游声明',preview:'独立窗口 · 画中画',popup:'尝试普通窗口',closePanel:'收起设置',storage:'本机已保存',retry:'重试'},
  en:{settings:'Island settings',detach:'Pop out',dock:'Dock',blocked:'Pop-out blocked. Try DSH in a browser with picture-in-picture support.',outside:'View detached · Drag its title bar outside DSH',model:'Studio character',whale:'Whale maid',simple:'Classic · lightweight',custom:'Custom model',upload:'Import GLB',loading:'Loading model…',fallback:'Using lightweight model. Check the file or select another character.',invalid:'Import failed. Check GLB, textures and available local storage.',limit:'Embedded GLB 2.0 up to 64 MiB. Local only; replaces the previous import.',sizeLabel:'Character size',rate:'FPS limit',shadow:'Live shadows',credits:'Model credits',credit:'Original: 上善无形 · Maid: ZipZipPipe · 3D: PekolandBBQ · Motion reference: merzlin / dsh-pet. Scaled, oriented and animated at runtime. Noncommercial, attribution and share-alike.',source:'Source notices',preview:'Picture in picture',popup:'Try regular window',closePanel:'Close settings',storage:'Saved locally',retry:'Retry'}
}
export function Settings({t}){
  const p=React.useSyncExternalStore(subscribe,snapshot)
  const [name,setName]=useState(''),[feedback,say]=useState(''),input=useRef(null)
  useEffect(()=>{let alive=true;localModel().then(f=>{if(alive)setName(f?.name||'')}).catch(()=>{});return ()=>{alive=false}},[])
  async function upload(e){
    const f=e.target.files[0];e.target.value='';if(!f)return
    say('loading')
    try{
      if(f.size>64*1024*1024)throw Error('size')
      const a=await loadAvatar(await f.arrayBuffer());a.dispose()
      await localModel(f);setName(f.name);set({model:'custom',revision:Date.now()});say('storage')
    }catch{say('invalid')}
  }
  return <section className="ww-settings" aria-label={t('settings')}>
    <h3>{t('character')}</h3>
    <label>{t('model')}<select value={p.model} disabled={feedback==='loading'} onChange={e=>{say('');set({model:e.target.value})}}>
      <option value="whale">{t('whale')}</option><option value="simple">{t('simple')}</option>
      {(name||p.model==='custom')&&<option value="custom">{name||t('custom')}</option>}
    </select></label>
    <div className="ww-actions"><button disabled={feedback==='loading'} onClick={()=>input.current.click()}>{t('upload')}</button>
    <input hidden ref={input} type="file" accept=".glb,model/gltf-binary" onChange={upload}/><span role="status">{feedback?t(feedback):''}</span></div>
    <p>{t('limit')}</p>
    <label>{t('sizeLabel')} {Math.round(p.size*100)}%<input type="range" min="75" max="140" step="5" value={Math.round(p.size*100)} onChange={e=>set({size:Number(e.target.value)/100})}/></label>
    <h3>{t('display')}</h3>
    <label>{t('rate')}<select value={p.fps} onChange={e=>set({fps:Number(e.target.value)})}>{[15,30,60].map(v=><option key={v} value={v}>{v} FPS</option>)}</select></label>
    <label>{t('shadow')}<input type="checkbox" checked={p.shadows} onChange={e=>set({shadows:e.target.checked})}/></label>
    <details><summary>{t('credits')} · CC BY-NC-SA 4.0</summary><p>{t('credit')}</p><a href="https://github.com/PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model/blob/v1.0.1/THIRD_PARTY_NOTICES.md" target="_blank" rel="noreferrer">{t('source')}</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 4.0</a></details>
  </section>
}

// Only the WebGL viewport leaves the app. Session data and UI stay in the original panel.
export async function openView(regular,t,dock){
  const child=!regular&&window.documentPictureInPicture?.requestWindow
    ?await window.documentPictureInPicture.requestWindow({width:580,height:490})
    :window.open('about:blank','_blank','popup,width=580,height=490,resizable=yes')
  if(!child||child.closed)throw Error('popup')
  try{
    const d=child.document;d.title=t('name');d.body.style.cssText='margin:0;overflow:hidden;background:#223254;color:white'
    const canvas=d.createElement('canvas');canvas.style.cssText='display:block;width:100vw;height:100vh;background:radial-gradient(ellipse,#516695,#122043);touch-action:none'
    const button=d.createElement('button');button.textContent='↙ '+t('dock');button.style.cssText='position:fixed;right:12px;top:12px;background:#14244acc;color:white;padding:7px 12px;border:1px solid #ffffff44;border-radius:10px;cursor:pointer'
    d.body.append(canvas,button);button.onclick=dock
    return {child,canvas}
  }catch(error){child.close();throw error}
}
