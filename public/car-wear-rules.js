// B2188: which old cars look worn: rust at the sills, the wheel arches and the lower edges of the doors, and a door or a front wing of
// another paint or in primer. All from the car's own id, as its body and paint are (traffic.js bodywork), so everybody sees the same
// car. Pure: the server and the tests read it too. car-shine.js draws it, car-wear.js tells it which.
//
// How it looks is one whole number below 4096, 0 for none: rust 0-3 + 4 × part + 32 × tone + 256 × seed (0-15, where the patches are).
// part: 0 none, 1 and 2 the front door on the left and on the right, 3 and 4 the front wing there.
import {cars} from './car-types.js'
import {districtOf} from './car-mix-rules.js'

export const MOST=4096
export const wornTypes=Object.fromEntries(cars.filter(c=>c.worn).map(c=>[c.type,c.worn]))
// The share of the worst kinds (worn: 1 in car-types.js) that is worn, by where the car is at home: more in the country than in town.
export const shares={centre:.2,rich:.2,suburb:.4,flats:.5,small:.7,country:.85}
// The paints of an odd door: two primers and what the breaker's yard had.
export const tones=[0x8b9094,0x7b4334,0xe6e4dc,0x27466f,0x8c2823,0xb8ab8c,0x35543f,0x1e2125]
// Rust: its light edge and the dark inside of a patch.
export const RUST={rim:0x96592f,core:0x573825}
export const pack=({rust=0,part=0,tone=0,seed=0})=>rust+4*part+32*tone+256*seed
export const unpack=n=>({rust:n%4,part:(n>>2)%8,tone:(n>>5)%8,seed:n>>8})
export const validWorn=(n,type)=>Number.isInteger(n)&&n>0&&n<MOST&&(n>>2)%8<5&&Object.hasOwn(wornTypes,type)

// The id of a car that stands at (x,z) (parked-cars.js park).
export const standId=(x,z)=>'p'+x.toFixed(1)+':'+z.toFixed(1)
// Where a car is at home, from its id: one of the traffic ('x,z,number', 'traffic:' before it once it is taken) or one that stood. Null for
// any other: a bought car, a mission's.
export function homeOf(id){
  const m=/^(?:traffic:)?(-?[\d.]+),(-?[\d.]+),\d+$/.exec(id)||/^p(-?[\d.]+):(-?[\d.]+)$/.exec(id)
  return m?[+m[1],+m[2]]:null
}
const far=(a,b)=>Math.abs((a>>16&255)-(b>>16&255))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a&255)-(b&255))
// The number of a car, 0 when it is as good as new. A car that was taken keeps the id it had, and so its look.
export function wornOf(id,type,color=0){
  if(typeof id!=='string'||!Object.hasOwn(wornTypes,type))return 0
  const home=homeOf(id);if(!home)return 0
  let h=0x811c9dc5
  for(let i=id.startsWith('traffic:')?8:0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),0x01000193)
  const draw=()=>{h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);h^=h>>>15;return (h>>>0)/4294967296}
  const where=districtOf(...home)
  if(draw()>=shares[where]*wornTypes[type])return 0
  const kind=draw(),level=draw(),rough=where==='country'||where==='small'
  const rust=kind<.18?0:level<(rough?.25:.5)?1:level<(rough?.65:.85)?2:3,part=kind<.18||kind>.62?1+Math.floor(draw()*4):0
  let tone=Math.floor(draw()*tones.length);while(far(tones[tone],color)<140)tone=(tone+1)%tones.length
  return pack({rust,part,tone:part?tone:0,seed:Math.floor(draw()*16)})
}
// The other paint of the door on that side (-1 left, 1 right), or null (acts.js: a door that opens).
export function doorTone(n,side){const {part,tone}=unpack(n||0);return part===(side<0?1:2)?tones[tone]:null}

// ---- For the shader: where the sills, arches and the front door of a type are, in whole steps, together with the car's number. A car's
// place (its matrix) has a last row of 0 0 0 1; two numbers go into the second and third place of it, so small that nothing moves by
// them, as the state of its lamps goes into the first (car-shine.js). So no attribute and no draw more, for an instanced car or any other.
// The steps: [from, step, how many].
export const STEPS={tyre:[.55,.02,8],sill:[.25,.01,32],waist:[.85,.01,32],axle:[1.08,.02,32],hinge:[.5,.01,64],door:[.8,.01,64]}
export const POWER=60,TINY=2**-POWER
const step=(k,v)=>{const [from,by,n]=STEPS[k];return Math.max(0,Math.min(n-1,Math.round((v-from)/by)))}
const bodies=Object.fromEntries(cars.filter(c=>c.worn).map(({type,wheels:[,,rear,tyre],door:d})=>[type,
  {x:step('tyre',tyre)*MOST,y:step('sill',d.sill)+32*step('waist',d.waist)+1024*step('axle',rear),z:step('hinge',-d.hinge)+64*step('door',d.length)}]))
const rows=new Map()
// The two numbers for the matrix, the same list every time; null for a car that is not worn.
export function rowOf(type,n){
  if(!n||!bodies[type])return null
  const key=type+n;let row=rows.get(key)
  if(!row){const {x,y,z}=bodies[type];rows.set(key,row=[(x+n+32768*(z%64))*TINY,(y+32768*Math.floor(z/64))*TINY])}
  return row
}
// What the shader reads out of them again.
export function readRow([a,b]){
  a/=TINY;b/=TINY;const high=Math.floor(a/32768),x=a%32768,y=b%32768,z=high+64*Math.floor(b/32768),v=(k,i)=>STEPS[k][0]+STEPS[k][1]*i
  return {worn:x%MOST,tyre:v('tyre',Math.floor(x/MOST)),sill:v('sill',y%32),waist:v('waist',Math.floor(y/32)%32),axle:v('axle',Math.floor(y/1024)),hinge:-v('hinge',z%64),door:v('door',Math.floor(z/64))}
}
