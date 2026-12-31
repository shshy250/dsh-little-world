import test from 'node:test'
import assert from 'node:assert/strict'
import {viewOptions,mirrorView} from './popout.js'

test('desktop never offers the denied blank popup and prioritizes video PiP',()=>{
  const w={location:{protocol:'dsh-app:'},navigator:{userAgent:''},document:{pictureInPictureEnabled:true},documentPictureInPicture:{requestWindow(){}}}
  const canvas={captureStream(){}},video={requestPictureInPicture(){}}
  assert.deepEqual(viewOptions(w,canvas,video),['video','document'])
  w.document.pictureInPictureEnabled=false
  assert.deepEqual(viewOptions(w,canvas,video),['document'])
  delete w.documentPictureInPicture
  assert.deepEqual(viewOptions(w,canvas,video),[])
  w.location.protocol='https:'
  assert.deepEqual(viewOptions(w,canvas,video),['popup'])
})
test('rejected requests and closing the mirror release the canvas stream',async()=>{
  let stopped=0,docked=0
  const canvas={ownerDocument:{},captureStream:()=>({getTracks:()=>[{stop(){stopped++}}]})}
  const video=Object.assign(new EventTarget(),{play:async()=>{},pause(){},requestPictureInPicture:async()=>{throw new DOMException('denied','NotAllowedError')}})
  await assert.rejects(mirrorView(canvas,video,()=>{}),{name:'NotAllowedError'})
  assert.equal(stopped,1);assert.equal(video.srcObject,null)
  video.requestPictureInPicture=async()=>{}
  const view=await mirrorView(canvas,video,()=>docked++)
  video.dispatchEvent(new Event('leavepictureinpicture'));view.close()
  assert.equal(stopped,2);assert.equal(docked,1);assert.equal(video.srcObject,null)
})
