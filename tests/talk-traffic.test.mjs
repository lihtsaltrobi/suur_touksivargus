// B2094: people who stop to talk on a zebra or out on the road, and the cars that come (road-art.js, talk.js, signals.js,
// spacing.js). The real tick of the walkers and the cars on a street of its own, as city.js drive() runs it, 30 pictures a second.
import {clean} from '../public/shared-cars-rules.js'
import {row,read} from '../public/shared-talk-rules.js'
import test from 'node:test'
import assert from 'node:assert/strict'

const {T}=await import('../public/art.js')
const {joinStreets}=await import('../public/tile-prep-rules.js')
const {roads}=await import('../public/road-art.js')
const {finish}=await import('../public/build-steps.js')
const {swerve}=await import('../public/give-way-rules.js')
const {trafficObstacles,zebraHolds}=await import('../public/spacing.js')
const {lights}=await import('../public/signals.js')
const {turns}=await import('../public/traffic-turns.js')
const {talker,toKerb,letBy}=await import('../public/talk.js')
const {hulls}=await import('../public/thing-rules.js')
const {faults}=await import('../public/tile-guard.js')
const {share}=await import('../public/game.js')
// Just enough of a page for the figures, the cars' plates and the speech bubble.
const pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:9}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>{},set:(o,k,v)=>(o[k]=v,true)})
const element=()=>({dataset:{},style:{},hidden:false,classList:{toggle(){},add(){},remove(){}},append(){},replaceChildren(){},addEventListener(){},getContext:()=>pen,width:1,height:1})
globalThis.document??={createElement:element,createElementNS:element,body:element(),addEventListener(){}}
globalThis.window??={addEventListener(){}}
globalThis.innerWidth??=1280;globalThis.innerHeight??=720

const DT=1/30

