// B1290 (M234): what hangs on a figure by one end: a ponytail, long hair, braids, earrings, the bag, the end of a scarf, the
// skirts of an open jacket (B1289). Their corners hang on joints of their own in the figure's one skinned mesh, as the
// brows do (face-art.js): at rest a joint IS the head's, the body's or the arm's, so it costs nothing and nothing has moved.
// While somebody is near, the joint is that one turned about the place the thing is fastened at (loose.js, the springs
// of loose-rules.js), so it keeps its length and is never anywhere but at its owner.
import * as T from './vendor/three.module.min.js'
import {still} from './loose-rules.js'

const mark=name=>{const g=new T.Group();g.name='loose '+name;g.userData.mark=true;return g}
// at: where it is fastened, in the space of the limb it hangs on. part: which corners of the piece hang loose, null for all.
// spring: which of kinds; back, on: how far it swings back and forward (radians): hair behind the head does not go into
// the back, nor a jacket into the belly. k, side, spin: how much of the spring's swing, of that to the sides and about the
// upright it does.
const strand=(name,spring,at,part,back,on,k=1,side=1,spin=1)=>({mark:mark(name),spring,at,part,back,on,k,side,spin})
const tail=[
  strand('tail','hair',[0,1.645,.196],(x,y,z)=>y<1.6&&z>.215,-.8,.14),
  // Hers is tied high; the hair drawn to the tie is not of it.
  strand('high tail','hair',[0,1.8,.196],(x,y,z)=>z>.222&&y<1.76&&(y>1.69||y<1.6),-.8,.12)]
const long=strand('long hair','hair',[0,1.62,.17],(x,y)=>y<1.5,-.45,0,.55,.35,.5)
const braids=[-1,1].map(d=>strand('braid '+d,'hair',[d*.142,1.6,.09],(x,y,z)=>y<1.585&&x*d>.08&&z<.075,-.02,.55,.7,.5,.4))
const rings=[-1,1].map(d=>strand('earring '+d,'hair',[d*.15,1.609,-.004],x=>x*d>0,-.6,.6,.8,.9,0))
const bags=[strand('satchel','bag',[-.042,1.17,.19],null,-.3,.02,.9),strand('purse','bag',[.02,-.37,-.08],null,-.35,.35,1.2,1.2),strand('tote','bag',[-.1,-.1,.02],null,-.3,.3,1,.7,.5)]
const scarf=strand('scarf','cloth',[-.08,1.42,-.16],(x,y,z)=>y<1.345&&z<-.13&&x<0,0,.5,1.1,.8,.5)
const jacket=[strand('jacket front','cloth',[0,1.02,-.1],(x,y,z)=>y<.97&&z<-.03,0,.4,.8,.3,.3),strand('jacket back','cloth',[0,1.02,.1],(x,y,z)=>y<.97&&z>=-.03,-.4,0,.8,.3,.3)]

// B1982: the same on a smaller head, once for all who have it.
const small=new Map()
function smaller(what,k){
  if(!small.has(what))small.set(what,{...what,at:[what.at[0]*k,1.5+(what.at[1]-1.5)*k,what.at[2]*k],part:what.part&&((x,y,z)=>what.part(x/k,1.5+(y-1.5)/k,z/k))})
  return small.get(what)
}
const turn=new T.Matrix4(),angles=new T.Euler(0,0,0,'ZYX'),none=[]
export class Strands{
  constructor(){this.list=[];this.marks=[];this.limbs=[];this.springs={};this.on=false;this.joints=null;this.skeleton=null;this.first=0}
  // The meshes hang on limb. woman: her head is a little smaller about the foot of the neck (person-model.js folkFor).
  add(what,limb,meshes,k=1){
    if(k!==1)what=smaller(what,k)
    const {part}=what
    for(const m of meshes){
      const was=m.userData.hold
      m.userData.hold=v=>!part||part(v.x,v.y,v.z)?what.mark:was?was(v):limb
    }
    this.list.push(what);this.marks.push(what.mark);this.limbs.push(limb);this.springs[what.spring]??=still()
  }
  wear(skeleton,first){this.skeleton=skeleton;this.first=first}
  show(on){
    if(this.on===on||!this.skeleton)return
    this.on=on
    const {bones}=this.skeleton
    if(on&&!this.joints)this.joints=this.marks.map(()=>({matrixWorld:new T.Matrix4()}))
    for(let i=0;i<this.marks.length;i++)bones[this.first+i]=on?this.joints[i]:this.limbs[i]
  }
  // Before the skin's joints are read (weld.js): where the limb is now, and turned about the fastening.
  place(){
    if(!this.on)return
    for(let i=0;i<this.list.length;i++){
      const {spring,at,back,on,k,side,spin}=this.list[i],s=this.springs[spring],e=turn.elements,x=at[0],y=at[1],z=at[2]
      turn.makeRotationFromEuler(angles.set(Math.max(back,Math.min(on,s.p*k)),s.t*spin,s.r*side))
      e[12]=x-e[0]*x-e[4]*y-e[8]*z;e[13]=y-e[1]*x-e[5]*y-e[9]*z;e[14]=z-e[2]*x-e[6]*y-e[10]*z
      this.joints[i].matrixWorld.multiplyMatrices(this.limbs[i].matrixWorld,turn)
    }
  }
}
// What of a head's pieces hangs loose. hung: headOf()'s meshes by slot (person-model.js).
export function looseHead(strands,{head,body,hung,style,woman}){
  const k=woman?.95:1,hair=[...hung.hair||none,...hung.high||none]
  if(style===2)strands.add(tail[woman?1:0],head,hair,k)
  else if(style===4)strands.add(long,head,hair,k)
  else if(style===6)for(const b of braids)strands.add(b,head,hair,k)
  if(hung.jewel1)for(const r of rings)strands.add(r,head,hung.jewel1,k)
  if(hung.scarf)strands.add(scarf,body,hung.scarf)
}
export const looseBag=(strands,type,limb,meshes)=>strands.add(bags[type],limb,meshes)
export const looseJacket=(strands,body,meshes)=>{for(const j of jacket)strands.add(j,body,meshes)}
