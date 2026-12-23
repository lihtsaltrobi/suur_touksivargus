// B1698: health insurance by work: the rules, the server's record of each identity and what the pages may ask.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import * as R from '../public/tookassa-rules.js'
import {dayMs,cityEpoch} from '../public/clock.js'
import {wait} from '../public/bosscar-rules.js'
import {jobs,posts} from '../public/work-rules.js'
import {capOf} from '../public/earn-rules.js'
import {feeOf,wakeNote,knockoutFee} from '../public/knockout-rules.js'
import {roles,placeRole} from '../public/staff-rules.js'
import {isOpen} from '../public/daypart-rules.js'
import {tookassaStore,pace} from '../server/tookassa.mjs'
import {tookassaField,tookassaTick,tookassaHello,tookassaLate,tookassaGone,worked} from '../server/msg/tookassa.mjs'
import {purse} from '../server/msg/money.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {progressStore} from '../server/progress.mjs'
import {home as bay} from '../public/bosscar-rules.js'
import {desks} from '../public/desk-rules.js'
import {spot} from '../public/venues.js'
import {upstairs} from '../public/office-rules.js'

const step=5000,midnight=cityEpoch+dayMs*100+dayMs/2 // the start of a city day
// Plays from t for ms, a look every five seconds; the messages that came.
function play(s,t,ms){const out=[];for(let u=t;u<t+ms;u+=step)out.push(...R.tick(s,u).map(m=>m.k));return out}
const begin=(o={})=>Object.assign(R.first(null,midnight),o)

