// B1585: the cutscene rules: the anchor frame, easing, shots, the lines' timing, checking a script, when a scene may
// play and the hold to skip.
import test from 'node:test'
import assert from 'node:assert/strict'
import {ease,eases,toWorld,toLocal,facing,heading,timeline,lineDur,length,lineAt,sample,validate,canPlay,broken,blockers,
  skipProgress,skipHold,skipKeys,lead,tail,clearShot,guardShot,pickHeading,turns,enough} from '../public/cutscene-rules.js'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≉ '+b)
const chars={a:{name:'A',look:{index:0,profile:{}}},b:{name:'B'}}
const script=(o={})=>({id:'t',anchor:'player',shots:[{cut:{pos:[0,2,-3],look:[0,1.5,0]},dur:2}],lines:[{who:'a',text:'Tere.'}],...o})

test('B1585 the anchor frame: forward is where the game walks at heading a, side to its right, and back again',()=>{
  for(const a of [0,.7,-2.1,Math.PI]){
    const A={x:10,y:3,z:-5,a},f=toWorld(A,[0,0,1]),s=toWorld(A,[1,0,0])
    near(f.x-10,-Math.sin(a));near(f.z+5,-Math.cos(a));near(f.y,3)
    // The side: a Three.js group turned by a puts its +x there.
    near(s.x-10,Math.cos(a));near(s.z+5,-Math.sin(a))
    const p=[2.5,1.2,-4],back=toLocal(A,toWorld(A,p))
    p.forEach((v,i)=>near(back[i],v))
  }
  // A figure faces its −z: rotation.y = facing(from,to) turns that towards `to`; heading() is the frame that looks there.
  const from={x:0,z:0},to={x:3,z:-4},r=facing(from,to)
  near(-Math.sin(r),3/5);near(-Math.cos(r),-4/5)
  const h=heading(from,to),f=toWorld({...from,a:h},[0,0,5])
  near(f.x,3);near(f.z,-4)
})
test('B1585 easing runs from 0 to 1, clamped, and an unknown name is smooth',()=>{
  for(const k of Object.keys(eases)){near(ease(k,0),0);near(ease(k,1),1);near(ease(k,-1),0);near(ease(k,2),1)}
  near(ease('inOut',.5),.5);near(ease('nope',.5),.5)
  assert.ok(ease('in',.3)<.3&&ease('out',.3)>.3)
})
test('B1585 lines follow each other, long enough to read; the scene lasts as long as the lines or the shots',()=>{
  const lines=timeline([{who:'a',text:'Lühike.'},{who:'a',text:'x'.repeat(80)},{who:'a',text:'x'.repeat(400)}])
  near(lines[0].from,lead);assert.ok(lines[0].to-lines[0].from>2.39)
  assert.ok(lines[1].from>lines[0].to);near(lines[2].to-lines[2].from,7.5)
  near(lineDur('x'.repeat(80)),1.3+80*.065)
  const s=script({lines:lines.map(({who,text})=>({who,text}))})
  near(length(s),lines[2].to+tail)
  near(length(script({shots:[{cut:{pos:[0,0,0],look:[0,0,1]},dur:15}]})),15)
  assert.equal(lineAt(s,0),-1);assert.equal(lineAt(s,lead+.1),0);assert.equal(lineAt(s,lines[1].from+.1),1);assert.equal(lineAt(s,999),-1)
})
test('B1585 shots: a cut holds, a move eases from one pose to the next, an orbit keeps its radius; shots stretch to the scene',()=>{
  const s=script({shots:[
    {cut:{pos:[0,2,-3],look:[0,1,0]},dur:1},
    {move:{from:{pos:[0,2,-3],look:[0,1,0]},to:{pos:[4,2,-3],look:[0,1,2]}},ease:'linear',dur:1},
    {orbit:{center:[1,1,1],r:5,y:2,from:0,to:90},dur:2},
  ],lines:[{who:'a',text:'x'.repeat(120)}]})
  const T=length(s),k=T/4 // weights 1:1:2 over the scene
  let q=sample(s,.2*k,T);assert.equal(q.shot,0);assert.deepEqual(q.pos,[0,2,-3])
  q=sample(s,k*1.5,T);assert.equal(q.shot,1);near(q.pos[0],2);near(q.look[2],1)
  q=sample(s,k*2+1e-9,T);assert.equal(q.shot,2);near(q.pos[0],1);near(q.pos[2],6);near(q.pos[1],3);assert.deepEqual(q.look,[1,1,1])
  q=sample(s,T,T);assert.equal(q.shot,2);near(q.pos[0],6);near(q.pos[2],1);near(q.k,1)
  for(let t=k*2;t<=T;t+=.1){const o=sample(s,t,T);near(Math.hypot(o.pos[0]-1,o.pos[2]-1),5)}
  // Before the start and after the end it holds the first and last frame.
  assert.deepEqual(sample(s,-5,T).pos,[0,2,-3]);near(sample(s,T+9,T).pos[0],6)
})
test('B1585 a script is checked: shots, numbers, eases, speakers, texts, actors and its length',()=>{
  assert.deepEqual(validate(script(),chars),[])
  assert.deepEqual(validate(script({actors:[{who:'a',at:[0,2],face:'anchor'}]}),chars),[])
  const bad=[
    null,script({id:''}),script({anchor:''}),script({shots:[]}),script({shots:[{dur:1}]}),
    script({shots:[{cut:{pos:[0,0],look:[0,0,0]},dur:1}]}),script({shots:[{cut:{pos:[0,0,0],look:[0,0,0]},dur:0}]}),
    script({shots:[{cut:{pos:[0,0,0],look:[0,0,0]},move:{},dur:1}]}),
    script({shots:[{move:{from:{pos:[0,0,0],look:[0,0,0]}},dur:1}]}),
    script({shots:[{orbit:{center:[0,0,0],r:0,y:1,from:0,to:1},dur:1}]}),
    script({shots:[{orbit:{center:[0,0,0],r:2,y:1,from:0,to:NaN},dur:1}]}),
    script({shots:[{cut:{pos:[0,0,0],look:[0,0,0]},dur:1,ease:'wobble'}]}),
    script({lines:[]}),script({lines:[{who:'z',text:'Tere.'}]}),script({lines:[{who:'a',text:' '}]}),script({lines:[{who:'a',text:'x'.repeat(161)}]}),
    script({actors:[{who:'b',at:[0,1]}]}),script({actors:[{who:'a',at:[0]}]}),script({actors:[{who:'a',at:[0,1],face:'up'}]}),
    script({shots:[{cut:{pos:[0,0,0],look:[0,0,1]},dur:20},{cut:{pos:[0,0,0],look:[0,0,1]},dur:20},{cut:{pos:[0,0,0],look:[0,0,1]},dur:20.5}]}),
  ]
  for(const s of bad)assert.ok(validate(s,chars).length,JSON.stringify(s))
})
test('B1585 a scene starts only on foot in the city with nothing else holding the player, and breaks off in a vehicle or a fall',()=>{
  const free={room:'city'}
  assert.ok(canPlay(free))
  assert.ok(!canPlay(null)&&!canPlay({room:'flat'}))
  for(const k of blockers)assert.ok(!canPlay({...free,[k]:true}),k)
  for(const k of ['ride','game','down','passenger','flight','cab'])assert.ok(broken({...free,[k]:true}),k)
  // An open dialog or the loading screen keeps a scene from starting, but cannot happen while one plays.
  assert.ok(!broken({...free,modal:true,loading:true})&&!broken(free)&&broken({room:'bar'}))
})
test('B1585 Esc or Space held for a moment skips',()=>{
  assert.ok(skipKeys.has('Escape')&&skipKeys.has('Space')&&!skipKeys.has('KeyW'))
  assert.equal(skipProgress(null,5),0);assert.equal(skipProgress(5,5),0)
  near(skipProgress(5,5+skipHold/2),.5);near(skipProgress(5,5+skipHold),1);assert.equal(skipProgress(5,99),1)
})

