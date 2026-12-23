// B1790: many calls of each kind on the bundled map, as they were before (police.js arrivalSpot, rescue-rules.js start and
// a straight run at the target) and as callout-rules.js plays them: how far the home is, how far from the player the
// vehicle appears, whether anybody saw it appear, and when it is there. Ground flat, no traffic, players standing.
//   OFFLINE=1 node dev/callout-check.mjs [--calls 150] [--log calls.csv] [--seed 1]
import {writeFileSync} from 'node:fs'
import {data,ruralTiles,depots} from '../server/geo.mjs'
import {graphOf} from '../public/couriers-rules.js'
import {approach,lineOfSight} from '../public/police.js'
import {lead} from '../public/rescue-rules.js'
import {fair} from '../public/pursuit-rules.js'
import {homeOf,nearestOf} from '../public/depot-rules.js'
import {units,drivable,enter,offRoad,paced,homeward,tripOf,eyeOf,blocked,lengthOf,shorter} from '../public/callout-rules.js'
import {headingTo} from '../public/facing.js'
import {inside} from '../public/shapes.js'

// ---- As it was before B1790.
function arrivalSpot(ways,player,walls,ok=null){
  const fx=-Math.sin(player.a||0),fz=-Math.cos(player.a||0),eye={x:player.x,y:player.y||0,z:player.z}
  let best=null,score=Infinity
  for(const {line,width} of ways){
    if(width<3)continue
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
      for(let d=0;d<=len;d+=6){
        const X=x+(u-x)*d/len,Z=z+(v-z)*d/len,away=Math.hypot(X-player.x,Z-player.z)
        if(away<25||away>80||Math.abs(away-40)>=score)continue
        if(ok&&!ok(X,Z)||walls.some(b=>inside(b,X,Z,.6)))continue
        const ahead=((X-player.x)*fx+(Z-player.z)*fz)/away
        const s=Math.abs(away-40)+(lineOfSight({x:X,y:eye.y,z:Z},eye,walls)?ahead>.3?1000:100:0)
        if(s<score){best=[X,Z];score=s}
      }
    }
  }
  return best||[player.x-fx*45,player.z-fz*45]
}
function start(ways,fx,fz,clear){
  let best=null,score=Infinity
  for(const {line,width} of ways){
    if(!(width>=3))continue
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
      for(let d=0;d<=len;d+=6){
        const X=x+(u-x)*d/(len||1),Z=z+(v-z)*d/(len||1),away=Math.hypot(X-fx,Z-fz),s=Math.abs(away-40)
        if(away<20||away>70||s>=score||!clear(X,Z))continue
        best=[X,Z];score=s
      }
    }
  }
  return best
}
const dispatch=6

