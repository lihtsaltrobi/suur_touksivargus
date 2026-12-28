// B1524: staff and customers in the rooms (staff-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {roles,shopRoles,placeRoles,placeRole,placePlan,plans,shopSpots,clerkOf,customers,chatter,stay,
  isSnelli,snelli,snelliId,tourists,exchange,round,lobby} from '../public/staff-rules.js'
import {shops} from '../public/shop-rules.js'
import {shopLayout} from '../public/diners-rules.js'

const gz=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url))))
const places=gz('places.json.gz'),stationPlaces=gz('stations.json.gz').places
const kinds=new Set([...places,...stationPlaces].map(q=>q.kind))
const estonian=/[õäöü]/i,cyrillic=/[а-яё]/i

test('every room a player can enter has someone working in it',()=>{
  for(const s of shops.filter(s=>s.room)){
    assert.ok(roles[shopRoles[s.id]],s.id+' has a role')
    const c=clerkOf(s.id)
    assert.ok(Math.abs(c.x)<2&&c.z<-4&&c.z>-5,s.id+' stands behind the counter')
  }
  assert.ok(kinds.size>=15,'kinds in the data: '+[...kinds])
  for(const kind of kinds){
    assert.ok(roles[placeRoles[kind]],kind+' has a role')
    assert.ok(roles[placeRole({kind,type:'',name:''})],kind)
    assert.ok(plans[placePlan({kind})],kind+' has a plan')
  }
  // Eateries by what they are.
  assert.equal(placeRole({kind:'toitlustus',type:'kohvik',name:'X'}),'barista')
  assert.equal(placeRole({kind:'toitlustus',type:'baar ja pubi',name:'X'}),'bartender')
  assert.equal(placeRole({kind:'toitlustus',type:'restoran',name:'X'}),'server')
  assert.equal(placeRole({kind:'majutus',name:'X'}),'receptionist')
  // The plain shop room keeps the clerk it had (shop-art.js before B1524).
  const n=[...'kribu'].reduce((a,ch)=>a+ch.charCodeAt(0),0)
  assert.deepEqual(clerkOf('kribu'),{look:n%4,profile:{model:n%2,hair:n%5,skin:n%4},x:-.6,z:-4.45,a:Math.PI})
  assert.deepEqual(clerkOf('rita').profile,{model:1,hair:3,skin:1})
})

test('what the staff says is Estonian, short enough for a bubble and never empty',()=>{
  for(const [id,r] of Object.entries(roles)){
    assert.ok(r.title&&r.hello&&['scan','wipe','type','polish','stamp','look'].includes(r.idle),id)
    assert.ok(r.lines.length>=4&&r.topics.length>=3,id)
    for(const l of r.lines)assert.ok(l.trim().length>1&&l.length<=48,id+': '+l)
    for(const {q,a} of r.topics)assert.ok(q.trim().length>3&&a.trim().length>3,id)
    const all=[r.title,r.hello,...r.lines,...r.topics.flatMap(o=>[o.q,o.a])].join(' ')
    assert.ok(estonian.test(all)&&!cyrillic.test(all),id)
  }
})

test('customers: none to three, the same for everyone in the same window',()=>{
  const spots=plans.counter.spots
  const seen=new Set()
  for(let i=0;i<300;i++){
    const t=1e6+i*stay,list=customers('place-'+i,t,12.5*60,spots)
    assert.deepEqual(customers('place-'+i,t,12.5*60,spots),list)
    assert.ok(list.length<=3)
    assert.equal(new Set(list.map(c=>c.spot)).size,list.length)
    for(const c of list)assert.ok(spots[c.spot]&&Number.isInteger(c.seed))
    seen.add(list.length)
  }
  assert.deepEqual([...seen].sort(),[0,1,2,3])
  // Within a window the same people stay; over the day they come and go.
  const id='shop-kribu',windows=new Set()
  for(let w=0;w<40;w++){
    const t=5e6+w*stay,a=JSON.stringify(customers(id,t,720,shopSpots.kribu))
    let same=0
    for(let s=0;s<stay;s+=20)same+=JSON.stringify(customers(id,t+s,720,shopSpots.kribu))===a
    assert.ok(same>=stay/20/2,'kept '+same)
    windows.add(a)
  }
  assert.ok(windows.size>5,'changes '+windows.size)
  let night=0
  for(let i=0;i<200;i++)night+=customers('place-'+i,1e6+i*stay,3*60,spots).length
  assert.ok(night<20,'at night '+night)
  assert.deepEqual(customers(id,5e6,720,[]),[])
})

