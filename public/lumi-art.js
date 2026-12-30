// B2099: how the shoveller's snow and tools look. A path near the player is one mesh of its own over the pavement: untouched
// snow, the cut edge where the shovel went, the ice, the sand and the banks beside it, all in the colours of its corners;
// where the ground is bare it goes under the path's own paving, which shows. A push of the shovel moves only the rows it touched (lumi.js says which), a few rows a picture;
// nothing of the tile is built again. The material is a plain one, so no shader program comes with it.
import {T,box,cyl,orb,group,bake,dispose} from './art.js'
import {hashAt,noiseAt} from './snow-bank-rules.js'
import {lift,decal} from './road-layers.js'
import {outside,floor} from './game.js'
import * as L from './lumi-rules.js'

const STEP=.2,END=.5,RIM=.95,LIFT=lift.surface+.004,UNDER=.05,ROWS=10,BUILD=6
let paint=null
const material=()=>{if(!paint){paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal});paint.name='Lumelükkaja rada'}return paint}
const snowy=[.73,.76,.79],grey=[.34,.36,.4],icy=[.36,.55,.70],gritty=[.31,.24,.15],stony=[.17,.16,.16]
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const mix=(o,b,k)=>{for(let i=0;i<3;i++)o[i]+=(b[i]-o[i])*k;return o}

// The columns across: every STEP on the path, closer at its edges, then over the banks to the ground.
const across=s=>{const w=s.wide/2,out=[];for(let v=-w;v<=w+1e-6;v+=STEP)out.push(+v.toFixed(3));for(const t of [.09,.24,.42,.6,.8,1])out.push(w+t*RIM);for(const t of [.09,.24,.42,.6,.8,1])out.unshift(-w-t*RIM);return out}

export function patch(s,st){
  const cols=across(s),nc=cols.length,nr=Math.round((s.len+2*END)/STEP)+1,n=nr*nc
  const at=new Float32Array(n*3),normal=new Float32Array(n*3),color=new Float32Array(n*3),ground=new Float32Array(n)
  const index=new Uint16Array((nr-1)*(nc-1)*6);let k=0
  for(let r=0;r<nr-1;r++)for(let c=0;c<nc-1;c++){const a=r*nc+c,b=a+nc;index[k++]=a;index[k++]=a+1;index[k++]=b;index[k++]=b;index[k++]=a+1;index[k++]=b+1}
  // The corners are kept from the path's middle: far from the world's origin a float is not fine enough.
  const base=floor(s.x,s.z),due=new Set(),rgb=[0,0,0]
  let row=0,mesh=null,geo=null
  const uOf=r=>r*STEP-END
  // Between the middles of the cells, held at the path's edge.
  function deep(list,u,v){
    const a=Math.max(0,Math.min(s.nu-1,u/L.C-.5)),b=Math.max(0,Math.min(s.nv-1,(v+s.wide/2)/L.C-.5)),i=Math.floor(a),j=Math.floor(b),fa=a-i,fb=b-j,i1=Math.min(s.nu-1,i+1),j1=Math.min(s.nv-1,j+1)
    // Steeper than a straight line between two cells, so that a cut looks cut.
    const p=smooth(fa),q=smooth(fb)
    return (list[i*s.nv+j]*(1-p)+list[i1*s.nv+j]*p)*(1-q)+(list[i*s.nv+j1]*(1-p)+list[i1*s.nv+j1]*p)*q
  }
  function bank(b,u){const a=Math.max(0,Math.min(s.nu-1,u/L.C-.5)),i=Math.floor(a),f=a-i;return b[i]*(1-f)+b[Math.min(s.nu-1,i+1)]*f}
  function shape(r){
    const u=uOf(r),end=smooth((u+END)/END)*smooth((s.len+END-u)/END)
    for(let c=0;c<nc;c++){
      const k=r*nc+c,v=cols[c],x=s.x+at[k*3],z=s.z+at[k*3+2],out=Math.abs(v)-s.wide/2,j=hashAt(x,z,21)-.5,big=noiseAt(x,z,1.1,5)-.5
      let h,cover
      if(out<=0){
        const d=deep(st.cells,u,v);h=d*L.UNIT;cover=smooth((d-.25)/1.6)
        const ice=smooth(deep(st.ice,u,v)/L.HITS*1.8),grit=ice>.4?0:smooth(deep(st.sand,u,v)*1.6-.3)
        // Grey where the cut thins out to the ground.
        rgb[0]=grey[0];rgb[1]=grey[1];rgb[2]=grey[2];mix(rgb,stony,grit);mix(rgb,gritty,grit*hashAt(x,z,23)**1.5);mix(rgb,icy,ice)
        mix(rgb,snowy,cover);h+=.014*ice+.006*grit-UNDER*(1-Math.max(cover,ice,grit))+cover*(.022*j+.05*big+.035*(noiseAt(x,z,2.6,7)-.5))
      }else{
        const t=out/RIM,n=bank(st.bank[v>0?1:0],u),heaped=L.bankHeight(n)*(t<.42?smooth(.35+t/.42*.65):1-smooth((t-.42)/.58))
        h=.09*(1-smooth(t*1.05))*(1+1.4*big)+heaped*(1+.5*big+.3*j);cover=1
        rgb[0]=snowy[0];rgb[1]=snowy[1];rgb[2]=snowy[2];mix(rgb,grey,Math.min(.3,n*.006)*(.4+noiseAt(x,z,.45,8))) // thrown snow is a little dirty
        if(c===0||c===nc-1)h=-LIFT-.03 // the outer edge goes into the ground
      }
      h*=end;if(r===0||r===nr-1)h=-LIFT-.03
      const tone=1+.05*j+.1*(noiseAt(x,z,.5,3)-.5);color[k*3]=rgb[0]*tone;color[k*3+1]=rgb[1]*tone;color[k*3+2]=rgb[2]*tone
      at[k*3+1]=ground[k]+LIFT+h
    }
  }
  function light(r){
    const a=Math.max(0,r-1),b=Math.min(nr-1,r+1),cs=Math.cos(s.a),sn=Math.sin(s.a)
    for(let c=0;c<nc;c++){
      const k=r*nc+c,l=Math.max(0,c-1),m=Math.min(nc-1,c+1),du=(at[(b*nc+c)*3+1]-at[(a*nc+c)*3+1])/((b-a)*STEP),dv=(at[(r*nc+m)*3+1]-at[(r*nc+l)*3+1])/(cols[m]-cols[l])
      const nx=-(du*cs-dv*sn),nz=-(du*sn+dv*cs),q=1/Math.hypot(nx,1,nz);normal[k*3]=nx*q;normal[k*3+1]=q;normal[k*3+2]=nz*q
    }
  }
  const o={
    s,rows:nr,get ready(){return !!mesh},get waiting(){return due.size},get mesh(){return mesh},
    // The rows that a cell (or a bin of a bank) reaches.
    touch(i){const u=(i+.5)*L.C+END,a=Math.max(0,Math.floor((u-L.C)/STEP)),b=Math.min(nr-1,Math.ceil((u+L.C)/STEP));for(let r=a;r<=b;r++)due.add(r)},
    all(){for(let r=0;r<nr;r++)due.add(r)},
    // One picture's share of the work: the ground under a few rows, then the shape of those that changed.
    step(){
      if(row<nr){
        for(let e=Math.min(nr,row+BUILD);row<e;row++)for(let c=0;c<nc;c++){const k=row*nc+c,[x,z]=L.world(s,uOf(row),cols[c]);at[k*3]=x-s.x;at[k*3+2]=z-s.z;ground[k]=floor(x,z,base+.6)-base}
        if(row<nr)return
        for(let r=0;r<nr;r++)due.add(r)
      }
      if(!due.size)return
      const some=[];for(const r of due){some.push(r);due.delete(r);if(some.length>=(mesh?ROWS:nr))break}
      for(const r of some)shape(r)
      const lit=new Set();for(const r of some)for(let q=Math.max(0,r-1);q<=Math.min(nr-1,r+1);q++)lit.add(q)
      for(const r of lit)light(r)
      if(!mesh){
        geo=new T.BufferGeometry()
        for(const [name,a] of [['position',at],['normal',normal],['color',color]])geo.setAttribute(name,new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage))
        geo.setIndex(new T.BufferAttribute(index,1));geo.boundingSphere=new T.Sphere(new T.Vector3(0,.2,0),Math.hypot(s.len/2+1,s.wide/2+1.2)+1)
        mesh=new T.Mesh(geo,material());mesh.name=s.name+' · lumi';mesh.position.set(s.x,base,s.z);mesh.receiveShadow=true;mesh.userData.tileGeometry=true;mesh.userData.soft=true
        outside.add(mesh)
      }else for(const name of ['position','normal','color'])geo.attributes[name].needsUpdate=true
    },
    // The height over the ground at a place of the path, for what stands or falls there.
    depth:(u,v)=>L.UNIT*deep(st.cells,u,v),
    drop(){if(mesh){mesh.removeFromParent();geo.dispose();mesh=null}due.clear()}
  }
  return o
}