test('the city day of the rule turns at midnight',()=>{
  assert.equal(R.dayOf(midnight),R.dayOf(midnight-1)+1);assert.equal(R.dayOf(midnight),R.dayOf(midnight+dayMs-1))
})
test('everybody starts employed and insured; three days without work: two warnings, then out',()=>{
  const s=begin()
  assert.equal(R.cover(s),'job')
  const said=play(s,midnight,3*dayMs+step)
  assert.deepEqual(said,['warn1','warn2','idle'])
  assert.deepEqual([s.job,R.insured(s),s.times],['',false,1])
  assert.deepEqual(play(s,midnight+3*dayMs+step,3*dayMs),[],'nobody is fired twice')
})
test('one ticket, one parcel or one run a day keeps the job, and work clears the warnings',()=>{
  for(const what of R.works){
    const s=begin()
    play(s,midnight,2*dayMs+step);assert.equal(s.idle,2,what)
    assert.deepEqual(R.work(s,what,midnight+2*dayMs+step),[]);assert.equal(s.idle,0)
    assert.deepEqual(play(s,midnight+2*dayMs+step,2*dayMs),['warn1'],what+': the day of the work is a worked one')
  }
  const s=begin();R.work(s,'poker',midnight);assert.equal(s.worked,false)
})
test('being offline never fires anyone, nor does a short visit',()=>{
  const s=begin()
  play(s,midnight,2*dayMs+step);assert.equal(s.idle,2)
  assert.deepEqual(play(s,midnight+60*dayMs,1000*60),[]);assert.equal(s.job,R.home)
  // Half a day played, gone before midnight, back days later.
  const b=begin();play(b,midnight,dayMs/2);assert.deepEqual(play(b,midnight+5*dayMs,step),[]);assert.equal(b.idle,0)
  // There at midnight, but for less than a working day before it.
  const c=begin({idle:2});assert.deepEqual(play(c,midnight+dayMs-R.RULES.fair/2,R.RULES.fair),[]);assert.equal(c.idle,2)
  const d=begin({idle:2});assert.deepEqual(play(d,midnight+dayMs-R.RULES.fair-2*step,R.RULES.fair+4*step),['idle'])
  // A reload over midnight keeps the day, a longer break does not.
  for(const [gone,k] of [[60e3,1],[R.RULES.gap+60e3,0]]){
    const q=begin();play(q,midnight,dayMs-30e3);play(q,midnight+dayMs-30e3+gone,step);assert.equal(q.idle,k,gone+' ms away')
  }
})
test('the boss\'s car loses the job at Industry62 only, and one is taken back after the wait',()=>{
  const s=begin(),t=midnight
  assert.deepEqual(R.carTaken(s,t).map(m=>m.k),['car']);assert.equal(R.cover(s),'')
  assert.deepEqual(R.carTaken(s,t+5),[]);assert.equal(R.left(s,t),wait)
  assert.equal(R.rehire(s,t+wait-1),false);assert.equal(R.rehire(s,t+wait),true)
  assert.deepEqual([R.cover(s),s.fired,s.times],['job',0,1])
  const taxi=begin({job:'taxi'});assert.deepEqual(R.carTaken(taxi,t),[]);assert.equal(taxi.job,'taxi')
})
test('three finished runs of the same board job give a contract, under the same rule',()=>{
  const s=begin({job:'',fired:midnight})
  R.work(s,'taxi',midnight);R.work(s,'taxi',midnight);R.work(s,'care',midnight)
  assert.equal(R.cover(s),'');assert.deepEqual(s.runs,{taxi:2,care:1})
  assert.deepEqual(R.work(s,'desk',midnight),[],'a ticket gives no contract')
  assert.deepEqual(R.work(s,'taxi',midnight).map(m=>m.k),['contract'])
  assert.deepEqual([s.job,R.cover(s)],['taxi','job'])
  assert.deepEqual(play(s,midnight,4*dayMs+step),['warn1','warn2','idle'],'the day of the contract is a worked one')
  assert.equal(s.fired,midnight,'the wait at Industry62 is not started again')
  assert.ok(R.contracts.every(id=>jobs.some(j=>j.id===id)))
})
test('the registration: only without a job, a visit every two days of play, a reminder, and it lapses',()=>{
  const s=begin();assert.equal(R.register(s),false)
  Object.assign(s,{job:''});assert.equal(R.register(s),true);assert.equal(R.register(s),false)
  assert.deepEqual([R.cover(s),R.due(s),R.visit(s)],['reg',2,'early'])
  let t=midnight
  assert.deepEqual(play(s,t,dayMs-step),[]);assert.equal(R.visit(s),'early')
  assert.deepEqual(play(s,t+=dayMs-step,3*step),['remind']);assert.equal(R.due(s),1)
  assert.deepEqual(play(s,t+200*dayMs,step),[],'the clock stands still while one is away');assert.equal(R.due(s),1)
  t+=200*dayMs+step
  assert.equal(R.visit(s),'ok');assert.equal(R.due(s),2);assert.equal(R.visit(s),'early','one benefit a visit')
  const said=play(s,t,2*dayMs+3*step);assert.deepEqual(said,['remind','lapsed']);assert.deepEqual([R.cover(s),R.visit(s)],['','none'])
  R.register(s);for(let i=0;i<3;i++)R.work(s,'care',t);assert.deepEqual([s.job,s.reg],['care',null],'a contract ends it')
})
test('the benefit is no farm: €20 in at least a day of play, within its own cap',()=>{
  assert.ok(R.RULES.early>=dayMs);assert.ok(R.RULES.benefit<=20)
  const cap=capOf('benefit');assert.ok(R.RULES.benefit<=cap.each&&cap.hour<=40)
})
test('a record is cleaned on the way back, and the first one follows the old progress',()=>{
  for(const bad of [null,'x',{job:'king',idle:99,mail:[{k:'<b>',at:1}],runs:{taxi:99,desk:2},reg:{left:1e12}}]){
    const s=R.revive(bad);assert.equal(s.job,R.home);assert.ok(s.idle<R.RULES.idle);assert.deepEqual([s.mail,s.reg],[[],null])
  }
  const s=begin({job:''});R.register(s);R.work(s,'taxi',1);assert.deepEqual(R.revive(JSON.parse(JSON.stringify(s))),s)
  assert.equal(R.first({fired:5,times:2},midnight).job,'');assert.equal(R.first({fired:0,times:2},midnight).job,R.home)
})
test('the phone line, the messages and the toast on waking',()=>{
  const s=begin(),line=()=>R.line(R.view(s,midnight))
  assert.equal(line(),'Ravikindlustus: on (tööl)')
  s.job='taxi';assert.equal(line(),'Ravikindlustus: on (tööl: taksojuht)')
  s.job='';assert.equal(line(),'Ravikindlustus: puudub')
  R.register(s);assert.equal(line(),'Ravikindlustus: on (töötu, järgmine visiit ülehomme)')
  s.reg.left=R.RULES.early;assert.equal(line(),'Ravikindlustus: on (töötu, järgmine visiit homme)')
  for(const k of ['warn1','warn2','idle','car','contract','remind','lapsed','hired'])for(const job of [R.home,'taxi'])
    assert.ok(R.message({k,job}).length>20&&!/[—–]/.test(R.message({k,job})),k)
  assert.deepEqual([feeOf('job'),feeOf('reg'),feeOf(''),feeOf(undefined)],[0,0,knockoutFee,knockoutFee])
  assert.equal(wakeNote(900,'reg'),'kiirabi tasuta, sest oled töötuna arvel')
})
test('the offices are places with an adviser and always open',()=>{
  for(const o of R.offices){
    assert.equal(placeRole(o),'adviser');assert.ok(isOpen(o,180,7));assert.equal(R.atOffice({room:'city',x:o.x+20,z:o.z}),true)
    assert.equal(R.atOffice({room:'city',x:o.x+80,z:o.z}),false);assert.equal(R.atOffice({room:'place-'+o.id,x:0,z:0}),true)
  }
  assert.equal(roles.adviser.title,'Nõustaja')
})

