import {pondSteps} from './sea.js'
// B986: a tile's streets from city.js: stand-in houses, the road surface, scooters, traffic, walkers and
// their animals, signs and verges.
import {part,steps,saved,fault} from './tile-guard.js'
import {streetSide} from './street-side.js' // B1982
import {stepNpc,poseDue} from './npc-motion.js'
import {lie as groundLie,settle as easeTilt} from './ground-contact-rules.js'
import {standing,lying,slackAt} from './standing.js'
import {seat,myTurn,AFAR,DEEPLY,DEEP,OFF} from './traffic-turns.js'
import {rate as fleeRate,over as calmed,onward,facing} from './startle-rules.js'
import {scamper} from './animal-fear-rules.js'
import {ways as animalWays,rested as restedFor,resting as restingNow} from './animal-ways-rules.js'
import {swerve,ease as giveEase,every as giveEvery,inWay} from './give-way-rules.js'
import {habit as walkerHabit,shown as habitShown,pose as habitPose,into as restInto,turn as habitTurn} from './walker-habits-rules.js'
import {joins as joinsGroup,outward as awayFromRoad,company as companyOf,pull as companyPull,side as companySide} from './company-rules.js'
import {waterbed} from './sea.js'
import {flareAt} from './street-edge-rules.js' // B1746
import {looks,about as roadSight,decide,leave,evade,BESIDE as roadBeside,SOON as roadSoon,lag as roadLag,fresh as roadWatch,AHEAD as roadAhead,MOST as roadMost,PATIENCE as roadPatience} from './step-out-rules.js' // B2136
import {wheel,place as atWheel,drive,waits,look as lookAbout,ahead as ahead4,abreast,BODIES,roomOn,backFor,meets,met} from './traffic-drive.js' // B2388
import {wrap,free as canBack,V} from './drive-rules.js'
import {pullOver} from './transit-yield.js'
import {beside,CAREFUL,nearbyTraffic,nearbyPeople,talkNear,zebraHolds,clearance,wayOn,sidestep,patience,detour,roomAt,swings,TURNING,ahead} from './spacing.js'
import {nearby} from './rail.js'
import {terrain,crossingsAt} from './streets.js'
import {laying,laid} from './road-mesh.js' // B1982
import {late} from './build-steps.js'
import {mud} from './winter.js'
import {now as today} from './season.js'
import {edgeBetween,walk as route,sampler,onWay,bodywork,country} from './traffic.js'
import {exotics} from './car-mix-rules.js' // B1884
import {wornOf} from './car-wear-rules.js'
import {noteWorn,seatPeople} from './car-shine.js'
import {glassOf} from './car-people-rules.js' // B2426
import {netOf,nearNetOf,ask,roundOf,waysOf,WALK} from './round-job-rules.js'
import {rounds} from './tile-pool.js'
import {tyreEffect} from './tyres.js'
import {animal,animalKind,kinds} from './animals.js'
import {cab} from './taxi.js'
import {taxiPaint} from './bolt-rules.js'
import {patrolCar,patrolPaint,patrolType,radarUnit} from './patrol.js'
import {mupoCar,uniform} from './mupo.js'
import {patrols,uniform as uniformed} from './mupo-rules.js'
import {group,box,vehicle,readyBody,ink,white,walkerSteps} from './art.js'
import {wardrobe,gait} from './crowd.js'
import {isDev,dev} from './devs-rules.js'
import {visitor,stride,scarf} from './valka-rules.js'
import {walkers as crowdOn,busy as tileBusy,finn as finnish,dress as finnLook,inParnu} from './parnu-rules.js'
import {spot as busyAt,peak,walkersFor,extraFor} from './throng-rules.js'
import {crowd} from './throng.js'
import {G} from './game.js'
import {planLater,rests,RESTFAR} from './lod-rules.js'
import {archLot,place as archSite} from './song-arch.js'
import {covered} from './balta.js'
import {stub} from './loco.js'
import {gap as ritaGap} from './rita-rules.js'
import {onLot as puhvetYard} from './puhvet-rules.js'
import {onSquare} from './jogeva-rules.js'
import {covers as onLandmark} from './landmark-rules.js'
import {rings,parkable} from './parking.js'
import {fillers} from './roadway.js'
import {hulls} from './thing-rules.js'
import {load,heavy,tow} from './trucks-rules.js'
import {turnsOf,goLong,letGo,clearOfTurn} from './long-turn.js'
import {mount,parkedAs} from './cycle-rules.js'
import {roll} from './cycle-pose.js'
import {solid,inside,distance,anyAt,anyNear} from './shapes.js'
import {kept} from './clearings.js'
import {onTrack} from './track-way.js' // B2139
import {carsOn} from './busy-rules.js'
import {live as outside,keen} from './weather-npc-rules.js'
import {HEAR} from './accident-rules.js'
import {lightArt} from './jams-art.js'
import {settle as settleLights} from './signal-places-rules.js'
import {plan as crossingPlan,zebraAt} from './crossings-rules.js'
import {walkerWaysOf,storey} from './walker-ways-rules.js'
import {waysBelow,covered as underStreet,below,aisle,climbing} from './vabaduse-rules.js' // B2067
import {climbing as onViruSteps} from './viru-gate-rules.js' // B2142
import {stairAt} from './stairs-rules.js' // B2157
import {signArt} from './crossing-signs.js'
import {streetAt,scootersAt,peopleAt} from './place-rules.js' // B2264
import {junctionSigning} from './signs-rules.js'
import {hasRadar} from './speed-checks-rules.js'
import {bendsOn} from './curve-rules.js'
import {roadClass,rushCars,need as needOf,extraFor as rushFor,roomFor,STRETCH,allot,follow,react,stuck as stuckAt,halted,IMPATIENT,impatientGap,stopping} from './jams-rules.js'
import {driver,phone,wander} from './drivers-rules.js'
import {laneIndex,steer,settle,mayGoRound,sideFree,mover,moving,crawl,blinkAs} from './overtake.js'
import {grip} from './traffic-drive.js'
import {between,phaseAt,approach,close as closeIn,HID,LEFT,RIGHT} from './shared-cars-rules.js' // B1921
import {harbourNear,harbourWay} from './ferry-harbour-data.js' // B2320

