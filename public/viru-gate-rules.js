// B2142: the Viru Gate as it is: two slim round towers of limestone from the 14th century on both sides of Viru street, each
// joined by a piece of wall with a pointed arch to what stands behind it (the square gatehouse of the main wall's age by the
// southern one, Viru 21 by the northern one), the ruined stubs of the foregate on their street sides, the row of flower
// kiosks under the terrace of Virumägi, the steps up to it and the wall that holds the hill along Valli street.
//
// Measured, from the Land Board's ALS point cloud of 2024 (tools/pack-viru-gate.py names the sheet): the ground, the
// terrace, eaves and tips of the roofs, the tops of the stubs and the wall. From OpenStreetMap (© contributors): the plans of
// the towers, the wings, the gatehouse and the kiosks, the ways and the number of steps. From photographs, so estimated: the
// arches' shape, the loopholes, windows and doors, the ivy (it was there for decades, less of it today), the kiosks' insides.
//
// Pure: the ground one stands on (city.js), the drawing (viru-gate-art.js), the walls, the far town (tools/viru-gate-far.mjs)
// and the tests come from the same numbers. x, z in the world's metres, heights in metres above the sea; the game's are
// `datum` lower.
export const datum=14.8
export const STREET=6.75
export const tile={x:900,z:300}
const clamp=(v,a,b)=>v<a?a:v>b?b:v
export const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}

// ---- The gate ----
// r: of the shaft, foot: at the street; eaves: where the roof begins. ivy: from where to where it grows (angles, 0 is east,
// a quarter turn is south) and how high. fence: the low iron one round the foot.
export const towers=[
  {id:'s',x:907.6,z:207.5,r:2.42,foot:2.62,eaves:19,tip:23,roof:2.86,ivy:[-1.75,.55,8.6],fence:[-1.05,.95],door:Math.PI*.98},
  {id:'n',x:911.3,z:193.1,r:2.28,foot:2.46,eaves:19,tip:22.9,roof:2.72,ivy:[.35,1.75,6.2],fence:[-.75,1.75],door:Math.PI*.93}
]
// What is left of the foregate's walls: a battered foot and a broken top, corners in the same order, and each corner's height.
// Of the southern one the side to Viru street has a deep niche with an iron grate.
export const stubs=[
  {foot:[[905.05,207.2],[905.1,203.75],[908.9,203.35],[910.05,206.2]],top:[[905.65,206.9],[905.75,204.35],[908.7,204.15],[909.45,206]],high:[10.9,11.4,11.8,10.4],niche:0},
  {foot:[[910.3,195.3],[907.75,194.35],[907.6,191.35],[910.1,190.9]],top:[[909.9,194.7],[908.5,193.95],[908.35,191.75],[909.9,191.4]],high:[9.6,10.9,11.7,11.3],niche:1}
]
// The wings: a straight piece of wall from a to b, `half` its half thickness, the arch's middle `at` metres from a.
const wing=(a,b,half,at)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,half,at,len:l,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,eaves:13.35,ridge:14.7}}
export const wings=[wing([907.2,208.4],[907.6,214.1],1.17,3.27),wing([911.8,191.9],[913,187.2],1.12,2.95)]
export const ARCH={half:1.16,spring:1.62,R:1.95}
export const APEX=ARCH.spring+Math.sqrt(ARCH.R**2-(ARCH.R-ARCH.half)**2)
// The arch's height over the street, u metres from its middle; 0 beside it.
export const archAt=u=>{const v=Math.abs(u);return v>=ARCH.half?0:ARCH.spring+Math.sqrt(ARCH.R**2-(v+ARCH.R-ARCH.half)**2)}
// The world's place of a point of a wing: s metres along it, c across it.
export const on=(w,s,c)=>[w.a[0]+w.dx*s-w.dz*c,w.a[1]+w.dz*s+w.dx*c]
// The gatehouse behind the southern wing: rounded towards the town and the hill, a steep hipped roof.
export const house={ring:[[906.5,213.6],[905.5,214.6],[904.9,216],[904.9,218],[905.2,219.9],[905.7,221.3],[906.5,222],[907.5,222.5],[908.5,222.7],[909.6,222.4],[910.5,221.8],[911.1,220.9],[911.4,219.7],[911.35,217.6],[911.2,215.5],[911,214.6],[910.5,214],[909.7,213.4],[908.7,213.1]],
  eaves:15.15,ridge:20,from:[908.25,216.7],to:[908.2,219.4],band:12.05}

