// B1192 (M125): traffic jams form by themselves (jams-rules.js, jams.js, road-art.js, spacing.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roadClass,density,rush,day,need,rushCars,gate,follow,react,stuck,S0,signalled,leading,phaseOf,light,CYCLE,AMBER,CLEAR,GO,
  stopLines,queueStep,close,NEAR,FAR,capacity,inflow,SAT,halted,HALT,VISIT,impatientGap,IMPATIENT,offsetOf} from '../public/jams-rules.js'
import {clearance,ahead,detour} from '../public/spacing.js'
import {network} from '../public/traffic.js'

const h=(hh,mm=0)=>hh*60+mm
const cars=(cls,minutes,weekend=false,n=2000)=>{
  let out=0
  for(let s=0;s<n;s++)for(let k=0;k<=rushCars(cls);k++)if(need(s,k)<density(minutes,cls,weekend))out++
  return out/n
}

test('main roads by name, arterials by noise, the rest streets',()=>{
  assert.equal(roadClass({name:'Pärnu mnt',noise:60}),'main')
  for(const name of ['Tartu mnt','Narva mnt','Peterburi tee','Paldiski mnt','Laagna tee'])assert.equal(roadClass({name}),'main')
  assert.equal(roadClass({name:'Gonsiori',noise:70}),'arterial')
  assert.equal(roadClass({name:'Tatari',noise:62}),'street')
  assert.equal(roadClass(undefined),'street')
})

test('rush hour on a main road brings far more cars than the night, and more than a side street',()=>{
  const rushMain=cars('main',h(8,15)),nightMain=cars('main',h(3)),noonMain=cars('main',h(12)),eveMain=cars('main',h(17,30))
  const rushStreet=cars('street',h(8,15)),nightStreet=cars('street',h(3))
  assert.ok(rushMain>5.4&&rushMain<=6,'rush main '+rushMain)
  assert.ok(nightMain<.25,'night main '+nightMain)
  assert.ok(rushMain>nightMain*10&&eveMain>noonMain*2.5&&rushMain>noonMain*2.5)
  assert.ok(rushStreet<1.2&&nightStreet<.25&&rushMain>rushStreet*2)
  assert.ok(cars('arterial',h(8,15))>cars('street',h(8,15))+.6)
  // The weekend rush is a small one.
  assert.ok(cars('main',h(8,15),true)<rushMain*.6)
  // The rush fills from 7:00 and is gone by 10:00 and 19:00.
  assert.equal(rush(h(6,50)),0);assert.equal(rush(h(8)),1);assert.equal(rush(h(10,5)),0);assert.equal(rush(h(17)),1);assert.equal(rush(h(19,5)),0)
  assert.ok(rush(h(7,15))>0&&rush(h(7,15))<1&&day(h(3))<.25)
  // Seeded: the same for every player.
  assert.equal(need(123,1),need(123,1));assert.ok(need(5,0)<1&&need(5,2)>=2)
})

test('the rush hour cars come out only near the player, with a margin so they do not flicker',()=>{
  assert.equal(close(NEAR-1,false),true);assert.equal(close(NEAR+1,false),false)
  assert.equal(close(FAR-1,true),true);assert.equal(close(FAR+1,true),false)
  assert.match(readFileSync(new URL('../public/jams.js',import.meta.url),'utf8'),/close\(Math\.hypot\(car\.home\.x-px,car\.home\.z-pz\),car\.on\)/)
})

test('the cap keeps out those that need it most',()=>{
  assert.equal(gate([.1,.5,2],5),1)
  const r=Array.from({length:300},(_,i)=>i/300)
  const scale=gate(r,100)
  assert.equal(r.filter(x=>x<scale).length,100)
})

test('lights: the two phases are never green together, with amber and all red between',()=>{
  for(const off of [0,17,40])for(const split of [.55,.6])for(let t=1e9;t<1e9+CYCLE*3;t+=.25){
    const a=light(t,0,off,split),b=light(t,1,off,split)
    assert.ok(!(a!=='red'&&b!=='red'),`${t} ${a} ${b}`)
  }
  let green=[0,0],amber=0
  for(let t=0;t<CYCLE;t+=.5){for(const p of [0,1])if(light(t,p,0,.6)==='green')green[p]+=.5;if(light(t,0,0,.6)==='amber')amber+=.5}
  assert.ok(green[0]>green[1]&&Math.abs(green[0]-(.6*CYCLE-AMBER-CLEAR))<=.5&&amber===AMBER,JSON.stringify({green,amber}))
  assert.equal(offsetOf('Pärnu mnt'),offsetOf('Pärnu mnt'))
})

