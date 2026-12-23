// B1535: small flags on staffs. One material per country (a 96 x 64 canvas, shared by every flag of it, also the
// B1476 motorcade's wing flags), and for buses, trolleybuses and trams two staffs on the front roof corners whose
// cloth waves in place: the vertices are rewritten each frame, nothing is allocated (flags-rules.js).
import {T,group,cyl} from './art.js'
import {mounts,staff,flagSize,flutter} from './flags-rules.js'

const materials=new Map()
export function flagMaterial([name,kind,c]){
  if(materials.has(name))return materials.get(name)
  const cv=document.createElement('canvas');cv.width=96;cv.height=64
  const x=cv.getContext('2d')
  if(kind==='h')c.forEach((col,i)=>{x.fillStyle=col;x.fillRect(0,i*64/c.length,96,64/c.length+1)})
  else if(kind==='v')c.forEach((col,i)=>{x.fillStyle=col;x.fillRect(i*96/c.length,0,96/c.length+1,64)})
  else{
    x.fillStyle=c[0];x.fillRect(0,0,96,64)
    x.fillStyle=c[1];x.fillRect(26,0,16,64);x.fillRect(0,24,96,16)
    if(c[2]){x.fillStyle=c[2];x.fillRect(30,0,8,64);x.fillRect(0,28,96,8)}
  }
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide})
  materials.set(name,m);return m
}
const cols=5,rows=2,[len,high]=flagSize
// A cloth of cols x rows quads; uv u=0 is the hoist on the staff. Its vertices are laid out by wave().
function cloth(flag){
  const geo=new T.PlaneGeometry(len,high,cols,rows)
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,-high,len/2),len+high)
  const m=new T.Mesh(geo,flagMaterial(flag))
  m.userData.tileGeometry=true // dispose() frees the geometry, never the shared material
  m.castShadow=false;m.position.y=staff
  return m
}
// Two staffs on the front roof corners of a section L metres long, leaning a little out and forward:
// the guest's on the right (+x, the doors' side), Estonia's on the left. Returns what wave() moves.
// back: how far behind the front, on the flat of the roof (B1821).
export function dress(g,guest,L,back=.32){
  const root=group(g),cloths=[],phase=Math.random()*6
  for(const {flag,side} of mounts(guest)){
    const s=group(root,side*(back>.5?.88:1.02),2.97,-L/2+back);s.rotation.set(-.14,0,-side*.16)
    cyl(s,0xd5d8dc,0,staff/2,0,.018,staff,.018)
    const c=cloth(flag);s.add(c);cloths.push(c)
  }
  return {g:root,guest,cloths,phase}
}
const f={}
// t seconds, speed m/s; far away the flags are hidden and left still.
export function wave(o,t,speed,seen){
  o.g.visible=seen
  if(!seen)return
  flutter(speed,f)
  const sin=Math.sin(f.droop),cos=Math.cos(f.droop)
  for(let n=0;n<o.cloths.length;n++){
    const a=o.cloths[n].geometry.attributes.position,p=a.array
    for(let iy=0,i=0;iy<=rows;iy++)for(let ix=0;ix<=cols;ix++,i+=3){
      const u=ix/cols*len,v=iy/rows*high,k=u/len
      // The hoist stays on the staff; out along the cloth it droops at a stop and ripples sideways.
      p[i]=f.amp*k*Math.sin(t*f.rate-u*28+o.phase+n*1.7)*(1+k)
      p[i+1]=-v-u*sin
      p[i+2]=u*cos
    }
    a.needsUpdate=true
  }
}
