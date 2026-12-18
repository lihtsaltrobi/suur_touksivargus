// B1442: the shops of central Tallinn from OSM (tools/pack-shops.mjs, server/shops.json.gz), their doors on the street,
// their rooms in their houses (shop-room-rules.js, interiors.js) and the mall's gallery in Kristiine keskus.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,inflateRawSync} from 'node:zlib'
import {inside,distance} from '../public/city.js'
import {frontageFor} from '../public/places.js'
import {types,layout,sizes,plan,within,units,anchor} from '../public/shop-room-rules.js'
import {frameOf,fits,samples,covers,zone,front,facade,door as gap} from '../public/interior-rules.js'
import {wares,shopOf,buy,giftKinds} from '../public/shop-rules.js'
import {ingredients} from '../public/bake-rules.js'
import {chains,shopWords,keep} from '../public/parody-names.js'
import {parse as parseLandmarks} from '../public/landmark-rules.js'
import {roles,shopRoles,placeRole} from '../public/staff-rules.js'
import {bounds,facing,onRoad} from '../tools/shops.mjs'

const read=name=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+name,import.meta.url))))
const {shops,source}=read('shops.json.gz')
const street=shops.filter(q=>!q.fixed),mall=shops.find(q=>q.fixed)
// The bundled houses and streets round a point, as the game's tiles have them (server/cities.bin).
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const bin=readFileSync(new URL('../server/cities.bin',import.meta.url)),cache=new Map()
function tile(i,j){
  const key=i+','+j
  if(!cache.has(key)){const e=index[key],t=e?JSON.parse(inflateRawSync(bin.subarray(e[0],e[0]+e[1]))):{blocks:[],ways:[]};cache.set(key,{blocks:t.blocks.map(bounds),ways:t.ways})}
  return cache.get(key)
}
function around(x,z,r=70){
  const I=Math.round(x/300),J=Math.round(z/300),blocks=[],ways=[]
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){const t=tile(i,j);blocks.push(...t.blocks);ways.push(...t.ways)}
  return {blocks:blocks.filter(b=>b.maxX>x-r&&b.minX<x+r&&b.maxZ>z-r&&b.minZ<z+r),ways:ways.filter(w=>distance(w.line,x,z,r)<r)}
}
const doorOf=q=>({x:q.door[0],z:q.door[1],a:q.door[2]})

test('a thousand shops of central Tallinn, every kind with its room, the map source named',()=>{
  assert.ok(street.length>=1000,street.length+' shops')
  assert.match(source,/OpenStreetMap/)
  for(const q of shops){
    assert.ok(types[q.shop],q.name+' kind '+q.shop)
    assert.equal(q.type,types[q.shop].type)
    assert.equal(q.kind,q.shop==='apteek'?'apteek':'pood')
    assert.ok(q.id<0&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&q.door.length===3)
  }
  assert.equal(new Set(shops.map(q=>q.id)).size,shops.length)
  for(const d of ['Kesklinna','Põhja-Tallinna','Kristiine','Mustamäe','Lasnamäe'])
    assert.ok(street.filter(q=>q.address.endsWith(d)).length>=50,d)
  // The five most common kinds have plenty each.
  for(const k of ['toit','riided','apteek','ilu','raamat'])assert.ok(street.filter(q=>q.shop===k).length>=50,k)
  // No more than 32 new doors in one 300 m tile.
  const per=new Map();for(const q of street){const k=Math.round(q.x/300)+','+Math.round(q.z/300);per.set(k,(per.get(k)||0)+1)}
  assert.ok(Math.max(...per.values())<=32)
})

