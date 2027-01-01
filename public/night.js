// B1223, B1224, B1269: the city at night. Street lamps come on one after another at dusk and lay a pool of
// light on the pavement, windows go on and off one by one (lit-windows.js) and the sky glows over the towns.
// Lamps are two instanced meshes. B1210: those nearest the camera, with the lit signs and adverts, light what stands
// round them (near-light.js); where that is off, the one real light, in lamps.js, is lent to the nearest lamp.
// B1542: the petrol stations light up with them: their lit boxes glow (prims-art.js lit) and their forecourts and
// shop fronts get a pool of light from the same mesh as the lamps'.
import {sharer} from './picture-share.js'
import {T,litLevel} from './art.js'
import {litAt,underRoof} from './lit-rules.js'
import {project} from './projection.js'
import {windows,rooms} from './lit-windows.js'
import {roomsOn} from './room-rules.js'
import {carLight} from './car-shine.js'
import {cabinOn} from './car-shine-rules.js'
import {layer,texture,glowTexture,simple,rise as rest,keeper,beams} from './lamps.js'
import {poolsLater,glowsLater} from './effect-view.js'
import {forecast} from './weather.js'
import {now} from './season.js'
import {citySeconds,daylightAt} from './clock.js'
import {own,lampLevel,lampsOut,windowsLit,townGlow,rise,HALO,poolLevel,poolSize,alone,crowd,twinOf,firstOf,FRONT,glowLevel,glowMoved} from './night-rules.js'
import {billboards} from './billboard-rules.js'
import {deep} from './light-rules.js'
import {cover} from './winter.js'
import {adClock} from './ads.js'
import {wet} from './wet.js'
import {pool,drawnOut} from './wet-rules.js'
import {glint} from './wet-reflect.js'
import {slotOf,screenAd,ads,tall} from './ads-rules.js'
import {LAMP,SIGNS,SHIP,CAR,carShare,shineOf} from './near-light-rules.js'
import {stopped,limitOf} from './light-kit-rules.js'
import {beacons,beaconAt} from './light-kit.js' // B2410
import {offer,offerCar,lampsStart,lampsDone} from './near-light.js'
import {fires} from './light-kit.js'
import {signClock} from './shop-signs.js'
import {weekday} from './piro-rules.js'
import {G,onFrame,onSetup,testApi,p,w,net,town,scene,camera,floor} from './game.js'