// A 7 m street east-west through a tile in the middle of the town, where people walk in company, with four zebras.
const X0=900,Z0=300,ZEBRAS=[-90,-30,30,90]
function street(kind){
  const way={line:Array.from({length:31},(_,i)=>[X0+i*40-600,Z0]),width:7,name:'Proovi',surface:'asphalt',noise:72,highway:'residential'}
  const t={x:X0,z:Z0,...joinStreets([way],1,[],[X0,Z0]),crossings:ZEBRAS.map(x=>[X0+x,Z0,kind]),blocks:[],solids:[],lids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],keep:[],
    areas:[],ponds:[],rails:[],trams:[],stops:[],decks:[],places:[],signs:[],lots:[],details:[],standing:[],addresses:[],names:[],g:new T.Group(),dynamic:new T.Group(),initial:true}
  const walls={version:1,left:9,turn:()=>true,stale:()=>true,free:()=>true,along:()=>()=>false,plans:{add:steps=>({done:true,way:finish(steps)??null})},raised:{of:()=>1}}
  try{finish(roads(t,()=>0,new Set(),new Map(),walls,()=>false))}catch(e){if(!/street-side/.test(e.stack))throw e} // the lamps and trees by it are not wanted here
  assert.deepEqual(faults,[])
  return t
}
// The town as city.js drive() and talk.js run it. me: the player.
function world(time,kind=1){
  const t=street(kind),tiles=new Map([[0,t]]),me={x:X0,y:.08,z:Z0-40,a:0,speed:0,fall:0,room:'city'},about={walkers:[],cars:[]},obstacles=[],pool=[],fails=[]
  const town={tiles,height:()=>0,street:()=>'Proovi',seen:()=>true},traffic=turns((_,e)=>fails.push(e))
  const W={t,me,town,time,horns:0,obstacles,net:null,w:null}
  const net={now:()=>W.time*1000,epoch:0},w={p:me,stats:{health:100},net,wanted:0,others:[],prompt:(k,l,f)=>{W.talkTo=f}}
  W.net=net;W.w=w;W.share=()=>share({p:me,w,net,town});W.share()
  const camera=new T.PerspectiveCamera()
  W.talk=talker({w,town,camera,reactions:new Map(),ui:{}})
  W.step=(n=1)=>{
    for(;n>0;n--){
      W.time+=DT;obstacles.length=0
      trafficObstacles(obstacles,pool,W.alone?[]:[me],tiles.values())
      lights(tiles,W.time,obstacles,[],()=>720,false)
      traffic.next(33,about,true,W.time,0,me.x,me.z)
      traffic.run(t,W.time,me.x,me.z,obstacles,()=>W.horns++,[],[me],about)
      W.talk.update(DT);W.each?.()
    }
    if(fails.length)throw fails[0]
  }
  return W
}
// Metres between a car's body and a point r wide on the ground; 0 or less: they touch.
const reachTo=(car,x,z,r)=>{
  const q=car.actor.position,a=car.actor.rotation.y,[wide,long]=hulls[car.type]?.size||[1.95,4.5],dx=x-q.x,dz=z-q.z
  const f=Math.max(0,Math.abs(-dx*Math.sin(a)-dz*Math.cos(a))-long/2),s=Math.max(0,Math.abs(dx*Math.cos(a)-dz*Math.sin(a))-wide/2)
  return Math.hypot(f,s)-r
}
// Where the front of a pram is: a metre and a little ahead of who pushes it (daypart.js).
const pramOf=o=>{const q=o.actor.position,a=o.actor.rotation.y;return [q.x-Math.sin(a)*1.05,q.z-Math.cos(a)*1.05]}
const onRoad=q=>Math.abs(q.z-Z0)<3.5
// Stops walker `pickOf` finds as it goes over a zebra, `at` metres past the middle of the road, for `secs` of talk; then watches.
function stopped(find,{at=1.5,secs=60,start=1000,side=0,after=60,rule=null,kind=1,beside=false}={}){
  const W=world(start,kind);W.step(30)
  const o=W.t.walkers.find(find);assert.ok(o)
  // The first time its way takes it over a zebra in this lane.
  let when=0;for(let k=W.time+10;k<W.time+600&&!when;k+=.05){const q=o.route(k);if(Math.abs(q.z-Z0-at)<.1&&ZEBRAS.some(x=>Math.abs(q.x-X0-x)<1.2))when=k}
  assert.ok(when,'it goes over a zebra')
  while(W.time<when)W.step()
  const company=W.t.walkers.filter(m=>m===o||m.mate===o||o.mate===m)
  const out={W,o,company,least:Infinity,by:'',passed:0,east:0,west:0,came:new Set(),z:[]},x0=o.actor.position.x,was=new Map()
  W.me.x=o.actor.position.x+1.5;W.me.z=beside||rule?o.actor.position.z:Z0-12;W.alone=!beside // the player is left out (and in nobody's way: B2136), so it is the walker who stops the cars
  if(rule)rule(W,o);else W.talk.held.set(o.id,{since:W.time,back:0,lag:0,rate:.7,until:W.time+secs,last:W.time,angle:o.actor.rotation.y,...side!==null&&{side}})
  W.each=()=>{
    for(const c of W.t.cars){
      const q=c.actor.position
      if(q.y<-50)continue
      const moving=c.speed>.3
      for(const m of company)if(onRoad(m.actor.position)){
        let d=reachTo(c,m.actor.position.x,m.actor.position.z,.25);if(m.shown==='parent')d=Math.min(d,reachTo(c,...pramOf(m),.25))
        if(moving&&d<out.least){out.least=d;out.by=(c.mupo?'MUPO ':'')+c.type+' '+(W.time-when).toFixed(1)+' s '+m.id}
      }
      // One in the middle of the zebra as the talk begins goes on (B2136).
      const w=was.get(c),s=Math.sign(q.x-x0);if(w&&w!==s&&Math.abs(q.x-x0)<10&&W.time>when+1){out.passed++;if(W.time>when+secs+5)out.later=(out.later||0)+1};was.set(c,s)
      if(Math.abs(q.x-x0)<14&&c.speed<.2)out.came.add(s)
    }
    out.z.push(+o.actor.position.z.toFixed(2))
  }
  W.step(30*secs);out.during=out.passed
  if(after)W.me.z=Z0-12 // and the player steps off the road
  W.step(30*after)
  return out
}
const ALONE='900,300,5',LEADER='900,300,11',MATE='900,300,26' // one alone, one with a mate, the mate of another
const who=(id,pram)=>o=>{if(o.id===id&&pram)o.shown='parent';return o.id===id}
for(const [name,id,pram] of [['alone',ALONE,false],['with a pram',ALONE,true],['with a mate and a pram',LEADER,true],['the mate is asked',MATE,false]])
  test('B2094: 60 s of talk on a zebra, '+name+': the cars from both sides wait, touch nobody and drive on after',()=>{
    for(const at of [-1.5,1.5])for(const beside of [false,true]){
      const r=stopped(who(id,pram),{at,beside,after:95}),say=[name,at,beside,r.least,r.by].join(' ')
      assert.equal(r.company.length,id===ALONE?1:2)
      assert.ok(Math.abs(r.z[1700]-r.z[30])<.01,'it stands: '+say)
      assert.ok(r.least>.3,'a moving car came this near: '+say)
      assert.equal(r.during,0,'cars over the zebra meanwhile: '+say)
      assert.deepEqual([...r.came].sort(),[-1,1],'they came and waited on both sides: '+say)
      assert.ok(r.W.horns>0);assert.ok(r.later>=8,'and drove on after: '+r.later+' '+say)
      assert.ok(r.company.every(m=>m.still===null&&!m.talking),'and nobody is held any more')
    }
  })
