import {box,cyl,sign,group,batch,ink,white,yellow,tree,vehicle,dispose} from '../../art.js'
import {solid,aside} from '../../city.js'
import {cars as carNames} from '../../parody-names.js'
import {tracks,track,lapLength,gates,grid,at,fresh,progress,lapsDone,finished,gateCount,
  rivals,pace,distanceAt,rivalPassed,clock,field} from './laps.js'
import {along,spot} from '../../venues.js'
import {earn} from '../../earn.js'
import {prizes as purses} from '../../earn-rules.js'
import {games} from '../../scores-rules.js'
import {keepFor} from '../../frame-rules.js'

// Ringrada (B1047): three short tracks, four cars to choose from and made-up rivals who
// fill the grid up to four cars. The first member arms the countdown; during it T changes
// the track and 1–4 the car. A race ends when every player is home, or 20 s after the
// first car crosses the line. Lap times and the best lap per track and car stay in this
// browser. The marker stands at Linnahall, on the Logi tänav side of the concrete arena.
export const manifest={name:'Ringrada',at:along(1342,-705),icon:'⚐',color:0xff3b30,peaceful:true}
const paints=[0xff3b30,0x2f80ff,0xffc400,0x19c37d,0xff8c1a,0xb34dff]
const garage=['Sport','Car','SUV','Estate']
const prizes=purses.race
let w,run,round,seat,myFinish=0,scene,walls=[],shownTrack=-1,cars=[],paces=[],lapStart=0,best=0,was=0,paid=-1,place=0,resetAt=0,car='Sport'

const store={
  get(k){try{return localStorage.getItem(k)}catch{return null}},
  set(k,v){try{localStorage.setItem(k,v)}catch{}},
}
// B2000: a new season, as on the shared board: the laps from when the cars held better in bends stay under their old key.
const oldKey=t=>'race:best:'+t.id+':'+car,bestKey=t=>'race:best:'+games['race-'+t.id].season+':'+t.id+':'+car
const bests=t=>{best=+store.get(bestKey(t))||0;was=+store.get(oldKey(t))||0}

function draw(t){
  if(scene)dispose(scene)
  w.solids=w.solids.filter(s=>!walls.includes(s));walls=[]
  scene=group(w.root)
  const xs=t.line.map(p=>p[0]),zs=t.line.map(p=>p[1])
  const [x0,x1,z0,z1]=[Math.min(...xs)-40,Math.max(...xs)+40,Math.min(...zs)-40,Math.max(...zs)+40]
  const g=group(scene)
  box(g,0x5f8f55,(x0+x1)/2,-.3,(z0+z1)/2,x1-x0,.4,z1-z0)
  // The asphalt follows the centre line as overlapping slabs, kerbs on the edges.
  t.line.forEach(([x,z],i)=>{
    const [nx,nz]=t.line[(i+1)%t.line.length],a=Math.atan2(nx-x,nz-z),len=Math.hypot(nx-x,nz-z)+.4
    box(g,0x4a4a55,(x+nx)/2,-.08,(z+nz)/2,t.width,.16,len).rotation.y=a
    for(const side of [-1,1]){
      const ox=Math.cos(a)*side*(t.width/2-.3),oz=-Math.sin(a)*side*(t.width/2-.3)
      box(g,i%2?white:0xd5262b,(x+nx)/2+ox,-.05,(z+nz)/2+oz,.6,.18,len).rotation.y=a
    }
  })
  // Barriers on both edges, as short rotated boxes that the engine's walls follow.
  for(const side of [-1,1]){
    const edge=t.line.filter((_,i)=>i%2===0).map((_,k)=>at(t,k*2*lapLength(t)/t.line.length,side*(t.width/2+.8)))
    edge.forEach((p,i)=>{
      const q=edge[(i+1)%edge.length],len=Math.hypot(q.x-p.x,q.z-p.z),a=Math.atan2(q.x-p.x,q.z-p.z)
      box(g,i%2?0xf4f4f4:0xd5262b,(p.x+q.x)/2,.45,(p.z+q.z)/2,.5,.9,len+.3).rotation.y=a
      const s=solid((p.x+q.x)/2,(p.z+q.z)/2,.5,len+.3,.9,a)
      walls.push(s);w.solids.push(s)
    })
  }
  // Start line across the track, gate posts and a sign by the start.
  const s=at(t,0),across=[s.dz,-s.dx]
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    const o=-t.width/2+(i+.5)*t.width/8
    box(g,(i+j)%2?white:ink,s.x+across[0]*o+s.dx*(j-.5)*1.2,.02,s.z+across[1]*o+s.dz*(j-.5)*1.2,t.width/8,.03,1.2).rotation.y=Math.atan2(s.dx,s.dz)
  }
  gates(t).forEach(([x,z],i)=>{
    const d=at(t,i*lapLength(t)/gateCount)
    for(const side of [-1,1])cyl(g,i?yellow:0xff3b30,x+d.dz*side*(t.width/2+1.6),2,z-d.dx*side*(t.width/2+1.6),.18,4,.18)
  })
  const post=at(t,6,t.width/2+9)
  sign(g,'RINGRADA 62 · '+t.name.toUpperCase(),post.x,5,post.z,16,2.2,'#202838','#ffce42').rotation.y=s.a+Math.PI/2
  for(let x=x0+10;x<x1;x+=24)for(const z of [z0+6,z1-6])tree(g,x,0,z,1.1)
  for(let z=z0+30;z<z1-20;z+=24)for(const x of [x0+6,x1-6])tree(g,x,0,z,1.1)
  batch(g)
  shownTrack=t
}

