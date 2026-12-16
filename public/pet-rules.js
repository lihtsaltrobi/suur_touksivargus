// B855: the player's own cat or dog. Pure rules for pets.js, the server and tests:
// the breed table, name and birth date checks, the synced field and the follow step.

// Each breed tweaks the city animal (animals.js): coat, a lighter or darker patch,
// size, length, ears and tail.
export const breeds={
  cat:[
    {name:'Eesti kodukass',colour:0x7d7a72,patch:0xd8d2c4,size:1,ears:'up',tail:1},
    {name:'Maine coon',colour:0x8a5a3a,patch:0xe0c9a6,size:1.3,ears:'up',tail:1.3},
    {name:'Siiami',colour:0xe6dccb,patch:0x4a3a30,size:.95,ears:'up',tail:1.1},
    {name:'Briti lühikarvaline',colour:0x8f9bab,patch:0x8f9bab,size:1.1,ears:'small',tail:.75},
    {name:'Must kass',colour:0x1f1f24,patch:0x34343a,size:1,ears:'up',tail:1},
  ],
  dog:[
    {name:'Labrador',colour:0xe2c48a,patch:0xf1dfb8,size:1.1,ears:'floppy',tail:1},
    {name:'Saksa lambakoer',colour:0x8a5a2b,patch:0x242020,size:1.2,ears:'up',tail:1.2},
    {name:'Taks',colour:0x7a3e1c,patch:0x5a2c12,size:.75,long:1.5,ears:'floppy',tail:.9},
    {name:'Husky',colour:0x9aa0a8,patch:0xf2f2f2,size:1.1,ears:'up',tail:1.2},
    {name:'Bigl',colour:0xc8863a,patch:0xf4f0e8,size:.9,ears:'floppy',tail:.9},
  ],
}
export const petKinds={cat:'Kass',dog:'Koer'}
export const breedOf=(k,b)=>breeds[k]?.[b]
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
  return n&&validBirth(o.d,today)?{k:o.k,b:o.b,n,d:o.d,walk:!!o.walk}:null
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
export function syncedPet(v,q){
  if(!v||typeof v!=='object'||q.room!=='city'||q.ride||!breedOf(v.k,v.b))return undefined
  const n=petName(v.n)
  if(!n||![v.x,v.z,v.a].every(Number.isFinite)||Math.hypot(v.x-q.x,v.z-q.z)>leash+5)return undefined
  return {k:v.k,b:v.b,n,x:v.x,z:v.z,a:v.a,s:v.s?1:0}
}

// Where the pet wants to be: a little behind the owner and to the right, where the camera still sees it.
export const behind=.8,beside=.95
export const heel=({x,z,a})=>({x:x+Math.sin(a)*behind+Math.cos(a)*beside,z:z+Math.cos(a)*behind-Math.sin(a)*beside})
// One frame of following. `blocked(x,z)` says a wall is there; the pet slides along it per axis.
// Returns the new spot, heading, whether it moved and whether it sits; `jump` when it should
// appear beside the owner instead (too far behind).
export function follow(pet,owner,dt,blocked=()=>false){
  const goal=heel(owner),dx=goal.x-pet.x,dz=goal.z-pet.z,d=Math.hypot(dx,dz)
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
  return {x,z,a:moved>1e-4?Math.atan2(-(x-pet.x),-(z-pet.z)):pet.a,moving:moved>1e-4,sit:false,jump:false,stuck:moved<step*.2}
}