test('every new shop door is on a house wall facing a street, off the carriageway, where places.js puts it',()=>{
  let entrance=0
  for(const q of street){
    const d=doorOf(q),{blocks,ways}=around(d.x,d.z),nx=Math.sin(d.a),nz=Math.cos(d.a)
    // The game's own door from the place's point is this door.
    const g=frontageFor(q,blocks,inside)
    assert.ok(g&&Math.hypot(g.x-d.x,g.z-d.z)<.35,q.name+' door where places.js puts it')
    // On the pavement: under no house, not on a street or road cars use.
    assert.ok(!blocks.some(b=>inside(b,d.x,d.z,.3)),q.name+' door in a house')
    assert.ok(!onRoad(ways,d.x,d.z),q.name+' door on the carriageway')
    // The wall behind it is a house's outer wall.
    const fx=d.x-1.1*nx,fz=d.z-1.1*nz
    assert.ok(blocks.some(b=>distance(b.line,fx,fz)<.06),q.name+' facade on a wall')
    assert.ok(blocks.some(b=>inside(b,fx-.3*nx,fz-.3*nz,0)),q.name+' house behind the door')
    // Straight out of it a street, before any other house.
    assert.ok(facing(d,blocks,ways)<=40,q.name+' faces a street')
    if(q.entrance)entrance++
  }
  assert.ok(entrance>=30,'at mapped entrances: '+entrance)
})

// Real brands, chains and shops a sign could be tempted to copy (as tests/ads.test.mjs).
const real=['Rimi','Maxima','Selver','Lidl','Prisma','Coop','Konsum','Grossi','Benu','Südameapteek','Euroapteek','Apotheka',
  'R-Kiosk','Narvesen','Kaubamaja','Stockmann','Ikea','Jysk','Pepco','Bauhof','Ehituse ABC','Espak','K-Rauta','Decora','Euronics',
  'Elisa','Telia','Tele2','Apollo','Rahva Raamat','Hesburger','Alko1000','Alkoland','Reval','Humana','Sportland','Denim Dream',
  'Lindex','Reserved','H&M','Zara','Ecco','Nordic Feel','Lõunakeskus','Viru keskus','Solaris','Ülemiste','Rocca al Mare','Kristiina']
const words=new RegExp('(^|[^\\p{L}])('+real.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}])','iu')
test('no real brand on a shop: made-up names of homely words, chains by their parody',()=>{
  const made=new Set(),chainNames=new Set(chains.map(c=>c.name))
  for(const q of shops){
    assert.ok(!words.test(q.name),q.name)
    if(keep.includes(q.name))continue
    // A chain's real name never matches its own parody (the chain regexes), nor does any other name.
    assert.ok(!chains.some(c=>c.match.test(q.name)),q.name+' looks like a real chain')
    if(chainNames.has(q.name)){assert.deepEqual(q.sign,chains.find(c=>c.name===q.name).sign);continue}
    const [stem,...rest]=q.name.split(' '),noun=rest.join(' ')
    assert.ok(shopWords.stems.includes(stem)&&shopWords.nouns[q.shop].includes(noun),q.name)
    assert.ok(!made.has(q.name),q.name+' twice');made.add(q.name)
  }
  assert.ok(made.size>=800)
  for(const k of Object.keys(types))if(k!=='keskus')assert.ok(shopWords.nouns[k]?.length>=3,k)
  for(const [name] of [...units,anchor])assert.ok(!words.test(name),name)
})

