// B1488: the kaarealune after Karl's Street View pictures (2011): white-grey silicate brick walls half buried in a grassy
// mound, a grey plank door in the end towards the road with a board leaning beside it, a wide brown roof of board rows
// in a hipped mansard that comes down low over the mound on both long sides, deciduous trees round it and two concrete
// power poles (one with a strut) towards the road. The east side is open under the roof: two posts hold the beam, and
// benches stand under the low eaves on both sides. Built by the tile that holds it, boxes batched; the mound is a
// walkable surface (roofAt), so the player climbs it instead of wading through. Geiro is in kaarealune.js.
import {T,group,box,batch} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {grove} from './grove.js'
import {post} from './props-rules.js'
import {paint,sheet} from './rita-art.js'
import {outline,frame,world,local,W,L,wall,roof,roofAt,door,board,pier,posts,benches,seatH,mound,moundAt,poles,trees,clear,owns} from './kaarealune-rules.js'

let cache=null
// The floor's height once the tile has built it, for Geiro on the bench.
export const built={y:null}
function looks(){
  if(cache)return cache
  const mat=(o,map)=>new T.MeshStandardMaterial({roughness:.95,side:T.DoubleSide,...o,...map?{map}:{}})
  // Node tests have no canvas: plain colours there.
  const can=typeof document!=='undefined'
  // Silicate brick: 25 cm x 7 cm courses, half-brick bond, pale grey mortar, a few darker bricks.
  const brick=can&&paint(128,128,(c,w,h)=>{
    c.fillStyle='#b9b8b1';c.fillRect(0,0,w,h)
    for(let j=0;j<14;j++)for(let i=-1;i<5;i++){
      const x=i*32+(j%2)*16,k=(i*7+j*3)%9
      c.fillStyle=k===0?'#c9c7bd':k===4?'#dedcd3':'#d5d3ca';c.fillRect(x+1,j*9+1,30,7)
    }
  })
  // Brown roof boards in rows down the slope, each row's lower edge in shadow, a little rust.
  const boards=can&&paint(64,64,(c,w,h)=>{
    for(let j=0;j<4;j++){c.fillStyle=['#8a5a3c','#93603f','#865639','#8f5d3d'][j];c.fillRect(0,j*16,w,16)
      c.fillStyle='#5c3a26';c.fillRect(0,j*16+14,w,2);c.fillStyle='#a87452';c.fillRect(0,j*16,w,1)
      for(let i=0;i<4;i++){c.fillStyle='rgba(70,40,25,.35)';c.fillRect((i*19+j*11)%w,j*16+2,1,12)}}
  })
  const grass=can&&paint(64,64,(c,w,h)=>{
    c.fillStyle='#6f9a45';c.fillRect(0,0,w,h)
    for(let i=0;i<220;i++){c.fillStyle=['#628c3c','#7da552','#679341','#86ab5a'][i%4];c.fillRect((i*37)%w,(i*53+i*i)%h,2,3)}
  })
  cache={brick:mat(can?{}:{color:0xd2d0c7},brick),roof:mat(can?{}:{color:0x8c5b3d},boards),
    grass:mat({side:T.FrontSide,color:can?0xffffff:0x86ad58,roughness:1,polygonOffset:true,polygonOffsetFactor:-1},grass)}
  return cache
}

