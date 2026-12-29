// B2084: the ground plan of the casino Kuldne Tamm (docs/casino.md): sizes, where everything stands, what is solid, the floor one walks on.
// Pure: for the room (hall.js, foyer.js, poker.js), the people (folk-rules.js), the games (places.js), the server and the tests.
// Metres from the middle of the hall: x to the right, z towards the street. One looks along -sin a, -cos a, as a player does.
import {solid} from '../../shapes.js'

const R=Math.PI/2
export const L={X:16,Z:15,H:9.4,edge:11.4,deck:4.7,under:4.25,back:-10.2,rail:11.05,stage:{half:4.9,y:.7,top:7},bar:{r0:3.15,r1:3.95},door:{half:2.1,top:3.6},
  columns:[-6.9,-2.3,2.3,6.9,11.5],
  roulette:[[-7.6,4.2,.12],[7.6,4.2,Math.PI-.12]],jack:[[-7.7,-1.9,.5],[7.7,-1.9,-.5],[-5.3,9.9,.25],[5.3,9.9,-.25]],
  stairs:{x0:6.3,steps:24,run:.24,z0:-10.2,z1:-8.2},
  machines:{n:14,groups:[4,3,4,3],z0:-6.7,pitch:1.1,gap:.55},
  lift:{x:-17.2,z:12.6,w:2.4,d:2.4},
  lounges:[[-9.7,12.9,0],[13.3,12.4,0],[-13.8,0,1],[-13.8,-4.6,1],[-13.8,4.6,1],[13.8,0,1],[13.8,-4.6,1],[13.8,4.6,1],[13.8,9.2,1]],
  plants:[[-10.1,-7.4],[10.1,-7.4],[-3.1,14.2],[3.1,14.2],[-15.3,10.5],[15.3,14.3]],
  cash:{x:9.9,half:1.4}, // the cashier's window towards the hall, in the front wall
  foyer:{X:8,z0:15.3,z1:27.3,H:5.2,door:{half:1.45,top:3.1},wheel:{x:0,z:21.4,r:1.2,y:2.15},desk:{z:19.4,half:1.9,deep:3},wc:[23.6,25.5],columns:[[-5.6,17.4],[5.6,17.4],[-5.6,24.9],[5.6,24.9]]},
  poker:{x0:-22,x1:-5.5,z0:-25.5,z1:-10.5,H:4.1,door:{x:-14,half:.95,top:2.7},tables:[[-18.3,-14.6,0],[-9.2,-14.6,0],[-13.7,-21.4,Math.PI]]},
  staff:{x:14,half:.95,top:2.7},vip:{x:13.9,half:1,top:2.6},salon:{x:-13.9,half:1.1,top:2.8}
}
const S=L.stairs
export const stairs={x0:S.x0,x1:S.x0+S.steps*S.run,up:L.deck/S.steps,z0:S.z0,z1:S.z1}
// A place at (u,v) of a thing that stands at x,z turned by a: v is where its front points.
export const put=([x,z,a],u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)})
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))

// ---- Who sits and stands at a table: seats and the dealer, as a player's {x,z,a}.
const face=(t,u,v,b)=>({...put(t,u,v),a:turn(t[2]+b)}) // b: 0 looks to the table's back (-v), PI to its front
export const rouletteSeats=t=>[[-.45,1.5,0],[.35,1.55,0],[1.15,1.5,0],[1.95,1.32,.35],[2.95,.42,1.35],[2.95,-.45,1.75]].map(([u,v,b])=>face(t,u,v,b))
export const rouletteDealer=t=>face(t,.35,-1.28,Math.PI)
export const jackSeats=t=>Array.from({length:5},(_,j)=>{const q=Math.PI*(.86-.18*j);return face(t,Math.cos(q)*1.98,Math.sin(q)*1.88-.42,R-q)})
export const jackDealer=t=>face(t,0,-1.08,Math.PI)
export const pokerSeats=t=>[-62,-24,24,62,112,-112].map(d=>{const q=d*Math.PI/180;return face(t,Math.sin(q)*2.12,Math.cos(q)*1.42,q)})
export const pokerDealer=t=>face(t,0,-1.12,Math.PI)
export const machines=[-1,1].flatMap(s=>{const {n,groups,z0,pitch,gap}=L.machines,out=[];let g=0,left=groups[0];for(let i=0;i<n;i++){if(!left)left=groups[++g];left--;out.push({x:s*(L.X-.55),z:z0+i*pitch+g*gap,s,theme:g,seat:{x:s*(L.X-1.57),z:z0+i*pitch+g*gap,a:-s*R}})}return out})
export const stools=Array.from({length:14},(_,i)=>{const a=(i-6.5)*.36;return {x:Math.sin(a)*(L.bar.r1+.5),z:Math.cos(a)*(L.bar.r1+.5),a}})
export const chairs=L.lounges.flatMap(([x,z,up],n)=>Array.from({length:3},(_,i)=>{const b=i*2.09+(x>0?.6:-.6);return {x:x+Math.sin(b)*1.08,z:z+Math.cos(b)*1.08,a:turn(b),up,n}}))
export const sofas=[[-6.95,21.6,R],[6.95,25.9,-R]] // of the foyer, the way they face (local +z)

