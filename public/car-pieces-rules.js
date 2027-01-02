// B2449: a car comes apart into its own pieces. Where the seams of its doors run is read off its own baked body: the thin dark lines drawn on its
// flank and the edges of its side windows; the table of car-types.js (door) says roughly where to look. cutDoors() parts the corners of the body along
// them, so that the body without a door and that door are together the whole body again. Pure: numbers in, numbers out, for car-doors.js and the tests.
// The car's own frame: x across (+ right), y up, z along (- front), metres. A body is read on its left and is the same on the right.
import {late,finish} from './build-steps.js'
import {GLASS,PLAIN,PAINT} from './car-shine-rules.js'

const mix=(a,b,u)=>a+(b-a)*u,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const kindOf=r=>Math.floor(r/2)
const light=(tint,t)=>Math.max(tint[t]-2*Math.floor(tint[t]/2),tint[t+1]-2*Math.floor(tint[t+1]/2),tint[t+2]-2*Math.floor(tint[t+2]/2))
// How far in from the widest the flank still is the flank, by the height: the windows lean in under the roof.
export const innerOf=(d,y)=>d.half-.17-(d.inset+.04)*clamp((y-d.waist)/(d.top-d.waist),0,1.3)
const STEP=.02
// About how far out the flank is at a height.
export const skinAt=(d,y)=>d.half-d.inset*clamp((y-d.waist)/(d.top-d.waist),0,1.2)
// The pieces of a line that lie closer than gap are one.
const joined=(list,gap)=>{const out=[];for(const [a,b] of list.sort((p,q)=>p[0]-q[0])){const l=out.at(-1);if(l&&a-l[1]<gap)l[1]=Math.max(l[1],b);else out.push([a,b])}return out}

