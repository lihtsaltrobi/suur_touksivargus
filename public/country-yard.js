// B2262: what the yards of the homes outside the big cities have to keep off, gathered on the page for the tile worker that plans and lays
// them with the streets (country-yard-job.js): the page alone knows what the features keep clear, where cars are parked and doors open.
import {homes,flats} from './country-house-rules.js'
import {clearings,grounds} from './clearings.js'
import {covers as onLandmark} from './landmark-rules.js'
import {covered} from './balta.js'
import {waterbed} from './sea.js'
import {special} from './street-side.js'
import {now} from './season.js'
import {within} from './roadway.js'
import {family,areaOf} from './yard-cars-rules.js'

// Marks them: a small low house that stands by itself, a home by its address or its look, in no row of houses.
function oneFamily(t){
  const list=t.solids.filter(b=>b.line?.length>3&&!b.beyond&&!b.parkHouse)
  for(const b of list)b.one=family({kind:b.kind,high:b.h-b.y,area:areaOf(b.line),use:t.addresses?.find(q=>within(b.line,q[0],q[1]))?.[4]||''})
}
const near=(t,x,z,r)=>Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r
export const MASK={cell:6,n:51}
export function yardData(t){
  // B2434: in a big city the one-family houses get a drive and a car.
  if(!t.settled)oneFamily(t)
  if(!t.solids.some(b=>b.line&&!b.beyond&&(b.one||t.settled&&(homes.has(b.kind)||flats.has(b.kind)))))return null
  // Ground of any shape (a feature's, a landmark's, the sea) as a map of small squares, for the few tiles that have some.
  const odd=!!(t.marks?.length||t.sea?.length||t.seaNear?.length)||special(t)
  let mask=null
  if(odd){
    mask=new Uint8Array(MASK.n*MASK.n)
    for(let j=0;j<MASK.n;j++)for(let i=0;i<MASK.n;i++){const x=t.x-150+i*MASK.cell,z=t.z-150+j*MASK.cell;if(grounds.some(f=>f(x,z))||onLandmark(t.marks||[],x,z)||covered(x,z,2)||waterbed(t,x,z))mask[j*MASK.n+i]=1}
  }
  return {season:now.season,settled:t.settled||null,mask,yards:t.yards||null,
    keep:[...t.keep,...clearings.filter(c=>near(t,c[0],c[1],c[2]))].map(([x,z,r])=>[x,z,r]),
    doors:(t.kits?.entrances||[]).map(({x,z,nx,nz})=>({x,z,nx,nz})),rides:t.rides.map(({x,z})=>[x,z]),
    boxes:t.solids.filter(b=>!b.line).map(({x,z,w,d,c,s})=>({x,z,w,d,c,s})),
    beyond:t.solids.filter(b=>b.line&&(b.beyond||b.parkHouse)).map(({line,minX,maxX,minZ,maxZ})=>({line,minX,maxX,minZ,maxZ}))}
}
