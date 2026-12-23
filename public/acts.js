import {T,person,group,box,orb,cyl,dispose,ink,mint,defaultPaint,limitPaint,figure} from './art.js'
import {enclosed,tumble} from './physics.js'
import {vanPaint} from './van-rules.js'
import {officialBody} from './patrol-rules.js'
import {dress,patrolBlue} from './patrol.js'
import {uniform} from './mupo.js'
import * as stroke from './stroke-rules.js'
import {cabPaint,doorDecal,hailed} from './bolt-rules.js'
import {cabBody} from './cab-body.js'
import {leafDecal} from './hatch-art.js'
import {dentLeaf} from './dents.js'
import {crushShown} from './crush-rules.js'
import {doorSide} from './exit-rules.js'

// Short acted scenes: getting in and out, throwing a driver out, lifting a
// crate, spraying, climbing and stepping into a marker. Every client works most
// of them out from the usual player snapshots, so they need no extra traffic.
// Times are in seconds, distances in metres.
export const lengths={enter:.95,steal:1.75,exit:.65,mount:.42,dismount:.38,lift:.5,drop:.42,spray:1.4,pet:stroke.length}
const clamp=u=>Math.max(0,Math.min(1,u))
const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u

// Which scene turns the previous snapshot of a player into the next one.
export function transition(before,q,theft=false){
  if(!before||before.room!=='city'||q.room!=='city')return null
  if(Math.hypot(q.x-before.x,q.z-before.z)>6||!q.ride&&before.ride&&(q.fall||q.swimming))return null
  if(!before.ride&&q.ride)return !enclosed(q.ride)?'mount':theft?'steal':'enter'
  if(before.ride&&!q.ride)return enclosed(before.ride)?'exit':'dismount'
  if(!!before.carry!==!!q.carry)return q.carry?'lift':'drop'
  return null
}
// A world point in the frame of a vehicle that faces -z, and back.
export function toLocal(car,q){
  const dx=q.x-car.x,dz=q.z-car.z,c=Math.cos(car.a),s=Math.sin(car.a)
  return {x:dx*c-dz*s,z:dx*s+dz*c}
}
export function toWorld(car,{x,z}){
  const c=Math.cos(car.a),s=Math.sin(car.a)
  return {x:car.x+x*c+z*s,z:car.z-x*s+z*c}
}
// Where the player is while getting in, in the car's frame: walk to the door,
// open it, with a theft drag the driver out, climb in and shut it. B1153: heading (the player's, in the car's frame)
// turns to the door over the first steps instead of at once.
const turned=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
export function boarding(kind,age,start,side,seat,heading){
  const wait=kind==='steal'?.8:0
  const walk=smooth(age,0,.3),inside=smooth(age,.45+wait,.8+wait)
  return {
    x:mix(mix(start.x,side*1.5,walk),side*.45,inside),z:mix(start.z,seat,walk),y:-.3*inside,
    turn:mix(side*Math.PI/2+(Number.isFinite(heading)?turned(heading-side*Math.PI/2)*(1-smooth(age,0,.22)):0),0,inside),walking:age<.3,visible:age<.8+wait,
    door:smooth(age,.18,.45)*(1-smooth(age,.75+wait,.95+wait)),
    pull:wait?smooth(age,.4,.6)*(1-smooth(age,1,1.2)):0
  }
}

