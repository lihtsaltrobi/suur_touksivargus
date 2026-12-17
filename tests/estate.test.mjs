import test from 'node:test'
import assert from 'node:assert/strict'
import {listings,byId,cities,classes,classOf,filter,buy,reviveOwned,ownedKey,layoutKey,roomOf,starter,readLayout,starterHome} from '../public/plugins/maakler/rules.js'
import {validLayout,canPlace,snap,room} from '../public/plugins/home/layout.js'

test('listings cover the cities, the classes and the asked homes',()=>{
  assert.ok(listings.length>=6&&listings.length<=8)
  assert.deepEqual([...cities].sort(),['Narva','Rapla','Tallinn','Tartu'])
  for(const c of classes)assert.ok(listings.some(l=>l.cls===c.id),c.id)
  assert.equal(byId.kristiine.m2,12);assert.equal(byId.kristiine.area,'Kristiine')
  assert.equal(byId.annelinn.city,'Tartu')
  assert.ok(byId.korgel.floor>=20&&byId.korgel.furnished)
  for(const l of listings){
    assert.equal(l.m2,l.w*l.d)
    assert.ok(l.floor<=l.floors&&Number.isFinite(l.x)&&Number.isFinite(l.z)&&l.street)
  }
  assert.equal(starterHome.id,'korter62')
})
test('price classes and the filter',()=>{
  assert.equal(classOf(200),'soodne');assert.equal(classOf(1000),'soodne');assert.equal(classOf(1001),'keskmine');assert.equal(classOf(9800),'luksus')
  assert.equal(filter(listings).length,listings.length)
  assert.deepEqual(filter(listings,{city:'Tartu'}).map(l=>l.id),['annelinn'])
  assert.ok(filter(listings,{city:'Tallinn',cls:'luksus'}).every(l=>l.city==='Tallinn'&&l.price>3000))
  assert.deepEqual(filter(listings,{city:'Narva',cls:'luksus'}),[])
})
test('a purchase needs a name, the money and a home not yet owned',()=>{
  assert.match(buy([],'nope',1e6,'A').error,/kuulutust/)
  assert.match(buy([],'kristiine',1e6,' ').error,/nimi/)
  assert.match(buy([],'annelinn',899,'A').error,/€900/)
  assert.match(buy([],'annelinn',NaN,'A').error,/Raha/)
  const r=buy([],'annelinn',900,'A')
  assert.deepEqual([r.owned,r.cost],[['annelinn'],900])
  assert.match(buy(r.owned,'annelinn',5000,'A').error,/juba/)
  assert.deepEqual(reviveOwned('["annelinn","x","annelinn","rapla"]'),['annelinn','rapla'])
  assert.deepEqual(reviveOwned('{bad'),[]);assert.deepEqual(reviveOwned(null),[])
})
test('each home has its own storage key, apart from Korter 62',()=>{
  assert.equal(ownedKey(' Mari '),'kodud:mari')
  assert.equal(layoutKey('Mari','rapla'),'kodu:mari:rapla')
  assert.notEqual(layoutKey('Mari','rapla'),layoutKey('Mari','narva'))
  assert.notEqual(layoutKey('Mari','rapla'),layoutKey('Jaan','rapla'))
  for(const l of listings)assert.ok(!layoutKey('Mari',l.id).startsWith('apartment:'))
})
test('rooms take the listing size and layouts are checked against it',()=>{
  const small=roomOf(byId.kristiine),big=roomOf(byId.penthouse)
  assert.deepEqual([small.width,small.depth],[4,3])
  // A bed fits the 12 m² studio only against a wall; a dining table at the far side of the penthouse does not fit there.
  assert.ok(canPlace(snap('bed',0,-1.25,0,small),[],small))
  const far=snap('dining',0,6,-4,big)
  assert.ok(canPlace(far,[],big));assert.ok(!canPlace(far,[],small))
  assert.equal(validLayout({wall:'#ffffff',tint:'#ffffff',floor:'wood',items:[far]},small),null)
  assert.ok(validLayout({wall:'#ffffff',tint:'#ffffff',floor:'wood',items:[far]},big))
  // The Korter 62 default room is unchanged.
  assert.deepEqual([room.width,room.depth],[12,10])
})
test('furnished homes start furnished, saved layouts come back, broken ones fall back',()=>{
  assert.ok(starter(byId.korgel).items.length>=10)
  assert.ok(starter(byId.penthouse).items.length>=12)
  assert.equal(starter(byId.kristiine).items.length,0)
  for(const l of listings)assert.ok(validLayout(starter(l),roomOf(l)),l.id)
  const saved={...starter(byId.rapla),items:[snap('sofa',0,-3,-3,roomOf(byId.rapla))]}
  assert.deepEqual(readLayout(JSON.stringify(saved),byId.rapla).items,saved.items)
  assert.deepEqual(readLayout('{oops',byId.korgel),starter(byId.korgel))
  assert.deepEqual(readLayout(null,byId.kristiine).items,[])
})
