// B889: boats, Aegna and binoculars. At the Linnahall quay (or any landing) E picks a
// Kalapaat or a Jaht; W/S throttle, A/D rudder, the hull never runs onto land and E
// at a pier or beach steps off. The sea beyond the coast data is drawn here with a
// hole for Aegna, where a made-up island prison stands (Aegna has no real prison).
// Binoculars: B on a boat, 8 anywhere, or E at a quay telescope. Others see the
// boat around the sailor through the snapshot field p.boat.
import {T,group,box,orb,cyl,spire,sign,tree,batch,dispose,ink,white,yellow,form,bake} from './art.js'
import {post,setExtras} from './props-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {seaMaterial,tide} from './sea.js'
import {level} from './aim.js'
import {boats,craft,stepBoat,landings,landingNear,openSea,onIsland,island,aegna,openArea,binoculars,zoomFov,ride,quay,quayFloors,underPier,mooredBeside,aegnaPier,aegnaFloors,standAt} from './boat-rules.js'
import {datum} from './streets.js'
import {G,onFrame,onKey,onPrompt,onSetup,onUi,ask,testApi,p,w,net,town,outside,scene,camera,canvas,ui,pad,distance,floor} from './game.js'

const {keys,actors}=G
let b=null,bumped=0,isle=null,marina=null,overlay=null
const wood=0xb88a5c,concrete=0xb9b4a8,steel=0x3d434b
const water=(x,z)=>town.water(x,z)&&!town.hulls?.(x,z)&&!underPier(x,z,.2) // B1394: ships and jetties stop a boat

// ---- Boat models: deck at y=0, hull below, nose at local -Z like the vehicles.
function sail(g,pts,color){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.8}))
  m.userData.own=true;g.add(m);return m
}
function hull(g,len,beam,color,stripe,deck){
  form(g,color,[[-.84,beam*.66,len*.75],[-.26,beam*.96,len*.91],[.063,beam,len]],-8)
  form(g,stripe,[[-.126,beam*.992,len*.96],[.074,beam*1.01,len*1.008]],-8)
  form(g,deck,[[.073,beam*.96,len*.96],[.108,beam*.94,len*.95]],-8)
  for(const s of [-1,1]){
    for(const z of [-.35,-.12,.12,.35])box(g,steel,s*beam*.45,.314,z*len,.043,.436,.043)
    box(g,white,s*beam*.45,.534,0,.057,.063,len*.71)
    for(const z of [-.28,.28]){
      box(g,steel,s*beam*.507,.044,len*z,.037,.535,.037)
      box(g,steel,s*beam*.48,.298,len*z,.17,.037,.037)
      cyl(g,white,s*beam*.507,-.121,len*z,.156,.39,.156)
      cyl(g,stripe,s*beam*.507,-.041,len*z,.16,.061,.16)
    }
  }
}
export function boatModel(root,type){
  const o=group(root);o.type=type
  if(type==='kala'){
    o.name='Kalapaat'
    hull(o,7,2.6,0xc0452f,white,wood)
    box(o,white,0,1,1.1,1.9,1.8,2)
    box(o,ink,0,1.35,.08,1.7,.55,.06)
    box(o,0x2b3a4a,0,1.98,1.1,2.1,.16,2.2)
    cyl(o,ink,0,2.4,-1.6,.12,4.6,.12)
    box(o,ink,0,3.3,-.6,.08,.08,2.2).rotation.x=-.5
    box(o,0x3f6e8c,.5,.3,-2.2,1,.5,.8)
    for(const s of [-1,1]){
      for(const z of [.576,1.541])box(o,0x284363,s*.958,1.344,z,.041,.581,.811)
      box(o,white,s*.332,1.35,.032,.066,.585,.062)
      box(o,s<0?0xf64b34:0x28ca9c,s*.838,2.106,.215,.176,.136,.181)
      box(o,0x7794ad,.5+s*.367,.35,-2.208,.073,.532,.821)
      cyl(o,ink,s*.53,.693,2.134,.594,.095,.594).rotation.x=1.57
      cyl(o,0xff6536,s*.53,.693,2.162,.527,.097,.527).rotation.x=1.57
      cyl(o,white,s*.53,.693,2.181,.289,.106,.289).rotation.x=1.57
    }
    box(o,ink,0,2.24,1.05,.104,.529,.105)
    box(o,white,0,2.534,1.05,1.074,.167,.217)
    box(o,yellow,0,4.632,-1.6,.176,.18,.176)
    bake(o,'fishing-boat')
    sign(o,'KALA',0,1.35,2.11,1.2,.4,'#c0452f','#fff9e9')
  }else{
    o.name='Jaht'
    hull(o,9,2.4,white,0x2a5fa8,0xc89b62)
    box(o,0x2a5fa8,0,.45,1.6,1.6,.7,2.6)
    cyl(o,0xdedede,0,5.6,-1,.14,11.2,.14)
    box(o,0x9aa0a8,0,1.5,.9,.1,.1,3.8)
    form(o,white,[[.794,1.71,2.711,1.58],[1.083,1.39,2.1,1.67]],-8)
    for(const s of [-1,1]){
      for(const z of [.82,1.55,2.28])box(o,0x93d9ef,s*.806,.562,z,.035,.221,.524)
      box(o,0xad7241,s*.602,.214,-2.33,.435,.249,1.257)
      box(o,white,s*.602,.367,-2.33,.454,.077,1.271)
    }
    box(o,0x2a5fa8,0,10.818,-.636,.055,.333,.732)
    box(o,yellow,0,10.492,-.636,.055,.166,.732)
    bake(o,'sailing-boat')
    sail(o,[[0,1.6,-.9],[0,11,-.9],[0,1.6,2.8]],0xfffaf0)
    sail(o,[[0,1.3,-4.3],[0,10,-1.1],[0,1.3,-1.3]],0xf2efe6)
    sign(o,'TUULEKE',0,.011,4.556,1.6,.4,'#ffffff','#2a5fa8')
  }
  return o
}

