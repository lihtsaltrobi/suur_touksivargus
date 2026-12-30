// B1763: where the names of the streets stand, as in Estonia: on the walls of the houses a blue sign with a white border,
// the street's name over or beside the number, or the number alone (the same always for one house), some 2.7 m up near the
// corner by the street or beside the entrance, and on a post by a junction where no house wall says the names. Pure:
// house-signs.js finds what is on the walls and puts the signs up, addresses.js draws them and the posts, the tests check.
import {hash} from './facade-kits-rules.js'

// ---- The signs' shapes and words, in metres.
// name, number: the letters' size (em); h: the sign's height. line and name: all on one row.
export const LOOK={pad:.09,stack:{h:.58,name:.195,number:.3},line:{h:.38,em:.24},name:{h:.38,em:.24},number:{h:.44,em:.3,least:.44},post:{h:.46,em:.32,pad:.13},most:2.6}
// The letters' widths in em (Arial Bold), so a sign is as wide as its words before anything is drawn.
const EM={' ':.28,'-':.33,'/':.28,'.':.28,',':.28,"'":.24,'’':.28,i:.28,j:.28,l:.28,f:.33,t:.33,r:.39,s:.56,z:.5,ž:.5,c:.56,k:.56,v:.56,x:.56,y:.56,a:.56,e:.56,ä:.56,š:.56,m:.89,w:.78,
  I:.28,J:.56,L:.61,F:.61,T:.61,Z:.61,Ž:.61,M:.83,W:.94,O:.78,Q:.78,G:.78,Õ:.78,Ö:.78,E:.67,P:.67,S:.67,Š:.67,V:.67,X:.67,Y:.67}
export const textWidth=text=>[...String(text)].reduce((w,c)=>w+(EM[c]??(/\d/.test(c)?.56:/\p{Lu}/u.test(c)?.72:.61)),0)
// A sign's size and its rows of text {t, em, y (of the letters' middle, over the sign's middle)}.
export function sizeOf(kind,street,number=''){
  const L=LOOK,wide=(rows,h,pad=L.pad,least=0)=>{
    const want=Math.max(...rows.map(r=>textWidth(r.t)*r.em))+pad*2,w=Math.max(least,Math.min(kind==='post'?4:L.most,want))
    return {kind,w:+w.toFixed(2),h,rows}
  }
  if(kind==='stack')return wide([{t:street,em:L.stack.name,y:.135},{t:number,em:L.stack.number,y:-.105}],L.stack.h)
  if(kind==='line')return wide([{t:street+' '+number,em:L.line.em,y:0}],L.line.h)
  if(kind==='number')return wide([{t:number,em:L.number.em,y:0}],L.number.h,L.pad,L.number.least)
  return wide([{t:street,em:L[kind].em,y:0}],L[kind].h,L[kind].pad)
}
// The kinds of sign a house takes, best first: by the house, and with the street's name on a corner house.
export function kindsFor(x,z,corner=false){
  const r=hash(x,z,176)
  if(corner)return r<.5?['stack','line','number']:['line','stack','number']
  return r<.45?['number']:r<.75?['stack','line','number']:['line','stack','number']
}

