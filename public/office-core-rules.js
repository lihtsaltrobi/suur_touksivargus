// B1968: the lift and the stairs of Toompuiestee 35, behind the back wall of its lobby: pure numbers and rules in the
// office frame (office-rules.js: u to the street, v along the front, y above the plaza). The house hangs over them, so
// they fill what was solid glass body; office-core.js puts the player's floor and walls here, office-core-art.js draws.
//
//   u -10 ┌──────────┬──────────────────┐
//         │  the car │ down ← ← ← ← ← N │  lane B
//         │          │ S  → → → → → up  │  lane A
//   u  -7 └─ door ───┴ door ────────────┘   the lobby's (3rd floor: the office's) side
//          .35    2.85 3.3   4.8     7.8 9.1  v
import {level,storey} from './office-rules.js'

export const wall=-7,side=-6.75 // the middle of the back wall; its face to the lobby
export const car={u0:-9.7,u1:-7.3,v0:.35,v1:2.85,h:2.5}
export const well={u0:-9.9,u1:-7.25,v0:3.3,v1:9.1,mid:-8.57,lo:4.8,hi:7.8,rise:2,top:level}
export const core={u0:-10.2,u1:-7,v0:.05,v1:9.4} // the outside of its walls
export const liftDoor={v:1.6,half:.7,h:2.25},stairDoor={v:4.05,half:.7,h:2.25}
export const head=2.9 // the lift's little house on the roof
export const landing={u:-5.7,v:liftDoor.v},stairFoot={u:-6,v:stairDoor.v}
// The floors of the lift by their place in lift-rules.js; top: the roof's height, 0 until the house is known.
export const heights=top=>[0,level,top||29]
export const storeys=[{y:0},{y:4,name:'1. korrus · arhiiv',said:['Koputad. Keegi ütleb: „Homme!“','Ukse taga sahiseb paber. Siis vaikus.','Silt uksel: arhiiv on arhiveeritud.']},
  {y:8,name:'2. korrus · remont',said:['Remont algas 1994. Peaaegu valmis.','Seest kostab raadio ja üks haamrilöök.','Uks on värske värviga. Juba kolmkümmend aastat.']},{y:level}]

export const inCar=(u,v,r=0)=>u>car.u0+r&&u<car.u1-r&&v>car.v0+r&&v<car.v1-r
export const inWell=(u,v,r=0)=>u>well.u0+r&&u<well.u1-r&&v>well.v0+r&&v<well.v1-r
// Which part a player at (u, v) with the feet at y is in: 'car' (the shaft), 'stairs', 'door' (the strip before and in
// the two openings, where the walls with openings have to stand already) or ''.
export function zone(u,v,y,top=0){
  if(u<wall-.02&&u>core.u0&&v>core.v0&&v<core.v1){
    const lift=v<(car.v1+well.v0)/2
    if(y>(lift?(top||29)+head:level+storey+.3))return ''
    return lift?'car':'stairs'
  }
  if(u>=wall-.02&&u<-5.2&&v>-.4&&v<5.6&&floorNear(y,top)!==null){
    if(floorNear(y,top)===2&&v>core.v0+3.2)return '' // the roof has no stairs
    return 'door'
  }
  return ''
}
// The floor of the lift one stands on, or null (on a stair, in the air).
export function floorNear(y,top=0,r=1.6){
  const n=heights(top).findIndex(h=>y>h-r&&y<h+r)
  return n<0?null:n
}
// The steps under (u, v): the highest one that is not above y by more than a step, else the lowest.
export function stairAt(u,v,y,up=.6){
  const {mid,lo,hi,rise,top}=well,f=Math.max(0,Math.min(1,(v-lo)/(hi-lo)))
  let best=null,least=Infinity
  const see=h=>{if(h>top+.01||h<0)return;least=Math.min(least,h);if(h<=y+up&&(best===null||h>best))best=h}
  for(let k=0;k*2*rise<=top;k++){
    if(v<=lo)see(k*2*rise)
    else if(v>=hi)see(k*2*rise+rise)
    else if(u>mid)see(k*2*rise+rise*f) // up, away from the door
    else see(k*2*rise+rise*(2-f))      // and back
  }
  return best??least
}
// What is over one's head there.
export function stairOver(u,v,y){
  let h=stairAt(u,v,y);for(let k=0;k<4;k++){const next=stairAt(u,v,h+2*well.rise+.1,0);if(next>h+1)return next-.2}
  return level+storey-.1
}
// Walls as boxes {u,v,w,d,h} for one who stands at y in that zone. shut: the lift's doors on his side of the wall.
export function walls(y,top=0,{shut=true,car:inside=false}={}){
  const roof=(top||29),up=y>roof-1.6&&y<roof+head+1,h=roof+head,out=[]
  const box=(u0,u1,v0,v1,hh=h)=>out.push({u:(u0+u1)/2,v:(v0+v1)/2,w:u1-u0,d:v1-v0,h:hh})
  const L=liftDoor,S=stairDoor,far=9.4
  // The back wall between and beside the openings, on the roof only the little house.
  box(-7.25,side,up?core.v0:-1.6,L.v-L.half);box(-7.25,side,L.v+L.half,up?3.1:S.v-S.half)
  if(!up)box(-7.25,side,S.v+S.half,far)
  if(shut)box(-7.16,-6.9,L.v-L.half-.05,L.v+L.half+.05)
  // Round the car, and round the stairs.
  box(core.u0,car.u0,core.v0,core.v1);box(core.u0,wall,core.v0-.1,car.v0);box(core.u0,wall,car.v1,well.v0);box(core.u0,wall,well.v1,core.v1+.1)
  if(!inside){
    box(well.mid-.05,well.mid+.05,well.lo,well.hi,y+1) // the rail between the two flights
    if(y>level-.9)box(well.mid,well.u1+.1,well.lo-.08,well.lo+.04,y+1.1) // nothing goes on up from the 3rd floor
  }
  return out
}
// Out of a place where nobody may stand (the shaft, the doors as they shut): to which side of the door.
export const before=n=>({u:landing.u,v:landing.v,n})
export function nearestFloor(y,top=0){
  let best=0;const hs=heights(top)
  hs.forEach((h,i)=>{if(Math.abs(h-y)<Math.abs(hs[best]-y))best=i})
  return best
}
// The doors shut on somebody in the opening: into the car when they are over its sill, else out.
export const aside=(u,v)=>u>-7.62&&u<-6.42&&Math.abs(v-liftDoor.v)<liftDoor.half+.1?{u:u<wall-.05?-7.66:-6.38}:null

