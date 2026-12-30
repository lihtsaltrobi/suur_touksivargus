// B2034: the tournament before the Viru Gate: where it stands, the show that is the same for everybody, the bouts as the
// server judges them, and the prize.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/turniir-rules.js'
import {K,towers,stubs,place,kiosk} from '../public/viru-gate-rules.js'
import {cityMinutes,cityEpoch} from '../public/clock.js'
import {tourney,skill} from '../server/turniir.mjs'
import {turniirField,turniirTick} from '../server/msg/turniir.mjs'
import {layout,reachable} from '../public/touch-rules.js'
import {streetKey} from '../public/pad-street-rules.js'
import {B} from '../public/pad-buttons.js'
import {headingTo} from '../public/facing.js'
import {caps} from '../public/earn-rules.js'

const {M,ring}=R,corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>R.world(a*ring.u,b*ring.v))
test('the ground leaves the street, the way along the flowers and the gate as they are',()=>{
  // The mapped middle of Viru street and the footway along the kiosks (OpenStreetMap), as the walkers of the town go.
  const off=([a,b],q)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return ((q.x-a[0])*(b[1]-a[1])-(q.z-a[1])*(b[0]-a[0]))/l}
  const all=[...corners,...R.watchers.map(q=>R.world(q.u,q.v)),R.world(R.herald.u,R.herald.v),...R.knights.map(k=>R.world(k.home.u,k.home.v))]
  for(const q of all){
    assert.ok(q.z>201.6+.3,'a lorry passes: '+q.z)
    assert.ok(Math.abs(off([[917.9,211.6],[974.6,205.4]],q))>1.2,'the footway is free')
    for(const t of towers)assert.ok(Math.hypot(q.x-t.x,q.z-t.z)>8)
    for(const s of stubs)for(const [x,z] of s.foot)assert.ok(Math.hypot(q.x-x,q.z-z)>8)
  }
  assert.ok(Math.hypot(ring.x-place.x,ring.z-place.z)<place.r,'where B2142 kept room for it');assert.ok(kiosk(K.len,0)[0]>ring.x+20)
  const q=R.local(...Object.values(R.world(1.2,-.7)));assert.ok(Math.abs(q.u-1.2)<1e-9&&Math.abs(q.v+.7)<1e-9)
})
test('three shows a day at their city hours, one at a time',()=>{
  for(let id=30;id<40;id++){
    const s=R.startOf(id);assert.equal(Math.round(cityMinutes(s)),R.hours[id%3]*60)
    assert.equal(R.showAt(s+5000).id,id);assert.equal(R.showAt(s-R.early*1000-10),null);assert.equal(R.nextShow(s-1).id,id)
    assert.ok(s+R.plan(id).end*1000+M.length<R.nextShow(s).start-R.early*1000,'room for bouts between')
  }
})
test('a show is the same on every page, decided, and drawn as it is judged',()=>{
  const wins=[0,0]
  for(let id=0;id<200;id++){
    const p=R.plan(id);wins[p.winner]++;assert.equal(p.score[p.winner],R.needs);assert.ok(p.score[1-p.winner]<R.needs);assert.ok(p.end<90,p.end+' s')
    assert.equal(p.beats.at(-1).i,p.winner);assert.equal(p.beats.at(-1).r,'hit')
    for(let k=1;k<p.keys.length;k++)assert.ok(p.keys[k].t>=p.keys[k-1].t,'keys in order in '+id)
    for(const b of p.beats){
      const [a,c]=[0,1].map(i=>R.sample(id,b.t+.001,i)),foot=[a,c].map(q=>R.world(q.u,q.v)),d=R.near2(...foot)
      assert.ok(Math.abs(a.u)<ring.u-.5&&Math.abs(c.u)<ring.u-.5,'inside the ropes');assert.ok(c.u-a.u>1,'not through each other')
      const from={...foot[b.i],a:headingTo(foot[b.i],foot[1-b.i])}
      assert.equal(R.meets(from,foot[1-b.i],0),b.r!=='miss'||d<=M.reach,`${id} ${b.r} at ${d.toFixed(2)} m`)
      const hurt=[a,c][1-b.i];if(b.r==='hit')assert.equal(hurt.act,'hurt');if(b.r==='block'||b.r==='parry')assert.ok(hurt.guard>.9)
      if(b.r==='miss')assert.ok(d>M.reach-.05,'a miss is seen to miss: '+d.toFixed(2))
    }
    const end=[0,1].map(i=>R.sample(id,p.over+3,i).act);assert.equal(end[p.winner],'win');assert.equal(end[1-p.winner],'kneel')
  }
  assert.ok(wins[0]>70&&wins[1]>70)
  const a=JSON.stringify(R.plan(5));for(let i=20;i<40;i++)R.plan(i);assert.equal(JSON.stringify(R.plan(5)),a,'worked out anew it is the same')
  // Nobody jumps: from one hundredth of a second to the next at most a running step.
  for(const i of [0,1])for(let t=-20,was=R.sample(5,t,i).u;t<R.plan(5).end;t+=.01){const u=R.sample(5,t,i).u;assert.ok(Math.abs(u-was)<.07,'at '+t);was=u}
})

