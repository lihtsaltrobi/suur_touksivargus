// B2069: helicopters and boats of one's own: bought, brought, left, taken, wrecked and sold on the server, kept over a restart, and
// where they are brought (own-place-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod,craftChange,craftLeft} from '../server/msg/autod.mjs'
import {world as room} from '../server/msg/world.mjs'
import {crafts,craftBy,craftKey,craftReach,byType,colors,kindOf,mostCrafts,mostOut,recovery,sellFor,validCraft,apart} from '../public/autod-rules.js'
import {boats,harm,validBoat,craft as hullAt,stepBoat} from '../public/boat-rules.js'
import {craft as copter,stepHeli} from '../public/heli-rules.js'
import {vehicles} from '../public/motion.js'
import {validState} from '../server/state.mjs'
import {landingFor,berthFor,openGround,stepFrom,lies,bearing,farText,fromHull,ahead} from '../public/own-place-rules.js'
import {buying} from './helpers/salon-buy.mjs' // B2343

const t0=1e12
function world({cash=200000,file=':memory:',money}={}){
  money||=moneyStore(':memory:',{},true)
  for(const who of ['me','you'])if(money.open(who,'tab-own00'+who,t0))money.adjust(who,cash,t0)
  const store=autodStore(file,money),state={values:{},rev:0},peers=new Map()
  const w={autod:store,money,peers,sent:[],send:(s,m)=>w.sent.push([s,m]),inRoom:()=>{},all:()=>{},room:()=>state,rides:null}
  const player=(uid,id,at={x:100,z:100})=>{
    const s={uid},p={uid,id,room:'city',ride:'',a:0,y:0,...at},c={credits:99};peers.set(s,p);let now=t0
    return {s,p,say:buying(p,()=>state.values,(o,wait=1000)=>{now+=wait;const n=w.sent.length;autod.autod({autod:o},{s,p,now,c,w});return w.sent.slice(n).at(-1)?.[1].autod}),
      // As the page changes the city's state (server/msg/world.mjs).
      change(change,rev=state.rev){const n=w.sent.length;room.change({change,rev,seq:1},{s,p,id,c,w,now});return !w.sent.slice(n).some(([,m])=>m.retry)},
      cash:()=>money.state(uid,now).cash,key:id=>craftKey(id)}
  }
  return {w,store,state,money,me:player('me',1),you:player('you',2,{x:110,z:100}),player}
}
const paint=t=>craftBy[t].paints[0],buy=(q,type,more={})=>q.say({buy:{type,color:paint(type),price:craftBy[type].price,...more}})
const at={x:120,y:3,z:100,a:1}