// The seams of the body at (positions, nine numbers a triangle) painted tint; own: ranges of corners that are no body (wheels, wipers); d: its
// door of acts.js; four: whether it has doors behind. Answers {front, rear}: each {y:[], f:[], r:[], pane, drawn}: at the height y[i] the door
// goes from f[i] to r[i], straight in between; pane: its glass in the same words.
export const seams=(...a)=>finish(seaming(...a))
export function* seaming(at,tint,own,d,four){
  const from=d.sill-.06,rows=Math.ceil((d.top+.16-from)/STEP),glass=Array.from({length:rows},()=>[]),dark=Array.from({length:rows},()=>[]),other=Array.from({length:rows},()=>[]),skip=i=>own.some(q=>i>=q.from*3&&i<(q.from+q.count)*3)
  for(let t=0;t<at.length;t+=9){
    if(t%4608===0&&late())yield
    const kind=kindOf(tint[t]);const ink=kind===PLAIN&&light(tint,t)<.06
    const lo=Math.min(at[t+1],at[t+4],at[t+7]),hi=Math.max(at[t+1],at[t+4],at[t+7]);if(hi<from||lo>from+rows*STEP||skip(t)||kind!==GLASS&&!ink&&hi<d.waist)continue
    if(-(at[t]+at[t+3]+at[t+6])/3<innerOf(d,(lo+hi)/2)||Math.min(at[t+2],at[t+5],at[t+8])>d.hinge+d.length+1.7||Math.max(at[t+2],at[t+5],at[t+8])<d.hinge-.6)continue
    // The windscreen and the rear window look along the car.
    if(kind===GLASS){const ux=at[t+3]-at[t],uy=at[t+4]-at[t+1],uz=at[t+5]-at[t+2],vx=at[t+6]-at[t],vy=at[t+7]-at[t+1],vz=at[t+8]-at[t+2],n=uy*vz-uz*vy,m=uz*vx-ux*vz,k=ux*vy-uy*vx;if(Math.abs(n)<.72*Math.hypot(n,m,k))continue}
    for(let i=Math.max(0,Math.ceil((lo-from)/STEP));i<rows&&from+i*STEP<=hi;i++){
      const y=from+i*STEP+1e-7;let a=Infinity,b=-Infinity,u=0,v=0
      for(let e=0;e<9;e+=3){const f=(e+3)%9,p=at[t+e+1],q=at[t+f+1];if((p<y)!==(q<y)){const z=mix(at[t+e+2],at[t+f+2],(y-p)/(q-p));const x=Math.abs(mix(at[t+e],at[t+f],(y-p)/(q-p)));if(z<a){a=z;u=x}if(z>b){b=z;v=x}}}
      if(kind!==GLASS&&y>d.waist&&Math.max(u,v)>skinAt(d,y)+.07)continue // a mirror before the pane
      if(b>=a){(kind===GLASS?glass:other)[i].push([a,b,u,v]);if(ink)dark[i].push([a,b])}
    }
  }
  yield
  // What one sees of the glass: the posts between the windows lie over one long pane, and a pane over the paint.
  const outAt=([a,b,u,v],z)=>b-a<1e-6?Math.max(u,v):mix(u,v,clamp((z-a)/(b-a),0,1))
  const less=(list,over)=>list.flatMap(g=>{let out=[g];for(const o of over){const z=(Math.max(g[0],o[0])+Math.min(g[1],o[1]))/2;if(o[1]>g[0]&&o[0]<g[1]&&outAt(o,z)>outAt(g,z))out=out.flatMap(([p,q])=>o[1]<=p||o[0]>=q?[[p,q]]:[[p,o[0]],[o[1],q]].filter(([p,q])=>q-p>1e-4))}return out})
  const panes=glass.map((l,i)=>joined(less(l,other[i]),.008).filter(([a,b])=>b-a>.01)),lines=dark.map(l=>joined(l,.002).filter(([a,b])=>b-a<.034).map(([a,b])=>(a+b)/2))
  const rowOf=y=>clamp(Math.round((y-from)/STEP),0,rows-1),yOf=i=>from+i*STEP,sill=rowOf(d.sill),waist=rowOf(d.waist)
  // A drawn line followed up and down from the row it is met in, and straight on where it is hidden.
  const follow=(start,z,reach)=>{
    const out=Array(rows).fill(null);let found=null
    for(const k of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6])if(!found){const i=start+k,near=(lines[i]||[]).filter(v=>Math.abs(v-z)<reach).sort((a,b)=>Math.abs(a-z)-Math.abs(b-z))[0];if(near!==undefined)found=[i,near]}
    if(!found)return null
    for(const way of [1,-1]){
      let last=found[1],slope=0,lost=0
      for(let i=found[0];i>=sill-1&&i<=waist+2;i+=way){
        const near=lines[i].filter(v=>Math.abs(v-last-slope)<.034+.012*lost).sort((a,b)=>Math.abs(a-last-slope)-Math.abs(b-last-slope))[0]
        if(near===undefined){if(++lost>4)slope=0;out[i]=last;continue}
        slope=i===found[0]?0:clamp((near-last)/(lost+1),-.03,.03);out[i]=last=near;lost=0
      }
    }
    return out
  }
  const middle=rowOf(mix(d.sill,d.waist,.5)),end=d.hinge+d.length
  const a=follow(middle,d.hinge,.1),b=follow(middle,end,.1),aAt=i=>a?.[Math.min(i,waist)]??a?.[waist]??d.hinge,bAt=i=>b?.[i]??b?.[waist]??end
  const post=bAt(waist)
  // The panes of the front door at a row: those before the post, with a narrow bar between them or none; and those behind it.
  const split=i=>{const before=[],after=[];for(const q of panes[i]||[])((q[0]+q[1])/2<post&&q[0]<post-.12?before:after).push(q);return [before,after]}
  const whole=i=>{const list=split(i)[0].filter(q=>q[1]>post-d.length*.75);if(!list.length)return null;let [lo,hi]=list.at(-1);for(let k=list.length-2;k>=0;k--)if(lo-list[k][1]<.09)lo=list[k][0];return [lo,hi]}
    const rowAt=(q,y)=>{let i=1;while(i<q.y.length-1&&q.y[i]<y)i++;return mix(q.f[i-1],q.f[i],clamp((y-q.y[i-1])/(q.y[i]-q.y[i-1]),0,1))}
  const shape=(frontAt,rearAt,window_,drawn)=>{
    const ys=[],f=[],r=[],at=Array(rows+3).fill(null),hole={y:[],f:[],r:[]};let first=null,low=null,was=null,gap=0
    // From the top down the front edge only goes forwards and the back one hardly comes forwards: a belt line that slopes cuts off a part of the pane.
    for(let i=rows-1;i>=waist-4;i--){const q=window_(i);if(!q){if(was&&++gap>3)break;continue}if(!was&&q[1]-q[0]<.08)continue;was=at[i]=was?[Math.min(was[0],q[0]),Math.max(was[1]-.02,q[1])]:q;low=i;first??=i;gap=0}
    const head=first===null?waist:Math.min(first+2,rows-1)
    for(let i=sill;i<=head;i++){
      // The frame round the pane: 3 cm of it, over the pane too.
      const y=i===sill?d.sill:yOf(i),q=[at[i]&&[at[i][0]-.03,at[i][1]+.012],at[i-1]&&[at[i-1][0]-.022,at[i-1][1]+.006],at[i-2]].filter(Boolean),lower=frontAt(i)
      const pane=i>=waist-1&&q.length?[Math.min(...q.map(v=>v[0])),Math.max(...q.map(v=>v[1]))]:null
      ys.push(y);f.push(pane?Math.max(pane[0],lower-(drawn==='rear'?0:.03)):lower);r.push(rearAt(i,pane))
    }
    if(low!==null)for(let i=low;i<=first;i++){const q=window_(i)||at[i];if(!q)continue;hole.y.push(yOf(i));hole.f.push(q[0]);hole.r.push(q[1])}
    return {...simpler(ys,f,r),pane:hole.y.length>1?simpler(hole.y,hole.f,hole.r):null,drawn}
  }
  const between=(i,q)=>{if(i<=waist||!q)return bAt(Math.min(i,waist));const next=split(i)[1][0]?.[0]??split(i-2)[1][0]?.[0]??Infinity;return clamp(post,q[1],Math.max(q[1],Math.min(next-.012,q[1]+.08)))}
  const front=shape(aAt,between,whole,!!a&&!!b);yield
  if(!four)return {front,rear:null}
  // The one behind: it begins where that one ends and its back edge goes round the wheel.
  const over=rowOf(d.waist-.05);let back=null
  for(let k=0;k<8&&!back;k++){const near=(lines[over-k]||[]).filter(z=>z>post+.45&&z<post+1.2).sort((a,b)=>b-a);if(near.length)back=follow(over-k,near[0],.02)}
  if(!back)return {front,rear:null}
  // Where the wheel's arch hides the line, round the arch.
  const axle=Math.max(...own.filter(q=>q.kind==='wheel').map(q=>q.matrix.elements[14])),R=Math.max(0,...own.filter(q=>q.kind==='wheel').map(q=>q.radius))+.11,arch=i=>{const h=yOf(i)-R+.11;return Number.isFinite(axle)&&Math.abs(h)<R?axle-Math.sqrt(R*R-h*h):Infinity}
  const rearLine=i=>Math.min(back[i]??back[waist]??post+.8,arch(i)),tail=rearLine(waist)
  const behind=i=>{const list=split(i)[1].filter(q=>q[0]<tail-.06);if(!list.length)return null;let [lo,hi]=list[0];for(const q of list)if(q[0]-hi<.09)hi=Math.max(hi,q[1]);return [lo,Math.min(hi,tail+.02)]}
  const ahead={y:front.y,f:front.r}
  return {front,rear:shape(i=>rowAt(ahead,yOf(i)),(i,q)=>i<=waist||!q?rearLine(Math.min(i,waist)):Math.min(tail,q[1]+.02),behind,'rear')}
}
// The same outline with no more corners than it needs, to 5 mm.
function simpler(y,f,r){
  const keep=new Set([0,y.length-1]),cut=(a,b)=>{
    let most=.005,at=-1
    for(let i=a+1;i<b;i++){const u=(y[i]-y[a])/(y[b]-y[a]),e=Math.max(Math.abs(mix(f[a],f[b],u)-f[i]),Math.abs(mix(r[a],r[b],u)-r[i]));if(e>most){most=e;at=i}}
    if(at>0){keep.add(at);cut(a,at);cut(at,b)}
  }
  cut(0,y.length-1);const on=[...keep].sort((a,b)=>a-b);return {y:on.map(i=>y[i]),f:on.map(i=>f[i]),r:on.map(i=>r[i])}
}

