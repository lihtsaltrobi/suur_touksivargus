// B2291: what one sees of a car's tyres: a tread and a ring on the side for each kind, laid round the wheels that turn (parts.js), and
// the wheels coming off and going on in Jasper's bay. Nothing is made until a car with other tyres is near.
import {T} from './art.js'
import {off,swapped,change} from './tyre-rules.js'
import {wheelSpots} from './tyres.js'

export const dressed=new Map() // id of a driven vehicle (lamps.js driven) → {rubber, was, fitted}
const looks={
  summer:{ring:0xf2c230,blocks:0},
  winter:{ring:0xf4f7fa,blocks:26,high:.018,wide:.1,deep:.045,colour:0x2b2f38},
  gravel:{ring:0,blocks:13,high:.05,wide:.115,deep:.085,colour:0x1d1c1a}
}
let material=null
const shapes=new Map()
// Round the x axis, for a wheel of radius 1 by y and z; x is in metres.
function shape(kind,r){
  const key=kind+r.toFixed(2);if(shapes.has(key))return shapes.get(key)
  const l=looks[kind],at=[],by=[],paint=[],index=[],c=new T.Color()
  const add=(geo,colour)=>{
    const n=at.length/3,a=geo.attributes.position,b=geo.attributes.normal;c.set(colour)
    for(let i=0;i<a.count;i++){at.push(a.getX(i),a.getY(i),a.getZ(i));by.push(b.getX(i),b.getY(i),b.getZ(i));paint.push(c.r,c.g,c.b)}
    for(let i=0;i<geo.index.count;i++)index.push(n+geo.index.getX(i));geo.dispose()
  }
  if(l.ring)for(const d of [-1,1]){const g=new T.RingGeometry(r*.74,r*.82,28);g.rotateY(d*Math.PI/2);g.translate(d*.138,0,0);add(g,l.ring)}
  for(let i=0;i<l.blocks;i++)for(const d of [-1,1]){
    const g=new T.BoxGeometry(l.wide,l.high,l.deep);g.translate(d*.068,r+l.high/2-.006,0);g.rotateX((i+(d>0?.5:0))/l.blocks*2*Math.PI);add(g,l.colour)
  }
  const geo=new T.BufferGeometry()
  for(const [k,v] of [['position',at],['normal',by],['color',paint]])geo.setAttribute(k,new T.Float32BufferAttribute(v,3))
  geo.setIndex(index);shapes.set(key,geo);return geo
}
// s: parts.js's record of one vehicle; wheels: its wheels, their places set for this frame.
export function dress(s,id,wheels,now){
  const d=dressed.get(id),t=d?now-d.fitted:Infinity,kind=d?swapped(t)?d.rubber:d.was:''
  if(s.tread&&(s.tread.kind!==kind||s.tread.on!==s.hold)){s.tread.g.removeFromParent();s.tread=null}
  const out=t<change?off(t):0
  if(out)for(const q of wheels){q.m.position.x+=Math.sign(q.home.x)*out*.75;q.m.rotateX(out*2.2)}
  if(!kind||!looks[kind])return
  if(!s.tread){
    material||=new T.MeshStandardMaterial({vertexColors:true,roughness:.9})
    const g=new T.Group()
    for(const q of wheels){const m=new T.Mesh(shape(kind,q.radius),material);m.matrixAutoUpdate=true;g.add(m)}
    s.hold.parent.add(g);s.tread={g,kind,on:s.hold}
  }
  s.tread.g.visible=s.hold.visible
  wheels.forEach((q,i)=>{const m=s.tread.g.children[i];if(m){m.position.copy(q.m.position);m.quaternion.copy(q.m.quaternion)}})
}
// B2343: the same round the wheels of a car that only stands there (vehicle(), in the salon): a group to put into it, or null.
export function treads(type,kind){
  const at=wheelSpots[type];if(!at||!looks[kind])return null
  material||=new T.MeshStandardMaterial({vertexColors:true,roughness:.9})
  const [track,ahead,behind,size]=at,m=new T.InstancedMesh(shape(kind,size/2),material,4),q=new T.Matrix4()
  for(let i=0;i<4;i++)m.setMatrixAt(i,q.makeTranslation((i&1?1:-1)*track,size/2,i<2?ahead:behind));return m
}
