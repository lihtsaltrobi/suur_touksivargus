// B2079: the yachts of the city in the game: where each is in every picture, whoever is aboard going along with it, and the wheel. How it
// holds everybody on their feet: yacht-rules.js. What it looks like: yacht-art.js; getting aboard, the tub, the bar and the tender: yacht-play.js.
import {type,toShip,toWorld,wrap,over,parts,topOf,steer,ahead,fits,size,helm,half,besideHull,pad as landing} from './yacht-rules.js'
import {craftKey,craftBy} from './autod-rules.js'
import {giveWay,inLanes,ferryNear,shoved,overBoat} from './yacht-way.js'
import {mineOf} from './own-craft-state.js'
import {surface,boats,quay} from './boat-rules.js'
import {datum} from './streets.js'
import {water} from './boats.js'
import {track} from './interp.js'
import {feet} from './foot-clock.js'
import {carryView} from './view.js'
import {carry as carryQuestion} from './question.js'
import {dispose,litLevel} from './art.js'
import {levelHorizon} from './camera-settings.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,testApi,p,w,net,town,ui,pad,distance,seldom,outside,camera} from './game.js'

export const ships=new Map() // id → {id,pose {x,y,z,a}, v (m/s), from (whose word its place is), off, k (the captain's track), bodies}
// The ship this page moves: {id,x,z,a,speed,rate,lever,idle}. G.wheel: the player stands at its wheel.
let own=null
export const sailing=()=>own
// The sea's level: one all over, known as soon as any tile with the heights of the ground is there.
let high=false
export const waterline=()=>{if(!high)for(const t of town.tiles.values())if(t.grid){high=true;break}return (high?-datum:0)+surface}
const captain=id=>w.others.find(q=>q.yacht?.id===id)
export const near=(r=60,all=false)=>{let best=null,d=r;for(const s of ships.values()){if(s.show&&!all)continue;const e=Math.hypot(s.pose.x-p.x,s.pose.z-p.z)-size.length/2;if(e<d){d=e;best=s}}return best}

// B2345: a ship on show at the quay that sells it (boat-quay.js): it lies there in this page only, in the paint this player has chosen. One walks about in it
// as in any house that stands still: nobody is aboard it (p.deck), so nothing of life aboard is there: no wheel, no seats, no bar, no boat, no guests.
export function display(id,q,color){
  let s=ships.get(id);if(!s)ships.set(id,s={id,show:true,v:0,bodies:null})
  if(s.color!==color&&s.g){dispose(s.g);s.g=s.rib=null}
  s.color=color;s.pose={x:q.x,z:q.z,a:q.a,y:waterline()};return s
}
export function unshow(id){const s=ships.get(id);if(s?.g)dispose(s.g);ships.delete(id)}
const folkOn=s=>{const list=[];for(const q of [p,...w.others])if(q.room===p.room&&Math.hypot(q.x-s.pose.x,q.z-s.pose.z)<size.length/2+2)list.push(toShip(s.pose,q.x,q.y,q.z));return list}
// ---- Where a ship may go: water that is loaded, no bridge over it, no other ship.
let ways={t:-9,list:[]}
function bridges(s){ // the streets and rails over the water round it, looked up once a second
  if(G.elapsed-ways.t<1)return ways.list
  const list=[],seen=new Set()
  for(let u=-150;u<=150;u+=150)for(let v=-150;v<=150;v+=150){
    const t=town.current(s.x+u,s.z+v);if(!t||seen.has(t))continue
    seen.add(t)
    for(const o of t.ways||[])if(o.bridge&&o.line)list.push({line:o.line,r:(o.width||4)/2+1})
    for(const l of t.rails||[]){const line=l.line||l;if((l.bridge||l.over)&&Array.isArray(line?.[0]))list.push({line,r:4})}
  }
  ways={t:G.elapsed,list};return list
}
const beside=(line,x,z,r)=>{
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],u=c-a,v=d-b,f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
    if(Math.hypot(a+u*f-x,b+v*f-z)<r)return true
  }
  return false
}
// A yacht's hull stops the boats beside it (boats.js water).
let sounding=false
G.yachtIn=(x,z)=>{
  if(sounding||p.sub?.d>8.2)return false // B2092: a submarine passes under it
  for(const s of ships.values()){if(!s.pose||Math.abs(s.pose.x-x)>30||Math.abs(s.pose.z-z)>30)continue;const l=toShip(s.pose,x,0,z);if(besideHull(l.x,l.z)<-.3)return true}
  return false
}
export function clear(x,z,me=own){
  sounding=true;const wet=water(x,z);sounding=false
  if(!wet)return false
  for(const q of ways.list)if(beside(q.line,x,z,q.r))return false
  for(const s of ships.values())if(s.id!==me?.id){const q=toShip(s.pose,x,0,z);if(Math.abs(q.z)<28&&Math.abs(q.x)<half(Math.max(-25.9,Math.min(20,q.z)))+1)return false}
  return true
}

