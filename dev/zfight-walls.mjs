// B1791: the wall mode of dev/zfight.mjs (--walls), run in the page: every upright triangle of the built tiles' house
// walls within reach of (x,z), then the pairs that lie within `gap` metres of one plane over each other, look different
// (strip of the atlas, tint, or another place in its pattern) and can be seen: a point just off the plane there is
// outside every house. Party walls back to back are never seen, so they are left out by that. Grouped by the two houses.
export function scanWalls([x,z,gap]){
  const tris=[],solids=[],tiles=[...test.town.tiles.values()].filter(t=>t.built&&Math.abs(t.x-x)<460&&Math.abs(t.z-z)<460)
  for(const t of tiles)for(const s of t.solids||[])if(s.line&&s.maxX-s.minX>1.5&&s.maxZ-s.minZ>1.5)solids.push(s)
  const inRing=(l,x,z)=>{let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if(l[i][1]>z!==l[j][1]>z&&x<(l[j][0]-l[i][0])*(z-l[i][1])/(l[j][1]-l[i][1])+l[i][0])c=!c;return c}
  const covered=(x,y,z)=>solids.some(s=>x>s.minX&&x<s.maxX&&z>s.minZ&&z<s.maxZ&&y<s.h&&inRing(s.line,x,z)&&!(s.holes||[]).some(h=>inRing(h,x,z)))
  for(const t of tiles)t.g.traverse(o=>{
    const geo=o.geometry
    if(!o.isMesh||o.isInstancedMesh||!o.visible||!geo?.attributes?.wearAt)return // the house walls' mesh (facades.js) alone has it
    o.updateWorldMatrix(true,false)
    const e=o.matrixWorld.elements,p=geo.attributes.position,uv=geo.attributes.uv,col=geo.attributes.color,idx=geo.index,n=idx?idx.count:p.count
    const W=i=>{const a=p.getX(i),b=p.getY(i),c=p.getZ(i);return [e[0]*a+e[4]*b+e[8]*c+e[12],e[1]*a+e[5]*b+e[9]*c+e[13],e[2]*a+e[6]*b+e[10]*c+e[14],uv.getX(i),uv.getY(i)]}
    for(let k=0;k+2<n;k+=3){
      const I=[0,1,2].map(j=>idx?idx.getX(k+j):k+j),[A,B,C]=I.map(W)
      const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2]
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)
      if(len<1||Math.abs(ny)/len>.05)continue // under half a square metre, or not upright
      const m=Math.hypot(nx,nz)
      tris.push({A,B,C,nx:nx/m,nz:nz/m,area:len/2,strip:Math.floor((1-(A[4]+B[4]+C[4])/3)*29), // facades.js STRIPS
        
        tint:[col.getX(I[2]),col.getY(I[2]),col.getZ(I[2])],x0:Math.min(A[0],B[0],C[0]),x1:Math.max(A[0],B[0],C[0]),z0:Math.min(A[2],B[2],C[2]),z1:Math.max(A[2],B[2],C[2]),y0:Math.min(A[1],B[1],C[1]),y1:Math.max(A[1],B[1],C[1])})
    }
  })
  // Where the line through P along q's normal meets q: [metres along the normal, u, v], or null outside it.
  const on=(q,P)=>{
    const d=(P[0]-q.A[0])*q.nx+(P[2]-q.A[2])*q.nz,s=v=>-v[0]*q.nz+v[2]*q.nx,px=s(P),py=P[1],[a,b,c]=[q.A,q.B,q.C].map(v=>[s(v),v[1],v[3],v[4]])
    const D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(D)<1e-9)return null
    const l1=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/D,l2=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/D,l3=1-l1-l2
    return l1<.01||l2<.01||l3<.01?null:[d,l1*a[2]+l2*b[2]+l3*c[2],l1*a[3]+l2*b[3]+l3*c[3]]
  }
  const S=3,cells=new Map()
  tris.forEach((q,i)=>{for(let a=Math.floor(q.x0/S);a<=Math.floor(q.x1/S);a++)for(let b=Math.floor(q.z0/S);b<=Math.floor(q.z1/S);b++){
    // Only the cells its line passes: a long slanting wall is not in its whole box.
    const cx=(a+.5)*S,cz=(b+.5)*S;if(Math.abs((cx-q.A[0])*q.nx+(cz-q.A[2])*q.nz)>S*.75)continue
    const k=a*100003+b;let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(i)}})
  const seen=new Set(),groups=new Map();let hidden=0
  for(const c of cells.values())for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){
    const p=tris[c[i]],q=tris[c[j]],dot=p.nx*q.nx+p.nz*q.nz
    if(Math.abs(dot)<.9994||p.y0>=q.y1||q.y0>=p.y1)continue // 2°
    if(Math.abs((q.A[0]-p.A[0])*p.nx+(q.A[2]-p.A[2])*p.nz)>gap+1.5)continue
    const key=Math.min(c[i],c[j])*1e6+Math.max(c[i],c[j]);if(seen.has(key))continue;seen.add(key)
    // The smaller one's points, one a square metre, over the other.
    const [r,o]=p.area<=q.area?[p,q]:[q,p],tx=-r.nz,tz=r.nx,s=v=>(v[0]-r.A[0])*tx+(v[2]-r.A[2])*tz
    const us=[r.A,r.B,r.C].map(s),u1=Math.max(...us);let seenOver=0,min=9,at=null
    for(let u=Math.min(...us)+.5;u<u1;u++)for(let y=r.y0+.5;y<r.y1;y++){
      const V=[r.A[0]+tx*u,y,r.A[2]+tz*u],own=on(r,V),h=own&&on(o,V);if(!h||Math.abs(h[0])>=gap)continue
      const du=Math.abs(own[1]-h[1])%.25
      if(r.strip===o.strip&&!r.tint.some((v,k)=>Math.abs(v-o.tint[k])>.03)&&Math.abs(own[2]-h[2])<.0025&&Math.min(du,.25-du)<.015)continue
      if(covered(V[0]+r.nx*.3,y,V[2]+r.nz*.3)&&covered(V[0]-r.nx*.3,y,V[2]-r.nz*.3)){hidden++;continue}
      seenOver++
      if(Math.abs(h[0])<min){min=Math.abs(h[0]);at=V.map(v=>+v.toFixed(1))}
    }
    if(!seenOver)continue
    const g=Math.round(at[0]/12)+','+Math.round(at[2]/12)+'|'+Math.round(p.nx*8*Math.sign(p.nx||1))
    let w=groups.get(g);if(!w)groups.set(g,w={area:0,min:9,at:null,strips:new Map(),normal:null})
    const kind=r.strip+'/'+o.strip+(dot<0?' back':'');w.area+=seenOver;w.strips.set(kind,(w.strips.get(kind)||0)+seenOver)
    if(min<w.min){w.min=+min.toFixed(4);w.at=at;w.normal=[+p.nx.toFixed(2),+p.nz.toFixed(2)]}
  }
  return {tiles:tiles.length,houses:solids.length,tris:tris.length,hidden,pairs:[...groups.values()].map(s=>({...s,strips:[...s.strips].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>k+':'+n)})).sort((a,b)=>b.area-a.area)}
}
