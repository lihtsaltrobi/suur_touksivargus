// B1486: the basketball court on the lawn by the Varbola school, after Karl's photo: two green steel posts with
// white boards at the ends, a small football goal on the grass in front, a little green bin and a plank bench beside
// it. B1499: the court is the paved rectangle of the aerial photo, grey asphalt with white FIBA lines. B1487: the two cars on the verge of the school road. Built by the
// tile that holds the court, boxes batched; Kaarel, Andrus and the ball are in varbola-court.js.
import {T,group,box,cyl,batch} from './art.js'
import {now} from './season.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {frame,world,pad,paint,lines,posts,rimHeight,rimR,reachOut,goal,bin,bench,clear,owns,cars,parked} from './varbola-court-rules.js'

const green=0x2f6b3a,white=0xf2f2ee,orange=0xd8551f,wood=0x8a6440,iron=0x2b2f33
floors.push(t=>{
  if(!owns(t))return
  t.keep.push(clear)
  // Cars first: they stand on their own, also while the houses of the tile are on their way.
  for(const c of cars){t.rides.push(parked(c));t.keep.push([c.x,c.z,3.2])}
  const base=t.height(frame.x,frame.z),g=group(t.g,frame.x,base,frame.z,frame.a)
  const y=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-base}
  const put=(u,v,w,d,top)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,base+top,frame.a))}
  surface(g,y)
  for(const u0 of posts){
    const s=Math.sign(-u0),yb=y(u0,0),rimU=u0+s*reachOut,arm=reachOut-rimR-.16
    cyl(g,green,u0,yb+1.7,0,.13,3.4,.13)
    box(g,green,u0+s*arm/2,yb+3.3,0,arm,.08,.08)
    box(g,green,u0+s*arm*.3,yb+2.95,0,arm*.68,.06,.06).rotation.z=s*.6
    // The board facing the court with its red square, the orange ring and a short white net under it.
    const bu=rimU-s*(rimR+.16)
    box(g,white,bu,yb+rimHeight+.32,0,.04,.9,1.2)
    box(g,orange,bu+s*.025,yb+rimHeight+.25,0,.01,.04,.5);for(const d of [-1,1])box(g,orange,bu+s*.025,yb+rimHeight+.43,d*.23,.01,.4,.04)
    box(g,orange,bu+s*.025,yb+rimHeight+.61,0,.01,.04,.5)
    box(g,orange,bu+s*.08,yb+rimHeight,0,.12,.03,.05)
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2,u=rimU+Math.cos(a)*rimR,v=Math.sin(a)*rimR
      box(g,orange,u,yb+rimHeight,v,.03,.025,.13).rotation.y=-a
      const net=box(g,white,rimU+Math.cos(a)*rimR*.8,yb+rimHeight-.2,Math.sin(a)*rimR*.8,.012,.4,.012);net.rotation.set(Math.sin(a)*.25,0,-Math.cos(a)*.25)
    }
    put(u0,0,.3,.3,3.4)
  }
  // The small goal, its mouth to the south; the net behind it drawn as a few thin grey strings, so it shows through.
  {
    const {u,v,w,h,d}=goal,yb=y(u,v),net=0xd6dadc
    for(const s of [-1,1]){
      cyl(g,white,u+s*w/2,yb+h/2,v,.05,h,.05)
      box(g,white,u+s*w/2,yb+.02,v-d/2,.04,.04,d)
      box(g,white,u+s*w/2,yb+h/2,v-d,.03,h,.03)
      for(const k of [1,2])box(g,net,u+s*w/2,yb+h*k/3,v-d/2,.012,.012,d)
    }
    box(g,white,u,yb+h,v,w+.05,.05,.05)
    for(const k of [0,1])box(g,white,u,yb+h*k+.02,v-d,w,.03,.03)
    for(let i=1;i<6;i++)box(g,net,u-w/2+w*i/6,yb+h/2,v-d,.012,h,.012)
    for(const k of [1,2])box(g,net,u,yb+h*k/3,v-d,w,.012,.012)
    for(let i=1;i<6;i++)box(g,net,u-w/2+w*i/6,yb+h,v-d/2,.012,.012,d)
    put(u,v-d/2,w+.1,d+.1,h)
  }
  // The little bin on its post, a lid on top.
  {
    const yb=y(bin.u,bin.v)
    cyl(g,iron,bin.u,yb+.35,bin.v,.06,.7,.06)
    cyl(g,green,bin.u,yb+.62,bin.v,.42,.52,.42)
    cyl(g,0x1f4a28,bin.u,yb+.9,bin.v,.44,.06,.44)
    put(bin.u,bin.v,.45,.45,.92)
  }
  // The bench: three planks on two iron frames, a backrest behind (+v), seen sitting it looks over the court.
  {
    const {u,v,w,h}=bench,yb=y(u,v)
    for(const s of [-1,1]){box(g,iron,u+s*(w/2-.15),yb+h/2,v,.06,h,.42);box(g,iron,u+s*(w/2-.15),yb+.72,v+.24,.06,.6,.05).rotation.x=-.18}
    for(let i=0;i<3;i++)box(g,wood,u,yb+h,v-.14+i*.14,w,.04,.12)
    for(let i=0;i<2;i++)box(g,wood,u,yb+.66+i*.18,v+.25+i*.035,w,.12,.03).rotation.x=-.18
    put(u,v,w,.5,h)
  }
  batch(g)
})