test('which junctions have lights, and their stop lines on the incoming lanes only',()=>{
  const arm=(dx,dz,width,cls,noise)=>({dx,dz,width,cls,noise})
  assert.equal(signalled([arm(1,0,14,'main'),arm(-1,0,14,'main'),arm(0,1,7,'street',65)]),true)
  assert.equal(signalled([arm(1,0,14,'main'),arm(-1,0,14,'main'),arm(0,1,5.5,'street',65)]),false) // a residential side street
  assert.equal(signalled([arm(1,0,14,'main'),arm(-1,0,14,'main'),arm(0,1,7,'street',50)]),false) // a quiet one
  assert.equal(signalled([arm(1,0,7,'street',70),arm(-1,0,7,'street'),arm(0,1,7,'street',70)]),false)
  const arms=[arm(1,0,14,'main'),arm(0,1,7,'arterial'),arm(-1,0,14,'main')]
  assert.equal(leading(arms),arms[0]);assert.equal(phaseOf(arms[2],arms[0]),0);assert.equal(phaseOf(arms[1],arms[0]),1)
  // Pärnu mnt north–south, two lanes each way, crossed by a 7 m street; a one-way street leaves to the east.
  const main={line:[[0,-200],[0,0],[0,200]],width:14,lanes:4,name:'Pärnu mnt',noise:72}
  const west={line:[[-150,0],[0,0]],width:7,name:'Tatari',noise:66}
  const out={line:[[0,0],[150,0]],width:7,oneway:true,name:'Väike',noise:66}
  const [s]=stopLines(network([main,west,out]))
  assert.ok(s&&s.x===0&&s.z===0&&s.name==='Pärnu mnt')
  // Two arms of Pärnu mnt with two lanes each, the street from the west with one; none on the one-way out.
  const pts=s.arms.flatMap(a=>a.points.map(p=>({...p,phase:a.phase})))
  assert.equal(s.arms.length,3);assert.equal(pts.length,5)
  assert.ok(pts.every(p=>p.x<=0||p.phase===0),'nothing on the one-way out east')
  const north=pts.filter(p=>p.phase===0&&p.z<-1),south=pts.filter(p=>p.phase===0&&p.z>1)
  // Traffic from the north (+z heading) keeps to the right, which is -x; from the south to +x.
  assert.ok(north.length===2&&north.every(p=>p.x<0&&p.phase===0),JSON.stringify(north))
  assert.ok(south.length===2&&south.every(p=>p.x>0&&p.phase===0),JSON.stringify(south))
  const w=pts.find(p=>p.phase===1);assert.ok(w.x<-5&&w.z>0,'west arm, on its right (south) half: '+JSON.stringify(w))
})

// A lane of cars along -z (yaw 0) towards a stop line at z=-60, red for the first 40 s, then green. Each step runs
// clearance() and follow() as road-art.js does, on start-of-step positions as spacing.js trafficObstacles gives them.
function platoon(n=14,dt=1/30,seconds=110){
  const line={x:0,y:0,z:-60,stop:GO.red}
  const list=Array.from({length:n},(_,i)=>({x:0,y:0,z:i*14,v:7,ride:true,flow:true,state:{wait:0},delay:react(i),queued:false,start:null}))
  let minGap=Infinity,mostQueued=0
  for(let t=0;t<seconds;t+=dt){
    const red=t<40,obstacles=list.map(c=>({x:c.x,y:0,z:c.z,ride:true,flow:true,v:c.v,queued:c.queued,a:0}))
    if(red)obstacles.push(line)
    for(const c of list){
      const gap=clearance(c,0,false,obstacles),by=ahead.p
      c.queued=stuck(gap,c.v)&&!!by&&(by.stop!==undefined||!!by.queued)
      const was=c.v
      c.v=follow(c.state,c.v,dt,gap,by&&by.flow&&by.v||0,7,c.delay)
      if(!red&&c.start===null&&was<.2&&c.v>=.2)c.start=t
    }
    for(const c of list)c.z-=c.v*dt
    for(let i=1;i<n;i++)minGap=Math.min(minGap,list[i].z-list[i-1].z)
    mostQueued=Math.max(mostQueued,list.filter(c=>c.queued).length)
  }
  return {list,minGap,mostQueued}
}

test('car following: a queue forms at red, nobody drives through the one ahead, and it sets off in a wave',()=>{
  const {list,minGap,mostQueued}=platoon()
  assert.ok(minGap>4.4+S0*.5,'bumpers never touch: '+minGap.toFixed(2))
  assert.ok(mostQueued>=10,'a long queue at the red light: '+mostQueued)
  // Every car set off after the one ahead of it, each a reaction time later at least.
  for(let i=1;i<list.length;i++)assert.ok(list[i].start>=list[i-1].start+.5,`car ${i} starts ${list[i].start} after ${list[i-1].start}`)
  // And the queue melts: all are past the line and moving again.
  assert.ok(list.every(c=>c.z<-60&&c.v>3),JSON.stringify(list.map(c=>[c.z|0,c.v.toFixed(1)])))
})

