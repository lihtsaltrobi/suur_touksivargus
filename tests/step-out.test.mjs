// B2136: the traffic and the people on foot where no zebra is: a walker looks before it steps on the road, the cars stop for one
// who is out on it, and queues and junctions do not lock (step-out-rules.js, road-art.js, spacing.js). The real ticks on streets
// of their own, as city.js drive() runs them.
import test from 'node:test'
import assert from 'node:assert/strict'

const root=process.env.ROOT_PUBLIC||'../public/'
const {T}=await import(root+'art.js')
const {joinStreets}=await import(root+'tile-prep-rules.js')
const {roads}=await import(root+'road-art.js')
const {finish}=await import(root+'build-steps.js')
const {trafficObstacles}=await import(root+'spacing.js')
const {lights}=await import(root+'signals.js')
const {turns}=await import(root+'traffic-turns.js')
const {hulls}=await import(root+'thing-rules.js')
const {faults}=await import(root+'tile-guard.js')
const {share}=await import(root+'game.js')
const {sirenClaims}=await import(root+'signals-rules.js')
const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:9}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>{},set:(o,k,v)=>(o[k]=v,true)})
const element=()=>({style:{},hidden:false,classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},addEventListener(){},getContext:()=>pen,width:1,height:1})
globalThis.document??={createElement:element,createElementNS:element,body:element(),addEventListener(){}}
globalThis.window??={addEventListener(){}}
globalThis.innerWidth??=1280;globalThis.innerHeight??=720

