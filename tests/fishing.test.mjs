// B1943: fishing: what bites where and when, the cast, the fight, and what the server lets through.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as F from '../public/fish-rules.js'
import {fishery,fishBook} from '../server/fishing.mjs'
import {fishing} from '../server/msg/fishing.mjs'
import {scoresField} from '../server/msg/scores.mjs'
import {scoreBook} from '../server/scores.mjs'
import {caps} from '../public/earn-rules.js'

const at={h:13,season:'summer',rain:0,cloud:.2,wind:.4},share=(id,r,n,name,sign)=>F.chances(id,r,{...at,...n},sign).find(q=>q[0]===name)?.[1]||0
const dice=(s=1)=>()=>(s=(s*16807)%2147483647)/2147483647

test('twelve waters, each with its own fish and only those',()=>{
  assert.deepEqual(F.spotIds,['tiik','meri','jogi','peipsi','vorts','parnu','narva','haapsalu','sorve','ahja','nikerjarv','kasmu'],'new ones come last: the schools count by the place in the list')
  for(const id of F.spotIds){
    const list=F.names.filter(n=>F.kinds[n].in[id]);assert.ok(list.length>=4,id)
    for(const r of [0,.5,1])for(const h of [2,6,13,20])for(const season of ['spring','summer','autumn','winter']){
      const c=F.chances(id,r,{...at,h,season});assert.ok(Math.abs(c.reduce((s,q)=>s+q[1],0)-1)<1e-9)
      for(const [n] of c)assert.ok(F.known(n).in[id],n+' does not live in '+id)
    }
  }
  assert.ok(!F.kinds['räim'].in.tiik&&!F.kinds.karpkala.in.meri&&!F.kinds.latikas.in.meri&&F.names.length===30)
  for(const s of Object.values(F.spots))assert.equal(F.spotAt(s),F.spotIds.find(k=>F.spots[k]===s))
})
test('near or far, the hour, the season and the sky decide what bites',()=>{
  assert.ok(share('tiik',.1,{},'ahven')>4*share('tiik',.95,{},'ahven'),'the perch keeps close')
  assert.ok(share('tiik',.9,{},'karpkala')>10*share('tiik',.05,{},'karpkala'),'the carp far out')
  assert.ok(share('jogi',.8,{h:23},'koha')>2*share('jogi',.8,{h:13},'koha'),'the pikeperch by night')
  assert.ok(share('jogi',.8,{h:1,season:'winter',rain:.4,cloud:.8},'luts')>.4&&share('jogi',.8,{},'luts')<.02,'the burbot in a winter night')
  assert.ok(share('meri',.8,{season:'spring'},'tuulehaug')>5*share('meri',.8,{season:'autumn'},'tuulehaug'),'the garfish with the lilacs')
  assert.equal(share('tiik',.4,{season:'winter'},'linask'),0,'the tench sleeps in winter')
  assert.ok(share('tiik',.1,{season:'spring'},'ostukäru')>3*share('tiik',.1,{},'ostukäru'),'shopping carts when the ice has gone')
  assert.equal(share('tiik',.95,{},'kummik'),0,'no boots far out')
})
test('the signs on the water are the same for everybody, tell the kind, and stay a while',()=>{
  const seen=new Set()
  for(const id of F.spotIds)for(let i=0;i<60;i++){
    const ms=1.8e12+i*17e3,a=F.schools(id,ms,at);assert.deepEqual(a,F.schools(id,ms,at));assert.equal(a.length,2)
    for(const q of a){seen.add(q.sign);assert.ok(q.until>ms&&q.until<=ms+F.stays*1000);const l=F.local(F.spots[id],q);assert.ok(l.v>2.5&&l.v<=F.spots[id].reach[1]+.01);assert.equal(F.schoolAt(id,{x:q.x+.5,z:q.z},ms,at)?.sign!==undefined,true)}
  }
  assert.deepEqual([...seen].sort(),['bubbles','rings','swirl'])
  assert.ok(share('tiik',.3,{},'haug','swirl')>3*share('tiik',.3,{},'haug'),'a swirl means a pike')
  for(const name of F.names)assert.ok(F.kinds[name].say.length>20&&F.signs[F.kinds[name].sign]&&F.manner[F.kinds[name].bite])
})
test('skill beats luck: who reads the water earns more and bigger fish, sooner',()=>{
  const mean=(r,sign,n)=>{const d=dice(7);let kg=0,wait=0;for(let i=0;i<4000;i++){const c=F.draw('tiik',r,{...at,...n},sign,d);kg+=c.kg;wait+=F.biteOf(c.name,sign,d).at}return [kg/4000,wait/4000]}
  const blind=mean(.15,null,{}),seen=mean(.8,'bubbles',{h:20})
  assert.ok(seen[0]>4*blind[0]&&seen[1]<blind[1]*.6,JSON.stringify([blind,seen]))
})
test('length follows from weight, small ones go back, and pay keeps within the cap',()=>{
  assert.ok(Math.abs(F.lengthOf('haug',5)-87.5)<2&&Math.abs(F.lengthOf('ahven',.2)-24.5)<1)
  for(const n of F.names){const [a,b]=F.kinds[n].kg;assert.ok(F.lengthOf(n,a)<F.lengthOf(n,b));for(const kg of [a,(a+b)/2,b]){const pay=F.payOf(n,kg,F.lengthOf(n,kg));assert.ok(pay>=0&&pay<=caps.fishing.each&&Number.isInteger(pay));assert.equal(pay===0,F.under(n,F.lengthOf(n,kg))||F.kinds[n].barred===true,n+kg)}}
  assert.ok(F.under('haug',F.lengthOf('haug',.5))&&!F.under('haug',F.lengthOf('haug',1.2)))
  for(const n of Object.keys(F.junk))assert.ok(F.payOf(n,0,0)<=caps.fishing.each)
  const d=dice(3);for(let i=0;i<3000;i++){const c=F.draw('meri',i%10/10,at,null,d);assert.ok(!c.kg||F.possible('meri',c.name,c.kg),JSON.stringify(c))}
})
test('the mark swings out and back, and the cast lands where it was let go',()=>{
  assert.equal(F.charge(0),0);assert.equal(F.charge(F.chargeTime),1);assert.ok(Math.abs(F.charge(F.chargeTime*1.5)-.5)<1e-9)
  for(const s of Object.values(F.spots)){const near=F.target(s,s,0,0),far=F.target(s,s,.5,1);assert.ok(Math.abs(F.local(s,near).v-s.reach[0])<1e-6&&F.local(s,far).u>0,s.name);assert.ok(F.farness(s,far)>.75&&F.depthAt(s,1)>F.depthAt(s,0))}
})
// ---- The fight.
const good=s=>({reel:!s.run&&!s.warn||s.pull<.2,steer:s.side*s.to>.15?-s.to:0}),mash=()=>({reel:true}),idle=()=>({}),straight=s=>({reel:!s.run&&!s.warn})
const fights=(o,how,n=40)=>{const r={};let t=0;for(let i=0;i<n;i++){const s=F.hook({d:9,seed:i*131+7,...o});while(!s.out)F.play(s,how(s));r[s.out]=(r[s.out]||0)+1;t+=s.t}return {...r,t:t/n}}
test('a small fish comes up at once, a bigger one fights longer',()=>{
  assert.equal(F.strength('särg',.4),0);assert.equal(F.strength('ahven',.6),0);assert.ok(F.strength('haug',3)>F.strength('haug',1.5))
  const t=[.2,.45,.7,1].map(power=>{const r=fights({power,to:1},good);assert.equal(r.land,40,'a good angler lands it: '+JSON.stringify(r));return r.t})
  assert.ok(t[0]<16&&t[3]>22&&t[3]<60&&t.every((v,i)=>!i||v>t[i-1]),String(t))
})
test('too slack loses it, too tight breaks the line, and the reeds take it',()=>{
  assert.equal(fights({power:.2,to:0},idle).slack,40);assert.equal(fights({power:.7,to:0},idle).land,undefined)
  assert.ok(fights({power:.6,to:1},mash).break>=38);assert.ok(fights({power:.6,to:-1},straight).snag>=36)
  assert.equal(fights({power:.6,to:1,ice:true},straight).land,40,'nothing to hide in under the ice')
})
test('the same hands play the same fight',()=>{const a=F.hook({d:8,power:.5,seed:5,to:1}),b=F.hook({d:8,power:.5,seed:5,to:1});for(let i=0;i<900;i++){F.play(a,good(a));F.play(b,good(b))}assert.deepEqual(a,b)})

