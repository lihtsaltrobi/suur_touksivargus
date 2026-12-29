// B2068: furnishing from inside the room: the rules of placing, what is kept and sent, and the aim.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {catalog,room,limitOf,maxItems,topItems,snap,snapFine,hang,facesOf,whyNot,canPlace,onIt,carried,doorSpot,wire,posted,readLayout,validLayout,fresh,high,lift,angle} from '../public/plugins/home/layout.js'
import {find,kinds,pictureKey} from '../public/plugins/home/items.js'
import {spot,look,pointed,offer,facing,onMe} from '../public/plugins/home/furnish.js'
import {pieces} from '../public/furniture-rules.js'
import {priceOf} from '../public/plugins/home/price-rules.js'
import {homePieces} from '../public/home-pieces.js'
import {listings,roomOf,starter} from '../public/plugins/maakler/rules.js'
import {estateStore} from '../server/estate.mjs'
import {moneyStore} from '../server/money.mjs'

const old=Object.keys(catalog).slice(0,21),flat=(more={})=>({...fresh(),...more})
// A random but always the same row of numbers.
const rolls=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
const fill=(rm,most,list,seed=7)=>{
  const items=[],roll=rolls(seed),W=rm.width,D=rm.depth
  for(let n=0;n<20000&&items.length<most;n++){
    const t=list[Math.floor(roll()*list.length)],c=catalog[t];let q
    if(c.at==='wall'){const f=facesOf(rm)[Math.floor(roll()*facesOf(rm).length)];q=hang(t,f,f.lo+roll()*(f.hi-f.lo),.5+roll()*1.8,.1)}
    else if(c.at==='top'){const h=items.filter(o=>catalog[o.t].top);if(!h.length)continue;const o=h[Math.floor(roll()*h.length)];q={t,r:Math.floor(roll()*4),x:o.x,z:o.z,y:Math.round((lift(o)+catalog[o.t].top)*1000)/1000}}
    else q=n%2?snap(t,Math.floor(roll()*4),(roll()-.5)*W,(roll()-.5)*D,rm):snapFine(t,Math.floor(roll()*4),Math.floor(roll()*6),(roll()-.5)*W,(roll()-.5)*D,.1,rm)
    if(canPlace(q,items,rm))items.push(q)
  }
  return items
}
const grid=(rm,most,seed)=>{const items=[],roll=rolls(seed);for(let n=0;n<9000&&items.length<most;n++){const q=snap(old[Math.floor(roll()*21)],Math.floor(roll()*4),(roll()-.5)*rm.width,(roll()-.5)*rm.depth,rm);if(canPlace(q,items,rm))items.push(q)}return items}

