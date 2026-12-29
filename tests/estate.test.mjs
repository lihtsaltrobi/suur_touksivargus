import test from 'node:test'
import assert from 'node:assert/strict'
import {listings,byId,cities,classes,classOf,filter,grouped,counts,priceRange,buy,reviveOwned,ownedKey,layoutKey,roomOf,plan,planText,starter,readLayout,
  starterHome,validId,validHomeLayout,placementError,doorOf,buildingOf,bound,agency} from '../public/plugins/maakler/rules.js'
import {validLayout,canPlace,snap,room} from '../public/plugins/home/layout.js'
import {estateStore} from '../server/estate.mjs'
import {estate as handler} from '../server/msg/estate.mjs'
import {moneyStore,start} from '../server/money.mjs'

const big=['Tallinn','Tartu','Pärnu']
// B2074: a luxury home is a house of its own with other rules: tests/luxury.test.mjs.
const flats=listings.filter(l=>!l.house)
test('listings cover the cities, the classes and the asked homes',()=>{
  assert.ok(listings.length>=48)
  assert.equal(new Set(listings.map(l=>l.id)).size,listings.length)
  assert.deepEqual(cities.slice(0,3),big)
  for(const c of classes)assert.ok(listings.some(l=>l.cls===c.id),c.id)
  assert.ok(listings.filter(l=>l.house).every(l=>l.price>Math.max(...flats.map(q=>q.price)))) // B2074: tests/luxury.test.mjs
  assert.equal(byId.kristiine.m2,12);assert.equal(byId.kristiine.area,'Kristiine')
  assert.equal(byId.annelinn.city,'Tartu')
  assert.ok(byId.korgel.floor>=20)
  for(const l of listings){
    if(!l.house)assert.equal(l.m2,l.w*l.d)
    if(!l.house)assert.ok(Number.isInteger(l.w)&&Number.isInteger(l.d)&&l.w>=4&&l.d>=3,l.id)
    assert.ok(l.floor>=1&&l.floor<=l.floors&&Number.isFinite(l.x)&&Number.isFinite(l.z)&&l.street&&l.note&&l.title&&l.area,l.id)
    assert.ok(Number.isSafeInteger(l.price)&&l.price>0,l.id)
  }
  assert.equal(starterHome.id,'korter62')
})
test('B1559: about forty new homes, by town and class as asked',()=>{
  const n=counts(flats)
  // The first eight plus 4 luxury, 6 middle and 6 peldik in Tallinn, 2/3/3 in Tartu, 2/2/3 in Pärnu.
  assert.deepEqual(n.Tallinn,{peldik:7,keskmine:8,luksus:6})
  assert.deepEqual(n.Tartu,{peldik:4,keskmine:3,luksus:2})
  assert.deepEqual(n.Pärnu,{peldik:3,keskmine:2,luksus:2})
  const small=cities.filter(c=>!big.includes(c)&&c!=='Rapla')
  assert.ok(small.length>=9,small.join())
  for(const c of ['Valga','Võru','Jõhvi','Narva','Rakvere','Viljandi','Paide','Kärdla','Haapsalu'])assert.ok(small.includes(c),c)
  for(const c of small){
    const homes=filter(listings,{city:c})
    assert.ok(homes.length>=1&&homes.length<=2,c)
    for(const l of homes)assert.equal(l.cls,'peldik',l.id)
    // Very cheap: a new small-town home costs less than any peldik in the big towns.
    for(const l of homes)if(l.id!=='narva')assert.ok(l.price<Math.min(...filter(listings,{cls:'peldik'}).filter(q=>big.includes(q.city)).map(q=>q.price)),l.id)
  }
  // Price levels follow the towns: Tallinn's luxury above Tartu's and Pärnu's, a peldik is one room.
  const top=(c,k)=>priceRange(filter(listings,{city:c,cls:k}))
  assert.ok(top('Tallinn','luksus')[0]>top('Tartu','luksus')[0]&&top('Tallinn','luksus')[0]>top('Pärnu','luksus')[0])
  assert.ok(top('Tallinn','peldik')[1]>top('Pärnu','peldik')[1])
  for(const l of listings.slice(8)){
    if(l.cls==='peldik')assert.equal(l.rooms,1,l.id)
    if(l.cls==='keskmine')assert.ok(l.rooms>=2&&l.rooms<=3,l.id)
    if(l.cls==='luksus')assert.ok(l.m2>=140&&l.rooms>=3,l.id)
  }
})
test('price classes, the filter and the grouping by town and class',()=>{
  assert.equal(classOf(200),'peldik');assert.equal(classOf(1000),'peldik');assert.equal(classOf(1001),'keskmine');assert.equal(classOf(9800),'luksus')
  assert.equal(filter(listings).length,listings.length)
  assert.ok(filter(listings,{city:'Tartu'}).some(l=>l.id==='annelinn'))
  assert.ok(filter(listings,{city:'Tallinn',cls:'luksus'}).every(l=>l.city==='Tallinn'&&l.price>3000))
  assert.deepEqual(filter(listings,{city:'Narva',cls:'luksus'}),[])
  const g=grouped(listings)
  assert.deepEqual(g.map(t=>t.city),cities)
  assert.equal(g.reduce((n,t)=>n+t.count,0),listings.length)
  const tln=g[0]
  assert.deepEqual(tln.groups.map(q=>q.cls),['luksus','keskmine','peldik'])
  for(const q of tln.groups){
    assert.deepEqual(q.range,priceRange(q.homes))
    assert.deepEqual(q.homes.map(l=>l.price),[...q.homes.map(l=>l.price)].sort((a,b)=>a-b))
  }
  assert.deepEqual(grouped(filter(listings,{cls:'luksus'})).map(t=>t.city),big)
  assert.deepEqual(grouped([]),[])
})
test('a purchase needs a name, the money and a home not yet owned',()=>{
  assert.match(buy([],'nope',1e6,'A').error,/kuulutust/)
  assert.match(buy([],'constructor',1e6,'A').error,/kuulutust/)
  assert.match(buy([],'kristiine',1e6,' ').error,/nimi/)
  assert.match(buy([],'annelinn',899,'A').error,/€900/)
  assert.match(buy([],'annelinn',NaN,'A').error,/Raha/)
  const r=buy([],'annelinn',900,'A')
  assert.deepEqual([r.owned,r.cost],[['annelinn'],900])
  assert.match(buy(r.owned,'annelinn',5000,'A').error,/juba/)
  assert.deepEqual(reviveOwned('["annelinn","x","annelinn","rapla"]'),['annelinn','rapla'])
  assert.deepEqual(reviveOwned('{bad'),[]);assert.deepEqual(reviveOwned(null),[])
  assert.ok(validId('pikk'));assert.ok(!validId('toString'));assert.ok(!validId(5))
})
test('the old browser keys, apart from Korter 62',()=>{
  assert.equal(ownedKey(' Mari '),'kodud:mari')
  assert.equal(layoutKey('Mari','rapla'),'kodu:mari:rapla')
  for(const l of listings)assert.ok(!layoutKey('Mari',l.id).startsWith('apartment:'))
})
// Every half-metre cell of the room is reachable from the entrance without crossing a partition.
function reachable(l){
  const rm=roomOf(l),W=l.w/2,D=l.d/2,nx=l.w*2,nz=l.d*2,seen=new Set()
  const cx=i=>-W+.25+i*.5,cz=j=>-D+.25+j*.5
  const blocked=(x0,z0,x1,z1)=>rm.walls.some(b=>b.w===0?(Math.min(x0,x1)<b.x&&b.x<Math.max(x0,x1)&&Math.abs(z0-b.z)<b.d/2):
    (Math.min(z0,z1)<b.z&&b.z<Math.max(z0,z1)&&Math.abs(x0-b.x)<b.w/2))
  const startI=Math.floor((rm.spawn.x+W)/.5),startJ=Math.min(nz-1,Math.floor((rm.spawn.z+D)/.5)),todo=[[startI,startJ]]
  seen.add(startI+','+startJ)
  while(todo.length){
    const [i,j]=todo.pop()
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const u=i+a,v=j+b
      if(u<0||v<0||u>=nx||v>=nz||seen.has(u+','+v)||blocked(cx(i),cz(j),cx(u),cz(v)))continue
      seen.add(u+','+v);todo.push([u,v])
    }
  }
  return seen.size===nx*nz
}
test('B1559: floor plans by class: one worn room, two or three rooms, or big rooms with sauna and terrace',()=>{
  for(const l of flats){
    const p=plan(l),rm=roomOf(l)
    assert.ok(reachable(l),l.id+' every room has a door')
    assert.ok(!rm.walls.some(b=>Math.abs(rm.spawn.x-b.x)<b.w/2+.3&&Math.abs(rm.spawn.z-b.z)<b.d/2+.3),l.id+' the entrance is free')
    for(const b of p.walls)assert.ok((b.w===0)!==(b.d===0)&&Math.abs(b.x)<=l.w/2&&Math.abs(b.z)<=l.d/2,l.id)
    if(l.cls==='peldik'){assert.equal(p.walls.length,0);assert.ok(p.worn);assert.match(planText(l),/vana kööginurk.*kulunud tapeet/)}
    if(l.cls==='keskmine'){
      const rooms=p.zones.filter(z=>/tuba/.test(z.kind)).length
      assert.equal(rooms,l.rooms>=3&&l.w>=9?3:2,l.id)
    }
    if(l.cls==='luksus'&&l.w>=12){assert.ok(p.sauna&&p.terrace,l.id);assert.match(planText(l),/saun/);assert.match(planText(l),/terrass/)}
  }
  assert.ok(flats.slice(8).filter(l=>l.cls==='luksus').every(l=>plan(l).sauna&&plan(l).terrace))
  // Korter 62 and the self-built house (B926) keep an open room.
  assert.deepEqual(plan({w:12,d:10}).walls,[])
  assert.deepEqual([room.width,room.depth],[12,10])
})
test('rooms take the listing size; nothing across a partition, in the sauna or in a doorway',()=>{
  const small=roomOf(byId.kristiine),big=roomOf(byId.penthouse)
  assert.deepEqual([small.width,small.depth],[4,3])
  const far=snap('dining',0,6,-4,big)
  assert.ok(!canPlace(far,[],small))
  assert.equal(validLayout({wall:'#ffffff',tint:'#ffffff',floor:'wood',items:[far]},small),null)
  // The bedroom partition of a middle flat: a bed across it no, beside it yes.
  const mid=roomOf(byId.endla),wall=mid.walls.find(b=>b.w===0&&b.x>0)
  assert.ok(!canPlace(snap('bed',0,wall.x,-2),[],mid))
  assert.ok(canPlace(snap('bed',0,wall.x+.75,-2.5),[],mid))
  // The doorway stays clear.
  const pass=mid.keep.find(k=>k.pass)
  assert.ok(!canPlace(snap('chair',0,pass.x-.25,pass.z),[],mid))
  // The sauna has no room for a sofa.
  const lux=roomOf(byId.kadriorg),sauna=lux.keep.find(k=>k.sauna)
  assert.ok(!canPlace(snap('armchair',0,sauna.x,sauna.z),[],lux))
})
test('B1559: starter furniture by class fits each home',()=>{
  for(const l of flats){
    const s=starter(l),ts=s.items.map(i=>i.t)
    assert.ok(validLayout(s,roomOf(l)),l.id)
    assert.deepEqual(validHomeLayout(s,l.id),s)
    if(l.cls==='peldik'){
      for(const t of ['fridge','stove','bed'])assert.ok(ts.includes(t),l.id+' '+t)
      assert.equal(s.floor,'carpet')
    }
    if(l.cls==='keskmine'){assert.ok(s.items.length>=10,l.id);assert.ok(ts.filter(t=>t==='bed').length>=1&&ts.includes('tv'),l.id)}
    if(l.cls==='luksus'){assert.ok(s.items.length>=18,l.id);for(const t of ['sofa','dining','armchair'])assert.ok(ts.includes(t),l.id+' '+t)}
  }
  assert.deepEqual(starter({id:'oma',w:8,d:6}).items,[])
  const saved={...starter(byId.rapla),items:[snap('sofa',0,0,-3,roomOf(byId.rapla))]}
  assert.deepEqual(readLayout(JSON.stringify(saved),byId.rapla).items,saved.items)
  assert.deepEqual(readLayout('{oops',byId.korgel),starter(byId.korgel))
  assert.equal(validHomeLayout(saved,'nope'),null)
})

