// B1982: the rounds of a tile's cars as one job of plain data. Each car's round is searched for among all the streets around
// (rounds.js), its lanes chosen and its line drawn: a fifth of what a tile's build took of the page's thread. The tile worker that
// laid the streets (tile-worker.js) has them already, so a car is asked for by its street alone; without a worker the page
// does the same, in steps (road-art.js).
import {networking,plotting} from './traffic.js'
import {surveying} from './rounds.js'
import {least} from './trucks-rules.js'
import {finish} from './build-steps.js'

export const LENGTH=320 // metres of a car's trip out, before its share (traffic.js plotting)
export const netOf=t=>networking([...t.ways,...t.reach||[],...t.beyond||[]],t.bans||[])
// What is asked for one car: its first street as a node and which of the node's streets it is, the end it starts from, its
// seed and its kind.
export const ask=(nodes,first,from,seed,type)=>[first.ka,nodes.get(first.ka).indexOf(first),from[0],from[1],seed,type]
// One car's way: {line, closed}.
export function* roundOf(nodes,[k,n,x,z,seed,type]){
  const fit=least(type)
  yield* surveying(nodes,fit)
  return yield* plotting(nodes,nodes.get(k)[n],[x,z],seed,fit,LENGTH)
}
// All of them in one array of numbers, three to a point: x, z and the share of the speed there (0: none given). counts: points of
// each car, 0 for one that failed, which the page does itself.
export function layRounds(t,asks){
  const nodes=finish(netOf(t)),counts=new Uint32Array(asks.length),closed=new Uint8Array(asks.length),all=[]
  asks.forEach((a,i)=>{
    try{const way=finish(roundOf(nodes,a));counts[i]=way.line.length;closed[i]=way.closed?1:0;for(const p of way.line)all.push(p[0],p[1],p[2]||0)}catch{counts[i]=0}
  })
  return {counts,closed,points:Float64Array.from(all)}
}
export function* waysOf({counts,closed,points}){
  let at=0
  for(let i=0;i<counts.length;i++){
    const line=[]
    for(let k=0;k<counts[i];k++,at+=3)line.push(points[at+2]?[points[at],points[at+1],points[at+2]]:[points[at],points[at+1]])
    yield line.length?{line,closed:!!closed[i]}:null
  }
}
