// B889: boats, Aegna and binoculars. At the Linnahall quay (or any landing) E picks a
// Kalapaat or a Jaht; W/S throttle, A/D rudder, the hull never runs onto land and E
// at a pier or beach steps off. The sea beyond the coast data is drawn here with a
// hole for Aegna, where a made-up island prison stands (Aegna has no real prison).
// Binoculars: B on a boat, 8 anywhere, or E at a quay telescope. Others see the
// boat around the sailor through the snapshot field p.boat.
// B1657: the Purjekas (sail-rules.js) lies at the quay and at Noblessner; R hoists its sails and the wind drives it.
import {T,group,box,orb,cyl,spire,sign,tree,batch,dispose,ink,white,yellow,form,bake} from './art.js'
import {post,setExtras} from './props-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {seaMaterial} from './sea.js'
import {level} from './aim.js'
import {boats,craft,stepBoat,harm,landings,landingNear,openSea,onIsland,island,aegna,openArea,binoculars,zoomFov,ride,quay,quayFloors,underPier,mooredBeside,aegnaPier,aegnaFloors,standAt,surface,berths,berthBeside} from './boat-rules.js'
import {windOf,stepSail,rigged,packSail,unpackSail,heelOf,offBow,windWords,rig} from './sail-rules.js'
import {jettyFloor} from './ships.js'
import {float,hulls,afloat as onWater} from './boat-motion-rules.js' // B2332
import {meets,berthed,offBerth,on as bumping} from './boat-bump.js' // B2357
import {openWater,eyeUnder,tiltUnder,round} from './boat-bridges.js' // B2383
import {told} from './boat-clear-rules.js'
import {air} from './wind-rules.js'
import {citySeconds} from './clock.js'
import {sources,thing} from './street-mirror.js'
import {datum} from './streets.js'
import {has,put,ready} from './vessel-model.js'
import {craftBy,craftKey,recovery} from './autod-rules.js' // B2069
import {isTrial} from './own-id-rules.js' // B2345
import {boatHull} from './own-craft-art.js'
import {pilotOf} from './own-craft-state.js'
import {stepFrom,fromHull} from './own-place-rules.js'
import {G,onFrame,onKey,onPrompt,onSetup,onUi,ask,testApi,p,w,net,town,outside,scene,camera,canvas,ui,pad,distance,floor,seldom,everybody,doHint} from './game.js'
import {show} from './screen.js'

const {keys,actors}=G
let b=null,bumped=0,scraped=0,isle=null,marina=null,overlay=null
const moored=new Map() // B1657: berth → its moored model
const wood=0xb88a5c,concrete=0xb9b4a8,steel=0x3d434b
export const water=(x,z,least)=>town.water(x,z,least)&&!town.hulls?.(x,z)&&!underPier(x,z,.2)&&!G.yachtIn?.(x,z)&&!G.subIn?.(x,z)&&!G.projectIn?.(x,z) // B1394: ships and jetties stop a boat

