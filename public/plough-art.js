// B2106: how the clearing firm's work looks: the ground of a place (plough-ground-rules.js) with its snow, sand or leaves and the banks the
// blade leaves, the plough and the brush in front of a machine, what stands beside a place, the yard and the kebab stand. A place near the
// player is one mesh in the colours of its corners, as the shoveller's paths are (lumi-art.js); a stroke of the blade moves only the rows it
// changed, a few rows a picture. Everything else is boxes in plain colours, baked where it keeps its shape.
import {T,box,cyl,orb,group,bake,dispose,vehicle} from './art.js'
import {hashAt,noiseAt} from './snow-bank-rules.js'
import {lift,decal} from './road-layers.js'
import {slab,toWorld} from './props-rules.js'
import {outside,floor} from './game.js'
import {C,UNIT,EDGE,blade,world,angleAt} from './plough-ground-rules.js'

const LIFT=lift.surface+.004,UNDER=.05,ROWS=14,BUILD=4,STEP=C/2
let paint=null
const material=()=>{if(!paint){paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal});paint.name='Lükatav koht'}return paint}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mix=(o,b,k)=>{for(let i=0;i<3;i++)o[i]+=(b[i]-o[i])*k;return o}
// What lies there: its colours and how thick a unit of it looks; paving, bay lines and the yellow of what must stay free.
const looks={lumi:{a:[.72,.81,.84],b:[.5,.55,.6],tall:1},liiv:{a:[.42,.32,.19],b:[.3,.22,.12],tall:.3},leht:{a:[.5,.2,.04],b:[.42,.31,.05],c:[.24,.06,.02],tall:.55}}
const tar=[.105,.11,.12],gravel=[.21,.19,.165],white=[.55,.56,.54],yellow=[.62,.4,.04]

