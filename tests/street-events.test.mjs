// B1196 (M130): random street events on the shared clock (public/street-events-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/street-events-rules.js'
import {filler} from '../public/news-rules.js'

// A made-up town: in every 300 m tile a wide street east–west and a side street north–south through its middle.
const waysOf=(i,j)=>[
  {name:'Laia',width:9,line:[[i*300-150,j*300+20],[i*300+150,j*300+20]]},
  {name:'Kitsas',width:5,line:[[i*300-30,j*300-150],[i*300-30,j*300+150]]},
  {name:'Sild',width:9,bridge:true,line:[[i*300-150,j*300-60],[i*300+150,j*300-60]]},
  {name:'',width:6,line:[[i*300-150,j*300+90],[i*300+150,j*300+90]]},
]
const spotsOf=(i,j)=>R.spotsIn(i,j,waysOf(i,j))
const t0=Date.UTC(2026,11,18,12)
const dayStart=t0-t0%(R.period*1000)

test('street spots: named streets only, well inside the cell, away from the squares and parks',()=>{
  const s=R.streetSpots(waysOf(4,7),4,7)
  assert.ok(s.length>8)
  for(const q of s){
    assert.ok(Math.abs(q.x-1200)<=150-R.edge&&Math.abs(q.z-2100)<=150-R.edge,'inside with the edge kept')
    assert.ok(q.type==='street'?q.w>=7:q.type==='side'&&q.w>=4&&q.w<7)
    assert.notEqual(q.z,2100-60,'not on the bridge');assert.notEqual(q.z,2100+90,'not on the nameless way')
  }
  const raekoda=R.fixed.find(q=>q.name==='Raekoja plats')
  assert.ok(raekoda&&R.fixedIn(R.cellOf(raekoda.x),R.cellOf(raekoda.z)).includes(raekoda),'a square belongs to its cell even at the edge')
  const i=R.cellOf(raekoda.x),j=R.cellOf(raekoda.z)
  const near=[{name:'Tänav',width:8,line:[[raekoda.x-200,raekoda.z-10],[raekoda.x+200,raekoda.z-10]]}]
  for(const q of R.streetSpots(near,i,j))assert.ok(Math.hypot(q.x-raekoda.x,q.z-raekoda.z)>=R.clearOf)
  assert.equal(R.spotsIn(1,1,null),null,'no tile, no spots: unknown, not empty')
  // A street beside the railway gives no spots near the tracks.
  const rail=[[1050,2120+12],[1350,2120+12]],by=R.streetSpots(waysOf(4,7),4,7,[],[rail])
  assert.ok(by.length>0&&by.length<s.length&&by.every(q=>q.type==='side'||Math.abs(q.z-2120)>15))
})

test('the same clock gives two browsers the same events, whatever else they have loaded',()=>{
  let seen=0
  for(let k=0;k<200;k++){
    const t=t0+k*97e3
    const a=R.eventsNear(600,300,t,spotsOf),b=R.eventsNear(700,250,t,(i,j)=>i===3&&j===0?null:spotsOf(i,j),{out:[]})
    for(const ev of a){
      const same=b.find(e=>e.id===ev.id)
      if(Math.hypot(ev.x-700,ev.z-250)<=R.view&&R.cellOf(ev.x)!==3)assert.deepEqual(same,ev),seen++
    }
    // Asked again with fresh arrays the answer is equal, not merely similar.
    assert.deepEqual(R.eventsNear(600,300,t,spotsOf,{out:[]}),a)
  }
  assert.ok(seen>20,'events seen by both: '+seen)
})

test('every kind comes up somewhere, within its city hours, and fits its spot type',()=>{
  const got=new Set()
  for(let n=R.periodOf(t0);n<R.periodOf(t0)+400;n++)for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const ev=R.eventIn(i,j,n,spotsOf(i,j))
    if(!ev)continue
    got.add(ev.kind)
    const k=R.kinds[ev.kind],h=(720+(ev.start-Date.UTC(2026,0,1))*1440/(45*60e3))%1440/60
    assert.ok(h>=k.hours[0]&&h<k.hours[1],ev.kind+' at '+h.toFixed(2))
    assert.ok(k.where.includes(ev.type))
    assert.equal(ev.end-ev.start,R.total(ev.kind)*1000)
  }
  assert.deepEqual([...got].sort(),R.kindIds.slice().sort())
})

