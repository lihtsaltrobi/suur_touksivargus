import {group,box,cyl,ink,bake,sign,dispose,shells,heldGuns as held,T} from './art.js'
import {body as bodyHit} from './tyres.js'
import {thing} from './hand-model.js'

// Weapons in the right hand. The arm hangs along -y, so the barrel follows it
// down and points ahead once the arm is raised. The sights face -z.
// B1826: the models come from Blender (hand-model.js); these shapes stand in without the file.
const names=['pistol','automatic','shotgun','sniper']
const steel=0x4b5160,wood=0x8a5632
const shapes=[
  g=>{box(g,ink,0,-.02,.03,.07,.11,.19);box(g,steel,0,-.15,-.05,.07,.32,.08)},
  g=>{box(g,ink,0,-.02,.04,.07,.1,.2);box(g,steel,0,-.15,-.05,.09,.55,.11);box(g,ink,0,-.2,.08,.06,.1,.26);box(g,ink,0,-.53,-.05,.04,.28,.04);box(g,ink,0,.2,-.02,.07,.22,.12)},
  g=>{box(g,wood,0,.17,0,.08,.36,.13);box(g,steel,0,-.12,-.05,.09,.3,.12);for(const d of [-1,1])box(g,steel,d*.028,-.55,-.07,.05,.66,.05);box(g,wood,0,-.45,-.02,.1,.24,.07)},
  g=>{box(g,0x47543f,0,.15,0,.08,.4,.14);box(g,0x47543f,0,-.18,-.04,.09,.4,.11);box(g,ink,0,-.72,-.06,.045,.75,.045);cyl(g,ink,0,-.12,-.15,.08,.32,.08)}
]
// B929: the muzzle of each model above, in the gun's own frame.
export const muzzles=[[0,-.32,-.05],[0,-.68,-.05],[0,-.89,-.07],[0,-1.1,-.06]]
export const hand=[0,-.342,-.065]
export function holdGun(body,index){
  const g=group(body.userData.joints.forearms[1],0,-.37,-.1)
  if(Number.isInteger(index)&&shapes[index]&&!thing(g,names[index])){
    shapes[index](g)
    const [,end,z]=muzzles[index]
    for(const d of [-1,1]){
      // Contrasting side panels and short notches read even at arm's length.
      if(index<2)box(g,0x684636,d*.036,-.02,.067,.012,.084,.112)
      for(let j=0;j<3;j++)box(g,ink,d*(index===0?.036:.046),-.031-j*.037,-.052,.008,.017,.061)
    }
    box(g,0xffb33e,0,end+.06,z-.039,.024,.036,.041)
    if(index===2){
      for(const d of [-1,1])cyl(g,ink,d*.028,end+.026,z,.052,.052,.052)
      for(let i=0;i<4;i++)box(g,0x633922,0,-.374-i*.049,-.02,.104,.016,.074)
    }else{
      cyl(g,ink,0,end+.028,z,index?.065:.058,.056,index?.065:.058)
      if(index===1){
        box(g,0x303f54,0,-.248,-.106,.084,.263,.031)
        box(g,steel,0,-.2,.203,.069,.113,.029)
      }else if(index===3){
        for(const y of [-.27,.031])cyl(g,steel,0,y,-.15,.109,.063,.109)
        cyl(g,0x55ccca,0,-.306,-.15,.081,.013,.081)
        box(g,wood,0,-.287,.017,.097,.223,.048)
      }
    }
    bake(g,'held-weapon:'+index)
  }
  g.userData.held={body,index};held.add(g)
  return g
}
// Both hands come up and follow the view. B1826: a long gun is held closer, the right elbow bent and the left shoulder ahead,
// so that the left hand reaches the fore-end; the gun points as it does on a straight arm. animate() puts all of it back.
export function raiseArms(body,long){
  const {arms,forearms,body:torso}=body.userData.joints
  if(long){
    torso.rotation.y=-.28
    arms[1].rotation.set(.62,0,-.42);forearms[1].rotation.set(.832,.339,-.061)
    arms[0].rotation.set(1.113,0,.321);forearms[0].rotation.set(0,0,0)
    return
  }
  arms[1].rotation.set(1.5,0,-.06)
  arms[0].rotation.set(1.42,0,.36)
}

