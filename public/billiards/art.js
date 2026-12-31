// B2184: the billiard table (after the very lines the balls bounce off, sim.js), the sixteen balls, the cues and the line one aims by. A table is one draw, all
// balls one, their shadows one, the cues one, the line one. In the table's own metres: x along it, z across, y up from the floor.
import {T,painted} from '../art.js'
import {Mold,mix} from '../plugins/kasiino/mold.js'
import {A,B,R,GRID,LINE,FOOT,rails,pockets} from './sim.js'

export const BED=.76,TOP=BED+.045,OUT=[1.25,.7] // the cloth, the rails, the outer edge
const FELT=0x1f8560,WOOD=0x6b3a22,DARK=0x3a2116,BRASS=0xc79a4a,HOLE=0x0b0d10,INLAY=0xf4ecdc,NOSE=.036,PI=Math.PI
let shape=null
function carve(){
  const m=new Mold({step:.12}),felt=mix(FELT,0xffffff,.02),shade=(x,z)=>{const e=Math.max(Math.abs(x)-A+.12,Math.abs(z)-B+.12,0)/.16;return mix(mix(FELT,0xbfe8c8,.13*(1-Math.min(1,Math.hypot(x/A,z/B)))),0x0c3a2a,.5*Math.min(1,e)**2)}
  // A flat piece that looks towards n, whichever way its corners go round.
  const quad=(a,b,c,d,k,n,o)=>{const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);x*n[0]+y*n[1]+z*n[2]<0?m.quad(d,c,b,a,k,o):m.quad(a,b,c,d,k,o)},UP=[0,1,0]
  const tri=(a,b,c,k)=>((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0?m.tri(c,b,a,k):m.tri(a,b,c,k))
  // The cloth, lighter under the lamp, darker along the cushions.
  const nx=22,nz=12,W=A+.05,D=B+.05
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const p=[[i,j+1],[i+1,j+1],[i+1,j],[i,j]].map(([a,b])=>[-W+2*W*a/nx,BED,-D+2*D*b/nz]);m.tri(p[0],p[1],p[2],0,{ks:[p[0],p[1],p[2]].map(q=>shade(q[0],q[2]))});m.tri(p[0],p[2],p[3],0,{ks:[p[0],p[2],p[3]].map(q=>shade(q[0],q[2]))})}
  const y1=BED+.0012,mark=mix(FELT,0xffffff,.55)
  m.quad([LINE-.0015,y1,B-.004],[LINE+.0015,y1,B-.004],[LINE+.0015,y1,-B+.004],[LINE-.0015,y1,-B+.004],mark);m.disc(mark,FOOT,y1,0,.006,10);m.disc(mark,LINE,y1,0,.006,10)
  // The cushions: from the nose down to the cloth, their tops, their cut ends. Each rail of sim.js has three lines: the nose and the two jaws.
  const cushion=(p,q,s,r)=>{ // nose from p to q, backs behind them s (of p) and r (of q), all [x, z]; the front looks to the middle
    const h=BED+NOSE,g=TOP-.002,top=mix(FELT,0xffffff,.1),front=mix(FELT,0x06261a,.45),end=(a,b)=>[a[0]-b[0],.2,a[1]-b[1]]
    const under=a=>{const n=Math.abs(p[1]-q[1])<1e-9?[0,Math.sign(p[1])*.014]:[Math.sign(p[0])*.014,0];return [a[0]+n[0],a[1]+n[1]]},P=under(p),Q=under(q)
    quad([p[0],h,p[1]],[q[0],h,q[1]],[r[0],g,r[1]],[s[0],g,s[1]],top,UP);quad([P[0],BED,P[1]],[Q[0],BED,Q[1]],[q[0],h,q[1]],[p[0],h,p[1]],front,[-p[0]-q[0],0,-p[1]-q[1]])
    quad([s[0],BED,s[1]],[P[0],BED,P[1]],[p[0],h,p[1]],[s[0],g,s[1]],front,end(p,q));quad([Q[0],BED,Q[1]],[r[0],BED,r[1]],[r[0],g,r[1]],[q[0],h,q[1]],front,end(q,p))
  }
  for(let i=0;i<rails.length;i+=3){
    const [a,b,c,d]=rails[i],[,,e,f]=rails[i+1],[,,g,h]=rails[i+2];cushion([a,b],[c,d],[e,f],[g,h])
  }
  // The pockets: a dark hole on the cloth, its wall, and a brass plate round it out to the edge of the table.
  const [X,Z]=OUT
  for(const c of pockets){
    const corner=c.u!==0,sx=Math.sign(c.u)||1,sz=Math.sign(c.v),box=corner?[A-.0885+.055,X,B-.0885+.055,Z]:[-.115,.115,B+.045,Z],r=corner?.0645:.0555,from=corner?-74.5*PI/180:0,to=corner?164.5*PI/180:PI,n=16
    m.disc(HOLE,c.u,BED+.0008,c.v,c.r+.002,22)
    const at=i=>{const a=from+(to-from)*i/n,x=Math.cos(a),z=Math.sin(a),cu=Math.abs(c.u),cv=Math.abs(c.v),k=Math.min(x>1e-6?(box[1]-cu)/x:x<-1e-6?(box[0]-cu)/x:9,z>1e-6?(box[3]-cv)/z:z<-1e-6?(box[2]-cv)/z:9);return {i:[(cu+x*r)*sx,(cv+z*r)*sz],o:[(cu+x*Math.max(r,k))*sx,(cv+z*Math.max(r,k))*sz]}}
    for(let i=0;i<n;i++){
      const p=at(i),q=at(i+1);quad([p.i[0],TOP,p.i[1]],[q.i[0],TOP,q.i[1]],[q.o[0],TOP,q.o[1]],[p.o[0],TOP,p.o[1]],mix(BRASS,DARK,.12),UP);quad([q.i[0],TOP,q.i[1]],[p.i[0],TOP,p.i[1]],[p.i[0],BED,p.i[1]],[q.i[0],BED,q.i[1]],0x15110f,[c.u-p.i[0],0,c.v-p.i[1]])
    }
    // The corner of the plate that the rays leave out.
    if(corner){const k=[X*sx,Z*sz],a=Math.atan2(Z-Math.abs(c.v),X-Math.abs(c.u)),i=Math.floor((a-from)/(to-from)*n),p=at(i).o,q=at(i+1).o;tri([p[0],TOP,p[1]],[q[0],TOP,q[1]],[k[0],TOP,k[1]],BRASS)}
    else for(const [i,e] of [[Math.floor(Math.atan2(Z-Math.abs(c.v),.115)/PI*n),1],[Math.floor((PI-Math.atan2(Z-Math.abs(c.v),.115))/PI*n),-1]]){const p=at(i).o,q=at(i+1).o,k=[.115*e,Z*sz];tri([p[0],TOP,p[1]],[q[0],TOP,q[1]],[k[0],TOP,k[1]],BRASS)}
  }
  // The wooden rails between them, with the marks one aims by.
  const plank=(x0,x1,z0,z1)=>quad([x0,TOP,z1],[x1,TOP,z1],[x1,TOP,z0],[x0,TOP,z0],WOOD,UP),e=A-.0885+.055,f=B-.0885+.055
  for(const s of [-1,1]){
    for(const t of [-1,1])plank(Math.min(t*.115,t*e),Math.max(t*.115,t*e),Math.min(s*(B+.045),s*Z),Math.max(s*(B+.045),s*Z))
    plank(Math.min(s*(A+.045),s*X),Math.max(s*(A+.045),s*X),-f,f)
    for(const k of [-3,-2,-1,1,2,3])m.disc(INLAY,k*A/4,TOP+.0012,s*(B+.092),.0065,8)
    for(const k of [-1,0,1])m.disc(INLAY,s*(A+.088),TOP+.0012,k*A/4,.0065,8)
  }
  // The body: an edge, a skirt that narrows, a bottom, six turned legs.
  const belt=(w,d,y,w2,d2,y2,k)=>{for(const [a,b,c,q] of [[[-w,y,d],[w,y,d],[w2,y2,d2],[-w2,y2,d2]],[[w,y,-d],[-w,y,-d],[-w2,y2,-d2],[w2,y2,-d2]],[[w,y,d],[w,y,-d],[w2,y2,-d2],[w2,y2,d2]],[[-w,y,-d],[-w,y,d],[-w2,y2,d2],[-w2,y2,-d2]]])quad(a,b,c,q,k,[a[0]+b[0],0,a[2]+b[2]],{step:.6})}
  belt(X,Z,TOP-.055,X,Z,TOP,mix(WOOD,0xffffff,.05));belt(X-.03,Z-.03,TOP-.06,X,Z,TOP-.055,DARK);belt(X-.1,Z-.1,.55,X-.03,Z-.03,TOP-.06,WOOD);belt(X-.105,Z-.105,.535,X-.1,Z-.1,.55,BRASS)
  m.quad([-X+.1,.535,-Z+.1],[X-.1,.535,-Z+.1],[X-.1,.535,Z-.1],[-X+.1,.535,Z-.1],DARK)
  for(const u of [-1,0,1])for(const s of [-1,1])m.lathe(WOOD,u*(X-.24),0,s*(Z-.2),[[.045,0],[.05,.03],[.034,.06],[.045,.16],[.066,.34],[.05,.43],[.07,.46],[.07,.54]],12)
  return m.mesh(painted,null,'Piljardilaud').geometry
}
// The table as furniture (plugins/home/piece.js): the geometry is its own, as a home throws away what it held.
export function billiardTable(g){
  shape??=carve();const o=new T.Mesh(shape.clone(),painted);o.name='Piljardilaud';o.castShadow=o.receiveShadow=true;o.userData.tileGeometry=true;g.add(o);return o
}

