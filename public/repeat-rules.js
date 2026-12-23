// B1287 (rob M231): no prop looks like its neighbour. Trees, benches, bins and parked cars take a small, seeded
// difference of their own from where they stand (so every player sees the same), and a pick among the existing
// variants passes over the ones its neighbours already have. Only instance colours, matrices and colours the tile
// already batches by shape change, so the draw calls stay as they were. Pure, for grove.js, verges.js, car-parks.js
// and the tests. The houses (facades.js) are left alone.

// 32 well-mixed bits from a place, to a decimetre, and a salt for each use.
export function hash(x,z,salt=0){
  let h=Math.imul(Math.round(x*10)|0,0x27d4eb2d)^Math.imul(Math.round(z*10)|0,0x165667b1)^Math.imul(salt+1|0,0x9e3779b1)
  h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35)
  return (h^h>>>16)>>>0
}
export const unit=(x,z,salt=0)=>hash(x,z,salt)/4294967296
// From -range to range.
export const spread=(x,z,salt,range)=>(unit(x,z,salt)*2-1)*range

// Variant out of n for (x,z): the hashed one, or the next free of those in taken; when all are taken, the hashed one.
export function pick(n,x,z,salt=0,taken=[]){
  const start=hash(x,z,salt)%n
  for(let k=0;k<n;k++){const v=(start+k)%n;if(!taken.includes(v))return v}
  return start
}
// Variants for a list of places [x,z,…]: each in turn takes pick() over those within r metres before it. The list
// comes from the tile's data in the same order for everybody, so everybody gets the same.
export function apart(points,n,r,salt=0){
  // A grid of r-metre cells, keyed by number: a tile builds this for some 1500 trees.
  const out=new Int16Array(points.length),cells=new Map(),taken=[],r2=r*r
  for(let i=0;i<points.length;i++){
    const x=points[i][0],z=points[i][1],a=Math.floor(x/r),b=Math.floor(z/r)
    taken.length=0
    for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++){
      const list=cells.get(u*65536+v);if(!list)continue
      for(let m=0;m<list.length;m++){
        const k=list[m],dx=points[k][0]-x,dz=points[k][1]-z
        if(dx*dx+dz*dz<r2&&!taken.includes(out[k]))taken.push(out[k])
      }
    }
    out[i]=pick(n,x,z,salt,taken)
    const c=a*65536+b,list=cells.get(c);if(list)list.push(i);else cells.set(c,[i])
  }
  return out
}
// How many pairs within r metres share a variant, of how many pairs: [same, pairs].
export function twins(points,variants,r){
  let same=0,all=0
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    const [x,z]=points[i],[u,v]=points[j]
    if((x-u)**2+(z-v)**2>=r*r)continue
    all++;if(variants[i]===variants[j])same++
  }
  return [same,all]
}

// ---- Trees (grove.js). Tints multiply the vertex colours of the species; the first two are the ones of before.
export const tints={
  broadleaf:[0xffffff,0xd9f5ff,0xfff0c4,0xe0ffd0,0xe8e8dc],
  spruce:[0xffffff,0xd9f5ff,0xeef6e2,0xd6ecd2,0xf2fff0],
  birch:[0xfffacb,0xfffde4,0xf6ffd4,0xfff4c4,0xf4f8da], // B1712: half as yellow, a birch's lighter green without lime
  bush:[0xffffff,0xd9f5ff,0xfff0c4,0xe0ffd0,0xe8e8dc],
  // B1277: the new species (tree-rules.js), five each like the rest.
  pine:[0xffffff,0xd9f0ff,0xeef6e2,0xe2f0d8,0xf6fff0],
  linden:[0xffffff,0xeaffd0,0xfff4c8,0xe0f8e0,0xf0f0dc],
  maple:[0xffffff,0xfff0c4,0xe8ffd0,0xf4ecd8,0xe0f4ff],
  oak:[0xffffff,0xe0f0d0,0xf0ead0,0xd8ecd8,0xe8f4e8],
  rowan:[0xffffff,0xeeffd8,0xfff0c8,0xe4f4dc,0xf2f2e0],
  willow:[0xffffff,0xeef8ff,0xf4f8e0,0xe4f0e8,0xfaf4dc]
}
// Neighbours of one species within this many metres never share a tint while there are tints left.
export const treeReach=12
export const treeJitter={width:.14,bright:.07,nudge:1.1}
// The look of a tree of variant v at (x,z): its turn, a factor on its width, its tint and a brightness factor.
export function treeLook(x,z,kind,v){
  const list=tints[kind]||tints.broadleaf
  return {turn:unit(x,z,11)*Math.PI*2,width:1+spread(x,z,12,treeJitter.width),tint:list[v%list.length],bright:1+spread(x,z,13,treeJitter.bright)}
}
// A mapped tree off its exact spot by up to treeJitter.nudge metres a way, so a row planted every 9 m (tools/greenery.mjs
// row()) is not drawn with a ruler. Never over the edge of its 150 m square: grove.js draws a square's trees as one.
const square=v=>Math.floor((v+150)/150)
export function nudge(x,z){
  const u=x+spread(x,z,14,treeJitter.nudge),v=z+spread(x,z,15,treeJitter.nudge)
  return [square(u)===square(x)?u:x,square(v)===square(z)?v:z]
}

// ---- Street furniture (verges.js furnish()). Look 0 is the one of before. Lamps along a street stay alike.
export const benchLooks=[ // seat slats, back slats, top of the back
  [0xd18c52,0xce7834,0xffba65],[0x9a6a44,0x8a5a36,0xb98656],[0x5f7f5a,0x55744f,0x7f9f77],[0xb4553f,0xa34a36,0xd07a5f]
]
export const binLooks=[ // body, ribs, lid; B1825: the last one square, of boards (ribs) round a dark frame
  [0x126258,0x238070,0x285951],[0x4a5258,0x5d666d,0x3c4349],[0x1f4f78,0x2c6492,0x24496b],[0x35424b,0xd48b49,0x414d55,true]
]
// B1712: the crowns' two tones (tree-rules.js CROWN), as they are and a little darker or lighter, not lime.
export const bushLooks=[[0x5d8c3c,0x94bd57],[0x568237,0x9ec95d],[0x639540,0x89b050]]
export const furnitureReach=40
// The look and a small turn for a bench (1) or bin (2) at (x,z), given the looks of the same kind within reach.
export function furnitureLook(kind,x,z,taken=[]){
  if(kind===1)return {look:pick(benchLooks.length,x,z,21,taken),turn:spread(x,z,22,.06)}
  if(kind===2)return {look:pick(binLooks.length,x,z,23,taken),turn:unit(x,z,24)*Math.PI*2}
  return {look:0,turn:0}
}

// ---- Parked cars (car-parks.js). A car that came out like the one in the bay before it takes another paint of its
// body's list; each stands a little askew and off the middle of its bay.
export const carJitter={turn:.035,shift:.12}
export function unlike(car,prev,colors){
  if(prev&&prev.type===car.type&&prev.color===car.color&&colors?.length>1){
    const start=hash(car.x,car.z,31)%colors.length
    for(let k=0;k<colors.length;k++){const c=colors[(start+k)%colors.length];if(c!==prev.color){car.color=c;break}}
  }
  return car
}
export function askew(car){
  const s=spread(car.x,car.z,32,carJitter.shift)
  car.a+=spread(car.x,car.z,33,carJitter.turn)
  car.x+=Math.sin(car.a+Math.PI/2)*s;car.z+=Math.cos(car.a+Math.PI/2)*s
  return car
}