// ---- The kiosks under the terrace ----
// Their front runs straight from K.a to K.b; d metres behind it.
export const K={a:[913.5,214.2],b:[977.8,207.8],top:10.1,deep:3,bays:14}
{const l=Math.hypot(K.b[0]-K.a[0],K.b[1]-K.a[1]);K.len=l;K.dx=(K.b[0]-K.a[0])/l;K.dz=(K.b[1]-K.a[1])/l}
export const kiosk=(s,d)=>[K.a[0]+K.dx*s-K.dz*d,K.a[1]+K.dz*s+K.dx*d]
export const along=(x,z)=>[(x-K.a[0])*K.dx+(z-K.a[1])*K.dz,-(x-K.a[0])*K.dz+(z-K.a[1])*K.dx]
// The terrace is a deck so far as the ground's grid needs to come up from the street behind the walls.
export const decks=[
  [kiosk(0,0),kiosk(K.len,0),kiosk(K.len,7),kiosk(4,7)],
  [[913.7,214.15],[919.4,213.6],[919.4,228.6],[912.7,228.6],[912.7,225.7],[915.1,224],[913.7,222.7]]
]
const DECK=10.13
// ---- The steps up to it ----
// Flights: a line from (x,z,h) to (x,z,h), half its width, the steps in it; the landing between them.
const flight=(a,b,ha,hb,half,steps)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,ha,hb,half,steps,len:l,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l}}
export const flights=[
  flight([912.62,214.5],[912.62,220.3],6.96,9.25,1.05,14),
  flight([905.7,223.45],[908.8,223.45],7.39,9.25,1.02,10),
  flight([913,223.4],[914.02,224.83],9.25,DECK,1.15,6)
]
export const landing=[[908.8,222.43],[911.57,220.3],[913.67,220.3],[913.67,222.85],[912.1,224.47],[908.8,224.47]]
export const LANDING=9.25
export const box={x0:904,x1:979.5,z0:207,z1:229}
// What lies at x,z: the height one goes along and the stone itself, or null: the ground as it is.
export const found={walk:0,tread:0,steps:false}
export function look(x,z){
  if(!(x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1))return false
  if(x<914.6)for(const f of flights){
    const u=x-f.a[0],v=z-f.a[1],s=u*f.dx+v*f.dz
    if(s<0||s>f.len||Math.abs(v*f.dx-u*f.dz)>f.half)continue
    const r=(f.hb-f.ha)/f.steps
    found.walk=Math.min(f.hb,f.ha+(f.hb-f.ha)*s/f.len+r/2*Math.min(1,s/.15));found.tread=f.ha+r*Math.min(f.steps,Math.floor(s/f.len*f.steps)+1);found.steps=true;return true
  }
  found.steps=false
  if(x<914&&inRing(landing,x,z)){found.walk=found.tread=LANDING;return true}
  for(const d of decks)if(inRing(d,x,z)){found.walk=found.tread=DECK;return true}
  return false
}
// The game's height for one at x,z where the ground lies at `street` (a game height too): the steps, or the terrace over the
// kiosks, which the ground meets behind them. known: the ground's data has come, and what is built on it.
export function floorAt(x,z,street,known=true){
  if(!known||!look(x,z))return street
  const h=found.walk-datum
  return found.steps?h:Math.max(h,street)
}
// The stone a foot stands on near y on a flight, else null (foot-plant.js, rides.js).
export function treadAt(x,z,y){
  if(!look(x,z)||!found.steps)return null
  const h=found.tread-datum
  return Math.abs(h-y)<.6?h:null
}
export const climbing=(x,z)=>look(x,z)&&found.steps

// ---- The wall that holds the hill along Valli street ----
export const hill={line:[[904.6,224.6],[900.9,231.4],[896.2,241.1],[887.5,259],[878.8,276.9]],thick:.5,high:2.35}
// Beside the steps: from, to, the top (metres above the sea) at both ends.
export const parapets=[
  {a:[913.85,214.3],b:[913.85,222.5],top:[10.95,10.95]},
  {a:[904.6,224.66],b:[912.1,224.66],top:[10.1,10.1]},
  {a:[912.1,224.66],b:[912.95,225.7],top:[10.1,10.95]},
  {a:[914.35,222.5],b:[915.25,223.9],top:[10.95,10.95]}
]

// ---- What it takes the place of ----
// The packed houses (server/oldtown.json.gz) whose middles lie here are drawn by this instead.
export const replaces=({x,z})=>x>903&&x<914&&z>186&&z<224||x>940&&x<952&&z>210&&z<215
// The walls the old town's stone ground runs up to (stone-ground-rules.js), of a tile: closed rings, as a house's plan.
const plans=[house.ring,...towers.map(t=>Array.from({length:12},(_,k)=>[t.x+Math.cos(k*Math.PI/6)*t.r,t.z+Math.sin(k*Math.PI/6)*t.r])),[kiosk(0,0),kiosk(K.len,0),kiosk(K.len,K.deep),kiosk(0,K.deep)]].map(r=>[[...r,r[0]]])
export const plansOn=t=>t.x===tile.x&&t.z===tile.z?plans:[]
// Nothing grows, stands or parks there: the gate with a step's width round it, the steps, the kiosks with the flowers before
// them, the ways through the arches, and the open place in front of the gate, which is kept for what goes on there (B2034).
export const place={x:929,z:203.3,r:5}
export function taken(x,z){
  if(x<876||x>982||z<184||z>280)return false
  for(const t of towers)if(Math.hypot(x-t.x,z-t.z)<4.4)return true
  if(x>902.5&&x<916.5&&z>202&&z<227.5||x>905.5&&x<916&&z>186.5&&z<197||Math.hypot(x-place.x,z-place.z)<place.r)return true
  const [s,d]=along(x,z);if(s>-1&&s<K.len+1&&d>-5&&d<7)return true
  for(let i=1;i<hill.line.length;i++){const a=hill.line[i-1],b=hill.line[i],u=b[0]-a[0],v=b[1]-a[1],f=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v),0,1);if(Math.hypot(x-a[0]-u*f,z-a[1]-v*f)<1.3)return true}
  return false
}