// ---- The server.
const file=()=>{const tmp=mkdtempSync(join(tmpdir(),'touks-tookassa-'));return {path:join(tmp,'g.sqlite'),done:()=>rmSync(tmp,{recursive:true,force:true})}}
test('the record survives a restart, the migration runs twice, and what is old is forgotten',()=>{
  const f=file()
  try{
    let b=tookassaStore(f.path);b.car('me',midnight);b.leave('me',midnight);b.close();b.close()
    b=tookassaStore(f.path);assert.equal(b.cover('me',midnight),'')
    assert.equal(b.cover('new',midnight+300*864e5),'job')
    assert.equal(b.live,2);b.leave('me',midnight);assert.equal(b.live,1)
    assert.equal(b.prune(midnight+366*864e5),1);assert.equal(b.cover('me',midnight+366*864e5),'job')
    b.close()
    const db=new DatabaseSync(f.path);assert.equal(db.prepare("SELECT step FROM schema_steps WHERE store='tookassa'").get().step,1);db.close()
  }finally{f.done()}
})
const ME='m'.repeat(12),LATE='l'.repeat(12)
// The world of the handlers with one connection of identity ME.
function world(o={}){
  const f=file(),sent=[],p={id:1,room:'city',x:0,y:0,z:0,active:midnight},s={},c={credits:100,made:{may:()=>true}}
  Object.defineProperty(p,'uid',{value:ME})
  const city={values:{}},money=moneyStore(f.path,{}),progress=o.progress===false?null:progressStore(f.path)
  const w={peers:new Map([[s,p]]),send:(t,m)=>sent.push(m),room:()=>city,awayAfter:180000,money,progress,tookassa:tookassaStore(f.path),...o.w}
  let now=midnight
  const k=()=>({s,p,now,c,w})
  return {w,p,s,c,sent,city,money,progress,get now(){return now},set now(v){now=v},
    say:o=>{now+=1000;sent.length=0;tookassaField.tookassa({tookassa:o},k());return sent.at(-1)?.tookassa},
    pay:o=>{now+=1000;sent.length=0;purse.money({money:o},k());return sent.findLast(m=>m.money)?.money},
    hello(){tookassaHello(w,s,p,now);return sent.at(-1).tookassa},
    done(){money.close();progress?.close();w.tookassa.close();f.done()}}
}
test('a knockout costs by the server\'s own record: free with a job or registered, €15 without',()=>{
  const g=world()
  try{
    g.hello();g.pay({hello:{tab:'tab-aaaaaaaa'}});let seq=0
    const die=(extra={})=>g.pay({seq:++seq,respawn:true,...extra}).cash
    assert.equal(die(),start)
    g.w.tookassa.car(ME,g.now)
    assert.equal(die({cover:'job',insured:true}),start-knockoutFee,'nothing a page says makes it free')
    assert.equal(die(),start-knockoutFee,'below €250 nothing is taken (B1697)')
    g.pay({seq:++seq,d:100,why:'game'});const rich=start-knockoutFee+100
    assert.equal(die(),rich-knockoutFee)
    Object.assign(g.p,{x:R.offices[0].x,z:R.offices[0].z});assert.equal(g.say({register:true}).did,'registered')
    assert.equal(die(),rich-knockoutFee)
  }finally{g.done()}
})
test('a page cannot make itself insured, employed or paid from afar',()=>{
  const g=world()
  try{
    g.hello();g.w.tookassa.car(ME,g.now)
    for(const o of [{register:true},{visit:true},{apply:true},{job:'industry62'},{view:{cover:'job'}},{test:{job:'industry62'}},{work:'taxi'},null,'x',[]])g.say(o)
    assert.equal(g.w.tookassa.cover(ME,g.now),'')
    const o=R.offices[1];Object.assign(g.p,{x:o.x,z:o.z})
    assert.match(g.say({visit:true}).error,/ei ole arvel/)
    assert.equal(g.say({register:true}).view.cover,'reg');assert.ok(g.say({register:true}).error)
    assert.ok(g.say({visit:true}).error,'too early, no benefit');assert.equal(g.money.log(ME).length,0)
  }finally{g.done()}
})
test('a visit pays once and rehiring needs a desk and the wait',()=>{
  const g=world({w:{testState:true}})
  try{
    g.hello();g.pay({hello:{tab:'tab-aaaaaaaa'}})
    Object.assign(g.p,{x:R.offices[0].x,z:R.offices[0].z})
    g.say({test:{job:'',fired:g.now,reg:{left:1000,told:true}}})
    const r=g.say({visit:true});assert.deepEqual([r.did,r.paid,r.view.due],['visited',R.RULES.benefit,2])
    assert.ok(g.say({visit:true}).error);assert.equal(g.money.state(ME,g.now).cash,start+R.RULES.benefit)
    const d=spot(desks[0]);let y=0;while(!upstairs(y)&&y<30)y+=.5
    Object.assign(g.p,{x:d.x,z:d.z,y});assert.ok(g.say({apply:true}).error)
    g.now+=wait;assert.equal(g.say({apply:true}).view.job,R.home)
  }finally{g.done()}
})
test('work is what the server judged or paid: earnings by their reason, at a humane pace',()=>{
  const g=world()
  try{
    g.hello();g.pay({hello:{tab:'tab-aaaaaaaa'}});g.w.tookassa.car(ME,g.now);let seq=0
    const run=why=>{g.now+=pace;g.pay({seq:++seq,d:10,why})}
    run('taxi');g.pay({seq:++seq,d:10,why:'taxi'});g.pay({seq:++seq,d:-5,why:'taxi'});g.pay({seq:++seq,d:9999,why:'taxi'})
    assert.deepEqual(g.w.tookassa.view(ME,g.now).runs,{taxi:1})
    g.p.z=5000;run('work');assert.deepEqual(g.w.tookassa.view(ME,g.now).runs,{taxi:1},'by no post')
    Object.assign(g.p,posts.leaflets);for(let i=0;i<3;i++)run('work')
    assert.equal(g.w.tookassa.view(ME,g.now).job,'leaflets')
    worked(g.w,{uid:undefined},'desk',g.now)
  }finally{g.done()}
})
test('whoever sits in the boss\'s car is seen by the server; time runs only for those who are there',()=>{
  const g=world()
  try{
    g.hello();const left=()=>g.w.tookassa.view(ME,g.now)
    for(let i=0;i<2*dayMs/step+1;i++){g.now+=step;tookassaTick(g.w,g.now)} // the player's last sign was long ago
    assert.equal(left().idle,0)
    for(let i=0;i<2*dayMs/step+1;i++){g.now+=step;g.p.active=g.now;tookassaTick(g.w,g.now)}
    assert.ok(left().idle>=1);assert.ok(g.sent.some(m=>m.tookassa?.mail?.[0].k==='warn1'))
    Object.assign(g.p,{ride:'Crossover',...bay});g.city.values['ride:boss:tsilli']={owner:2};tookassaTick(g.w,g.now);assert.equal(left().cover,'job')
    g.city.values['ride:boss:tsilli']={owner:1};tookassaTick(g.w,g.now);assert.equal(left().cover,'')
    g.w.peers.clear();tookassaGone(g.w,g.p,g.now);assert.equal(g.w.tookassa.live,0)
  }finally{g.done()}
})
test('players from before: fired in the old progress is uninsured from the first connection, the rest employed',()=>{
  const g=world()
  try{
    g.progress.set(ME,{tookoht:{fired:midnight-864e5,times:2}},midnight);assert.equal(g.hello().view.cover,'')
    // A browser whose progress moves only after the hello.
    g.w.tookassa.open(LATE,midnight,()=>undefined,false);assert.equal(g.w.tookassa.cover(LATE,midnight),'job')
    g.progress.move(LATE,{tookoht:{fired:5,times:1}},midnight,true);tookassaLate(g.w,LATE,midnight);assert.equal(g.w.tookassa.cover(LATE,midnight),'')
    g.w.tookassa.rehire(LATE,midnight);tookassaLate(g.w,LATE,midnight);assert.equal(g.w.tookassa.cover(LATE,midnight),'job','taken once')
    g.w.tookassa.open('other',midnight,()=>({fired:0,times:3}),true);assert.equal(g.w.tookassa.cover('other',midnight),'job')
  }finally{g.done()}
})
