import {T} from './art.js'
import {lift,decal} from './road-layers.js'
import {wheelSpots} from './tyres.js'
import {shapeType} from './cab-body.js'
import {latelyNear} from './lamps.js'
import {surfaceAt} from './surface.js'
import {wetness,hold} from './grip-rules.js'
import {citySeconds} from './clock.js'
import {now} from './season.js'
import {today} from './weather.js'
import {toward} from './frame-rules.js'
import {G,net,camera} from './game.js'
import {most,spacing,near,looks,kindOf,marks,alphaOf,fromTrack,slowed,traffic,wash,kept,spent,slot} from './skid-rules.js'
// Tyre marks behind a sliding car (B767) and, B1242 (M177), brake marks under all four wheels of a hard stop, as
// the surface takes them: rubber on asphalt, a faint trace on a wet road, a rut in snow and slush, a brown groove in
// gravel, earth and grass. They fade over minutes, faster in the rain. One instanced mesh of strips, each with its
// colour and its birth, life and strength, so all the city's marks cost one draw call; when it is full the most
// spent strip (faded, old or far) is used again. Other players' cars mark from how they are seen to move, the
// traffic only in an emergency stop. Strips are laid by distance and age by time, so any frame rate looks the same.
// Rules: skid-rules.js.
const spare=[.75,-1.2,1.2] // a ride without its own wheel spots (tyres.js)
export function skidMarks(parent,count=most){
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  // Each strip's birth and life on the mark clock (s) and its strength (opacity).
  const mark=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('mark',mark)
  const clock={value:0}
  const material=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal})
  material.onBeforeCompile=s=>{
    s.uniforms.uMarkClock=clock
    s.vertexShader='attribute vec3 mark;varying vec3 vMark;varying float vAcross;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvMark=mark;vAcross=uv.x;')
    // Whole for the first part of its life, then fading out (skid-rules.js fade); the strip's long edges soft.
    s.fragmentShader='uniform float uMarkClock;varying vec3 vMark;varying float vAcross;\n'+s.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
      float markLeft=clamp((vMark.y-(uMarkClock-vMark.x))/(vMark.y*${(1-kept).toFixed(3)}),0.,1.);
      diffuseColor.a*=vMark.z*markLeft*smoothstep(0.,.22,vAcross)*smoothstep(1.,.78,vAcross);
      if(diffuseColor.a<.004)discard;`)
  }
  material.customProgramCacheKey=()=>'b1242'
  const mesh=new T.InstancedMesh(geo,material,count)
  mesh.setColorAt(0,new T.Color(0))
  mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.count=0;mesh.renderOrder=1;mesh.name='Rehvijäljed'
  parent.add(mesh)
  // Where each strip lies, so the far ones are reused first.
  const at=new Float32Array(count*2),paint=new T.Color(),m4=new T.Matrix4(),side=new T.Vector3(),up=new T.Vector3(),ahead=new T.Vector3(),Y=new T.Vector3(0,1,0)
  const laid={},tracks=new Map()
  let used=0,wet=0,wetAt=-9
  function strip(from,to,kind,strength,four){
    const look=looks[kind],cam=camera.position
    const i=slot(used,count,j=>spent(clock.value-mark.getX(j),mark.getY(j),Math.hypot(at[j*2]-cam.x,at[j*2+1]-cam.z)))
    if(i===used)used++
    ahead.set(to.x-from.x,to.y-from.y,to.z-from.z)
    const length=ahead.length()
    ahead.divideScalar(length||1);side.crossVectors(Y,ahead).normalize();up.crossVectors(ahead,side)
    // Exactly from one point to the next: strips that overlapped would darken every joint.
    m4.makeBasis(side.multiplyScalar(look.width),up,ahead.multiplyScalar(length))
    m4.setPosition((from.x+to.x)/2,(from.y+to.y)/2+lift.symbol+.01,(from.z+to.z)/2) // B1610: over the road and its paint (road-layers.js)
    mesh.setMatrixAt(i,m4);mesh.setColorAt(i,paint.set(look.color))
    mark.setXYZ(i,clock.value,look.life,alphaOf(kind,strength,four));at[i*2]=to.x;at[i*2+1]=to.z
    mesh.count=used;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=mark.needsUpdate=true
    laid[kind]=(laid[kind]||0)+1
  }
  // One car: place(lx, lz) puts a point of its own frame (x right, z back) in the world, spot is its wheels
  // (tyres.js) and strengths(was, look) how strongly the [front, rear] wheels mark on that surface. The surface
  // under it is asked again every quarter second or two metres.
  function wheels(t,place,spot,strengths){
    const [track,f,r]=spot,centre=place(0,0)
    if(!t.kind||G.elapsed>=t.asked||Math.hypot(centre.x-t.sx,centre.z-t.sz)>2){
      t.asked=G.elapsed+.25;t.sx=centre.x;t.sz=centre.z;t.kind=kindOf(surfaceAt(centre.x,centre.y,centre.z),wet)
    }
    const kind=t.kind,[front,rear]=strengths([t.w[0].on||t.w[1].on,t.w[2].on||t.w[3].on],looks[kind])
    for(let i=0;i<4;i++){
      const strength=i<2?front:rear,w=t.w[i]
      if(!strength){w.on=false;w.from=null;continue}
      const q=place(i&1?track:-track,i<2?f:r)
      w.on=true
      if(!w.from){w.from=q;continue}
      const d=Math.hypot(q.x-w.from.x,q.z-w.from.z)
      if(d<spacing)continue
      // A jump (a warp, a respawn) starts a new line instead of drawing one across the city.
      if(d<6)strip(w.from,q,kind,strength,front>0)
      w.from=q
    }
  }
  const forget=t=>{for(const w of t.w){w.on=false;w.from=null}}
  function track(id){
    let t=tracks.get(id)
    if(!t){t={w:[0,1,2,3].map(()=>({on:false,from:null})),x:NaN,z:NaN,along:0,side:0,slowing:0};tracks.set(id,t)}
    t.frame=G.elapsed
    return t
  }
  // Another car, seen only from its drawn matrix: its speed along and across its nose and how fast it slows.
  function seen(v,dt){
    const e=v.o.matrixWorld.elements,t=track(v.id),x=e[12],z=e[14]
    const len=Math.hypot(e[8],e[10])||1,bx=e[8]/len,bz=e[10]/len
    if(!(Math.hypot(x-t.x,z-t.z)<6)){Object.assign(t,{along:0,side:0,slowing:0});forget(t)}
    else if(dt>.002){
      const dx=(x-t.x)/dt,dz=(z-t.z)/dt,k=toward(9,dt),was=t.along
      t.along+=(-(dx*bx+dz*bz)-t.along)*k;t.side+=(dx*bz-dz*bx-t.side)*k
      t.slowing=slowed(t.slowing,(Math.abs(was)-Math.abs(t.along))/dt,dt)
    }
    t.x=x;t.z=z
    return {t,place:(lx,lz)=>({x:e[12]+e[0]*lx+e[8]*lz,y:e[13]+e[1]*lx+e[9]*lz,z:e[14]+e[2]*lx+e[10]*lz})}
  }
  return {
    // Each frame: the player's own car from its physics (p.skid, p.ax), the others from how they move.
    update(p,enclosed,dt=1/60){
      if(Math.abs(G.elapsed-wetAt)>.5){wetAt=G.elapsed;wet=wetness(citySeconds(net.now(),net.epoch),now.season)}
      clock.value+=dt*wash(today.rain,today.snow)
      const city=p.room==='city',me=track('me'),grip=hold(wet)
      if(enclosed&&city&&G.grounded!==false){ // B1996: none in the air
        const s=Math.sin(p.a),c=Math.cos(p.a),y=p.y||0,dir=(p.speed||0)<0?-1:1
        // p.ax is the smoothed acceleration along the nose: braking a car that goes forward makes it negative.
        const state={skid:p.skid||0,decel:-(p.ax||0)*dir,speed:Math.hypot(p.speed||0,p.side||0),grip}
        wheels(me,(lx,lz)=>({x:p.x+lx*c+lz*s,y,z:p.z-lx*s+lz*c}),wheelSpots[shapeType(p.ride,p.cab,p.color)]||spare,(was,look)=>marks({...state,grip:grip*look.grip},was,look.min))
      }else forget(me)
      if(city){
        const cam=camera.position
        for(const v of latelyNear()){
          if(v.me||!wheelSpots[v.type]||Math.abs(v.pos.x-cam.x)>near||Math.abs(v.pos.z-cam.z)>near)continue
          const {t,place}=seen(v,dt)
          if(v.player&&G.actors.get(v.id)?.aloft){forget(t);continue}
          wheels(t,place,wheelSpots[v.kind]||wheelSpots[v.type],v.player?(was,look)=>marks({...fromTrack(t),grip:grip*look.grip},was,look.min):(was,look)=>traffic(t.slowing,t.along,look.min))
        }
      }
      for(const [id,t] of tracks)if(t.frame!==G.elapsed)tracks.delete(id)
    },
    get count(){return mesh.count},
    // For the checks: strips laid on each surface, the mark clock and a jump of it (s), and a clean street.
    laid,
    get clock(){return clock.value},
    skip(seconds){clock.value+=seconds},
    clear(){used=0;mesh.count=0;wetAt=-9;for(const t of tracks.values()){forget(t);t.kind=null}},
    mesh
  }
}
