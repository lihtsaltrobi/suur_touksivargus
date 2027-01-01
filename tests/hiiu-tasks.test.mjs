import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/hiiu-throw-rules.js'
import * as S from '../public/hiiu-sheep-rules.js'
import * as L from '../public/hiiu-stamp-rules.js'
import {trail} from '../public/hiiu-spit.js'
import {still} from '../public/hushed-rules.js'
import * as M from '../public/hiiu-map-rules.js'
import {where,local} from '../public/lighthouse-rules.js'
import {shown,fair} from '../public/scores-rules.js'
import {titleOf} from '../public/explorer-rules.js'
import {throwBook} from '../server/hiiu-throw.mjs'
import {sheepFold} from '../server/hiiu-sheep.mjs'
import {stampBook} from '../server/hiiu-stamps.mjs'
import {hiiuField} from '../server/msg/hiiu-tasks.mjs'

const good={run:R.RUN,back:1,off:0,wind:.4,tail:0},m=(kind,deg,o={})=>R.judge({kind,deg,...good,...o}).m
const luck=seed=>()=>(seed=seed*16807%2147483647)/2147483647
test('B2417 a stone: the run, the angle and the moment all count, and no throw leaves the table of results',()=>{
  assert.ok(m('munakas',42)>55&&m('munakas',42)>m('munakas',39)+3&&m('munakas',42)>m('munakas',45)+3);assert.ok(m('munakas',42,{run:0})<m('munakas',42)*.45)
  assert.ok(m('munakas',42,{back:12})<m('munakas',42)-10,'let go far behind the line');assert.ok(m('munakas',42,{off:.6})<m('munakas',42)-8,'askew')
  assert.ok(m('munakas',42,{wind:1,tail:1})>m('munakas',42,{wind:1,tail:-1})+4);assert.ok(m('lutsukivi',10)>m('lutsukivi',40)+20,'it skips only when thrown low');assert.ok(m('lutsukivi',10,{wind:0})>m('lutsukivi',10,{wind:1.2})+5,'less on waves')
  assert.ok(m('rahn',42)<9)
  for(const s of R.stones)for(let deg=0;deg<=70;deg+=2)for(const run of [0,3,6.6,40])for(const wind of [0,2])for(const tail of [-1,1]){const j=R.judge({kind:s.id,run,deg,back:0,off:0,wind,tail});if(!j.fail)assert.ok(j.m<=R.most&&fair('kivivise',j.m),s.id+' '+deg+' '+j.m)}
  assert.equal(shown('kivivise',58.34),'58,3 m')
})
test('B2417 a stone: every mishap has its word, short enough for the screen',()=>{
  const is=(o,f)=>assert.equal(R.judge({kind:'munakas',...good,deg:40,...o}).fail,f);is({deg:-4},'varvas');is({deg:77},'pea');is({off:Math.PI},'maa');is({off:-2*Math.PI+.1},undefined);is({back:-1},'jalad');is({back:30,run:0},'lyhike')
  for(const l of Object.values(R.mishaps))for(const t of l)assert.ok([...t].length<=72&&!/[–—]/.test(t),t)
  for(const k of R.stones)for(const q of [2,8,15,30,50,70])assert.ok(R.word(q,k.id).length<=90)
})
test('B2417 a stone: the flight is one piece, comes down on the sea and is as long as its arcs; the mark goes up and down',()=>{
  const out={};for(const kind of ['munakas','lutsukivi'])for(const deg of [8,20,42]){const f=R.flight({kind,run:6,deg,wind:.3,tail:.2});let was=0;for(let t=0;t<f.time;t+=.02){R.along(f,t,out);assert.ok(out.far>=was-1e-9&&out.far-was<1.2&&out.up>-.1,kind+deg);was=out.far}R.along(f,f.time+.1,out);assert.ok(out.done&&Math.abs(out.far-f.far)<1e-6)}
  assert.equal(R.angleAt(0),R.AIM.low);assert.equal(R.angleAt(R.AIM.period/2),R.AIM.high);assert.ok(Math.abs(R.angleAt(R.AIM.period)-R.AIM.low)<1e-9);for(let t=0;t<4000;t+=130)assert.equal([...R.bar(t).split(' ')[0]].length,15)
})
// A player as the server has one.
const who=(o={})=>({id:'a',uid:'u1',name:'Mari',room:'city',x:R.stones[0].x+1,z:R.stones[0].z,y:-12,a:R.south,...o})
function throwIt(book,p,t0,{kind='munakas',speed=6.4,deg=42,claim,release=R.line.z-1}={}){
  const k=R.stoneOf(kind);p.x=k.x+1;p.z=k.z;assert.equal(book.take(p,kind,t0).held,kind)
  p.x=R.line.x;const ms=(deg-R.AIM.low)/(R.AIM.high-R.AIM.low)*R.AIM.period/2;let t=t0+1000;const from=release-speed*1.4
  for(let i=0;i<=28;i++){p.z=from+speed*i*.05;if(i%2===0)book.tick(t+i*50);if(i===Math.round(28-ms/50))book.wind(p,t+1400-ms)}
  return book.go(p,claim??ms,t+1400)
}
test('B2417 the server judges the throw from its own copy: no distance, no run and no moment of the page\'s own',()=>{
  const now=Date.parse('2027-01-02T12:00:00Z'),book=throwBook(':memory:',{wind:()=>0}),p=who()
  const r=throwIt(book,p,now);assert.ok(r.m>55&&r.record&&r.run>6,JSON.stringify(r));assert.equal(book.view(now).best[0].m,r.m);assert.equal(book.view(now).best[0].who,undefined,'no identity goes out')
  const still=throwIt(book,who({id:'b',uid:'u2',name:'Jüri'}),now+9000,{speed:0});assert.ok(still.m<25&&!still.record&&still.own)
  // A page that says another moment is believed for an eighth of a second at most.
  const lie=throwIt(book,who({id:'c',uid:'u3'}),now+18000,{deg:20,claim:600});assert.ok(lie.deg<=32,String(lie.deg));const nan=throwIt(book,who({id:'c',uid:'u3'}),now+27000,{claim:'kaugel'});assert.ok(nan.m>0)
  assert.ok(book.go(p,500,now+40000).error,'no stone in the hand');assert.ok(book.take(who({x:0,z:0}),'munakas',now).error);assert.ok(book.take(who(),'kuld',now).error);assert.ok(book.take(who({ride:'Car'}),'munakas',now).error)
  const q=who({id:'d',uid:'u4'});book.take(q,'munakas',now+50000);assert.ok(book.go(q,500,now+50100).error,'the arm was never swung');q.x=R.line.x;q.z=R.line.z-3;book.take({...q,x:R.stones[0].x,z:R.stones[0].z},'munakas',now+50200)
  // Somebody put elsewhere within the run has no run.
  const j=who({id:'e',uid:'u5'});book.take(j,'munakas',now+60000);j.x=R.line.x;j.z=R.line.z-32;book.tick(now+60100);book.wind(j,now+60200);j.z=R.line.z-1;const leap=book.go(j,600,now+60700);assert.equal(leap.run,0)
  book.close()
})
test('B2417 the day\'s best: one row each, the better one stays, a new day begins empty, a restart keeps it',async()=>{
  const {mkdtempSync,rmSync}=await import('node:fs'),{join}=await import('node:path'),{tmpdir}=await import('node:os'),dir=mkdtempSync(join(tmpdir(),'kivi-')),file=join(dir,'a.db'),now=Date.now()
  let book=throwBook(file,{wind:()=>0});const a=throwIt(book,who(),now),b=throwIt(book,who(),now+9000,{deg:30});assert.ok(a.m>b.m&&!b.own);assert.equal(book.view(now+9000).best.length,1);book.close()
  book=throwBook(file,{wind:()=>0});assert.equal(book.view(now).best[0].m,a.m);assert.equal(book.view(now+864e5*1.01).best.length,0);book.close();rmSync(dir,{recursive:true})
})
// A walker behind the flock, as dev/hiiu-check.mjs has one.
function herd(seed,{speed=3.2,hands=1,most=900}={}){
  const r=luck(seed),f=S.flock(r),P=Array.from({length:hands},(_,i)=>({id:i,x:S.middle[0],z:S.middle[1],v:0})),door=[S.door[0]+S.fold.dx*3,S.door[1]+S.fold.dz*3];let t=0
  for(;t<most&&S.inside(f)<S.many;t+=.2){
    const o=f.filter(s=>!s.in),c={x:o.reduce((a,s)=>a+s.x,0)/o.length,z:o.reduce((a,s)=>a+s.z,0)/o.length},d=s=>Math.hypot(s.x-door[0],s.z-door[1]),far=o.reduce((a,s)=>d(s)>d(a)?s:a),q=Math.hypot(far.x-c.x,far.z-c.z)>7?far:c
    const g=d(q)<9?[S.fold.x,S.fold.z]:door,l=Math.hypot(q.x-g[0],q.z-g[1])||1,ux=(q.x-g[0])/l,uz=(q.z-g[1])/l
    P.forEach((p,i)=>{const e=hands>1?(i-.5)*6:0;let dx=q.x+ux*4.5-uz*e-p.x,dz=q.z+uz*4.5+ux*e-p.z;const D=Math.hypot(dx,dz)
      for(const s of o){const ex=p.x-s.x,ez=p.z-s.z,k0=Math.hypot(ex,ez)||1;if(k0<6&&ex*ux+ez*uz<2){const k=(6-k0)/6*D*1.5,w=ux*ez-uz*ex>0?1:-1;dx+=ex/k0*k-uz*w*k;dz+=ez/k0*k+ux*w*k}}
      const n=Math.hypot(dx,dz);p.v=n>.6?speed:0;if(n>.6){const go=Math.min(n,speed*.2);p.x+=dx/n*go;p.z+=dz/n*go}})
    S.step(f,P,.2,r)
  }
  return {t,n:S.inside(f),f}
}
test('B2417 the strays: a walker brings them in, two are quicker, and running at them gains nothing',()=>{
  const one=[1,3,4,5].map(k=>herd(k*977)),two=[1,2,3,5].map(k=>herd(k*977,{hands:2})),wild=[1,2,3].map(k=>herd(k*977,{speed:6.4,most:900})),mean=l=>l.reduce((a,q)=>a+q.t,0)/l.length
  assert.ok(one.every(q=>q.n===S.many),JSON.stringify(one.map(q=>[q.t,q.n])));assert.ok(two.every(q=>q.n===S.many));assert.ok(mean(two)<mean(one)*.8);assert.ok(mean(wild)>mean(one)*.9,'running at them gains nothing')
})
test('B2417 the strays keep to dry land, off the boulders and out of the fence but by the gate',()=>{
  const r=luck(77),f=S.flock(r);let k=0
  for(let i=0;i<4000;i++){const s=f[i%6],p=[{id:1,x:s.x+Math.sin(i/40)*4,z:s.z+Math.cos(i/40)*4,v:i%900<450?6:3}];S.step(f,p,.2,r)
    for(const q of f){assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.z));const e=trail.near(q.x,q.z),c=trail.place(e.at),o=(q.x-c.x)*-c.dz+(q.z-c.z)*c.dx;if(!(o>S.edge(e.at)-1.5&&o<36.5))k++}}
  assert.ok(k<200,'outside the band '+k)
  for(const [d,o] of S.found){assert.ok(o>S.edge(d)+3&&o<30)}for(const b of S.bumps)assert.ok(!S.panels.some(([x0,z0,x1,z1])=>Math.hypot((x0+x1)/2-b[0],(z0+z1)/2-b[1])<b[2]))
})
test('B2417 the flock on the server: asleep while nobody is near, one for all, paid once to those who helped, out again later',()=>{
  const people=[],heard=[],paid=[];const f=sheepFold({players:()=>people,near:(r,o)=>heard.push(o),done:(w,ms)=>paid.push([w.map(p=>p.uid),ms]),random:luck(5)});let now=1e9
  const before=JSON.stringify(f.view());for(let i=0;i<50;i++)f.tick(now+=200);assert.equal(JSON.stringify(f.view()),before);assert.equal(heard.length,0)
  const a=who({x:S.middle[0],z:S.middle[1]}),b=who({id:'b',uid:'u2',x:S.middle[0]+60,z:S.middle[1]-60});people.push(a,b)
  const u=(p,q)=>[S.door[0]+S.fold.dx*p-S.fold.dz*q,S.door[1]+S.fold.dz*p+S.fold.dx*q];f.wish({at:[[5,0],[6,1],[7,0],[6,-1],[8,1],[8,-1]].map(q=>u(...q))});[a.x,a.z]=u(16,0)
  for(let i=0;i<400&&!paid.length;i++){const g=u(Math.max(1,16-i*.25),Math.sin(i/9)*1.5);a.x=g[0];a.z=g[1];f.tick(now+=200)}
  assert.equal(paid.length,1,'shut');assert.deepEqual(paid[0][0],['u1'],'who only looked on is not paid');assert.ok(f.view().shut);for(let i=0;i<50;i++)f.tick(now+=200);assert.equal(paid.length,1)
  people.length=0;f.tick(now+=S.rest+1000);assert.ok(!f.view().shut&&f.view().s.every(q=>!q[4]))
})
test('B2417 the stamps: on the gallery at the rail, never from the foot; three make the badge; Tahkuna has no joke',()=>{
  for(const s of L.stamps){const [u,v]=local(s.w,s.x-s.dx*.5,s.z-s.dz*.5);assert.equal(where(s.w,u,v,s.w.h),'gallery',s.id);assert.ok(L.boxBy(s.x-s.dx*.5,s.z-s.dz*.5,s.w.h));assert.equal(L.boxBy(s.x,s.z,0),null)}
  for(const q of [...L.stamps,...M.todo.map(([x,z])=>({x,z}))])assert.ok(!still(q.x,q.z))
  const book=stampBook(),at=s=>who({x:s.x,z:s.z,y:L.foot[s.id]+s.w.h+.1}),[a,b,c]=L.stamps
  assert.ok(book.stamp({...at(a),y:L.foot[a.id]},a.id,1).error);assert.ok(book.stamp(at(a),b.id,1).error);assert.ok(book.stamp(at(a),'majakas',1).error)
  assert.equal(book.stamp(at(a),a.id,5).new,a.id);assert.equal(book.stamp(at(a),a.id,9).again,5);assert.equal(book.wear('u1',true),false);book.stamp(at(b),b.id,6);assert.ok(!book.worn('u1'));assert.ok(book.stamp(at(c),c.id,7).whole);assert.ok(book.worn('u1'));book.wear('u1',false);assert.ok(!book.worn('u1'));book.close()
  assert.equal(titleOf(L.badge),L.title)
})
test('B2417 the message of a page: too many are dropped, rubbish does nothing, a wish only on a test server',()=>{
  const sent=[],s={},p=who({x:0,z:0}),w={kivivise:throwBook(),stamps:stampBook(),lambad:{view:()=>({}),wish(){throw Error('wished')}},peers:new Map([[s,p]]),send:(t,o)=>sent.push(o)},c={},say=(o,now)=>hiiuField(false).hiiu({hiiu:o},{s,p,now,c,w})
  for(const o of [null,7,'near',[],{o:'go'},{o:'go',t:{}},{o:'take'},{o:'stamp',id:{}},{o:'wish',lambad:{}},{o:'wind'}])say(o,1e9+sent.length);const n=sent.length
  for(let i=0;i<100;i++)say({o:'near'},1e9+500);assert.ok(sent.length-n<30);w.kivivise.close();w.stamps.close()
})
