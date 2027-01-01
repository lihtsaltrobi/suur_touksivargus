// B2337: the traffic of nine tiles run by itself in node, with the game's own steps (road-art.js, spacing.js, signals.js) and the trailers of the
// lorries, some minutes in seconds: how long anybody stands, and how long one body is in another. No buses, no ground, no houses.
//   node dev/jam-sim.mjs [--strict] [--works 0] [--root .] [--at muuga,kristiine | x,z] [--minutes 10] [--hour 17] [--starts 2] [--look 0] [--list 4] [--why]
// --look: the player looks at everything within so many metres of the middle, so nobody goes from the road there (0: nowhere). --why: what holds
// up each car that has stood for 20 s, other than behind a queue or at a light. --root: another checkout, to measure before and after.
import {parseArgs} from 'node:util'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {places} from './jam-places.mjs'
process.env.OFFLINE??='1'
const {values:o}=parseArgs({options:{root:{type:'string',default:'.'},at:{type:'string',default:'muuga'},minutes:{type:'string',default:'10'},hour:{type:'string',default:'17'},starts:{type:'string',default:'2'},look:{type:'string',default:'0'},why:{type:'boolean'},strict:{type:'boolean'},works:{type:'string',default:'0'},list:{type:'string',default:'4'},radius:{type:'string',default:'220'}}})
const from=f=>import(pathToFileURL(resolve(o.root,f)).href),{specOf,slip,spun}=await import('../public/drive-rules.js')
const LEAP=.3 // --strict (B2388): ends with 1 where anybody's rear axle went this many metres sideways in one step: nobody's wheels do that
let bad=0 // --works: so many holes in the street, fenced off as street-events.js has them, nearest to the middle first; who touches one is counted
const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:9}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
const element=()=>({dataset:{},style:{},hidden:false,classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},addEventListener(){},getContext:()=>pen,width:1,height:1})
const {data}=await from('server/geo.mjs'),{T}=await from('public/art.js'),{joinStreets}=await from('public/tile-prep-rules.js'),{roads}=await from('public/road-art.js'),{finish}=await from('public/build-steps.js')
const {trafficObstacles,clearance}=await from('public/spacing.js'),{lights}=await from('public/signals.js'),{turns}=await from('public/traffic-turns.js'),{density,close}=await from('public/jams-rules.js')
const {heavy}=await from('public/trucks-rules.js'),{hulls}=await from('public/thing-rules.js'),{tow,follow,boxOf,pieces,paints}=await from('public/trucks-rules.js'),{share}=await from('public/game.js')
globalThis.document??={createElement:element,createElementNS:element,body:element(),addEventListener(){}};globalThis.window??={addEventListener(){}};globalThis.innerWidth??=1280;globalThis.innerHeight??=720
const DT=1/20,minutes=+o.hour*60
async function build(i,j){
  const d=await data('tile',i,j),x=i*300,z=j*300
  const t={x,z,...d,...joinStreets([...d.ways,...d.reach||[]],d.ways.length,d.beyond||[],[x,z]),blocks:[],solids:[],lids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],keep:[],
    areas:[],ponds:[],rails:[],trams:[],stops:[],decks:[],places:[],signs:d.signs||[],lots:[],details:[],standing:[],addresses:[],names:[],crossings:d.crossings||[],g:new T.Group(),dynamic:new T.Group(),initial:true}
  return t
}
// How deep two bodies are in one another, m: 0 when they are not.
const depth=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,cos=Math.abs(p.ux*q.ux+p.uz*q.uz),sin=Math.abs(p.ux*q.uz-p.uz*q.ux);let d=Infinity
  for(const [a,b] of [[p,q],[q,p]])d=Math.min(d,a.l+b.l*cos+b.w*sin-Math.abs(dx*a.ux+dz*a.uz),a.w+b.l*sin+b.w*cos-Math.abs(dx*a.uz-dz*a.ux))
  return Math.max(0,d)}
