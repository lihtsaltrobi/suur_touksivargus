// B2083: the shapes of the casino's sample rooms (dev/casino-look.mjs shows them; nothing here is released). A Mold gathers
// triangles of any number of things into one mesh with the light already in the corners' colours: a hall of hundreds of
// things is a handful of draw calls and needs no real-time lamp. y up, metres, angles in radians.
import {T} from './art.js'

const linear=new Map()
// A colour as [r,g,b] linear; k makes it brighter (over 1 it glows).
export function rgb(c,k=1){
  if(Array.isArray(c))return k===1?c:c.map(v=>v*k)
  if(!linear.has(c)){const q=new T.Color(c);linear.set(c,[q.r,q.g,q.b])}
  const q=linear.get(c);return k===1?q:[q[0]*k,q[1]*k,q[2]*k]
}
export const mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return [0,1,2].map(i=>a[i]+(b[i]-a[i])*t)}
export function dice(n=1){return ()=>(n=n*16807%2147483647)/2147483647}

export class Mold{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.uv=[];this.m=new T.Matrix4();this.stack=[];this.v=new T.Vector3();this.step=1.1}
  get triangles(){return this.pos.length/9}
  // Runs f with the origin moved to x,y,z, turned by a, scaled by s.
  at(x,y,z,a,f,s=1,tilt=0){
    this.stack.push(this.m.clone());const q=new T.Matrix4().makeRotationY(a||0);if(tilt)q.multiply(new T.Matrix4().makeRotationX(tilt))
    q.setPosition(x,y,z);this.m.multiply(q);if(s!==1)this.m.multiply(new T.Matrix4().makeScale(s,s,s))
    f(this);this.m=this.stack.pop();return this
  }
  put(p,n,c,u,v){
    const q=this.v.set(...p).applyMatrix4(this.m);this.pos.push(q.x,q.y,q.z)
    q.set(...n).transformDirection(this.m);this.nor.push(q.x,q.y,q.z);this.col.push(c[0],c[1],c[2]);this.uv.push(u,v)
  }
  // A triangle; na.. its corners' normals (flat when left out), ua.. their places in the picture.
  tri(a,b,c,k,{n=null,ks=null,t=null}={}){
    if(!n){
      const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...q)
      if(l<1e-9)return
      const f=q.map(v=>v/l);n=[f,f,f]
    }
    k=rgb(k);ks??=[k,k,k];t??=[[0,0],[0,0],[0,0]]
    this.put(a,n[0],ks[0],...t[0]);this.put(b,n[1],ks[1],...t[1]);this.put(c,n[2],ks[2],...t[2])
  }
  // Four corners anticlockwise as seen from the front, cut so finely that the light can change over it.
  quad(a,b,c,d,k,{t=null,step=this.step,ks=null}={}){
    const L=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),nu=Math.max(1,Math.ceil(Math.max(L(a,b),L(d,c))/step)),nv=Math.max(1,Math.ceil(Math.max(L(a,d),L(b,c))/step))
    const lerp=(A,B,C,D,u,v)=>A.map((_,i)=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v),kk=ks&&ks.map(q=>rgb(q))
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const P=[[i/nu,j/nv],[(i+1)/nu,j/nv],[(i+1)/nu,(j+1)/nv],[i/nu,(j+1)/nv]],p=P.map(q=>lerp(a,b,c,d,...q)),uv=t&&P.map(q=>lerp(...t,...q)),cs=kk&&P.map(q=>lerp(...kk,...q))
      this.tri(p[0],p[1],p[2],k,{t:uv&&[uv[0],uv[1],uv[2]],ks:cs&&[cs[0],cs[1],cs[2]]});this.tri(p[0],p[2],p[3],k,{t:uv&&[uv[0],uv[2],uv[3]],ks:cs&&[cs[0],cs[2],cs[3]]})
    }
  }
  box(k,x,y,z,w,h,d,{a=0,skip='',step}={}){
    if(a)return this.at(x,y,z,a,()=>this.box(k,0,0,0,w,h,d,{skip,step}))
    const X=x-w/2,U=x+w/2,Y=y-h/2,V=y+h/2,Z=z-d/2,W=z+d/2,o={step:step??this.step}
    if(!skip.includes('f'))this.quad([X,Y,W],[U,Y,W],[U,V,W],[X,V,W],k,o)
    if(!skip.includes('k'))this.quad([U,Y,Z],[X,Y,Z],[X,V,Z],[U,V,Z],k,o)
    if(!skip.includes('r'))this.quad([U,Y,W],[U,Y,Z],[U,V,Z],[U,V,W],k,o)
    if(!skip.includes('l'))this.quad([X,Y,Z],[X,Y,W],[X,V,W],[X,V,Z],k,o)
    if(!skip.includes('t'))this.quad([X,V,W],[U,V,W],[U,V,Z],[X,V,Z],k,o)
    if(!skip.includes('b'))this.quad([X,Y,Z],[U,Y,Z],[U,Y,W],[X,Y,W],k,o)
  }
  // A picture standing at x,y,z looking along +z after the turn a; t: [u0,v0,u1,v1] in the sheet.
  card(k,x,y,z,w,h,t,{a=0,tilt=0,step=9}={}){
    this.at(x,y,z,a,()=>this.quad([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],k,{t:[[t[0],t[1]],[t[2],t[1]],[t[2],t[3]],[t[0],t[3]]],step}),1,tilt)
  }
  // A turned shape: rings [radius, height] from the bottom up; smooth unless flat. arc: part of the round from..to.
  lathe(k,x,y,z,rings,seg=16,{flat=false,from=0,to=Math.PI*2,sx=1,sz=1,wave=null,ks=null,inside=false}={}){
    const P=(i,j)=>{const a=from+(to-from)*j/seg,[r0,h]=rings[i],r=wave?r0*wave(a,h):r0;return [x+Math.sin(a)*r*sx,y+h,z+Math.cos(a)*r*sz]}
    const dir=rings.map((_,i)=>{const p=rings[Math.max(0,i-1)],q=rings[Math.min(rings.length-1,i+1)],dr=q[0]-p[0],dh=q[1]-p[1],l=Math.hypot(dr,dh)||1;return [dh/l,-dr/l]})
    const N=(i,j)=>{const a=from+(to-from)*j/seg,s=inside?-1:1;return [Math.sin(a)*dir[i][0]*s,dir[i][1]*s,Math.cos(a)*dir[i][0]*s]}
    for(let i=0;i+1<rings.length;i++)for(let j=0;j<seg;j++){
      let q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]];if(inside)q=[q[1],q[0],q[3],q[2]]
      const p=q.map(e=>P(...e)),n=flat?null:q.map(e=>N(...e)),c=ks?q.map(e=>rgb(ks(e[0],e[1]/seg))):null
      if(rings[q[0][0]][0]>1e-4)this.tri(p[0],p[1],p[2],k,{n:n&&[n[0],n[1],n[2]],ks:c&&[c[0],c[1],c[2]]});if(rings[q[2][0]][0]>1e-4)this.tri(p[0],p[2],p[3],k,{n:n&&[n[0],n[2],n[3]],ks:c&&[c[0],c[2],c[3]]})
    }
  }
  disc(k,x,y,z,r,seg=16,{down=false,ks=null}={}){for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2,b=(j+1)/seg*Math.PI*2,p=[x+Math.sin(a)*r,y,z+Math.cos(a)*r],q=[x+Math.sin(b)*r,y,z+Math.cos(b)*r];if(down)this.tri([x,y,z],q,p,k,{ks:ks&&[ks[0],ks[1],ks[1]]});else this.tri([x,y,z],p,q,k,{ks:ks&&[ks[0],ks[1],ks[1]]})}}
  cyl(k,x,y,z,r,h,seg=12,{top=true,bottom=false,flat=false,r2=r}={}){this.lathe(k,x,y,z,[[r,-h/2],[r2,h/2]],seg,{flat});if(top)this.disc(k,x,y+h/2,z,r2,seg);if(bottom)this.disc(k,x,y-h/2,z,r,seg,{down:true})}
  ball(k,x,y,z,r,seg=10,{sy=1,flat=false}={}){const n=Math.max(4,seg>>1);this.lathe(k,x,y,z,Array.from({length:n+1},(_,i)=>{const a=-Math.PI/2+Math.PI*i/n;return [Math.max(0,Math.cos(a)*r),Math.sin(a)*r*sy]}),seg,{flat})}
  // A tube along points with a radius at each.
  tube(k,points,radii,seg=8,{ks=null,flat=false}={}){
    const V=points.map(p=>new T.Vector3(...p)),R=i=>Array.isArray(radii)?radii[i]:radii;let up=new T.Vector3(.31,.17,.93).normalize()
    const rings=V.map((p,i)=>{
      const d=V[Math.min(V.length-1,i+1)].clone().sub(V[Math.max(0,i-1)]).normalize(),s=new T.Vector3().crossVectors(d,up);if(s.lengthSq()<1e-4)s.set(1,0,0).cross(d);s.normalize();up=new T.Vector3().crossVectors(s,d).normalize()
      return Array.from({length:seg+1},(_,j)=>{const a=j/seg*Math.PI*2,n=s.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,-Math.sin(a));return {n:n.toArray(),p:p.clone().addScaledVector(n,R(i)).toArray()}})
    })
    for(let i=0;i+1<rings.length;i++)for(let j=0;j<seg;j++){
      const q=[rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]],c=ks&&[ks[i],ks[i],ks[i+1],ks[i+1]].map(v=>rgb(v)),o=(...e)=>({n:flat?null:e.map(v=>q[v].n),ks:c&&e.map(v=>c[v])})
      this.tri(q[0].p,q[2].p,q[1].p,k,o(0,2,1));this.tri(q[0].p,q[3].p,q[2].p,k,o(0,3,2))
    }
  }
  ring(k,x,y,z,R,r,seg=40,sides=6){this.lathe(k,x,y,z,Array.from({length:sides+1},(_,i)=>{const a=-Math.PI/2+i/sides*Math.PI*2;return [R+Math.cos(a)*r,Math.sin(a)*r]}),seg)}
  // A flat outline [[u,v]…] (anticlockwise, bulging outwards from its middle) made d thick, standing in the plane x,y.
  slab(k,line,d,{edge=k}={}){
    const n=line.length,c=line.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0])
    line.forEach((p,i)=>{const q=line[(i+1)%n];this.tri([...c,d/2],[...p,d/2],[...q,d/2],k);this.tri([...c,-d/2],[...q,-d/2],[...p,-d/2],k);this.quad([...p,-d/2],[...q,-d/2],[...q,d/2],[...p,d/2],edge)})
  }
  // The mesh; light(place, normal) gives what falls on a corner as [r,g,b].
  mesh(material,light=null,name=''){
    const n=this.pos.length/3,pos=new Float32Array(this.pos),nor=new Int8Array(n*4),col=new Uint16Array(n*4),uv=new Float32Array(this.uv),P=[0,0,0],N=[0,0,0]
    for(let i=0;i<n;i++){
      for(let a=0;a<3;a++){P[a]=pos[i*3+a];N[a]=this.nor[i*3+a];nor[i*4+a]=Math.round(N[a]*127)}
      const l=light?light(P,N):null
      for(let a=0;a<3;a++)col[i*4+a]=Math.min(65535,Math.max(0,this.col[i*3+a]*(l?l[a]:1)*65535));col[i*4+3]=65535
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('color',new T.BufferAttribute(col,4,true))
    if(material.map)g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.computeBoundingSphere();const m=new T.Mesh(g,material);m.name=name;m.userData.own=true;m.matrixAutoUpdate=true
    this.pos=this.nor=this.col=this.uv=[];return m
  }
}
// The light of a room worked out once: lamps {p, c, k (strength), r (reach softness), n? (direction), cone?} and an even part
// that comes from above (sky), the sides (side) and off the floor (floor).
export function daylight({sky,side,floor,lamps,dark=null}){
  const S=rgb(sky),M=rgb(side),F=rgb(floor),L=lamps.map(l=>({p:l.p,c:rgb(l.c,l.k),r2:(l.r??1)**2,n:l.n,far:(l.far??14)**2})),out=[0,0,0]
  return (p,n)=>{
    const u=Math.max(0,n[1]),d=Math.max(0,-n[1]),s=1-u-d,o=dark?dark(p,n):1
    for(let a=0;a<3;a++)out[a]=(S[a]*u+M[a]*s+F[a]*d)*o
    for(const l of L){
      const x=l.p[0]-p[0],y=l.p[1]-p[1],z=l.p[2]-p[2],r=x*x+y*y+z*z;if(r>l.far)continue
      const q=Math.sqrt(r)+1e-4,f=(n[0]*x+n[1]*y+n[2]*z)/q*.8+.2;if(f<=0)continue
      let k=f/(r+l.r2)*(1-r/l.far)**2;if(l.n){const e=-(l.n[0]*x+l.n[1]*y+l.n[2]*z)/q;if(e<=.1)continue;k*=Math.min(1,(e-.1)*1.6)}
      for(let a=0;a<3;a++)out[a]+=l.c[a]*k
    }
    return out
  }
}
