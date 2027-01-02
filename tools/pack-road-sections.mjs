// B2448: what each road of Estonia really is, once for all: its kind (põhi-, tugi-, kõrvalmaantee or a road without a number), the width of its
// carriageway, what it is made of and on which sides ETAK has a ditch, one answer for a whole road and not for each of its pieces. Writes
// server/road-sections.bin.gz, which server/road-sections.mjs lays on the tiles' ways. docs/road-section.md.
//   1. Every archived car road (5 m and wider) is taken once; the ETAK road axis along it says kind, width and surface.
//   2. The pieces are strung into roads as a driver goes on (server/curves.mjs pairs()).
//   3. Along a road the width is the one that is right for most of it: it changes only where the real one does for a few hundred metres, and
//      rather at a junction (least()). A surface that changes for a few steps does not.
// node --max-old-space-size=3000 tools/pack-road-sections.mjs --from DIR [--say]
// DIR holds the .shp and .dbf of E_501_tee_j and E_203_vooluveekogu_j, out of ETAK_EESTI_SHP.zip (geoportaal.maaruum.ee, open data).
import {openSync,readSync,closeSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {constants as system,setPriority} from 'node:os'
import {E,N} from '../public/projection.js'
import {classes,surfaces} from '../public/road-surface.js'
import {SMALL,TOWN} from '../public/place-rules.js'
import {MAIN,SECOND,SIDE,LOCAL,RAMP,LINED} from '../public/road-section-rules.js'
import {pairs} from '../server/curves.mjs'
import {unpack} from '../server/highway-profile.mjs'
import {stairs,patches} from '../server/stairs.mjs'
import {corners,lengths,pointAt,onStreet,KERB} from '../server/stair-lay.mjs'
Object.assign(process.env,{OFFLINE:'1',NO_ROAD_SECTIONS:'1'}) // the streets as they are without what this writes
const {archiveTiles,ruralTiles,archiveWays,mapWays}=await import('../server/geo.mjs'),{pack,sumOf}=await import('../server/road-sections.mjs')

const arg=(name,d)=>{const k=process.argv.indexOf('--'+name);return k>0?process.argv[k+1]:d},from=arg('from');if(!from){console.log('--from: where the downloads are');process.exit(2)}
setPriority(system.priority.PRIORITY_BELOW_NORMAL)
const since=Date.now(),say=(...a)=>console.log(Math.round((Date.now()-since)/1000)+' s',...a)

// The lines of a layer with the numbers of some fields, in game metres: put(numbers, xy, first, points).
function lines(name,fields,put){
  const d=openSync(join(from,name+'.dbf'),'r'),head=Buffer.alloc(32);readSync(d,head,0,32,0)
  const many=head.readUInt32LE(4),first=head.readUInt16LE(8),row=head.readUInt16LE(10),names=Buffer.alloc(first);readSync(d,names,0,first,0)
  const at={};for(let k=32,o=1;names[k]!==13;k+=32){at[names.toString('latin1',k,k+11).replace(/\0.*/s,'')]=[o,names[k+16]];o+=names[k+16]}
  const rows=Buffer.alloc(row*2048),f=openSync(join(from,name+'.shp'),'r'),big=Buffer.alloc(1<<25);let have=0,p=0
  let pos=100
  const need=n=>{if(have-p<n){big.copy(big,0,p,have);have-=p;p=0;const got=readSync(f,big,have,big.length-have,pos);pos+=got;have+=got}}
  const nums=new Array(fields.length)
  for(let k=0;k<many;k++){
    if(k%2048===0)readSync(d,rows,0,rows.length,first+k*row)
    const r=k%2048*row
    fields.forEach((n,i)=>{const [a,l]=at[n];nums[i]=+rows.toString('latin1',r+a,r+a+l)||0})
    need(8);const size=big.readUInt32BE(p+4)*2;need(8+size);const b=p+8;p+=8+size
    if(big.readUInt32LE(b)%10!==3)continue
    const parts=big.readUInt32LE(b+36),points=big.readUInt32LE(b+40),s=b+44+parts*4,xy=new Float64Array(points*2)
    for(let q=0;q<points;q++){xy[2*q]=big.readDoubleLE(s+q*16)-E;xy[2*q+1]=N-big.readDoubleLE(s+q*16+8)}
    for(let q=0;q<parts;q++)put(nums,xy,big.readUInt32LE(b+44+q*4),q<parts-1?big.readUInt32LE(b+48+q*4):points)
  }
  closeSync(d);closeSync(f)
}
// Pieces of lines by cells of C metres.
const X0=-220000,Z0=-40000
class Grid{
  constructor(C){this.C=C;this.heads=new Map();this.next=new Int32Array(1<<22);this.n=0}
  cell(x,z){return Math.floor((x-X0)/this.C)*100000+Math.floor((z-Z0)/this.C)}
  put(cell,id){if(this.n===this.next.length/2){const l=new Int32Array(this.next.length*2);l.set(this.next);this.next=l}const k=this.n++;this.next[2*k]=id;this.next[2*k+1]=this.heads.get(cell)??-1;this.heads.set(cell,k)}
  *near(x,z){for(let k=this.heads.get(this.cell(x,z))??-1;k>=0;k=this.next[2*k+1])yield this.next[2*k]}
}

// ---- ETAK's roads ----
const KIND={10:MAIN,20:SECOND,30:SIDE,40:RAMP,50:LOCAL,60:LOCAL},REACH=7
let P=new Float32Array(1<<24),np=0;const about=[],grid=new Grid(60) // pieces: x, z, u, v; about: the line each is of
let who=new Int32Array(1<<22)
lines('E_501_tee_j',['tyyp','laius','teekate','tee'],([type,wide,made,no],xy,a,b)=>{
  const kind=KIND[type];if(!kind)return
  const id=about.length;about.push([kind,wide,made===10||made===30||made===50?0:made===20?1:2,no])
  for(let k=a+1;k<b;k++){
    const x=xy[2*k-2],z=xy[2*k-1],u=xy[2*k],v=xy[2*k+1];if((u-x)**2+(v-z)**2<.01)continue
    if(np*4+4>P.length){const l=new Float32Array(P.length*2);l.set(P);P=l}
    if(np===who.length){const l=new Int32Array(who.length*2);l.set(who);who=l}
    P.set([x,z,u,v],np*4);who[np]=id
    const c=new Set();for(let g=0,n=Math.ceil(Math.hypot(u-x,v-z)/30);g<=n;g++)for(const p of [-REACH,REACH])for(const q of [-REACH,REACH])c.add(grid.cell(x+(u-x)*g/n+p,z+(v-z)*g/n+q))
    for(const e of c)grid.put(e,np)
    np++
  }
})
say(about.length+' ETAK roads, '+np+' pieces')
let etakOff=0 // how far off the last one found was
function etakAt(x,z,dx,dz){
  let best=REACH,hit=-1
  for(const k of grid.near(x,z)){
    const a=P[4*k],b=P[4*k+1],ux=P[4*k+2]-a,uz=P[4*k+3]-b,l=Math.hypot(ux,uz);if(Math.abs(ux*dx+uz*dz)/l<.9)continue
    const t=Math.max(0,Math.min(1,((x-a)*ux+(z-b)*uz)/l/l)),d=Math.hypot(x-a-ux*t,z-b-uz*t);if(d<best){best=d;hit=who[k]}
  }
  etakOff=best
  return hit
}

// ---- The game's roads, each once ----
const key=([x,z])=>Math.round((x+300000)*10)*1e8+Math.round((z+100000)*10)
const ways=[],byId=new Map(),tiles=[]
const sampled=(line,step,put)=>{for(let k=1;k<line.length;k++){const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,l=Math.hypot(dx,dz);if(l<.05)continue;const n=Math.ceil(l/step);for(let i=0;i<n;i++)put(a+dx*(i+.5)/n,b+dz*(i+.5)/n,dx/l,dz/l,l/n)}}
const middle=(list,share=.5)=>{list.sort((a,b)=>a[0]-b[0]);let all=0;for(const q of list)all+=q[1];let s=0;for(const q of list)if((s+=q[1])>=all*share)return q[0]}
const most=m=>[...m].sort((a,b)=>b[1]-a[1])[0]?.[0]
const home=(i,j,line)=>{const [x,z]=line[line.length>>1];return Math.round(x/300)===i&&Math.round(z/300)===j}
for await(const [i,j] of archiveTiles(ruralTiles())){
  const raw=await archiveWays(i,j);if(!raw.some(w=>w.width>=5))continue
  const first=raw.map(w=>w.width),sum=sumOf(raw),drawn=await mapWays(i,j,raw),ids=[]
  const cars=drawn.slice(0,raw.length).filter(w=>w.width>=4&&w.line.length>1&&!w.passage&&!w.off)
  for(let n=0;n<raw.length;n++){
    const w=drawn[n];if(first[n]<5||w.line.length<2){ids.push(-1);continue}
    const a=w.line[0],b=w.line.at(-1),ka=key(a),kb=key(b),id=(ka<kb?ka+';'+kb:kb+';'+ka)+';'+w.line.length
    let q=byId.get(id)
    if(!q){
      q={n:ways.length,line:w.line.map(p=>p.slice()),base:first[n],wide:w.width,name:w.name||'',made:classes.indexOf(w.surface||'asphalt'),bridge:!!w.bridge,still:!!(w.passage||w.off||w.under),oneway:!!w.oneway,lanes:w.lanes||0,road:w.road,length:0,room:99}
      let open=0,small=0,big=0;for(const [f,t,kind] of w.rural||[])if(kind<SMALL)open+=t-f;else if(kind<TOWN)small+=t-f;else big+=t-f
      q.place=!w.rural||big>open&&big>=small?2:open>=small?0:1;q.town=q.place===2 // 2 a town, 1 a small one, 0 the country
      byId.set(id,q);ways.push(q)
      const kinds=new Map(),made=new Map(),wides=[],nos=new Map();let on=0
      sampled(q.line,10,(x,z,dx,dz,l)=>{q.length+=l;const h=etakAt(x,z,dx,dz);if(h<0)return;const [k,wide,m,no]=about[h];on+=l;kinds.set(k,(kinds.get(k)||0)+l);made.set(m,(made.get(m)||0)+l);if(no)nos.set(no,(nos.get(no)||0)+l);if(wide)wides.push([wide,l])})
      if(on>q.length*.5){q.kind=most(kinds);q.seen=wides.length?middle(wides):0;q.real=most(made);q.no=most(nos)||0}
    }
    if(home(i,j,q.line)){
      q.wide=w.width // the tile that holds most of it knows best what runs beside it
      const room=[]
      sampled(q.line,12,(x,z,dx,dz,l)=>{let best=99;for(const o of cars){if(o===w)continue;for(let k=1;k<o.line.length;k++){const [a,b]=o.line[k-1],ux=o.line[k][0]-a,uz=o.line[k][1]-b,L=Math.hypot(ux,uz);if(L<.1||Math.abs(ux*dx+uz*dz)/L<.94)continue;const t=((x-a)*ux+(z-b)*uz)/L/L;if(t<0||t>1)continue;const d=Math.abs((x-a)*uz-(z-b)*ux)/L;best=Math.min(best,o.width<5?2*d-o.width-1:d-.3)}}room.push([best,l])})
      if(room.length)q.room=middle(room,.15)
    }
    ids.push(q.n)
  }
  tiles.push([i,j,raw.length,sum,ids]) // sum: from before mapWays() widened them and turned them round
  if(tiles.length%20000===0)say(tiles.length+' tiles')
}
// Whose an axis of ETAK is, and the carriageways of divided roads.
//   A slip lane or a side street a few metres off a highway finds the highway's axis: it belongs to the line that lies nearest to it (borrowed).
//   Two lines of one name side by side are the carriageways of one road: each has its own asphalt. ETAK often says the width of both for each, or
//   has one axis for the two: 96 of its 434 km of such axes are wider than they lie apart. twin: how far apart they lie, but for where they fork.
{
  const near=new Grid(40),piece=[],APART=40,FORK=40,ends=new Map(),end=(w,p)=>w.name+key(p)
  for(const w of ways){
    for(const p of [w.line[0],w.line.at(-1)])ends.set(end(w,p),(ends.get(end(w,p))||0)+1)
    for(let k=1;k<w.line.length;k++){
      const [x,z]=w.line[k-1],[u,v]=w.line[k],l=Math.hypot(u-x,v-z);if(l<.1)continue
      const c=new Set();for(let g=0,n=Math.ceil(l/20);g<=n;g++)for(const p of [-APART,0,APART])for(const q of [-APART,0,APART])c.add(near.cell(x+(u-x)*g/n+p,z+(v-z)*g/n+q))
      for(const e of c)near.put(e,piece.length);piece.push([x,z,(u-x)/l,(v-z)/l,l,w])
    }
  }
  // put(metres, the other line, how far off, its point) for each line beside w at each 10 m
  const beside=(w,reach,put)=>sampled(w.line,10,(x,z,dx,dz,l)=>{for(const k of near.near(x,z)){const [a,b,u,v,L,o]=piece[k];if(o===w||Math.abs(u*dx+v*dz)<.94)continue;const t=(x-a)*u+(z-b)*v;if(t<0||t>L)continue;const d=Math.abs((x-a)*v-(z-b)*u);if(d>2.5&&d<reach)put(l,o,d,[x,z],[a+u*t,b+v*t],dx,dz)}})
  const sums={borrowed:0,km:0,halved:0,lanes:0},lent=[]
  for(const w of ways)if(w.kind&&w.kind!==RAMP){
    let of=0,at=null;beside(w,14,(l,o,d,p,q,dx,dz)=>{if(at===p[0]+p[1]*7||w.name&&o.name===w.name)return;const h=etakAt(...p,dx,dz),mine=etakOff;if(h>=0&&h===etakAt(...q,dx,dz)&&etakOff+1.5<mine){of+=l;at=p[0]+p[1]*7}})
    if(of>w.length*.5)lent.push(w)
  }
  for(const w of lent){w.kind=undefined;w.no=0;w.seen=w.base;w.lent=true;sums.borrowed+=w.length}
  for(const w of ways){
    if(w.kind===RAMP||w.lent||!w.name||w.place===2)continue
    const forks=[w.line[0],w.line.at(-1)].filter(p=>ends.get(end(w,p))>2),found=new Map();let same=0
    beside(w,APART,(l,o,d,p,q,dx,dz)=>{
      if(o.name!==w.name||o.lent||o.kind===RAMP||forks.some(f=>Math.hypot(f[0]-p[0],f[1]-p[1])<FORK))return
      const k=p[0]+p[1]*7,was=found.get(k);if(was&&was[0]<=d)return
      const h=etakAt(...p,dx,dz);found.set(k,[d,l,h>=0&&h===etakAt(...q,dx,dz)])
    })
    let all=0;for(const e of found.values()){all+=e[1];if(e[2])same+=e[1]}
    if(all<Math.max(20,w.length*.3))continue
    w.twin=middle([...found.values()],.3);sums.km+=w.length
    if(!w.seen)continue
    if(same>all*.5){w.seen=Math.max(6,w.seen/2);sums.halved+=w.length}
    else if(w.seen>w.twin-1){w.seen=Math.min(w.seen,(w.lanes||2)*3.5+2);sums.lanes+=w.length}
  }
  say('beside another that the axis belongs to: '+Math.round(sums.borrowed/1000)+' km; carriageways of divided roads: '+Math.round(sums.km/1000)+' km, one axis for both on '+Math.round(sums.halved/1000)+', too wide for the gap on '+Math.round(sums.lanes/1000))
}
// A stair and the ground round it are measured (server/stairs.mjs): a road that reached over them is not that wide there. top: how wide it may be.
{
  const held=new Set(),near=new Grid(40),at=[];let n=0
  for(const p of patches)p.h.forEach((h,k)=>{if(h!==null)held.add((p.at[0]+k%p.cols)+','+(p.at[1]+Math.floor(k/p.cols)))})
  for(const g of stairs){const al=lengths(g.line);for(let v=0;v<=al.at(-1);v+=.3){const p=pointAt(g.line,v,al);near.put(near.cell(p.x,p.z),at.length);at.push(p)}}
  const free=(w,al,wide)=>{
    const r=wide/2+KERB
    for(let v=0;v<=al.at(-1);v+=.65){const p=pointAt(w.line,v,al);for(const c of [-r,-r/2,0,r/2,r])for(const [I,J,s] of corners(p.x-p.dz*c,p.z+p.dx*c))if(s>.05&&held.has(I+','+J))return false}
    return !w.by.some(p=>onStreet([{line:w.line,width:wide}],p.x,p.z,0))
  }
  for(const w of ways)if(w.place<2&&!w.bridge){
    const by=new Set();sampled(w.line,10,(x,z)=>{for(const p of [-40,0,40])for(const q of [-40,0,40])for(const k of near.near(x+p,z+q))by.add(k)});if(!by.size)continue
    w.by=[...by].map(k=>at[k]);const al=lengths(w.line);let top=18;while(top>w.wide&&!free(w,al,top))top-=.5
    if(top<18){w.top=Math.max(top,w.wide);n++};w.by=null
  }
  say(n+' roads held in by a stair beside them')
}
byId.clear();say(ways.length+' roads, '+ways.filter(w=>w.kind).length+' of them in ETAK')

// ---- Strung together ----
const nodes=new Map()
for(const w of ways){
  const n=w.line.length
  w.line.forEach((p,k)=>{
    const q=key(p);let e=nodes.get(q);if(!e)nodes.set(q,e={ends:[],arms:null})
    for(const m of [k-1,k+1])if(w.line[m]){const l=Math.hypot(w.line[m][0]-p[0],w.line[m][1]-p[1])||1,v={way:{name:w.name,width:w.base,of:w},start:!k,out:[(w.line[m][0]-p[0])/l,(w.line[m][1]-p[1])/l]};if(k&&k<n-1)(e.arms??=[]).push(v);else e.ends.push(v)}
  })
}
for(const [q,e] of nodes){
  if(e.ends.length<2){nodes.delete(q);continue}
  const next=pairs(e.ends,e.arms||[]),busy=e.ends.length+(e.arms?.length||0)>2
  e.ends.forEach((v,k)=>{const o=next[k];if(typeof o==='number')return;v.way.of[v.start?'before':'after']={way:o.way.of,start:o.start,busy}})
}
nodes.clear()
const roads=[],done=new Uint8Array(ways.length)
for(const w of ways)if(!done[w.n]){
  const list=[[w,false]];done[w.n]=1 // [way, whether it runs against the road]; busy: another road at the node before it
  for(const way of [true,false])for(;;){ // on past its end, then past its start
    const [q,turned]=way?list.at(-1):list[0],o=(way!==turned)?q.after:q.before;if(!o||done[o.way.n])break
    done[o.way.n]=1;const e=[o.way,way?!o.start:o.start,o.busy];if(way)list.push(e);else{list[0][2]=o.busy;list.unshift(e)}
  }
  roads.push(list)
}
say(roads.length+' whole roads')

// ---- One answer along each ----
const unpaved=w=>w.real!==undefined?w.real>0:!surfaces[classes[w.made]].paved
// The widest a carriageway may be beside its twin: a metre of ground between them, and where there is no room for that, edge to edge.
const widest=w=>Math.min(w.top||99,!w.twin?99:Math.max(5,Math.floor(2*(w.twin<8?w.twin:w.twin-1))/2))
const gravel=classes.indexOf('gravel'),dirt=classes.indexOf('dirt'),BLIP=250,SOON=400,CLOSE=.15
const sums={narrower:0,wider:0,made:0,steps:0}
for(const road of roads){
  // A few steps through the edge of a town are none of its streets, nor a gap between two of its blocks a country road.
  runs(road,w=>w.place===2,(a,b,l,v)=>{if(v&&a&&b<road.length&&l<SOON&&!road.slice(a,b).some(([w])=>w.still))for(let k=a;k<b;k++)road[k][0].place=1})
  // What it is made of: a few steps of another kind between the same on both sides are none.
  const loose=road.map(([w])=>unpaved(w)&&w.place<2||w.place===2&&!surfaces[classes[w.made]].paved)
  for(let a=0;a<road.length;){let b=a,l=0;while(b<road.length&&loose[b]===loose[a])l+=road[b++][0].length;if(a&&b<road.length&&l<BLIP)for(let k=a;k<b;k++)loose[k]=!loose[k];a=b}
  road.forEach(([w],k)=>{
    const was=surfaces[classes[w.made]].paved,now=!loose[k];w.loose=loose[k]
    if(w.place===2&&was===now)w.to=w.made
    else w.to=now?(was?w.made:0):!was?w.made:w.real===2?dirt:gravel
    if(w.to!==w.made)sums.made+=w.length
  })
  // And one kind of it all along: that of most of a stretch (gravel or earth, asphalt or a few slabs of concrete).
  for(let a=0;a<road.length;){
    let b=a;const kinds=new Map();while(b<road.length&&road[b][0].loose===road[a][0].loose&&(road[b][0].place===2)===(road[a][0].place===2)){const w=road[b++][0];kinds.set(w.to,(kinds.get(w.to)||0)+w.length)}
    if(road[a][0].place<2){const k=most(kinds);for(let e=a;e<b;e++)road[e][0].to=k}
    a=b
  }
  // Its kind: that of most of it, for as long as its number is the same.
  for(let a=0;a<road.length;){
    let b=a;const no=road[a][0].no,kinds=new Map();while(b<road.length&&(road[b][0].no===no||!road[b][0].no||!no)&&b-a<400){const w=road[b][0];if(w.kind)kinds.set(w.kind,(kinds.get(w.kind)||0)+w.length);b++}
    const k=most(kinds)||LOCAL;for(let e=a;e<b;e++){const w=road[e][0];w.sec=w.kind===RAMP?RAMP:k}
    a=b
  }
  least(road);even(road)
}
// The stretches of a road alike in of (way): do(first,after the last,metres,value).
function runs(road,of,act){for(let a=0;a<road.length;){let b=a,l=0;const v=of(road[a][0]);while(b<road.length&&of(road[b][0])===v)l+=road[b++][0].length;act(a,b,l,v);a=b}}
// What least() left that is short and sticks out of the road on both sides, or draws in between them, gets the nearer one's width, but never
// in a town. Even where a ramp or a drive runs close by: a highway that draws in for 200 m at each junction is worse than a drive under its edge.
function even(road){
  for(let again=0;again<4;again++){
    let done=0
    runs(road,w=>w.width,(a,b,l,v)=>{
      if(!a||b===road.length||l>=SOON)return
      const p=road[a-1][0].width,q=road[b][0].width,to=v>p&&v>q?Math.max(p,q):v<p&&v<q?Math.min(p,q):v
      if(to===v||road.slice(a,b).some(([w])=>w.still||to>widest(w)||w.place===2||w.place===1&&(w.base<6&&to>5.5||w.base>=6&&to<6)))return
      for(let k=a;k<b;k++)road[k][0].width=to;done++
    })
    if(!done)break
  }
}
// The widths along a road: the least sum of metres times what each piece is off, and a price for each change.
function least(road){
  const n=road.length,lo=5,hi=18,m=(hi-lo)*2+1,cost=new Float64Array(m),from=new Int8Array(n*m);let before=null
  const want=road.map(([w])=>{
    if(w.place===2||w.still)return {w:w.wide,k:1,keep:w.still}
    const street=w.place===1,high=street&&w.base<6?5.5:18,low=street&&w.base>=6?6:5
    const v=w.seen||(w.loose?5:w.base<6?5:6),top=Math.max(low,Math.min(high,widest(w)))
    return {w:Math.max(low,Math.min(top,v)),k:w.seen?1:.03,low,top,room:Math.max(w.wide,w.room)} // as wide as it was there is room for it
  })
  for(let i=0;i<n;i++){
    const [w,,busy]=road[i],q=want[i],now=new Float64Array(m)
    for(let e=0;e<m;e++){
      const v=lo+e/2;cost[e]=Math.max(1,w.length)*q.k*Math.abs(v-q.w)
      if(q.keep&&v!==q.w)cost[e]+=1e7
      if(v>q.room)cost[e]+=w.length*CLOSE*(v-q.room) // a ramp or a drive close by: no reason for a highway to draw in at each junction
      if(q.low&&(v<q.low||v>q.top))cost[e]+=1e6
      if(w.place===2&&(v<6)!==(q.w<6))cost[e]+=60*Math.abs(v-q.w)
    }
    if(!before){before=cost.slice();continue}
    const o=road[i-1][0],town=w.place===2&&o.place===2,price=o.still||w.still?1:o.loose!==w.loose?10:town?(busy?25:50):o.place!==w.place?300:busy?500:1500,line=!w.loose&&!town?400:0 // where its middle line would begin or end more: LINED
    const at=(LINED-lo)*2;let b0=0,b1=at;for(let e=1;e<m;e++)if(e<at){if(before[e]<before[b0])b0=e}else if(before[e]<before[b1])b1=e
    for(let e=0;e<m;e++){
      const mine=e<at?b0:b1,other=e<at?b1:b0,to=before[other]+line<before[mine]?other:mine,cost1=price+before[to]+(to===other?line:0),stay=before[e]<=cost1
      from[i*m+e]=stay?e:to;now[e]=cost[e]+(stay?before[e]:cost1)
    }
    before=now
  }
  let e=0;for(let k=1;k<m;k++)if(before[k]<before[e])e=k
  for(let i=n-1;i>=0;i--){const w=road[i][0];w.width=lo+e/2;if(i){const f=from[i*m+e];if(f!==e)sums.steps++;e=f}if(w.width<w.wide)sums.narrower+=w.length;else if(w.width>w.wide)sums.wider+=w.length}
}
say('km narrower than before '+Math.round(sums.narrower/1000)+', wider '+Math.round(sums.wider/1000)+', of another surface '+Math.round(sums.made/1000)+', changes of width '+sums.steps)

// What one sees as a fault: a stretch under SOON metres that is wider than the road on both its sides, or narrower than on both, or has a middle
// line or none unlike both; of (way) says what is looked at. In towns a street's own bays and turning lanes are such, so they are told apart.
function flickers(of,shown=0,SOON=400){
  const out=[0,0],where=[]
  for(const road of roads)runs(road,of,(a,b,l,v)=>{
    if(!a||b===road.length||l>=SOON||road.slice(a-1,b+1).some(([w])=>w.still))return
    const p=of(road[a-1][0]),q=of(road[b][0]);if(!(v>p&&v>q||v<p&&v<q))return
    const w=road[a][0];out[w.place===2?0:1]++;if(w.place<2)where.push(w.line[0].map(Math.round)+' '+p+'-'+v+'-'+q+' '+Math.round(l)+' m'+(w.loose?' loose':'')+(w.oneway?' oneway':'')+(w.bridge?' bridge':'')+' place '+w.place)
  })
  if(shown)for(let k=0;k<where.length;k+=Math.ceil(where.length/shown))say('  '+where[k])
  return out.join(' in towns, ')+' in the country'
}
const firm=w=>surfaces[classes[w.made]].paved
say('the same under 1500 m: '+flickers(w=>w.wide,0,1500)+' before, '+flickers(w=>w.width,25,1500)+' now')
say('short stretches of another width: '+flickers(w=>w.wide)+' before, '+flickers(w=>w.width)+' now')
say('short stretches with or without a middle line: '+flickers(w=>+(firm(w)&&w.wide>=6))+' before, '+flickers(w=>+(!w.loose&&w.width>=(w.place===2?6:LINED)),12)+' now')

// ---- The ditches beside them ----
// Every 20 m of a road outside the towns, a point; a ditch of ETAK that runs along within FAR metres of the edge counts for its side.
{
  const FAR=12,at=[];const near=new Grid(25);let S=new Float32Array(1<<22),n=0
  for(const w of ways)if(w.place<2&&!w.bridge){w.sides=[0,0,0];sampled(w.line,20,(x,z,dx,dz)=>{if(4*n+4>S.length){const l=new Float32Array(S.length*2);l.set(S);S=l}S.set([x,z,dx,dz],4*n);at.push(w);w.sides[2]++;near.put(near.cell(x,z),n);n++})}
  const hit=new Uint8Array(n);say(n+' points by the roads')
  lines('E_203_vooluveekogu_j',['tyyp'],([type],xy,a,b)=>{
    if(type!==50&&type!==40)return
    for(let k=a+1;k<b;k++){
      const x=xy[2*k-2],z=xy[2*k-1],ux=xy[2*k]-x,uz=xy[2*k+1]-z,l=Math.hypot(ux,uz);if(l<.5)continue
      const seen=new Set()
      for(let g=0,c=Math.ceil(l/20);g<=c;g++)for(const p of [-20,0,20])for(const q of [-20,0,20]){
        const X=x+ux*g/c+p,Z=z+uz*g/c+q,cell=near.cell(X,Z);if(seen.has(cell))continue;seen.add(cell)
        for(const e of near.near(X,Z)){
          const px=S[4*e],pz=S[4*e+1],dx=S[4*e+2],dz=S[4*e+3];if(Math.abs(ux*dx+uz*dz)/l<.9)continue
          const t=((px-x)*ux+(pz-z)*uz)/l/l;if(t<-.05||t>1.05)continue
          const lat=(x+ux*t-px)*dz-(z+uz*t-pz)*dx,off=Math.abs(lat)-at[e].width/2;if(off>-.5&&off<FAR)hit[e]|=lat>0?1:2
        }
      }
    }
  })
  let metres=[0,0,0]
  for(let e=0;e<n;e++){if(hit[e]&1)at[e].sides[0]++;if(hit[e]&2)at[e].sides[1]++}
  const by={};for(const w of ways)if(w.sides){const q=by[w.sec+(w.loose?' loose':'')]??=[0,0];q[0]+=w.length*2;q[1]+=w.length*(w.sides[0]+w.sides[1])/w.sides[2]}
  for(const [k,[a,b]] of Object.entries(by).sort())say('kind '+k+': '+Math.round(a/2000)+' km, ditches along '+Math.round(100*b/a)+' % of the sides')
}
// ---- The highways' height lines as wide as the highways (server/highways.json.gz, tools/smooth-highways.mjs) ----
{
  const near=new Grid(60),piece=[],rows=unpack(JSON.parse(gunzipSync(readFileSync(new URL('../server/highways.json.gz',import.meta.url)))))
  for(const w of ways)for(let k=1;k<w.line.length;k++){
    const [x,z]=w.line[k-1],[u,v]=w.line[k],l=Math.hypot(u-x,v-z);if(l<.1)continue
    const c=new Set();for(let g=0,n=Math.ceil(l/30);g<=n;g++)for(const p of [-8,8])for(const q of [-8,8])c.add(near.cell(x+(u-x)*g/n+p,z+(v-z)*g/n+q))
    for(const e of c)near.put(e,piece.length);piece.push([x,z,(u-x)/l,(v-z)/l,l,w])
  }
  let more=0
  const widths=rows.map(({width,line})=>{
    const found=[];sampled(line,20,(x,z,dx,dz,l)=>{let best=8,hit=null;for(const k of near.near(x,z)){const [a,b,u,v,L,w]=piece[k];if(Math.abs(u*dx+v*dz)<.9)continue;const t=Math.max(0,Math.min(L,(x-a)*u+(z-b)*v)),d=Math.hypot(x-a-u*t,z-b-v*t);if(d<best){best=d;hit=w}}if(hit)found.push([hit.width,l])})
    const w=found.length?Math.max(width,middle(found,.9)):width;if(w>width)more++;return w
  })
  writeFileSync(new URL('../server/highway-widths.json.gz',import.meta.url),gzipSync(JSON.stringify(widths.map(w=>w*10)),{level:9}))
  say(more+' of '+rows.length+' height lines wider')
}
const code=s=>s<.15?0:s<.5?1:s<.85?2:3
for(const w of ways)w.code=[w.town?0:w.sec,w.width,w.to,w.sides?code(w.sides[0]/w.sides[2]):0,w.sides?code(w.sides[1]/w.sides[2]):0]
const out=gzipSync(pack(tiles.map(([i,j,n,sum,ids])=>[i,j,sum,ids.map(k=>k<0?null:ways[k].code)])),{level:9})
writeFileSync(arg('out',new URL('../server/road-sections.bin.gz',import.meta.url)),out)
say(tiles.length+' tiles, '+Math.round(out.length/1024)+' KB')
