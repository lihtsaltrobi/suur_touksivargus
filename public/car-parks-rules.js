// B959, B1443: the car parks of a tile as the server sends them (tools/pack-parking.mjs): l the outlines, flat
// [x,z,…] in tenths of a metre from the tile's middle; b the rows of places, six numbers each: x, z of the first
// place, the way the cars point in tenths of a degree, how many, centimetres from one to the next, and 1 when they
// stand nose to tail instead of side by side. Pure rules, so node tests check them.
import {bodywork,paints as bodyPaints} from './traffic.js'
import {unlike,askew} from './repeat-rules.js'
const paints=[0xd9d9d4,0x2b2f36,0x8a1f24,0x3d5a80,0x9aa0a6,0xf2f2ee,0x1f4d3a,0x6b6f75]
const hash=(x,z)=>{let h=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663);h=Math.imul(h^h>>>15,0x2c1b3c6d);return (h^h>>>13)>>>0}
// The car that stands at (x,z), as mixed as the traffic of the district.
export function carAt(x,z,a,k=hash(x,z)>>>9){
  const {type,color}=bodywork(x.toFixed(1)+','+z.toFixed(1))
  return {x,z,a,type,color:color??paints[k%paints.length]}
}
export const outlines=({l}={},X=0,Z=0)=>(l||[]).map(flat=>{const r=[];for(let k=0;k<flat.length;k+=2)r.push([X+flat[k]/10,Z+flat[k+1]/10]);return r})
export function rowsOf({b}={},X=0,Z=0){
  const out=[]
  for(let k=0;k<(b?.length||0);k+=6){
    const [x,z,a,n,pitch,tail]=b.slice(k,k+6),A=a*Math.PI/1800,c=Math.cos(A),s=Math.sin(A)
    out.push({x:X+x/10,z:Z+z/10,a:A,n,pitch:pitch/100,tail:!!tail,along:tail?[-s,-c]:[c,-s],nose:[-s,-c]})
  }
  return out
}
export const places=r=>Array.from({length:r.n},(_,k)=>({x:r.x+r.along[0]*r.pitch*k,z:r.z+r.along[1]*r.pitch*k,a:r.a}))
// Three places of five are taken, the same ones for everybody, and every fourth car has backed in.
export function parkedIn(q){
  const h=hash(q.x,q.z)
  return h%100<62?carAt(q.x,q.z,(h>>>12)%4?q.a:q.a+Math.PI):null
}
// B1287: the car in a place, unlike the one in the bay before it (prev, or null) and standing a little askew.
export const colorsOf=type=>bodyPaints[type]||paints
export function parkedBeside(q,prev){
  const car=parkedIn(q)
  return car&&askew(unlike(car,prev,colorsOf(car.type)))
}
// The painted lines of a row of cars side by side, as [middle x, z]: one before each car and one after the last.
export const linesOf=r=>r.tail||r.n<2?[]:Array.from({length:r.n+1},(_,k)=>[r.x+r.along[0]*r.pitch*(k-.5),r.z+r.along[1]*r.pitch*(k-.5)])