// ---- The sea beyond the coast data, Aegna and its made-up prison.
const shape=(pts,holes=[])=>{
  const s=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,z)))
  for(const h of holes)s.holes.push(new T.Path(h.map(([x,z])=>new T.Vector2(x,z))))
  return s
}
// A flat mesh in world coordinates at height y (ShapeGeometry is XY, the world is XZ).
function flat(g,s,y,material,name){
  const geo=new T.ShapeGeometry(s),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i),y,pos.getY(i))
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const m=new T.Mesh(geo,material);m.name=name;m.userData.tileGeometry=true;m.receiveShadow=true;g.add(m);return m
}
const inset=(pts,f)=>pts.map(([x,z])=>[aegna.x+(x-aegna.x)*f,aegna.z+(z-aegna.z)*f])
let seed=889
const rand=()=>(seed=(seed*16807)%2147483647)/2147483647
// Prison yard centre on the south shore, gate facing the sea and the pier.
export const prison={x:aegna.x+40,z:aegna.z+760,w:100,d:80}
const solids=[]
function wall(g,u,v,w,d,h,c=concrete){
  box(g,c,u,h/2,v,w,h,d)
  solids.push({x:prison.x+u,z:prison.z+v,w,d,h,a:0,c:1,s:0})
}
function buildPrison(root){
  const g=group(root,prison.x,0,prison.z);g.name='Aegna saarevangla'
  const {w:W,d:D}=prison,h=6
  wall(g,0,-D/2,W,1,h);wall(g,-W/2,0,1,D,h);wall(g,W/2,0,1,D,h)
  wall(g,-(W/2+5)/2-2.5,D/2,W/2-5,1,h);wall(g,(W/2+5)/2+2.5,D/2,W/2-5,1,h)
  // Razor wire on the walls.
  for(const [u,v,len,rot] of [[0,-D/2,W,0],[0,D/2,W,0],[-W/2,0,D,Math.PI/2],[W/2,0,D,Math.PI/2]])
    cyl(g,0x6b7078,u,h+.35,v,.5,len,.5).rotation.set(0,rot,Math.PI/2)
  for(const d of [-1,1]){
    box(g,steel,d*6.859,3,D/2,1.483,6,1.019)
    box(g,0xf1ba34,d*5.6,4.763,D/2+.817,1.072,.458,.058)
    box(g,ink,d*5.6,5.691,D/2+.983,1.041,.553,.546)
    box(g,0xffefb5,d*5.6,5.712,D/2+1.273,.788,.306,.05)
    box(g,steel,d*2.48,1.2,D/2,4.969,.201,.226)
    box(g,steel,d*2.517,2.596,D/2,.132,6.99,.148).rotation.z=d*.764
    for(let i=0;i<6;i++)box(g,0x595c63,d*(9+i*7.2),3,D/2+.501,.448,6.162,.45)
  }
  // The gate: bars to look through into the yard, never a way in.
  for(const s of [-1,1])box(g,0x5c6068,s*5.6,4,D/2,1.2,8,1.6)
  for(let i=-4;i<=4;i++)box(g,steel,i*1.1,2.6,D/2,.14,5.2,.14)
  box(g,steel,0,5.2,D/2,10,.3,.3)
  solids.push({x:prison.x,z:prison.z+D/2,w:10,d:1,h:5.2,a:0,c:1,s:0})
  sign(g,'AEGNA SAAREVANGLA',0,7.4,D/2+.85,13,1.6,'#2b2f36','#f2c94c')
  sign(g,'Väljamõeldud vangla · mängu jaoks',0,2.2,D/2+.57,4.6,.7,'#f2c94c','#2b2f36').position.x=-12
  // Watchtowers at the corners with turning searchlights.
  g.lights=[]
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const x=u*W/2,z=v*D/2,t=group(g,x,0,z)
    box(t,0x7e8087,0,5,0,2.6,10,2.6)
    box(t,0x2b2f36,0,11,0,4.4,2.4,4.4)
    box(t,0x9fdcff,0,11.2,0,4.5,.9,4.5)
    spire(t,0x8f3b2e,0,13.1,0,6,1.6,6)
    box(t,ink,0,9.743,0,4.82,.291,4.82)
    for(const d of [-1,1])for(const s of [-1,1])box(t,steel,d*2.21,11.169,s*2.21,.223,1.171,.223)
    solids.push({x:prison.x+x,z:prison.z+z,w:4.4,d:4.4,h:12.2,a:0,c:1,s:0})
  }
  // Cell block, yard and guard hut.
  box(g,0x8f939a,0,5,-22,56,10,14);solids.push({x:prison.x,z:prison.z-22,w:56,d:14,h:10,a:0,c:1,s:0})
  box(g,0x5e6066,0,10.2,-22,57,.5,15)
  for(let r=0;r<3;r++)for(let i=-12;i<=12;i++)box(g,ink,i*2.1,2+r*3,-14.95,.7,1.1,.1)
  box(g,0x707378,0,.04,12,96,.08,46)
  for(const s of [-1,1])box(g,yellow,s*14,.1,12,.2,.02,30)
  box(g,steel,30,2,10,.2,4,.2);box(g,white,30,4,10.5,1.8,1.1,.1)
  for(const u of [-20,-8,8])box(g,wood,u,.45,26,4,.12,.7)
  box(g,0x8a6a50,14,1.6,48,5,3.2,4);solids.push({x:prison.x+14,z:prison.z+48,w:5,d:4,h:3.2,a:0,c:1,s:0})
  box(g,0x9fdcff,14,2,50.05,3,1,.1)
  box(g,0x434956,14,3.251,48,5.388,.17,4.33)
  for(const x of [-20,-8,8])for(const d of [-1,1])box(g,steel,x+d*1.64,.225,26,.169,.45,.599)
  // Batch only the rigid yard. The four searchlights still turn independently.
  batch(g)
  for(const d of [-1,1])for(const s of [-1,1]){
    const lamp=group(g,d*W/2,12.6,s*D/2)
    box(lamp,ink,0,0,-2.163,.851,.659,1.147)
    orb(lamp,yellow,0,0,-2.74,.772,.541,.205)
    batch(lamp);g.lights.push(lamp)
  }
}
function telescope(g,x,z,a=0){
  const t=group(g,x,0,z,a)
  cyl(t,steel,0,.6,0,.12,1.2,.12)
  cyl(t,0x2a5fa8,0,1.35,0,.2,1,.2).rotation.x=Math.PI/2-.2
  box(t,ink,0,.02,0,.7,.05,.7)
  return t
}
// B1658: the open sea, the sand and the pier lie at the sea's level (bed(), set on the group each frame); the prison,
// the trees and the rocks stand on the island's ground where its heights have come (g.seat).
function buildIsle(){
  const g=group(outside);g.name='Aegna'
  const {west:W,east:E,north:N,south:S}=openArea
  const m=seaMaterial.clone();m.uniforms.time=tide
  Object.assign(m,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  flat(g,shape([[W,S],[E,S],[E,N],[W,N]],[island]),.14,m,'Avameri')
  const sand=new T.MeshStandardMaterial({color:0xe2d3a2,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  flat(g,shape(island,[inset(island,.965)]),.03,sand,'Aegna rand')
  // The pier in the island's south notch: the deck over the water, the ramp from the shore (seated in g.seat).
  const P=aegnaPier,px=P.x,deck=group(g,px,0,0);deck.name='Aegna kai'
  const mid=P.z0+P.ramp
  box(deck,wood,0,P.top-.07,(mid+P.z1)/2,P.w,.14,P.z1-mid)
  for(let z=mid+2;z<=P.z1-2;z+=6)for(const s of [-1,1])cyl(deck,0x5b4636,s*(P.w/2-.2),(P.top-1.6)/2,z,.25,P.top+1.6,.25)
  batch(deck)
  const way=group(g,px,0,P.z0);way.name='Aegna kai trepp'
  const plank=box(way,wood,0,0,P.ramp/2,P.w,.1,P.ramp)
  const scope=telescope(g,landings[1].scope.x,landings[1].scope.z,Math.PI)
  // Pines and birches, kept off the prison, the pier path and the beach.
  const trunks=[],trees=[],rocks=[]
  for(let i=0,n=0;i<900&&n<150;i++){
    const x=aegna.x+(rand()-.5)*1500,z=aegna.z+(rand()-.5)*2100
    if(!inShore(x,z))continue
    if(Math.abs(x-prison.x)<prison.w/2+18&&Math.abs(z-prison.z)<prison.d/2+60)continue
    if(Math.abs(x-px)<10&&z>aegna.z+700)continue
    trees.push([x,z,.9+rand()*.7]);n++
    trunks.push(post(x,z,.3,999))
  }
  setExtras('aegna',trunks) // B936
  for(let i=0;i<24;i++){
    const [x,z]=island[i%island.length],f=.97+rand()*.02
    rocks.push([aegna.x+(x-aegna.x)*f+rand()*8,aegna.z+(z-aegna.z)*f+rand()*8,2+rand()*3,1.2+rand(),2+rand()*3])
  }
  buildPrison(g)
  const jail=g.getObjectByName('Aegna saarevangla')
  for(const s of solids)s.top??=s.h
  let deco=null,stamp=null
  g.seat=base=>{
    g.position.y=base
    const shore=groundOr(px,P.z0,base)+.05-base,rise=P.top-shore
    way.position.y=shore;plank.position.y=rise/2-.05;plank.scale.z=Math.hypot(P.ramp,rise);plank.rotation.x=-Math.atan2(rise,P.ramp)
    scope.position.y=groundOr(scope.position.x,scope.position.z,base)-base
    const jailY=groundOr(prison.x,prison.z,base);jail.position.y=jailY-base
    for(const s of solids)s.h=jailY+s.top
    // The trees and rocks again when the island's ground heights change (a tile comes or goes).
    const now=[...town.tiles.values()].filter(t=>t.grid&&Math.abs(t.x-aegna.x)<900&&Math.abs(t.z-aegna.z)<1200).map(t=>t.x+','+t.z).sort().join(' ')+'|'+base
    if(now===stamp)return
    stamp=now;if(deco)dispose(deco)
    deco=group(g);deco.name='Aegna puud'
    for(const [x,z,f] of trees)tree(deco,x,groundOr(x,z,base)-base,z,f)
    for(const [x,z,w,h,d] of rocks)orb(deco,0x8d8f8a,x,groundOr(x,z,base)-base+.2,z,w,h,d)
    batch(deco)
  }
  return g
}
// The game's height of the sea bed out on the open sea: under the ground heights (streets.js datum) the sea lies at
// -datum, on a flat tile at 0 (as ferry.js and ships.js read it at the player).
const bed=()=>town.current(p.x,p.z)?.grid?-datum:0
// The ground at x,z where its tile has come, else the sea bed.
const groundOr=(x,z,base)=>town.current(x,z)?town.height(x,z):base
const inShore=(x,z)=>{const [u,v]=[aegna.x+(x-aegna.x)/.93,aegna.z+(z-aegna.z)/.93];return onIsland(u,v)}
// B1658: every part stands on the ground under it (quay in boat-rules.js); seat() puts them there again each frame,
// so the pier follows the ground's heights once they have come in place of a flat tile.
function buildMarina(){
  const g=group(outside);g.name='Linnahalli paadisadam'
  const l=landings[0],{pier:P,gangway:W}=quay
  const pier=group(g,P.x,0,P.z);pier.name='Linnahalli kai'
  box(pier,wood,0,P.top-.07,0,P.w,.14,P.l)
  for(let v=-P.l/2+2;v<=P.l/2-2;v+=6)for(const s of [-1,1])cyl(pier,0x5b4636,s*(P.w/2-.2),(P.top-1.6)/2,v,.25,P.top+1.6,.25)
  for(const m of quay.moored)for(const d of [-2.5,2.5])cyl(pier,ink,P.w/2-.3,P.top+.2,m.z-P.z+d,.3,.4,.3)
  batch(pier)
  const way=group(g,W.x0,0,W.z);way.name='Linnahalli kai trepp'
  const run=W.x1-W.x0,plank=box(way,wood,run/2,0,0,run,.1,W.w)
  const rails=[-1,1].map(s=>box(way,steel,run/2,0,s*(W.w/2-.05),run,.06,.06))
  const boats=quay.moored.map(m=>{const o=boatModel(group(g,m.x,0,m.z,m.a),m.type);o.parent.name='Kai äärde seotud '+o.name;return {m,o:o.parent}})
  const s=group(g,1444,0,-1168,Math.PI/2)
  for(const u of [-1.6,1.6])cyl(s,steel,u,1.2,0,.1,2.4,.1)
  sign(s,'LINNAHALLI PAADISADAM · E vali paat',0,2.4,0,4.4,.8,'#2a5fa8','#fff9e9')
  const scope=telescope(g,l.scope.x,l.scope.z,-Math.PI/2)
  // The gangway's plank tilts from the shore up onto the deck; its rails follow.
  g.seat=()=>{
    const deck=ground(P.x,P.z)+P.top,shore=ground(W.x0,W.z)+.05,rise=deck-shore
    pier.position.y=ground(P.x,P.z);way.position.y=shore
    for(const [o,up] of [[plank,-.05],...rails.map(r=>[r,.95])]){o.position.y=rise/2+up;o.scale.x=Math.hypot(run,rise);o.rotation.z=Math.atan2(rise,run)}
    for(const {m,o} of boats){o.position.y=ground(m.x,m.z)+ride+Math.sin(G.elapsed*1.3+m.z)*.04;o.visible=b?.type!==m.type||distance(m)>60}
    s.position.y=ground(1444,-1168);scope.position.y=ground(l.scope.x,l.scope.z)
  }
  return g
}
const ground=(x,z)=>town.height(x,z)

// ---- Sailing.
function share(){
  Object.assign(p,{x:b.x,z:b.z,a:b.a,y:groundOr(b.x,b.z,bed())+ride,boat:b.type,moving:false,swimming:false})
}
function board(type,l){
  if(b||p.ride||p.seat||p.carry||w.game||G.heli)return
  // B1658: at the Linnahall quay one gets into that boat where it lies moored.
  b=craft(type,l.id==='linnahall'?quay.moored.find(m=>m.type===type):l.boat);G.boat=b;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.22
  share();net.update()
  toast(boats[type].name+' · W/S gaas · A/D rool · B kiikar · randu kai või ranna ääres (E)')
}
function choose(l){
  ui.choose(l.name,'Vali paat. Sõida merele; maale saad kai või ranna ääres (E). Aegna on ~15 km põhjas.',[
    ['Kalapaat · aeglane, vastupidav',()=>board('kala',l)],
    ['Jaht · kiire, purjedega',()=>board('jaht',l)],
    ['Sulge',()=>{}],
  ])
}
const nearest=()=>landings.reduce((a,l)=>Math.hypot(l.boat.x-p.x,l.boat.z-p.z)<Math.hypot(a.boat.x-p.x,a.boat.z-p.z)?l:a)
function land(l=nearest()){
  if(!b)return
  b=null;G.boat=null;p.boat=undefined
  // B1658: onto the pier's deck where the step-off point lies on one.
  Object.assign(p,{x:l.step.x,z:l.step.z,a:l.step.a,y:standAt(l.step.x,l.step.z,floor)})
  G.vy=0;G.grounded=true;net.update();toast(l.name)
}
function steer(dt){
  if(!b)return
  // Anything that moves the player elsewhere (a room, a game, a ride) ends the trip at the nearest landing.
  if(p.room!=='city'||w.game||p.ride||p.seat)return land()
  const key=k=>!ui.modal&&keys.has(k)?1:0,stick=!ui.modal&&pad.on
  const input={throttle:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD')}
  if(stepBoat(b,input,Math.min(dt,.1),water)==='bump'&&G.elapsed-bumped>1.5){
    bumped=G.elapsed;G.shake=.4;sound.thud(2)
    toast(boats[b.type].sturdy?'Kalapaat põrkas kaldalt tagasi':'Jaht jooksis madalikule · tagurda S-iga')
  }
  share()
}
function draw(){
  if(!isle&&(p.z<-7000||G.bino))isle=buildIsle()
  marina??=buildMarina()
  if(isle)isle.visible=Math.hypot(camera.position.x-aegna.x,camera.position.z-aegna.z)<(G.bino?7000:3000)||camera.position.z<openArea.south+800
  marina.visible=distance(landings[0].step)<600
  if(marina.visible)marina.seat()
  if(isle?.visible)isle.seat(bed())
  if(isle?.visible)for(const [i,l] of isle.getObjectByName('Aegna saarevangla').lights.entries())l.rotation.y=G.elapsed*.6+i*1.6
  for(const q of [p,...w.others]){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    const type=q.boat
    if(o.boat&&o.boat.type!==type){dispose(o.boat);o.boat=null}
    if(!type)continue
    o.boat??=boatModel(o,type)
    o.boat.position.y=Math.sin(G.elapsed*1.7)*.06
    o.boat.rotation.z=Math.sin(G.elapsed*1.1)*.03
    if(o.gun)o.gun.visible=false
  }
}
function view(){
  if(!b||G.bino)return
  const yaw=b.a+G.vehicleLook,d=b.type==='jaht'?15:11,dx=Math.sin(yaw),dz=Math.cos(yaw)
  camera.position.set(p.x+dx*d,p.y+3+d*Math.tan(G.pitch),p.z+dz*d)
  camera.rotation.set(-G.pitch,yaw,0,'YXZ')
}

// ---- Binoculars: an eye-level view six times narrower, fog pushed out, a twin-lens vignette.
let undo=null,tilt=level
export function binocular(on){
  on=!!on&&!w.game&&p.room==='city'
  if(on===!!G.bino)return
  G.bino=on;overlay.hidden=!on
  // Level with the horizon while looking, the old tilt back afterwards.
  if(on){tilt=G.pitch;G.pitch=level}else G.pitch=tilt
  if(on)toast('Kiikar · hiir vaatab ringi · '+(b?'B':'8')+' või E lõpetab')
}
function lens(){
  if(!G.bino)return
  if(w.game||p.room!=='city')return binocular(false)
  const yaw=b?b.a+G.vehicleLook:p.a,me=actors.get('me')
  undo={near:scene.fog.near,far:scene.fog.far,cnear:camera.near,cfar:camera.far,me:me?.visible}
  scene.fog.near*=binoculars.fog;scene.fog.far*=binoculars.fog
  camera.near=.5;camera.far=7000
  camera.position.set(p.x,p.y+1.6,p.z)
  camera.rotation.set(level-G.pitch,yaw,0,'YXZ')
  camera.fov=zoomFov(59);camera.updateProjectionMatrix()
  if(me)me.visible=false
}
// Undo before the next frame's view, so the fog, the clip range and the player come back.
function unlens(){
  if(!undo)return
  scene.fog.near=undo.near;scene.fog.far=undo.far;camera.near=undo.cnear;camera.far=undo.cfar
  const me=actors.get('me');if(me&&undo.me!==undefined)me.visible=undo.me
  undo=null
  if(!G.bino)camera.updateProjectionMatrix()
}

// ---- Map pins: the quay, Aegna's pier and the (fictional) prison.
const marks=[
  {x:landings[0].step.x,z:landings[0].step.z,color:0x2a5fa8,icon:'⚓',label:'Paadisadam · Kalapaat või Jaht'},
  {x:landings[1].step.x,z:landings[1].step.z,color:0x2a5fa8,icon:'⚓',label:'Aegna sadam'},
  {x:prison.x,z:prison.z,color:0x5e6066,icon:'▣',label:'Aegna saarevangla (väljamõeldud)'},
]

onSetup(()=>{
  // Open sea north of the coast data counts as water for swimming and sailing.
  const base=town.water;town.water=(x,z)=>base(x,z)||openSea(x,z)
  overlay=document.createElement('div');overlay.id='binoculars';overlay.hidden=true
  const mask='radial-gradient(circle at 38% 50%,transparent 29vmin,#000 30vmin),radial-gradient(circle at 62% 50%,transparent 29vmin,#000 30vmin)'
  overlay.style.cssText='position:fixed;inset:0;pointer-events:none;background:#03060a'
  Object.assign(overlay.style,{maskImage:mask,webkitMaskImage:mask,maskComposite:'intersect',webkitMaskComposite:'source-in'})
  canvas.after(overlay)
})
onKey(26,e=>{
  if(!b)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();G.action.fn()}
  if(e.code==='KeyB'||e.code==='Digit8')binocular(!G.bino)
  return true
})
onKey(57,e=>{if(e.code==='Digit8'&&!w.game&&p.room==='city'){binocular(!G.bino);return true}})
onPrompt(3,()=>G.bino?ask('E','Lõpeta kiikriga vaatamine',()=>binocular(false)):false)
onPrompt(6,()=>{
  if(!b)return
  const l=landingNear(b)
  if(l&&Math.abs(b.speed)<6)return ask('E','Astu maale · '+l.name,()=>land(l))
  return true
})
onPrompt(176,()=>{
  if(p.ride||p.seat||p.carry||G.heli||w.game)return
  // B1658: on the pier beside a moored boat E steps into it.
  const m=p.room==='city'&&p.y>ground(quay.pier.x,quay.pier.z)+quay.pier.top-.4&&mooredBeside(p.x,p.z)
  if(m)return ask('E','Astu paati · '+boats[m.type].name,()=>board(m.type,landings[0]))
  for(const l of landings){
    if(distance(l.step)<4)return ask('E',l.name+' · vali paat',()=>choose(l))
    if(l.scope&&distance(l.scope)<2.2)return ask('E','Kiikar · vaata merele',()=>binocular(true))
  }
})
// B1658: the pier and its gangway are floors while one walks near the quay (after rides.js gathers G.walls at 200).
onFrame(205,()=>{
  if(w.game||p.room!=='city'||b)return
  if(distance(quay.pier)<90)G.walls.push(...quayFloors(ground))
  if(Math.hypot(p.x-aegnaPier.x,p.z-(aegnaPier.z0+aegnaPier.z1)/2)<90)G.walls.push(...aegnaFloors(ground))
})
onFrame(95,()=>unlens())
onFrame(226,dt=>steer(dt))
onFrame(306,()=>{if(b&&!w.game)G.objective=boats[b.type].name+' · '+Math.round(Math.abs(b.speed)*3.6)+' km/h · W/S gaas · A/D rool · B kiikar'+(landingNear(b)?' · E maale':'')})
onFrame(483,()=>{if(!w.game&&p.room==='city')draw()})
onFrame(505,()=>view())
onFrame(512,()=>lens())
onUi(459,()=>{for(const m of marks)if(!mapMarks.includes(m))mapMarks.push(m)})
testApi({boats:{get at(){return b},quay,floors:()=>quayFloors(ground),board:(type,id)=>board(type,landings.find(l=>l.id===id)),land,choose:id=>choose(landings.find(l=>l.id===id)),
  binocular,get bino(){return !!G.bino},landings,prison,aegna,water:(x,z)=>town.water(x,z),solids:()=>solids.length,
  marks:()=>mapMarks.map(m=>({label:m.label,color:m.color,icon:m.icon})),
  named:re=>{const n=[];outside.traverse(o=>{if(o.name&&new RegExp(re).test(o.name))n.push(o.name)});return n}}})

// Prison walls and towers are solid on whichever tile holds them.
const seen=new WeakSet()
onFrame(105,()=>{
  if(w.game||!solids.length)return
  for(const t of town.tiles.values()){
    if(seen.has(t))continue
    seen.add(t)
    for(const s of solids)if(Math.round(s.x/300)*300===t.x&&Math.round(s.z/300)*300===t.z)t.solids.push(s)
  }
})
