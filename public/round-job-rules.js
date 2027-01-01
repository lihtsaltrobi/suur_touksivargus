// B1982: the rounds of a tile's cars as one job of plain data. Each car's round is searched for among all the streets around
// (rounds.js), its lanes chosen and its line drawn: a fifth of what a tile's build took of the page's thread. The tile worker that
// laid the streets (tile-worker.js) has them already, so a car is asked for by its street alone; without a worker the page
// does the same, in steps (road-art.js).
import {networking,plotting} from './traffic.js'
import {waysBelow} from './vabaduse-rules.js'
import {surveying} from './rounds.js'
import {least,tow} from './trucks-rules.js'
import {finish} from './build-steps.js'

export const LENGTH=320 // metres of a car's trip out, before its share (traffic.js plotting)
export const netOf=t=>networking([...t.ways,...t.reach||[],...t.beyond||[]],t.bans||[])
// B1982: what the page itself asks of the network: the tile's lights, signs and lanes, and its walkers' ways, which set out from the
// tile's own streets and turn off no further than WALK metres from there. Of the 24 tiles round it (rounds.js) three quarters of the
// streets are further off than that: only cars drive so far, and the worker finds their rounds. A node this near has the same streets in the same
// order as in the whole network. Without the turn restrictions, which only the rounds obey.
export const WALK=120
const HERE=320 // m from the tile's middle: its lights look for junctions 200 m off and 60 m along each arm
export function nearStreets({x,z,ways,beyond}){
  if(!beyond?.length)return []
  let r=HERE
  for(const {line} of ways)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[u,v]=line[i],off=Math.max(Math.abs(a-x),Math.abs(b-z),Math.abs(u-x),Math.abs(v-z))
    if(off>r-WALK-5&&Math.abs((a+u)/2-x)<=150&&Math.abs((b+v)/2-z)<=150)r=off+WALK+5
  }
  return beyond.filter(({line})=>{
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
    for(let i=0;i<line.length;i++){const u=line[i][0],v=line[i][1];if(u<a)a=u;if(u>c)c=u;if(v<b)b=v;if(v>d)d=v}
    return a<=x+r&&c>=x-r&&b<=z+r&&d>=z-r
  })
}
// B2067: the walkers' ways under the street last, so a node's streets keep their order (ask() below names them by it).
export const nearNetOf=t=>networking([...t.ways,...t.reach||[],...nearStreets(t),...waysBelow(t)])
// What is asked for one car: its first street as a node and which of the node's streets it is, the end it starts from, its
// seed and its kind.
export const ask=(nodes,first,from,seed,type)=>[first.ka,nodes.get(first.ka).indexOf(first),from[0],from[1],seed,type]
// One car's way: {line, closed, free}.
export function* roundOf(nodes,[k,n,x,z,seed,type]){
  const fit=least(type)
  yield* surveying(nodes,fit)
  return yield* plotting(nodes,nodes.get(k)[n],[x,z],seed,fit,LENGTH,tow[type]?type:null)
}
// All of them in one array of numbers, three to a point: x, z and the share of the speed there (0: none given). counts: points of
// each car, 0 for one that failed, which the page does itself. free: the metres after which each may go from the road (traffic.js onWay).
export function layRounds(t,asks){
  const nodes=finish(netOf(t)),counts=new Uint32Array(asks.length),closed=new Uint8Array(asks.length),free=new Float64Array(asks.length),all=[]
  asks.forEach((a,i)=>{
    try{const way=finish(roundOf(nodes,a));counts[i]=way.line.length;closed[i]=way.closed?1:0;free[i]=way.free;for(const p of way.line)all.push(p[0],p[1],p[2]||0)}catch{counts[i]=0}
  })
  return {counts,closed,free,points:Float64Array.from(all)}
}
// B1982: each car's part of those numbers as it is (traffic.js sampler), not a list for every point.
export function* waysOf({counts,closed,free,points}){
  let at=0
  for(let i=0;i<counts.length;i++){
    const from=at;at+=3*counts[i]
    yield counts[i]?{line:points.subarray(from,at),closed:!!closed[i],free:free[i]}:null
  }
}
