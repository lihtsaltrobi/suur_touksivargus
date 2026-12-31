// B2123: streets closed round the search from the third star on, with spikes from the fourth (police-blocks-rules.js). The cars that close
// a street are cars of the traffic there, so one can hit, rob and hide from them as from any; each has an officer beside it
// who watches the road. They come and go where nobody looks (callout.js). The chased player's page keeps them and tells the others.
import {T,group,box,ink,figure,dispose} from './art.js'
import {crossings,choose,circle,stand,strip,over,useless} from './police-blocks-rules.js'
import {patrolCar,patrolPaint,dress,flash} from './patrol.js'
import {graph,unwatched} from './callout.js'
import {units} from './callout-rules.js'
import {blocksAt,spikesAt,response} from './chase.js'
import {mover} from './overtake-rules.js'
import {sight,theRing} from './police-sight.js'
import {headingOf} from './facing.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,town,outside,floor,onFrame,seldom,testApi} from './game.js'

export const blocks=[]
let next=0,serial=0,was=null,officers=0
const steel=0xb9c0c9
export function spikes(s){
  const g=group(outside,s.x,floor(s.x,s.z)+.09,s.z,Math.atan2(-s.uz,s.ux)),n=Math.round(s.half*2/.5)
  // Yellow and black, so that it is seen from a car in time.
  for(let i=0;i<n;i++){const z=-s.half+(i+.5)*s.half*2/n;box(g,i%2?0xffca28:ink,0,.02,z,.62,.07,s.half*2/n);for(const x of [-.18,.18])box(g,steel,x,.13,z,.07,.18,.07)}
  return g
}
function put(q){
  const tile=town.current(q.x,q.z);if(!tile?.built)return false
  const cars=[],posts=[],type='Car'
  for(const off of stand(q.width)){
    const x=q.x-q.uz*off,z=q.z+q.ux*off,at={x,y:floor(x,z),z,a:q.a}
    if(!unwatched(at,units.patrol)||tile.cars.some(c=>c.actor.position.y>-50&&Math.hypot(c.actor.position.x-x,c.actor.position.z-z)<7))return cars.forEach(gone),false
    const actor=patrolCar(outside,0,0,type),car={actor,type,police:true,mupo:false,speed:0,color:patrolPaint,pursuit:true,stolen:false,id:'tee:'+net.id+':'+ ++serial,need:null,cls:'',home:{x,z},mv:mover(serial),tick(){},sent:true,bay:null}
    actor.position.set(x,at.y+.08,z);actor.rotation.y=q.a;tile.cars.push(car);tile.traffic.push(car.tick);car.tile=tile;cars.push(car)
  }
  const unit=response(20),o=figure(outside,3),side=q.width/2+.5,x=q.x-q.ux*2-q.uz*side,z=q.z-q.uz*2+q.ux*side
  o.position.set(x,floor(x,z)+.1,z);o.rotation.y=headingOf(-q.ux,-q.uz);Object.assign(o.userData,{id:'t'+ ++officers,hp:unit.hp,lives:unit.hp,speed:unit.speed,label:unit.label});dress(o,unit.label,false);posts.push(o)
  const b={...q,cars,posts,strip:null,model:null,look:0,missed:0};if(spikesAt(w.wanted)){b.strip=strip(q);b.model=spikes(b.strip)}
  blocks.push(b);return true
}
function gone(car){
  const t=car.tile,i=t.cars.indexOf(car);if(i>=0){t.cars.splice(i,1);t.traffic.splice(t.traffic.indexOf(car.tick),1)}
  if(!car.stolen&&car.actor.parent)dispose(car.actor)
}
function clear(b){
  for(const c of b.cars)gone(c)
  for(const o of b.posts)if(o.parent)dispose(o)
  if(b.model)dispose(b.model);blocks.splice(blocks.indexOf(b),1)
}
// A post that fell to the player (police-play.js hitOfficer).
export const lose=o=>{for(const b of blocks)b.posts=b.posts.filter(q=>q!==o)}
export const posts=()=>blocks.flatMap(b=>b.posts)
onFrame(403,()=>{
  if(!(w.wanted>0)&&!blocks.length){was=null;return seldom}
  if(w.game)return
  // Over the spikes: all four go flat.
  if(p.ride&&was)for(const b of blocks)if(b.strip&&!b.used&&over(b.strip,was,p)&&Math.abs(p.y-floor(b.strip.x,b.strip.z))<1.5){
    b.used=true;p.tyres=15;sound.pop(0);net.update();toast('Teesiil! Kõik rehvid on katki')
  }
  was={x:p.x,z:p.z}
  for(const b of blocks)for(const c of b.cars)if(c.actor.parent&&!c.stolen)flash(c.actor,c.type,G.elapsed)
  if(G.elapsed<next)return
  next=G.elapsed+.6
  const ring=theRing(),n=blocksAt(w.wanted)
  for(const b of [...blocks]){
    if(!b.cars[0].tile||!town.tiles.size||![...town.tiles.values()].includes(b.cars[0].tile)){clear(b);continue} // its tile was let go
    b.cars=b.cars.filter(c=>!c.stolen)
    if(!b.cars.length||(!(w.wanted>0)||!n||useless(b,p,ring))&&(b.missed=unwatched({x:b.x,y:floor(b.x,b.z),z:b.z,a:b.a},units.patrol)?b.missed+1:0)>1)clear(b)
  }
  if(blocks.length>=n||sight.state==='coming'||p.room!=='city')return
  const v=sight.last?{x:sight.last.vx||0,z:sight.last.vz||0}:{x:0,z:0},c=circle(ring,p,Math.hypot(v.x,v.z)),g=c&&graph()
  if(!g)return
  const list=crossings(g.edges,c),pick=choose(list,c,v,n-blocks.length+2,blocks)
  for(const q of pick)if(!(Math.hypot(q.x-p.x,q.z-p.z)<35)&&put(q))break // one at a time
})
testApi({blocks:{get list(){return blocks.map(b=>({x:b.x,z:b.z,a:b.a,width:b.width,cars:b.cars.length,strip:b.strip,used:!!b.used}))},clear:()=>{for(const b of [...blocks])clear(b)}}})