// B2136: two pages of the same street, three pictures of one and three of the other (they share the turns' picture count here). The word
// goes through what the server lets through; the second player stood in the walker's way before, so it has it later on its way.
test('B2136: who talks with one player stands in the same place for the other, and the zebra is free again for both',()=>{
  const A=world(1000),B=world(1000),id='900,300,5',of=W=>W.t.walkers.find(w=>w.id===id),sent=[]
  const both=n=>{for(;n>0;n-=3)for(const W of [A,B]){W.share();W.step(3)}}
  A.me.id=1;B.me.id=2;A.net.online=B.net.online=true;B.me.x+=30
  A.w.others=[B.me];B.w.others=[A.me]
  A.net.send=m=>{const told=clean(JSON.parse(JSON.stringify(m.cars)),A.me.x,A.me.z,A.time*1000);assert.ok(told);sent.push(told);if(!A.mute)B.net.onTalk(A.me,told)}
  B.net.send=()=>assert.fail('the second page talks with nobody')
  both(30)
  const w=of(A);let when=0
  for(let k=A.time+10;k<A.time+600&&!when;k+=.05){const q=w.route(k);if(Math.abs(q.z-Z0+1.5)<.1&&ZEBRAS.some(x=>Math.abs(q.x-X0-x)<1.2))when=k}
  while(A.time<when-25)both(3)
  for(let k=0;k<60&&of(B).lag()-w.lag()<1.2;k++){const q=of(B).actor.position,a=of(B).actor.rotation.y;B.me.x=q.x-Math.sin(a);B.me.z=q.z-Math.cos(a);both(3)}
  Object.assign(B.me,{x:of(B).actor.position.x+20,z:Z0-12})
  while(A.time<when)both(3)
  const late=of(B).lag()-w.lag();assert.ok(late>.6,'later there: '+late)
  const apart=()=>Math.hypot(of(A).actor.position.x-of(B).actor.position.x,of(A).actor.position.z-of(B).actor.position.z)
  A.talk.held.set(id,{tell:true,since:A.time,back:0,lag:0,rate:.7,until:Infinity,last:A.time,angle:0})
  let least=Infinity,step=0,last={...of(B).actor.position}
  B.each=()=>{const q=of(B).actor.position;step=Math.max(step,Math.hypot(q.x-last.x,q.z-last.z));last={x:q.x,z:q.z}}
  both(30*8);assert.ok(apart()<.1,'apart '+apart());assert.ok(B.talk.held.get(id).by===1)
  assert.ok(!onRoad(of(B).actor.position),'off the road on both');assert.ok(step<.25,'it walks there: '+step)
  both(30*20);assert.ok(apart()<.1);assert.ok(sent.length<=16,'a word every 2 s: '+sent.length)
  for(const W of [A,B])assert.ok(W.t.cars.some(c=>c.speed>3),'the traffic goes on')
  const h=A.talk.held.get(id);h.until=A.time+1;both(30);both(30*60)
  assert.ok(!A.talk.held.has(id)&&!B.talk.held.has(id),'it goes on, for both')
  // The other page falls silent: the walker is let go after a while.
  A.talk.held.set(id,{tell:true,since:A.time,back:0,lag:0,rate:.7,until:Infinity,last:A.time,angle:0})
  both(60);assert.ok(B.talk.held.has(id));A.mute=true;both(30*50);assert.ok(!B.talk.held.has(id))
})
test('B2136: the server passes on only a whole word about a walker near the sender',()=>{
  const now=1e12,h=[3,1,5,1200,-350,350,20,7,-1],ok={t:now,g:[],h}
  assert.deepEqual(clean({...ok,x:1},900,300,now),ok)
  for(const bad of [[],h.slice(1),[...h,1],[3,1,5,-1,0,0,0,7,-1],[3,1,.5,0,0,0,0,7,-1],'x',null])assert.equal(clean({t:now,g:[],h:bad},900,300,now),null)
  assert.equal(clean(ok,9000,300,now),null);assert.equal(clean({t:now,g:[]},900,300,now),null)
  assert.deepEqual(read(row('900,300,5',{since:998.8,back:-3.5,side:3.5,rate:.7,until:Infinity},.2,1000),1000),{id:'900,300,5',since:998.8,back:-3.5,side:3.5,late:.2,rate:.7,until:Infinity})
})
test('B2094: talk out on the road where no zebra is: the cars wait or go round, and touch nobody',()=>{
  for(const id of [ALONE,LEADER,MATE])for(const at of [-1.5,0,1.5]){
    const r=stopped(who(id),{at,kind:0}) // the nearest: who steps off the kerb right behind a car that goes by
    assert.equal(r.W.t.yields.length,0);assert.ok(r.least>0,[id,at,r.least,r.by].join(' '));assert.ok(r.later>=5)
  }
})
test('B2094: whoever is stopped on the road goes to the pavement first, all of a company, and the traffic flows meanwhile',()=>{
  for(const id of [ALONE,LEADER,MATE])for(const at of [-1.5,0,1.5]){
    const r=stopped(who(id),{at,side:null})
    const off=r.z.findIndex(z=>Math.abs(z-Z0)>3.5)/30,say=[id,at,off,r.least,r.by].join(' ')
    assert.ok(off>0&&off<5,'s to the pavement: '+say);assert.ok(Math.abs(r.z[1700]-r.z[200])<.01)
    assert.ok(r.least>.3,say);assert.ok(r.during>=4,'cars pass while they talk: '+r.during)
  }
})
test('B2094: a talk begun with E on a zebra goes on at the pavement, and the walker is in step again after',()=>{
  const r=stopped(who(LEADER),{at:0,secs:8,after:0,rule(W,o){
    W.me.x=o.actor.position.x+1.6;W.me.z=o.actor.position.z
    assert.ok(W.talk.prompt());W.talkTo();assert.ok(W.talk.chat)
  }})
  const {W,o,company}=r
  assert.ok(company.every(m=>!onRoad(m.actor.position)));assert.ok(W.talk.chat,'still talking: '+W.talk.ended)
  W.me.z=Z0-60;W.step(2);assert.equal(W.talk.chat,null,'the player walked off')
  W.step(30*40);assert.equal(o.still,null);assert.equal(W.talk.held.size,0)
  const q=o.route(W.time);assert.ok(Math.hypot(q.x-o.actor.position.x,q.z-o.actor.position.z)<1)
})
test('B2094: a car another page leads does not follow its word through somebody who talks here',()=>{
  let led=null
  const r=stopped(who(ALONE),{at:1.5,secs:30,after:20,rule(W,o){
    W.talk.held.set(o.id,{since:W.time,back:0,lag:0,rate:.7,until:W.time+30,last:W.time,angle:0,side:0})
    led=W.t.cars.filter(c=>c.actor.position.y>-50&&Math.abs(c.actor.position.z-Z0-1.52)<.2&&c.actor.position.x<o.actor.position.x-12).sort((a,b)=>b.actor.position.x-a.actor.position.x)[0]
    led.led={by:2,rows:[],row:{...led.way.now(W.time),v:7,l:0,f:0},on:true,since:W.time}
  }})
  assert.ok(r.least>.3,r.least+' '+r.by);assert.equal(r.during,0);assert.ok(led.led)
})
test('B2094: a zebra holds for one who stands on it, not for one who talks on the pavement at its end',()=>{
  const w={x:0,z:0,dx:1,dz:0,hw:3.5,half:1.5},y={c:{},w,points:[{x:4,y:0,z:1.5,stop:3.2,zebra:true}],lit:null},q={x:0,y:0,z:0}
  const o={id:'o',actor:{position:q,rotation:{y:0}},still:5,pace:0,onRoad:(x,z)=>Math.abs(z)<3.5,route:()=>({x:0,z:30,heading:0})}
  const held=(z,still,pace=0,at=30)=>{q.z=z;o.still=still;o.pace=pace;o.route=()=>({x:0,z:at,heading:0});lights(new Map([[0,{x:0,z:0,cars:[],walkers:[o],yields:[y]}]]),1000,[],[],()=>720,false);return y.holding}
  assert.ok(held(1.5,5),'it stands there though the clock has it far on');assert.ok(!held(3.6,5));assert.ok(held(3.4,5))
  assert.ok(held(3.6,5,1.7,2),'about to step on it, catching up');assert.ok(!held(20,null))
})
test('B2094: the way to the pavement, a pram among the obstacles, and no way round at a zebra that holds',()=>{
  const o={speed:1.4,onRoad:(x,z)=>Math.abs(z)<3.5,route:t=>({x:0,z:t*1.4,heading:0})}
  assert.ok(toKerb(o,1)>0&&o.route(1+toKerb(o,1)).z>3.9);assert.ok(toKerb(o,-1)<0);assert.equal(toKerb(o,3),0)
  assert.equal(toKerb({...o,onRoad:()=>true},0),0);assert.equal(toKerb({route:o.route},0),0)
  assert.ok(toKerb({...o,folks:[1,2]},1)>toKerb(o,1),'room for who walks behind')
  const all=[],actor={position:{x:0,y:0,z:0},rotation:{y:0}}
  trafficObstacles(all,[],[],[{walkers:[{actor,shown:'parent'}],cars:[]}])
  assert.equal(all.length,2);assert.ok(all[1].pram&&all[1].z<-1)
  assert.equal(swerve(0,0,0,0,-1,all,actor.position),null,'nobody steps aside for their own pram')
  assert.ok(zebraHolds([{x:0,z:0},{stop:3.2,zebra:true}]));assert.ok(!zebraHolds([{stop:2.6}]))
})
test('B2112: who has done talking lets a car by before they step out, and does not wait for one that stands, has gone by or drives elsewhere',()=>{
  const o={speed:1.4,onRoad:(x,z)=>Math.abs(z)<3.5,route:t=>({x:0,z:-4+t*1.4,heading:0})},east=-Math.PI/2,c={x:-12,z:-1.5,a:east,v:8}
  assert.ok(letBy(o,0,[c]));assert.ok(!letBy(o,0,[{...c,v:0}]));assert.ok(!letBy(o,0,[{...c,x:9}]));assert.ok(!letBy(o,0,[{...c,z:-20}]))
  assert.ok(!letBy(o,-3,[c]),'not at the road yet');assert.ok(!letBy(o,2,[c]),'on it already');assert.ok(!letBy({...o,onRoad:null},0,[c]))
})
