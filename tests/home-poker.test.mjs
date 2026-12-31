// B2184: poker at home (docs/home-poker.md): the evening, what a page may see, the neighbours, the server's tables.
import test from 'node:test'
import assert from 'node:assert/strict'
import {STACK,units,lengths,empty,act,tick,leave,view,change,can,counters,player,people,bots,live,host,idle,blindsOf,GRACE,MISSES,IDLE,TURN} from '../public/home-poker/rules.js'
import {folk,lines,events,voiced} from '../public/home-poker/folk.js'
import {botMove,hole,shuffle} from '../public/plugins/kasiino/pokker/rules.js'
import {homePoker,pokerBook,pokerField,MOST} from '../server/home-poker.mjs'
import {voiceId} from '../public/voice-rules.js'
import {keyOf} from '../public/plugins/home/use-rules.js'
import {doorField,leave as homeLeave} from '../server/msg/homelock.mjs'
import {byId} from '../public/plugins/maakler/rules.js'
import {catalog} from '../public/plugins/home/items.js'
import {prices} from '../public/plugins/home/prices.js'
import {chairs,HALF} from '../public/home-poker/art.js'

const dice=n=>()=>(n=n*16807%2147483647)/2147483647,P=(k,i)=>({key:k,id:i,name:'N'+i}),A=P('a',1),B=P('b',2),C=P('c',3)
function evening(rand,...who){const t=empty();act(t,who[0],{open:{len:'short'}},0,rand);for(const q of who.slice(1))assert.ok(act(t,q,{join:null},0,rand).ok);return t}
// Plays on: people move like the casino's own player, everybody in a second or two. each(t) after every step.
function run(t,now,rand,{until=()=>t.st!=='play',most=3*3600e3,each}={}){
  const end=now+most;let due=0
  while(!until()&&now<end){
    now+=250;const q=player(t);let did=false
    if(q&&q.bot===undefined&&!q.gone){due||=now+3000+rand()*5000;if(now>=due){due=0;const [k,to]=botMove(t.g,q.n,rand);did=act(t,q,{act:k,to:to*t.k},now,rand).ok}}else did=tick(t,now,rand)
    if(did)each?.(t,now)
  }
  return now
}
test('the lobby: who opened it leads, neighbours give way to people, six chairs',()=>{
  const rand=dice(3),t=empty();assert.deepEqual(act(t,B,{join:null},0),{ok:true});t.seats=[];t.st='lobby'
  assert.equal(act(t,A,{open:{len:'constructor'}},0).ok,undefined);assert.ok(act(t,A,{open:{len:'long',bots:5}},0,rand).ok);assert.equal(t.seats.length,6);assert.equal(new Set(t.seats.map(q=>q.n)).size,6);assert.equal(new Set(bots(t).map(q=>q.bot)).size,5)
  for(const q of [B,C])assert.ok(act(t,q,{join:null},1,rand).ok);assert.equal(people(t).length,3);assert.equal(bots(t).length,3);assert.equal(new Set(t.seats.map(q=>q.n)).size,6)
  assert.match(act(t,B,{start:true},1).why,/N1/);assert.ok(act(t,A,{len:'short'},1).ok);assert.equal(t.len,'short');assert.ok(act(t,A,{bots:0},1).ok);assert.equal(t.seats.length,3)
  for(let i=4;i<7;i++)assert.ok(act(t,P('x'+i,i),{join:null},1).ok);assert.match(act(t,P('z',9),{join:null},1).why,/kinni/);assert.match(act(t,P('z',9),{open:{len:'short'}},1).why,/istutakse/)
  leave(t,'a',2);assert.equal(host(t).key,'b');assert.ok(act(t,B,{start:true},3,rand).ok);assert.match(act(t,A,{join:null},4).why,/järgmisel õhtul/)
  const one=empty();act(one,A,{open:{len:'short'}},0);assert.match(act(one,A,{start:true},0).why,/kahte/);assert.ok(tick(one,IDLE+1));assert.equal(one.seats.length,0)
  for(const o of [null,5,[],{act:'raise',to:1e9},{act:'__proto__'},{bots:1.5},{len:'x'},{again:true}])assert.ok(!act(t,B,o,5,rand).ok||o===null,JSON.stringify(o))
})
test('blinds rise and the counters on the table stay the same number; nobody is put out by the change',()=>{
  const rand=dice(9);assert.deepEqual(blindsOf(1),[5,10])
  for(let i=0;i<400;i++){
    const n=2+Math.floor(rand()*5),at=Math.floor(rand()*(units.length-1)),k=units[at],to=units[at+1],g={seats:{}};let left=n*STACK/k
    for(let s=0;s<n;s++){const x=s===n-1?left:Math.max(1,Math.floor(rand()*(left-(n-s-1))));g.seats[s]={s:x};left-=x}
    change(g,k,to);const list=Object.values(g.seats).map(q=>q.s);assert.ok(list.every(x=>Number.isInteger(x)&&x>0),list.join());assert.ok(Math.abs(list.reduce((a,b)=>a+b,0)*to-n*STACK)<to)
  }
  // Seen in counters, and what the page may choose is what the server takes.
  const t=evening(rand,A,B);act(t,A,{start:true},0,rand);t.k=5;for(const s of Object.values(t.g.seats))s.s=200;tick(t,9000,rand);const q=player(t),v=view(t,q.key),c=can(v,q.n);assert.equal(v.g.h.cur,50);assert.equal(c.toCall%5,0);assert.equal(c.sizes.at(-1),1000)
  assert.ok(act(t,q,{act:'raise',to:c.sizes[1]},9100,rand).ok);assert.equal(view(t,q.key).g.h.p[q.n].bet,c.sizes[1])
})
test('no page ever gets a card it may not see, in any message of whole evenings',()=>{
  let hands=0,showdowns=0,sent=0
  for(let e=0;e<4;e++){
    const rand=dice(50+e),t=evening(rand,A,B,C);act(t,A,{bots:3},0,rand);act(t,A,{start:true},0,rand)
    run(t,0,rand,{most:12*60e3,each(){
      const h=t.g.h;if(!h)return
      if(h.end){showdowns+=h.end.show.length?1:0}else hands++
      for(const key of ['a','b','c',null,'nobody','b1','1']){
        const v=view(t,key),d=v.g.h.deck.match(/../g),own=t.seats.find(q=>q.key===key&&q.bot===undefined)?.n,open=new Set();sent++
        for(let i=0;i<h.b;i++)open.add(12+i);h.order.forEach((s,i)=>{if(s===own||h.end?.show.includes(s)){open.add(i*2);open.add(i*2+1)}})
        d.forEach((c,i)=>{if(!open.has(i))assert.equal(c,'??','card '+i+' to '+key)})
        // Nor in any other field: the whole text holds no other card.
        const text=JSON.stringify(v),seen=new Set(d);for(const c of h.deck.match(/../g))if(!seen.has(c))assert.ok(!new RegExp('"[^"]*\\b'+c+'\\b').test(text),c)
        assert.ok(!text.includes('"key"')&&!text.includes('uid'))
      }
    }})
  }
  assert.ok(hands>150&&showdowns>5&&sent>1000,[hands,showdowns,sent].join())
})
// All 200: EVENINGS=200 node --test tests/home-poker.test.mjs, two or three minutes; npm test takes some of them.
const EVENINGS=+process.env.EVENINGS||24
test('evenings end, near the length one chose, with one winner and the same counters all the way',{timeout:600000},()=>{
  const took={short:[],long:[]}
  for(let e=0;e<EVENINGS;e++){
    const rand=dice(1000+e*7),len=e%2?'long':'short',n=1+e%4,t=evening(rand,...[A,B,C,P('d',4)].slice(0,n));act(t,A,{len},0,rand);act(t,A,{bots:n===4?0:n===1?1+e%5:5-n},0,rand);const all=t.seats.length*STACK;assert.ok(act(t,A,{start:true},0,rand).ok)
    const now=run(t,0,rand,{each(){if(live(t))assert.ok(Math.abs(counters(t)-all)<t.k,counters(t)+' of '+all)}})
    assert.equal(t.st,'over');const w=t.seats.find(q=>q.n===t.won);assert.ok(w);assert.equal(t.seats.filter(q=>q.out===1).length,1);assert.deepEqual(t.seats.map(q=>q.out).sort(),t.seats.map((_,i)=>i+1),'everybody has a place of their own');assert.equal(t.done,w.bot===undefined&&t.hands>2)
    if(people(t).some(q=>q.out===1)||n===4)took[len].push(now/60000)
  }
  for(const len in took){const l=took[len].sort((a,b)=>a-b),mid=l[l.length>>1],about=lengths[len].about;assert.ok(mid>about*.65&&mid<about*1.35,len+' '+mid.toFixed(1));assert.ok(l.at(-1)<about*2.4,len+' at most '+l.at(-1).toFixed(1))}
})
test('leaving folds and what is in the pot stays; the last one there has won, but not a win that counts',()=>{
  const rand=dice(12),t=evening(rand,A,B,C);act(t,A,{start:true},0,rand);tick(t,2600,rand);const q=player(t),n=q.n,all=counters(t);leave(t,q.key,3000,rand)
  assert.equal(t.g.h.p[n].f,1);assert.notEqual(player(t).key,q.key);assert.ok(counters(t)<all);const next=player(t);leave(t,next.key,3100,rand);assert.ok(t.g.h.end);tick(t,60000,rand);assert.equal(t.st,'over');assert.equal(t.won,people(t)[0].n);assert.equal(t.done,false)
  // The neighbours do not play on by themselves.
  const u=evening(rand,A);act(u,A,{bots:4},0,rand);act(u,A,{start:true},0,rand);tick(u,2600,rand);leave(u,'a',2700,rand);assert.ok(idle(u));assert.equal(u.seats.length,0);assert.equal(u.g.h,null)
  // Out of counters: one stays and looks on, and with no person left in it the evening is over.
  const x=evening(rand,A);act(x,A,{bots:3},0,rand);act(x,A,{start:true},0,rand);x.g.seats[x.seats[0].n].s=0;const other=Object.keys(x.g.seats).find(s=>+s!==x.seats[0].n);x.g.h={end:{show:[],win:{[other]:1},t:0},st:4,n:1,order:[],p:{},at:0};x.wait=0;tick(x,5,rand);assert.equal(x.st,'over');assert.notEqual(x.won,x.seats[0].n);assert.equal(x.done,false);assert.ok(x.seats[0].out)
})
test('who does nothing: the clock folds, after a few turns they are up from the table',()=>{
  const rand=dice(5),t=evening(rand,A,B);act(t,A,{start:true},0,rand);let now=0,turns=0;while(people(t).length===2&&now<20*60e3){now+=500;const q=player(t);if(q?.key==='b')act(t,B,{act:'call'},now,rand);else{const was=q?.miss;if(tick(t,now,rand)&&was!==undefined)turns++}}
  assert.equal(people(t).length,1);assert.equal(turns,MISSES);assert.ok(now<MISSES*(TURN+8000)+20000)
})
test('the neighbours: five characters who play differently, short lines without numbers of the game, each with a voice',()=>{
  assert.equal(folk.length,5);assert.equal(new Set(folk.map(f=>f.voice)).size,5);for(const f of folk){assert.deepEqual(Object.keys(lines[f.id]),events);for(const e of events)for(const l of lines[f.id][e])assert.ok(l.length<62&&/[.!?]$/.test(l),l)}
  assert.equal(new Set(voiced.map(v=>v.text)).size,voiced.length);assert.equal(new Set(voiced.map(v=>voiceId(v.text))).size,voiced.length)
  // How often each raises and folds over many hands.
  const did=Object.fromEntries(folk.map(f=>[f.id,{raise:0,fold:0,all:0}])),rand=dice(77);let heard=0
  for(let e=0;e<8;e++){const t=evening(rand,A);act(t,A,{bots:5},0,rand);act(t,A,{start:true},0,rand);let was=null,say=null;run(t,0,rand,{most:8*60e3,each(){const h=t.g.h;if(was&&h&&!h.end&&was.n===h.n){const q=t.seats.find(q=>q.n===was.turn);if(q?.bot!==undefined){const d=did[folk[q.bot].id];d.all++;if(h.p[q.n].f)d.fold++;else if(h.cur>was.cur)d.raise++}}if(t.say&&t.say!==say){say=t.say;heard++;assert.ok(lines[folk[say.who].id][say.e][say.i])}was=h&&!h.end?{n:h.n,turn:h.turn,cur:h.cur}:null}})}
  const part=(id,k)=>did[id][k]/did[id].all;assert.ok(part('triin','raise')>part('leida','raise')*1.4,JSON.stringify(did));assert.ok(part('uno','raise')>part('leida','raise')*1.3);assert.ok(part('arvo','fold')<part('helve','fold')*.8);assert.ok(heard>20)
})