// B2280: a street of the night round is drawn in pieces (part: {from, to}, rows of cells), coarser along it. Towards the next piece a row
// more is reckoned than drawn, so that the light does not break between them.
export function ground(s,part){
  const along=part?1:2,UP=C/along,from=part?part.from:0,to=part?part.to:s.nu,g0=from>0?1:0,g1=to<s.nu?1:0,lo=Math.max(0,from-5),hi=Math.min(s.nu,to+5),far=part?3:1 // far: how far off the floor is looked for
  const nc=s.nv*2+1,nr=(to-from)*along+1+g0+g1,n=nr*nc,at=new Float32Array(n*3),normal=new Float32Array(n*3),color=new Float32Array(n*3),under=new Float32Array(n),index=new Uint32Array((nr-1-g0-g1)*(nc-1)*6)
  for(let r=g0,k=0;r<nr-1-g1;r++)for(let c=0;c<nc-1;c++){const a=r*nc+c,b=a+nc;index[k++]=a;index[k++]=a+1;index[k++]=b;index[k++]=b;index[k++]=a+1;index[k++]=b+1}
  // The corners are kept from the place's middle: far from the world's origin a float is not fine enough.
  const middle=((from+to)/2-EDGE)*C,[cx,cz]=part?world(s,middle,0):[s.x,s.z],turn=part?angleAt(s,middle):s.a
  const base=floor(cx,cz),shown=new Uint8Array((hi-lo)*s.nv),due=new Set(),rgb=[0,0,0],uOf=r=>(r-g0)*UP+(from-EDGE)*C,vOf=c=>c*STEP-EDGE*C-s.wide/2
  let row=0,mesh=null,geo=null,look=looks.lumi
  function deep(r,c){
    const a=Math.max(0,Math.min(hi-lo-1,(r-g0)/along+from-lo-.5)),b=Math.max(0,Math.min(s.nv-1,c/2-.5)),i=Math.floor(a),j=Math.floor(b),p=a-i,q=b-j,i1=Math.min(hi-lo-1,i+1),j1=Math.min(s.nv-1,j+1)
    return (shown[i*s.nv+j]*(1-p)+shown[i1*s.nv+j]*p)*(1-q)+(shown[i*s.nv+j1]*(1-p)+shown[i1*s.nv+j1]*p)*q
  }
  // A bank is a long heap: where it is high its tops are taken from their surroundings.
  function high(r,c){
    const d=deep(r,c);if(d<9)return d
    let sum=2*d,n=2;for(const [i,j] of [[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0]]){const a=r+i*along,b=c+j;if((g0||a>=0)&&b>=0&&(g1||a<nr)&&b<nc){sum+=deep(a,b);n++}}
    return Math.min(d,sum/n+3)*(1-.25*smooth((d-30)/30))
  }
  // The paving under it: its colour, or false where the ground of the city shows.
  function paved(u,v,x,z){
    const zone=s.zones.find(q=>u>=q.u0-.01&&u<=q.u1+.01&&v>=q.v0-.01&&v<=q.v1+.01),inside=u>=0&&u<=s.len&&Math.abs(v)<=s.wide/2
    if(s.kind==='tanav'||s.line?!zone:!inside&&!zone)return false
    const t=1+.16*(noiseAt(x,z,2.2,4)-.5)+.14*(hashAt(x,z,9)-.5),from=s.kind==='oue'?gravel:tar;for(let i=0;i<3;i++)rgb[i]=from[i]*t
    if(zone&&Math.abs((((u+v)%1.5)+1.5)%1.5-.25)<.3)mix(rgb,yellow,.8)
    else if(s.kind==='parkla'&&Math.abs(v)>4&&Math.abs((u+1.25)%2.5-1.25)<.13)mix(rgb,white,.8)
    return true
  }
  function shape(r){
    const u=uOf(r),edge=!g0&&r===0||!g1&&r===nr-1
    for(let c=0;c<nc;c++){
      const k=r*nc+c,v=vOf(c),x=cx+at[k*3],z=cz+at[k*3+2],d=high(r,c),cover=smooth((d-.25)/1.6),j=hashAt(x,z,21)-.5,big=noiseAt(x,z,1.1,5)-.5
      const own=paved(u,v,x,z);let h=own?.012:-UNDER*(1-cover);if(!own){rgb[0]=.3;rgb[1]=.32;rgb[2]=.35}
      if(cover){
        const {a,b,c:deepest,tall}=look,m=noiseAt(x,z,.6,8),heap=smooth((d-9)/22) // heaped stuff is a little darker
        const to=deepest&&hashAt(x,z,31)<.34?deepest:m>.62?b:a;mix(rgb,to,cover);mix(rgb,b,cover*heap*.35*(.4+m))
        h+=cover*(d*UNIT*tall*(1+.35*big*smooth(d/20))+(.02*j+.04*big+.03*(noiseAt(x,z,2.6,7)-.5))*Math.min(1,tall+.2))
      }
      if(edge||c===0||c===nc-1)h=-LIFT-.03
      const tone=1+.06*j+.1*(noiseAt(x,z,.5,3)-.5);color[k*3]=rgb[0]*tone;color[k*3+1]=rgb[1]*tone;color[k*3+2]=rgb[2]*tone
      at[k*3+1]=under[k]+LIFT+h
    }
  }
  function light(r){
    const a=Math.max(0,r-1),b=Math.min(nr-1,r+1),cs=Math.cos(turn),sn=Math.sin(turn)
    for(let c=0;c<nc;c++){
      const k=r*nc+c,l=Math.max(0,c-1),m=Math.min(nc-1,c+1),du=(at[(b*nc+c)*3+1]-at[(a*nc+c)*3+1])/((b-a)*UP),dv=(at[(r*nc+m)*3+1]-at[(r*nc+l)*3+1])/((m-l)*STEP)
      const nx=-(du*cs-dv*sn),nz=-(du*sn+dv*cs),q=1/Math.hypot(nx,1,nz);normal[k*3]=nx*q;normal[k*3+1]=q;normal[k*3+2]=nz*q
    }
  }
  // The ground of the city under row r; between two points that were asked for, the middle.
  function measure(r){
    for(let c=0;c<nc;c++){const k=r*nc+c,[x,z]=world(s,uOf(r),vOf(c));at[k*3]=x-cx;at[k*3+2]=z-cz;if(!(c&1))under[k]=floor(x,z,base+.6*far)-base}
    for(let c=1;c<nc;c+=2){const k=r*nc+c;under[k]=(under[k-1]+under[k+1])/2}
  }
  return {
    s,get ready(){return !!mesh},get waiting(){return due.size},get mesh(){return mesh},rows:nr,
    // What lies there now: only the rows that differ are made anew.
    show(g,k){
      if(looks[k]&&looks[k]!==look){look=looks[k];for(let r=0;r<nr;r++)due.add(r)}
      for(let i=lo,q=0,o=lo*s.nv;i<hi;i++){let differs=false;for(let j=0;j<s.nv;j++,q++,o++)if(shown[q]!==g.cells[o]){shown[q]=g.cells[o];differs=true}if(differs){const m=(i-from)*along+g0;for(let r=Math.max(0,m-2*along-1);r<=Math.min(nr-1,m+3*along+1);r++)due.add(r)}}
    },
    // One picture's share of the work: the ground under a few rows, then the shape of those that changed.
    step(){
      if(row<nr){for(let e=Math.min(nr,row+BUILD);row<e;row++)measure(row);if(row<nr)return;for(let r=0;r<nr;r++)due.add(r)}
      if(!due.size)return
      const some=[];for(const r of due){some.push(r);due.delete(r);if(some.length>=(mesh?ROWS:nr/6))break}
      for(const r of some)shape(r)
      const lit=new Set();for(const r of some)for(let q=Math.max(0,r-1);q<=Math.min(nr-1,r+1);q++)lit.add(q)
      for(const r of lit)light(r)
      if(!mesh){
        if(due.size)return
        geo=new T.BufferGeometry();for(const [name,a] of [['position',at],['normal',normal],['color',color]])geo.setAttribute(name,new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage))
        geo.setIndex(new T.BufferAttribute(index,1));geo.boundingSphere=new T.Sphere(new T.Vector3(0,.3,0),Math.hypot((to-from)*C/2,s.wide/2+EDGE*C)+1+(part?1.5:0))
        mesh=new T.Mesh(geo,material());mesh.name='Lükatav koht';mesh.position.set(cx,base,cz);mesh.receiveShadow=true;mesh.userData.tileGeometry=true;mesh.userData.soft=true;outside.add(mesh)
        return
      }
      // Only what changed goes to the graphics card.
      const runs=[...lit].sort((a,b)=>a-b);let a=runs[0],b=a;const put=()=>{for(const name in geo.attributes)geo.attributes[name].addUpdateRange(a*nc*3,(b-a+1)*nc*3)}
      for(let i=1;i<runs.length;i++){if(runs[i]!==b+1){put();a=runs[i]}b=runs[i]}
      put();for(const name in geo.attributes){const q=geo.attributes[name];if(q.updateRanges.length>40)q.clearUpdateRanges();q.needsUpdate=true}
    },
    drop(){if(mesh){mesh.removeFromParent();geo.dispose();mesh=null}due.clear()}
  }
}

