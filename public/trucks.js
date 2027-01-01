// B1396: what the lorries pull and what the bulldozer pushes. The bodies are in trucks-art.js, the rules in
// trucks-rules.js; lorries drive in the traffic (city.js) and are driven and stolen like any car (rides.js).
import {above} from './airborne-rules.js' // B1996: off the ground the lorry lifts the trailer's nose with it
import {T,vehicle,group,dispose} from './art.js'
import {lettering,firms} from './trucks-art.js'
import {tow,hook,follow,boxOf,pieces,shoved,yards,heavy} from './trucks-rules.js'
import {hulls} from './thing-rules.js'
import {inside,floors} from './city.js'
import * as sound from './sound.js'
import {parking} from './rides.js'
import {isHaul,hauling} from './haul-own.js' // B2113
import {alsoNear} from './near-cars.js'
import {trailerId} from './plates-rules.js'
import {G,p,w,net,town,outside,camera,distance,floor,onFrame,onSetup,testApi,seldom,everybody} from './game.js'

const held=new Map() // id → {s: where the trailer is, g: what is drawn}
G.trailers=[]
function* pulling(){ // B2113: without the lorries of the long hauls, whose trailers are haul.js's
  // B1982: by number, here and in the hooks like it: code that is not compiled yet makes an object for each step of for-of.
  const cars=town.about.cars
  for(let i=0;i<cars.length;i++){const c=cars[i];if(tow[c.type]&&!c.stolen&&c.actor.visible&&c.actor.position.y>-50)
    yield [c.id,c.type,c.color,c.actor.position,c.actor.rotation.y,undefined,c]}
  for(const v of G.rides)if(tow[v.type]&&!isHaul(v.id)){const o=G.parked.get(v.id);if(o)yield ['ride:'+v.id,v.type,v.color,o.position,v.a]}
  for(const [id,{o,r}] of G.rolled)if(tow[r.type]&&!isHaul(r.id))yield ['ride:'+r.id,r.type,r.color,o.position,o.rotation.y,id==='me'] // B1809
  for(const q of everybody())if(tow[q.ride]&&q.room==='city'&&!hauling(q)){
    const o=G.actors.get(q===p?'me':q.id);if(o)yield [q===p?'ride:'+G.rideId:'p'+q.id,q.ride,q.color,o.position,o.rotation.y,q===p]
  }
}
const going=(list,v)=>{for(const q of list)q.v=v;return list} // B2388: how fast, for who follows it
const number=id=>{let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;return h}
function build(id,type,color){
  const g=group(outside);g.name='haagis';g.rotation.order='YXZ';vehicle(g,tow[type].body,color)
  if(type==='Rig'){const {geo,paint}=lettering(number(id)%firms.length),m=new T.Mesh(geo,paint);m.userData.tileGeometry=false;g.add(m)}
  return id.startsWith('ride:')?parking.apply(g):g // B1347: a parked trailer comes into view with its lorry
}
// After the traffic and the players (470) have moved.
onFrame(474,()=>{
  G.trailers=[]
  if(!w.game&&town&&p.room==='city')for(const [id,type,color,at,a,mine,car] of pulling()){
    const d=Math.hypot(camera.position.x-at.x,camera.position.z-at.z);if(d>(G.bino?1200:300))continue
    let o=held.get(id)
    if(!o||o.type!==type||o.color!==color){if(o)dispose(o.g);o={type,color,s:o?.s,g:build(id,type,color)};held.set(id,o)}
    // B2387: a ferry carries both: the trailer stays as it stood behind the lorry, whichever way the ship goes.
    if(car?.carried){const [x,z]=hook(type,at.x,at.z,a);o.bend??=o.s?o.s.a-a:0;o.s={x,z,a:a+o.bend}}else o.bend=undefined
    const s=o.s=follow(o.s,type,at.x,at.z,a),{reach}=tow[type],up=mine===undefined?0:at.y-.09-floor(at.x,at.z,at.y-.9),y=floor(s.x,s.z,at.y)+(above(up)?up:0),back=floor(s.x+Math.sin(s.a)*reach,s.z+Math.cos(s.a)*reach,at.y)
    o.g.position.set(s.x,y+.08,s.z);o.g.rotation.set(Math.max(-.4,Math.min(.4,Math.atan2(y-back,reach))),s.a,0);o.seen=G.elapsed
    if(d<90)G.trailers.push({id,mine:!!mine,box:boxOf(type,s),pieces:going(pieces(type,s,y+.08),car?.speed||0)})
  }
  for(const [id,o] of held)if(o.seen!==G.elapsed){dispose(o.g);held.delete(id)}
})
// B2362: for their number plates: a parked or one's own lorry's key is 'ride:' and its id, another player's 'p' and theirs.
alsoNear((list,near,owners)=>{for(const [id,{type,g}] of held){
  if(!near(g.position.x,g.position.z,40))continue
  const lorry=id.startsWith('ride:')?id.slice(5):id[0]==='p'?owners.get(id.slice(1)):id;if(lorry)list.push({o:g,type:tow[type].body,id:trailerId(lorry),long:14})
}})
onSetup(()=>{
  // The rest of the traffic keeps its distance from a trailer too.
  town.movers.push(()=>G.trailers.flatMap(q=>q.pieces))
})
// ---- The blade. Parked vehicles in front of it are pushed along; everyone is told a few times a second.
const moved=new Map();let told=-9
G.pushed=new Set()
onFrame(199.5,()=>{
  G.pushed.clear()
  if(p.ride!=='Dozer'){tell(true);return seldom}
  if(w.game||p.wear===3)return tell(true)
  for(const v of G.rides){
    if(v.type==='Dozer'||distance(v)>14||!hulls[v.type])continue
    const to=shoved(p,v,hulls[v.type].size)
    if(to){
      // Against a wall it stays, and then the bulldozer stops as well.
      if(G.walls.some(b=>b.h>p.y+.6&&!(b.base>p.y+1.5)&&inside(b,to.x,to.z,hulls[v.type].size[0]/2)&&!inside(b,v.x,v.z,hulls[v.type].size[0]/2)))continue
      const far=Math.hypot(to.x-v.x,to.z-v.z);Object.assign(v,to)
      moved.set(v.id,{v,far:(moved.get(v.id)?.far||0)+far});if(far>.02&&G.elapsed-told>.5)sound.thud(1.5)
    }
    G.pushed.add(v.id)
  }
  tell(false)
})
function tell(end){
  if(!moved.size||!end&&G.elapsed-told<.35)return
  told=G.elapsed;const change={}
  for(const [id,{v,far}] of moved)change['ride:'+id]={...v,slid:undefined,wear:Math.max(v.wear||0,Math.min(2.4,Math.round(((v.wear||0)+far*.06)*10)/10))} // B1630: a push never mends
  moved.clear();net.change(change,null,()=>{})
}
// ---- Where lorries and bulldozers stand.
const own=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
floors.push(t=>{for(const [type,x,z,a,color] of yards)if(own(t,x,z)){t.rides.push({x,z,a,type,color,id:'veok'+x.toFixed(0)+':'+z.toFixed(0)});t.keep.push([x,z,heavy(type)?5:3])}})
testApi({trucks:{get list(){return G.trailers},get held(){return held.size},yards}})
