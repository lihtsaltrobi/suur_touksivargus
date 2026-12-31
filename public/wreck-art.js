// B2212: the wrecks of wreck-rules.js as one sees them, the things a grab lifts out of them and the grab itself. Made by hand, one mesh
// each, coloured by its corners, in the paint of the deep (deep-art.js body), so none needs a program of its own. Loaded by sub-crew.js when somebody
// dives; a wreck comes in parts (plan), one part a picture, before it is near enough to be seen.
import * as T from './kit/shaded.js'
import {hash} from './deep-rules.js'

const known=new Map(),c=new T.Color()
const tone=k=>{let t=known.get(k);if(!t){c.setHex(k);known.set(k,t=[c.r,c.g,c.b])}return t}
const silt=[.20,.175,.11],shell=[.035,.036,.055],rust=[.30,.095,.03]
// The letters of the name boards, three to five squares wide and five high.
const letters={A:'25755',J:'11152',O:'25552',K:'55655',S:'34216',V:'55552',I:'11111',L:'44447',E:'74647',R:'65655',H:'55755',T:'72222',U:'55557',P:'65644','3':'61216','-':'00700',N:[9,13,11,9,9],M:[17,27,21,17,17]}
const wide={I:1,N:4,M:5}
// Triangles in the wreck's own frame: y up from the floor. aged: how much rust, silt and mussels have settled on it, 0…1.
function builder(){
  const pos=[],col=[],p=new T.Vector3(),stack=[new T.Matrix4()],e1=[0,0,0]
  let aged=1,n=0
  const put=(a,o)=>{p.set(a[0],a[1],a[2]).applyMatrix4(stack.at(-1));o[0]=p.x;o[1]=p.y;o[2]=p.z;return o}
  const A=[0,0,0],B=[0,0,0],C=[0,0,0]
  const b={
    tri(q,r,s,k){
      put(q,A);put(r,B);put(s,C);n++
      const t=typeof k==='number'?tone(k):k,ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);if(l<1e-7)return
      const up=ny/l,x=(A[0]+B[0]+C[0])/3,y=(A[1]+B[1]+C[1])/3,z=(A[2]+B[2]+C[2])/3
      const h=hash(Math.floor(x*2.6),Math.floor(z*2.6),Math.floor(y*3)+7),g=hash(Math.floor(x*.9),Math.floor(z*.9),Math.floor(y*1.1)+3),light=.72+.5*h
      const flat=Math.max(0,Math.abs(up)-.35)*1.3*aged*(.45+.55*g),dark=g>.62?(g-.62)*1.7*aged:0,red=h>.7&&g<.5?.4*aged:0
      for(let i=0;i<3;i++){let v=t[i]*light;v+=(rust[i]-v)*red;v+=(shell[i]-v)*Math.min(.85,dark);v+=(silt[i]-v)*Math.min(.8,flat);e1[i]=v}
      pos.push(...A,...B,...C);for(let i=0;i<3;i++)col.push(e1[0],e1[1],e1[2])
    },
    quad(q,r,s,t,k){b.tri(q,r,s,k);b.tri(q,s,t,k)},
    age(v,fn){const was=aged;aged=v;fn();aged=was},
    // What fn builds is moved, then turned (about x, y, z).
    at(x,y,z,rx,ry,rz,fn){stack.push(stack.at(-1).clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)));fn(b);stack.pop()},
    box(k,x,y,z,w,h,d,top=k){
      const v=(i,j,l)=>[x+i*w/2,y+j*h/2,z+l*d/2],a=v(-1,-1,1),q=v(1,-1,1),e=v(1,1,1),f=v(-1,1,1),g=v(-1,-1,-1),r=v(1,-1,-1),s=v(1,1,-1),t=v(-1,1,-1)
      b.quad(a,q,e,f,k);b.quad(r,g,t,s,k);b.quad(q,r,s,e,k);b.quad(g,a,f,t,k);b.quad(f,e,s,t,top);b.quad(g,r,q,a,k)
    },
    // Rings one over the other: [[height, radius]…].
    turn(k,rings,n=10,part=1){
      for(let i=1;i<rings.length;i++)for(let j=0;j<n*part;j++){
        const a=j/n*Math.PI*2,e=(j+1)/n*Math.PI*2,[y0,r0]=rings[i-1],[y1,r1]=rings[i],P=(y,r,w)=>[Math.cos(w)*r,y,-Math.sin(w)*r]
        const m=typeof k==='function'?k(i,j):k;if(m==null)continue
        if(r0>0)b.tri(P(y0,r0,a),P(y0,r0,e),P(y1,r1,e),m);if(r1>0)b.tri(P(y0,r0,a),P(y1,r1,e),P(y1,r1,a),m)
      }
    },
    // A spar or a pipe from one point to another.
    rod(k,q,r,w,w2=w,n=6){
      const d=new T.Vector3(r[0]-q[0],r[1]-q[1],r[2]-q[2]),l=d.length(),m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).setPosition(q[0],q[1],q[2])
      stack.push(stack.at(-1).clone().multiply(m));b.turn(k,[[0,.001],[0,w],[l,w2],[l,.001]],n);stack.pop()
    },
    ball(k,x,y,z,r,flat=1){b.at(x,y,z,0,x*3+z,0,()=>b.turn(k,[[-r*flat,.001],[-r*.5*flat,r*.86],[r*.45*flat,r*.9],[r*flat,.001]],6))},
    // Mussels in lumps along a line, thicker here and there.
    mussels(points,each,size=.14){
      b.age(0,()=>{for(let i=1;i<points.length;i++)for(let j=0;j<each;j++){
        const f=(j+hash(i,j,41))/each,q=points[i-1],r=points[i],h=hash(i,j,42);if(h<.25)continue
        const s=size*(.7+h*1.1);b.at(q[0]+(r[0]-q[0])*f+(hash(i,j,43)-.5)*.25,q[1]+(r[1]-q[1])*f,q[2]+(r[2]-q[2])*f+(hash(i,j,44)-.5)*.25,h*2-1,h*17,h-.5,()=>b.turn(h>.7?0x4a4658:0x2c2c3a,[[-s*.7,.001],[0,s*.8],[s*.7,.001]],5))}})
    },
    // A name, its middle at the origin, read from +z.
    text(k,s,size){
      const w=[...s].reduce((n,l)=>n+(l===' '?2:(wide[l]||3)+1),-1);let x=-w/2
      b.age(.25,()=>{for(const l0 of s){
        if(l0===' '){x+=2;continue}
        const l={Ä:'A',Õ:'O'}[l0]||l0,g=letters[l],m=wide[l]||3
        for(let r=0;r<5;r++){const bits=typeof g==='string'?+g[r]:g[r];for(let i=0;i<m;){if(!(bits>>(m-1-i)&1)){i++;continue}let j=i;while(j<m&&bits>>(m-1-j)&1)j++
          const y=(2.5-r)*size,q=(x+i)*size,e=(x+j)*size;b.quad([q,y-size,0],[e,y-size,0],[e,y,0],[q,y,0],k);i=j}}
        if(l0!==l){const y=3.2*size;for(const [i,j] of l0==='Ä'?[[0,1],[2,3]]:[[0,3]])b.quad([(x+i)*size,y,0],[(x+j)*size,y,0],[(x+j)*size,y+size*.7,0],[(x+i)*size,y+size*.7,0],k)}
        x+=m+1
      }})
    },
    get size(){return n},
    mesh(paint){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
      g.computeVertexNormals();g.computeBoundingSphere();return new T.Mesh(g,paint)
    }
  };return b
}

