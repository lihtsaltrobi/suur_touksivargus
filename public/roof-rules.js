// B1465: what is overhead around the camera, so rain and snow stop at roofs and canopies, not
// inside them. A 40 m square of half-metre cells holds the highest top of any solid or cover over
// each cell, filled by scanlines and refilled after a few metres or a second and a half.
// A drop below that top is under a roof (or inside the building) and is not drawn. Pure, no three.js.
export const span=40,cell=.5,cells=span/cell
export function coverGrid(){return {x0:NaN,z0:NaN,cx:NaN,cz:NaN,at:-Infinity,times:0,top:new Float32Array(cells*cells).fill(-Infinity)}}
// Rings of a solid: its outline and courtyards (even-odd keeps a courtyard open), or a turned box.
const rings=new WeakMap()
function outline(b){
  let r=rings.get(b)
  if(r)return r
  if(b.line)r=[b.line,...(b.holes||[])]
  else{
    const {x,z,w,d,c,s}=b,pt=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
    r=[[pt(-w/2,-d/2),pt(w/2,-d/2),pt(w/2,d/2),pt(-w/2,d/2)]]
  }
  rings.set(b,r);return r
}
const hits=[]
function stamp(g,b){
  const h=b.h
  if(!(h>-Infinity))return
  let x0,x1,z0,z1
  if(b.line){x0=b.minX;x1=b.maxX;z0=b.minZ;z1=b.maxZ}
  else{const r=(b.w+b.d)/2;x0=b.x-r;x1=b.x+r;z0=b.z-r;z1=b.z+r}
  if(x1<g.x0||x0>g.x0+span||z1<g.z0||z0>g.z0+span)return
  const R=outline(b),j0=Math.max(0,Math.ceil((z0-g.z0)/cell-.5)),j1=Math.min(cells-1,Math.floor((z1-g.z0)/cell-.5))
  for(let j=j0;j<=j1;j++){
    const zc=g.z0+(j+.5)*cell;let n=0
    for(let q=0;q<R.length;q++)for(let k=0,ring=R[q],m=ring.length;k<m;k++){
      const p=ring[k],o=ring[k+1<m?k+1:0],ax=p[0],az=p[1],bx=o[0],bz=o[1]
      if((az<=zc)===(bz<=zc))continue
      // B1982: put in its place at once, in a list that is kept: emptied and sorted by a function it was made anew for each row.
      const at=ax+(zc-az)*(bx-ax)/(bz-az);let i=n++
      for(;i>0&&hits[i-1]>at;i--)hits[i]=hits[i-1]
      hits[i]=at
    }
    for(let k=0;k+1<n;k+=2){
      const i0=Math.max(0,Math.ceil((hits[k]-g.x0)/cell-.5)),i1=Math.min(cells-1,Math.ceil((hits[k+1]-g.x0)/cell-.5)-1)
      for(let i=i0,o=j*cells;i<=i1;i++)if(g.top[o+i]<h)g.top[o+i]=h
    }
  }
}
// Centre the grid on x,z and stamp every list of solids into it.
export function fill(g,lists,x,z,now=0){
  g.cx=x;g.cz=z;g.at=now;g.times++
  g.x0=Math.floor(x/cell)*cell-span/2;g.z0=Math.floor(z/cell)*cell-span/2
  g.top.fill(-Infinity)
  for(const list of lists)if(list)for(const b of list)stamp(g,b)
}
// Refill only once the camera has moved 3 m (drops reach 16 m out, the grid 20 m) or tiles may have changed.
// more(x,z): a list asked only then.
export function refresh(g,lists,x,z,now,more){
  if(Math.abs(x-g.cx)>3||Math.abs(z-g.cz)>3||now-g.at>1.5||!(now>=g.at))fill(g,more?[...lists,more(x,z)]:lists,x,z,now)
}
// B2432: the road and rail bridges (grades.js) as such turned boxes, piece by piece; not their ends, which ease into the ground.
const spans=new WeakMap()
function spanOf(g){
  let list=spans.get(g.line)
  if(list)return list
  spans.set(g.line,list=[])
  const put=(a,b,h,wide)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l>.05)list.push({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,w:wide,d:l+.6,c:dz/l,s:dx/l,h})}
  if(g.kind==='rail'){const [a,b]=g.bridge,at=p=>g.line.reduce((m,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.hypot(m[0]-p[0],m[1]-p[1])?q:m)[2];put(a,b,Math.max(at(a),at(b)),g.width);return list}
  const [from,to]=Array.isArray(g.blend)?g.blend:[g.blend||0,g.blend||0]
  for(let i=1;i<g.line.length;i++){
    const p=g.line[i-1],q=g.line[i],n=Math.ceil((q[3]-p[3])/4),at=f=>p.map((v,k)=>v+(q[k]-v)*f)
    for(let k=0;k<n;k++){const a=at(k/n),b=at((k+1)/n);if(a[3]>=from-.01&&b[3]<=g.length-to+.01)put(a,b,(a[2]+b[2])/2,g.half*2+1)}
  }
  return list
}
export function bridgesOver(tiles,x,z){
  const out=[],near=b=>!b||b[0]<x+span&&b[2]>x-span&&b[1]<z+span&&b[3]>z-span
  for(const t of tiles)if(t.grades)for(const g of t.grades)if((g.kind==='deck'||g.kind==='rail'&&g.bridge)&&near(g.box))for(const b of spanOf(g))if(Math.abs(b.x-x)<span&&Math.abs(b.z-z)<span)out.push(b)
  return out
}
export function topAt(g,x,z){
  const i=Math.floor((x-g.x0)/cell),j=Math.floor((z-g.z0)/cell)
  return i>=0&&j>=0&&i<cells&&j<cells?g.top[j*cells+i]:-Infinity
}