test('the item table: every line is whole, has a kind, a model and its picture',()=>{
  const index=JSON.parse(readFileSync(new URL('../dev/item-photos.json',import.meta.url)))
  for(const [t,c] of Object.entries(catalog)){
    assert.match(t,/^[a-z][a-z0-9-]{0,23}$/i,t)
    assert.ok(c.name&&kinds[c.kind]&&c.w>0&&c.d>0,t);assert.ok(['floor','wall','ceiling','top'].includes(c.at),t+' '+c.at)
    assert.ok(c.parts||pieces[c.piece||t]||homePieces[c.piece||t],t+' has no model')
    assert.ok(existsSync(new URL('../public/items/'+t+'.webp',import.meta.url))&&index[t]===pictureKey(t),t+': node dev/item-photos.mjs')
  }
  assert.equal(new Set(Object.values(catalog).map(c=>c.name)).size,Object.keys(catalog).length,'two items with one name')
})
test('the search finds without the dots and in the kind chosen',()=>{
  assert.deepEqual(find('','kulmkapp'),['fridge','retrofridge','slimfridge','steelfridge']);assert.deepEqual(find('','KÜLMkapp PIPAR'),['retrofridge'])
  assert.equal(find('','').length,Object.keys(catalog).length);assert.deepEqual(find('','olematu'),[])
  for(const k of Object.keys(kinds)){const l=find(k,'');assert.ok(l.length,k);assert.ok(l.every(t=>catalog[t].kind===k))}
})
test('the limit: 60 in a small home, more with the floor, 200 at most',()=>{
  assert.equal(limitOf({width:6,depth:5}),maxItems)
  for(const l of listings){const n=limitOf(roomOf(l));assert.ok(n>=maxItems&&n<=topItems,l.id)}
  assert.equal(limitOf({width:30,depth:30}),topItems)
})
test('old furniture: every home as it was, byte for byte, the full ones too',()=>{
  for(const l of listings.filter(l=>!l.house)){
    const rm=roomOf(l)
    for(const layout of [starter(l),flat({items:grid(rm,maxItems,l.w*l.d)})]){
      const kept=JSON.parse(JSON.stringify(layout)),read=readLayout(kept,rm)
      assert.deepEqual(read.items,layout.items.map(o=>({...o,r:o.r||0})));assert.equal(read.aside,undefined,l.id)
      const w=wire(read);assert.equal(w.more,null);assert.equal('more' in posted(read),false)
      assert.deepEqual(w.items,read.items)
    }
  }
})
test('one bad item is set aside, the rest stand, and nothing is lost on the way',()=>{
  const good=snap('sofa',0,0,-3),v=flat({items:[good,{...good},{t:'futureThing',r:1,x:1,z:1},snap('lamp',0,4,-4)]})
  const r=readLayout(v);assert.deepEqual(r.items.map(o=>o.t),['sofa','lamp']);assert.deepEqual(r.aside.map(o=>o.t),['sofa','futureThing'])
  assert.equal(validLayout(v),null,'from the network: refused as a whole')
  const again=readLayout(JSON.parse(JSON.stringify(wire(r))));assert.deepEqual(again,r)
  assert.deepEqual(validLayout(wire(r)),r,'and it can be saved with what is aside')
  for(const bad of [null,5,{},{items:5},flat({items:[null,3,'x',{t:'__proto__'},{t:'sofa',x:NaN,z:0}]})])assert.doesNotThrow(()=>readLayout(bad))
})
test('new furniture goes through the store; an older release reads and writes its part without losing the rest',()=>{
  const file=join(mkdtempSync(join(tmpdir(),'touks-')),'e.db'),money=moneyStore(':memory:',{},true);let homes=estateStore(file,money),now=Date.now()
  const l=listings.filter(l=>!l.house).reduce((a,b)=>a.w*a.d>b.w*b.d?a:b),rm=roomOf(l)
  homes.close();const raw=new DatabaseSync(file)
  raw.prepare('INSERT INTO estate(who,home,price,layout,bought) VALUES(?,?,1,?,?)').run('a',l.id,JSON.stringify(starter(l)),now);raw.close()
  homes=estateStore(file,money)
  const items=fill(rm,limitOf(rm),Object.keys(catalog).filter(t=>!priceOf(t))),layout=flat({items});assert.ok(items.length>maxItems)
  const said=JSON.stringify({estate:{save:{id:l.id,layout:wire(layout)}}});assert.ok(said.length<15000,'the message is '+said.length)
  assert.equal(homes.save('a',l.id,wire(layout),now).error,undefined)
  const sorted=q=>q.map(o=>JSON.stringify([o.t,o.x,o.z,o.r||0,o.a||0,o.y??null])).sort()
  assert.deepEqual(sorted(readLayout(homes.view('a').layouts[l.id],rm).items),sorted(items))
  // What the older release sees: its own 21 kinds on the half-metre grid, 60 at most, and it takes them all.
  const db=new DatabaseSync(file),part=JSON.parse(db.prepare('SELECT layout FROM estate').get().layout)
  assert.ok(part.items.length<=60);assert.equal('more' in part,false)
  for(const [i,o] of part.items.entries()){assert.deepEqual(Object.keys(o),['t','r','x','z']);assert.ok(old.includes(o.t));assert.deepEqual(snap(o.t,o.r,o.x,o.z,rm),o);assert.ok(canPlace(o,part.items.slice(0,i),rm))}
  // It moves one of them and writes only its own column; then this release is back.
  part.items.pop();db.prepare('UPDATE estate SET layout=?').run(JSON.stringify(part));db.close();homes.close()
  homes=estateStore(file,money)
  const back=readLayout(homes.view('a').layouts[l.id],rm);assert.equal(back.items.length+(back.aside?.length||0),items.length-1)
  // A page from before the release says nothing of more: that stays too.
  const {more,...page}=wire(back);assert.ok(more);assert.equal(homes.save('a',l.id,page,now).error,undefined)
  assert.equal(readLayout(homes.view('a').layouts[l.id],rm).items.length,back.items.length)
  // Too many, a stranger's home, a thing in the air: refused.
  assert.ok(homes.save('b',l.id,wire(layout),now).error)
  assert.ok(homes.save('a',l.id,wire(flat({items:[{t:'mug',r:0,x:0,z:-2,y:1}]})),now).error)
  assert.ok(homes.save('a',l.id,{...wire(layout),more:{i:Array(400).fill(['rug',0,0,0,0])}},now).error)
  homes.close();money.close()
})
test('walls, ceiling and tables: where each thing goes and where not',()=>{
  const back=facesOf(room).find(f=>f.r===0),side=facesOf(room).find(f=>f.r===1),p=hang('picture',back,0,1.4)
  assert.equal(whyNot(p,[]),'');assert.equal(whyNot(hang('picture',back,3,1.4),[]),'Aken on ees');assert.equal(whyNot(hang('picture',side,0,1.4),[]),'')
  assert.equal(whyNot({...p,z:p.z+.5},[]),'See käib seinale');assert.equal(whyNot(hang('picture',back,0,1.4),[p]),'Teine ese on ees')
  // Over the sofa hangs a picture; in a wardrobe it does not.
  const sofa=snap('sofa',0,p.x,-5);assert.equal(whyNot(hang('picture',back,0,1.6),[sofa]),'')
  assert.equal(whyNot(hang('picture',back,0,1.4),[snap('wardrobe',0,0,-5)]),'Teine ese on ees')
  const table=snap('table',0,0,0),y=catalog.table.top,mug={t:'mug',r:0,x:table.x,z:table.z,y}
  assert.equal(whyNot(mug,[table]),'');assert.ok(whyNot(mug,[]));assert.ok(whyNot({...mug,x:table.x+3},[table]))
  assert.deepEqual(onIt(table,[table,mug]),[mug])
  const to={...snap('table',1,3,1)},there=carried(mug,table,to);assert.equal(whyNot(there,[to]),'');assert.equal(there.r,1)
  assert.equal(whyNot({t:'pendant',r:0,x:0,z:0},[table,mug]),'','a lamp over the table')
  const terrace=listings.filter(l=>!l.house).map(roomOf).find(r=>r.plan?.terrace);if(terrace){const z=terrace.plan.zones.find(q=>q.kind==='terrass');assert.equal(whyNot({t:'pendant',r:0,x:z.x,z:z.z},[],terrace),'Siin ei ole lage')}
})
test('a door is always left on the front wall',()=>{
  const f=facesOf(room).find(q=>q.front),items=[]
  for(let u=f.lo;u<=f.hi;u+=.1){const q=hang('mirror',f,u,.3,.1);if(!whyNot(q,items))items.push(q)}
  assert.ok(items.length>3);assert.notEqual(doorSpot(items),null)
})
test('the aim: what one looks at is where it goes',()=>{
  const eye={x:0,y:1.7,z:3},to=(x,y,z)=>{const d=Math.hypot(x-eye.x,y-eye.y,z-eye.z);return {x:(x-eye.x)/d,y:(y-eye.y)/d,z:(z-eye.z)/d}},me={x:0,z:3.4,a:0}
  look(eye,to(1,0,-1),0,room);assert.ok(Math.abs(spot.x-1)<1e-6&&Math.abs(spot.z+1)<1e-6&&!spot.face)
  let q=offer({t:'chair',r:0,a:0},eye,to(1,0,0),0,me,false,[],room);assert.equal(whyNot(q,[]),'')
  look(eye,to(0,1.5,-5),0,room);assert.equal(spot.face?.r,0)
  q=offer({t:'picture',r:0,a:0},eye,to(0,1.5,-5),0,me,false,[],room);assert.equal(whyNot(q,[]),'')
  const table=snap('table',0,0,-.5),w=to(table.x,catalog.table.top,table.z);look(eye,w,0,room)
  q=offer({t:'mug',r:0,a:0},eye,w,0,me,false,[table],room);assert.equal(whyNot(q,[table]),'')
  assert.equal(pointed(eye,w,0,spot.far,[snap('sofa',0,4,-4),table]),1);assert.equal(pointed(eye,to(-5,1,0),0,9,[table]),-1)
  assert.ok(onMe(snap('table',0,0,3.4),me));assert.equal(onMe({t:'rug',r:0,x:0,z:3.4},me),false)
  for(const a of [0,1.57,3.14,-1.57])assert.ok([0,1,2,3].includes(facing(a)))
})
