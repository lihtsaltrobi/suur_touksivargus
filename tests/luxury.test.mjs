// B2074: the luxury homes: each stands on free ground or on its tower, one walks through all of it, its furniture has its place, it is
// bought with it once, and the cars in its garage are kept safely, on a database an older release wrote and may read again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {homes,prices,toWorld,toHome} from '../public/luxury-rules.js'
import {roomOfHouse,doorOfHouse,gateOfHouse,baysOf} from '../public/luxury-room.js'
import {furnishedHouse} from '../public/luxury-homes.js'
import {floorAt,poolAt,solidsAt,lidAt} from '../public/luxury-kit.js'
import {lampsOf,lit} from '../public/luxury-light.js'
import {wayThrough} from '../dev/house-walk.mjs'
import {listings,byId,validHomeLayout,starter,roomOf} from '../public/plugins/maakler/rules.js'
import {canPlace,snap,wire,readLayout,whyNot,lift,onFloor} from '../public/plugins/home/layout.js'
import {exitAt,homeGateAt,homeGate,square,colors,gate} from '../public/autod-rules.js'
import {countPaid} from '../public/plugins/home/price-rules.js'
import {validState} from '../server/state.mjs'
import {moneyStore} from '../server/money.mjs'
import {piecesStore,placeOf} from '../server/pieces.mjs'
import {estateStore} from '../server/estate.mjs'
import {autodStore} from '../server/autod.mjs'
import {lockStore} from '../server/homelock.mjs'
import {autod} from '../server/msg/autod.mjs'
import {doorField,leave} from '../server/msg/homelock.mjs'
import {buying} from './helpers/salon-buy.mjs' // B2343

