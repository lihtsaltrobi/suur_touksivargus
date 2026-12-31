// B1512: the island ferries' timetable, their way, the ramps, the fares and a car parked on the deck.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lines,ferry,fleet,run,boarding,fare,fares,toLocal,toWorld,onDeck,deckOf,onBoard,validDeck,berths,departures,nextText,landing,clock,tripKey,company,harbours,lower,raise,cityMinute} from '../public/ferry-rules.js'
import {routes} from '../public/ferry-data.js'
import {along} from '../public/ways.js'
import {validState} from '../server/state.mjs'
import {leap} from '../server/leap.mjs'

const day=Date.UTC(2026,11,18)/1000
const line=id=>lines.find(q=>q.id===id)
// The time ferry k of line q leaves its mainland quay for the m-th time after that midnight.
const leaves=(q,k,m=0)=>departures(q,0,day,20).filter(d=>d.k===k)[m].time
const near=(a,b,d=.01)=>Math.abs(a-b)<=d

test('four lines between the real harbours, with a made-up company and made-up ferry names',()=>{
  assert.deepEqual(lines.map(q=>q.ends.map(e=>harbours[e].name).join('–')),['Virtsu–Kuivastu','Rohuküla–Heltermaa','Rohuküla–Sviby','Munalaid–Kihnu'])
  assert.equal(company,'Praamipraam AS')
  const real=['piret','tõll','leiger','tiiu','ormsö','kihnu virve','regula','hiiumaa','saaremaa','muhumaa']
  for(const q of lines)for(const n of q.ships)assert.ok(!real.includes(n.toLowerCase()),n)
  // Each line starts at its mapped mainland terminal and ends at the island one.
  for(const q of lines){const r=routes[q.id];assert.ok(r.length>=2);assert.ok(Math.hypot(r[0][0]-r.at(-1)[0],r[0][1]-r.at(-1)[1])>5000,q.id)}
})
test('the timetable follows from the clock alone and repeats every period',()=>{
  for(const q of lines){
    assert.ok(near(q.period,2*(q.dock+q.sail),1e-6)&&near(q.period,q.ships.length*q.headway,1e-6),q.id)
    for(let k=0;k<q.ships.length;k++)for(const t of [day+17.3,day+4000.5,day+33333]){
      const a=ferry(q,k,t),b=ferry(q,k,t+q.period);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.1&&a.doing===b.doing&&near(b.departs-a.departs,q.period,1e-3))
    }
  }
  assert.deepEqual(fleet(day+1234),fleet(day+1234))
})
test('B2320: a ferry often enough, long enough at the quay, and not always at the same hour of the city',()=>{
  for(const q of lines){
    const big=q.id==='VK'||q.id==='RH';assert.ok(q.headway<=(big?8.2:12.5)*60,q.id+' '+q.headway);assert.ok(q.dock>=180&&q.sail<=660,q.id+' '+q.dock+' '+q.sail)
    for(const end of [0,1])for(const t of [day,day+5000,day+70000]){
      const l=departures(q,end,t,8);assert.ok(l[0].time-t<=q.headway)
      assert.ok(new Set(l.map(d=>clock(d.time))).size>=6,q.id+end+' '+l.map(d=>clock(d.time)))
    }
    // On whole minutes of the city's clock, so that the boards tell the truth to the minute.
    assert.ok(near(q.headway/cityMinute,Math.round(q.headway/cityMinute),1e-6),q.id)
  }
  // Two lines do not go by one another's clock.
  const first=lines.map(q=>clock(departures(q,0,day+3000,1)[0].time));assert.equal(new Set(first).size,first.length,first.join())
})
test('a crossing takes its sailing time at about real speed, along the mapped way',()=>{
  for(const q of lines){
    // B2320: out at sea much faster than a real one, but slowly by the harbours: a kilometre off no more than 18 knots.
    assert.ok(q.cruise>25&&q.cruise<70,q.id+' '+q.cruise)
    for(let e=0;e<q.sail/2;e++){const r=run(q,e);if(r.s<900)assert.ok(r.speed<=9.3,q.id+' '+r.s+' '+r.speed)}
    assert.ok(near(run(q,0).s,0)&&near(run(q,q.sail).s,q.span,1e-6)&&near(run(q,q.sail/2).speed,q.cruise,.01))
    let before=-1
    for(let e=0;e<=q.sail;e+=q.sail/200){const s=run(q,e).s;assert.ok(s>=before-1e-9);before=s}
    for(let k=0;k<q.ships.length;k++){
      const t0=leaves(q,k)
      assert.equal(ferry(q,k,t0-1).doing,'kai');assert.equal(ferry(q,k,t0+1).doing,'merel')
      assert.equal(ferry(q,k,t0+q.sail-1).doing,'merel');assert.equal(ferry(q,k,t0+q.sail+1).doing,'kai')
      // Never far from the mapped way: at most the 40 m it keeps to its own side, and the curve smoothing.
      for(let e=0;e<q.sail;e+=20){
        const s=ferry(q,k,t0+e),{line}=q.way
        let best=1e9;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],c=line[i][0]-a,d=line[i][1]-b,f=Math.max(0,Math.min(1,((s.x-a)*c+(s.z-b)*d)/(c*c+d*d||1)));best=Math.min(best,Math.hypot(a+c*f-s.x,b+d*f-s.z))}
        assert.ok(best<q.keep+15,q.id+k+' '+e+' '+best)
      }
      // Back the same way in the same time, stern first: a double-ended ferry does not turn.
      const out=ferry(q,k,t0+200),back=ferry(q,k,t0+q.sail+q.dock+q.sail-200)
      assert.ok(Math.abs(Math.atan2(Math.sin(out.a-back.a),Math.cos(out.a-back.a)))<.6,q.id)
      assert.ok(out.dir===1&&back.dir===-1&&out.speed>0&&back.speed<0)
    }
  }
})
test('no two ferries ever come close or lie at one quay',()=>{
  // Whole turns of all lines together: the hulls as circles along their length.
  const hull=s=>{const n=Math.round(s.length/s.beam);return Array.from({length:n},(_,i)=>{const p=toWorld(s,((i+.5)/n-.5)*(s.length-s.beam),0);return [p.x,p.z]})}
  for(let t=day;t<day+3000;t+=4){
    const all=fleet(t),at=new Set()
    for(const s of all)if(s.doing==='kai'){const key=s.line+':'+s.at;assert.ok(!at.has(key),key);at.add(key)}
    for(let i=0;i<all.length;i++)for(let j=0;j<i;j++){
      const a=all[i],b=all[j];if(Math.hypot(a.x-b.x,a.z-b.z)>220)continue
      for(const p of hull(a))for(const q of hull(b))assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])>(a.beam+b.beam)/2+15,a.name+' '+b.name+' '+(t-day))
    }
  }
})
test('the ferry lies at its quay with the ramp down only between arriving and leaving',()=>{
  for(const q of lines)for(let k=0;k<q.ships.length;k++){
    const t0=leaves(q,k)
    for(const [end,dep] of [[0,t0],[1,t0+q.sail+q.dock]]){
      const arrived=dep-q.dock
      assert.equal(ferry(q,k,arrived+.5).ramps[end]<.1,true)
      assert.equal(boarding(ferry(q,k,arrived+1),end),false)
      assert.equal(boarding(ferry(q,k,arrived+lower+1),end),true)
      assert.equal(boarding(ferry(q,k,dep-raise-1),end),true)
      assert.equal(boarding(ferry(q,k,dep-raise+1),end),false)
      assert.equal(boarding(ferry(q,k,dep-raise+1),1-end),false)
      assert.equal(ferry(q,k,dep-2).ramps[end],0)
      const s=ferry(q,k,dep-60);assert.ok(s.doing==='kai'&&s.at===end&&near(s.leaves,60,1e-6)&&s.speed===0)
      assert.ok(near(s.departs,dep,1e-3))
    }
    // Never at sea.
    for(let e=0;e<q.sail;e+=37){const s=ferry(q,k,t0+e);assert.ok(!boarding(s,0)&&!boarding(s,1)&&s.ramps.every(r=>r===0))}
  }
})
test('each berth is at its mapped terminal and the ferry lies with its end at the quay',()=>{
  // The mapped ferry terminals (OpenStreetMap amenity=ferry_terminal, or the end of the mapped ferry way).
  const terminals={VK:[[-70271,96300],[-76901,96461]],RH:[[-74927,59343],[-96588,63571]],RS:[[-74817,59530],[-81200,52160]],MK:[[-34749,134931],[-40493,144743]]}
  assert.equal(berths.length,8)
  for(const b of berths){
    const [x,z]=terminals[lines[b.line].id][b.end],shift=Math.abs(harbours[b.harbour].shift)
    assert.ok(Math.hypot(b.x-x,b.z-z)<shift+10&&!shift,b.harbour+' '+b.line)
    const q=lines[b.line],s=ferry(q,0,leaves(q,0)+(b.end?q.sail+q.dock:0)-100),{u,v}=toLocal(s,b.x,b.z)
    assert.ok(s.doing==='kai'&&s.at===b.end)
    assert.ok(Math.abs(Math.abs(u)-q.length/2)<2.5&&Math.abs(v)<3,b.harbour+' '+u+' '+v)
    // One lands behind the ramp, on the quay side.
    const o=landing(q,b.end),l=toLocal(s,o.x,o.z)
    assert.ok(Math.abs(l.u)>q.length/2+10)
    // The server grants the jump there (server.mjs landings), for the player and the vehicles beside.
    for(let slot=1;slot<4;slot++){const k=landing(q,b.end,slot);assert.ok(Math.hypot(k.x-o.x,k.z-o.z)<leap.land)}
  }
})
test('the boards tell the next departures by the city clock (B2261)',()=>{
  const t=day+36300
  for(const r of lines)for(const end of [0,1]){
    const list=departures(r,end,t,4)
    assert.equal(nextText(r,end,t),'Järgmine praam '+harbours[r.ends[1-end]].to+' '+clock(list[0].time))
    // A listed departure is the moment that ferry leaves.
    for(const d of list){const k=r.ships.indexOf(d.name),before=ferry(r,k,d.time-1),after=ferry(r,k,d.time+1)
      assert.ok(before.doing==='kai'&&before.at===end&&after.doing==='merel'&&after.from===end,r.id+' '+clock(d.time))}
  }
  assert.equal(harbours.heltermaa.to,'Heltermaale');assert.equal(harbours.rohukyla.to,'Rohukülla')
})
test('a ticket costs €3 on foot and €10 with a vehicle, once per trip',()=>{
  assert.deepEqual(fares,{foot:3,car:10})
  assert.equal(fare(false),3);assert.equal(fare(true),10)
  const q=line('MK'),t0=leaves(q,0)
  assert.equal(tripKey(ferry(q,0,t0-100)),tripKey(ferry(q,0,t0+200)))
  assert.notEqual(tripKey(ferry(q,0,t0+200)),tripKey(ferry(q,0,t0+q.sail+q.dock+200)))
})
test('a car parked on the deck stays where it was parked, all the way across and back',()=>{
  for(const q of lines){
    const t0=leaves(q,0),s=ferry(q,0,t0-120),spot=toWorld(s,q.length*.3,-q.beam*.25),a=s.a+.3
    const d=deckOf(spot.x,spot.z,a,t0-120)
    assert.ok(d&&validDeck(d),q.id)
    assert.deepEqual(d.slice(0,2),[q.i,0])
    for(const e of [0,60,q.sail/2,q.sail-1,q.sail+q.dock/2,q.sail*1.5+q.dock]){
      const t=t0+e,o=onBoard(d,t),now=ferry(q,0,t),l=toLocal(now,o.x,o.z)
      assert.ok(near(l.u,q.length*.3,.02)&&near(l.v,-q.beam*.25,.02)&&onDeck(now,o.x,o.z),q.id+' '+e)
      assert.ok(near(Math.atan2(Math.sin(o.a-now.a-.3),Math.cos(o.a-now.a-.3)),0,.002))
    }
    // Half way across it is far out at sea, not at the quay where it was left.
    const mid=onBoard(d,t0+q.sail/2);assert.ok(Math.hypot(mid.x-spot.x,mid.z-spot.z)>2000)
  }
  // Off the deck, on the quay, it is on no ferry.
  const b=berths[0];assert.equal(deckOf(b.shore[0],b.shore[1],0,leaves(lines[0],0)-100),null)
})
test('the server takes a deck place only on a real ferry and within its deck',()=>{
  const ride={type:'Car',id:'p1',x:-70300,z:96200,a:1,deck:[0,1,10,-3,.5]}
  assert.ok(validState('city',{'ride:p1':ride}))
  for(const deck of [[9,0,0,0,0],[0,3,0,0,0],[0,0,80,0,0],[0,0,0,11,0],[0,0,0,0,NaN],[0,0,0,0],'x',[0.5,0,0,0,0]])
    assert.ok(!validState('city',{'ride:p1':{...ride,deck}}),JSON.stringify(deck))
})
test('a way is followed from its mainland end',()=>{
  for(const q of lines){const [x,z]=along(q.way,60);assert.ok(Math.hypot(x-routes[q.id][0][0],z-routes[q.id][0][1])<3,q.id)}
})
