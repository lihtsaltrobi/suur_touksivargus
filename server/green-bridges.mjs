// B2284: the green bridges of tools/green-bridges.mjs for the tiles: each is a deck line of public/grades.js over the road, as wide as
// the tunnel is long, that the forest track on it rides and who walks there stands on; green: public/green-bridge.js draws it, not
// road-deck.js. The ends of the line lie on the ground, so it eases into that over `blend` metres; abut: a way that heads along
// it rides it all over, though it goes on past the ends.
const size=300,margin=30,blend=14
// 'i,j' → the deck lines that come within `margin` metres of the tile.
export function greenTiles(list){
  const tiles=new Map()
  for(const b of list){
    const g={kind:'deck',id:b.id,green:{lanes:b.lanes,road:b.road},width:b.width,blend,abut:[999,999],line:b.line},r=b.width/2+margin,keys=new Set()
    for(const [x,z] of b.line)for(let i=Math.round((x-r)/size);i<=Math.round((x+r)/size);i++)for(let j=Math.round((z-r)/size);j<=Math.round((z+r)/size);j++)keys.add(i+','+j)
    // The lesser roads under it, as the highways lie on theirs (net, server/highway-profile.mjs).
    for(const {rank,line:l} of b.roads||[])for(const k of new Set(l.flatMap(([x,z])=>[-40,40].flatMap(a=>[-40,40].map(c=>Math.round((x+a)/size)+','+Math.round((z+c)/size)))))){if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push({kind:'road',net:rank,id:b.id+'-road',width:11,blend:[40,40],default:true,smooth:true,line:l})}
    for(const k of keys){if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(g)}
  }
  return tiles
}
