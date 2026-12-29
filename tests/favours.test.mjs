import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/favours-rules.js'
import {favourDesk} from '../server/favours.mjs'
import {caps} from '../public/earn-rules.js'
import {seedOf,endOf,keyOf} from '../public/shared-people-rules.js'
import {places,troublesAt,personAt} from '../public/helper-rules.js'

// A street 300 m long with a side street, houses with numbers along it and a river 60 m south, round a place (B2258).
const way=(name,line,width=6)=>({name,line,width,type:'residential'})
function field(q=Q,more={}){
  const X=q.x-1200,Z=q.z-1300,doors=[],labels=[],ways=[way('Kase tänav',[[X+1100,Z+1300],[X+1400,Z+1300]]),way('Kuuse tänav',[[X+1250,Z+1200],[X+1250,Z+1300]])]
  for(let i=0;i<14;i++){const x=X+1110+i*20;doors.push({x,z:Z+1289,nx:0,nz:1,kind:'stair'});labels.push([x,Z+1284,'Kase tänav',String(i*2+3),'yes',''])}
  return {ways,ok:(x,z)=>z<Z+1360&&z>Z+1289.5||z>Z+1200&&z<Z+1280,doors,labels,water:(x,z)=>z>Z+1330,height:()=>0,x:q.x,z:q.z,place:seedOf('c'+q.cx+','+q.cz),...more}
}
// One by building work whose dice leave this street room for every favour.
const Q=places.find(q=>q.kinds.includes('coffee')&&R.names.every(kind=>[...Array(60).keys()].some(n=>R.planOf(kind,seedOf(keyOf('c',q.cx,q.cz,n)),field(q))))),CX=Q.cx,CZ=Q.cz
const city={h:12,season:'summer',rain:0,cloud:0,wind:1,city:true,town:true,water:true}

test('B1795: what is offered depends on the place, the hour and the weather',()=>{
  const all=s=>R.names.filter(n=>R.fits(n,{...city,...s}))
  assert.equal(R.names.length,12)
  assert.ok(all({}).length>=11)
  assert.ok(!all({water:false}).includes('scooter'));assert.ok(all({}).includes('scooter'));assert.ok(!all({season:'winter'}).includes('scooter'))
  assert.ok(!all({wind:.3}).includes('hat'));assert.ok(all({wind:1}).includes('hat'))
  for(const n of ['gulls','photo'])assert.ok(!all({rain:.8}).includes(n)&&!all({city:false}).includes(n),n)
  assert.ok(!all({h:2}).includes('coffee')&&!all({h:23}).includes('gossip'))
  assert.ok(!all({town:false}).includes('door'))
  // Always something, also at night in the country in the rain.
  assert.ok(all({h:3,city:false,town:false,water:false,rain:1,wind:.2}).length>=2)
  // B2258: nobody is asked to hold a place in a queue that stands till the middle of the night: the hour they go counts too.
  assert.ok(R.fits('queue',{...city,h:9,to:17})&&!R.fits('queue',{...city,h:19.6,to:3.6})&&R.fits('phone',{...city,h:23,to:7}))
  assert.ok(!R.fits('toString',city)&&!R.fits('nothing',city))
})

test('B1795: every page and the server choose the same, and all twelve come up, none too often',()=>{
  const seen={};let all=0
  for(const q of places)for(let n=0;n<14;n++){
    const k=keyOf('c',q.cx,q.cz,n),a=R.favourAt(k,field(q),city),b=R.favourAt(k,field(q),city);all++
    assert.deepEqual(a,b)
    if(!a)continue
    assert.ok(q.kinds.includes(a.kind)&&R.wishes(k,city).includes(a.kind));seen[a.kind]=(seen[a.kind]||0)+1
  }
  for(const kind of R.names)assert.ok(seen[kind]>0,kind+' never came: '+JSON.stringify(seen))
  assert.ok(Math.max(...Object.values(seen))<all*.25,JSON.stringify(seen))
})

test('B1795: the server accepts every plan the page makes, and nobody asks in front of the office',()=>{
  for(const u of places)for(let n=0;n<4;n++){
    const k=keyOf('c',u.cx,u.cz,n),q=R.favourAt(k,field(u),city);if(!q)continue
    const end=endOf('c',u.cx,u.cz,n)
    assert.equal(R.refused({k,kind:q.kind,at:q.at,spots:q.spots},{...q.at,room:'city',dead:0},city,end-1000),'',q.kind+JSON.stringify(q.spots))
  }
  // The same street moved to the office's door.
  const near={ways:[way('Toompuiestee',[[-80,0],[80,0]])],ok:()=>true,doors:[],labels:[],water:()=>false,height:()=>0,x:0,z:0}
  for(const kind of R.names)for(let i=0;i<30;i++)assert.equal(R.planOf(kind,i*7919+3,near),null,kind)
})

