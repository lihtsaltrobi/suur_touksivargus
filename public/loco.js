// B1451: the L-2317 steam locomotive on its plinth by Balti jaam, between Toompuiestee 35 and the Shnelli
// hotel. OSM node 10095244490 (historic=locomotive, 59.43915 N, 24.73544 E) sits on a 24 m stub of track,
// the smokebox to the southwest towards the office and the tender to the hotel. Not drivable, but every
// part is solid, so it can be climbed by the cab steps and stood on.
import {group,box,cyl,sign} from './art.js'
import {owns} from './venues.js'

// The stub in game metres (rails.json.gz), northeast end first.
const mapped=[[74.73,-83.71],[64.53,-76.8],[54.67,-70.01]],ends=[mapped[0],mapped[2]]
const dx=ends[1][0]-ends[0][0],dz=ends[1][1]-ends[0][1],len=Math.hypot(dx,dz)
// The stub itself is drawn on the plinth here, not on the road beside it (road-art.js).
export const stub=line=>line.every(([x,z])=>mapped.some(e=>Math.hypot(x-e[0],z-e[1])<1))
// Local x runs along the track to the smokebox, local z across it (-z faces Toompuiestee).
// The mapped stub lies half on the service road's carriageway, so the plinth stands 3 m further northwest, on the grass.
const a=Math.atan2(-dz/len,dx/len),shift=3
export const loco={name:'Auruvedur L-2317',x:(ends[0][0]+ends[1][0])/2+Math.sin(a)*shift,z:(ends[0][1]+ends[1][1])/2+Math.cos(a)*shift,a,len}
export const world=(u,v)=>{const c=Math.cos(loco.a),s=Math.sin(loco.a);return [loco.x+u*c+v*s,loco.z-u*s+v*c]}
// Where the map sends a visitor: beside the plaque, on the Toompuiestee side.
export const front=(([x,z])=>({x,z}))(world(2,-5))
// Metres above the ground: the stone plinth, the rail tops, the running board, boiler, cab roof and tender.
export const tops={plinth:.45,rail:.78,board:2.38,boiler:4.4,cab:5.2,tender:4.3}
// Boxes in the local frame [u0,u1,v0,v1,top]: the parts a player bumps into and stands on. The cab steps
// (both sides) climb from the plinth to the running board in jumps of at most .55 m.
export const blocks=[
  [-len/2,len/2,-2,2,tops.plinth],
  [-10.2,-.3,-1.55,1.55,tops.tender],
  [.2,3.8,-1.55,1.55,tops.cab],
  [3.8,11.6,-1.9,1.9,tops.board],
  [4,11.2,-.95,.95,tops.boiler],
  ...[-1,1].flatMap(d=>[1,1.55,2.1].map((h,i)=>[2+i*.6,2.6+i*.6,d<0?-1.9:1.55,d<0?-1.55:1.9,h]))
]
// The highest top under a point of the local frame, 0 off the monument.
export function standAt(u,v){
  let y=0
  for(const [u0,u1,v0,v1,h] of blocks)if(u>=u0&&u<=u1&&v>=v0&&v<=v1)y=Math.max(y,h)
  return y
}