// The map data round each home, as the server sends it in /tile (server/geo.mjs): the home's tile and the
// neighbours its walls might reach into.
test('B1559: every home stands in a real building of the tile data, its door on a street, no door shared',async()=>{
  const {data}=await import('../server/geo.mjs')
  const {inside,distance}=await import('../public/shapes.js')
  const {frontageFor}=await import('../public/places.js')
  const geo={inside,distance,frontageFor},tiles=new Map()
  const tile=async(i,j)=>{const k=i+','+j;if(!tiles.has(k))tiles.set(k,data('tile',i,j));return tiles.get(k)}
  const doors=[]
  for(const l of flats){
    const i=Math.round(l.x/300),j=Math.round(l.z/300),blocks=[],ways=[]
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      if(Math.abs(l.x-(i+a)*300)>150+60||Math.abs(l.z-(j+b)*300)>150+60)continue
      const t=await tile(i+a,j+b)
      if(!t)continue
      blocks.push(...(t.blocks||[]).map(bound));ways.push(...t.ways||[])
    }
    assert.ok(blocks.length,l.id+' has tile data')
    assert.equal(placementError(l,blocks,ways,geo),'',l.id+' '+l.street)
    doors.push({l,door:doorOf(l,blocks,geo),house:buildingOf(l,blocks,geo)})
  }
  for(const [k,a] of doors.entries())for(const b of doors.slice(k+1)){
    assert.ok(Math.hypot(a.door.x-b.door.x,a.door.z-b.door.z)>4,a.l.id+' and '+b.l.id+' share a door')
    assert.notDeepEqual(a.house.line,b.house.line,a.l.id+' and '+b.l.id+' share a building')
  }
  // The check itself turns down a home in the open or a door off the street.
  const {blocks,ways}=await tile(Math.round(byId.pikk.x/300),Math.round(byId.pikk.z/300))
  assert.match(placementError({...byId.pikk,x:byId.pikk.x+5000},blocks.map(bound),ways,geo),/not inside/)
  assert.match(placementError(byId.pikk,blocks.map(bound),[],geo),/street/)
})