// ---- A ship's side: sections from the bow (t 0) to the stern (t 1), each from the keel up over the bilge to the rail.
// o: {L, W, deep (keel to rail amidships), bilge, bow, stern (how much of the width is left there), sheer (how the rail rises to the ends),
// rake (how far the stem leans out), from, to (t), n, m, paint: (t, s, i, j) => colour or null where it is gone}.
function shape(o){
  const {L,W,deep,bilge=.45,bow=.36,stern=.5,sheer=.9,rake=1.2}=o,sin=Math.sin,PI2=Math.PI/2
  const half=t=>W/2*(t<bow?Math.pow(sin(Math.max(.0001,t/bow)*PI2),.72):t>.72?1-(1-stern)*Math.pow((t-.72)/.28,1.8):1)
  const rail=t=>deep+sheer*(t<.5?Math.pow(1-2*t,2):.6*Math.pow(2*t-1,2)),low=t=>t<.12?deep*.45*Math.pow(1-t/.12,2):t>.9?deep*.3*Math.pow((t-.9)/.1,2):0
  return {half,rail,low,point(t,s,d){
    const y0=low(t),h=half(t),up=rail(t),b=(up-y0)*bilge,a=Math.min(1,s*2)*PI2,x=h*(s<=.5?Math.pow(sin(a),.8):1+.06*(s-.5)),y=s<=.5?y0+b*(1-Math.cos(a)):y0+b+(up-y0-b)*(2*s-1)
    return [d*x,y,-L/2+t*L-(t<.2?rake*(1-t/.2)*(y/up):0)]
  }}
}
function side(b,o){
  const S=shape(o),{n=26,m=10,from=0,to=1,paint}=o
  for(const d of [-1,1])for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const t0=from+(to-from)*i/n,t1=from+(to-from)*(i+1)/n,s0=j/m,s1=(j+1)/m-.012,k=paint((t0+t1)/2,(s0+s1)/2,i,j,d);if(k==null)continue
    b.quad(S.point(t0,s0,d),S.point(t1,s0,d),S.point(t1,s1,d),S.point(t0,s1,d),k)
  }
  return S
}
// The ribs within, and a rail along the top.
function ribs(b,S,k,list,thick=.13,to=1){
  for(const t of list)for(const d of [-1,1])for(let j=0;j<7;j++){
    const p=S.point(t,j/7*to,d),q=S.point(t,(j+1)/7*to,d),f=.96;b.rod(k,[p[0]*f,p[1]+.05,p[2]],[q[0]*f,q[1]+.05,q[2]],thick,thick,4)
  }
}
function rail(b,S,k,from,to,n,gone=()=>false,w=.1){
  for(const d of [-1,1])for(let i=0;i<n;i++){const t=from+(to-from)*i/n,u=from+(to-from)*(i+1)/n;if(gone(t,d))continue;b.rod(k,S.point(t,1,d),S.point(u,1,d),w,w,5)}
}
const railLine=(S,d,from,to,n=8)=>Array.from({length:n+1},(_,i)=>S.point(from+(to-from)*i/n,1,d))
function deck(b,S,k,from,to,n,down,gone=()=>false){
  for(let i=0;i<n;i++){
    const t=from+(to-from)*i/n,u=from+(to-from)*(i+1)/n-.002,y0=S.rail(t)-down,y1=S.rail(u)-down,z=v=>S.point(v,.9,1)[2],x0=S.half(t)*.97,x1=S.half(u)*.97
    for(let j=0;j<4;j++){if(gone(t,j))continue;const f=j/2-1,g=(j+1)/2-1.01;b.quad([x0*f,y0,z(t)],[x0*g,y0,z(t)],[x1*g,y1,z(u)],[x1*f,y1,z(u)],k)}
  }
}
// A deckhouse whose windows are open holes: walls of posts and strips round them.
function house(b,k,x,y,z,w,h,d,{panes=[3,3],roof=k,sill=.45,head=.2,trim=null,door=true}={}){
  const wall=(len,n,at)=>{const p=len/n;for(let i=0;i<n;i++){const a=-len/2+i*p,e=a+p;at(a,e,0,sill*h,k);at(a,e,h-head*h,h,k);at(a,a+p*.16,sill*h,h-head*h,trim??k);at(e-p*.16,e,sill*h,h-head*h,trim??k)}}
  b.at(x,y,z,0,0,0,()=>{
    for(const s of [-1,1]){wall(w,panes[0],(a,e,y0,y1,q)=>b.quad([a,y0,s*d/2],[e,y0,s*d/2],[e,y1,s*d/2],[a,y1,s*d/2],q));wall(d,panes[1],(a,e,y0,y1,q)=>b.quad([s*w/2,y0,a],[s*w/2,y0,e],[s*w/2,y1,e],[s*w/2,y1,a],q))}
    b.box(roof,0,h+.05,0,w+.35,.12,d+.35);b.box(0x1a1d20,0,.04,0,w*.96,.06,d*.96)
    if(door)b.at(w/2+.05,h*.42,d*.2,0,.9,0,()=>b.box(roof,.35,0,0,.7,h*.8,.07))
  })
}
const crate=(b,x,y,z,s,a,k=0x7a5b38)=>b.at(x,y,z,a*.3,a,a*.2,()=>{b.box(k,0,0,0,s,s*.8,s);for(const d of [-1,1])b.box(0x5d4329,d*s*.52,0,0,.06,s*.82,s*.14)})
const barrel=(b,x,y,z,a,lying=true,s=1)=>b.at(x,y,z,lying?Math.PI/2:0,0,lying?a:0,()=>b.turn((i,j)=>i===2||i===4?0x3c332a:j%2?0x8a6238:0x76522f,[[-.45*s,.001],[-.45*s,.27*s],[-.2*s,.34*s],[-.14*s,.35*s],[.14*s,.35*s],[.2*s,.34*s],[.45*s,.27*s],[.45*s,.001]],10))
function screw(b,x,y,z,r,blades=4,k=0x9a6a2c){
  b.at(x,y,z,0,0,0,()=>{b.at(0,0,0,Math.PI/2,0,0,()=>b.turn(k,[[-.3,.001],[-.25,.2],[.3,.24],[.35,.001]],8))
    for(let i=0;i<blades;i++)b.at(0,0,0,0,0,i/blades*Math.PI*2,()=>b.at(0,r*.55,0,0,.6,0,()=>{b.quad([-.1,-r*.45,0],[.1,-r*.45,0],[r*.3,r*.2,0],[-r*.26,r*.2,0],k);b.quad([-r*.26,r*.2,0],[r*.3,r*.2,0],[r*.14,r*.45,0],[-r*.12,r*.45,0],k)}))})
}
// A net that lies over things: a lattice of thin cords between a surface's points.
function net(b,k,at,nx,ny,w=.022){
  for(let i=0;i<=nx;i++)for(let j=0;j<ny;j++)b.rod(k,at(i/nx,j/ny),at(i/nx,(j+1)/ny),w,w,3)
  for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++)b.rod(k,at(i/nx,j/ny),at((i+1)/nx,j/ny),w,w,3)
}
const board=(b,name,size,k=0x2a2f33,ink=0xf0ead6)=>{const w=[...name].length*4*size+size*3;b.box(k,0,0,-.05,w,size*8,.08);b.at(0,0,.012,0,0,0,()=>b.text(ink,name,size))}
const all=(a,z,n)=>Array.from({length:n},(_,i)=>a+(z-a)*i/(n-1))

