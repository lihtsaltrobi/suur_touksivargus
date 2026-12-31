import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Table,A,B,R,GRID,HZ,TURN,LINE,POWER,way,pockets,rails} from '../public/billiards/sim.js'
import {empty,act,tick,leave,view,judge,player,npcs,kindOf,left,free,sayOf,text,TURN_MS,IDLE,STROKE} from '../public/billiards/rules.js'
import {plays,lays,levels} from '../public/billiards/npc.js'
import {billiards,billiardBook,MOST} from '../server/billiards.mjs'
import {billiardField} from '../server/billiards.mjs'
import {proof,PROOF,SHOTS} from '../dev/billiards-proof.mjs'
import {keyOf} from '../public/plugins/home/use-rules.js'

const dice=(n=7)=>()=>(n=n*16807%2147483647)/2147483647,rack=(rand=dice())=>{const t=empty();act(t,{key:'a',id:1,name:'A'},{open:{mode:'free'}},0,rand);return t.b}
const shotOf=rand=>{const x=Math.floor(rand()*71)-35,y=Math.floor(rand()*71)-35;return {a:Math.floor(rand()*TURN),p:1+Math.floor(rand()*POWER),x,y}}
const some=rand=>{const b=Array(32).fill(null);for(let i=0;i<16;i++)for(let n=0;n<60;n++){const u=Math.round((rand()*2-1)*(A-R)*GRID),v=Math.round((rand()*2-1)*(B-R)*GRID);if(!i||free(b,u,v,'any')&&(b[0]-u)**2+(b[1]-v)**2>(2*R*GRID+20)**2){b[i*2]=u;b[i*2+1]=v;break}}return b}

