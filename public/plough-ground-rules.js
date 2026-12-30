// B2106: the ground a clearing firm works on (plough-rules.js): nine places in Mustamäe, how what lies on them is kept, and what a blade
// does to it. Pure: the page moves the snow at once, the server (server/plough.mjs) does the same on its own copy, the staff's machines
// and the tests drive by the same functions.
//
// A place is a rectangle of cells of C metres with a margin of EDGE cells round it, where the banks may stand. A cell holds units of
// UNIT metres; nothing is ever lost, it only goes elsewhere. A pose is [u, v, h] in whole numbers, so that every browser and the server
// come to the same: u centimetres along the place from its start, v across it from its middle, h the heading in 1/256 of a turn, 0 along
// +u and growing towards +v. The blade is askew and throws everything to its right.
import {headingOf} from './facing.js'

export const C=.5,UNIT=.02,EDGE=4,FRESH=[0,3,5,7],FULL=60,enough=.9
export const blade={ahead:2.4,slant:.35,step:.25,left:1} // left: a cell with so little on it counts as clear
export const reach={see:230,near:32,hand:26}
export const sizes={hoov:{len:20,wide:12},parkla:{len:26,wide:18},tanav:{len:54,wide:4.5}}
// What must not be hit (they stand on the ground: w along u, d across), and where no bank may be left.
// The things stand in the margin: what is thrown at one stays before it, just where it must not be.
const layouts={
  hoov:{things:[{kind:'auto',u:5,v:7.05,w:4.4,d:1.9},{kind:'auto',u:14.5,v:-7.05,w:4.4,d:1.9}],zones:[{u0:3,u1:7,v0:4.5,v1:6,why:'auto',text:'auto pääseb välja'},{u0:12.5,u1:16.5,v0:-6,v1:-4.5,why:'auto',text:'auto pääseb välja'}]},
  parkla:{things:[{kind:'hydrant',u:20,v:-9.8,w:.6,d:.6},{kind:'karud',u:6,v:10.05,w:4,d:1.9}],zones:[{u0:18.5,u1:21.5,v0:-9,v1:-7.5,why:'hydrant',text:'tuletõrje pääseb hüdrandini'},{u0:4,u1:8,v0:7.5,v1:9,why:'karud',text:'kärud saab kätte'}]},
  tanav:{things:[],zones:[{u0:14,u1:18,edge:1,why:'garaaz',text:'garaaži värav on vaba'},{u0:36,u1:40,edge:1,why:'garaaz',text:'garaaži värav on vaba'}]}
}
const place=q=>{
  const {things,zones}=layouts[q.kind],s={...sizes[q.kind],...q,things}
  s.nu=Math.round(s.len/C)+2*EDGE;s.nv=Math.round(s.wide/C)+2*EDGE
  s.zones=zones.map(z=>z.edge?{...z,v0:s.wide/2,v1:s.wide/2+EDGE*C}:z)
  return s
}
export const places=[
  place({id:'sooru',kind:'hoov',x:-2461.95,z:3581.83,a:1.55}),
  place({id:'akadeemia',kind:'hoov',x:-2048.55,z:3981.33,a:2.433}),
  place({id:'vilde',kind:'hoov',x:-1778.69,z:3846.42,a:-2.573}),
  place({id:'kaubahoov',kind:'parkla',x:-2292.4,z:3781.6,a:.262}),
  place({id:'ehitus',kind:'parkla',x:-2071.7,z:3338.1,a:.524}),
  place({id:'spordi',kind:'parkla',x:-1291.6,z:3886.1,a:2.356}),
  place({id:'majade',kind:'tanav',x:-2289.5,z:3678.65,a:1.56}),
  place({id:'kiili',kind:'tanav',x:-2080.8,z:3267.65,a:-1.109,wide:6}),
  place({id:'kooli',kind:'tanav',x:-2029.3,z:3824.1,a:-2.288})
]
export const byId=Object.fromEntries(places.map(s=>[s.id,s])),isPlace=k=>typeof k==='string'&&Object.hasOwn(byId,k)
export const cells=s=>s.nu*s.nv

