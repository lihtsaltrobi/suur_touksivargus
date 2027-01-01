// B1200 (M135): the player and the things of the street, on foot. E at a bin kicks it over, E at a cone, a box, a crate
// or a café chair lifts it, E again throws it ahead. Breaking public property where the police see it raises the
// wanted level a little. Driving into them and shooting them is things.js and blows.js; the rules are in
// breakables-rules.js.
import {things,thing,stand} from './thing-rules.js'
import {post,thingsNear} from './props-rules.js'
import {reach,kick,kickable,liftable,throwSpeed,property,policeReach,vandalism,bumpGap} from './breakables-rules.js'
import {fell,lift,hurl,holding,on} from './things.js'
import {furnish,strew} from './verges.js'
import {watchers} from './police-play.js'
import {witnessed} from './police.js'
import {crimes} from './chase.js'
import {tell} from './wanted.js' // B1628: the server keeps the level too
import {group} from './art.js'
import * as sound from './sound.js'
import {dismount} from './rides.js'
import {grab,release,toss} from './grab.js'
import {chooser,mark} from './nearest.js'
import {G,w,p,net,town,ask,onPrompt,testApi,down} from './game.js'

const free=()=>!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&!G.boat&&!G.heli&&!G.rescue&&!G.passenger
// The standing thing within reach that ok() takes: B1156, of several the one in front, none behind a wall, the last one
// held (nearest.js).
const picks=chooser('kick')
function nearest(ok){
  const list=[],by=[]
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-p.x)>152||Math.abs(t.z-p.z)>152||!t.things)continue
    by.length=0;thingsNear(t,p.x,p.z,reach,by)
    for(const q of by){
      if(q.was||!ok(q.kind)||Math.abs(q.y-p.y)>1.2||Math.abs(q.x-p.x)>reach||Math.abs(q.z-p.z)>reach)continue
      list.push(q)
    }
  }
  return picks.pick(list,{reach})
}
function kickOver(q){
  sound.thud(5)
  fell(q,Math.atan2(p.x-q.x,p.z-q.z),kick)
}
function throwIt(){
  const h=holding()
  if(h)hurl(throwSpeed(h.kind))
}
// In the hands, E throws it before anything else is asked (B1159: as fire does, grab.js); a dragged bin is let go.
onPrompt(89,()=>{
  const h=holding()
  if(!h||w.game)return false
  return h.mode==='drag'?ask('E','Lase lahti · '+things[h.kind].name,release):ask('E','Viska · '+things[h.kind].name+' · F paneb maha',toss)
})
// After sitting down on a bench (195) and robbing (196).
onPrompt(198,()=>{
  if(!free()||!G.grounded||holding())return false
  const q=nearest(kickable)
  if(!q)return false
  if(liftable(q.kind))return ask('E','Tõsta üles · '+things[q.kind].name,()=>grab(q))&&mark(q)
  return ask('E','Löö ümber · '+things[q.kind].name+' · F lohistab',()=>kickOver(q))&&mark(q) // B1159: F drags a bin (grab.js)
})

// What the player breaks himself: public property where an officer or a patrol car sees it.
let bumped=-Infinity
on.broke=(q,e)=>{
  if(e.h||!property(q.kind)||G.elapsed-bumped<bumpGap)return
  if(!witnessed({x:q.x,y:q.y+1,z:q.z},watchers(),G.walls,policeReach))return
  bumped=G.elapsed
  const was=w.wanted
  w.wanted=vandalism(w.wanted)
  if(!(was>0))w.crime=crimes.vandalism
  tell(crimes.vandalism,'vandal') // B1628
}

// Checks: a thing of kind at x,z (turned a), drawn on its own in its tile, as the street has them.
function place(kind,x,z,a=0,at=null){ // at: how high, on a quay or a bridge
  const t=town.current(x,z)
  if(!t?.things||!t.g)return null
  const y=at??(t.height?t.height(x,z):town.height(x,z)),g=group(t.g,x,y,z,a)
  let solid
  if(things[kind]?.loose)solid=strew(g,kind,x,y,z,a)
  else if(kind==='bin'){furnish(g,2);solid=post(x,z,.3,y+1)}
  else if(kind==='lamp'){furnish(g,0);solid=post(x,z,.12,y+5.5)}
  else return null
  stand(t,thing(kind,x,y,z),[g],solid)
  if(t.props)t.props.version=(t.props.version||0)+1
  return {kind,x,y,z}
}
// Checks: into a parked car of the room state at x,z facing a, as the E prompt of rides.js does it; out again.
const enter=(type,x,z,a,id='check-'+type)=>new Promise(done=>net.change({['ride:'+id]:{type,id,x,z,a,wear:0,tyres:0,owner:net.id}},()=>{
  p.ride=type;G.rideId=id;Object.assign(p,{x,z,a,wear:0,dirt:0,tyres:0,speed:0,turbo:false});done(true)
},()=>done(false)))
testApi({breakables:{place,enter,leave:()=>p.ride&&dismount(),kick:()=>{const q=nearest(k=>k==='bin');if(q)kickOver(q);return q&&{kind:q.kind,x:q.x,z:q.z}},
  lift:()=>{const q=nearest(liftable);return !!q&&lift(q)},throw:()=>{throwIt();return !holding()},holding}})
