// B1560: the 1st class car's ticket inspector in the game (conductor-rules.js). trainride.js calls her when you get
// cheeky there on a 2nd class ticket: she comes down the aisle, takes you by the collar, walks you to the door and
// puts you out at the next station, where a police squad is waiting. She is this browser's own, like the passengers.
import {T,box,figure,dispose} from './art.js'
import {G,onFrame,onKey,onPrompt,ask,testApi,p,w,seldom} from './game.js'
import {toast} from './hud.js'
import {standing,hold} from './buswalk.js'
import {hurry} from './busride.js'
import {at as stopAt,upcoming} from './busride-rules.js'
import {car,trainSets,carAt,floor as F} from './trainride-rules.js'
import {crimes} from './chase.js'
import {offend,spawnSquad} from './police-play.js'
import {plan,at,held,say,fight,lady,squad} from './conductor-rules.js'

let job=null,tries=0,last=0
// Called when you get cheeky in car i (its inside g, in the car's frame) of train v.
export function call(v,g,i){
  const s=standing()
  if(job||!s)return false
  const set=trainSets[v.kind],here=carAt(set,s.z),o=new T.Group()
  const body=figure(o,lady.look,lady.profile);o.scale.set(...lady.scale)
  // The orange scarf of the line's uniform, a badge and the ticket machine at her hip.
  box(body,0xf07c1e,0,1.47,-.1,.26,.06,.1);box(body,0xf3f5f7,.1,1.3,-.13,.05,.03,.01);box(body,0x22262b,-.2,.95,-.02,.07,.13,.05)
  g.add(o)
  job={v,i,o,body,q:plan(car(set,i).doors,{x:s.x,z:here.z}),off:s.z-here.z,t:0,said:'come',out:false};comes()
  toast(say.come)
  return true
}
function end(){if(!job)return;hold(null);job.o.parent?.remove(job.o);dispose(job.o);job=null}
// Out at the next station: now if the train stands at one, else the ride skips there (busride.js hurry).
function out(v){
  if(stopAt(v)>=0){v.off=true;return}
  if(v.next>=v.r.stops.length)return
  v.dest=upcoming(v);hurry(v)
}
// On the platform: wanted for the assault, and a squad waiting a few steps off.
function police(){
  end();toast(say.out)
  if(p.chill)return
  offend(crimes.assault,true);offend(crimes.assault,true)
  spawnSquad(p.x+squad.x,p.z+squad.z)
}
// Before the train's own frame (230): her walk, and you where she holds you.
const comes=onFrame(229,dt=>{
  if(!job)return seldom
  const v=job.v
  if(G.passenger!==v||w.game){if(job.out&&!w.game)police();else end();return}
  job.t+=dt
  const s=at(job.q,job.t),o=job.o,j=job.body.userData.joints
  o.position.set(s.lady.x,F,s.lady.z);o.rotation.y=s.lady.face>0?Math.PI:0
  const walking=s.phase==='come'||s.phase==='drag'
  if(j){
    j.legs.forEach((l,n)=>{l.rotation.x=walking?Math.sin(job.t*9+n*Math.PI)*.45:0;j.shins[n].rotation.x=walking?-.25:0})
    // The right hand at your collar from the grip on: forward at you, then back behind her as she leads you off.
    if(j.arms[1])j.arms[1].rotation.x=s.phase==='come'?Math.sin(job.t*9)*.3:s.phase==='grab'?1.35:-.75
  }
  if(held(job.q,job.t))hold({x:s.you.x,z:s.you.z+job.off})
  if(s.phase!==job.said&&say[s.phase]){job.said=s.phase;toast(say[s.phase])}
  if(s.phase==='out'&&!job.out){job.out=true;out(v)}
})
// No fighting her: every key of yours gets the same answer while she holds you.
const grip=()=>job&&held(job.q,job.t)
const struggle=()=>{if(performance.now()-last<900)return;last=performance.now();toast(fight(tries++))}
onKey(15.2,e=>{
  if(!grip()||e.repeat||!['KeyF','KeyC','KeyG','KeyE','KeyQ','KeyK','KeyT','Space'].includes(e.code))return
  struggle();return true
})
addEventListener('mousedown',()=>{if(grip())struggle()})
// Before the train door (48): there is no stepping out on your own.
onPrompt(47.2,()=>{if(grip())return ask('E','Piletitädi hoiab sind kraest',struggle)})
testApi({conductor:{
  call,
  get job(){return job&&{phase:at(job.q,job.t).phase,t:job.t,door:job.q.door,held:!!grip()}}
}})
