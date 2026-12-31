// B2112: the bin lorries among the street traffic at work: the nearest ones stop by the bins at the kerb, two helpers step down, roll the
// bins to the lift and back, the press goes, and on they ride on its steps. Where and when: bin-lorries-rules.js. A lorry is one of the
// traffic's own cars, shared like them all; the page that leads it brakes it (car.slow, car.hold) and the others see it stand. Whoever is
// taken for a ride by a thief loses his helpers there and then. Away from one nothing runs.
import {box,dispose} from './art.js'
import * as sound from './sound.js'
import {isDown} from './folk.js'
import {inside} from './shapes.js'
import {poseNpc,stepNpc} from './npc-motion.js'
import {minutesAt} from './jams.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import {bin as binModel} from './waste-art.js'
import {draw as drawWorks,lifts} from './waste-lorry.js'
import {G,w,p,net,town,outside,camera,floor,onFrame,onSetup,seldom,testApi} from './game.js'
import * as L from './waste-lorry-rules.js'
import * as R from './bin-lorries-rules.js'

const NEAR=230,CREW=120,MOST=2,GHOST=7.4,colours=[0x2f6b3f,0x3c4248,0x2f5d86,0xc9a227]
const dress=({head,body},cap)=>{box(body,0xff7a1a,0,1.2,0,.5,.56,.34);for(const y of [1.08,1.28])box(body,0xe9f07a,0,y,0,.51,.05,.35);box(head,cap,0,1.89,.01,.38,.13,.4);box(head,cap,0,1.84,-.25,.3,.03,.18);return {}}
looks.kastiMees={look:2,name:'Prügivedaja',at:{model:0,hair:0,hairColor:2,skin:0,gear:0,bag:3,tall:6,mass:9,fit:[4,2,2,2,2,10]},dress:q=>dress(q,0xe8842a)}
looks.kastiNaine={look:0,name:'Prügivedaja',at:{model:1,hair:2,hairColor:1,skin:0,gear:0,bag:3,jewel:0,tall:5,mass:7,fit:[4,2,2,2,2,10]},dress:q=>dress(q,0x20242a)}

