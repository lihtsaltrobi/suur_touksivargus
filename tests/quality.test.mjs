import test from 'node:test'
import assert from 'node:assert/strict'
import {ratio,steps,last,fresh,judge,frames,fit,interrupt,slow} from '../public/quality-rules.js'
import * as rules from '../public/quality-rules.js'

test('a suspended tab must earn the full calm interval again before raising resolution',()=>{
  for(const pause of [s=>interrupt(s),s=>judge(s,15000,17000)]){
    const s=fresh(1)
    play(s,()=>10,2)
    assert.ok(s.calm)
    pause(s)
    assert.equal(s.calm,0)
    assert.equal(s.times.length,0)
    s.now+=15000
    assert.equal(play(s,()=>10,14),0)
    assert.equal(play(s,()=>10,3),1)
    assert.equal(s.level,0)
  }
})
test('changing to a low density display keeps the tier, and its pixels skip the steps that draw no fewer',()=>{
  const s=fresh(last(2))
  assert.ok(s.level>last(1))
  assert.equal(fit(s,1),.62)
  assert.equal(s.level,last(2));assert.equal(s.soft,last(1))
  play(s,()=>10,50,1)
  assert.ok(fit(s,1)>.62)
  for(const saved of [1.5,-1,NaN,Infinity])assert.ok(Number.isFinite(fit(fresh(saved),1)))
})

// A card that needs a fixed time and some more for each pixel, as measured: cost(ratio) in ms.
function play(s,cost,seconds,device=1.5){
  let now=s.now||0,changes=0
  for(const end=now+seconds*1000;now<end;){const ms=Math.max(16.7,cost(ratio(s.soft,device),s.level));now+=ms;if(judge(s,ms,now,device))changes++}
  s.now=now;return changes
}
test('a slow laptop gets fewer pixels within seconds and then stays there',()=>{
  const s=fresh(),cost=r=>14+8*r*r
  play(s,cost,8);assert.ok(s.level>=2&&cost(ratio(s.level,1.5))<=23,'level '+s.level)
  assert.ok(play(s,cost,600)<=12,'the picture may not keep changing')
})
test('a quick machine keeps the full sharpness, and gets it back after a slow spell',()=>{
  const s=fresh();assert.equal(play(s,()=>9,120),0);assert.equal(ratio(0,1.5),1.5);assert.equal(ratio(0,3),1.6)
  play(s,()=>45,10);assert.equal(s.level,last(1.5));play(s,()=>9,400);assert.equal(s.level,0)
})
test('hitches and a hidden tab change nothing, and the picture is never coarser than agreed',()=>{
  const s=fresh();let now=0
  for(let i=0;i<frames*20;i++){const ms=i%9===0?180:15;now+=ms;assert.equal(judge(s,ms,now),false)}
  for(let i=0;i<200;i++)assert.equal(judge(s,900,now+=900),false)
  for(const device of [1,1.25,1.5,2,3])for(let n=0;n<steps.length;n++)assert.ok(ratio(n,device)>=.62&&ratio(n,device)<=1.6)
  assert.ok(last(1)>=2)
})

