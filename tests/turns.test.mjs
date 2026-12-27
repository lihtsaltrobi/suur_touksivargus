// B1982: the hooks with a turn (game.js onFrame) run in every second picture while the computer cannot hold sixty of them, with
// all the time that has gone by, and what moves in the town goes on evenly between two of its decisions (traffic-turns.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {onFrame,runFrame,runSome,testObject,turning} from '../public/game.js'
import {judge,sides,EVERY} from '../public/turn-rules.js'
import {turns,note,carry,NEAR,ALL,LOOKING,REST,DEEPLY,AFAR,DEEP} from '../public/traffic-turns.js'
import {trafficObstacles,clearance,ahead} from '../public/spacing.js'
import {follow} from '../public/jams-rules.js'

const ran=[],told={a:0,b:0,c:0,d:0},hook=k=>dt=>{ran.push(k);told[k]+=dt},half=[]
onFrame(1,hook('a'),{turn:true});onFrame(2,hook('b'));onFrame(3,hook('c'),{turn:true});onFrame(4,hook('d'),{turn:true,between:dt=>{ran.push('-');half.push(dt)}})
const {turns:T}=testObject(),go=(n,dt)=>{for(let i=0;i<n;i++){ran.length=0;runFrame(dt)}}

test('off, everything runs in every picture in its order, with the very dt',()=>{
  T.force(false);go(1,.1);assert.equal(ran.join(''),'abcd');assert.deepEqual(told,{a:.1,b:.1,c:.1,d:.1});assert.deepEqual(half,[]);assert.equal(turning(),false)
})
test('on, one with a turn runs in every second picture with the time of both, in its place among the rest',()=>{
  T.force(true)
  const seen=new Map(),order='abcd';let last={}
  for(let n=0;n<EVERY*2+7;n++){
    ran.length=0;runFrame(n%3?.25:.5) // exact in binary
    assert.ok(ran.includes('b'))
    const at=ran.filter(k=>k!=='-').map(k=>order.indexOf(k));assert.deepEqual(at,[...at].sort())
    assert.notEqual(ran.includes('d'),ran.includes('-'))
    for(const k of 'acd')if(ran.includes(k)){const gap=n-(last[k]??n-1);assert.ok(gap<=2,'at most one picture left out');last[k]=n;seen.set(k+gap,(seen.get(k+gap)||0)+1)}
  }
  for(const k of 'acd')assert.ok(seen.get(k+2)>EVERY*.9,k)
  T.force(false);go(1,.25)
  for(const k of 'acd')assert.equal(told[k],told.b,'no time lost and none twice')
  T.force(true);go(1,.25);while(!runSome(.25,()=>false));T.force(false);go(1,.25) // a picture cut into pieces has them all
  for(const k of 'acd')assert.equal(told[k],told.b)
})
test('a hook may say that it has no turns now',()=>{
  let may=true,sum=0,n=0;onFrame(5,dt=>{sum+=dt;n++},{turn:()=>may})
  T.force(true);go(8,.25);assert.ok(n<=5);may=false;const was=n;go(8,.25);assert.equal(n,was+8);T.force(false);go(1,.25);assert.equal(sum,17*.25)
})
test('the two pictures get as much to do',()=>{
  const takes=[3.4,.4,.4,.3,.3,.3,.2,.2,.1,.1,.1,.05,1.2],s=sides(takes),sum=k=>takes.reduce((a,t,i)=>a+(s[i]===k?t:0),0)
  assert.ok(Math.abs(sum(0)-sum(1))<=.35,sum(0)+' and '+sum(1));assert.deepEqual(sides([]),[])
})
test('turns begin where the processor is too slow for sixty, stay, and end only well below',()=>{
  const run=(j,n,ms,work,saves)=>{let flips=0,was=j.on;for(let i=0;i<n;i++){const on=j.step(typeof ms==='function'?ms(i):ms,work,saves);if(on!==was)flips++;was=on}return flips}
  let j=judge();run(j,3000,16.7,14,0);assert.equal(j.on,false,'holds sixty')
  run(j,3000,33,6,0);assert.equal(j.on,false,'the card is the slow one')
  run(j,3000,70,60,0);assert.equal(j.on,false,'two such pictures would be too long')
  j=judge();run(j,400,i=>i%60?16.7:120,12,0);assert.equal(j.on,false,'a hitch now and then')
  assert.equal(run(j,600,24,22,0),1);assert.equal(j.on,true)
  assert.equal(run(j,6000,16.7,13,3),0,'sixty now, thanks to the turns');assert.equal(j.on,true)
  assert.equal(run(j,3000,i=>i%200<100?16.7:21,14,3),0)
  assert.equal(run(j,6000,16.7,4,2),1);assert.equal(j.on,false)
})
const body=(x,z,a=0)=>({position:{x,y:0,z},rotation:{y:a},userData:{}})
test('a car driven in every second picture goes as evenly as one driven in each; a standing one stays, one put elsewhere does not fly',()=>{
  const way=t=>{const b=Math.max(0,Math.min(t-2,8/6));return Math.min(t,2)*8+b*8-3*b*b}
  const actor=body(0,0,3.1) // 8 m/s, and from 2 s on it brakes at 6 m/s2 until it stands
  const o={actor,is:{},walks:false,seat:0},car=Object.assign(t=>{actor.position.x=way(t);const a=3.1+way(t)*.05;actor.rotation.y=a-(a>Math.PI?Math.PI*2:0)},{seated:o})
  const tile={traffic:[car]},run=turns(e=>assert.fail(e)),about={walkers:[],cars:[]}
  let last=null
  for(let n=0;n<240;n++){
    const t=n/60
    run.next(33,about,true,t);run.run(tile,t,900,900,[],null,[],[],about)
    assert.equal(about.cars.length,1)
    if(n>4){
      assert.ok(Math.abs(actor.position.x-way(t))<.006,n+': '+(actor.position.x-way(t)))
      assert.ok(actor.position.x-last>-.004,'never seen going back')
      const off=actor.rotation.y-(3.1+way(t)*.05);assert.ok(Math.abs(off-Math.round(off/Math.PI/2)*Math.PI*2)<4e-4)
    }
    last=actor.position.x
  }
  note(o,10);actor.position.x+=500;note(o,10.03);const x=actor.position.x;carry(o,.017);assert.equal(actor.position.x,x)
  note(o,10.06,false);carry(o,.017);assert.equal(actor.position.x,x)
})
test('people near the player step in every picture, the others in every second, turn about, those who rest as before',()=>{
  let now=0
  const asked=[0,0,0,0],put=[body(NEAR-1,0),body(NEAR+9,0),body(5e5,0),body(80,0)];put[2].position.y=-60
  const list=put.map((actor,i)=>Object.assign(()=>{asked[i]++;if(i===2)return true;actor.position.z=now*1.2;if(i===3){actor.userData.unseen=true;return 2}},{seated:{actor,is:{hid:i===2},walks:true,seat:0}}))
  const tile={traffic:list},run=turns(e=>assert.fail(e)),about={walkers:[],cars:[]}
  for(let n=0;n<80;n++){
    const t=now=n/60
    run.next(33,about,true,t);run.run(tile,t,0,0,[],null,[],[],about)
    assert.equal(about.walkers.length,3)
  }
  assert.equal(asked[0],80);assert.ok(asked[1]>=40&&asked[1]<=41);assert.ok(asked[2]<=21&&asked[3]<=40,asked+'')
  assert.ok(Math.abs(put[1].position.z-now*1.2)<1e-9)
  // Somebody new on the tile: all of them are asked.
  tile.traffic.push(Object.assign(()=>{asked[1]+=100},{seated:{actor:body(200,0),is:{},walks:true,seat:0}}));run.next(33,about,true,80/60);run.run(tile,80/60,0,0,[],null,[],[],about);assert.ok(asked[1]>100)
})