const DT=1/20,X0=900,Z0=300
// A street 7 m wide through a tile with two more across it: four corners each, and no zebra anywhere.
function world({mover=null}={}){
  const line=(a,b)=>Array.from({length:31},(_,i)=>[a[0]+(b[0]-a[0])*i/30,a[1]+(b[1]-a[1])*i/30]),way=(l,name,highway,noise)=>({line:l,width:7,name,surface:'asphalt',noise,highway})
  const ways=[way(line([X0-600,Z0],[X0+600,Z0]),'Proovi','secondary',72)]
  for(const x of [-80,80])ways.push(way(line([X0+x,Z0-600],[X0+x,Z0+600]),'Risti '+x,'residential',68))
  const t={x:X0,z:Z0,...joinStreets(ways,3,[],[X0,Z0]),crossings:[],blocks:[],solids:[],lids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],keep:[],
    areas:[],ponds:[],rails:[],trams:[],stops:[],decks:[],places:[],signs:[],lots:[],details:[],standing:[],addresses:[],names:[],g:new T.Group(),dynamic:new T.Group(),initial:true}
  const walls={version:1,left:9,turn:()=>true,stale:()=>true,free:()=>true,along:()=>()=>false,raised:{of:()=>1}}
  try{finish(roads(t,()=>0,new Set(),new Map(),walls,()=>false))}catch(e){if(!/street-side/.test(e.stack))throw e}
  assert.deepEqual(faults,[]);t.yields=[];t.crossWalks=[] // the zebras a junction gets by itself: none here
  const tiles=new Map([[0,t]]),me={x:X0,y:.08,z:Z0-20,a:0,speed:0,fall:0,room:'city'},about={walkers:[],cars:[]},obstacles=[],pool=[],fails=[]
  const W={t,time:1000,horns:0,obstacles},traffic=turns((_,e)=>fails.push(e)),net={now:()=>W.time*1000,epoch:0}
  share({p:me,w:{p:me,stats:{health:100},net,wanted:0,others:[]},net,town:{tiles,height:()=>0,street:()=>'Proovi',seen:()=>true}})
  W.step=(n=1)=>{for(;n>0;n--){
    W.time+=DT;obstacles.length=0
    trafficObstacles(obstacles,pool,[],tiles.values())
    const boxes=[];mover?.(W,obstacles,boxes)
    lights(tiles,W.time,obstacles,boxes,()=>720,false)
    traffic.next(50,about,true,W.time,0,me.x,me.z)
    traffic.run(t,W.time,me.x,me.z,obstacles,()=>W.horns++,boxes,[me],about)
    W.each?.()
  }if(fails.length)throw fails[0]}
  return W
}
const reachTo=(x,z,a,wide,long,px,pz)=>{const dx=px-x,dz=pz-z;return Math.hypot(Math.max(0,Math.abs(-dx*Math.sin(a)-dz*Math.cos(a))-long/2),Math.max(0,Math.abs(dx*Math.cos(a)-dz*Math.sin(a))-wide/2))}
// Which side of each street's middle somebody is on.
const sides=q=>(q.z>Z0?1:0)+(q.x>X0-80?2:0)+(q.x>X0+80?4:0)
// Watches `secs`: moving cars that touch somebody, how the traffic goes, how often a street's middle is crossed, the longest wait at a kerb.
function watch(W,secs,bodies=()=>[]){
  const out={hits:[],moved:0,seen:0,crossed:0,stood:0,wait:0,hitBy:[]},touching=new Set(),was=new Map(),still=new Map(),waits=new Map()
  W.each=()=>{
    const cars=W.t.cars.filter(c=>c.actor.position.y>-50)
    for(const c of cars){
      out.seen++;if(c.speed>.3){out.moved+=c.speed;still.delete(c)}else{const s=(still.get(c)||0)+DT;still.set(c,s);out.stood=Math.max(out.stood,s)}
    }
    const more=bodies(W)
    for(const w of W.t.walkers){
      const q=w.actor.position;if(q.y<-50)continue
      const on=sides(q);if(was.has(w)&&was.get(w)!==on)out.crossed++;was.set(w,on)
      const h=waits.get(w);if(h&&Math.hypot(h.x-q.x,h.z-q.z)<.2)out.wait=Math.max(out.wait,W.time-h.t);else waits.set(w,{x:q.x,z:q.z,t:W.time})
      for(const c of cars){
        const p=c.actor.position;if(Math.abs(p.x-q.x)>9||Math.abs(p.z-q.z)>9)continue
        const [wide,long]=hulls[c.type]?.size||[1.95,4.5],k=w.id+'|'+c.id,d=reachTo(p.x,p.z,c.actor.rotation.y,wide,long,q.x,q.z)
        if(d<.2){if(!touching.has(k)){touching.add(k);if(c.speed>.3)out.hits.push([W.time.toFixed(1),w.id,c.id,c.type,c.speed.toFixed(1),q.x.toFixed(1),q.z.toFixed(1)].join(' '))}}else if(d>.5)touching.delete(k)
      }
      for(const b of more){const k=w.id+b.id;if(reachTo(b.x,b.z,b.a,b.wide,b.long,q.x,q.z)<.2){if(!touching.has(k)){touching.add(k);out.hitBy.push([W.time.toFixed(1),w.id,q.x.toFixed(1),q.z.toFixed(1)].join(' '))}}else touching.delete(k)}
    }
  }
  W.step(Math.round(secs/DT));W.each=null
  out.mean=out.moved/out.seen
  return out
}
test('B2136: 15 minutes at junctions without a zebra: nobody walks into a moving car, people get over and the traffic flows',()=>{
  const W=world();W.step(200)
  const r=watch(W,900),say=JSON.stringify({...r,hits:r.hits.length?r.hits:0})
  if(process.env.SAY)console.log(say)
  assert.deepEqual(r.hits,[],say)
  assert.ok(r.crossed>45,'they do cross: '+say);assert.ok(r.wait<60,'nobody waits for good: '+say)
  assert.ok(r.mean>4,'the traffic flows: '+say);assert.ok(r.stood<90,'and stands nowhere for long: '+say)
})
// Two vehicles that wait for nobody go to and fro along the street, 12 m/s: a bus with the claims buses.js makes, a chase car with its siren.
const passing=kind=>{
  const at={id:kind,x:0,z:Z0+1.7,a:-Math.PI/2,wide:kind==='bus'?2.55:1.9,long:kind==='bus'?12:4.6}
  const mover=(W,obstacles)=>{
    const east=Math.floor(W.time/50)%2===0,s=(W.time%50)*12-300
    at.x=X0+(east?s:-s);at.z=Z0+(east?1.7:-1.7);at.a=east?-Math.PI/2:Math.PI/2
    if(kind==='bus'){
      for(const d of [-3.6,0,3.6])obstacles.push({x:at.x+d,y:0,z:at.z,a:at.a,ride:true,flow:true,hard:true,type:'Van',pace:12})
      for(let d=7.5;d<36;d+=3)obstacles.push({x:at.x+(east?d:-d),y:0,z:at.z,a:at.a,ride:true,hard:true,claim:true,half:1.3})
    }else obstacles.push(...sirenClaims(at.x,0,at.z,at.a))
  }
  return {at,mover}
}
for(const kind of ['bus','chase car'])test('B2136: people let a '+kind+' by, which does not stop for them',()=>{
  const {at,mover}=passing(kind),W=world({mover});W.step(200)
  const r=watch(W,600,()=>[at]);if(process.env.SAY)console.log(kind,JSON.stringify(r))
  assert.deepEqual(r.hitBy,[]);assert.deepEqual(r.hits,[]);assert.ok(r.crossed>25);assert.ok(r.mean>4)
})