test('B1559: homes are owned on the server per identity, bought from the purse',()=>{
  const money=moneyStore(':memory:',{},true),homes=estateStore(':memory:',money),now=Date.now()
  money.open('a','tab-aaaaaaaa',now);money.open('b','tab-bbbbbbbb',now)
  assert.deepEqual(homes.view('a'),{owned:[],layouts:{}})
  assert.match(homes.buy('a','pikk',now).error,/€11500/)
  assert.equal(money.state('a',now).cash,start)
  assert.match(homes.buy('a','nope',now).error,/kuulutust/)
  assert.match(homes.buy('','valga',now).error,/ühendus/)
  const r=homes.buy('a','valga',now)
  assert.equal(r.id,'valga');assert.equal(r.money.cash,start-byId.valga.price)
  assert.match(homes.buy('a','valga',now).error,/juba/)
  assert.equal(money.state('a',now).cash,start-byId.valga.price)
  money.adjust('a',20000,now)
  assert.equal(homes.buy('a','pikk',now).id,'pikk')
  const v=homes.view('a')
  assert.deepEqual(v.owned,['pikk','valga'])
  assert.deepEqual(v.layouts.valga,starter(byId.valga))
  assert.deepEqual(homes.view('b').owned,[])
  // Furniture: only in one's own home and only what fits.
  const lay={...starter(byId.valga),items:[snap('bed',0,1.75,-1,roomOf(byId.valga))]}
  assert.deepEqual(homes.save('a','valga',lay,now).layout.items,lay.items)
  assert.deepEqual(homes.view('a').layouts.valga.items,lay.items)
  assert.match(homes.save('b','valga',lay,now).error,/pole sinu/)
  assert.match(homes.save('a','valga',{...lay,items:[{t:'bed',r:0,x:9,z:0}]},now).error,/ei mahu/)
  // The deeds a browser kept before: once per identity, up to the migration cap.
  const small={...starter(byId.maleva),items:[snap('bed',0,1.25,-1,roomOf(byId.maleva))]}
  assert.deepEqual(homes.adopt('b',['soo','nope','soo','maleva'],{maleva:small,soo:lay},now),['soo','maleva'])
  assert.deepEqual(homes.view('b').layouts.maleva.items,small.items)
  assert.deepEqual(homes.view('b').layouts.soo,starter(byId.soo))
  assert.deepEqual(homes.adopt('b',['kristiine'],null,now),[])
  assert.equal(money.state('b',now).cash,start)
  assert.deepEqual(homes.adopt('c',['pikk','kadriorg','soo','valga'],null,now),['kadriorg','valga']) // at most €10 000 of homes
  assert.deepEqual(homes.adopt('d',[],null,now),[]);assert.deepEqual(homes.adopt('d',['valga'],null,now),['valga'])
  homes.close();money.close()
})
test('B1559: the estate message: view, buy at the agency, save inside',()=>{
  const money=moneyStore(':memory:',{},true),homes=estateStore(':memory:',money),now=Date.now(),sent=[]
  const me={money:{tab:'tab-aaaaaaaa'}},other={money:{tab:'tab-cccccccc'}},stranger={money:{tab:'tab-bbbbbbbb'}}
  money.open('uid-a','tab-aaaaaaaa',now);money.open('uid-b','tab-bbbbbbbb',now)
  const peers=new Map([[me,{id:1,uid:'uid-a'}],[other,{id:3,uid:'uid-a'}],[stranger,{id:2,uid:'uid-b'}]])
  const w={homes,money,peers,send:(s,m)=>sent.push([s,m])}
  const p=peers.get(me);p.room='city'
  handler.estate({estate:{view:true}},{s:me,p,now,c:{},w})
  assert.deepEqual(sent.pop(),[me,{estate:{owned:[],layouts:{},adopted:undefined}}])
  handler.estate({estate:{buy:'valga'}},{s:me,p,now,c:{},w})
  assert.match(sent.pop()[1].estate.error,/kontoris/)
  assert.equal(money.state('uid-a',now).cash,start)
  p.room='maakler'
  handler.estate({estate:{buy:'valga'}},{s:me,p,now,c:{},w})
  const to=sent.splice(0)
  // Both tabs of the identity get the new purse and the deed; the stranger nothing.
  assert.ok(to.some(([s,m])=>s===me&&m.money?.cash===start-byId.valga.price))
  assert.ok(to.some(([s,m])=>s===other&&m.money?.cash===start-byId.valga.price))
  assert.deepEqual(to.filter(([,m])=>m.estate).map(([s,m])=>[s,m.estate.bought,m.estate.owned]),[[me,'valga',['valga']],[other,'valga',['valga']]])
  assert.ok(!to.some(([s])=>s===stranger))
  // Too soon after the last one: ignored.
  const c={nextEstate:now+100}
  handler.estate({estate:{buy:'maleva'}},{s:me,p,now,c,w});assert.equal(sent.length,0)
  handler.estate({estate:{save:{id:'valga',layout:starter(byId.valga)}}},{s:me,p,now:now+1000,c:{},w})
  assert.deepEqual(sent.pop(),[me,{estate:{op:'save',id:'valga',error:undefined}}])
  // B2068: the owner's other page gets the new furniture, the stranger nothing.
  assert.deepEqual(sent.splice(0),[[other,{door:{furniture:{id:'valga',layout:starter(byId.valga)}}}]])
  handler.estate({estate:{save:{id:'maleva',layout:starter(byId.maleva)}}},{s:me,p,now:now+2000,c:{},w})
  assert.match(sent.pop()[1].estate.error,/pole sinu/)
  for(const bad of [null,1,'x',{},{buy:5},{buy:'x'.repeat(99)},{save:'x'},{save:{id:5}}])handler.estate({estate:bad},{s:me,p,now:now+9e3,c:{},w})
  handler.estate({estate:{view:true}},{s:me,p:{...p,uid:''},now:now+9e4,c:{},w})
  assert.equal(sent.length,0)
  homes.close();money.close()
})

