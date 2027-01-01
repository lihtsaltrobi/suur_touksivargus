// B1394: the ships in the harbours: four ferries on a timetable, ships that stay at their quay, and the jetties of
// the yacht harbours with their boats. The timetable is in ships-rules.js, the models are in ships-art.js.
import {T,group,sign} from './art.js'
import {ship,shaping,nameplate,mooring,small,span} from './ships-art.js'
import {bits,warm} from './bit-by-bit.js'
import {ready} from './vessel-model.js'
import {sailing,moored,aboard,jetties,yachts,ferries} from './ships-rules.js'
import {paint} from './weld.js'
import {datum} from './streets.js'
import {now} from './season.js'
import {daylightAt} from './clock.js'
import {clearFar,clearNow,clearMost} from './weather.js'
import {binoculars} from './boat-rules.js'
import {mapMarks} from './hud.js'
import * as sound from './sound.js'
import {sources,thing} from './street-mirror.js'
import {G,p,w,net,town,outside,camera,distance,onFrame,onSetup,onUi,testApi,afar} from './game.js'

const glow=new T.MeshBasicMaterial({color:0xffdf9e}),drawn=new Map(),deck=.95
let list=[],still=null,stillFor=null,near=[],lit=false,quays=[],sea=0
// The sea lies far below the street of the office. Without height data (tests, a slow start) everything is level.
function tideline(){const t=town.current(p.x,p.z);if(t)sea=(t.grid?-datum:0)+.12}
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function build(s){
  const g=group(outside),{skin,lit:panes}=ship(s.kind,s.look),add=(geo,m)=>{const q=new T.Mesh(geo,m);q.userData.tileGeometry=false;g.add(q);return q}
  g.name='laev '+s.name
  const body=add(skin,paint);body.castShadow=body.receiveShadow=true
  // The name on both sides of the bow and on the stern.
  const [y,from,size,tone]=nameplate(s.kind,s.look),pale=(tone>>16&255)*.3+(tone>>8&255)*.59+(tone&255)*.11>150,wide=s.name.length*size*.78
  const ink=pale?'#1d2f55':'#ffffff'
  for(const d of [-1,1]){
    const m=sign(g,s.name,d*(s.beam/2+.1),y,-s.length/2+from+wide/2,wide,size,hex(tone),ink);m.rotation.y=d*Math.PI/2
  }
  sign(g,s.name,0,s.kind==='steamer'?4.4:10,s.length/2+.34,Math.min(s.beam*.7,wide*.6),size*.6,hex(tone),ink)
  return {g,panes:add(panes,glow)}
}
// A ship is drawn as long as its nearest end is this side of the thick fog.
const sight=s=>(G.bino?clearFar*binoculars.fog:clearNow()+10)+s.length/2
// Solid boxes, as high as the decks, so that one can also climb about on them.
const shapes={
  ferry:[[0,1,1,11],[.05,.72,.96,20],[.06,.6,.86,26]],express:[[0,1,1,11],[.05,.72,.96,20],[.06,.6,.86,26]],
  cruise:[[0,1,1,10],[.08,.72,.95,21],[.07,.58,.86,28]],freight:[[0,1,1,10],[-.24,.13,.95,22]],
  icebreaker:[[0,1,1,8.6],[-.06,.32,.85,15]],steamer:[[0,1,1,7.2],[.03,.58,.72,10.6]]
}
function solids(s){
  const c=-Math.sin(s.a),n=-Math.cos(s.a),a=s.a+Math.PI/2,C=Math.cos(a),Sn=Math.sin(a),out=[]
  const put=(from,to,wide,h)=>{const m=-(from+to)/2*s.length;out.push({x:s.x+c*m,z:s.z+n*m,w:(to-from)*s.length,d:s.beam*wide,h:sea+h,a,c:C,s:Sn,ship:s.id})}
  for(const [i,[mid,long,wide,h]] of shapes[s.kind].entries()){
    if(i){put(mid-long/2,mid+long/2,wide,h);continue}
    put(-.24,.5,1,h);put(-.34,-.24,.86,h);put(-.43,-.34,.56,h);put(-.49,-.43,.22,h)
  }
  return out
}
// Whoever stands on a ship goes with it.
function carry(s,old){
  if(!old||!s.speed&&s.a===old.a||p.ride||p.seat||p.heli||p.boat||G.passenger||p.y<sea+4||!aboard(old,p.x,p.z,.4))return
  const t=s.a-old.a,dx=p.x-old.x,dz=p.z-old.z,c=Math.cos(t),n=Math.sin(t)
  if(Math.hypot(s.x-old.x,s.z-old.z)>30)return
  p.x=s.x+dx*c+dz*n;p.z=s.z-dx*n+dz*c;p.a+=t
}
// Swimmers and small boats are pushed aside, not run over.
function nudge(s){
  if(p.y>sea+3||p.sub?.d>4||p.ride||p.seat||p.heli||G.passenger||p.deck)return // B2092: nor a submarine under it
  const grow=p.boat?3.6:.5
  if(!aboard(s,p.x,p.z,grow))return
  const c=-Math.sin(s.a),n=-Math.cos(s.a),v=(p.z-s.z)*c-(p.x-s.x)*n,by=(v<0?-1:1)*(s.beam/2+grow+.1)-v
  const x=p.x-n*by,z=p.z+c*by
  if(!town.water(x,z))return
  p.x=x;p.z=z;if(G.boat)Object.assign(G.boat,{x,z,speed:0})
}
let last=-9
function blow(s){
  if(s.doing!=='kai'||s.leaves>6||G.elapsed-last<20)return
  const d=distance(s);if(d>420)return
  last=G.elapsed;sound.foghorn(d)
}
function draw(s){
  if(!ready('ships'))return // B1827: its shapes are on the way
  let o=drawn.get(s.id)
  if(!o&&!warm('ship'+s.kind+s.look,()=>shaping(s.kind,s.look)))return // B1982
  if(!o||o.name!==s.name){o?.g.removeFromParent();o=build(s);o.name=s.name;drawn.set(s.id,o)}
  o.g.position.set(s.x,sea,s.z);o.g.rotation.y=s.a;o.panes.visible=lit;o.seen=G.elapsed
}
function clear(){for(const o of drawn.values())o.g.removeFromParent();drawn.clear()}
// B2092: every ship that sails or lies in the harbours now, for the hulls seen from below (deep.js) and the submarines under them (sub.js).
const both=[[],[]]
export const afloat=()=>{both[0]=list;both[1]=still||both[1];return both}
let before=[]
onFrame(204,()=>{
  near=[]
  if(w.game||!town||p.room!=='city'){if(drawn.size)clear();for(const q of quays)if(q.g)q.g.visible=false;return}
  lit=daylightAt(G.minutes)<.6;tideline()
  let least=Infinity
  before=list;list=sailing(net.now()/1000);if(stillFor!==now.season){stillFor=now.season;still=moored(now.season)} // B1727: the season changes in play
  for(const s of [...list,...still]){
    if(!s.standing){carry(s,before[s.id]);blow(s)}
    const d=Math.hypot(camera.position.x-s.x,camera.position.z-s.z),own=distance(s)
    if(d<sight(s))draw(s)
    least=Math.min(least,own-s.length/2,d-s.length/2)
    if(own<s.length/2+60){near.push(s);G.walls.push(...solids(s));if(!s.standing)nudge(s)}
  }
  for(const [key,o] of drawn)if(o.seen!==G.elapsed){o.g.removeFromParent();drawn.delete(key)}
  // B1982: at rest while nothing of it is to be seen or heard (the horn 420 m); the key for the binoculars wakes it (game.js).
  return afar(Math.min(least,harbours()),G.bino?clearFar*binoculars.fog:clearMost+55)
})