// ---- Between the world and a place, in metres.
export function local(s,x,z){const dx=x-s.x,dz=z-s.z,c=Math.cos(s.a),n=Math.sin(s.a);return [dx*c+dz*n+s.len/2,dz*c-dx*n]}
export function world(s,u,v){const c=Math.cos(s.a),n=Math.sin(s.a),l=u-s.len/2;return [s.x+l*c-v*n,s.z+l*n+v*c]}
export const far=(s,x,z)=>{const [u,v]=local(s,x,z);return Math.hypot(Math.max(0,-u,u-s.len),Math.max(0,Math.abs(v)-s.wide/2))}
export const onGround=(x,z,more=0)=>places.some(s=>Math.abs(x-s.x)<50&&Math.abs(z-s.z)<50&&far(s,x,z)<=EDGE*C+more)
const TURN=256,cos=Array.from({length:TURN},(_,k)=>Math.round(Math.cos(k*2*Math.PI/TURN)*4096)/4096),sin=Array.from({length:TURN},(_,k)=>Math.round(Math.sin(k*2*Math.PI/TURN)*4096)/4096)
// A vehicle at (x,z) whose nose points along (dx,dz), as a pose; and a pose back as a place and a heading of facing.js.
export function poseOf(s,x,z,dx,dz){const [u,v]=local(s,x,z),h=Math.atan2(dz,dx)-s.a;return [Math.round(u*100),Math.round(v*100),((Math.round(h/(2*Math.PI)*TURN)%TURN)+TURN)%TURN]}
export function placed(s,[u,v,h]){const [x,z]=world(s,u/100,v/100),a=h/TURN*2*Math.PI+s.a;return {x,z,a:headingOf(Math.cos(a),Math.sin(a)),dx:Math.cos(a),dz:Math.sin(a)}}
export const validPose=(s,q)=>Array.isArray(q)&&q.length===3&&q.every(Number.isInteger)&&Math.abs(q[0]-s.len*50)<=s.len*50+1500&&Math.abs(q[1])<=s.wide*50+1500&&q[2]>=0&&q[2]<TURN

// ---- What lies on a place: {cells, hit: a bit for each thing the blade has struck; neat: the staff throw past a thing}.
const cellAt=(s,u,v)=>{const i=Math.floor(u/C)+EDGE,j=Math.floor((v+s.wide/2)/C)+EDGE;return i<0||j<0||i>=s.nu||j>=s.nv?-1:i*s.nv+j}
export const middleOf=(s,k)=>[(Math.floor(k/s.nv)-EDGE+.5)*C,(k%s.nv-EDGE+.5)*C-s.wide/2]
const within=(q,u,v,more=0)=>Math.abs(u-q.u)<=q.w/2+more&&Math.abs(v-q.v)<=q.d/2+more
const shapes=new Map()
// 0: the margin, 1: to be cleared, 2: under a thing.
export function shapeOf(s){
  let q=shapes.get(s.id);if(q)return q
  q=new Uint8Array(cells(s))
  for(let k=0;k<q.length;k++){const i=Math.floor(k/s.nv),j=k%s.nv,[u,v]=middleOf(s,k);if(s.things.some(t=>within(t,u,v)))q[k]=2;else if(i>=EDGE&&i<s.nu-EDGE&&j>=EDGE&&j<s.nv-EDGE)q[k]=1}
  shapes.set(s.id,q);return q
}
export function covered(s,amount){const kind=shapeOf(s),n=FRESH[amount]||0,g={cells:new Uint8Array(cells(s)),hit:0};for(let k=0;k<kind.length;k++)if(kind[k]!==2)g.cells[k]=kind[k]?n:Math.max(0,n-1);return g}
export const amountOf=g=>g.cells.reduce((a,b)=>a+b,g.load||0)

// What the blade carries off goes past its right end; a full cell lets it slide on outwards, at the border of it all it piles up. A thing
// stops it: there it stays before the thing. The staff know better and carry it along until they are past (neat: gives back what is left).
function heap(s,g,u,v,ru,rv,n){
  const kind=shapeOf(s);let last=-1
  for(let k=0;n&&k<40;k++){
    const c=cellAt(s,u+ru*k*blade.step,v+rv*k*blade.step);if(c<0)break
    if(c===last)continue
    if(kind[c]===2){if(g.neat)return n;break}
    last=c;const m=Math.min(Math.max(0,FULL-g.cells[c]),n);g.cells[c]+=m;n-=m
  }
  if(!n)return 0
  // Nowhere to go on that side: back towards the blade.
  for(let k=0;last<0&&k<24;k++){const c=cellAt(s,u-ru*k*blade.step,v-rv*k*blade.step);if(c>=0&&kind[c]!==2)last=c}
  for(let c=Math.max(0,last),i=0;n&&i<g.cells.length;i++,c=(c+1)%g.cells.length)if(kind[c]!==2){const m=Math.min(255-g.cells[c],n);g.cells[c]+=m;n-=m}
  return 0
}
// The blade goes down along the way from one pose to the next. wide: half its width in metres. Gives how many units it moved.
export function sweep(s,g,from,to,wide){
  const kind=shapeOf(s),h=to[2],c=cos[h],n=sin[h],du=(to[0]-from[0])/100,dv=(to[1]-from[1])/100,len=Math.sqrt(du*du+dv*dv),steps=Math.max(1,Math.min(80,Math.ceil(len/blade.step)))
  if(du*c+dv*n<=0||len>12)return 0 // backwards it only drags
  const half=Math.round(wide/blade.step);let moved=0,load=g.load||0
  for(let i=1;i<=steps;i++){
    const U=from[0]/100+du*i/steps,V=from[1]/100+dv*i/steps
    for(let k=-half;k<=half;k++){
      const l=k*blade.step,f=blade.ahead-l*blade.slant,u=U+c*f-n*l,v=V+n*f+c*l,q=cellAt(s,u,v)
      for(let t=0;t<s.things.length;t++)if(!(g.hit>>t&1)&&within(s.things[t],u,v,.05))g.hit|=1<<t
      if(q<0||kind[q]===2)continue
      load+=g.cells[q];g.cells[q]=0
    }
    if(load){const l=(half+1.4)*blade.step,f=blade.ahead-l*blade.slant;moved+=load;load=heap(s,g,U+c*f-n*l,V+n*f+c*l,-n,c,load)}
  }
  g.load=load
  return moved
}
// How it looks to the customer: the share that is clear, the zones with a bank in them, how many things were struck.
export function result(s,g){
  const kind=shapeOf(s);let all=0,clear=0
  for(let k=0;k<kind.length;k++)if(kind[k]===1){all++;if(g.cells[k]<=blade.left)clear++}
  const blocked=s.zones.filter(z=>zoneFull(s,g,z)).map(z=>s.zones.indexOf(z))
  let hits=0;for(let b=g.hit;b;b>>=1)hits+=b&1
  return {share:clear/all,blocked,hits,ready:clear/all>=enough}
}
export function zoneFull(s,g,z){
  let n=0,high=0
  for(let u=z.u0+C/2;u<z.u1;u+=C)for(let v=z.v0+C/2;v<z.v1;v+=C){const q=cellAt(s,u,v);if(q<0)continue;n++;if(g.cells[q]>FRESH[3])high++}
  return high>n*.12
}