// ---- The server.
const setup=(o={})=>{const book=fishBook(),y=fishery({book,here:()=>({...at,...o.now}),random:dice(o.seed||11),open:true});return {book,y,p:{uid:'a',name:'Mari',room:'city',x:F.spots.tiik.x,z:F.spots.tiik.z,id:1}}}
const aim=(p,r=.4,id='tiik')=>{const q=F.target(F.spots[id],p,0,r);return {at:[q.x,q.z]}}
test('the server draws the fish and says only what the float shows',()=>{
  const {y,p}=setup();y.wish('a',{name:'haug',kg:4});const r=y.cast(p,aim(p),1e6)
  assert.ok(r.cast.bite>1e6);assert.ok(!JSON.stringify(r).includes('haug')&&!('kg' in r.cast)&&!('name' in r.cast))
  const s=y.strike(p,r.cast.bite+300);assert.ok(s.fight.power>0&&!JSON.stringify(s).includes('haug'))
  const g=y.land(p,r.cast.bite+300+F.soonest(r.cast.d)*1000+50);assert.equal(g.got.name,'haug');assert.equal(g.got.kg,4);assert.ok(g.got.first&&g.got.record&&g.got.top&&g.count)
})
test('too early, too late, twice, and landed without a fight',()=>{
  const {y,p}=setup();let r=y.cast(p,aim(p),1e6);assert.equal(y.strike(p,r.cast.bite-400).lost,'early');assert.deepEqual(y.strike(p,r.cast.bite),{})
  r=y.cast(p,aim(p),2e6);assert.equal(y.strike(p,r.cast.bite+4000).lost,'late')
  y.wish('a',{name:'karpkala',kg:9});r=y.cast(p,aim(p),3e6);y.strike(p,r.cast.bite+100);assert.equal(y.land(p,r.cast.bite+400).lost,'slack','nine kilos in a third of a second');assert.deepEqual(y.land(p,r.cast.bite+60000),{})
  y.wish('a',{name:'särg',kg:.2});r=y.cast(p,aim(p),4e6);assert.equal(y.strike(p,r.cast.bite+100).got.name,'särg');assert.deepEqual(y.strike(p,r.cast.bite+200),{});assert.deepEqual(y.land(p,r.cast.bite+9000),{})
})
test('only on foot, at a water, within reach, and not faster than hands can',()=>{
  const {y,p}=setup();let t=1e6;const no=(q,o)=>assert.ok(y.cast(q,o,t+=5000).error,JSON.stringify(o))
  no({...p,x:p.x+30},aim(p));no({...p,ride:'Car'},aim(p));no({...p,swimming:true},aim(p));no({...p,room:'x'},aim(p))
  no(p,{at:[p.x,p.z+60]});no(p,{at:[NaN,1]});no(p,{});no(p,{at:'x'});no(p,{r:.4});const b=F.target(F.spots.tiik,p,Math.PI,.4);no(p,{at:[b.x,b.z]})
  assert.ok(y.cast(p,aim(p),t+=5000).cast);assert.ok(y.cast(p,aim(p),t+200).error)
  y.wish('a',{name:'karpkala',kg:9});const r=y.cast(p,aim(p),t+=5000);y.strike(p,r.cast.bite+50);assert.equal(y.land({...p,x:p.x+40},r.cast.bite+30000).lost,'slack','walked away with it')
  y.drop('a');assert.equal(y.line('a'),null)
})
test('in winter the pond has one hole, and the cast is a depth',()=>{
  const {y,p}=setup({now:{season:'winter'}});assert.ok(y.cast(p,aim(p),1e6).error);const r=y.cast(p,{r:.5},2e6);assert.ok(r.cast.ice);const q=F.holeOf(F.spots.tiik);assert.deepEqual([r.cast.x,r.cast.z],[q.x,q.z])
  assert.ok(Math.hypot(q.x-F.float.x,q.z-F.float.z)<.05,'the hole that is drawn');assert.ok(!F.icy('meri','winter')&&!F.icy('jogi','winter'))
})
test('a page cannot wish for a fish on a real server',()=>{
  const y=fishery({book:fishBook(),here:()=>at,random:dice(5)}),p=setup().p;y.wish('a',{name:'haug',kg:9});y.cast(p,aim(p),1e6);assert.notEqual(y.line('a').kg,9)
})
test('the book keeps the number and the biggest of each kind and who leads',()=>{
  const b=fishBook();assert.ok(b.add('a','Mari','haug',2,64,1).top);const r=b.add('a','Mari','haug',1.4,57,2);assert.deepEqual([r.first,r.record,r.best,r.n],[false,false,2,2])
  assert.ok(b.add('b','Jüri','haug',3,73.5,3).top);b.add('b','Jüri','ahven',.3,28,4)
  const v=b.view('a');assert.deepEqual(Object.keys(v.mine),['haug']);assert.equal(v.mine.haug.n,2);assert.equal(v.mine.haug.kg,2);assert.equal(v.lead.haug.name,'Jüri');assert.ok(!v.lead.haug.you);assert.deepEqual(v.top.map(q=>q.kg),[3,2,.3]);assert.ok(v.top[1].you)
})
test('the message: paid by the server, small ones not, the others see it, the board is the server\'s',()=>{
  const {y,p}=setup(),sent=[],me={},you={},scores=scoreBook(),purse=[]
  const w={fishery:y,peers:new Map([[me,p],[you,{...p,id:2,uid:'b'}]]),send:(s,m)=>sent.push([s===me?'me':'you',m]),all:m=>sent.push(['all',m]),scores,money:{earn:(u,d,now,why)=>{purse.push([u,d,why]);return {money:d}}}}
  let now=1e6;const c={},say=(o,dt=2000)=>{now+=dt;fishing.fish({fish:o},{s:me,p,now,c,w})},last=k=>sent.filter(q=>q[0]===k&&q[1].fish).at(-1)?.[1].fish
  const land=(name,kg)=>{say({o:'wish',name,kg});say({o:'cast',...aim(p)});const {bite}=last('me').cast;say({o:'strike'},bite+200-now);if(last('me').fight){say({o:'at',q:[p.x+1,p.z+4,.5]},500);assert.ok(last('you').fight);say({o:'land'},20000)}return last('me').got}
  assert.ok(land('haug',5).pay===7);assert.deepEqual(purse,[['a',7,'fishing']]);assert.equal(last('you').got.name,'haug');assert.equal(last('you').by,1);assert.equal(scores.view('kala','a').mine.value,5)
  const small=land('haug',.55);assert.equal(small.pay,0);assert.equal(small.back,'Alammõõt on 50 cm');assert.equal(purse.length,1);assert.equal(y.book('a').mine.haug.n,1,'one that goes back is not counted')
  say({o:'book'});assert.ok(last('me').book.mine.haug)
  scoresField.scores({scores:{put:{game:'kala',value:49}}},{s:me,p,now:now+9e3,c:{},w});assert.equal(scores.view('kala','a').mine.value,5,'a page puts no fish on the board')
  const n=sent.length;for(const o of [null,7,{},{o:'x'},{o:'__proto__'},{o:'at',q:[1,2]},{o:'at',q:[NaN,1,1]}])say(o);assert.equal(sent.length,n)
  for(let i=0;i<30;i++)say({o:'book'},1);assert.ok(sent.length-n<8,'a flood is not answered')
})
test('the old angler says what is true now and where to throw',()=>{
  for(const id of F.spotIds)for(const h of [6,13,20,1])for(const season of ['spring','summer','autumn','winter']){
    const n={...at,h,season},b=F.best(id,n),tips=F.tips(id,n),mid=(F.kinds[b.name].r[0]+F.kinds[b.name].r[1])/2
    assert.equal(tips[0],F.kinds[b.name].say);assert.match(tips[1],F.icy(id,season)?/õngeots/:/märk/)
    assert.ok(F.chances(id,mid,n,F.kinds[b.name].sign).findIndex(q=>q[0]===b.name)<4,id+h+season+b.name)
  }
  const all=new Set(F.voiced());assert.equal(all.size,F.names.length+16)
  for(const id of F.spotIds)for(const season of ['summer','winter'])for(const t of F.tips(id,{...at,season}))assert.ok(all.has(t),t)
})
// B2105: the law as docs/fishing.md has it.
const on=(md,season)=>({...at,day:md,season})
test('undersized by the water, closed by the date, protected always: let go with one line',()=>{
  assert.deepEqual(['tiik','meri','peipsi','vorts','jogi'].map(id=>F.leastAt('angerjas',id)),[50,35,55,55,55])
  assert.deepEqual([F.leastAt('koha','vorts'),F.leastAt('koha','peipsi'),F.leastAt('lest','sorve'),F.leastAt('lest','meri'),F.leastAt('siig','peipsi'),F.leastAt('siig','narva'),F.leastAt('ahven','meri'),F.leastAt('ahven','tiik')],[51,46,21,18,40,35,21,0])
  assert.deepEqual([F.leastAt('säinas','jogi'),F.leastAt('säinas','parnu'),F.leastAt('säinas','haapsalu')],[0,38,38],'the Emajõgi does not run into the sea');for(const s of Object.values(F.spots))assert.ok(!F.spots[s.law]||F.spots[s.law].law===s.law,'a law is not called as a water under another law')
  const go=(n,id,md,s,cm=200)=>F.letGo(n,cm,id,on(md,s))
  assert.equal(go('haug','meri',301,'spring'),'closed');assert.equal(go('haug','tiik',314,'spring'),null);assert.equal(go('haug','peipsi',505,'spring'),'closed');assert.equal(go('haug','vorts',505,'spring'),null)
  assert.equal(go('haug','parnu',420,'spring'),'closed');assert.equal(go('koha','parnu',601,'summer'),'closed');assert.equal(go('koha','jogi',601,'summer'),'closed')
  assert.equal(go('jõeforell','ahja',1231,'winter'),'closed','over the new year');assert.equal(go('jõeforell','ahja',131,'winter'),'closed');assert.equal(go('jõeforell','ahja',201,'winter'),null)
  assert.equal(go('rääbis','peipsi',701,'summer'),null);assert.equal(go('rääbis','peipsi',820,'summer'),null);assert.equal(go('rääbis','peipsi',821,'summer'),'closed')
  assert.equal(go('vimb','parnu',601,'summer'),'closed');assert.equal(go('vimb','narva',601,'summer'),null);assert.equal(go('silm','narva',430,'spring'),'closed');assert.equal(go('lest','kasmu',531,'spring'),'closed');assert.equal(go('lest','sorve',531,'spring'),null)
  assert.equal(go('lõhe','parnu',715,'summer'),'barred');assert.equal(go('lõhe','narva',715,'summer'),null);assert.equal(go('lõhe','narva',1001,'autumn'),'closed');assert.equal(go('lõhe','kasmu',1001,'autumn'),null)
  for(const n of ['harjus','tõugjas','säga'])for(const s of ['spring','summer','autumn','winter'])assert.equal(F.letGo(n,200,Object.keys(F.kinds[n].in)[0],{...at,season:s}),'barred')
  assert.equal(F.letGo('haug',49.5,'tiik',on(715,'summer')),'under');assert.equal(F.whyBack('under','haug','tiik'),'Alammõõt on 50 cm');assert.equal(F.whyBack('closed','haug','peipsi'),'Püügikeeld 1. aprillist 5. maini')
  assert.equal(F.whyBack('barred','säga','jogi'),'Kaitsealune liik, läheb tagasi');assert.equal(F.whyBack('barred','lõhe','parnu'),'Siin on lõhe püük keelatud')
  for(const s of ['spring','summer','autumn','winter']){const n=F.nowAt(1.8e12,{season:s});assert.equal(typeof n.day,'number');assert.ok(n.day>=101&&n.day<=1231)}
})
test('no new water pays more for a cast than the best of the old three, and its angler praises no forbidden fish',()=>{
  const mean=id=>{let sum=0,k=0;const d=dice(7);for(const season of ['spring','summer','autumn','winter'])for(const h of [2,6,13,20])for(const r of [.1,.5,.9])for(const sign of [null,'rings','bubbles','swirl'])for(let i=0;i<120;i++){const n={...at,h,season},c=F.draw(id,r,n,sign,d);sum+=F.payOf(c.name,c.kg,c.cm,id,n);k++}return sum/k}
  const old=Math.max(...['tiik','meri','jogi'].map(mean));for(const id of F.spotIds.slice(3))assert.ok(mean(id)<=old*1.02,id+' '+mean(id)+' > '+old)
  for(const id of F.spotIds)for(const season of ['spring','summer','autumn','winter']){const n={...at,season},b=F.best(id,n);assert.equal(F.letGo(b.name,1e3,id,n),null,id+season+b.name)}
})
test('every kind can be had at each of its waters at some hour of the year, and be kept there unless it is barred',()=>{
  for(const n of F.names)for(const id of Object.keys(F.kinds[n].in)){
    let most=0,kept=false;for(const season of ['spring','summer','autumn','winter'])for(const h of [2,6,13,20])for(const r of [.1,.5,.95]){const c=share(id,r,{h,season},n,F.kinds[n].sign);most=Math.max(most,c);if(c>.02&&!F.letGo(n,F.lengthOf(n,F.kinds[n].kg[1]),id,{...at,season}))kept=true}
    assert.ok(most>.04,n+'@'+id+' '+most);assert.equal(kept,!F.barredAt(n,id),n+'@'+id)
  }
})
test('nothing is drawn or loaded far from the water, and the touch button can be held',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),s=read('city-fishing.js')
  assert.match(s,/import\('\.\/fishing-art\.js'\)/);assert.doesNotMatch(s,/from '\.\/fishing-art/);assert.match(s,/if\(!near\)return own\?undefined:inTime\(/);assert.match(read('touch.js'),/data-press/)
})
