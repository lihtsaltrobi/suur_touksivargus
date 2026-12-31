// B2206: pushing sleeping cows over: the pure rules (public/cow-tip-rules.js), how she holds herself (public/cow-pose.js), the figure
// (public/cow-model.js) and the judge (server/cows.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/cow-tip-rules.js'
import * as P from '../public/cow-pose.js'
import * as T from '../public/kit/shaded.js'
import {cow} from '../public/cow-model.js'
import {animal,sleep,herdKnown,herdAt} from '../public/herd-rules.js'
import {herds as fixed} from '../public/vargamae-place.js'
import * as F from '../public/farm-animals-rules.js'
import {middle} from '../public/farm-rules.js'
import {cowDesk} from '../server/cows.mjs'
import {cows,cowTick} from '../server/msg/cows.mjs'

const dark=()=>true,light=()=>false
// ---- The pure rules.
test('the chance: deeper, quieter, from behind and two together are better; an awake cow never goes over',()=>{
  const c=o=>R.chance({depth:.6,noise:.1,side:'side',helpers:1,night:true,...o})
  assert.equal(c({depth:0}),0);assert.equal(c({depth:0,helpers:3}),0)
  assert.ok(c({depth:1})>c({})&&c({})>c({depth:.2}))
  assert.ok(c({noise:0})>c({noise:.5}))
  assert.ok(c({side:'behind'})>c({})&&c({})>c({side:'front'}))
  assert.ok(c({helpers:2})>c({side:'behind',depth:.7}),'two together are the easiest')
  assert.ok(c({})>c({night:false}))
  for(const depth of [.01,.5,1])for(const noise of [0,1,3])for(const helpers of [1,2,4]){const v=c({depth,noise,helpers});assert.ok(v>=.04&&v<=.97)}
})
// Somebody comes from ten metres to where one pushes, at v m/s.
const come=(v,side)=>{let s=0;for(let d=10;d>1.5;d-=v*.1)s=Math.max(0,s+R.noise(v,d,side)*.1-R.fades*.1);return s}
test('who sneaks gets there, who walks wakes a light sleeper, who runs wakes them all',()=>{
  for(const side of ['behind','side','front'])assert.ok(come(2.1,side)<R.wakes(.2),side)
  assert.ok(come(4.7,'behind')>R.wakes(.4));assert.ok(come(4.7,'behind')<R.wakes(1))
  assert.ok(come(8,'behind')>R.wakes(1));assert.equal(R.noise(0,1,'front'),0);assert.equal(R.noise(8,R.hears+.1,'front'),0)
  assert.ok(R.noise(2,3,'side',true)>R.noise(2,3,'side'),'a car or a horse is loud at any pace')
})
test('sides: a cow looking along -z',()=>{
  const c={x:0,z:0,a:0}
  assert.equal(R.sideOf(c,0,-2),'front');assert.equal(R.sideOf(c,0,2),'behind');assert.equal(R.sideOf(c,2,0),'side')
  assert.ok(R.rightOf(c,2,0)>0&&R.rightOf(c,-2,0)<0)
  for(const a of [0,1,2.5,-2])for(const [x,z] of [[2,0],[-2,.3],[.2,2.2]]){const s=R.stance({x:5,z:7,a},5+x,7+z),d=Math.hypot(s.x-5,s.z-7);assert.ok(d>.8&&d<R.reach,'near enough to push');const to=[-Math.sin(s.a),-Math.cos(s.a)];assert.ok(to[0]*(5-s.x)+to[1]*(7-s.z)>.5,'faces her')}
})
const pen={x:100,z:50,r:9,kind:'lehm',n:4,fence:true},paddock={x0:0,x1:18,z0:0,z1:6,x:9,z:3}
test('no part of her comes to lie beyond the fence, and she walks and chases inside it',()=>{
  let u=0;const rnd=()=>(u=(u*16807+7)%2147483647)/2147483647;u=99
  for(const g of [R.ground(pen),paddock])for(let n=0;n<400;n++){
    const b=rnd()*6.283,r=rnd()*(g.r??3),c={x:g.x+Math.sin(b)*r,z:g.z+Math.cos(b)*r,a:rnd()*6.283},s=rnd()<.5?1:-1,o={...R.plan(c,s,{x:c.x+1,z:c.z},rnd,g),at:0}
    const [x,z]=o.base
    for(const right of [R.lies.near,R.lies.high])for(const f of [-R.lies.half,R.lies.half]){const q=R.beside(x-Math.sin(c.a)*f,z-Math.cos(c.a)*f,c.a,s,right);const k=R.keep(g,q.x,q.z,-.12);assert.ok(Math.hypot(k.x-q.x,k.z-q.z)<.02,'lies inside')}
    assert.ok(R.within(g,...o.up)&&R.within(g,...o.to));assert.ok(o.lie>=4&&o.lie<=7.5)
    // The way to there has no jumps.
    let last=null;for(let t=0;t<R.length(o)+1;t+=.1){const q=R.at(o,t,{});if(last&&Math.abs(t-R.offAt(o))>.11)assert.ok(Math.hypot(q.x-last.x,q.z-last.z)<.75);last=q}
    let h={x:o.up[0],z:o.up[1],a:c.a};const q={x:g.x+40,z:g.z};for(let t=0;t<5;t+=.25){const to=R.hunt(h,q,.25,g);assert.ok(Math.hypot(to.x-h.x,to.z-h.z)<=R.parts.chase*.25+.6);h=to;assert.ok(R.within(g,h.x,h.z))}
  }
})
test('the farmer comes, stands a while and goes home',()=>{
  const go=(R.farmer.far-R.farmer.stop)/R.farmer.pace
  assert.equal(R.farmerAt(-1,9),null);assert.equal(R.farmerAt(2*go+R.farmer.stays+1,9),null)
  assert.equal(R.farmerAt(0,9).d,9+R.farmer.far);assert.deepEqual(R.farmerAt(go+1,9),{d:9+R.farmer.stop,stands:true,home:false});assert.ok(R.farmerAt(go+R.farmer.stays+2,9).home)
  for(const w of [...R.words.farmer,...R.words.over,...R.words.awake,...R.words.woke,...R.words.held,R.words.both,R.words.own,R.words.butt])assert.ok(w.length<60&&!/€/.test(w),w)
})
// ---- How deep they sleep.
test('sleep: at night most who stand sleep, by day few and lightly; who lies, grazes or walks does not count',()=>{
  const h=fixed.find(h=>h.kind==='lehm'),q={};let night=0,deep=0,all=0,day=0,days=0
  for(let n=0;n<3000;n++){
    const t=1e6+n*7.3,i=n%h.n,s=sleep(h,i,t,dark);animal(h,i,t,dark,q)
    assert.ok(s>=0&&s<=1);if(s>0){assert.equal(q.does,'stand');night++;if(s>.6)deep++}if(q.does==='stand')all++
    const l=sleep(h,i,t,light);assert.ok(l<=.35);animal(h,i,t,light,q);if(l>0){assert.equal(q.does,'stand');day++}days++
  }
  assert.ok(night/all>.6,'most of the standing');assert.ok(deep>0);assert.ok(day/days<.12&&day>0)
  assert.equal(sleep({...h,kind:'lammas'},0,1e6,dark),0)
})
test('at night a cow keeps its place: a sleeper does not wander off between two spells',()=>{
  const h=fixed.find(h=>h.kind==='lehm'),a={},b={};let slept=0
  for(let t=2e6;t<2e6+4000;t+=5)for(let i=0;i<h.n;i++)if(sleep(h,i,t,dark)>.3&&sleep(h,i,t+5,dark)>.3){slept++;animal(h,i,t,dark,a);animal(h,i,t+5,dark,b);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.01)}
  assert.ok(slept>50)
})
test("Lapitalu's cow: awake while she walks to her spot, asleep on it, inside the paddock",()=>{
  let many=0
  for(let n=0;n<4000;n++){const t=1.7e12+n*5e3,d=F.sleep(1,0,t),s=F.spot(1,0,'lehm',t);assert.ok(d>=0&&d<=1);assert.ok(s.x>F.paddock.x0&&s.x<F.paddock.x1&&s.z>F.paddock.z0&&s.z<F.paddock.z1);if(d>0){many++;const w=F.spot(1,0,'lehm',t+100);assert.ok(Math.hypot(w.x-s.x,w.z-s.z)<.01||F.sleep(1,0,t+100)<=.5)}}
  assert.ok(many>200)
})
// ---- The figure: nothing solid under the ground, no jumps, weight on the feet.
const lowest=(o,skip)=>{const {mesh}=o.userData,a=mesh.geometry.attributes,v=new T.Vector3();o.updateMatrixWorld(true);mesh.skeleton.update();let y=9;for(let i=0;i<a.position.count;i+=2){const b=a.skinIndex.getX(i);if(skip?.has(b))continue;mesh.applyBoneTransform(i,v.fromBufferAttribute(a.position,i));if(v.y<y)y=v.y}return y}
test('awake, asleep, walking, nudging: her hooves are on the ground',()=>{
  const o=cow(null),{pose,apply}=o.userData
  for(const how of [{},{depth:.3},{depth:1},{depth:1,stir:1},{look:1.5,wide:1},...Array.from({length:10},(_,k)=>({v:.8,way:k*.13})),...Array.from({length:10},(_,k)=>({v:2.7,way:k*.21}))]){P.feet(pose,how);apply();const y=lowest(o);assert.ok(y>-.06&&y<.06,JSON.stringify(how)+' '+y)}
  for(let t=0;t<2.6;t+=.2){P.nudge(pose,t,1);apply();assert.ok(Math.abs(lowest(o))<.09)}
  o.userData.drop()
})
test('over, lying and up again: she never goes through the ground, floats or jumps, to either side',()=>{
  const o=cow(null),{pose,apply}=o.userData,ears=new Set([3,4,7])
  for(const s of [1,-1]){
    const act={k:'over',s,lie:5};let last=null
    for(let t=0;t<R.offAt(act);t+=.05){
      P.over(pose,act,t,1);const now=[pose.x,pose.y,pose.roll,pose.pitch,...pose.neck,...pose.legs.flatMap(l=>[l.upper,l.lower])]
      if(last)now.forEach((v,i)=>assert.ok(Math.abs(v-last[i])<.42,'jump '+i+' at '+t.toFixed(2)+': '+Math.abs(v-last[i]).toFixed(2)));last=now
      if(Math.round(t*20)%4)continue
      apply();const y=lowest(o,ears);assert.ok(y<.12,'floats at '+t.toFixed(2)+': '+y);assert.ok(y>-.2,'sinks at '+t.toFixed(2)+': '+y) // the udder is under her when she lies on her chest
    }
    P.over(pose,act,R.upAt(act)-.2,1);assert.ok(Math.abs(Math.abs(pose.roll)-Math.PI/2)<.01&&Math.sign(pose.roll)===s,'on her side')
    P.over(pose,act,R.offAt(act),0);assert.ok(Math.abs(pose.x-s*R.lies.up)<1e-9&&pose.roll===0,'on her feet beside where she stood')
  }
  o.userData.drop()
})
test('on a slope she lies on the ground, whichever way it goes',()=>{
  const o=cow(null),{pose,apply}=o.userData,ears=new Set([3,4,7])
  for(const [u,v] of [[.25,0],[0,-.25],[.18,.18]])for(const a of [0,1.1,2.6,-1.9])for(const s of [1,-1]){
    const h=(x,z)=>u*x+v*z,act={k:'over',s,a,lie:5,base:[3,4]},lean=R.leanOf(act,h);P.over(pose,act,6.5,0);apply()
    o.rotation.set(lean[0],a,lean[1],'YXZ');o.position.set(3,h(3,4),4);o.updateMatrixWorld(true)
    const {mesh}=o.userData,g=mesh.geometry.attributes,p=new T.Vector3();mesh.skeleton.update();let low=9,far=0
    for(let i=0;i<g.position.count;i+=2){if(ears.has(g.skinIndex.getX(i)))continue;mesh.applyBoneTransform(i,p.fromBufferAttribute(g.position,i));p.applyMatrix4(o.matrixWorld);const d=p.y-h(p.x,p.z);low=Math.min(low,d);if(g.skinIndex.getX(i)===0)far=Math.max(far,d)}
    assert.ok(low>-.12&&low<.1,'slope '+[u,v,a,s]+': lowest '+low.toFixed(2));assert.ok(far<1.05,'lies flat')
  }
  o.userData.drop()
})
test('from asleep to going over her head passes softly',()=>{
  const a=P.rock(P.blank(),R.together,1,.9),k=P.kept(a),b=P.blank();P.over(b,{s:1,lie:5},0,0);assert.ok(Math.abs(b.neck[0]-k.neck[0])>.3)
  const same=(x,y)=>[...x.neck,...x.head,...x.ears,x.lid,x.roll].forEach((v,i)=>assert.ok(Math.abs(v-[...y.neck,...y.head,...y.ears,y.lid,y.roll][i])<1e-9))
  P.from(b,k,0);same(P.kept(b),k);P.over(b,{s:1,lie:5},.4,0);const to=P.kept(b);P.from(b,k,1);same(P.kept(b),to)
})
// ---- The judge.
const kari=fixed.find(h=>h.kind==='lehm'),NIGHT=1.75e12
const player=(id,x,z,o={})=>({id,uid:'u'+id,name:'Mängija '+id,room:'city',x,z,y:0,...o})
// A desk where cow i of the fixed herd sleeps, and where she stands then.
function scene(luck=0,depth=.8){
  const desk=cowDesk({open:true,random:()=>.3});desk.wish({night:true,luck,depth})
  const q={},now=NIGHT;let i=0;while(sleep(kari,i,now/1000,dark)===0&&i<kari.n-1)i++
  animal(kari,i,now/1000,dark,q)
  const beside=(right,ahead)=>({x:q.x+Math.cos(q.a)*right-Math.sin(q.a)*ahead,z:q.z-Math.sin(q.a)*right-Math.cos(q.a)*ahead})
  return {desk,now,claim:{id:kari.id+'/'+i,x:q.x,z:q.z,a:q.a},beside,i}
}
const acts=l=>l.filter(o=>o.all).map(o=>o.all)
test('a push on a sleeping cow: a try first, then over or not by the chance, once for all',()=>{
  const {desk,now,claim,beside}=scene(0),me=player(1,...Object.values(beside(1,0)))
  desk.near(me,claim,now-2000)
  const [first]=acts(desk.push(me,claim,now));assert.equal(first.k,'push');assert.deepEqual(first.by,[1]);assert.equal(first.s,-1,'away from who pushes')
  assert.deepEqual(desk.tick(now+500),[])
  const say=desk.tick(now+R.together*1000+10),[o]=acts(say)
  assert.equal(o.k,'over');assert.equal(o.s,-1);assert.ok(o.farmer>=0,'the farmer comes');assert.deepEqual(say.filter(x=>x.seen).map(x=>x.kind),['over'])
  assert.deepEqual(desk.push(me,claim,now+3000),[{to:me,error:'busy'}],'nobody pushes one that lies')
  assert.equal(desk.view(now+9000)[0].k,'over','a late one is told');assert.ok(!JSON.stringify(desk.view(now+9000)).includes('u1'),'no identity goes out')
  const bad=scene(1);const he=player(2,...Object.values(bad.beside(-1,0)));bad.desk.near(he,bad.claim,bad.now-2000);bad.desk.push(he,bad.claim,bad.now)
  assert.equal(acts(bad.desk.tick(bad.now+1500))[0].k,'nudge')
})
test('two at once push one cow: one act with both, and the book has it for both',()=>{
  const {desk,now,claim,beside}=scene(0),a=player(1,...Object.values(beside(1,.2))),b=player(2,...Object.values(beside(1,-.4)))
  desk.push(a,claim,now);const [o]=acts(desk.push(b,claim,now+600));assert.deepEqual(o.by,[1,2]);assert.deepEqual(desk.push(b,claim,now+900),[])
  const say=desk.tick(now+1500);assert.equal(acts(say).length,1);assert.deepEqual(acts(say)[0].by,[1,2]);assert.deepEqual(say.filter(x=>x.seen).map(x=>[x.kind,x.seen.length]),[['over',2],['both',2]])
  // Better together: between the chances of one and of two.
  const mid=(R.chance({depth:.8,noise:.55,side:'side',helpers:1})+R.chance({depth:.8,noise:.55,side:'side',helpers:2}))/2
  const one=scene(mid),two=scene(mid);one.desk.push(player(1,...Object.values(one.beside(1,0))),one.claim,one.now);assert.equal(acts(one.desk.tick(one.now+1500))[0].k,'nudge')
  for(const id of [1,2])two.desk.push(player(id,...Object.values(two.beside(1,0))),two.claim,two.now);assert.equal(acts(two.desk.tick(two.now+1500))[0].k,'over')
})
test('an awake cow nudges at once; one who was woken stays awake',()=>{
  const {desk,now,claim,beside}=scene(0,0),me=player(1,...Object.values(beside(1,0)))
  const say=desk.push(me,claim,now);assert.equal(acts(say)[0].k,'nudge');assert.equal(acts(say)[0].how,'awake');assert.equal(say[1].kind,'nudge')
  const s=scene(0),you=player(1,...Object.values(s.beside(1,-9)))
  s.desk.near(you,s.claim,s.now);let woke=null
  for(let t=250;t<4000&&!woke;t+=250){const u=s.beside(1,-9+Math.min(8.5,t/1000*7));you.x=u.x;you.z=u.z;s.desk.near(you,s.claim,s.now+t);woke=acts(s.desk.tick(s.now+t))[0]&&t}
  assert.ok(woke,'running wakes her');s.desk.wish({depth:null});Object.assign(you,s.beside(1,0))
  assert.equal(acts(s.desk.push(you,s.claim,s.now+woke+3000))[0].how,'awake')
})
test('who sneaks does not wake her',()=>{
  const s=scene(0,.4),me=player(1,...Object.values(s.beside(0,-9.5)));s.desk.near(me,s.claim,s.now)
  for(let t=250;t<4000;t+=250){Object.assign(me,s.beside(0,-9.5+2*t/1000));s.desk.near(me,s.claim,s.now+t);assert.deepEqual(s.desk.tick(s.now+t),[])}
})
test('positions that come in bunches do not make a sneaker loud',()=>{
  const s=scene(0,.3),me=player(1,...Object.values(s.beside(0,-9.5)));let k=0;s.desk.near(me,s.claim,s.now)
  // At 2.1 m/s; every third position comes late, together with the next.
  for(let t=50;t<4000;t+=50){if(t%100===0&&++k%3)Object.assign(me,s.beside(0,-9.5+2.1*t/1000));if(t%250===0){s.desk.near(me,s.claim,s.now+t);assert.deepEqual(s.desk.tick(s.now+t),[],'at '+t)}}
})
test('what the server refuses',()=>{
  const {desk,now,claim,beside,i}=scene(0),at=beside(1,0),me=(o={})=>player(1,at.x,at.z,o),no=(p,c)=>assert.deepEqual(desk.push(p,c,now),[{to:p,error:'far'}])
  no(me({x:at.x+6}),claim);no(me({ride:'Car'}),claim);no(me({seat:{}}),claim);no(me({room:'kodu'}),claim);no(me({x:NaN}),claim);no(me({swimming:true}),claim)
  for(const id of ['',null,7,'x'.repeat(50),kari.id+'/'+kari.n,'keegi/0','1:1/0','__proto__/0',kari.id+'/-1','talu/0/0/1700000000000'])no(me(),{...claim,id})
  no(me(),null);no(me(),{...claim,x:'1'});no(me(),{...claim,x:claim.x+30});no(player(1,claim.x+31,claim.z),{...claim,x:claim.x+30})
  assert.equal(desk.view(now).length,0)
  // Not where she sleeps: she was frightened off, so she is awake.
  const s=scene(0);s.desk.wish({depth:null});const off={...s.claim,x:s.claim.x+2},p=player(1,off.x+1,off.z);assert.equal(acts(s.desk.push(p,off,s.now))[0].k,'nudge')
  assert.equal(cowDesk().wish({night:true}),false,'no wishes on the live server')
})
test('a herd of the fields: only where the rules put one, and with as many cows',()=>{
  const grass='3'.repeat(900),free=(x,z)=>Math.abs(x)%7>2;let cowsSeen=0,n=0
  for(let i=-30;i<30;i++)for(let j=-30;j<30;j++){
    const h=herdAt(i*300,j*300,grass,0,free);if(!h)continue
    n++;assert.deepEqual(herdKnown(i,j,h.x,h.z),h);assert.equal(herdKnown(i,j,h.x+.3,h.z),null);assert.equal(herdKnown(i+1,j,h.x,h.z),null)
    if(h.kind!=='lehm'||cowsSeen++>5)continue
    const desk=cowDesk({open:true}),q={};desk.wish({night:true,depth:.7});animal(h,0,NIGHT/1000,dark,q)
    const c={id:h.id+'/0',x:q.x,z:q.z,a:q.a,h:[h.x,h.z]};assert.ok(desk.find(c,NIGHT));assert.equal(desk.find({...c,h:[h.x+1,h.z]},NIGHT),null);assert.equal(desk.find({...c,h:null},NIGHT),null);assert.equal(desk.find({...c,id:h.id+'/'+h.n},NIGHT),null)
  }
  assert.ok(n>200&&cowsSeen>5);assert.equal(herdKnown(1.5,2,0,0),null);assert.equal(herdKnown(1,2,NaN,0),null)
})
test('a chase: points for those near, an end for all, inside the fence',()=>{
  const {desk,now,claim,beside}=scene(0),me=player(1,...Object.values(beside(1,0)));desk.push(me,claim,now)
  const [o]=acts(desk.tick(now+1500));assert.equal(o.then,'chase');const from=o.at+R.offAt(o)*1000;let end=null,go=0;const g=R.ground(kari)
  for(let t=from+250;t<from+9000&&!end;t+=250)for(const s of desk.tick(t)){if(s.near){go++;assert.ok(R.within(g,s.act.go[0],s.act.go[1]))}else if(s.all?.end)end=s.all}
  assert.ok(go+(end?1:0)>=1&&end);assert.ok(R.within(g,end.end[0],end.end[1]));assert.equal(end.whom,1)
  for(let t=0;t<R.wary*1000+2000;t+=1000)desk.tick(end.end[3]+t);assert.equal(desk.view(end.end[3]+R.wary*1000+2000).length,0,'forgotten in the end');desk.gone(me);desk.tick(end.end[3]+40000);assert.equal(desk.busy,0)
})
test("Lapitalu's cow: another's is told to its owner, one's own is a joke without the farmer",()=>{
  const told=[],farm={cow:(i,j,at)=>i===2&&j===0&&at===1700000000000?{x:-6,z:10,depth:.7,night:true,who:'u9',name:'Mari'}:null,tell:(i,text)=>told.push([i,text])}
  const claim={id:'talu/2/0/1700000000000',x:middle.x-6,z:middle.z+10,a:0},run=uid=>{const desk=cowDesk({farm,open:true,random:()=>.3});desk.wish({luck:0});const me=player(1,claim.x+1,claim.z,{uid});desk.push(me,claim,NIGHT);return acts(desk.tick(NIGHT+1500))[0]}
  const o=run('u1');assert.equal(o.k,'over');assert.ok(!o.own&&o.farmer>=0);assert.deepEqual(told,[[2,R.words.owner('Mängija 1')]])
  const own=run('u9');assert.ok(own.own&&own.farmer===undefined);assert.equal(told.length,1)
})
test('over the wire: rates, the room, and a player who has gone',()=>{
  const {desk,claim,beside}=scene(0),now=NIGHT,me=player(1,...Object.values(beside(1,0))),s={},sent=[],book=[],c={}
  const w={cows:desk,peers:new Map([[s,me]]),inRoom:(r,o)=>sent.push([r,o]),send:(to,o)=>sent.push([to,o]),some:(l,o)=>sent.push([l,o]),sightings:{see:(...a)=>book.push(a)}}
  const say=(m,t=now)=>cows.cow({cow:m},{s,p:me,now:t,c,w})
  for(const bad of [null,1,'a',[],{near:null},{push:5},{push:{}}])say(bad)
  assert.equal(sent.filter(([r])=>r==='city').length,0);sent.length=0
  say({push:claim},now+1000);say({push:claim},now+1100);assert.equal(sent.length,1);assert.equal(sent[0][0],'city')
  cowTick(w,now+2600);assert.equal(sent[1][1].cow.act.k,'over');assert.deepEqual(book.map(b=>[b[0],b[1],b[2]]),[['u1','beast','lehm:ümber']])
  say({view:true},now+4000);assert.equal(sent.at(-1)[1].cow.view.length,1)
})
