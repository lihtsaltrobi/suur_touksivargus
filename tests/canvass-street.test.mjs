import test from 'node:test'
import assert from 'node:assert/strict'
import {nearest,streetBy,streetSteps} from '../public/canvass-rules.js'

// As it was: every way of every tile.
function whole(q,tiles){
  let best=null
  for(const t of tiles)for(const way of t.ways||[]){
    if(way.width<(way.name===q.name?2:4)||way.line.length<2)continue
    const n=nearest(way.line,q.x,q.z),score=n.d-way.width*3-(way.name===q.name?60:0)
    if(n.d<90&&(!best||score<best.score))best={way,n,score}
  }
  return best
}
test('B1982: an election place finds the same street as by going through all of them, asked again while the tiles load',()=>{
  let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647,names=['Viru','Narva mnt','Pirita tee','']
  let found=0,later=0
  for(let k=0;k<200;k++){
    const q={name:names[k%3],x:r()*900,z:r()*900},none=new WeakMap(),tiles=Array.from({length:9},(_,i)=>({x:i%3*300,z:(i/3|0)*300,ways:undefined}))
    for(let step=0;step<12;step++){
      const t=tiles[Math.floor(r()*9)],way=()=>{const x=t.x+r()*300,z=t.z+r()*300;return {name:names[Math.floor(r()*4)],width:1+r()*9,line:[[x,z],[x+r()*40-20,z+r()*40-20],[x+r()*80-40,z+r()*80-40]].slice(0,1+Math.ceil(r()*2))}}
      if(t.ways&&r()<.3)t.ways.push(way());else t.ways=Array.from({length:Math.floor(r()*4)},way)
      const mine=streetBy(q,tiles,none);assert.deepEqual(mine,whole(q,tiles))
      if(mine){found++;if(step)later++;break} // a street found is kept (canvass.js road)
    }
  }
  assert.ok(found>50&&later>40,found+' '+later)
})
test('B1982: a list of streets with nothing for the place is gone through once',()=>{
  let looked=0;const way={name:'a',width:6,get line(){looked++;return [[5000,0],[5000,50]]}},tiles=[{ways:[way]}],none=new WeakMap(),q={name:'b',x:0,z:0}
  assert.equal(streetBy(q,tiles,none),null);const once=looked;assert.ok(once>0)
  assert.equal(streetBy(q,tiles,none),null);assert.equal(looked,once)
})

test('B1982: the street looked for in steps is the same one, however short the steps are',async()=>{
  const {whole:asOne}=await import('../public/build-steps.js');const {begin}=await import('../public/build-steps.js')
  const ways=(k,n)=>Array.from({length:n},(_,i)=>({name:'T'+i,width:3+(i*7+k)%9,line:[[k*40+i%60,i*3%90],[k*40+i%60+30,i*3%90+(i%5)]]}))
  const tiles=Array.from({length:6},(_,k)=>({ways:ways(k,400)})),q={name:'T3',x:70,z:40}
  asOne();const once=streetBy(q,tiles) // never late: no pause at all
  const steps=streetSteps(q,tiles);let pauses=0,r
  while(!(r=steps.next()).done){pauses++;asOne();if(pauses>1e5)assert.fail()}
  begin();assert.ok(once.way);assert.deepEqual(r.value,once);assert.equal(streetBy({name:'',x:1e5,z:0},tiles),null)
})