test('the helicopters and boats on sale: priced apart, no names shared with the cars, each boat one that sails',()=>{
  assert.ok(crafts.filter(c=>c.kind==='heli').length>=3&&crafts.filter(c=>c.kind==='boat').length>=4)
  assert.equal(new Set(crafts.map(c=>c.price)).size,crafts.length)
  for(const c of crafts){
    assert.ok(!Object.hasOwn(vehicles,c.type)&&!Object.hasOwn(byType,c.type)&&c.name&&c.line&&c.paints.length>2,c.type)
    assert.equal(!!validBoat(c.type),c.kind==='boat');assert.equal(kindOf(c.type),c.kind);assert.ok(recovery(c)<c.price/10)
  }
  assert.equal(kindOf('Laada'),'car');assert.equal(kindOf('toString'),'')
})
test('the server takes its own price once: a wrong price, an unknown type or paint, a doubled purchase and an empty purse buy nothing',()=>{
  const x=world({cash:50000}),c0=x.me.cash()
  assert.match(buy(x.me,'saask',{price:1}).error,/Hind on nüüd €22000/);assert.match(buy(x.me,'kotkas').error,/Raha ei jätku/)
  assert.match(x.me.say({buy:{type:'constructor',color:1}}).error,/ei müüda/);assert.match(x.me.say({buy:{type:'saask',color:colors[5]+1}}).error,/värv/)
  assert.equal(x.me.cash(),c0)
  const r=buy(x.me,'saask',{key:'offer-0001'});assert.ok(r.bought);assert.equal(x.me.cash(),c0-22000)
  assert.match(buy(x.me,'saask',{key:'offer-0001'}).error,/juba tehtud/);assert.equal(x.me.cash(),c0-22000);assert.equal(x.store.crafts('me').length,1)
  // Pressed twice within the blink: the second is not even heard; and a car is guarded by the same.
  assert.ok(buy(x.me,'rib',{key:'offer-0002'}).bought);assert.equal(x.me.say({buy:{type:'rib',color:paint('rib')}},100),undefined)
  assert.ok(x.me.say({buy:{type:'Laada',color:colors[0],price:900,key:'offer-0003'}}).bought);assert.match(x.me.say({buy:{type:'Laada',color:colors[0],price:900,key:'offer-0003'}}).error,/juba tehtud/)
  assert.match(x.me.say({buy:{type:'Laada',color:colors[0],price:899}}).error,/Hind/)
  assert.ok(x.me.say({buy:{type:'Laada',color:colors[0]}}).bought,'a page from before the prices were sent')
})
test('no more than the limit of helicopters and boats, beside the cars',()=>{
  const x=world({cash:900000});for(let i=0;i<mostCrafts;i++)assert.ok(buy(x.me,'rib').bought)
  assert.match(buy(x.me,'rib').error,/juba/);assert.ok(x.me.say({buy:{type:'Laada',color:colors[0]}}).bought)
})
test('brought for free to a place within reach, whole, and a state the city takes; never somebody else\'s, too far, or onto another',()=>{
  const x=world(),id=buy(x.me,'saask').bought,c0=x.me.cash()
  let r=x.me.say({call:{id,...at}});assert.equal(r.called,id);assert.equal(r.fee,0);assert.equal(x.me.cash(),c0)
  const v=x.state.values[craftKey(id)];assert.deepEqual([v.type,v.x,v.y,v.owner],['saask',120,3,undefined]);assert.ok(validState('city',x.state.values))
  assert.deepEqual([r.crafts[0].out,r.crafts[0].used,r.crafts[0].x],[true,false,120])
  assert.match(x.you.say({call:{id,...at}}).error,/pole sinu/);assert.match(x.you.say({sell:id}).error,/pole sinu/);assert.equal(x.store.crafts('me').length,1)
  assert.match(x.me.say({call:{id,...at,x:100+craftReach.heli+5}}).error,/kaugel/);assert.match(x.me.say({call:{id,...at,y:null}}).error,/kaugel/)
  const b=buy(x.you,'rib').bought;assert.match(x.you.say({call:{id:b,...at,x:120+apart-1}}).error,/täis/);assert.ok(x.you.say({call:{id:b,...at,x:150}}).called)
  x.me.p.heli={s:1};assert.match(x.me.say({call:{id,...at}}).error,/välja/);x.me.p.heli=undefined
})
test('a page may only take one, leave it and wear it down; everything else in the city\'s state is refused',()=>{
  const x=world(),id=buy(x.me,'saask').bought,k=craftKey(id);x.me.say({call:{id,...at}});const v=()=>x.state.values[k]
  assert.ok(!x.me.change({[craftKey('own-me-9')]:{...v(),id:'own-me-9'}}),'made');assert.ok(!x.me.change({[k]:null}),'removed')
  assert.ok(!x.me.change({[k]:{...v(),type:'kotkas'}}),'another type');assert.ok(!x.me.change({[k]:{...v(),x:140}}),'moved by nobody')
  assert.ok(!x.me.change({[k]:{...v(),owner:2}}),'for another');x.you.p.x=400;assert.ok(!x.you.change({[k]:{...v(),owner:2}}),'from afar');x.you.p.x=110
  assert.ok(x.me.change({[k]:{...v(),owner:1}}));assert.equal(v().owner,1)
  assert.ok(!x.you.change({[k]:{...v(),owner:2}}),'while it flies');const {owner,...left}=v()
  assert.match(x.me.say({call:{id,...at}}).error,/õhus/);assert.match(x.me.say({sell:id}).error,/sõidab/)
  assert.ok(!x.me.change({[k]:{...left,x:300}}),'left where the pilot is not');x.me.p.x=300
  assert.ok(x.me.change({[k]:{...left,x:301,y:9}}));assert.equal(x.store.craft(id).x,301,'kept where it was left')
  // Taken by another, as a car may be; its owner has it brought back once it stands.
  x.you.p.x=303;assert.ok(x.you.change({[k]:{...v(),owner:2}}));assert.ok(x.you.change({[k]:left&&{...left,x:310,y:9}}));assert.equal(x.store.craft(id).who,'me')
  assert.ok(x.me.say({call:{id,...at,x:320}}).called);assert.equal(v().x,320)
})
test('a wreck: only its owner gets it back, for the repair; it is worth less, and nobody boards it',()=>{
  const x=world(),id=buy(x.me,'kiil5').bought,k=craftKey(id);x.me.say({call:{id,...at}})
  x.me.change({[k]:{...x.state.values[k],owner:1}});const {owner,...v}=x.state.values[k];assert.ok(x.me.change({[k]:{...v,wear:3}}))
  assert.equal(x.store.craft(id).x,null,'a wreck stands nowhere after a restart');assert.ok(!x.me.change({[k]:{...x.state.values[k],owner:1}}),'boarded')
  const c0=x.me.cash(),r=x.me.say({view:true}).crafts[0];assert.deepEqual([r.wreck,r.fee],[true,recovery({type:'kiil5'})])
  x.me.say({call:{id,...at}});assert.equal(x.me.cash(),c0-recovery({type:'kiil5'}));assert.equal(x.state.values[k].wear,undefined)
})
test('sold for less than was paid, once, and it leaves the city; a wreck brings less; a car the same',()=>{
  for(const c of [...crafts,...Object.values(byType)]){assert.ok(sellFor(c)<c.price&&sellFor(c)>0&&sellFor(c,true)<sellFor(c)+1&&sellFor(c,true)>=0,c.type);assert.ok(sellFor({...c,price:10})<=10)}
  const x=world(),c0=x.me.cash(),id=buy(x.me,'kaater').bought;x.me.say({call:{id,...at}})
  const r=x.me.say({sell:id});assert.equal(r.sold,id);assert.equal(r.got,7250);assert.equal(x.me.cash(),c0-7250);assert.equal(x.state.values[craftKey(id)],undefined)
  assert.match(x.me.say({sell:id}).error,/pole sinu/);assert.equal(x.me.cash(),c0-7250)
  const car=x.me.say({buy:{type:'Laada',color:colors[0]}}).bought;x.w.rides={gone(){}};x.me.say({call:{id:car,x:105,z:100,a:0}});x.me.say({sell:car})
  assert.equal(x.store.list('me').length,0);assert.equal(x.me.cash(),c0-7250-450);assert.equal(x.state.values['ride:'+car],undefined)
})
test('kept over a server restart, each where it was left, and the release before this one sees only its cars',()=>{
  const file=join(mkdtempSync(join(tmpdir(),'own-')),'g.sqlite'),x=world({file}),id=buy(x.me,'purje').bought,far=buy(x.me,'saask').bought,car=x.me.say({buy:{type:'Car',color:colors[0]}}).bought
  x.me.say({call:{id,...at}});x.store.close()
  // As the older release reads and writes the same file (server/autod.mjs of 9c1b7c63).
  const old=new DatabaseSync(file);assert.deepEqual(old.prepare('SELECT id,type,color,price,made,bay FROM autod WHERE who=? ORDER BY made').all('me').map(c=>c.id),[car])
  old.prepare('INSERT INTO autod(id,who,type,color,price,made) VALUES (?,?,?,?,?,?)').run('own-me-77','me','Laada',colors[0],900,1);old.close()
  const y=world({file,money:x.money}),r=y.me.say({view:true})
  assert.deepEqual(r.cars.map(c=>c.id).sort(),[car,'own-me-77'].sort());assert.deepEqual(r.crafts.map(c=>[c.id,c.type,c.out]),[[id,'purje',true],[far,'saask',false]])
  assert.deepEqual([y.state.values[craftKey(id)].x,y.state.values[craftKey(id)].a],[120,1]);assert.equal(y.me.say({view:true}).crafts.length,2);y.store.close()
})
test('the city holds a bounded number of them, and its state stays valid; those of players who left make room',()=>{
  const x=world({cash:9e6}),ids=[]
  for(let i=0;i<Math.ceil((mostOut+3)/mostCrafts);i++){
    const uid='p'+i;x.money.open(uid,'tab-own-p'+i,t0);x.money.adjust(uid,1e6,t0);const q=x.player(uid,100+i,{x:i*1000,z:0})
    for(let j=0;j<mostCrafts;j++){const id=buy(q,'rib').bought,r=q.say({call:{id,x:i*1000+20+j*20,y:-13.4567,z:0,a:1.23456}});ids.push([q,id,r])}
  }
  assert.equal(ids.filter(([,,r])=>r.called).length,mostOut);assert.match(ids.at(-1)[2].error,/liiga palju/);assert.ok(validState('city',x.state.values))
  assert.ok(JSON.stringify(x.state.values).length<7000,'under a third of what the state may be')
  x.w.peers.delete(ids[0][0].s);assert.ok(ids.at(-1)[0].say({call:{id:ids.at(-1)[1],x:ids.at(-1)[0].p.x+300,y:0,z:0,a:0}}).called)
})
test('an entry of the city\'s state is what it says, and nothing more',()=>{
  const v={id:'own-me-c1',type:'rib',color:paint('rib'),x:1,y:2,z:3,a:0},ok=(o,key=craftKey(v.id))=>validCraft(key,{...v,...o})
  assert.ok(ok({})&&ok({owner:3})&&ok({wear:2.5}));for(const bad of [{type:'Laada'},{color:5},{y:NaN},{owner:'3'},{wear:4},{extra:1}])assert.ok(!ok(bad),JSON.stringify(bad))
  assert.ok(!ok({},'craft:other'));assert.ok(!validState('city',{[craftKey(v.id)]:{...v,extra:1}}))
})

