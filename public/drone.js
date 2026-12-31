import {T,group,box,cyl,orb,ink,dispose,bake} from './art.js'
import {drone} from './weapons.js'
import {landing} from './grenade.js'
import {thing} from './hand-model.js'

// B841: a drone flown from the ground that drops bombs. The pilot stands still
// and sees through its camera. The snapshot carries the drone as p.drone, so
// everyone sees and hears it and can shoot it down. Bombs are the grenades'
// heavier sisters (grenade.js) and burst through the same blast.
const speed=14,climb=8
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))

// One step of flight. home is the pilot, ground(x,z) the floor height and
// blocked(x,y,z) tells whether a building is there.
export function stepDrone(d,{forward=0,side=0,rise=0},dt,home,ground,blocked){
  const sin=Math.sin(d.a),cos=Math.cos(d.a),n=Math.max(1,Math.hypot(forward,side)),ease=1-Math.exp(-dt*3.2)
  d.vx+=((side*cos-forward*sin)/n*speed-d.vx)*ease
  d.vz+=((-side*sin-forward*cos)/n*speed-d.vz)*ease
  d.vy+=(rise*climb-d.vy)*(1-Math.exp(-dt*5))
  for(const [axis,v] of [['x','vx'],['z','vz'],['y','vy']]){
    const next={...d,[axis]:d[axis]+d[v]*dt}
    if(blocked(next.x,next.y,next.z))d[v]*=-.2
    else d[axis]=next[axis]
  }
  // The radio link ends at the range: the drone slides along that circle.
  const u=d.x-home.x,w=d.z-home.z,far=Math.hypot(u,w)
  if(far>drone.range){
    const x=home.x+u/far*drone.range,z=home.z+w/far*drone.range
    if(!blocked(x,d.y,z)){d.x=x;d.z=z}
  }
  const floor=ground(d.x,d.z)
  if(d.y<floor+.5){d.y=floor+.5;d.vy=Math.max(0,d.vy)}
  if(d.y>floor+drone.ceiling){d.y=floor+drone.ceiling;d.vy=Math.min(0,d.vy)}
}

function model(root){
  const o=group(root),rotors=[]
  // B1826: the model of Blender: the frame in one draw, a rotor each, their hubs as tools/blender/hand.py has them.
  if(thing(o,'drone')){
    for(const x of [-1,1])for(const z of [-1,1]){const r=group(o,x*.46,.137,z*.43,x*z*.6);thing(r,'rotor');rotors.push(r)}
    o.lamp=orb(o,0xff3040,0,.04,.285,.07,.07,.07);o.rotors=rotors
    return o
  }
  box(o,ink,0,0,0,.42,.16,.56);box(o,0xd5262b,0,.09,.02,.26,.04,.4)
  cyl(o,0x52667e,0,-.063,-.302,.204,.128,.204).rotation.x=1.57
  cyl(o,ink,0,-.063,-.376,.158,.029,.158).rotation.x=1.57
  orb(o,0x9adfff,0,-.063,-.389,.108,.108,.074)
  for(let i=-1;i<=1;i++)box(o,ink,0,.114,.054*i,.196,.013,.024)
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const arm=box(o,0x4b5160,x*.3,.03,z*.32,.07,.06,.5);arm.rotation.y=x*z*.75
    cyl(o,ink,x*.48,.08,z*.48,.1,.14,.1)
    cyl(o,z<0?0x29f8b4:0xff3845,x*.48,.114,z*.48,.109,.037,.109)
    box(o,ink,x*.186,-.127,z*.168,.036,.159,.041).rotation.z=x*.31
  }
  for(const x of [-1,1])box(o,ink,x*.2,-.2,0,.04,.04,.5)
  bake(o,'drone-frame')
  for(const x of [-1,1])for(const z of [-1,1]){
    const rotor=group(o,x*.48,.17,z*.48)
    box(rotor,0x72809b,0,0,0,.6,.02,.07)
    for(const d of [-1,1])box(rotor,0xffc333,d*.262,.002,0,.064,.027,.074)
    cyl(rotor,ink,0,0,0,.082,.062,.082)
    rotors.push(bake(rotor,'drone-prop'))
  }
  o.lamp=orb(o,0xff3040,0,-.02,.31,.1,.1,.1)
  o.rotors=rotors
  return o
}

// Whether any part of a building may lie within r metres of a point. The bomb's
// marker walks a long path, so it looks at these few walls only.
export const close=(b,x,z,r)=>b.line?x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r:Math.hypot(b.x-x,b.z-z)<r+b.w+b.d