test('half of the cars decide in each picture, every car in every second, and none drives into another',()=>{
  // A queue of ten that comes at 13 m/s up to a wall of a car standing across the street, and one crossing it: the very
  // pieces road-art.js drives by (spacing.js clearance, jams-rules.js follow), 40 pictures a second, unevenly.
  const drive=halves=>{
    const cars=[],asks=[];let time=0,per=0,most=0,least=1e9,gapLeast=1e9,crossing=1e9
    const add=(x,z,a,speed)=>{const actor=body(x,z,a),k=cars.length,c={actor,type:'Car',speed,seen:null};cars.push(c);asks.push(0)
      const own={wait:0};let last=null,gone=0 // as in road-art.js: how far it has gone says where it is
      c.step=Object.assign((t,_x,_z,obstacles)=>{
        asks[k]++;per++
        const dt=last===null?0:t-last;last=t
        if(!c.speed&&k===0)return
        const list=obstacles.filter(q=>Math.hypot(q.x-actor.position.x,q.z-actor.position.z)>.1),gap=clearance(actor.position,a,false,list),by=ahead.p
        c.speed=follow(own,c.speed,dt,gap,by&&by.flow&&by.v||0,13);const d=Math.min(c.speed*dt,gap)
        gone+=d;actor.position.x=x-Math.sin(a)*gone;actor.position.z=z-Math.cos(a)*gone
      },{seated:{actor,is:c,walks:false,seat:k}});return c}
    add(0,-150,0,0);for(let i=0;i<10;i++)add(0,i*24,0,13);add(-60,-70,-Math.PI/2,9)
    const tile={traffic:cars.map(c=>c.step),cars,walkers:[]},run=turns((t,e)=>assert.fail(e)),out=[],pool=[],about={walkers:[],cars:[]}
    for(let n=0;n<1600;n++){
      time+=n%5?.022:.041;per=0
      trafficObstacles(out,pool,[],[tile]);run.next(25,about,halves,time);run.run(tile,time,900,900,out,null,[],[],about)
      if(n>4){most=Math.max(most,per);least=Math.min(least,per)}
      for(let i=1;i<=10;i++)for(let j=0;j<i;j++)gapLeast=Math.min(gapLeast,Math.abs(cars[i].actor.position.z-cars[j].actor.position.z))
      const w=cars[11].actor.position;for(let i=0;i<=10;i++){const q=cars[i].actor.position;crossing=Math.min(crossing,Math.max(Math.abs(q.x-w.x),Math.abs(q.z-w.z)))}
    }
    return {asks,most,least,gapLeast,crossing,at:cars.map(c=>c.actor.position.z)}
  }
  // B1982: as the town does it: one picture gathers what they see and goes through everybody, those after it have the rest. far:
  // with the player that many metres away and none of them in the picture: they decide some twice a second.
  const town=(pace,far=0)=>{
    const cars=[],asks=[],px=far?far:900;let time=0,gapLeast=1e9,f=0,seenAt=0,left=0
    const add=(x,z,a,speed)=>{const actor=body(x,z,a),k=cars.length,c={actor,type:'Car',speed,seat:k};cars.push(c);asks.push(0);actor.userData.unseen=!!far
      const own={wait:0};let last=null,gone=0
      c.step=Object.assign((t,X,Z,obstacles)=>{
        asks[k]++
        const dt=last===null?0:t-last;last=t
        const metres=Math.hypot(actor.position.x-X,actor.position.z-Z),said=far?metres>DEEP?DEEPLY:metres>50?AFAR:undefined:undefined
        if(!c.speed&&k===0)return said
        const at={x:x-Math.sin(a)*gone,y:0,z:z-Math.cos(a)*gone},list=obstacles.filter(q=>q.seat!==k),gap=clearance(at,a,false,list),by=ahead.p
        c.speed=follow(own,c.speed,dt,gap,by&&by.flow&&by.v||0,8);gone+=Math.min(c.speed*dt,gap)
        actor.position.x=x-Math.sin(a)*gone;actor.position.z=c.z=z-Math.cos(a)*gone
        return said
      },{seated:{actor,is:c,walks:false,seat:k}});return c}
    add(0,-150,0,0);for(let i=0;i<10;i++)add(0,i*24,0,8);add(-60,-70,-Math.PI/2,9)
    const tile={traffic:cars.map(c=>c.step),cars,walkers:[]},run=turns((t,e)=>assert.fail(e)),out=[],pool=[],about={walkers:[],cars:[]}
    while(time<60){
      time+=pace(f++)
      const rest=left>0&&time-seenAt<.055;if(rest)left--;else{trafficObstacles(out,pool,[],[tile]);seenAt=time}
      run.next(pace(f)*1000,about,true,time,rest?REST:LOOKING,px,0);if(!rest)left=run.share-1
      run.run(tile,time,px,0,out,null,[],[],about)
      // Where they are by their own word: out of the picture they are only carried on in between, and nobody sees that.
      const z=c=>far?c.z??c.actor.position.z:c.actor.position.z
      for(let i=1;i<=10;i++)for(let j=0;j<i;j++)gapLeast=Math.min(gapLeast,Math.abs(z(cars[i])-z(cars[j])))
    }
    return {asks,gapLeast,at:cars.map(c=>c.actor.position.z),pictures:f}
  }
  const plain=town(()=>1/60),uneven=town(f=>f%7?.0155:.034),away=town(()=>1/60,320)
  for(const n of plain.asks)assert.ok(Math.abs(n-plain.pictures/3)<4,'every third picture: '+n+' of '+plain.pictures)
  for(const n of away.asks)assert.ok(n<60*4,'far off: '+n)
  for(const [k,o] of Object.entries({plain,uneven,away})){
    assert.ok(o.gapLeast>4.6-(o===away?.4:0),k+', bumpers keep apart: '+o.gapLeast)
    // Whoever has watched them all the time and whoever comes from afar find the queue at one place.
    o.at.forEach((z,i)=>assert.ok(Math.abs(z-plain.at[i])<1.5,k+' '+i+': '+z+' for '+plain.at[i]))
  }
  const whole=drive(false),half=drive(true)
  assert.equal(whole.most,12);assert.equal(half.most,6);assert.equal(half.least,6);for(const n of half.asks)assert.ok(n>=800&&n<=802)
  assert.ok(whole.gapLeast>4.6&&half.gapLeast>4.6,'bumpers keep apart: '+whole.gapLeast+' and '+half.gapLeast)
  assert.ok(half.crossing>whole.crossing-.3,'the crossing one: '+whole.crossing+' and '+half.crossing)
  assert.ok(Math.abs(whole.gapLeast-half.gapLeast)<.3);half.at.forEach((z,i)=>assert.ok(Math.abs(z-whole.at[i])<1.5,i+': '+z+' for '+whole.at[i]))
})
test('a hook that halves its own work runs in every picture',()=>{
  let n=0,sum=0;onFrame(6,dt=>{n++;sum+=dt},{split:true});T.force(true);go(60,.25);assert.equal(n,60);assert.equal(sum,15)
  assert.ok(T.list().some(h=>h.order===6&&h.cost>=0));T.force(false)
})