// ---- The tools, in the frame of who holds them: before them is -z, their hands about a metre up. Each one draw.
const wood=0x9b7a4c,steel=0x8d949c,red=0xb8382c
function bar(g,color,a,b,thick){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz),m=cyl(g,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,thick,l,thick);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/l,dy/l,dz/l));return m}
export const hands={labidas:[[.02,1.04,-.2],[-.03,.68,-.45]],kang:[[.05,1.25,-.42],[-.05,.88,-.42]],liiv:[[.32,.86,-.34],[-.34,.72,-.12]]}
export const make={
  labidas(p){
    const g=group(p),b=group(g)
    bar(b,wood,[0,1.06,-.18],[0,.12,-.74],.035);box(b,wood,0,1.07,-.17,.16,.04,.04)
    const blade=group(b,0,.17,-.8);blade.rotation.x=-.42;box(blade,red,0,0,0,.76,.34,.025);box(blade,steel,0,-.175,0,.76,.03,.03);for(const e of [-1,1])box(blade,red,e*.375,0,-.05,.02,.32,.1)
    bake(b,'lumi-labidas')
    const snow=group(g,0,.2,-.95);orb(snow,0xe9eef5,-.14,0,0,.5,.3,.36);orb(snow,0xf3f6fa,.16,.03,.02,.46,.34,.34);orb(snow,0xeef2f8,0,.08,-.05,.4,.3,.3);snow.visible=false
    g.userData.snow=snow;return g
  },
  kang(p){const g=group(p),b=group(g);cyl(b,steel,0,.85,-.45,.035,1.4,.035);box(b,0x5d646c,0,.1,-.45,.11,.2,.018);cyl(b,0x2b3036,0,1.4,-.45,.05,.24,.05);bake(b,'lumi-kang');return g},
  liiv(p){const g=group(p),b=group(g,-.34,.46,-.12);cyl(b,0x39424c,0,0,0,.3,.28,.3);cyl(b,0x8a673c,0,.13,0,.27,.03,.27);bar(b,steel,[-.14,.13,0],[0,.27,0],.014);bar(b,steel,[.14,.13,0],[0,.27,0],.014);bake(b,'lumi-liiv');return g}
}
export const drop=dispose
