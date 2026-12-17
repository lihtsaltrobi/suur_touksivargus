// B894: the Song Festival Grounds' arch at Lauluväljak, with the choir stand, the paved dance
// square and the fire tower. Drawn in the city by the tile it stands in. The festival room,
// plugins/laulupidu, uses the same place: the arch frame is the room's frame.
import {T,group,box,cyl,orb,batch,sign} from './art.js'
import {gap,rectangle,within} from './roadway.js'
import {owns,frame} from './venues.js'

// +z looks out to the hill, +x is on the right of somebody on the stand who looks there.
export const place=frame(4088,-733,1.23)
export const rows=8,rowRise=.42,square={x:30,from:1,to:24}
const centre=34,inner=35.6,deep=1.5,reach=.8
// The LoD2 shell belongs to the neighbouring tile. Never rely on the
// drawing tile's solids or load order when replacing mapped footprints.
const lots=[[0,-3,76,26],[0,(square.from+square.to)/2,square.x*2,square.to-square.from],[-45,4,3.4,3.4]].map(([x,z,w,d])=>{
  const q=place.world(x,z)
  return {line:rectangle(q.x,q.z,place.a,w,d)}
})
export function archLot({line,holes}){
  return lots.some(lot=>within(lot.line,...line[0])||gap({line,holes},lot)===0)
}
// A place on the stand: row 0 is the lowest, side runs from -1 to 1.
export function stand(row,side){
  const r=inner+deep*(row+.5),o=side*reach
  return {x:Math.sin(o)*r,z:centre-Math.cos(o)*r,y:rowRise*(row+1),a:-o}
}
// The stand as straight pieces: {x, z, w, d, h, a}.
export function pieces(parts=10){
  const out=[]
  for(let i=0;i<rows;i++)for(let k=0;k<parts;k++){
    const q=stand(i,(k+.5)/parts*2-1),r=inner+deep*(i+1)
    out.push({...q,w:2*r*Math.tan(reach/parts)+.05,d:deep+.02,h:q.y,row:i})
  }
  return out
}
// The shell: from the high front rim back and down to the wall behind the last row.
function shell(g,color,inset){
  const n=20,m=5,xyz=[],index=[]
  for(let i=0;i<=n;i++){
    const o=Math.PI*i/n,c=Math.cos(o),s=Math.sin(o)
    for(let j=0;j<=m;j++){
      const v=j/m,x=-c*(37-5*v-inset),y=(1-v)*(25*s**.8)+v*(6.4*s**.35)+Math.sin(v*Math.PI)*2.2*s-inset
      const back=centre-Math.sqrt(Math.max(0,49.5**2-x*x)),z=(1-v)*(7.5+1.5*s)+v*(back+.4)
      xyz.push(x,Math.max(-.5,y),z)
    }
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;index.push(a,a+1,b,b,a+1,b+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(index)
  const flat=geo.toNonIndexed();flat.computeVertexNormals();geo.dispose()
  const mesh=new T.Mesh(flat,new T.MeshStandardMaterial({color,flatShading:true,roughness:.95,side:T.DoubleSide}));mesh.userData.own=true;mesh.castShadow=mesh.receiveShadow=true
  g.add(mesh)
}
export function drawArch(g){
  const body=group(g)
  box(body,0xb9b6ad,0,-1.6,(square.from+square.to)/2,square.x*2,3.2,square.to-square.from)
  for(let i=-5;i<=5;i++)box(body,0xa7a49b,i*5,.01,(square.from+square.to)/2,.08,.02,square.to-square.from)
  for(const q of pieces())box(body,q.row%2?0xb08a5c:0xa27d51,q.x,q.h/2-1,q.z,q.w,q.h+2,q.d).rotation.y=q.a
  // The wall behind the last row and the two feet of the rim.
  for(let k=0;k<12;k++){const o=((k+.5)/12*2-1)*reach,r=inner+deep*rows+.2;box(body,0xc9a873,Math.sin(o)*r,4.2,centre-Math.cos(o)*r,2*r*Math.tan(reach/12)+.1,6.4,.3).rotation.y=-o}
  for(const s of [-1,1])box(body,0xc9c7c0,s*36.6,.6,7.4,2.2,4.4,3.6)
  // The white front rim.
  for(let i=0;i<20;i++){
    const at=k=>{const o=Math.PI*k/20,s=Math.sin(o);return [-Math.cos(o)*37,25*s**.8,7.6+1.5*s]},[a,b]=[at(i),at(i+1)],dx=b[0]-a[0],dy=b[1]-a[1]
    box(body,0xf1efe8,(a[0]+b[0])/2,(a[1]+b[1])/2+.2,(a[2]+b[2])/2,Math.hypot(dx,dy)+.3,.7,1).rotation.z=Math.atan2(dy,dx)
  }
  // A second rail and the diagonal web follow the white rim. Keep the
  // underside clear over the choir and the full width of the dance square.
  for(let i=1;i<19;i++){
    const point=k=>{const a=k*Math.PI/20,h=Math.sin(a);return [-37*Math.cos(a),25*h**.8,7.6+1.5*h]}
    const [x,y,z]=point(i),[u,v,r]=point(i+1)
    for(const dy of [0,1.29]){
      const rib=box(body,dy?0xb7bdbe:0xe9e6de,(x+u)/2,(y+v+dy)/2-1.11,(z+r)/2,Math.hypot(u-x,v-y+dy)+.14,dy?.15:.26,.39)
      rib.rotation.z=Math.atan2(v-y+dy,u-x)
    }
    box(body,0xe9e6de,x,y-.48,z,.17,1.46,.42)
    if(i%2===0)box(body,0xffdb8a,x,y-1.36,z,.75,.32,.56)
  }
  // The fire tower.
  box(body,0xd2cfc6,-45,20,4,3.4,42,3.4);box(body,0x8c99a6,-45,20,5.75,1.2,38,.1);cyl(body,0x3a3f47,-45,41.8,4,4.4,1,4.4)
  for(let y=3;y<40;y+=3)box(body,0x6a7886,-45,y,5.83,1.23,.19,.09)
  for(const s of [-1,1])box(body,0xf3eee1,-45+s*1.35,20,5.72,.29,41,.26)
  box(body,0x495567,-45,39.2,4,4.81,.47,4.81)
  for(const d of [-1,1]){
    box(body,0x6d7f88,-45,40.5,4+d*2.35,4.84,.12,.12)
    box(body,0x6d7f88,-45+d*2.35,40.5,4,.12,.12,4.84)
    for(const x of [-2.35,0,2.35])box(body,0x6d7f88,-45+x,39.95,4+d*2.35,.13,1.14,.13)
  }
  batch(body)
  shell(g,0xdedbd2,0);shell(g,0xc29a66,.45)
  const label=sign(g,'LAULUVÄLJAK',0,-.1,square.to+.06,9,.5,'#1f3b5c','#ffffff');label.position.y=.32;label.position.z=square.from+.1
}
export const flame=g=>{const f=group(g,-45,43,4);orb(f,0xff8a1f,0,.6,0,2.4,3,2.4);orb(f,0xffd34e,0,.5,0,1.4,2.2,1.4);return f}

// Both tiles under the arch keep its ground clear; the one under its centre draws it.
let top
export const level=()=>top
// Tangents to concentric rows, split into four blocks by radial aisles.
export const benches=[]
for(let row=0;row<11;row++)for(const side of [-1,1])for(let n=0;n<6;n++){
  const radius=60+row*2.35+(row>=5?2.4:0)
  const angle=side*(.077+n*.071+(n>=3?.048:0))
  const q=place.world(Math.sin(angle)*radius,Math.cos(angle)*radius-26)
  benches.push({...q,a:place.a+angle,w:radius*.071-.36,row})
}
function audience(t,solid){
  for(const b of benches){
    if(!owns(t.x,t.z,b.x,b.z))continue
    const h=t.height(b.x,b.z),g=group(t.g,b.x,h,b.z,b.a)
    const shade=[0xc98443,0xe2a85c,0xcf884f][b.row%3]
    for(const z of [-.2,0,.2])box(g,shade,0,.46,z,b.w,.09,.18)
    for(const s of [-1,1]){
      box(g,0x293d49,b.w*.38*s,.14,0,.12,.58,.45)
      box(g,0x364956,b.w*.38*s,.39,0,.17,.08,.61)
    }
    box(g,0x344653,0,.29,0,b.w*.81,.12,.1)
    t.keep.push([b.x,b.z,b.w/2+.5])
    t.solids.push(solid(b.x,b.z,b.w,.58,h+.505,b.a))
  }
}
export function songArch(t,solid){
  if(Math.abs(t.x-place.x)>260||Math.abs(t.z-place.z)>260)return
  audience(t,solid)
  for(let x=-40;x<=40;x+=8)for(let z=-16;z<=24;z+=8){const q=place.world(x,z);if(owns(t.x,t.z,q.x,q.z))t.keep.push([q.x,q.z,6.5])}
  const foot=place.world(-45,4);if(owns(t.x,t.z,foot.x,foot.z))t.keep.push([foot.x,foot.z,4])
  if(!owns(t.x,t.z,place.x,place.z))return
  // The square lies level with the highest ground under it, so grass never shows through.
  top=-Infinity
  for(let x=-30;x<=30;x+=6)for(let z=1;z<=24;z+=4)top=Math.max(top,t.height(...Object.values(place.world(x,z)).slice(0,2)))
  top+=.06
  drawArch(group(t.g,place.x,top,place.z,place.a))
  const add=(x,z,w,d,h,a=0)=>{const q=place.world(x,z);t.solids.push(solid(q.x,q.z,w,d,top+h,place.a+a))}
  add(0,(square.from+square.to)/2,square.x*2,square.to-square.from,0)
  for(const q of pieces(6))if(q.row%2)add(q.x,q.z,q.w,deep*2,q.h,q.a)
  for(let k=0;k<6;k++){const o=((k+.5)/6*2-1)*reach,r=inner+deep*rows+.2;add(Math.sin(o)*r,centre-Math.cos(o)*r,2*r*Math.tan(reach/6),.4,7,-o)}
  for(const s of [-1,1])add(s*36.6,7.4,2.2,3.6,3)
  add(-45,4,3.4,3.4,41)
}