// ---- The balls. Each has its part of one picture: whole or striped, with its number on both sides.
export const colours=['#fbf7ea','#f2b90f','#1f4fb0','#d3262e','#5b2d8e','#ef7a1a','#147a45','#7d1f2b','#15171c']
export const colourOf=i=>i===0?colours[0]:colours[i>8?i-8:i]
function print(){
  const c=document.createElement('canvas'),S=256,H=128;c.width=S*4;c.height=H*4;const x=c.getContext('2d')
  for(let i=0;i<16;i++){
    const ox=i%4*S,oy=(i>>2)*H;x.save();x.beginPath();x.rect(ox,oy,S,H);x.clip();x.fillStyle=i>8?colours[0]:colourOf(i);x.fillRect(ox,oy,S,H)
    if(i>8){x.fillStyle=colourOf(i);x.fillRect(ox,oy+H*.28,S,H*.44)}
    if(i)for(const u of [.25,.75]){x.fillStyle=colours[0];x.beginPath();x.ellipse(ox+S*u,oy+H/2,H*.17,H*.17,0,0,7);x.fill();x.fillStyle='#15171c';x.font='800 '+(i>9?22:27)+'px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(i,ox+S*u,oy+H/2+1.5);if(i===6||i===9)x.fillRect(ox+S*u-7,oy+H/2+13,14,2.5)}
    else{x.fillStyle='#d3262e';for(const u of [.02,.25,.5,.75]){x.beginPath();x.arc(ox+S*u,oy+H/2,4,0,7);x.fill()}} // the spots show how the white one turns
    x.restore()
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
export function balls(root,{phone=false}={}){
  const one=new T.SphereGeometry(1,phone?16:22,phone?12:16),P=one.attributes.position.array,U=one.attributes.uv.array,I=one.index.array,n=P.length/3,N=16
  const pos=new Float32Array(n*3*N),nor=new Float32Array(n*3*N),uv=new Float32Array(n*2*N),index=new Uint16Array(I.length*N)
  for(let b=0;b<N;b++){for(let i=0;i<n;i++){uv[(b*n+i)*2]=(b%4+.004+U[i*2]*.992)/4;uv[(b*n+i)*2+1]=1-((b>>2)+1-(.004+U[i*2+1]*.992))/4}for(let i=0;i<I.length;i++)index[b*I.length+i]=b*n+I[i]}
  const g=new T.BufferGeometry(),ap=new T.BufferAttribute(pos,3),an=new T.BufferAttribute(nor,3);ap.setUsage(T.DynamicDrawUsage);an.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',ap);g.setAttribute('normal',an);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(index,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,BED,0),1.6)
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:print(),roughness:.16,metalness:0}));m.name='Piljardipallid';m.castShadow=false;m.receiveShadow=true;m.userData.own=true;m.frustumCulled=false;root.add(m)
  // A soft shadow under each.
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),f=x.createRadialGradient(32,32,4,32,32,31);f.addColorStop(0,'#000c');f.addColorStop(.45,'#0007');f.addColorStop(1,'#0000');x.fillStyle=f;x.fillRect(0,0,64,64)
  const dim=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,fog:false}),N);dim.name='Pallide varjud';dim.userData.own=true;dim.frustumCulled=false;dim.renderOrder=1;root.add(dim)
  const spin=new Float64Array(64),M=new T.Matrix4();for(let i=0;i<N;i++){const a=i*2.4,b=i*1.1;spin[i*4]=Math.sin(b/2)*Math.cos(a);spin[i*4+1]=Math.sin(a/2)*.6;spin[i*4+2]=.2;spin[i*4+3]=Math.cos(b/2);norm(i)}
  function norm(i){const k=i*4,l=1/Math.sqrt(spin[k]**2+spin[k+1]**2+spin[k+2]**2+spin[k+3]**2);for(let j=0;j<4;j++)spin[k+j]*=l}
  return {
    mesh:m,
    // Turns ball i as it rolls: ru, rv, w of sim.js for s seconds.
    roll(i,ru,rv,w,s){
      const h=s/R/2,a=rv*h,b=-w*h,c=-ru*h,k=i*4,x=spin[k],y=spin[k+1],z=spin[k+2],q=spin[k+3]
      spin[k]+=a*q+b*z-c*y;spin[k+1]+=b*q+c*x-a*z;spin[k+2]+=c*q+a*y-b*x;spin[k+3]+=-a*x-b*y-c*z;norm(i)
    },
    // Ball i with its middle at x, y, z (y over the cloth); size 0: it is down.
    put(i,X,Y,Z,size=1){
      const k=i*4,x=spin[k],y=spin[k+1],z=spin[k+2],w=spin[k+3],r=R*size
      const a=1-2*(y*y+z*z),b=2*(x*y-w*z),c=2*(x*z+w*y),d=2*(x*y+w*z),e=1-2*(x*x+z*z),f=2*(y*z-w*x),g=2*(x*z-w*y),h=2*(y*z+w*x),q=1-2*(x*x+y*y)
      for(let s=0,o=i*n*3,end=n*3;s<end;s+=3,o+=3){const u=P[s],v=P[s+1],t=P[s+2],A=a*u+b*v+c*t,B=d*u+e*v+f*t,C=g*u+h*v+q*t;nor[o]=A;nor[o+1]=B;nor[o+2]=C;pos[o]=X+A*r;pos[o+1]=BED+R+Y+B*r;pos[o+2]=Z+C*r}
      const l=size&&Y>-.02?R*3.1:0;dim.setMatrixAt(i,M.makeScale(l,1,l).setPosition(X,BED+.0022,Z))
    },
    done(){ap.needsUpdate=an.needsUpdate=true;dim.instanceMatrix.needsUpdate=true},
    free(){m.removeFromParent();dim.removeFromParent();g.dispose();m.material.map.dispose();m.material.dispose();dim.geometry.dispose();dim.material.map.dispose();dim.material.dispose();dim.dispose();one.dispose()}
  }
}
// The cues, their tips at 0, 0, 0 and the thick end along +z.
export const CUE=1.42
export function cues(root,max=5){
  const m=new Mold();m.lathe(0x3f7fc0,0,0,0,[[.0001,0],[.0058,.002],[.006,.012]],10);m.lathe(INLAY,0,.012,0,[[.0061,0],[.0063,.022]],10);m.lathe(0xe0b878,0,.034,0,[[.0063,0],[.0098,.72]],10);m.lathe(0x7a2f22,0,.754,0,[[.0099,0],[.0135,.63]],10);m.lathe(0x15171c,0,1.384,0,[[.0137,0],[.014,.03],[.009,.036],[.0001,.036]],10)
  const g=m.mesh(painted).geometry;g.rotateX(PI/2);const mesh=new T.InstancedMesh(g,painted,max);mesh.name='Kiid';mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;root.add(mesh)
  const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),v=new T.Vector3(),one=new T.Vector3(1,1,1);let n=0
  return {
    begin(){n=0},
    // The tip at x, y, z; turn about the upright (0: the thick end towards +z), up: how the thick end is raised.
    put(x,y,z,turn,up){if(n<max)mesh.setMatrixAt(n++,M.compose(v.set(x,y,z),q.setFromEuler(e.set(-up,turn,0)),one))},
    end(){mesh.count=n;mesh.instanceMatrix.needsUpdate=true},
    free(){mesh.removeFromParent();g.dispose();mesh.dispose()}
  }
}
// The line one aims by: thin strips on the cloth and a ring where the white ball will touch.
export function guide(root){
  const MAX=140,pos=new Float32Array(MAX*3),g=new T.BufferGeometry(),a=new T.BufferAttribute(pos,3);a.setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);g.boundingSphere=new T.Sphere(new T.Vector3(0,BED,0),2)
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,depthWrite:false,fog:false,side:T.DoubleSide}));m.name='Sihik';m.userData.own=true;m.visible=false;m.renderOrder=2;m.frustumCulled=false;root.add(m);let n=0
  const put=(x,z)=>{if(n<MAX){pos[n*3]=x;pos[n*3+1]=BED+.004;pos[n*3+2]=z;n++}}
  const o={
    begin(){n=0},
    strip(x,z,X,Z,w=.0022){const l=Math.sqrt((X-x)**2+(Z-z)**2);if(l<1e-4)return;const a=-(Z-z)/l*w,b=(X-x)/l*w;put(x+a,z+b);put(X+a,Z+b);put(X-a,Z-b);put(x+a,z+b);put(X-a,Z-b);put(x-a,z-b)},
    ring(x,z,r=R,w=.0036){for(let i=0;i<18;i++){const a=i/18*2*PI,b=(i+1)/18*2*PI,p=Math.cos(a),q=Math.sin(a),s=Math.cos(b),t=Math.sin(b),k=r-w;put(x+p*r,z+q*r);put(x+s*r,z+t*r);put(x+s*k,z+t*k);put(x+p*r,z+q*r);put(x+s*k,z+t*k);put(x+p*k,z+q*k)}},
    end(colour=0xffffff){g.setDrawRange(0,n);a.needsUpdate=true;m.material.color.set(colour);m.visible=n>0},
    hide(){m.visible=false},free(){m.removeFromParent();g.dispose();m.material.dispose()}
  }
  return o
}