// ---- The walls. The outer walls of a plan that a sign may go on, best first: turned to their own street and near it.
// ways: the streets ({line, name, width}); open(x, z): free ground there (no other house against the wall).
// Returns [{a, b, len, tx, tz, nx, nz, d (to the street), cost}].
function nearestOn(line,x,z){
  let best=Infinity,s=0,t=0
  for(let i=1;i<line.length;i++){
    const p=line[i-1],a=p[0],b=p[1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    const u=a+dx*f,v=b+dz*f,d=(x-u)*(x-u)+(z-v)*(z-v)
    if(d<best){best=d;s=u;t=v}
  }
  return {d:Math.sqrt(best),at:best<Infinity?[s,t]:null}
}
export function edgesOf(line){
  const ring=String(line[0])===String(line.at(-1))?line:[...line,line[0]]
  const winding=Math.sign(ring.reduce((s,[x,z],i)=>i?s+ring[i-1][0]*z-ring[i-1][1]*x:s,0))||1,out=[]
  for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<1)continue
    const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len
    out.push({i:i-1,a,b,len,tx,tz,nx:winding*tz,nz:-winding*tx})
  }
  return out
}
export const WALL={reach:90,turned:.35,corner:20}
export function frontsOf(line,street,ways,open=()=>true){
  const edges=edgesOf(line),mine=ways.filter(w=>w.name===street),rank=list=>{
    const out=[]
    for(const e of edges){
      const x=(e.a[0]+e.b[0])/2,z=(e.a[1]+e.b[1])/2
      let d=Infinity,at=null
      for(const w of list){const q=nearestOn(w.line,x,z);if(q.d<d){d=q.d;at=q.at}}
      if(!at||d>WALL.reach)continue
      const dot=((at[0]-x)*e.nx+(at[1]-z)*e.nz)/(d||1)
      if(dot<WALL.turned)continue
      if(![.25,.5,.75].some(f=>open(e.a[0]+(e.b[0]-e.a[0])*f+e.nx*1.6,e.a[1]+(e.b[1]-e.a[1])*f+e.nz*1.6)))continue
      out.push({...e,d,cost:d-Math.min(e.len,12)*.35+(1-dot)*8})
    }
    return out.sort((p,q)=>p.cost-q.cost)
  }
  // A house whose street is not on the map here takes the nearest street of any name.
  const own=mine.length?rank(mine):[]
  return own.length?own:rank(ways.filter(w=>w.width>=3))
}
// The end of a wall by a junction (0 its start, 1 its end): another named street within WALL.corner m of that end and
// nearer to it than to the other; or null. {end, street}
export function cornerOf(e,street,ways){
  let best=WALL.corner,out=null
  for(const w of ways){
    if(!w.name||w.name===street||w.width<3)continue
    const p=nearestOn(w.line,...e.a).d-w.width/2,q=nearestOn(w.line,...e.b).d-w.width/2,d=Math.min(p,q)
    if(d<best&&Math.abs(p-q)>Math.min(1.5,e.len*.3)){best=d;out={end:p<q?0:1,street:w.name}}
  }
  return out
}

// The wall and its end by a junction where a house's sign is wished for, before the walls are drawn: a shop's own boards
// leave that end free (shop-signs.js). Returns {x, z (the wall's middle), end} or null.
export function cornerWall(line,street,ways,open){
  const e=frontsOf(line,street,ways,open)[0],c=e&&cornerOf(e,street,ways)
  return c?{x:(e.a[0]+e.b[0])/2,z:(e.a[1]+e.b[1])/2,end:c.end}:null
}

// ---- The spot on the wall. rects: what is on it already, [u0, u1, y0, y1] (metres along the wall, over the house's
// foot). ground: the street's ground there over the foot; top: the wall's top. want: the place along it wished for.
// Returns {u, y (the sign's middle)} or null.
// out: how far off the wall the sign's face is.
export const SPOT={out:.045,edge:.18,gap:.07,ideal:2.7,low:2,high:4.4,step:.1,stray:5}
export function spotOn(rects,len,{w,h},{want,ground=0,top=9,stray=SPOT.stray}){
  const S=SPOT,ideal=ground+S.ideal,a=S.edge,b=len-S.edge
  let U=0,Y=0,cost=Infinity
  if(b-a<w)return null
  // B1837: what lies along the wall at all, and in order, once for all the heights tried (up to 49).
  const along=rects.filter(r=>r[1]>a&&r[0]<b).sort((p,q)=>p[0]-q[0])
  for(let k=0;k<=24;k++)for(let s=k?-1:1;s<2;s+=2){
    const y=ideal+s*k*S.step,off=Math.abs(y-ideal)
    if(off*2>=cost||y-h/2<ground+S.low||y+h/2>Math.min(top-.1,ground+S.high))continue
    // The free runs between them at that height (shop-sign-rules.js freeRuns, B1982: without the lists); of two as good the
    // longer one.
    const y0=y-h/2-S.gap,y1=y+h/2+S.gap
    let p=a,long=0
    for(let i=0;i<=along.length;i++){
      const r=i<along.length?along[i]:null
      if(r&&!(r[2]<y1&&r[3]>y0))continue
      const q=r?r[0]:b
      if(q-p>.01){
        const p0=p+(p>a?S.gap:0)+w/2,q0=q-(q<b?S.gap:0)-w/2
        if(p0<=q0){
          const u=Math.max(p0,Math.min(q0,want)),d=Math.abs(u-want),c=d+off*2
          if(d<=stray&&(c<cost||c===cost&&long&&q-p>long)){cost=c;U=u;Y=y;long=q-p}
        }
      }
      if(r)p=Math.max(p,r[1])
    }
  }
  return cost<Infinity?{u:+U.toFixed(3),y:+Y.toFixed(3),cost}:null
}
// Where along a wall the sign is wished for: at the corner by the junction, else beside the entrance or near an end.
export function wishes(len,w,{corner=null,doors=[],x=0,z=0}={}){
  const near=end=>end?len-.35-w/2:.35+w/2
  if(corner!=null)return [near(corner)]
  const side=hash(x,z,177)<.5?0:1,out=[near(side),near(1-side)]
  if(doors.length&&hash(x,z,178)<.6)out.unshift(doors[0]+(side?1:-1)*(1+w/2),doors[0]-(side?1:-1)*(1+w/2))
  return out
}