// Shot rays start at the chest of the shooter's own copy. The held model
// nearest that start is the one that fired, on this client and on others.
const onStage=o=>{while(o.parent)o=o.parent;return o.isScene}
const v=new T.Vector3()
function nearestGun(x,y,z,reach=1.3){
  let best=null,d=reach
  for(const g of held){
    if(!onStage(g)){held.delete(g);continue}
    const e=v.setFromMatrixPosition(g.matrixWorld).distanceTo({x,y,z})
    if(e<d){d=e;best=g}
  }
  return best
}
// The right hand of whoever is nearest, for a thrown grenade, or null.
export function handNear(x,y,z){
  const g=nearestGun(x,y,z)
  if(!g)return null
  g.parent.updateWorldMatrix(true,false)
  return g.parent.localToWorld(new T.Vector3(...hand))
}
const glow=c=>new T.MeshBasicMaterial({color:c})
const flashMats=[glow(0xfff4b0),glow(0xffb52e)],sparkMats=[glow(0xffe26b),glow(0xff8a1e),glow(0xffffff)],dentMat=glow(0x2c2632)
const cube=new T.BoxGeometry(),star=new T.OctahedronGeometry(.5)
function bit(g,geo,mat,x,y,z,w,h,d){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
// Raise the arm that fired, flash at the muzzle and return where it is.
function fire(g,x,y,z){
  const {body,index}=g.userData.held,f=g.parent,[mx,my,mz]=muzzles[index]||muzzles[0]
  raiseArms(body,index>0);g.visible=true
  f.updateWorldMatrix(true,false)
  // The flash hangs on the forearm, so a pistol put away next frame still shows it.
  const at=new T.Vector3(g.position.x+mx,g.position.y+my-.06,g.position.z+mz),o=group(f,at.x,at.y,at.z)
  bit(o,star,flashMats[0],0,0,0,.2,.34,.2);bit(o,star,flashMats[1],0,0,0,.34,.14,.14).rotation.y=.8
  setTimeout(()=>dispose(o),70)
  return f.localToWorld(at.set(g.position.x+mx,g.position.y+my,g.position.z+mz))
}
// The first car-shaped body the ray enters, past its own start (the shooter's own ride).
export function firstShell(list,ray){
  let best=null
  for(const s of list){const t=bodyHit(s,ray);if(t>.02&&t<=1&&!(best?.t<=t))best={...s,t}}
  return best
}
let dents=[],lastLabel=0
// An arcade clank on the bodywork: a white star, sparks, a dent that lingers and a caption.
function clank(o,at,from){
  const now=performance.now(),g=group(o),p=o.worldToLocal(at.clone())
  g.position.copy(p);g.lookAt(from)
  const flash=bit(g,star,flashMats[0],0,0,.05,.5,.5,.5),dent=bit(g,star,dentMat,0,0,0,.26,.26,.05)
  const sparks=Array.from({length:9},(_,i)=>{
    const a=i*2.4,r=.5+i%3*.25
    return {m:bit(g,cube,sparkMats[i%3],0,0,0,.035,.035,.2),dx:Math.sin(a)*r,dy:Math.cos(a)*r+.6,dz:1+i%4*.3}
  })
  const label=now-lastLabel>500&&sign(g,'KLÕNK!',0,.75,.3,.9,.32,'#af2634','#fff4ac',true)
  if(label)lastLabel=now
  dent.onBeforeRender=()=>{
    const t=(performance.now()-now)/1000
    flash.scale.setScalar(Math.max(.001,.5*(1-t/.15)))
    for(const {m,dx,dy,dz} of sparks){
      m.visible=t<.45
      m.position.set(dx*t*4,(dy*4-9*t)*t,dz*t*4);m.rotation.set(dy-t*6,dx,0)
    }
  }
  setTimeout(()=>{flash.visible=false;if(label)dispose(label)},600)
  dents.push(g)
  if(dents.length>16)dispose(dents.shift())
  setTimeout(()=>{if(dents.includes(g)){dents=dents.filter(d=>d!==g);dispose(g)}},5000)
}
// B929: one tracer segment [start,end] for a shot ray [x,y,z,X,Y,Z]. It starts at
// the muzzle of the held model when there is one, and a car on the way clanks.
export function tracer(ray){
  const [x,y,z,X,Y,Z]=ray,g=nearestGun(x,y,z),start=g?fire(g,x,y,z):new T.Vector3(x,y,z)
  const list=[]
  for(const o of shells){
    if(!onStage(o)){shells.delete(o);continue}
    const e=o.matrixWorld.elements
    if(Math.hypot(e[12]-x,e[14]-z)<220)list.push({type:o.userData.shell,x:e[12],y:e[13],z:e[14],a:Math.atan2(e[8],e[10]),o})
  }
  const hit=firstShell(list,ray),end=new T.Vector3(X,Y,Z)
  if(hit){
    const at=new T.Vector3(x+(X-x)*hit.t,y+(Y-y)*hit.t,z+(Z-z)*hit.t)
    clank(hit.o,at,new T.Vector3(x,y,z))
  }
  return [start,end]
}