const DEEP=.15,FEW=5 // --strict: deeper than DEEP m in one another for more than FEW steps is a fault; a blow may press two together for a moment
const apart=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,cos=Math.abs(p.ux*q.ux+p.uz*q.uz),sin=Math.abs(p.ux*q.uz-p.uz*q.ux);for(const [a,b] of [[p,q],[q,p]]){if(Math.abs(dx*a.ux+dz*a.uz)>a.l+b.l*cos+b.w*sin||Math.abs(dx*a.uz-dz*a.ux)>a.w+b.w*cos+b.l*sin)return true}return false}
const body=(x,z,a,w,l,id,type)=>({x,z,ux:-Math.sin(a),uz:-Math.cos(a),l:l/2-.15,w:w/2-.15,id,type})
async function run(name,[X,Z],start){
  const tiles=new Map(),me={x:X,y:900,z:Z,a:0,speed:0,fall:0,room:'city'},fails=[];let time=start
  const near=q=>+o.look>0&&Math.hypot(q.x-X,q.z-Z)<+o.look,walls={version:1,left:9,turn:()=>true,stale:()=>false,free:()=>true,along:()=>()=>false,plans:{add:steps=>({done:true,way:finish(steps)??null})},raised:{of:()=>1}}
  const town={tiles,height:()=>0,street:()=>'',seen:()=>true,current:(x,z)=>tiles.get(Math.round(x/300)+','+Math.round(z/300))}
  share({p:me,w:{p:me,stats:{health:100},net:{now:()=>time*1000,epoch:0},wanted:0,others:[]},net:{now:()=>time*1000,epoch:0},town})
  const ci=Math.round(X/300),cj=Math.round(Z/300)
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
    const t=await build(i,j);tiles.set(i+','+j,t)
    try{finish(roads(t,()=>0,new Set(),new Map(),walls,near))}catch(e){if(!/street-side/.test(e.stack))throw e}
    t.traffic=t.traffic.filter(f=>f.seated&&!f.seated.walks&&f.seated.is);t.walkers=[]
  }
  const all=[...tiles.values()].flatMap(t=>t.cars),run=turns((_,e)=>{fails.push(e)}),obstacles=[],pool=[],about={walkers:[],cars:[]},held=new Map()
  const works=[]
  if(+o.works){
    const E=await from('public/street-events-rules.js'),spots=[...tiles].flatMap(([k,t])=>E.streetSpots(t.ways,...k.split(',').map(Number))).filter(q=>E.suits('toru',q)).sort((a,b)=>Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z))
    for(const q of spots){
      if(works.length>=+o.works)break
      if(works.some(w=>Math.hypot(w.x-q.x,w.z-q.z)<90))continue
      const ev=E.make('toru',q,0,'proov',works.length%2),b=E.inTheRoad.toru,at=E.toWorld(ev,b.u,b.v,{x:0,z:0});works.push({x:at.x,y:0,z:at.z,a:q.a,ride:true,hard:true,type:'Van',half:b.half,speed:0})
    }
  }
  // The cars out at this hour, as jams.js has them.
  for(const c of all)c.on=c.need==null||c.need<density(minutes,c.cls,false)&&(c.need<1||close(Math.hypot(c.home.x-X,c.home.z-Z),false))
  // A corner of the trailer more than a metre past the kerb: nobody's pavement is as near.
  const streets=[...tiles.values()].flatMap(t=>t.ways.filter(w=>w.width>=4).flatMap(w=>w.line.slice(1).map((q,i)=>[w.line[i],q,w.width/2+1])))
  const grass=b=>[[1,1],[1,-1],[-1,1],[-1,-1]].some(([u,v])=>{
    const x=b.x+b.ux*b.l*u-b.uz*b.w*v,z=b.z+b.uz*b.l*u+b.ux*b.w*v
    return !streets.some(([[a,c],[d,e],w])=>{const dx=d-a,dz=e-c,f=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(a+dx*f-x,c+dz*f-z)<w})
  })
  const S={cars:0,n:0,metres:0,stood:0,queued:0,stands:[],through:0,off:0,tows:0,pairs:new Map(),seen:new Map(),slid:0,leaps:0,worst:0,whose:'',was:new Map(),steps:0,brushed:new Set(),met:new Map(),inside:[]}
  for(let k=0;k<(+o.minutes*60+30)/DT;k++){
    time+=DT;obstacles.length=0;trafficObstacles(obstacles,pool,[],tiles.values())
    const boxes=[]
    for(const c of all)if(tow[c.type]&&!c.off&&c.actor.position.y>-50&&c.actor.position.x<4e5){const q=c.actor.position,s=follow(held.get(c),c.type,q.x,q.z,c.actor.rotation.y);held.set(c,s);obstacles.push(...pieces(c.type,s,q.y));const b=boxOf(c.type,s);boxes.push(body(b.x,b.z,b.a,b.w,b.d,c.id,'haagis '+c.type))}
    obstacles.push(...works)
    lights(tiles,time,obstacles,[],()=>minutes,false);run.next(0,about,false,time,0,X,Z);for(const t of tiles.values())run.run(t,time,X,Z,obstacles,null,[],[],about)
    if(fails.length)throw fails[0]
    // B2388: whether anybody moves as no wheels would take it: its rear axle sideways, or round on the spot.
    if(time-start>30)for(const c of all){
      const q=c.actor.position,a=c.actor.rotation.y,w=S.was.get(c),here=q.y>-50&&Math.hypot(q.x-X,q.z-Z)<+o.radius
      if(here&&w?.on&&Math.hypot(q.x-w.x,q.z-w.z)<8){
        const spec=specOf(c.type),m=Math.max(slip(spec,w.x,w.z,w.a,q.x,q.z,a),spun(spec,w.x,w.z,w.a,q.x,q.z,a)*spec.back)
        S.steps++;if(m>.4*DT)S.slid++;if(m>LEAP)S.leaps++
        if(m>S.worst){S.worst=m;S.whose=c.type+' '+c.id+' at '+q.x.toFixed(0)+','+q.z.toFixed(0)+' after '+(time-start-30).toFixed(1)+' s'}
      }
      if(w){w.x=q.x;w.z=q.z;w.a=a;w.on=here}else S.was.set(c,{x:q.x,z:q.z,a,on:here})
    }
    if(time-start>30){
      const here=all.filter(c=>{const q=c.actor.position;return !c.off&&q.y>-50&&Math.hypot(q.x-X,q.z-Z)<+o.radius}).map(c=>{const q=c.actor.position,[w,l]=hulls[c.type]?.size||[1.95,4.5];return Object.assign(body(q.x,q.z,c.actor.rotation.y,w,l,c.id,c.type),{v:c.wheel?.on?c.wheel.b[4]:c.speed||0,y:q.y,held:c.stuckFor||0})})
      for(let i=0;i<here.length;i++)for(let j=0;j<i;j++){const a=here[i],b=here[j];if(Math.abs(a.x-b.x)>16||Math.abs(a.z-b.z)>16||Math.abs(a.y-b.y)>2)continue
        const d=depth(a,b);if(d<DEEP)continue
        const key=a.id+'|'+b.id;let m=S.met.get(key);if(!m||m.last<k-2)S.met.set(key,m={a:a.type+' '+a.id,b:b.type+' '+b.id,x:+a.x.toFixed(1),z:+a.z.toFixed(1),at:+(time-start-30).toFixed(1),va:+a.v.toFixed(1),vb:+b.v.toFixed(1),turned:+Math.acos(Math.max(-1,Math.min(1,a.ux*b.ux+a.uz*b.uz))).toFixed(2),steps:0,deep:0})
        m.last=k;m.steps++;m.deep=Math.max(m.deep,+d.toFixed(2));if(m.steps===FEW+1)S.inside.push(m)}
    }
    const secs=time-start-30;if(k%(1/DT)||secs<0)continue
    S.n++
    for(const c of all){const q=c.actor.position,s=S.seen.get(c),here=q.y>-50&&Math.hypot(q.x-X,q.z-Z)<+o.radius
      if(!here){if(s?.for>20)S.stands.push(s);S.seen.delete(c);continue}
      S.cars++;const [w,l]=hulls[c.type]?.size||[1.95,4.5];boxes.push(body(q.x,q.z,c.actor.rotation.y,w,l,c.id,c.type))
      if(!s||Math.hypot(q.x-s.x,q.z-s.z)>1){if(s){S.metres+=Math.hypot(q.x-s.x,q.z-s.z);if(s.for>20)S.stands.push(s)}S.seen.set(c,{id:c.id,type:c.type,x:q.x,z:q.z,from:Math.round(secs),for:0,light:0});continue}
      s.for=secs-s.from;if(o.why&&s.for>=20&&!s.told&&!c.queued){s.told=true;const {u}=c.way.now(time),h=c.way.at(u),yaw=h.heading+Math.PI,own=heavy(c.type)?hulls[c.type].size[1]/2+.1:c.type==='Van',fx=-Math.sin(yaw),fz=-Math.cos(yaw),r=v=>+v.toFixed(1);console.log('   ',start,Math.round(secs)+' s',c.type,c.id,'at',r(q.x),r(q.z),'yaw',r(yaw),'aside',r((q.z-h.z)*fx-(q.x-h.x)*fz),'speed',r(c.speed),'\n'+obstacles.map(p=>[p,clearance(q,yaw,own,[p],0,1,c.bend,c.speed)]).filter(([,g])=>g<2).map(([p,g])=>'        '+JSON.stringify({gap:r(g),ahead:r((p.x-q.x)*fx+(p.z-q.z)*fz),right:r((p.z-q.z)*fx-(p.x-q.x)*fz),turned:p.a===undefined?null:r(p.a-yaw),v:r(p.v||0),half:p.half,trailer:p.type,hard:p.hard,stop:p.stop,seat:p.seat,queued:p.queued,bend:p.bend?.on})).join('\n'))}if(c.queued)s.light++;if(s.for>3)c.queued?S.queued++:S.stood++;s.end=c.way.seconds-c.way.now(time).u<6.2&&!!c.way.spot
    }
    for(const w of works)for(const b of boxes)if(!apart(b,body(w.x,w.z,w.a,1.9,7.4,'aed','aed')))S.brushed.add(b.type+' '+b.id+' at '+w.x.toFixed(0)+','+w.z.toFixed(0))
    for(const b of boxes)if(/^haagis/.test(b.type)&&Math.hypot(b.x-X,b.z-Z)<+o.radius){S.tows++;if(grass(b))S.off++}
    for(let a=0;a<boxes.length;a++)for(let b=0;b<a;b++)if(boxes[a].id!==boxes[b].id&&Math.hypot(boxes[a].x-X,boxes[a].z-Z)<+o.radius&&Math.abs(boxes[a].x-boxes[b].x)<20&&!apart(boxes[a],boxes[b])){S.through++;const key=boxes[a].id+'|'+boxes[b].id;const r=S.pairs.get(key)||{a:boxes[a].type+' '+boxes[a].id,b:boxes[b].type+' '+boxes[b].id,x:Math.round(boxes[a].x),z:Math.round(boxes[a].z),from:Math.round(secs),secs:0};r.secs++;S.pairs.set(key,r)}
  }
  for(const s of S.seen.values())if(s.for>20)S.stands.push(s)
  return S
}
for(const name of /^-?[\d.]+,/.test(o.at)?[o.at]:o.at.split(',')){
  const at=places[name]||name.split(',').map(Number),sum={cars:0,n:0,metres:0,stood:0,queued:0,through:0,off:0,tows:0,slid:0,leaps:0,steps:0,worst:0,whose:'',stands:[],pairs:[],brushed:[],inside:[]}
  for(let k=0;k<+o.starts;k++){const s=await run(name,at,1000+k*777);for(const f of ['cars','n','metres','stood','queued','through','off','tows','slid','leaps','steps'])sum[f]+=s[f];if(s.worst>sum.worst){sum.worst=s.worst;sum.whose=s.whose}sum.stands.push(...s.stands);sum.brushed.push(...s.brushed);sum.inside.push(...s.inside);sum.pairs.push(...s.pairs.values())}
  const free=sum.stands.filter(s=>s.light<s.for*.5),top=l=>Math.round(Math.max(0,...l.map(s=>s.for)))
  console.log(name.padEnd(10),'cars',(sum.cars/sum.n).toFixed(1).padStart(5),' km/h',(sum.metres/sum.cars*3.6).toFixed(1).padStart(5),' stood %',(100*sum.stood/sum.cars).toFixed(1).padStart(5),' in a queue %',(100*sum.queued/sum.cars).toFixed(1).padStart(5),' longest s',String(top(free)).padStart(4),' in a queue',String(top(sum.stands)).padStart(4),' over 60 s',String(sum.stands.filter(s=>s.for>60).length).padStart(3),' one in another s',sum.through,'pairs',sum.pairs.length,'with a trailer',sum.pairs.filter(q=>/haagis/.test(q.a+q.b)).reduce((n,q)=>n+q.secs,0),' trailer past the kerb %',(100*sum.off/sum.tows).toFixed(1),' sideways %',(100*sum.slid/sum.steps).toFixed(2),'leaps',sum.leaps,'worst m',sum.worst.toFixed(2),sum.whose)
  for(const s of sum.stands.sort((a,b)=>b.for-a.for).slice(0,+o.list))console.log('    ',s.type,s.id,'at',s.x.toFixed(0)+','+s.z.toFixed(0),'from',s.from,'for',s.for.toFixed(0),'queued',s.light,s.end?'at the end of its road':'')
  for(const q of sum.pairs.sort((a,b)=>b.secs-a.secs).slice(0,+o.list))console.log('     in one another',JSON.stringify(q))
  console.log('     in one another for more than',FEW,'steps:',sum.inside.length,' longest s',(Math.max(0,...sum.inside.map(m=>m.steps))*DT).toFixed(1),' deepest m',Math.max(0,...sum.inside.map(m=>m.deep)))
  for(const m of sum.inside.sort((a,b)=>b.steps-a.steps).slice(0,+o.list))console.log('      ',JSON.stringify(m))
  if(+o.works)console.log('     into the fences:',sum.brushed.length,sum.brushed.join(' | '))
  if(sum.leaps||sum.inside.length||100*sum.slid/sum.steps>.02||sum.steps<1000)bad=1
}
process.exit(o.strict?bad:0)
