// B1512: the island ferries of Praamipraam AS (rules in ferry-rules.js, models in ferry-art.js). Built only near the
// camera: the ferries within the fog and the sea along each line within 1.5 km of it. B2320: the harbours are ferry-harbour.js.
// One buys a ticket at a booth or a machine, waits in one's lane, walks or drives on over the ramp when the lanes are let on (who gets on
// without a ticket is charged once it sails), stands or parks anywhere on the deck while it crosses, and K (⏩) skips to the other side.
import {offer} from './pad-extras.js'
import {T,group,dispose} from './art.js'
import {pay,paid as receipt} from './pay-rules.js'
import {hull,shaping,plate,hood,letters,visorAt} from './ferry-art.js'
import {ready} from './vessel-model.js'
import {warm} from './bit-by-bit.js'
import {lines,berths,ferry,layout,toLocal,toWorld,onDeck,boarding,fare,company,harbours,clock,landing,tripKey,ramp as rampLength} from './ferry-rules.js'
import {yards,ofYard,laneOf,laneFor,validFor,nextStep,startsAt,quayFrame,onGround,when} from './ferry-harbour-rules.js'
import {harbourHere,passes} from './ferry-harbour.js'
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
import {progress as saved} from './progress.js'
import {viewNow} from './view-clock.js'