// ---- The server.
function hall(seed=4){
  const peers=new Map(),said=[],guests=new Set(),w={peers,send:(s,m)=>m.homepoker&&said.push([s,m.homepoker])},book=pokerBook(),b=homePoker(w,{book,rand:dice(seed),guest:p=>guests.has(p.id)});w.homeGames={homepoker:b}
  const come=(id,uid,home='h',guest=false)=>{const p={id,uid,name:'N'+id,home};peers.set('s'+id,p);if(guest)guests.add(id);return p}
  return {w,b,book,said,come,ask:(p,o,now=0)=>b.ask(p,'s'+p.id,{k:K,o},now),of:s=>said.filter(q=>q[0]===s).map(q=>q[1])}
}
const K=keyOf({t:'pokerlaud',x:0,z:0})
test('the server: each home its own tables, the host opens, everybody there sees it, each only their own cards',()=>{
  const h=hall(),a=h.come(1,'ua'),b=h.come(2,'ub','h',true),c=h.come(3,'uc','other'),d=h.come(4,'ud','h',true)
  h.ask(b,{open:{len:'short'}});assert.match(h.said.at(-1)[1].no,/pererahvas/);h.b.ask(a,'s1',{k:keyOf({t:'billiard',x:0,z:0}),o:{open:{len:'short'}}},0);assert.equal(h.b.size,0)
  h.ask(a,{open:{len:'short'}});h.ask(b,{join:null});h.ask(a,{start:true});h.b.tick(2600);assert.equal(h.of('s3').length,0);assert.ok(!JSON.stringify(h.said).includes('"ua"'))
  const deck=s=>h.of(s).filter(m=>m.t?.g.h).at(-1).t.g.h.deck,real=h.b.games('h').get(K).g.h,mine=n=>hole(real,h.b.games('h').get(K).seats.find(q=>q.key===n).n)
  assert.deepEqual(deck('s1').match(/../g).filter(x=>x!=='??').sort(),mine('ua').sort());assert.deepEqual(deck('s2').match(/../g).filter(x=>x!=='??').sort(),mine('ub').sort());assert.match(deck('s4'),/^\?+$/)
  // Another home's table is another table.
  h.ask(c,{open:{len:'long'}});assert.equal(h.b.games('other').get(K).len,'long');assert.equal(h.b.games('h').get(K).len,'short')
  // Who comes late looks on; a new one says hello and gets it as it may see it.
  h.ask(d,{join:null});assert.match(h.said.at(-1)[1].no,/järgmisel/);h.b.hello(d,'s4');assert.match(h.said.at(-1)[1].all[0][1].g.h.deck,/^\?+$/);assert.equal(h.said.at(-1)[1].wins,0)
  for(let i=1;i<MOST;i++)h.b.ask(a,'s1',{k:keyOf({t:'pokerlaud',x:i,z:0}),o:{open:{len:'short'}}},0);h.b.ask(a,'s1',{k:keyOf({t:'pokerlaud',x:9,z:0}),o:{open:{len:'short'}}},0);assert.match(h.said.at(-1)[1].no,/kahes/)
})
test('a lost connection holds the seat for 30 s, the door does not; a restart leaves nothing behind',()=>{
  const h=hall(),a=h.come(1,'ua'),b=h.come(2,'ub'),c=h.come(3,'uc');h.ask(a,{open:{len:'short'}});h.ask(b,{join:null});h.ask(c,{join:null});h.ask(a,{start:true});h.b.tick(2600)
  const t=h.b.games('h').get(K);h.w.peers.delete('s1');h.b.left(a,'h',3000);h.b.tick(3000+GRACE-100);assert.equal(people(t).length,3);const n=t.seats.find(q=>q.key==='ua').n
  const a2=h.come(9,'ua');h.b.hello(a2,'s9',[1]);const own=t.seats.find(q=>q.key==='ua');assert.equal(own.id,9);assert.equal(own.n,n);assert.equal(own.gone,0);if(live(t)&&!t.g.h.p[n].f)assert.ok(!/^\?+$/.test(h.of('s9').at(-1).all[0][1].g.h.deck),'the same cards again')
  h.w.peers.delete('s2');h.b.left(b,'h',40000);h.b.tick(40000+GRACE+100);assert.equal(people(t).length,2)
  c.home='';h.b.left(c,'h',90000);assert.equal(people(t).length,1);for(let i=0;i<9;i++)h.b.tick(100000+i*9000);assert.equal(h.b.games('h').get(K).st,'over');assert.equal(h.book.of('ua'),0,'nobody wins by locking the door')
  h.b.left(a2,'h',200000);h.w.peers.delete('s9');h.b.tick(200000+GRACE+1);assert.equal(h.b.size,0)
  const again=homePoker(h.w,{book:h.book});assert.equal(again.size,0)
  // The table is sold or moved.
  const d=h.come(20,'ud');h.ask(d,{open:{len:'short',bots:2,solo:true}},300000);assert.equal(h.b.size,1);h.b.changed('h',new Set());assert.equal(h.b.size,0);assert.equal(h.said.at(-1)[1].t.seats.length,0)
})
test('the host’s line is lost in the middle of an evening: the guests stay and play on for as long as the seat waits',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const h=hall(),{w}=h;Object.assign(w,{locks:{locked:()=>false,locks:()=>({})},flats:{get:()=>null},homes:{owned:()=>['valga'],view:()=>({layouts:{}})}})
  const l=byId.valga,a=h.come(1,'ua',undefined),b=h.come(2,'ub',undefined);Object.assign(a,{room:'maakler'});Object.assign(b,{room:'city',x:l.x,z:l.z})
  const door=(p,o)=>doorField.door({door:o},{s:'s'+p.id,p,now:0,c:{},w});door(a,{enter:'valga'});door(b,{visit:1});assert.equal(b.home,a.home);b.room='maakler'
  const begin=()=>{h.ask(a,{open:{len:'short'}});h.ask(b,{join:null});h.ask(a,{start:true})};begin();const tag=a.home
  w.peers.delete('s1');homeLeave(w,a);assert.equal(b.home,tag);assert.ok(h.b.games(tag).get(K).seats.find(q=>q.key==='ua').gone);t.mock.timers.tick(20000);assert.equal(b.home,tag)
  // Back in time: nobody is put out.
  const a2=h.come(9,'ua',undefined);a2.room='maakler';door(a2,{enter:'valga'});assert.equal(a2.home,tag);h.b.hello(a2,'s9',[1]);t.mock.timers.tick(20000);assert.equal(b.home,tag)
  // Not back: the visit ends. By the door it ends at once.
  w.peers.delete('s9');homeLeave(w,a2);t.mock.timers.tick(GRACE+2000);assert.equal(b.home,undefined)
  const a3=h.come(12,'ua',undefined);a3.room='maakler';b.room='city';door(a3,{enter:'valga'});door(b,{visit:12});assert.equal(b.home,tag);homeLeave(w,a3);assert.equal(b.home,undefined)
})
test('an evening won is counted once; nothing of it touches money or chips',()=>{
  const h=hall(8),touched=[];h.w.money=h.w.purse=h.w.casino=h.w.bank=new Proxy({},{get(_,k){touched.push(k);return ()=>{}}})
  const a=h.come(1,'ua'),b=h.come(2,'ub');h.ask(a,{open:{len:'short'}});h.ask(b,{join:null});h.ask(a,{start:true});const t=h.b.games('h').get(K),rand=dice(2);let now=0,due=0
  while(t.st==='play'&&now<3600e3){now+=250;const q=player(t);if(q){due||=now+2000;if(now>=due){due=0;const [k,to]=botMove(t.g,q.n,rand);h.ask(q.key==='ua'?a:b,{act:k,to:to*t.k},now)}}else h.b.tick(now)}
  assert.equal(t.st,'over');const won=t.seats.find(q=>q.n===t.won).key,lost=won==='ua'?'ub':'ua';h.b.tick(now+1);h.b.tick(now+2);assert.equal(h.book.of(won),1);assert.equal(h.book.of(lost),0);assert.deepEqual(h.of(won==='ua'?'s1':'s2').filter(m=>m.wins===1).length,1);assert.deepEqual(touched,[])
  assert.equal(pokerBook().of(undefined),0)
  const c={credits:9};pokerField.homepoker({homepoker:{hello:true}},{s:'s1',p:a,now:1,c,w:h.w});assert.equal(c.credits,8);assert.ok(h.said.at(-1)[1].all);for(const m of [5,null,[]])pokerField.homepoker({homepoker:m},{s:'s1',p:a,now:1,c,w:h.w});pokerField.homepoker({homepoker:{hello:true}},{s:'s1',p:{},now:1,c,w:h.w})
})
test('the furniture: bought like the rest, six chairs inside the place it takes',()=>{
  const c=catalog.pokerlaud;assert.equal(c.use,'poker');assert.ok(Object.values(prices).some(q=>q.pokerlaud>0));assert.equal(chairs.length,6);for(const q of chairs){assert.ok(Math.abs(q.u)+.2<=c.w/2+.01&&Math.abs(q.v)+.2<=c.d/2+.01,JSON.stringify(q));assert.ok(Math.abs(q.u)>HALF[0]||Math.abs(q.v)>HALF[1])}
})