// ---- The six. Each is a list of parts for one builder.
const six={
  jonnakas(){
    const o={L:19,W:5.6,deep:3.1,bow:.4,stern:.72,sheer:1.15,rake:.7,n:26,m:10},hole=(t,s,d)=>d>0&&t>.13&&t<.21&&s>.25&&s<.62
    const lie=(b,fn)=>b.at(0,-.55,0,.035,0,.13,fn);let S
    return [
      b=>lie(b,()=>{S=side(b,{...o,paint:(t,s,i,j,d)=>hole(t,s,d)?null:s<.42?0x7c2f22:s>.9?0xb8402c:0x23282c});b.quad(S.point(1,.35,-1),S.point(1,.35,1),S.point(1,1,1),S.point(1,1,-1),0x23282c)}),
      b=>lie(b,()=>{deck(b,S,0x6e5a40,.05,.99,16,.55,(t,j)=>t>.62&&t<.74&&j===2);rail(b,S,0x3a2a20,.02,.99,16,()=>false,.13)
        // Old tyres hang along both sides, as on every tug.
        for(const d of [-1,1])for(const t of [.16,.3,.44,.58,.72,.86]){const p=S.point(t,.8,d);b.at(p[0]+d*.13,p[1]-.05,p[2],0,0,Math.PI/2,()=>b.turn(0x15171a,[[-.13,.26],[-.13,.5],[.13,.5],[.13,.26],[-.13,.26]],10))}}),
      b=>lie(b,()=>{house(b,0xd9cfb4,0,2.55,-1.6,3.3,1.75,5.6,{panes:[2,4],roof:0x8f3b2b,trim:0x6b4a30});house(b,0xe4dcc2,0,4.35,-2.9,2.7,1.8,2.6,{panes:[3,2],roof:0x8f3b2b,trim:0x5a3a24,door:false})
        b.at(0,5.5,-4.32,0,Math.PI,0,()=>0);b.at(0,4.02,-4.47,0,Math.PI,0,()=>board(b,'JONNAKAS',.075))
        for(const d of [-1,1])b.at(d*1.7,3.95,-1.4,0,d*Math.PI/2,0,()=>board(b,'JONNAKAS',.085))}),
      b=>lie(b,()=>{
        b.at(0,4.3,.4,.1,0,-.12,()=>{b.turn(i=>i===3?0xe3b23a:0x22262a,[[0,.62],[.9,.62],[1.35,.6],[1.95,.6],[2.6,.58],[2.62,.42],[2.0,.42]],14)})
        // The towing hook, its bitts and a hawser that nobody has coiled.
        for(const d of [-1,1])b.rod(0x4a4f52,[d*.45,2.5,4.4],[d*.45,3.6,4.4],.16);b.rod(0x4a4f52,[-.9,3.25,4.4],[.9,3.25,4.4],.12);b.box(0x8a3a2a,0,3,2.6,.5,.5,.7)
        for(let i=0;i<9;i++){const a=i*.7,r=.55+i*.07;b.rod(0xa38c5e,[Math.cos(a)*r+.6,2.72+i*.02,6.2+Math.sin(a)*r],[Math.cos(a+.7)*(r+.07)+.6,2.74+i*.02,6.2+Math.sin(a+.7)*(r+.07)],.07,.07,5)}
        b.rod(0x5b4a35,[0,6.2,-3.4],[.35,9.2,-3.2],.09,.05);b.rod(0x5b4a35,[-.6,7.9,-3.3],[.9,8.05,-3.25],.04);b.at(0,3.05,-7.4,0,0,0,()=>{b.box(0x4b5256,0,0,0,1.3,.55,.7);b.at(0,.35,0,0,0,Math.PI/2,()=>b.turn(0x5a6166,[[-.55,.3],[-.5,.2],[.5,.2],[.55,.3]],8))})
        screw(b,0,.95,9.3,1.05);b.box(0x23282c,0,1.2,10,.12,1.9,.9)}),
      b=>lie(b,()=>{for(const d of [-1,1])b.mussels(railLine(S,d,.08,.95),9);b.mussels([[-1.6,4.4,-4.4],[1.6,4.4,-4.4],[1.6,4.4,1.1]],10);b.mussels([[-.4,6.2,.2],[.5,6.2,.7]],6)}),
      b=>{for(let i=0;i<7;i++){const h=hash(i,3,9);b.at(4.2+h*2.5,.05,-6+i*1.7,.1,h*6,.15,()=>b.box([0x7c2f22,0x3a4045,0x8b8064][i%3],0,0,0,.5+h,.08,.35+h*.5))}crate(b,-3.6,.25,1.6,.7,.8);b.rod(0x4a4f52,[-4.2,.1,3],[-7,.15,5.4],.07)}
    ]
  },
  kajakas(){
    const grey=0xa8b0b2,dark=0x59636a,yellow=0xd8a62c,body=(b,from,to,k)=>{
      const r=[[-4.6,.42,.45,1.05],[-4.2,.6,.62,1.02],[-3,.68,.72,1],[-1.2,.7,.78,1],[.8,.58,.68,1.02],[3,.36,.45,1.12],[5,.16,.28,1.25]]
      for(let i=1;i<r.length;i++){if(r[i][0]<=from||r[i][0]>to)continue
        for(let j=0;j<12;j++){const P=(q,n)=>{const a=n/12*Math.PI*2,[z,w,h,y]=q;return [Math.sin(a)*w,y-Math.cos(a)*h,z]},m=k(i,j);if(m!=null)b.quad(P(r[i-1],j),P(r[i-1],j+1),P(r[i],j+1),P(r[i],j),m)}}
    }
    // A wing of ribs under its skin; where the cloth is gone one sees them.
    const wing=(b,long,chord,torn)=>{for(let i=0;i<9;i++){const x=i/9*long,e=(i+1)/9*long-.02,w=chord*(1-.25*(i/9)**2),v=chord*(1-.25*((i+1)/9)**2)
      b.quad([x,.12,-w*.35],[x,.05,-w*.5],[e,.05,-v*.5],[e,.12,-v*.35],grey)
      if(!torn(i))for(const [y,k] of [[.13,i===6||i===7?yellow:grey],[-.02,dark]]){b.quad([x,y,-w*.35],[e,y,-v*.35],[e,y*.7,v*.15],[x,y*.7,w*.15],k);b.quad([x,y*.7,w*.15],[e,y*.7,v*.15],[e,.02,v*.5],[x,.02,w*.5],k)}
      b.box(0x8a7348,x,.05,0,.05,.12,w*.96)}
      b.rod(0x8a7348,[0,.06,-chord*.25],[long,.05,-chord*.2],.05);b.rod(0x8a7348,[0,.05,chord*.2],[long,.04,chord*.16],.04)}
    const lie=(b,fn)=>b.at(0,-.12,0,-.06,0,.1,fn)
    return [
      b=>lie(b,()=>body(b,-5,6,(i,j)=>i===3&&j>4&&j<8||i===5&&(j===2||j===3)?null:i===1?dark:(i===5&&j>1&&j<11)?yellow:j<3||j>9?0x7f898c:grey)),
      b=>lie(b,()=>{b.at(.5,1.95,-1.7,0,0,.03,()=>wing(b,7.6,2.1,i=>i===3||i===7));for(const z of [-2.3,-1.1])b.rod(dark,[.4,1.55,z],[2.7,1.98,z],.045)}),
      b=>{b.at(-.7,1.75,-1.4,0,Math.PI-.18,.23,()=>wing(b,4.2,2.1,i=>i>6));b.at(-5.2,.16,1.2,.03,2.7,.02,()=>wing(b,3.4,1.9,i=>i===0||i===4||i===5))},
      b=>lie(b,()=>{
        // The tail, the engine with its cylinders, the screw with one blade in the sand, the open cockpit.
        b.at(0,1.35,4.5,0,0,0,()=>{b.quad([0,.2,-.5],[0,1.75,.1],[0,1.7,.8],[0,.1,.75],yellow);b.quad([-1.9,.1,-.1],[1.9,.12,-.1],[1.6,.1,.75],[-1.6,.08,.75],grey);b.rod(dark,[0,1.1,.2],[1.2,.15,.3],.03);b.rod(dark,[0,1.1,.2],[-1.2,.15,.3],.03)})
        b.at(0,1.05,-4.7,-Math.PI/2,0,0,()=>{b.turn(0x3a4146,[[-.1,.3],[.25,.3],[.5,.2],[.55,.001]],10);for(let i=0;i<7;i++)b.at(0,.05,0,0,i/7*Math.PI*2,0,()=>b.rod(0x5c646a,[.25,0,0],[.74,0,0],.12,.1,6))})
        b.at(0,1.05,-5.35,0,0,.5,()=>{for(const d of [-1,1])b.quad([-.1,d*.12,0],[.1,d*.12,0],[.13,d*1.25,d*.12],[-.09,d*1.3,d*-.03],0x7a5230)})
        for(let j=0;j<10;j++){const a=j/10*6.283,e=(j+1)/10*6.283;b.rod(0x4a3324,[Math.sin(a)*.46,1.72,-.7+Math.cos(a)*.62],[Math.sin(e)*.46,1.72,-.7+Math.cos(e)*.62],.055,.055,4)}
        b.box(0x5a3a24,0,1.35,-.35,.6,.7,.1);b.quad([-.4,1.75,-1.35],[.4,1.75,-1.35],[.34,2.15,-1.2],[-.34,2.15,-1.2],0x9fc4c8)
        for(const d of [-1,1])b.at(d*.72,1.12,2,0,d*Math.PI/2-d*.1,0,()=>b.text(0x20262b,'KAJAKAS 3',.075))
        for(const z of [-2.6,-.6])for(const d of [-1,1])b.rod(dark,[d*.4,.5,z],[d*1.15,-.05,z+.1],.05)}),
      b=>{lie(b,()=>{b.mussels([[.6,2.1,-2.6],[3.6,2.2,-2.7],[7.4,2.3,-2.4]],12,.1);b.mussels([[0,1.8,-3.6],[0,1.75,2.6]],14,.1);b.mussels([[0,3.1,4.6],[0,1.5,5.2]],6,.09)});for(let i=0;i<6;i++){const h=hash(i,8,5);b.at(3+h*3,.06,-6.4+i*1.1,0,h*6,.1,()=>b.box(i%2?grey:0x8a7348,0,0,0,.3+h*.6,.04,.25+h*.2))}}
    ]
  },
  leena(){
    const o={L:44,W:8.4,deep:5.1,bow:.26,stern:.6,sheer:1.3,rake:1.5,m:12},torn=(t,at,s,i,j)=>Math.abs(t-at)<.012+.016*hash(j,Math.round(s*9),4)
    const paint=(t,s,i,j,d)=>s<.4?0x6e2a1f:s>.93?0xcfc3a0:0x1e2326
    let S;const fore=(b,fn)=>b.at(-.4,-.7,-.7,.02,.05,-.16,fn),aft=(b,fn)=>b.at(.5,-.6,.9,-.03,-.09,.2,fn)
    const hatch=(b,z,y)=>{b.box(0x33393d,0,y+.3,z,3.6,.7,4.4);b.box(0x0d0f11,0,y+.66,z,3.2,.04,4);for(let i=0;i<3;i++)b.box(0x7a5b38,-1+i*.9,y+.75,z+(i-1)*.3,.8,.1,4.2)}
    return [
      b=>fore(b,()=>{S=side(b,{...o,from:0,to:.44,n:24,paint:(t,s,i,j,d)=>torn(t,.44,s,i,j)||i>21&&hash(i,j,d+5)>.45||d<0&&t>.2&&t<.25&&s>.5&&s<.8?null:paint(t,s,i,j,d)})}),
      b=>aft(b,()=>{side(b,{...o,from:.55,to:1,n:24,paint:(t,s,i,j,d)=>i<2&&hash(i,j,d+9)>.4?null:paint(t,s,i,j,d)});b.quad(S.point(1,.35,-1),S.point(1,.35,1),S.point(1,1,1),S.point(1,1,-1),0x1e2326)}),
      b=>{fore(b,()=>{deck(b,S,0x5f4d38,.03,.42,14,.7,(t,j)=>t>.385&&j%2===0);rail(b,S,0x8b8064,.01,.42,12,(t,d)=>d>0&&t>.24&&t<.32,.08);hatch(b,-11.5,4.7);ribs(b,S,0x40302a,[.4,.42,.435],.09)});aft(b,()=>{deck(b,S,0x5f4d38,.57,.99,14,.7,(t,j)=>t<.6&&j%2===1);rail(b,S,0x8b8064,.58,.99,12,(t,d)=>d<0&&t>.7&&t<.78,.08);hatch(b,14,4.9);ribs(b,S,0x40302a,[.555,.57,.59],.09)})},
      b=>aft(b,()=>{house(b,0xd8d0b8,0,4.6,7.4,5.4,2,6.4,{panes:[3,4],roof:0x6a5138,trim:0x7a4a2c});house(b,0xe2dac2,0,6.75,6.1,4.4,1.9,3,{panes:[4,2],roof:0x6a5138,trim:0x5a3320,door:false})
        for(const d of [-1,1])b.at(d*2.86,6.2,7.4,0,d*Math.PI/2,0,()=>board(b,'KOHVI-LEENA',.1,0x6e2a1f))
        for(const d of [-1,1])b.rod(0xd8d0b8,[d*2.6,6.9,5],[d*3.9,6.9,5],.05);b.rod(0x5b4a35,[0,5,17],[1.5,13.6,17.6],.16,.08);b.rod(0x5b4a35,[.9,9.6,17.3],[2.6,7.4,12.6],.09,.06)
        screw(b,0,1.5,21.6,1.5,4);b.box(0x1e2326,0,2,22.6,.16,3.2,1.3)}),
      b=>{ // In the break: the boiler with its two doors, coal, the funnel that fell across, and sacks of coffee.
        b.at(-1.4,1.5,1.9,0,1.45,0,()=>{b.at(0,0,0,Math.PI/2,0,0,()=>b.turn((i,j)=>i===1||i===5?0x4a2a20:(j%3?0x5d3325:0x6b3c2a),[[-1.9,.001],[-1.9,1.45],[-1.86,1.5],[1.86,1.5],[1.9,1.45],[1.9,.001]],16));for(const d of [-1,1]){b.at(d*.62,-.35,1.95,Math.PI/2,0,0,()=>b.turn(0x24282b,[[0,.45],[.1,.45],[.1,.001]],12));b.box(0x8d7a4a,d*.62,-.35,2.08,.4,.08,.05)}for(let i=0;i<14;i++){const a=i/14*6.283;b.ball(0x7a4a30,Math.cos(a)*1.3,Math.sin(a)*1.3,1.94,.07)}})
        b.at(4.6,.75,1.2,Math.PI/2-.12,.75,0,()=>b.turn((i,j)=>i===4?0xd8a53a:i===2&&j<3?null:0x24282c,[[-3.6,.8],[-2,.8],[-.4,.8],[1.2,.8],[2,.8],[3.1,.78],[3.12,.6],[2.4,.6]],14))
        for(let i=0;i<16;i++){const h=hash(i,5,6),g=hash(i,6,6);b.at(-3.6+h*5.4,.16+(i%3)*.16,-3+g*3.4,.1*h,h*6,.12,()=>b.age(.5,()=>b.turn(0x9c8154,[[-.18,.001],[-.16,.4],[.1,.44],[.2,.25],[.24,.001]],7)))}
        for(let i=0;i<12;i++)b.ball(0x14161a,1+hash(i,1,7)*2.4,.1,-1.5+hash(i,2,7)*3,.12+.12*hash(i,3,7))},
      b=>fore(b,()=>{b.rod(0x5b4a35,[0,4.8,-6],[-1.7,12.4,-5],.17,.1);b.rod(0x5b4a35,[-.7,8,-5.6],[1.5,6.2,-10.2],.09,.06);for(const d of [-1,1])b.rod(0x2b2f33,[d*3.7,5.2,-5.2],[-1.3,10.8,-5.2],.03,.03,3);b.at(0,5.9,-19.4,0,0,0,()=>{b.box(0x474e52,0,0,0,1.8,.6,.9);b.at(0,.35,0,0,0,Math.PI/2,()=>b.turn(0x565e63,[[-.8,.4],[-.72,.25],[.72,.25],[.8,.4]],8))})
        // The anchor still in its pipe, and its chain down to the sand.
        for(const d of [-1,1]){const p=S.point(.075,.86,d);b.at(p[0]+d*.12,p[1]-.4,p[2],0,d*.35,0,()=>{b.box(0x33383c,0,0,0,.18,1.3,.18);b.box(0x33383c,0,-.6,0,.2,.25,1.2);for(const e of [-1,1])b.at(0,-.45,e*.55,e*.6,0,0,()=>b.box(0x33383c,0,.1,0,.16,.5,.22))})}
        for(let i=0;i<16;i++){const f=i/16;b.at(3.1+f*2.6,4.3*(1-f)**1.6+.7,-19.6-f*3.4,f*3,i%2*1.57,.7,()=>b.box(0x3b4146,0,0,0,.1,.34,.2))}}),
      b=>{fore(b,()=>{for(const d of [-1,1])b.mussels(railLine(S,d,.02,.42),9,.19);b.mussels([[0,4.9,-6],[-1.7,12.4,-5]],14,.12)});aft(b,()=>{for(const d of [-1,1])b.mussels(railLine(S,d,.58,.98),9,.19);b.mussels([[-2.5,8.8,4.5],[2.5,8.8,4.5],[2.5,8.8,7.6]],16,.13)})}
    ]
  },
  peeter(){
    const oak=[0x6d4f33,0x5f4329,0x775839,0x54391f],o={L:21,W:7,deep:3.4,bilge:.5,bow:.42,stern:.35,sheer:1.7,rake:2.4,n:26,m:11}
    const gone=(t,s,d)=>d>0&&s>.72&&t>.3&&t<.78&&hash(Math.round(t*26),Math.round(s*11),2)>.3||d<0&&s>.86&&t>.5&&t<.66||hash(Math.round(t*30),Math.round(s*11),d+8)>.965
    const lie=(b,fn)=>b.at(0,-.8,0,.02,0,-.24,fn);let S
    return [
      // Clinker planks: each strake overlaps the one below and has its own shade.
      b=>lie(b,()=>{S=side(b,{...o,paint:(t,s,i,j,d)=>gone(t,s,d)?null:oak[(j*3+Math.floor(i/5)*2+(d>0?1:0))%4]});for(const d of [-1,1])for(let j=2;j<11;j++)for(let i=0;i<13;i++){const t=i/13,u=(i+1)/13;if(gone(t+.02,j/11-.04,d)||gone(u-.02,j/11-.04,d))continue;const p=S.point(t,j/11,d),q=S.point(u,j/11,d);b.rod(0x3f2b19,[p[0]*1.012,p[1],p[2]],[q[0]*1.012,q[1],q[2]],.045,.045,3)}}),
      b=>lie(b,()=>{ribs(b,S,0x4a3320,all(.12,.92,13),.11,.97);b.box(0x4a3320,0,.25,0,.4,.35,17);for(const t of [.3,.45,.6,.75]){const p=S.point(t,.8,1);b.rod(0x5f4329,[-p[0]-.45,p[1],p[2]],[p[0]*.94,p[1],p[2]],.15,.15,5)}}),
      b=>lie(b,()=>{
        // Straight stem and sternpost, the rudder on it, the stump of the one mast, a piece of the after castle.
        b.rod(0x4f3721,[0,.4,-9.3],[0,6.4,-13.1],.24,.2,5);b.rod(0x4f3721,[0,.4,10.4],[0,5.9,11.2],.22,.2,5);b.at(0,2.4,11.15,.12,0,0,()=>{b.box(0x5f4329,0,0,.35,.16,4.2,.9);for(const y of [-1.2,.2,1.4])b.box(0x2f2a25,0,y,0,.24,.14,1.1)})
        b.rod(0x6b4c2e,[0,.4,-1.4],[.5,5.3,-1.1],.34,.3,9);b.rod(0x6b4c2e,[1.8,.7,-4],[8.6,.75,3.4],.26,.15,8);b.box(0x3f2b19,0,.7,-1.4,1.3,.5,1.3)
        for(const x of [-1.3,1.3])for(const z of [7.6,9.6])b.rod(0x5f4329,[x,2.4,z],[x*1.05,5.3+(x>0?-.9:0),z],.11,.1,5);for(let i=0;i<6;i++)b.at(0,4.85,7.4+i*.42,0,0,-.05,()=>b.box(oak[i%4],i===3?-.7:0,0,0,i===3?1.5:3,.09,.36));b.rod(0x4f3721,[-1.5,5.3,7.5],[-1.5,5.3,9.8],.08);for(let i=0;i<4;i++)b.rod(0x4f3721,[-1.5,4.8,7.6+i*.7],[-1.5,5.3,7.6+i*.7],.05)}),
      b=>lie(b,()=>{for(const [x,z,a,l] of [[-.8,-4,.4,1],[.4,-4.6,1.9,1],[1.1,-3.2,.2,1],[-1.3,1.6,1.2,1],[-.5,2.6,.3,1],[1.3,1.9,2.4,1],[-1.2,-2.2,0,0],[.9,3.2,0,0]])barrel(b,x,l?.72:.9,z,a,!!l);barrel(b,-.1,1.32,-3.9,.9);for(let i=0;i<26;i++)b.ball([0x6e6a62,0x7d776c,0x5c5a56][i%3],-1.4+2.8*hash(i,1,3),.45,-6+3.4*hash(i,2,3)+(i%2?10.5:0),.2+.2*hash(i,3,3),.8)}),
      b=>{lie(b,()=>{for(const d of [-1,1])b.mussels(railLine(S,d,.04,.3),9);b.mussels(railLine(S,-1,.3,.95),11);b.mussels([[0,1,-9.8],[0,6.4,-13.1]],16,.16)});for(let i=0;i<11;i++){const h=hash(i,4,4);b.at(4.3+h*2.6,.06,-5+i,.03,.2+h*1.1,.05,()=>b.box(oak[i%4],0,0,0,1.4+h*1.6,.07,.24))}barrel(b,5.4,.3,-1.5,.7);barrel(b,-4.6,.28,3.6,2)}
    ]
  },
  muret(){
    const plank=[0x5d4a36,0x6a553d,0x51402f,0x64503a],o={L:26,W:6.6,deep:3.6,bilge:.42,bow:.34,stern:.62,sheer:1.3,rake:1.9,n:28,m:11}
    const gone=(t,s,d)=>d<0&&t>.36&&t<.5&&s>.42&&s<.8||hash(Math.round(t*28),Math.round(s*11),d+3)>.975
    const lie=(b,fn)=>b.at(0,-.75,0,-.02,0,.09,fn);let S
    return [
      b=>lie(b,()=>{S=side(b,{...o,paint:(t,s,i,j,d)=>gone(t,s,d)?null:s>.9?0xb9b190:s>.8?0x3f6f63:plank[(j*3+Math.floor(i/6))%4]});b.quad(S.point(1,.3,-1),S.point(1,.3,1),S.point(1,1,1),S.point(1,1,-1),0x3f6f63)}),
      b=>lie(b,()=>{ribs(b,S,0x3b2c1f,[.36,.4,.44,.48,.52],.1,.9);deck(b,S,0x7a6648,.05,.98,18,.55,(t,j)=>(t>.3&&t<.36||t>.52&&t<.6)&&(j===1||j===2));for(const [z,l] of [[-3.8,2],[1.6,2.6]]){for(const d of [-1,1])b.box(0x5d4a36,d*1.05,3.45,z,.14,.6,l);for(const d of [-1,1])b.box(0x5d4a36,0,3.45,z+d*l/2,2.2,.6,.14)}}),
      b=>lie(b,()=>{rail(b,S,0xb9b190,.02,.98,18,(t,d)=>d>0&&t>.22&&t<.34,.09)
        // The bowsprit, the foremast that stands and the mainmast that has gone over the side with its yard and a rag of sail.
        b.rod(0x6b5232,[0,4.4,-12],[0,6.6,-18.6],.2,.09,7);b.rod(0x6b5232,[0,.6,-6.2],[-.5,12.4,-5.4],.24,.13,8);b.rod(0x6b5232,[-1.7,9.5,-5.2],[1.6,9.9,-5.8],.09,.07);for(const d of [-1,1]){const p=S.point(.29,1,d);for(const e of [0,.7])b.rod(0x2f2a24,[p[0],p[1],p[2]+e],[-.4,10.6,-5.5],.025,.025,3)}
        b.rod(0x6b5232,[.2,3.4,4.2],[.3,4.7,4.2],.26,.2,8)}),
      b=>{b.rod(0x6b5232,[1.2,3.7,4],[9.6,.25,8.4],.22,.12,8);b.rod(0x6b5232,[4.6,2.2,5.6],[7.7,.2,1.3],.1,.07);net(b,0x8f8a72,(u,v)=>[4.2+u*4.6,Math.max(.08,2.2-u*2.05-v*.9),5.6+u*2.3-v*3.2],6,5,.03)
        b.age(.6,()=>{for(let i=0;i<5;i++)for(let j=0;j<3;j++){if(hash(i,j,12)>.62)continue;const P=(u,v)=>[4.6+u*4,Math.max(.12,2.1-u*2-v*.8),5.5+u*2-v*3];b.quad(P(i/5,j/3),P((i+1)/5,j/3),P((i+1)/5,(j+1)/3),P(i/5,(j+1)/3),0xa79c7c)}})},
      b=>lie(b,()=>{house(b,0xcfc6a6,0,3.25,8.9,3.3,1.7,3.4,{panes:[2,2],roof:0x4d6b58,trim:0x7a5232});for(const d of [-1,1])b.at(d*1.77,4.55,8.9,0,d*Math.PI/2,0,()=>board(b,'KOLM MURET',.07,0x3f6f63))
        // The wheel abaft the house, and what the cook left on the deck.
        b.at(0,4.1,11.4,.15,0,0,()=>{for(let i=0;i<8;i++){const a=i/8*6.283,e=(i+1)/8*6.283;b.rod(0x7a5232,[Math.cos(a)*.6,Math.sin(a)*.6,0],[Math.cos(e)*.6,Math.sin(e)*.6,0],.06,.06,5);b.rod(0x8a6238,[0,0,0],[Math.cos(a)*.82,Math.sin(a)*.82,0],.035,.03,4)}b.box(0x5d4a36,0,-.5,-.2,.3,1,.3)});crate(b,1.3,3.4,4.2,.7,.5);crate(b,-1.4,3.45,5.4,.6,1.9);barrel(b,-1.6,3.5,-9,.4)}),
      b=>{lie(b,()=>{for(const d of [-1,1])b.mussels(railLine(S,d,.03,.97),12,.17);b.mussels([[0,3,-6],[-.5,12.4,-5.4]],18,.13);b.mussels([[0,4.5,-12.4],[0,6.6,-18.6]],10,.12)});for(let i=0;i<20;i++)b.ball(0x8a7448,-3.6-hash(i,1,8)*1.8,.1,-3+hash(i,2,8)*4,.1+.05*hash(i,3,8));for(let i=0;i<6;i++){const h=hash(i,9,8);b.at(-4-h*2,.06,2+i*1.2,0,h*3,.05,()=>b.box(plank[i%4],0,0,0,1+h*1.4,.06,.22))}}
    ]
  },
  traaler(){
    const o={L:27,W:7,deep:4,bilge:.42,bow:.32,stern:.8,sheer:1.7,rake:1.6,n:28,m:11},lie=(b,fn)=>b.at(0,-.7,0,.03,0,-.1,fn);let S
    return [
      b=>lie(b,()=>{S=side(b,{...o,paint:(t,s,i,j,d)=>d>0&&t>.5&&t<.57&&s>.45&&s<.7?null:s<.4?0x7a2c22:s>.92?0xd8d4c4:s>.84?0xd8d4c4:0x23597a});b.quad(S.point(1,.35,-1),S.point(1,.35,1),S.point(1,.8,1),S.point(1,.8,-1),0x23597a);b.quad(S.point(1,.35,-1),S.point(1,.8,-1),S.point(1,.8,1),S.point(1,.35,1),0x23597a)}),
      b=>lie(b,()=>{deck(b,S,0x55685e,.05,.99,18,1,(t,j)=>t>.5&&t<.6&&j===2);rail(b,S,0xd8d4c4,.02,.98,18,()=>false,.1);house(b,0xdedac8,0,3.6,-5.6,4.8,2.1,6,{panes:[3,4],roof:0x9aa39c,trim:0x23597a});house(b,0xe6e2d2,0,5.85,-6.8,4,2,3,{panes:[5,3],roof:0xb4472f,trim:0x23597a,door:false})}),
      b=>lie(b,()=>{for(const d of [-1,1])b.at(d*2.55,5.25,-5.6,0,d*Math.PI/2,0,()=>board(b,'RÄIMERAHVA VÕIT',.07,0xb4472f));
        b.rod(0xd8d4c4,[0,7.9,-6.4],[.3,12.2,-6.2],.13,.07);b.rod(0xd8d4c4,[-1,10.2,-6.3],[1.4,10.4,-6.2],.05);b.at(0,8.2,-7.4,0,.5,0,()=>{b.box(0x8f9691,0,.4,0,1.5,.16,.3);b.rod(0x8f9691,[0,0,0],[0,.4,0],.07)})
        b.at(1.5,5.7,-3.7,-.1,0,0,()=>b.turn(i=>i===2?0xb4472f:0x2a2f33,[[0,.45],[1.1,.45],[1.8,.45],[2,.43],[2,.3],[1.4,.3]],10))}),
      b=>lie(b,()=>{
        // The gallows at the stern, the drum with the net still on it and the net that runs over the side.
        for(const d of [-1,1]){b.rod(0xc9962e,[d*2.4,3,11.6],[d*1.9,7.6,12],.17,.15,6);b.rod(0xc9962e,[d*2.4,3,9.6],[d*1.9,7.6,12],.1,.1,5);b.at(d*2.95,3.9,11.4,0,0,.12*d,()=>{b.box(0x7a5b38,0,0,0,.14,1.3,1.9);b.box(0x3b4146,d*.1,0,0,.08,.16,1.95)})}b.rod(0xc9962e,[-1.95,7.6,12],[1.95,7.6,12],.17,.17,6)
        b.at(0,3.95,4.2,0,0,Math.PI/2,()=>{b.turn((i,j)=>i===2?(j%2?0x3f6b4a:0x35593e):0x6b4a2c,[[-1.5,.9],[-1.4,.9],[-1.36,.62],[1.36,.62],[1.4,.9],[1.5,.9]],12);for(const e of [-1.45,1.45])b.at(0,e,0,0,0,0,()=>b.turn(0x7a5535,[[-.06,.001],[-.06,.95],[.06,.95],[.06,.001]],12))})
        for(const d of [-1,1])b.box(0x4d555a,d*1.75,3.4,4.2,.16,1.2,.8);b.box(0x5d676c,0,3.3,1,2.2,.7,1.2);b.at(0,3.8,1,0,0,Math.PI/2,()=>b.turn(0x778187,[[-1,.42],[-.9,.25],[.9,.25],[1,.42]],8))}),
      b=>{net(b,0x3f7a54,(u,v)=>{const x=1.2+v*5.6,y=x<3.4?4.3+Math.sin(u*9)*.12:Math.max(.12+.12*Math.sin(u*14+v*9),4.3-(x-3.4)**1.3*2.4);return [x,y,4+u*5+Math.sin(v*5)*.4]},9,11,.026);b.age(.2,()=>{for(let i=0;i<9;i++){const u=i/8;b.ball(i%2?0xd9702c:0xe0a23a,6.7+Math.sin(i)*.3,.22,4+u*5,.17)}})
        for(let i=0;i<3;i++)crate(b,-4.4-i*.5,.25,3+i*1.1,.65,i*1.3,0x9b6a34)},
      b=>lie(b,()=>{for(const d of [-1,1])b.mussels(railLine(S,d,.04,.97),12,.17);b.mussels([[-2,7.95,-8.3],[2,7.95,-8.3],[2,7.95,-5.4]],13,.13);b.mussels([[-1.95,7.75,12],[1.95,7.75,12]],10,.12);screw(b,0,1.2,13.2,1.1,4);b.box(0x23597a,0,1.5,14,.14,2.2,1)})
    ]
  }
}
// {parts: how many, step(): builds one more and says whether any is left, mesh(paint)}.
export function plan(id){
  const b=builder(),list=six[id]();let i=0
  return {parts:list.length,step(){list[i++]?.(b);return i<list.length},mesh:paint=>{const m=b.mesh(paint);m.name='Vrakk';return m},get size(){return b.size}}
}

