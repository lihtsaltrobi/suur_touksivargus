// B1395: the ground of Tallinn airport in the tiles: the runway with its markings, the taxiways and the aprons.
// The outlines are in airport-data.js; nothing grows or stands there (city.js `grounds`).
import {pavement} from './road-mesh.js'
import {grounds,floors} from './city.js'
import {runway,taxiways,aprons,airside,width} from './airport-rules.js'

grounds.push((x,z)=>airside(x,z))
floors.push(airfield)
const pairs=list=>{const out=[];for(let i=0;i<list.length;i+=2)out.push([list[i],list[i+1]]);return out}
const lanes=taxiways.map(([w,...line])=>[w,pairs(line)]),fields=aprons.map(pairs)
const [wx,wz,ex,ez]=runway,long=Math.hypot(ex-wx,ez-wz),ux=(ex-wx)/long,uz=(ez-wz)/long
// A point d metres from the west end and `side` metres to the south of the centre line.
const at=(d,side=0)=>[wx+ux*d-uz*side,wz+uz*d+ux*side]
const tar=0x3b4150,lane=0x4b5263,slab=0x7f858d,paint=0xf6f4ea,gold=0xf2c230
// The digits 0, 2, 6, 8 from strokes on a 2 x 4 grid: [x0, y0, x1, y1], y grows away from the reader.
const strokes={
  0:[[0,0,0,4],[2,0,2,4],[0,0,2,0],[0,4,2,4]],2:[[0,0,2,0],[0,0,0,2],[0,2,2,2],[2,2,2,4],[0,4,2,4]],
  6:[[0,0,2,0],[0,0,0,4],[2,0,2,2],[0,2,2,2],[0,4,2,4]],8:[[0,0,0,4],[2,0,2,4],[0,0,2,0],[0,2,2,2],[0,4,2,4]]
}
// Everything painted on the runway, once for all: [from, to, side, width] along it, or [line, width].
const marks=[]
const along=(a,b,side,w)=>marks.push([[at(a,side),at(b,side)],w])
along(6,long-6,-width/2+1,.9);along(6,long-6,width/2-1,.9)
for(let d=130;d<long-140;d+=50)along(d,d+30,0,.9)
for(const end of [0,1]){
  const D=d=>end?long-d:d,k=end?-1:1
  const put=(a,b,side,w)=>along(Math.min(D(a),D(b)),Math.max(D(a),D(b)),side,w)
  for(let i=0;i<6;i++)for(const s of [-1,1])put(12,42,s*(2.7+i*3.2),1.8)
  for(const d of [300,600])for(const s of [-1,1]){put(d,d+(d===300?45:22),s*9,d===300?6:3);if(d===600)put(d,d+22,s*13.4,3)}
  const name=end?'26':'08'
  for(const [i,c] of [...name].entries())for(const [a,b,u,v] of strokes[c]){
    const X=q=>k*(-5+i*6+q*2),Y=q=>56+q*3.4,flat=b===v
    const p=flat?[D(Y(b)),X(a)-k*.6]:[D(Y(b)),X(a)],q=flat?[D(Y(v)),X(u)+k*.6]:[D(Y(v)),X(u)]
    marks.push([[at(...p),at(...q)],1.25])
  }
}
const near=(t,line,w)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const [x,z] of line){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return b+w>t.x-151&&a-w<t.x+151&&d+w>t.z-151&&c-w<t.z+151}
export function airfield(t){
  if(t.x<3600||t.x>7800||t.z<2100||t.z>3300)return
  const s=pavement(t)
  for(const ring of fields)if(near(t,ring,0))s.field(ring,.052,slab)
  for(const [w,line] of lanes)if(near(t,line,w))s.band(line,w,.06,lane)
  s.band([at(0),at(long)],width,.068,tar)
  for(const [w,line] of lanes)if(near(t,line,1))s.band(line,w>20?.4:.3,.084,gold)
  for(const [line,w] of marks)if(near(t,line,w))s.band(line,w,.09,paint)
  s.finish()
}
// The same on the maps (map-view.js): c draws in metres.
export function draft(c,x,z,r){
  if(x+r<3700||x-r>7700||z+r<2150||z-r>3150)return
  const trace=line=>{c.beginPath();for(const q of line)c.lineTo(...q)}
  c.fillStyle='#a9adb3';for(const ring of fields){trace(ring);c.closePath();c.fill()}
  c.strokeStyle='#8d929b';c.lineJoin='round';for(const [w,line] of lanes){trace(line);c.lineWidth=w;c.stroke()}
  c.strokeStyle='#4c5260';c.lineWidth=width;trace([at(0),at(long)]);c.stroke()
  c.strokeStyle='#f6f4ea';c.lineWidth=2;c.setLineDash([30,20]);c.stroke();c.setLineDash([])
}