// ---- How one of the staff goes over it: from the middle outwards, so that each pass throws away from what is clear. Along the way in
// metres: {u, v, h, down}. The turns at the ends are half circles with the blade up. in a street all goes away from the garages.
const lapsOf=new Map(),pass=2.1
export function laps(s){
  let q=lapsOf.get(s.id);if(q)return q
  const legs=[],W=s.wide/2,from=-blade.ahead-1.2,to=s.len-blade.ahead+1.2,one=s.kind==='tanav'
  if(one)for(let v=W-1.05;v>-W+.3;v-=pass)legs.push([v,-1]) // heading back along u the right is towards -v, where no gates are
  else for(let j=0;j<Math.ceil((W-.35)/pass);j++){const v=Math.min(W-1.4,(j+.5)*pass);legs.push([v,1]);legs.push([-v,-1])}
  const way=[],put=(u,v,down)=>{const l=way.at(-1),d=l?Math.hypot(u-l.u,v-l.v):0;if(l&&d<.01)return;way.push({u,v,down,d:(l?.d||0)+d})}
  legs.forEach(([v,dir],i)=>{
    const a=dir>0?from:s.len-from,b=dir>0?to:s.len-to
    if(i){const l=way.at(-1),same=legs[i-1][1]===dir
      if(same){put(l.u,l.v+3*Math.sign(-W),false);put(a,l.v+3*Math.sign(-W),false)}
      else{const r=(v-l.v)/2,m=(v+l.v)/2,o=legs[i-1][1];for(let k=1;k<6;k++){const t=k*Math.PI/6;put(l.u+(a-l.u)*k/6+o*Math.sin(t)*Math.min(3,Math.abs(r)+1),m-r*Math.cos(t),false)}}}
    put(a,v,false);put(b,v,true)
  })
  q={way,len:way.at(-1).d};lapsOf.set(s.id,q);return q
}
export function along(s,share){
  const {way,len}=laps(s),d=Math.max(0,Math.min(1,share))*len;let i=1;while(i<way.length-1&&way[i].d<d)i++
  const p=way[i-1],q=way[i],t=(d-p.d)/(q.d-p.d||1),h=Math.atan2(q.v-p.v,q.u-p.u)
  return {pose:[Math.round((p.u+(q.u-p.u)*t)*100),Math.round((p.v+(q.v-p.v)*t)*100),((Math.round(h/(2*Math.PI)*TURN)%TURN)+TURN)%TURN],down:q.down,i,t}
}
// The ground with that share of the round done; on: the same ground from an earlier share, to go on from.
export function partly(s,amount,share,wide=1.35,on=null){
  const g=on||{...covered(s,amount),at:0,neat:true},{len}=laps(s),step=.5/len
  for(let a=g.at;a<share-1e-9;){const b=Math.min(share,a+step),p=along(s,a),q=along(s,b);if(q.down&&p.i===q.i)sweep(s,g,p.pose,q.pose,wide);else if(q.down)sweep(s,g,[Math.round(laps(s).way[q.i-1].u*100),Math.round(laps(s).way[q.i-1].v*100),q.pose[2]],q.pose,wide);a=b}
  g.at=share;return g
}

// ---- Over the wire: runs of the same number, two bytes each.
export function pack(a){let t='';for(let i=0;i<a.length;){let n=1;while(n<255&&a[i+n]===a[i])n++;t+=String.fromCharCode(n,a[i]);i+=n}return btoa(t)}
export function unpack(text,n){
  const out=new Uint8Array(n);let t='',i=0;try{t=atob(text)}catch{return null}
  for(let k=0;k+1<t.length;k+=2)for(let m=t.charCodeAt(k);m>0;m--){if(i>=n)return null;out[i++]=t.charCodeAt(k+1)}
  return i===n?out:null
}
export function sumOf(g){let h=g.hit;for(let i=0;i<g.cells.length;i++)h=(Math.imul(h,31)+g.cells[i])|0;return h}
