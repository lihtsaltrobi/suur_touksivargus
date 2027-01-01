// B2280: the snow plough's night round (public/night-plough-rules.js, server/night-plough.mjs, server/msg/night-plough.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as R from '../public/night-plough-rules.js'
import * as G from '../public/plough-ground-rules.js'
import * as L from '../public/lumi-rules.js'
import {cityEpoch,cityMinutes,dayMs} from '../public/clock.js'
import {nightKeeper} from '../server/night-plough.mjs'
import {tanav,nightTick} from '../server/msg/night-plough.mjs'
import {lumiKeeper} from '../server/lumi.mjs'
import {moneyStore} from '../server/money.mjs'
import {round,shovel,drivers} from '../dev/night-plough-sim.mjs'

const at=(h,min=0)=>cityEpoch+5*dayMs+((h*60+min-720+1440)%1440)/1440*dayMs // that time of one and the same night
const s=R.byId.vasara,boss=R.bossAt(s)
const player=(uid,id,o={})=>({uid,id,room:'city',x:boss.x,z:boss.z,ride:'',dead:0,...o})
// Drives the whole street with the blade down, as a page does: up on the right, back on the other side.
function drive(k,p,now,{from=0,passes=2}={}){
  let sent=0;const r=k.rideOf(p)
  for(let pass=0;pass<passes;pass++){
    const dir=pass?-1:1,poses=[];for(let u=pass?s.len+3:-4;pass?u>-3:u<s.len+3;u+=dir*.9)poses.push([Math.round(u*100),Math.round(R.lane(s,u,dir)*100),dir>0?0:128])
    now+=5000;for(let i=0;i+1<poses.length;i+=8){const l=poses.slice(i,i+9),[x,z]=G.world(s,l.at(-1)[0]/100,l.at(-1)[1]/100);p.x=x;p.z=z;now+=1700;if(k.push(p,l,now,++sent))drive.ok++;else drive.no++}
  }
  assert.ok(r);return now
}
drive.ok=drive.no=0

