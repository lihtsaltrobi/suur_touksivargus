// B855: the player's own cat or dog. Pure rules for pets.js, the server and tests:
// the breed table, name and birth date checks, the synced field and the follow step.
import {headingOf,headingTo} from './facing.js'

// Each breed tweaks the city animal (animals.js): coat, a lighter or darker patch,
// size, length, ears and tail. B1770: shape is the model of tools/blender/animals.py (a cat has one, a dog without it is a
// retriever), coat the parts whose colour does not follow from the other two (animal-model.js breedCoat).
export const breeds={
  cat:[
    {name:'Eesti kodukass',colour:0x7d7a72,patch:0xd8d2c4,size:1,ears:'up',tail:1},
    {name:'Maine coon',colour:0x8a5a3a,patch:0xe0c9a6,size:1.3,ears:'up',tail:1.3},
    {name:'Siiami',colour:0xe6dccb,patch:0x4a3a30,size:.95,ears:'up',tail:1.1,coat:{saddle:0xd9ccb8,bib:0xefe7da,ear:0x4a3a30,tail:0x4a3a30,tip:0x3a2d26}},
    {name:'Briti lühikarvaline',colour:0x8f9bab,patch:0x8f9bab,size:1.1,ears:'small',tail:.75,coat:{saddle:0x8592a2,tip:0x7b8898}},
    {name:'Must kass',colour:0x1f1f24,patch:0x34343a,size:1,ears:'up',tail:1,coat:{saddle:0x1f1f24}},
  ],
  dog:[
    {name:'Labrador',colour:0xe2c48a,patch:0xf1dfb8,size:1.1,ears:'floppy',tail:1},
    {name:'Saksa lambakoer',colour:0x8a5a2b,patch:0x242020,size:1.2,ears:'up',tail:1.2,shape:'shepherd',coat:{saddle:0x2e2928,ear:0x2e2928,bib:0xc79c66,sock:0xb98a55}},
    {name:'Taks',colour:0x7a3e1c,patch:0x5a2c12,size:1,ears:'floppy',tail:.9,shape:'dachshund',coat:{saddle:0x5a2c12,ear:0x5a2c12,mask:0x9a5a34,bib:0xa8683a,sock:0xa8683a}},
    {name:'Husky',colour:0x9aa0a8,patch:0xf2f2f2,size:1.1,ears:'up',tail:1.2,shape:'shepherd',coat:{saddle:0x5c626b,ear:0x5c626b}},
    {name:'Bigl',colour:0xc8863a,patch:0xf4f0e8,size:.85,ears:'floppy',tail:.9,coat:{saddle:0x3d302b,ear:0x9a5f2a}},
  ],
}
export const petKinds={cat:'Kass',dog:'Koer'}
export const breedOf=(k,b)=>typeof k==='string'&&Object.hasOwn(breeds,k)&&Number.isInteger(b)?breeds[k][b]:undefined // B1363: keys from the wire
export const nameLength=16
// Drawn by other clients like player names: no control or format characters, one space, 16 code points.
export const petName=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,'').replace(/\s+/g,' ').trim()].slice(0,nameLength).join('').trim():''
// A birth date from the date picker: a real day, not in the future, no older than 40 years.
export function validBirth(s,today=new Date()){
  const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(typeof s==='string'?s:'')
  if(!m)return false
  const d=new Date(Date.UTC(+m[1],m[2]-1,+m[3]))
  if(d.getUTCMonth()!==m[2]-1||d.getUTCDate()!==+m[3])return false
  const now=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())
  return d<=now&&+m[1]>=today.getFullYear()-40
}
// The saved pet, or null when anything is off.
export function validPet(o,today){
  if(!o||typeof o!=='object'||!breedOf(o.k,o.b))return null
  const n=petName(o.n)
  const m=o.m===undefined?defaultMood:o.m
  return n&&validBirth(o.d,today)&&typeof m==='string'&&Object.hasOwn(moods,m)?{k:o.k,b:o.b,n,d:o.d,m,walk:!!o.walk}:null
}
// Full years on `today`, and whether today is the birthday (29 Feb counts on 28 Feb in other years).
export function birthday(d,today=new Date()){
  const [y,m,day]=d.split('-').map(Number),Y=today.getFullYear(),M=today.getMonth()+1,D=today.getDate()
  const leap=Y%4===0&&(Y%100!==0||Y%400===0),bd=m===2&&day===29&&!leap?28:day
  return {age:Y-y-(M<m||M===m&&D<bd?1:0),today:M===m&&D===bd}
}
export const ageText=n=>n<1?'alla aasta':n+(n===1?' aasta':' aastat')

// The pet field in a player snapshot: kind, breed, name, where it is, its heading and whether it sits.
// Only on foot in the city and near its owner, so nobody draws a pet across town.
export const leash=30
// B856: plus its personality m (one of the five, else no pet at all) and what it is doing e.
export function syncedPet(v,q){
  if(!v||typeof v!=='object'||q.room!=='city'||q.ride||!breedOf(v.k,v.b))return undefined
  const n=petName(v.n),m=v.m===undefined?defaultMood:v.m
  if(!n||typeof m!=='string'||!Object.hasOwn(moods,m)||![v.x,v.z,v.a].every(Number.isFinite)||Math.hypot(v.x-q.x,v.z-q.z)>leash+5)return undefined
  // B1064: the floor it stands on (the office is 12 m up), only near the owner's own height.
  const y=Number.isFinite(v.y)&&Number.isFinite(q.y)&&Math.abs(v.y-q.y)<storeyGap?v.y:undefined
  return {k:v.k,b:v.b,n,m,e:acts.includes(v.e)?v.e:'',x:v.x,...y===undefined?{}:{y},z:v.z,a:v.a,s:v.s?1:0}
}
// B1064: the owner rising or dropping this far in one frame was moved (a stairwell door, a warp),
// so the pet comes along; climbing and falling are slower than that.
export const storeyGap=3
export const moved=(was,now)=>Math.abs(now-was)>storeyGap