// B1582: the drawing buffer stays within the pixel budget whatever the screen, and shrinks after each loss.
const drawn=(w,h,r)=>Math.floor(w*r)*Math.floor(h*r)
test('the drawing buffer stays within 2560×1440 pixels on a very large screen',()=>{
  const {budget,capped}=rules
  for(const dpr of [1,1.25,1.5,2]){
    const r=fit(fresh(),capped(dpr,3600,1640))
    assert.ok(drawn(3600,1640,r)<=budget,dpr+': '+drawn(3600,1640,r))
    assert.ok(drawn(3600,1640,r)>budget*.98,'and not much fewer')
  }
  // The reporter's window drew 5.9 MP at ratio 1 and 15.1 MP at ratio 1.6.
  assert.equal(drawn(3600,1640,fit(fresh(),3)),5760*2624)
  assert.equal(capped(1,3600,1640).toFixed(3),'0.790')
})
test('ordinary screens and phones keep their full sharpness',()=>{
  const {capped}=rules
  for(const [w,h,dpr,r] of [[1920,1080,1,1],[1920,1080,1.25,1.25],[1536,864,1.25,1.25],[2560,1440,1,1],[1280,720,2,1.6],[412,915,2.625,1.6],[390,844,3,1.6],[1024,1366,2,1.6]])
    assert.equal(fit(fresh(),capped(dpr,w,h)),r,w+'x'+h+'@'+dpr)
})
test('a slow card still gets fewer pixels than the budget, never below the agreed floor of the ratio',()=>{
  const {capped}=rules,device=capped(1,3600,1640)
  assert.ok(last(device)>=2)
  for(let n=1;n<=last(device);n++)assert.ok(ratio(n,device)<ratio(n-1,device))
  assert.equal(ratio(last(device),device),.62)
  // A budget below the floor ratio is kept as it is.
  assert.equal(ratio(4,capped(1,3600,1640,rules.floor)).toFixed(3),'0.395')
})
test('each loss of the graphics drops the budget by a quarter of what was drawn, down to 1280×720',()=>{
  const {budget,floor,shrink}=rules
  let area=budget,d=drawn(3600,1640,fit(fresh(),rules.capped(1,3600,1640,area)))
  area=shrink(area,d);assert.ok(Math.abs(area-budget*.75)<budget*.01,''+area)
  area=shrink(area,drawn(3600,1640,fit(fresh(),rules.capped(1,3600,1640,area))));assert.ok(Math.abs(area-budget*.5625)<budget*.01,''+area)
  for(let i=0;i<9;i++)area=shrink(area,area)
  assert.equal(area,floor)
  // A small window that crashed: a quarter fewer than it drew, not a quarter of an unused budget.
  assert.equal(shrink(budget,1920*1080),Math.round(1920*1080*.75))
  // A phone below the floor: the budget goes to the floor, never above what it was.
  assert.equal(shrink(budget,412*915),floor)
  assert.equal(shrink(floor,412*915),floor)
  for(const d of [0,NaN,undefined])assert.ok(shrink(budget,d)<=budget&&shrink(budget,d)>=floor)
})
test('the lowered budget is remembered for a week, and anything odd means the full budget',()=>{
  const {budget,floor,keep,remember,recall}=rules,now=1.8e12
  assert.equal(recall(remember(2e6,now),now+1000),2e6)
  assert.equal(recall(remember(2e6,now),now+keep+1),budget)
  for(const text of [null,'','{','5','{"area":100,"at":0}',remember(budget*2,now),remember(floor-1,now),remember(2e6,now+5000),remember('x',now)])
    assert.equal(recall(text,now),budget,String(text))
  assert.equal(recall(remember(floor,now),now),floor)
})
// B1687: a separate room's cheap frames sharpened the tier, and leaving it the city was drawn at that tier (its
// effects on, its materials recompiled) for seconds of half-second frames until the judge stepped back down.
test('the frames in a separate room neither judge the tier nor count as calm',()=>{
  assert.equal(rules.telling({since:6000}),true)
  assert.equal(rules.telling({since:6000,room:true}),false)
  assert.equal(rules.telling({since:6000,fixed:true}),false)
  assert.equal(rules.telling({since:4000}),false)
  assert.equal(rules.telling({since:6000,hidden:true}),false)
  // The city at level 2 and just calm; 30 s in a room (quality.js interrupts each of its frames, judges none).
  const s=fresh(2)
  play(s,()=>10,2)
  assert.ok(s.calm)
  for(let t=0;t<30000;t+=8){if(!rules.telling({since:1e9,room:true}))interrupt(s);else judge(s,8,(s.now||0)+t)}
  assert.equal(s.level,2)
  // Back in the city: the room's time was no calm, so the first judged frames keep the city's level.
  s.now+=30000
  assert.equal(play(s,()=>10,2),0)
  assert.equal(s.level,2)
})

// B1722: a machine whose frames sit right at the line (one level too slow, the next quick enough) went up and down every
// ten seconds, each change a jerk. It settles now: few changes, and the waits grow after each fall back.
test('B1722 frames at the line between two levels change the level only now and then',()=>{
  const device=1.5,s=fresh(),cost=r=>r>ratio(2,device)+.01?26:16
  // Was about 120 changes in ten minutes; the tries now come after 15, 30, 60, 120… s.
  const first=play(s,cost,600,device),then=play(s,cost,600,device)
  assert.ok(first<=12,'first ten minutes '+first)
  assert.ok(then<=2,'next ten minutes '+then)
  assert.ok(s.level>=1,'level '+s.level)
  // One slow run alone (a short busy spell) is no step down.
  const q=fresh(1);let now=0,changed=0
  for(let i=0;i<frames;i++){now+=25;if(judge(q,25,now,device))changed++}
  for(let i=0;i<frames*3;i++){now+=15;if(judge(q,15,now,device))changed++}
  assert.equal(changed,0);assert.equal(q.level,1)
})