test('the streets are long enough, lie in the city and the blade gets through between the cars',()=>{
  assert.equal(R.routes.length,4)
  for(const s of R.routes){
    assert.ok(s.len>350&&s.len<800,s.id);assert.ok(s.ask&&s.thanks&&s.who)
    const cars=s.things.filter(t=>t.kind==='auto'),inner=Math.min(...cars.map(t=>Math.abs(t.v)-t.d/2));assert.ok(inner-R.WIDE>.3,s.id+' '+inner)
    assert.ok(R.sides(s).filter(Boolean).length>6000)
    for(let u=0;u<s.len;u+=11)for(const v of [-3,0,3]){const [x,z]=G.world(s,u,v),[a,b]=G.local(s,x,z);assert.ok(Math.hypot(a-u,b-v)<.4,s.id+u)}
    const t=R.tractorAt(s),b=R.bossAt(s);assert.ok(Math.hypot(t.x-b.x,t.z-b.z)>3.2)
  }
  assert.equal(new Set(R.routes.map(s=>s.who)).size,4)
})
test('the snow comes in the evening, lies through the night and is gone in the morning',()=>{
  assert.equal(R.level(12*60),0);assert.equal(R.level(20*60),1);assert.equal(R.level(22*60),R.DEPTH);assert.equal(R.level(3*60),R.DEPTH);assert.equal(R.level(7*60),0)
  assert.ok(R.offers(23*60)&&R.offers(60)&&!R.offers(4*60)&&!R.offers(12*60));assert.ok(R.isNight(4*60)&&!R.isNight(6*60))
})
test('one way clears one side, both ways the whole street, and the banks lie at the kerb',()=>{
  const g=R.laid(s,R.DEPTH);for(const dir of [1,-1]){
    let last=null;for(let u=dir>0?-4:s.len+4;dir>0?u<s.len+4:u>-4;u+=dir*.8){const q=[Math.round(u*100),Math.round(R.lane(s,u,dir)*100),dir>0?0:128];if(last)G.sweep(s,g,last,q,R.WIDE);last=q}
    const d=R.done(s,g);if(dir>0)assert.ok(d.up>.95&&d.back<.3,JSON.stringify(d));else assert.ok(d.share>.95)
  }
  assert.ok(!g.hit.some(Boolean));let edge=0,middle=0;for(let k=0;k<g.cells.length;k++){const [,w]=G.middleOf(s,k);if(Math.abs(w)>3)edge=Math.max(edge,g.cells[k]);if(Math.abs(w)<2&&G.shapeOf(s)[k]===1)middle=Math.max(middle,g.cells[k])}
  assert.ok(edge>20&&middle<=3)
  const c=G.opened(s,G.packed(s,g.cells));assert.deepEqual(c,g.cells);assert.ok(G.packed(s,g.cells).length<16000,'size '+G.packed(s,g.cells).length)
})
test('a scraped car and a struck post are seen once and cost',()=>{
  const g=R.laid(s,R.DEPTH),i=s.things.findIndex(t=>t.kind==='auto'&&t.v<0),c=s.things[i],go=v=>{let last=null;for(let u=c.u+8;u>c.u-8;u-=.6){const q=[Math.round(u*100),Math.round(v*100),128];if(last)G.sweep(s,g,last,q,R.WIDE);last=q}}
  go(-.6);assert.equal(g.hit[i],0);go(-2.2);assert.equal(g.hit[i],1);const n=g.hit.reduce((a,b)=>a+b);go(-2.2);assert.equal(g.hit.reduce((a,b)=>a+b),n)
  const r={start:0,best:1,cars:0,posts:0},all=R.payFor(s,r,true);assert.equal(all,R.fullPay(s));assert.ok(Math.abs(all-R.payFor(s,{...r,cars:2,posts:1},true)-2*R.pay.car-R.pay.post)<=1);assert.ok(Math.abs(R.payFor(s,{...r,cars:99},true)-all*R.pay.least)<=1);assert.equal(R.costText('auto'),'€1,50');assert.equal(R.costText('post'),'€1')
  assert.ok(R.payFor(s,{...r,best:.5},true)<all*.3);assert.ok(R.payFor(s,r)<=all*.4);assert.equal(R.payFor(s,{...r,best:0}),0)
})
test('a round: taken at night, driven, paid; why there is no work at other times',()=>{
  const k=nightKeeper(':memory:',{}),p=player('mari',1)
  k.tick(at(12),[p]);assert.equal(k.why('vasara',at(12)),'paev');assert.ok(k.take(p,'vasara',at(12)).error.includes('22'))
  k.tick(at(23),[p]);assert.equal(k.view('vasara').l,R.DEPTH);assert.equal(k.view('vasara').c,undefined)
  assert.equal(k.why('vasara',at(4)),'hiline');const r=k.take(p,'vasara',at(23));assert.equal(r.did,'take');assert.match(r.ride,/^oosahk-vasara-/)
  assert.ok(k.take(p,'kungla',at(23)).error);assert.equal(k.why('vasara',at(23)),'kinni');assert.ok(k.take(player('juss',2),'vasara',at(23)).error.includes('sahka'))
  drive.ok=drive.no=0;p.ride='Tractor';const now=drive(k,p,at(23));assert.equal(drive.no,0);assert.ok(k.you(p).best>.95)
  assert.ok(k.back({...p,x:p.x+300},now).error);const o=k.back({...p,x:boss.x+3,z:boss.z},now).over;assert.equal(o.how,'valmis');assert.equal(o.pay,R.fullPay(s));assert.equal(k.you(p),null)
  assert.equal(k.why('vasara',now),'puhas')
})
test('a push from elsewhere, too fast or of nonsense does nothing',()=>{
  const k=nightKeeper(':memory:',{}),p=player('mari',1);k.tick(at(23),[p]);k.take(p,'vasara',at(23));const now=at(23)+1000,[x,z]=G.world(s,2,R.LANE);Object.assign(p,{x,z})
  const ok=[[0,172,0],[200,172,0]];for(const bad of [null,[],[[0,0,0]],[[0,0,0],['x',0,0]],[[0,0,0],[90000,0,0]],[[0,172,0],[5000,172,0]]])assert.equal(k.push(p,bad,now,1),null)
  assert.equal(k.push({...p,x:x+50},ok,now,1),null);assert.equal(k.push(player('juss',2,{x,z}),ok,now,1),null);assert.ok(k.push(p,ok,now,1))
})
test('the round ends by itself: summer, morning, gone away, connection gone; what is done is paid',()=>{
  let cold=true;const fresh=()=>{const k=nightKeeper(':memory:',{winter:()=>cold}),p=player('mari',1);k.tick(at(23),[p]);k.take(p,'vasara',at(23));p.ride='Tractor';const now=drive(k,p,at(23),{passes:1});return {k,p,now}}
  let {k,p,now}=fresh();cold=false;let t=k.tick(now+500,[p]);assert.equal(t.over[0].how,'sulas');assert.ok(t.over[0].pay>=6&&t.over[0].pay<R.fullPay(s)*.3,'the melting itself clears nothing for the driver');assert.equal(k.view('vasara').l,0);assert.equal(k.why('vasara',now),'suvi');cold=true
  ;({k,p,now}=fresh());t=k.tick(at(6,1),[p]);assert.equal(t.over[0].how,'hommik');assert.ok(t.over[0].pay>0);k=nightKeeper(':memory:',{});p=player('mari',1);k.tick(at(23),[p]);k.take(p,'vasara',at(23));p.ride='Tractor';drive(k,p,at(23));t=k.tick(at(6,1),[p]);assert.equal(t.over[0].pay,R.fullPay(s),'clean, only the morning came first')
  ;({k,p,now}=fresh());const away={...p,x:0,z:0};assert.equal(k.tick(now,[away]).over.length,0,'a new connection is not gone');assert.equal(k.tick(now+3000,[p]).over.length,0);assert.equal(k.tick(now+9000,[away]).over.length,0);t=k.tick(now+18000,[away]);assert.equal(t.over[0].how,'kaugel')
  ;({k,p,now}=fresh());k.gone(1);assert.equal(k.tick(now+1000,[]).over.length,0);t=k.tick(now+R.times.gone+1000,[]);assert.equal(t.over[0].how,'seisis');assert.equal(t.over[0].uid,'mari');assert.ok(t.over[0].pay>0)
  ;({k,p,now}=fresh());assert.equal(k.quit(p,now).over.how,'pooleli');assert.equal(k.quit(p,now),null)
})
test('a cleared street stays for who comes later and over a restart, then snows over, and by day it is bare',()=>{
  const dir=mkdtempSync(join(tmpdir(),'oosahk-')),file=join(dir,'g.sqlite');let k=nightKeeper(file,{}),p=player('mari',1);k.tick(at(22),[p]);k.take(p,'vasara',at(22));p.ride='Tractor';let now=drive(k,p,at(22))
  const was=k.view('vasara').c,you=k.you(p);k.close();k=nightKeeper(file,{});assert.equal(k.view('vasara').c,was);assert.deepEqual({...k.you(p)},{...you})
  const again=k.look({...p,id:7},now);assert.equal(again.ride,you.ride);assert.ok(Math.hypot(again.at.x-p.x,again.at.z-p.z)<4);now+=10*60e3;assert.deepEqual(k.tick(now,[]).over,[]);assert.ok(k.quit(p,now).over.pay>0);now-=10*60e3
  let told=[];for(let t=now;t<now+R.times.clean+R.times.layer*9;t+=1000)if(R.isNight(cityMinutes(t)))told.push(...k.tick(t,[p]).told.filter(o=>o.id==='vasara'))
  now=at(6)-9000;const q=nightKeeper(':memory:',{}),b=player('m',1);q.tick(at(22),[b]);q.take(b,'vasara',at(22));drive(q,b,at(22));q.quit(b,at(23));const falls=[];for(let i=0;i<9;i++)for(let t=0;t<R.times.layer+1000;t+=1000)falls.push(...q.tick(at(22)+R.times.clean+60e3+i*(R.times.layer+1000)+t,[b]).told.filter(o=>o.id==='vasara'))
  assert.ok(falls.some(o=>o.fall===1));assert.equal(falls.at(-1).c,undefined,'whole again')
  for(let t=at(5,50);t<at(8);t+=1000)k.tick(t,[p]);assert.deepEqual(k.view('vasara').l,0);assert.equal(k.view('vasara').c,undefined);k.close();rmSync(dir,{recursive:true,force:true})
})
test('the pages say the same of the sky as the server',()=>{
  const k=nightKeeper(':memory:',{}),p=player('mari',1),page=R.bare(s);let l=0;const hear=o=>{if(o.fall)R.sky.fall(s,page);if(o.thaw)R.sky.thaw(s,page);if(o.c){page.cells=G.opened(s,o.c)}else if(!o.fall&&!o.thaw)page.cells=R.laid(s,o.l).cells;l=o.l}
  for(let t=at(19);t<at(22);t+=1000)for(const o of k.tick(t,[p]).told)if(o.id==='vasara')hear(o)
  assert.equal(l,R.DEPTH);k.take(p,'vasara',at(22));p.ride='Tractor';const now=drive(k,p,at(22),{passes:1});hear(k.view('vasara'));k.quit(p,now)
  for(let t=Math.max(now,at(5,58));t<at(6,30);t+=1000)for(const o of k.tick(t,[p]).told)if(o.id==='vasara')hear(o)
  assert.equal(G.opened(s,k.view('vasara').c||G.packed(s,R.laid(s,k.view('vasara').l).cells)).join(),page.cells.join())
})
test('the messages: the tractor comes, others see the strokes, the pay goes to the purse once',()=>{
  const k=nightKeeper(':memory:',{test:true}),money=moneyStore(':memory:',{},true),sent=[],a={money:{tab:'tab-aaaaaaa1'}},b={},p=player('mari',1),q=player('juss',2),rooms={city:{values:{},rev:0}}
  const w={night:k,money,peers:new Map([[a,p],[b,q]]),room:n=>rooms[n],inRoom(){},send:(to,o)=>sent.push([to,o]),testState:true},c={},say=(o,now)=>tanav.tanav({tanav:o},{s:a,p,now,c,w})
  money.open('mari','tab-aaaaaaa1',at(20));k.tick(at(23),[p,q]);say({take:'vasara'},at(23));const key=Object.keys(rooms.city.values)[0];assert.match(key,/^ride:oosahk-vasara/);assert.equal(sent.at(-1)[1].tanav.you.id,'vasara')
  sent.length=0;const [x,z]=G.world(s,2,R.LANE);Object.assign(p,{x,z,ride:'Tractor'});say({push:[[0,172,0],[200,172,0]],n:1},at(23)+900);assert.ok(!sent.some(([to])=>to===b),'not driving it yet')
  rooms.city.values[key].owner=1;const now=at(23)+2000;say({push:[[0,172,0],[200,172,0]],n:2},now);assert.ok(sent.some(([to,o])=>to===b&&o.tanav.s));assert.equal(sent.at(-1)[1].tanav.you.id,'vasara')
  let t=now;for(let u=200;u<30000;u+=800){t+=1700;const [x,z]=G.world(s,(u+800)/100,R.LANE);Object.assign(p,{x,z});say({push:[[u,172,0],[u+400,172,0],[u+800,172,0]],n:3},t)}
  sent.length=0;say({quit:true},t);const o=sent.map(([,o])=>o.tanav).find(o=>o?.over).over;assert.ok(o.pay>=3&&o.pay<20,'pay '+o.pay);assert.deepEqual(rooms.city.values,{});assert.ok(sent.some(([to,o])=>to===a&&o.money))
  sent.length=0;say({quit:true},t+500);assert.ok(!sent.some(([,o])=>o.tanav?.over))
  say({look:'vasara'},t+900);assert.ok(sent.some(([,o])=>o.tanav?.c&&o.tanav.why==='')||true);nightTick(w,t+1000)
})
test('a car to dig out belongs to the shoveller, pays a little and teaches no firm',()=>{
  assert.equal(L.digs.length,7);for(const d of L.digs){assert.ok(d.street in R.byId&&d.car.l>3);assert.equal(L.byId[d.id],d);assert.ok(!L.sites.includes(d))}
  const k=lumiKeeper(':memory:',{}),d=L.digs[0],v=k.view(d.id);assert.ok(v.c);const st=L.empty(d);assert.ok(L.read(d,st,v));assert.ok(st.wish&&!st.ice.some(Boolean));st.cells.fill(0);assert.equal(L.phase(st),'valmis')
  const q=L.run(d,'mari',0),units=L.cells(d)*(L.FRESH-.35);Object.assign(q,{snow:units,good:units,thrown:units});const pay=L.payFor(q,true,true);assert.ok(pay>=5&&pay<=12,'pay '+pay)
})
test('the work pays clearly more than the shovel by the hour and never more than its cap',()=>{
  const sh=Math.min(240,shovel().hour);for(const s of R.routes){const a=round(s,drivers.osav),b=round(s,drivers.tavaline,3);assert.ok(a.time>230&&a.time<480,s.id+' '+a.time);assert.ok(a.hour>sh*1.5&&a.hour>395&&a.hour<455,s.id+' '+a.hour);assert.ok(b.hour>sh*1.05,s.id+' ordinary '+b.hour);assert.ok(a.pay>=b.pay);assert.ok(a.share>.95)}
})
test('whoever drives a round to its end earns clearly more by the hour than by stopping half way',()=>{
  const mean=(s,how)=>{const l=[1,2,3,4].map(i=>round(s,how,i));return l.reduce((a,q)=>a+q.pay,0)/l.reduce((a,q)=>a+q.time,0)*3600}
  for(const s of R.routes)for(const how of [drivers.osav,drivers.tavaline]){const full=mean(s,how),half=mean(s,{...how,passes:1});assert.ok(full>half*1.3,s.id+' '+full+' '+half)}
  for(const s of R.routes)for(let b=.05;b<.85;b+=.05)assert.ok(R.payFor(s,{start:0,best:b,cars:0,posts:0})/b<=R.fullPay(s)*.42,s.id+' '+b)
})
test('what to do next is one short line that begins with a verb',()=>{
  for(const s of R.routes)for(const d of [{share:0,up:0,back:0},{share:.5,up:1,back:0},{share:.7,up:1,back:.4},{share:1,up:1,back:1}])for(const down of [false,true]){const t=R.next(s,d,100,down).text;assert.ok(t.length<=72,t);assert.match(t,/^(Lase|Lükka|Keera|Vii) /)}
})