test('B1795: the pay is 10 to 60 euros whatever is claimed, and within the purse\'s caps',()=>{
  for(const kind of R.names)for(const spots of [[{x:0,z:0},{x:0,z:0},{x:0,z:0},{x:0,z:0}],[{x:900,z:0},{x:900,z:0},{x:900,z:0},{x:900,z:0}]])
    for(const more of [{wrong:0,left:10,full:100,lost:0,took:1,right:true},{wrong:50,left:0,full:0,lost:100,took:9999,right:false},{}]){
      const pay=R.payOf({kind,at:{x:0,z:0},spots,wrong:0,...more});assert.ok(Number.isInteger(pay)&&pay>=10&&pay<=60,kind+' '+pay)
    }
  assert.equal(caps.favour.each,60)
})

test('B1795: the riddle has one answer, the house number',()=>{
  for(let n=2;n<200;n++)for(let a=0;a<1;a+=.2)for(let b=0;b<1;b+=.3){
    const t=R.riddle(n,a,b),d=[...t.matchAll(/\d+/g)].map(Number)
    const got=t.startsWith('Pool')?d[0]*2:t.startsWith('Vanaema')?d[0]-d[1]:d[0]+d[1]
    assert.equal(got,n,t)
  }
  for(let s=0;s<200;s++){const i=R.answerOf(s,3);const story=s%R.stories.length;assert.equal(R.answersOf(s,story)[i],R.stories[story].right);assert.equal(new Set(R.suspects(s).map(q=>q.n)).size,3)}
})

// ---- The server.
const T0=1.8e12
function desk({free=false,by=7}={}){
  const notes=new Map(),d=favourDesk({folk:{get:k=>notes.get(k)},climate:()=>({season:'summer',weather:null}),free})
  const paid=[],p={uid:'mari',id:7,x:0,z:0,room:'city',dead:0,ride:''}
  const hold=k=>notes.set(k,{k,by,gone:0});let now=T0
  return {d,p,paid,notes,hold,
    get now(){return now},wait:s=>now+=s*1000,at:q=>{p.x=q.x;p.z=q.z},
    ask:m=>d.ask(m,p,now,n=>{paid.push(n);return {bank:n}}),
    begin(q){hold(q.k);p.x=q.at.x;p.z=q.at.z;return this.ask(msg(q))}}
}
const msg=q=>({o:'begin',k:q.k,kind:q.kind,at:[q.at.x,q.at.z],spots:q.spots.map(s=>[s.x,s.z])})
const plan=(kind,from=0)=>{for(let n=from;n<from+4000;n++){const k=keyOf('c',CX,CZ,n),q=R.planOf(kind,seedOf(k),field());if(q)return {k,seed:seedOf(k),...q}}throw new Error('no plan for '+kind)}
// The whole of one, as an honest player does it. Returns the last answer.
function whole(s,q,more={}){
  let r=s.begin(q);assert.equal(r.on,q.k,q.kind+' '+r.error)
  const J=()=>s.d.job(s.p.uid),steps=R.kinds[q.kind].steps
  for(let n=0;n<steps.length;n++){
    const S=steps[n],right=R.answerOf(q.seed,S.answer?3:q.spots.length||1),to=S.any?q.spots[right]:S.spot!==undefined?q.spots[S.spot]:S.answer?J().place:q.at
    s.at(to);s.wait(Math.max(S.secs||0,200/(S.pace||4))+1)
    r=s.ask({o:'step',n,...(S.any||S.answer?{i:right}:{}),full:100,left:10,lost:0,...more})
    assert.ok(!r.error,q.kind+' '+n+': '+r.error)
  }
  return r
}

test('B1795: each favour from the first step to the pay, once',()=>{
  for(const kind of R.names){
    const s=desk({free:true}),q=plan(kind),r=whole(s,q)
    assert.equal(r.done,q.k);assert.ok(r.pay>=10&&r.pay<=60);assert.deepEqual(s.paid,[r.pay])
    // The last step again pays nothing more, nor does the same person a second time.
    const n=R.kinds[kind].steps.length-1,again=s.ask({o:'step',n,i:0});assert.deepEqual([again.done,again.pay,again.state],[q.k,r.pay,undefined]);assert.deepEqual(s.paid,[r.pay])
    s.wait(61);assert.ok(s.ask({o:'step',n,i:0}).error)
    assert.match(s.begin(q).error,/juba aidatud/);assert.equal(s.paid.length,1)
  }
})

