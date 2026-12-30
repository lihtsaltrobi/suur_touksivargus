// B1512: the island ferries of Praamipraam AS (rules in ferry-rules.js, models in ferry-art.js). Built only near the
// camera: the ferries within the fog, the sea along each line within 1.5 km of it and the boards at each berth.
// One walks or drives on over the ramp while a ferry lies at the quay, pays the fare (or is charged on board once it
// sails), stands or parks anywhere on the deck while it crosses, and K (⏩) skips to the other side.
import {offer} from './pad-extras.js'
import {T,group,dispose} from './art.js'
import {pay,paid as receipt} from './pay-rules.js'
import {hull,shaping,plate,names} from './ferry-art.js'
import {ready} from './vessel-model.js'
import {warm} from './bit-by-bit.js'
import {lines,berths,ferry,layout,toLocal,toWorld,onDeck,boarding,fare,fares,company,harbours,departures,clock,nextText,landing,tripKey,ramp as rampLength} from './ferry-rules.js'
import {paint} from './weld.js'
import {solid} from './shapes.js'
import {seaMaterial} from './sea.js'
import {datum} from './streets.js'
import {daylightAt} from './clock.js'
import {clearFar} from './weather.js'
import {binoculars} from './boat-rules.js'
import {mapMarks,toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,town,outside,camera,distance,floor,stats,down,ask,onFrame,onPrompt,onKey,onUi,testApi,seldom} from './game.js'
import {viewNow} from './view-clock.js'

const glow=new T.MeshBasicMaterial({color:0xffdf9e}),drawn=new Map(),seas=new Map(),boards=new Map(),last=new Map()
// B1638: for transit-folk.js, the sea level here and the ferries worked out this frame.
export const seaLevel=()=>sea,ships=()=>list
let sea=0,list=[],aboard=null,near=null,lastRide='',horn=''
// Tickets paid, by trip (the ferry and the moment it leaves): what was paid. Vehicles this player parked on a deck.
const paid=new Map(),mine=new Set()
let came={id:'',until:0} // the ferry one crossed on, until it leaves again
function tideline(){const t=town.current(p.x,p.z);if(t)sea=t.grid?-datum:0}
// The route's own box, to tell cheaply whether a line is anywhere near.
const boxes=lines.map(q=>{const xs=q.route.map(r=>r[0]),zs=q.route.map(r=>r[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]})
const off=(b,x,z)=>Math.max(b[0]-x,x-b[1],b[2]-z,z-b[3],0)
function segment(x,z,a,b){const ax=a[0],az=a[1],bx=b[0],bz=b[1],dx=bx-ax,dz=bz-az,f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-dx*f,z-az-dz*f)}
const fromRoute=(q,x,z)=>{let d=Infinity;for(let i=1;i<q.route.length;i++)d=Math.min(d,segment(x,z,q.route[i-1],q.route[i]));return d}

// ---- The sea: near by the tiles have their own (B2198). Past them each line has a band of sea 1.4 km wide, a little under the
// tiles' sea floor and over the far ground.
function water(q){
  const W=700,cols=8,pts=[],idx=[],step=40,n=Math.ceil(q.way.length/step)
  for(let i=0;i<=n;i++){
    const s=Math.min(q.way.length,i*step),[x,z]=at(q,s),[x0,z0]=at(q,s-3),[x1,z1]=at(q,s+3),l=Math.hypot(x1-x0,z1-z0)||1,rx=(z0-z1)/l,rz=(x1-x0)/l
    for(let j=0;j<=cols;j++){const k=(j/cols*2-1)*W;pts.push(x+rx*k,sea-.3,z+rz*k);if(i&&j){const c=i*(cols+1)+j;idx.push(c,c-1,c-cols-2,c,c-cols-2,c-cols-1)}}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx)
  const m=new T.Mesh(geo,seaMaterial);m.name='Meri · '+q.id;m.userData.tileGeometry=true;m.renderOrder=-1;outside.add(m)
  return {m,sea}
}
const at=(q,s)=>{const {line,at:marks}=q.way;s=Math.max(0,Math.min(q.way.length,s));let a=1,b=marks.length-1;while(a<b){const m=a+b>>1;if(marks[m]<s)a=m+1;else b=m}
  const f=(s-marks[a-1])/(marks[a]-marks[a-1]||1);return [line[a-1][0]+(line[a][0]-line[a-1][0])*f,line[a-1][1]+(line[a][1]-line[a-1][1])*f]}