// Door panels over the bodywork: half width of the car, hinge, length, sill, waist and roof heights.
export const doors={
  Car:{half:.886,hinge:-.85,length:1.068,sill:.292,waist:.955,top:1.41,inset:.26}, // B1819: car.glb
  Hatch:{half:.875,hinge:-.7,length:1.1,sill:.27,waist:.945,top:1.36,inset:.2}, // B1616: the ride-hailing hatch and estate
  Sport:{half:.93,hinge:-.915,length:1.26,sill:.24,waist:.795,top:1.08,inset:.29}, // B1884: sportcar.glb, the wedge
  Coupe:{half:.815,hinge:-.62,length:1.22,sill:.326,waist:.9,top:1.26,inset:.29}, // B1904: coupe.glb, one long door a side
  Crossover:{half:.905,hinge:-.81,length:1.08,sill:.39,waist:1.1,top:1.5,inset:.26}, // B1904: crossover.glb
  SUV:{half:.93,hinge:-.888,length:1.054,sill:.42,waist:1.18,top:1.62,inset:.3}, // B1904: suv.glb
  Estate:{half:.905,hinge:-.866,length:1.064,sill:.262,waist:.94,top:1.335,inset:.28}, // B1904: estate.glb
  Saloon:{half:.9,hinge:-.935,length:1.097,sill:.304,waist:.965,top:1.36,inset:.28}, // B1904: saloon.glb
  Wagon:{half:.89,hinge:-.87,length:1.067,sill:.288,waist:.955,top:1.34,inset:.28}, // B1904: wagon.glb
  Van:{half:.99,hinge:-1.33,length:1.18,sill:.38,waist:1.2,top:2.02,inset:.1},
  Truck:{half:1.25,hinge:-3.83,length:1.1,sill:1.09,waist:1.69,top:2.45,inset:.05},
  Rig:{half:1.25,hinge:-2.77,length:1.1,sill:1.09,waist:1.69,top:2.72,inset:.05},
  Timber:{half:1.25,hinge:-4.37,length:1.1,sill:1.09,waist:1.69,top:2.72,inset:.05}, // B1820: the lorries of one cab
  Dozer:{half:.82,hinge:-.15,length:.95,sill:1.25,waist:1.9,top:2.65,inset:.05},
  Tank:{half:.9,hinge:-.4,length:.9,sill:1.3,waist:1.8,top:2.4,inset:.05}, // B1572
  Tractor:{half:.72,hinge:-.05,length:.85,sill:1.2,waist:1.95,top:2.75,inset:.04} // B1563
}
// B1884: pemm.glb, laada.glb, aiksamm.glb (one long door a side), aukude.glb, toidujota.glb, tosla.glb
Object.assign(doors,{
  Pemm:{half:.887,hinge:-.765,length:.994,sill:.302,waist:.96,top:1.36,inset:.27},
  Laada:{half:.79,hinge:-.675,length:.888,sill:.386,waist:.965,top:1.365,inset:.16},
  Aiksamm:{half:.774,hinge:-.632,length:1.244,sill:.27,waist:.95,top:1.43,inset:.22},
  Aukude:{half:.895,hinge:-.895,length:1.1,sill:.265,waist:.96,top:1.345,inset:.31},
  Toidujota:{half:.905,hinge:-.845,length:1.05,sill:.3,waist:1.165,top:1.58,inset:.29},
  Tosla:{half:.885,hinge:-.866,length:1.131,sill:.288,waist:.945,top:1.335,inset:.25},
  Hiiluks:{half:.912,hinge:-.995,length:1.02,sill:.5,waist:1.28,top:1.69,inset:.27}, // hiiluks.glb, fantoom.glb
  Fantoom:{half:.935,hinge:-.825,length:1.14,sill:.322,waist:1.068,top:1.47,inset:.29}
})
doors.Touring=doors.Hatch