test('follow: free road to its own speed gently, a hard stop for a standing car, never past the gap',()=>{
  const s={wait:0};let v=0
  for(let i=0;i<20;i++)v=follow(s,v,1/30,Infinity,0,7,.8)
  assert.equal(v,0,'reaction delay first')
  for(let i=0;i<30;i++)v=follow(s,v,1/30,Infinity,0,7,.8)
  assert.ok(v>0&&v<1.6,'gentle start: '+v)
  for(let i=0;i<900;i++)v=follow(s,v,1/30,Infinity,0,7,.8)
  assert.ok(v>6.8&&v<=7)
  assert.ok(follow({wait:0},7,1/30,.1,0)<=.1*30)
  assert.equal(follow({wait:0},7,1/30,0,0),0)
  assert.ok(react(1)>=.6&&react(1)<=1.4&&react(1)===react(1))
})

test('a queue at a light grows while more come than it lets through, and melts away after the rush',()=>{
  const split=.55,cap=capacity(split)
  assert.ok(cap>.2&&cap<SAT*split)
  const rushIn=inflow(h(8,15),'main'),nightIn=inflow(h(3),'main')
  assert.ok(rushIn>cap,`rush inflow ${rushIn} over capacity ${cap}`);assert.ok(nightIn<cap*.3)
  let q=0,t=0;const ends=[]
  const run=(seconds,rate)=>{for(const end=t+seconds;t<end;t+=.5){q=queueStep(q,rate,light(t,0,0,split)==='green',.5);ends.push(q)}}
  run(CYCLE*10,rushIn)
  const peak=q
  assert.ok(peak>8,'the queue spills back: '+peak.toFixed(1))
  let cycles=[];for(let c=1;c<=10;c++)cycles.push(ends[c*CYCLE*2-1])
  assert.ok(cycles.every((v,i)=>!i||v>cycles[i-1]),'grows cycle by cycle '+cycles.map(v=>v.toFixed(1)))
  run(CYCLE*12,nightIn)
  assert.ok(q<1,'gone after the rush: '+q.toFixed(2))
  assert.equal(queueStep(3,0,true,1),2.5);assert.equal(queueStep(0,0,true,1),0)
})

test('a stop line holds only those still before it, and nobody goes round a queue',()=>{
  const me={x:0,y:0,z:0}
  assert.ok(Math.abs(clearance(me,0,false,[{x:0,y:0,z:-12,stop:GO.red}])-8.75)<1e-9)
  assert.equal(ahead.p?.stop,GO.red)
  assert.equal(clearance(me,0,false,[{x:0,y:0,z:-2,stop:GO.red}]),Infinity,'already over the line')
  assert.equal(clearance(me,0,false,[{x:0,y:0,z:-9,stop:GO.amber}]),Infinity,'too close to stop at amber')
  assert.ok(clearance(me,0,false,[{x:0,y:0,z:-13,stop:GO.amber}])<13)
  // A car stuck behind one that waits in a queue stays in line; behind a van that stopped, it goes round.
  // B2136: and behind one that only waits, for a person or for another car.
  const go=(queued,rests=true)=>{
    const round=detour(4),lane={x:0,y:0,z:0},obstacles=[{x:0,y:0,z:-7,ride:true,flow:true,queued,rests}]
    let to=null;for(let i=0;i<200&&to==null;i++)to=round.aim(1/30,lane,0,0,0,obstacles,()=>true)
    return to
  }
  assert.equal(go(true),null);assert.notEqual(go(false),null);assert.equal(go(false,false),null)
})

test('a delivery van stops now and then; a long wait makes horns',()=>{
  let vans=0,time=0
  for(let s=0;s<800;s++){let any=false;for(let t=0;t<VISIT;t+=1)if(halted(s,t)){time++;any=true}if(any)vans++}
  assert.ok(vans>140&&vans<260,'one van in four: '+vans)
  assert.ok(Math.abs(time/vans-HALT)<=1.5)
  assert.ok(impatientGap(3)<11&&IMPATIENT>=15)
})

test('wired: road-art.js follows, gates and stops at the lights; city.js puts the lights up',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const art=read('road-art.js')
  assert.match(art,/t\.signals=yield\* stopping\(streets/)
  assert.match(art,/car\.speed=follow\(follower,car\.speed,dt,gap/)
  assert.match(art,/need:police\|\|mupo\?null:needOf\(seed,k\)/)
  assert.match(art,/if\(!walk&&car\.on===false\)/)
  assert.match(read('city.js'),/jams\(tiles,time,x,z,obstacles,watched,boxes,here\)/)
  assert.match(read('spacing.js'),/if\(!by\|\|by\.p\.queued/)
})
