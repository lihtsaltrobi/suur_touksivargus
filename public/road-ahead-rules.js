// B1953: the road ahead as a rally co-driver reads it: the streets near the car as a graph, the way the car will go over
// it (along the map's route, or on along the road) and what lies on that way: bends with their direction and sharpness,
// turns, junctions, roundabouts with the exit, bridges, lights, level crossings, the end of the road. Pure, for
// codriver.js and the tests. Metres, x east and z south; right of a heading (dx, dz) is (-dz, dx).
import {passes,CAMERA} from './speed-checks-rules.js'
import {rings} from './parking.js'
import {finish} from './build-steps.js'

const snap=v=>Math.round(v*4)/4,keyOf=(x,z)=>snap(x)+','+snap(z)
export const CELL=60,MAIN=4 // a car's way is at least MAIN metres wide
// A graph of the car's ways: nodes by place, each with its links {to, len, dx, dz, way, wrong}, and the pieces by CELL.
// groups: the ways of each tile. A generator, one tile a step, so the game builds it over some frames.
export function* graphing(groups){
  const nodes=new Map(),cells=new Map(),seen=new Set(),every=[]
  const node=([x,z])=>{const k=keyOf(x,z);let n=nodes.get(k);if(!n)nodes.set(k,n={k,x,z,links:[],ring:null});return n}
  for(const ways of groups){
    for(const way of ways){
      if(!(way.width>=MAIN)||!(way.line?.length>1))continue
      every.push(way)
      for(let i=1;i<way.line.length;i++){
        const a=node(way.line[i-1]),b=node(way.line[i]),id=a.k<b.k?a.k+'|'+b.k:b.k+'|'+a.k
        if(a===b||seen.has(id))continue
        seen.add(id)
        const len=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
        a.links.push({from:a,to:b,len,dx,dz,way,wrong:false});b.links.push({from:b,to:a,len,dx:-dx,dz:-dz,way,wrong:!!way.oneway})
        for(let m=Math.floor(Math.min(a.x,b.x)/CELL);m<=Math.floor(Math.max(a.x,b.x)/CELL);m++)
          for(let n=Math.floor(Math.min(a.z,b.z)/CELL);n<=Math.floor(Math.max(a.z,b.z)/CELL);n++){
            const k=m+','+n;if(!cells.has(k))cells.set(k,[]);cells.get(k).push([a,a.links.at(-1),b.links.at(-1)])
          }
      }
    }
    yield
  }
  // The nodes of a roundabout know it: a round of one-way pieces (a turning loop goes both ways and is a bend).
  const loops=rings(every.filter(w=>w.oneway)).filter(o=>o.r>=5&&o.r<=45);yield
  for(const n of nodes.values())if(loops.length)for(const o of loops)
    if(Math.abs(Math.hypot(n.x-o.x,n.z-o.z)-o.r)<Math.max(1.6,o.r*.16)&&n.links.some(l=>l.way.oneway&&Math.abs(l.dx*(n.x-o.x)+l.dz*(n.z-o.z))<.55*o.r)){n.ring=o;break}
  return {nodes,cells,loops}
}
export const roadGraph=(...groups)=>finish(graphing(groups))

// The piece of road the car drives on: {link, f (0 to 1 along it), x, z, d}, link in the direction the car faces; null when
// it is on none. Of two near each other the one that lies along the car.
// legal: only the ways one may drive in that direction.
export function onRoad(g,x,z,hx,hz,legal=false){
  let best=null
  const m=Math.floor(x/CELL),n=Math.floor(z/CELL),done=new Set()
  for(let i=m-1;i<=m+1;i++)for(let j=n-1;j<=n+1;j++)for(const row of g.cells.get(i+','+j)||[]){
    const [a,to,back]=row;if(done.has(to))continue
    done.add(to)
    const f=Math.max(0,Math.min(1,((x-a.x)*to.dx+(z-a.z)*to.dz)/to.len)),X=a.x+to.dx*to.len*f,Z=a.z+to.dz*to.len*f,d=Math.hypot(x-X,z-Z)
    if(d>to.way.width/2+5)continue
    const along=to.dx*hx+to.dz*hz;if(legal&&(along>=0?to:back).wrong)continue
    const score=d+9*(1-Math.abs(along))
    if(!best||score<best.score)best=along>=0?{link:to,f,x:X,z:Z,d,along,score}:{link:back,f:1-f,x:X,z:Z,d,along:-along,score}
  }
  return best
}