// ---- Ferries.
function build(s){
  const g=group(outside),{skin,lit}=hull(s.size,s.look),add=(geo,m)=>{const q=new T.Mesh(geo,m);q.userData.tileGeometry=false;g.add(q);return q}
  g.name='praam '+s.name
  const body=add(skin,paint);body.castShadow=body.receiveShadow=true
  names(g,s,company,s.look)
  // The two ramps, hinged at the deck's ends: the mainland end at +z, the island end at -z.
  const ramps=[0,1].map(end=>{const r=group(g,0,s.deck,(end?-1:1)*s.length/2,end?Math.PI:0);r.rotation.order='YXZ';r.add(plate(s.size));return r})
  return {g,panes:add(lit,glow),ramps}
}
// The tip of an end's ramp on the quay, and how high the ground is there.
function tip(s,end){const {x,z}=toWorld(s,(end?1:-1)*(s.length/2+rampLength),0);return {x,z,y:floor(x,z)+.05}}
function draw(s,lit){
  if(!ready('ships'))return // B1827: its shapes are on the way
  let o=drawn.get(s.id)
  if(!o){
    if(!warm('praam'+s.size+s.look,()=>shaping(s.size,s.look)))return // B1982
    o=build(s);drawn.set(s.id,o)
  }
  o.g.position.set(s.x,sea,s.z);o.g.rotation.y=s.a;o.panes.visible=lit;o.seen=G.elapsed
  const deck=sea+s.deck
  for(const end of [0,1]){
    const r=s.ramps[end],t=r>0?tip(s,end):null,downAt=t?Math.atan2(deck-t.y,rampLength):0
    // Up it stands nearly upright as the end's gate; down it lies on the quay.
    o.ramps[end].rotation.x=-1.35+(downAt+1.35)*r
  }
}
// Solid parts, as high as they stand: the deck one walks and parks on, bulwarks, the house, the bridge's column,
// a gate at each end whose ramp is not down, and the ramp itself, which rises from the quay to the deck.
function solids(s){
  const o=layout(s.size),L=s.length,B=s.beam,deck=sea+s.deck,a=s.a+Math.PI/2,out=[]
  const box=(u0,u1,v0,v1,h)=>{const c=toWorld(s,(u0+u1)/2,(v0+v1)/2);return {...solid(c.x,c.z,u1-u0,v1-v0,h,a),ferry:s.id}}
  const seg=(p0,p1,h)=>{const P=toWorld(s,...p0),Q=toWorld(s,...p1);return {...solid((P.x+Q.x)/2,(P.z+Q.z)/2,.5,Math.hypot(Q.x-P.x,Q.z-P.z),h,Math.atan2(Q.x-P.x,Q.z-P.z)),ferry:s.id}}
  // Low, so that no car runs into it, but one stands and drives on its top.
  const floorBox=box(-L/2,L/2,-B/2,B/2,sea-.5);floorBox.roofAt=()=>deck;out.push(floorBox)
  for(const side of [-1,1]){
    out.push(box(-L/2+o.taper,L/2-o.taper,side>0?B/2-.5:-B/2,side>0?B/2:-B/2+.5,deck+1.1))
    for(const end of [-1,1])out.push(seg([end*(L/2-o.taper),side*(B/2-.25)],[end*(L/2-.3),side*(o.open/2+.25)],deck+1.1))
  }
  out.push(box(o.house.u0,o.house.u1,o.house.v0,o.house.v1,deck+o.house.h))
  out.push(box(-.6,.6,o.column.v-.6,o.column.v+.6,deck+o.bridge.base))
  for(const end of [0,1]){
    const u=(end?1:-1)*(L/2-.3)
    if(s.ramps[end]<1){out.push(box(u-.3,u+.3,-o.open/2-.3,o.open/2+.3,deck+2));continue}
    const t=tip(s,end),k=end?1:-1,e=toWorld(s,k*L/2,0),dx=(t.x-e.x)/rampLength,dz=(t.z-e.z)/rampLength
    const r=box(k>0?L/2-.5:-L/2-rampLength,k>0?L/2+rampLength:-L/2+.5,-o.open/2,o.open/2,Math.min(t.y,deck))
    r.roofAt=(x,z)=>{const f=Math.max(0,Math.min(1,((x-e.x)*dx+(z-e.z)*dz)/rampLength));return deck+(t.y-deck)*f}
    out.push(r)
  }
  return out
}
// Whoever stands or drives on a deck goes with it, and turns with it.
function carry(s,old){
  if(!old||old.x===s.x&&old.z===s.z&&old.a===s.a||p.seat||p.heli||p.boat||G.passenger||down())return false
  if(p.y<sea+s.deck-1.2||!onDeck(old,p.x,p.z,0))return false
  if(Math.hypot(s.x-old.x,s.z-old.z)>40)return false
  const {u,v}=toLocal(old,p.x,p.z),q=toWorld(s,u,v)
  p.x=q.x;p.z=q.z;p.a+=s.a-old.a
  G.tug?.ferried(old,s) // B2113: with the trailer
  return true
}
function blow(s){
  const key=tripKey(s);if(s.doing!=='kai'||s.leaves>6||horn===key)return
  const d=distance(s);if(d>420)return
  horn=key;sound.foghorn(d)
}
const clear=()=>{for(const o of drawn.values())dispose(o.g);drawn.clear()}

