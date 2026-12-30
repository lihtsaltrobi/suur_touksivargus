// B1267: leaves falling from the trees near the camera (leaves-rules.js): in autumn yellow, orange, red and brown, in
// summer a few green ones, none in winter and spring. They swirl down in the wind the trees sway in (G.wind, the
// breeze blaze.js sets), more and further when it blows and faster in rain, lie on the ground a while and go; a car or
// a running player going by kicks them up, and a fast car or a runner throws up more from the litter on the ground
// (litter.js). Simulated here on the processor and drawn as one instanced mesh, a bent leaf on the litter's atlas, up
// to `cap` of them by the quality level. Cosmetic and each player's own: nothing is sent.
import {T} from './art.js'
import {leafAtlas,wetGlsl,showLitter} from './litter.js'
import {share,sheds,rate,cap,reach,spawn,fly,land,lie,shown,kick,again,kickSpeed,throwRate,cellKey,litterPalettes,shapes} from './leaves-rules.js'
import {now} from './season.js'
import {today} from './weather.js'
import {wet} from './wet.js'
import {thinAll,LEAF} from './back-light-rules.js'
import {breeze} from './puffs.js'
import {drivenNear} from './lamps.js'
import {level} from './quality.js'
import {sendUsed} from './effect-view.js'
import {onSetup,onFrame,testApi,G,p,w,town,scene,camera,floor,playerOf} from './game.js'