const black=0x1c1d1f,soot=0x2a2b2e,red=0xb3242b,steel=0x6d7075,stone=0x8b877e
// A wheel on an axle across the track: red disc, black centre, red spokes and hub.
function wheel(g,u,y,v,r,spokes=3){
  const w=group(g,u,y,v);w.rotation.x=Math.PI/2
  cyl(w,red,0,0,0,r*2,.13,r*2)
  cyl(w,black,0,v>0?.02:-.02,0,r*1.6,.12,r*1.6)
  for(let i=0;i<spokes;i++)box(w,red,0,v>0?.05:-.05,0,r*1.6,.06,.09).rotation.y=i*Math.PI/spokes
  cyl(w,red,0,v>0?.07:-.07,0,r*.45,.14,r*.45)
}
export function locomotive(t,solid){
  const {x,z,a}=loco
  if(!owns(t.x,t.z,x,z))return
  t.keep.push([x,z,len/2+2])
  const y=t.height(x,z),g=group(t.g,x,y,z,a),r=tops.rail
  // Low plinth of grey stone with a lighter coping, ballast, sleepers and the two rails (1520 mm gauge).
  box(g,stone,0,tops.plinth/2-.1,0,len,tops.plinth+.2,4)
  box(g,0xa29e95,0,tops.plinth-.03,0,len+.1,.08,4.1)
  box(g,0x5c5852,0,tops.plinth+.08,0,len-.4,.16,2.6)
  for(let u=-len/2+.6;u<len/2-.4;u+=.75)box(g,0x4a3b2e,u,tops.plinth+.2,0,.24,.1,2.4)
  for(const v of [-.76,.76])box(g,steel,0,r-.04,v,len-.6,.12,.08)
  // Tender: two bogies of two axles, a black tank with a coal heap at the front.
  for(const u of [-2.4,-3.9,-6.9,-8.4])for(const v of [-.82,.82])wheel(g,u,r+.48,v,.48,2)
  for(const u of [-3.15,-7.65])for(const v of [-1.02,1.02])box(g,black,u,r+.5,v,2.6,.45,.1)
  box(g,black,-5.25,r+1.1,0,9.9,.35,3)
  box(g,black,-5.25,(r+1.28+tops.tender)/2,0,9.7,tops.tender-r-1.28,3.05)
  box(g,soot,-5.25,tops.tender+.04,0,9.8,.1,3.12)
  box(g,0x141414,-1.7,tops.tender+.25,0,2.4,.4,2.6)
  box(g,red,-10.25,r+.95,0,.15,.4,3.1)
  // Engine frame, running board and the five coupled red drivers with their side rods.
  box(g,black,6,r+1.2,0,11.4,.5,1.3)
  box(g,black,7.7,tops.board-.06,0,7.8,.12,3.8)
  for(const u of [2.6,4.2,5.8,7.4,9])for(const v of [-.82,.82])wheel(g,u,r+.75,v,.75)
  for(const v of [-1.02,1.02])box(g,steel,5.8,r+.98,v,6.6,.12,.06)
  // Cylinders and the pony truck at the front, the red buffer beam and the cowcatcher.
  for(const v of [-1.2,1.2]){const c=cyl(g,black,10.4,r+1.35,v,.72,1.5,.72);c.rotation.z=Math.PI/2}
  for(const v of [-.82,.82])wheel(g,10.9,r+.43,v,.43,2)
  box(g,red,11.55,r+1.15,0,.18,.45,3.05)
  for(const v of [-.95,.95])cyl(g,steel,11.75,r+1.15,v,.28,.3,.28).rotation.z=Math.PI/2
  const pilot=box(g,black,11.85,r+.55,0,.6,.7,2.6);pilot.rotation.z=-.5
  // Boiler, smokebox with its round door, chimney, domes and the bell-mouthed whistle.
  const mid=(tops.board+tops.boiler)/2-.05,boiler=cyl(g,black,7.5,mid,0,1.9,7,1.9);boiler.rotation.z=Math.PI/2
  for(const u of [5.2,7.2,9.6])cyl(g,soot,u,mid,0,1.96,.12,1.96).rotation.z=Math.PI/2
  cyl(g,soot,11.04,mid,0,1.7,.1,1.7).rotation.z=Math.PI/2
  cyl(g,steel,11.1,mid,0,.25,.08,.25).rotation.z=Math.PI/2
  cyl(g,black,10.2,tops.boiler+.4,0,.6,.9,.6)
  cyl(g,soot,10.2,tops.boiler+.86,0,.72,.1,.72)
  cyl(g,black,7.3,tops.boiler+.12,0,.9,.55,.9)
  cyl(g,black,5.3,tops.boiler+.08,0,.7,.4,.7)
  box(g,red,11.6,tops.board-.06,0,.1,.12,3.8)
  // Cab: walls, windows, an overhanging roof; steps down both sides behind it.
  box(g,black,2,(tops.board+tops.cab)/2-.3,0,3.6,tops.cab-tops.board+.6,3.05)
  for(const v of [-1.54,1.54])for(const u of [1.3,2.7])box(g,0x2f4a55,u,tops.cab-1.15,v,.95,.8,.02)
  box(g,0x2f4a55,3.81,tops.cab-1.05,-.8,.02,.7,.8);box(g,0x2f4a55,3.81,tops.cab-1.05,.8,.02,.7,.8)
  box(g,soot,2,tops.cab+.05,0,4,.12,3.3)
  for(const [u0,,v0,v1,h] of blocks.slice(5))box(g,steel,u0+.3,h-.04,(v0+v1)/2,.6,.08,.35)
  for(const [u0,,v0,v1,h] of blocks.slice(5))box(g,black,u0+.3,h-.55,(v0+v1)/2,.04,1,.04)
  for(const v of [-1.62,1.62])box(g,steel,3.75,tops.board+.8,v,.05,1.6,.05)
  // The plaque on the Toompuiestee side; its text is the game's own.
  const s=sign(g,'AURUVEDUR L-2317',4,tops.plinth-.2,-2.06,3.4,.34,'#26231f','#e8d9a8');s.rotation.y=Math.PI
  const n=sign(g,'Puhkab siin rongide asemel. Ronida võib, sõita ei saa.',-5,tops.plinth-.2,-2.06,5,.26,'#26231f','#e8d9a8');n.rotation.y=Math.PI
  for(const [u0,u1,v0,v1,h] of blocks){
    const [cx,cz]=world((u0+u1)/2,(v0+v1)/2)
    t.solids.push(solid(cx,cz,u1-u0,v1-v0,y+h,a))
  }
}
