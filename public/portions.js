// B1982: the first picture of the city goes to the graphics card in portions, behind the loading screen. Drawn at once it
// brings every picture, shape and program of the city around with it: on an Xbox the card stood still over it until the
// system took it away after some eight seconds, and the game was gone. Here each frame adds only so many things not drawn
// before, and the next one waits until the card has done that (a fence), so it never has more than a portion before it.
import {renderer,scene,onSetup,onDrawn,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {redraw} from './csm.js'
import {portions} from './portions-rules.js'

const run=portions(),stats={ms:0,longest:0,rounds:0},lit=new WeakSet(),shade=new WeakSet()
let on=false,gl=null,fence=null,sent=0
onSetup(()=>{
  if(isWebGPU(renderer))return
  gl=renderer.getContext()
  const draw=renderer.renderBufferDirect
  renderer.renderBufferDirect=function(camera,root,geometry,material,object,group){
    if(on&&(root===scene||root===null)){
      const met=root?lit:shade
      if(!met.has(object)){if(!run.take())return;met.add(object)}
    }
    return draw.call(this,camera,root,geometry,material,object,group)
  }
})
onDrawn(990,()=>{
  if(!on||fence)return
  fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();sent=performance.now()
})
// The loading screen's question in every frame once all is there (loading.js): whether this frame draws, and whether the
// whole picture has been drawn.
export function first(now=performance.now()){
  if(!gl||run.state.over&&!on)return {draw:true,done:true}
  on=true
  let busy=false
  if(fence){
    busy=!gl.isContextLost()&&gl.getSyncParameter(fence,gl.SYNC_STATUS)!==gl.SIGNALED
    if(!busy){
      const took=now-sent
      gl.deleteSync(fence);fence=null
      stats.longest=Math.max(stats.longest,Math.round(took));run.back(took)
    }
  }
  const draw=run.may(now,busy)
  if(!run.state.over)return {draw,done:false}
  // The kept shadow maps lack what was left out of them.
  on=false;redraw();stats.ms=Math.round(now-run.state.since);stats.rounds=run.state.rounds
  return {draw:true,done:true}
}
// The loading screen has gone before that (a jump, a page that opens in a game of its own): the rest is drawn at once.
// Without this most of the city stayed out of the picture for good.
export function whole(){
  if(!on)return
  if(fence){gl.deleteSync(fence);fence=null}
  run.state.over=true;on=false;redraw()
}
testApi({portions:{stats,get state(){return run.state}}})
