// B1944: the points flight from Patkuli (public/glider-course-rules.js) and its judge (server/glider-course.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as R from '../public/glider-course-rules.js'
import {open,fly,flare,wing} from '../public/glider-rules.js'
import {games,fair} from '../public/scores-rules.js'
import {caps} from '../public/earn-rules.js'
import {flightKeeper} from '../server/glider-course.mjs'
import {scoresField} from '../server/msg/scores.mjs'
import {leapGuard} from '../server/leap.mjs'

// A steady pilot: turns to the next ring, W when too high, S just over the ground. ways {gate:1} takes the second ring,
// skip goes 15 m past a gate. Returns the positions of every 60 ms and where it ended.
export function pilot({ways={},skip=[],flareAt=.8,wind={x:0,z:0}}={}){
  const S=R.start,s={...open(S.a,S.vy,S.speed),fill:1},run=R.fresh(),dt=1/60,path=[{x:S.x,y:S.y,z:S.z,t:0}]
  let {x,y,z}=S,t=0,keys={}
  while(t<70){
    if(Math.round(t*60)%3===0){
      const last=run.next>=R.gates.length,g=last?R.mark:R.gates[run.next][ways[run.next]||0],n=R.gates[run.next+1]?.[ways[run.next+1]||0]||R.mark
      let tx=g.x,tz=g.z
      if(!last&&Math.hypot(tx-x,tz-z)<6){tx+=(n.x-tx)*.45;tz+=(n.z-tz)*.45}
      if(skip.includes(run.next)){tx+=g.nx*8-g.nz*15;tz+=g.nz*8+g.nx*15}
      // Too high over the last stretch: curves, as a real pilot loses height.
      if(last&&Math.hypot(tx-x,tz-z)>6&&(y-R.mark.y)/Math.hypot(tx-x,tz-z)>.16)tx+=Math.sign(Math.sin(t*1.6))*14
      const d=Math.hypot(tx-x,tz-z),want=Math.atan2(x-tx,z-tz),turn=Math.atan2(Math.sin(want-s.a),Math.cos(want-s.a))-s.bank*.3
      const near=last&&y-R.mark.y<flareAt,need=(y-(last?R.mark.y:g.y-1))/Math.max(1,d)
      keys={steer:turn>.1?1:turn<-.1?-1:0,trim:near?-1:need>(last?.13:.15)?1:0}
    }
    const w=R.lee(wind),a=R.airAt(x,y,z),m=fly(s,keys,{x:w.x+a.x,y:a.y,z:w.z+a.z},dt),b={x:x+m.dx,y:y+m.dy,z:z+m.dz}
    R.advance(run,{x,y,z},b);({x,y,z}=b);t+=dt
    if(y<=R.mark.y){path.push({x,y:R.mark.y,z,t:t*1000});break}
    if(Math.round(t*60)%4===0)path.push({x,y,z,t:t*1000})
  }
  return {run,path}
}

