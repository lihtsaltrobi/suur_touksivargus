import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {run,press,letGo,pass,percent,lanes} from '../public/rhythm.js'
import {song as festival} from '../public/plugins/laulupidu/rules.js'
import {songs,songOf,chartOf,long} from '../public/plugins/rahvamaja/songs.js'
import * as R from '../public/plugins/rahvamaja/rules.js'
import {lines,guests,of,seedOf,voiced} from '../public/plugins/rahvamaja/talk.js'
import {hallKeeper,ROOM,GAME} from '../server/singalong.mjs'
import {singField} from '../server/msg/singalong.mjs'
import {scoreBook} from '../server/scores.mjs'
import {games,shown} from '../public/scores-rules.js'
import {capOf} from '../public/earn-rules.js'
import {cityEpoch,dayMs} from '../public/clock.js'
import {regulars} from '../public/concert-calendar.js'
import {voiceId} from '../public/voice-rules.js'
import {roomSpace} from '../public/reverb-rules.js'

const noon=cityEpoch+40*dayMs // twelve o'clock in the city, no show near
const person=(id,name=id)=>({id,name,uid:'u'+id,room:ROOM})
// A hall with players: at(ms) moves the clock on in quarter seconds, sing(p,how) taps along from now to the end.
function room(people,{random=()=>.99,now=noon,...more}={}){
  const heard=new Map(people.map(p=>[p,[]])),paid=[],scores=scoreBook()
  const o={now,people,heard,paid,scores}
  o.k=hallKeeper({tell:(p,m)=>heard.get(p)?.push(m),members:()=>people.filter(p=>p.room===ROOM),random,put:(p,v,t)=>scores.put(GAME,p.uid,p.name,v,t),view:p=>scores.view(GAME,p.uid),reward:(p,n)=>{paid.push([p.id,n]);return true},...more})
  o.last=(p,key)=>heard.get(p).findLast(m=>key in m)?.[key]
  o.until=(to,step)=>{while(o.now<to){o.now=Math.min(to,o.now+250);step?.(o.now);o.k.tick(o.now)}}
  // plan: [ms, what] a singer will do; it is sent in small bundles as a page does.
  o.perform=(parts)=>{
    const r=o.k.round,end=r.end+2000,left=parts.map(([p,plan])=>[p,[...plan]])
    o.until(end,now=>{for(const [p,plan] of left){const ev=[];while(plan.length&&r.start+plan[0][0]<=now)ev.push(plan.shift());if(ev.length)o.k.play(p,r.id,ev,now)}})
  }
  return o
}
// What a singer does with a chart: err seconds off, skip every so many-th; short lets go of long notes at once.
function plan(id,{leading=false,err=()=>0,skip=0,short=false}={}){
  const out=[]
  chartOf(songOf(id),leading).forEach((c,i)=>{
    if(skip&&i%skip===0)return
    const t=c.at+err(i);out.push([Math.round(t*1000),c.lane?2:0]);if(c.hold)out.push([Math.round((t+(short?.05:c.hold))*1000),1])
  })
  return out.sort((a,b)=>a[0]-b[0])
}

