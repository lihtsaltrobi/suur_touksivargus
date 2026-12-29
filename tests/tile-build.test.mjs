import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,standing,arrival,allowance,spareIn} from '../public/tile-build-rules.js'

const tile=(i,j,o={})=>({x:i*300,z:j*300,dirty:true,built:0,...o})
// The builder of city.js in short: a tile takes `frames` frames, one given up starts again. at(n) is where the player
// is on frame n. Returns the frames until every tile stands, or null when that never happens.
function run(tiles,frames,at,most=500){
  let hand=null
  for(let n=1;n<=most;n++){
    const [x,z]=at(n),{next,drop}=choose(tiles,hand?.t,x,z)
    if(drop){hand.t.dirty=true;hand=null}
    if(!hand&&next){hand={t:next,left:frames};next.dirty=false}
    if(hand&&--hand.left<=0){hand.t.built=n;hand=null}
    if(tiles.every(t=>t.built&&!t.dirty))return n
  }
  return null
}

test('B1731: two missing tiles by a border are both built, however many frames one takes',()=>{
  for(const x of [130,149,150,151,170])for(const frames of [1,2,7,40]){
    const n=run([tile(0,0),tile(1,0)],frames,()=>[x,20])
    assert.equal(n,2*frames,`at ${x} m, ${frames} frames a tile`)
  }
})

test('B1731: so are four at a corner, and with the player going to and fro over the border',()=>{
  assert.equal(run([tile(0,0),tile(1,0),tile(0,1),tile(1,1)],9,()=>[149,152]),36)
  assert.ok(run([tile(0,0),tile(1,0)],9,n=>[150+15*Math.sin(n/20),0]))
})

test('B1731: the nearest waiting tile comes first; a missing one takes over only when it is nearer and close',()=>{
  const here=tile(0,0),east=tile(1,0,{dirty:false}),list=[here,east]
  assert.equal(choose([tile(2,0),here],undefined,20,0).next,here)
  assert.deepEqual(choose(list,east,140,0),{next:here,drop:true})
  assert.equal(choose(list,east,160,0).drop,false,'the one in hand is nearer')
  here.built=1
  assert.equal(choose(list,east,140,0).drop,false,'a tile that only needs a rebuild waits')
  // Neither is within 40 m: the one in hand is finished first.
  const far=tile(3,0),hand=tile(4,0,{dirty:false})
  assert.equal(choose([far,hand],hand,0,0).drop,false)
  assert.ok(standing(far,711,0,40)&&!standing(far,709,0,40))
})

test('B1731: a half-built tile with new data or left behind is given up',()=>{
  const t=tile(0,0),o=tile(1,0,{built:1,dirty:false})
  assert.deepEqual(choose([t,o],t,0,0),{next:t,drop:true})
  t.dirty=false
  assert.deepEqual(choose([o],t,0,0),{next:undefined,drop:true})
  assert.deepEqual(choose([t,o],t,0,0),{next:undefined,drop:false})
  assert.deepEqual(choose([o],undefined,0,0),{next:undefined,drop:false})
})

test('B1735: driving on, the tile ahead is built before those beside the road, and one stood on before all',()=>{
  const row=[tile(1,-1),tile(1,0),tile(1,1)],side=tile(0,1)
  // At 14 m/s to the east, 8 s ahead: past the border of tile 0 the next column's middle comes first, then its sides.
  assert.equal(choose([...row,side],null,20,100).next,side,'on foot the nearest')
  assert.equal(choose([...row,side],null,20,100,20+112,100).next,row[1],'at speed the one ahead')
  // The player's own missing tile, though another lies nearer to the point ahead.
  const own=tile(0,0)
  assert.equal(choose([own,...row],null,100,0,250,0).next,own)
  assert.equal(choose([own,...row],row[1],100,0,250,0).drop,true)
  own.dirty=false
  assert.equal(choose([own,...row],own,100,0,250,0).drop,false,'and it is not given up')
  // B1879: high up and fast the missing one below comes after those ahead, and throws none of them out.
  own.dirty=true
  assert.deepEqual(choose([own,...row],row[1],100,0,480,0,true),{next:row[1],drop:true});row[1].dirty=false
  assert.equal(choose([own,...row],row[1],100,0,480,0,true).drop,false);row[1].dirty=true
  // Two missing ones by a border at speed: both are built.
  assert.equal(run([tile(0,0),tile(1,0)],9,()=>[149,20]),18)
})

