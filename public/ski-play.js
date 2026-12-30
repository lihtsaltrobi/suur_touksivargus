// B1887: what a skier sees and hears besides the ride itself (slopes.js): the hint when the skis go on, the trick and
// its points on landing, the run's total at the foot of the slope, snow off the edges (puffs.js) and a thump. Nothing
// happens here while nobody skis. Rules: ski-tricks-rules.js; the wind and the snow under the skis: whoosh.js.
import {skiing,nearestArea,atBottom} from './ski.js'
import {run,add,landing,summary} from './ski-tricks-rules.js'
import {puff} from './puffs.js'
import {thud,blip} from './sound.js'
import {G,onSetup,onFrame,testApi,p,w,slope,touch,camera,floor,seldom} from './game.js'
import {pad} from './rumble.js'
import {show as onScreen} from './screen.js'

let box=null,until=0,now=run(),over=false,asked=0,last=null
const hints={
  keys:['Hoia Space, lase lahti: hüpe','Õhus A D pööre · W S salto · Q F haare'],
  touch:['Hoia Hüppa, lase lahti: hüpe','Õhus juhtkang pöörab ja teeb saltot, Haare haarab'],
  pad:['Hoia ✕ või A, lase lahti: hüpe','Õhus pulk pöörab ja teeb saltot · L1 R1 haare'],
}
onSetup(()=>{
  box=document.createElement('div');box.id='ski';box.lang='et';box.hidden=true;box.setAttribute('role','status')
  box.append(document.createElement('b'),document.createElement('span'))
  onScreen(box,'panel',{home:'notes'})
})
function show([big,small],seconds,kind=''){
  if(!box)return
  box.children[0].textContent=big;box.children[1].textContent=small
  box.className=kind;box.hidden=false;until=G.elapsed+seconds
}
const hide=()=>{if(box)box.hidden=true;until=0}
G.onSki=(kind,d)=>{
  if(kind==='wear'){now=run();over=false;show(hints[touch.on?'touch':pad.on?'pad':'keys'],9,'hint')}
  else if(kind==='note')show(d.text,d.seconds,d.look) // B1888: the slalom (ski-crowd.js)
  else if(kind==='lift'){now=run();over=false;hide()}
  else if(kind==='fall'){last=null;now=run();hide();thud(.8)}
  else if(kind==='land'){
    if(d.into>3)thud(Math.min(.6,d.into/22))
    // A trick after the total was shown starts a new run.
    if(over&&add(run(),d.verdict,d)){now=run();over=false}
    const t=last=add(now,d.verdict,d)
    if(t){show([t.name,landing(t)],3.2,t.verdict);if(t.verdict==='clean')blip()}
  }
}
// The spray: from the edges while the skis slide or cut a turn, and a cloud on landing.
function spray(id,o,q,dt){
  const s=o.ski,x=o.position.x,y=o.position.y,z=o.position.z
  if(!s||!(Math.abs(q.speed||0)>2.5))return
  const air=y-floor(x,z)>.45,was=o.skiAir;o.skiAir=air
  if(air)return
  const v=Math.min(1,Math.abs(q.speed)/14),across=Math.abs(Math.sin(s.yaw)),deep=id==='me'&&slope.state.surface==='deep'
  o.snowDue=(o.snowDue||0)+dt*v*(across*55+Math.abs(s.lean)*26+(deep?26:0))+(was?7:0)
  const a=o.rotation.y,side=Math.sign(s.yaw||s.lean)||1
  for(let n=Math.min(4,Math.floor(o.snowDue));n>0;n--){
    // Thrown out of the turn, to the side the skis slide to, and a little on.
    const out=(.6+Math.random())*3*v*-side
    puff('snow',x+Math.cos(a)*out*.12,y,z-Math.sin(a)*out*.12,Math.cos(a)*out-Math.sin(a)*q.speed*.35,-Math.sin(a)*out-Math.cos(a)*q.speed*.35,.6+.5*across)
  }
  o.snowDue%=1
}
onFrame(505,dt=>{
  if(until&&G.elapsed>until)hide()
  const city=!w.game&&p.room==='city'
  if(!city){if(until)hide();return seldom}
  const mine=skiing(p.ride)&&!slope.lifting
  if(mine){
    const o=G.actors.get('me');if(o)spray('me',o,p,dt)
    if(now.count&&!over&&!slope.state.air&&G.elapsed>=asked){
      asked=G.elapsed+.25
      if(atBottom(nearestArea(p.x,p.z),p.x,p.z)&&!(until&&!box.classList.contains('hint'))){over=true;show(summary(now),7,'total')}
    }
  }
  let any=mine||until
  for(const q of w.others)if(skiing(q.ride)&&q.room==='city'){
    any=true;const o=G.actors.get(q.id)
    if(o&&o.position.distanceTo(camera.position)<70)spray(q.id,o,q,dt)
  }
  if(!any)return seldom
})
testApi({ski:{get run(){return {...now,over}},get last(){return last},get state(){return slope.state},get text(){return box&&!box.hidden?[...box.children].map(e=>e.textContent):null}}})