// ---- The cut. A corner is a list of numbers that begins with its place; what comes after (a normal, a colour, a place in a picture) is drawn along.
// The part of a polygon where a*y+b*z+c is not below nought.
function side(poly,a,b,c){
  const out=[]
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],u=a*p[1]+b*p[2]+c,v=a*q[1]+b*q[2]+c
    if(u>=0)out.push(p)
    if(u>0&&v<0||u<0&&v>0){const k=u/(u-v),n=Array(p.length);for(let j=0;j<n.length;j++)n[j]=p[j]+(q[j]-p[j])*k;out.push(n)}
  }
  return out
}
const areaOf=poly=>{let s=0;for(let i=2;i<poly.length;i++){const [a,b,c]=[poly[0],poly[i-1],poly[i]],u=[0,1,2].map(j=>b[j]-a[j]),v=[0,1,2].map(j=>c[j]-a[j]);s+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2}return s}
// A polygon parted by an outline q {y, f, r}: {within, beyond}, lists of polygons; null when nothing of it is within.
export function part(poly,q){
  const {y,f,r}=q,n=y.length,within=[],beyond=[]
  const lo=Math.min(...poly.map(p=>p[1])),hi=Math.max(...poly.map(p=>p[1]));if(hi<=y[0]||lo>=y[n-1])return null
  const put=(list,p)=>{if(p.length>2&&areaOf(p)>1e-9)list.push(p)}
  if(lo<y[0])put(beyond,side(poly,-1,0,y[0]))
  if(hi>y[n-1])put(beyond,side(poly,1,0,-y[n-1]))
  for(let i=1;i<n;i++){
    const a=y[i-1],b=y[i];if(hi<=a||lo>=b)continue
    let p=lo<a?side(poly,1,0,-a):poly;if(hi>b)p=side(p,-1,0,b);if(p.length<3)continue
    const u=(f[i]-f[i-1])/(b-a),v=(r[i]-r[i-1])/(b-a)
    put(beyond,side(p,u,-1,f[i-1]-u*a)) // ahead of it
    p=side(p,-u,1,u*a-f[i-1]);if(p.length<3)continue
    put(beyond,side(p,-v,1,v*a-r[i-1]));put(within,side(p,v,-1,r[i-1]-v*a))
  }
  return within.length?{within,beyond}:null
}
export const edgeAt=(q,y)=>{let i=1;while(i<q.y.length-1&&q.y[i]<y)i++;const u=clamp((y-q.y[i-1])/(q.y[i]-q.y[i-1]||1),0,1);return [mix(q.f[i-1],q.f[i],u),mix(q.r[i-1],q.r[i],u)]}
// A list of triangles that grows: three corners of `wide` numbers each.
const heap=()=>({at:[],normal:[],tint:[]})
const lay=(to,a,b,c)=>{for(const p of [a,b,c]){to.at.push(p[0],p[1],p[2]);to.normal.push(p[3],p[4],p[5]);to.tint.push(p[6],p[7],p[8])}}
const fan=(to,poly)=>{for(let i=2;i<poly.length;i++)lay(to,poly[0],poly[i-1],poly[i])}
export const names=['doorL','doorR','doorRL','doorRR'],sideOf=k=>k%2?1:-1
// The glass of a door that swings has no seats painted behind it (car-shine-rules.js cabinBox), and one sees through it.
const ink=[.014,.021,.04],trim=[.022,.024,.029],steel=[.45,.5,.55]
// The body at, normal, tint (no wheels in it) parted along q (seams) into what stays and the doors, both sides. d: as above. Answers
// {rest, doors: [{name, side, q, hinge, skin, back, glass, jamb} or null …]}: each a heap of triangles in the car's own frame. skin + glass + the others' + rest is
// the whole body (with under: what lies behind the glass, for nobody to see); back is the door's own inner side and its edge, jamb the edge of the hole in the body; whoever looks in sees no sheet of paper.
export function* parting(at,normal,tint,q,d){
  const rest=heap(),doors=[],outlines=[q.front,q.front,q.rear,q.rear],corner=i=>[at[i],at[i+1],at[i+2],normal[i],normal[i+1],normal[i+2],tint[i],tint[i+1],tint[i+2]]
  const box=outlines.map(o=>o&&[Math.min(...o.f),Math.max(...o.r),o.y[0],o.y.at(-1)])
  outlines.forEach((o,k)=>doors.push(o&&{name:names[k],side:sideOf(k),q:o,skin:heap(),back:heap(),glass:heap(),jamb:heap(),under:heap(),flank:[],paint:null,most:0}))
  const mirror=yield* mirrors(at,d,q.front)
  const whole=i=>{for(let j=0;j<9;j++){rest.at.push(at[i+j]);rest.normal.push(normal[i+j]);rest.tint.push(tint[i+j])}}
  for(let t=0;t<at.length;t+=9){
    if(t%1152===0&&late())yield
    const x=(at[t]+at[t+3]+at[t+6])/3,s=x<0?0:1,own=mirror.get(t)
    if(own){fan(doors[s].skin,[corner(t),corner(t+3),corner(t+6)]);continue}
    const y0=Math.min(at[t+1],at[t+4],at[t+7]),y1=Math.max(at[t+1],at[t+4],at[t+7]),z0=Math.min(at[t+2],at[t+5],at[t+8]),z1=Math.max(at[t+2],at[t+5],at[t+8])
    if(Math.abs(x)<innerOf(d,(y0+y1)/2)||![0,2].some(k=>box[k]&&z1>box[k][0]&&z0<box[k][1]&&y1>box[k][2]&&y0<box[k][3])){whole(t);continue}
    const kind=kindOf(tint[t]);let polys=[[corner(t),corner(t+3),corner(t+6)]],met=false
    for(const k of [s,s+2]){
      const door=doors[k];if(!door)continue
      const next=[]
      for(const poly of polys){
        const cut=part(poly,door.q);if(!cut){next.push(poly);continue}
        met=true;next.push(...cut.beyond)
        // One whole triangle stays one.
        const own=cut.beyond.length?cut.within:[poly]
        for(const p of own){
          fan(kind===GLASS&&door.q.pane?door.glass:door.skin,p)
          for(let i=2;i<p.length;i++)door.flank.push([p[0],p[i-1],p[i]])
          const a=areaOf(p);if(kind===PAINT&&a>door.most){door.most=a;door.paint=p[0].slice(6)}
        }
      }
      polys=next
    }
    if(!met)whole(t);else for(const p of polys)fan(rest,p)
  }
  for(const door of doors)if(door){yield;if(door.q.pane)clear(door);yield* lined(door,d);delete door.flank;delete door.most}
  return {rest,doors}
}
// Under the glass lies the flank or a dark sheet: one would see that and not the seats.
function clear(door){
  const {skin,glass,side:s,q:{pane}}=door,panes=[],out=heap()
  for(let t=0;t<glass.at.length;t+=9)panes.push([0,3,6].map(j=>glass.at.slice(t+j,t+j+3)))
  const over=p=>{const y=p.reduce((n,a)=>n+a[1],0)/p.length,z=p.reduce((n,a)=>n+a[2],0)/p.length,x=p.reduce((n,a)=>n+a[0],0)/p.length;return panes.some(t=>{const w=onto(t,y,z);return w!==null&&s*(w-x)>-.002})}
  for(let t=0;t<skin.at.length;t+=9){
    const poly=[0,3,6].map(j=>[...skin.at.slice(t+j,t+j+3),...skin.normal.slice(t+j,t+j+3),...skin.tint.slice(t+j,t+j+3)]),cut=part(poly,pane)
    if(!cut||!cut.within.some(over)){fan(out,poly);continue}
    for(const p of cut.beyond)fan(out,p)
    for(const p of cut.within)fan(over(p)?door.under:out,p)
  }
  door.skin=out
}
// Where a triangle is (its x) at a height and a length of the car, or null.
function onto([a,b,c],y,z){
  const e=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]);if(Math.abs(e)<1e-10)return null
  const u=((y-a[1])*(c[2]-a[2])-(z-a[2])*(c[1]-a[1]))/e,v=((b[1]-a[1])*(z-a[2])-(b[2]-a[2])*(y-a[1]))/e
  return u<-.002||v<-.002||u+v>1.002?null:a[0]+(b[0]-a[0])*u+(c[0]-a[0])*v
}
// The mirrors hang on the front doors: what sticks out at the foot of the windscreen's post and is not the flank. {first number of a triangle: true}.
function* mirrors(at,d,q){
  const out=new Map(),z0=q.f[0]-.5,z1=z0+1.15,low=d.waist-.16,high=d.waist+.62
  for(const s of [-1,1]){
    const spots=new Map(),up=[],of=[],list=[],top=k=>{while(up[k]!==k)k=up[k]=up[up[k]];return k}
    for(let t=0;t<at.length;t+=9){
      if(t%9216===0&&late())yield
      if(at[t]*s<d.half-d.inset-.2||[1,4,7].some(j=>at[t+j]<low||at[t+j]>high)||[2,5,8].some(j=>at[t+j]<z0||at[t+j]>z1))continue
      const n=[0,3,6].map(j=>{const k=Math.round(at[t+j]*1000)+'|'+Math.round(at[t+j+1]*1000)+'|'+Math.round(at[t+j+2]*1000);if(!spots.has(k)){spots.set(k,up.length);up.push(up.length)}return spots.get(k)})
      up[top(n[1])]=top(n[0]);up[top(n[2])]=top(n[0]);list.push(t);of.push(n[0])
    }
    const parts=new Map();list.forEach((t,i)=>{const k=top(of[i]);let b=parts.get(k);if(!b)parts.set(k,b={low:[9,9,9],high:[-9,-9,-9],list:[]});b.list.push(t);for(let j=0;j<9;j++){const v=j%3?at[t+j]:at[t+j]*s;b.low[j%3]=Math.min(b.low[j%3],v);b.high[j%3]=Math.max(b.high[j%3],v)}})
    const all=[...parts.values()],small=b=>b.high[1]-b.low[1]<.5&&b.high[2]-b.low[2]<.42
    const own=new Set(all.filter(b=>small(b)&&b.high[0]>d.half+.035&&(b.low[1]+b.high[1])/2>d.waist-.07&&b.high[2]>edgeAt(q,(b.low[1]+b.high[1])/2)[0]-.02))
    // Its foot and its glass.
    for(let n=0;n<2;n++)for(const b of all)if(!own.has(b)&&small(b)&&b.high[2]-b.low[2]<.3)for(const o of own)if([0,1,2].every(j=>b.low[j]<o.high[j]+.02&&b.high[j]>o.low[j]-.02)){own.add(b);break}
    for(const b of own)for(const t of b.list)out.set(t,true)
  }
  return out
}
// The inner side of a door, its edge and the edge of its hole.
const DEEP=.075,FRAME=.042,HOLE=.11
function* lined(door,d){
  const {q,side:s,flank,back,jamb}=door,{pane}=q,paint=door.paint||[8,0,0]
  const skin=(y,z)=>{ // how far out the flank is there
    let x=0;for(const t of flank){const w=onto(t,y,z);if(w!==null)x=Math.max(x,s*w)}
    return x||skinAt(d,y)
  }
  // Two triangles a b c d seen from where way points.
  const quad=(to,a,b,c,e,way,col)=>{
    const u=[0,1,2].map(j=>b[j]-a[j]),v=[0,1,2].map(j=>e[j]-a[j]),w=[0,1,2].map(j=>c[j]-a[j]),x=(p,o)=>[p[1]*o[2]-p[2]*o[1],p[2]*o[0]-p[0]*o[2],p[0]*o[1]-p[1]*o[0]]
    let n=x(u,w);if(Math.hypot(...n)<1e-9)n=x(w,v);const l=Math.hypot(...n);if(l<1e-9)return
    const flip=n[0]*way[0]+n[1]*way[1]+n[2]*way[2]<0,m=n.map(k=>flip?-k/l:k/l),p=k=>[...k,...m,...col]
    if(flip){lay(to,p(a),p(c),p(b));lay(to,p(a),p(e),p(c))}else{lay(to,p(a),p(b),p(c));lay(to,p(a),p(c),p(e))}
  }
  // The outline walked round, a corner every 20 cm at most, just within it: [y, z].
  const walk=o=>{
    const n=o.y.length,pts=[];for(let i=0;i<n;i++)pts.push([o.y[i],o.r[i]]);for(let i=n-1;i>=0;i--)pts.push([o.y[i],o.f[i]])
    const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.004)continue;const k=Math.ceil(l/.2);for(let j=0;j<k;j++)out.push([mix(a[0],b[0],j/k),mix(a[1],b[1],j/k)])}
    return out
  }
  const ring=(o,e)=>{const c=[(o.y[0]+o.y.at(-1))/2,o.y.reduce((n,_,i)=>n+o.f[i]+o.r[i],0)/o.y.length/2];return [walk(o).map(([y,z])=>{const l=Math.hypot(y-c[0],z-c[1])||1;return [y,z,skin(y+(c[0]-y)/l*e,z+(c[1]-z)/l*e)]}),c]}
  const belt=pane?pane.y[0]:q.y.at(-1),deep=y=>y<belt-.03?DEEP:FRAME,at=([y,z,x],in_)=>[s*(x-in_),y,z]
  const [edge,mid]=ring(q,.008);yield
  for(let i=0;i<edge.length;i++){
    const a=edge[i],b=edge[(i+1)%edge.length],m=[0,(a[0]+b[0])/2-mid[0],(a[1]+b[1])/2-mid[1]],to=[0,-(b[1]-a[1]),b[0]-a[0]],way=to[1]*m[1]+to[2]*m[2]<0?to.map(v=>-v):to
    quad(back,at(a,0),at(b,0),at(b,deep(b[0])),at(a,deep(a[0])),way,paint);quad(jamb,at(a,-.001),at(b,-.001),at(b,HOLE),at(a,HOLE),way.map(v=>-v),paint)
  }
  yield
  const wall=(y0,y1,z0,z1,in0,in1,col)=>{ // between two heights, from z0 to z1 (pairs: at the lower and the upper one)
    const n=Math.max(1,Math.ceil(Math.max(z0[1]-z0[0],z1[1]-z1[0])/.3)),p=(y,z,k,in_)=>{const w=mix(z[0],z[1],k/n);return at([y,w,skin(clamp(y,q.y[0]+.008,q.y.at(-1)-.008),clamp(w,z[0]+.01,z[1]-.01))],in_)}
    for(let k=0;k<n;k++)quad(back,p(y0,z0,k,in0),p(y0,z0,k+1,in0),p(y1,z1,k+1,in1),p(y1,z1,k,in1),[-s,0,0],col)
  }
  const rows=[...new Set([...q.y,...pane?[...pane.y,belt-.03]:[],mix(q.y[0],belt,.3),mix(q.y[0],belt,.62)])].filter(y=>y>=q.y[0]&&y<=q.y.at(-1)).sort((a,b)=>a-b).filter((y,i,l)=>!i||y-l[i-1]>.003)
  for(let i=1;i<rows.length;i++){
    if(late())yield
    const [a,b]=[rows[i-1],rows[i]],A=edgeAt(q,a+1e-6),B=edgeAt(q,b-1e-6),da=deep(a+.001),db=b<belt-.029?DEEP:FRAME
    if(!pane||b<=belt+1e-6||a>=pane.y.at(-1)-1e-6){wall(a,b,A,B,da,db,a<belt-.04?trim:ink);continue}
    const P=edgeAt(pane,a+1e-6),Q=edgeAt(pane,b-1e-6)
    wall(a,b,[A[0],P[0]],[B[0],Q[0]],FRAME,FRAME,ink);wall(a,b,[P[1],A[1]],[Q[1],B[1]],FRAME,FRAME,ink)
  }
  yield
  if(pane){const [rim,c]=ring(pane,.0);for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length],to=[0,-(b[1]-a[1]),b[0]-a[0]],m=[(a[0]+b[0])/2-c[0],(a[1]+b[1])/2-c[1]],way=to[1]*m[0]+to[2]*m[1]>0?to.map(v=>-v):to;quad(back,at(a,.001),at(b,.001),at(b,FRAME),at(a,FRAME),way,ink)}}
  // What one holds on to: the armrest with its grip, the handle, the pocket at the foot.
  const tall=belt-q.y[0],arm=belt-Math.min(.3,tall*.45),[f,r]=edgeAt(q,arm),long=r-f,x=skin(arm,mix(f,r,.5))-DEEP
  block(back,trim.map(v=>v*1.7),s*(x-.035),arm,mix(f,r,.56),.07,.055,long*.5);block(back,ink,s*(x-.03),arm+.065,mix(f,r,.5),.03,.025,long*.24);block(back,steel,s*(x-.012),arm+.13,mix(f,r,.3),.02,.03,.1)
  const foot=q.y[0]+Math.min(.14,tall*.22),[g,h]=edgeAt(q,foot),w=skin(foot,mix(g,h,.5))-DEEP;if(h-g>.5)block(back,trim.map(v=>v*1.4),s*(w-.02),foot,mix(g,h,.5),.04,.11,(h-g)*.62)
  // It turns about its front edge, a hand's breadth under the belt line.
  const hang=q.y[0]+tall*.6,z=Math.min(...q.y.filter(y=>y<=belt).map(y=>edgeAt(q,y)[0]));door.hinge={x:s*(skin(hang,edgeAt(q,hang)[0]+.01)-.012),z:z+.006}
}
// A box in a heap, leant back by rx.
const faces=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]
export function block(to,col,x,y,z,w,h,l,rx=0,rz=0){
  const c=Math.cos(rx),s=Math.sin(rx),C=Math.cos(rz),S=Math.sin(rz),turn=([a,b,e])=>{const u=a*C-b*S,v=a*S+b*C;return [u,v*c-e*s,v*s+e*c]}
  for(const [n,u,v] of faces){
    const m=turn(n),p=(i,j)=>{const q=turn([0,1,2].map(k=>(n[k]+i*u[k]+j*v[k])*[w,h,l][k]/2));return [x+q[0],y+q[1],z+q[2],...m,...col]}
    lay(to,p(-1,-1),p(1,-1),p(1,1));lay(to,p(-1,-1),p(1,1),p(-1,1))
  }
}