// A house: x 2…10, z −5…5, 6 m high; the ground at 0.
const house=(x,y,z)=>y<0||x>2&&x<10&&z>-5&&z<5&&y<6
test('B1585 a camera wanted inside a house stops in front of it; one in the open or looking from inside stays',()=>{
  const look={x:0,y:1.5,z:0}
  let r=clearShot(look,{x:8,y:1.5,z:0},house)
  assert.ok(r.hit&&r.pos.x<2&&r.pos.x>1,JSON.stringify(r));assert.ok(r.frac<.3)
  r=clearShot(look,{x:-8,y:1.5,z:0},house);assert.ok(!r.hit);assert.deepEqual(r.pos,{x:-8,y:1.5,z:0})
  // Over the roof is clear.
  assert.ok(!clearShot(look,{x:5,y:9,z:0},house).hit||clearShot(look,{x:5,y:9,z:0},house).frac>.2)
  // From inside (a room upstairs) the authored close shot stays as it is.
  r=clearShot({x:5,y:2,z:0},{x:6,y:2,z:1},house);assert.ok(!r.hit);assert.deepEqual(r.pos,{x:6,y:2,z:1})
  // Under the ground is solid too.
  r=clearShot(look,{x:0,y:-4,z:-4},house);assert.ok(r.hit&&r.pos.y>=0)
})
test('B1585 guardShot tries the other side, then higher, and keeps the most of the way',()=>{
  const look={x:0,y:1.5,z:0}
  let r=guardShot(look,{x:8,y:3,z:0},house)
  assert.equal(r.tried,1);assert.ok(r.pos.x<-7&&!r.hit)
  // Houses on both sides: over the top.
  const both=(x,y,z)=>y<0||Math.abs(x)>1.5&&Math.abs(x)<10&&Math.abs(z)<5&&y<6
  r=guardShot(look,{x:8,y:3,z:0},both);assert.equal(r.tried,4);assert.ok(r.frac>=enough&&r.pos.y>7&&Math.abs(r.pos.x)<1.5)
  // Walled in all round: the best there is, never inside.
  const box=(x,y,z)=>Math.abs(x)>1||Math.abs(z)>1||y<0||y>3
  r=guardShot(look,{x:8,y:3,z:0},box);assert.ok(!box(r.pos.x,r.pos.y,r.pos.z))
  // Nothing in the way: as authored.
  assert.deepEqual(guardShot(look,{x:-3,y:2,z:1},house).pos,{x:-3,y:2,z:1})
})
test('B1585 a scene round the player turns to where it fits, its own heading first',()=>{
  assert.equal(turns[0],0);assert.equal(turns.length,8)
  assert.equal(pickHeading(1,()=>true),1)
  let n=0;assert.equal(pickHeading(1,a=>++n&&Math.abs(a-(1+Math.PI/2))<1e-9),1+Math.PI/2);assert.equal(n,4)
  assert.equal(pickHeading(1,()=>false),1)
})