test('caps: at most perBlock in a 3×3 block of cells per period, and only the nearest few drawn',()=>{
  for(let n=R.periodOf(t0);n<R.periodOf(t0)+300;n++)for(const [bi,bj] of [[0,0],[1,-1],[-3,5]]){
    let host=0
    for(let u=0;u<3;u++)for(let v=0;v<3;v++)host+=R.hosts(bi*3+u,bj*3+v,n)
    assert.ok(host<=R.perBlock)
  }
  const many=Array.from({length:9},(_,k)=>R.make('muusik',{x:k*40,z:0,a:0,w:0,type:'square'},0,'m'+k))
  const top=R.nearest(many,100,0)
  assert.equal(top.length,R.most);assert.deepEqual(top.map(e=>e.id).sort(),['m1','m2','m3'])
})

test('no two events share a spot: those running together are always more than their radii apart',()=>{
  let pairs=0
  for(let n=R.periodOf(t0);n<R.periodOf(t0)+150;n++){
    const list=[]
    for(let i=-2;i<4;i++)for(let j=-2;j<4;j++){const ev=R.eventIn(i,j,n,spotsOf(i,j));if(ev)list.push(ev)}
    for(const a of list)for(const b of list){
      if(a===b||a.start>=b.end+R.tail*1000||b.start>=a.end+R.tail*1000)continue
      pairs++
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>R.kinds[a.kind].radius+R.kinds[b.kind].radius,a.id+' '+b.id)
    }
  }
  assert.ok(pairs>50)
  // One cell: an event and its tail end inside its period, before the next one can begin.
  for(let n=R.periodOf(t0);n<R.periodOf(t0)+200;n++){
    const ev=R.eventIn(1,1,n,spotsOf(1,1))
    if(ev)assert.ok(ev.end+R.tail*1000<=(n+1)*R.period*1000)
  }
  // A player-organised event (B897) nearby at the same time keeps the street event away.
  let ev
  for(let n=R.periodOf(t0);!ev;n++)ev=R.eventIn(1,1,n,spotsOf(1,1))
  const n=R.periodOf(ev.start)
  assert.equal(R.eventIn(1,1,n,spotsOf(1,1),{busy:[{x:ev.x+20,z:ev.z,at:ev.start-60e3,len:30}]}),null)
  assert.deepEqual(R.eventIn(1,1,n,spotsOf(1,1),{busy:[{x:ev.x+20,z:ev.z,at:ev.end+60e3,len:30}]}),ev,'not when it is later')
  assert.deepEqual(R.eventIn(1,1,n,spotsOf(1,1),{busy:[{x:ev.x+20,z:ev.z,at:ev.start,len:30,cancelled:true}]}),ev,'nor when cancelled')
})