test('the floor plans fit their rooms: goods off the door\'s way, the till, staff and customers clear',()=>{
  const hit=(l,x,z,m=.25)=>l.pieces.some(q=>Math.abs(x-q.x)<q.w/2+m&&Math.abs(z-q.z)<q.d/2+m)
  for(const k of Object.keys(types))for(const s of types[k].sizes||sizes){
    const l=layout(k,s),{X,zb,zf}=l,at=k+' '+s.half
    assert.ok(l.pieces.length>=4,at)
    for(const q of l.pieces){
      assert.ok(Math.abs(q.x)+q.w/2<=X+.01&&q.z-q.d/2>=zb-.01&&q.z+q.d/2<=zf+.01,at+' '+q.t+' inside the walls')
      // The way in from the door stays open.
      assert.ok(!(Math.abs(q.x)-q.w/2<.9&&q.z+q.d/2>zf-2.2),at+' '+q.t+' in the doorway')
    }
    for(let i=0;i<l.pieces.length;i++)for(let j=i+1;j<l.pieces.length;j++){
      const a=l.pieces[i],b=l.pieces[j]
      assert.ok(!(Math.abs(a.x-b.x)<(a.w+b.w)/2-.01&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.01),at+' '+a.t+' and '+b.t+' overlap')
    }
    const mid=b=>[(b.x0+b.x1)/2,(b.z0+b.z1)/2]
    assert.ok(!hit(l,...mid(l.till)),at+' till')
    if(l.mirror)assert.ok(!hit(l,...mid(l.mirror)),at+' mirror')
    for(const q of l.spots)assert.ok(!hit(l,q.x,q.z)&&Math.abs(q.x)<X&&q.z>zb&&q.z<zf,at+' spot')
    assert.ok(!hit(l,l.staff.x,l.staff.z,.1)&&Math.abs(l.staff.x)<X&&l.staff.z>zb,at+' staff')
    // The staff stands at the till: within 2.5 m of where E pays.
    const [tx,tz]=mid(l.till);assert.ok(Math.hypot(tx-l.staff.x,tz-l.staff.z)<2.6,at+' staff at the till')
    assert.deepEqual(plan(k,s).staff,l.staff)
    assert.ok(within(l.till,tx,tz))
    if(types[k].dress)assert.ok(l.mirror,at+' a mirror to try clothes on')
  }
})

test('every kind has staff and a till: goods of the game or the gifts and the talk, food keys that resolve',()=>{
  for(const k of Object.keys(types)){
    assert.ok(roles[shopRoles[k]]||k==='keskus',k+' role')
    assert.ok(roles[placeRole({kind:'pood',shop:k})],k)
  }
  for(const [id,s] of Object.entries(wares)){
    assert.equal(s.id,id);assert.equal(shopOf(id),s);assert.ok(types[id],id+' is a kind')
    for(const i of s.menu){
      assert.ok(Number.isInteger(i.price)&&i.price>0&&(i.heal>0||i.boost>0||i.stock),i.name)
      for(const n of Object.keys(i.stock||{}))assert.ok(ingredients[n],n)
      assert.ok(!words.test(i.name),i.name)
    }
  }
  assert.equal(shopOf('constructor'),undefined)
  const stats={money:20},r=buy(stats,wares.toit,'leib')
  assert.ok(r.ok&&r.food==='toit:leib'&&stats.money===18)
  assert.deepEqual(buy({money:20},wares.toit,'piim').stock,{piim:1})
  assert.ok(!buy({money:0},wares.apteek,'vitamiin').ok)
  for(const k of giftKinds)assert.ok(types[k],k)
  assert.equal(types.keskus.wares,'kiosk')
})

// Walks from (x,z) heading (dx,dz) as movement.js does, the houses under the room giving way in its zone (rides.js);
// the room's walls are its front and the plinths and walls of its floor plan.
function walk(f,blocks,houses,solids,x,z,dx,dz,steps){
  const path=[]
  for(let i=0;i<steps;i++){
    const at=zone(f,x,z),walls=at?blocks.filter(b=>!houses.includes(b)).concat(solids):blocks
    for(const axis of ['x','z']){
      const d=(axis==='x'?dx:dz)*.08
      if(axis==='x')x+=d;else z+=d
      if(walls.some(b=>b.h>.32&&inside(b,x,z,.32))){if(axis==='x')x-=d;else z-=d}
    }
    path.push({x,z,at})
  }
  return path
}
// The world solids of a room's floor plan and walls, as interiors.js makes them (y0 = 0).
function roomSolids(f,key,size,h){
  const l=layout(key,size),out=front(f,0,h),r=f.r,put=(x,z,w,d,top)=>{const q=f.world(x,z);out.push({x:q.x,z:q.z,w,d,h:top,a:f.a,c:Math.cos(f.a),s:Math.sin(f.a)})}
  for(const s of [-1,1])put(s*(r.half-.2),(r.back+7.7)/2,.4,7.7-r.back,h)
  put(0,r.back+.2,2*r.half,.4,h)
  for(const q of l.pieces)put(q.x,q.z,q.w,q.d,q.t==='mirror'?2:q.t==='unit'?.45:1)
  return out
}

