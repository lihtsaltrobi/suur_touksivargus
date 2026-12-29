// B2261: the smooth height of every railway track. The elevation model has a height each 19 m, and a track laid straight on it broke by
// 30 cm and more every ten metres, while a real one climbs 1.2 % at most and bends over hundreds of metres. tools/smooth-rails.mjs works
// the profiles out once into server/rail-smooth.json.gz; the server only cuts them into tiles, as 'bed' lines of public/grades.js: the
// ground, the rails and what stands by them all follow the same one.
export const STEP=5,WIDTH=5,size=300
const sigma=45,reach=3*sigma,cell=50

// A way's points every STEP metres (its two ends too): [x,z,s,ux,uz], u the way it heads.
export function stations(line){
  const out=[];let s=0,next=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],l=Math.hypot(c-a,d-b);if(l<1e-6)continue
    for(;next<=s+l;next+=STEP){const f=(next-s)/l;out.push([a+(c-a)*f,b+(d-b)*f,next,(c-a)/l,(d-b)/l])}
    s+=l
    if(k===line.length-1&&s-(next-STEP)>.01)out.push([c,d,s,(c-a)/l,(d-b)/l])
  }
  return out
}
// at: [x,z,h,ux,uz,weight] of all tracks. The answer is a function of the place alone (and of the way the track heads), so ways that
// follow each other, tracks side by side and tiles meet at one height: a line through the heights along the track, near ones first,
// those far off the others (a road's bank over it, a culvert) left out.
// even: once more over heights that are smooth but for where the first round went from one level to another: all of them count.
export function smoother(at,even=false){
  const cells=new Map(),key=(i,j)=>i*65536+j
  for(const p of at){const k=key(Math.floor(p[0]/cell),Math.floor(p[1]/cell));let l=cells.get(k);if(!l)cells.set(k,l=[]);l.push(p)}
  return (x,z,ux,uz)=>{
    for(const wide of [1,2,4]){ // over a long bridge there is nothing near
      const R=reach*wide,S=sigma*wide,near=[]
      for(let i=Math.floor((x-R)/cell);i<=Math.floor((x+R)/cell);i++)for(let j=Math.floor((z-R)/cell);j<=Math.floor((z+R)/cell);j++)for(const p of cells.get(key(i,j))||[]){
        const dx=p[0]-x,dz=p[1]-z,d2=dx*dx+dz*dz;if(d2>R*R)continue
        const c=Math.abs(p[3]*ux+p[4]*uz),w=p[5]*Math.exp(-d2/(2*S*S))*c**8;if(w>1e-6)near.push([dx*ux+dz*uz,p[2],w])
      }
      let a=0,b=0,scale=Infinity,ok=false
      for(let round=0;round<(even?1:4);round++){
        let W=0,X=0,Y=0,XX=0,XY=0
        for(const [t,h,w0] of near){const e=(h-a-b*t)/scale,w=round?e*e<1?w0*(1-e*e)**2:0:w0;W+=w;X+=w*t;Y+=w*h;XX+=w*t*t;XY+=w*t*h}
        if(W<1)break
        const D=W*XX-X*X;b=D>W*W*4?(W*XY-X*Y)/D:0;b=Math.max(-.02,Math.min(.02,b));a=(Y-b*X)/W;ok=true
        const off=near.map(([t,h])=>Math.abs(h-a-b*t)).sort((p,q)=>p-q);scale=Math.max(.6,4*off[off.length>>1])
      }
      if(ok)return a
    }
    return null
  }
}
// Douglas-Peucker on the plan (15 cm) and the height (1.5 cm).
export function simplify(p){
  if(p.length<3)return p
  let worst=0,at=0
  const [ax,az,ah]=p[0],[bx,bz,bh]=p.at(-1),dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1
  for(let k=1;k<p.length-1;k++){
    const [x,z,h]=p[k],f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)),e=Math.max(Math.hypot(x-ax-dx*f,z-az-dz*f)/.15,Math.abs(h-ah-(bh-ah)*f)/.015)
    if(e>worst){worst=e;at=k}
  }
  return worst<=1?[p[0],p.at(-1)]:[...simplify(p.slice(0,at+1)).slice(0,-1),...simplify(p.slice(at))]
}
// {line:[[x,z,H]…],over} to flat whole numbers (dm, dm, cm), each the step from the one before, and back. over: a bridge, which leaves the ground alone.
export const pack=ways=>ways.map(({line,over})=>{let a=0,b=0,c=0;return [over?1:0,...line.flatMap(([x,z,h])=>{const X=Math.round(x*10),Z=Math.round(z*10),H=Math.round(h*100),q=[X-a,Z-b,H-c];a=X;b=Z;c=H;return q})]})
export const unpack=rows=>rows.map(([over,...f])=>{const line=[];let a=0,b=0,c=0;for(let k=0;k<f.length;k+=3)line.push([(a+=f[k])/10,(b+=f[k+1])/10,(c+=f[k+2])/100]);return {line,over:!!over}})
// 'i,j' → the tile's bed lines: the pieces that come within `margin` metres of it.
export function railBeds(ways,margin=24){
  const tiles=new Map()
  ways.forEach(({line,over},id)=>{
    const R=size/2+margin,runs=new Map()
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k]
      for(let i=Math.ceil((Math.min(a,c)-R)/size);i<=Math.floor((Math.max(a,c)+R)/size);i++)for(let j=Math.ceil((Math.min(b,d)-R)/size);j<=Math.floor((Math.max(b,d)+R)/size);j++){
        if(!crosses(a-i*size,b-j*size,c-i*size,d-j*size,R))continue
        const q=i+','+j;let l=runs.get(q);if(!l)runs.set(q,l=[])
        if(l.at(-1)?.[1]===k-1)l.at(-1)[1]=k;else l.push([k-1,k])
      }
    }
    for(const [q,l] of runs){if(!tiles.has(q))tiles.set(q,[]);for(const [f,t] of l)tiles.get(q).push({kind:'bed',id:'bed-'+id,width:WIDTH,line:line.slice(f,t+1),...over?{over:true}:{}})}
  })
  return tiles
}
function crosses(a,b,c,d,R){ // whether a piece enters the square of half-size R round 0,0
  let f=0,t=1
  for(const [p,q] of [[a,c-a],[b,d-b]]){
    if(Math.abs(q)<1e-9){if(Math.abs(p)>R)return false;continue}
    const u=(-R-p)/q,v=(R-p)/q;f=Math.max(f,Math.min(u,v));t=Math.min(t,Math.max(u,v))
  }
  return f<=t
}