// ---- The berths: the board with the next departures and the company's sign beside the ramp.
function board(b,t){
  const q=lines[b.line],c=document.createElement('canvas');c.width=640;c.height=400
  const x=c.getContext('2d'),dep=departures(q,b.end,t,4),island=harbours[q.ends[1-b.end]].island||harbours[q.ends[b.end]].island
  x.fillStyle='#14284a';x.fillRect(0,0,640,400);x.fillStyle='#f2c230';x.fillRect(0,0,640,70)
  x.fillStyle='#14284a';x.font='900 44px DM, Arial';x.textBaseline='middle';x.fillText('⛴ '+company.toUpperCase(),24,37)
  x.fillStyle='#ffffff';x.font='700 30px DM, Arial';x.fillText(b.name+' → '+harbours[q.ends[1-b.end]].name+(island?' ('+island+')':''),24,105)
  x.fillStyle='#f2c230';x.font='800 34px DM, Arial';x.fillText(nextText(q,b.end,t),24,152,592)
  x.font='600 28px DM, Arial';x.fillStyle='#d7e3f4'
  dep.forEach((d,i)=>x.fillText(clock(d.time)+'   '+d.name,24,203+i*40))
  x.fillStyle='#f2c230';x.font='700 26px DM, Arial';x.fillText('Pilet: jalgsi €'+fares.foot+' · sõidukiga €'+fares.car,24,372)
  return c
}
function berth(b){
  const t=net.now()/1000,g=group(outside,0,0,0),q=lines[b.line],side=q.beam/2+3,back=rampLength+5
  g.name='praamisadam '+b.name
  // Just behind the ramp: the board on the right as one comes to the ferry, facing the cars that come, and the
  // company's sign on the left.
  const r=[Math.cos(b.a),-Math.sin(b.a)],at=k=>[b.x-b.d[0]*back+r[0]*k,b.z-b.d[1]*back+r[1]*k],[x,z]=at(side),face=b.a+Math.PI,y=floor(x,z)
  const [sx,sz]=at(-side),sy=floor(sx,sz)
  const post=new T.MeshStandardMaterial({color:0x3a4048})
  for(const k of [-1.6,1.6]){const m=new T.Mesh(new T.BoxGeometry(.18,1.45,.18),post);m.position.set(x+Math.cos(face)*k,y+.72,z-Math.sin(face)*k);m.userData.own=true;g.add(m)}
  const canvas=board(b,t),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const face2=new T.Mesh(new T.PlaneGeometry(4,2.5),new T.MeshBasicMaterial({map}));face2.position.set(x,y+2.6,z);face2.rotation.y=face;face2.userData.own=true;g.add(face2)
  const rear=new T.Mesh(face2.geometry,face2.material);rear.position.set(x+Math.sin(face)*-.04,y+2.6,z+Math.cos(face)*-.04);rear.rotation.y=face+Math.PI;g.add(rear)
  // The company's tall sign across the way in, so it is seen from far.
  const pole=new T.Mesh(new T.CylinderGeometry(.2,.2,8,8),post);pole.position.set(sx,sy+4,sz);pole.userData.own=true;g.add(pole)
  const c=document.createElement('canvas');c.width=512;c.height=160;const k=c.getContext('2d')
  k.fillStyle='#f2c230';k.fillRect(0,0,512,160);k.fillStyle='#14284a';k.font='900 62px DM, Arial';k.textAlign='center';k.textBaseline='middle'
  k.fillText(company.split(' ')[0].toUpperCase(),256,58);k.font='700 40px DM, Arial';k.fillText(b.name+' ⛴ '+harbours[q.ends[1-b.end]].name,256,122,490)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const s=new T.Mesh(new T.PlaneGeometry(4.8,1.5),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));s.position.set(sx,sy+7.2,sz);s.rotation.y=face;s.userData.own=true;g.add(s)
  return {g,map,canvas,text:'',grid:!!town.current(...b.shore)?.grid}
}
function berthsNear(t){
  for(let i=0;i<berths.length;i++){
    const b=berths[i]
    const d=Math.hypot(camera.position.x-b.x,camera.position.z-b.z)
    let o=boards.get(i)
    if(d>clearFar+250){if(o){dispose(o.g);boards.delete(i)}continue}
    // Built again once the heights there have come.
    if(o&&!o.grid&&town.current(...b.shore)?.grid){dispose(o.g);o=null;boards.delete(i)}
    if(!o){if(!town.current(...b.shore))continue;o=berth(b);boards.set(i,o)}
    const text=nextText(lines[b.line],b.end,t)+departures(lines[b.line],b.end,t,4).map(d=>d.time).join()
    if(text!==o.text){o.text=text;const fresh=board(b,t);o.canvas.getContext('2d').drawImage(fresh,0,0);o.map.needsUpdate=true}
  }
}