const live=[],trees=[],seen=new Map(),m4=new T.Matrix4(),at=new T.Vector3(),turn=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),size=new T.Vector3(),paint=new T.Color()
let mesh=null,cells=null,due=0,clock=0,looked=-1,eyeHeight=0
export const leaves={on:true,air:0,ground:0,trees:0,spawned:0,kicked:0,thrown:0,ms:0,live}
onSetup(()=>{
  if(!share(now.season))return
  // A leaf bent along its midrib: two quads meeting in a shallow V, the atlas's whole cell on it.
  const geo=new T.BufferGeometry(),f=.12
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,f,-.5,0,0,-.5,.5,f,-.5,-.5,f,.5,0,0,.5,.5,f,.5],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,0,1,0,0,1,.5,1,1,1],2))
  geo.setIndex([0,3,1,1,3,4,1,4,2,2,4,5]);geo.computeVertexNormals()
  const most=Math.max(...[0,1,2,3,4].map(cap))
  cells=new T.InstancedBufferAttribute(new Float32Array(most),1).setUsage(T.DynamicDrawUsage);geo.setAttribute('leafCell',cells)
  const material=new T.MeshLambertMaterial({map:leafAtlas(),alphaTest:.35,side:T.DoubleSide})
  material.onBeforeCompile=s=>{
    s.uniforms.uWet=wet.state
    // Each leaf its own shape: its quarter of the atlas.
    s.vertexShader='attribute float leafCell;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vMapUv=vMapUv*.5+vec2(mod(leafCell,2.),1.-floor(leafCell/2.))*.5;`)
    s.fragmentShader='uniform vec2 uWet;\n'+s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n'+wetGlsl)
  }
  material.customProgramCacheKey=()=>'b1267air'
  thinAll(material,.8,LEAF) // B1251
  mesh=new T.InstancedMesh(geo,material,most);mesh.setColorAt(0,paint.set(0));mesh.count=0
  mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.name='Langevad lehed';mesh.visible=false;scene.add(mesh)
})
// The shedding trees within reach of the camera, looked up twice a second: {x,z,width,kind,y,top}.
function lookUp(c,range){
  trees.length=0
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-c.x)>150+range||Math.abs(t.z-c.z)>150+range)continue
    for(const q of t.g?.userData.trunks||[])if(sheds(q[3])&&Math.abs(q[0]-c.x)<range&&Math.abs(q[1]-c.z)<range&&Math.hypot(q[0]-c.x,q[1]-c.z)<range)
      trees.push({x:q[0],z:q[1],width:q[2],kind:q[3],y:q[4]??floor(q[0],q[1]),top:q[5]??6,colour:q[6]})
  }
  eyeHeight=c.y-floor(c.x,c.z)
}
// Where one that moves is going, from where it was the last frame: {x,z,vx,vz} in m/s.
function track(id,x,z,dt){
  let s=seen.get(id)
  if(!s||Math.hypot(x-s.x,z-s.z)>8){s={x,z,vx:0,vz:0};seen.set(id,s)}
  if(dt>1e-3){const k=1-Math.exp(-dt*8);s.vx+=((x-s.x)/dt-s.vx)*k;s.vz+=((z-s.z)/dt-s.vz)*k}
  s.x=x;s.z=z;s.frame=clock
  return s
}
// The cars, riders and running players close by that may kick leaves up.
function movers(dt,c,range){
  const out=[]
  for(const v of drivenNear()){
    if(v.kind==='tram'||Math.abs(v.pos.x-c.x)>range||Math.abs(v.pos.z-c.z)>range)continue
    const s=track('v'+v.id,v.pos.x,v.pos.z,dt)
    if(Math.hypot(s.vx,s.vz)>=kickSpeed)out.push({x:s.x,z:s.z,vx:s.vx,vz:s.vz,foot:false,id:'v'+v.id,y:v.pos.y})
  }
  for(const [id,o] of G.actors){
    const q=playerOf(id)
    if(!q||q.ride||q.seat||q.bus||q.swimming||o.pose||q.room!=='city')continue
    if(Math.abs(o.position.x-c.x)>range||Math.abs(o.position.z-c.z)>range)continue
    const s=track('f'+id,o.position.x,o.position.z,dt)
    if(Math.hypot(s.vx,s.vz)>=4.2&&o.position.y<floor(o.position.x,o.position.z)+.2)out.push({x:s.x,z:s.z,vx:s.vx,vz:s.vz,foot:true,id:'f'+id,y:o.position.y})
  }
  return out
}
function add(l){
  const most=cap(level())
  // At the cap the oldest one lying on the ground gives way, else the oldest of all.
  if(live.length>=most){const i=live.findIndex(q=>q.down);live.splice(i<0?0:i,1)}
  l.gx=l.x;l.gz=l.z;l.gy=floor(l.x,l.z,l.y)
  live.push(l);leaves.spawned++
}
// The litter lying under a place (litter.js counts it in 4 m cells), 0 where the tile has none.
function lying(x,z){
  const t=town.tiles.get(Math.round(x/300)+','+Math.round(z/300))
  return t?.leafCells?.get(cellKey(x,z))||0
}
// Leaves a fast car or a runner throws up from the litter it goes through, at its wheels or feet.
const thrown=new Map()
function throwUp(src,dt){
  const v=Math.hypot(src.vx,src.vz),ax=src.vx/v,az=src.vz/v
  // Under it and, for a car, out to its wheels and the gutter beside them.
  const under=src.foot?lying(src.x,src.z):Math.max(lying(src.x,src.z),lying(src.x+az*1.6,src.z-ax*1.6),lying(src.x-az*1.6,src.z+ax*1.6))
  const r=throwRate({speed:v,lying:under,foot:src.foot})
  if(!r)return
  let d=(thrown.get(src.id)||0)+r*dt
  const n=Math.min(4,Math.floor(d));d-=n;thrown.set(src.id,d)
  const colours=litterPalettes[now.season]||litterPalettes.autumn
  for(let i=0;i<n;i++){
    const side=src.foot?(Math.random()-.5)*.6:(Math.random()<.5?-1:1)*(.55+Math.random()*.45),back=src.foot?.2:.8+Math.random()*1.4
    const x=src.x+az*side-ax*back,z=src.z-ax*side-az*back,y=floor(x,z,src.y)
    const l=spawn(Math.random,{x,z,width:.01,top:0},{season:now.season,y})
    Object.assign(l,{y:y+.09,down:true,colour:colours[Math.floor(Math.random()*colours.length)],cell:Math.floor(Math.random()*shapes)})
    kick(l,src);add(l);leaves.thrown++
  }
}
// One step of everything: shed, kick, fly, land, go. extra: more movers (the tests' and the screenshots' own).
function advance(dt,extra=[]){
  const c=camera.position,lvl=level(),range=reach(lvl)
  clock+=dt
  if(clock-looked>.5||clock<looked){looked=clock;lookUp(c,range)}
  leaves.trees=trees.length
  // Shedding: the trees in reach in turn, at random.
  if(trees.length){
    due+=rate({season:now.season,wind:G.wind??.45,rain:today.rain,trees:trees.length,level:lvl,height:eyeHeight})*dt
    for(;due>=1;due--){
      const tree=trees[Math.floor(Math.random()*trees.length)]
      add(spawn(Math.random,tree,{season:now.season,y:tree.y,kind:tree.kind,breeze}))
    }
  }else due=0
  const movers_=[...movers(dt,c,range+10),...extra]
  for(const src of movers_){
    throwUp(src,dt)
    for(const l of live)if(!(l.again>clock)&&kick(l,src)){l.again=clock+again;leaves.kicked++}
  }
  for(const [id,s] of seen)if(s.frame!==clock)seen.delete(id),thrown.delete(id)
  let kept=0,air=0
  const far=(range+15)**2,wind=G.wind??.45
  for(const l of live){
    if(!l.down){
      fly(l,dt,clock,breeze,{rain:today.rain,wind})
      // The ground under it, asked again when it has drifted a metre and a half.
      if(Math.abs(l.x-l.gx)+Math.abs(l.z-l.gz)>1.5){l.gx=l.x;l.gz=l.z;l.gy=floor(l.x,l.z,l.y+1)}
      land(l,l.gy+.07)
    }else if(!lie(l,dt))continue
    if((l.x-c.x)**2+(l.z-c.z)**2>far||l.age>60)continue
    live[kept++]=l;if(!l.down)air++
  }
  live.length=kept;leaves.air=air;leaves.ground=kept-air
}
function draw(){
  let n=0
  for(const l of live){
    e.set(l.rx,l.ry,l.rz);turn.setFromEuler(e);const s=shown(l)
    m4.compose(at.set(l.x,l.y,l.z),turn,size.set(s,s,s))
    mesh.setMatrixAt(n,m4);mesh.setColorAt(n,paint.setHex(l.colour).multiplyScalar(l.bright));cells.setX(n++,l.cell)
  }
  mesh.count=n;mesh.visible=n>0
  if(n)sendUsed(n,mesh.instanceMatrix,mesh.instanceColor,cells)
}
function clear(){live.length=0;trees.length=0;due=0;leaves.air=leaves.ground=0;if(mesh){mesh.count=0;mesh.visible=false}}
onFrame(507,dt=>{
  if(!mesh||!camera)return
  // Outdoors in the city only: none in a minigame, indoors or far above the streets.
  if(!leaves.on||w.game||p.room!=='city'||G.indoor){clear();return}
  const t0=performance.now()
  advance(Math.min(dt,.1))
  if(eyeHeight>60){clear();return}
  draw()
  leaves.ms+=(performance.now()-t0-leaves.ms)*.05
})
// For the checks and the screenshots: on or off (the litter too), and a few seconds of it at once in a frozen world.
// movers: (t)=>[{x,z,vx,vz,foot,y}] at t seconds into the warm-up.
leaves.show=on=>{leaves.on=!!on;showLitter(on);if(!on)clear()}
leaves.warm=(seconds=6,movers=null,step=1/30)=>{
  if(!mesh||!camera)return 0
  for(let t=0;t<seconds;t+=step)advance(step,movers?movers(t).map((m,i)=>({id:'warm'+i,...m})):[])
  draw();return live.length
}
testApi({leaves})