// ---- The plough or the brush in front of a machine, in the machine's frame: ahead is -z, its right +x. tool: what goes up and down.
const steel=0x8d949c,dark=0x2a2f36,rubber=0x17191c,amber=0xff9a1f
const nose={Tractor:0,Hiiluks:.5} // how much farther before the wheels the longer nose needs it
export const roof={Tractor:[.5,2.86,1.3],Hiiluks:[0,1.86,-.1]}
export function implement(parent,type,k,wide,colour){
  const g=group(parent),z=-blade.ahead-(nose[type]||0),tool=group(g,0,0,z),brush=k!=='lumi',w=wide*2+.1,turn=-Math.atan(blade.slant),key='plough-'+[type,brush?'hari':'sahk',wide,colour].join('-')
  const frame=group(tool);for(const x of [-.38,.38])box(frame,dark,x,.42,.55,.1,.1,1.1)
  box(frame,steel,0,.5,.18,.9,.14,.14)
  const face=group(frame,0,0,0,turn);let drum=null
  if(brush){
    drum=group(tool,0,.36,0,turn);const b=group(drum);for(let i=0;i<8;i++)cyl(b,i%2?0x2f6db3:0x23272d,-w/2+w*(i+.5)/8,0,0,.7,w/8,.7).rotation.z=Math.PI/2
    for(let i=0;i<6;i++){const a=i*Math.PI/3,q=box(b,0x4b525b,0,Math.cos(a)*.35,Math.sin(a)*.35,w,.04,.1);q.rotation.x=a}
    bake(b,key+'-rull');box(face,colour,0,.86,.02,w+.1,.07,.85);box(face,colour,0,.68,.42,w+.1,.34,.06);for(const e of [-1,1])box(face,dark,e*(w/2+.05),.6,.1,.05,.5,.6)
  }else{
    // The mouldboard, bent forward at the top, on a rubber edge; flags at its ends show the driver how far it reaches.
    for(const [y,o,tilt] of [[.24,0,.12],[.5,-.01,-.12],[.74,-.09,-.42]]){const q=box(face,colour,0,y,o,w,.29,.05);q.rotation.x=tilt}
    box(face,rubber,0,.07,.02,w,.12,.06);for(const e of [-.7,0,.7])box(face,steel,e*wide,.42,.07,.07,.66,.07)
    for(const e of [-1,1]){cyl(face,dark,e*(w/2-.06),1.05,0,.025,.5,.025);box(face,0xff5a3c,e*(w/2-.06),1.24,.06,.02,.14,.14)}
  }
  bake(frame,key)
  const lamp=roof[type]?box(g,amber,...roof[type],.17,.12,.17):null
  // down 0…1; run: turns the brush.
  g.userData.set=(down,run=0)=>{tool.position.y=.42*(1-down);tool.rotation.x=.1*(1-down);if(drum)drum.children[0].rotation.x+=run*.35;if(lamp)lamp.visible=run!==0&&performance.now()%900<480}
  g.userData.set(0);return g
}