doors.Patrol=doors.Mupo={half:.905,hinge:-.72,length:1.12,sill:.27,waist:.9,top:1.34,inset:.2} // B1820: the police estate
// The body of a car that rides as a Car: a taxi's (cab-body.js), a patrol or MUPO car's.
const coachOf=q=>q.cab?cabBody(q.color):officialBody(q)
const doorOf=type=>doors[type]||doors.Car
// A taxi (B744) is a green Car whatever its paint; B1616: a ride-hailing one keeps its own (bolt-rules.js).
const paintOf=q=>q.cab?cabPaint(q.color):q.patrol?patrolBlue:q.color
export const seatOf=type=>doorOf(type).hinge+doorOf(type).length*.62
// B1616: bolt, the body of a ride-hailing taxi (B1820: or a police one, without a wordmark): its wordmark swings with the leaf and the opening covers the body's.
// B1819: the opening of a classic taxi's covers its checks too.
// B1783: crush, the car's dents (crush-rules.js crushShown): over a caved side the leaf is bent like it.
function door(parent,type,color,side,bolt=null,crush=null){
  const d=doorOf(bolt||type),g=group(parent),decal=hailed.includes(bolt)&&doorDecal(d,side)
  const paint=type==='Van'?vanPaint(limitPaint(type,color??defaultPaint)):limitPaint(type,color??defaultPaint),z=d.hinge+d.length/2
  if(decal)box(g,0x17151f,...decal.opening)
  else box(g,0x17151f,side*(d.half+(bolt==='Saloon'?.014:.004)),(d.sill+d.waist)/2,z,bolt==='Saloon'?.04:.02,d.waist-d.sill,d.length)
  const leaf=group(g,side*(d.half+.02),0,d.hinge)
  if(decal)leafDecal(leaf,d,side,color)
  box(leaf,paint,0,(d.sill+d.waist)/2,d.length/2,.06,d.waist-d.sill,d.length)
  box(leaf,ink,side*.035,d.waist-.12,d.length*.82,.03,.04,.17)
  const height=d.top-d.waist,frame=group(leaf,-side*.02,d.waist,d.length/2)
  frame.rotation.z=side*Math.atan(d.inset/height)
  for(const end of [-1,1])box(frame,paint,0,height/2,end*(d.length/2-.04),.05,height,.07)
  box(frame,paint,0,height,0,.05,.06,d.length)
  if(crush)dentLeaf(g,bolt||type,crush)
  return {g,swing(u){leaf.rotation.y=side*1.15*u}}
}
// Tilt the torso around the hips, forward when negative. The torso's origin is on the ground.
function bend(o,lean){
  const {body}=o.userData.joints
  body.rotation.x=lean;body.position.z=-.91*Math.sin(lean);body.position.y+=.91*(1-Math.cos(lean))
}