test('B1837: the time until a tile is reached, going straight on',()=>{
  assert.equal(arrival(tile(0,0),0,0,14,0),0,'on it');assert.ok(Math.abs(arrival(tile(1,0),100,0,14,0)-10/14)<1e-9)
  assert.ok(Math.abs(arrival(tile(2,0),0,0,14,0)-410/14)<1e-9)
  assert.equal(arrival(tile(-1,0),100,0,14,0),Infinity,'behind');assert.equal(arrival(tile(1,2),0,0,14,0),Infinity,'beside the way')
  assert.equal(arrival(tile(2,0),0,0,3,0),Infinity,'on foot');assert.ok(Math.abs(arrival(tile(1,1),0,0,10,10)-11)<1e-9,'over a corner')
})
test('B1837: on a drive the missing tile ahead comes before one beside the road that is nearer',()=>{
  // The case of the freeze: at 784,699 going west, 600,900 beside the way and 300,600 on it.
  const side=tile(2,3),ahead=tile(1,2),here=tile(3,2,{built:1,dirty:false}),mid=tile(2,2,{built:1,dirty:false}),all=[side,ahead,here,mid]
  assert.equal(choose(all,undefined,784,699,784-14*8,699).next,side,'by distance alone')
  assert.equal(choose(all,undefined,784,699,784-14*8,699,false,{vx:-14}).next,ahead)
  // A built tile with new data is no hurry, wherever it lies.
  assert.equal(choose([{...ahead,built:5},side],undefined,784,699,784-14*8,699,false,{vx:-14}).next.x,600)
})
test('B1837: the tile in hand goes for the one ahead once, only while little is done and time is short',()=>{
  const side=tile(2,3,{dirty:false}),ahead=tile(1,2),go=(o,hand=side)=>choose([hand,ahead],hand,784,699,784-14*8,699,false,{vx:-14,...o}).drop
  assert.equal(go({done:.2,late:true}),true);assert.equal(go({done:.7,late:true}),false);assert.equal(go({done:.2,late:false}),false)
  assert.equal(go({done:.2,late:true},{...side,spared:true}),false)
  ahead.dirty=false
  assert.equal(choose([side,ahead],ahead,784,699,672,699,false,{vx:-14,done:.1,late:true}).drop,false,'the one ahead is in hand')
})
test('B1837: a slow machine builds a share of its frame, more when the tile ahead would be late',()=>{
  const usual={under:false,soon:false,rushing:false,first:false,built:9}
  assert.equal(allowance({...usual,pace:16}),3);assert.equal(allowance({...usual,pace:80}),8)
  assert.equal(allowance({...usual,pace:16,left:600,eta:20}),3,'a quick machine has time enough')
  const due=allowance({...usual,pace:80,left:2700,eta:8});assert.ok(due>30&&due<45,due+'')
  assert.equal(allowance({...usual,pace:80,left:9000,eta:2}),60);assert.equal(allowance({...usual,soon:true,pace:80,left:9000,eta:2}),60)
  for(const [pace,near,on] of [[16,12,16],[40,12,16],[80,30,Infinity]]){assert.equal(allowance({...usual,pace,under:true,on:false}),near);assert.equal(allowance({...usual,pace,under:true,on:true}),on)}
})
test('B1982: in a frame that shows a picture of its own the build takes what is left of it, a hurried one what it must',()=>{
  const slow={pace:33,built:8}
  assert.equal(allowance({...slow,cap:6}),6)
  assert.equal(allowance({...slow,cap:-4}),3,'it never stands still')
  assert.equal(allowance({...slow,cap:2,soon:true}),8)
  assert.equal(allowance({...slow,cap:2,soon:true,left:900,eta:3}),12,'the street ahead must stand in time');assert.equal(allowance({...slow,cap:2,soon:true,left:900,eta:.5}),12,'but no picture is held up for it')
  assert.equal(allowance({...slow,cap:2,under:true}),16)
})
test('B1982: what is not needed soon takes only what the frame has left, and what is needed takes what gets it done in time',()=>{
  const calm={under:false,soon:false,rushing:false,first:false,built:9,pace:17}
  assert.equal(allowance({...calm,spare:spareIn(9)}),3);assert.equal(allowance({...calm,built:2,spare:5}),5);assert.equal(allowance({...calm,spare:spareIn(20)}),2)
  assert.equal(allowance({...calm,pace:80,spare:-60}),8,'a slow phone goes on as before')
  assert.equal(allowance({...calm,soon:true,spare:-5}),4);assert.ok(allowance({...calm,soon:true,spare:-5,left:900,eta:1.5})>10)
  assert.equal(allowance({...calm,under:true,on:false,rushing:true}),250,'behind the loading screen');assert.equal(allowance({...calm,under:true,on:false,left:300,edge:2.2}),12)
  assert.equal(allowance({...calm,under:true,on:false,left:900,edge:.5}),24);assert.ok(allowance({...calm,pace:80,under:true,on:false,left:900,edge:.5})>50,'late: it must stand before one is there')
})
// A straight drive over 40 tiles: three new ones every 300 m, of `cost` ms each; work: the other ms of a frame.
// seen: from how many metres off a tile's data is here.
function drive({cost,work,speed,seen=900}){
  const tiles=new Map(),pace={ms:Math.max(16.6,work+2)};let mean=0,run=0,gap=0,usual=600,hand=null,x=0,longest=0,holes=0,frames=0,over=0
  while(x<12000){
    const i=Math.round(x/300);for(const a of [-1,0,1,2])for(const b of [-1,0,1]){const k=(i+a)+','+b;if(!tiles.has(k)&&(i+a)*300-x<seen)tiles.set(k,tile(i+a,b,{done:x<300?cost:0,built:x<300?1:0,dirty:x>=300}))}
    for(const [k,t] of tiles)if(t.x<x-460)tiles.delete(k)
    const all=[...tiles.values()],wait=all.filter(t=>!t.built).map(t=>({t,eta:arrival(t,x,0,speed,0)})).filter(q=>q.eta>0&&q.eta<=30).sort((a,b)=>a.eta-b.eta),rest=hand?Math.max(usual*.15,usual-hand.done):0
    const {next,drop}=choose(all,hand||undefined,x,0,x+speed*8,0,false,{vx:speed,vz:0,done:hand?hand.done/usual:1,late:rest>(wait[0]?.eta??Infinity)*400})
    if(drop&&hand){hand.done=0;hand.dirty=hand.spared=true;hand=null}
    if(!hand&&next){hand=next;hand.dirty=false}
    let took=0
    if(hand){
      const t=hand,near=standing(t,x,0,8),left=Math.max(usual*.15,usual-t.done)+(wait[0]&&wait[0].t!==t?usual:0)
      const ms=allowance({under:standing(t,x,0,40),on:near,soon:standing(t,x+speed*4,0,40),built:all.filter(t=>t.built).length,pace:pace.ms,left,eta:wait[0]?.eta??Infinity,edge:arrival(t,x,0,speed,0,8),spare:spareIn(work),took:mean})
      while(took<=ms&&t.done<cost){took++;t.done++}
      if(t.done>=cost){t.built=1;usual+=(cost-usual)*.4;hand=null}
    }
    const frame=Math.max(16.6,work+took);pace.ms+=(frame-pace.ms)*.1;mean+=(took-mean)*.1;x+=speed*frame/1000;frames++
    if(x>900){longest=Math.max(longest,took);if(took>4)over++;if(all.some(t=>!t.built&&standing(t,x,0,8)))holes++;run=all.some(t=>!t.built&&t.z===0&&standing(t,x,0,0))?run+frame/1000:0;gap=Math.max(gap,run)}
  }
  return {longest,holes,gap,over:over/frames}
}
test('B1982: on a drive the streets are there in time without one long frame',()=>{
  for(const [cost,work,speed,seen] of [[600,9,14],[1200,14,14],[1200,20,14],[1200,14,25],[2500,14,14],[600,12,14,250],[400,12,14,215]]){
    const r=drive({cost,work,speed,seen}),what=[cost,work,speed,seen].join(' ')+': '+JSON.stringify(r)
    assert.equal(r.holes,0,what);assert.ok(r.longest<=13,what)
  }
})
test('B1982: a picture that is late already gives a build in no hurry a millisecond and a half, and the street is still there in time',()=>{
  const late={built:9,pace:38,spare:spareIn(32)}
  assert.equal(allowance(late),1.5);assert.equal(allowance({...late,soon:true}),3);assert.equal(allowance({...late,soon:true,left:900,eta:3}),12);assert.equal(allowance({...late,soon:true,left:900,eta:1}),12);assert.equal(allowance({...late,soon:true,left:900,eta:.5,edge:1}),24)
  assert.ok(allowance({...late,left:1200,eta:12})>4,'what is on the way in time');assert.ok(Math.abs(allowance({...late,built:3})-3.8)<1e-9,'round a player who has just come')
  // B1982: what is in no hurry goes by the room the rest of the picture has left, what is needed in time does not.
  assert.equal(allowance({...late,share:.7}),.7);assert.equal(allowance({...late,share:0}),0);assert.equal(allowance({...late,pace:17,share:1}),1);assert.equal(allowance({...late,pace:80,share:0}),0)
  assert.equal(allowance({...late,left:1200,eta:12,share:0}),allowance({...late,left:1200,eta:12}));assert.equal(allowance({...late,soon:true,share:0}),3,'without a way to reckon by')
  assert.ok(Math.abs(allowance({...late,share:8})-5.7)<1e-9,'one with room makes good for the full ones');assert.equal(allowance({...late,pace:18,share:8}),4);assert.equal(allowance({...late,pace:90,share:13.5}),13.5)
  assert.equal(allowance({...late,soon:true,share:7}),7);assert.equal(allowance({...late,soon:true,share:0,left:100,eta:4}),1.5)
  assert.equal(allowance({...late,pace:17}),2);assert.equal(allowance({...late,pace:80}),8)
  for(const [cost,work,speed] of [[1200,24,14],[1200,32,14],[1200,32,25],[2000,28,14]]){
    const r=drive({cost,work,speed}),what=[cost,work,speed].join(' ')+': '+JSON.stringify(r);assert.equal(r.holes,0,what);assert.ok(r.longest<=13,what)
  }
  // Faster than it can be built: the tile comes late, and still no picture is long.
  const r=drive({cost:2500,work:32,speed:40});assert.ok(r.holes>0&&r.longest<=25,JSON.stringify(r))
})
test('B1982: a tile whose data comes only just in time gets more of a picture, and is not missing underfoot for longer than half a second or so',()=>{
  for(const [cost,work,speed,seen] of [[1200,32,25,250],[1200,24,25,250],[1200,32,14,250],[800,14,25,215]]){
    const r=drive({cost,work,speed,seen}),what=[cost,work,speed,seen].join(' ')+': '+JSON.stringify(r);assert.ok(r.gap<.6&&r.longest<=25,what)
  }
})
test('B1982: a machine that is slow only by the build itself is no slow phone: it never builds a tile whole in one picture',()=>{
  const on={under:true,on:true,built:8}
  assert.equal(allowance({...on,pace:52,took:16}),16);assert.equal(allowance({...on,pace:70,took:16}),Infinity)
  assert.equal(allowance({...on,on:false,left:900,edge:.5,pace:52,took:16}),24);assert.equal(allowance({built:2,first:true,pace:55,took:12}),12)
})
test('B1982: a tile in no hurry is built in the pictures that have room for it',async()=>{
  const {roomIn,GOAL,LEAST,THIN,WAIT}=await import('../public/tile-build-rules.js')
  // A machine that has time over: what is left of this picture, 8 ms at the most, nothing of a full one.
  assert.equal(roomIn(5,9,16),8);assert.equal(roomIn(GOAL-2,9,16),2);assert.equal(roomIn(GOAL+3,9,16),0)
  // One that is over it as a rule: in the lighter pictures, up to a little over the usual, or its tiles would never come.
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' '+b)
  near(roomIn(18,20,24),2.9);near(roomIn(20,20,24),.9);assert.equal(roomIn(21,20,24),0);assert.equal(roomIn(5,20,24),8)
  near(roomIn(70,75,90),10.4);near(roomIn(50,75,90),13.5)
  // A phone: most of its pictures build, the long ones do not.
  let ms=0;const took=[60,90,70,75,68,110,72,74,66,71];for(const t of took)ms+=roomIn(t,75,90)
  assert.ok(ms/took.length>=5,ms/took.length+'')
  assert.ok(LEAST<THIN&&WAIT<10)
})
test('B2154: over the middle level the builder takes what is near first, then what comes, and never holds a picture up',()=>{
  const t=(x,z,more={})=>({x,z,dirty:true,...more}),eta=new Map(),comes=q=>eta.get(q)??Infinity
  const below=t(0,0),side=t(0,300),next=t(300,0),later=t(600,0),behind=t(-300,0),gone=t(0,-600);eta.set(below,0).set(side,0).set(next,2).set(later,6).set(behind,0)
  const all=[gone,behind,later,next,side,below],order=[];while(all.length){const {next:n}=choose(all,undefined,10,0,10,0,true,{comes,vx:55,vz:0});order.push(n);all.splice(all.indexOf(n),1)}
  assert.deepEqual(order,[below,side,next,later,behind,gone])
  next.dirty=false;assert.equal(choose([below,next],next,10,0,10,0,true,{comes,vx:55,vz:0}).drop,false,'the one in hand is finished')
  const a=o=>allowance({aloft:true,built:2,pace:16,...o})
  assert.equal(a({share:0}),0,'a full picture and nothing in a hurry');assert.equal(a({share:5}),5);assert.ok(a({share:0,left:600,eta:4})>3&&a({share:0,left:600,eta:4})<4)
  assert.equal(a({share:0,left:5000,eta:1,on:true,under:true}),8,'at the most');assert.ok(a({share:0,pace:80})===8,'a slow phone gets on with it')
})