const carLinks=(n,back)=>n.links.filter(l=>l.to!==back)
// A side street worth a word: not a driveway or the lane of a car park, which have no name and are narrow.
const street=l=>l.way.width>=5&&!!l.way.name
// A step of the way: the node reached, s metres from the car, the link into it and the one out of it (null at the end).
// The way on along the road, until `reach` metres or where it is not clear which way it goes:
// {points, steps, stop: '' | 'ring' | 'tee' | 'end', ring}. known(x,z): the streets there are loaded, so an end is an end.
export function straightOn(g,at,reach,known=()=>true){
  const points=[[at.x,at.z]],steps=[]
  let link=at.link,s=link.len*(1-at.f)
  for(let i=0;i<400;i++){
    const n=link.to,step={n,s,in:link,out:null};points.push([n.x,n.z]);steps.push(step)
    if(s>reach)return {points,steps,stop:''}
    if(n.ring&&!link.from.ring)return {points,steps,stop:'ring',ring:n.ring}
    const open=carLinks(n,link.from),legal=open.filter(l=>!l.wrong)
    if(!legal.length)return {points,steps,stop:!open.length&&known(n.x,n.z)?'end':''}
    // On along the same street when there is one, else as straight as it goes.
    const rate=l=>l.dx*link.dx+l.dz*link.dz+(link.way.name&&l.way.name===link.way.name?.5:0)+(l.way.width>=link.way.width-1?.15:0)
    const best=legal.reduce((a,b)=>rate(b)>rate(a)?b:a),turn=best.dx*link.dx+best.dz*link.dz
    const others=legal.filter(l=>l!==best&&(street(l)||l.way.width>=link.way.width))
    if(others.length&&turn<.5&&best.way.name!==link.way.name)return {points,steps,stop:'tee'}
    if(turn<-.8&&n.links.length>2)return {points,steps,stop:'tee'}
    step.out=best;link=best;s+=best.len
  }
  return {points,steps,stop:''}
}
// The way along the map's route (trip.js), from where the car is on it: i the piece, x, z the place. The route is exact on
// the streets that were loaded when it was made and a simplified line of the country's roads beyond, so it is laid on the
// graph: the shortest way over it that keeps near the line. null where the graph does not follow the line (streets not
// loaded yet, a path): better no call than a wrong one.
const NEAR=26
export function alongRoute(g,{points:list,i,x,z},reach){
  // The stretch of the line in question, with the running metres.
  const line=[[x,z]],sum=[0]
  for(let k=i+1;k<list.length&&sum.at(-1)<reach+40;k++){const [a,b]=line.at(-1),[u,v]=list[k],len=Math.hypot(u-a,v-b);if(len>.05){line.push([u,v]);sum.push(sum.at(-1)+len)}}
  if(line.length<2)return null
  const at=d=>{let k=1;while(k<sum.length-1&&sum[k]<d)k++;const [a,b]=line[k-1],[u,v]=line[k],l=sum[k]-sum[k-1],f=Math.max(0,Math.min(1,(d-sum[k-1])/l));return {x:a+(u-a)*f,z:b+(v-b)*f,dx:(u-a)/l,dz:(v-b)/l}}
  const on=d=>{const q=at(d),r=onRoad(g,q.x,q.z,q.dx,q.dz,true);return r&&r.d<14&&r.along>.5?r:null}
  const start=on(0);if(!start)return null
  const whole=sum.at(-1)<=reach,total=Math.min(sum.at(-1),reach)
  // The furthest place of the line that is on the graph and can be reached.
  for(let d=total,tries=0;d>25&&tries<8;d-=tries<2?12:Math.max(20,total/7),tries++){
    const end=on(d);if(!end)continue
    const way=over(g,start,end,line);if(way)return {...way,stop:whole&&d===total?'goal':''}
  }
  return null
}
// The cheapest way from one place on the graph to another: metres, dearer the further from the line, much dearer against
// a one-way street.
function over(g,start,end,line){
  if(start.link===end.link&&end.f>=start.f)return {points:[[start.x,start.z],[end.x,end.z]],steps:[]}
  const off=(x,z)=>{let best=Infinity;for(let k=1;k<line.length;k++){const [a,b]=line[k-1],u=line[k][0]-a,v=line[k][1]-b,f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,Math.hypot(x-a-u*f,z-b-v*f))}return best}
  const first=start.link,done=new Set(),open=[{link:first,cost:0,prev:null}],best=new Map([[first,0]])
  for(let turns=0;open.length&&turns<4000;turns++){
    let m=0;for(let k=1;k<open.length;k++)if(open[k].cost<open[m].cost)m=k
    const q=open[m];open[m]=open.at(-1);open.pop()
    if(done.has(q.link))continue
    done.add(q.link)
    if(q.link===end.link&&q.prev){
      const links=[];for(let k=q;k;k=k.prev)links.unshift(k.link)
      const points=[[start.x,start.z]],steps=[];let s=first.len*(1-start.f)
      links.slice(0,-1).forEach((l,k)=>{points.push([l.to.x,l.to.z]);steps.push({n:l.to,s,in:l,out:links[k+1],dx:l.dx,dz:l.dz});s+=links[k+1].len})
      points.push([end.x,end.z]);return {points,steps}
    }
    for(const l of q.link.to.links){
      if(l.to===q.link.from||done.has(l))continue
      const far=Math.max(off(l.to.x,l.to.z),off((l.from.x+l.to.x)/2,(l.from.z+l.to.z)/2));if(far>NEAR)continue
      const cost=q.cost+l.len*(1+far/4)*(l.wrong?9:1);if(cost>=(best.get(l)??Infinity))continue
      best.set(l,cost);open.push({link:l,cost,prev:q})
    }
  }
  return null
}