// B2383: and for whoever sails a boat (not a yacht or a submarine, nor where one is brought) the water under the bridges, as far as the boat has room.
const sea=openWater(water,(x,z)=>!town.hulls?.(x,z)&&!underPier(x,z,.2)&&!G.yachtIn?.(x,z)&&!G.subIn?.(x,z)&&!G.projectIn?.(x,z))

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
// B1827: the hulls, cabins and spars of Blender (tools/blender/ships.py), the hand-built ones without the file. The names on
// them and the sails are made here for both.
const paints={
  kala:{hull:0xc0452f,stripe:0xfff9e9,cap:0xf3ead2,deck:wood,roof:0x2b3a4a,ink:0x202838,box:0x3f6e8c,lid:0x7794ad,net:0x3f7f6a,pane:0x284363,yellow:0xffcb32},
  purje:{hull:0x2e6b57,stripe:0xf3ead2,cap:0xf3ead2,side:0xf3ead2,deck:0xc89b62,brown:0x8a5a3a,pane:0x2c4a5c,yellow:0xffcb32},
  jaht:{hull:0xfff9e9,stripe:0x2a5fa8,cap:0xf3ead2,deck:0xc89b62,under:0x5f6f80,brown:0x8a5a3a,pane:0x93d9ef,yellow:0xffcb32}
}
const shell=(o,type,color)=>{put(o,type,color==null?paints[type]:{...paints[type],hull:color});bake(o,type+' of Blender'+(color??''))}
// B2069: color: the hull of one of one's own (craft-types.js).
export function boatModel(root,type,color){
  const o=group(root),made=has(type);o.type=type;o.tint=color
  if(boats[type].sub){G.sub?.model(o,type,color);return o} // B2092
  if(type==='rib'||type==='kaater'){
    o.name=boats[type].name;boatHull(o,type,color)
  }else if(type==='kala'){
    o.name='Kalapaat'
    if(made)shell(o,type,color);else{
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
    }
    sign(o,'KALA',0,1.35,2.11,1.2,.4,'#c0452f','#fff9e9')
  }else if(type==='purje'){
    // B1657: the Purjekas: a green hull, a small cabin, a mast with a boom, the mainsail and the jib. The rig is added
    // after bake() so it moves: o.rig.boom swings, the sails go up and down (rigSail below).
    o.name='Purjekas'
    if(made)shell(o,type,color);else{
    hull(o,8,2.6,0x2e6b57,0xf3ead2,0xc89b62)
    // A raised green topside along the hull's edge (form()'s rounded box, prims-art.js), so the hull shows over the water.
    const c=t=>Math.sign(t)*(Math.abs(t)>.7?1:.87),ring=[...Array(8)].map((_,i)=>[1.29*c(Math.sin((i+.5)*Math.PI/4)),3.99*c(Math.cos((i+.5)*Math.PI/4))])
    for(const [i,[x0,z0]] of ring.entries()){const [x1,z1]=ring[(i+1)%8];box(o,0x2e6b57,(x0+x1)/2,.27,(z0+z1)/2,.08,.36,Math.hypot(x1-x0,z1-z0)+.06).rotation.y=Math.atan2(x1-x0,z1-z0)}
    box(o,0xf3ead2,0,.45,-1.6,1.5,.6,2)
    box(o,0x2e6b57,0,.78,-1.6,1.56,.08,2.06)
    for(const s of [-1,1])box(o,0x93d9ef,s*.76,.5,-1.6,.035,.2,1.3)
    cyl(o,0xdedede,0,4.7,-.8,.13,9.2,.13)
    box(o,0x8a5a3a,0,.35,3.6,.08,.08,1.2).rotation.x=-.35
    cyl(o,steel,0,4.85,-2.3,.02,9.2,.02).rotation.x=.33
    box(o,yellow,0,9.35,-.8,.2,.12,.2)
    bake(o,'purjekas')
    }
    const boom=group(o,0,1.95,-.8)
    cyl(boom,0x9aa0a8,0,0,1.9,.1,3.8,.1).rotation.x=Math.PI/2
    const main=sail(boom,[[0,.05,0],[0,7.1,0],[0,.05,3.7]],0xfffaf0)
    // The jib turns about the forestay (from the bow to high on the mast) and folds into the bow when lowered.
    const tack=new T.Vector3(0,.5,-3.8),head=new T.Vector3(0,7.4,-.9),jib=group(o,tack.x,tack.y,tack.z)
    const cloth=sail(jib,[[0,0,0],[0,head.y-tack.y,head.z-tack.z],[0,made?.62:.15,2.6]],0xf2efe6)
    o.rig={boom,main,jib,cloth,stay:head.sub(tack).normalize()}
    sign(o,'TUULELIND',0,.011,4.06,1.5,.36,'#f3ead2','#2e6b57')
    rigSail(o,0,0,0)
  }else{
    o.name='Jaht'
    if(made)shell(o,type,color);else{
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
    }
    const foot=made?2.08:1.6 // over the sailor's head
    sail(o,[[0,foot,-.9],[0,11,-.9],[0,foot,2.8]],0xfffaf0)
    sail(o,[[0,1.3,-4.3],[0,10,-1.1],[0,1.3,-1.3]],0xf2efe6)
    sign(o,'TUULEKE',0,.011,4.556,1.6,.4,'#ffffff','#2a5fa8')
  }
  return o
}
// B1657: the Purjekas's rig: hoist 0 (down: the mainsail flaked on the boom, the jib bundled at the bow) to 1 (up), the
// boom swung out to boom radians (+ to the right, the jib follows); a luffing sail (no headway, on the centreline)
// flutters.
const stay=new T.Quaternion()
export function rigSail(o,hoist,boom,t){
  const r=o?.rig;if(!r)return
  const h=Math.max(.03,hoist),luff=hoist>.5&&Math.abs(boom)<.05?Math.sin(t*13)*.12*hoist:0
  r.main.scale.y=h;r.boom.rotation.y=boom+luff
  r.jib.quaternion.copy(stay.setFromAxisAngle(r.stay,boom*.75+luff*1.5))
  r.cloth.scale.setScalar(h)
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
  // Only the depth bias differs. Keep the live light, wave map, clock and fog uniforms together.
  const m=seaMaterial.clone();m.uniforms=seaMaterial.uniforms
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
  // B1827: the boats once their shapes have come.
  let boats=[]
  const tie=()=>boats=quay.moored.map(m=>{const o=boatModel(group(g,m.x,0,m.z,m.a),m.type);o.parent.name='Kai äärde seotud '+o.name;return {m,o:o.parent}})
  const s=group(g,1444,0,-1168,Math.PI/2)
  for(const u of [-1.6,1.6])cyl(s,steel,u,1.2,0,.1,2.4,.1)
  sign(s,'LINNAHALLI PAADISADAM · E vali paat',0,2.4,0,4.4,.8,'#2a5fa8','#fff9e9')
  const scope=telescope(g,l.scope.x,l.scope.z,-Math.PI/2)
  // The gangway's plank tilts from the shore up onto the deck; its rails follow.
  g.seat=()=>{
    if(!boats.length&&ready('ships'))tie()
    const deck=ground(P.x,P.z)+P.top,shore=ground(W.x0,W.z)+.05,rise=deck-shore
    pier.position.y=ground(P.x,P.z);way.position.y=shore
    for(const [o,up] of [[plank,-.05],...rails.map(r=>[r,.95])]){o.position.y=rise/2+up;o.scale.x=Math.hypot(run,rise);o.rotation.z=Math.atan2(rise,run)}
    for(const {m,o} of boats){const s=offBerth('kai:'+m.type);o.position.x=m.x+s.x;o.position.z=m.z+s.z;o.rotation.y=m.a+s.a;o.position.y=ground(m.x,m.z)+ride+Math.sin(G.elapsed*1.3+m.z)*.04;o.visible=b?.from!==m||distance(m)>60}
    s.position.y=ground(1444,-1168);scope.position.y=ground(l.scope.x,l.scope.z)
  }
  return g
}
const ground=(x,z)=>town.height(x,z)

