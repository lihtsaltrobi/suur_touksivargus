// B1781: the rules of „Udune foto“: parts, saving, choices, what can go wrong and where one begins again; and its words.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as R from '../public/zurr-rules.js'
import * as P from '../public/zurr-place.js'
import {talks,said,people,voiced,aliases} from '../public/zurr-lines.js'
import {progressKeys} from '../public/progress-rules.js'
import {job} from '../public/job-registry.js'
import '../public/job-list.js'
import {longest,most} from '../public/question-rules.js'

const at=n=>({...R.fresh(),part:n})
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('the seven parts go one after another, and only the one at hand can be finished',()=>{
  const s=R.fresh();assert.equal(R.parts.length,7);assert.equal(R.current(s),'photo');assert.equal(R.finish(s,'silo'),false);assert.equal(s.part,0)
  for(const id of ['photo','ring','silo','hide','grey'])assert.ok(R.finish(s,id),id)
  assert.equal(R.finish(s,'bits'),false,'three things are missing')
  assert.ok(R.fit(s,'dish'));assert.equal(R.fit(s,'dish'),false);assert.equal(R.fit(s,'sofa'),false);R.fit(s,'stove');R.fit(s,'cooler');assert.ok(R.finish(s,'bits'))
  assert.equal(R.finish(s,'leave'),false,'nothing was decided');assert.equal(R.choose(s,'maybe'),false);assert.ok(R.choose(s,'goes'));assert.ok(R.finish(s,'leave'))
  assert.ok(R.over(s)&&s.hat&&s.runs===1);assert.equal(R.uloHome(s),false);assert.equal(R.uloHome({...s,choice:'stays'}),true)
  assert.ok(R.again(s));assert.deepEqual([s.part,s.choice,s.runs,s.hat],[0,'',1,true]);assert.equal(R.again(s),false)
})
test('what is saved comes back, and nonsense does not',()=>{
  for(const v of [null,1,'x',[],{part:99},{part:-1},{part:1.5}])assert.equal(R.revive(v).part,0)
  const s={...at(5),have:['stove'],belief:2,alias:1};assert.deepEqual(R.revive(JSON.parse(JSON.stringify(s))),s)
  assert.deepEqual(R.revive({part:3,have:['stove']}).have,[],'things belong to part 6');assert.deepEqual(R.revive({part:5,have:['x','dish','dish']}).have,['dish'])
  assert.equal(R.revive({part:7}).part,6,'an end without a decision is played again');assert.equal(R.revive({part:7,choice:'stays',runs:1,hat:true}).part,7);assert.equal(R.revive({hat:true}).hat,false,'no hat before the end')
  const k=progressKeys?.zurr;if(k)assert.ok(k)
  assert.match(src('progress-rules.js'),/zurr:entry\(v=>zurr\(v\)\)/)
})
test('the world is as blurred as the picture only where it was taken',()=>{
  assert.equal(R.blur(0),1);assert.equal(R.blur(200),0);let was=2;for(let d=0;d<100;d+=5){assert.ok(R.blur(d)<=was);was=R.blur(d)}
  assert.equal(R.blurWord(60),'far');assert.equal(R.blurWord(30,60),'mid');assert.equal(R.blurWord(10,30),'near');assert.equal(R.blurWord(50,30),'worse')
})
test('Hilve sends one to the ring, and it is walked once round either way',()=>{
  assert.equal(R.way({x:P.ring.x-40,z:P.ring.z}),'e');assert.equal(R.way({x:P.ring.x+40,z:P.ring.z+3}),'w');assert.equal(R.way({x:P.ring.x,z:P.ring.z-40}),'s');assert.equal(R.way({x:P.ring.x+3,z:P.ring.z+40}),'n');assert.equal(R.way(P.ring),'in')
  for(const by of [1,-1]){const l=R.lap();let k=0;for(let i=0;i<=40&&k<1;i++){const a=by*i*.2;k=R.stepLap(l,{x:P.ring.x+Math.sin(a)*P.ring.r,z:P.ring.z+Math.cos(a)*P.ring.r})}assert.equal(k,1)}
  const l=R.lap();let k=0;for(let i=0;i<60;i++){const a=.5*Math.sin(i*.4);k=Math.max(k,R.stepLap(l,{x:P.ring.x+Math.sin(a)*9,z:P.ring.z+Math.cos(a)*9}))}assert.ok(k<.3,'to and fro is not round');assert.ok(R.inGrain(P.ring))
})
test('the silo: the jars by torch light, then Zurr, who does not like it in the eyes',()=>{
  const h=R.hunt(),look=o=>{const l=Math.hypot(o.x,o.z);return {x:0,z:0,a:Math.atan2(-o.x,-o.z),pitch:Math.atan2((o.y??R.zurrEyes)-R.eyeHeight,l)}},got=[]
  for(const j of R.jars){assert.ok(R.aimed(look(j),j)<.02);for(let i=0;i<8;i++){const w=R.look(h,look(j),.1);if(w)got.push(w)}}
  assert.deepEqual(got,['jar','jar','jar','jar','out']);assert.ok(h.out)
  const n=R.nooks[h.nook],first=h.nook,close={...look(n),x:n.x*.3,z:n.z*.3};assert.equal(R.mayTalk(h,close),false,'lit in the eyes');assert.equal(R.mayTalk(h,{...close,pitch:-1.2}),true,'the light lowered')
  let shy='';for(let i=0;i<9&&!shy;i++)shy=R.look(h,look(n),.1);assert.equal(shy,'shy');assert.notEqual(h.nook,first)
  assert.equal(R.lightOn(look(n),n),1);assert.equal(R.lightOn({...look(n),a:look(n).a+1},n),0)
})
test('through the town: speed, bangs and standing about draw eyes, quiet driving loses them',()=>{
  const go=(n,s,o)=>{for(let i=0;i<s*10;i++)n=R.noticed(n,.1,o);return n}
  assert.equal(go(0,60,{v:13,town:true,near:0}),0,'50 km/h and below is quiet');assert.equal(go(0,60,{v:30,town:false,near:0}),0,'nobody looks in the fields');assert.equal(go(0,20,{v:22,town:true,near:0}),100)
  assert.ok(go(0,8,{v:0,town:true,near:1})>10);assert.equal(R.noticed(0,.1,{v:5,town:false,near:0,bang:true})>10,true);assert.ok(go(50,20,{v:10,town:true,near:0})<10)
  assert.ok(P.inTown(P.table)&&P.inTown(P.cellar)&&!P.inTown(P.yard)&&!P.inTown(P.bush))
})
test('a part that went wrong begins again at its own start, or nearer',()=>{
  assert.equal(R.retryAt('hide',P.yard),P.yard);assert.equal(R.retryAt('hide',P.table),P.bush);assert.equal(R.retryAt('grey',P.kerb),P.kerb);assert.equal(R.retryAt('grey',{x:3450,z:46200}),P.bush)
})
test('the grey car: follows, asks one who stops, and the third talk is too many',()=>{
  const c=R.chase();let left=60,t=0;while(c.hold>0){assert.equal(R.follows(c,.1,left,0),'');t+=.1}assert.ok(t>8,'a head start')
  const run=(v,s)=>{let r='';for(let i=0;i<s*10&&!r;i++){const was=c.s;r=R.follows(c,.1,left,v);left=Math.max(0,left+v*.1-(c.s-was))}return r}
  assert.equal(run(16.5,60),'','a steady 60 km/h gets away');assert.ok(left>20);assert.equal(run(0,60),'caught');assert.equal(c.talks,1);c.hold=0;assert.equal(run(0,20),'caught');c.hold=0;assert.equal(run(0,20),'over')
})
test('heavy things are carried at a walk',()=>{
  const c={};for(let i=0;i<100;i++)assert.equal(R.carried(c,.1,false),false);let fell=false;for(let i=0;i<20;i++)fell||=R.carried(c,.1,true);assert.ok(fell)
})
test('the ship: left alone it gets three forms, looked after it steams in about a minute and a half',()=>{
  const d=R.siege(),out=[];for(let i=0;i<2000&&out.at(-1)!=='over';i++){const r=R.defend(d,.1);if(r)out.push(r)}assert.deepEqual(out,['form','form','over'])
  const e=R.siege();let r='',n=0;for(;n<3000&&r!=='steam';n++){r=R.defend(e,.1);if(e.fuel<4)R.feed(e);for(const [i,m] of e.men.entries())if(m.does==='come'&&Math.hypot(m.x-P.ship.x,m.z-P.ship.z)<6)assert.ok(R.turn(e,i))}
  assert.equal(r,'steam');assert.equal(e.stuck,0);assert.ok(n/10>70&&n/10<120,n/10+' s');assert.equal(R.turn(e,0)&&R.turn(e,0),false,'one on his way back is not turned again')
  const f=R.siege();for(let i=0;i<300;i++)R.defend(f,.1,()=>true);assert.equal(f.stuck,0,'who lies on the ground sticks nothing')
})
test('the ship passes over on some nights, for those who saw it leave',()=>{
  const s={...at(7),runs:1};let n=0;for(let d=0;d<50;d++)n+=R.passes(s,d);assert.equal(n,20);const day=[0,1,2,3,4].find(d=>R.passes(s,d))
  assert.equal(R.flown(s,day,R.flight.from+13),.5);assert.equal(R.flown(s,day,720),-1);assert.equal(R.flown(R.fresh(),day,R.flight.from+13),-1)
})
test('every talk leads somewhere, each node is reached, and the acts are known',()=>{
  const code=src('zurr.js'),reached=new Set([...code.matchAll(/'([a-z]+[A-Z?]?\w*)'/g)].map(m=>m[1])),heads=Object.keys(talks).filter(k=>reached.has(k))
  const seen=new Set(heads),list=[...heads];while(list.length)for(const [,to] of talks[list.pop()].answers)for(const k of to==='aino?'?['ainoA0','ainoA1','ainoA2','ainoNo']:to?[to]:[])if(!seen.has(k)){assert.ok(talks[k],k);seen.add(k);list.push(k)}
  assert.deepEqual(Object.keys(talks).filter(k=>!seen.has(k)),[])
  for(const [k,n] of Object.entries(talks)){
    assert.ok(people[n.who],k);assert.ok(n.text.length<=longest,k+' fits a bubble');assert.ok(n.answers.length>=1&&n.answers.length<=most,k)
    for(const [label,,what] of n.answers){assert.ok(label&&label.length<34,k+' '+label);if(what)assert.ok(/^(belief|alias|said)[012]$/.test(what)||what==='again'||what==='go'||code.includes("kind==='"+what.split(':')[0]+"'"),what)}
  }
  for(const a of [0,1,2]){assert.equal(R.follow('aino?',{alias:a},a),'ainoA'+a);assert.equal(R.follow('aino?',{alias:a},(a+1)%3),'ainoNo')}
  assert.deepEqual(talks.hilve6.answers.map(a=>a[0]),aliases);assert.deepEqual(talks.aino1.answers.map(a=>a[0]),aliases)
})
test('the words: dry (no exclamation marks), tidy, each with a voice',()=>{
  assert.ok(voiced.length>140)
  for(const {who,voice,text} of voiced){assert.ok(['m','w','m2','w2'].includes(voice),who);assert.ok(!text.includes('!'),text);assert.ok(/^[A-ZÕÄÖÜ].*[.?]$/.test(text),text);assert.ok(!/\s\s|\s[.,?]|["']/.test(text),text)}
  assert.equal(new Set(voiced.map(v=>v.text)).size,voiced.length,'no line twice');assert.ok(Object.values(said).every(s=>people[s.who]))
})
test('it is in the job book, and its places keep clear of each other',()=>{
  const j=job('udunefoto');assert.equal(j.kind,'side');assert.equal(j.steps.length,7);assert.deepEqual(j.earns,['tale'])
  const spots=[P.stop,P.house,P.silo,P.barn,P.sauna,P.ship,P.tractor,P.yard];for(const [i,a] of spots.entries())for(const b of spots.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>9,JSON.stringify([a,b]))
  for(const q of [...spots,P.ring,P.hilve])assert.ok(Math.hypot(q.x-P.village.x,q.z-P.village.z)<P.village.r-40)
})
