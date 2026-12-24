// B1798: Vilks: the house's scripts, a player's tape, the store (limits, likes once, the day's money, restart) and what a
// page may ask.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as Q from '../public/vilks-rules.js'
import {clips,makers,folk} from '../public/vilks-clips.js'
import {isPose,pose,mix,size,names} from '../public/vilks-poses.js'
import {vilksStore,dayOf} from '../server/vilks.mjs'
import {vilksField,vilksHello} from '../server/msg/vilks.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {capOf} from '../public/earn-rules.js'

const {R,wide,col}=Q,T0=Date.UTC(2026,11,24,10),day=864e5
const beasts=new Set(['','stand','walk','sit','fly'])

test('the house has at least 25 whole clips: each with a maker, a short caption, beats and a punchline',()=>{
  assert.ok(clips.length>=25)
  for(const c of clips){
    assert.match(c.id,/^[a-z]+$/);assert.ok(makers[c.by],c.id+' maker')
    assert.ok(c.cap.length>4&&c.cap.length<=R.caption,c.id+' caption');assert.equal(Q.capText(c.cap),c.cap)
    assert.ok(c.sound.startsWith('♪ ')&&c.sound.length<=46,c.id+' sound')
    assert.ok(c.secs>=5&&c.secs<=15,c.id+' length');assert.ok(c.punch>2&&c.punch<c.secs-1,c.id+' punch')
    const s=Q.script(c),said=s.said.filter(b=>b.text)
    assert.ok(said.length>=2,c.id+' says something');assert.ok(s.cams.length&&s.cams[0].t===0,c.id+' camera')
    for(const b of said){assert.ok(b.t<c.secs-.8,c.id+' says it in time');for(const l of b.text.split('\n'))assert.ok(l.length<=26,c.id+': '+l)}
    assert.ok(c.beats.every((b,i)=>!i||b.t>=c.beats[i-1].t),c.id+' beats in order')
    for(const [n,a] of Object.entries(s.cast)){
      if(a.o.who)assert.ok(folk[a.o.who],c.id+' '+n);for(const p of a.poses)assert.ok(a.o.who?isPose(p.pose):beasts.has(p.pose),c.id+' '+n+' '+p.pose)
      for(const k of ['in','on'])if(a.o[k])assert.ok(Object.keys(s.cast).indexOf(a.o[k])<Object.keys(s.cast).indexOf(n)&&s.cast[a.o[k]],c.id+' '+n+' hangs on one before it')
      for(const t of [0,c.secs/2,c.punch,c.secs])for(const m in a.tracks)assert.ok(Number.isFinite(Q.value(a.tracks[m],t)),c.id+' '+n+' '+m)
    }
  }
})
test('no clip, caption or line twice; no address, brand mark or strange character in a text',()=>{
  const twice=a=>a.filter((v,i)=>a.indexOf(v)!==i)
  for(const list of [clips.map(c=>c.id),clips.map(c=>c.cap.toLowerCase()),clips.map(c=>c.sound.toLowerCase()),Q.says,Object.values(makers),clips.map(c=>c.beats.map(b=>b.say||'').join('|'))])assert.deepEqual(twice(list),[])
  for(const t of [...clips.flatMap(c=>[c.cap,...c.beats.map(b=>b.say||'')]),...Q.says])assert.doesNotMatch(t,/https?:|www\.|[®™<>]/,t)
  assert.ok(Q.says.length>=20&&Q.says.every(s=>s.length<=60))
})
test('poses: all numbers finite, and between two poses it glides',()=>{
  const a=new Float32Array(size),b=new Float32Array(size),o=new Float32Array(size)
  pose('stand',0,a);pose('cheer',.4,b);mix(a,b,.5,o)
  assert.equal(names.length,size);for(let i=0;i<size;i++)assert.ok(Math.abs(o[i]-(a[i]+b[i])/2)<1e-5&&Number.isFinite(b[i]))
})
test('a script can be begun anywhere: a move glides from where the last one was cut off',()=>{
  const c=Q.script({id:'x',secs:6,set:'street',cast:{a:{who:'mati',at:[0,0]}},beats:[{t:0,cam:[0,1,2,0,1,0]},{t:1,a:{x:4,over:2}},{t:2,a:{x:0,over:1}}]}),x=c.cast.a.tracks.x
  assert.equal(Q.value(x,0),0);assert.equal(Q.value(x,1.5),1);assert.equal(Q.value(x,2),2);assert.equal(Q.value(x,2.5),1);assert.equal(Q.value(x,5),0)
  assert.throws(()=>Q.script({id:'x',secs:6,cast:{},beats:[{t:0,b:{x:1}}]}),/not in the cast/)
})
test('the feed: every clip once, unseen ones first, a player\'s at every second place',()=>{
  const seen=new Set(clips.slice(0,10).map(c=>Q.own(c.id))),f=Q.feed(['p:3','p:2'],seen)
  assert.equal(f.length,clips.length+2);assert.equal(new Set(f).size,f.length)
  assert.equal(f[1],'p:3');assert.equal(f[3],'p:2');assert.ok(f.slice(-10).every(k=>seen.has(k)))
})
test('captions are cleaned',()=>{
  assert.equal(Q.capText('  Tere \u202e <b>maailm</b>  '),'Tere bmaailm/b')
  assert.equal(Q.capText('vaata https://halb.ee/x ja www.x.ee siia pood.ee'),'vaata ja siia')
  assert.equal([...Q.capText('õ'.repeat(200))].length,R.caption);for(const v of [null,{},5,undefined])assert.equal(Q.capText(v),'')
})