test('B2064: the agency is in a real house: its door stands at the wall of the corner of Kaarli puiestee, clear of other shops',async()=>{
  const {data}=await import('../server/geo.mjs'),{inside}=await import('../public/shapes.js'),near=[]
  for(const i of [1,2])for(const j of [2])near.push(...(await data('tile',i,j)).blocks.map(bound))
  const {x,z,a}=agency,out=[Math.sin(a),Math.cos(a)],along=[Math.cos(a),-Math.sin(a)],within=(u,v)=>near.some(b=>b.line&&inside(b,x+along[0]*u+out[0]*v,z+along[1]*u+out[1]*v,0))
  // The whole front, 14 m, lies on one straight wall: house behind it, open street before it.
  for(let u=-7;u<=7;u+=1){assert.ok(within(u,-1.45),'a wall behind the front at '+u);assert.ok(!within(u,-.75),'street before it at '+u)}
  const {shopsOf}=await import('../public/shop-place-rules.js'),{gunzipSync}=await import('node:zlib'),{readFileSync}=await import('node:fs')
  const read=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url)))),doors=read('shops.json.gz').shops.map(s=>s.door)
  assert.ok(doors.every(([u,v])=>Math.hypot(u-x,v-z)>12),'a shop one walks into')
  for(const s of shopsOf(read('shop-fronts.json.gz').tiles['2,2'],600,600)){
    const u=(s.x-x)*along[0]+(s.z-z)*along[1],v=(s.x-x)*out[0]+(s.z-z)*out[1]
    assert.ok(v>3||v< -14||Math.abs(u)>12,'the window of a mapped shop: '+s.x+', '+s.z)
  }
})