// ---- The bends of a line: every stretch that turns one way, {s, end, dir, angle (radians), r (metres), sharp}, s and end
// along the line. The heading is taken over a chord of 12 m, so the corners a mapped curve is made of are one bend.
const STEP=3,CHORD=6
export function sampled(points){
  const out=[];let rest=0,s=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,len=Math.hypot(dx,dz)
    for(let d=rest;d<len;d+=STEP)out.push([x+dx*d/len,z+dz*d/len])
    rest=((rest-len)%STEP+STEP)%STEP;s+=len
  }
  if(points.length)out.push(points.at(-1))
  return out
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// 1 slight, 2 a bend, 3 sharp, 4 a hairpin.
export const sharpness=(angle,r)=>angle>2.3&&r<30?4:r<20&&angle>.8||r<30&&angle>1.1?3:r<75&&angle>.45||angle>1.1?2:1
export function bends(points){
  const at=sampled(points),n=at.length,k=CHORD/STEP,turn=new Float64Array(n),out=[]
  if(n<2*k+1)return out
  const way=(i,j)=>Math.atan2(at[j][0]-at[i][0],-(at[j][1]-at[i][1])) // clockwise from north: more is to the right
  const pre=points[0],first=points[1]
  for(let i=1;i<n-1;i++){const a=Math.max(0,i-k),b=Math.min(n-1,i+k);turn[i]=wrap(way(i,b)-way(a,i))}
  // turn[i] is the change of heading over a chord's length; its share for one step is STEP/CHORD of it.
  let b=null
  const close=()=>{
    if(b&&Math.abs(b.sum)>.3){
      const angle=Math.abs(b.sum),r=CHORD/b.most
      out.push({s:Math.max(0,b.from*STEP),end:b.to*STEP,dir:b.sum>0?'right':'left',angle,r,sharp:sharpness(angle,r)})
    }
    b=null
  }
  for(let i=1;i<n-1;i++){
    const t=turn[i]
    if(Math.abs(t)<CHORD/170){if(b&&(i-b.to)*STEP>9)close();continue}
    if(b&&Math.sign(t)!==Math.sign(b.sum))close()
    b??={from:i,to:i,sum:0,most:0}
    b.to=i;b.sum+=t*STEP/CHORD;b.most=Math.max(b.most,Math.abs(t))
  }
  close()
  return out
}