const towns=[['Tallinn',24.75,59.43,9000,1],['Maardu',25.02,59.47,3000,.3],['Tartu',26.72,58.378,5200,.8],['Narva',28.18,59.376,4200,.6],
  ['Pärnu',24.5,58.385,4200,.6],['Kohtla-Järve',27.27,59.4,4200,.45],['Viljandi',25.59,58.364,2600,.4],['Rakvere',26.36,59.346,2400,.4],
  ['Haapsalu',23.54,58.943,2000,.3],['Kuressaare',22.485,58.253,2200,.32],['Võru',27.0,57.834,2000,.32],['Valga',26.05,57.777,2000,.32],
  ['Paide',25.557,58.886,1700,.28],['Rapla',24.79,59.007,1500,.25],['Jõgeva',26.39,58.747,1500,.25],['Otepää',26.5,58.058,1100,.2]
].map(([name,lon,lat,r,power])=>[name,...project([lon,lat]),r,power])
const warm=new T.Color(0xffc37a),sodium=new T.Color(0xffb45e),cool=new T.Color(0xfff0d6),flat=new T.Euler(0,0,0,'YXZ'),paint=new T.Color(),m4=new T.Matrix4(),at=new T.Vector3(),size=new T.Vector3(),turn=new T.Quaternion()
const glowColor=new T.Color(0xffb766),pools=160,bulbs=160,far=230
const laid=new WeakMap(),facers=billboards()
// B1210: looped: that lamp is among those that light everything round them (near-light.js), so it borrows nothing;
// canopy: it is a petrol station's roof and no lamp.
const under={at:new T.Vector3(),level:0,looped:false,canopy:false}
// B1256: the lit lamps nearest the camera this frame, {x, y, z of the head, level, d metres}, for volfog.js.
export const nearLamps=[]
const glows=Array.from({length:24},()=>({x:0,y:0,z:0,level:0,d:0}))
let grounds=null,heads=null,laying=null,glowing=null,sky=null,count=0,lit=0,next=0,strength=0
onSetup(()=>{
  grounds=layer(texture(64,64,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r*r)**2.2}),pools,'Laternate valgus',true)
  heads=layer(glowTexture(),bulbs,'Laternad')
  laying=poolsLater(grounds.userData.effects,pools,grounds.userData.lies);glowing=glowsLater(heads.userData.effects,bulbs,facers) // B1982
  const geo=new T.SphereGeometry(660,40,10,0,Math.PI*2,Math.PI/2-.62,.74)
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3).setUsage(T.DynamicDrawUsage))
  sky=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
  sky.name='Linna kuma';sky.renderOrder=-1;sky.frustumCulled=false;sky.visible=false;scene.add(sky)
})
// The lamps within `far` of the camera, nearest first: {l, d}, records kept from frame to frame (B1730).
const close=[],spare=[]
// B1716: pool i once more, right after it: the two together light the dark ground up to four times (night-rules.js POOL).
const twin=(m,r,add,c,share=1)=>{
  if(dark<=.02||lit>=pools||twinOf(share)<.02)return
  laying.put(m.elements,r,add,c.multiplyScalar(dark*twinOf(share)));lit++
}
let dark=0
// B1716: the lit signs of the shop fronts near the camera (shop-signs.js), each with its pool's place; looked for twice a
// second, the pools laid from what was found.
const signsOf=new WeakMap(),shining=[]
let shineAt=0
const hue=c=>shineOf(paint.set(c).toArray())
// B1221: a tile's adverts with a light inside (ads.js, ad-sites-rules.js), found once: their place, colours (a screen's
// four, one after another) and the thing they stand on, which a car may knock over. The high ones lay no pool,
// so the ground takes their light in full (foot far below); a box at the kerb would burn it out.
const boardsOf=new WeakMap()
const colourOf=id=>hue(ads[id].colors[0])
function boards(t){
  let list=boardsOf.get(t.ads)
  if(!list)boardsOf.set(t.ads,list=t.ads.flatMap(s=>{
    const kind=s.f?.over?'big':s.kind,K=SIGNS[kind]
    if(!K||!(kind==='big'||kind==='screen'||kind==='light'||kind==='shelter'))return []
    const y0=s.y0??s.y??floor(s.x,s.z)
    return [{x:s.x,y:kind==='big'?s.y+s.f.y:kind==='screen'?y0+s.y+s.h/2:y0+1.5,z:s.z,foot:kind==='light'||kind==='shelter'?y0:-1e3,K,thing:s.thing,s:kind==='screen'?s:null,
      shine:kind==='screen'?s.cycle.map(colourOf):s.tallId!=null?hue(tall[s.tallId].colors[0]):colourOf(s.id)}]
  }))
  return list
}
function put(d,x,y,z,foot,[r,g,b],power,reach,hood){
  const q=offer(d);if(!q)return
  q.x=x;q.y=y;q.z=z;q.foot=foot;q.r=r*power;q.g=g*power;q.b=b*power;q.reach=reach;q.hood=hood;q.dx=q.dy=q.dz=q.half=q.cut=0
  return q
}
// B1210: the lamps first (lit and laid by street(), nearest first), then the signs and the adverts.
const neon={r:0,g:0,b:0},BLUE={colour:[.1,.32,1],power:7,reach:13}
let beaconStep=0
function shineAround(minutes,cam){
  if(!lampsStart(close.length>0||litLevel.value>0||beams.length>0||fires.size>0))return false
  let n=0
  for(let i=0;i<close.length&&n<12;i++){
    const {l,d,seed}=close[i],level=lampLevel(minutes,seed)
    if(level<=0)continue
    const lay=laid.get(l)
    if(!lay)continue
    n++;put(d,l[0],l[1],l[2],lay.m.elements[13]-.14,LAMP.colour,level*LAMP.power*(l[3]?LAMP.wide:1),LAMP.reach,true)
  }
  // B2187: aboard a yacht its own lamps.
  for(const q of G.shipLamps?.()||[])put(Math.hypot(q.x-cam.x,q.z-cam.z),q.x,q.y,q.z,q.foot,[q.r,q.g,q.b],(q.power||SHIP.power)*litLevel.value,q.reach||SHIP.reach,false) // B2278: a hall's high lamps reach further
  for(const q of fires)put(Math.hypot(q.x-cam.x,q.z-cam.z),q.x,q.y,q.z,q.foot,[q.r,q.g,q.b],q.power*(1-daylightAt(minutes)),q.reach,false) // B2394
  const k=litLevel.value,signs=k*Math.min(1,dark*4) // the signs come in with the dark, as their pools do
  if(k>0){
    for(const s of shining){
      const x=s.at.x-cam.x,z=s.at.z-cam.z
      put(Math.sqrt(x*x+z*z)*SIGNS.rank,s.at.x,s.at.y,s.at.z,s.foot,s.shine,s.power*signs,s.reach,false)
      neon.r=s.shine[0];neon.g=s.shine[1];neon.b=s.shine[2]
      glint(s.at.x,s.at.y,s.at.z,s.foot,neon,.6*signs) // B1249: its own colour's streak on the wet road
    }
    for(const t of town.tiles.values()){
      if(!t.built||!t.ads?.length||Math.abs(t.x-cam.x)>150+LAMP.far||Math.abs(t.z-cam.z)>150+LAMP.far)continue
      for(const b of boards(t)){
        const x=b.x-cam.x,z=b.z-cam.z,d=Math.sqrt(x*x+z*z)*SIGNS.rank
        if(d>=LAMP.far||b.thing?.was)continue
        put(d,b.x,b.y,b.z,b.foot,b.s?b.shine[(adClock.value+b.s.phase)%b.shine.length]:b.shine,b.K.power*k,b.K.reach,false)
      }
    }
  }
  // B2410: the blue lights, each from where it turns: on the road, the walls and the cars round it, rising and falling within a few pictures.
  for(const q of beacons){
    if(!beaconAt(q)){q.level=0;continue}
    const on=q.lamps.reduce((n,m)=>n+(m.visible?1:0),0)/q.lamps.length,x=q.at.x-cam.x,z=q.at.z-cam.z,d=Math.sqrt(x*x+z*z)
    q.level+=(on-q.level)*Math.min(1,beaconStep*14)
    if(q.level<.02||d>=LAMP.far||k<=0)continue
    put(d,q.at.x,q.at.y+.3,q.at.z,-1e3,BLUE.colour,BLUE.power*q.level*k,BLUE.reach,false)
    neon.r=BLUE.colour[0];neon.g=BLUE.colour[1];neon.b=BLUE.colour[2];glint(q.at.x,q.at.y,q.at.z,NaN,neon,.8*q.level*k)
  }
  return true // B2410: the cars' follow (carLights)
}
// B2410: what stands in a car's headlights, once lamps.js has them for this picture (505).
const coming=[]
function shineOn(b,power,reach,share){
  const q=offerCar(share);if(!q)return
  q.x=b.x;q.y=b.y;q.z=b.z;q.foot=b.foot;q.r=b.colour.r*power;q.g=b.colour.g*power;q.b=b.colour.b*power;q.reach=reach
  q.dx=b.dx;q.dy=b.dy;q.dz=b.dz;q.half=Math.hypot(b.sx,b.sz);q.cut=b.cut
}
onFrame(505.5,()=>{
  coming.length=0;for(const b of beams)if(!b.own)coming.push(b) // nearest first, as lamps.js has them
  const limit=limitOf(coming,CAR.most,CAR.near)
  for(const b of coming){
    const share=carShare(b.d,limit);if(!share)break
    if(b.free>0)shineOn(b,b.level*CAR.power*share*b.free,CAR.reach,share)
    if(b.free<1)shineOn(b,b.level*CAR.power*share*(1-b.free),stopped(CAR.reach,b.far),0)
  }
  lampsDone()
})
function shopFronts(cam){
  const now=performance.now()
  if(now>=shineAt){
    shineAt=now+500;shining.length=0
    for(const t of town.tiles.values()){
      if(!t.built||Math.abs(t.x-cam.x)>150+FRONT.far||Math.abs(t.z-cam.z)>150+FRONT.far)continue
      let own=signsOf.get(t.g)
      if(!own){
        const list=t.g.getObjectByName('shop signs')?.userData.signs||[]
        own=list.filter(s=>s.glow!=='none'&&!s.roof).map(s=>{
          const x=s.x+s.nx*FRONT.at,z=s.z+s.nz*FRONT.at,y=floor(x,z)
          const K=SIGNS[s.glow]
          return {x,z,d:0,at:{x:s.x+s.nx*SIGNS.out,y:s.y-.3,z:s.z+s.nz*SIGNS.out},foot:y,shine:hue(s.colour),power:K.power,reach:K.reach,rise:null,m:new T.Matrix4().compose(new T.Vector3(x,y+.15,z),new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,Math.atan2(s.nx,s.nz),0,'YXZ')),new T.Vector3(FRONT.long,FRONT.out*2,1))}
        })
        signsOf.set(t.g,own)
      }
      for(const s of own){s.d=Math.hypot(s.x-cam.x,s.z-cam.z);if(s.d<FRONT.far)shining.push(s)}
    }
    shining.sort((a,b)=>a.d-b.d);shining.length=Math.min(shining.length,FRONT.most)
  }
  for(const s of shining){
    if(lit>=pools)return
    // Laid on the ground once: neither the sign nor its pavement moves.
    s.rise??=rest(s.m)
    laying.put(s.m.elements,s.rise,.15/s.m.elements[9],paint.copy(warm).multiplyScalar(FRONT.level*dark*litLevel.value*clear(s,cam)));lit++
  }
}
const clear=(s,cam)=>Math.max(0,Math.min(1,(FRONT.far-Math.hypot(s.x-cam.x,s.z-cam.z))/30))*(1-.6*cover.snow.value)
// B1982: the lamps that can be within `far` before the camera has gone STRAY metres: all of nine tiles' were measured for
// every picture. Looked up anew twice a second, or once the lamps themselves are others.
const STRAY=12,about=[]
let aboutAt=-1,aboutOf=-1,camX=NaN,camZ=NaN,meX=NaN,meZ=NaN
function lampsAbout(cam){
  let n=town.ground||0
  for(const t of town.tiles.values())if(t.lamps)n+=t.lamps.length
  if(n===aboutOf&&G.elapsed>=aboutAt&&G.elapsed<aboutAt+.5&&Math.abs(cam.x-camX)<STRAY&&Math.abs(cam.z-camZ)<STRAY&&Math.abs(p.x-meX)<STRAY&&Math.abs(p.z-meZ)<STRAY)return
  aboutOf=n;aboutAt=G.elapsed;camX=cam.x;camZ=cam.z;meX=p.x;meZ=p.z;about.length=0
  const reach=far+STRAY*1.5
  for(const t of town.tiles.values())if(t.lamps&&Math.abs(t.x-p.x)<150+far&&Math.abs(t.z-p.z)<150+far)for(let i=0;i<t.lamps.length;i++){
    const l=t.lamps[i],x=l[0]-cam.x,z=l[2]-cam.z,d=x*x+z*z
    if(d<reach*reach){const o=spare[about.length]??={l:null,d:.5,seed:.5,level:.5};o.l=l;o.seed=own(l[0],l[2]);o.d=Math.sqrt(d);about.push(o)}
  }
  about.sort((a,b)=>a.d-b.d)
}
// B1982: put in order again by their distance now: a step or two for each, without a call for every pair.
function inOrder(list){
  for(let i=1;i<list.length;i++){
    const o=list[i],d=o.d;let k=i-1
    while(k>=0&&list[k].d>d){list[k+1]=list[k];k--}
    list[k+1]=o
  }
}
// How far the other lamps of the list within reach of lamp l are, those over or under it left out.
const gaps=[],LAYS=2,laysTurn=sharer(.4)
function others(list,l,reach){
  gaps.length=0
  for(let i=0;i<list.length;i++){
    const o=list[i].l;if(o===l||Math.abs(o[1]-l[1])>=4)continue
    const d=Math.hypot(o[0]-l[0],o[2]-l[2]);if(d<reach)gaps.push(d)
  }
  return gaps
}
// The glow round the head of a lamp of the list and its streak; whether it is lit at all, how much is in o.level. B1982: by itself,
// so that the small functions it calls are built into it: in the long one below each fraction given to them was an object.
function head(o,minutes,cam){
  const l=o.l,d=o.d,x=l[0],y=l[1],z=l[2],level=o.level=lampLevel(minutes,o.seed)
  if(level<=0)return false
  const fade=Math.min(1,(far-d)/60),s=HALO.size*(1+d*HALO.grow)
  // B1736: a path's lantern glows through its glass, before it. B2410: a street lamp's too, along the line to the eye, or its glass cuts the glow in half.
  const up=cam.y-y,out=l[4]?l[4]/Math.max(1,d):.35/Math.max(1,Math.sqrt(d*d+up*up))
  glowing.put(x+(cam.x-x)*out,y-.02+(l[4]?0:up*out),z+(cam.z-z)*out,s,paint.copy(warm).multiplyScalar(level*fade*HALO.level));count++
  if(nearLamps.length<glows.length){const g=glows[nearLamps.length];g.x=x;g.y=y;g.z=z;g.level=level;g.d=d;nearLamps.push(g)}
  glint(x,y,z,undefined,warm,level) // B1262: its streak on a wet road
  return true
}
function street(minutes){
  dark=deep(daylightAt(minutes))
  under.level=0;under.canopy=false;nearLamps.length=0
  const list=close,cam=camera.position
  list.length=0
  if(!lampsOut(minutes)){
    lampsAbout(cam)
    for(let i=0;i<about.length;i++){const o=about[i],x=o.l[0]-cam.x,z=o.l[2]-cam.z;o.d=Math.sqrt(x*x+z*z)}
    inOrder(about) // nearly so from the last picture
    for(let i=0;i<about.length&&about[i].d<far;i++)list.push(about[i])
  }
  facers.turn(camera.quaternion)
  let nearest=9,fresh=0
  for(let i=0;i<list.length;i++){
    const l=list[i].l,x=l[0]-p.x,z=l[2]-p.z,d=Math.sqrt(x*x+z*z)
    if(d<nearest){nearest=d;under.at.set(l[0],l[1],l[2]);under.level=lampLevel(minutes,list[i].seed)*Math.min(1,(9-d)/3)}
  }
  G.streetLight=under
  const most=(simple()?28:56)*(dark>.02?2:1),g=wet.gloss.value
  // B1244: on a wet street a lamp's pool shines brighter and is drawn out towards the viewer, as its reflection is.
  sheen=pool(wet.state.value.x*Math.min(g.x,g.y),dark);long=outdrawn(wet.state.value.x*Math.min(g.x,g.y),dark)
  const bright=poolLevel(cover.snow.value,dark) // B1641: milder on snow (night-rules.js)
  forecourts(litAt(minutes),cam,most)
  for(let i=0;i<list.length;i++){
    const o=list[i]
    if(count>=bulbs||!head(o,minutes,cam)||lit>=most||o.d>150)continue
    const {l,d,level}=o,x=l[0],z=l[2]
    // Laid on the slope of the ground under the lamp.
    // Asking for the ground is slow, so each lamp remembers it for a few seconds.
    let lay=laid.get(l)
    // B1982: a few in a picture, the nearest first: driving, several came within reach at once and their ground cost 3 ms. One
    // whose turn it is not yet keeps the pool it has; a new one over 60 m off lights the ground a few pictures later.
    // (And only when the picture has room for it: picture-share.js.)
    if((!lay||G.elapsed>lay.until)&&(!lay&&d<60||fresh<LAYS&&laysTurn.may())){
      fresh++;const since=performance.now()
      const r=5,ex=(floor(x+r,z)-floor(x-r,z))/(2*r),ez=(floor(x,z+r)-floor(x,z-r))/(2*r)
      size.set(-ex,1,-ez).normalize();turn.setFromUnitVectors(at.set(0,0,1),size)
      lay={m:new T.Matrix4().compose(at.set(x,floor(x,z)+.14,z),turn,size.set(poolSize(dark,l[3]),poolSize(dark,l[3]),1)),share:alone(others(list,l,crowd(l[3])),crowd(l[3])),until:G.elapsed+4+own(z,x)*3,keep:lay?.keep??keeper(),wet:lay?.wet,way:NaN,stretch:0};laysTurn.done(performance.now()-since);lay.keep.fixed=false;laid.set(l,lay)
    }
    if(!lay)continue
    if(l[5])continue // B1782: over a bridge's narrow deck a pool would hang in shreds; the lamp still lights what is round it
    const mine=x===under.at.x&&z===under.at.z&&!simple()&&!under.looped?1-.45*under.level:1
    let m=lay.m
    if(long.stretch>1.01){
      const way=turned(m,cam)
      if(way!==lay.way||long.stretch!==lay.stretch){
        (lay.wet??=new T.Matrix4()).copy(drawn(m,way,long));lay.way=way;lay.stretch=long.stretch;lay.keep.fixed=false
      }
      m=lay.wet
    }else if(lay.way===lay.way){lay.way=NaN;lay.keep.fixed=false}
    const r=rest(m,undefined,lay.keep),add=.14/m.elements[9] // B1641: on the ground corner by corner (lamps.js)
    lay.keep.fixed=true
    laying.put(m.elements,r,add,paint.copy(warm).lerp(sodium,dark).multiplyScalar(level*Math.min(1,(150-d)/40)*bright*mine*sheen.boost*(1-(1-firstOf(lay.share))*dark)));lit++
    twin(m,r,add,paint,lay.share)
  }
  if(dark>.02&&!simple())shopFronts(cam);else shining.length=0
  under.looped=shineAround(minutes,cam)&&!under.canopy
}
// The pool laid by m, stretched along the line from it to the camera and moved towards it (wet-rules.js pool).
// B1982: that line in steps of five degrees: a pool is laid on the ground anew (lamps.js lie) only when it turns, and not
// each of them in every picture of a ride.
const turns=36/Math.PI
const stretched=new T.Matrix4(),moved=new T.Matrix4()
const outdrawn=drawnOut()
let sheen=pool(0),long=sheen
const turned=(m,cam)=>Math.round(Math.atan2(cam.x-m.elements[12],cam.z-m.elements[14])*turns)/turns
function drawn(m,way,{stretch,shift}){
  const e=m.elements,cx=e[12],cz=e[14],u=Math.sin(way),v=Math.cos(way),k=stretch-1
  // Scale by stretch along (u,v) about the pool's centre, then move it shift metres towards the camera.
  stretched.set(1+k*u*u,0,k*u*v,0, 0,1,0,0, k*u*v,0,1+k*v*v,0, 0,0,0,1)
  moved.makeTranslation(cx+u*shift,0,cz+v*shift).multiply(stretched)
  return m4.makeTranslation(-cx,0,-cz).premultiply(moved).multiply(m)
}
// The pools of the stations near by come first: they are few and wide. Under a canopy with no lamp near, the
// canopy's lights borrow the real light (lamps.js) as a lamp would.
function forecourts(level,cam,most){
  if(level<=0)return
  for(const t of town.tiles.values())for(const f of t.forecourts||[]){
    const d=Math.hypot(f.x-cam.x,f.z-cam.z)
    if(d>200||lit>=most)continue
    if(f.roof&&!under.level){
      const c=Math.cos(f.a),s=Math.sin(f.a),dx=p.x-f.x,dz=p.z-f.z
      if(underRoof(dx*c-dz*s,dx*s+dz*c,...f.roof)){under.at.set(f.x,f.y+4.8,f.z);under.level=level;under.canopy=true}
    }
    if(!f.pool){ // B1982: it stands still, on ground as flat as itself
      flat.set(-Math.PI/2,f.a,0)
      const m=new T.Matrix4().compose(at.set(f.x,f.y+.16,f.z),turn.setFromEuler(flat),size.set(f.l,f.w,1))
      f.pool={m,r:rest(m,()=>f.y),add:.16/m.elements[9]}
    }
    const {m,r,add}=f.pool
    laying.put(m.elements,r,add,paint.copy(cool).multiplyScalar(level*Math.min(1,(200-d)/50)*(f.roof?.17:.14)*(1+2.5*dark*(1-cover.snow.value))));lit++ // milder: the pool adds on top of snow in winter
    twin(m,r,add,paint)
  }
}
let roomForce=null // B1282: a test's or a debug page's on/off for the rooms, null to follow the setting
const glowed={x:NaN,z:NaN,cloud:0,level:0}
function glow(night){
  const seconds=citySeconds(net.now(),net.epoch),cloud=forecast(seconds,now.season).cloud,level=glowLevel(night,deep(1-night))
  if(!glowMoved(glowed,camera.position.x,camera.position.z,cloud,level))return
  const {position,color}=sky.geometry.attributes,known=new Map()
  strength=0
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i),flatLength=Math.hypot(x,z)||1,key=Math.round(Math.atan2(x,z)*100)
    if(!known.has(key))known.set(key,townGlow(x/flatLength,z/flatLength,camera.position.x,camera.position.z,towns,cloud))
    const v=known.get(key)*rise(y/660,cloud)*level;strength=Math.max(strength,v)
    color.setXYZ(i,glowColor.r*v,glowColor.g*v,glowColor.b*v)
  }
  color.needsUpdate=true
}
onFrame(504,dt=>{
  beaconStep=dt
  if(!sky)return
  count=lit=0;laying.clear();glowing.clear()
  const city=!w.game&&p.room==='city',night=city?1-daylightAt(G.minutes):0
  const share=city?windowsLit(G.minutes):{home:0,shop:0,office:0}
  windows.home.value=share.home;windows.shop.value=share.shop;windows.office.value=share.office
  rooms.on.value=+(roomForce??roomsOn(G.quality)) // B1282: the rooms behind the glass, off on the low graphics setting
  carLight.carCabin.value=+cabinOn(G.quality) // B1245: into the cars, on the sharpest setting only
  litLevel.value=city?litAt(G.minutes):0
  adClock.value=slotOf(citySeconds(net.now(),net.epoch)) // B1617: the screens' advert of the moment
  if(city)signClock(G.minutes,weekday(net.now(),net.epoch)) // B1280: the shops' AVATUD and SULETUD stickers
  if(city)street(G.minutes);else{under.level=0;nearLamps.length=0;lampsStart(false);lampsDone()}
  laying.done();glowing.done()
  for(const mesh of [heads,grounds]){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;for(const a of mesh.userData.lies)a.needsUpdate=true}
  sky.visible=night>.02
  if(!sky.visible)return
  sky.position.copy(camera.position)
  // The glow changes slowly: twice a second is enough.
  if(G.elapsed>=next){next=G.elapsed+.5;glow(night)}
})
testApi({night:{rooms:v=>{roomForce=v??null;return rooms.on.value},get lamps(){return count},get pools(){return lit},get under(){return under.level},get sky(){return sky.visible?strength:0},windows,far:()=>close.length}})
