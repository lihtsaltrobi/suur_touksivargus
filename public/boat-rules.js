// B889: boats from the Linnahall quay out to sea and to Aegna. Pure rules shared by
// the game, the server and the tests: boat types, hull steps, open sea beyond the
// coast data, the Aegna outline and landing points.
import {project} from './projection.js'
import {subs} from './sub-rules.js' // B2092

// keel: how soon it stops sliding sideways, 1/s (B2332).
// kg: what it weighs with all that is in it, for when two of them meet (boat-bump-rules.js, B2357).
// Kalapaat is slow and sturdy (a bump only slows it), the jaht is fast under sail.
export const boats={
  kala:{name:'Kalapaat',speed:16,back:4,accel:2.6,brake:5,turn:.8,length:7,beam:2.6,bounce:.5,sturdy:true,keel:4,kg:4200},
  jaht:{name:'Jaht',speed:30,back:3,accel:3.4,brake:4,turn:.55,length:9,beam:2.4,bounce:0,sturdy:false,keel:4.5,kg:3600},
  // B1657: the Purjekas: a slow motor with the sails down (speed), the wind drives it with them up (sail-rules.js).
  purje:{name:'Purjekas',speed:5,back:2,accel:1.6,brake:1.4,turn:.7,length:8,beam:2.6,bounce:.2,sturdy:false,sails:true,kg:2800},
  // B2069: two that are only sold (craft-types.js): the rubber boat, light and quick to turn, and the fast motor boat.
  rib:{name:'Kummipaat',speed:18,back:5,accel:5,brake:6,turn:1.15,length:4.6,beam:2.1,bounce:.45,sturdy:true,keel:2.2,kg:450},
  kaater:{name:'Kaater',speed:36,back:5,accel:6,brake:5,turn:.75,length:7.4,beam:2.4,bounce:.1,sturdy:false,keel:3,kg:2200},
  // B2092: the submarines, on the water boats like the others; under it sub-rules.js has the say.
  ...Object.fromEntries(Object.entries({vaatleja:'Vaatleja',aknalaev:'Aknalaev',kuldkala:'Kuldkala'}).map(([k,name])=>{const {speed,back,accel,brake,turn,long,round}=subs[k];return [k,{name,speed,back,accel,brake,turn,length:long,beam:round*2,bounce:.1,sturdy:true,sub:true,kg:Math.round(2200*round*round*long/1000)*1000}]})),
}
export const validBoat=v=>typeof v==='string'&&Object.hasOwn(boats,v)?v:undefined
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))

// Aegna (real coordinates, roughly its outline) holds a made-up prison. Local
// points are metres from the island's middle; the notch in the south is the pier.
export const aegna=(([x,z])=>({x,z}))(project([24.757,59.578]))
const outline=[[0,-1050],[350,-950],[620,-700],[720,-350],[700,0],[620,380],[480,720],[250,900],[-60,960],
  [-178,945],[-178,1000],[-182,1000],[-182,942],[-300,930],[-520,780],[-660,480],[-720,100],[-680,-300],[-520,-650],[-280,-920]]