// ---- Sailing.
// B2069: how high a boat rides at x, z: over the known level of a lake or a river, elsewhere over the sea bed as before.
export function deckAt(x,z){
  const level=town.waterAt(x,z)
  return level==null?(town.current(x,z)?town.height(x,z,-1e6):bed())+ride:level+ride-surface // B2383: -1e6: the ground, never a bridge over it
}
function share(){
  // B1657: a Purjekas also sends its sails (sail-rules.js packSail: how far up, the boom's side and angle).
  const s=boats[b.type].sub&&G.sub.share(b) // B2092: a submarine is as high as it is deep
  Object.assign(p,{x:b.x,z:b.z,a:b.a,y:s?s.y:deckAt(b.x,b.z),sub:s?.sub,boat:b.type,sail:b.hoist===undefined?undefined:packSail(b.hoist,b.boom),tender:b.tender,moving:false,swimming:false})
}
// B1657: the wind over the sea now, the same on every screen (the shared clock and weather, wind.js G.wind).
const windNow=()=>windOf(G.wind||0,citySeconds(net.now(),net.epoch),b?.x,b?.z)
let sailing=null
function board(type,l,at){
  if(b||p.ride||p.seat||p.carry||w.game||G.heli)return
  // B1658: at the Linnahall quay one gets into that boat where it lies moored (B1657: or at a yacht harbour's berth).
  at??=l.id==='linnahall'?quay.moored.find(m=>m.type===type):l.boat
  b=craft(type,at);b.from=at;b.title=[boats[type].name,''];G.boat=b;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.22
  if(boats[type].sails)rigged(b)
  share();net.update()
  toast(boats[type].sails?'W/S mootor · R purjed üles · A/D rool · B kiikar · maale kai ääres (E)':'W/S gaas · A/D rool · B kiikar · randu kai või ranna ääres (E)')
}
// B2069: into a boat of somebody's own where it lies (own-craft.js): the server says who sails it, then it is sailed as the others.
const into=type=>boats[type].sails?'purjekale':boats[type].sub?'allveelaeva':'paati' // B2224
export function embark(v){
  if(b||p.ride||p.seat||p.carry||w.game||G.heli||v.wear>=3)return
  net.change({[craftKey(v.id)]:{...v,owner:net.id}},()=>{
    b=craft(v.type,v);b.from=v;b.own=v;b.wear=v.wear||0;b.y=v.y;b.title=[craftBy[v.type].make,boats[v.type].name];G.boat=b;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.22
    if(boats[v.type].sails)rigged(b)
    share();net.update()
    if(boats[v.type].sub)return G.sub.hello(b)
    toast((boats[v.type].sails?'W/S mootor · R purjed üles':'W/S gaas')+' · A/D rool · B kiikar · E kalda ääres maale')
  },()=>toast(net.online?'Paat pole vaba':'Ühendus puudub'))
}
// B2345: a test ride from the quay (salon-drive.js), as heli.js trial: the server has put this player into that boat already and takes it back when the ride is over.
export const trial={
  start(id){
    const v=net.state[craftKey(id)];if(!v||b||p.ride||p.seat||G.heli||w.game)return false
    b=craft(v.type,v);b.from=v;b.own=v;b.wear=0;b.title=[craftBy[v.type].make,'Proovisõit'];G.boat=b;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.22
    if(boats[v.type].sails)rigged(b)
    share();net.update();return true
  },
  end(){if(!b||!isTrial(b.own?.id))return;b=null;G.boat=null;Object.assign(p,{boat:undefined,sail:undefined});sailing=null;off=null;keys.clear();Object.assign(G,{vy:0,air:0,grounded:true});net.update()},
  get on(){return b&&isTrial(b.own?.id)?b.own.id:''},crashed(){}
}
// B2079: a yacht's own rubber boat (yacht-play.js), from where it lies at the ship's side; left anywhere, it is back at the ship.
export function embarkTender(id,at,text){
  if(b||p.ride||p.seat||p.carry||w.game||G.heli)return
  b=craft('rib',at);b.from=at;b.tender=id;b.title=['Kummipaat',''];G.boat=b;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.22
  share();net.update();toast(text||'Kummipaat · W/S gaas · A/D rool · E kalda ääres maale, jahi kõrval pardale')
}
// B2394: a rubber boat of a mission's (mission-sea-art.js), only for as long as its work lasts: E ashore gives it back. false: one cannot just now.
export function embarkLent(at){
  if(b||p.ride||p.seat||p.carry||w.game||G.heli)return false
  b=craft('rib',at);b.from=at;b.lent=true;b.title=['Kummipaat',''];G.boat=b;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.3
  share();net.update();return true
}
// The mission puts them ashore itself; to: where, or where they are now.
export const disembark=to=>{if(b?.lent)quit(to)}
// A push from outside, a stone or a wave: to x,z when the water goes that far; speed: what is left of its own.
export function shove(x,z,speed=b?.speed){if(!b)return false;const ok=sea.fits(b.type,x,z,b.a);if(ok){b.x=x;b.z=z}b.speed=speed;return ok}
// Out of whatever boat onto a ship beside it.
export const aboardFrom=to=>quit(to)
// Where one steps off a boat of one's own now: a quay, a jetty or the shore beside it.
let env=null,off=null,offAt=-9
export const shore=e=>{env=e}
function ashore(){
  if(G.elapsed-offAt>.25){offAt=G.elapsed;off=env&&Math.abs(b.speed)<4?stepFrom(b,p.y,env):null}
  return off
}
// Where one's own is left is kept in the city's state, for everybody.
function store(at,sunk){
  const round=n=>Math.round(n*100)/100
  const {owner,...v}=net.state[craftKey(at.own.id)]||at.own
  const left={...v,x:round(at.x),y:round(deckAt(at.x,at.z)),z:round(at.z),a:round(at.a),wear:round(sunk?3:at.wear)}
  const tell=(tries=5)=>net.change({[craftKey(v.id)]:left},null,()=>{if(tries&&net.online)setTimeout(()=>net.state[craftKey(v.id)]?.owner===net.id&&!b&&tell(tries-1),200)})
  tell()
}
// B2092: a boat of one's own that somebody else has now, or the city has lost.
export const drop=()=>{if(b){b.own=null;quit()}}
// Out of it: onto the shore, or into the water. It stays where it is, for everybody.
function quit(to,sunk){
  if(isTrial(b?.own?.id)){trial.end();return trial.crashed(!!sunk)}
  const at=b
  b=null;G.boat=null;p.boat=undefined;p.sub=undefined;p.sail=undefined;p.tender=undefined;sailing=null;off=null
  if(at.own)store(at,sunk)
  if(to)Object.assign(p,{x:to.x,z:to.z,y:to.y,a:to.a})
  else if(p.room==='city'&&!p.ride&&!p.seat&&!w.game){const s=boats[at.type].beam/2+.9;p.x=at.x+Math.cos(at.a)*s;p.z=at.z-Math.sin(at.a)*s}
  G.vy=0;G.grounded=!!to;net.update()
  toast(sunk?craftBy[at.type].make+' läks põhja · uju kaldale · Sõidukid toob selle tagasi, remont €'+recovery(at.own):to?.ship?'Pardal':at.lent?(to?'Maal':'Vees'):at.tender?(to?'Maal':'Vees')+' · kummipaat läheb jahi juurde tagasi':to?'Maal · paat jääb siia':'Vees · paat jääb siia')
}
function choose(l){
  ui.choose(l.name,'Vali paat. Sõida merele; maale saad kai või ranna ääres (E). Aegna on ~15 km põhjas.',[
    ['Kalapaat · aeglane, vastupidav',()=>board('kala',l)],
    ['Jaht · kiire, purjedega',()=>board('jaht',l)],
    ['Purjekas · R tõstab purjed, sõidab tuulega',()=>board('purje',l)], // B1657
    ['Sulge',()=>{}],
  ],{here:true})
}
const nearest=()=>[...landings,...berths].reduce((a,l)=>Math.hypot(l.boat.x-p.x,l.boat.z-p.z)<Math.hypot(a.boat.x-p.x,a.boat.z-p.z)?l:a)
function land(l=nearest()){
  if(!b)return
  b=null;G.boat=null;p.boat=undefined;p.sail=undefined;sailing=null
  // B1658: onto the pier's deck where the step-off point lies on one (B1657: or onto a yacht harbour's jetty).
  const y=berths.includes(l)?jettyFloor(l.step.x,l.step.z)??floor(l.step.x,l.step.z)+1.07:standAt(l.step.x,l.step.z,floor)
  Object.assign(p,{x:l.step.x,z:l.step.z,a:l.step.a,y})
  G.vy=0;G.grounded=true;net.update();toast(l.name)
}
// B2383: the mast, the cabin or the hull against a bridge. Whoever holds the throttle on leans against it: that is quiet.
let knocked=-9
function knock(came){
  const {part,free}=sea.why
  if(came>.6&&G.elapsed-bumped>.4){bumped=G.elapsed;G.shake=Math.max(G.shake||0,Math.min(.4,.1+came*.05));sound.thud(Math.min(3,.8+came*.3));if(b.own)hurt(came)}
  if(b&&G.elapsed-knocked>6){knocked=G.elapsed;toast(told(part,free))}
}
function steer(dt){
  if(!b)return
  // Anything that moves the player elsewhere (a room, a game, a ride) ends the trip at the nearest landing.
  if(p.room!=='city'||w.game||p.ride||p.seat)return b.own||b.tender||b.lent?quit():land()
  const key=k=>!ui.still&&keys.has(k)?1:0,stick=!ui.still&&pad.on
  const input={throttle:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD')}
  // B1657: the Purjekas under sail or motor (sail-rules.js stepSail), the others as before.
  const came=Math.abs(b.speed)
  round(b.x,b.z)
  const way=sea.fits(b.type,b.x,b.z,b.a)?sea:sea.out;sea.why.part=''
  sailing=boats[b.type].sails?stepSail(b,input,Math.min(dt,.1),way,windNow()):null
  if(boats[b.type].sub){if(G.sub.steer(b,input,Math.min(dt,.1)))return quit(null,true);if(b){meets(b,Math.min(dt,.1),hurt);share()}return} // B2092
  const met=sailing?sailing.out:stepBoat(b,input,Math.min(dt,.1),way)
  if(met==='scrape'&&came>3&&G.elapsed-scraped>.45){scraped=G.elapsed;G.shake=Math.max(G.shake||0,.12);sound.thud(.7+Math.min(1.3,came*b.into*.12));if(b.own)b.wear=Math.min(2.9,b.wear+harm(b.type,came*b.into)*.5)} // B2332
  if(met==='bump'&&sea.why.part)knock(came)
  else if(met==='bump'&&G.elapsed-bumped>1.5){
    bumped=G.elapsed;G.shake=.4;sound.thud(2)
    // B2069: a boat of one's own takes harm from a hard run at the shore, and in the end it sinks.
    if(b.own){b.wear=Math.min(3,b.wear+harm(b.type,came));if(b.wear>=3)return quit(null,true)}
    toast(boats[b.type].sturdy?(b.own?craftBy[b.type].make:'Kalapaat')+' põrkas kaldalt tagasi':boats[b.type].sails?'Purjekas jooksis madalikule · purjed alla (R) ja tagurda S-iga':(b.own?craftBy[b.type].make:'Jaht')+' jooksis madalikule · tagurda S-iga')
  }
  meets(b,Math.min(dt,.1),hurt)
  if(b)share()
}
// B2357: a blow of another boat: harm to one's own, as from the shore at that speed.
function hurt(blow){if(b?.own){b.wear=Math.min(2.9,b.wear+harm(b.type,blow))}}
bumping(sea)
// Those that lie at the quay and in the harbours; not the one this player took there.
berthed.push(()=>[...distance(quay.pier)<300?quay.moored.filter(m=>b?.from!==m||distance(m)>60).map(m=>({key:'kai:'+m.type,type:m.type,x:m.x,z:m.z,a:m.a})):[],
  ...berths.filter(r=>distance(r.boat)<300&&(b?.from!==r.boat||distance(r.boat)>60)).map(r=>({key:'sadam:'+r.id,type:r.type,...r.boat}))])
// B1657: R hoists or lowers the sails; they go up and down over a few seconds (sail-rules.js rig.hoist).
function hoist(){
  if(b?.hoist===undefined)return
  b.up=!b.up;toast(b.up?'Purjed üles · tuul viib paati, A/D rool':'Purjed alla · W/S mootor')
}
// B1657: the wind dial over the boat's own heading: the arrow blows the way the wind goes (up is the bow), the line under
// it its strength and side, and "Vastu tuult" in red when the sails give no headway.
let dial=null
function windDial(){
  const on=!!b&&boats[b.type].sails&&!G.bino&&!w.game
  if(!dial){
    if(!on)return
    dial=document.createElement('div');dial.id='sailwind'
    dial.innerHTML='<div style="position:relative;width:64px;height:64px;margin:0 auto 4px;border-radius:50%;border:2px solid rgba(255,255,255,.35)"><div style="position:absolute;left:27px;top:8px;width:10px;height:44px;border-radius:5px 5px 2px 2px;background:#2e6b57;border:1px solid #f3ead2"></div><div data-arrow style="position:absolute;inset:0;font-size:30px;line-height:62px;color:#7fd3ff;text-shadow:0 0 3px #000">↑</div></div><div data-wind></div><div data-stall style="color:#ff6b5b;font-size:14px;font-weight:800">Vastu tuult</div>'
    show(dial,'panel')
  }
  dial.hidden=!on
  if(!on)return
  const wv=windNow(),φ=offBow(b.a,wv)
  dial.querySelector('[data-arrow]').style.transform='rotate('+(φ+Math.PI)+'rad)'
  dial.querySelector('[data-wind]').textContent='Tuul '+wv.speed.toFixed(0)+' m/s · '+windWords(φ)
  dial.querySelector('[data-stall]').hidden=!(sailing?.stalled)
}
function draw(dt){
  if(!isle&&(p.z<-7000||G.bino))isle=buildIsle()
  marina??=buildMarina()
  if(isle)isle.visible=Math.hypot(camera.position.x-aegna.x,camera.position.z-aegna.z)<(G.bino?7000:3000)||camera.position.z<openArea.south+800
  marina.visible=distance(landings[0].step)<600
  if(marina.visible)marina.seat()
  if(isle?.visible)isle.seat(bed())
  // B1657: the Purjekas at its yacht-harbour berth, built when one first comes near, hidden while one sails it nearby.
  for(const r of berths){
    const near=distance(r.boat)<500
    let o=moored.get(r)
    if(near&&!o&&ready('ships')){o=group(outside,r.boat.x,0,r.boat.z,r.boat.a);boatModel(o,r.type);o.name='Jahisadamas seotud '+boats[r.type].name;moored.set(r,o)}
    if(!o)continue
    o.visible=near&&(b?.from!==r.boat||distance(r.boat)>60)
    if(o.visible){const s=offBerth('sadam:'+r.id);o.position.set(r.boat.x+s.x,ground(r.boat.x,r.boat.z)+ride+Math.sin(G.elapsed*1.3)*.04,r.boat.z+s.z);o.rotation.y=r.boat.a+s.a}
  }
  if(isle?.visible)for(const [i,l] of isle.getObjectByName('Aegna saarevangla').lights.entries())l.rotation.y=G.elapsed*.6+i*1.6
  for(const q of everybody()){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    const type=q.boat,look=type&&pilotOf(net.state,q===p?net.id:q.id,'boat'),tint=look&&look.type===type?look.color:undefined
    if(o.boat&&(o.boat.type!==type||o.boat.tint!==tint)){dispose(o.boat);o.boat=null}
    if(!type){if(o.tossed){o.rotation.x=o.rotation.z=0;o.tossed=false;o.afloat=null}if(o.hid){if(o.body)o.body.visible=true;o.hid=false}continue}
    if(!o.boat&&!ready('ships'))continue
    o.boat??=boatModel(o,type,tint)
    if(boats[type]?.sub){G.sub.pose(o,q,q===p&&b);if(o.gun)o.gun.visible=false;continue} // B2092
    // B2332: the whole of it, with whoever stands in it, on the swell, its bow up and leaning into the turn (boat-motion-rules.js).
    if(hulls[type]&&o.position.distanceTo(camera.position)<300){
      const s=float(o.afloat??=onWater(),type,boats[type],o.position.x,o.position.z,o.rotation.y,net.now()/1000%86400,dt,G.wind||0,air)
      o.rotation.order='YXZ';o.rotation.x=s.pitch;o.rotation.z=s.roll;o.boat.position.y=s.y;o.tossed=true
    }
    // B1657: a Purjekas heels to leeward and shows its sails: one's own from the boat, the others' from p.sail.
    const own=q===p&&b?.hoist!==undefined,s=own?b:unpackSail(q.sail),heel=own?b.heel:heelOf(9,s.hoist,s.boom)
    o.boat.rotation.z=-(o.boat.rig?heel:0)
    rigSail(o.boat,s.hoist,s.boom,G.elapsed)
    if(o.gun)o.gun.visible=false
  }
}
// B1265: for the water's mirror picture (street-mirror.js): the hulls that are drawn, and the quay's deck and posts.
const hullColour={rib:0x2b2f36,kaater:0xf1efe6,kala:0x2f6f9f,jaht:0xf1efe6,purje:0xe9e4d4}
const afloatAt=(type,x,y,z,a)=>hullColour[type]&&thing(x,y-.2,z,type==='kala'?1.5:1,a,boats[type].beam*.45,boats[type].length*.45,hullColour[type])
sources.push(eye=>{
  for(const q of everybody())if(q.boat&&actors.get(q===p?'me':q.id)?.boat)afloatAt(q.boat,q.x,q.y,q.z,q.a)
  if(marina?.visible&&Math.hypot(eye.x-quay.pier.x,eye.z-quay.pier.z)<110){
    const P=quay.pier,y=ground(P.x,P.z)
    for(const m of quay.moored)if(b?.from!==m)afloatAt(m.type,m.x,y+ride,m.z,m.a)
    thing(P.x,y+P.top-.14,P.z,.14,0,P.w/2,P.l/2,wood,true)
    for(let v=-P.l/2+2;v<=P.l/2-2;v+=6)for(const s of [-1,1])thing(P.x+s*(P.w/2-.2),y-1.6,P.z+v,P.top+1.6,0,.13,.13,0x5b4636)
  }
  for(const [r,o] of moored)if(o.visible)afloatAt(r.type,o.position.x,o.position.y,o.position.z,r.boat.a)
})
function view(){
  if(!b||b.dive||G.bino)return
  const yaw=b.a+G.vehicleLook,d=b.back||(b.type==='kala'||b.type==='rib'?11:15),dx=Math.sin(yaw),dz=Math.cos(yaw)
  // B2383: under a bridge it comes down until it looks along under the beam, still at the same spot over the boat.
  const want=3+d*Math.tan(G.pitch),h=eyeUnder(p,dx,dz,d,want)
  camera.position.set(p.x+dx*d,p.y+h,p.z+dz*d)
  camera.rotation.set(h<want?tiltUnder(h,want,d):-G.pitch,yaw,0,'YXZ')
}

// ---- Binoculars: an eye-level view six times narrower, fog pushed out, a twin-lens vignette.
let undo=null,tilt=level
// Two glasses; B2092: the periscope has one, with its cross.
function mask(one){
  const ring=x=>`radial-gradient(circle at ${x}% 50%,transparent ${one?44:29}vmin,#000 ${one?45:30}vmin)`,m=one?ring(50):ring(38)+','+ring(62)
  Object.assign(overlay.style,{maskImage:m,webkitMaskImage:m,maskComposite:'intersect',webkitMaskComposite:'source-in'})
  overlay.classList.toggle('scope',!!one)
}
export function binocular(on){
  on=!!on&&!w.game&&p.room==='city'
  if(on===!!G.bino)return
  G.bino=on;overlay.hidden=!on
  // Level with the horizon while looking, the old tilt back afterwards.
  if(on){tilt=G.pitch;G.pitch=level}else G.pitch=tilt
  if(on)toast((b?.dive?'Periskoop':'Kiikar')+' · hiir vaatab ringi · '+(b?'B':'8')+' või E lõpetab')
  mask(b?.dive)
}
function lens(){
  if(!G.bino)return
  if(w.game||p.room!=='city')return binocular(false)
  const yaw=b?b.a+G.vehicleLook:p.a,me=actors.get('me')
  undo={near:scene.fog.near,far:scene.fog.far,cnear:camera.near,cfar:camera.far,me:me?.visible}
  scene.fog.near*=binoculars.fog;scene.fog.far*=binoculars.fog
  camera.near=.5;camera.far=7000
  camera.position.set(p.x,b?.dive?G.sub.scopeAt():p.y+1.6,p.z)
  camera.rotation.set(level-G.pitch,yaw,0,'YXZ')
  camera.fov=b?.dive?24:zoomFov(59);camera.updateProjectionMatrix()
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
  {x:landings[0].step.x,z:landings[0].step.z,color:0x2a5fa8,icon:'⚓',label:'Paadisadam · Kalapaat, Jaht või Purjekas'},
  ...berths.map(r=>({x:r.step.x,z:r.step.z,color:0x2a5fa8,icon:'⛵',label:r.name+' · '+boats[r.type].name})), // B1657
  {x:landings[1].step.x,z:landings[1].step.z,color:0x2a5fa8,icon:'⚓',label:'Aegna sadam'},
  {x:prison.x,z:prison.z,color:0x5e6066,icon:'▣',label:'Aegna saarevangla (väljamõeldud)'},
]

onSetup(()=>{
  // Open sea north of the coast data counts as water for swimming and sailing.
  const base=town.water;town.water=(x,z,least)=>base(x,z,least)||openSea(x,z)
  const under=town.waterUnder;town.waterUnder=(x,z)=>under(x,z)||(openSea(x,z)?{level:bed()+.14,bed:bed()-6}:null) // B2357
  overlay=document.createElement('div');overlay.id='binoculars';overlay.hidden=true
  overlay.style.cssText='position:fixed;inset:0;pointer-events:none;background:#03060a'
  mask(false)
  canvas.after(overlay)
})
onKey(26,e=>{
  if(!b)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();doHint()}
  if(e.code==='KeyB'||e.code==='Digit8'){if(b.dive)G.sub.look();else binocular(!G.bino)}
  if(e.code==='KeyR'&&!e.repeat)hoist() // B1657
  return true
})
onKey(57,e=>{if((e.code==='Digit8'||e.code==='KeyB')&&!w.game&&p.room==='city'){binocular(!G.bino);return true}}) // B1910: B on land too
onPrompt(3,()=>G.bino?ask('E',b?.dive?'Periskoop alla':'Lõpeta kiikriga vaatamine',()=>binocular(false)):false)
onPrompt(6,()=>{
  if(!b)return
  if(b.dive?.depth>.35)return b.dive.rise?true:ask('E','Tõuse pinnale',()=>{if(b?.dive)b.dive.rise=true},true) // B2092
  if(b.own||b.tender||b.lent){
    const to=ashore()
    if(to)return ask('E','Astu maale',()=>quit(to),true)
    if(b.lent)return true
    return Math.abs(b.speed)<1.5?ask('E',(b.tender?'Hüppa vette · paat läheb jahi juurde':'Hüppa vette · paat jääb siia'),()=>quit(),true):true
  }
  const l=landingNear(b)
  if(l&&Math.abs(b.speed)<6)return ask('E','Astu maale · '+l.name,()=>land(l),true)
  return true
})
onPrompt(176,()=>{
  if(p.ride||p.seat||p.carry||G.heli||w.game)return
  // B1658: on the pier beside a moored boat E steps into it.
  const m=p.room==='city'&&(p.y>ground(quay.pier.x,quay.pier.z)+quay.pier.top-.4&&mooredBeside(p.x,p.z)||quay.moored.find(m=>!p.swimming&&fromHull(m,p.x,p.z)<.3)) // B2079: or on its deck
  if(m)return ask('E','Astu '+into(m.type),()=>board(m.type,landings[0],m))
  // B1657: on a yacht harbour's jetty beside its Purjekas.
  const r=p.room==='city'&&berthBeside(p.x,p.z)
  if(r&&p.y>ground(p.x,p.z)+.5&&!p.swimming)return ask('E','Astu '+into(r.type),()=>board(r.type,r,r.boat))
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
onFrame(226,dt=>b?steer(dt):seldom)
onFrame(306,()=>{
  if(b&&!w.game)G.goal('boat',b.dive?G.sub.line(b)+(off&&b.dive.depth<.35?' · E maale':''):(b.own?craftBy[b.type].make:boats[b.type].name)+' · '+Math.round(Math.abs(b.speed)*3.6)+' km/h · '+(b.hoist===undefined?'W/S gaas':sailHint())+' · A/D rool · B kiikar'+((b.own||b.tender?off:landingNear(b))?' · E maale':''))
  windDial()
  if(!b)return seldom
})
// B1657: the Purjekas's line: the sails' state and what R does, the wind, and "Vastu tuult" when it cannot sail.
function sailHint(){
  const wv=windNow(),φ=offBow(b.a,wv)
  if(!b.up)return (b.hoist>0?'purjed lähevad alla':'purjed all')+' · W/S mootor · R purjed üles · tuul '+wv.speed.toFixed(0)+' m/s '+windWords(φ)
  if(sailing?.stalled)return 'Vastu tuult! Pööra A/D-ga tuulest eemale · R purjed alla'
  return (b.hoist<1?'purjed lähevad üles':'purjed üleval')+' · R purjed alla · tuul '+wv.speed.toFixed(0)+' m/s '+windWords(φ)
}
onFrame(483,dt=>{if(!w.game&&p.room==='city')draw(dt)})
onFrame(505,()=>b?view():seldom)
onFrame(512,()=>lens())
onUi(459,()=>{for(const m of marks)if(!mapMarks.includes(m))mapMarks.push(m)})
testApi({boats:{get at(){return b},why:sea.why,open:sea,sink:()=>b?.own&&quit(null,true),hoist,berths,wind:()=>windNow(),get sailing(){return sailing},quay,floors:()=>quayFloors(ground),board:(type,id)=>board(type,landings.find(l=>l.id===id)),land,choose:id=>choose(landings.find(l=>l.id===id)),
  binocular,get bino(){return !!G.bino},landings,prison,aegna,water:(x,z)=>town.water(x,z),solids:()=>solids.length,
  marks:()=>mapMarks.map(m=>({label:m.label,color:m.color,icon:m.icon})),
  named:re=>{const n=[];outside.traverse(o=>{if(o.name&&new RegExp(re).test(o.name))n.push(o.name)});return n}}})

// Prison walls and towers are solid on whichever tile holds them.
const seen=new WeakSet()
onFrame(105,()=>{
  if(w.game||!solids.length)return seldom
  for(const t of town.tiles.values()){
    if(seen.has(t))continue
    seen.add(t)
    for(const s of solids)if(Math.round(s.x/300)*300===t.x&&Math.round(s.z/300)*300===t.z)t.solids.push(s)
  }
  return seldom // the next tile wakes it
})