test('how they go: the dear helicopter is the fastest, the rubber boat turns best; a boat of one\'s own sinks only of hard runs',()=>{
  const fly=t=>{const h=Object.assign(copter({x:0,z:0,a:0}),{y:60,landed:false,spin:1,...t&&{spec:craftBy[t].fly}});for(let i=0;i<600;i++)stepHeli(h,{forward:1},1/60,()=>0,()=>false);return -h.vz}
  const s=[undefined,'saask','kiil5','kotkas'].map(fly);for(let i=1;i<4;i++)assert.ok(s[i]>s[i-1]+2,s.join());assert.ok(Math.abs(s[0]-22)<.2,'the Kiil K-2 as before')
  assert.ok(boats.kaater.speed>boats.jaht.speed&&boats.rib.turn>boats.kala.turn)
  const b=hullAt('kaater',{x:0,z:0,a:0});for(let i=0;i<900;i++)stepBoat(b,{throttle:1},1/60,()=>true);assert.ok(Math.abs(b.speed-36)<.1)
  assert.equal(harm('kaater',6),0);assert.ok(harm('kaater',36)>=1.5&&harm('kaater',36)<3);assert.ok(harm('rib',18)<harm('kaater',18)/2)
})

// A made-up shore: land south of z = 0 at 1 m, the water north of it at 0, a road along z = 30, a house, a wood.
const env=(o={})=>({known:(x,z)=>Math.abs(x)<450&&Math.abs(z)<450,water:(x,z)=>z<0,ground:(x,z)=>z<0?-2:1,stand:(x,z)=>z<0?null:1,deck:()=>.1,busy:[],
  clear:(x,z,r)=>Math.abs(z-30)>r+4&&!(Math.abs(x)<10+r&&Math.abs(z-60)<10+r)&&!(z>100-r),...o})