// ---- What stands beside a place, each with what stops a walker. In the place's own frame: x along it from its middle, z across.
const roofOf=k=>k==='lumi'?0xf0f5fa:0x4b3f38
export function beside(s,k){
  const base=floor(s.x,s.z),g=group(outside,s.x,base,s.z,-s.a),solids=[],y=(u,v)=>{const [x,z]=world(s,u,v);return floor(x,z)-base},stop=(u,v,w,d,h)=>{const [x,z]=world(s,u,v);solids.push(slab(x,z,w,d,base+y(u,v)+h,-s.a))}
  g.name='Lükatava koha asjad'
  s.things.forEach((q,i)=>{
    const o=group(g,q.u-s.len/2,y(q.u,q.v),q.v);stop(q.u,q.v,q.w,q.d,q.kind==='auto'?1.5:q.kind==='karud'?2.1:1.05)
    if(q.kind==='auto'){
      const car=vehicle(o,'Hatch',[0x8c2f39,0x2f5d8c,0x4f7a3a,0xb98b2e][(i+s.id.length)%4]);car.rotation.y=Math.PI/2
      if(k==='lumi'){const b=group(o);for(const [x,h,w,t,d] of [[.25,1.44,2.5,.5,1.6],[-1.5,1,1.6,.42,1.75],[1.8,1.02,1.1,.4,1.6],[-.1,.2,5.2,.7,2.6]])orb(b,0xf2f6fb,x,h,0,w,t,d);bake(b,'plough-autolumi')}
      else if(k==='leht'){const b=group(o);for(let n=0;n<14;n++)box(b,[0xb5551c,0xc98a25,0x7a2a16][n%3],Math.sin(n*4.1)*1.6,n%3?1.5-.42*(Math.abs(Math.sin(n*4.1))>.55):1.46,Math.cos(n*2.7)*.6,.14,.02,.1).rotation.y=n;bake(b,'plough-autoleht')}
    }else if(q.kind==='hydrant'){
      const b=group(o);cyl(b,0xc8261c,0,.4,0,.26,.8,.26);orb(b,0xc8261c,0,.82,0,.32,.26,.32);for(const e of [-1,1])cyl(b,0xe9e4d4,e*.19,.55,0,.14,.12,.14).rotation.z=Math.PI/2;cyl(b,0xc8261c,.42,1.1,0,.04,2.2,.04);box(b,0xf6f2e6,.42,2.05,0,.34,.26,.03);box(b,0xc8261c,.42,2.05,-.02,.22,.06,.03);bake(b,'plough-hydrant')
    }else{
      const b=group(o);for(const x of [-1.9,1.9])for(const z of [-.85,.85])cyl(b,0x5b6670,x,1.05,z,.07,2.1,.07);box(b,roofOf(k),0,2.13,0,4,.09,1.9);box(b,0x7fa6b8,0,1.2,.88,3.7,1.3,.04)
      for(let n=0;n<5;n++){const x=-1.4+n*.55;box(b,0xa8b1b9,x,.72,0,.85,.42,.52);box(b,0x3a4048,x,.6,0,.7,.3,.4);box(b,0xd23c33,x+.45,1,0,.05,.05,.56);for(const e of [-.2,.2])cyl(b,0x1d2024,x+.3,.09,e,.14,.05,.14).rotation.x=Math.PI/2}
      bake(b,'plough-karud-'+(k==='lumi'))
    }
  })
  if(s.kind==='tanav')s.zones.forEach((q,i)=>{
    const u=(q.u0+q.u1)/2,v=s.wide/2+EDGE*C+1.6,o=group(g,u-s.len/2,y(u,v),v),b=group(o),wall=[0xb9a88c,0x9aa3a0][i%2];stop(u,v,4,3.2,2.7)
    box(b,wall,0,1.15,0,4,2.9,3.2);box(b,roofOf(k),0,2.68,0,4.3,.18,3.5);box(b,[0x35607a,0x7a4335][i%2],0,1,-1.61,2.9,2.1,.06);for(let n=0;n<4;n++)box(b,0x23282e,0,.45+n*.5,-1.65,2.8,.03,.02);box(b,0xd9d2c0,0,1.32,-1.66,.5,.05,.05);box(b,0xf6d23a,0,2.35,-1.63,1.3,.28,.03)
    bake(b,'plough-garaaz-'+i+(k==='lumi'))
  })
  return {g,solids,drop:()=>dispose(g)}
}