// ---- The posts at the junctions. seen: how near a junction a wall says its names; edge: how far from the tile's middle a
// post may stand (a neighbour tile's house over the seam is not known to it).
export const POST={verge:4.6,far:28,seen:15,edge:136,most:40,crossing:2.4,gap:.06,top:3.15,apart:18}
// Whether a street may have its name on a post: a named street for cars at a town's speed, no slip road, motorway or road
// between towns ("Tallinn–Narva"), no path.
export const namable=w=>!!w.name&&w.width>=3&&!w.link&&!w.bridge&&!w.passage&&!(w.limits||[]).some(l=>l[2]>=80)&&!/[–—]| - |^\d|^[A-ZÕÄÖÜ]?\d+$/.test(w.name)
// The junctions of named streets: nodes of traffic.js network() with two names or more, those of one crossing together
// (two carriageways, a staggered side street). Returns [{x, z, r, names, nodes: [{x, z, arms: [{dx, dz, width, name}]}]}].
export function junctionsOf(nodes){
  const list=[]
  for(const [k,edges] of nodes){
    if(typeof k!=='string'||edges.length<3)continue
    let wide=0;for(let i=0;i<edges.length;i++)if(edges[i].width>=3)wide++
    if(wide<3)continue
    const roads=edges.filter(e=>e.width>=3)
    if(roads.some(e=>e.way.link||(e.way.limits||[]).some(l=>l[2]>=80)))continue
    const names=new Set(roads.filter(e=>namable(e.way)).map(e=>e.way.name))
    if(names.size<2)continue
    const [x,z]=edges[0].ka===k?edges[0].a:edges[0].b
    list.push({x,z,names,arms:roads.map(e=>{const far=e.ka===k?e.b:e.a,l=Math.hypot(far[0]-x,far[1]-z)||1;return {dx:(far[0]-x)/l,dz:(far[1]-z)/l,width:e.width,name:namable(e.way)?e.way.name:''}})})
  }
  list.sort((a,b)=>a.x-b.x||a.z-b.z)
  const out=[],taken=new Set()
  for(const q of list){
    if(taken.has(q))continue
    const group=[q];taken.add(q)
    for(const g of group)for(const o of list)if(!taken.has(o)&&Math.hypot(o.x-g.x,o.z-g.z)<POST.far&&Math.hypot(o.x-q.x,o.z-q.z)<POST.far*2&&[...o.names].every(n=>group.some(p=>p.names.has(n)))){taken.add(o);group.push(o)}
    const x=group.reduce((s,p)=>s+p.x,0)/group.length,z=group.reduce((s,p)=>s+p.z,0)/group.length
    out.push({x,z,r:Math.max(...group.map(p=>Math.hypot(p.x-x,p.z-z))),names:[...new Set(group.flatMap(p=>[...p.names]))],nodes:group})
  }
  return out
}
// The names a junction shows on the walls round it: signs [{x, z, street}] near it.
export const unnamed=(j,signs)=>j.names.filter(n=>!signs.some(s=>s.street===n&&Math.hypot(s.x-j.x,s.z-j.z)<POST.seen+j.r))
// Places to try for a junction's post, best first: in the corners between two streets, a little back from both.
export function cornersOf(j){
  const out=[]
  for(const n of j.nodes){
    const arms=[...n.arms].sort((p,q)=>Math.atan2(p.dz,p.dx)-Math.atan2(q.dz,q.dx))
    arms.forEach((p,i)=>{
      const q=arms[(i+1)%arms.length],sin=p.dx*q.dz-p.dz*q.dx
      if(sin<.35)return
      for(const [k,o] of [1.4,2,2.7,3.5,4.4].entries())for(const [m,[s,t]] of [[0,0],[2.5,0],[0,2.5],[2.5,2.5],[5,0],[0,5],[8,0],[0,8]].entries()){
        const u=(q.width/2+o)/sin+s,v=(p.width/2+o)/sin+t // along p clear of q's half, and the other way round
        out.push({x:n.x+p.dx*u+q.dx*v,z:n.z+p.dz*u+q.dz*v,arms:[p,q],cost:k+m*.8+(p.name&&q.name&&p.name!==q.name?0:3)})
      }
    })
    // A junction of three: across from the side street, behind the pavement of the street that goes on.
    for(const p of arms){
      const back=arms.find(q=>q!==p&&q.dx*p.dx+q.dz*p.dz<-.9)
      if(!back)continue
      for(const s of [1,-1]){
        const nx=-p.dz*s,nz=p.dx*s
        if(arms.some(q=>q.dx*nx+q.dz*nz>.35))continue
        for(const [k,o] of [1.4,2,2.7,3.5,4.4].entries())for(const [m,l] of [0,3,6].entries())
          out.push({x:n.x+nx*(p.width/2+o)+p.dx*l,z:n.z+nz*(p.width/2+o)+p.dz*l,arms:[p,back],cost:4+k+m*.8})
      }
    }
  }
  return out.sort((p,q)=>p.cost-q.cost)
}
// Whether a post at x, z would stand before a crossing (crossings-rules.js walkOf: {x, z, dx, dz (the street's way),
// hw}): on the way onto it or beside it.
export function byCrossing(walks,x,z,room=POST.crossing){
  if(walks)for(let i=0;i<walks.length;i++){const w=walks[i],u=x-w.x,v=z-w.z;if(Math.abs(u*w.dx+v*w.dz)<room&&Math.abs(-u*w.dz+v*w.dx)<w.hw+4)return true}
  return false
}
// The boards of a junction's post, one a street, over each other: each along its own street, out from the post away
// from the junction. Returns [{text, w, h, x, z (its middle), y (over the ground), nx, nz}].
export function boardsAt(j,spot){
  const out=[]
  for(const name of j.names){
    const arm=j.nodes.flatMap(n=>n.arms.map(a=>({...a,on:(spot.x-n.x)*a.dx+(spot.z-n.z)*a.dz}))).filter(a=>a.name===name).sort((p,q)=>q.on-p.on)[0]
    if(!arm||out.length>=3)continue
    const {w,h,rows}=sizeOf('post',name),k=w/2-.1,back=arm.on<0?-1:1
    out.push({text:name,w,h,rows,x:spot.x+arm.dx*k*back,z:spot.z+arm.dz*k*back,y:0,nx:-arm.dz,nz:arm.dx})
  }
  out.forEach((b,i)=>{b.y=POST.top-b.h/2-i*(b.h+POST.gap)})
  return out
}

// ---- The signs' one picture a tile: every different sign once, laid in rows, at PICTURE.px pixels a metre.
export const PICTURE={w:1024,px:160,gap:4}
export const keyOf=s=>s.kind+'|'+s.rows.map(r=>r.t).join('|')
export function pack(signs){
  const at=new Map(),P=PICTURE
  for(const s of signs)if(!at.has(keyOf(s)))at.set(keyOf(s),{s,w:Math.min(P.w,Math.round(s.w*P.px)),h:Math.round(s.h*P.px)})
  let x=0,y=0,row=0
  for(const c of [...at.values()].sort((a,b)=>b.h-a.h||b.w-a.w)){
    if(x+c.w>P.w){x=0;y+=row+P.gap;row=0}
    c.x=x;c.y=y;x+=c.w+P.gap;row=Math.max(row,c.h)
  }
  return {at,w:P.w,h:Math.max(4,y+row)}
}