test('a helicopter comes to the nearest open flat ground: not on the road, the house, the wood, the water or another one',()=>{
  const e=env(),q=landingFor({x:0,z:32,a:0},4.8,e);assert.ok(q&&openGround(q.x,q.z,4.8,e));assert.ok(q.d<30&&q.z>4.8&&Math.abs(q.z-30)>8)
  const r=landingFor({x:0,z:32,a:0},4.8,env({busy:[{x:q.x,z:q.z,r:5}]}));assert.ok(Math.hypot(r.x-q.x,r.z-q.z)>9)
  assert.equal(landingFor({x:0,z:300},4.8,e),null,'deep in the wood');assert.equal(landingFor({x:0,z:32},4.8,env({ground:(x,z)=>x*.2})),null,'a slope')
  const pads=[{x:0,z:200,a:2,name:'plats'}];assert.equal(landingFor({x:0,z:300},4.8,e,{pads}).pad,'plats');assert.equal(landingFor({x:0,z:300},4.8,env({busy:[{...pads[0],r:4}]}),{pads}),null)
  assert.equal(landingFor({x:0,z:600},4.8,e,{pads}),null,'too far')
})
test('a boat comes to the nearest shore one can step aboard from, wholly in the water; no pond, no cliff, nowhere inland',()=>{
  const e=env()
  for(const type of ['rib','kala','purje','kaater']){
    const q=berthFor({x:30,z:80},type,e);assert.ok(q,type);assert.ok(lies(type,q.x,q.z,q.a,e.water));assert.ok(q.run>=ahead,'the bow to open water');assert.ok(q.step.z>=0&&fromHull({type,...q},q.step.x,q.step.z)<3.6);assert.ok(Math.abs(q.d-80)<6,'the nearest: '+q.d)
  }
  // A bay: lying along its side, the bow must not be to its end.
  const bay=env({water:(x,z)=>z<0&&(z<-60||Math.abs(x)<14)});assert.ok(berthFor({x:0,z:30},'kaater',bay).run>=30)
  assert.equal(berthFor({x:0,z:440},'rib',e),null);assert.equal(berthFor({x:0,z:50},'rib',env({water:(x,z)=>Math.hypot(x,z)<20})),null,'a pond')
  assert.equal(berthFor({x:0,z:50},'rib',env({stand:(x,z)=>z<0?null:5})),null,'a cliff')
  assert.equal(stepFrom({type:'rib',x:0,z:-60,a:0},.1,e),null,'out at sea');assert.ok(stepFrom({type:'rib',x:0,z:-2,a:1.5},.1,e))
})
test('the words for the way',()=>{
  const o={x:0,z:0};assert.deepEqual([[0,-9],[9,-9],[9,0],[0,9],[-9,0],[-9,-9]].map(([x,z])=>bearing(o,{x,z})),['põhjas','kirdes','idas','lõunas','läänes','loodes'])
  assert.equal(farText(43),'45 m');assert.equal(farText(2400),'2,4 km')
})
