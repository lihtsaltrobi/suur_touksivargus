// B1225: headlamps with a pool of light on the road, tail lamps and brighter brake lamps for traffic,
// players, buses and trams. Everything is drawn with two instanced meshes, so a full street costs two draw
// calls; only the player's own vehicle has a real light, and not on phones or slow devices. Rules: lamp-rules.js.
import {T} from './art.js'
import {registerEffects,poolsLater,glowsLater} from './effect-view.js'
import {setLight,noteLamps,lampClock} from './car-shine.js'
import {lampState} from './car-shine-rules.js'
import {SOURCES,BEAMS,warm,past,hide,hides,stopsAt,fadeTo,turnOver,limitOf} from './light-kit-rules.js' // B2410
import {daylightAt} from './clock.js'
import {spots,shown,pools,far,fresh,brake,glow,facing,pool,sluggish,pace,darkSpot,BEAM,beamLevel,beamGain,headGlow,HEAD,nearGlow,behindGlow,glare,tailSize,FRONT_GLOW,GRID,COVER,samples,overGround,groundNear,memory,RELAY,split,FAR,LONE,lone,stub,reach,twin,WINK,faceAt} from './lamp-rules.js'
import {cabBody} from './cab-body.js'
import {deep} from './light-rules.js'
import {cover} from './winter.js'
import {G,onFrame,onSetup,testApi,p,w,town,scene,camera,floor,playerOf} from './game.js'
import {decal} from './road-layers.js'
import {lit} from './glass-rules.js'
import {dentsOf} from './dents.js'
import {bentTo,placeOn,beamRecord,beamOn,torches} from './light-kit.js' // B2410
import {wet} from './wet.js'
import {pool as wetPool} from './wet-rules.js'
import {glint} from './wet-reflect.js'
import {billboards} from './billboard-rules.js'
import {known} from './light-list.js'
import {parkedRow} from './parked-table.js'
import {raises} from './standing.js'