const paint=[0xf1bd73,0xffe6b9,0xed9276,0xabcfbe,0xffdba0,0xacc7d6]
function house(tile,x,z,a,w,d,h,seed){
  const y=terrain(tile,x,z)
  const g=group(tile.g,x,y,z,a)
  const building=solid(x,z,w,d,y+h,a)
  tile.solids.push(building)
  const line=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
    x+(u*w*Math.cos(a)+v*d*Math.sin(a))/2,z+(v*d*Math.cos(a)-u*w*Math.sin(a))/2])
  building.roofAt=tile.faces.add(line,y,h)
  if(!building.roofAt){
    box(g,seed%3?0xba5943:0x465668,0,h,0,w+.55,.38,d+.55)
    box(g,white,0,h-.3,0,w+.25,.22,d+.25)
  }else h=building.roofAt(...line[0])-y+.75
  box(g,0x964f42,w*.32,h+.92,d*.26,1,1.8,1)
  box(g,ink,w*.32,h+1.79,d*.26,1.27,.14,1.32)
}
// Includes the adjacent tiles that can supply parts of the same building.
export const nearArch=(tile,b)=>Math.abs(tile.x-archSite.x)<450&&Math.abs(tile.z-archSite.z)<450&&archLot(b)
// B1385: a build stops for a moment at every yield, so that it can be spread over many frames (assemble()).
// The street the way out of a police station's yard meets in this tile: {e, from}, or null.
function stationStreet(t,streets){
  const out=t.depots?.find(h=>h.kind==='police'&&h.out&&Math.round(h.out[0]/300)*300===t.x&&Math.round(h.out[1]/300)*300===t.z)?.out
  if(!out)return null
  let best=null,near=12
  for(const list of streets.values())for(const e of list){
    if(e.width<5)continue
    const [ax,az]=e.a,dx=e.b[0]-ax,dz=e.b[1]-az,f=Math.max(0,Math.min(1,((out[0]-ax)*dx+(out[1]-az)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(ax+dx*f-out[0],az+dz*f-out[1])
    if(d<near){near=d;best={e,from:e.a}}
  }
  return best
}
// B2337: s before the end of its road from which a car draws up at the side, and how far: m to the right of its lane.
const WAITS={stop:0} // B2369: what a long lorry waits behind before its turn, as at a light
const KERB=8,PARKS=3.4
const toAt={x:.5,z:.5,heading:.5},soonAt={x:.5,z:.5,heading:.5},endAt={x:.5,z:.5,heading:.5} // B2385: where a walker will be, looked up without an object each time
// B2388: nearer than DRIVEN m, and wherever it is in the picture, a car is driven by its wheels (traffic-drive.js); out of it, further off, it is on its line.
// SPARE: m more it keeps to what stands there for good, so that it can steer out round it without backing first. TIGHT: m ahead it looks where it steers out.
const WAYS_OUT=[.6,1.2,-.6,1.8,-1.2,-2.4,-3.4],LINES=WAYS_OUT.length+2,DODGES=[.6,1.2,-.6,1.8,-1.2] // m beside where it wants to be; then the line it is on, and a little further out
const squeeze=[.12,-.05,-.05] // m of air it keeps beside what stands there: less after a while, and at last it touches
const STOPS=6,GOES=.3 // m/s² it brakes with at the most before another body; m/s from which on that one drives away by itself
const JUMP=30,JOIN=9,DRIVEN=60,SPARE=2.6,TIGHT=6,WAITED=7,MADE=3
const forGood=p=>p.ride&&!p.claim&&p.stop===undefined&&p.sweep===undefined&&(p.rests||p.flow===false||p.speed!==undefined&&!p.flow&&Math.abs(p.speed)<.3)
const neighbors=[] // who is near the one that moves just now, emptied each time
// B1982: what a walker is to the rules of the cars below: one for all, for nothing of it is ever true.
// B2388: how fast a car another page leads goes now: where that one brakes it brakes on till the next word, or it would stop too far on.
function slowing(led,row,time){
  if(led.last!==row){const q=led.last,s=q?row.t-q.t:0;led.falls=s>.05&&s<1.5?Math.max(-8,Math.min(0,(row.v-q.v)/s)):0;led.last=row}
  return Math.max(0,row.v+led.falls*Math.min(.5,Math.max(0,time-row.t)))
}
const onFoot={pursuit:false,stolen:false,crash:null,on:true,off:false,entering:false,follows:false}
export function* roads(t,...rest){
  const street={work:null}
  // Whatever breaks on the way, a tile is never left without its streets.
  try{yield* along(t,street,...rest)}finally{yield* pave(t,street)}
}
// The streets' own mesh and the lakes, from the worker or laid here (road-mesh.js), once.
function* pave(t,street){
  const {work}=street
  if(!work)return
  street.work=null
  let water
  yield* steps(t,'teekate',(function*(){water=yield* laid(t,work)})(),{keep:true}) // B1979: each under a guard (tile-guard.js)
  yield* steps(t,'tiigid',pondSteps(t,water))
}
// B2302: whether the point d metres along the piece of line from p to q, len long, is on the tile; and what stands beside it: a site for a
// lamp, a bench or a bin, and a parked scooter where one is due (true: it was put there). In functions of their own, which the browser
// makes fast: in the steps of along() every number was an object, and each point a list.
function ownSpot(t,p,q,len,d){
  const X=p[0]+(q[0]-p[0])/len*d,Z=p[1]+(q[1]-p[1])/len*d
  return Math.max(Math.abs(X-t.x),Math.abs(Z-t.z))<=165&&Math.round(X/300)*300===t.x&&Math.round(Z/300)*300===t.z
}
function sideSpot(t,way,p,q,len,d,at,due,sites,loops){
  const {width}=way,dx=(q[0]-p[0])/len,dz=(q[1]-p[1])/len,X=p[0]+dx*d,Z=p[1]+dz*d,a=Math.atan2(dx,dz)
  if(width>=3&&sites.length<240&&streetAt(way,at)){
    const side=((Math.floor(X+Z)&1)?1:-1)*(width/2+(width>=6?4.25:2.4))
    sites.push([X+dz*side,Z-dx*side,a])
  }
  if(!due||width<6||Math.hypot(X,Z)<=29||!scootersAt(way,at))return false
  const out=width/2+flareAt(way,at,1)+1.6,x=X+dz*out,z=Z-dx*out
  if(Math.round(x/300)*300!==t.x||Math.round(z/300)*300!==t.z||onTrack(t,x,z,1.2))return false
  if(!parkable(x,z,dz,-dx,{ways:t.ways,loops,rides:t.rides}))return false
  // B931: no props in ponds or the bay.
  if(covered(x,z,1.3)||anyAt(t.solids,x,z,1.3)||kept(t,x,z)||waterbed(t,x,z))return false
  t.rides.push({x,z,a,...parkedAs(x,z),id:'s'+x.toFixed(1)+':'+z.toFixed(1)})
  return true
}
function* along(t,street,heightAt,stolen,fallen,walls,watched){
  // B1982: the streets' surface is laid by a tile worker meanwhile, and put up below (road-mesh.js).
  // B1451: the locomotive's stub is on its plinth, not on the ground.
  street.work=yield* laying(t,t.rails.filter(line=>!stub(line)),(x,z)=>!waterbed(t,x,z)&&!anyAt(t.solids,x,z,.4))
  if(late())yield
  const surface=crossingsAt(t),sites=[],streets=yield* nearNetOf(t),loops=rings(t.ways)
  let index=0,crowdHere=0,left=0
  const begun=()=>t.traffic.length+left // B1921: walkers left out on a slower tier count as well; B1982: and the cars in coming
  // B1982: the cars in the making: what each asks for, and what puts it on the road once its way is found (round-job-rules.js).
  const asks=[],coming=[]
  function* send(){
    const got=finding;finding=null
    const found=got.data?waysOf(got.data):null;let all=null // all: the whole network, where the page looks for a round itself
    for(let i=0;i<coming.length;i++){
      const back=saved(t),[give,where]=coming[i];yield
      try{
        const way=found?.next().value||(yield* roundOf(all??=yield* netOf(t),asks[i]))
        if(late())yield
        give(onWay(way,7))
      }catch(e){back();fault(t,'auto',e,where)}
    }
    asks.length=coming.length=0
  }
  let finding=null
  const home={x:0,z:0},seen=(x,z)=>{home.x=x;home.z=z;return watched(home)},puts=(at,px,pz)=>planLater(at[0],at[1],px,pz,seen) // B1982
  const mupoNext=patrols(t.x,t.z) // B1463
  yield // B1730: the network, the lights and the signs are each a step: together they took up to 17 ms
  // B1192: the lights of the tile's busy junctions, their stop lines on the ground (jams.js puts them up at red).
  // B978: those of the junctions just past the tile too, to tell which crossings their walk heads cover.
  const ownTile=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const lit=t.signals=yield* stopping(streets,(x,z)=>Math.abs(x-t.x)<200&&Math.abs(z-t.z)<200)
  t.signals=lit.filter(s=>ownTile(s.x,s.z))
  if(late())yield // B1982
  // B978: the tile's crossings (crossings-rules.js): lights of their own out on a street, run as a junction's; the
  // stop points of the zebras where traffic gives way to walkers (signals.js); the signs; the crossings walkers use.
  // B2139: nor does a pole stand before a tram.
  const taken=(x,z,way,margin)=>surface.under(x,z,way,margin)||onTrack(t,x,z,.55)
  const zebras=surface.zebras();if(late())yield
  const crossings=crossingPlan(zebras,lit,ownTile,taken)
  t.signals.push(...crossings.lights)
  if(late())yield
  settleLights([...lit,...crossings.lights],taken,crossings.walks) // B1767: the poles on free ground, one for each way in
  for(const s of t.signals)for(const arm of s.arms)for(const q of arm.points)q.y=terrain(t,q.x,q.z)+.08
  if(late())yield
  part(t,'valgusfoorid',()=>lightArt(t.g,t.signals,(x,z)=>terrain(t,x,z))) // and the poles with their lamps
  t.yields=crossings.yields
  for(const y of t.yields)for(const q of y.points)q.y=terrain(t,q.x,q.z)+.08
  if(late())yield
  // B2009: a zebra on a floor of a car park house has no sign: it would stand in the solid house.
  crossings.signs=crossings.signs.filter(q=>!t.solids.some(b=>b.line&&inside(b,q.x,q.z,.1)))
  if(late())yield
  const zebraSigns=part(t,'ülekäigu märgid',()=>signArt(t.g,crossings.signs,(x,z)=>terrain(t,x,z)))||null
  if(late())yield
  t.crossWalks=crossings.walks
  yield
  const walking=yield* walkerWaysOf(t) // B1778: where people may walk here
  yield
  // B977: the give way and stop signs of the junctions without lights (signs-rules.js), the map's or by the rules, and
  // where their side road waits for the main road's traffic (signals.js); the signs are put up below, after the posts.
  const junction=yield* junctionSigning(streets,[...lit,...crossings.lights],ownTile,t.signs||[])
  t.signRules=junction.rules
  for(const r of t.signRules)for(const q of r.points)q.y=terrain(t,q.x,q.z)+.08
  yield
  yield* laneIndex(t,streets) // B1191: where cars may change lanes (overtake.js)
  // Stand-in houses until the tile's buildings load, on its address points and free land (B951).
  if(!t.blocks){
    const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
    for(const f of fillers(t.addresses,t.ways,t.names,(x,z)=>own(x,z)&&Math.hypot(x,z)>=44&&!nearby(x,z,21)&&!covered(x,z,7)&&
      !waterbed(t,x,z)&&ritaGap(x,z)>9&&!(t.marks?.length&&onLandmark(t.marks,x,z))&&!puhvetYard(x,z,9)&&!onSquare(x,z)&&!anyAt(t.solids,x,z,7)&&!anyNear(t.rails,x,z,13))){
      if(nearArch(t,f))continue
      const seed=Math.floor(Math.abs(f.x*7+f.z*3))
      house(t,f.x,f.z,f.a,f.w,f.d,f.h+seed%3*3.2,seed)
    }
  }
  // B1543: the metres of main and arterial road on the tile, weighed by class (jams-rules.js allot), for sharing out
  // its rush hour cars along all of them.
  const mine=(X,Z)=>Math.round(X/300)*300===t.x&&Math.round(Z/300)*300===t.z,owed={}
  let weighed=0
  for(const w of t.ways){
    const c=roadClass(w)
    if(w.width<5||c==='street')continue
    if(late())yield
    for(let k=1;k<w.line.length;k++){const p=w.line[k-1],q=w.line[k];if(mine((p[0]+q[0])/2,(p[1]+q[1])/2))weighed+=Math.hypot(q[0]-p[0],q[1]-p[1])*rushCars(c)}
  }
  for(const way of [...waysBelow(t),...t.ways]){ // B2067: with those under the street
    yield
    const {line,width}=way,cls=roadClass(way) // B1192
    // Scooters stand every 45 m or so along a street, however its line is cut up.
    let along=0,nextBolt=20,run=0,bent=0,sited=-9
    for(let k=1;k<line.length;k++){
      if(late())yield
      const p=line[k-1],q=line[k],x=p[0],z=p[1],u=q[0],v=q[1],len=Math.hypot(u-x,v-z)
      if(len<.1)continue
      const count=Math.ceil(len/10),on=bendsOn(line,k-1) // B2425: on: a further piece of the same bend
      for(let j=0;j<count;j++){
        const d=len/count*(j+.5)
        if(on&&along+d-sited<7)continue
        sited=along+d
        if(!ownSpot(t,p,q,len,d))continue
        if(late())yield
        if(sideSpot(t,way,p,q,len,d,along+d,along+d>=nextBolt,sites,loops))nextBolt=along+d+45
      }
      along+=len
      if(late())yield
      // B1594: Pärnu takes more traffic in a busy summer.
      // B1475: past the tile's old traffic a busy place (throng-rules.js) still starts its new walkers.
      // B1543: a main or arterial road drawn as a curve of many short pieces (Paldiski mnt by Haabersti, 1–2 m each)
      // starts its traffic every STRETCH m along it as well, not only on its pieces longer than 18 m.
      // B2425: so does any street, along a bend.
      run+=len;bent=on?bent+len:len
      const due=len>18||bent>=STRETCH*1.5||cls!=='street'&&width>=5&&run>=STRETCH,piece=run
      if(due)run=bent=0
      // B2302: a piece where nothing starts (most of them) goes no further: its middle and its rest were made for nothing.
      if(!due||!ownSpot(t,p,q,len,len/2)){t.jams??=0;continue}
      const mid=[x+(u-x)/len*(len/2),z+(v-z)/len*(len/2)],open=begun()<tileBusy(...mid,today.season),parnu=inParnu(...mid)
      const busy=!parnu&&busyAt(...mid,{places:t.places,stops:t.stops}),most=busy?peak(busy,today.season):0,folk=peopleAt(way,Math.max(0,along-len/2)),needs=busy?walkersFor(index,most):[]
      if(folk<1)for(let i=0;i<needs.length;i++)needs[i]/=folk // B2264: fewer in the country; who never comes is only counted below
      // B1192: a main or arterial road starts its rush hour cars as well, out only while its density is high enough.
      // B1543: its share of the tile's (allot), so that every main road of the tile gets some.
      const rushing=!parnu&&width>=5?Math.min(allot(owed,rushFor(0),piece,cls,weighed),Math.max(0,rushFor(0)-(t.jams||0))):0
      t.jams=(t.jams||0)+rushing
      // B1543: a main or arterial road keeps its ordinary cars and its walker past the tile's busy count (which the side
      // streets listed before it may have used up), a few more by the tier (jams-rules.js roomFor).
      const roomy=!open&&!parnu&&width>=5&&cls!=='street'&&begun()<tileBusy(...mid,today.season)+roomFor(0)
      if(open||roomy||needs.length>1||rushing){
        // B1445: a busy street (the road traffic noise along it, busy-rules.js) starts more cars, a quiet one fewer.
        // B1594: one walker a stretch, but in Pärnu more in summer (most on the long stretches by the beach) and fewer in winter.
        // B1475: elsewhere one, and up to two more where and when it is busy (throng-rules.js), each with its need: it
        // walks while the density there now is above it (throng.js). The new ones, a tile at most extraFor(tier).
        const extras=Math.max(0,extraFor(0)-(t.throng||0)),people=parnu?Array(open?crowdOn(...mid,len,today.season,index):0).fill(null):[...open||roomy?needs.slice(0,1):[],...needs.slice(1,1+extras)]
        t.throng=(t.throng||0)+people.filter(n=>n>=1&&n<most).length
        let walked=0,company=null // B1183: the group the stretch's next walker may join
        // B1192: each car with its k (jams-rules.js need): 0 the stretch's ordinary ones, 1 and 2 its rush hour ones.
        for(const [walk,need,k] of [...Array(open||roomy?carsOn(way.noise,index):0).fill([false,null,0]),...Array.from({length:rushing},(_,j)=>[false,null,j+1]),...people.map(n=>[true,n])]){
          yield
          const back=saved(t),first=index // B1979: one that throws is left out (tile-guard.js), and the next is another
          try{
          if((width<5||harbourNear([x,z])&&harbourWay([x,z],[u,v]))&&!walk)continue
          const extra=walk&&(walked++>0||!open)
          const seed=index,police=!walk&&seed%8===5,step=gait(seed),id=[t.x,t.z,seed].join(',')
          // B1463: now and then a MUPO patrol car instead of a plain one, or an officer on foot.
          const mupo=!walk&&mupoNext.car(seed,police),officer=walk&&mupoNext.foot(seed)
          if(walk&&folk<1&&need!=null&&need>=most){index++;left++;continue} // B2264
          // B1921: past this tier's own number one of the crowd is only counted, so whoever comes after is the same on every tier.
          if(walk&&need>=1&&++crowdHere>extraFor(G.quality)&&!officer){index++;left++;continue}
          // B1410: about the IT offices every other walker is a front-end developer in cat ears and knee socks.
          const coder=walk&&!officer&&isDev(seed,...mid)
          // B1519: in Valga some come over from Valka, more of them nearer the border: Latvian, their own stride, a scarf on some.
          const lv=walk&&!officer&&!coder&&visitor(id,...mid)
          // B1594: in Pärnu many are Finnish tourists, about half of them by the beach in summer: a cap or bobble hat, some a scarf.
          const fi=walk&&!officer&&!coder&&!lv&&finnish(id,...mid,today.season)
          const look=officer?uniformed(wardrobe(seed)):coder?dev(wardrobe(seed),seed):lv&&scarf(id)?{...wardrobe(seed),scarf:1}:fi?finnLook(wardrobe(seed),id,today.season):wardrobe(seed)
          const wheels=walk&&!officer&&mount(seed) // B1393
          const mate=walk&&!officer&&!coder&&!wheels&&company&&joinsGroup(id,company.members)?company:null // B1183
          const style=police?{type:patrolType(seed)}:mupo?{type:'Car'}:seed%8===2?load(id,width,country(id),walk||!!t.binned):bodywork(id,walk||!!t.exotic) // B1396
          if(!walk&&style.type==='BinLorry')t.binned=id // B2112
          if(!walk&&style.type&&exotics.includes(style.type))t.exotic=id // B1884: one to a tile, never spent on a walker
          // Every fifth plain car is a taxi, never a patrol car. B1616: most of them a ride-hailing car in its own paint
          // (bolt-rules.js), picked from the id, the rest the green Takso.
          const taxi=!walk&&!police&&!mupo&&style.type==='Car'&&seed%5===3
          const type=style.type,color=police||mupo?patrolPaint:taxi?taxiPaint(id):style.color??paint[seed%6]
          // Each walker gets their own look, build and pace from the seed.
          const rest=!walk&&!police&&!mupo&&!taxi?yield* readyBody(type,color):null // B1982
          const actor=walk?yield* walkerSteps(t.dynamic,officer?3:seed%4,look,true):police?patrolCar(t.dynamic,0,0,type):mupo?mupoCar(t.dynamic):taxi?cab(t.dynamic,0,0,undefined,color):vehicle(t.dynamic,type,color)
          rest?.()
          if(!walk&&!police&&!mupo&&!taxi)noteWorn(actor,type,wornOf(id,type,color)) // B2188
          if(late())yield
          // The build scales the 1.8 m person (person() sets its own scale), it does not replace it.
          if(walk)actor.scale.multiply({x:step.width,y:step.height,z:step.width})
          if(officer)uniform(actor)
          // B891: winter traffic wears the slush of the streets, some cars more than others.
          else if(today.season==='winter')mud(actor,type,seed%5/4)
          // One car in eight is a patrol car. During a chase the game takes it
          // off its route and drives it to the player itself.
          const car=walk?onFoot:{actor,type,police,mupo,speed:7,color,pursuit:false,stolen:false,id,taxi,
            need:police||mupo?null:needOf(seed,k),cls,home:{x:mid[0],z:mid[1]}} // B1192: out while its need is below its road's density now (jams.js); patrols always
          if(police&&hasRadar(id)){car.radar=true;radarUnit(actor,type)} // B1695
          // A car stolen earlier stays off the streets when the tile is rebuilt.
          if(!walk&&stolen.has(id)){car.stolen=true;actor.visible=false}
          if(!walk)seatPeople(actor,glassOf(car)) // B2426
          if(!walk)car.mv=mover(seed) // B1191: its lane changes and temper (overtake-rules.js)
          if(walk){
            // B1197: at, the stretch's middle, for the walker's role by the hour (daypart.js).
            t.walkers.push({actor,look:officer?3:seed%4,profile:look,id,at:mid,mount:wheels,officer,coder,...lv&&{lang:'lv'},...fi&&{lang:'fi'},...(mate?mate.need:need)!=null&&{need:mate?mate.need:need,spot:busy}})
            if(wheels)actor.userData.bike=vehicle(actor,wheels.type,wheels.color)
            if(lv)actor.userData.stride=stride(id)
          }
          if(late())yield // B1982: its figure and its way are two steps
          const offset=mate?(index++,mate.offset):index++*29,speed=mate?mate.speed:wheels?wheels.speed:walk?step.speed:7
          // Each actor follows its own route through the junctions, out and back.
          const home=edgeBetween(streets,[x,z],[u,v]),legs=walk&&(mate?mate.legs:route(streets,home,[x,z],seed,walking.fit,WALK))
          // B1790: a patrol car of a tile with a police station starts its round on the street the station's yard leads to.
          const base=police?stationStreet(t,streets):null
          const deep=walk&&legs.some(l=>l.way?.below) // B2067
          let path=null,planned=-1,planning=null,wallNext=null,blockedNext=null // planning: its way on the way (walk-plans.js)
          // B1184: a walker's offset from its way to pass one in it (offX, offZ, eased to stepTo m to the right), and where it may not step.
          const road=walk?roadWatch():null,bides=roadPatience[0]+Math.abs(seed*7)%roadPatience[1] // B2136
          let offX=0,offZ=0,stepTo=0,stepAt=0,blockedAt=null,wallAt=null,waited=false
          let held=0,last=null,honkAt=0,aside=0,goal=0,wish=0,due=0,lane=null,dt=0,up,away=false,fresh=true
          const wheels4=walk?null:car.wheel=wheel(type),footing=standing(heightAt),lies=walk?null:lying(groundLie),wheelAt=walk?null:(x,z)=>heightAt(x,z,up+1.5) // B1735
          const calm=walk?null:patience(5+Math.abs(seed)%7),around=walk?null:detour(4+Math.abs(seed)%3)
          const follower=walk?null:{wait:0},delay=walk?0:react(seed) // B1192: how it follows the one ahead (jams-rules.js)
          const bend=walk?null:car.bend={seat:-1,on:false,tows:!!tow[type],x1:.5,z1:.5,x2:.5,z2:.5}
          const mood=walk?null:driver(seed) // B1189: its way of driving (drivers-rules.js); not `drive`, the route planner
          if(mood)car.driver=mood.kind+(mood.dreamy?'+dreamy':'')
          const rec=walk&&t.walkers.at(-1)
          // B1198: the walkers' clock runs faster in rain and slower on winter pavements (weather-npc-rules.js shift),
          // each by its own share, the same for every player.
          const hurry=mate?mate.hurry:walk?keen(id):0
          // B1176: its habit of stopping now and then (walker-habits-rules.js), by the shared clock; the window it turns to.
          const habit=mate?mate.habit:walk?walkerHabit(id):null
          let restSide=0,restSlot=-1
          // A conversation (talk.js) can hold a walker back and let it catch up along the same route.
          if(walk)Object.assign(rec,{still:null,pace:0,asks:false,onRoad:(x,z)=>walking.asphalt(x,z,storey(legs[0]?.way))>0,clock:()=>last,folks:[rec],route:time=>path?path.at(time-held-restedFor(time,habit)+hurry*outside.shift+offset/speed):{x:5e5,z:0,heading:0},offset,speed,lag:()=>held})
          // B1183: in a group its place beside the leader (or behind on a narrow pavement), of the way they walk alone (B2173).
          let matePlace=0,besideAt=null
          if(walk){
            if(mate){mate.members++;matePlace=mate.members-1;rec.mate=mate.rec;mate.crew.push(actor.position);rec.crew=mate.crew;(rec.folks=mate.rec.folks).push(rec);if(mate.members>=3)company=null}
            else if(!officer&&!coder&&!wheels){company={rec,legs,offset,speed,hurry,habit,need,seed,members:1,crew:[actor.position]};rec.crew=company.crew}
            else company=null
          }
          // B1010: the way round the houses, planned again when the houses around have changed.
          // B978: over the street at a crossing out on it now and then, and over the side streets at their zebras.
          const crossSeed=mate?mate.seed:seed
          const plan=()=>{planned=walls.version;const wall=walls.along(legs);wallNext=wall;blockedNext=walking.guard(legs,wall,t.crossWalks);planning=walls.plans.add(walking.planOf(legs,{wall,crossings:t.crossWalks,seed:crossSeed,onRoad:surface.under}))}
          const planDone=()=>{
            const way=planning.way;planning=null;wallAt=wallNext;blockedAt=blockedNext;path=way&&sampler(way,speed)
            besideAt=path&&rec.mate?companyOf(path.seconds,speed,matePlace,(t,o)=>{
              const {x,z,heading}=path.peek(t),hx=Math.sin(heading),hz=Math.cos(heading),s=awayFromRoad(legs,x,z,hx,hz)*companySide,dx=-hz*s,dz=hx*s,no=blockedAt(x+dx,z+dz)||blockedAt(x+dx/2,z+dz/2)
              o.x=no?0:dx;o.z=no?0:dz
            }):null
          }
          if(walk)actor.visible=false
          const place=seat(walk?'walker':'car') // B1982: its turn among those who rest
          if(!walk)car.seat=bend.seat=place
          let backAt=0,tries=0,knots=0,forced=false,dodge=0,plain=0,dodgeAt=0,made=0,meetAt=0,meetTo=0,dodgeTill=0,skipped=0,afar=false // afar: over RESTFAR and a little more from the player when it last moved on (B1982)
          // B1921: for shared-cars.js: where the car is on its own route, in seconds along it, how far beside its lane, and
          // how fast; now(t) what this page's own simulation has, spot(t) the place of one that is off the road.
          const clockAt=time=>time-held+offset/speed
          const wayOf=walk?null:path=>({seconds:path.seconds,pace:speed,at:path.peek,spot:time=>path.peek(path.place(clockAt(time))),
            now(time){
              const off=car.on===false||last===null||up===undefined||up===-Infinity,v=off?0:car.speed,u=off?path.place(clockAt(time)):path.phase+(Math.max(0,time-last)*v-(wheels4.on?wheels4.lag:0))/speed // B2388: where its body is
              return {t:time,u:((u%path.seconds)+path.seconds)%path.seconds,v,l:wheels4.on?wheels4.lat:aside+(car.mv.shift||0),f:(off?HID:0)|(car.mv.sig<0?LEFT:car.mv.sig>0?RIGHT:0)}
            }})
          // B2388: the time of its trip at which it passes nearest to where it stands now, facing this way, or -1: too far from its way (accident.js).
          if(!walk){car.joins=-1;car.nearest=()=>{
            const q=actor.position,fx=-Math.sin(actor.rotation.y),fz=-Math.cos(actor.rotation.y);let best=-1,far=JOIN
            if(path)for(let s=0;s<path.seconds;s+=.4){const o=path.peek(path.place(s));if(o.gone)continue;const d=Math.hypot(o.x-q.x,o.z-q.z)+(1-Math.sin(o.heading)*fx-Math.cos(o.heading)*fz)*3;if(d<far){far=d;best=s}}
            return best
          }}
          const tick=(time,px,pz,obstacles,horn,boxes,players)=>{
            // B1982: most of the traffic is out of the picture and rests: asked first, of nothing but itself.
            if(afar&&last!==null&&actor.userData.unseen===true&&rests(G.quality,true,Infinity,time-last,skipped,G.halved,myTurn(place))){skipped++;return}
            if(car.pursuit||car.stolen){if(wheels4)wheels4.on=false;return} // another one drives it
            // B1193: a car in an accident stands where accident.js puts it, and comes back into the traffic out of view.
            if(car.crash&&(car.mv.sig||car.mv.shift))settle(car) // B1191: no blinking, back in its lane
            if(car.crash){last=null;wheels4.on=false;return}
            // B2388: cleared, it drives on along its own way from where the blow left it.
            let joins=false
            if(!walk&&car.joins>=0){
              const q=actor.position,a=actor.rotation.y;joins=true
              held=time+offset/speed-car.joins;car.joins=-1;last=time-1/60;car.entering=fresh=false;lane={x:q.x,y:q.y,z:q.z,a};up=q.y-.08;aside=goal=0;calm.stand?.(time,0,1,false)
              atWheel(wheels4,q.x,q.z,a)
            }
            // B1192: off the road at this hour (jams.js): off the map while its route's clock runs on; it comes back
            // only where its route has it out of sight.
            if(!walk&&car.on===false){if(!car.off){car.off=true;if(car.turns)letGo(car.turns);car.speed=0;car.queued=false;settle(car);actor.position.set(5e5,-60,0)}last=null;return OFF} // B1674: nothing to do till it is sent out (traffic-turns.js)
            if(car.off){car.off=false;car.entering=!car.led?.show}
            // A shot walker lies as a body for a while and is hidden here meanwhile.
            if(walk&&fallen.size&&fallen.has(id)){
              if(time<fallen.get(id)){actor.visible=false;return}
              fallen.delete(id);actor.visible=!!path
            }
            // B2094: held back by a talk (talk.js), or beside one who is: it stands where its way has it at `still`, a moment of the
            // shared clock that stands too, until it has caught up. Here, so that the cars after it in this picture see it there.
            const still=walk&&rec.still!==null,T=still?rec.still:time
            // The shared clock jumped (the page had none before the server answered, or it slept): it is put where the clock has it now. One that
            // drove the jump as one picture went 1.8e9 s further, and the search round it never ended: the page stood still (01.01.2027).
            if(last!==null&&Math.abs(time-last)>JUMP){last=null;if(!walk)wheels4.on=false}
            // B1475: indoors at this hour (throng.js): off the map, its route and its clock run on.
            if(walk&&rec.on===false&&!rec.talking&&!still){if(!away){away=rec.hid=true;actor.visible=false;actor.position.set(5e5,-60,0)}return OFF}
            if(away){away=rec.hid=false;actor.visible=!!path}
            if(walk&&planning===null&&planned!==walls.version&&walls.left>0&&!rec.talking&&!still&&(path&&actor.userData.unseen!==true||!puts(rec.at,px,pz))){ // B1837: looked at only while a turn is left
              if(!walls.stale(legs,planned))planned=walls.version
              else if(walls.turn())plan()
            }
            if(planning?.done){planDone();actor.visible=!!path} // some pictures later: walk-plans.js
            if(!path){actor.position.set(5e5,-60,0);return true} // no room to walk here
            // B1837: out of the picture and away from the player, on a slow tier: moved on every few frames.
            if(last!==null&&px!==undefined&&!rec.talking&&!still&&rests(G.quality,actor.userData.unseen,(actor.position.x-px)**2+(actor.position.z-pz)**2,time-last,skipped,G.halved,myTurn(place))){skipped++;return}
            skipped=0
            // B1176: a stop of its habit in this frame's time; whatever else holds it still uses it up first.
            let restLeft=habit&&last!==null?restedFor(time,habit)-restedFor(last,habit):0,heldWas=held // B1183: held grows below when it waits itself
            // A walker waits while a player stands in its way, then carries on.
            // Not while a conversation holds it: talk.js places it then.
            if(walk&&!rec.talking&&!still&&last!==null&&px!==undefined){
              const {x:ax,z:az}=actor.position,r=actor.rotation.y
              if(inWay(ax,az,-Math.sin(r),-Math.cos(r),px,pz)){held+=time-last-restLeft;restLeft=0} // B1184: not for one it passes beside
            }
            if(walk&&!road.back&&rec.kerb&&!rec.talking&&!still&&last!==null){held+=time-last-restLeft;restLeft=0} // B1190: at the kerb for the green walker (signals.js)
            // B2136: at the kerb for the cars, or before one's lane out on the road (step-out-rules.js).
            else if(walk&&!rec.talking&&!still&&last!==null&&(road.wait||road.haste||road.back||road.late)){
              const d=roadLag(road,time-last,!road.asks&&!rec.mate)
              held+=d>0?Math.max(0,d-restLeft):d;if(d>0)restLeft=0
            }
            // B1921: another page leads this car (shared-cars.js): it goes along its route by that page's word, no waiting of its
            // own. A copy that is far from there gets there where it is not seen, or at once beside the driver who leads it.
            // B2094: not beside somebody who stands talking on the road here: the leader's page knows nothing of the talk.
            const alone=!walk&&!!car.led&&talkNear(actor.position.x,actor.position.z)
            if(alone&&car.led.on){car.led.on=false;car.led.since=time}
            const led=walk||alone?null:car.led,row=led?.row
            const full=!walk&&(actor.userData.unseen!==true||px===undefined||Math.abs(actor.position.x-px)<DRIVEN&&Math.abs(actor.position.z-pz)<DRIVEN)
            let free=Infinity // B2388: m before it
            let follows=false
            if(row&&!(row.f&HID)){
              dt=last===null?0:Math.max(0,time-last)
              const was=last===null?path.place(clockAt(time)):path.phase,want=phaseAt(row,time,path.seconds,speed),step=row.v*dt,off=between(was,want,path.seconds)*speed-step
              let how=led.on?Math.abs(off)>30?'jump':'ease':last===null?'jump':null
              if(!how){
                const to=Math.abs(off)>3&&path.peek(want),here=actor.position,far=q=>Math.hypot(q.x-px,q.z-pz)
                how=approach(off,{aboard:led.aboard,since:time-led.since,unseen:!!to&&!watched(here)&&!watched(to),near:to&&px!==undefined?Math.min(far(here),far(to)):0})
              }
              if(how!=='wait'){
                if(!led.on){led.on=true;aside+=car.mv.shift||0;settle(car)}
                if(led.aboard)car.entering=false
                const go=how==='jump'?off+step:step+closeIn(off,row.v,dt)
                held=time+offset/speed-was-go/speed
                goal=row.l
                if(how==='jump'){aside=row.l;wheels4.on=false}
                else if(!wheels4.on)aside+=Math.max(-2.5*dt,Math.min(2.5*dt,row.l-aside))
                due=car.speed=slowing(led,row,time);car.queued=row.v<.3;car.halt=false;car.stuckFor=0;honkAt=0
                blinkAs(car,row.f&LEFT?-1:row.f&RIGHT?1:0,time)
                follows=true
              }
            }else if(car.follows){
              // Its own page's again from where it is: beside its lane it goes back into it by the rules of a lane change.
              blinkAs(car,0,time)
              if(Math.abs(aside)>1.6){Object.assign(car.mv,{shift:aside,from:aside,to:aside,kind:'lane',was:'lane',checked:true,settled:time});aside=0}
            }
            car.follows=follows
            if(!walk&&last!==null&&!follows){
              dt=Math.max(0,time-last)
              const near=nearbyTraffic(obstacles,actor.position,lane||actor.position,neighbors),crowd=near.length>1
              // B2136: where its way goes on in a bend; looked up only with something near.
              const yaw=lane?.a??actor.rotation.y
              // B2388: on its way to another line, or aslant: what stands about is met where its wheels take it, not straight ahead.
              const out=full&&wheels4.on&&!!lane&&car.speed<4.5&&(around.on||wheels4.back>0||Math.abs(wish-aside)>.35||Math.abs(wrap(actor.rotation.y-yaw))>.12)
              if(near.length>1&&lane)wayOn(bend,path,speed,lane,(out?goal:aside)+(car.mv.shift||0),out,wheels4.on?wheels4.lag:0);else bend.on=false
              let gap=clearance(actor.position,yaw,heavy(type)?hulls[type].size[1]/2+.1:type==='Van',near,calm.pushing(time),mood.amber,bend,car.speed,out)
              if(out&&near.length>1){
                const push=calm.pushing(time),air=squeeze[push],off=goal+(car.mv.shift||0);lookAbout(obstacles,wheels4,place,actor.position.y,false,push===2)
                let m=roomOn(wheels4,path,off,TIGHT,0,air);const who=met(),queue=!!who&&!!who.ride&&who.a!==undefined&&Math.cos(who.a-yaw)>.5&&!forGood(who)&&!abreast(wheels4,who)
                // No way on along that line: another beside it, if there is one that leads past. Never past one that only waits before it.
                if(m<TIGHT&&!queue&&!car.mv.shift&&time>=dodgeAt){
                  dodgeAt=time+.5
                  for(let n=0;n<DODGES.length+2;n++){
                    const t=n<DODGES.length?plain+DODGES[n]:aside+(n-DODGES.length)*.7;if(t>PARKS||t<-2.4||!walls.free(lane,yaw,t,6))continue
                    const far=roomOn(wheels4,path,t,TIGHT,0,air)
                    if(far>=TIGHT-.4||far>m+2.5){dodge=t;dodgeTill=time+2.5;m=far;break}
                  }
                }
                if(m<TIGHT){const g=push===2||time<dodgeTill?m<.35?0:m+1.5:Math.max(0,m-.4);if(g<gap){gap=g;ahead.p=who}}
              }else if(gap<12&&ahead.p&&forGood(ahead.p)&&!around.on)gap=Math.max(0,gap-SPARE)
              // B2388: going over to another line at speed it looks where that takes it too: somebody may stand in the lane it comes back to.
              if(full&&wheels4.on&&!!lane&&!out&&near.length>1&&car.speed>=4.5){
                const shift=car.mv.shift||0,end=car.mv.to||0,off=goal+(Math.abs(end)<Math.abs(shift)?end:shift)
                if(Math.abs(off-wheels4.off)>.35){
                  const reach=car.speed*(1+car.speed/9)+2;lookAbout(obstacles,wheels4,place,actor.position.y,false,false,reach)
                  const m=roomOn(wheels4,path,off,reach);if(m<reach&&m-.4<gap){gap=Math.max(0,m-.4);ahead.p=met()}
                }
              }
              // B2388: what its body would come to at once, whatever it thought of it: it is held up by that and gets out of it as by anything else.
              let pinned=false
              if(full&&wheels4.on&&!!lane&&crowd&&car.speed<1&&gap>.5&&!(wheels4.back>0)){
                lookAbout(obstacles,wheels4,place,actor.position.y,BODIES)
                const m=roomOn(wheels4,path,goal+(car.mv.shift||0),1.1,0,.04),who=met();if(m<.7&&!((who?.v??0)>GOES)){gap=Math.max(0,m-.35);ahead.p=who;pinned=true}
              }
              // B1192: what it found ahead; stuck behind it, the car waits like it did at no gap at all. In a queue at a
              // light (or behind one that is) it neither pushes on nor goes round.
              // B2369: a lorry with a trailer stands before the turn till all of it is free.
              if(car.turns&&lane){
                const left=goLong(car.turns,path.phase,time,obstacles,actor.position,yaw,ahead.p?.stop>0&&!ahead.p.zebra)
                if(left<gap){gap=left;ahead.p=WAITS}
              }
              const by=ahead.p,jammed=stuckAt(gap,car.speed)
              if(car.speed>3)tries=knots=0 // tries to get out of a knot
              if(calm.pushing(time)===2){if(!forced)knots++;forced=true}else forced=false
              // B2388: one that faces it or stands across is no queue: neither would ever give way.
              const faces=!!by&&!!by.ride&&by.a!==undefined&&Math.cos(by.a-yaw)<.3
              car.queued=jammed&&!!by&&(by.stop!==undefined||!!by.queued&&!faces&&!(pinned&&Math.cos((by.a??yaw)-yaw)<.9)&&!(by.ride&&abreast(wheels4,by)))
              car.stuckFor=jammed?(car.stuckFor||0)+dt:0
              calm.stand(time,dt,jammed?0:1,by?.stop!==undefined)
              // B1191: held up behind a slower or standing vehicle it may blink, change lanes or overtake and come back
              // (overtake.js); meanwhile it neither goes round nor sidesteps. A halted delivery van stays where it is.
              const reach=heavy(type)?hulls[type].size[1]/2+.1:type==='Van'?2.55:2.22,mv=car.mv
              if(lane&&!around.on&&(!car.halt||car.mv.sig))steer(car,time,dt,actor.position,yaw,reach,gap,by,obstacles,speed)
              else if(!lane)settle(car)
              const changing=mv.sig||mv.shift
              // Round something standing: over the centre line of a two-way road only with the opposing lane clear.
              const round=(wheels4.on&&(!!changing||!around.on&&(by?.stop!==undefined||zebraHolds(near)))?null:!changing&&lane&&(around.on||by?.stop===undefined&&!zebraHolds(near)))&&around.aim(dt,lane,yaw,aside,jammed?0:gap,obstacles,(side,ahead)=>{
                if(!walls.free(lane,yaw,side,ahead)||!mayGoRound(car,lane,side,reach,by,obstacles,speed))return false
                if(!wheels4.on||!full)return true
                // B2388: only where its wheels get it round, backing first if need be.
                lookAbout(obstacles,wheels4,place,actor.position.y,false)
                const m=backFor(wheels4,path,side,Math.min(13,ahead))
                if(m>0)wheels4.back=m
                return m>=0
              },reach)
              const looking=mood.dreamy&&phone(seed,time) // B1189: a dreamy driver on the phone reacts late and wanders
              let to=round??(lane&&!changing?(wheels4.on?time>=meetAt||time<meetAt-1?(meetAt=time+.15,meetTo=meets(wheels4,path,obstacles,actor.position.y)):meetTo:sidestep(lane,yaw,near,bend,aside))+(looking&&!near.length?wander(seed,time):0):0)
              plain=+to||0;if(round===null&&!changing&&time<dodgeTill)to=dodge
              // B2136: back towards its lane only once it rolls: two who made room for each other swayed to and fro so for minutes,
              // now in each other's way and now not, and neither set off. In a queue it stays in its lane: on the kerb it left the
              // place for the next one, and they stood in one another when it came back.
              // B2388: at the wheel it turns only as it rolls, so it may want what it likes.
              if(!wheels4.on&&round===null&&car.speed<.3&&(to*aside>=0&&Math.abs(to)<Math.abs(aside)||by&&!((by.flow||by.ride&&by.speed!==undefined)&&Math.cos(by.a-yaw)<-.6)))to=aside
              // B2337: seen near the end of its road it draws up at the side, for it stands there till nobody looks (traffic.js onWay).
              const left=path.ends-path.phase,ending=left>=0&&left<KERB&&watched(path.end)
              if(ending&&lane&&!changing&&round===null&&walls.free(lane,yaw,PARKS,6))to=Math.max(to,PARKS)
              // B2388: a siren comes along its street: over to the edge, slowly, and the indicator says so.
              const siren=boxes?.length&&lane&&!changing?pullOver(boxes,actor.position.x,actor.position.z,yaw,reach):0
              if(siren){
                const edge=Math.max(-PARKS,Math.min(PARKS,aside+siren))
                if(car.speed<.5)made+=dt
                if(walls.free(lane,yaw,edge,6)){to=edge;if(made<MADE&&(!wheels4.on||Math.abs(to-aside)<.5))gap=Math.min(gap,2.2)}
                blinkAs(car,siren>0?1:-1,time)
              }else made=0
              // B2136: nor sideways into who stands beside it.
              const over=to-aside;wish=+to||0 // what it would do, if somebody beside it did not keep it from that
              const home=wheels4.on&&to*aside>=0&&Math.abs(to)<Math.abs(aside) // B2388: back into its own lane it goes as its wheels find room (roomOn)
              if(!home&&!(time<dodgeTill&&to===dodge)&&Math.abs(over)>.05&&near.length>1&&!sideFree(car,actor.position,yaw,reach,near,Math.abs(over)<.3?over:over<0?-.3:.3,Math.abs(over)))to=aside
              const past=heavy(type)&&swings(actor.position,yaw,hulls[type].size[1]/2,near,bend),people=!!lane&&near.length>1&&beside(near,actor.position,yaw)
              neighbors.length=0
              // B2388: in each other's way with no room to steer out: one of the two goes back a little, the one of the higher seat after a while longer.
              if(jammed&&wheels4.on&&full&&!wheels4.back&&!car.queued&&(out||faces||pinned)&&time>=backAt&&car.stuckFor>WAITED+(by?.seat>=0&&by.seat<place?6:0)){
                backAt=time+(++tries%6?1.5:12);lookAbout(obstacles,wheels4,place,actor.position.y,false)
                const over=mv.shift||0;let m=backFor(wheels4,path,(goal=+to||0)+over,8) // over: on its way to another lane it keeps to that
                // Wedged beside what it was going round: back, and then on a line that leads past it.
                let found=m>0
                for(let k=0;!found&&k<LINES*2;k++){
                  const n=k%LINES;if(k===LINES||changing){m=backFor(wheels4,path,goal+over,8,true);if(m>0||changing)break} // no way past: a little further on then
                  const t=n<WAYS_OUT.length?plain+WAYS_OUT[n]:aside+(n-WAYS_OUT.length)*.7;if(t>PARKS||t<-PARKS||!walls.free(lane,yaw,t,6))continue
                  m=backFor(wheels4,path,t,8,k>=LINES);if(m>=0){found=true;dodge=goal=to=t;dodgeTill=time+6;around.drop()} // 0: free as it stands
                }
                // None, and no way back: over to where it gets furthest, out of the other one's way.
                if(!found&&!changing&&m<0){
                  let far=roomOn(wheels4,path,goal,TIGHT,0,.04)+.6
                  for(let n=0;n<LINES;n++){
                    const t=n<WAYS_OUT.length?plain+WAYS_OUT[n]:aside+(n-WAYS_OUT.length)*.7;if(t>PARKS||t<-PARKS||!walls.free(lane,yaw,t,6))continue
                    const on=roomOn(wheels4,path,t,TIGHT,0,.04);if(on>far){far=on;dodge=goal=to=t;dodgeTill=time+6;around.drop()}
                  }
                }
                if(m>0)wheels4.back=m
              }
              goal=+to||0
              if(!wheels4.on)aside+=Math.max(-1.8*dt,Math.min(1.8*dt,to-aside))
              // B1192: it keeps its gap, reacts a moment late and sets off gently (jams-rules.js follow); every fourth van
              // stops in its lane for a delivery now and then, but only from free driving, never in a queue.
              const went=due
              due=follow(follower,due,dt,gap,by&&by.flow&&by.v||0,mv.boost*speed*mood.pace,delay*mood.delay*(looking?3:1),mood)
              if(past&&due>TURNING)due=Math.max(TURNING,went-5*dt)
              if(ending)due=Math.min(due,Math.max(1,Math.sqrt(3*left*speed)))
              if(moving(mv))due=Math.max(due,crawl(gap)) // B1191: slowly while it pulls out
              const halt=type==='Van'&&!police&&halted(seed,time)
              car.halt=halt&&(car.halt||due>4)
              if(car.halt||car.hold>time)due=0 // B1191: or stopped by the test hook (overtake.js)
              if(people&&due>CAREFUL)due=Math.max(CAREFUL,went-5*dt)
              if(car.slow)due=Math.min(due,car.slow) // B1193: past an accident slowly (accident.js)
              // Pulling out round something it nearly touches: a crawl while it turns out.
              if(round!==null&&around.on&&Math.abs(to-aside)>.3&&gap>1)due=Math.max(due,.7)
              if(wheels4.back>0){due=0;lookAbout(obstacles,wheels4,place,actor.position.y,BODIES);if(!canBack(wheels4.b,wheels4.k,.45))wheels4.back=0} // B2388: somebody has come up behind it
              // B2388: and whatever its patience says, no body goes into another: no faster than it can stop before whom its own body comes to on the line
              // it steers for, or than that one drives on.
              if(full&&wheels4.on&&!!lane&&crowd&&(due>0||car.speed>.3)){
                const v=Math.max(due,car.speed),reach=v*v/STOPS+1;lookAbout(obstacles,wheels4,place,actor.position.y,BODIES,false,reach)
                const m=roomOn(wheels4,path,goal+(car.mv.shift||0),reach,0,.04)
                if(m<reach){
                  const q=met()
                  let u=q?(q.v??q.pace??q.speed??0)*Math.cos((q.a??yaw)-yaw):0;const on=q?ahead4(wheels4,q):0
                  // Who comes towards it needs his share of the road between them. Beside each other, where two lanes run together, the one further back lets the other in.
                  if(u>0&&abreast(wheels4,q))u=on>.2||on>-.2&&!(q.seat>place)?u*.6:v
                  due=Math.min(due,Math.sqrt(Math.max(0,2*STOPS*(m-.35)+u*Math.abs(u))));if(!m)wheels4.b[4]=Math.min(wheels4.b[4],Math.max(.6,u)) // it has hit him: that stops it
                }
              }
              // Shot tyres (B872) hold the car to a limp.
              if(car.tyres)due=Math.min(due,speed*tyreEffect(car.tyres).speed)
              free=gap
              held+=dt*(1-due/speed*(wheels4.on?1-waits(wheels4):1)) // B2388: its place by the clock waits for the body
              // B1192: not at the head of a queue at a red light; in the queue only after a long wait, then often.
              if(jammed&&!(by&&by.stop!==undefined)&&(!car.queued||car.stuckFor>IMPATIENT)){
                if(!honkAt)honkAt=time+1.6*mood.horn
                if(time>=honkAt){
                  const d=Math.hypot(px-actor.position.x,pz-actor.position.z)
                  // B1193: stuck behind an accident it honks more often, and is heard further (accident.js).
                  if(d<(car.jam?HEAR:22))horn?.(d,actor.position)
                  honkAt=time+(car.jam||11)
                  if(!car.jam&&car.stuckFor>IMPATIENT)honkAt=time+impatientGap(seed)
                }
              }else honkAt=0
            }
            // B1180: a walker who heard a shot or a blast runs on along its way or back on it, faster on its own clock;
            // one further off stops and looks (startle.js sets rec.fright).
            const fright=walk&&!rec.talking&&!still?rec.fright:null
            if(fright&&last!==null){
              const s=time-(fright.at??=time),gap=Math.max(0,time-last)
              if(calmed(fright,s))rec.fright=null
              else if(fright.look){held+=gap-restLeft;restLeft=0}
              else{
                if(fright.back==null){const c=time-held-restedFor(time,habit)+hurry*outside.shift+offset/speed,a=path.at(c),b=path.at(c+.5);fright.back=!onward(a.x,a.z,b.x-a.x,b.z-a.z,fright.x,fright.z)}
                const r=fleeRate(s,speed)
                held+=(fright.back?(1+r)*gap:(1-r)*gap)-restLeft;restLeft=0
              }
            }
            const prev=last
            last=time
            // B1183: one held back by something of its own catches up with its leader's clock.
            if(rec.mate&&!fright&&!rec.talking&&!still&&held===heldWas&&prev!==null)held=companyPull(held,rec.mate.lag(),Math.min(.1,Math.max(0,time-prev)))
            const clock=T-held-restedFor(T,habit)+hurry*outside.shift
            const by=besideAt?.(clock+offset/speed)
            let {x:X,z:Z,heading,gone,stopped}=path.now(clock+offset/speed-(by?by.back:0),walk||car.entering||follows?undefined:watched,follows?'told':prev===null||joins?'new':undefined)
            // B1184: round one standing or coming in its way, where there is room (give-way-rules.js).
            let swerving=false
            if(walk&&!gone){
              if(!rec.talking&&!still&&time>=stepAt){
                stepAt=time+giveEvery
                const hx=Math.sin(heading),hz=Math.cos(heading),pass=swerve(X,Z,up,hx,hz,nearbyPeople(obstacles,X,Z,roadBeside,neighbors),actor.position,rec.crew)
                const fits=off=>off!=null&&!!blockedAt&&!blockedAt(X-hz*off,Z+hx*off)&&!blockedAt(X-hz*off/2,Z+hx*off/2)
                stepTo=!pass?0:fits(pass[0])?pass[0]:fits(pass[1])?pass[1]:0
                // B2136: by the road or on it: whether it waits, goes, or hurries.
                const on=rec.onRoad(X,Z),u=path.phase,to=on?null:path.spot(u+roadAhead,toAt),soon=path.spot(u+roadSoon,soonAt),sx=soon.x+offX-X,sz=soon.z+offZ-Z,run=Math.sqrt(sx*sx+sz*sz)||1,pace=run/roadSoon
                let near=neighbors
                if(rec.kerb||rec.fright)leave(road)
                else if(!(on||rec.onRoad(to.x,to.z)))decide(road,time,0,false,0,looks(neighbors,X,up,Z,sx/run,sz/run,pace))
                else{
                  // Where its way leaves the road again, looked for once.
                  if(!(road.end>u&&road.end<u+roadMost)){
                    let k=on?.5:roadAhead+.5
                    for(;k<roadMost;k+=.5){const q=path.spot(u+k,endAt);if(!rec.onRoad(q.x,q.z))break}
                    road.end=u+k
                  }
                  const secs=road.end-u,q=path.spot(road.end,endAt),dx=q.x-X,dz=q.z-Z,far=Math.sqrt(dx*dx+dz*dz)
                  if(secs>=roadMost-.5||far<.3)leave(road)
                  else decide(road,time,on?2:1,zebraAt(t.crossWalks,X,Z),bides,looks(near=roadSight(obstacles,X,Z),X,up,Z,sx/run,sz/run,pace,dx/far,dz/far,secs+.3,far/secs))
                }
                // B2385: and whether its next steps, or standing there, bring it and a body together.
                if(!rec.fright){const away=evade(road,near,X,up,Z,path,u,offX,offZ,hx,hz,rec.kerb?1:on?2:0,fits);if(away)stepTo=away;if(road.soon)stepAt=time+.1}
                neighbors.length=0
                rec.asks=road.asks
              }
              // B2136: eased as a place beside its way, not as a distance to its right: that swung round with it at a corner, and it was
              // two metres off in one picture, in front of a car.
              if(!still&&(stepTo||offX||offZ)){
                const g=Math.min(.1,Math.max(0,time-(prev??time))),dx=-Math.cos(heading)*stepTo-offX,dz=Math.sin(heading)*stepTo-offZ,far=Math.sqrt(dx*dx+dz*dz),go=giveEase(0,far,g)
                swerving=far>.01
                if(go===far){offX+=dx;offZ+=dz}else{offX+=dx/far*go;offZ+=dz/far*go}
              }
              X+=offX;Z+=offZ
            }
            // B1183: beside its leader where the pavement is wide enough for it, else behind.
            // B2173: it goes on as it went between two decisions (traffic-turns.js) only as far as its way is straight and it steps round nobody.
            if(by){X+=by.x;Z+=by.z;tick.seated.till=swerving?time:time+path.straight()}
            // B2385: nor does one alone go on past its turn, or as before when it has just stopped or set off.
            else if(walk){tick.seated.till=road.wait!==waited?time:time+path.straight();waited=road.wait}
            if(!walk){
              if(stopped)due=car.speed=0
              // A new tile can arrive with a car already on the road in
              // front of the player. Run its route offstage until clear.
              if(car.entering&&!gone)car.entering=gone=watched({x:X,z:Z})
              // B2136: nor onto another: neither one sent out nor one that starts its trip over.
              if(gone)fresh=true
              else if(fresh&&!follows)fresh=gone=car.turns&&!clearOfTurn(car.turns,path.phase)||!roomAt(obstacles,X,Z,time,tow[type]?[Math.sin(heading),Math.cos(heading)]:null)
              const was=lane,off=aside+(car.mv.shift||0)
              lane=gone?null:{x:X,y:actor.position.y,z:Z,a:heading+Math.PI}
              // B2388: to the right of its lane for oncoming traffic, round something, or in the lane it changes to: another line it steers for.
              if(gone||!full)wheels4.on=false
              if(!gone&&wheels4.on&&was&&prev!==null){
                drive(wheels4,path,dt,follows?Math.max(due,Math.min(2,(wheels4.lag-.08)*1.5)):due,goal+(car.mv.shift||0),free,grip.now,follows) // one that follows another page's word rolls on to where that has it
                const f=wheels4.foot;lane.x=f[0];lane.z=f[1];lane.a=f[2];X=wheels4.b[0];Z=wheels4.b[1];aside=wheels4.off-(car.mv.shift||0);car.speed=Math.max(0,wheels4.b[V])
              }else{
                if(!gone&&last!==null)car.speed=stopped?0:due
                X-=Math.cos(heading)*off;Z+=Math.sin(heading)*off
                if(!gone&&full)atWheel(wheels4,X,Z,heading+Math.PI,due,off)
              }
            }
            // A car between two trips waits far off the map, where nobody can meet or steal it, and
            // does not start again in front of the player.
            const metres=px===undefined?0:Math.hypot(px-X,pz-Z) // B1982: from the player, once for all below
            afar=!rec.talking&&!still&&(gone||metres>RESTFAR+5)
            if(gone){up=-Infinity;if(!walk){settle(car);aside=goal=0;if(car.turns)letGo(car.turns)}actor.position.set(X+5e5,-60,Z);return afar?metres>DEEP?DEEPLY:AFAR:undefined}
            // B1419: from the height it stood at, so traffic under a bridge stays on the road below. B958: starting out (or
            // back from a trip) on the deck it heads along, else on the ground, so none pops onto a viaduct it passes under.
            // B1982: out of the picture there it stands on one answer as long as one far off.
            const slack=afar&&actor.userData.unseen===true?metres>DEEP?3:1.2:slackAt(metres)
            // B2067: only who walks through the underpass is ever under the street: he begins there, and nobody else falls in. His
            // height is never a stride old, or he would come to the roof with that of the street.
            if(!deep){if(below(X,Z,up))up=-Infinity}
            else if((up===undefined||up===-Infinity)&&underStreet(X,Z))up=-1e6
            const was=up;up=footing(walls.raised.of(X,Z),X,Z,up,heading,deep||walk&&(climbing(X,Z)||onViruSteps(X,Z)||stairAt(t.grades,X,Z))?Math.min(slack,.15):slack)
            if(deep&&up>was+1.2&&was>-1e5&&aisle(X,Z)<0)up=was // a shoulder in the wall, beside a friend, is not up on the street
            actor.position.set(X,up+.08,Z)
            const yaw=!walk&&wheels4.on?wheels4.b[2]:heading+Math.PI
            if(rec.fright&&fright)actor.rotation.y=fright.look?facing(X,Z,fright.x,fright.z):fright.back?heading:yaw // B1180
            else if(walk||metres>=160||metres>DEEP&&actor.userData.unseen===true)actor.rotation.y=yaw // B1982: nobody sees its tilt there
            // B1142: a car near the player stands on its four wheels, pitched and rolled with the ground (ground-contact-rules.js).
            if(!walk&&metres<160&&!(metres>DEEP&&actor.userData.unseen===true)){const g=lies(walls.raised.of(X,Z),type,X,Z,yaw,up,wheelAt,slack);car.pitch=easeTilt(car.pitch,g.pitch,dt);car.roll=easeTilt(car.roll,g.roll,dt);actor.rotation.set(car.pitch,yaw,car.roll,'YXZ')}
            // B1176: stopped by its habit, as its role lets it (B1197 rec.role): a window on the houses' side, found once a stop.
            const pausing=walk&&!fright&&!rec.talking&&!still&&!rec.kerb?restInto(time,habit):-1,doing=pausing>=0?habitShown(habit.kind,rec.role):null
            if(doing==='window'){
              const slot=Math.floor(time/habit.every)
              if(slot!==restSlot){restSlot=slot;const rx=-Math.cos(heading)*2.5,rz=Math.sin(heading)*2.5;restSide=wallAt?.(X+rx,Z+rz)?1:wallAt?.(X-rx,Z-rz)?-1:1}
              actor.rotation.y+=habitTurn(doing,restSide,pausing,habit)
            }
            if(walk&&!rec.talking){
              // B1475: counted, posed limbs against moves only (paced, unseen or drawn far off).
              if(!poseDue(time,prev,seed,X,Z,px,pz,players))crowd.frame.simple++
              else if(!wheels){const posed=stepNpc(actor,time,offset);crowd.frame[posed?'posed':'simple']++;if(posed&&doing)habitPose(doing,actor.userData.joints,time)}
              else if(!actor.userData.unseen){roll(actor,actor,wheels.type,speed,time);crowd.frame.posed++}
              else crowd.frame.simple++
            }
            return afar?metres>DEEP?DEEPLY:AFAR:undefined // B1982: left till its turn while out of the picture (traffic-turns.js)
          }
          tick.seated={is:walk?rec:car,walks:!!walk,actor,seat:place}
          if(walk)t.traffic.push(tick)
          else{
            actor.position.set(5e5,-60,0) // also between an idle build and the next update
            // B1982: on the road once a worker has found its way.
            left++;asks.push(ask(streets,base?.e||home,base?.from||[x,z],seed,type))
            coming.push([way=>{path=way;car.way=wayOf(path);if(tow[type])car.turns=turnsOf(path,type,speed,car.seat);car.tick=tick;car.entering=!t.initial||!!t.built;t.cars.push(car);t.traffic.push(tick)},{x:mid[0],z:mid[1]}])
          }
          // Every other walker shares its pavement with an animal closer to the walls (not the crowd's extra ones, B1594).
          if(walk&&seed%2===0&&!wheels&&!extra){
            // B1186: its own pace, boldness and rests (animal-ways-rules.js); a rest pitches it, so yaw first.
            if(late())yield
            const kind=animalKind(seed>>1),manner=animalWays(kind,seed+t.x*.0137+t.z*.0291),pet=animal(t.dynamic,kind,seed),pace=kinds[kind].speed*(manner?.pace??1)
            pet.rotation.order='YXZ'
            let planning=null,trail=null,known=-1,lift=0,gone=false,low,rested=0
            const place=seat('animal')
            const stood=standing(heightAt)
            pet.visible=false
            // A petted animal stops until `until` and wriggles instead of walking.
            // B1187: shift moves it along its trail while it runs from a fright (animal-fear.js sets fright).
            const friend={actor:pet,kind,until:0,held:0,last:null,shift:0,fright:null,ways:manner}
            t.animals.push(friend)
            const roam=(time,px,pz,obstacles,horn,boxes,players)=>{
              // B1475: indoors with its walker.
              if(rec.on===false){if(!gone){gone=true;pet.visible=false;pet.position.set(5e5,-60,0)}return OFF}
              if(gone){gone=false;pet.visible=!!trail}
              if(planning?.done){const way=planning.way;planning=null;trail=way&&sampler(way,pace);pet.visible=!!trail}
              const later=known!==walls.version&&walls.left>0&&!(trail&&pet.userData.unseen!==true)&&puts(rec.at,px,pz)
              if(!later&&known!==walls.version&&walls.left>0&&!walls.stale(legs,known))known=walls.version
              if(!later&&planning===null&&known!==walls.version&&walls.turn()){
                known=walls.version;const o={wall:walls.along(legs),crossings:t.crossWalks,onRoad:surface.under},legsOf=function*(){return (yield* walking.planOf(legs,{...o,extra:1.1}))||(yield* walking.planOf(legs,{...o,extra:.2}))}
                planning=walls.plans.add(legsOf())
              }
              if(!trail){pet.position.set(5e5,-60,0);return true}
              // B1837: as its walker does: out of the picture and away from the player it is moved on every few frames.
              if(friend.last!==null&&px!==undefined&&rests(G.quality,pet.userData.unseen,(pet.position.x-px)**2+(pet.position.z-pz)**2,time-friend.last,rested,G.halved,myTurn(place))){rested++;return}
              rested=0
              // Petted, it stands still; a rest in that time stood it still already (B1186).
              if(friend.last!==null){const e=Math.min(time,friend.until),s=friend.last;if(e>s)friend.held+=Math.max(0,e-s-(restedFor(e,manner)-restedFor(s,manner)))}
              const prev=friend.last
              friend.last=time
              let scared=friend.fright
              if(scared&&prev!==null){
                if(scared.until==null){
                  const c=time-friend.held-restedFor(time,manner)+friend.shift+offset/pace+40,a=trail.at(c),b=trail.at(c+.5)
                  scared.until=time+scared.for;scared.back=!onward(a.x,a.z,b.x-a.x,b.z-a.z,scared.x,scared.z);friend.until=Math.min(friend.until,time)
                }
                // A rest's clock stands still, so a run from a rest adds the walk it leaves out.
                if(time<scared.until)friend.shift+=(scamper(scared.back,scared.run)+(restingNow(time,manner)?1:0))*Math.min(.1,Math.max(0,time-prev))
                else scared=friend.fright=null
              }
              const clock=time-friend.held-restedFor(time,manner)+friend.shift,dozing=!scared&&restingNow(time,manner)
              const {x:X,z:Z,heading}=trail.now(clock+offset/pace+40)
              // B1837: far off, the ground is asked for again only after a step or two, as for the walkers (standing.js).
              const metres=px===undefined?0:Math.hypot(px-X,pz-Z)
              if(low===undefined&&way.below&&underStreet(X,Z))low=-1e6 // B2067
              low=stood(walls.raised.of(X,Z),X,Z,low,undefined,slackAt(metres))
              pet.userData.ground=low+.02
              pet.position.set(X,pet.userData.ground,Z);pet.rotation.y=heading+(scared?.back?0:Math.PI)
              if(pet.userData.unseen)return metres>DEEP?DEEPLY:metres>RESTFAR+5?AFAR:undefined // B1385
              if(time<friend.until&&pet.userData.pleased){pet.userData.pleased(time);lift=0}
              else if(scared||prev<friend.until||poseDue(time,prev,seed+7,X,Z,px,pz,players)){
                pet.userData.calm?.()
                if(dozing&&pet.userData.rest)pet.userData.rest(time)
                else pet.userData.animate(scared?time*pace*6*scared.run:clock*pace*6)
                lift=pet.position.y-pet.userData.ground
              }else pet.position.y+=lift
              return metres>DEEP?DEEPLY:metres>RESTFAR+5?AFAR:undefined // B1982: seen from afar it goes on evenly between its steps (traffic-turns.js)
            }
            roam.seated={is:null,walks:false,actor:pet,seat:place}
            t.traffic.push(roam)
          }
          }catch(e){back();if(index===first)index++;fault(t,walk?'jalakäija':'auto',e,{x:mid[0],z:mid[1]})}
        }
      }
    }
  }
  yield
  finding=rounds(street.work||{},asks);const laidBy=street.work
  yield* pave(t,street)
  yield
  if(finding.done)yield* send()
  // B1982: all that stands by the streets, by a worker where there is one (street-side.js).
  yield* streetSide(t,{streets,under:surface.under,sites,junction:junction.signs,crossing:crossings.signs,zebras:zebraSigns,laid:laidBy})
  while(finding&&!finding.done&&performance.now()<finding.late)yield 'wait'
  if(finding)yield* send()
}
