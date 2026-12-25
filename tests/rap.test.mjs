// B1654: the rap battle in front of Linnahall: the verses (rhymes, beat, clean of digits), the clock, the crowd's vote, the
// answers on the stage, the place, the sounds and what the server keeps.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/rap-rules.js'
import {battles,jabs,host,shouts,voiced,people,barSeconds,clips} from '../public/rap-lines.js'
import {beat,spoken} from '../public/rap-sound.js'
import {cityEpoch,dayMs} from '../public/clock.js'
import {rapKeeper} from '../server/rap.mjs'
import {rapField,rapTick,GAME} from '../server/msg/rap.mjs'
import {capOf} from '../public/earn-rules.js'
import {games} from '../public/scores-rules.js'
import {regulars} from '../public/concert-calendar.js'
import {voiceId} from '../public/voice-rules.js'
import {readFileSync} from 'node:fs'

const at=(id,t)=>R.startOf(id,cityEpoch)+t*1000
const pairs=[...battles.flatMap(b=>b.turns.flatMap(t=>[0,2,4,6].map(i=>[t[i],t[i+1]]))),...Object.values(jabs).flat().map(j=>j.lines)]

test('the verses: four battles, three turns of eight lines each, every pair rhymes and no pair comes twice',()=>{
  assert.ok(battles.length>=4);assert.ok(battles.some(b=>b.first==='k')&&battles.some(b=>b.first==='t'))
  for(const b of battles){assert.equal(b.turns.length,6);for(const t of b.turns)assert.equal(t.length,8)}
  for(const [a,b] of pairs)assert.ok(R.rhymes(a,b),a+' | '+b)
  const all=pairs.flat();assert.equal(new Set(all).size,all.length)
  for(const l of [...all,...voiced.map(v=>v.text)])assert.ok(!/\d/.test(l)&&l.length<=80,l)
})
test('the lines fit the bar: ten to fourteen syllables, the rhyme on the fourth beat, stresses mostly on beats',()=>{
  for(const [a,b] of pairs)for(const [l,o] of [[a,b],[b,a]]){
    const n=R.syllables(l).length,f=R.flow(l,o);assert.ok(n>=10&&n<=14,n+' '+l)
    assert.equal(f.steps.length,n,l);assert.ok(f.cost<.8,f.cost+' '+l);assert.ok(f.steps.includes(12),l)
    assert.ok(f.steps.every((s,i)=>s>=-3&&s<16&&(!i||s>f.steps[i-1])),l)
  }
  assert.deepEqual(['saia','jõua','Raplamaa','trahv','tõuks'].map(w=>R.syllables(w).length),[2,2,3,1,1])
  assert.equal(R.rhyme('roheline maja','suur saja'),'aja');assert.equal(R.rhyme('oma maja','teine maja'),'','the same word is no rhyme')
})
test('the answers: one rhymes and answers, one only rhymes, one only answers, one neither',()=>{
  for(const list of Object.values(jabs)){assert.ok(list.length>=6);for(const j of list){
    assert.deepEqual(j.picks.map(p=>p.slice(0,2)),['2 ','r ','t ','0 '])
    for(const p of j.picks)assert.equal(j.lines.some(l=>R.rhymes(l,p.slice(2))),'2r'.includes(p[0]),p)
  }}
})
test('the clock: 15.00 and 21.00 of the city day, another battle each time, all the same for everybody',()=>{
  for(let id=0;id<40;id++){
    const m=R.moment(at(id,10),cityEpoch);if(at(id,0)<cityEpoch)continue
    assert.equal(m.id,id);assert.ok(Math.abs(m.t-10)<.01)
    assert.equal(((at(id,0)-cityEpoch)/dayMs*24+12)%24,R.hours[id%2])
    assert.notEqual(R.battleOf(id),R.battleOf(id+1));assert.equal(R.moment(at(id,R.endOf()+5),cityEpoch),null)
    assert.equal(R.nextStart(at(id,-5),cityEpoch),at(id,0))
  }
  assert.equal(new Set(Array.from({length:8},(_,i)=>R.battleOf(i*2+1))).size,4,'the evenings differ too')
  assert.ok(R.endOf(R.lastStep+6)+R.early<(R.hours[1]-R.hours[0])/24*dayMs/1000)
})
test('the script: every line on a bar, one after another, all of both told; the stage after',()=>{
  for(let id=1;id<9;id++){
    const p=R.plan(id),b=battles[R.battleOf(id)]
    assert.deepEqual(p.lines.filter(l=>l.kind==='rap').map(l=>l.text),b.turns.flat())
    p.lines.forEach((l,i)=>{const bars=l.at/R.bar;assert.ok(Math.abs(bars-Math.round(bars))<1e-6);if(i)assert.ok(l.at>=p.lines[i-1].at+p.lines[i-1].long-1e-6)})
    assert.ok(p.lines.at(-1).at+p.lines.at(-1).long<=R.times.won+1e-6);assert.equal(p.turns.length,6)
    assert.equal(p.lines.find(l=>l.line===1).both,b.turns[0][0]+'\n'+b.turns[0][1])
  }
  assert.ok(R.calling(1,R.times.free+1)&&!R.calling(1,R.times.free-1)&&!R.calling(1,R.lastStep+1))
})
test('the vote: seventeen in the crowd, never a tie, a player counts twice',()=>{
  assert.equal(R.crowd.length,17);let k=0
  for(let id=0;id<60;id++){
    const h=R.hands(id);assert.equal(h.k+h.t,17);if(R.winner(id)==='k')k++
    assert.equal(R.crowd.filter((_,i)=>R.handUp(id,i,'k')).length,h.k);assert.equal(R.crowd.filter((_,i)=>R.handUp(id,i,'t')).length,h.t)
    const v=R.hands(id,{k:2,t:1});assert.equal(v.k-h.k,4);assert.notEqual(v.k,v.t)
  }
  assert.ok(k>15&&k<45,k+' of 60')
})
test('on the stage: three different jabs, points for the answers, the best answers win',()=>{
  for(let id=0;id<12;id++)for(let n=0;n<3;n++){
    const d=R.duel(id,n);assert.equal(new Set(d.rounds.map(q=>q.lines[0])).size,3)
    const best=d.rounds.map(q=>q.picks.findIndex(p=>p.kind==='2')),worst=d.rounds.map(q=>q.picks.findIndex(p=>p.kind==='0'))
    assert.equal(R.points(id,n,best),6);assert.equal(R.points(id,n,worst),0);assert.equal(R.points(id,n,[null,null,null]),0)
    const lines=R.guestLines(id,{n,from:300,picks:best});assert.equal(lines.filter(l=>l.who==='g').length,3)
    lines.forEach((l,i)=>i&&assert.ok(l.at>=lines[i-1].at+lines[i-1].long-1e-6));assert.ok(lines.at(-1).at+lines.at(-1).long<=300+R.guestSeconds+1e-6);assert.ok(lines.at(-1).won)
  }
  assert.ok(R.guestWins(4)&&!R.guestWins(3));assert.ok(new Set(Array.from({length:12},(_,i)=>R.duel(i,0).rounds[0].picks.findIndex(p=>p.kind==='2'))).size>2,'the good one is not always at the same place')
})
test('the place: nobody in another, a lane to the steps, off the house and the parking lane; everybody walks in and out',()=>{
  const all=[...R.crowd,...Object.values(R.stand),...R.speakers]
  all.forEach((a,i)=>all.slice(i+1).forEach(b=>assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.75)))
  assert.ok(R.crowd.every(q=>q.z>R.deck.step.z+.5&&Math.abs(q.x)>.6))
  for(const q of [...all,R.poster]){const o=R.site.world(q.x,q.z);assert.ok(o.z<-838.6&&o.z>-852.6,JSON.stringify(o))}
  for(let i=0;i<20;i++){
    const spot=R.crowd[i%17],end=R.endOf()
    assert.equal(R.walk(spot,i,-R.early-1,end),null);assert.equal(R.walk(spot,i,0,end).walks,false,'there at the start '+i)
    let was=null
    for(let t=-R.early;t<0;t+=.1){const q=R.walk(spot,i,t,end);if(q&&was)assert.ok(Math.hypot(q.x-was.x,q.z-was.z)<.2);was=q}
    assert.ok(R.walk(spot,i,end-R.leaving-.1,end).walks===false);assert.equal(R.walk(spot,i,end,end),null,'gone at the end')
  }
})
test('the beat and the wordless voices: notes in every bar, syllables on their steps, short enough',()=>{
  for(let b=0;b<4;b++){const n=Array.from({length:64},(_,k)=>beat(b,k)).flat();for(const v of ['kick','snare','hat','bass','keys'])assert.ok(n.some(e=>e.v===v));assert.ok(n.every(e=>e.g>0&&e.g<1))}
  const l=R.plan(1).lines.find(l=>l.kind==='rap'),s=spoken(l,110);assert.equal(s.length,R.syllables(l.text).length)
  assert.ok(s.every(q=>q.v.length===2&&q.v2.length===2&&q.d>0&&q.at+q.d<R.bar+.2))
  assert.ok(s.some(q=>Math.abs(q.at-12*R.step)<1e-9))
})
test('the recorder\'s list holds every line once, with the voice and the bar it has to fit',()=>{
  const rows=JSON.parse(readFileSync(new URL('../voice/lines.json',import.meta.url)));const list=Array.isArray(rows)?rows:rows.lines
  const by=new Map(list.map(r=>[r.id,r]));for(const v of voiced){const r=by.get(voiceId(v.text));assert.ok(r,v.text);if(v.long&&r.speaker.startsWith('rap:'))assert.ok(r.long===v.long&&r.voice===v.voice)}
  assert.ok(Math.abs(barSeconds-R.bar)<1e-9);assert.equal(clips,false,'the rappers stay text until a recording is heard to fit')
  assert.ok(new Set(Object.values(people).map(p=>p.voice)).size===3&&host.open.length===4&&shouts.length>=10)
})
test('the server: votes once, one on the stage at a time, answers in their time, pay once a show',()=>{
  const rap=rapKeeper(),id=2*400+1,sent=[],all=[],paid=[],board=new Map()
  const mk=(uid,n)=>({p:{id:n,uid,name:uid,room:'city',x:R.site.x,y:-8,z:R.site.z+2},s:{uid},c:{}})
  const a=mk('u1',1),b=mk('u2',2),w={rap,peers:new Map([[a.s,a.p],[b.s,b.p]]),send:(s,m)=>sent.push([s.uid,m]),all:m=>all.push(m),
    money:{earn:(uid,n,now,why)=>{paid.push([uid,n,why]);return {cash:n}}},scores:{view:(g,uid)=>({mine:board.has(uid)?{value:board.get(uid)}:null}),put:(g,uid,name,v)=>{assert.equal(g,GAME);board.set(uid,v);return {}},firsts:()=>({})}}
  const ask=(q,o,t)=>{sent.length=0;q.c.nextRap=0;rapField.rap({rap:o},{s:q.s,p:q.p,now:at(id,t),c:q.c,w});return sent.map(x=>x[1].rap).filter(Boolean).at(-1)}
  for(const bad of [null,3,{},{vote:'x'}])ask(a,bad,R.times.vote+1)
  assert.match(ask(a,{vote:'k'},20).error,/ei hääletata/);assert.equal(ask(a,{vote:'k'},R.times.vote+1),undefined);assert.match(ask(a,{vote:'t'},R.times.vote+2).error,/juba/)
  ask(b,{vote:'k'},R.times.vote+3);assert.deepEqual(rap.view(at(id,R.times.vote+4)).votes,{k:2,t:0})
  assert.match(ask(a,{step:1},R.times.won).error,/vaba/);a.p.x+=40;assert.ok(ask(a,{step:1},R.times.free+2).error);a.p.x-=40
  assert.ok(ask(a,{step:1},R.times.free+2).up);assert.match(ask(b,{step:1},R.times.free+3).error,/hõivatud/)
  const st=rap.view(at(id,R.times.free+3)).stage,best=R.duel(id,0).rounds.map(q=>q.picks.findIndex(p=>p.kind==='2'))
  assert.ok(st.from>R.times.free+2&&st.id===1);assert.ok(!JSON.stringify(all).includes('u1'),'no identity goes out')
  best.forEach((k,r)=>{const f=R.window(r);assert.ok(ask(a,{pick:k,round:r},st.from+f.from-2).error);assert.equal(ask(a,{pick:k,round:r},st.from+f.from+1),undefined);assert.ok(ask(a,{pick:k,round:r},st.from+f.from+2).error,'once')})
  sent.length=0;rapTick(w,at(id,st.from+R.guest.won*R.bar+.1));rapTick(w,at(id,st.from+R.guest.won*R.bar+.6))
  const done=sent.map(x=>x[1].rap?.done).filter(Boolean);assert.deepEqual(done,[{won:true,hands:16,wins:1,paid:R.pay.win}]);assert.deepEqual(paid,[['u1',R.pay.win,'rap']])
  rapTick(w,at(id,st.from+R.guestSeconds+.1));assert.equal(rap.view(at(id,st.from+R.guestSeconds+.2)).stage,null)
  const t2=st.from+R.guestSeconds+1;assert.match(ask(a,{step:1},t2).error,/juba/)
  if(t2<R.lastStep){assert.ok(ask(b,{step:1},t2).up);b.p.x+=30;rapTick(w,at(id,t2+3));assert.equal(rap.view(at(id,t2+3)).stage,null,'walking off gives the stage free');assert.equal(paid.length,1)}
  assert.deepEqual(rap.view(at(id+1,5)).votes,{k:0,t:0},'a new show');assert.ok(ask(a,{step:1},5).error)
})
test('known to the lists: the caps, the board, the phone\'s events',()=>{
  const c=capOf('rap');assert.ok(c.each>=R.pay.win&&c.hour>=2*R.pay.win);assert.ok(games.rap.server)
  const r=regulars.find(r=>r.id==='rap');assert.ok(r.on(at(3,20))&&!r.on(at(3,-60))&&r.open(at(3,-20))&&r.next(at(3,-60))===at(3,0))
})