test('B1795: the same favour never comes twice in a row, another one does',()=>{
  const s=desk({free:true});whole(s,plan('phone'));s.wait(60)
  let other;for(let n=4001;n<9000&&!other;n++){const k=keyOf('c',CX,CZ,n),q=R.planOf('phone',seedOf(k),field());if(q)other={k,seed:seedOf(k),...q}}
  assert.equal(s.begin(other).last,'phone')
  whole(s,plan('ladder',100));s.wait(60);assert.equal(s.begin(other).on,other.k)
})

test('B1795: steps out of order, from afar, too fast, from a car or without the giver are refused',()=>{
  const q=plan('scooter'),s=desk({free:true})
  s.hold(q.k);s.at({x:q.at.x+40,z:q.at.z});assert.match(s.ask(msg(q)).error,/kaugel/)
  s.begin(q);s.at(q.spots[0])
  assert.match(s.ask({o:'step',n:2}).error,/järjekorras/)
  assert.match(s.ask({o:'step',n:0}).error,/kiiresti/)
  s.wait(6);s.p.ride='Car';assert.match(s.ask({o:'step',n:0}).error,/jalgsi/);s.p.ride=''
  s.at({x:q.at.x+60,z:q.at.z});assert.match(s.ask({o:'step',n:0}).error,/lähemale/)
  s.at(q.spots[0]);assert.equal(s.ask({o:'step',n:0}).step,1)
  assert.match(s.ask({o:'step',n:1}).error,/kiiresti/)
  s.notes.set(q.k,{k:q.k,by:9});s.wait(9);const r=s.ask({o:'step',n:1});assert.ok(r.over);assert.match(s.ask({o:'step',n:1}).error,/pole enam/)
  assert.equal(s.paid.length,0)
  // Nobody can walk an old lady home in ten seconds.
  const g=plan('gossip'),t=desk({free:true});t.begin(g);t.at(g.spots[0]);t.wait(10);assert.match(t.ask({o:'step',n:0}).error,/kiiresti/)
  // Fifteen minutes and it is forgotten.
  const l=desk({free:true}),h=plan('ladder');l.begin(h);l.wait(16*60);assert.ok(l.ask({o:'step',n:0}).over)
})

test('B1795: made-up favours are refused: a kind, a place, an hour or a square that is not so',()=>{
  let n=0,q;do q=plan('coffee',n++);while(!R.wishes(q.k,city).includes('coffee'))
  const end=endOf('c',CX,CZ,Number(q.k.split(':')[2])),st={x:q.at.x,z:q.at.z,room:'city',dead:0},no=(m,s=city,now=end-5000,p=st)=>R.refused({k:q.k,kind:q.kind,at:q.at,spots:q.spots,...m},p,s,now)
  assert.equal(no({}),'')
  assert.ok(no({},{...city,h:3}));assert.ok(no({},city,end+600e3));assert.ok(no({},city,end-910e3))
  assert.ok(no({spots:[]}));assert.ok(no({spots:[{x:q.at.x+2,z:q.at.z}]}));assert.ok(no({spots:[{x:q.at.x+900,z:q.at.z}]}))
  assert.ok(no({at:{x:q.at.x+500,z:q.at.z}}));assert.ok(no({},city,end-5000,{...st,room:'flat:1'}));assert.ok(no({},city,end-5000,{...st,dead:5}))
  // A favour nobody asks for at this place, and a place that is none (B2258).
  const other=R.names.find(n=>!Q.kinds.includes(n));assert.match(no({kind:other}),/vaja/)
  assert.match(no({k:keyOf('c',CX+1,CZ,Number(q.k.split(':')[2]))}),/kedagi/);assert.match(R.refused({k:keyOf('c',CX+1,CZ,7),kind:q.kind,at:q.at,spots:q.spots},st,city,end),/kedagi/)
  for(const m of [null,5,{o:'begin'},{...msg(q),kind:'constructor'},{...msg(q),k:'s:1,1:1'},{...msg(q),spots:[[1,NaN]]},{...msg(q),spots:Array(9).fill([1,1])},{...msg(q),at:['1',2]},{o:'step',n:-1},{o:'step',n:1.5},{o:'step',n:0,left:1e9},{o:'step',n:0,i:'0'},{o:'pay'}])assert.equal(R.clean(m),null,JSON.stringify(m))
})