// ---- The yard: a shed with a work bench, a heap of sand, barrels and a spare blade; the sign over the gate is firm-street.js.
export const shed={u:0,v:-6,w:10,d:3.2,h:3.1}
export const fascia={y:2.72,z:shed.v+shed.d/2+.04,w:7.2,h:.76}
const stuffs=[[-9.4,-5.6,3.4,2.6,1.25,'liiv'],[7.6,-6.4,.7,.7,.95,'vaat'],[8.5,-6.3,.7,.7,.95,'vaat'],[8,-4.9,.7,.7,.95,'vaat'],[10.6,-3.4,.5,2.8,.95,'sahk']]
export function depot(set,k){
  const b=group(set.g),{u,v,w,d,h}=shed,front=v+d/2,y=(a,c)=>{const q=toWorld(set.g.position.x,set.g.position.z,set.g.rotation.y,a,c);return floor(q.x,q.z)-set.y}
  box(b,0x7d8a86,u,h/2-.15,v,w,h+.3,d);box(b,roofOf(k),u,h+.08,v,w+.5,.18,d+.7);for(let n=0;n<9;n++)box(b,0x71807b,u-w/2+.55+n*1.1,h/2,front+.02,.05,h,.04)
  box(b,0x2a3138,-2.6,1.15,front+.04,3.4,2.3,.05);for(let n=0;n<5;n++)box(b,0x3d4750,-2.6,.3+n*.44,front+.08,3.3,.04,.03) // the big door, the small one and a lit window
  box(b,0x8a4b2d,2,1.02,front+.04,.95,2.05,.05);box(b,0xffe2a3,3.7,1.5,front+.04,1.1,.8,.04);box(b,0xf0eadb,3.7,1.5,front+.07,.05,.8,.03);box(b,0xf0eadb,3.7,1.07,front+.08,1.3,.06,.12)
  for(const [x,z,wide,deep,,what] of stuffs){
    const g0=y(x,z)
    if(what==='liiv'){orb(b,0xb39464,x,g0+.1,z,3.4,2.3,2.6);orb(b,0xa6885a,x+.7,g0,z+.4,2.2,1.4,1.9);box(b,0x9b7a4c,x+1.2,g0+.95,z+.2,.05,1.1,.05).rotation.z=.4}
    else if(what==='vaat'){cyl(b,0x2f6db3,x,g0+.46,z,.62,.92,.62);for(const e of [.2,.46,.74])cyl(b,0x274f7c,x,g0+e,z,.65,.03,.65)}
    else{const q=group(b,x,g0,z);q.rotation.z=.16;box(q,0xe2852a,0,.45,0,.06,.7,deep);box(q,rubber,0,.07,0,.07,.12,deep)}
  }
  bake(b,'plough-yard-'+k);set.depot=b
}
export const depotSolids=q=>{const at=(u,v,w,d,h)=>{const o=toWorld(q.x,q.z,-q.a,u,v);return slab(o.x,o.z,w,d,floor(o.x,o.z)+h,-q.a)};return [at(shed.u,shed.v,shed.w,shed.d,shed.h),...stuffs.map(([u,v,w,d,h])=>at(u,v,w,d,h))]}