const glow=new T.MeshBasicMaterial({color:0xffdf9e}),drawn=new Map(),seas=new Map(),last=new Map()
// B1638: for transit-folk.js, the sea level here and the ferries worked out this frame.
export const seaLevel=()=>sea,ships=()=>list
let sea=0,list=[],aboard=null,near=null,lastRide='',horn=''
// Tickets paid, by trip (the ferry and the moment it leaves): what was paid. Vehicles this player parked on a deck.
const paid=new Map(),mine=new Set()
let ticket=null,read='' // the ticket for the next departure (ferry-harbour-rules.js), kept over a reload
let came={id:'',until:0} // the ferry one crossed on, until it leaves again
// A tile may stand before its heights have come: once the sea has been found where the heights put it, it stays there.
function tideline(){const t=town.current(p.x,p.z);if(t?.grid)sea=-datum;else if(t?.built&&sea!==-datum)sea=0}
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
  g.add(letters(s,company))
  // The two ramps, hinged at the deck's ends: the mainland end at +z, the island end at -z. Over each the hood that closes it at sea.
  const v=visorAt(s.size),plates=cache('plate'+s.size,()=>plate(s.size)),cover=cache('hood'+s.size+s.look,()=>hood(s.size,s.look))
  const hung=(end,y,back,geo)=>{const r=group(g,0,y,(end?-1:1)*(s.length/2-back),end?Math.PI:0);r.rotation.order='YXZ';const m=new T.Mesh(geo,paint);m.userData.tileGeometry=false;m.castShadow=true;r.add(m);return r}
  const ramps=[0,1].map(end=>hung(end,s.deck,0,plates)),hoods=[0,1].map(end=>hung(end,s.deck+v.up,v.back,cover))
  return {g,panes:add(lit,glow),ramps,hoods}
}
const kept=new Map(),cache=(key,make)=>{if(!kept.has(key))kept.set(key,make());return kept.get(key)}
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
    o.hoods[end].rotation.x=-1.62*s.hoods[end]
  }
}
// Solid parts, as high as they stand: the deck one walks and parks on, the bulwarks, the casings that hold the house up,
// a gate at each end whose ramp is not down, and the ramp itself, which rises from the quay to the deck.
function solids(s){
  const o=layout(s.size),L=s.length,B=s.beam,deck=sea+s.deck,a=s.a+Math.PI/2,out=[]
  const box=(u0,u1,v0,v1,h)=>{const c=toWorld(s,(u0+u1)/2,(v0+v1)/2);return {...solid(c.x,c.z,u1-u0,v1-v0,h,a),ferry:s.id}}
  const seg=(p0,p1,h)=>{const P=toWorld(s,...p0),Q=toWorld(s,...p1);return {...solid((P.x+Q.x)/2,(P.z+Q.z)/2,.4,Math.hypot(Q.x-P.x,Q.z-P.z),h,Math.atan2(Q.x-P.x,Q.z-P.z)),ferry:s.id}}
  // Low, so that no car runs into it, but one stands and drives on its top.
  const floorBox=box(-L/2,L/2,-B/2,B/2,sea-.5);floorBox.roofAt=()=>deck;out.push(floorBox)
  for(const side of [-1,1]){
    const across=(v0,v1)=>side>0?[v0,v1]:[-v1,-v0]
    out.push(box(-L/2+o.taper,L/2-o.taper,...across(B/2-.4,B/2),deck+o.wall),box(-o.casing.u,o.casing.u,...across(o.casing.v0,o.casing.v1),deck+o.casing.h))
    for(const end of [-1,1])out.push(seg([end*(L/2-o.taper),side*(B/2-.2)],[end*(L/2-.2),side*(o.open/2+.3)],deck+(o.wall+o.bow)/2))
  }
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
  if(s.departs-old.departs>1&&old.doing==='merel'&&s.doing==='merel')return false // B2320: another crossing: the page slept through a whole one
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

// ---- Tickets and the trip.
const vehicle=s=>!!p.ride||!!s&&[...mine].some(id=>net.state['ride:'+id]?.deck?.[0]===s.line&&net.state['ride:'+id]?.deck?.[1]===s.k)
// The ticket kept from before, read once for each name.
function held(){
  if(read!==p.name){read=p.name;ticket=null;try{const k=saved.get('ferryTicket',p.name);if(k&&lines[k.line]&&k.paid>0)ticket=k}catch{}}
  return ticket
}
function hold(k){ticket=k;try{saved.set('ferryTicket',p.name,k)}catch{}}
// What the player holds that will do at the harbour of y, on foot or with what he drives now.
export const ticketAt=y=>validFor(held(),y,fare(vehicle()))?ticket:null
passes(ticketAt)
function charge(s){
  const key=tripKey(s),price=fare(vehicle(s))
  // The ticket from the booth is used up by the first sailing one is aboard of.
  const k=held(),end=s.doing==='kai'?s.at:s.from
  if(k&&k.line===s.line&&k.end===end&&!paid.has(key)){paid.set(key,k.paid);hold(null)}
  const had=paid.get(key)||0
  if(had>=price)return
  // B2039: on board the card first; short of it what cash there is, else a stowaway.
  const by=pay(stats,price-had,'ferry'),cash=by?0:Math.min(price-had,stats.money)
  if(cash>0)stats.money-=cash
  paid.set(key,price)
  toast(by||cash>=price-had?'Pilet ostetud pardal · €'+(price-had)+receipt(by)+' · '+s.name:'Raha ei jätku · sõidad jänesena')
}
// At a booth's window, from the driver's seat or on foot, or at a machine on foot.
function atTill(y){
  const {s,w:across}=ofYard(y,p.x,p.z)
  if(Math.abs(s-y.booth)<3.6&&y.islands.some(i=>Math.abs(across-i)<(p.ride?3.7:2.4)))return 'kassast'
  return !p.ride&&y.machines.some(m=>Math.hypot(p.x-m.x,p.z-m.z)<2)?'automaadist':''
}
const seatOf=()=>[...p.name||''].reduce((n,c)=>n+c.charCodeAt(0),0)
function buy(y,g){
  const car=vehicle(),price=fare(car),k=held(),had=k&&k.line===y.berth.line&&k.end===y.berth.end?k.paid:0
  const how=pay(stats,price-had,'ferry') // B2039: by card or cash
  if(!how)return toast('Piletiks ei jätku raha · €'+(price-had))
  const lane=laneFor(y,car,seatOf());hold({line:y.berth.line,end:y.berth.end,paid:price,lane})
  const t=net.now()/1000,to=harbours[lines[y.berth.line].ends[1-y.berth.end]].name
  toast('Pilet '+to+' · €'+(price-had)+receipt(how)+(car?' · sõida rajale '+lane:' · mine kai poole')+(car?' · pealesõit ':' · pealeminek ')+when(startsAt(y,g,t,car),t))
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
  if(p.seat||down()||w.game)return false
  const here=harbourHere(),till=here&&!ticketAt(here.y)&&atTill(here.y)
  if(till){
    const {y}=here,car=vehicle(),k=held(),had=k&&k.line===y.berth.line&&k.end===y.berth.end?k.paid:0
    return ask('E','Osta pilet '+till+' → '+harbours[lines[y.berth.line].ends[1-y.berth.end]].name+' · €'+(fare(car)-had)+(car?' sõidukiga':' jalgsi'),()=>buy(y,here.state),'Osta pilet')
  }
  // Who stands on the deck without one may still pay there; who has just come across gets off first.
  const s=near;if(!s||s!==aboard||came.id===s.id&&net.now()/1000<came.until)return false
  const price=fare(vehicle(s)),k=held();if((paid.get(tripKey(s))||0)>=price||k&&k.line===s.line&&k.end===s.at&&k.paid>=price)return false
  return ask('E','Osta praamipilet pardal · €'+price+(vehicle(s)?' sõidukiga':' jalgsi'),()=>charge(s),'Osta pilet')
})