// ---- What to say about a way: [{kind, s, x, z, …}] by distance.
//   bend {dir, sharp, r, angle, end} · turn {dir, r}: off this street at a junction · tee · ring {exit}: 0 when it is not
//   known · junction · bridge · lights {arm, signal} · camera {limit} · rail · end · arrive
// o: {signals: the lights of the tiles near, cams: the speed cameras (B1695), rails: the tracks, level(x,z): whether a track is at the road's own height}
const cross=(a,b,c,d)=>{
  const rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],k=rx*sz-rz*sx
  if(Math.abs(k)<1e-9)return null
  const t=((c[0]-a[0])*sz-(c[1]-a[1])*sx)/k,u=((c[0]-a[0])*rz-(c[1]-a[1])*rx)/k
  return t>=0&&t<=1&&u>=0&&u<=1?t:null
}
export function readAhead(way,{signals=[],rails=[],cams=[],level=()=>true}={}){
  const {points,steps,stop}=way,out=[],inRing=[]
  const put=(kind,s,x,z,more)=>out.push({kind,s,x,z,...more})
  // Roundabouts: from the first node on the ring to the last; with a route the exits passed on the way are counted.
  let was=steps.length>0&&!!steps[0].in?.from.ring
  for(let i=0;i<steps.length;i++){
    const {n,s}=steps[i]
    if(!n.ring){was=false;continue}
    if(was)continue
    was=true
    let j=i,exit=0
    // A node the ring's circle misses a little does not make two rings of it.
    for(let k=j+1;k<steps.length&&k<=j+3&&steps[k].s-steps[j].s<30;k++)if(steps[k].n.ring===n.ring)j=k
    if(steps[j].out&&!steps[j].out.to.ring||steps[j+1]){ // an exit at the very node one comes in at is the first
      for(let k=i;k<=j;k++)if(steps[k].n.links.some(l=>!l.wrong&&!l.to.ring&&l.way.width>=MAIN))exit++
      put('ring',s,n.x,n.z,{exit:Math.min(exit,9)})
    }else put('ring',s,n.x,n.z,{exit:0})
    inRing.push([s-14,steps[j].s+14]);i=j
  }
  if(steps[0]?.in?.from.ring){let j=0;while(steps[j]?.n.ring)j++;inRing.push([-20,(steps[j-1]?.s??0)+14])}
  const ringed=s=>inRing.some(([a,b])=>s>=a&&s<=b)
  // Where the way leaves the street it is on: a turn, if one could have gone on another way.
  const turns=[]
  for(const {n,s,in:a,out:b,dx,dz} of steps){
    if(!b||n.ring||ringed(s))continue
    const hx=a?.dx??dx,hz=a?.dz??dz,dot=hx*b.dx+hz*b.dz,side=hx*b.dz-hz*b.dx
    const straight=n.links.some(l=>l!==b&&l.to!==a?.from&&!l.wrong&&hx*l.dx+hz*l.dz>Math.max(dot+.1,.4)&&l.way.width>=MAIN)
    const others=n.links.some(l=>l!==b&&l.to!==a?.from&&hx*l.dx+hz*l.dz>-.8&&(street(l)||l.way.width>=(a?.way.width??5)))
    if(dot<.82&&(straight||others&&(!a?.way.name||a.way.name!==b.way.name))){turns.push(s);put('turn',s,n.x,n.z,{dir:side>0?'right':'left'})}
    else if(n.links.filter(l=>l.to!==a?.from&&l!==b&&street(l)&&!l.wrong).length)put('junction',s,n.x,n.z)
  }
  if(stop==='tee')put('tee',steps.at(-1).s,...points.at(-1))
  if(stop==='end')put('end',steps.at(-1).s,...points.at(-1))
  const total=points.reduce((m,q,i)=>i?m+Math.hypot(q[0]-points[i-1][0],q[1]-points[i-1][1]):0,0)
  if(stop==='goal')put('arrive',total,...points.at(-1))
  const place=s=>{let run=0;for(let i=1;i<points.length;i++){const [x,z]=points[i-1],len=Math.hypot(points[i][0]-x,points[i][1]-z);if(run+len>=s)return [x+(points[i][0]-x)*(s-run)/len,z+(points[i][1]-z)*(s-run)/len];run+=len}return points.at(-1)}
  for(const b of bends(points)){
    if(!stop&&b.end>total-5)continue // cut off by the end of the look ahead: whole a moment later
    if(ringed((b.s+b.end)/2)||turns.some(s=>s>b.s-10&&s<b.end+10))continue
    const [x,z]=place((b.s+b.end)/2);put('bend',b.s,x,z,b)
  }
  // Bridges of some length, once each; the pieces of one follow each other.
  let deck=null
  for(const {n,s,in:a} of steps){
    if(a?.way.bridge&&!a.way.passage){deck??={s:Math.max(0,s-a.len),x:a.from.x,z:a.from.z,to:s,on:a.from===steps[0].in?.from};deck.to=s}
    else if(deck){if(!deck.on&&deck.to-deck.s>18)put('bridge',deck.s,deck.x,deck.z);deck=null}
  }
  if(deck&&!deck.on&&deck.to-deck.s>18)put('bridge',deck.s,deck.x,deck.z)
  // Lights by the stop line the way crosses, tracks at the height of the road.
  let run=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue
    const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,road=steps.find(q=>q.s>=run+len-.1)?.in?.way
    for(const s of signals)for(const arm of s.arms||[]){
      const q=arm.line;if(!q||Math.abs(q.x-a[0])>len+60||Math.abs(q.z-a[1])>len+60||dx*q.hx+dz*q.hz<.7)continue
      const t=(q.x-a[0])*q.hx+(q.z-a[1])*q.hz,go=dx*q.hx+dz*q.hz,d=t/go
      if(d<0||d>=len)continue
      const x=a[0]+dx*d,z=a[1]+dz*d,off=(x-q.x)*-q.hz+(z-q.z)*q.hx
      if(off<q.lo-7||off>q.hi+7)continue
      put('lights',run+d,x,z,{signal:s,arm})
    }
    // Two boxes at one place, one for each way, are one camera.
    for(const c of cams)if(passes(c,...a,...b)){
      const s=run+(c.x-a[0])*dx+(c.z-a[1])*dz-CAMERA.lead
      if(!out.some(o=>o.kind==='camera'&&Math.abs(o.s-s)<40))put('camera',s,a[0]+dx*(s-run),a[1]+dz*(s-run),{limit:c.limit||null})
    }
    if(!road?.bridge&&!road?.passage)for(const line of rails)for(let k=1;k<line.length;k++){
      const [u,v]=line[k];if(Math.abs(u-a[0])>len+400||Math.abs(v-a[1])>len+400)continue
      const t=cross(a,b,line[k-1],line[k]);if(t===null)continue
      const x=a[0]+dx*len*t,z=a[1]+dz*len*t
      if(level(x,z)&&!out.some(o=>o.kind==='rail'&&Math.hypot(o.x-x,o.z-z)<40))put('rail',run+len*t,x,z)
    }
    run+=len
  }
  return out.sort((a,b)=>a.s-b.s)
}