test('the arithmetic of a shot is + - * / and the square root only, and a way is the sine and the cosine',()=>{
  const src=readFileSync(new URL('../public/billiards/sim.js',import.meta.url),'utf8').replace(/\/\/.*$/gm,'');assert.deepEqual([...new Set([...src.matchAll(/Math\.(\w+)/g)].map(m=>m[1]))].sort(),['floor','round','sqrt']);assert.doesNotMatch(src,/\*\*/)
  for(let a=-TURN;a<TURN;a+=1237){const q=way(a);assert.ok(Math.abs(q.u-Math.cos(a/TURN*2*Math.PI))<1e-11&&Math.abs(q.v-Math.sin(a/TURN*2*Math.PI))<1e-11,a)}
})
test('the same shot ends the same, and as it did in Chrome, Firefox and Node when this was written',async()=>{
  const rand=dice(11),t=new Table(),u=new Table()
  for(let n=0;n<40;n++){const b=n%2?some(rand):rack(rand),s=shotOf(rand);t.lay(b).strike(s);t.run();u.lay(b).strike(s);while(u.step());assert.deepEqual(t.places(),u.places());assert.equal(t.steps,u.steps);assert.deepEqual(t.down,u.down)}
  assert.equal((await proof([new URL('../public/billiards/',import.meta.url).href,SHOTS])).sum,PROOF)
})
test('a thousand breaks and more: every one ends, energy never rises, nobody leaves the table or lies in another',()=>{
  const rand=dice(3),t=new Table();let longest=0
  for(let n=0;n<1000;n++){
    const s=shotOf(rand);if(n%3)s.a=Math.floor((rand()*2-1)*9000+TURN)%TURN,s.p=60+Math.floor(rand()*41);const b=rack(rand);t.lay(b).strike(s)
    let e=t.energy();if(n<120)while(t.step()){const q=t.energy();assert.ok(q<=e*(1+1e-12)+1e-12,'energy '+n);e=q}else t.run()
    longest=Math.max(longest,t.steps/HZ);assert.ok(t.steps<30*HZ,'ends '+n)
    let on=0;for(let i=0;i<16;i++){
      if(!t.on[i])continue;on++
      const p=Math.abs(t.u[i]),q=Math.abs(t.v[i]);if(p>A-R+1e-4||q>B-R+1e-4)assert.ok(pockets.some(c=>(c.u-t.u[i])**2+(c.v-t.v[i])**2<.13**2),'on the cloth or in the mouth of a pocket '+n+' '+t.u[i]+' '+t.v[i])
      for(let j=i+1;j<16;j++)if(t.on[j])assert.ok(Math.sqrt((t.u[i]-t.u[j])**2+(t.v[i]-t.v[j])**2)>2*R-1e-4,'apart '+n)
    }
    assert.equal(on+t.down.length,16)
  }
  assert.ok(longest>4)
})
test('a ball feels like one: straight on, off the cushion, back with underspin, on with topspin, aside with side spin',()=>{
  const t=new Table(),b=Array(32).fill(null),put=(i,u,v)=>{b[i*2]=Math.round(u*GRID);b[i*2+1]=Math.round(v*GRID)},end=(s,i=0)=>{t.lay(b).strike({x:0,y:0,...s});t.run();return [t.u[i],t.v[i]]}
  put(0,-.8,0);const [u,v]=end({a:0,p:20});assert.ok(u>-.4&&Math.abs(v)<1e-9);assert.ok(end({a:0,p:60})[0]!==u)
  put(0,-.3,0);put(1,.4,0);const after=y=>{t.lay(b).strike({a:0,p:45,x:0,y});while(t.first<0)t.step();for(let i=0;i<HZ*.4;i++)t.step();return t.u[0]+2*R-.4},stop=after(-30),back=after(-50),on=after(40);assert.ok(Math.abs(stop)<.09,'stops '+stop);assert.ok(back<stop&&stop<on,[back,stop,on].join());assert.equal(t.first,1)
  b[2]=b[3]=null;put(0,.4,0);const side=x=>{t.lay(b).strike({a:TURN/4,p:40,x,y:0});for(let i=0;i<HZ;i++)t.step();return t.u[0]-.4};assert.ok(side(45)*side(-45)<0&&Math.abs(side(0))<1e-9)
  put(0,A-.3,B-.3);const [cu,cv]=[pockets.find(c=>c.u>0&&c.v>0)].flatMap(c=>[c.u,c.v]);t.lay(b).strike({a:Math.round(Math.atan2(cv-(B-.3),cu-(A-.3))/2/Math.PI*TURN),p:20});t.run();assert.deepEqual(t.down,[0],'into the corner')
  assert.equal(rails.length,18);assert.equal(pockets.length,6)
})
test('the rack: the white ball behind the line, all fifteen there, the black in the middle, both kinds at the back',()=>{
  const rand=dice(5);for(let n=0;n<50;n++){const b=rack(rand);assert.equal(b.filter(Number.isInteger).length,32);assert.ok(b[0]<=LINE*GRID);assert.equal(b[17],0);const back=[...Array(16).keys()].filter(i=>Math.abs(b[i*2]-Math.max(...b.filter((_,k)=>k%2===0)))<9&&Math.abs(b[i*2+1])>9000);assert.equal(back.length,2);assert.notEqual(kindOf(back[0]),kindOf(back[1]))}
})
const game=(o={})=>({mode:'duo',turn:{side:0,n:0},groups:[null,null],shots:3,b:Array(32).fill(1),seats:[],...o}),gone=(...l)=>{const b=Array(32).fill(1);for(const i of l)b[i*2]=b[i*2+1]=null;return b}
test('what a shot means',()=>{
  const j=(t,first,...down)=>judge(t,{first,down})
  assert.deepEqual(j(game(),3).again,false);assert.equal(j(game(),3).foul,false)
  let r=j(game(),3,3);assert.ok(r.again);assert.deepEqual(r.groups,[0,1]);r=j(game({turn:{side:1,n:0}}),3,3);assert.deepEqual(r.groups,[1,0])
  r=j(game(),3,0,3);assert.equal(r.why,'white');assert.ok(r.foul&&!r.groups&&!r.again)
  assert.equal(j(game(),-1).why,'none');const g={groups:[0,1]}
  assert.equal(j(game(g),9).why,'wrong');assert.equal(j(game(g),8).why,'black');assert.equal(j(game(g),2).foul,false)
  assert.equal(j(game(g),2,9).again,false);assert.equal(j(game(g),2,9,2).again,true)
  const last=game({...g,b:gone(1,2,3,4,5,6,7)});assert.equal(j(last,8,8).won,true);assert.equal(j(last,8,8,0).lost,true);assert.equal(j(last,9).why,'wrong');assert.equal(j(last,8).foul,false)
  assert.equal(j(game(g),2,8).lost,true);assert.equal(j(game(),2,8).lost,true);r=j(game({shots:0}),2,8);assert.ok(r.spot&&!r.lost&&!r.foul)
  assert.ok(j({...game(),mode:'free'},-1,0).foul);assert.ok(text.length<=5&&text.join(' ').length<480)
})
const A1={key:'a',id:1,name:'Aavo'},B1={key:'b',id:2,name:'Berta'},A2={key:'c',id:3,name:'Ciia'},B2={key:'d',id:4,name:'Dora'}
function duo(...who){const t=empty(),rand=dice(9);act(t,who[0],{open:{mode:'duo'}},0,rand);for(const w of who.slice(1))assert.ok(act(t,w,{join:null},0,rand).ok);return t}
const roll=(t,now=t.until)=>{while(t.st==='roll')tick(t,t.until,dice())}
test('friends: nobody begins alone, two sides of two, a turn each in order, and the server alone says how a shot ends',()=>{
  let t=duo(A1);assert.ok(act(t,A1,{start:true},0).why);t=duo(A1,B1,A2,B2);assert.ok(act(t,{key:'e',id:5,name:'E'},{join:null},0).why);assert.deepEqual(t.seats.map(q=>q.side),[0,1,0,1])
  assert.ok(act(t,A1,{start:true},0,()=>.1).ok);assert.equal(player(t).key,'a');assert.equal(t.hand,'line')
  assert.ok(!act(t,B1,{shoot:{a:0,p:50,x:0,y:0}},1).ok,'not their turn')
  for(const bad of [{a:.5,p:50},{a:0,p:0},{a:0,p:101},{a:-1,p:5},{a:TURN,p:5},{a:0,p:50,x:45,y:45},{a:0,p:50,x:'1'},{}])assert.deepEqual(act(t,A1,{shoot:bad},1),{},JSON.stringify(bad))
  assert.ok(act(t,A1,{lay:{u:0,v:0}},1).why,'behind the line');assert.ok(act(t,A1,{lay:{u:-90000,v:20000}},1).ok)
  assert.ok(act(t,A1,{shoot:{a:0,p:2}},1000).ok);assert.equal(t.st,'roll');assert.equal(t.shot.at,1000+STROKE);assert.ok(!act(t,A1,{shoot:{a:0,p:9}},1001).ok,'sent twice is one shot');assert.ok(!tick(t,1200))
  // The page works out the same from what it is sent.
  const v=view(t),p=new Table();p.lay(v.shot.from).strike(v.shot);p.run();assert.deepEqual(p.places(),v.shot.after);assert.ok(!JSON.stringify(v).includes('"key"'))
  roll(t);assert.equal(t.say.k,'foul');assert.equal(player(t).key,'b');assert.equal(t.hand,'any')
  const order=[];for(let i=0;i<5;i++){order.push(player(t).key);if(t.hand)act(t,player(t),{lay:{u:-100000,v:-50000}},0);act(t,{key:player(t).key},{shoot:{a:TURN/2,p:1}},t.until);roll(t);if(t.st!=='aim')break}
  assert.deepEqual(order,['b','c','d','a','b'])
})
test('a turn has its time; who twice does nothing gets up, and the game ends cleanly',()=>{
  const t=duo(A1,B1);act(t,A1,{start:true},0,()=>.1);assert.equal(t.until,TURN_MS);assert.ok(tick(t,TURN_MS));assert.equal(t.say.why,'time');assert.equal(player(t).key,'b');act(t,B1,{shoot:{a:TURN/2,p:1}},t.until-5);roll(t);assert.equal(player(t).key,'a')
  tick(t,t.until);assert.equal(t.st,'over');assert.equal(t.won,1);assert.equal(t.say.k,'slow');assert.equal(t.seats.length,1);assert.ok(!t.done,'no win where nobody has really played')
  tick(t,t.until+IDLE);assert.equal(t.seats.length,0)
})
test('who leaves: a partner plays on, an empty side loses, practice and the computer’s game are gone',()=>{
  let t=duo(A1,B1,A2,B2);act(t,A1,{start:true},0,()=>.1);leave(t,'a',5);assert.equal(t.st,'aim');assert.equal(player(t).key,'c');leave(t,'b',6);leave(t,'d',7);assert.equal(t.st,'over');assert.equal(t.won,0);assert.match(sayOf(t),/lahkus/);leave(t,'c',8);assert.equal(t.seats.length,0)
  t=empty();act(t,A1,{open:{mode:'npc',level:2}},0);act(t,A1,{shoot:{a:0,p:80,x:0,y:0}},1);assert.ok(act(t,A1,{leave:true},2).ok);assert.equal(t.seats.length,0);assert.equal(t.mode,null)
  t=duo(A1,B1);leave(t,'b',1);assert.equal(t.st,'lobby');assert.ok(act(t,B1,{join:0},1).ok);assert.equal(t.seats[1].side,0);assert.ok(act(t,B1,{swap:true},1).ok);assert.equal(t.seats[1].side,1)
  t.shots=9;act(t,A1,{start:true},2);t.shots=9;act(t,player(t),{shoot:{a:0,p:50,x:0,y:0}},3);leave(t,player(t).key,4);assert.equal(t.st,'over');assert.ok(t.done);assert.equal(t.won,t.seats[0].side)
})
test('the computer plays by the rules at three strengths, every game ends, and quickly enough for the server',()=>{
  const won=[0,0,0,0];let slow=0
  for(const L of [1,2,3])for(let n=0;n<14;n++){
    const rand=dice(100*L+n),t=empty();let now=0;act(t,A1,{open:{mode:'npc',level:L}},now,rand);let k=0
    while(t.st!=='over'&&k++<900){
      if(t.st==='aim'&&!npcs(t)){const q={...t,level:2};if(t.hand==='any')assert.ok(act(t,A1,{lay:lays(q,rand)},now,rand).ok);assert.ok(act(t,A1,{shoot:plays({...t,level:2},rand)},now,rand).ok)}
      else{now=t.until;const s=performance.now();tick(t,now,rand);slow=Math.max(slow,performance.now()-s)}
    }
    assert.equal(t.st,'over','ends');won[L]+=t.won
  }
  assert.ok(won[1]<won[3],won.join());assert.ok(won[3]>=8,won.join());assert.ok(slow<250,'at once '+slow);assert.equal(Object.keys(levels).length,3)
})