// ---- What is lifted: brass and tin, some three times their size, so that a lamp finds them in the murk. The middle of the foot is the origin.
const brass=0xe0a53c,dim=0xb27c28
const finds={
  jonnakas(b){b.turn(dim,[[0,.3],[.06,.3],[.1,.12],[.62,.09],[.66,.16]],10);b.at(0,.9,0,Math.PI/2,0,0,()=>{b.turn(brass,[[-.14,.001],[-.14,.34],[.14,.34],[.14,.28]],16);b.turn(0xf2ecd8,[[.12,.29],[.13,.001]],16)});for(let i=0;i<6;i++){const a=i/6*Math.PI*2;b.at(Math.cos(a)*.2,.9+Math.sin(a)*.2,.135,0,0,a,()=>b.box(0x20262b,0,0,0,.12,.02,.012))}b.at(0,.9,.16,0,0,-.7,()=>b.box(0xc23b2c,0,.12,0,.045,.26,.02));for(const d of [-1,1])b.rod(brass,[d*.17,.95,0],[d*.17,1.42,.1],.03);b.rod(brass,[-.2,1.42,.1],[.2,1.42,.1],.035)},
  kajakas(b){b.box(0x7a4a28,0,.2,0,.62,.4,.62);b.box(brass,0,.41,0,.66,.05,.66);b.turn(brass,[[.42,.27],[.52,.27],[.54,.22]],16);b.turn(0xf4f0e0,[[.5,.23],[.51,.001]],16);b.at(0,.53,0,0,.6,0,()=>{b.tri([-.04,0,0],[.04,0,0],[0,0,-.2],0xc23b2c);b.tri([.04,0,0],[-.04,0,0],[0,0,.2],0x20262b)});for(const d of [-1,1])b.rod(dim,[d*.33,.2,0],[d*.42,.2,0],.05)},
  leena(b){const cu=0xd4713a;b.turn(cu,[[0,.28],[.05,.33],[.3,.33],[.62,.2],[.7,.2],[.74,.23]],14);b.turn(0xb35a2b,[[.74,.22],[.84,.12],[.88,.04],[.95,.06],[1,.001]],12);b.rod(cu,[.27,.25,0],[.6,.74,0],.075,.045);b.rod(0x3a2a20,[-.22,.66,0],[-.56,.6,0],.04);b.rod(0x3a2a20,[-.56,.6,0],[-.52,.22,0],.04);b.rod(0x3a2a20,[-.52,.22,0],[-.3,.16,0],.04)},
  peeter(b){const tin=0xbcc4c6;b.turn(tin,[[0,.27],[.06,.27],[.1,.22],[.66,.18],[.7,.2]],14);b.at(0,.72,.02,-.35,0,0,()=>b.turn(0xa4adb0,[[0,.21],[.05,.19],[.1,.06],[.14,.001]],14));b.rod(tin,[.18,.6,0],[.42,.52,0],.035);b.rod(tin,[.42,.52,0],[.4,.2,0],.035);b.rod(tin,[.4,.2,0],[.2,.14,0],.035);b.rod(dim,[.2,.72,0],[.24,.86,0],.03)},
  muret(b){b.turn(brass,[[.02,.42],[.04,.44],[.12,.36],[.36,.26],[.56,.22],[.66,.12],[.68,.001]],16);b.turn(dim,[[.03,.4],[.4,.2],[.42,.001]],12);b.rod(dim,[0,.66,0],[0,.8,0],.05);b.rod(0x6b5232,[-.4,.8,0],[.4,.8,0],.05);b.ball(0x4a4034,0,.06,0,.09)},
  traaler(b){b.box(0x4a2a1c,0,.1,0,.46,.2,.46);b.turn(brass,[[.2,.17],[.25,.06],[.42,.05],[.5,.16],[.85,.27],[.96,.28],[.9,.24],[.55,.1]],14);for(const d of [-1,1]){b.rod(brass,[d*.24,.86,0],[d*.44,.8,0],.03);b.rod(brass,[d*.44,.8,0],[d*.36,.56,0],.03);b.rod(brass,[d*.36,.56,0],[d*.18,.56,0],.03)}b.at(0,.1,.235,0,0,0,()=>b.box(0xc23b2c,0,0,0,.26,.12,.02))}
}
export function find(id,paint){const b=builder();b.age(.12,()=>finds[id](b));const m=b.mesh(paint);m.name='Leid';return m}