test('five songs with sources, moods and tempos of their own; every word has its note',()=>{
  assert.equal(songs.length,5);assert.equal(new Set(songs.map(s=>s.mood)).size,5)
  assert.equal(songs.filter(s=>/rahvasuust/.test(s.source)).length,4);assert.match(songOf('touksituli').source,/meie tehtud/)
  for(const s of songs){
    assert.ok(s.seconds>40&&s.seconds<80,s.id+' '+s.seconds)
    assert.ok(s.lines.some(l=>l.lead)&&s.lines.some(l=>!l.lead))
    assert.equal(s.items.filter(q=>q.kind==='sing').map(q=>q.text).join('').replace(/\W/g,''),s.lines.map(l=>l.text).join('').replace(/\W/g,''),s.id)
    let at=0;for(const q of s.items){assert.ok(q.at>=at-1e-9);at=q.at+q.len;for(const n of q.notes)assert.ok(n.n>=59&&n.n<=77)}
    for(const l of [false,true]){const c=chartOf(s,l);for(let i=1;i<c.length;i++)assert.ok(c[i].at-c[i-1].at>.25,s.id+' too quick for a finger')}
  }
  assert.equal(songOf('kaerajaan').lines[0].text,'Kaera-Jaan, oi, Kaera-Jaan,');assert.equal(songOf('uni').lines[2].text,'Maga suurõks marja-aani,')
  // Kaera-Jaan gets quicker by the verse, the lullaby is mostly long notes.
  const k=songOf('kaerajaan').items;assert.ok(k[1].at-k[0].at>k.at(-1).at-k.at(-2).at+.05)
  assert.ok(songOf('uni').items.filter(q=>q.len>=long).length>=24)
})
test('under a leader\'s verse the hall claps, or hums in the lullaby; the leader sings it',()=>{
  for(const s of songs){
    const hall=chartOf(s,false),lead=chartOf(s,true),part=s.lines.filter(l=>l.lead),inside=c=>c.at>=part[0].from&&c.at<part.at(-1).to
    assert.ok(hall.filter(inside).every(c=>s.back==='hum'?c.hum&&c.lane===0:c.lane===1));assert.ok(hall.filter(inside).length>5)
    assert.ok(lead.filter(inside).every(c=>c.item!=null&&c.lane===0));assert.ok(lead.length>hall.length)
  }
})
test('a long note is held: letting go early costs, and the old charts have none',()=>{
  const chart=[{at:1,lane:0,hold:2},{at:4,lane:0},{at:5,lane:0,hold:1}]
  const a=run(chart);press(a,0,1);assert.deepEqual(letGo(a,2.9).kept,true);assert.equal(a.points,1);assert.equal(letGo(a,3),null)
  const b=run(chart);press(b,0,1);assert.equal(letGo(b,1.1).kept,false);assert.ok(Math.abs(b.points-.525)<.01);assert.equal(b.streak,0);assert.equal(b.marks[0],'short')
  press(b,0,4);assert.equal(letGo(b,4.1),null,'a short syllable is only tapped')
  assert.ok(lanes(festival,'sopran').every(c=>!c.hold))
})
test('the show comes round every city day at 17:00, with three other songs each time, over before 20:00',()=>{
  const at=R.nextShow(noon);assert.equal(R.showAt(at-1),null);assert.ok(R.showAt(at+1));assert.equal(R.nextShow(at+1)-at,dayMs)
  for(let n=0;n<5;n++){const q=R.programme(n);assert.equal(new Set(q.map(x=>x.song)).size,3);assert.ok(R.lengthOf(n)<3*dayMs/24);assert.notDeepEqual(q.map(x=>x.song),R.programme(n+1).map(x=>x.song))}
  const s=R.showAt(at+1),first=R.slotAt(at+1);assert.equal(first.start-at,R.talk.hello*1000);assert.equal(R.slotAt(at+R.lengthOf(s.n)+5),null)
  assert.ok(R.mayStart(noon,'uni')&&!R.mayStart(at-30e3,'uni')&&!R.mayStart(at+5e3,'uni')&&!R.mayStart(noon,'rongisoit'))
  const row=regulars.find(r=>r.id==='singalong');assert.ok(row.on(at+10)&&!row.on(noon)&&row.next(noon)===at)
})
test('better singers fill the hall and more of them fill it further; nobody at all leaves it humming',()=>{
  let v=0;for(const q of [0,.2,.4,.6,.8,1]){assert.ok(R.aim([q])>=v);v=R.aim([q])}
  assert.ok(R.aim([.9,.9,.9])>R.aim([.9])+10&&R.aim([0,0])<=R.least&&R.aim([])===R.alone&&R.aim(Array(20).fill(1))<=R.seats)
  assert.deepEqual([R.least,60,110,170].map(R.mood),[0,1,2,3]);assert.equal(R.pay(20,200),0);assert.equal(R.most,capOf('singalong').each)
})
test('a song sung well: the hall fills, it is paid and goes on the board; sung badly it falls apart',()=>{
  const a=person('a','Mari'),o=room([a]);o.k.look(a,o.now);o.k.start(a,'kaerajaan',o.now)
  assert.equal(o.last(a,'round').song,'kaerajaan');o.perform([[a,plan('kaerajaan')]])
  const good=o.last(a,'over');assert.ok(good.voices>125,good.voices);assert.equal(good.mine.percent,100);assert.ok(good.record&&good.mine.first&&good.best.names[0]==='Mari')
  assert.deepEqual(o.paid,[['a',R.pay(100,good.voices)]]);assert.equal(o.scores.view(GAME,'ua').top[0].value,good.voices);assert.equal(shown(GAME,143),'143')
  const b=person('b','Jüri'),z=room([b]);z.k.start(b,'uni',z.now);z.perform([[b,plan('uni',{err:i=>i%4?.3:0})]])
  const bad=z.last(b,'over');assert.ok(bad.voices<45&&bad.mine.percent<30,JSON.stringify(bad));assert.deepEqual(z.paid,[]);assert.equal(z.scores.view(GAME,'ub').top.length,0)
  assert.ok(z.heard.get(b).some(m=>m.hall&&R.mood(m.hall.voices)===0))
})
test('several sing together: fuller than alone; who listens or comes late does not spoil it',()=>{
  const [a,b,c,d]=['a','b','c','d'].map(n=>person(n)),solo=room([a]);solo.k.start(a,'ildaja',solo.now);solo.perform([[a,plan('ildaja')]])
  const o=room([a,b,c]);d.room='city';o.people.push(d);o.heard.set(d,[]);o.k.start(a,'ildaja',o.now)
  const all=plan('ildaja');o.until(o.k.round.start+20000,()=>{});assert.equal(o.last(c,'over'),undefined)
  // Again from the start, with everybody in time; d comes in the middle and sings the rest, c only listens.
  const p=room([a,b,c,d]);d.room='city';p.k.start(a,'ildaja',p.now);const r=p.k.round;let left=[[a,[...all]],[b,[...all]],[d,all.filter(e=>e[0]>30000)]]
  p.until(r.end+2000,now=>{if(now>r.start+29000)d.room=ROOM;for(const [q,l] of left){const ev=[];while(l.length&&r.start+l[0][0]<=now)ev.push(l.shift());if(ev.length)p.k.play(q,r.id,ev,now)}})
  const over=p.last(a,'over');assert.ok(over.voices>solo.last(a,'over').voices,over.voices);assert.equal(over.singers,3);assert.deepEqual(over.best.names,['a','b'])
  assert.equal(p.last(c,'over').mine,null);assert.ok(p.last(d,'over').mine.percent===100&&!('own' in p.last(d,'over').mine),'half a song is not on the board')
})
test('someone who stops singing or leaves is no longer counted',()=>{
  const a=person('a'),b=person('b'),o=room([a,b]);o.k.start(a,'touksituli',o.now);const r=o.k.round,x=plan('touksituli'),y=x.filter(e=>e[0]<15000)
  let l=[[a,[...x]],[b,[...y]]];const seen=[]
  o.until(r.end+2000,now=>{if(now>r.start+50000)b.room='city';for(const [q,p] of l){const ev=[];while(p.length&&r.start+p[0][0]<=now)ev.push(p.shift());if(ev.length)o.k.play(q,r.id,ev,now)}})
  for(const m of o.heard.get(a))if(m.hall)seen.push(m.hall.who.length)
  assert.ok(seen.includes(2)&&seen.slice(-25).every(n=>n<=1));assert.ok(o.last(a,'over').voices>120)
})
test('the host fetches somebody: whoever asked first, in turns; one may stay in the hall or go away',()=>{
  const a=person('a'),b=person('b'),o=room([a,b],{random:()=>.99});o.k.want(b,true);assert.equal(o.last(b,'want'),true)
  o.k.start(a,'uni',o.now);assert.deepEqual(o.last(a,'round').lead,{id:'b',name:'b',asked:true})
  o.k.refuse(a,o.now);assert.equal(o.k.round.lead.id,'b','only the leader may');o.k.refuse(b,o.now);assert.ok(o.last(a,'round').lead.npc>=0)
  o.until(o.k.round.end+2000);o.k.want(a,true);o.k.want(b,true);o.k.start(a,'uni',o.now);assert.equal(o.k.round.lead.id,'a','b has been up')
  o.until(o.k.round.start+9000);a.room='city';o.until(o.now+500);assert.ok(o.k.round.lead.npc>=0,'the leader went away: a guest goes on')
  const z=room([b],{random:()=>.1});z.k.start(b,'uni',z.now);assert.equal(z.k.round.lead.id,'b');z.perform([[b,plan('uni',{leading:true})]]);assert.equal(z.last(b,'over').mine.percent,100)
})
test('the evening runs by itself for whoever is there, and costs nothing in an empty hall',()=>{
  const a=person('a'),o=room([a]);a.room='city';const at=R.nextShow(noon);o.until(at+5000);assert.equal(o.k.round,null)
  a.room=ROOM;o.until(at+6000);const r=o.last(a,'round');assert.ok(r.show);assert.equal(r.start,at+R.talk.hello*1000)
  o.k.start(a,'uni',o.now);assert.ok(o.last(a,'no'))
  o.until(at+R.lengthOf(R.showAt(at+1).n)+3000);assert.equal(new Set(o.heard.get(a).filter(m=>m.round).map(m=>m.round.song)).size,3);assert.equal(o.heard.get(a).filter(m=>m.over).length,3)
})
test('cheating: what is not possible is not heard',()=>{
  const a=person('a'),o=room([a]);o.k.start(a,'parmumatus',o.now);const r=o.k.round,good=plan('parmumatus')
  o.k.play(a,r.id,good.slice(0,40),o.now);assert.equal(o.k.singer(a),null,'before the song')
  o.until(r.start+3000);o.k.play(a,'s99',good.slice(0,1),o.now);o.k.play(a,r.id,good.filter(e=>e[0]>5000).slice(0,5),o.now);assert.equal(o.k.singer(a),null,'another song, or ahead of the time')
  for(const ev of [null,'x',[[1.5,0]],[[100,7]],[['1',0]],[7],Array(41).fill([2500,0])])o.k.play(a,r.id,ev,o.now);assert.equal(o.k.singer(a),null)
  const far=person('x');far.room='city';o.k.play(far,r.id,[[2500,0]],o.now);assert.equal(o.k.singer(far),null)
  // Hammering every moment: strays eat the points.
  let t=0;o.until(r.end+2000,now=>{const ev=[];while(r.start+t<=now&&t<54000){if(t>now-r.start-1000)ev.push([t,0]);t+=60}for(let i=0;i<ev.length;i+=40)o.k.play(a,r.id,ev.slice(i,i+40),now)})
  assert.ok(o.last(a,'over').mine.percent<=10,JSON.stringify(o.last(a,'over')));assert.deepEqual(o.paid,[])
  // The late word: a whole song sent at the end is not taken.
  o.k.start(a,'uni',o.now);const u=o.k.round;o.until(u.end-1000);const all=plan('uni');for(let i=0;i<all.length;i+=30)o.k.play(a,u.id,all.slice(i,i+30),o.now)
  o.until(u.end+2000);assert.equal(o.last(a,'over').mine,null)
  assert.ok(games[GAME].server,'a page cannot put a result')
})
test('the message: only in the hall, and not too often',()=>{
  const calls=[],w={singing:new Proxy({},{get:(_,k)=>(...x)=>calls.push(k)})},c={},p={room:ROOM}
  singField.sing({sing:{look:1}},{p,now:1000,c,w});singField.sing({sing:{want:1}},{p,now:1040,c,w});singField.sing({sing:{start:'uni'}},{p,now:1050,c,w});singField.sing({sing:{start:'uni'}},{p,now:1100,c,w});singField.sing({sing:{start:{}}},{p,now:1900,c,w})
  singField.sing({sing:{id:'s1',ev:[]}},{p,now:1901,c,w});singField.sing({sing:{no:1}},{p,now:1902,c,w});singField.sing({sing:{look:1}},{p:{room:'city'},now:9000,c,w});singField.sing({sing:7},{p,now:9000,c,w})
  assert.deepEqual(calls,['look','want','start','play','refuse'])
  for(let i=0;i<100;i++)singField.sing({sing:{id:'s1',ev:[]}},{p,now:20000,c,w});assert.ok(calls.length<30)
})
test('the test clock is for a test server only',()=>{
  const a=person('a'),shut=room([a]);shut.k.test({show:2000},shut.now);shut.until(shut.now+4000);assert.equal(shut.k.round,null)
  const o=room([a],{open:true}),t=o.now;o.k.test({show:2000},o.now);o.until(t+4000);assert.ok(o.k.round.show);assert.ok(Math.abs(o.last(a,'round').start-(t+2000+R.talk.hello*1000))<2,'the page hears its own time')
})
test('the host: made up, never the same line for all, and every line may be voiced',()=>{
  assert.ok(voiced.length>45);assert.equal(new Set(voiced).size,voiced.length)
  for(const s of songs)assert.ok(lines[s.id].length>1,s.id)
  for(const t of voiced)assert.ok(/[.!?]$/.test(t)&&t.length<=110&&!/[{}<>]/.test(t),t)
  assert.notEqual(of('great',1),of('great',2));assert.equal(seedOf('s4'),seedOf('s4'));assert.equal(guests.length,4)
  const ids=new Set(JSON.parse(readFileSync(new URL('../public/voice/ids.json',import.meta.url))));for(const t of voiced)assert.ok(ids.has(voiceId(t)),t)
  assert.ok(roomSpace(ROOM).tail>1.5)
})