test('the rooms fit inside their houses; one walks in, about the shop and out of the same door',()=>{
  let tried=0,fit=0,walked=0
  const sized={}
  for(const q of street.filter(q=>Math.abs(q.x)<1200&&Math.abs(q.z)<1200)){
    const d=doorOf(q),{blocks}=around(d.x,d.z,90)
    tried++
    let f,r,size
    for(size of sizes){f=frameOf(d,size);r=fits(f,blocks.map(b=>({line:b.line,holes:b.holes,top:b.h})));if(r.ok)break}
    if(!r.ok)continue
    fit++;sized[size.half]=(sized[size.half]||0)+1
    const houses=r.houses.map(i=>blocks[i]),l=layout(q.shop,size)
    // Every point of the floor and every corner of the goods' furniture under those houses.
    for(const p of samples(f,.5))assert.ok(houses.some(b=>covers(b,p.x,p.z)),q.name+' floor in the house')
    for(const p of l.pieces)for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const w=f.world(p.x+u*p.w/2,p.z+v*p.d/2);assert.ok(houses.some(b=>covers(b,w.x,w.z)),q.name+' '+p.t+' in the house')
    }
    if(walked>=40)continue
    const nx=Math.sin(d.a),nz=Math.cos(d.a),solids=roomSolids(f,q.shop,size,r.h)
    const s={x:d.x+nx*3,z:d.z+nz*3}
    if(blocks.some(b=>inside(b,s.x,s.z,.4)))continue
    walked++
    // In from 3 m out on the pavement, straight at the door: into the room, past the doorway.
    const inn=walk(f,blocks,houses,solids,s.x,s.z,-nx,-nz,90),end=f.local(inn.at(-1).x,inn.at(-1).z)
    assert.ok(end.z<facade-2,q.name+' got in to '+end.z.toFixed(2))
    assert.equal(zone(f,inn.at(-1).x,inn.at(-1).z),'room')
    // To the till's middle and back to the door's line, then out.
    const [tx,tz]=[(l.till.x0+l.till.x1)/2,(l.till.z0+l.till.z1)/2]
    let p=inn.at(-1)
    const go=(lx,lz,steps)=>{const to=f.world(lx,lz),k=Math.hypot(to.x-p.x,to.z-p.z)||1;p=walk(f,blocks,houses,solids,p.x,p.z,(to.x-p.x)/k,(to.z-p.z)/k,steps).at(-1)}
    // Down the middle aisle to the till's row, then across to it.
    go(0,tz,Math.ceil(Math.abs(tz-f.local(p.x,p.z).z)/.08)+4);go(tx,tz,Math.ceil(Math.abs(tx)/.08)+4)
    const t=f.local(p.x,p.z);assert.ok(within(l.till,t.x,t.z)||Math.hypot(t.x-tx,t.z-tz)<.9,q.name+' reached the till '+t.x.toFixed(2)+','+t.z.toFixed(2))
    go(0,t.z,Math.ceil(Math.abs(t.x)/.08)+2)
    const out=walk(f,blocks,houses,solids,p.x,p.z,nx,nz,260),last=out.at(-1),o=f.local(last.x,last.z)
    assert.ok(o.z>facade+gap.strip&&Math.abs(o.x)<gap.half,q.name+' left at '+o.x.toFixed(2)+','+o.z.toFixed(2))
    assert.equal(zone(f,last.x,last.z),'')
    // Outside its own door: just past the doorway, of all the shops' doors this one is the nearest.
    const step=out.find(e=>f.local(e.x,e.z).z>facade+gap.strip+.2)
    const near=street.reduce((a,b)=>Math.hypot(b.door[0]-step.x,b.door[1]-step.z)<Math.hypot(a.door[0]-step.x,a.door[1]-step.z)?b:a)
    assert.equal(near.id,q.id,q.name+' came out at '+near.name)
  }
  assert.ok(tried>200,'tried '+tried)
  assert.ok(fit/tried>.3,'fit '+fit+'/'+tried+' '+JSON.stringify(sized))
  assert.ok(walked>=20,'walked '+walked)
})