// ---- The kebab stand where one of the staff may be found.
export function kebabStand(q,a=.52){
  const y=floor(q.x,q.z),g=group(outside,q.x,y,q.z,a),b=group(g);g.name='Kebabiputka'
  box(b,0xd8452e,0,.55,0,2.6,1.1,1.7);box(b,0xf3e7cf,0,1.75,-.8,2.6,1.4,.08);for(const x of [-1.26,1.26])box(b,0xf3e7cf,x,1.75,0,.08,1.4,1.7);box(b,0xf3e7cf,0,1.12,.95,2.7,.07,.4)
  for(let n=0;n<6;n++)box(b,n%2?0xf7f2e4:0xd8452e,-1.1+n*.44,2.5,.35,.44,.07,2.3).rotation.x=.12
  cyl(b,0x8a4a24,.75,1.62,-.35,.34,.75,.34);cyl(b,0xb8733a,.75,1.75,-.35,.38,.3,.38);cyl(b,steel,.75,1.65,-.35,.04,1.15,.04);box(b,0xffc861,-.5,2.3,-.7,1.1,.1,.06)
  bake(b,'plough-kebab');return {g,solids:[slab(q.x,q.z,2.7,1.9,y+2.3,a)],drop:()=>dispose(g)}
}
// A bed of flowers that a plough took along, and the neighbour's car under all that snow.
export function mess(kind,x,z,a){
  const g=group(outside,x,floor(x,z),z,a),b=group(g)
  if(kind==='peenar'){box(b,0x4a3323,0,.04,0,2.6,.12,.9);for(let n=0;n<7;n++){const u=-1.1+n*.36,t=n%3;cyl(b,0x4d7a37,u,.2,.1*(n%2),.03,.32,.03).rotation.z=t-.9;orb(b,[0xd6334a,0xf0c22f,0xc65ad0][t],u+(t-.9)*-.16,.32,.1*(n%2),.13,.12,.13)}for(const u of [-.9,.3])box(b,0x6b5138,u,.12,-.55,.9,.2,.07).rotation.y=.3}
  else{orb(b,0xf2f6fb,0,.45,0,4.9,2.3,3);orb(b,0xe9eff6,-1.2,.3,.6,2.6,1.7,2);orb(b,0xeef3f9,1.3,.35,-.4,2.4,1.6,2.2);cyl(b,0x23282e,.6,1.8,.2,.02,.9,.02);box(b,0xd23c33,.6,2.2,.27,.1,.2,.14)}
  bake(b,'plough-mess-'+kind);return {g,solids:kind==='peenar'?[]:[slab(x,z,4,2.2,g.position.y+1.4,a)],drop:()=>dispose(g)}
}