// ---- The grab: five fingers under a cap, open and shut, and its wire, one metre long, hanging down.
function fingers(shut){
  const b=builder(),k=0xe2a02c,steel=0x7d878c;b.age(.15,()=>{
    b.turn(steel,[[.34,.05],[.32,.1],[.18,.12],[.16,.2],[0,.22],[-.04,.001]],10)
    for(let i=0;i<5;i++)b.at(0,0,0,0,i/5*Math.PI*2,0,()=>{const p=shut?[[.18,0],[.42,-.22],[.36,-.55],[.05,-.78]]:[[.18,0],[.62,-.02],[.88,-.3],[.8,-.66]];for(let j=1;j<4;j++)b.rod(j===3?steel:k,[p[j-1][0],p[j-1][1],0],[p[j][0],p[j][1],0],.055,j===3?.018:.055,5);b.rod(steel,[.06,.2,0],[p[1][0],p[1][1],0],.03,.03,4)})
  });return b
}
export function claw(paint){
  const g=new T.Group(),open=fingers(false).mesh(paint),shut=fingers(true).mesh(paint),b=builder();g.name='Haarats'
  b.age(0,()=>b.turn(0x2c3236,[[0,.028],[-1,.028]],5));const wire=b.mesh(paint);wire.name='Tross';shut.visible=false
  g.add(open,shut);return {g,open,shut,wire}
}