// ---- The panel on the car's back wall: what the buttons are and where, with the wall's own right hand side.
export const panel={u:car.u0+.05,v:1.6,y:1.42,w:1.24,h:1.4}
export const buttons=[
  {id:'K',to:2,text:'Katus',v:-.44,y:.4},{id:'3',to:1,text:'Industry62',v:-.44,y:.16},
  {id:'2',said:'2. korrus: remont. Nupp on teibiga kinni.',text:'Remont',v:-.44,y:-.1},{id:'1',said:'1. korrus: arhiiv. Nupp on kapi taga.',text:'Arhiiv',v:-.44,y:-.36},
  {id:'0',to:0,text:'Fuajee',v:.12,y:.16},{id:'open',open:true,text:'Uksed lahti',v:.12,y:-.1},{id:'bell',bell:true,text:'Kelluke',v:.12,y:-.36}]
export const reachOf=.2 // how near to a button's middle the look has to fall
// The button the look falls on: from (u,v,y) in the direction (du,dv,dy), y above the car's floor.
export function lookedAt(u,v,y,du,dv,dy){
  if(du>-.05)return null
  const t=(panel.u-u)/du,pv=v+dv*t-panel.v,py=y+dy*t-panel.y
  let best=null,d=reachOf
  for(const b of buttons){const e=Math.hypot(pv+b.v,py-b.y);if(e<d){d=e;best=b}} // facing the wall, right is towards -v
  return best
}
// Without a look at one: up to the office from the street door's floor, else down to it.
export const usual=n=>buttons.find(b=>b.to===(n===0?1:0))
export const label=b=>b.to!==undefined?(b.id==='K'?'Katusele':b.id==='3'?'3. korrus · Industry62':'0. korrus · tänavale'):b.open?'Hoia uksi lahti':b.bell?'Helista kella':b.id+'. korrus'

// ---- What is written and said there. All made up.
export const board=[['K','Katus · paraplaan'],['3','Industry62'],['2','Remont'],['1','Arhiiv'],['0','Lokilind · Korter 62']]
export const notices=['Kes jättis ratta lifti? Ratas ootab. Lift ka.','Palun ärge toitke lifti.','Kadunud: üks hall sokk. Leidjale teine sokk.']
export const small=['Lift ütleb: „Ding.“ Sa noogutad.','Vaatad põrandat. Kõik vaatavad liftis põrandat.','Ilm on täna… ilm.','Muusika on täpselt nii pikk kui sõit.','Loed silti: „Kuni 6 inimest või üks klaver.“']
export const neighbour={name:'Proua Leida',at:{u:-4.7,v:10.9,a:-Math.PI/2},lines:['Mina lähen trepist. Lift teab liiga palju.','Kas teie jätsite ratta lifti?','Kolmandal korrusel klõbistatakse ka öösel. Ilus rütm.','Posti pole. Ainult arved, aga need ei loe.']}
// She stands by the letter boxes for the first third of every two hours of the city's clock.
export const isHome=minutes=>((minutes%120)+120)%120<45