onFrame(206,()=>{
  aboard=near=null;G.sailing=G.onFerry=false
  if(w.game||!town||p.room!=='city'){if(drawn.size)clear();for(const o of seas.values())dispose(o.m);seas.clear();return}
  tideline();settled()
  const t=net.now()/1000,lit=daylightAt(G.minutes)<.6,cx=camera.position.x,cz=camera.position.z
  list=[]
  for(const q of lines){
    const far=Math.min(off(boxes[q.i],cx,cz),off(boxes[q.i],p.x,p.z))
    if(far<1500&&fromRoute(q,cx,cz)<1500){const o=seas.get(q.id);if(!o||o.sea!==sea){if(o)dispose(o.m);seas.set(q.id,water(q))}}
    else if(far>3000&&seas.has(q.id)){dispose(seas.get(q.id).m);seas.delete(q.id)}
    if(far>q.length+clearFar*3){for(const k of q.ships.keys())last.delete(q.id+k);continue}
    for(let k=0;k<q.ships.length;k++){
      const s=ferry(q,k,t),old=last.get(s.id);s.seen=t;last.set(s.id,s);list.push(s)
      if(carry(s,old))aboard=s
      else if(!aboard&&p.y>sea+s.deck-1.2&&onDeck(s,p.x,p.z,0))aboard=s
      // The sea is almost as high as a small ferry's deck in places: nobody on it swims (movement.js).
      if(p.y>sea+s.deck-1.2&&onDeck(s,p.x,p.z,-1.5))G.onFerry=true
      blow(s)
      const d=Math.hypot(cx-s.x,cz-s.z)-s.length/2
      if(d<(G.bino?clearFar*binoculars.fog:clearFar+10))draw(s,lit)
      if(distance(s)<s.length/2+60)G.walls.push(...solids(s))
    }
  }
  for(const [id,o] of drawn)if(o.seen!==G.elapsed){dispose(o.g);drawn.delete(id)}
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
// What the ferry does, under the HUD's line; in a harbour the next step there (B2320).
onFrame(306.5,()=>{
  if(w.game)return
  const s=aboard,t=net.now()/1000
  let line=''
  if(s?.doing==='merel')line='⛴ '+s.name+' → '+harbours[lines[s.line].ends[s.to]].name+' · kohal '+when(t+s.arrives,t)+' · K kiirkeri'
  else if(s?.doing==='kai')line='⛴ '+s.name+(came.id===s.id&&t<came.until?' · kohal, mine maale':' → '+harbours[lines[s.line].ends[1-s.at]].name+' · väljub '+when(s.departs,t))
  else{
    const here=harbourHere(),y=here?.y,has=y&&ticketAt(y)
    if(y&&!(came.id&&t<came.until&&!has)&&(has||onGround(y,p.x,p.z,14)||Math.hypot(p.x-y.house.x,p.z-y.house.z)<16))
      line='⛴ '+nextStep({y,g:here.state,t,has:!!has,vehicle:vehicle(),lane:has?.lane||y.free[0],inLane:laneOf(y,p.x,p.z)===has?.lane||quayFrame(y,p.x,p.z).u<30&&here.state.on})+' · '+harbours[y.q.ends[1-y.berth.end]].name // the step first: the HUD keeps that and the numbers (hud-rules.js chip)
  }
  if(!line)return seldom
  G.objective=G.objective?line+' · '+G.objective:line
})
const marks=berths.map(b=>({x:b.x,z:b.z,color:0x1d3a6e,icon:'⛴',label:company+' · '+b.name+' → '+harbours[lines[b.line].ends[1-b.end]].name}))
onUi(465,()=>{for(const m of marks)if(!mapMarks.includes(m))mapMarks.push(m)})
testApi({ferries:{get list(){return list},get drawn(){return [...drawn.keys()]},get aboard(){return aboard},get near(){return near},get sea(){return sea},
  get seas(){return [...seas.keys()]},get ticket(){return held()},hold,yards,paid,mine,skip,land,solids,berths,lines}})