function seatCar(t){
  const spot=grid(t,seat)
  w.warp(spot.x,spot.z,spot.a)
  Object.assign(w.p,{ride:car,color:paints[seat%paints.length],speed:0,side:0,yaw:0,steer:0,drift:0,skid:0,wear:0,gear:1})
}
// The rivals of this round: their grid slots follow the players' and their pace is fixed.
function line(t,s){
  for(const c of cars)dispose(c)
  cars=[];paces=[]
  const count=Math.max(0,Math.min(rivals.length,field-(s.racers||1)))
  for(let i=0;i<count;i++){
    const r=rivals[i],slot=(s.racers||1)+i,from=-8-Math.floor(slot/2)*7
    paces.push({...r,lane:slot%2?2.6:-2.6,p:pace(t,r.skill,from)})
    cars.push(vehicle(group(scene),'Sport',r.color))
  }
}
const elapsed=s=>s.start?(w.now()-s.start)/1000:0
function rivalNow(t,s,i){
  const r=paces[i],dist=distanceAt(r.p,elapsed(s))
  return {...at(t,dist,r.lane),dist,passed:rivalPassed(t,dist),finish:s.start+r.p.finish*1000}
}

function newRound(){
  const s=w.state,t=track(s.track)
  round=s.round||0;run=fresh();lapStart=0;paid=-1;place=0;myFinish=0
  seat=Math.max(0,w.members.indexOf(w.net.id))
  if(shownTrack!==t)draw(t)
  line(t,s);seatCar(t)
  bests(t)
}
export function enter(world){
  w=world;shownTrack=-1;scene=null;walls=[];cars=[]
  car=garage.includes(store.get('race:car'))?store.get('race:car'):'Sport'
  newRound()
}
const share=patch=>w.change(patch)
const host=()=>w.members[0]===w.net.id
const arm=(s,more={})=>share({start:w.now()+6000,racers:w.members.length,done:{},laps:{},...more})

export function key(code){
  const s=w.state,t=track(s.track),waiting=!s.start||w.now()<s.start
  const n=/^(?:Digit|Numpad)([1-4])$/.exec(code)
  if(n&&(waiting||finished(t,run))){
    car=garage[n[1]-1];store.set('race:car',car);bests(t)
    if(waiting)seatCar(t);else w.p.ride=car
    w.toast('Auto: '+carNames[car])
  }
  if(code==='KeyT'&&waiting){arm(s,{track:(tracks.indexOf(t)+1)%tracks.length});w.toast('Rada: '+track(tracks.indexOf(t)+1).name)}
  // Back onto the track at the last gate passed, facing the right way.
  if(code==='KeyR'&&!waiting&&!finished(t,run)&&w.now()>resetAt){
    resetAt=w.now()+3000
    const back=at(t,((run.next+gateCount-1)%gateCount)*lapLength(t)/gateCount+2)
    w.warp(back.x,back.z,back.a);Object.assign(w.p,{speed:0,side:0,yaw:0,drift:0,skid:0})
  }
}