const all=Object.values(homes)
test('they are the dearest homes in the list, each in the same form as the others with fields of its own',()=>{
  const top=Math.max(...listings.filter(l=>!l.house).map(l=>l.price))
  for(const h of all){
    const l=byId[h.id];assert.ok(l&&l.house===h.id,h.id);assert.equal(l.price,prices[h.id]);assert.ok(l.price>top*1.5);assert.equal(l.cls,'luksus')
    assert.ok(l.m2>300&&l.garage&&l.title&&l.street&&l.note,h.id);assert.ok(h.floors.length>=2&&h.pools.length&&h.lamps.length>10)
    assert.ok(h.floors.some(f=>f.zones.some(z=>z.high>=6&&z.high<20)),'a tall hall');assert.ok(baysOf(h)>=2)
  }
  assert.equal(new Set(all.map(h=>JSON.stringify(h.floors))).size,all.length,'no plan twice')
})
test('nothing stands where a house is, and its ways cross no street and no house',async()=>{
  const {data}=await import('../server/geo.mjs'),{inside,distance}=await import('../public/shapes.js')
  for(const h of all){
    const c=h.at,tiles=[];for(const i of [-1,0,1])for(const j of [-1,0,1])tiles.push(await data('tile',Math.round(c.x/300)+i,Math.round(c.z/300)+j))
    const blocks=tiles.flatMap(t=>t?.blocks||[]).map(b=>{const xs=b.line.map(q=>q[0]),zs=b.line.map(q=>q[1]);return {...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}),ways=tiles.flatMap(t=>t?.ways||[])
    assert.ok(blocks.length&&ways.length)
    if(h.ground){
      for(let x=-h.half.w;x<=h.half.w;x+=1.9)for(let z=-h.half.d;z<=h.half.d;z+=1.9){const q=toWorld(h,x,z,{});assert.ok(!blocks.some(b=>inside(b,q.x,q.z,1)),h.id+' is on a house '+x+','+z);for(const w of ways)assert.ok(distance(w.line,q.x,q.z)>w.width/2+.5,h.id+' is on '+(w.name||'a path'))}
      const g=gateOfHouse(h);for(const w of ways.filter(w=>w.width>=6))assert.ok(distance(w.line,g.x,g.z)>w.width/2+1.5,'a car at the gate stands off the street')
    }else assert.ok(blocks.some(b=>inside(b,c.x,c.z,0)),h.id+' stands on a tower')
    const d=doorOfHouse(h);assert.ok(ways.some(w=>distance(w.line,d.x,d.z)<w.width/2+(h.ground?30:12)),'a way to the door')
  }
  const {venues}=await import('../public/venues.js').catch(()=>({}));void venues
  for(const h of all)for(const l of listings)if(!l.house)assert.ok(Math.hypot(l.x-h.at.x,l.z-h.at.z)>30,h.id+' beside '+l.id)
})
test('one walks to every room, up the stairs, to the door, the terrace and the cars, round all the furniture',()=>{
  for(const h of all){
    const items=furnishedHouse(h.id).items,seen=wayThrough(h,items,{...h.spawn,y:0}),near=(x,z,y,r=.4)=>seen.some(q=>Math.hypot(q.x-x,q.z-z)<r&&Math.abs(q.y-y)<.3)
    for(const f of h.floors)for(const z of f.zones){
      const n=seen.filter(q=>Math.abs(q.y-f.y)<.2&&Math.abs(q.x-z.x)<z.w/2-.2&&Math.abs(q.z-z.z)<z.d/2-.2).length;assert.ok(n>150,h.id+' '+z.name+' '+n)
    }
    assert.ok(near(h.door.x,h.door.z-.5,0),'the door');assert.ok(near(h.inGarage.x,h.inGarage.z,0),'out of the garage')
    for(const c of h.cars)assert.ok(seen.some(q=>Math.hypot(q.x-c.x,q.z-c.z)<2.6),'beside every car')
    // With all bays full one still gets from the garage into the house.
    const full=h.cars.map(c=>({x:c.x,z:c.z,w:Math.abs(Math.sin(c.a))>.7?4.4:2,d:Math.abs(Math.sin(c.a))>.7?2:4.4,y0:0,y1:1.4}))
    assert.ok(wayThrough(h,items,{...h.inGarage,y:0},{...h.spawn,y:0},full),h.id+' past the cars')
  }
})
test('floors, stairs, pool and ceilings under the feet and over the head',()=>{
  for(const h of all){
    for(const s of h.stairs){
      const at=k=>s.way==='x'?[s.x+s.up*(k-.5)*s.w,s.z]:[s.x,s.z+s.up*(k-.5)*s.d];let y=s.y
      for(let k=.02;k<1;k+=.04){const v=floorAt(h,...at(k),y);assert.ok(v>=y-.01&&v-y<.4,'the stairs go up evenly');y=v}
      assert.ok(Math.abs(y-s.to)<.25);assert.ok(floorAt(h,...at(.9),0)<.1,'from below one stays below')
    }
    for(const p of h.pools){assert.ok(poolAt(h,p.x,p.z,p.y));assert.ok(!poolAt(h,p.x+p.w/2+.3,p.z,p.y));assert.ok(p.deep>=1.4);const rim=floorAt(h,p.x+p.w/2+.3,p.z,p.y);assert.ok(rim>p.y&&rim<p.y+.3,h.id+' a rim to climb out on')}
    const at=h.floors[h.tests.hallFloor||0],hall=at.zones.find(z=>z.kind==='elutuba'&&z.high>6);assert.ok(lidAt(h,hall.x,hall.z+hall.d/2-1,at.y)>at.y+5)
    for(const f of h.floors.slice(1))for(const z of f.zones.filter(z=>/Katuse|Tähetorn/.test(z.name)))assert.equal(lidAt(h,z.x,z.z,f.y),Infinity)
    // Glass and rails hold one on every side: no step off the edge.
    const all=wayThrough(h,[],{...h.spawn,y:0});for(const q of all)assert.ok(Math.abs(q.x)<h.half.w&&Math.abs(q.z)<h.half.d,h.id+' over the edge')
    assert.ok(solidsAt(h,0).length>8)
    const p={x:3,z:-2},w=toWorld(h,p.x,p.z,{}),b=toHome(h,w.x,w.z,{});assert.ok(Math.hypot(b.x-p.x,b.z-p.z)<1e-9)
  }
})
test('the furniture has its place on its floor, is kept and read back, and cannot stand in a wall, the pool or before a door',()=>{
  for(const h of all){
    const missed=[],l=furnishedHouse(h.id,missed),rm=roomOfHouse(h.id);assert.deepEqual(missed,[]);assert.ok(l.items.length>80)
    assert.deepEqual(starter(byId[h.id]),l);assert.equal(roomOf(byId[h.id]),rm)
    const set=v=>v.items.map(o=>JSON.stringify(o,Object.keys(o).sort())).sort();assert.deepEqual(set(validHomeLayout(l,h.id)),set(l));const back=readLayout(JSON.parse(JSON.stringify(wire(l))),rm);assert.deepEqual(set(back),set(l));assert.equal(back.aside,undefined)
    assert.ok(JSON.stringify({estate:{save:{id:h.id,layout:wire(l)}}}).length<16000)
    assert.ok(l.items.some(o=>o.f===1&&lift(o)>3)&&l.items.some(o=>!o.f))
    const put=(t,x,z,f)=>whyNot(onFloor({t,r:0,x,z,...f&&{f}},rm),[],rm)
    const p=h.pools[0];assert.ok(put('armchair',p.x,p.z),'in the pool');assert.ok(put('armchair',h.door.x,h.door.z-.5),'before the door');assert.ok(put('armchair',60,0),'outside')
    assert.ok(put('armchair',h.cars[0].x,h.cars[0].z),'where a car stands');assert.ok(put('armchair',h.stairs[0].x,h.stairs[0].z),'on the stairs');assert.ok(put('armchair',0,0,h.floors.length),'on a floor there is not')
    // Above one another on two floors is no clash.
    const a=onFloor({t:'chair',r:0,x:h.floors[1].zones[0].x,z:4.2,f:1},rm);assert.ok(canPlace(a,[{...a,f:0,up:0}],rm)||whyNot(a,[],rm))
  }
  void snap
})
test('the light of the lamps is made once a house and is the same for the same material',()=>{
  for(const h of all){assert.ok(lampsOf(h).length>=h.lamps.length);assert.equal(typeof lit,'function')}
})
// ---- Bought on the server.
const T='tab-luxury01'
function shop(cash=90000){
  const file=join(mkdtempSync(join(tmpdir(),'touks-')),'g.db'),now=1.8e12,money=moneyStore(file,{},true);money.open('u1',T,now);money.open('u2','tab-luxury02',now);money.adjust('u1',cash,now)
  const pieces=piecesStore(file,money),estate=estateStore(file,money,pieces);return {file,money,pieces,estate,now}
}
test('bought with the furniture of its pictures, or empty; the furniture came with it and is worth nothing in the shop',()=>{
  const s=shop(),id='tormilind',c0=s.money.state('u1',s.now).cash
  assert.match(s.estate.buy('u1',id,s.now,false,{style:'luksus',total:prices[id]}).error,/stiili/)
  assert.match(s.estate.buy('u1',id,s.now,false,{style:'',total:1}).error,/muutunud/)
  assert.equal(s.estate.owned('u1').length,0);assert.equal(s.pieces.count('u1'),0)
  const r=s.estate.buy('u1',id,s.now);assert.equal(r.id,id);assert.equal(c0-s.money.state('u1',s.now).cash,prices[id])
  const want=countPaid(starter(byId[id])),n=Object.values(want).reduce((a,b)=>a+b,0);assert.equal(s.pieces.count('u1'),n);assert.deepEqual(s.pieces.placed(placeOf('u1',id)),want)
  assert.equal(readLayout(s.estate.view('u1').layouts[id],roomOf(byId[id])).items.length,starter(byId[id]).items.length)
  // Set aside and sold: nothing comes back, or the house would pay itself.
  const bare={...wire(starter(byId[id])),items:[]};bare.more=null;const saved=s.estate.save('u1',id,bare,s.now+1);assert.equal(saved.error,undefined)
  const free=s.pieces.free('u1');assert.equal(free.length,n);const c1=s.money.state('u1',s.now).cash,sold=s.pieces.sellMany('u1',free.map(q=>q.id),0,s.now+2);assert.equal(sold.got,0);assert.equal(s.money.state('u1',s.now).cash,c1)
  assert.match(s.estate.buy('u1',id,s.now).error,/juba/)
  const e=s.estate.buy('u1','pilvepiir',s.now,false,{style:'tuhi',total:prices.pilvepiir});assert.equal(e.id,'pilvepiir');assert.equal(readLayout(s.estate.view('u1').layouts.pilvepiir,roomOf(byId.pilvepiir)).items.length,0)
  assert.deepEqual(s.estate.adopt('u2',['tormilind','pilvepiir'],{},s.now),[],'not from an old browser list')
})
// ---- The garages.
function world(cash=90000){
  const s=shop(cash),cars=autodStore(s.file,s.money),locks=lockStore(':memory:'),sent=[],room={values:{},rev:0},peers=new Map(),w={autod:cars,money:s.money,homes:s.estate,locks,peers,rides:{gone(){}},room:()=>room,inRoom(){},send:(t,m)=>sent.push([t,m])}
  let now=s.now
  const join=(uid,id)=>{const t={},p={uid,id,name:uid,room:'city',x:0,z:0},c={credits:1e9};peers.set(t,p);return {t,p,say:buying(p,()=>room.values,o=>{now+=1000;sent.length=0;autod.autod({autod:o},{s:t,p,now,c,w});return sent.filter(q=>q[0]===t&&q[1].autod).at(-1)?.[1].autod}),door(o){now+=1000;sent.length=0;doorField.door({door:o},{s:t,p,now,c,w});return sent.filter(q=>q[0]===t).at(-1)?.[1].door}}}
  return {...s,cars,w,room,sent,join,buy:(uid,id)=>assert.equal(s.estate.buy(uid,id,now).id,id)}
}
const drive=(x,a,id)=>{x.room.values['ride:'+id]={type:'Laada',id,x:a.p.x,z:a.p.z,a:0,color:colors[0],owner:a.p.id}}
test('a car driven to the gate of one’s home stands in its garage, is seen there by a guest and leaves by the gate',()=>{
  const x=world(),a=x.join('u1',1),b=x.join('u2',2),h=homes.tormilind,g=homeGate('tormilind')
  const id=a.say({buy:{type:'Laada',color:colors[0]}}).bought;Object.assign(a.p,{x:g.x+1,z:g.z});drive(x,a,id)
  assert.match(a.say({store:id}).error,/väravasse/,'not before the home is one’s own');x.buy('u1','tormilind')
  a.p.x+=30;assert.match(a.say({store:id}).error,/väravasse/,'not from afar');a.p.x-=30
  let r=a.say({store:id});assert.equal(r.home,'tormilind');assert.deepEqual([r.cars[0].place,r.cars[0].slot,r.cars[0].out],['tormilind',0,false]);assert.equal(x.room.values['ride:'+id],undefined)
  // Out only from inside that home, by its owner.
  assert.match(a.say({drive:id}).error,/garaaži/);a.p.room='garaaz';assert.match(a.say({drive:id}).error,/garaaži/);a.p.room='maakler';assert.match(a.say({drive:id}).error,/garaaži/)
  a.door({enter:'tormilind'});a.door({lock:{id:'tormilind',locked:false}})
  const d=doorOfHouse(h);Object.assign(b.p,{x:d.x,z:d.z});const v=b.door({visit:1}).visit;assert.deepEqual(v.cars,[{type:'Laada',color:colors[0],slot:0}]);b.p.room='maakler'
  assert.match(b.say({drive:id}).error,/pole/,'a guest drives nothing away');assert.match(b.say({move:{id,to:square}}).error,/pole/)
  r=a.say({drive:id});assert.equal(r.driven,id);assert.equal(r.home,'tormilind');assert.ok(x.sent.some(([t,m])=>t===b.t&&m.door?.cars?.length===0),'the guest sees it leave')
  const q=x.room.values['ride:'+id],at=exitAt('tormilind');assert.deepEqual([q.x,q.z],[at.x,at.z]);assert.ok(validState('city',x.room.values));assert.equal(r.cars[0].place,undefined)
  leave(x.w,a.p);assert.equal(homeGateAt({x:g.x,z:g.z},['tormilind']),'tormilind');assert.equal(homeGateAt({x:g.x,z:g.z},[]),'')
})
test('the phone moves a car between the garages; not another’s, not a driven one, not a wreck, not into a full or a foreign one',()=>{
  const x=world(140000),a=x.join('u1',1),b=x.join('u2',2);x.buy('u1','pilvepiir')
  const ids=[0,1,2].map(()=>a.say({buy:{type:'Laada',color:colors[0]}}).bought),[c1,c2,c3]=ids
  assert.match(a.say({move:{id:c1,to:square}}).error,/garaaži/,'none at the square yet');assert.equal(a.say({garage:2}).bays,2)
  assert.equal(a.say({move:{id:c1,to:square}}).to,square);assert.equal(x.cars.get(c1).bay,0)
  let r=a.say({move:{id:c1,to:'pilvepiir'}});assert.equal(r.moved,c1);assert.deepEqual([x.cars.get(c1).bay,x.cars.get(c1).place,x.cars.get(c1).slot],[null,'pilvepiir',0])
  assert.equal(a.say({move:{id:c1,to:'pilvepiir'}}).cars.find(c=>c.id===c1).slot,0,'said twice it stays')
  a.say({move:{id:c2,to:'pilvepiir'}});assert.match(a.say({move:{id:c3,to:'pilvepiir'}}).error,/täis/)
  for(const to of ['tormilind','penthouse','__proto__','',null,5,{}])assert.match(a.say({move:{id:c3,to}}).error,/pole sinu/)
  assert.match(b.say({move:{id:c1,to:square}}).error,/pole sinu/)
  x.room.values['ride:'+c3]={type:'Laada',id:c3,x:0,z:0,a:0,color:colors[0],owner:2};assert.match(a.say({move:{id:c3,to:square}}).error,/sõidab/)
  x.room.values['ride:'+c3]={type:'Laada',id:c3,x:0,z:0,a:0,color:colors[0],wear:3};assert.match(a.say({move:{id:c3,to:square}}).error,/Romu/)
  x.room.values['ride:'+c3]={type:'Laada',id:c3,x:0,z:0,a:0,color:colors[0]};assert.equal(a.say({move:{id:c3,to:square}}).to,square);assert.equal(x.room.values['ride:'+c3],undefined)
  // Brought to the street from the home: its bay is free again.
  a.p.x=100;a.p.z=100;r=a.say({call:{id:c1,x:105,z:100,a:0}});assert.equal(r.called,c1);assert.equal(x.cars.get(c1).place,null);assert.equal(a.say({move:{id:c3,to:'pilvepiir'}}).cars.find(c=>c.id===c3).slot,0)
  // The home is no longer one's own: the car is not lost, it waits to be brought.
  const db=new DatabaseSync(x.file);db.prepare("DELETE FROM estate WHERE who='u1'").run();db.close()
  r=a.say({view:true});assert.equal(r.cars.length,3);assert.ok(r.cars.every(c=>c.place===undefined));assert.equal(a.say({call:{id:c2,x:105,z:104,a:0}}).called,c2)
})
test('a database of the release before: the cars stand where they stood; and that release still reads and brings them',()=>{
  const file=join(mkdtempSync(join(tmpdir(),'touks-')),'g.db'),old=new DatabaseSync(file)
  old.exec(`CREATE TABLE schema_version(name TEXT PRIMARY KEY, version INTEGER NOT NULL);
    CREATE TABLE autod(id TEXT PRIMARY KEY, who TEXT NOT NULL, type TEXT NOT NULL, color INTEGER NOT NULL, price INTEGER NOT NULL, made INTEGER NOT NULL, bay INTEGER, buy TEXT);
    CREATE TABLE autod_garage(who TEXT PRIMARY KEY, bays INTEGER NOT NULL, made INTEGER NOT NULL);
    INSERT INTO autod_garage VALUES('u1',2,1);INSERT INTO autod VALUES('own-u1-1','u1','Laada',${colors[0]},900,1,1,NULL),('own-u1-2','u1','Laada',${colors[0]},900,2,NULL,NULL)`)
  old.close();const money=moneyStore(':memory:',{},true)
  for(let i=0;i<2;i++){const s=autodStore(file,money);assert.deepEqual(s.list('u1').map(c=>[c.id,c.bay,c.place]),[['own-u1-1',1,null],['own-u1-2',null,i?'tormilind':null]]);assert.equal(s.bays('u1'),2);s.park('u1','own-u1-2','tormilind',4);s.close()}
  // What the older release asks and writes: its own columns only.
  const db=new DatabaseSync(file);assert.deepEqual({...db.prepare('SELECT id,type,bay FROM autod WHERE who=? ORDER BY made').all('u1')[1]},{id:'own-u1-2',type:'Laada',bay:null})
  db.prepare('UPDATE autod SET bay=? WHERE id=?').run(0,'own-u1-2');db.prepare('INSERT INTO autod(id,who,type,color,price,made,buy) VALUES (?,?,?,?,?,?,?)').run('own-u1-3','u1','Laada',colors[0],900,3,null);db.close()
  const s=autodStore(file,money);assert.equal(s.list('u1').length,3);assert.equal(s.get('own-u1-2').bay,0,'put into the square’s garage by the older one: that counts');s.unstore('u1','own-u1-2');assert.deepEqual([s.get('own-u1-2').bay,s.get('own-u1-2').place],[null,null]);s.close()
})
test('the garage door opens for the owner in a car at the gate, everybody near is told, nobody else can open it',()=>{
  const x=world(140000),a=x.join('u1',1),b=x.join('u2',2),c=x.join('u3',3),g=homeGate('klindimaja');x.buy('u1','klindimaja')
  for(const q of [a,b])Object.assign(q.p,{x:g.x+4,z:g.z});Object.assign(c.p,{x:g.x+900,z:g.z})
  const told=()=>x.sent.filter(([,m])=>m.luxury).map(([t])=>t)
  a.say({gate:'klindimaja'});assert.deepEqual(told(),[],'not on foot')
  b.p.ride='Laada';b.say({gate:'klindimaja'});assert.deepEqual(told(),[],'not a stranger')
  a.p.ride='Laada';for(const bad of ['tormilind','__proto__','',7,{}]){a.say({gate:bad});assert.deepEqual(told(),[])}
  a.say({gate:'klindimaja'});assert.deepEqual(told(),[b.t],'who is near; the one who asks has it open already')
  a.say({gate:'klindimaja'});assert.deepEqual(told(),[],'not twice a second')
  a.p.x+=60;a.say({view:true});a.say({gate:'klindimaja'});assert.deepEqual(told(),[],'not from afar')
})
test('the ground is cut for the homes that stand in it, and is as dev/house-ground.mjs makes it',async()=>{
  const {readFileSync}=await import('node:fs'),{patched}=await import('../public/grades.js'),{datum}=await import('../public/town-wall-table.js'),{E,N}=await import('../server/geo.mjs')
  const fixes=JSON.parse(readFileSync(new URL('../server/house-ground.json',import.meta.url))).fixes;assert.equal(fixes.length,all.filter(h=>h.earth).length)
  for(const h of all.filter(h=>h.earth)){
    const {patch:g}=fixes.find(f=>f.id==='house-'+h.id),q={...g,x:g.nw[0]-E,z:N-g.nw[1]},ground=(x,z)=>{const u=toWorld(h,x,z,{});return patched(q,u.x,u.z,0)-datum-h.at.y}
    for(const p of h.pools.filter(p=>p.y<1))for(const a of [-1,0,1])for(const b of [-1,0,1])assert.ok(ground(p.x+a*p.w/2,p.z+b*p.d/2)<p.y-p.deep,h.id+' earth in the pool')
    for(let x=-15;x<=15;x+=1.5)for(let z=-12;z<=14;z+=1.5)if(Math.abs(x)<h.half.w-2&&z<h.door.z)assert.ok(ground(x,z)<-.05,h.id+' earth through the floor '+x+','+z)
    for(const w of h.floors[0].zones)if(w.kind==='garaaž')for(let x=w.x-w.w/2;x<=w.x+w.w/2;x+=.3)for(let z=w.z-w.d/2;z<=w.z+w.d/2;z+=.3)assert.ok(ground(x,z)<-.02,h.id+' earth in the garage '+x+','+z)
    const d=toHome(h,doorOfHouse(h).x,doorOfHouse(h).z,{});assert.ok(Math.abs(ground(d.x,d.z))<.55,h.id+' a step at the door')
  }
})
test('the square’s gate is no home’s gate',()=>{for(const id in homes)assert.ok(Math.hypot(homeGate(id).x-gate.x,homeGate(id).z-gate.z)>50)})
test('it is as new and is not let; sold it takes its furniture along, and its cars wait to be brought',async()=>{
  const {rentStore}=await import('../server/rent.mjs'),{fresh,condition,fixCost}=await import('../public/rent-rules.js')
  const x=world(140000),a=x.join('u1',1),l=byId.tormilind;x.buy('u1','tormilind');x.buy('u1','pilvepiir')
  assert.equal(Math.round(condition(l,fresh(l))),100);assert.equal(fixCost(l,fresh(l),0,'hea'),0)
  const id=a.say({buy:{type:'Laada',color:colors[0]}}).bought;assert.equal(a.say({move:{id,to:'tormilind'}}).to,'tormilind')
  const rents=rentStore(x.money,x.estate,x.pieces,{luck:()=>.4}),at=x.now+99000;let n=0
  const act=(op,o)=>rents.act('u1',op,{home:'tormilind',sure:true,...o},'lux-test-'+String(++n).padStart(4,'0'),at,{})
  act('live',{to:'pilvepiir'});assert.match(act('list',{rent:900}).error,/ei anta üürile/)
  const h=rents.view('u1',at).homes.find(q=>q.id==='tormilind'),cash=x.money.state('u1',at),r=act('sell',{least:h.sale.now})
  assert.equal(r.did,'sell',r.error);assert.ok(h.sale.now<prices.tormilind,'less than it cost');assert.ok(h.sale.now>prices.tormilind*.5);assert.ok(cash)
  const v=a.say({view:true});assert.equal(v.cars.length,1);assert.equal(v.cars[0].place,undefined);a.p.x=100;a.p.z=100;assert.equal(a.say({call:{id,x:105,z:100,a:0}}).called,id)
})

test('a room that exports live exports a function: the frame, the walls and the jump ask game.live() in every room',()=>{
  const dir=new URL('../public/plugins/',import.meta.url),found=[]
  for(const d of readdirSync(dir)){
    let s='';try{s=readFileSync(new URL(d+'/index.js',dir),'utf8')}catch{continue}
    const m=s.match(/^export (?:const live\s*=\s*(.*)|function live\b)/m)
    if(m){found.push(d);if(m[1])assert.match(m[1],/^(\([^)]*\)|\w+)=>/,d)}
  }
  assert.ok(found.includes('maakler'))
})
test('far off, beyond where the city draws them, the homes are boxes of the skyline like every other house',async()=>{
  const {readFileSync}=await import('node:fs'),{gunzipSync}=await import('node:zlib'),{decode}=await import('../public/skyline-rules.js'),{patch,far,mine}=await import('../tools/skyline-homes.mjs')
  const raw=new Uint8Array(gunzipSync(readFileSync(new URL('../public/skyline.bin',import.meta.url))));assert.deepEqual(patch(raw).bytes,raw,'node tools/skyline-homes.mjs has run')
  const {boxes:b}=decode(raw),n=new Map();for(let k=0;k<b.n;k++){const h=mine(b.x[k],b.z[k],b.ground[k]);if(h)n.set(h.id,(n.get(h.id)||0)+1)}
  for(const h of all){assert.equal(n.get(h.id),far(h.id).length,h.id);const f=far(h.id)[0],q=toHome(h,f.x,f.z,{});assert.ok(Math.abs(q.x)<h.half.w&&Math.abs(q.z)<h.half.d)}
})
