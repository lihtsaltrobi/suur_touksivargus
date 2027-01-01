// B2106: the ground a clearing firm works on (plough-rules.js): nine places in Mustamäe, how what lies on them is kept, and what a blade
// does to it. Pure: the page moves the snow at once, the server (server/plough.mjs) does the same on its own copy, the staff's machines
// and the tests drive by the same functions.
//
// A place is a rectangle of cells of C metres with a margin of EDGE cells round it, where the banks may stand. A cell holds units of
// UNIT metres; nothing is ever lost, it only goes elsewhere. A pose is [u, v, h] in whole numbers, so that every browser and the server
// come to the same: u centimetres along the place from its start, v across it from its middle, h the heading in 1/256 of a turn, 0 along
// +u and growing towards +v. The blade is askew and throws everything to its right.
//
// B2280: a street of the night round (night-plough-rules.js) is a place too, hundreds of metres long: its u runs along a bent line (bent()),
// nothing lies beside it at first, its banks are lower and wider, and it has more to hit than the bits of a number hold.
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
// A place along a line of points [x, z]. things: as above, and `slim`: too thin to keep snow off its cell; `soft`: snow stops there, but
// nothing is hit. The stretch beside a car at the kerb, where no blade gets, does not count.
const beside=.35,room=2.2
export function bent(q){
  const line=[];let o=0
  for(let i=1;i<q.line.length;i++){const [x,z]=q.line[i-1],dx=q.line[i][0]-x,dz=q.line[i][1]-z,l=Math.hypot(dx,dz);line.push({x,z,a:Math.atan2(dz,dx),o,l});o+=l}
  const s={zones:[],things:[],...q,line,full:34},m=line.find(k=>k.o+k.l>=q.len/2)||line.at(-1)
  s.nu=Math.round(s.len/C)+2*EDGE;s.nv=Math.round(s.wide/C)+2*EDGE;s.a=m.a;s.x=m.x+Math.cos(m.a)*(q.len/2-m.o);s.z=m.z+Math.sin(m.a)*(q.len/2-m.o);return s
}
export const byId=Object.fromEntries(places.map(s=>[s.id,s])),isPlace=k=>typeof k==='string'&&Object.hasOwn(byId,k)
export const cells=s=>s.nu*s.nv

// ---- Between the world and a place, in metres.
// The straight piece of a bent place at u: a point of its middle, its angle and the u there.
const pieceAt=(s,u)=>{const l=s.line;let i=l.length-1;while(i>0&&l[i].o>u)i--;return l[i]}
export const angleAt=(s,u)=>s.line?pieceAt(s,u).a:s.a
export function local(s,x,z){
  if(s.line){
    let best=Infinity,u=0,v=0
    for(let i=0;i<s.line.length;i++){
      const k=s.line[i],c=Math.cos(k.a),n=Math.sin(k.a),dx=x-k.x,dz=z-k.z,l=dx*c+dz*n,w=dz*c-dx*n,past=l<0?i?-l:0:l>k.l?i<s.line.length-1?l-k.l:0:0,d=past*past+w*w
      if(d<best){best=d;u=k.o+l;v=w}
    }
    return [u,v]
  }
  const dx=x-s.x,dz=z-s.z,c=Math.cos(s.a),n=Math.sin(s.a);return [dx*c+dz*n+s.len/2,dz*c-dx*n]
}
export function world(s,u,v){
  if(s.line){const k=pieceAt(s,u),c=Math.cos(k.a),n=Math.sin(k.a),l=u-k.o;return [k.x+l*c-v*n,k.z+l*n+v*c]}
  const c=Math.cos(s.a),n=Math.sin(s.a),l=u-s.len/2;return [s.x+l*c-v*n,s.z+l*n+v*c]
}
export const far=(s,x,z)=>{const [u,v]=local(s,x,z);return Math.hypot(Math.max(0,-u,u-s.len),Math.max(0,Math.abs(v)-s.wide/2))}
export const onGround=(x,z,more=0)=>places.some(s=>Math.abs(x-s.x)<50&&Math.abs(z-s.z)<50&&far(s,x,z)<=EDGE*C+more)
const TURN=256,cos=Array.from({length:TURN},(_,k)=>Math.round(Math.cos(k*2*Math.PI/TURN)*4096)/4096),sin=Array.from({length:TURN},(_,k)=>Math.round(Math.sin(k*2*Math.PI/TURN)*4096)/4096)
// A vehicle at (x,z) whose nose points along (dx,dz), as a pose; and a pose back as a place and a heading of facing.js.
export function poseOf(s,x,z,dx,dz){const [u,v]=local(s,x,z),h=Math.atan2(dz,dx)-angleAt(s,u);return [Math.round(u*100),Math.round(v*100),((Math.round(h/(2*Math.PI)*TURN)%TURN)+TURN)%TURN]}
export function placed(s,[u,v,h]){const [x,z]=world(s,u/100,v/100),a=h/TURN*2*Math.PI+angleAt(s,u/100);return {x,z,a:headingOf(Math.cos(a),Math.sin(a)),dx:Math.cos(a),dz:Math.sin(a)}}
export const validPose=(s,q)=>Array.isArray(q)&&q.length===3&&q.every(Number.isInteger)&&Math.abs(q[0]-s.len*50)<=s.len*50+1500&&Math.abs(q[1])<=s.wide*50+1500&&q[2]>=0&&q[2]<TURN