export function tick(dt){
  const s=w.state,p=w.p,now=w.now(),t=track(s.track)
  if(host()&&!s.start)arm(s,{track:s.track||0})
  if(round!==(s.round||0)||shownTrack!==t){newRound();return 'Oota, rada saab kohe valmis'}
  if(!p.ride){p.ride=car;p.color=paints[seat%paints.length];w.toast('Püsi autos kuni finišini')}
  const started=s.start&&now>=s.start
  if(!started){p.speed=p.side=p.yaw=0;const g=grid(t,seat);p.x=g.x;p.z=g.z;p.a=g.a;lapStart=s.start||0}
  else if(!finished(t,run)){
    const before=run
    run=progress(t,run,p)
    if(run!==before){
      if(run.passed>1&&(run.passed-1)%gateCount===0){
        const lap=now-lapStart,record=!best||lap<best
        lapStart=now
        if(record){best=lap;store.set(bestKey(t),String(lap))}
        w.score?.('race-'+t.id,lap) // B966: the shared board keeps the best lap of the track
        w.toast((finished(t,run)?'Finiš! ':'Ring '+(lapsDone(run)+1)+'/'+t.laps+' · ')+'ring '+clock(lap)+(record?' · uus rekord!':''))
      }
      if(finished(t,run))myFinish=now
      const done=finished(t,run)?{...(s.done||{}),[w.net.id]:now}:s.done
      share({laps:{...(s.laps||{}),[w.net.id]:run.passed},done})
    }
  }
  // Rivals drive their line; they shove a car that gets in their way.
  const rivalsNow=paces.map((_,i)=>rivalNow(t,s,i))
  rivalsNow.forEach((r,i)=>{
    const c=cars[i];c.position.set(r.x,w.ground(r),r.z);c.rotation.y=r.a
    const dx=p.x-r.x,dz=p.z-r.z,d=Math.hypot(dx,dz)
    if(started&&d<2.4&&d>0){p.x=r.x+dx/d*2.4;p.z=r.z+dz/d*2.4;p.speed*=keepFor(.7,dt)} // B1052: per second, not per frame
  })
  // Standings: a finish time first, then gates passed.
  const racers=[
    ...w.members.map(id=>id===w.net.id?{id,name:w.name(id),passed:run.passed,finish:myFinish||undefined}:{id,name:w.name(id),passed:s.laps?.[id]||0,finish:s.done?.[id]}),
    ...rivalsNow.map((r,i)=>({id:'r'+i,name:paces[i].name,passed:r.passed,finish:now>=r.finish?r.finish:undefined})),
  ].sort((a,b)=>(a.finish??Infinity)-(b.finish??Infinity)||b.passed-a.passed)
  const mine=racers.findIndex(r=>r.id===w.net.id)+1
  // Prize money once, by the place at the line.
  if(finished(t,run)&&paid!==round){
    paid=round;place=mine
    const prize=prizes[place-1]||0
    // B1633: with the server's rules on (server/minigames.mjs) the server pays the place by its own finish times; else this page does.
    if(prize&&!w.net.games?.has('race'))earn(w.stats,prize,'race')
    w.toast('Lõpetasid '+place+'. kohal'+(prize?' · +€'+prize:'')+' · aeg '+clock(now-s.start))
  }
  // The host closes the race when every player is home or 20 s after the first finisher.
  const first=Math.min(...racers.map(r=>r.finish??Infinity))
  const allHome=w.members.every(id=>s.done?.[id])
  if(host()&&started&&(allHome||now>first+20000))arm(s,{round:(s.round||0)+1,track:(tracks.indexOf(t)+1)%tracks.length,start:now+8000})
  if(!s.start||now<s.start){
    const left=s.start?Math.ceil((s.start-now)/1000):6
    return 'Vali rada ja auto · '+t.name+', '+t.laps+' ringi · '+carNames[car]+' · start '+left+' s · T vaheta rada · 1–4 auto'+(best?' · parim ring '+clock(best):'')+(was?' · eelmisel hooajal '+clock(was):'')
  }
  if(finished(t,run))return 'Oota teisi, lõpetasid '+place+'. · '+racers.slice(0,3).map((r,i)=>(i+1)+'. '+r.name).join('  ')+' · X lahku'
  const leader=racers[0]&&racers[0].id!==w.net.id?' · liider '+racers[0].name:''
  return 'Sõida võidu: ring '+Math.min(t.laps,lapsDone(run)+1)+'/'+t.laps+' · '+mine+'. koht '+racers.length+'-st · '+clock(now-lapStart)+(best?' (parim '+clock(best)+')':'')+leader+' · R tagasi rajale · X lahku'
}
export function exit(){
  if(w){
    Object.assign(w.p,{ride:'',speed:0,side:0,yaw:0,steer:0,drift:0,skid:0,gear:0});delete w.p.color
    w.solids=w.solids.filter(s=>!walls.includes(s))
  }
  w=run=scene=null;walls=[];cars=[];paces=[];shownTrack=-1
}

// B925: a chequered start arch beside the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const d of [-1,1])box(g,ink,d*.9,1.1,0,.1,2.2,.1)
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?ink:white,-.79+i*.225,2.05+j*.2,0,.225,.2,.05)
}