test('each event arrives, holds its spot and ends cleanly, with nothing left behind',()=>{
  const out={x:0,z:0,a:0,moving:false,shown:false,size:0,lift:0},st={stage:'',f:0}
  for(const kind of R.kindIds)for(const at of [{x:500,z:-200,a:.7,w:8,type:'street'},{x:0,z:0,a:0,w:0,type:'square'}])for(const u of [.2,.8]){
    const ev=R.make(kind,at,dayStart,kind,u),k=R.kinds[kind],cast=R.casts[kind]
    const far=t=>cast.map(role=>{const q=R.poseAt(ev,role,t,out);assert.equal(q,out,'pose reuses its object');return q.shown?Math.hypot(q.x-ev.x,q.z-ev.z):Infinity})
    assert.equal(R.stageAt(ev,ev.start-1,st).stage,'before');assert.ok(far(ev.start-1).every(d=>d===Infinity),'nothing before')
    // They come from beyond the spot; in the middle everyone is on the spot, within the radius.
    // (Props grow in from nothing at the spot: the puddle, the boxes.)
    cast.forEach((role,n)=>{const q=R.poseAt(ev,role,ev.start+1,out);assert.ok(!q.shown||q.size<.01||Math.hypot(q.x-ev.x,q.z-ev.z)>k.radius,kind+' '+role.role+' arrives from afar')})
    for(let s=0;s<k.len;s+=3.7){
      const t=ev.middle+s*1000
      assert.equal(R.stageAt(ev,t,st).stage,'on')
      for(const d of far(t))assert.ok(d===Infinity||d<=k.radius+1,kind+' stays at its spot ('+d.toFixed(1)+' m)')
    }
    // The end: once the leave is over nobody and nothing is on the spot; after the tail nothing is drawn at all.
    for(const t of [ev.end,ev.end+5e3,ev.end+R.tail*1000-1])for(const d of far(t))assert.ok(d>k.radius,kind+' leaves the spot clear')
    assert.equal(R.stageAt(ev,ev.end+R.tail*1000,st).stage,'over')
    assert.ok(far(ev.end+R.tail*1000).every(d=>d===Infinity))
    assert.ok(R.mustGo('over',10))
    // People face where they walk while they come.
    const walker=cast.find(r=>r.from&&r.kind!=='van')
    const p=R.poseAt(ev,walker,ev.start+2000,out),x=p.x,z=p.z,head=p.a,q=R.poseAt(ev,walker,ev.start+2500,out)
    const m=Math.hypot(q.x-x,q.z-z)
    assert.ok((Math.sin(head)*(q.x-x)+Math.cos(head)*(q.z-z))/m>.99,kind+' faces its way')
  }
})

test('nobody pops up or vanishes in sight',()=>{
  assert.equal(R.mayShow('arrive',.05,5),true,'the arrivals are still far off')
  assert.equal(R.mayShow('on',.5,30),false,'a running event close by is not drawn out of nothing')
  assert.equal(R.mayShow('on',.5,R.sight+1),true)
  assert.equal(R.mayShow('tail',.5,R.sight+1),false)
  assert.equal(R.mustGo('on',30),false);assert.equal(R.mustGo('leave',R.view+41),true)
})

test('what a player can do and what comes of it',()=>{
  assert.deepEqual(R.outcome('jaatis','buy',{money:5}),{text:R.acts.jaatis.say,money:-2,food:'kiosk:jäätis'})
  assert.equal(R.outcome('jaatis','buy',{money:1}).money,0,'no money, no ice cream')
  assert.equal(R.outcome('kolimine','help',{money:0}).money,5)
  assert.equal(R.outcome('koer','catch',{done:true}),null,'once an event')
  assert.equal(R.outcome('toru','help'),null,'the pipe is for the professionals')
  assert.equal(R.outcome('film','extra').money,4)
  assert.equal(R.outcome('muusik','tip',{money:3}).money,-1)
  assert.ok(R.disturbs(3,9,-1,10)&&!R.disturbs(3,3,-1,10)&&R.disturbs(25,0,.5,10)&&!R.disturbs(25,0,3,10))
  for(const k of R.kindIds)assert.ok(R.shouts[k]&&R.watched[k]&&R.kinds[k].line)
  assert.ok(R.rolling(3)&&!R.rolling(15))
})

test('Tõuksi Tõde prints a line about each kind now and then',()=>{
  for(const k of R.kindIds)assert.ok(filler.some(([,h])=>h.includes(R.kinds[k].line)),k)
})

test('B1982 the ground under each is asked for when it moves or a tile has changed; limbs rest far off only',async()=>{
  const {readFileSync}=await import('node:fs'),src=readFileSync(new URL('../public/street-events.js',import.meta.url),'utf8')
  const town={changes:0};let asked=0,h=1
  const ground=new Function('town','floor','return '+src.match(/function ground\(f,x,z\)\{[\s\S]*?\r?\n\}/)[0])(town,()=>(asked++,h))
  const f={x:NaN,z:NaN,y:0,built:-1}
  assert.equal(ground(f,1,2),1);assert.equal(ground(f,1,2),1);assert.equal(asked,1)
  h=2;assert.equal(ground(f,1.5,2),2);assert.equal(asked,2);h=3;town.changes++;assert.equal(ground(f,1.5,2),3)
  const [,apart,away]=src.match(/const APART=(\d+),AWAY=(\d+)/).map(Number);assert.ok(apart>=40&&away>=100)
})