// ---- When to say it. The speed (m/s) a bend is taken at with ease, and the seconds a call wants: to be said (2),
// to be understood (1.2) and to brake at an easy 5 m/s² down to that speed.
export const easy=r=>Math.sqrt(5*r)
const target=o=>o.kind==='bend'?easy(o.r):o.kind==='turn'||o.kind==='tee'?6.5:o.kind==='ring'?7.5:o.kind==='end'||o.kind==='red'?0:o.kind==='camera'&&o.limit?o.limit/3.6:Infinity
export const lead=(o,v)=>3.2+Math.max(0,v-target(o))/5*(v>0?(v+Math.min(v,target(o)))/2/v:0)+(o.kind==='turn'?1:0)
// Whether a thing is worth a word at this speed: a slight bend is not, when it is driven as if it were straight.
export function worth(o,v){
  if(v<2)return false
  if(o.kind==='bend')return o.sharp>=3||v*v/o.r>(o.sharp===2?1.1:1.6)
  return true
}
const rank={end:6,tee:5,turn:5,ring:5,rail:5,red:5,camera:4,bend:3,arrive:3,lights:2,bridge:1,junction:0}
export const rankOf=o=>rank[o.kind]+(o.kind==='bend'?o.sharp-2:0)
const same=(a,b)=>a.kind===b.kind&&(!a.dir||!b.dir||a.dir===b.dir)&&Math.hypot(a.x-b.x,a.z-b.z)<(a.kind==='bend'?28:a.kind==='junction'?22:16)
// The next call to make, out of what is ahead: due by the seconds left, not said before (said: the calls made, each with
// its place), the weightiest first. {o, also}: also is the bend that comes right behind it the other way.
export function nextCall(list,v,said=[]){
  let best=null
  for(const o of list){
    if(o.s<Math.max(1,v*.9)||!worth(o,v)||o.s/v>lead(o,v)||said.some(q=>same(q,o)))continue
    if(!best||rankOf(o)>rankOf(best))best=o
  }
  if(!best)return null
  const also=best.kind==='bend'&&list.find(o=>o.kind==='bend'&&o.dir!==best.dir&&o.s>best.s&&o.sharp>1&&best.sharp>1&&o.s-best.end<Math.max(12,1.6*v))||null
  return {o:best,also}
}
// The group of lines for a call (codriver-lines.js).
export function callName(o,also=null){
  if(o.kind==='bend')return also?o.dir+'-'+also.dir:o.dir+'.'+o.sharp
  if(o.kind==='turn')return 'turn.'+o.dir
  if(o.kind==='ring')return o.exit>=1&&o.exit<=4?'ring.'+o.exit:'ring'
  return o.kind==='camera'&&o.fast?'camera.fast':o.kind
}
