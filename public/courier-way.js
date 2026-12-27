// B1945: what happens on a courier's trip, shown and heard (rules courier-rules.js, the run server/courier.mjs): the dog
// that runs after the parcel, the second parcel's mark, and the rattle, the crack or the wet bag when the parcel is hurt.
import {animal} from './animals.js'
import {parcel} from './task-art.js'
import {group,cyl,sign,dispose} from './art.js'
import {stage} from './courier-rules.js'
import {live} from './jobs.js'
import {toward} from './frame-rules.js'
import {headingOf} from './facing.js'
import * as sound from './sound.js'
import {mapMarks} from './hud.js'
import {onFrame,testApi,G,p,outside,distance,floor,seldom} from './game.js'

let dog=null,mark=null,heard='',rattled=0
const pin={x:0,z:0,color:0xffce36,icon:'+',label:'Teine pakk'}
function hurt(m,was){
  const now=stage(m.run.state),before=stage(was?.state??100)
  heard=m.hurt
  if(m.hurt==='rain')return sound.rustle(.5)
  sound.rustle(.3)
  if(now>before||m.run.state<=0)sound.shatter(now===2?0:12);else rattle()
}
// Loose bits knock about in the box.
function rattle(){rattled++;for(const ms of [0,90,170])setTimeout(()=>sound.thud(1.5),ms)}
live.on=(m,was)=>{
  if(m.hurt&&m.run)hurt(m,was)
  if(m.did==='pick'&&m.run?.fragile)rattle()
  if(m.did==='second')sound.blip()
  if(m.did==='give')sound.ping()
}
function chase(at,dt){
  if(!at){if(dog){dispose(dog);dog=null}return}
  if(!dog){dog=group(outside,at.x,floor(at.x,at.z),at.z);dog.name='Koer paki järel';dog.body=animal(dog,'dog',3);dog.run=0;dog.next=0}
  const q=dog.position,dx=at.x-q.x,dz=at.z-q.z,d=Math.hypot(dx,dz)
  if(d>20)q.set(at.x,0,at.z)
  else if(d>.02){
    // Four places a second come from the server: it runs evenly from one to the next.
    const go=Math.min(d,Math.max(7,d*4)*dt)
    q.x+=dx/d*go;q.z+=dz/d*go;dog.run+=go
    const turn=headingOf(dx,dz)-dog.rotation.y;dog.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*toward(12,dt)
  }
  q.y=floor(q.x,q.z)
  dog.body.userData.animate(dog.run*6)
  if(G.elapsed>=dog.next){dog.next=G.elapsed+1.3;sound.bark(false,distance(q),q)}
}
function other(at){
  const i=mapMarks.indexOf(pin)
  if(!at){if(mark){dispose(mark);mark=null}if(i>=0)mapMarks.splice(i,1);return}
  pin.x=at.x;pin.z=at.z;if(i<0)mapMarks.push(pin)
  if(!mark){
    mark=group(outside);cyl(mark,0x59f7ac,0,.19,0,1.7,.09,1.7);parcel(mark)
    sign(mark,'J · TEINE PAKK',0,3.8,0,2.4,.53,'#152033','#59f7ac',true)
  }
  mark.position.set(at.x,floor(at.x,at.z),at.z)
}
// After the page has moved the player and asked the job (300).
onFrame(303,dt=>{
  const run=p.room==='city'?live.run:null
  chase(run?.dog,Math.min(dt,.1));other(run?.second)
  if(!run)return seldom
})
testApi({courier:{get run(){return live.run},get dog(){return dog&&{x:dog.position.x,z:dog.position.z}},get heard(){return heard},get rattled(){return rattled}}})