const facers=billboards()
const white=new T.Color(0xfff1cf),red=new T.Color(0xff2a1c),amber=new T.Color(0xff9a14),paint=new T.Color()
const hues=Object.fromEntries(Object.entries(SOURCES).map(([k,s])=>[k,new T.Color().fromArray(s.colour)])) // B2410: the light of a bulb, a projector …
const at=new T.Vector3(),out=new T.Vector3(),size=new T.Vector3(),turn=new T.Quaternion(),flat=new T.Euler(0,0,0,'YXZ')
// B1256: the headlights of the nearest vehicles this frame, for volfog.js (their light in mist and rain) and night.js (on walls and
// people). B2410: one record for the two of a vehicle: x, y, z midway between them, sx, sy, sz from there to the one on the right (0: a single
// lamp, or the one left whole), so that light can begin at each (light-kit-rules.js placesOf); dx, dy, dz ahead, cut: the sine over which a low beam
// ends, level, colour, foot: the road's height there, own: the player's, who has a real light, d metres.
export const beams=[]
const ways=Array.from({length:12},beamRecord)
const nose={size:0,grow:0,level:1} // B1716: this frame's glow round a headlight
let halos=null,roads=null,patches=null,tails=null,glows=null,laid=null,alone=null,rears=null,beam=null,tired=false,mean=.016,states=new Map(),count=0,puddles=0,night=0,listed=0,road=0
export function texture(width,height,value){
  const c=document.createElement('canvas');c.width=width;c.height=height
  const ctx=c.getContext('2d'),img=ctx.createImageData(width,height)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const v=Math.round(255*value((i+.5)/width*2-1,(j+.5)/height*2-1)),k=(j*width+i)*4
    img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255
  }
  ctx.putImageData(img,0,0)
  return new T.CanvasTexture(c)
}
// A lamp's glow: its brightness as seen on the screen, so the picture is sRGB (lamp-rules.js glare).
export function glowTexture(size=128,q){
  const map=texture(size,size,(x,y)=>glare(Math.hypot(x,y),q));map.colorSpace=T.SRGBColorSpace
  return map
}
// A glow (offset false): added to what is behind it, so it lightens the sky, the road and fog alike and never darkens.
// A pool of light on the ground (offset true, B1641): what is under it is multiplied by 1 + the pool, so it is lit as
// a surface is, by what it sends back (lamp-rules.js BEAM), and the pool is laid on the ground corner by corner
// (GRID, lie()); a polygon offset past the road's top layer (B1610, road-layers.js) of one pixel's slope, no more.
// B1742: the pools multiply what is drawn already, so they come before everything that adds light of its own (the glows here,
// the wet road's streaks, wet-reflect.js: 3). Drawn after the streaks, they made them up to four times as bright.
export const POOLS=2.5
export function layer(map,max,name,offset){
  const geo=offset?new T.PlaneGeometry(1,1,GRID,GRID):new T.PlaneGeometry(1,1)
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false,toneMapped:false,
    ...offset?{blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal}:{blending:T.AdditiveBlending}})
  const mesh=new T.InstancedMesh(geo,material,max),lies=[]
  if(offset){
    for(let j=0;j<=GRID;j++){const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);geo.setAttribute('lie'+j,a);lies.push(a)}
    // Corner (i, j) rises lie_j[i] along the pool's own up (its local z, the ground's normal).
    material.onBeforeCompile=sh=>{
      sh.vertexShader='attribute vec4 lie0,lie1,lie2,lie3;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        {float i=floor((position.x+.5)*${GRID}.+.5),j=floor((position.y+.5)*${GRID}.+.5);
        transformed.z+=dot(j<.5?lie0:j<1.5?lie1:j<2.5?lie2:lie3,vec4(equal(vec4(i),vec4(0,1,2,3))));}`)
    }
    material.customProgramCacheKey=()=>'b1641-pool'
  }
  mesh.userData.lies=lies
  mesh.setColorAt(0,paint.set(0));mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=offset?POOLS:3;mesh.name=name
  mesh.userData.effects=registerEffects(mesh,...lies)
  scene.add(mesh);return mesh
}
// The ground's height, asked once per metre square and kept until the ground changes (floor is slow).
// B1837: all of it was forgotten every 5 s, and at once past 20000 squares, which the lamps round Viru väljak alone need:
// every second or so one frame of the night asked for the ground 19000 times. Now it is looked at every 5 s whether the
// city's ground has changed (city.js walls.ground) or the player went into or out of a house (floor()); then the pools
// already laid are laid anew a few a frame (RELAY) and keep their old rises until their turn.
// B1982: a table of 256 by 256 metre squares, the square x,z in the place of its last eight bits each: every car's pool asks
// for some 200 squares in every picture, and looking each up in a Map took longer than all the rest of laying it.
const SIDE=256,NONE=-0x80000000,squares=new Int32Array(SIDE*SIDE*2).fill(NONE),heights=new Float64Array(SIDE*SIDE)
let heightsAt=0,ground,indoor,age=0,relaid=0,relaidAt=-1
// B1982: all squares were forgotten whenever any tile was built, and while driving one is built every few seconds: only those of the
// new tiles are now, and only the pools that reach there are laid anew. whole: the age at which all was forgotten last;
// news: {x, z, age} of the tiles since.
const REACH=24,news=[],stats={laid:0,forgot:0} // metres from a pool's middle to its furthest corner, at most
let whole=0,heard=0
function forget(){
  const now=town?.ground,n=now-ground,inside=indoor!==G.indoor
  ground=now;indoor=G.indoor;age++;stats.forgot++
  // Counts that do not fit each other: not the city's own ground.
  if(inside||!(n>0&&n<=64&&n===raises.n-heard)){heard=raises.n;whole=age;news.length=0;squares.fill(NONE);return}
  for(;heard<raises.n;heard++){
    const x=raises.x[heard&63],z=raises.z[heard&63]
    if(news.some(t=>t.x===x&&t.z===z&&t.age===age))continue
    news.push({x,z,age})
    for(let k=0;k<squares.length;k+=2)if(Math.abs(squares[k]-x)<152&&Math.abs(squares[k+1]-z)<152)squares[k]=NONE
  }
  while(news.length>32)whole=news.shift().age
}
// Whether the ground round x,z has become another since that age.
function moved(since,x,z){
  if(since<whole)return true
  for(let i=news.length-1;i>=0&&news[i].age>since;i--)if(Math.abs(news[i].x-x)<150+REACH&&Math.abs(news[i].z-z)<150+REACH)return true
  return false
}
function groundAt(x,z){
  const i=Math.round(x),j=Math.round(z),k=(i&SIDE-1)*SIDE+(j&SIDE-1)
  if(squares[k*2]===i&&squares[k*2+1]===j)return heights[k]
  const h=heights[k]=floor(x,z)
  squares[k*2]=i;squares[k*2+1]=j
  return h
}
// B1643: the corner rises of a pool already laid with the same matrix on the cached ground (a street lamp's pool
// stays put for seconds), and the sample lattice they are worked out from.
const covered=memory(2000),rises=new Float64Array((GRID*COVER.most+1)**2),hundredths=new Float64Array(16)
const same=(a,b)=>{for(let k=0;k<16;k++)if(a[k]!==b[k])return false;return true}
// B1641: lays pool i of mesh (a layer() with offset), placed by matrix m, on the ground: each grid corner rises or
// sinks to lift metres over the ground under it (height(x,z), the ground by default).
// B1643: over the highest ground anywhere in its cells, not only at its corners (lamp-rules.js overGround).
// B1982: keep: a record of the caller's own for this one pool (keeper()), instead of a place in the memory of them all, which
// a moving car's pool filled with lays nobody asked for again. keep.fixed: m is untouched since the last time.
export const keeper=()=>({r:null,at:new Float64Array(16).fill(NaN),age:-1,fixed:false})
export function lie(mesh,i,m,lift,height=groundAt,keep=null){
  const lies=mesh.userData.lies,r=rise(m,height,keep),add=lift/m.elements[9]
  for(let j=0;j<=GRID;j++){
    const a=lies[j].array
    for(let k=0;k<=GRID;k++)a[i*4+k]=r?r[j*(GRID+1)+k]+add:0
  }
}
// B1982: the rises alone, for a pool that is written once the view is known (effect-view.js poolsLater); to each is added the lift
// over m's own rise (m.elements[9]). null: too steep to be laid.
export function rise(m,height=groundAt,keep=null){
  const now=performance.now()
  if(now-heightsAt>5000){
    heightsAt=now
    if(ground!==town?.ground||indoor!==G.indoor)forget()
  }
  const e=m.elements
  const ny=e[9] // a unit along local z moves a corner this much up
  if(Math.abs(ny)<=.2)return null
  let key=null,r=null
  if(keep){
    let kept=!!keep.r
    if(!kept||!keep.fixed)for(let k=0;k<16;k++){const v=Math.round(e[k]*100);if(keep.at[k]!==v){keep.at[k]=v;kept=false}}
    if(kept){
      if(relaidAt!==G.elapsed){relaidAt=G.elapsed;relaid=0}
      if(keep.age!==age&&!moved(keep.age,e[12],e[14]))keep.age=age
      if(keep.age===age||relaid++>=RELAY)r=keep.r
    }
  }else if(height===groundAt){
    // B1730: a number made of the matrix's hundredths finds the pool, and they themselves tell whether it is that one.
    key=0;for(let k=0;k<16;k++){const v=hundredths[k]=Math.round(e[k]*100);key=Math.imul(key,31)+v|0}
    const kept=covered.get(key)
    if(kept&&same(kept.at,hundredths)){
      if(relaidAt!==G.elapsed){relaidAt=G.elapsed;relaid=0}
      if(kept.age!==age&&!moved(kept.age,e[12],e[14]))kept.age=age
      if(kept.age===age||relaid++>=RELAY)r=kept.r
    }
  }
  if(!r){
    stats.laid++
    const su=samples(Math.hypot(e[0],e[1],e[2])),sv=samples(Math.hypot(e[4],e[5],e[6])),W=GRID*su+1,H=GRID*sv+1
    const moves=height===groundAt&&keep&&!keep.fixed,own=height===groundAt&&!moves // B1982: read here where the square is known: every answer of a call was a number of its own in the memory
    for(let row=0;row<H;row++)for(let col=0;col<W;col++){
      const x=col/(W-1)-.5,y=row/(H-1)-.5,wx=e[0]*x+e[4]*y+e[12],wy=e[1]*x+e[5]*y+e[13],wz=e[2]*x+e[6]*y+e[14]
      if(own){
        const u=Math.round(wx),v=Math.round(wz),q=(u&SIDE-1)*SIDE+(v&SIDE-1)
        if(squares[q*2]===u&&squares[q*2+1]===v){rises[row*W+col]=(heights[q]-wy)/ny;continue}
      }
      rises[row*W+col]=((moves?groundNear(groundAt,wx,wz):height(wx,wz))-wy)/ny
    }
    r=overGround(rises,su,sv,keep?.r??undefined)
    if(keep){keep.r=r;keep.age=age}
    else if(key!==null)covered.set(key,{at:hundredths.slice(),r,age})
  }
  return r
}
// B1984: main.js calls it before the welcome screen, so the programs made there are
// the ones the game draws with.
export function headlamp(){
  if(!matchMedia('(pointer:coarse)').matches){
    // Always in the scene and dark by day: adding a light later would rebuild every material at once. B1837: so would
    // taking it away, which a slow pace did: some 40 programs anew, several cores busy for ten seconds, on the very
    // computers that were slow. Now it stays there dark, and a dark one costs a pixel one comparison (darkSpot below).
    beam=known(new T.SpotLight(0xfff1cf,0,70,.6,.9,.35));scene.add(beam,beam.target)
  }
}
T.forWebGL(({ShaderChunk:C})=>{
  C.lights_fragment_begin=darkSpot(C.lights_fragment_begin)
  C.lights_pars_begin=twin(C.lights_pars_begin) // B2267
})
onSetup(()=>{
  halos=layer(glowTexture(),shown*4,'Autotuled')
  roads=layer(texture(64,128,(x,y)=>pool(x,(1-y)/2)),pools*2,'Valgusvihud',true)
  // B2267: a patch for each lamp of the vehicles near by, and one for each tail lamp and indicator (lamp-rules.js lone, stub).
  patches=layer(texture(64,128,(x,y)=>lone(x,(1-y)/2)),pools*4,'Laternalaigud',true)
  tails=layer(texture(48,48,(x,y)=>stub(x,(1-y)/2)),pools*4,'Tagatulelaigud',true)
  alone=poolsLater(patches.userData.effects,pools*4,patches.userData.lies);rears=poolsLater(tails.userData.effects,pools*4,tails.userData.lies)
  glows=glowsLater(halos.userData.effects,shown*4,facers);laid=poolsLater(roads.userData.effects,pools*2,roads.userData.lies)
})
// B1616: a taxi's lamps are where its own body has them.
const kindOf=(type,police,taxi,color)=>police?type==='Van'?'PatrolVan':'Patrol':taxi&&type==='Car'&&cabBody(color)||type
// Everything with an engine running: {id, o the drawn group at pos, back its last section, kind, speed, wear}.
// B1730: one list and its records, filled anew by each call, so read it at once and keep neither.
// B1837: eight modules ask each frame: it is made for the first of them that comes after the actors have moved (471) and
// serves until then in the next frame. B1674: also the resolve of the picture (taa-movers.js) and lately() use that one.
let madeAt=-1
onFrame(471,()=>{madeAt=-1})
const running=[],engines=[]
// B1982: those within CLOSE metres of the camera or the player (lamp-rules.js split), and the others. Five modules look no further than that.
const JUMP=6,beside=[],beyond=[],stood={x:NaN,z:NaN}
function engine(id,type,o,pos,kind,speed,wear,lamps,me,player,back,half){
  const n=running.length,v=engines[n]??={}
  v.id=id;v.type=type;v.o=o;v.pos=pos;v.kind=kind;v.speed=speed;v.wear=wear;v.lamps=lamps;v.me=me;v.player=player;v.back=back;v.half=half
  running.push(v)
}
export const nightNow=()=>night
export function driven(){
  if(madeAt===G.elapsed)return running
  madeAt=G.elapsed
  running.length=0
  for(const c of town.about.cars)if(!c.stolen&&c.actor.visible&&c.actor.position.y>-50)
    engine(c.id,c.type,c.actor,c.actor.position,kindOf(c.type,c.police||c.mupo,c.taxi,c.color),c.speed,0,c.lamps||0)
  for(const o of town.about.walkers)if(o.mount&&o.actor.visible&&!o.actor.userData.unseen) // B1393
    engine(o.id,o.mount.type,o.actor,o.actor.position,o.mount.type,o.mount.speed,0)
  for(const [id,o] of G.actors){
    const q=playerOf(id)
    if(q?.ride&&q.room==='city'&&spots[q.ride])engine(id,q.ride,o.bike||o,o.position,kindOf(q.ride,q.patrol||q.mupo,q.cab,q.color),q.speed||0,q.wear||0,q.lamps||0,id==='me',true)
  }
  for(const [id,{o,r}] of G.rolled)if(spots[r.type])engine('roll:'+id,r.type,o,o.position,kindOf(r.type,r.police||r.mupo,r.taxi,r.color),r.v,r.wear||0,r.lamps||0) // B1809
  for(const v of town.transit.live)
    engine(v.id,v.kind===4?'':'Bus',v.parts[0],v.parts[0].position,v.k.lamps||(v.kind===4?'tram':v.k.build?'coach':'bus'),v.speed,0,undefined,undefined,undefined,v.parts.at(-1),v.k.lamps?0:v.k.build?v.k.length/2:0)
  // What is gone may go: the records left over hold on to nothing.
  for(let i=running.length;i<engines.length&&engines[i].o;i++)engines[i].o=engines[i].pos=engines[i].back=null
  const c=camera.position;stood.x=c.x;stood.z=c.z;beside.length=beyond.length=0
  split(running,c,p,beside,beyond)
  return running
}
// Those that somebody who looks CLOSE less a few metres far at most has to go through; all of them just after a cut.
export function drivenNear(){
  const all=driven(),c=camera.position
  return Math.abs(c.x-stood.x)>JUMP||Math.abs(c.z-stood.z)>JUMP?all:beside
}
export const drivenFar=()=>{driven();return beyond}
// B1674: the last frame's list, for one that comes before the actors have moved and goes by where things were drawn last
// anyway (skids.js); a new one when there was none a moment ago.
export const lately=()=>madeAt>=0&&G.elapsed-madeAt<.2?running:driven()
// B1982: of those the ones close by, as drivenNear().
export function latelyNear(){
  const all=lately(),c=camera.position
  return Math.abs(c.x-stood.x)>JUMP||Math.abs(c.z-stood.z)>JUMP?all:beside
}
// B2410: what stands in the way of the headlights of v, at [±x,y,-nose]: [1] of the right one, [0] of the left (light-kit-rules.js hides). Without it
// a car behind one's own shone through it and burnt the road before its bonnet white.
const before=[past({}),past({})]
// The cars parked near by, gathered now and then: they stand still, and far off nobody sees what a beam meets.
const still=[];let stillAt=-9
function gather(){
  if(G.elapsed>=stillAt&&G.elapsed<stillAt+.5)return
  stillAt=G.elapsed;still.length=0;const c=camera.position
  for(const t of town.tiles.values())if(t.standing?.length&&Math.abs(t.x-c.x)<230&&Math.abs(t.z-c.z)<230){
    const row=parkedRow(t)
    for(let i=0;i<row.ground&&still.length<160;i++)if(Math.abs(row.x[i]-c.x)<70&&Math.abs(row.z[i]-c.z)<70&&row.cars[i].is!=='taken')still.push(row.cars[i])
  }
}
// One thing in the way: at (dx, dz) from the lamps' car, along (c) and across (s) its way, half as long and half as wide as said.
function stops(x,nose,fx,fz,dx,dz,above,c,s,long,wide,most){
  const along=dx*fx+dz*fz;if(along<0||along>60||Math.abs(above)>3.5)return
  const gap=along-nose-c*long-s*wide,aside=dz*fx-dx*fz,half=c*wide+s*long
  if(Math.abs(aside)>half+2.5)return
  for(const side of BOTH){const share=most*hides(gap,aside-side*x,half,above);if(share)hide(before[side>0?1:0],share,gap)}
}
function inWay(v,x,nose){
  past(before[0]);past(before[1]);if(v.d>75||!x)return
  gather()
  const e=v.o.matrixWorld.elements,k=1/(Math.hypot(e[8],e[10])||1),fx=-e[8]*k,fz=-e[10]*k
  for(const u of list){
    if(u===v)continue
    const q=faceAt(u.kind),g=u.o.matrixWorld.elements,m=1/(Math.hypot(g[8],g[10])||1),c=Math.abs(fx*g[8]+fz*g[10])*m,s=Math.abs(fx*g[10]-fz*g[8])*m
    // A motorcycle and its rider let light past on both sides, a bicycle most of it.
    const thin=!q.front.at[0];stops(x,nose,fx,fz,u.pos.x-v.pos.x,u.pos.z-v.pos.z,u.pos.y-v.pos.y,c,s,Math.abs(q.front.at[2])+(u.half||0),thin?.3:q.front.at[0]+.2,thin?.45:1)
  }
  if(v.d<50)for(const u of still){
    const dx=u.x-v.pos.x,dz=u.z-v.pos.z,along=dx*fx+dz*fz;if(along<0||along>60||Math.abs(dz*fx-dx*fz)>5)continue
    const c=Math.abs(fx*Math.sin(u.a)+fz*Math.cos(u.a));stops(x,nose,fx,fz,dx,dz,u.y-v.pos.y,c,Math.sqrt(Math.max(0,1-c*c)),2.1,.85,1)
  }
}
let bent=null // B1783: the dents of the car in turn: its lamps went in with its nose
// B1982: the place, strength, size and growth of the lamp in turn lie in an array (lamp): given one by one, each was an object.
const lamp=new Float64Array(6),BOTH=[1,-1],ONE=[1]
const put=(x,y,z,level,scale,grow)=>{lamp[0]=x;lamp[1]=y;lamp[2]=z;lamp[3]=level;lamp[4]=scale;lamp[5]=grow}
// own: B2452: a lamp whose glass says enough close by (the tail lamps, the indicators, the reversing lamps).
function halo(o,color,own=false){
  const z=lamp[2],level=lamp[3],scale=lamp[4],grow=lamp[5]
  if(level<=0||count>=shown*4)return
  placeOn(o,bent,lamp[0],lamp[1],z,at)
  out.set(0,0,Math.sign(z)).transformDirection(o.matrixWorld)
  size.copy(camera.position).sub(at);const d=size.length()
  // B2410: from close by one sees the lamp itself, and less of a haze before it.
  const k=level*facing(out.dot(size)/(d||1),d)*(own?behindGlow(d):.3+.7*Math.min(1,d/16))
  if(k<.02)return
  glint(at.x,at.y,at.z,road,color,k) // B1262: its streak on a wet road, over the road the vehicle stands on
  // A far lamp keeps a visible size, as a point of light does.
  const s=scale*(1+d*grow)*(z<0?nearGlow(d):1)
  at.addScaledVector(out,.03);glows.put(at.x,at.y,at.z,s,paint.copy(color).multiplyScalar(k));count++
}
const places=[]
// to: the layer it goes to (B2267); x, y, z: the lamp on its vehicle. The patch begins under its glass.
function puddle(to,most,o,x,y,z,long,wide,level,color,keep){
  level=beamLevel(level,cover.snow.value)*beamGain(deep(1-night),cover.snow.value) // B1641: less on snow (lamp-rules.js BEAM)
  if(level<.004||to.n>=most)return
  ;({x,z}=bentTo(bent,x,y,z))
  // Laid on the slope of the ground between its two ends.
  const way=Math.sign(z),e=o.matrixWorld.elements,m1=Math.hypot(e[0],e[2])||1,X=e[12]+e[0]/m1*x,Z=e[14]+e[2]/m1*x,a=Math.atan2(e[8],e[10])+(way>0?Math.PI:0),s=-Math.sin(a),c=-Math.cos(a)
  const near=Math.abs(z)+.05,x0=X+s*near,z0=Z+c*near,x1=X+s*(near+long),z1=Z+c*(near+long),h0=groundNear(groundAt,x0,z0),h1=groundNear(groundAt,x1,z1)
  flat.set(-Math.PI/2+Math.atan2(h1-h0,long),a,0)
  const m=places[puddles]??=new T.Matrix4() // B1982: its own, read when the picture is drawn
  m.compose(at.set((x0+x1)/2,(h0+h1)/2+.13,(z0+z1)/2),turn.setFromEuler(flat),size.set(wide,long,1))
  // B1244: brighter on a wet road (wet-rules.js pool).
  const g=wet.gloss.value
  to.put(m.elements,rise(m,undefined,keep),.13/m.elements[9],paint.copy(color).multiplyScalar(level*wetPool(wet.state.value.x*Math.min(g.x,g.y)).boost));puddles++
}
// B2410: the lights of what is no road vehicle (a train at its platform, a boat): its module gives a function that is asked for every picture, after the cars,
// with shine(o,f,level,s): o the thing, f its fixture: {at:[x,y,z] (x 0: one lamp, else one a side), colour or source, size, beam: null, 'low'
// or 'red'}, s: an object of its own, which keeps what its patch lay on. All of it comes from that one record and begins at its glass.
const lighters=[]
export const lightsOf=fn=>{lighters.push(fn)}
function shineFrom(o,f,level,s){
  if(!(level>0))return
  o.updateWorldMatrix(true,false);const e=o.matrixWorld.elements,d=Math.hypot(e[12]-camera.position.x,e[13]-camera.position.y,e[14]-camera.position.z);if(d>=far)return
  const [x,y,z]=f.at,hue=f.colour??hues[f.source],ahead=f.beam&&f.beam!=='red';road=e[13];bent=null
  for(const side of x?BOTH:ONE){put(side*x,y,z,(.12+.88*night)*level*(ahead?nose.level:.52),ahead?nose.size*FRONT_GLOW:f.size??tailSize(false,night),ahead?nose.grow:HEAD.grow);halo(o,hue,!ahead)}
  if(!f.beam||night<=.05)return
  const B=BEAMS[f.beam],strong=level*night*B.level*fadeTo(d,110,17)
  if(!ahead){for(const side of x?BOTH:ONE)puddle(rears,pools*4,o,side*x,y,z,B.long,B.wide,strong*.18*BEAM.rear,hue,side>0?s.right??=keeper():s.left??=keeper());return}
  puddle(laid,pools*2,o,0,y,z,x?B.long:BEAM.smallLong,x?BEAM.wide:BEAM.smallWide,strong*BEAM.level,hue,s.front??=keeper())
  if(beams.length<ways.length){const b=beamOn(ways[beams.length],o,null,x,y,z,0,f.beam);b.level=strong;b.colour=hue;b.foot=e[13];b.own=false;b.d=d;b.free=1;b.far=0;beams.push(b)}
}
const shine={front:0,other:0,road:0,rear:0,red:0} // of the one in turn
const list=[],nearer=(a,b)=>a.d-b.d;let spare=new Map() // B1982: used again
// B2394: a torch in somebody's hand: its patch on the ground, its cone, and for one's own the real light. Afterwards the nearest come first again.
const TORCH={long:20,wide:8.5,level:1.25,far:90,angle:.46,reach:46}
function byHand(){
  bent=null
  for(const t of torches){
    const o=t.o;if(!o?.parent||o.visible===false)continue
    const d=t.me?0:o.position.distanceTo(camera.position);if(d>TORCH.far)continue
    o.updateWorldMatrix(true,false);const [x,y,z]=t.at,level=night*TORCH.level*(t.level??1)*fadeTo(d,TORCH.far,20),real=t.me&&beam&&!tired&&!beam.intensity,hue=hues.led
    puddle(alone,pools*4,o,x,y,z,TORCH.long,TORCH.wide,BEAM.level*level*(real?.7:1),hue,t.keep??=keeper())
    if(beams.length<ways.length){const b=beamOn(ways[beams.length],o,null,x,y,z,1);b.level=level;b.colour=hue;b.foot=o.position.y;b.own=!!real;b.d=d;b.free=1;b.far=36;beams.push(b)}
    if(real){beam.angle=TORCH.angle;beam.distance=TORCH.reach;beam.decay=.5;beam.color.copy(hue);beam.position.set(x,y,z).applyMatrix4(o.matrixWorld);beam.target.position.set(x,y-2.4,z-19).applyMatrix4(o.matrixWorld);beam.target.updateMatrixWorld();beam.intensity=5.5*night}
  }
  beams.sort(nearer)
}
// After the traffic, the actors and the camera of this frame.
onFrame(505,dt=>{
  if(!halos)return
  mean=pace(mean,dt);facers.turn(camera.quaternion)
  if(mean>sluggish&&!document.hidden)tired=true
  count=puddles=0;glows.clear();laid.clear();alone.clear();rears.clear();beams.length=0;night=w.game||p.room!=='city'?0:1-daylightAt(G.minutes)
  // B1537: the lamps glow on the cars' own bodies. B1772: of those with somebody at the wheel only (noteLamps).
  setLight(night,1-night)
  lampClock.tick++
  if(beam)beam.intensity=0
  if(!w.game&&p.room==='city'){
    list.length=0
    for(const v of driven()){noteLamps(v.o,lampState(true,false));if(v.back)noteLamps(v.back,lampState(true,false));v.d=v.pos.distanceTo(camera.position);if(v.d<far){if(v.me)v.d=0;list.push(v)}}
    list.sort(nearer);if(list.length>shown)list.length=shown
    listed=list.length;const outer=limitOf(list,pools-1,110) // B2410: as far as there is room for the patches of all
    const seen=spare;spare=states;seen.clear();const head=headGlow(night,deep(1-night),nose) // B1716
    for(const v of list){
      const d=v.d,s=states.get(v.id)||fresh();seen.set(v.id,s);road=v.pos.y
      if(spots[v.kind].dark)continue
      bent=dentsOf(v.o)
      const face=faceAt(v.kind)
      const on=brake(s,v.speed,dt),g=glow(night,on,v.wear,shine)
      // B2267: the indicators and the hazard lights, and the white lamps of who backs up.
      const q=v.o.userData,turns=q.blinkers,hazard=q.lamps?.userData.amber&&q.lamps.visible
      const flashR=hazard||turns?.right.visible,flashL=hazard||turns?.left.visible,backs=v.speed<-.4&&g.rear>0,high=!!(v.me&&G.highBeam)
      const state=lampState(true,on,{back:backs,left:flashL,right:flashR,high});noteLamps(v.o,state);if(v.back)noteLamps(v.back,state) // B1821: the tail lamps are those of the last section
      // B2410: who gets in sees the lamps come on as their kind does.
      const now=performance.now();s.lit??=v.me?now:-1e5;const source=SOURCES[face.front.source],come=warm(face.front.source,(now-s.lit)/1000),hue=hues[face.front.source]
      g.front*=come;g.other*=come;g.road*=come*source.level
      // B1982: by day the pools are none and the glow is faint: out of the picture nothing of it is worked out.
      if(night<=.05&&!v.me&&!v.back&&v.o.userData.unseen===true)continue
      const f=face.front.at,r=face.rear.at,h=v.half||0
      v.o.updateWorldMatrix(true,false);if(v.back&&v.back!==v.o)v.back.updateWorldMatrix(true,false)
      // B1149: a broken lamp (glass-rules.js, bit 0 front left .. 3 rear right; +x is right) has no halo, and the
      // pool on the road and the real beam shrink with the headlights left.
      const sides=f[0]?BOTH:ONE,small=f[0]?1:.75,out=v.lamps||0,ahead=lit(out,0),behind=lit(out,1)
      if(night>.05&&ahead)inWay(v,f[0],Math.abs(f[2]-h))
      if(night>.05&&ahead&&g.road>0&&beams.length<ways.length){
        // B2410: from each lamp still whole (a cone stood out of the number plate of every car but the player's).
        const b=beamOn(ways[beams.length],v.o,bent,f[0],f[1],f[2]-h,out,high?'high':'low');b.level=g.road*ahead*small;b.colour=hue;b.foot=v.pos.y;b.own=!!(v.me&&beam&&!tired);b.d=d;
        // Of the lamps still whole.
        const l=out&1?0:1,r=out&2?0:1,n=l+r||1;b.free=l+r?(l*before[0].free+r*before[1].free)/n:1;b.far=(l*stopsAt(before[0])+r*stopsAt(before[1]))/n;beams.push(b)
      }
      for(const q of sides)if(!(out>>(q>0?1:0)&1)||!f[0]){put(q*f[0],f[1],f[2]-h,(q>0?g.front:g.other)*(f[0]?1:ahead)*head.level,head.size*FRONT_GLOW*small,head.grow);halo(v.o,hue)}
      for(const q of r[0]?BOTH:ONE)if(!(out>>(q>0?3:2)&1)||!r[0]){put(q*r[0],r[1],r[2]+h,g.rear*(r[0]?1:behind),tailSize(on,night)*small,HEAD.grow);halo(v.back||v.o,red,true)}
      // B2267: the indicators' and the reversing lamps' own glow, by day too.
      const wa=face.turnFront?.at,wb=face.turnRear?.at,w=face.back?.at
      if((flashR||flashL)&&f[0])for(const side of BOTH)if(side>0?flashR:flashL){
        put(side*wa[0],wa[1],wa[2]-h,.55+.45*night,WINK.size,HEAD.grow);halo(v.o,amber,true)
        put(side*wb[0],wb[1],wb[2]+h,.55+.45*night,WINK.size,HEAD.grow);halo(v.back||v.o,amber,true)
      }
      if(backs&&w&&r[0])for(const side of BOTH)if(!(out>>(side>0?3:2)&1)){put(side*w[0],w[1],w[2]+h,.25+.4*night,.22,HEAD.grow);halo(v.back||v.o,white,true)}
      if(night>.05&&d<outer){
        // B2410: one patch of both lamps far off, one of each close by; between the two both are drawn, one fading as the other comes.
        const share=fadeTo(d,outer,outer*.15),whole=f[0]?turnOver(d,FAR.front):1,both=turnOver(d,FAR.rear),strong=g.road*BEAM.level*(v.me&&beam&&!tired?.82:1)*small*share
        if(whole&&ahead)puddle(laid,pools*2,v.o,0,f[1],f[2]-h,f[0]?BEAM.long:BEAM.smallLong,f[0]?BEAM.wide:BEAM.smallWide,strong*ahead*whole,hue,s.front??=keeper())
        if(whole<1)for(const side of BOTH)if(!(out>>(side>0?1:0)&1)){
          const way=before[side>0?1:0],far=stopsAt(way)
          if(way.free>0)puddle(alone,pools*4,v.o,side*f[0],f[1],f[2]-h,high?LONE.far:BEAM.long,LONE.wide,strong*(1-whole)*way.free,hue,side>0?s.lampR??=keeper():s.lampL??=keeper())
          if(way.free<1)puddle(alone,pools*4,v.o,side*f[0],f[1],f[2]-h,Math.min(BEAM.long,far+.6),LONE.wide*Math.min(1,.3+far/BEAM.long),strong*(1-whole)*(1-way.free),hue,side>0?s.stopR??=keeper():s.stopL??=keeper())
        }
        if(both<1){
          const to=v.back||v.o
          for(const side of r[0]?BOTH:ONE)if(r[0]?!(out>>(side>0?3:2)&1):behind){
            const p=backs&&w&&r[0]?w:r
            puddle(rears,pools*4,to,side*p[0],p[1],p[2]+h,LONE.rearLong,LONE.rearWide,(backs?.6:g.red)*BEAM.rear*(1-both)*share,backs?white:red,side>0?s.rearR??=keeper():s.rearL??=keeper())
          }
          if((flashR||flashL)&&f[0])for(const side of BOTH)if(side>0?flashR:flashL){
            puddle(rears,pools*4,v.o,side*wa[0],wa[1],wa[2]-h,LONE.rearLong,LONE.rearWide,night*WINK.pool*(1-both),amber,side>0?s.winkA??=keeper():s.winkB??=keeper())
            puddle(rears,pools*4,to,side*wb[0],wb[1],wb[2]+h,LONE.rearLong,LONE.rearWide,night*WINK.pool*(1-both),amber,side>0?s.winkC??=keeper():s.winkD??=keeper())
          }
        }
        if(both&&behind)puddle(laid,pools*2,v.back||v.o,0,r[1],r[2]+h,BEAM.rearLong,BEAM.rearWide,g.red*BEAM.rear*behind*both*share,red,s.rear??=keeper())
      }
      if(v.me&&beam&&!tired){
        const e=v.o.matrixWorld
        // B2267: from between the lamps, shining as from both (lamp-rules.js twin), or from the one still whole.
        const x=f[0]&&ahead===.5?out&1?f[0]:-f[0]:0
        beam.angle=.6;beam.distance=reach(G.highBeam?130:70,x||!f[0]?.02:f[0]);beam.decay=.35
        beam.color.copy(hue);beam.position.set(x,f[1],f[2]).applyMatrix4(e);beam.target.position.set(x,f[1]-(G.highBeam?.2:1.3),f[2]-22).applyMatrix4(e)
        beam.target.updateMatrixWorld();beam.intensity=g.road*(G.highBeam?4.6:2.9)*ahead // B2114: G.highBeam: a lorry's high beams (cab.js)
      }
    }
    states=seen
    for(const ask of lighters)ask(shineFrom)
    if(torches.size&&night>.05)byHand() // B2394
    // B1223: without a vehicle of one's own the same light hangs under the nearest street lamp.
    const u=G.streetLight
    if(beam&&!tired&&!beam.intensity&&u?.level>0&&!u.looped){ // B1210: with near-light.js at work, under a canopy only
      beam.color.copy(white);beam.position.copy(u.at);beam.target.position.set(u.at.x,u.at.y-5,u.at.z);beam.target.updateMatrixWorld()
      beam.angle=1.02;beam.distance=16;beam.decay=.4;beam.intensity=u.level*1.3
    }
  }
  glows.done();laid.done();alone.done();rears.done()
  for(const mesh of [halos,roads,patches,tails]){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;for(const a of mesh.userData.lies)a.needsUpdate=true}
})
// A device that has lost the real light gets fewer street lamps too.
export const simple=()=>!beam||tired
testApi({lamps:{stats,get count(){return count},get pools(){return puddles},get night(){return night},get listed(){return listed},get beam(){return beam?.intensity},get mean(){return mean},
  braked:id=>(states.get(id)?.left||0)>0}})