test('the easy line can be flown by trim, bar and a flare, in any wind a points flight has',()=>{
  for(const wind of [{x:0,z:0},{x:.94,z:.34},{x:0,z:1},{x:0,z:-1},{x:3,z:1}]){
    const {run,path}=pilot({wind}),end=path.at(-1)
    assert.deepEqual(run.got,[50,50,50,50,50,50],JSON.stringify(wind))
    assert.ok(R.offMark(end)<=R.mark.r,'on the mark, '+R.offMark(end))
  }
})
test('either ring off the line can be had, with the mark after it',()=>{
  const best=way=>Math.max(...[{x:0,z:0},{x:.94,z:.34},{x:0,z:-1}].map(wind=>{const {run,path}=pilot({ways:{[way]:1},wind});return R.offMark(path.at(-1))<R.mark.r&&run.got[way]===R.worth.hard?run.got.filter(Boolean).length:0}))
  assert.ok(best(1)>=5);assert.ok(best(3)>=5)
})
test('the rings stand in the air over Toompark, clear of the ground, and lead down',()=>{
  const all=R.gates.flat()
  assert.equal(R.gates.length,6);assert.equal(all.filter(q=>q.hard).length,2)
  for(const q of all){assert.ok(q.y-q.r>=3.5,'low rim '+(q.y-q.r));assert.ok(Math.abs(Math.hypot(q.nx,q.nz)-1)<1e-9)}
  for(const q of all.filter(q=>q.hard))assert.ok(q.points>R.worth.easy&&q.r<R.gates[0][0].r)
  // The hill under the first rings (server/patkuli.json, its heights stand 13 m over the game's).
  const {patch}=JSON.parse(readFileSync(new URL('../server/patkuli.json',import.meta.url)))
  assert.ok(R.start.x>patch.x&&R.start.z>patch.z)
})
test('a ring counts only through its hoop and the right way round',()=>{
  const q=R.gates[0][0],at=(k,side=0,up=0)=>({x:q.x+q.nx*k-q.nz*side,y:q.y-1+up,z:q.z+q.nz*k+q.nx*side})
  assert.equal(R.through(q,at(-1),at(1)),true)
  assert.equal(R.through(q,at(1),at(-1)),false)
  assert.equal(R.through(q,at(-1,q.r+1),at(1,q.r+1)),false)
  assert.equal(R.through(q,at(-1,0,q.r+1),at(1,0,q.r+1)),false)
  // One long step over the ring still finds it.
  assert.equal(R.through(q,at(-6),at(6)),true)
})
test('a missed ring is told once, costs its points and the bonus, and the flight goes on',()=>{
  const {run,path}=pilot({skip:[2]})
  assert.equal(run.got[2],0);assert.ok(run.got[5]>0)
  const r=R.result(run,{at:path.at(-1),down:.4,speed:8})
  assert.equal(r.clean,0);assert.ok(r.score>0)
  const f=R.fresh(),q=R.gates[0][0],far=k=>({x:q.x+q.nx*k+20,y:0,z:q.z+q.nz*k})
  assert.deepEqual(R.advance(f,far(0),far(4)),[])
})
test('nearer is more, softer is more, off the mark and the water cost',()=>{
  const run={next:6,got:[50,50,50,50,50,50]},at=d=>({x:R.mark.x+d,y:R.mark.y,z:R.mark.z}),of=(d,down=.5,o={})=>R.result(run,{at:at(d),down,speed:8,...o})
  assert.equal(of(0).score,650);assert.ok(of(2).score>of(6).score&&of(6).score>of(11.9).score)
  assert.ok(of(0,.5).soft>of(0,1.2).soft&&of(0,1.2).soft>of(0,1.9).soft);assert.equal(of(0,2.5).soft,0);assert.equal(of(0,2.5).feel,'kõva')
  assert.equal(of(0,.5,{speed:12.4}).soft,0)
  assert.equal(of(13).kind,'out');assert.equal(of(13).score,300);assert.equal(of(13).soft,0)
  assert.equal(of(0,.5,{water:true}).score,250)
  assert.equal(R.result(R.fresh(),{at:at(40)}).score,0)
  // In the air over the mark is not on it.
  assert.equal(R.result(run,{at:{...at(0),y:R.mark.y+6}}).kind,'out')
  const top=R.result({next:6,got:[50,120,50,120,50,50]},{at:at(0),down:.4,speed:8}).score
  assert.equal(top,R.most)
  assert.equal(games[R.GAME].max,R.most);assert.equal(games[R.GAME].server,true);assert.ok(fair(R.GAME,top)&&!fair(R.GAME,top+1))
})
test('the flare: brakes in the last metre land softly, too early they drop through',()=>{
  const down=h=>{const s={...open(0,-1.2,10),fill:1};let y=8;const last=[];for(let i=0;i<2000&&y>0;i++){const m=fly(s,{trim:y<h?-1:0},undefined,1/60);y+=m.dy;last.push(-s.vy)}return last.at(-1)}
  assert.ok(down(.6)<.6,'flared '+down(.6));assert.ok(down(0)>1.1,'plain '+down(0));assert.ok(down(1.8)>down(0),'too early '+down(1.8))
  // Pumping the brakes does not keep it up: it needs free flight between.
  const s={...open(0,-1.2,10),fill:1};let y=0;for(let i=0;i<20*60;i++)y+=fly(s,{trim:i%60<30?-1:0},undefined,1/60).dy
  assert.ok(-y/20>wing.slowSink*.85,'pumped '+-y/20);assert.ok(flare.sink<wing.slowSink)
})
test('the air: a column that lifts, a gust that blows across, nothing elsewhere, and a day of storm is calmed',()=>{
  const c=R.airAt(R.column.x,15,R.column.z),g=R.airAt((R.gust.x0+R.gust.x1)/2,15,(R.gust.z0+R.gust.z1)/2)
  assert.ok(c.y>wing.sink&&!c.x&&!c.z);assert.ok(Math.abs(g.z)>2&&!g.y)
  assert.deepEqual(R.airAt(R.mark.x,5,R.mark.z),{x:0,y:0,z:0});assert.equal(R.airAt(R.column.x,R.column.top+1,R.column.z).y,0)
  assert.ok(Math.abs(Math.hypot(...Object.values(R.lee({x:3,z:-2})))-R.calm)<1e-9);assert.deepEqual(R.lee({x:.2,z:.1}),{x:.2,z:.1})
})

