// B2280: what stands on a street of the night round beside its snow (plough-art.js ground()): the wooden posts along the kerb, whole or
// bent over, the snow on a car that waits to be dug out, and the line on the ground that shows the driver the way between the cars.
import {T,box,orb,group,bake,dispose} from './art.js'
import {slab} from './props-rules.js'
import {outside,floor} from './game.js'
import {world,angleAt,C,UNIT,EDGE} from './plough-ground-rules.js'
import {lane,WIDE,DEPTH} from './night-plough-rules.js'

// The posts of a stretch of the street, one mesh; list: [{u, v, hit}]. A whole one stops a walker.
export function posts(s,key,list){
  const [x0,z0]=world(s,list[0].u,0),y0=floor(x0,z0),g=group(outside,x0,y0,z0),b=group(g),solids=[];g.name='Tänavapostid'
  for(const q of list){
    const [x,z]=world(s,q.u,q.v),y=floor(x,z)-y0,a=angleAt(s,q.u),o=group(b,x-x0,y,z-z0,-a)
    if(q.hit)o.rotation.set(Math.sign(q.v)*1.05,-a,.25,'YXZ');else solids.push(slab(x,z,.2,.2,y0+y+1.25,-a))
    box(o,0x9b7443,0,.58,0,.13,1.25,.13);box(o,0xe2552a,0,1.12,0,.145,.17,.145);box(o,0xf4f6f2,0,.93,0,.145,.1,.145);if(!q.hit)orb(o,0xf2f6fb,0,1.24,0,.19,.12,.19)
  }
  bake(b,'oosahk-'+key);return {g,solids,drop:()=>dispose(g)}
}
// The snow over a walled-in car, as high as `part` of it still lies before the car. car: {x, z, a, w, l}.
export function cap(car){
  const g=group(outside,car.x,floor(car.x,car.z),car.z,car.a),b=group(g),w=car.w,l=car.l;g.name='Lumi auto peal'
  // A dome over the roof, the bonnet and the boot, drifts up to the windows; the wheels' arches and a piece of glass still look out.
  orb(b,0xf0f5fb,0,1.42,.1,w*1.04,.95,l*.6);orb(b,0xf4f8fc,.08,1.02,-l*.33,w*1.1,.86,l*.42);orb(b,0xeaf0f7,-.06,1.04,l*.35,w*1.08,.9,l*.4)
  for(const e of [-1,1]){orb(b,0xe4ebf3,e*w*.56,.32,-.2*e,1,1.35,l*1.02);orb(b,0xdfe7f0,e*w*.6,.2,.9*e,1.3,1.1,l*.5)}
  orb(b,0xeaf0f7,0,.3,-l*.5,w*1.25,1.35,1.3);orb(b,0xeaf0f7,0,.3,l*.5,w*1.25,1.35,1.2)
  bake(b,'oosahk-autolumi-'+[w,l].join('-'));b.scale.y=1
  return {g,set(part){const k=.22+.78*Math.max(0,Math.min(1,part));b.scale.y=k;b.position.y=-.55*(1-k);b.visible=part>.02},drop:()=>dispose(g)}
}

// ---- The line: where the two ends of the blade go for a good driver, in dashes, from beside its hind wheels on, for the machine hides what is before it.
const MANY=11,GAP=2.8,LONG=1.5,THICK=.09;let paint=null
export function guide(){
  const at=new Float32Array(MANY*8*3),geo=new T.BufferGeometry(),index=[];for(let i=0;i<MANY*2;i++)for(const q of [0,1,2,2,1,3])index.push(i*4+q)
  geo.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));geo.setIndex(index)
  paint??=new T.MeshBasicMaterial({color:0x3ddc7a,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-400,toneMapped:false})
  const mesh=new T.Mesh(geo,paint);mesh.name='Lükkaja joon';mesh.frustumCulled=false;mesh.renderOrder=3;outside.add(mesh);let was=''
  return {
    mesh,
    // The machine is at u and goes dir; g: what lies on the street, so that the dashes lie on top of it: both edges of one as high, and no
    // higher than the night's snow, for on the slope of a bank it would stand up like a sail. A bank hides it.
    show(s,g,u,dir){
      const first=Math.ceil((u*dir-3)/GAP),key=s.id+dir+first;mesh.visible=true;if(key===was)return;was=key
      const [x0,z0]=world(s,u,0),y0=floor(x0,z0);mesh.position.set(x0,y0,z0);let k=0
      for(let i=0;i<MANY;i++)for(const e of [-1,1]){
        const w=(first+i)*GAP*dir,out=w<-1||w>s.len+1
        for(const f of [0,LONG*dir])for(const l of [-THICK,THICK]){
          const c=lane(s,w+f,dir)+e*(WIDE+.12),[x,z]=world(s,w+f,c+l),at0=(Math.floor((w+f)/C)+EDGE)*s.nv+Math.floor((c+s.wide/2)/C)+EDGE,deep=Math.min(DEPTH,Math.max(g.cells[at0-1]||0,g.cells[at0]||0,g.cells[at0+1]||0))
          at[k++]=out?0:x-x0;at[k++]=out?-9:floor(x,z)-y0+.08+deep*UNIT*1.35;at[k++]=out?0:z-z0
        }
      }
      geo.attributes.position.needsUpdate=true
    },
    hide(){mesh.visible=false},drop(){mesh.removeFromParent();geo.dispose()}
  }
}