// B1499: the asphalt on a 1 m grid that follows the ground 3 cm up, and the lines as 7 cm strips 1 cm over it, heights
// taken on the same triangles. In winter it is lightly snowed over in patches, like the pavements, the lines still show.
const asphalt=new T.Color(0x6f716f),snow=new T.Color(.8,.84,.9),paint_=new T.Color(0xf4f4f0)
const hash=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5;return s-Math.floor(s)}
function surface(g,y){
  const nu=Math.round(pad.u1-pad.u0),nv=Math.round(pad.v1-pad.v0),du=(pad.u1-pad.u0)/nu,dv=(pad.v1-pad.v0)/nv
  const H=[],pos=[],col=[],idx=[],winter=now.season==='winter',c=new T.Color()
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=pad.u0+i*du,v=pad.v0+j*dv,h=y(u,v)+.03;H.push(h);pos.push(u,h,v)
    c.copy(asphalt).multiplyScalar(.94+.12*hash(i,j));if(winter)c.lerp(snow,.22+.3*hash(i*.37,j*.53));col.push(c.r,c.g,c.b)
  }
  const at=(i,j)=>j*(nu+1)+i
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)idx.push(at(i,j),at(i,j+1),at(i+1,j),at(i,j+1),at(i+1,j+1),at(i+1,j))
  // The height on those triangles, so the lines lie flat on the asphalt.
  const hAt=(u,v)=>{
    const fu=Math.min(nu-1e-6,Math.max(0,(u-pad.u0)/du)),fv=Math.min(nv-1e-6,Math.max(0,(v-pad.v0)/dv)),i=Math.floor(fu),j=Math.floor(fv),a=fu-i,b=fv-j
    const h00=H[at(i,j)],h10=H[at(i+1,j)],h01=H[at(i,j+1)],h11=H[at(i+1,j+1)]
    return a+b<1?h00+(h10-h00)*a+(h01-h00)*b:h11+(h01-h11)*(1-a)+(h10-h11)*(1-b)
  }
  const ground=new T.BufferGeometry()
  ground.setAttribute('position',new T.Float32BufferAttribute(pos,3));ground.setAttribute('color',new T.Float32BufferAttribute(col,3))
  ground.setIndex(idx);ground.computeVertexNormals()
  add(g,ground,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}))
  // Each segment cut in pieces of at most 1 m, so the strips bend with the grid.
  const lp=[],li=[],w=lines.width/2
  for(const line of paint())for(let k=0;k+1<line.length;k++){
    const [u0,v0]=line[k],[u1,v1]=line[k+1],L=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.ceil(L)),nx=-(v1-v0)/L*w,nz=(u1-u0)/L*w
    for(let m=0;m<n;m++){
      const a=m/n,b=(m+1)/n,ua=u0+(u1-u0)*a,va=v0+(v1-v0)*a,ub=u0+(u1-u0)*b,vb=v0+(v1-v0)*b,o=lp.length/3
      for(const [u,v] of [[ua+nx,va+nz],[ua-nx,va-nz],[ub+nx,vb+nz],[ub-nx,vb-nz]])lp.push(u,hAt(u,v)+.01,v)
      li.push(o,o+2,o+1,o+1,o+2,o+3)
    }
  }
  const marks=new T.BufferGeometry();marks.setAttribute('position',new T.Float32BufferAttribute(lp,3));marks.setIndex(li);marks.computeVertexNormals()
  add(g,marks,new T.MeshStandardMaterial({color:paint_,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
}
function add(g,geo,mat){const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.userData.own=true;g.add(m);return m}