// ---- The server.
function hall(){
  const peers=new Map(),said=[],w={peers,send:(s,m)=>said.push([s,m.billiard])},book=billiardBook(),b=billiards(w,{book,rand:dice(4)});w.homeGames={billiard:b}
  const come=(id,uid,home='h')=>{const p={id,uid,name:'N'+id,home};peers.set('s'+id,p);return p}
  return {w,b,book,said,come,ask:(p,o,now=0)=>b.ask(p,'s'+p.id,o,now),of:s=>said.filter(q=>q[0]===s).map(q=>q[1])}
}
const K=keyOf({t:'billiard',x:0,z:0})
test('the server: only at home, only at a billiard table, everybody there gets the same, the rest nothing',()=>{
  const h=hall(),a=h.come(1,'ua'),b=h.come(2,'ub'),c=h.come(3,'uc','other'),d=h.come(4,'ud','')
  h.ask(d,{k:K,o:{open:{mode:'free'}}});h.ask(a,{k:keyOf({t:'sofa',x:0,z:0}),o:{open:{mode:'free'}}});h.ask(a,{k:K,o:{shoot:{a:0,p:9}}});h.ask(a,{k:'x',o:null});assert.equal(h.said.length,0)
  h.ask(a,{k:K,o:{open:{mode:'duo'}}});h.ask(b,{k:K,o:{join:null}});h.ask(a,{k:K,o:{start:true}});assert.deepEqual(h.of('s1'),h.of('s2'));assert.equal(h.of('s3').length,0)
  const now=player(h.b.games('h').get(K)),p=now.key==='ua'?a:b,o=p===a?b:a;h.ask(p,{k:K,aim:[5,6,7,8]},1000);assert.deepEqual(h.of('s'+o.id).at(-1),{k:K,aim:[5,6,7,8]});const n=h.said.length;h.ask(p,{k:K,aim:[5,6,7,9]},1050);h.ask(o,{k:K,aim:[5,6,7,9]},2050);h.ask(p,{k:K,aim:['x',6,7,9]},3050);assert.equal(h.said.length,n)
  h.ask(p,{k:K,o:{shoot:{a:0,p:90,x:0,y:0}}},5000);const t=h.of('s1').at(-1).t;assert.equal(t.st,'roll');assert.ok(!JSON.stringify(h.said).includes('"ua"'),'nobody’s key goes out')
  // One who comes in the middle sees it as it is.
  const e=h.come(5,'ue');h.b.hello(e,'s5');assert.deepEqual(h.of('s5')[0].all,[[K,t]]);assert.deepEqual(h.of('s5')[0].wins,{wins:0,npc:0})
  for(let i=0;i<MOST-1;i++)h.ask(a,{k:keyOf({t:'billiard',x:i+1,z:0}),o:{open:{mode:'duo'}}});h.ask(e,{k:keyOf({t:'billiard',x:9,z:0}),o:{open:{mode:'free'}}});assert.match(h.said.at(-1)[1].no,/neljas/)
})
test('a lost connection: the seat waits a little, the page that comes back has it at once, else the game ends cleanly',()=>{
  const h=hall(),a=h.come(1,'ua'),b=h.come(2,'ub');h.ask(a,{k:K,o:{open:{mode:'duo'}}});h.ask(b,{k:K,o:{join:null}});h.ask(a,{k:K,o:{start:true}})
  const t=h.b.games('h').get(K);h.w.peers.delete('s1');h.b.left(a,'h',1000);h.b.tick(2000);assert.equal(t.seats.length,2)
  const a2=h.come(9,'ua');h.b.hello(a2,'s9',[1]);assert.equal(t.seats.find(q=>q.key==='ua').id,9);assert.equal(t.seats.find(q=>q.key==='ua').gone,0);h.b.tick(40000);assert.equal(t.seats.length,2)
  // The server still thinks the old connection alive: the page names it. Somebody else naming it gets nothing.
  const x=h.come(10,'ux');h.b.hello(x,'s10',[9]);assert.equal(t.seats.find(q=>q.key==='ua').id,9);const a3=h.come(11,'ua');h.b.hello(a3,'s11',[1,9]);assert.equal(t.seats.find(q=>q.key==='ua').id,11)
  h.w.peers.delete('s2');h.b.left(b,'h',41000);h.b.tick(41000+31000);assert.equal(t.st,'over');assert.equal(t.won,t.seats[0].side);h.b.left(a3,'h',80000);h.b.tick(120000);assert.equal(h.b.size,0)
  // Out of the door, or put out by the owner: up at once, and that is no win.
  const y=h.come(20,'uy'),z=h.come(21,'uz');h.ask(y,{k:K,o:{open:{mode:'duo'}}});h.ask(z,{k:K,o:{join:null}});h.ask(y,{k:K,o:{start:true}});h.b.games('h').get(K).shots=20;z.home='';h.b.left(z,'h',5);assert.equal(h.b.games('h').get(K).st,'over');assert.deepEqual(h.book.of('uy'),{wins:0,npc:0});h.b.left(y,'h',6);assert.equal(h.b.size,0)
  // The furniture goes: so does its game.
  h.ask(a2,{k:K,o:{open:{mode:'free'}}},130000);assert.equal(h.b.size,1);h.b.changed('h',new Set());assert.equal(h.b.size,0);assert.equal(h.said.at(-1)[1].t.seats.length,0)
})
test('wins are counted for those who won, people and the computer apart; nothing else is kept',()=>{
  const h=hall(),a=h.come(1,'ua'),b=h.come(2,'ub');h.ask(a,{k:K,o:{open:{mode:'duo'}}});h.ask(b,{k:K,o:{join:null}});h.ask(a,{k:K,o:{start:true}});const t=h.b.games('h').get(K);t.shots=20;h.ask(b,{k:K,o:{leave:true}},50)
  assert.deepEqual(h.book.of('ua'),{wins:1,npc:0});assert.deepEqual(h.book.of('ub'),{wins:0,npc:0});assert.deepEqual(h.of('s1').find(m=>m.wins).wins,{wins:1,npc:0});h.b.tick(60);assert.equal(h.book.of('ua').wins,1,'once')
  h.book.won('ua',true);h.book.won(null,true);assert.deepEqual(h.book.of('ua'),{wins:1,npc:1});assert.deepEqual(h.book.of(undefined),{wins:0,npc:0})
  const c={credits:9};billiardField.billiard({billiard:{hello:true}},{s:'s1',p:a,now:1,c,w:h.w});assert.equal(c.credits,8);assert.ok(h.said.at(-1)[1].all);billiardField.billiard({billiard:5},{s:'s1',p:a,now:1,c,w:h.w});billiardField.billiard({billiard:{hello:true}},{s:'s1',p:{},now:1,c,w:h.w});assert.equal(c.credits,8)
})
