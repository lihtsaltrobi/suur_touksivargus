// B2077: the things one uses at home: the rules (plugins/home/use-rules.js), the server's shared state (server/home-use.mjs), the
// words of a neon sign, and that everything ends when somebody or something goes.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/plugins/home/use-rules.js'
import {catalog,wire,readLayout,validLayout,fresh,hang,facesOf,room,canPlace} from '../public/plugins/home/layout.js'
import {homeUse} from '../server/home-use.mjs'
import {homeUseField} from '../server/msg/homeuse.mjs'
import {leave,homeChanged,show} from '../server/msg/homelock.mjs'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'
import {scoreBook} from '../server/scores.mjs'

const mari={id:1,name:'Mari'},ott={id:2,name:'Ott'},sofa=R.keyOf({t:'sofa',x:1,z:2}),tv=R.keyOf({t:'tv',x:-3,z:.25}),dart=R.keyOf({t:'dartboard',x:-5.94,z:0,y:1.27})
test('everything with a use does something, and the things of the row are there',()=>{
  for(const [t,c] of Object.entries(catalog)){
    const use=R.useOf(t);if(c.use)assert.equal(use,c.use);if(!use)continue
    assert.ok(R.placesOf(t).length||R.stepsOf(t)||R.pokeOf(t)||use==='dart'||use==='cups'||use==='billiard'||use==='poker',t+' '+use)
    for(const s of R.placesOf(t))assert.ok(R.poses[s.pose]||['play','strum','wash','ride'].includes(s.pose),t+' '+s.pose)
    if(R.pokeOf(t))assert.ok(R.sayings[R.pokeOf(t)].length>=2&&(R.words[R.pokeOf(t)]),t)
    assert.deepEqual(R.parse(R.keyOf({t,x:-1.234,z:5,y:1.5})),{t,use})
  }
  for(const t of ['arcade','dartboard','turntable','speaker','bigtv','tv','barcounter','hottub','fireplace','aquarium','neon','wallscooter','trophyshelf','piano','sofa','bed','leathersofa','ironbed','blacktv'])assert.ok(R.useOf(t),t)
  assert.equal(R.parse('nothing@1,2,0'),null);assert.equal(R.parse('constructor@1,2,0'),null);assert.equal(R.parse('table@1,2,0'),null);assert.equal(R.parse('sofa@1,2'),null);assert.equal(R.parse(5),null)
  assert.ok(listings.some(l=>roomOf(l).plan?.zones.some(z=>z.kind==='saun'&&R.saunaOf(z).spots.length>=1)))
})
test('a seat is one person’s; a second takes the other, and one leaves the old place for the new',()=>{
  const s=R.empty();assert.ok(R.act(s,mari,{take:{k:sofa,n:0}},5).ok);assert.match(R.act(s,ott,{take:{k:sofa,n:0}},6).why,/võetud/);assert.ok(R.act(s,ott,{take:{k:sofa,n:1}},7).ok)
  assert.ok(R.act(s,mari,{take:{k:R.keyOf({t:'chair',x:0,z:0}),n:0}},8).ok);assert.equal(Object.keys(s.users).length,2);assert.ok(R.act(s,ott,{take:{k:sofa,n:0}},9).ok)
  for(const bad of [{k:sofa,n:2},{k:sofa,n:-1},{k:sofa,n:.5},{k:tv,n:0},{k:'x',n:0},{}])assert.ok(!R.act(s,mari,{take:bad},9).ok)
  assert.ok(R.act(s,mari,{free:true},9).ok);assert.ok(!R.act(s,mari,{free:true},9).ok);for(const o of [null,5,{},{set:1},{poke:{}},{dart:{x:0,y:0}}])assert.ok(!R.act(s,mari,o,9).ok)
})
test('switches keep to their steps, the music is one for the home, and the list has an end',()=>{
  const s=R.empty(),k=R.keyOf({t:'turntable',x:0,z:0,y:.75}),b=R.keyOf({t:'speaker',x:1,z:0})
  assert.ok(R.act(s,mari,{set:{k:tv,v:R.channels.length-1}},5).ok);assert.ok(!R.act(s,mari,{set:{k:tv,v:R.channels.length}},5).ok);assert.ok(!R.act(s,mari,{set:{k:sofa,v:1}},5).ok);assert.ok(!R.act(s,mari,{set:{k:tv,v:'1'}},5).ok)
  R.act(s,mari,{set:{k,v:2}},6);assert.deepEqual(s.music,{v:2,k,at:6});R.act(s,ott,{set:{k:b,v:0}},7);assert.equal(s.music,null)
  for(let i=0;i<200;i++)R.act(s,mari,{set:{k:'lamp@'+i+',0,0',v:1}},8);assert.equal(Object.keys(s.on).length,R.mostOn)
  assert.equal(R.valueOf(s,'neon@0,0,0','neon'),1);assert.equal(R.valueOf(s,'lamp@999,0,0','lamp'),0)
})
test('darts: the board counts as the real one, three in a turn, the best are kept',()=>{
  const at=(n,r)=>{const a=R.sectors.indexOf(n)*Math.PI/10;return [r*Math.sin(a),r*Math.cos(a)]}
  assert.equal(R.points(0,0),50);assert.equal(R.points(.06,0),25);assert.equal(R.points(...at(20,.6)),60);assert.equal(R.points(...at(6,.98)),12);assert.equal(R.points(...at(11,.8)),11);assert.equal(R.points(...at(3,.3)),3);assert.equal(R.points(1.01,0),0);assert.equal(R.sectors.reduce((a,b)=>a+b),210)
  const s=R.empty();assert.ok(!R.act(s,mari,{dart:{x:0,y:0}},1).ok,'only the one at the line throws');R.act(s,mari,{take:{k:dart,n:0}},1);assert.match(R.act(s,ott,{take:{k:dart,n:0}},1).why,/viskab/)
  for(let i=0;i<4;i++)R.act(s,mari,{dart:{x:0,y:0}},2);assert.equal(s.darts[dart].shots.length,1);assert.deepEqual(s.darts[dart].best,[{name:'Mari',n:150}])
  assert.ok(!R.act(s,mari,{dart:{x:NaN,y:0}},2).ok&&!R.act(s,mari,{dart:{x:9,y:0}},2).ok);R.gone(s,1);assert.equal(s.darts[dart].who,null);R.act(s,ott,{take:{k:dart,n:0}},3);for(let i=0;i<3;i++)R.act(s,ott,{dart:{x:1.5,y:0}},3);assert.deepEqual(s.darts[dart].best.map(b=>b.name),['Mari','Ott'])
  let near=0;for(let t=0;t<60;t+=.05){const p=R.aim(t);assert.ok(Math.hypot(p.x,p.y)<1.2);if(R.points(p.x,p.y)>=25)near++}assert.ok(near>4&&near<200,'the middle can be hit, not all the time: '+near)
})
test('furniture that goes takes its users and what was on with it; the rest stays',()=>{
  const s=R.empty();R.act(s,mari,{take:{k:sofa,n:0}},1);R.act(s,ott,{take:{k:dart,n:0}},1);R.act(s,ott,{dart:{x:0,y:0}},1);R.act(s,ott,{set:{k:tv,v:1}},1);R.act(s,ott,{set:{k:'turntable@0,0,75',v:1}},1);R.act(s,{id:3},{take:{k:'saun@100,200,0',n:0}},1)
  const layout=wire({...fresh(),items:[{t:'sofa',r:0,x:1,z:2},{t:'neon',r:0,x:0,z:-4.965,y:1.5}]});assert.ok(R.keysOf(layout).has('neon@0,-497,150')||R.keysOf(layout).has('neon@0,-496,150'))
  assert.ok(R.prune(s,R.keysOf(layout)));assert.deepEqual(Object.keys(s.users).sort(),['1','3']);assert.deepEqual([s.on,s.darts,s.music],[{},{},null]);assert.ok(!R.prune(s,R.keysOf(layout)))
})
test('the words of a neon sign: cleaned on the server too, kept in the part an older release leaves alone',()=>{
  assert.equal(R.neonText('  Õlu \n&  Saun♥ '),'Õlu & Saun♥');assert.equal(R.neonText('<b>x</b>'),'bx/b'.replace('/',''));assert.equal(R.neonText('a\u202eb\u0000c😀'),'a b c');assert.equal([...R.neonText('W'.repeat(99))].length,R.neonMost);for(const v of [null,5,{},[],'  '])assert.equal(R.neonText(v),'')
  const f=facesOf(room).find(f=>f.r===1),q=hang('neon',f,0,1.6);assert.ok(canPlace(q,[]));const l={...fresh(),items:[{...q,s:'Mari baar'}]},sent=wire(l)
  assert.deepEqual(sent.items,[]);assert.equal(sent.more.i[0][6],'Mari baar');assert.equal(readLayout(sent).items[0].s,'Mari baar');assert.equal(validLayout(sent).items[0].s,'Mari baar')
  sent.more.i[0][6]='<img src=x>'+'y'.repeat(50);const v=validLayout(sent).items[0].s;assert.ok(!/[<>=]/.test(v)&&v.length<=14,v);sent.more.i[0][6]={};assert.equal(validLayout(sent).items[0].s,undefined)
  assert.equal(readLayout({...fresh(),items:[{t:'sofa',r:0,x:0,z:0,s:'x'}]}).items[0].s,undefined);assert.equal(wire({...fresh(),items:[q]}).more.i[0].length,6)
})
function world(){
  const peers=new Map(),out=[],w={peers,scores:scoreBook(),send:(s,o)=>out.push([s,o])};w.homeUse=homeUse(w)
  const come=(s,p,tag)=>{peers.set(s,p);show(w,p,'x',tag,0,1);return p},say=(s,m,now=1000)=>homeUseField.homeuse({homeuse:m},{s,p:peers.get(s),now,c:{credits:9},w})
  return {w,out,come,say,take:()=>out.splice(0)}
}
test('server: all in one home see the same and nobody else does; leaving frees the seat; the last one ends it',()=>{
  const {w,come,say,take}=world(),a=come('a',{...mari,uid:'u1'},'e:1'),b=come('b',{...ott,uid:'u2'},'e:1');come('c',{id:3,name:'Kai',uid:'u3'},'e:2')
  say('a',{hello:true});assert.deepEqual(take().map(q=>q[0]),['a']);say('a',{take:{k:sofa,n:0}});let got=take();assert.deepEqual(got.map(q=>q[0]),['a','b']);assert.equal(got[1][1].homeuse.s.users[1].k,sofa)
  say('b',{take:{k:sofa,n:0}});got=take();assert.equal(got.length,1);assert.match(got[0][1].homeuse.no,/võetud/);say('b',{set:{k:tv,v:2}});take();say('b',{poke:R.keyOf({t:'sleepcat',x:0,z:0})});got=take();assert.equal(got.length,2);assert.equal(got[0][1].homeuse.poke.n,got[1][1].homeuse.poke.n)
  leave(w,a);got=take().filter(q=>q[1].homeuse);assert.deepEqual(got.map(q=>q[0]),['b']);assert.deepEqual(got[0][1].homeuse.s.users,{});say('a',{take:{k:sofa,n:0}});assert.equal(take().length,0,'outside nobody uses anything')
  say('b',{poke:R.keyOf({t:'sleepcat',x:0,z:0})},1500);assert.equal(take().length,0,'not a flood of lines')
  assert.equal(w.homeUse.size,1);leave(w,b);assert.equal(w.homeUse.size,0,'the television does not go on in an empty home')
})
test('server: the owner’s cups go to guests too, best place first; the owner’s change of furniture stands everybody up',()=>{
  const {w,come,say,take}=world();w.scores.put('tunnel','own','Mari',20,1);w.scores.put('skate','other','Ott',900,1);w.scores.put('skate','own','Mari',500,2)
  const p=come('a',{...mari,uid:'own'},'z');say('a',{hello:true});assert.deepEqual(take()[0][1].homeuse.cups,[],'none in a home that is for sale');leave(w,p)
  w.homeUse.hello({...mari,home:'e:9'},'a','own');assert.deepEqual(take()[0][1].homeuse.cups.map(q=>[q.g,q.r]),[['tunnel',1],['skate',2]])
  assert.deepEqual([1,2,3,4,10,11].map(R.metal),[0,1,1,2,2,3])
  // homeChanged knows the home by its owner.
  const o={id:7,name:'Omanik',uid:'own',flat:'f1'};w.peers.set('o',o);o.home='k:f1';w.homeUse.ask(o,'o',{take:{k:sofa,n:0}},1);assert.equal(w.homeUse.size,1)
  homeChanged(w,o,'korter',wire({...fresh(),items:[]}));assert.deepEqual(w.homeUse.state('k:f1').users,{})
})