// ---- Tickets and the trip.
const vehicle=s=>!!p.ride||[...mine].some(id=>net.state['ride:'+id]?.deck?.[0]===s.line&&net.state['ride:'+id]?.deck?.[1]===s.k)
function charge(s){
  const key=tripKey(s),price=fare(vehicle(s)),had=paid.get(key)||0
  if(had>=price)return
  // B2039: on board the card first; short of it what cash there is, else a stowaway.
  const by=pay(stats,price-had,'ferry'),cash=by?0:Math.min(price-had,stats.money)
  if(cash>0)stats.money-=cash
  paid.set(key,price)
  toast(by||cash>=price-had?'Pilet ostetud pardal · €'+(price-had)+receipt(by)+' · '+s.name:'Raha ei jätku · sõidad jänesena')
}
function buy(s){
  const key=tripKey(s),price=fare(vehicle(s)),had=paid.get(key)||0
  const how=pay(stats,price-had,'ferry') // B2039: by card or cash
  if(!how)return toast('Piletiks ei jätku raha · €'+price)
  paid.set(key,price)
  toast('Pilet · '+s.name+' → '+harbours[lines[s.line].ends[1-s.at]].name+' · €'+price+receipt(how)+' · väljub '+clock(s.departs))
}
// Out here the quay stands some 12 m under the office's street. Until the ground's heights have come, the ground is
// read as level there; so the player is put down on it again once they are in, instead of falling those metres.
let settle=null
function land(x,z,a){
  w.warp(x,z,a);p.speed=0
  town.update(p.x,p.z,viewNow()/1000)
  p.y=floor(p.x,p.z)+.13;G.grounded=true;G.vy=0;G.wall=null;G.push=null
  settle={x,z,until:G.elapsed+40}
}
function settled(){
  if(!settle)return
  if(G.elapsed>settle.until||Math.hypot(p.x-settle.x,p.z-settle.z)>30){settle=null;return}
  if(!town.current(p.x,p.z)?.grid)return
  p.y=floor(p.x,p.z)+.13;G.vy=0;G.grounded=true;settle=null
}
// K: to the other side at once, with one's own vehicles that ride on this ferry.
function skip(){
  const s=aboard;if(!s||s.doing!=='merel')return false
  charge(s)
  const q=lines[s.line],end=s.to,arrive=net.now()/1000+s.arrives,spot=landing(q,end,0)
  land(spot.x,spot.z,spot.a)
  let slot=1
  for(const id of mine){
    const v=net.state['ride:'+id];if(!v?.deck||v.deck[0]!==s.line||v.deck[1]!==s.k)continue
    const o=landing(q,end,slot++),{deck,...rest}=v
    net.change({['ride:'+id]:{...rest,x:o.x,z:o.z,a:o.a}},null,()=>{})
  }
  net.update()
  toast('⏩ '+s.name+' · '+harbours[q.ends[end]].name+' · kohal '+clock(arrive))
  return true
}
offer('KeyK',()=>G.sailing&&'Kiirkeri teisele kaldale')
onKey(44.7,e=>{if(e.code==='KeyK'&&G.sailing&&!e.repeat)return skip()})
onPrompt(78.5,()=>{
  const s=near;if(!s||p.seat||down())return false
  // Who has just come across on it gets off first: no ticket asked until it leaves again (then it is charged).
  if(came.id===s.id&&net.now()/1000<came.until)return false
  const key=tripKey(s),car=vehicle(s),price=fare(car)
  if((paid.get(key)||0)>=price)return false
  return ask('E','Osta praamipilet → '+harbours[lines[s.line].ends[1-s.at]].name+' · €'+price+(car?' sõidukiga':' jalgsi'),()=>buy(s))
})