const tape=(o={})=>{const n=o.n??40,f=[];for(let k=0;k<n;k++){const r=Array(wide).fill(0);r[col.z]=-k*100;r[col.a]=10;f.push(...r)}return {kind:'crash',n,hit:20,ride:'Bolt',color:null,cap:'Oih',f,...o}}
test('a tape: bounds of every number, its size, its start and no leaps',()=>{
  assert.equal(Q.badTape(tape()),'')
  const spoil=(i,v)=>{const t=tape();t.f[i]=v;return Q.badTape(t)}
  for(const v of [NaN,Infinity,1.5,'1',null,1e9,-1e9])assert.ok(spoil(wide*3+col.y,v),String(v))
  assert.equal(spoil(0,5),'start');assert.equal(spoil(wide*5,3000),'leap');assert.ok(spoil(wide*5+col.on,2));assert.ok(spoil(wide*5+col.on,-1))
  for(const o of [{n:R.most+1},{n:5},{n:'40'},{hit:0},{hit:40},{f:[]},{f:'x'},{f:Array(40*wide+1).fill(0)}])assert.ok(Q.badTape({...tape(),...o}))
  assert.ok(Q.badTape(null)&&Q.badTape([]))
  assert.ok(JSON.stringify(tape({n:R.most})).length<R.bytes)
})
test('a tape glides between samples and turns the short way',()=>{
  const t=tape(),o=new Float32Array(wide);t.f[wide+col.a]=-310;t.f[col.a]=310
  Q.sample(t,.5/R.rate,o);assert.ok(Math.abs(o[2]+.5)<1e-6);assert.ok(Math.abs(Math.abs(o[3])-Math.PI)<.05,'over the seam, not through zero: '+o[3])
  Q.sample(t,99,o);assert.ok(Math.abs(o[2]+39)<.01);assert.equal(Q.length(t),39/R.rate)
})