// ---- Yacht harbours. Built when the player first comes near and the ground there is known.
function open(q){
  if(!ready('ships'))return
  const at=q.list.map(([x,z,u,v])=>town.current((x+u)/2,(z+v)/2));if(at.some(t=>!t?.g))return
  q.grid=at.every(t=>t.grid);q.g?.removeFromParent()
  // The ground model rises towards the shore and the water on it with it, so a jetty climbs there like a gangway.
  const wet=(x,z)=>town.height(x,z)+.12,boats=yachts(q.name,now.season).map(b=>({...b,y:wet(b.x,b.z)}))
  const decks=q.list.map(([x,z,u,v,w])=>{
    const l=Math.hypot(u-x,v-z),n=Math.max(1,Math.round(l/span)),dx=(u-x)/l,dz=(v-z)/l
    // An end on the shore lies down on the ground, so one can just walk on.
    const dry=[!town.water(x-dx*1.5,z-dz*1.5),!town.water(u+dx*1.5,v+dz*1.5)],up=d=>Math.min(deck,.1+(deck-.1)*Math.min(dry[0]?d/7:1,dry[1]?(l-d)/7:1))
    return {x:(x+u)/2,z:(z+v)/2,a:Math.atan2(u-x,v-z),w,l,tops:Array.from({length:n+1},(_,i)=>wet(x+(u-x)*i/n,z+(v-z)*i/n)+up(l*i/n))}
  })
  const g=q.g=group(outside,q.x,0,q.z);g.name='jahisadam '+q.name
  bits(()=>mooring(decks,boats,[q.x,q.z])).then(geo=>{if(q.g!==g)return geo.dispose();const m=new T.Mesh(geo,paint);m.userData.tileGeometry=false;m.castShadow=m.receiveShadow=true;g.add(m)})
  const box=(x,z,a,w,d,h)=>({x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a)})
  q.walls=decks.map(({x,z,a,w,l,tops})=>{
    const b=box(x,z,a,w,l,Math.max(...tops))
    b.roofAt=(u,v)=>{const f=Math.max(0,Math.min(.9999,((u-x)*b.s+(v-z)*b.c)/l+.5))*(tops.length-1),i=Math.floor(f);return tops[i]+(tops[i+1]-tops[i])*(f-i)}
    return b
  })
  q.walls.push(...boats.map(b=>box(b.x,b.z,b.a,small[b.type].beam,small[b.type].length*.9,b.y+1)))
}
function harbours(){
  let least=Infinity
  for(const q of quays){
    const d=Math.hypot(camera.position.x-q.x,camera.position.z-q.z)-q.r
    least=Math.min(least,d,distance(q)-q.r)
    // Again once the heights have arrived.
    if((!q.g||!q.grid)&&d<clearFar&&G.elapsed>=(q.ask||0)){q.ask=G.elapsed+1;if(!q.g||town.current(q.x,q.z)?.grid)open(q)}
    if(!q.g)continue
    q.g.visible=d<(G.bino?clearFar*binoculars.fog:clearFar+5)
    if(distance(q)<q.r+30)for(const b of q.walls)if(distance(b)<Math.max(b.w,b.d)/2+25)G.walls.push(b)
  }
  return least
}
// B1265: the jetties' decks and the yachts at them, for the water's mirror picture.
sources.push(eye=>{
  for(const q of quays)if(q.g?.visible&&Math.hypot(eye.x-q.x,eye.z-q.z)<q.r+50)for(const b of q.walls){
    if(b.roofAt)thing(b.x,b.h-.6,b.z,.6,b.a,b.w/2,b.d/2,0x8f7a5c,true)
    else thing(b.x,b.h-1.1,b.z,1.1,b.a,b.w/2,b.d/2,0xe8e8e2)
  }
})
// B1657: the deck height of a built yacht-harbour jetty at x,z (boats.js steps a sailor off onto it), else null.
export function jettyFloor(x,z){
  for(const q of quays)for(const b of q.walls||[]){
    const dx=x-b.x,dz=z-b.z
    if(b.roofAt&&Math.abs(dx*b.c-dz*b.s)<b.w/2&&Math.abs(dz*b.c+dx*b.s)<b.d/2)return b.roofAt(x,z)
  }
  return null
}
onSetup(()=>{
  quays=Object.entries(jetties).map(([name,list])=>{
    const xs=list.flatMap(q=>[q[0],q[2]]),zs=list.flatMap(q=>[q[1],q[3]]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
    return {name,list,x,z,r:Math.max(...list.flatMap(q=>[Math.hypot(q[0]-x,q[1]-z),Math.hypot(q[2]-x,q[3]-z)]))+10}
  })
  // The player's own boat does not run through a hull or a jetty (boats.js).
  town.hulls=(x,z)=>near.some(s=>aboard(s,x,z,.4))||quays.some(q=>q.walls&&distance(q)<q.r+30&&q.walls.some(b=>{
    const dx=x-b.x,dz=z-b.z;return Math.abs(dx*b.c-dz*b.s)<b.w/2+.2&&Math.abs(dz*b.c+dx*b.s)<b.d/2+.2}))
})
const mark={x:2010,z:-640,color:0x1e4fa3,icon:'⛴',label:'Reisisadam · praamid'}
onUi(464,()=>{if(!mapMarks.includes(mark))mapMarks.push(mark)})
testApi({ships:{get list(){return list},get still(){return still},get drawn(){return [...drawn.values()].map(o=>o.name)},get near(){return near},quays:()=>quays,ferries,solids,get sea(){return sea}}})