test('the spots stand inside the rooms, apart from each other and from the staff',()=>{
  const check=(name,list,staff,box)=>{
    for(const [i,s] of list.entries()){
      assert.ok(Math.abs(s.x)<box&&Math.abs(s.z)<box,name+' '+i)
      assert.ok(Math.hypot(s.x-staff.x,s.z-staff.z)>1.2,name+' near the staff '+i)
      if(s.sit!=null)assert.ok(s.sit>-.45&&s.sit<.2,name)
      for(const o of list.slice(i+1))assert.ok(Math.hypot(s.x-o.x,s.z-o.z)>.6,name+' overlap '+i)
    }
  }
  for(const [k,p] of Object.entries(plans)){check(k,p.spots,p.staff,6.8);assert.ok(p.talk.x0<p.talk.x1&&p.talk.z0<p.talk.z1)}
  for(const [id,list] of Object.entries(shopSpots)){
    assert.ok(shops.find(s=>s.id===id)?.room,id)
    assert.ok(!shopLayout[id],id+' already has its guests at the tables')
    check(id,list,clerkOf(id),5)
  }
  check('lobby',lobby,plans.counter.staff,6.8)
})

test('the staff speaks now and then, the same line for everyone',()=>{
  const lines=roles.cashier.lines
  let quiet=0,spoke=0
  for(let t=0;t<2000;t+=.5){const k=chatter(7,t,lines);assert.equal(chatter(7,t,lines),k);assert.ok(k>=-1&&k<lines.length);k<0?quiet++:spoke++}
  assert.ok(spoke>200&&quiet>spoke,spoke+' '+quiet)
})

test('B1524: Šnelli has a tired receptionist and Finnish tourists with silly questions',()=>{
  const real=places.find(q=>q.id===snelliId)
  assert.equal(real?.name,'Go Hotel Shnelli')
  assert.ok(isSnelli(real)&&isSnelli({id:snelliId,kind:'majutus',name:'Mine Hotell Snelli'}))
  assert.ok(!isSnelli({id:1,kind:'majutus',name:'Hotell Kruu'})&&!isSnelli({id:snelliId,kind:'toitlustus'}))
  assert.ok(snelli.name&&snelli.title&&snelli.bye&&snelli.hello.length>=2)
  assert.ok(snelli.topics.length>=4)
  for(const {q,a} of snelli.topics){assert.ok(q.endsWith('?')&&a.length>10);assert.ok(!cyrillic.test(q+a))}
  assert.equal(new Set(snelli.topics.map(o=>o.q)).size,snelli.topics.length)
  for(const l of [...snelli.hello,...snelli.lines])assert.ok(l.trim().length>3)
  assert.ok(snelli.tourists.length>=8)
  for(const [fi,et] of snelli.tourists){
    assert.ok(fi.includes('?')&&fi.length<=48,fi)
    assert.ok(et.length>3&&et.length<=56,et)
  }
  // Finnish words in the questions: sauna, poro, missä, onko, paljonko…
  assert.ok(snelli.tourists.filter(([fi])=>/missä|onko|paljonko|saako|voiko|miksi/i.test(fi)).length>=6)
  // Good-natured: the answers are tired, never rude.
  for(const [,et] of snelli.tourists)assert.ok(!/loll|idioot|tola|soomik/i.test(et),et)
  // One to three Finns; one asks, then she answers, over each round of 14 s.
  let asked=0,answered=0
  for(let t=0;t<14*300;t+=.25){
    const n=tourists(t);assert.ok(n>=1&&n<=3)
    const e=exchange(t,n);assert.deepEqual(exchange(t,n),e)
    assert.ok(['','ask','answer'].includes(e.phase))
    if(e.phase){assert.ok(e.who>=0&&e.who<n&&snelli.tourists[e.line]);e.phase==='ask'?asked++:answered++}
  }
  assert.ok(asked>500&&answered>500,asked+' '+answered)
  assert.equal(round,14)
  assert.deepEqual(exchange(30,0).phase,'')
})

test('two clerks in one room: the reception of Maakler Mõnus answers for itself and points to the broker (B2134)',async()=>{
  const {built}=await import('./helpers/rooms.mjs'),room=await import('../public/plugins/maakler/index.js'),{seats}=await import('../public/plugins/maakler/office-rules.js')
  const w=await built(async w=>{await room.enter(w)});assert.equal(w.error,undefined)
  const [desk,broker]=w.hired;assert.equal(w.hired.length,2);assert.equal(broker.role,'agent')
  assert.deepEqual(desk.toward,{x:seats.agent.x,z:seats.agent.z});assert.equal(desk.offers.length,1);assert.ok(roles.frontdesk.topics.some(q=>q.toward))
  // Who speaks is always the clerk asked, never „the room's“ last one.
  const s=readFileSync(new URL('../public/staff.js',import.meta.url),'utf8')
  for(const m of s.matchAll(/(?<!function )\btalk\((\w+[?.\w]*)/g))assert.ok(['staff','c?.staff'].includes(m[1]),m[0])
})