function world(o={}){
  const tmp=mkdtempSync(join(tmpdir(),'touks-vilks-')),path=join(tmp,'g.sqlite'),g={path,now:T0,sent:[]}
  g.open=()=>{g.money=moneyStore(path,{MONEY_EARN_BURST:'5000'});g.vilks=vilksStore(path,g.money);g.w={peers:g.w?.peers||new Map(),send:(s,m)=>g.sent.push([s.id,m]),money:g.money,vilks:g.vilks,...o}}
  g.close=()=>{g.money.close();g.vilks.close()}
  g.open()
  g.join=name=>{
    const id=g.w.peers.size+1,s={id,money:{tab:'tab-aaaaaaaa'}},p={id,uid:'u-'+name,name,look:1,profile:{hair:2}},c={credits:1000}
    g.money.open(p.uid,'tab-aaaaaaaa',T0);g.w.peers.set(s,p)
    const ask=(q,gap=1000)=>{g.now+=gap;g.sent.length=0;vilksField.vilks({vilks:q},{s,p,now:g.now,c,w:g.w});return g.sent.filter(([i,m])=>i===id&&m.vilks).at(-1)?.[1].vilks}
    return {id,s,p,c,ask,cash:()=>g.money.state(p.uid,g.now).cash,post:(t=tape(),gap=R.gap)=>ask({post:t},gap)}
  }
  g.done=()=>{g.close();rmSync(tmp,{recursive:true,force:true})}
  return g
}
test('post: all see it, the name, look and profile are the server\'s, and no identity goes out',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri')
  const r=a.post(tape({name:'Keegi teine',look:3,profile:{x:1},likes:99}));assert.match(r.posted,/^p:\d+$/)
  const f=b.ask({feed:true}).feed,c=f.list[0];assert.equal(c.name,'Mari');assert.equal(c.cap,'Oih');assert.equal(c.likes,0);assert.equal(c.mine,undefined);assert.equal(a.ask({feed:true}).feed.list[0].mine,true)
  const t=b.ask({get:c.id}).tape;assert.equal(t.look,1);assert.deepEqual(t.profile,{hair:2});assert.equal(t.f.length,40*wide);assert.equal(t.ride,'Bolt')
  assert.ok(!JSON.stringify([f,t]).includes('u-Mari'))
  assert.equal(b.ask({get:'p:999'}).tape.gone,true);g.done()
})
test('nonsense is refused and nothing breaks',()=>{
  const g=world(),a=g.join('Mari')
  for(const t of [{},{kind:'x'},tape({kind:'constructor'}),tape({f:[1]}),tape({ride:'constructor'}),tape({ride:5}),tape({ride:'Rakett'}),tape({color:'red'}),tape({color:-5}),tape({hit:99})])assert.equal(a.post(t).post,false,JSON.stringify(t).slice(0,60))
  for(const q of [null,5,'x',[],{},{like:5},{like:'s:puudub'},{like:'p:0'},{say:{}},{say:{id:'s:kohuke',n:-1}},{say:{id:'s:kohuke',n:1e9}},{say:{id:'s:kohuke',n:'Tere'}},{send:{}},{seen:'p:77'},{drop:'p:77'},{talk:'x'},{get:'s:kohuke'},{post:7}])assert.doesNotThrow(()=>a.ask(q),JSON.stringify(q))
  assert.equal(a.ask({feed:true}).feed.list.length,0);assert.deepEqual(a.ask({talk:'s:kohuke'}).talk.list,[])
  const c=a.post(tape({cap:'<i>http://x.ee</i>'}));assert.ok(c.posted);g.done()
})
test('limits: a gap between posts, posts a day, clips of one player and in all; a dropped clip takes its likes along',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri'),first=a.post().posted
  b.ask({like:first});assert.match(a.post(tape(),1000).error,/Oota/)
  for(let i=1;i<R.day;i++)assert.ok(a.post().posted,'post '+i)
  assert.match(a.post().error,/Täna on juba/)
  let f=b.ask({feed:true}).feed;assert.equal(f.list.length,R.each);assert.ok(!f.list.some(c=>c.id===first));assert.deepEqual(f.liked,[])
  g.now+=day;assert.ok(a.post().posted)
  for(let i=0;i<R.keep;i++)assert.ok(g.join('N'+i).post().posted)
  f=b.ask({feed:true}).feed;assert.equal(f.list.length,R.keep);assert.ok(!f.list.some(c=>c.name==='Mari'))
  const one=f.list[0].id;assert.match(b.ask({drop:one}).error,/sinu/);g.done()
})
test('own clip can be taken down by its maker only',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri'),id=a.post().posted
  assert.ok(b.ask({drop:id}).error);assert.equal(a.ask({drop:id}).gone,id);assert.equal(a.ask({feed:true}).feed.list.length,0);g.done()
})
test('one like an identity; taken back and given again it pays once; not one\'s own; the house\'s clips count too',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri'),id=a.post().posted
  assert.match(a.ask({like:id}).error,/Enda/);assert.equal(a.cash(),start)
  assert.equal(b.ask({like:id}).n.likes,1);assert.equal(a.cash(),start+2)
  assert.equal(b.ask({like:id}).n.likes,1);assert.equal(b.ask({like:id,on:false}).n.likes,0);assert.equal(b.ask({like:id}).n.likes,1);assert.equal(a.cash(),start+2,'paid once')
  assert.deepEqual(b.ask({feed:true}).feed.liked,[id]);b.ask({like:'s:kohuke'});assert.deepEqual(a.ask({feed:true}).feed.house['s:kohuke'],[1,0]);g.done()
})
test('views: one an identity, one\'s own nothing, five a euro',()=>{
  const g=world(),a=g.join('Mari'),id=a.post().posted
  a.ask({seen:id});assert.equal(g.vilks.counts(id).views,0)
  for(let i=0;i<5;i++){const b=g.join('V'+i);b.ask({seen:id});b.ask({seen:id});assert.equal(g.vilks.counts(id).views,i+1);assert.equal(a.cash(),start+(i===4?1:0))}
  g.done()
})
test('no more than the day\'s money and reputation, whatever comes; the next day counts anew',()=>{
  const g=world(),a=g.join('Mari'),id=a.post().posted;let fame=0
  const fans=(n,k,clip)=>{for(let i=0;i<n;i++){g.join(k+i).ask({like:clip},200);for(const [to,m] of g.sent)if(to===a.id&&m.vilks?.paid)fame+=m.vilks.paid.fame}}
  fans(30,'F',id);assert.equal(a.cash(),start+R.money);assert.equal(fame,R.fame);assert.equal(a.ask({feed:true}).feed.today.money,R.money)
  g.now+=day;fans(3,'G',id);assert.equal(a.cash(),start+R.money+6);assert.equal(fame,R.fame+1)
  assert.ok(capOf('clip').each<=R.money&&capOf('clip').hour>=R.money);assert.equal(dayOf(Date.UTC(2026,0,1,22)),dayOf(Date.UTC(2026,0,2,1)));g.done()
})
test('the maker who is away: the money is in the purse, the reputation is told once at the next join',()=>{
  const g=world(),a=g.join('Mari'),id=a.post().posted;g.w.peers.delete(a.s)
  for(let i=0;i<R.likesPerFame;i++)g.join('F'+i).ask({like:id})
  assert.equal(a.cash(),start+6);g.sent.length=0;vilksHello(g.w,a.s,a.p,g.now);assert.equal(g.sent[0][1].vilks.paid.fame,1)
  g.sent.length=0;vilksHello(g.w,a.s,a.p,g.now);assert.equal(g.sent.length,0);g.done()
})
test('comments: only ready ones, each once, three a player, the newest kept',()=>{
  const g=world(),a=g.join('Mari'),r=a.ask({say:{id:'s:kohuke',n:3}});assert.deepEqual(r.talk.list,[{name:'Mari',say:3}]);assert.equal(r.n.talk,1)
  assert.match(a.ask({say:{id:'s:kohuke',n:3}}).error,/juba/);a.ask({say:{id:'s:kohuke',n:4}});a.ask({say:{id:'s:kohuke',n:5}});assert.ok(a.ask({say:{id:'s:kohuke',n:6}}).error)
  for(let i=0;i<R.talk;i++)g.join('T'+i).ask({say:{id:'s:kohuke',n:i%Q.says.length}})
  assert.equal(g.vilks.talk('s:kohuke').list.length,R.talk);g.done()
})
test('a share reaches the one it was sent to, not too often, and only a clip that is there',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri');g.join('Peeter')
  assert.equal(a.ask({send:{id:'s:kohuke',to:b.id}},5000).sent.name,'Jüri');assert.deepEqual(g.sent.filter(([,m])=>m.vilks.got).map(([i,m])=>[i,m.vilks.got]),[[b.id,{id:'s:kohuke',by:'Mari'}]])
  assert.match(a.ask({send:{id:'s:tuisk',to:b.id}},500).error,/Oota/);assert.match(a.ask({send:{id:'s:kohuke',to:b.id}},5000).error,/juba/)
  for(const to of [a.id,99,'2',null])assert.ok(a.ask({send:{id:'s:kohuke',to}},5000).error);assert.ok(a.ask({send:{id:'p:5',to:b.id}},5000).error);g.done()
})
test('after a restart the clips, likes, comments and the day\'s sums are still there',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri'),id=a.post().posted;b.ask({like:id});b.ask({say:{id,n:2}});g.close();g.open()
  const f=b.ask({feed:true}).feed;assert.equal(f.list[0].id,id);assert.deepEqual([f.list[0].likes,f.list[0].talk],[1,1]);assert.deepEqual(f.liked,[id])
  assert.equal(a.ask({feed:true}).feed.today.money,2);b.ask({like:id});assert.equal(a.cash(),start+2);assert.match(a.post(tape(),0).error,/Oota/);g.done()
})