export const island=outline.map(([u,v])=>[aegna.x+u,aegna.z+v])
export function onIsland(x,z){
  let odd=false
  for(let i=0,j=island.length-1;i<island.length;j=i++){
    const [a,b]=island[i],[u,v]=island[j]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
// The coast data stops 9.5 km north of the office; beyond it, west of Viimsi, is open sea.
export const openArea={west:-7600,east:3300,north:-19000,south:-9500}
export const openSea=(x,z)=>z<openArea.south&&z>openArea.north&&x>openArea.west&&x<openArea.east&&!onIsland(x,z)

// Landing points: the boat berths at `boat`, the player steps off at `step` (dry land).
const at=(u,v)=>({x:aegna.x+u,z:aegna.z+v})
export const landings=[
  {id:'linnahall',name:'Linnahalli paadisadam',boat:{x:1458,z:-1160,a:0},step:{x:1442,z:-1160,a:Math.PI/2},scope:{x:1443,z:-1150}},
  {id:'aegna',name:'Aegna sadam',boat:{...at(-172,994),a:Math.PI},step:{...at(-180,996),a:0},scope:{...at(-188,936)}},
  {id:'rand',name:'Aegna rand',boat:{...at(430,780),a:-2.47},step:{...at(418,755),a:.67},scope:null},
]
// B1658: heights are over the ground under a point: on the water that is the sea bed, which the sea's surface lies
// .23 over (sea.js bay). B889 wrote the Linnahall quay's heights over the game's 0 while all ground lay at 0; B1012
// moved 0 to the office's street (streets.js datum, 14.8 m above the sea) and the pier with its two boats stayed
// standing 15 m over the water. A boat's deck rides this high over the ground, sailing (boats.js) or moored.
export const ride=.35,surface=.23
// The quay: the pier along the shore with the two hire boats moored on its sea side, a gangway from the shore at the
// step-off point onto it. The pier runs along z (w across, l along).
export const quay={
  pier:{x:1452,z:-1170,w:4,l:64,top:1},
  gangway:{x0:1442,x1:1450.2,z:-1160,w:2.4},
  moored:[{type:'kala',x:1458,z:-1182,a:0},{type:'jaht',x:1458,z:-1198,a:0},{type:'purje',x:1458,z:-1148,a:0}], // B1657: the Purjekas
}
// B1657: a Purjekas also lies at a yacht harbour's floating jetty (ships.js draws the jetties from harbour-data.js):
// `boat` where it lies alongside, `step` the point on the jetty beside it where E boards it and where one steps off.
// Noblessner: near the sea end of the long eastern jetty, on its west side clear of the moored yachts, the bow towards
// the open water past the end.
export const berths=[
  {id:'noblessner',name:'Noblessneri jahisadam',type:'purje',boat:{x:38.5,z:-1782,a:-.56},step:{x:40.7,z:-1780.6,a:2.58}},
]
// The berth whose jetty point one stands beside, if any.
export const berthBeside=(x,z,r=3)=>berths.find(m=>Math.hypot(x-m.step.x,z-m.step.z)<r)||null
// The walkable floors as movement.js reads them (shapes.js boxes; roofAt: the floor's height at a point): the pier
// deck and the gangway rising from the shore onto it. ground(x,z) is the ground's height there.
export function quayFloors(ground){
  const {pier:P,gangway:G}=quay,deck=ground(P.x,P.z)+P.top,shore=ground(G.x0,G.z)+.05
  const box=(x,z,w,d,roofAt)=>({x,z,w,d,h:deck,a:0,c:1,s:0,roofAt})
  return [box(P.x,P.z,P.w,P.l,()=>deck),
    box((G.x0+G.x1)/2,G.z,G.x1-G.x0,G.w,x=>shore+(deck-shore)*clamp((x-G.x0)/(G.x1-G.x0),0,1))]
}
// Aegna's pier runs out south along the island's notch: a ramp from the shore, then the deck over the water. The
// landing's step-off point lies on the deck's far end.
export const aegnaPier={x:aegna.x-180,z0:aegna.z+942,z1:aegna.z+1000,w:4,top:1,ramp:8}
export function aegnaFloors(ground){
  const P=aegnaPier,deck=ground(P.x,P.z1)+P.top,shore=ground(P.x,P.z0)+.05,mid=P.z0+P.ramp
  const box=(z0,z1,roofAt)=>({x:P.x,z:(z0+z1)/2,w:P.w,d:z1-z0,h:Math.max(deck,shore),a:0,c:1,s:0,roofAt})
  return [box(mid,P.z1,()=>deck),box(P.z0,mid,(x,z)=>shore+(deck-shore)*clamp((z-P.z0)/P.ramp,0,1))]
}
// The height one stands at on x,z: the ground, or a pier's floor over it.
export function standAt(x,z,ground){
  let y=ground(x,z)
  for(const f of [...quayFloors(ground),...aegnaFloors(ground)])
    if(Math.abs(x-f.x)<f.w/2&&Math.abs(z-f.z)<f.d/2)y=Math.max(y,f.roofAt(x,z))
  return y
}
// Whether x,z lies under the pier (a boat does not sail through it).
export const underPier=(x,z,r=0)=>Math.abs(x-quay.pier.x)<quay.pier.w/2+r&&Math.abs(z-quay.pier.z)<quay.pier.l/2+r
// The moored boat whose side one stands beside on the pier, if any.
export function mooredBeside(x,z,r=3){
  return quay.moored.find(m=>Math.hypot(x-(quay.pier.x+quay.pier.w/2-.6),z-m.z)<r)||null
}
// The landing (or B1657 yacht-harbour berth) whose berth the boat is near, if any.
export function landingNear(b,r=18){
  let best=null,d=r
  for(const l of [...landings,...berths]){const e=Math.hypot(b.x-l.boat.x,b.z-l.boat.z);if(e<d){d=e;best=l}}
  return best
}
// The four hull points (bow, stern and both sides) of a boat at x,z facing a.
export function hull(type,x,z,a){
  const {length,beam}=boats[type],fx=-Math.sin(a),fz=-Math.cos(a)
  return [[x+fx*length/2,z+fz*length/2],[x-fx*length/2,z-fz*length/2],[x-fz*beam/2,z+fx*beam/2],[x+fz*beam/2,z-fx*beam/2]]
}
// water.fits (boat-bridges.js, B2383): whether the whole boat has room there, under a bridge.
export const afloat=(type,x,z,a,water)=>hull(type,x,z,a).every(([u,v])=>water(u,v))&&(!water.fits||water.fits(type,x,z,a))
export const craft=(type,at)=>({type,x:at.x,z:at.z,a:at.a??0,speed:0})

// One step. input {throttle,turn} in -1…1; water(x,z) says whether a point is water.
// The bow never leaves the water: on land the boat bounces back ('bump').
// B1657: drive (sail-rules.js stepSail) replaces the throttle: want, the speed to reach; drift {x,z}, m/s the wind
// pushes it sideways; grip, the least the rudder answers at a standstill.
export function stepBoat(b,{throttle=0,turn=0},dt,water,drive=null){
  const s=boats[b.type]
  const want=drive?drive.want:throttle>0?throttle*s.speed:throttle*s.back
  const rate=Math.abs(want)>Math.abs(b.speed)&&Math.sign(want||1)===Math.sign(b.speed||want)?s.accel:s.brake
  b.speed+=clamp(want-b.speed,-rate*dt,rate*dt)
  // A boat steers only while it moves; backing up swaps the rudder.
  const grip=drive?Math.max(drive.grip||0,clamp(Math.abs(b.speed)/4,0,1))*(b.speed<0?-1:1):clamp(Math.abs(b.speed)/4,0,1)*Math.sign(b.speed)
  const a=b.a+turn*s.turn*grip*dt
  const x=b.x-Math.sin(a)*b.speed*dt+(drive?.drift?.x||0)*dt,z=b.z-Math.cos(a)*b.speed*dt+(drive?.drift?.z||0)*dt
  // B2332: out of a turn it slides to the outside of it, a light one more than a heavy one, and the way it makes stays as long.
  if(!drive&&s.keel){
    const slip=b.slip||0,to=clamp(turn*s.turn*grip*b.speed/s.keel,-.24*Math.abs(b.speed),.24*Math.abs(b.speed))
    b.slip=slip+(to-slip)*(1-Math.exp(-s.keel*dt))
    if(Math.abs(b.slip)>.01){
      const c=Math.cos(a),n=Math.sin(a),on=Math.sign(b.speed)*Math.sqrt(Math.max(0,b.speed*b.speed-b.slip*b.slip)),X=b.x+(c*b.slip-n*on)*dt,Z=b.z-(n*b.slip+c*on)*dt
      if(afloat(b.type,X,Z,a,water)){b.x=X;b.z=Z;b.a=a;return ''}
    }
  }
  if(afloat(b.type,x,z,a,water)){b.x=x;b.z=z;b.a=a;return ''}
  // B2332: along a shore or a quay met at a slant it scrapes on, slower, and is turned the way it goes; only what runs straight at it stops.
  const off=!drive&&shoreAt(b.type,b.x,b.z,water)
  if(off){
    const dir=Math.sign(b.speed)||1,vx=-Math.sin(b.a)*dir,vz=-Math.cos(b.a)*dir,into=-(vx*off.x+vz*off.z)
    if(into>0&&into<.6){
      const go=Math.abs(b.speed)*(1-into)*dt,tx=vx+off.x*(into+.06),tz=vz+off.z*(into+.06),l=Math.hypot(tx,tz),want=Math.atan2(-tx*dir,-tz*dir)
      const turned=b.a+clamp(Math.atan2(Math.sin(want-b.a),Math.cos(want-b.a)),-1.2*dt,1.2*dt)
      for(const heading of [turned,b.a]){
        const X=b.x+tx/l*go,Z=b.z+tz/l*go
        if(afloat(b.type,X,Z,heading,water)){b.x=X;b.z=Z;b.a=heading;b.slip=0;b.speed*=Math.exp(-(.5+3*into)*dt);b.into=into;return 'scrape'}
      }
    }
  }
  b.speed=-b.speed*s.bounce;b.slip=0
  return 'bump'
}
// Which way the open water lies from a boat that touches the shore: a unit vector, or null in the middle of either.
function shoreAt(type,x,z,water){
  const r=boats[type].length*.5+1.5;let dx=0,dz=0
  for(let i=0;i<12;i++){const u=Math.sin(i*Math.PI/6),v=Math.cos(i*Math.PI/6);if(!water(x+u*r,z+v*r)){dx-=u;dz-=v}}
  const l=Math.hypot(dx,dz)
  return l>.5?{x:dx/l,z:dz/l}:null
}

// B2069: what a run at the shore at so many m/s does to a boat of one's own, of the 3 that sink it: nothing below 7, a sturdy one a third.
export const harm=(type,speed)=>speed<7?0:Math.min(1.6,(speed-5)**2/320)*(boats[type].sturdy?.35:1)

// Binoculars narrow the view six times and push the fog out to see the far shore.
export const binoculars={zoom:6,fog:5}
export const zoomFov=fov=>fov/binoculars.zoom