// ---- The bouts. The clock is put where no show is near.
const quiet=R.startOf(3000)+200e3,man=(id,i,more)=>{const m=R.marks[i],q=R.world(m.u,m.v);return {id,uid:'u'+id,name:'M'+id,room:'city',health:100,...q,a:R.facing(m,R.marks[1-i]),...more}}
function pair(){const a=man(1,0),b=man(2,1),g=tourney({epoch:cityEpoch});assert.deepEqual(g.join(a,'player',quiet),{ok:true,wait:true});assert.ok(g.join(b,'player',quiet).ok);const t=quiet+M.count;g.tick(t);return {a,b,g,t}}
test('a stroke lands after its wind-up, by where both stand then',()=>{
  const {a,b,g,t}=pair()
  for(const q of [a,b])Object.assign(q,{...R.world(q===a?-.8:.8,0)})
  assert.ok(g.strike(a,t+10));assert.ok(!g.strike(a,t+200),'not twice at once');g.tick(t+10+M.windup-5);assert.equal(g.view().bout.f[1].life,M.life)
  g.tick(t+10+M.windup);assert.equal(g.view().bout.f[1].life,M.life-1);assert.equal(g.view().bout.last.r,'hit')
  Object.assign(b,R.world(3,0));assert.ok(g.strike(a,t+2000));g.tick(t+2000+M.windup);assert.equal(g.view().bout.last.r,'miss','stepped away')
  Object.assign(b,R.world(.8,0));a.a+=Math.PI;assert.ok(g.strike(a,t+4000));g.tick(t+4000+M.windup);assert.equal(g.view().bout.last.r,'miss','the back turned')
})
test('a shield held up covers, one raised in time parries, and the answer counts double',()=>{
  const {a,b,g,t}=pair();for(const q of [a,b])Object.assign(q,{...R.world(q===a?-.8:.8,0)})
  g.guard(b,true,t+100);g.strike(a,t+200);g.tick(t+200+M.windup);assert.equal(g.view().bout.last.r,'block');g.guard(b,false,t+700)
  const s=t+3000;g.strike(a,s);assert.ok(g.guard(b,true,s+M.windup-150));g.tick(s+M.windup);assert.equal(g.view().bout.last.r,'parry')
  assert.ok(!g.strike(a,s+M.windup+100),'he reels');assert.ok(g.strike(b,s+M.windup+100));g.tick(s+M.windup+100+M.quick)
  assert.deepEqual(g.view().bout.f.map(f=>f.life),[M.life-2,M.life])
  // Raised again at once it covers but does not parry; held too long it comes down.
  const u=s+6000;g.guard(b,true,u);g.guard(b,false,u+100);g.guard(b,true,u+300);g.strike(a,u+0);g.tick(u+M.windup);assert.equal(g.view().bout.last.r,'block')
  g.tick(u+300+M.hold+60);assert.equal(g.view().bout.f[1].guard,0);assert.ok(g.view().bout.f[1].tired);assert.ok(!g.guard(b,true,u+300+M.hold+200))
})
test('the loser is told once, whoever walks off loses, and nobody fights over a show or with himself',()=>{
  const {a,b,g,t}=pair();for(const q of [a,b])Object.assign(q,{...R.world(q===a?-.8:.8,0)})
  let won=null,n=0;for(let i=0;i<5;i++){g.strike(a,t+100+i*1500);for(let k=0;k<30;k++){const r=g.tick(t+100+i*1500+k*50);if(r){won=r.won;n++}}}
  assert.equal(won.id,1);assert.equal(n,1);assert.equal(g.view().bout.win,0)
  g.tick(t+100+4*1500+M.windup+M.after+2000);assert.equal(g.view().bout,null)
  const h=pair();h.g.leave(h.a,h.t+500);assert.equal(h.g.tick(h.t+550).won.id,2);assert.equal(h.g.tick(h.t+600),null)
  const f=tourney();f.join(man(1,0),'player',quiet);assert.equal(f.join(man(9,1,{uid:'u1'}),'player',quiet).error,'self')
  assert.equal(f.join(man(3,0),'knight',R.startOf(3001)-20e3).error,'show');assert.equal(f.join(man(3,0,{x:0,z:0}),'knight',quiet).error,'far');assert.equal(f.join(man(3,0,{ride:'Car'}),'knight',quiet).error,'ride')
})
test('a knight can be beaten and can win, better after each lost bout',()=>{
  let seed=11;const random=()=>(seed=seed*16807%2147483647)/2147483647
  // Somebody who only strikes when near, against one who stands still.
  const play=(g,p,now,does)=>{assert.ok(g.join(p,'knight',now).ok);for(let t=now;t<now+M.count+M.length+M.after+2000;t+=50){const r=g.tick(t),k=g.view().bout?.f[1];if(r)return {r,t};if(k&&does){p.a=headingTo(p,k);const d=R.near2(p,k);if(d>1.9){p.x+=(k.x-p.x)/d*.12;p.z+=(k.z-p.z)/d*.12}else g.strike(p,t)}}}
  let hits=0;for(let i=0;i<20;i++){const g=tourney({random}),{r}=play(g,man(1,0),quiet,true);if(r.won?.id===1)hits++}
  assert.ok(hits>=5&&hits<=19,hits+' of 20 won by striking alone')
  for(let i=0;i<5;i++){const g=tourney({random}),{r}=play(g,man(1,0),quiet,false);assert.equal(r.won.id,-1);const k=r.bout.f[1];assert.ok(R.inRing(k.x,k.z))}
  for(let l=1;l<5;l++)assert.ok(skill(l).parry>skill(l-1).parry&&skill(l).rest<skill(l-1).rest)
  assert.ok(skill(4).parry+skill(4).shield<1.15&&skill(4).rest>700)
})
test('the winner is paid by the server, once, within the hour\'s cap',()=>{
  const sent=[],paid=[],a=man(1,0),b=man(2,1),sa={},sb={},w={peers:new Map([[sa,a],[sb,b]]),turniir:tourney(),send:(s,o)=>sent.push([s,o]),some:(list,o)=>list.forEach(s=>sent.push([s,o])),money:{earn:(who,n,now,why)=>{paid.push([who,n,why]);return {cash:n}}}}
  const say=(s,p,o,now,c={})=>turniirField.turniir({turniir:o},{s,p,now,c,w})
  say(sa,a,{join:'player'},quiet);say(sb,b,{join:'player'},quiet);for(const q of [a,b])Object.assign(q,{...R.world(q===a?-.8:.8,0)})
  assert.equal(sent.at(-1)[1].turniir.bout.f.length,2);const t=quiet+M.count
  for(let i=0;i<5;i++){say(sa,a,{cut:1},t+100+i*1500);for(let k=0;k<30;k++)turniirTick(w,t+100+i*1500+k*50)}
  assert.deepEqual(paid,[['u1',R.prize,R.reason]]);assert.ok(sent.some(([s,o])=>s===sa&&o.turniir?.paid===R.prize))
  assert.equal(caps[R.reason].each,R.prize);assert.ok(caps[R.reason].hour<=300)
  // One who walks off before a stroke has landed brings the other nothing.
  paid.length=0;const u=quiet+60e3;w.turniir=tourney();say(sa,a,{join:'player'},u);say(sb,b,{join:'player'},u);say(sb,b,{leave:1},u+100);turniirTick(w,u+150);assert.deepEqual(paid,[])
})
test('a phone and a controller reach the sword, the shield and the way out',()=>{
  const s={mode:'foot',room:'',fence:true,armed:true,fists:false,weapon:'✊ Rusikad',grenades:2,drone:true,exit:'KeyX',prompt:null},l=layout(s),keys=reachable(s)
  assert.deepEqual(l.main.map(b=>b.label),['Löö','Tõrju','Hüppa']);assert.equal(l.chips.length,0);for(const k of ['fire','KeyZ','Space','KeyX'])assert.ok(keys.has(k),k)
  assert.equal(streetKey(B.right,'foot'),'KeyZ');assert.equal(streetKey(B.triangle,'foot'),'KeyF');assert.equal(streetKey(B.circle,'foot'),'KeyX')
})