// Where the pet wants to be: a little behind the owner and to the right, where the camera still sees it.
export const behind=.8,beside=.95
export const heel=({x,z,a})=>({x:x+Math.sin(a)*behind+Math.cos(a)*beside,z:z+Math.cos(a)*behind-Math.sin(a)*beside})
// One frame of following. `blocked(x,z)` says a wall is there; the pet slides along it per axis.
// Returns the new spot, heading, whether it moved and whether it sits; `jump` when it should
// appear beside the owner instead (too far behind).
export function follow(pet,owner,dt,blocked=()=>false,goal=heel(owner)){
  const dx=goal.x-pet.x,dz=goal.z-pet.z,d=Math.hypot(dx,dz)
  if(Math.hypot(owner.x-pet.x,owner.z-pet.z)>leash)return {...goal,a:owner.a,moving:false,sit:false,jump:true}
  if(d<.25)return {x:pet.x,z:pet.z,a:pet.a,moving:false,sit:!owner.moving,jump:false}
  // Trots to catch up, never slower than a walk, faster than a sprint when far behind.
  const speed=Math.min(11,1.4+d*2.4),step=Math.min(d,speed*dt)
  let x=pet.x,z=pet.z
  const sx=dx/d*step,sz=dz/d*step
  if(!blocked(x+sx,z))x+=sx
  if(!blocked(x,z+sz))z+=sz
  const moved=Math.hypot(x-pet.x,z-pet.z)
  // Facing -z like the people: heading a means looking along (-sin a, -cos a).
  return {x,z,a:moved>1e-4?headingOf(x-pet.x,z-pet.z):pet.a,moving:moved>1e-4,sit:false,jump:false,stuck:moved<step*.2}
}

// B856: the pet's personality. The face and pose are drawn from this table by pets.js:
// ears tilt out (flat) or back, tail pivot (+ down, - up), wag swing, brow tilt (+ angry, - worried),
// eye size, mouth ('grin' tongue out, 'teeth' bared, 'small', 'line'), idle speed and bob.
export const moods={
  kartlik:{label:'Kartlik',flat:1.1,back:0,tail:.9,wag:0,brow:-.5,eye:1.35,mouth:'small',idle:9,bob:.006},
  seltsiv:{label:'Seltsiv',flat:0,back:0,tail:-.35,wag:.55,brow:-.15,eye:1.1,mouth:'grin',idle:1.6,bob:.012},
  manguline:{label:'Mänguline',flat:-.2,back:0,tail:-.5,wag:.8,brow:-.25,eye:1.3,mouth:'grin',idle:3,bob:.035},
  rahulik:{label:'Rahulik',flat:.35,back:0,tail:.35,wag:.1,brow:0,eye:.45,mouth:'line',idle:.6,bob:.008},
  kuri:{label:'Kuri',flat:0,back:.6,tail:-.1,wag:0,brow:.55,eye:.8,mouth:'teeth',idle:1,bob:.004},
}
export const defaultMood='seltsiv'
// What the pet is doing, shared so others draw the same pose and hear the same bark.
export const acts=['','hide','wag','play','lie','growl','bark']
export const near=6,barkGap=2.2
// One look around: `strangers` are other people and pets [{x,z}]. Returns where it heads
// (a spot, or null for the usual heel), what it does, whom it faces and whether it barks now.
// `t` is the clock in seconds, `last` when it last barked. Pure, so the node tests drive it.
export function encounter(m,pet,owner,strangers,t=0,last=-1e9){
  let s=null,d=near
  for(const q of strangers){const e=Math.hypot(q.x-owner.x,q.z-owner.z);if(e<d){d=e;s=q}}
  const idle={goal:null,act:'',face:null,bark:false}
  if(m==='rahulik')return owner.moving?idle:{...idle,act:'lie'}
  if(m==='manguline'){
    if(owner.moving&&!s)return idle
    // Laps round the owner, about one every three seconds.
    const r=1.6,u=t*2.1
    return {...idle,goal:{x:owner.x+Math.cos(u)*r,z:owner.z+Math.sin(u)*r},act:'play'}
  }
  if(!s)return idle
  const dx=owner.x-s.x,dz=owner.z-s.z,l=Math.hypot(dx,dz)||1
  if(m==='kartlik')return {...idle,goal:{x:owner.x+dx/l*.9,z:owner.z+dz/l*.9},act:'hide',face:s}
  if(m==='seltsiv')return {...idle,goal:{x:s.x+dx/l*.9,z:s.z+dz/l*.9},act:'wag',face:s}
  // Kuri stays at heel, faces them and barks every couple of seconds. Only noise, no harm.
  return {...idle,act:'growl',face:s,bark:t-last>=barkGap}
}
// Heading that looks from a towards b (facing -z, like follow()).
export const facing=headingTo
