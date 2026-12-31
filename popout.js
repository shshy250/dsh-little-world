// Electron's main window denies window.open(). Video PiP is a separate API.
export function viewOptions(w,canvas,video){
  const desktop=w.location.protocol==='dsh-app:'||!!w.dshDesktopBoot||/Electron\//i.test(w.navigator.userAgent)
  const mirror=!!(w.document.pictureInPictureEnabled&&video?.requestPictureInPicture&&canvas?.captureStream)
  const modes=[]
  if(desktop&&mirror)modes.push('video')
  if(w.documentPictureInPicture?.requestWindow)modes.push('document')
  if(!desktop)modes.push('popup')
  if(!desktop&&mirror)modes.push('video')
  return modes
}

export async function mirrorView(canvas,video,dock){
  const doc=canvas.ownerDocument
  const stream=canvas.captureStream(30)
  let stopped=false,timer
  const leave=()=>{close();dock()}
  function close(){
    if(stopped)return
    stopped=true;clearTimeout(timer)
    video.removeEventListener('leavepictureinpicture',leave)
    if(doc.pictureInPictureElement===video)doc.exitPictureInPicture().catch(()=>{})
    stream.getTracks().forEach(track=>track.stop())
    video.pause();video.srcObject=null
  }
  try{
    video.muted=true;video.playsInline=true;video.srcObject=stream
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new DOMException('Picture-in-picture timeout','TimeoutError')),4200)})
    await Promise.race([video.play(),timeout])
    await Promise.race([video.requestPictureInPicture(),timeout])
    clearTimeout(timer);video.addEventListener('leavepictureinpicture',leave)
    return {video:true,close}
  }catch(err){close();throw err}
}