// ---- Floors. Which height somebody stands on at x,z who is at about h.
export const inShaft=(x,z)=>x<-L.X-.05&&Math.abs(z-L.lift.z)<L.lift.d/2+.1
export const zoneOf=(x,z,h=0)=>z>L.Z+.15?'fuajee':z<L.back-.15&&x<-5.2&&h<L.deck-.5?'pokker':'saal'
export const onDeck=(x,z)=>{const u=Math.abs(x);return u<=L.X+.4&&(u>=L.rail-.1&&z>=L.back&&z<=L.Z+.2||z<=L.back+.1&&z>=-L.Z-.2&&u>=L.stage.half+.1)}
export const onStairs=(x,z)=>{const u=Math.abs(x);return z>stairs.z0&&z<stairs.z1&&u>=stairs.x0&&u<=stairs.x1}
export const isUp=h=>h>L.deck-.9
export function floorAt(x,z,h=0){
  if(onStairs(x,z))return Math.min(L.deck,((Math.abs(x)-stairs.x0)/S.run+.75)*stairs.up)
  return isUp(h)&&onDeck(x,z)?L.deck:0
}
// How high the ceiling hangs over somebody there.
export function lidOver(x,z,h){
  if(isUp(h))return L.H
  const zone=zoneOf(x,z);if(zone==='fuajee')return L.foyer.H
  if(zone==='pokker')return L.poker.H
  return Math.abs(x)>L.rail&&!onStairs(x,z)?L.under:L.H
}