floors.push(t=>{
  if(!owns(t))return
  t.keep.push(clear)
  const m=looks(),yb=Math.max(...outline.map(([x,z])=>t.height(x,z)))+.02
  const g=group(t.g,frame.x,yb,frame.z,frame.a);g.name='Kaarealune';built.y=yb
  const ground=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-yb}
  const put=(u,v,w,d,top,a=0)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,yb+top,frame.a+a))}
  // ---- The mound: a grid over the berms, sunk under the ground where there is none.
  {
    const s=sheet(),step=.5,u0=-mound.R-.5,u1=W+mound.R+.5,v0=-mound.R-.5,v1=L+mound.R+.5
    const h=(u,v)=>{const k=moundAt(u,v);return [u,ground(u,v)+(k>.005?k+.03:-.25),v]}
    for(let u=u0;u<u1-1e-6;u+=step)for(let v=v0;v<v1-1e-6;v+=step){
      if(Math.max(moundAt(u,v),moundAt(u+step,v),moundAt(u,v+step),moundAt(u+step,v+step))<.005)continue
      s.quad(h(u,v),h(u,v+step),h(u+step,v+step),h(u+step,v),[u,v],[u,v+step],[u+step,v+step],[u+step,v])
    }
    g.add(s.mesh(m.grass))
    let top=0;for(let u=u0;u<=u1;u+=1)for(let v=v0;v<=v1;v+=1)top=Math.max(top,ground(u,v)+moundAt(u,v))
    const c=world(W/2,L/2),hill=solid(c.x,c.z,u1-u0,v1-v0,yb+top+.1,frame.a)
    // Walkable: its top is the mound's surface, the ground itself where there is none. Keyed like a crate: no wall
    // to climb, paint or steer round.
    hill.key='mound';hill.roofAt=(x,z)=>{const q=local(x,z);return t.height(x,z)+moundAt(q.u,q.v)}
    t.solids.push(hill)
  }
  // ---- Concrete floor, level with the highest corner, a step up from the open side.
  box(g,0x9b998f,W/2,-.28,L/2,W,.66,L)
  put(W/2,L/2,W,L,.05)
  // ---- Brick walls; their tops follow the roof's underside, so no gap shows under the eaves.
  const b=sheet(),T_=wall.t
  const face=(u0,v0,u1,v1,n=6)=>{
    const len=Math.hypot(u1-u0,v1-v0)
    for(let i=0;i<n;i++){
      const a=i/n,c=(i+1)/n,ua=u0+(u1-u0)*a,va=v0+(v1-v0)*a,uc=u0+(u1-u0)*c,vc=v0+(v1-v0)*c
      const ya=roofAt(ua,va)-.03,yc=roofAt(uc,vc)-.03,y0=-.3
      b.quad([ua,y0,va],[uc,y0,vc],[uc,yc,vc],[ua,ya,va],[len*a,y0],[len*c,y0],[len*c,yc],[len*a,ya])
    }
  }
  // West long wall, north end (the door), south end, both piers of the open east side: outer and inner faces.
  face(0,L,0,0);face(T_,0,T_,L)
  face(0,0,W,0);face(W-T_,T_,T_,T_)
  face(W,L,0,L);face(T_,L-T_,W-T_,L-T_)
  for(const [a,c] of [[0,pier],[L-pier,L]]){face(W,a,W,c,2);face(W-T_,c,W-T_,a,2);for(const v of [a,c])if(v>0&&v<L)face(W-T_,v,W,v,1)}
  g.add(b.mesh(m.brick))
  put(T_/2,L/2,T_,L,wall.h);put(W/2,T_/2,W,T_,wall.h);put(W/2,L-T_/2,W,T_,wall.h)
  for(const [a,c] of [[0,pier],[L-pier,L]])put(W-T_/2,(a+c)/2,T_,c-a,wall.h)
  // The open side: a beam on two posts under the roof's edge.
  const wood=0x6b4a32
  box(g,wood,W-T_/2,2.7,L/2,.22,.22,L-2*pier)
  for(const v of posts){box(g,wood,W-T_/2,1.3,v,.16,2.6,.16);put(W-T_/2,v,.2,.2,2.6)}
  // Purlins under the roof inside, so it reads as a roof from below too.
  for(const u of [.9,W-.9])box(g,wood,u,roofAt(u,L/2)-.1,L/2,.12,.12,L-1)
  // ---- The roof: the lower ring from the eaves to the knee, then the hip up to the ridge.
  {
    const r=sheet(),{over:o,eave:e,knee:k,inset:i,ridge:h}=roof,rv0=W/2,rv1=L-W/2
    const E=[[-o,-o],[W+o,-o],[W+o,L+o],[-o,L+o]],K=[[i,i],[W-i,i],[W-i,L-i],[i,L-i]],R=[[W/2,rv0],[W/2,rv0],[W/2,rv1],[W/2,rv1]]
    const s1=Math.hypot(i+o,k-e),s2=Math.hypot(W/2-i,h-k)
    for(let n=0;n<4;n++){
      const a=E[n],c=E[(n+1)%4],ka=K[n],kc=K[(n+1)%4],ra=R[n],rc=R[(n+1)%4]
      const le=Math.hypot(c[0]-a[0],c[1]-a[1]),lk=Math.hypot(kc[0]-ka[0],kc[1]-ka[1]),lr=Math.hypot(rc[0]-ra[0],rc[1]-ra[1])
      r.quad([a[0],e,a[1]],[c[0],e,c[1]],[kc[0],k,kc[1]],[ka[0],k,ka[1]],[0,0],[le,0],[(le+lk)/2,s1],[(le-lk)/2,s1])
      if(lr>.01)r.quad([ka[0],k,ka[1]],[kc[0],k,kc[1]],[rc[0],h,rc[1]],[ra[0],h,ra[1]],[(le-lk)/2,s1],[(le+lk)/2,s1],[(le+lr)/2,s1+s2],[(le-lr)/2,s1+s2])
      else r.tri([ka[0],k,ka[1]],[kc[0],k,kc[1]],[ra[0],h,ra[1]],[(le-lk)/2,s1],[(le+lk)/2,s1],[le/2,s1+s2])
    }
    g.add(r.mesh(m.roof))
    // Dark fascia boards along the eaves and a capping on the ridge.
    const dark=0x4e3221
    for(const u of [-o,W+o])box(g,dark,u,e-.04,L/2,.05,.1,L+2*o)
    for(const v of [-o,L+o])box(g,dark,W/2,e-.04,v,W+2*o,.1,.05)
    box(g,dark,W/2,h+.03,L/2,.18,.08,rv1-rv0+.2)
  }
  // ---- The north end: the grey plank door in its frame, the board leaning on the wall beside it.
  {
    const y=ground(door.u,-.3)
    box(g,0x5d5a54,door.u,door.h/2+.05,-.03,door.w+.16,door.h+.1,.06)
    box(g,0xbdbab1,door.u,door.h/2,-.06,door.w,door.h,.05)
    for(let i=1;i<5;i++)box(g,0x9a978e,door.u-door.w/2+i*door.w/5,door.h/2,-.09,.02,door.h-.06,.01)
    box(g,0x5d5a54,door.u+door.w/2-.12,1.02,-.11,.05,.16,.05)
    const pl=box(g,0xc2895a,board.u,Math.max(0,y)+board.h/2-.02,-.2,board.w,board.h,.03);pl.rotation.x=.2
    box(g,0x9b998f,door.u,-.05,-.35,door.w+.4,.12,.6)
  }
  // Two little vents high in the west wall (picture 18), a scrawl of red paint on the south end (picture 19).
  for(const v of [L*.3,L*.7])box(g,0x2a2622,-.02,2.3,v,.04,.16,.24)
  for(const [u,y,w,a] of [[1.2,1.3,.7,.2],[1.6,1.05,.5,-.4],[2.9,1.5,.9,.1],[3.3,1.15,.4,.6]])box(g,0xb8475a,u,y,L+.02,w,.06,.02).rotation.z=a
  // ---- Benches under the low roof: thick planks on three pairs of legs.
  for(const s of benches){
    const len=s.v1-s.v0,c=(s.v0+s.v1)/2
    box(g,0x8a6440,s.u,seatH-.03,c,.4,.06,len)
    for(const k of [-.45,0,.45])for(const d of [-.14,.14])box(g,0x5c4630,s.u+d,(seatH-.06)/2,c+k*(len-.2),.06,seatH-.06,.06)
    put(s.u,c,.42,len,seatH)
  }
  // ---- Concrete power poles: the near one with its strut leaning on it, wires between them.
  const conc=0xbab8b0,tops=[]
  for(const P of poles){
    const y=ground(P.u,P.v)
    box(g,conc,P.u,y+P.h/2-.6,P.v,.24,P.h+1.2,.24);box(g,0x8d8b84,P.u,y+.6,P.v,.32,1.2,.32)
    const q=world(P.u,P.v);t.solids.push(solid(q.x,q.z,.32,.32,yb+y+P.h,frame.a))
    tops.push([P.u,y+P.h-.25,P.v])
    if(P.strut){
      const ys=ground(P.strut.u,P.strut.v),a=new T.Vector3(P.strut.u,ys-.3,P.strut.v),c=new T.Vector3(P.u,y+P.h*.78,P.v),dir=c.clone().sub(a)
      const st=box(g,conc,(a.x+c.x)/2,(a.y+c.y)/2,(a.z+c.z)/2,.2,dir.length(),.2);st.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
    }
  }
  for(let i=0;i<3;i++){
    const [a,c]=tops,dx=c[0]-a[0],dz=c[2]-a[2],l=Math.hypot(dx,dz),off=(i-1)*.35
    const wire=box(g,0x2b2b2b,(a[0]+c[0])/2+dz/l*off,(a[1]+c[1])/2-.25,(a[2]+c[2])/2-dx/l*off,.025,l,.025)
    wire.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,c[1]-a[1],dz).normalize())
  }
  batch(g)
  // ---- Broadleaf trees round it.
  grove(t.g,trees.map(([u,v])=>{const q=world(u,v);return [q.x,q.z,'broadleaf']}),(x,z)=>t.height(x,z),(x,z,top)=>t.props?.push(post(x,z,.3,top)))
})