// ---- What lies on a place: {cells, hit: a bit for each thing the blade has struck; neat: the staff throw past a thing}.
const cellAt=(s,u,v)=>{const i=Math.floor(u/C)+EDGE,j=Math.floor((v+s.wide/2)/C)+EDGE;return i<0||j<0||i>=s.nu||j>=s.nv?-1:i*s.nv+j}
export const middleOf=(s,k)=>[(Math.floor(k/s.nv)-EDGE+.5)*C,(k%s.nv-EDGE+.5)*C-s.wide/2]
const within=(q,u,v,more=0)=>Math.abs(u-q.u)<=q.w/2+more&&Math.abs(v-q.v)<=q.d/2+more
const shapes=new Map()
// 0: the margin, 1: to be cleared, 2: under a thing, 3: out of the blade's reach on a street: snow lies there and does not count.
export function shapeOf(s){
  let q=shapes.get(s.id);if(q)return q
  q=new Uint8Array(cells(s))
  if(s.line)streetShape(s,q)
  else for(let k=0;k<q.length;k++){const i=Math.floor(k/s.nv),j=k%s.nv,[u,v]=middleOf(s,k);if(s.things.some(t=>within(t,u,v)))q[k]=2;else if(i>=EDGE&&i<s.nu-EDGE&&j>=EDGE&&j<s.nv-EDGE)q[k]=1}
  shapes.set(s.id,q);return q
}
function streetShape(s,q){
  for(let i=EDGE;i<s.nu-EDGE;i++)q.fill(1,i*s.nv+EDGE,(i+1)*s.nv-EDGE)
  const mark=(u0,u1,v0,v1,to)=>{for(let i=Math.max(0,Math.floor(u0/C)+EDGE);i<=Math.min(s.nu-1,Math.floor(u1/C)+EDGE);i++)for(let j=0;j<s.nv;j++){const k=i*s.nv+j,[u,v]=middleOf(s,k);if(u>=u0&&u<=u1&&v>=v0&&v<=v1&&(to===2||q[k]===1))q[k]=to}}
  const wide=s.things.filter(t=>!t.slim),out=s.counts||s.wide/2 // counts: a street wider than two ways of the blade is done so far from its middle
  mark(0,s.len,out,s.wide/2,3);mark(0,s.len,-s.wide/2,-out,3)
  for(const t of wide){const in_=Math.abs(t.v)-t.d/2-beside,far=s.wide/2+EDGE*C;mark(t.u-t.w/2-room,t.u+t.w/2+room,t.v>0?in_:-far,t.v>0?far:-in_,3)}
  for(const t of wide)mark(t.u-t.w/2,t.u+t.w/2,t.v-t.d/2,t.v+t.d/2,2)
}
// What a street with nothing struck has for `hit`; the other places have the bits of a number.
export const whole=s=>s.line?s.things.map(()=>0):0
const isStruck=(g,t)=>typeof g.hit==='number'?g.hit>>t&1:g.hit[t],strike=(g,t)=>{if(typeof g.hit==='number')g.hit|=1<<t;else g.hit[t]=1}
export function covered(s,amount){const kind=shapeOf(s),n=FRESH[amount]||0,g={cells:new Uint8Array(cells(s)),hit:whole(s)};for(let k=0;k<kind.length;k++)if(kind[k]!==2)g.cells[k]=kind[k]?n:s.line?0:Math.max(0,n-1);return g}
export const amountOf=g=>g.cells.reduce((a,b)=>a+b,g.load||0)

// What the blade carries off goes past its right end; a full cell lets it slide on outwards, at the border of it all it piles up. A thing
// stops it: there it stays before the thing. The staff know better and carry it along until they are past (neat: gives back what is left).
function heap(s,g,u,v,ru,rv,n){
  const kind=shapeOf(s),full=s.full||FULL;let last=-1
  for(let k=0;n&&k<40;k++){
    const c=cellAt(s,u+ru*k*blade.step,v+rv*k*blade.step);if(c<0)break
    if(c===last)continue
    if(kind[c]===2){if(g.neat)return n;break}
    last=c;const m=Math.min(Math.max(0,full-g.cells[c]),n);g.cells[c]+=m;n-=m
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
  const half=Math.round(wide/blade.step),near=[];let moved=0,load=g.load||0
  for(let t=0;t<s.things.length;t++)if(!s.things[t].soft&&!isStruck(g,t)&&(!s.line||Math.abs(s.things[t].u-to[0]/100)<20))near.push(t)
  for(let i=1;i<=steps;i++){
    const U=from[0]/100+du*i/steps,V=from[1]/100+dv*i/steps
    for(let k=-half;k<=half;k++){
      const l=k*blade.step,f=blade.ahead-l*blade.slant,u=U+c*f-n*l,v=V+n*f+c*l,q=cellAt(s,u,v)
      for(const t of near)if(within(s.things[t],u,v,.05))strike(g,t)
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
  let hits=0;for(let t=0;t<s.things.length;t++)if(isStruck(g,t))hits++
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
// A street is told column by column: along it the same number goes on and on.
function turned(s,a,back){const out=new Uint8Array(a.length);for(let i=0,k=0;i<s.nu;i++)for(let j=0;j<s.nv;j++,k++)if(back)out[k]=a[j*s.nu+i];else out[j*s.nu+i]=a[k];return out}
export const packed=(s,a)=>pack(s.line?turned(s,a):a)
export function opened(s,text){const a=unpack(text,cells(s));return a&&s.line?turned(s,a,true):a}
export function sumOf(g){let h=typeof g.hit==='number'?g.hit:g.hit.reduce((a,b)=>Math.imul(a,3)+b|0,7);for(let i=0;i<g.cells.length;i++)h=(Math.imul(h,31)+g.cells[i])|0;return h}