// free(x,z,y): nothing stands there (B1152: one gets in by a door that has room).
export function acting(world,free=()=>true){
  const extras=[],thefts=new Map()
  const extra=(o,at,until,run)=>extras.push({o,at,until,run})
  // The driver lands beside the car and stays down for a moment.
  // B1002: out of a patrol car it is an officer in uniform.
  // B1463: out of a MUPO car, a MUPO officer.
  function throwDriver(car,side,seat,look,now,officer,mupo){
    const o=figure(world,officer||mupo?3:look),fall=tumble()
    if(officer)dress(o,'POLITSEI');else if(mupo)uniform(o)
    extra(o,now,now+5,age=>{
      const out=smooth(age,.5,1),at=toWorld(car,{x:side*mix(.4,2.1,out),z:seat+.55*out})
      o.visible=age>.45
      o.position.set(at.x,car.y+.22*(1-out),at.z);o.rotation.y=car.a-side*Math.PI/2
      if(age<1){o.userData.animate(age,false);bend(o,-.5*(1-out))}
      else fall(o,Math.min(1.1,age-1))
    })
  }
  // The shut door of a car that someone has just left.
  function closeDoor(car,side,now){
    const g=group(world,car.x,car.y,car.z,car.a),leaf=door(g,car.ride,paintOf(car),side,coachOf(car),crushShown(car.crush,car.wear))
    extra(g,now,now+lengths.exit,age=>leaf.swing(1-smooth(age,.3,.62)))
  }
  function finish(o){
    const act=o.act
    if(!act)return
    if(act.props)dispose(act.props)
    if(o.body&&act.rest)o.body.position.copy(act.rest)
    if(o.body&&act.rest&&act.kind!=='mount'){o.body.userData.joints.body.rotation.x=o.body.userData.joints.body.position.z=0}
    o.act=null
  }
  // resumed: the same scene goes on after the actor was rebuilt, so nothing new enters the world.
  function start(o,q,kind,now,before,resumed){
    finish(o)
    const act=o.act={kind,at:now,rest:o.body?.position.clone()}
    if(kind==='enter'||kind==='steal'){
      const from=toLocal(q,before),side=doorSide(from.x,side=>{const at=toWorld(q,{x:side*1.5,z:seatOf(q.ride)});return free(at.x,at.z,q.y)})
      Object.assign(act,{from,side,seat:seatOf(q.ride),props:group(o),heading:Number.isFinite(before.a)?before.a-q.a:undefined})
      act.door=door(act.props,q.ride,paintOf(q),side,coachOf(q),crushShown(q.crush,q.wear))
      act.figure=person(act.props,q.look,q.profile);act.figure.userData.outline()
      if(kind==='steal'&&!resumed)throwDriver({x:q.x,y:q.y,z:q.z,a:q.a},side,act.seat,thefts.get(o.who).look,now,q.patrol,q.mupo)
    }else if(kind==='mount')act.from=toLocal(q,before)
    else if(kind==='exit'||kind==='dismount'){
      act.from=toLocal(q,before)
      if(kind==='exit'&&!resumed)closeDoor(before,toLocal(before,q).x>0?1:-1,now)
    }else if(kind==='spray'){
      const {arms}=o.body.userData.joints
      act.props=group(arms[1],0,-.72,-.06);cyl(act.props,mint,0,0,0,.09,.2,.09)
      act.puffs=Array.from({length:5},()=>orb(act.props,mint,0,0,0,.1,.1,.1))
    }
  }
  function perform(o,q,age){
    const {kind,from}=o.act,u=clamp(age/lengths[kind])
    if(kind==='enter'||kind==='steal'){
      const {side,seat,figure,heading}=o.act,b=boarding(kind,age,from,side,seat,heading)
      figure.visible=b.visible;o.act.door.swing(b.door)
      figure.position.set(b.x,b.y,b.z);figure.rotation.y=b.turn
      figure.userData.animate(age*1.3,b.walking)
      const {arms}=figure.userData.joints
      // Reach for the handle, then both hands on the driver.
      if(!b.walking)arms[side>0?1:0].rotation.x=1.2*(1-smooth(age,.45,.7))
      if(b.pull)for(const arm of arms)arm.rotation.x=1.35*b.pull
      bend(figure,b.pull?.22*b.pull:-.45*smooth(age,lengths[kind]-.5,lengths[kind]-.15))
      return
    }
    if(!o.body)return
    const {arms,legs,shins}=o.body.userData.joints,arc=Math.sin(Math.PI*u)
    if(kind==='mount'||kind==='dismount'){
      // A hop between the ground beside the ride and its deck or saddle.
      const left=1-smooth(age,0,lengths[kind])
      o.body.position.set(o.act.rest.x+from.x*left,o.act.rest.y+.28*arc,o.act.rest.z+from.z*left)
      legs[from.x>0?0:1].rotation.x+=.7*arc
      shins[from.x>0?0:1].rotation.x-=.8*arc
    }else if(kind==='exit'){
      const left=1-smooth(age,0,.5),reach=Math.hypot(from.x,from.z)||1
      o.body.position.set(from.x/reach*left,o.act.rest.y-.25*left,from.z/reach*left)
      bend(o.body,-.6*left)
    }else if(kind==='lift'||kind==='drop'){
      const down=kind==='lift'?1-smooth(age,.08,lengths.lift):arc
      bend(o.body,-.85*down)
      for(const [i,leg] of legs.entries()){leg.rotation.x+=.35*down;shins[i].rotation.x-=.5*down}
      for(const arm of arms)arm.rotation.x=1.32
      if(o.load)o.load.position.set(0,mix(.76,.02,down),mix(-.88,-1.1,down))
    }else if(kind==='spray'){
      const on=smooth(age,0,.2)*(1-smooth(age,1.2,1.4)),sweep=Math.sin(age*9)
      arms[1].rotation.x=(1.6+.16*Math.cos(age*6))*on
      arms[1].rotation.z=-.1-.35*sweep*on
      o.act.puffs.forEach((puff,i)=>{
        const f=(age*3+i*.2)%1
        puff.visible=on>.9
        puff.position.set(.06*Math.sin(i*5+age*20)*f,-.1-.55*f,0);puff.scale.setScalar(.04+.16*f)
      })
    }else if(kind==='pet')pet(o,age)
  }
  // B1082: down on the right knee, the left foot in front, and the right palm along the animal's back.
  const palm=new T.Vector3()
  function pet(o,age){
    const {body,arms,forearms,legs,shins}=o.body.userData.joints,{strip:[a,b],back}=o.act
    const on=stroke.down(age),h=stroke.hand(age)
    o.body.position.y=o.act.rest.y-.39*on
    legs[0].rotation.x=mix(legs[0].rotation.x,1.42,on);shins[0].rotation.x=mix(shins[0].rotation.x,-1.42,on)
    legs[1].rotation.x=mix(legs[1].rotation.x,-.08,on);shins[1].rotation.x=mix(shins[1].rotation.x,-1.42,on)
    bend(o.body,-stroke.lean(back)*on)
    arms[0].rotation.x=mix(arms[0].rotation.x,.95,on);forearms[0].rotation.x=.75*on
    if(o.gun)o.gun.visible=false
    // The palm's place on the fur in the torso's frame, seen from the shoulder.
    body.updateWorldMatrix(true,false)
    palm.set(mix(a.x,b.x,h.along),mix(a.y,b.y,h.along)+.05+h.lift,mix(a.z,b.z,h.along))
    const j=stroke.reach(body.worldToLocal(palm).sub(arms[1].position)),r=arms[1].rotation
    r.set(mix(r.x,j.x,h.out),0,mix(r.z,j.z,h.out));forearms[1].rotation.x=j.bend*h.out
  }
  function climb(o,now){
    const {arms,legs,shins}=o.body.userData.joints
    for(const [i,arm] of arms.entries()){
      const stride=Math.sin(now*9+i*Math.PI)
      arm.rotation.x=2.55+.4*stride
      legs[i].rotation.x=.75-.5*stride;shins[i].rotation.x=-1.05+.45*stride
    }
  }
  return {
    // A traffic car was taken by a player: the next time they get in, its driver goes out.
    theft(who,car,now){thefts.set(who,{look:String(car).length%4,at:now})},
    // Call when an actor has been rebuilt. before is what it looked like until now.
    change(o,q,who,previous,now){
      o.who=who
      const before=previous?.snap,theft=now-thefts.get(who)?.at<2,kind=q.fall&&o.pose?null:transition(before,q,theft)
      if(kind)start(o,q,kind,now,before)
      else if(previous?.act&&!o.pose&&now-previous.act.at<lengths[previous.act.kind]&&previous.act.source&&before.ride===q.ride){
        // Only the look changed, for example a health tag: carry on with the same scene.
        const {kind,at,source}=previous.act
        start(o,q,kind,at,source,true)
      }
      if(o.act)o.act.source=kind?before:previous.act.source
    },
    spray(o,now){if(o?.body&&!o.pose&&!o.act)start(o,null,'spray',now)},
    // The right hand strokes the strip [from, to] of an animal's back, back metres over its feet.
    pet(o,strip,back,now){if(o?.body&&!o.pose&&!o.act){start(o,null,'pet',now);Object.assign(o.act,{strip,back})}},
    stop(o,kind){if(o?.act?.kind===kind)finish(o)},
    // True while the player is still getting in, when the vehicle cannot move yet.
    boarding:(o,now)=>!!o?.act&&['enter','steal','mount'].includes(o.act.kind)&&now-o.act.at<lengths[o.act.kind],
    // Every frame, after the walking animation.
    play(o,q,now){
      o.snap={x:q.x,y:q.y,z:q.z,a:q.a,ride:q.ride,color:q.color,cab:q.cab,carry:q.carry,room:q.room}
      if(o.act){
        const age=now-o.act.at
        if(age<lengths[o.act.kind]&&!(o.act.kind==='pet'&&(q.moving||q.ride)))perform(o,q,age)
        else finish(o)
      }else if(q.climb&&o.body&&!o.pose&&!q.ride)climb(o,now)
    },
    // The player stepped into a marker: shrink into it instead of vanishing.
    depart(o,now){
      const scale=o.scale.x,turn=o.rotation.y
      // B1052: the spin follows the time (12 rad/s, 0.2 a 60 Hz frame as before), not the number of frames.
      extra(o,now,now+.4,age=>{o.scale.setScalar(Math.max(.001,scale*(1-smooth(age,0,.4))));o.rotation.y=turn+12*age})
    },
    update(now){
      for(let i=extras.length-1;i>=0;i--){
        const e=extras[i]
        if(now<e.until)e.run(now-e.at)
        else{dispose(e.o);extras.splice(i,1)}
      }
    },
    get extras(){return extras.length}
  }
}