// ---- What is solid, for those below and those upstairs (movement.js looks at a solid's height only).
const box=(x,z,w,d,h,a=0)=>solid(x,z,w,d,h,a)
function round(x,z,r,h,n=20){const line=Array.from({length:n+1},(_,i)=>{const a=i%n/n*Math.PI*2;return [x+Math.sin(a)*r,z+Math.cos(a)*r]});return {line,h,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r}}
// A wall along x (at z) or along z (at x) with openings [middle, half width].
const wallX=(z,x0,x1,h,holes=[],t=.3)=>walls(x0,x1,holes).map(([a,b])=>box((a+b)/2,z,b-a,t,h)),wallZ=(x,z0,z1,h,holes=[],t=.3)=>walls(z0,z1,holes).map(([a,b])=>box(x,(a+b)/2,t,b-a,h))
function walls(from,to,holes){const out=[];for(const [m,half] of [...holes].sort((a,b)=>a[0]-b[0])){out.push([from,m-half]);from=m+half}out.push([from,to]);return out.filter(([a,b])=>b-a>.01)}
const chairBox=(s,h=.8,w=.42)=>box(s.x,s.z,w,w,h,s.a)
const both=()=>[ // the stairs' railing rises with them; the columns stand on both floors
  ...[-1,1].map(s=>({...box(s*(stairs.x0+stairs.x1)/2,stairs.z1-.1,stairs.x1-stairs.x0,.16,L.deck+1),roofAt:x=>((Math.abs(x)-stairs.x0)/S.run+.75)*stairs.up+1})),
  ...[-1,1].map(s=>box(s*(stairs.x0-.25),stairs.z1-.12,.2,.2,1.2)),
  ...[-1,1].flatMap(s=>L.columns.map(z=>box(s*L.edge,z,.95,.95,L.H)))
]
const liftHole=[L.lift.z,.75],shaft=h=>[box(L.lift.x-L.lift.w/2-.15,L.lift.z,.3,L.lift.d+.6,h),...[-1,1].map(s=>box(L.lift.x-.1,L.lift.z+s*(L.lift.d/2+.15),L.lift.w+.2,.3,h))]
function below(){
  const {foyer:F,poker:P,stage}=L,back=L.back+.02,high=L.H,G=L.Z+.15
  return [...both(),...shaft(high),
    // The hall: front, sides, back with the ways to the poker room and the staff, the stage and its frame.
    ...wallX(G,-L.X-.3,L.X+.3,high,[[0,L.door.half]]),...wallZ(-L.X-.15,L.back-.3,L.Z,high,[liftHole]),...wallZ(L.X+.15,L.back-.3,L.Z,high),
    ...wallX(L.back-.15,-L.X-.3,-stage.half,high,[[P.door.x,P.door.half]]),...wallX(back-.15,stage.half,L.X+.3,high),
    box(0,(L.back+.9-L.Z)/2,stage.half*2,L.Z+L.back+.9,stage.y),...[-1,1].map(s=>box(s*(stage.half+.28),L.back,.6,.75,high)),...wallX(-14.3,-stage.half,stage.half,high),
    ...[-1,1].map(s=>box(s*(stairs.x1+.08),(stairs.z0+stairs.z1)/2,.16,stairs.z1-stairs.z0,L.under)),
    round(0,0,L.bar.r1+.02,1.17),...stools.map(s=>chairBox(s)),
    ...L.roulette.map(t=>({...put(t,.02,0),a:t[2]})).map(q=>box(q.x,q.z,4.85,1.85,1.1,q.a)),...L.roulette.map(t=>{const q=put(t,-2.62,-.62);return box(q.x,q.z,.4,.4,2.2,t[2])}),...L.roulette.flatMap(t=>rouletteSeats(t).map(s=>chairBox(s))),
    ...L.jack.flatMap(t=>[box(put(t,0,.12).x,put(t,0,.12).z,2.75,1.45,1.05,t[2]),...jackSeats(t).map(s=>chairBox(s))]),
    ...[...L.roulette.map(rouletteDealer),...L.jack.map(jackDealer),...P.tables.map(pokerDealer)].map(s=>box(s.x,s.z,.5,.45,1.7,s.a)),
    ...[-1,1].map(s=>{const l=machines.filter(m=>m.s===s);return box(s*(L.X-.45),(l[0].z+l.at(-1).z)/2,1.1,l.at(-1).z-l[0].z+.76,2.1)}),...machines.map(m=>chairBox(m.seat,.7,.4)),
    ...L.lounges.filter(l=>!l[2]).map(([x,z])=>box(x,z,.7,.7,.55)),...chairs.filter(c=>!c.up).map(c=>chairBox(c,.85,.85)),...L.plants.map(([x,z])=>box(x,z,.55,.55,1.4)),
    // The foyer.
    ...wallX(F.z1+.15,-F.X-.3,F.X+.3,F.H),...wallZ(-F.X-.15,F.z0,F.z1,F.H),...wallZ(F.X+.15,F.z0,F.z1,F.H),box(F.wheel.x,F.wheel.z,2.7,1.3,3.5),
    ...F.columns.map(([x,z])=>box(x,z,.8,.8,F.H)),...sofas.map(([x,z])=>box(x,z,.95,2.1,.85)),...[-1,1].map(s=>box(s*(F.X-.28),F.desk.z,.56,F.desk.half*2,1.1)),
    // The poker room.
    ...wallX(P.z0-.15,P.x0-.3,P.x1+.3,P.H),...wallZ(P.x0-.15,P.z0,P.z1+.3,P.H),...wallZ(P.x1+.15,P.z0,P.z1+.3,P.H),...wallX(P.z1+.15,P.x0-.3,-L.X,P.H),
    ...P.tables.flatMap(t=>[box(t[0],t[1],3.3,1.3,1,t[2]),box(t[0],t[1],2.5,1.7,1,t[2]),...pokerSeats(t).map(s=>chairBox(s))]),box(-21.5,-20.5,.8,3.2,1.1),box(-6,-20.5,.8,3.2,1.1)
  ]
}
function above(){
  const h=L.deck+3,rail=L.deck+1
  return [...both(),...shaft(h),...wallX(L.Z+.15,-L.X-.3,L.X+.3,h),...wallX(-L.Z-.15,-L.X-.3,L.X+.3,h),...wallZ(-L.X-.15,-L.Z,L.Z,h,[liftHole]),...wallZ(L.X+.15,-L.Z,L.Z,h),
    ...[-1,1].flatMap(s=>[box(s*(L.stage.half+.15),(L.back-L.Z)/2,.3,L.Z+L.back,h),box(s*L.rail,(stairs.z1+L.Z)/2,.16,L.Z-stairs.z1,rail),box(s*(L.rail+stairs.x1)/2,stairs.z1-.02,stairs.x1-L.rail+.16,.16,rail),box(s*(L.stage.half+stairs.x1)/2,L.back,stairs.x1-L.stage.half,.16,rail)]),
    ...L.lounges.filter(l=>l[2]).map(([x,z])=>box(x,z,.7,.7,L.deck+.55)),...chairs.filter(c=>c.up).map(c=>chairBox(c,L.deck+.85,.85)),
    ...[L.vip,L.salon].map(q=>box(q.x,-L.Z+.75,2.9,1.5,rail)) // behind the velvet ropes
  ]
}
export const low=below(),high=above()
export const solidsFor=h=>isUp(h)?high:low
// The hall's doors while the hall is not ready yet.
export const hallDoor=box(0,L.Z+.15,L.door.half*2,.3,L.H)
// For the lift that everybody shares (lift-rules.js, server/lift.mjs, mall-lift.js), as a shopping centre's: h between its levels, doors by level.
export const house={id:'kasiino',name:'Kuldne Tamm',h:L.deck,lift:L.lift,doors:[{level:1}],levels:[{n:1,title:'Saal',solids:low},{n:2,title:'Rõdu ja VIP',solids:high}],look:{steel:0xc79a45,frame:0x6b4a1e,floor:0x5a1420,leaves:[0xd2a24c,0xbd8d3c]},full:'Mine trepist või oota järgmist',notice:'Kuni 6 inimest ja üks õnnetõru',
  small:['Muusika on täpselt nii pikk kui sõit.','Lift läikis juba enne sind. Nüüd läigid sina ka.','Kolmanda korruse nuppu ei ole. Veel.','Keegi hoiab taskus kinni tammetõru. Igaks juhuks.']}
export const spawn={x:0,z:25.6,a:0}