// How much room there is in a body, from its own triangles in cells of CELL metres: clear(y0, y1, z0, z1): how far out from the middle it is free on both sides;
// roof(x, z0, z1): how high over the road, that far out. GAP is left to the skin; where there is none to the side (a wheel arch) it is ARCH.
const CELL=.06,GAP=.035,ARCH=.5
function* roomIn(lists,d){
  const side=[new Map(),new Map()],top=new Map(),key=(a,b)=>a*1000+b
  for(const at of lists)for(let t=0;t<at.length;t+=9){
    if(t%1152===0&&late())yield
    for(const flat of [0,1]){ // from the side: y over z; from above: x over z
      const A=flat?0:1,H=flat?1:0,a0=at[t+A],b0=at[t+2],e=(at[t+3+A]-a0)*(at[t+8]-b0)-(at[t+5]-b0)*(at[t+6+A]-a0);if(Math.abs(e)<1e-9)continue
      const lo=j=>Math.ceil(Math.min(at[t+j],at[t+3+j],at[t+6+j])/CELL),hi=j=>Math.floor(Math.max(at[t+j],at[t+3+j],at[t+6+j])/CELL),b1=hi(2),a1=hi(A)
      for(let a=lo(A);a<=a1;a++)for(let b=lo(2);b<=b1;b++){
        const p=a*CELL-a0,q=b*CELL-b0,u=(p*(at[t+8]-b0)-q*(at[t+6+A]-a0))/e,v=((at[t+3+A]-a0)*q-(at[t+5]-b0)*p)/e;if(u<0||v<0||u+v>1)continue
        const h=at[t+H]+u*(at[t+3+H]-at[t+H])+v*(at[t+6+H]-at[t+H]),k=key(a,b)
        if(flat){if(h>d.waist&&!(top.get(k)>h))top.set(k,h)}else{const w=Math.abs(h),m=side[h<0?0:1];if(w<d.half+.02&&!(m.get(k)>w))m.set(k,w)}
      }
    }
  }
  const over=(a0,a1,b0,b1,f)=>{for(let a=Math.floor(a0/CELL);a<=Math.ceil(a1/CELL);a++)for(let b=Math.floor(b0/CELL);b<=Math.ceil(b1/CELL);b++)f(key(a,b))}
  return {
    clear(y0,y1,z0,z1){let w=9;over(y0,y1,z0,z1,k=>{for(const m of side)w=Math.min(w,m.get(k)??ARCH+GAP)});return w-GAP},
    roof(x,z0,z1){let h=9;over(-x,x,z0,z1,k=>{h=Math.min(h,top.get(k)??9)});return (h===9?d.top:h)-GAP}
  }
}
// ---- What one sees inside, in the same triangles: floor, dashboard, wheel, seats, and the body's own skin from within (without its glass, so that one looks out of
// the windows opposite). It is lit as a saloon is (ROOM of car-shine-rules.js). d: the door, rest: the body without doors (parting), back: z of the seats
// behind, or null where a wall stands behind the front ones; x: how far off the middle one sits; look: 0-3, its stuff.
import {ROOM} from './car-shine-rules.js'
export const stuffs=[[.075,.075,.085],[.17,.13,.095],[.06,.085,.13],[.2,.19,.175]]
// How far under their standing height the hips of somebody are who sits in there, so that the head is just under the roof.
export const sitOf=d=>clamp(1.84-d.top,-2,.64)
export const seatZ=d=>d.hinge+d.length*.62
export function* furnished(rest,d,{x=.42,back=null,look=0,wheel=true,rear=-9,skin=[rest.at]}={}){
  const to=heap(),F=d.sill+.012,z=seatZ(d),front=d.hinge-.1,belt=d.waist,wide=skinAt(d,F)-.1,end=Math.max(back===null?z+.42:back+.42,rear+.06),stuff=stuffs[look],hip=.91-sitOf(d),cushion=Math.max(F+.1,hip-.085),room=c=>[c[0]+2*ROOM,c[1],c[2]],put=(c,...a)=>block(to,room(c),...a)
  // The skin from within.
  const {at,tint,normal}=rest
  for(let t=0;t<at.length;t+=9){
    if(t%4608===0&&late())yield
    if(kindOf(tint[t])===GLASS)continue
    const y=(at[t+1]+at[t+4]+at[t+7])/3,w=(at[t+2]+at[t+5]+at[t+8])/3;if(y<d.sill-.02||w<front-.55||w>end+1)continue
    const up=normal[t+1]>.6;if(up&&y<d.top-.35)continue // the bonnet
    const col=room(up?[.33,.315,.29]:y>d.waist?[.1,.1,.105]:trim),c=i=>[at[i],at[i+1],at[i+2],-normal[i],-normal[i+1],-normal[i+2],...col]
    lay(to,c(t),c(t+6),c(t+3))
  }
  yield
  // Each thing as wide and as high as there is room for it between the wheel arches and under the roof.
  const {clear,roof}=yield* roomIn(skin,d),fits=(c,y0,y1,z0,z1,most=9,rx=0)=>{const w=Math.min(most,clear(y0,y1,z0,z1)),h=Math.min(y1,roof(w,z0,z1));if(w>.08&&h-y0>.008)put(c,0,(y0+h)/2,(z0+z1)/2,w*2,h-y0,z1-z0,rx)}
  const rows=(a,b,step,f)=>{const n=Math.max(1,Math.ceil((b-a)/step));for(let i=0;i<n;i++)f(mix(a,b,i/n),mix(a,b,(i+1)/n))}
  rows(front,end,.15,(a,b)=>fits([.035,.036,.04],F-.02,F,a,b))
  // By the feet the floor goes on over the wheel arch, or one would see the road between it and the sill.
  put([.02,.021,.024],0,F-.012,(front+d.hinge+.4)/2,wide*2,.016,d.hinge+.4-front);rows(F,belt-.05,.12,(a,b)=>fits(trim,a,b,front-.015,front+.015))
  yield
  // The tunnel with the lever, unless the floor is flat (a cab).
  if(x<.6){put(trim,0,F+.09,(front+z)/2+.18,.2,.18,z-front+.1);put(ink,0,F+.3,z-.34,.028,.24,.028,.25);put(steel,0,F+.42,z-.37,.045,.05,.045)}
  const dash=belt-.03,deep=Math.min(.42,z-.5-front);rows(front,front+deep,.14,(a,b)=>fits(trim,dash-.2,dash,a,b));fits(ink,dash-.35,dash-.19,front,front+deep*.7)
  if(wheel){
    // On the left: the clocks under their hood, the wheel on its column.
    put(ink,-x,dash+.02,front+deep*.72,.36,.05,.2,-.1);put([.2,.45,.6],-x,dash+.014,front+deep*.72+.102,.27,.036,.005)
    const r=.175,cy=Math.min(dash+.005,hip+.42),cz=z-.4,lean=-.42
    for(let k=0;k<12;k++){const a=k*Math.PI/6,u=Math.cos(a)*r,v=Math.sin(a)*r;block(to,room(ink),-x+u,cy+v*Math.cos(lean),cz+v*Math.sin(lean),.026,2*r*Math.sin(Math.PI/12)+.012,.026,lean,a)}
    block(to,room(trim),-x,cy,cz,r*1.9,.05,.02,lean);block(to,room(ink),-x,cy-.05,cz-.15,.05,.05,.3,lean)
  }
  const high=(w,a,b)=>clamp(Math.min(d.top-.1,roof(w,a,b)-.03)-cushion,.3,.86)
  const tall=high(x+.2,z+.2,z+.42),wideOf=clamp((clear(F+.05,cushion+.3,z-.25,z+.4)-x)*2,.3,.46),chair=(u,w,c)=>{put(c,u,cushion-.055,w-.02,wideOf,.13,.5,-.06);put(c,u,cushion+(tall-.16)/2,w+.27,wideOf-.02,tall-.16,.12,.17);put(c,u,cushion+tall-.06,w+.345,.25,.13,.08,.17);put(ink,u,(F+cushion)/2-.05,w,wideOf-.1,Math.max(.04,cushion-F-.1),.4)}
  for(const s of [-1,1])chair(s*x,z,stuff)
  if(back!==null){
    const a=back-.25,b=back+.25,up=high(x+.2,back+.2,back+.45),n=5
    fits(stuff,cushion-.11,cushion+.05,a,b,x+.27);fits(trim,F,cushion-.1,back-.15,b,x+.2)
    for(let i=0;i<n;i++){const y=cushion+up*i/n,w=back+.2+.15*i/n;fits(stuff,y,y+up/n,w,w+.13,x+.27)}
  }else rows(F,d.top-.05,.14,(a,b)=>fits([.09,.09,.1],a,b,end-.015,end+.015))
  return to
}