test('the mall: the gallery stands in Kristiine keskus behind its walk-in porch, and one leaves by that door',()=>{
  const src=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))
  const e=parseLandmarks(src).find(q=>q.name==='Kristiine keskus'),porch=e.entrances.filter(q=>q.walkin)
  assert.equal(porch.length,1)
  const p=porch[0],D=2.4,W=p.w,d=doorOf(mall)
  assert.ok(mall&&mall.shop==='keskus'&&mall.name==='Kristiine keskus'&&keep.includes(mall.name))
  // The door is in front of the porch's glass, square to it.
  assert.ok(Math.hypot(d.x-(p.x+p.nx*(D+1.1)),d.z-(p.z+p.nz*(D+1.1)))<.02&&Math.abs(d.a-Math.atan2(p.nx,p.nz))<1e-3)
  const size=types.keskus.sizes[0],f=frameOf(d,size)
  const ves=[[-W/2,0],[W/2,0],[W/2,D],[-W/2,D],[-W/2,0]].map(([u,v])=>[p.x+p.tx*u+p.nx*v,p.z+p.tz*u+p.nz*v])
  const r=fits(f,[{line:e.outline,top:e.h},{line:ves,top:e.h}])
  assert.ok(r.ok,'the gallery inside the centre and its porch')
  assert.ok(7.7-size.back>40,'a gallery of 40 m or more')
  const l=layout('keskus',size)
  assert.ok(l.pieces.filter(q=>q.t==='unit').length>=8&&l.pieces.some(q=>q.t==='anchor'))
  // From inside the gallery straight out: through the porch's door, in front of this entrance and not the other.
  const blocks=[bounds({line:e.outline,h:e.h})],houses=[...blocks],solids=roomSolids(f,'keskus',size,7)
  // From the food hall's front down the gallery, round the planters, benches and the kiosk, and out.
  let at=f.world(2,-32)
  for(const [x,z] of [[2,-32],[2,5],[0,5],[0,12]]){
    const to=f.world(x,z),k=Math.hypot(to.x-at.x,to.z-at.z)||1
    at=walk(f,blocks,houses,solids,at.x,at.z,(to.x-at.x)/k,(to.z-at.z)/k,Math.ceil(k/.08)+2).at(-1)
  }
  const last=at,o=f.local(last.x,last.z)
  assert.ok(o.z>facade+gap.strip,'out of the gallery: '+o.z.toFixed(2))
  const other=e.entrances.find(q=>!q.walkin)
  assert.ok(Math.hypot(last.x-d.x,last.z-d.z)<Math.hypot(last.x-other.x,last.z-other.z))
  assert.ok(Math.hypot(last.x-d.x,last.z-d.z)<25)
})

test('the map lists the shops under Poed: the country list flags them',async()=>{
  const {country}=await import('../server/geo.mjs')
  const list=JSON.parse(gunzipSync(country)).places,flagged=list.filter(q=>q[3]===1)
  assert.ok(flagged.length>=shops.length,flagged.length+' flagged')
  assert.ok(flagged.some(q=>q[0]==='Kristiine keskus'))
  const src=readFileSync(new URL('../public/trip.js',import.meta.url),'utf8')
  assert.match(src,/shop\?\{kind:'shop',name,x,z,small:true\}/)
})