test('B1795: a wrong door or driver costs a little, guessing is not free, giving up costs nothing',()=>{
  const q=plan('door'),s=desk({free:true}),right=R.answerOf(q.seed,q.spots.length),wrong=q.spots.findIndex((_,i)=>i!==right);s.begin(q)
  s.at(q.spots[wrong]);s.wait(40);assert.equal(s.ask({o:'step',n:0,i:wrong}).wrong,true)
  s.at(q.spots[right]);assert.match(s.ask({o:'step',n:0,i:right}).error,/kiiresti/) // the wait begins again after a guess
  s.wait(40);const r=s.ask({o:'step',n:0,i:right});assert.equal(r.pay,25)
  // A door that is not there, and one's own claim of another.
  const t=desk({free:true});t.begin(q);t.wait(40);assert.ok(t.ask({o:'step',n:0,i:9}).error);t.at(q.spots[wrong]);assert.ok(t.ask({o:'step',n:0,i:right}).error||gap(q.spots[wrong],q.spots[right])<10)
  const u=desk({free:true});u.begin(q);assert.ok(u.ask({o:'drop'}).dropped);assert.equal(u.begin(q).on,q.k);assert.equal(u.paid.length,0)
})
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

test('B1795: the cold coffee pays less than the hot one, by the server\'s own clock',()=>{
  const q=plan('coffee'),pay=(secs,full)=>{const s=desk({free:true});s.begin(q);s.at(q.spots[0]);s.wait(secs);return s.ask({o:'step',n:0,full}).pay}
  assert.ok(pay(35,100)>pay(200,100));assert.ok(pay(35,100)>pay(35,0));assert.ok(pay(800,0)>=10)
})

test('B1795: ten an hour and a rest between; two players do not disturb each other',()=>{
  const real=desk();assert.ok(real.begin(plan('phone')).error) // hours and weather hold on a real server
  // The limits themselves, with the hour's check off for the plan only.
  const d=favourDesk({folk:{get:()=>({by:1})},free:true}),p=(uid,q)=>({uid,id:1,x:q.x,z:q.z,room:'city',dead:0,ride:''})
  let now=T0,kinds=['phone','ladder'],n=0
  const one=(uid,free)=>{
    d.test(uid,{free:true});const kind=kinds[n++%2],q={...plan(kind)};q.k=keyOf('c',CX,CZ,50000+n);q.seed=seedOf(q.k)
    d.test(uid,{free});const who=p(uid,q.at),r=d.ask(msg(q),who,now,()=>1)
    if(r.error)return r.error
    for(let i=0;i<R.kinds[kind].steps.length;i++){const S=R.kinds[kind].steps[i],to=S.spot!==undefined?q.spots[S.spot]:q.at;who.x=to.x;who.z=to.z;now+=40e3;const a=d.ask({o:'step',n:i},who,now,()=>1);assert.ok(!a.error,a.error)}
    return ''
  }
  for(let i=0;i<10;i++){assert.equal(one('a',true),'');now+=30e3}
  assert.match(one('a',false),/tunni/);assert.equal(one('b',true),'')
  now+=3700e3;assert.equal(d.job('a'),null)
  const s=desk({free:true}),q=plan('phone'),r=plan('ladder');s.begin(q);const b={...s.p,uid:'jaan',id:7};s.hold(r.k);b.x=r.at.x;b.z=r.at.z
  assert.equal(s.d.ask(msg(r),b,s.now,()=>1).on,r.k);assert.equal(s.d.job('mari').kind,'phone');s.d.ask({o:'drop'},b,s.now);assert.equal(s.d.job('mari').kind,'phone')
})

test('B1795: every line is listed for the voices, short enough for a bubble, and once',()=>{
  const texts=R.voiced.map(q=>q.text);assert.ok(texts.length>90)
  for(const {who,text} of R.voiced)assert.ok(who&&text&&text.length<=100,text)
  assert.equal(new Set(texts).size,texts.length)
})
test('B1795: a giver keeps to their place, so nobody comes nearer to a stop than the places are laid for',()=>{
  let n=0
  for(let i=1;i<400;i++)for(const kind of ['push','gulls','queue','phone']){
    const o=field(),q=R.planOf(kind,seedOf(keyOf('c',CX,CZ,i)),{...o,place:i});if(!q)continue
    n++;assert.ok(gap(q.at,o)<=44,kind+' '+q.at.x+','+q.at.z)
  }
  assert.ok(n>400,'plans '+n)
})
