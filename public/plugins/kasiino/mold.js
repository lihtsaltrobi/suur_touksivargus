// B2083, B2084: the shapes of the casino's rooms. A Mold gathers triangles of any number of things into one mesh with the light already in the
// corners' colours: a hall of hundreds of things is a handful of draw calls and needs no real-time lamp. y up, metres, angles in radians.
// Corners that share a normal are one corner (indexed). detail: how finely round things are cut (a phone's room takes less).
import {T} from '../../art.js'
import {late} from '../../build-steps.js'

const linear=new Map(),TAU=Math.PI*2
// A colour as [r,g,b] linear; k makes it brighter (over 1 it glows).
export function rgb(c,k=1){
  if(Array.isArray(c))return k===1?c:c.map(v=>v*k)
  if(!linear.has(c)){const q=new T.Color(c);linear.set(c,[q.r,q.g,q.b])}
  const q=linear.get(c);return k===1?q:[q[0]*k,q[1]*k,q[2]*k]
}
export const mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
export function dice(n=1){return ()=>(n=n*16807%2147483647)/2147483647}
const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
function flat(a,b,c){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2],x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx,l=Math.hypot(x,y,z)
  return l<1e-9?null:[x/l,y/l,z/l]
}
const none=[0,0]

export class Mold{
  // blank: the place of a white spot in the picture, for corners that have none of their own.
  constructor({detail=1,step=1.1,blank=none}={}){
    this.detail=detail;this.step=step;this.blank=blank;this.n=0;this.i=0;this.room=4096;this.ways=8192
    this.pos=new Float32Array(this.room*3);this.nor=new Float32Array(this.room*3);this.col=new Float32Array(this.room*4);this.uv=new Float32Array(this.room*2);this.index=new Uint32Array(this.ways)
    this.m=[1,0,0,0,1,0,0,0,1,0,0,0];this.stack=[];this.alpha=1;this.mark=0
  }
  get triangles(){return this.i/3}
  seg(n){return this.detail===1?n:Math.max(n>4?5:n,Math.round(n*this.detail))}
  // Runs f with the origin moved to x,y,z, turned by a about the upright, tilted, scaled by s.
  at(x,y,z,a,f,s=1,tilt=0){
    const M=this.m,c=Math.cos(a||0)*s,e=Math.sin(a||0)*s,ct=tilt?Math.cos(tilt):1,st=tilt?Math.sin(tilt):0,cs=c*ct,es=e*ct
    // Columns of the turn: X (c,0,-e), Y (e st, s ct, c st), Z (e ct, -s st, c ct).
    const q=[c,0,-e,e*st,s*ct,c*st,es,-s*st,cs],N=new Array(12)
    for(let k=0;k<3;k++){const u=q[k*3],v=q[k*3+1],w=q[k*3+2];for(let r=0;r<3;r++)N[k*3+r]=M[r]*u+M[3+r]*v+M[6+r]*w}
    for(let r=0;r<3;r++)N[9+r]=M[r]*x+M[3+r]*y+M[6+r]*z+M[9+r]
    this.stack.push(M);this.m=N;f(this);this.m=this.stack.pop();return this
  }
  grow(){const more=a=>{const b=new a.constructor(a.length*2);b.set(a);return b};this.room*=2;this.pos=more(this.pos);this.nor=more(this.nor);this.col=more(this.col);this.uv=more(this.uv)}
  // A corner; gives its number.
  put(x,y,z,nx,ny,nz,c,u=this.blank[0],v=this.blank[1]){
    if(this.n===this.room)this.grow()
    const M=this.m,n=this.n++,a=n*3,b=n*4
    this.pos[a]=M[0]*x+M[3]*y+M[6]*z+M[9];this.pos[a+1]=M[1]*x+M[4]*y+M[7]*z+M[10];this.pos[a+2]=M[2]*x+M[5]*y+M[8]*z+M[11]
    const X=M[0]*nx+M[3]*ny+M[6]*nz,Y=M[1]*nx+M[4]*ny+M[7]*nz,Z=M[2]*nx+M[5]*ny+M[8]*nz,l=Math.sqrt(X*X+Y*Y+Z*Z)||1
    this.nor[a]=X/l;this.nor[a+1]=Y/l;this.nor[a+2]=Z/l
    this.col[b]=c[0];this.col[b+1]=c[1];this.col[b+2]=c[2];this.col[b+3]=this.alpha;this.uv[n*2]=u;this.uv[n*2+1]=v
    return n
  }
  face(a,b,c){
    if(this.i+3>this.ways){this.ways*=2;const q=new Uint32Array(this.ways);q.set(this.index);this.index=q}
    this.index[this.i++]=a;this.index[this.i++]=b;this.index[this.i++]=c
  }
  // A triangle; n its corners' normals (flat when left out), ks their colours, t their places in the picture.
  tri(a,b,c,k,{n=null,ks=null,t=null}={}){
    if(!n){const f=flat(a,b,c);if(!f)return;n=[f,f,f]}
    k=ks?null:rgb(k);const P=[a,b,c],q=[0,0,0]
    for(let i=0;i<3;i++){const p=P[i],m=n[i],w=t?t[i]:this.blank;q[i]=this.put(p[0],p[1],p[2],m[0],m[1],m[2],ks?rgb(ks[i]):k,w[0],w[1])}
    this.face(q[0],q[1],q[2])
  }
  // Points about a middle, one side of a flat thing: the middle's corner is shared.
  fan(o,line,k,{ks=null,t=null,closed=true}={}){
    const n=line.length,f=flat(o,line[0],line[1])||flat(o,line[1],line[2]);if(!f)return
    const c=rgb(ks?ks[0]:k),mid=this.put(o[0],o[1],o[2],...f,c,...t?t(o):this.blank),q=line.map((p,i)=>this.put(p[0],p[1],p[2],...f,ks?rgb(ks[1+i]??ks[1]):c,...t?t(p):this.blank))
    for(let i=0;i<(closed?n:n-1);i++)this.face(mid,q[i],q[(i+1)%n])
  }
  // Four corners anticlockwise as seen from the front, cut so finely that the light can change over it.
  quad(a,b,c,d,k,{t=null,step=this.step,ks=null}={}){
    step/=this.detail;const N=flat(a,b,c)||flat(a,c,d);if(!N)return
    const nu=Math.max(1,Math.ceil(Math.max(len(a,b),len(d,c))/step-.01)),nv=Math.max(1,Math.ceil(Math.max(len(a,d),len(b,c))/step-.01)),K=ks?ks.map(q=>rgb(q)):null,C=K?[0,0,0]:rgb(k),first=this.n
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,wa=(1-u)*(1-v),wb=u*(1-v),wc=u*v,wd=(1-u)*v
      if(K)for(let e=0;e<3;e++)C[e]=K[0][e]*wa+K[1][e]*wb+K[2][e]*wc+K[3][e]*wd
      this.put(a[0]*wa+b[0]*wb+c[0]*wc+d[0]*wd,a[1]*wa+b[1]*wb+c[1]*wc+d[1]*wd,a[2]*wa+b[2]*wb+c[2]*wc+d[2]*wd,N[0],N[1],N[2],C,
        t?t[0][0]*wa+t[1][0]*wb+t[2][0]*wc+t[3][0]*wd:this.blank[0],t?t[0][1]*wa+t[1][1]*wb+t[2][1]*wc+t[3][1]*wd:this.blank[1])
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=first+j*(nu+1)+i,q=p+nu+1;this.face(p,p+1,q+1);this.face(p,q+1,q)}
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
  // A turned shape: rings [radius, height] from the bottom up; smooth unless flat. from..to: part of the round.
  lathe(k,x,y,z,rings,seg=16,{flat:hard=false,from=0,to=TAU,sx=1,sz=1,wave=null,ks=null,inside=false}={}){
    if(seg>4)seg=Math.max(5,this.seg(seg))
    const R=rings.length,P=(i,j)=>{const a=from+(to-from)*j/seg,[r0,h]=rings[i],r=wave?r0*wave(a,h):r0;return [x+Math.sin(a)*r*sx,y+h,z+Math.cos(a)*r*sz]}
    if(hard){
      for(let i=0;i+1<R;i++)for(let j=0;j<seg;j++){
        let q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]];if(inside)q=[q[1],q[0],q[3],q[2]]
        const p=q.map(e=>P(...e)),c=ks?q.map(e=>rgb(ks(e[0],e[1]/seg))):null
        if(rings[q[0][0]][0]>1e-4)this.tri(p[0],p[1],p[2],k,{ks:c&&[c[0],c[1],c[2]]});if(rings[q[2][0]][0]>1e-4)this.tri(p[0],p[2],p[3],k,{ks:c&&[c[0],c[2],c[3]]})
      }
      return
    }
    const s=inside?-1:1,C=ks?null:rgb(k),first=this.n
    for(let i=0;i<R;i++){
      const p=rings[Math.max(0,i-1)],q=rings[Math.min(R-1,i+1)],dr=q[0]-p[0],dh=q[1]-p[1],l=Math.hypot(dr,dh)||1,nr=dh/l*s,ny=-dr/l*s
      for(let j=0;j<=seg;j++){const a=from+(to-from)*j/seg,sn=Math.sin(a),cs=Math.cos(a),r=wave?rings[i][0]*wave(a,rings[i][1]):rings[i][0];this.put(x+sn*r*sx,y+rings[i][1],z+cs*r*sz,sn*nr,ny,cs*nr,C||rgb(ks(i,j/seg)))}
    }
    for(let i=0;i+1<R;i++)for(let j=0;j<seg;j++){
      const a=first+i*(seg+1)+j,b=a+1,d=a+seg+1,c=d+1
      if(rings[i][0]>1e-4)inside?this.face(b,a,c):this.face(a,b,c)
      if(rings[i+1][0]>1e-4)inside?this.face(a,d,c):this.face(a,c,d)
    }
  }
  disc(k,x,y,z,r,seg=16,{down=false,ks=null}={}){seg=this.seg(seg);const f=down?-1:1;this.fan([x,y,z],Array.from({length:seg},(_,j)=>{const a=f*j/seg*TAU;return [x+Math.sin(a)*r,y,z+Math.cos(a)*r]}),k,{ks:ks&&[ks[0],ks[1]]})}
  cyl(k,x,y,z,r,h,seg=12,{top=true,bottom=false,flat=false,r2=r}={}){this.lathe(k,x,y,z,[[r,-h/2],[r2,h/2]],seg,{flat});if(top)this.disc(k,x,y+h/2,z,r2,seg);if(bottom)this.disc(k,x,y-h/2,z,r,seg,{down:true})}
  ball(k,x,y,z,r,seg=10,{sy=1,flat=false}={}){const n=Math.max(3,this.seg(seg)>>1);this.lathe(k,x,y,z,Array.from({length:n+1},(_,i)=>{const a=-Math.PI/2+Math.PI*i/n;return [Math.max(0,Math.cos(a)*r),Math.sin(a)*r*sy]}),seg,{flat})}
  // A tube along points with a radius at each.
  tube(k,points,radii,seg=8,{ks=null}={}){
    seg=Math.max(3,this.detail===1?seg:Math.round(seg*this.detail))
    const n=points.length,first=this.n,C=ks?null:rgb(k);let U=[.31,.17,.93]
    for(let i=0;i<n;i++){
      const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(n-1,i+1)],l=len(a,b)||1,d=[(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l]
      let s=[d[1]*U[2]-d[2]*U[1],d[2]*U[0]-d[0]*U[2],d[0]*U[1]-d[1]*U[0]],q=Math.hypot(...s);if(q<.01){s=[-d[2],0,d[0]];q=Math.hypot(...s)||1;if(q===1&&!s[0]&&!s[2])s=[1,0,0]}s=s.map(v=>v/q)
      U=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]]
      const r=Array.isArray(radii)?radii[i]:radii,c=C||rgb(ks[i])
      for(let j=0;j<=seg;j++){const e=j/seg*TAU,u=Math.cos(e),v=-Math.sin(e),x=s[0]*u+U[0]*v,y=s[1]*u+U[1]*v,z=s[2]*u+U[2]*v;this.put(p[0]+x*r,p[1]+y*r,p[2]+z*r,x,y,z,c)}
    }
    for(let i=0;i+1<n;i++)for(let j=0;j<seg;j++){const a=first+i*(seg+1)+j,b=a+1,d=a+seg+1,c=d+1;this.face(a,c,b);this.face(a,d,c)}
  }
  ring(k,x,y,z,R,r,seg=40,sides=6){if(this.detail<1)sides=Math.max(3,Math.round(sides*this.detail));this.lathe(k,x,y,z,Array.from({length:sides+1},(_,i)=>{const a=-Math.PI/2+i/sides*TAU;return [R+Math.cos(a)*r,Math.sin(a)*r]}),seg)}
  // A flat outline [[u,v]…] (anticlockwise, bulging outwards from its middle) made d thick, standing in the plane x,y.
  slab(k,line,d,{edge=k}={}){
    const n=line.length,c=line.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0])
    this.fan([...c,d/2],line.map(p=>[...p,d/2]),k);this.fan([...c,-d/2],[...line].reverse().map(p=>[...p,-d/2]),k)
    line.forEach((p,i)=>{const q=line[(i+1)%n];this.quad([...p,-d/2],[...q,-d/2],[...q,d/2],[...p,d/2],edge)})
  }
  // What was gathered till now is large; a mirror shows only that (the shapes up to here).
  large(){this.mark=this.i}
  // The mesh; light(place, normal) gives what falls on a corner as [r,g,b]; bright: from this corner on nothing falls on it (it glows). A step every
  // so many corners.
  *meshing(material,light=null,name=''){
    const n=this.n,pos=this.pos.slice(0,n*3),nor=new Int8Array(n*4),col=new Uint16Array(n*4),P=[0,0,0],N=[0,0,0];yield
    for(let i=0;i<n;i++){
      for(let a=0;a<3;a++){P[a]=pos[i*3+a];N[a]=this.nor[i*3+a];nor[i*4+a]=Math.round(N[a]*127)}
      const l=light?light(P,N):null
      for(let a=0;a<3;a++)col[i*4+a]=Math.min(65535,Math.max(0,this.col[i*4+a]*(l?l[a]:1)*65535));col[i*4+3]=Math.min(65535,this.col[i*4+3]*65535)
      if(i%256===255&&late())yield
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('color',new T.BufferAttribute(col,4,true))
    if(material.map)g.setAttribute('uv',new T.BufferAttribute(this.uv.slice(0,n*2),2))
    g.setIndex(new T.BufferAttribute(n<65536?new Uint16Array(this.index.subarray(0,this.i)):this.index.slice(0,this.i),1));yield
    g.computeBoundingSphere();const m=new T.Mesh(g,material);m.name=name;m.userData.own=true;m.userData.large=this.mark||this.i;m.castShadow=m.receiveShadow=false
    this.pos=this.nor=this.col=this.uv=this.index=null;this.n=this.i=0;return m
  }
  mesh(material,light=null,name=''){const job=this.meshing(material,light,name);for(;;){const r=job.next();if(r.done)return r.value}}
}
// The light of a room worked out once: lamps {p, c, k (strength), r (reach softness), n? (direction), cone?} and an even part
// that comes from above (sky), the sides (side) and off the floor (floor).
export function daylight({sky,side,floor,lamps,dark=null}){
  const S=rgb(sky),M=rgb(side),F=rgb(floor),L=lamps.map(l=>({x:l.p[0],y:l.p[1],z:l.p[2],c:rgb(l.c,l.k),r2:(l.r??1)**2,n:l.n,far:(l.far??14)**2})),out=[0,0,0]
  return (p,n)=>{
    const u=Math.max(0,n[1]),d=Math.max(0,-n[1]),s=1-u-d,o=dark?dark(p,n):1
    for(let a=0;a<3;a++)out[a]=(S[a]*u+M[a]*s+F[a]*d)*o
    for(const l of L){
      const x=l.x-p[0],z=l.z-p[2],h=x*x+z*z;if(h>l.far)continue
      const y=l.y-p[1],r=h+y*y;if(r>l.far)continue
      const q=Math.sqrt(r)+1e-4,f=(n[0]*x+n[1]*y+n[2]*z)/q*.8+.2;if(f<=0)continue
      let k=f/(r+l.r2)*(1-r/l.far)**2;if(l.n){const e=-(l.n[0]*x+l.n[1]*y+l.n[2]*z)/q;if(e<=.1)continue;k*=Math.min(1,(e-.1)*1.6)}
      out[0]+=l.c[0]*k;out[1]+=l.c[1]*k;out[2]+=l.c[2]*k
    }
    return out
  }
}