// ---- The wheel.
export function take(s){
  const v=net.state[craftKey(s.id)];if(!v||own)return
  net.change({[craftKey(s.id)]:{...v,owner:net.id}},()=>{
    const q=s.pose;own={id:s.id,x:q.x,z:q.z,a:q.a,speed:s.v||0,rate:0,lever:0,idle:0};stand(s)
    toast('Roolis · W/S käsi gaasihooval · A/D rool · E lahku roolist, laev hoiab kurssi')
  },()=>toast(net.online?'Rool pole vaba':'Ühendus puudub'))
}
// At the wheel: again too, while the ship goes on without a hand on it.
export function stand(s){G.wheel=true;G.vehicleLook=0;G.pitch=.2;Object.assign(p,toWorld(s.pose,{x:helm.x,y:helm.y,z:helm.z,a:helm.a}));p.moving=false;G.vy=0;feet.reset()}
// Puts the player onto a ship at once, at a place in its frame; whatever of the sea is not loaded yet does not matter there.
export function put(s,q){Object.assign(p,toWorld(s.pose,q),{deck:{id:s.id,...q},moving:false,swimming:false});G.vy=0;G.grounded=true;G.footVel=null;feet.reset();net.update()}
export function letGo(){G.wheel=false;G.vehicleLook=0;if(own&&Math.abs(own.lever)>.05)toast('Laev hoiab kurssi · tule rooli juurde tagasi, kui tahad peatuda')}
// The ship is put where it is, for everybody, and nobody has it.
export function moor(){ // (also when the connection of the captain drops: server/msg/yacht.mjs parkShip)
  if(!own)return
  const b=own,key=craftKey(b.id),{owner,...v}=net.state[key]||{},r=n=>Math.round(n*1000)/1000
  own=null;G.wheel=false;p.yacht=undefined
  if(inLanes(b.x,b.z).length)toast('Siin käivad praamid · jaht annab neile ise teed. Rahulikum koht on lahel eemal')
  if(!v.id)return
  const left={...v,x:r(b.x),y:r(waterline()),z:r(b.z),a:r(wrap(b.a))},tell=(n=5)=>net.change({[key]:left},null,()=>{if(n&&net.online)setTimeout(()=>net.state[key]?.owner===net.id&&!own&&tell(n-1),200)})
  tell()
}
let warned=0
function sail(dt){
  const b=own,v=net.state[craftKey(b.id)]
  if(!v&&!waits()){own=null;G.wheel=false;p.yacht=undefined;return}
  // The connection is gone, or the city took the ship back meanwhile (server/msg/yacht.mjs parkShip): it stops, and the wheel is asked for again.
  const lost=!net.online||!v||v.owner!==net.id
  b.lost=lost?(b.lost||0)+dt:0
  if(lost&&net.online&&v&&b.lost>1.5){const s=ships.get(b.id),again=G.wheel&&v.owner==null;own=null;p.yacht=undefined;if(again&&s)take(s);else G.wheel=false;return}
  if(G.wheel&&(p.room!=='city'||w.game||p.dead||p.ride||p.seat||G.heli||G.boat||p.deck?.id!==b.id))G.wheel=false
  const {keys}=G,key=k=>!ui.still&&keys.has(k)?1:0,stick=!ui.still&&pad.on
  const input=G.wheel?{lever:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD')}:{}
  bridges(b)
  // Without the captain aboard it stops; with nobody at the wheel it does not run at anything either.
  const aboard=p.deck?.id===b.id&&p.room==='city'
  if(!aboard||lost)b.lever=0
  else if(!G.wheel&&Math.abs(b.speed)>.3&&ahead(b,b.speed*b.speed/1.2+14,clear)<b.speed*b.speed/1.2+14){if(b.lever){b.lever=0;toast('Ees on kallas või laev · jaht jääb seisma')}}
  // Long frames in small steps, so a slow machine sails the same way.
  const small=Math.abs(b.speed)>.05||input.lever?littleOnes(b):[]
  let hit='',boat=null
  for(let left=Math.min(dt,.25);left>1e-6;left-=.05){
    const was={x:b.x,y:0,z:b.z,a:b.a};hit=steer(b,input,Math.min(.05,left),clear)||hit
    if(small.length&&(boat=overBoat(was,{x:b.x,y:0,z:b.z,a:b.a},small))){Object.assign(b,was,{speed:0,rate:0,lever:0});break}
  }
  if(boat&&G.elapsed-warned>3){warned=G.elapsed;sound.foghorn?.(60);toast('Paat on ees · oota, kuni see läheb, või tagurda ja sõida ümber')}
  traffic(b,dt)
  if(hit&&G.elapsed-warned>2){warned=G.elapsed;G.shake=.3;sound.thud(2);toast('Madal vesi või takistus · tagurda (S) ja keera ära')}
  b.idle=!G.wheel&&Math.abs(b.speed)<.02&&!b.lever?b.idle+dt:0
  if(b.idle>1.2)return moor()
  p.yacht={id:b.id,x:b.x,z:b.z,a:b.a,v:b.speed,t:Math.round(net.clock())}
}

// The small boats round it: those of the players, those that lie at the shore or wait on the water.
function littleOnes(b){
  const list=[],put=(q,type,a=q.a)=>{const s=boats[type];if(s&&Math.hypot(q.x-b.x,q.z-b.z)<60)list.push({x:q.x,z:q.z,a,length:s.length,beam:s.beam})}
  for(const q of w.others)if(q.boat&&!q.deck&&!(q.sub?.d>4))put(q,q.boat)
  for(const v of mineOf(net.state,'boat'))if(!(v.wear>=3)&&craftBy[v.type]&&!w.others.some(q=>q.id===v.owner&&q.boat))put(v,v.type)
  for(const m of quay.moored)put(m,m.type)
  return list
}
// The ferries do not turn aside: the captain is told of one that comes, and one that is there pushes the ship out of its way.
let told={name:'',t:-99},ferry={f:null,t:-9}
function traffic(b,dt){
  if(Math.abs(G.elapsed-ferry.t)>.25)ferry={f:ferryNear(b,net.now()/1000),t:G.elapsed} // four times a second is enough
  const {f}=ferry;if(!f)return
  if(f.d<380&&(told.name!==f.name||G.elapsed-told.t>25)){told={name:f.name,t:G.elapsed};sound.foghorn?.(f.d);toast('Praam '+f.name+' tuleb '+f.side+' · '+Math.round(f.d/10)*10+' m · anna teed')}
  const go=shoved(b,f.ship,dt);if(go&&fits(b.x+go[0],b.z+go[1],b.a,clear)){b.x+=go[0];b.z+=go[1]}
}

// ---- The one pose of each ship in this picture.
function locate(s,v,dt){
  const old=s.pose,q=own?.id===s.id?null:captain(s.id);let at
  if(own?.id===s.id){at={x:own.x,z:own.z,a:own.a,from:'me'};s.v=own.speed}
  else if(q){
    if(s.k?.of!==q.id)s.k=Object.assign(track(),{of:q.id})
    const y=q.yacht;s.k.push({t:y.t,x:y.x,y:0,z:y.z,a:y.a},net.clock())
    const d=s.k.draw(net.clock(),dt);at={x:d.x,z:d.z,a:d.a,from:'c'+q.id};s.v=y.v
  // Between the captain's last word and the city's: it stays where it is.
  }else if(old&&s.from!=='lies'&&v.owner!=null&&(s.held=(s.held||0)+dt)<6){at={x:old.x,z:old.z,a:old.a,from:'held'};s.v=0;s.off=null}
  else{const o=giveWay(v.x,v.z,net.now()/1000);at={x:v.x+(o?.x||0),z:v.z+(o?.z||0),a:v.a,from:'lies'};s.v=0;s.k=null;s.held=0}
  if(s.from!==at.from){
    // Another word for the same ship: eased over; somewhere else altogether: there at once.
    const d=old?Math.hypot(old.x-at.x,old.z-at.z):1e9
    s.off=d<80?{x:old.x-at.x,z:old.z-at.z,a:wrap(old.a-at.a)}:null;s.from=at.from;s.jumped=d>=80
  }else s.jumped=!!old&&Math.hypot(old.x-at.x-(s.off?.x||0),old.z-at.z-(s.off?.z||0))>80
  if(s.off){const f=Math.exp(-dt/.45);s.off.x*=f;s.off.z*=f;s.off.a*=f;if(Math.hypot(s.off.x,s.off.z)<.001&&Math.abs(s.off.a)<1e-5)s.off=null}
  const x=at.x+(s.off?.x||0),z=at.z+(s.off?.z||0),level=waterline()
  s.pose={x,z,a:at.a+(s.off?.a||0),y:level}
  return old
}
// From the ship's old pose to its new one: anything {x,y,z,a}.
const along=(old,now)=>q=>{const l=toShip(old,q.x,q.y,q.z),g=toWorld(now,l);q.x=g.x;q.y=g.y;q.z=g.z;if(q.a!==undefined)q.a+=wrap(now.a-old.a)}
// A helicopter close over the landing pad goes along with the ship too, so that one comes down on it as on a roof that stands still.
const abovePad=l=>Math.hypot(l.x-landing.x,l.z-landing.z)<6.5&&l.y>landing.y-.3&&l.y<landing.y+7
const flying=()=>!!p.heli&&!!G.heli&&!G.heli.landed
const walks=l=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.boat&&!G.boat&&!G.passenger&&(!flying()||abovePad(l))&&!p.glide
// A connection that broke, or a server that has just started, does not know the ships for a while: they stay until it does.
let joined={id:null,at:-99}
function waits(id=own?.id){
  if(!net.online)return true
  if(joined.id!==net.id)joined={id:net.id,at:G.elapsed}
  return G.elapsed-joined.at<15&&(p.deck?.id===id||own?.id===id)
}
let lifted=null // the ship whose way the helicopter over its pad has taken off its own speed
onFrame(289,dt=>{
  const list=[...mineOf(net.state,'yacht')]
  if(!list.length&&!ships.size){p.deck=undefined;lifted=null;return seldom}
  if(own)sail(dt)
  for(const id of ships.keys())if(!ships.get(id).show&&!list.some(v=>v.id===id)&&!waits(id)){const g=ships.get(id).g;if(g)dispose(g);ships.delete(id);if(p.deck?.id===id)p.deck=undefined}
  let on=null
  // One whose city was away for a moment (waits) lies on where it was, with everybody on it.
  for(const s of ships.values())if(s.pose&&!s.show&&!list.some(v=>v.id===s.id))list.push(s.from==='lies'?s.last:{id:s.id,color:s.color,x:s.pose.x,z:s.pose.z,a:s.pose.a})
  for(const v of list){
    let s=ships.get(v.id);if(!s)ships.set(v.id,s={id:v.id,pose:null,bodies:null})
    s.color=v.color;s.last=v;const old=locate(s,v,dt)
    if(!old||w.game||p.room!=='city')continue
    const l=toShip(old,p.x,p.y,p.z),was=p.deck?.id===s.id
    if(!walks(l)||s.jumped&&!was)continue // brought elsewhere: whoever is aboard comes along
    if(!over(l.x,l.y,l.z,was?.5:.05)||!was&&(l.y<.45||l.y>12))continue
    on=s;const go=along(old,s.pose)
    if(old.x!==s.pose.x||old.z!==s.pose.z||old.a!==s.pose.a||old.y!==s.pose.y){
      feet.carry(go);go(p);if(G.heli)go(G.heli);carryView(go);carryQuestion(go)
      if(G.footHeading!==undefined)G.footHeading+=wrap(s.pose.a-old.a)
    }
  }
  const under=on&&flying()?on:null
  if(under!==lifted){
    // The ship's speed is taken off as it comes over the pad and given back as it leaves.
    for(const [s,k] of [[lifted,1],[under,-1]])if(s?.pose&&G.heli){G.heli.vx-=k*Math.sin(s.pose.a)*(s.v||0);G.heli.vz-=k*Math.cos(s.pose.a)*(s.v||0)}
    lifted=under
  }
  if(on){
    if(G.wheel){Object.assign(p,toWorld(on.pose,{x:helm.x,y:helm.y,z:helm.z,a:helm.a}))}
    const l=toShip(on.pose,p.x,p.y,p.z,p.a);p.deck={id:on.id,x:l.x,y:l.y,z:l.z,a:l.a}
  }else p.deck=undefined
})
// ---- For sync.js: a place on a ship as it is drawn here, and the player's own place on it now.
export const shipOf=q=>q.deck&&!q.ride&&ships.get(q.deck.id)?.pose||null
G.onShip=q=>{const s=shipOf(q);return s&&{s,toShip,toWorld}}

// ---- The bodies as movement.js, view.js and the others ask for them (rides.js vehicleSolids).
function bodies(s){
  const c=Math.cos(s.pose.a),n=Math.sin(s.pose.a),q=s.pose
  s.bodies??=parts.map((b,i)=>({ship:true,ref:'yacht:'+s.id,slot:i,w:b.w,d:b.d,stand:!!b.stand,part:b,...b.ramp&&{shape:[0,-b.d/2,b.d/2,1e9,1e9]}}))
  if(s.at===q)return s.bodies
  s.at=q
  for(const o of s.bodies){
    const b=o.part,turn=b.ramp&&b.up<0?Math.PI:0
    o.x=q.x+b.x*c+b.z*n;o.z=q.z-b.x*n+b.z*c;o.base=q.y+b.base;o.h=q.y+b.top;o.a=q.a+turn;o.c=turn?-c:c;o.s=turn?-n:n
  }
  return s.bodies
}
export function solids(out=[]){
  for(const s of ships.values()){
    if(!s.pose||Math.hypot(s.pose.x-p.x,s.pose.z-p.z)>size.length/2+12)continue
    const l=toShip(s.pose,p.x,p.y,p.z)
    for(const o of bodies(s)){const b=o.part;if(Math.abs(b.x-l.x)<b.w/2+6&&Math.abs(b.z-l.z)<b.d/2+6&&b.base<l.y+4)out.push(o)}
  }
  return out
}
G.yachtSolids=solids
// The height of the deck under a point of the world at or below y, for a helicopter; null where there is none.
G.yachtFloor=(x,z,y)=>{
  for(const s of ships.values()){
    if(!s.pose||Math.hypot(s.pose.x-x,s.pose.z-z)>size.length/2+3)continue
    const l=toShip(s.pose,x,y,z);let best=null
    for(const b of parts)if(b.stand&&Math.abs(l.x-b.x)<b.w/2&&Math.abs(l.z-b.z)<b.d/2){const t=topOf(b,l.z);if(t<=l.y+.5&&!(best>=t))best=t}
    if(best!=null)return s.pose.y+best
  }
  return null
}
// Where a helicopter left at x, y, z stands on a ship, or undefined; and where in the world such a place is now.
G.yachtPlace=(x,y,z,a)=>{for(const s of ships.values()){if(!s.pose||s.show)continue;const l=toShip(s.pose,x,y,z,a);if(over(l.x,l.y,l.z,0)&&l.y>1&&l.y<12){const r=n=>Math.round(n*1000)/1000;return {id:s.id,x:r(l.x),y:r(l.y),z:r(l.z),a:r(l.a)}}}}
G.yachtAt=on=>{const s=ships.get(on.id)?.pose;return s?toWorld(s,on):null}
// Whether a helicopter of radius r at x, y, z would be in the ship's houses.
G.yachtHit=(x,y,z,r)=>{
  for(const s of ships.values()){
    if(!s.pose||Math.hypot(s.pose.x-x,s.pose.z-z)>size.length/2+r)continue
    const l=toShip(s.pose,x,y,z)
    for(const b of parts)if(b.top>l.y+.4&&b.base<l.y+3&&b.kind!=='rail'&&Math.abs(l.x-b.x)<b.w/2+r&&Math.abs(l.z-b.z)<b.d/2+r)return true
  }
  return false
}
// The lamps aboard that light whoever is there (night.js): those round the camera's aim, in the world's places.
const nearOnes=[],inWorld=[];let chosen=-9
G.shipLamps=()=>{
  inWorld.length=0
  const s=art?.nearestLamps&&litLevel.value>0&&near(12,true);if(!s?.pose)return inWorld
  if(Math.abs(G.elapsed-chosen)>.2){chosen=G.elapsed;art.nearestLamps(toShip(s.pose,p.x,p.y,p.z),nearOnes)}
  for(const l of nearOnes){const q=toWorld(s.pose,l);inWorld.push(Object.assign(q,{foot:q.y-40,r:l.c[0]*l.k,g:l.c[1]*l.k,b:l.c[2]*l.k}))}
  return inWorld
}
testApi({yacht:{ships,get own(){return own},put:(id,q)=>put(ships.get(id),q),take:id=>take(ships.get(id)),letGo,moor,stand:id=>stand(ships.get(id)),clear,type,fits,helm,distance}})
// ---- The model of each ship that is near: its file is asked for when the first one is.
const seen=1000,within=70
let art=null
// B2187: an empty ship rocks a little on the waves. With anybody aboard, or a helicopter on it or coming to it, it is still, so that
// everyone stands exactly where they are; those aboard see the horizon sway instead (below).
const still=s=>s.show||[p,...w.others].some(q=>q.deck?.id===s.id||q.heli&&Math.hypot(q.x-s.pose.x,q.z-s.pose.z)<90)||mineOf(net.state,'heli').some(v=>v.on?.id===s.id)
const swell=()=>{const t=net.now()/1000%86400;return [Math.sin(t*.83)*.0062+Math.sin(t*1.31)*.0028,Math.sin(t*.61+1)*.0018]}
onFrame(483.5,dt=>{
  for(const s of ships.values()){
    const d=distance(s.pose),show=!w.game&&p.room==='city'&&d<seen+(s.g?60:0)
    if(show&&!s.g){if(!art)art=import('./yacht-art.js').then(m=>{art=m},()=>{art=null});else if(art.yachtModel){s.g=art.yachtModel(outside,s.color);s.close=null}}
    if(!s.g)continue
    s.g.visible=show;if(!show)continue
    s.rock=Math.max(0,Math.min(1,(s.rock||0)+(still(s)?-dt:dt)/2))
    const [roll,pitch]=s.rock?swell():[0,0],k=s.rock*s.rock*(3-2*s.rock)
    s.g.position.set(s.pose.x,s.pose.y,s.pose.z);s.g.rotation.set(pitch*k,s.pose.a,roll*k,'YXZ')
    const c=camera.position,close=Math.hypot(c.x-s.pose.x,c.z-s.pose.z)<within+(s.close?8:0)
    if(close!==s.close)s.g.show(s.close=close)
    if(close){
      s.g.tick(G.elapsed)
      const folk=s.show?folkOn(s):w.others.filter(q=>q.deck?.id===s.id).map(q=>q.deck);if(p.deck?.id===s.id)folk.push(p.deck)
      s.g.doors(dt,folk)
    }
    s.g.glow(toShip(s.pose,c.x,c.y,c.z),G.elapsed)
  }
})
onFrame(505.8,()=>{
  if(!ships.size)return seldom
  const {z}=camera.rotation // a view with a tilt of its own keeps it
  if(p.deck&&!w.game&&!z)camera.rotation.z=levelHorizon()?0:swell()[0]*.55
})