const args=process.argv.slice(2),opt=(k,d)=>{const i=args.indexOf('--'+k);return i<0?d:args[i+1]}
const CALLS=+opt('calls',150),homes=depots.map(homeOf)
let seed=+opt('seed',1);const rnd=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const tiles=new Map(),tile=async(i,j)=>{const k=i+','+j;if(!tiles.has(k)){if(tiles.size>400)tiles.clear();tiles.set(k,await data('tile',i,j))}return tiles.get(k)}
async function around(x,z){
  const i=Math.round(x/300),j=Math.round(z/300),ways=[],walls=[]
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const t=await tile(u,v);ways.push(...t.ways||[])
    for(const b of t.blocks||[]){if(!(b.h>0))continue;const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1]);walls.push({line:b.line,holes:b.holes,h:b.h,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})}
  }
  return {ways,walls,mid:(await tile(i,j)).ways||[],g:graphOf(ways.filter(drivable))}
}
// Seen, asked more finely than the rules do: eleven points of its box, a ray every 20 cm, and the picture's true width
// for this player (46° to a side at 16:9); for the others a camera that may be turned up to 60°.
function sees(v,q,u,walls){
  const eye=eyeOf(v),half=(v.me?46:60)*Math.PI/180,s=Math.sin(q.a),c=Math.cos(q.a)
  if(Math.hypot(q.x-eye.x,q.z-eye.z)>365+u.half)return false
  const near=walls.filter(b=>b.maxX>Math.min(eye.x,q.x)-6&&b.minX<Math.max(eye.x,q.x)+6&&b.maxZ>Math.min(eye.z,q.z)-6&&b.minZ<Math.max(eye.z,q.z)+6)
  for(const a of [-1,-.5,0,.5,1])for(const w of a?[-1,1]:[0]){
    const o={x:q.x+w*u.wide*c-a*u.half*s,y:u.high,z:q.z-w*u.wide*s-a*u.half*c},dx=o.x-eye.x,dz=o.z-eye.z,d=Math.hypot(dx,dz)
    if((-dx*Math.sin(v.a)-dz*Math.cos(v.a))<Math.cos(half)*d)continue
    let shut=false;const n=Math.ceil(d/.2)
    for(let i=1;i<n&&!shut;i++){const f=i/n;shut=near.some(b=>b.h>eye.y+(o.y-eye.y)*f&&inside(b,eye.x+dx*f,eye.z+dz*f,0))}
    if(!shut)return true
  }
  return false
}
function before(kind,p,target,m){
  const walls=m.walls.filter(b=>b.maxX>target.x-120&&b.minX<target.x+120&&b.maxZ>target.z-120&&b.minZ<target.z+120),y=1.2
  let at,v,stop,most
  if(kind==='fire'){at=start(m.mid,target.x,target.z,(x,z)=>lineOfSight({x,y,z},{x:target.x,y,z:target.z},walls))||arrivalSpot(m.mid,{x:target.x,z:target.z,y,a:Math.atan2(target.x-p.x,target.z-p.z)},walls);[v,stop,most]=[11,8.5,25]}
  if(kind==='ambulance'){at=arrivalSpot(m.mid,p,walls);[v,stop,most]=[12,4,5]}
  if(kind==='squad'){at=arrivalSpot(m.mid,p,walls);[v,stop,most]=[14,9,10]}
  if(kind==='patrol'){at=arrivalSpot(m.mid,p,walls,(x,z)=>fair(p,x,z,15));[v,stop,most]=[4.6,1.4,40]}
  const q={x:at[0],z:at[1]},dt=.05;let t=0
  const first={x:q.x,z:q.z,a:headingTo(q,target)}
  while(Math.hypot(q.x-target.x,q.z-target.z)>stop&&t<most){approach(q,headingTo(q,target),Math.min(Math.hypot(q.x-target.x,q.z-target.z),dt*v),walls);t+=dt}
  return {at:first,t:(kind==='fire'?dispatch:0)+t+(kind==='squad'?8/5:0)}
}
const log=['place,kind,home_m,player_m,where,side,hidden,seen,before_seen,before_s,after_s,drive_m,ms']
const sum={}
async function call(place,x,z){
  const m=await around(x,z);if(!m.g.edges.length)return false
  for(const kind of ['fire','ambulance','squad','patrol']){
    const a=rnd()*6.283,p={x,y:0,z,a,me:true,half:52*Math.PI/180};let target=p
    if(kind==='fire'){
      const e=m.g.edges.filter(e=>{const d=Math.hypot(e.a[0]-x,e.a[1]-z);return e.way.width>=4&&d>8&&d<60})[Math.floor(rnd()*5)]
      if(!e)continue
      target={x:e.a[0],y:0,z:e.a[1]};p.a=headingTo(p,target)+(rnd()-.5)*1.2 // it watches the fire
    }
    const others=Array.from({length:Math.floor(rnd()*3)},()=>({x:x+(rnd()-.5)*140,y:0,z:z+(rnd()-.5)*140,a:rnd()*6.283})).filter(q=>!m.walls.some(b=>inside(b,q.x,q.z,.5)))
    const viewers=[p,...others],u=units[kind],home=nearestOf(homes,kind==='squad'||kind==='patrol'?'police':kind,target.x,target.z)
    const old=before(kind,p,target,m),t0=performance.now()
    const free=(x,z)=>!m.walls.some(b=>inside(b,x,z,.3))
    const o={unit:u,target,home,viewers,walls:m.walls,free,ok:kind==='patrol'?(x,z)=>fair(p,x,z,15):null};let c=enter(m.g,o)
    if(!c){const s=offRoad({...o,free:u===units.fire||u===units.ambulance?free:null});if(s)c={line:shorter([[s.x,s.z],[target.x,target.z]],u.stop),from:'field',side:true,hidden:s.hidden}}
    const ms=performance.now()-t0
    const s=sum[place+' '+kind]??={n:0,none:0,seen:0,before_seen:0,own:0,field:0,other:0,by:{},home:[],far:[],t0:[],t1:[],ms:[],back:0}
    s.n++;s.home.push(Math.hypot(home.x-target.x,home.z-target.z));s.t0.push(old.t);s.ms.push(ms)
    const oldSeen=viewers.some(v=>sees(v,old.at,u,m.walls));s.before_seen+=oldSeen
    if(!c){s.none++;log.push([place,kind,s.home.at(-1).toFixed(0),'','none','','','',+oldSeen,old.t.toFixed(1),'','',ms.toFixed(1)].join());continue}
    const trip=tripOf(c.line,paced(c.line,u,u.time,c.from==='home'),{rest:c.from==='home',half:u.half}),q=trip.at(0,{})
    const seen=c.from!=='home'&&viewers.some(v=>sees(v,q,u,m.walls)),far=Math.hypot(q.x-p.x,q.z-p.z)
    const end=trip.at(trip.seconds,{}),left=Math.hypot(end.x-target.x,end.z-target.z)
    const t=kind==='fire'?lead+trip.seconds:kind==='squad'?trip.seconds+Math.max(0,left-1)/5:kind==='patrol'?trip.seconds+Math.max(0,left-1.4)/4.6:Math.min(5,trip.seconds)
    s.t1.push(t);s.far.push(far);s.seen+=seen;s.own+=c.from==='home';s.field+=c.from==='field';s.other+=!c.side;s.by[c.hidden]=(s.by[c.hidden]||0)+1
    if(homeward(m.g,{from:end,home}))s.back++
    log.push([place,kind,s.home.at(-1).toFixed(0),far.toFixed(0),c.from,+c.side,c.hidden,+seen,+oldSeen,old.t.toFixed(1),t.toFixed(1),lengthOf(c.line).toFixed(0),ms.toFixed(1)].join())
  }
  return true
}
const q=(l,f)=>{const s=l.slice().sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.floor(s.length*f))]:NaN}
const centre={Tallinn:[[0,0],6000],Tartu:[[118000,115500],3000]},rural=ruralTiles()
for(const place of ['Tallinn','Tartu','countryside'])for(let n=0,tries=0;n<CALLS&&tries<CALLS*20;tries++){
  let i,j
  if(place==='countryside')[i,j]=rural[Math.floor(rnd()*rural.length)].split(',').map(Number)
  else{const [[x,z],r]=centre[place],a=rnd()*6.283,d=Math.sqrt(rnd())*r;i=Math.round((x+Math.cos(a)*d)/300);j=Math.round((z+Math.sin(a)*d)/300)}
  const ways=((await tile(i,j)).ways||[]).filter(w=>w.width>=4&&!w.bridge&&!w.tunnel);if(!ways.length)continue
  const w=ways[Math.floor(rnd()*ways.length)],k=1+Math.floor(rnd()*(w.line.length-1)),f=rnd(),[a,b]=[w.line[k-1],w.line[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=(rnd()<.5?-1:1)*(w.width/2+1)
  if(await call(place,a[0]+(b[0]-a[0])*f-(b[1]-a[1])/l*s,a[1]+(b[1]-a[1])*f+(b[0]-a[0])/l*s))n++
}
const r=(l,d=1)=>[.1,.5,.9].map(f=>q(l,f).toFixed(d)).join('/')
console.log('p10/median/p90. home: metres to the nearest home; appears: metres from the player; seen before → after; seconds until it is there')
for(const [k,s] of Object.entries(sum))console.log(k.padEnd(22),'calls',s.n,'home',r(s.home,0),'appears',r(s.far,0),'seen',s.before_seen,'→',s.seen,'s',r(s.t0),'→',r(s.t1),'own yard',s.own,'off the road',s.field,'other side',s.other,JSON.stringify(s.by),'none',s.none,'way back',s.back,'ms',r(s.ms))
if(opt('log'))writeFileSync(opt('log'),log.join('\n')+'\n')
process.exit(0)