// ---- Where there is room: a street of a town with a house beside it, no other street at hand, nothing solid where the bins stand.
const street=o=>o.width>=5&&!o.foot&&!o.bike&&!o.tunnel&&!o.bridge&&!o.deck&&o.line
const solid=(x,z,r)=>{const t=town.current?.(x,z);return !t?.built||t.solids.some(b=>inside(b,x,z,r))}
// The point of a piece of street nearest to x, z: near.x, near.z, d metres off, the piece's way dx, dz.
const near={x:0,z:0,d:0,dx:0,dz:0}
function to([ax,az],[bx,bz],x,z){
  const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<.1)return false
  const f=Math.max(0,Math.min(l,((x-ax)*dx+(z-az)*dz)/l))/l;near.x=ax+dx*f;near.z=az+dz*f;near.dx=dx/l;near.dz=dz/l;near.d=Math.hypot(near.x-x,near.z-z);return true
}
let unbuilt=false
function room(x,z,h){
  const t=town.current?.(x,z);if(!t?.built){unbuilt=true;return 0}
  const rx=-Math.cos(h),rz=Math.sin(h);let kerb=0
  for(const o of t.ways)if(street(o))for(let i=1;i<o.line.length;i++){
    if(!to(o.line[i-1],o.line[i],x,z)||near.d>o.width/2+9)continue
    if(Math.abs(near.dx*Math.sin(h)+near.dz*Math.cos(h))<.93)return 0 // a crossing street
    if(near.d<o.width/2){const k=o.width/2+(near.x-x)*rx+(near.z-z)*rz;if(!kerb||k<kerb)kerb=k}
  }
  if(kerb<1.2||kerb>5.6)return 0
  const at=(side,back)=>[x+rx*side-Math.sin(h)*back,z+rz*side-Math.cos(h)*back]
  for(const back of [R.FIRST-.3,R.FIRST+.6,R.FIRST+1.5]){
    for(const side of [kerb-.5,kerb+R.OVER])if(solid(...at(side,back),.5))return 0
    const [bx,bz]=at(kerb+R.OVER,back) // nor in the lane of a street that runs beside this one
    for(const o of t.ways)if(street(o))for(let i=1;i<o.line.length;i++)if(to(o.line[i-1],o.line[i],bx,bz)&&near.d<o.width/2+.4)return 0
  }
  // Nor a parking place between the bins and the lift, taken or free: they roll straight across.
  if(t.standing)for(const q of t.standing){
    const dx=q.x-x,dz=q.z-z;if(dx*dx+dz*dz>240)continue
    const c=Math.cos(q.a),n=Math.sin(q.a)
    for(const from of [R.FIRST,R.FIRST+R.NEXT])for(let f=0;f<=1;f+=.125){
      const [px,pz]=at((kerb+R.OVER)*f,5.2+(from-5.2)*f),u=(px-q.x)*c-(pz-q.z)*n,v=(px-q.x)*n+(pz-q.z)*c
      if(Math.abs(u)<1.55&&Math.abs(v)<2.95)return 0
    }
  }
  for(let s=kerb+4;s<kerb+34;s+=3)if(solid(...at(s,R.FIRST),.2))return kerb
  return 0
}
// ---- The lorries near by: {car, cell, place, bins, crew, work: {plan, at}|null}.
const rounds=new Map(),left=[],blocks=[];let scan=9
const place3=(g,x,y,z,a)=>{g.position.set(x,y,z);g.rotation.y=a}
function lay(r){
  for(const b of r.bins)dispose(b.g);r.bins=[]
  r.place?.bins.forEach((b,i)=>{const m=binModel(outside,colours[(r.cell+i)%4]);m.g.name='Prügikast';m.g.rotation.order='YXZ';place3(m.g,b.x,floor(b.x,b.z)+.01,b.z,b.a);m.set(0,0,.14);m.load.visible=true;r.bins.push({...m,at:b,out:false})})
}
function release(car){if(car.slow===car.binSlow)car.slow=0;car.binSlow=0;if(car.binHold){car.hold=0;car.binHold=false}}
function disband(r,words=''){
  for(const o of r.crew){if(words&&!isDown(o.g))say(o,words,5);if(r.riding)o.g.position.y=floor(o.g.position.x,o.g.position.z);left.push({o,until:G.elapsed+12})}
  r.crew=[];lifts.delete('street:'+r.car.id)
}
function end(id,words){const r=rounds.get(id);rounds.delete(id);release(r.car);disband(r,words);r.place=null;lay(r)}
function look(){
  const on=p.room==='city'&&!w.game,list=[]
  if(on)for(const t of town.tiles.values())for(const car of t.cars)if(car.type===L.type&&car.way&&!car.stolen&&!car.off&&!car.crash&&!car.pursuit){
    const q=car.actor.position,d=Math.hypot(q.x-p.x,q.z-p.z);if(d<(rounds.has(car.id)?NEAR+25:NEAR))list.push([d,car])}
  list.sort((a,b)=>a[0]-b[0]);if(list.length>MOST)list.length=MOST
  for(const [id,r] of rounds)if(!list.some(o=>o[1]===r.car))end(id,r.car.stolen?'Hei! See on meie prügiauto!':'')
  for(const [,car] of list)if(!rounds.has(car.id))rounds.set(car.id,{car,cell:-1,place:null,bins:[],crew:[],work:null,said:[{},{}],lift:{y:0,fell:-1},riding:true,done:-1})
}
// The next place on its way; one that is behind it stays till the lorry is well away.
function ahead(r,u,time){
  if(!R.works(minutesAt(time)))return
  const now=Math.floor(u/R.CELL)
  for(const c of [now,now+1]){
    if(c<=r.done||c===r.cell||r.place&&r.cell>=now&&u<r.place.u)continue
    const q=r.car.actor.position;if(r.place&&Math.hypot(q.x-r.place.x,q.z-r.place.z)<45)return
    unbuilt=false;const o=R.placeIn(r.car.way,c,r.car.id,room);if(unbuilt)return
    if(!o||o.u<u+3){r.done=Math.max(r.done,c);continue}
    r.cell=c;r.place=o;lay(r);return
  }
}
const angles=[[1.25,0,.1],[.55,0,0]]
function show(r,k,o,s,v,dt){
  const g=o.g;if(isDown(g))return false
  const y=s.up>=1?v.y+.59:floor(s.x,s.z)+(v.y+.59-floor(s.x,s.z))*Math.max(0,s.up)
  g.position.set(s.x,y,s.z);o.a=s.a;g.rotation.y=s.a
  if(s.walks){o.gait??={position:g.position,userData:o.body.userData};stepNpc(o.gait,G.elapsed,k*3)}
  else{poseNpc(o.j,0,0,G.elapsed+k*2);if(o.gait?.userData.gait)Object.assign(o.gait.userData.gait,{x:s.x,z:s.z,time:G.elapsed,speed:0})}
  if(s.up>=1||s.holds){const lift=s.holds?.55:1.25;for(const i of [0,1]){o.j.arms[i].rotation.set(lift,0,angles[0][2]*(i?-1:1));o.j.forearms[i].rotation.set(s.holds?.35:angles[1][0],0,0)}}
  return true
}
const pose={x:0,y:0,z:0,a:0}
function one(r,time,dt){
  const {car}=r,q=car.actor.position,a=car.actor.rotation.y,now=car.way.now(time),u=now.u,seen=Math.hypot(q.x-camera.position.x,q.z-camera.position.z)
  pose.x=q.x;pose.y=q.y;pose.z=q.z;pose.a=a
  if(r.u!==undefined&&u<r.u-5){r.done=-1;r.cell=-1;r.place=null;lay(r)} // round again
  r.u=u;const key='street:'+car.id,pl=r.place
  // One that stands for no work of its own (or whose work never ends) gives the place up: nobody waits behind it for ever.
  r.still=(car.speed||0)>.2||r.work&&time-r.work.at<r.work.plan.end+5?0:(r.still||0)+dt
  if(r.still>60){r.still=0;r.work=null;r.riding=true;r.done=Math.max(r.done,r.cell);lifts.delete(key);release(car);car.hold=0;r.stuck=(r.stuck||0)+1}
  if(!r.work){
    if(pl&&r.cell>r.done){
      const d=(pl.u-u)*car.way.pace
      if(d<-2.5)r.done=r.cell // driven past
      else if(car.speed<.4&&d<1.6){
        r.work={plan:R.planOf({x:q.x,z:q.z,a},pl.bins),at:time};r.riding=false;release(car);car.hold=Infinity;car.binHold=true
      }else if(!car.follows&&d<14){if(car.slow===car.binSlow)car.slow=0;const v=Math.max(.35,R.pace(d));car.binSlow=v;car.slow=car.slow?Math.min(car.slow,v):v}
    }else ahead(r,u,time)
  }
  const crewed=seen<CREW
  if(crewed&&!r.crew.length)r.crew=['kastiMees','kastiNaine'].map((id,k)=>person(id,R.step(pose,k),{talk:false}))
  else if(!crewed&&seen>CREW+15&&r.crew.length){for(const o of r.crew)gone(o);r.crew=[]}
  const t=r.work?time-r.work.at:0,l=r.lift;l.y=0;let up=true
  if(r.work){
    // A lorry driven off by another page's word, or one somebody was knocked down beside, is done here.
    if(t>r.work.plan.end||car.speed>1.5||r.crew.some(o=>isDown(o.g))){
      const down=r.crew.some(o=>isDown(o.g));r.work=null;r.riding=true;r.done=r.cell;release(car);if(down)disband(r)
      for(const b of r.bins){place3(b.g,b.at.x,floor(b.at.x,b.at.z)+.01,b.at.z,b.at.a);b.set(0,0,0);b.load.visible=false}
      lifts.delete(key)
    }
  }
  for(let k=0;k<2;k++){
    const s=r.said[k]
    if(r.work){
      const had=s.bin?.out;R.helper(r.work.plan,k,t,s,l);const b=r.bins[k]
      if(b&&r.work.plan.jobs[k]){
        const c=s.bin;b.g.position.set(c.x,floor(c.x,c.z)+c.y+.01,c.z);b.g.rotation.y=c.a;b.set(c.tilt,0,c.y>.6?Math.min(1.5,-c.tilt*.7):c.out?0:.14);b.load.visible=!c.out
        if(c.out&&!had&&seen<45){sound.thud(1.6);sound.rustle(.6)}
      }
    }else if(r.crew.length){const d=k?-.98:.98;s.x=q.x+Math.cos(a)*d+Math.sin(a)*4.6;s.z=q.z-Math.sin(a)*d+Math.cos(a)*4.6;s.a=a;s.up=1;s.walks=0;s.holds=false} // as rules step(), with nothing made
    const o=r.crew[k];if(o)up=show(r,k,o,s,pose,dt)&&up
  }
  if(!up&&!r.work)disband(r) // knocked off the step
  if(r.work)lifts.set(key,{y:l.y,fell:r.fell||0})
  if(l.fell>=0){r.fell=net.now()-l.fell*1000;if(r.work)lifts.get(key).fell=r.fell}else if(!r.work||r.fell&&net.now()-r.fell>5300||l.y>0)r.fell=0
  drawWorks(key,key,car.actor,r.work?0:Math.min(6,car.speed||0))
  // Behind it the bins are rolled: the cars after it keep that much room, and go round it all.
  if(r.work||pl&&r.cell>r.done&&(pl.u-u)*car.way.pace<45){
    const b=r.ghost??={ride:true,flow:true,x:.5,y:.5,z:.5,a:.5,v:.5,queued:false,rests:false,bend:null,half:2.6,seat:-1}
    b.x=q.x+Math.sin(a)*GHOST;b.z=q.z+Math.cos(a)*GHOST;b.y=q.y;b.a=a;b.v=car.speed||0;b.rests=!!r.work;blocks.push(b)
    if(r.work)for(const o of r.crew)if(o.g.position.y<pose.y+.4)blocks.push(o.g.position)
  }
}
onSetup(()=>town.movers.push(()=>blocks))
onFrame(475.5,dt=>{
  if((scan+=dt)>.5){scan=0;look()}
  blocks.length=0
  for(let i=left.length-1;i>=0;i--){const {o,until}=left[i];if(G.elapsed>until&&!isDown(o.g)||G.elapsed>until+20){gone(o);left.splice(i,1)}else live(o,dt,{see:p,pose:'shrug'})}
  if(!rounds.size)return left.length?undefined:seldom
  const time=net.now()/1000;for(const r of rounds.values())one(r,time,dt)
})
testApi({binLorries:{rounds,left,blocks,R,room,look}})