// host: p, stats, net, root, toast, floor(x,z), walls(), others(),
// hits(walls,x,y,z,r) tells whether one of them is within r of a point,
// refuse() with the reason not to launch, throwBomb(flight) and buzz(level).
export function drones({p,stats,net,root,toast,floor,walls,hits,others,refuse,throwBomb,buzz}){
  const shown=new Map()
  let d=null,tilt=.55,battery=1,lastDrop=-9,clock=0,hp=0,nextMark=0,mark=null,spot=null
  const blocked=(x,y,z)=>hits(walls(),x,y,z,.4)
  const release=()=>[d.x,d.y-.35,d.z,d.vx,Math.min(0,d.vy),d.vz].map(n=>Math.round(n*100)/100)
  const share=()=>{p.drone={x:Math.round(d.x*100)/100,y:Math.round(d.y*100)/100,z:Math.round(d.z*100)/100,a:Math.round(d.a*1000)/1000}}
  const api={
    get flying(){return !!d},
    get at(){return d},
    launch(){
      const why=!stats.drone?'Drooni müüb relvapood':refuse()||(battery<.15?'Drooni aku laeb · '+Math.round(battery*100)+'%':'')
      if(why){toast(why);return false}
      d={x:p.x-Math.sin(p.a)*.9,y:p.y+1.9,z:p.z-Math.cos(p.a)*.9,a:p.a,vx:0,vy:5,vz:0}
      if(blocked(d.x,d.y,d.z)){d.x=p.x;d.z=p.z}
      tilt=.55;hp=drone.health;share();net.update()
      toast('Droon õhus · klõps või Q pomm · X tagasi')
      return true
    },
    stop(text){
      if(!d)return
      d=null;p.drone=undefined;if(mark)mark.visible=false
      net.update()
      if(text)toast(text)
    },
    look(turn,nod){d.a+=turn;tilt=clamp(tilt+nod,-.35,1.5)},
    steer(dt,input){
      stepDrone(d,input,dt,p,floor,blocked);share()
      battery-=dt/drone.battery
      if(battery<=0){battery=0;api.stop('Aku tühi · droon tuli tagasi')}
    },
    drop(){
      if(!d||clock-lastDrop<drone.delay)return
      if(!stats.bombs)return toast('Pommid otsas · relvapood müüb juurde')
      stats.bombs--;lastDrop=clock
      throwBomb(release())
    },
    // Another player's bullets. Power 1 is one pistol bullet, as for officers.
    hit(power,by){
      if(!d)return null
      hp-=25*clamp(Number(power)||1,.1,4)
      if(hp>0){toast('Droon sai pihta');return null}
      const at={x:d.x,y:d.y,z:d.z}
      stats.drone=false;api.stop('Droon tulistati alla · '+by)
      return at
    },
    view(camera){
      camera.position.set(d.x,d.y-.12,d.z);camera.rotation.set(-tilt,d.a,0,'YXZ')
    },
    status(){
      const high=Math.max(0,Math.round(d.y-floor(d.x,d.z))),far=Math.hypot(d.x-p.x,d.z-p.z)
      return (far>drone.range-8?'Too droon tagasi, levi lõpeb':'Juhi drooni')+' · aku '+Math.ceil(battery*100)+'% · kõrgus '+high+' m · pomme '+stats.bombs
    },
    // What a shooter can hit: the middle of the target is the drone's body.
    targets(){return others().filter(q=>q.drone&&!q.chill).map(q=>({x:q.drone.x,y:q.drone.y-1,z:q.drone.z,pilot:q.id}))},
    // The pilot holds the remote in both hands.
    hold(o,q){
      if(o.remote)o.remote.visible=!!q.drone
      if(!q.drone||!o.body||o.pose)return
      const {arms}=o.body.userData.joints
      arms[0].rotation.set(.95,0,.34);arms[1].rotation.set(.95,0,-.34)
      if(o.remote)return
      o.remote=group(o.body,0,.98,-.56)
      if(thing(o.remote,'remote'))return
      box(o.remote,ink,0,0,0,.34,.07,.2);box(o.remote,0x7fd8ff,0,.05,0,.16,.02,.12);cyl(o.remote,ink,.13,.16,-.06,.02,.26,.02)
    },
    update(dt){
      clock+=dt
      if(!d)battery=Math.min(1,battery+dt/20)
      const live=new Set()
      let near=d?18:Infinity
      for(const q of others()){
        if(!q.drone||Math.hypot(q.drone.x-p.x,q.drone.z-p.z)>260)continue
        live.add(q.id)
        let o=shown.get(q.id)
        if(!o){o=model(root);o.position.set(q.drone.x,q.drone.y,q.drone.z);shown.set(q.id,o)}
        const {x,z}=o.position,f=1-Math.exp(-12*dt)
        o.position.lerp(new T.Vector3(q.drone.x,q.drone.y,q.drone.z),f);o.rotation.order='YXZ';o.rotation.y=q.drone.a
        // It leans into its movement, like a real one.
        const vx=(o.position.x-x)/dt,vz=(o.position.z-z)/dt,sin=Math.sin(q.drone.a),cos=Math.cos(q.drone.a),g=1-Math.exp(-6*dt)
        o.rotation.x+=(clamp((vx*sin+vz*cos)*.025,-.4,.4)-o.rotation.x)*g
        o.rotation.z+=(clamp(-(vx*cos-vz*sin)*.025,-.4,.4)-o.rotation.z)*g
        o.rotors.forEach((r,i)=>{r.rotation.y+=dt*(i===1||i===2?41:-41)})
        o.lamp.visible=clock%1<.6
        near=Math.min(near,Math.hypot(o.position.x-p.x,o.position.y-p.y,o.position.z-p.z))
      }
      for(const [id,o] of shown)if(!live.has(id)){dispose(o);shown.delete(id)}
      buzz(clamp(1-near/55,0,1))
      if(!d)return
      const why=refuse(true)
      if(why)return api.stop(why)
      if(!mark){
        mark=new T.Mesh(new T.RingGeometry(.75,1,28),new T.MeshBasicMaterial({color:0xff3040,transparent:true,opacity:.85,depthTest:false,side:T.DoubleSide}))
        mark.rotation.x=-Math.PI/2;mark.renderOrder=5;root.add(mark)
      }
      if(clock>=nextMark){
        const few=walls().filter(b=>close(b,d.x,d.z,40))
        nextMark=clock+.08;spot=landing(release(),floor,(x,y,z)=>hits(few,x,y,z,.1))
      }
      if(!mark.visible||mark.position.distanceToSquared(spot)>400)mark.position.set(spot.x,spot.y+.12,spot.z)
      else mark.position.lerp(new T.Vector3(spot.x,spot.y+.12,spot.z),1-Math.exp(-18*dt))
      mark.visible=stats.bombs>0
    }
  }
  return api
}
