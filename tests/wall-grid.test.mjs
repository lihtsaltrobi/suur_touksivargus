import test from 'node:test'
import assert from 'node:assert/strict'
import {crossing} from '../public/police.js'
import {nearby} from '../public/shoulder.js'
import {wallSpot} from '../public/graffiti.js'
import {standing,locals} from '../public/local-npcs.js'

// A town of walls, the same each time: boxes turned about, house walls as lines, a few very long ones, some hanging.
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
const town=Array.from({length:3000},(_,i)=>{
  const x=(rnd()-.5)*900,z=(rnd()-.5)*900,a=rnd()*6.28,h=rnd()*9
  if(i%3){const w=.3+rnd()*(i%97?14:260),d=.2+rnd()*12;return {x,z,w,d,c:Math.cos(a),s:Math.sin(a),h,base:i%11?undefined:3}}
  const u=2+rnd()*18,v=2+rnd()*18,line=[[x-u,z-v],[x+u,z-v],[x+u,z+v],[x-u,z+v]]
  return {line,minX:x-u,maxX:x+u,minZ:z-v,maxZ:z+v,h}
})
const own=[{x:3,z:4,w:2,d:5,c:1,s:0,h:4},{x:200,z:-90,w:2,d:5,c:1,s:0,h:4}] // the ships' and gates' walls of the frame
const all=[...town,...own],kept=[...town,...own];kept.kept=town

test('B1982: the grid of walls gives what going through them all gives, in the same order',()=>{
  let some=0
  for(let n=0;n<400;n++){
    const x=(rnd()-.5)*880,z=(rnd()-.5)*880,b={x:x+(rnd()-.5)*(n%20?50:400),z:z+(rnd()-.5)*50},y=rnd()*4,p={x,z,y:0,a:rnd()*6.28}
    const now=crossing(kept,p,b,y)
    assert.deepEqual(now,crossing(all,p,b,y));some+=now.length
    assert.deepEqual(nearby(kept,x,z,1+n%60),nearby(all,x,z,1+n%60))
    assert.deepEqual(wallSpot(p,nearby(kept,x,z,3.1)),wallSpot(p,all))
  }
  assert.ok(some>400)
  // A wall's own edge counts, on the line between two squares too.
  const edge=[...Array.from({length:80},(_,i)=>({x:500+i,z:500,w:1,d:1,c:1,s:0,h:3})),{line:[],minX:0,maxX:32,minZ:0,maxZ:32,h:3}],same=[...edge];same.kept=edge
  for(let i=0;i<30;i++)assert.equal(crossing(same,{x:32.05,z:32.05},{x:40,z:40},1).length,1)
})
test('B1982: people known to be far off are not asked whether they are shown',()=>{
  let asked=0
  const one=(x,seen)=>({down:false,away:(u,v,r)=>seen&&Math.abs(x-u)>r,actor:{get visible(){asked++;return true}}})
  const people=[one(1,true),one(50,true),one(50,false)]
  for(const o of people)locals.add(o)
  assert.deepEqual(standing(0,0,3),[people[0],people[2]]);assert.equal(asked,2)
  assert.equal(standing().length,3)
  for(const o of people)locals.delete(o)
})