onFrame(206,()=>{
  aboard=near=null;G.sailing=false
  if(w.game||!town||p.room!=='city'){if(drawn.size)clear();for(const o of seas.values())dispose(o.m);seas.clear();for(const o of boards.values())dispose(o.g);boards.clear();return}
  tideline();settled()
  const t=net.now()/1000,lit=daylightAt(G.minutes)<.6,cx=camera.position.x,cz=camera.position.z
  list=[]
  for(const q of lines){
    const far=Math.min(off(boxes[q.i],cx,cz),off(boxes[q.i],p.x,p.z))
    if(far<1500&&fromRoute(q,cx,cz)<1500){const o=seas.get(q.id);if(!o||o.sea!==sea){if(o)dispose(o.m);seas.set(q.id,water(q))}}
    else if(far>3000&&seas.has(q.id)){dispose(seas.get(q.id).m);seas.delete(q.id)}
    if(far>q.length+clearFar*3){for(const k of q.ships.keys())last.delete(q.id+k);continue}
    for(let k=0;k<q.ships.length;k++){
      const s=ferry(q,k,t),old=last.get(s.id);last.set(s.id,s);list.push(s)
      if(carry(s,old))aboard=s
      else if(!aboard&&p.y>sea+s.deck-1.2&&onDeck(s,p.x,p.z,0))aboard=s
      blow(s)
      const d=Math.hypot(cx-s.x,cz-s.z)-s.length/2
      if(d<(G.bino?clearFar*binoculars.fog:clearFar+10))draw(s,lit)
      if(distance(s)<s.length/2+60)G.walls.push(...solids(s))
    }
  }
  for(const [id,o] of drawn)if(o.seen!==G.elapsed){dispose(o.g);drawn.delete(id)}
  berthsNear(t)
  // A vehicle parked on a deck stands on it (rides.js places it on the ferry; the ground under it is the sea floor).
  for(const [id,o] of G.parked){const v=net.state['ride:'+id];if(v?.deck){const q=lines[v.deck[0]];o.position.set(v.x,sea+q.deck+.09,v.z);o.rotation.set(0,v.a,0,'YXZ')}}
  if(p.ride)lastRide=G.rideId
  else if(lastRide){if(net.state['ride:'+lastRide]?.deck)mine.add(lastRide);lastRide=''}
  if(aboard){
    if(aboard.doing==='kai'&&boarding(aboard,aboard.at))near=aboard
    else if(aboard.doing==='merel'){charge(aboard);G.sailing=true;const q=lines[aboard.line];came={id:aboard.id,until:aboard.departs+q.sail+q.dock-1}}
  }else{
    // On the ramp of a ferry that takes people on.
    for(const s of list)if(s.doing==='kai'&&boarding(s,s.at)){const t2=tip(s,s.at),e=toWorld(s,(s.at?1:-1)*s.length/2,0);if(Math.hypot(p.x-(t2.x+e.x)/2,p.z-(t2.z+e.z)/2)<rampLength/2+2)near=s}
  }
  for(const id of mine)if(!net.state['ride:'+id]?.deck)mine.delete(id)
})
// What the ferry does, under the HUD's line.
onFrame(306.5,()=>{
  if(w.game)return
  const s=aboard
  let line=''
  if(s?.doing==='merel')line='⛴ '+s.name+' → '+harbours[lines[s.line].ends[s.to]].name+' · kohal '+clock(net.now()/1000+s.arrives)+' · K kiirkeri'
  else if(s?.doing==='kai')line='⛴ '+s.name+' → '+harbours[lines[s.line].ends[1-s.at]].name+' · väljub '+clock(s.departs)
  else for(const b of berths)if(Math.hypot(p.x-b.shore[0],p.z-b.shore[1])<35){line='⛴ '+nextText(lines[b.line],b.end,net.now()/1000)+' · jalgsi €'+fares.foot+', sõidukiga €'+fares.car;break}
  if(!line)return seldom
  G.objective=G.objective?line+' · '+G.objective:line
})
const marks=berths.map(b=>({x:b.x,z:b.z,color:0x1d3a6e,icon:'⛴',label:company+' · '+b.name+' → '+harbours[lines[b.line].ends[1-b.end]].name}))
onUi(465,()=>{for(const m of marks)if(!mapMarks.includes(m))mapMarks.push(m)})
testApi({ferries:{get list(){return list},get drawn(){return [...drawn.keys()]},get aboard(){return aboard},get near(){return near},get sea(){return sea},
  get seas(){return [...seas.keys()]},get boards(){return [...boards.keys()]},paid,mine,skip,land,solids,berths,lines}})