// B1837: most laptops are held up by the processor: a softer picture brings them nothing.
test('B1837 where fewer pixels bring no speed the picture gets its sharpness back and keeps the lighter tier', ()=>{
  const s=fresh(),cost=(r,level)=>30-2.5*level // the tier's lighter effects help, the pixels do not
  const changes=play(s,cost,120)
  assert.ok(s.level>=3,'tier '+s.level);assert.equal(s.soft,0);assert.equal(fit(s,1.5),1.5)
  assert.ok(changes<=8,'changes '+changes)
})
test('B1837 where the pixels are the cost they stay few, and the tries grow rare', ()=>{
  const s=fresh(),cost=r=>15+9*r*r // never quick, but better soft: 35 ms sharp, 19 ms at the last step
  play(s,cost,60)
  const first=play(s,cost,600),then=play(s,cost,600)
  assert.ok(first<=14&&then<=4,'changes '+first+', '+then);assert.ok(cost(ratio(s.soft,1.5))<=slow+1,'soft '+s.soft)
})
test('B1837 too slow whatever is done: sharp and soft are not swapped again and again', ()=>{
  const s=fresh(),changes=play(s,()=>45,120),later=play(s,()=>45,1200)
  assert.equal(s.level,last(1.5));assert.ok(changes<=8,'changes '+changes);assert.equal(later,0);assert.equal(s.soft,0,'sharp, as it costs nothing')
  play(s,r=>45+20*r*r,60);assert.ok(s.soft>0,'a place where the card is the limit')
})
test('B1837 the pixels are never softer than the tier asks, and a saved visit keeps both', ()=>{
  assert.equal(fresh(1,3).soft,1);assert.equal(fresh(3,1).soft,1);assert.equal(fresh(2).soft,2)
  const s=fresh(3,0);assert.equal(fit(s,1.5),1.5);assert.equal(s.level,3)
})
// B1837: tiers 3 and 4 also draw fewer things and work less, so a slow machine reaches them on every screen. The tier
// used to stop where the pixels do: at 2 on a 2806×1670 page, at 3 on a 1920×1080 one.
test('B1837 a slow machine gets to the lowest tier on every screen', ()=>{
  const {capped,leastFor,lowest,small}=rules
  for(const [w,h,dpr] of [[1920,1031,1],[2806,1670,2],[3600,1640,1],[1536,791,1.25],[360,689,3]]){
    const device=capped(dpr,w,h),floor=leastFor(w,h),s=fresh();let now=0
    for(const end=60000;now<end;){now+=33;judge(s,33,now,device,floor)}
    assert.equal(s.level,lowest,w+'x'+h);fit(s,device,floor);assert.ok(s.soft<=last(device,floor))
  }
  // Only a very large page goes below the agreed ratio, and never to fewer than `small` pixels.
  for(const [w,h] of [[1920,1080],[2560,1271],[1280,720]])assert.equal(leastFor(w,h),.62)
  const device=capped(2,2806,1670),r=ratio(4,device,leastFor(2806,1670))
  assert.ok(r<.55&&Math.abs(drawn(2806,1670,r)-small)<4000,''+r)
  assert.equal(ratio(0,device,leastFor(2806,1670)),device)
})
test('B1982: an Xbox keeps its picture sharp; other browsers find the pixels as before',async()=>{
  const {strong}=await import('../public/quality-rules.js')
  assert.ok(strong('?few',''));assert.ok(strong('','Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X)'))
  assert.ok(!strong('?test','Mozilla/5.0 (Windows NT 10.0; Win64; x64)'));assert.ok(!strong(undefined,undefined))
})

// B1982: a player's laptop, 28.12: 19 frames a second, the middle one 12.6 ms, one in six 240 ms, the game's own work 8 ms.
test('a card that hands its frames over in bursts is slow, though most frames are quick',()=>{
  const s=fresh(2);let now=60000
  for(const end=now+20000;now<end;){for(const ms of [12,13,12,13,12,240]){now+=ms;judge(s,ms,now,1,undefined,8)}}
  assert.equal(s.level,4)
  // The same long frames made by the game itself, or by nobody knows whom, change nothing.
  for(const work of [220,undefined]){
    const s=fresh(2);let now=60000
    for(const end=now+10000;now<end;){for(const ms of [18,18,18,18,18,240]){now+=ms;judge(s,ms,now,1,undefined,work)}}
    assert.equal(s.level,2)
  }
  // A few seconds of it, as when a new part of the town goes to the card, are no reason either.
  const q=fresh(0);now=60000
  for(let i=0;i<frames*2;i++){const ms=i%6===5?240:12;now+=ms;judge(q,ms,now,1,undefined,8)}
  for(let i=0;i<frames*6;i++){now+=16.7;judge(q,16.7,now,1,undefined,8)}
  assert.equal(q.level,0)
})
