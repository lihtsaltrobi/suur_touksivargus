import {box,cyl,sign,group,batch,ink,white,yellow,tree} from '../../art.js'
import {solid,aside} from '../../city.js'
import {R,L,width,lapsToWin,gates,grid,progress,centreLine} from './laps.js'
import {along,spot} from '../../venues.js'

// Ringrada: an oval race track. Everyone who enters gets a sports car on the
// grid, a countdown starts, and the first to three laps wins the round. The marker
// stands at Linnahall, on the Logi tänav side of the concrete arena.
export const manifest={name:'Ringrada',at:along(1342,-705),icon:'⚐',color:0xff3b30,peaceful:true}
const paints=[0xff3b30,0x2f80ff,0xffc400,0x19c37d,0xff8c1a,0xb34dff]
let w,run,round,seat

function track(g){
  box(g,0x5f8f55,0,-.3,0,110,.4,190)
  // The asphalt follows the centre line as overlapping slabs.
  const line=centreLine(3)
  line.forEach(([x,z],i)=>{
    const [nx,nz]=line[(i+1)%line.length],a=Math.atan2(nx-x,nz-z)
    box(g,0x4a4a55,(x+nx)/2,-.08,(z+nz)/2,width,.16,3.3).rotation.y=a
  })
  // Barriers on both edges, as short rotated boxes that the engine's walls follow.
  for(const side of [-1,1]){
    const edge=centreLine(4).map(([x,z])=>{
      const away=Math.abs(x)===R&&Math.abs(z)<=L?[Math.sign(x),0]:[x/Math.hypot(x,z-Math.sign(z)*L),(z-Math.sign(z)*L)/Math.hypot(x,z-Math.sign(z)*L)]
      return [x+away[0]*side*(width/2+.6),z+away[1]*side*(width/2+.6)]
    })
    edge.forEach(([x,z],i)=>{
      const [nx,nz]=edge[(i+1)%edge.length],len=Math.hypot(nx-x,nz-z),a=Math.atan2(nx-x,nz-z)
      box(g,i%2?0xf4f4f4:0xd5262b,(x+nx)/2,.45,(z+nz)/2,.5,.9,len+.3).rotation.y=a
      w.solids.push(solid((x+nx)/2,(z+nz)/2,.5,len+.3,.9,a))
    })
  }
  // Start line, gate posts and a grandstand sign.
  for(let i=0;i<6;i++)box(g,i%2?white:ink,R-width/2+1+i*2,.02,0,2,.03,1.2)
  gates.forEach(([x,z],i)=>{
    for(const d of [-1,1]){
      const along=Math.abs(x)===R?[0,1]:[1,0]
      cyl(g,i?yellow:0xff3b30,x+along[0]*d*(width/2+1.2),2,z+along[1]*d*(width/2+1.2),.18,4,.18)
    }
  })
  sign(g,'RINGRADA 62',R+16,5,0,14,2.2,'#202838','#ffce42').rotation.y=-Math.PI/2
  for(let z=-60;z<=60;z+=20)tree(g,R+14,0,z,1.1)
  for(let z=-60;z<=60;z+=20)tree(g,-R-14,0,z,1.1)
  batch(g)
}

function seatCar(){
  const spot=grid(seat)
  w.warp(spot.x,spot.z,spot.a)
  Object.assign(w.p,{ride:'Sport',color:paints[seat%paints.length],speed:0,side:0,yaw:0,steer:0,drift:0,wear:0,gear:1})
}
export function enter(world){
  w=world;round=w.state.round||0
  seat=w.members.indexOf(w.net.id)
  run={next:0,lap:0,crossed:null}
  track(w.root)
  seatCar()
}
function share(patch){w.change(patch)}
export function tick(dt){
  const s=w.state,p=w.p,now=w.now()
  // The first member arms the countdown; the winner of a round starts the next one.
  if(w.members[0]===w.net.id&&!s.start)share({start:now+6000,laps:{}})
  if(round!==(s.round||0)){
    round=s.round||0
    if(s.winner===w.net.id){w.stats.money+=50;w.toast('You won the race · +€50')}
    else w.toast(w.name(s.winner)+' wins the race')
    run={next:0,lap:0,crossed:null};seatCar()
  }
  if(!p.ride){p.ride='Sport';p.color=paints[seat%paints.length];w.toast('Stay in the car until the finish')}
  const started=s.start&&now>=s.start
  if(!started){p.speed=p.side=p.yaw=0;const spot=grid(seat);p.x=spot.x;p.z=spot.z}
  else{
    const before=run
    run=progress(run,p)
    if(run!==before){
      if(run.lap!==before.lap)w.toast(run.lap>=lapsToWin?'Finish!':'Lap '+(run.lap+1)+' of '+lapsToWin)
      share({laps:{...(s.laps||{}),[w.net.id]:run.lap*4+run.next}})
      if(run.lap>=lapsToWin)share({winner:w.net.id,round:round+1,start:now+8000,laps:{}})
    }
  }
  const standings=w.members.map(id=>[id,s.laps?.[id]||0]).sort((a,b)=>b[1]-a[1])
  const place=standings.findIndex(([id])=>id===w.net.id)+1
  const leader=standings[0]&&standings[0][0]!==w.net.id?' · Leader '+w.name(standings[0][0]):''
  const countdown=s.start&&now<s.start?'Start in '+Math.ceil((s.start-now)/1000)+' s':'Lap '+Math.min(lapsToWin,run.lap+1)+'/'+lapsToWin+' · P'+place+' of '+w.members.length
  return countdown+leader+' · WASD drive · Space handbrake · X leave'
}
export function exit(){
  if(w){Object.assign(w.p,{ride:'',speed:0,side:0,yaw:0,steer:0,drift:0,skid:0,gear:0});delete w.p.color}
  w=run=null
}

// B925: a chequered start arch beside the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const d of [-1,1])box(g,ink,d*.9,1.1,0,.1,2.2,.1)
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?ink:white,-.79+i*.225,2.05+j*.2,0,.225,.2,.05)
}