// ---- The judge.
function desk(){
  const said=[],board=[],paid=[]
  const k=flightKeeper({tell:(p,o)=>said.push(o),put:(p,v)=>{board.push(v);return {mine:{value:Math.max(...board),rank:1},record:true,top:[]}},pay:(p,n)=>{paid.push(n);return n}})
  const p={uid:'a',name:'A',room:'city',x:R.box.x,y:31,z:R.box.z}
  const play=(path,t0,edit=q=>q)=>{let now=t0;path.forEach((q,i)=>{const e=edit({...q},i,path);now=t0+e.t;Object.assign(p,{x:e.x,y:e.y,z:e.z,t:now,glide:i===path.length-1?undefined:0,swimming:!!e.water});k.pos(p,now)});return now}
  return {k,p,said,board,paid,play,done:()=>said.findLast(o=>o.done)?.done,out:()=>said.findLast(o=>o.out)?.out}
}
test('the server scores a flight from its positions alone, pays a little and lets the next one start where it ended',()=>{
  const d=desk(),{path,run}=pilot()
  d.k.go(d.p,1000);assert.deepEqual(d.said.at(-1),{go:true})
  const end=d.play(path,1200),r=d.done()
  assert.equal(r.kind,'mark');assert.equal(r.ringPoints,run.got.reduce((a,b)=>a+b));assert.ok(r.soft>30)
  assert.deepEqual(d.board,[r.score]);assert.deepEqual(d.paid,[Math.floor(r.score/100)])
  assert.ok(R.payFor(R.most)<=caps.glider.each)
  assert.equal(d.k.may(d.p,end+2000),true)
  assert.equal(d.k.may(d.p,end+R.again.ms+2000),false)
  assert.equal(d.k.may({...d.p,x:0,z:0},end+2000),false)
})
test('no flight starts away from the box, in a car or in a room',()=>{
  const d=desk();d.p.x=0;d.k.go(d.p,1);assert.ok(d.said.at(-1).error)
  d.p.x=R.box.x;d.p.ride='Car';d.k.go(d.p,2);assert.ok(d.said.at(-1).error)
  d.p.ride='';d.p.room='race';d.k.go(d.p,3);assert.ok(d.said.at(-1).error)
  assert.equal(d.k.flights.size,0)
})
test('a forged flight does not get on the board',()=>{
  const {path}=pilot(),cases={
    'twice as fast':q=>({...q,t:q.t/2.2}),
    'a hop over the way':(q,i)=>i>30&&i<path.length-1?{...q,x:q.x-60}:q,
    'climbing':(q,i)=>({...q,y:q.y+Math.min(20,i*.2)}),
    'straight to the mark':(q,i)=>i>2?{...q,x:R.mark.x,y:R.mark.y,z:R.mark.z}:q
  }
  for(const [k,edit] of Object.entries(cases)){
    const d=desk();d.k.go(d.p,1000);d.play(path,1200,edit)
    assert.equal(d.board.length,0,k);assert.ok(d.out(),k)
  }
  // The board takes no score from a page.
  const got=[];scoresField.scores({scores:{put:{game:R.GAME,value:700}}},{s:{},p:{uid:'a'},now:1,c:{},w:{scores:{put(){assert.fail('put')}},send:(s,o)=>got.push(o)}})
  assert.ok(got[0].scores.error)
})
test('late packets in one burst, the pond and a car are judged fairly',()=>{
  const {path}=pilot()
  let d=desk();d.k.go(d.p,1000)
  // Two seconds of positions come at once.
  let now=0;path.forEach((q,i)=>{now=1200+(q.t>8000&&q.t<10000?10000:q.t);Object.assign(d.p,{x:q.x,y:q.y,z:q.z,t:1200+q.t,glide:i===path.length-1?undefined:0});d.k.pos(d.p,now)})
  assert.equal(d.done().kind,'mark')
  d=desk();d.k.go(d.p,1000);const wet=path.slice(0,150);d.play([...wet,{...wet.at(-1),y:-1,water:true,t:wet.at(-1).t+4000}],1200)
  assert.equal(d.done().kind,'water');assert.equal(d.done().cost,R.worth.water)
  d=desk();d.k.go(d.p,1000);d.play(path.slice(0,40).concat({...path[40]}),1200);d.k.go(d.p,1e4)
  d.p.ride='Car';d.k.pos(d.p,11000);assert.equal(d.done().kind,'out')
})
test('the leap guard lets the jump back up pass once, and only for a flight',()=>{
  const g={t:0,seen:true,bank:2},at={room:'city',x:R.mark.x,z:R.mark.z},up={room:'city',x:R.start.x,z:R.start.z},guard=leapGuard()
  assert.equal(guard.step({...g},at,up,100),'held')
  g.lift={x:R.start.x,z:R.start.z,until:5000}
  assert.equal(guard.step(g,at,up,100),'jump');assert.equal(guard.counts.lift,1);assert.equal(g.lift,null)
})
