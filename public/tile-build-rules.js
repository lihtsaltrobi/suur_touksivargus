// B1731: which tile the builder of city.js works on. Pure, so node tests can import it.
// Whether x,z is on tile t or within r metres of it.
export const standing=(t,x,z,r)=>Math.abs(t.x-x)<150+r&&Math.abs(t.z-z)<150+r
const away=(t,x,z)=>(t.x-x)**2+(t.z-z)**2
// tiles: the live ones, hand: the tile half built or undefined. {next: the nearest tile waiting to be built, drop:
// whether the one in hand is given up}. It goes when it has new data or was left behind (what stands half done is of
// no use), and when a tile not there yet within 40 m is nearer. Only for a nearer one: near a border two missing tiles
// would throw each other out for ever, as a tile takes several frames.
export function choose(tiles,hand,x,z){
  let next,best=Infinity
  for(const t of tiles){
    const d=away(t,x,z)
    if(t.dirty&&d<best){best=d;next=t}
  }
  const drop=!!hand&&(hand.dirty||!tiles.includes(hand)||!!next&&!next.built&&standing(next,x,z,40)&&best<away(hand,x,z))
  return {next,drop}
}
