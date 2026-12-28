// B2075: bought furniture: what it costs, whose it is and where it stands. No order of actions makes money or a piece.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {catalog} from '../public/plugins/home/items.js'
import {prices} from '../public/plugins/home/prices.js'
import {priceOf,classOf,classes,saleOf,back,countPaid,backed} from '../public/plugins/home/price-rules.js'
import {fresh,wire,snap,canPlace,readLayout,limitOf} from '../public/plugins/home/layout.js'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'
import {piecesStore,placeOf,flatPlace} from '../server/pieces.mjs'
import {estateStore} from '../server/estate.mjs'
import {apartments} from '../server/apartment.mjs'
import {moneyStore} from '../server/money.mjs'

const paidKeys=Object.keys(catalog).filter(priceOf),floorOnes=paidKeys.filter(t=>catalog[t].at==='floor'&&priceOf(t)<200)
const rolls=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
let n=0;const key=()=>'key-0000-'+(++n)
const layoutOf=(keys,aside=[])=>({...fresh(),items:keys,aside:aside.map(t=>({t,r:0,x:0,z:0,...['wall','top'].includes(catalog[t].at)?{y:1}:{}}))})
const purse=st=>st.cash+(st.bank?.balance||0)
const dirs=[];process.on('exit',()=>{for(const d of dirs)rmSync(d,{recursive:true,force:true})})
function world(){
  const dir=mkdtempSync(join(existsSync('/dev/shm')?'/dev/shm':tmpdir(),'touks-')),file=join(dir,'g.db'),money=moneyStore(file,{},true),pieces=piecesStore(file,money),flats=apartments(':memory:');flats.with(pieces)
  dirs.push(dir);return {file,money,pieces,flats,homes:estateStore(file,money,pieces)}
}
const give=(w,who,sum,now)=>{w.money.open(who,'tab-pieces01',now);assert.ok(w.money.bank(who,'tab-pieces01',1,{choose:'kalev'},now).result.ok);assert.ok(w.money.adjust(who,sum,now,'cash','card'))}

test('the price table: only things there are, three classes that do not overlap, and what players had is free',()=>{
  assert.deepEqual(Object.keys(prices),['odav','tavaline','luksus'])
  for(const [cls,list] of Object.entries(prices))for(const [t,p] of Object.entries(list)){assert.ok(catalog[t],t);assert.ok(Number.isSafeInteger(p)&&p>0,t);assert.equal(classOf(t),cls);assert.ok(classes[cls])}
  const all=Object.values(prices).flatMap(l=>Object.keys(l));assert.equal(new Set(all).size,all.length)
  const ends=Object.values(prices).map(l=>[Math.min(...Object.values(l)),Math.max(...Object.values(l))]);assert.ok(ends[0][1]<ends[1][0]&&ends[1][1]<ends[2][0])
  const before=['sofa','armchair','bed','table','cafe','dining','glass','low','trestle','side','chair','counter','stove','fridge','tv','lamp','plant','rug','shelf','desk','wardrobe','picture','mirror','walltv','wallshelf','pendant','hangplant','tablelamp','pottedplant','books','laptop','mug']
  for(const t of before)assert.equal(priceOf(t),0,t)
  for(const t of Object.keys(catalog))if(!before.includes(t))assert.ok(priceOf(t)>0,t+' has no price')
})
test('buying: once for a key, at the price seen, never without the money; back in full for ten minutes, then half',()=>{
  const w=world(),now=1e12;give(w,'a',500,now);const start=purse(w.money.state('a',now)),k=key()
  assert.ok(w.pieces.buy('a','sofa',key(),0,now).error,'free things are not sold');assert.ok(w.pieces.buy('a','kamin',key(),5,now).error);assert.ok(w.pieces.buy('a','__proto__',key(),5,now).error)
  assert.match(w.pieces.buy('a','toaster',key(),1,now).error,/Hind on muutunud/);assert.ok(w.pieces.buy('a','goldscooter',key(),1500,now).error)
  const one=w.pieces.buy('a','toaster',k,15,now);assert.ok(one.id);assert.equal(purse(w.money.state('a',now)),start-15)
  assert.deepEqual(w.pieces.buy('a','toaster',k,15,now),{id:one.id,item:'toaster',money:null});assert.equal(purse(w.money.state('a',now)),start-15)
  assert.ok(w.pieces.sell('b',one.id,0,now).error,'not another player’s')
  assert.equal(w.pieces.sell('a',one.id,15,now+back-1).got,15);assert.equal(purse(w.money.state('a',now)),start)
  assert.ok(w.pieces.sell('a',one.id,0,now).error,'sold once');assert.ok(w.pieces.buy('a','toaster',k,15,now).error,'and its message does not buy again')
  const two=w.pieces.buy('a','toaster',key(),15,now);assert.match(w.pieces.sell('a',two.id,15,now+back).error,/7 €/);assert.equal(w.pieces.sell('a',two.id,7,now+back).got,7)
  assert.equal(purse(w.money.state('a',now)),start-8)
})
test('a piece stands in one home at a time, comes back to the store room, and is not sold while it stands',()=>{
  const w=world(),now=1e12,[h1,h2]=listings;give(w,'a',h1.price+h2.price+1000,now)
  for(const h of [h1,h2])assert.equal(w.homes.buy('a',h.id,now).error,undefined)
  const {id}=w.pieces.buy('a','fireplace',key(),450,now),rm=roomOf(h1),at=(()=>{for(let x=-3;x<4;x+=.5)for(let z=-3;z<4;z+=.5){const q=snap('fireplace',0,x,z,rm);if(canPlace(q,[],rm))return q}})()
  assert.deepEqual(w.homes.save('a',h1.id,wire(layoutOf([at,])),now).error,undefined)
  assert.ok(w.pieces.sell('a',id,0,now).error);assert.deepEqual(w.pieces.free('a'),[])
  const two=w.homes.save('a',h2.id,wire(layoutOf([],['fireplace'])),now);assert.deepEqual(two.lack,['fireplace']);assert.equal(countPaid(readLayout(w.homes.view('a').layouts[h2.id],roomOf(h2))).fireplace,undefined)
  assert.ok(countPaid(readLayout(w.homes.view('a').layouts[h1.id],rm)).fireplace)
  assert.ok(w.homes.save('a',h1.id,wire(layoutOf([at],['fireplace'])),now).error,'one is not two')
  // An older release saves only its own part: the bought things stay where they are.
  const {more,...old}=wire(layoutOf([at]));assert.equal(w.homes.save('a',h1.id,old,now).error,undefined);assert.equal(w.pieces.free('a').length,0)
  assert.ok(countPaid(readLayout(w.homes.view('a').layouts[h1.id],rm)).fireplace)
  assert.equal(w.homes.save('a',h1.id,wire(layoutOf([])),now).error,undefined);assert.equal(w.pieces.free('a').length,1)
  assert.equal(w.homes.save('a',h2.id,wire(layoutOf([],['fireplace'])),now).error,undefined);assert.equal(w.pieces.all('a')[0].place,placeOf('a',h2.id))
})
test('a layout on the file with a bought thing nobody paid for shows without it',()=>{
  const v=wire(layoutOf([snap('piano',0,2,-3)],['moose']));assert.deepEqual(countPaid(readLayout(backed(v,{}))),{});assert.deepEqual(countPaid(readLayout(backed(v,{moose:1}))),{moose:1});assert.equal(backed(v,{moose:1,piano:1}),v)
})
test('any order of actions, two players, their homes and a flat they share: money and pieces never grow',()=>{
  for(let seed=1;seed<=4;seed++){
    const w=world(),roll=rolls(seed*7919),pick=l=>l[Math.floor(roll()*l.length)];let now=1e12
    const small=[...listings].sort((a,b)=>a.price-b.price),mine={a:[small[0],small[1]],b:[small[2]]},keys={a:[],b:[]}
    for(const who of ['a','b']){{give(w,who,2000,now);assert.ok(w.money.adjust(who,1500,now,'bank','card'))};for(const h of mine[who])assert.equal(w.homes.buy(who,h.id,now).error,undefined)}
    assert.ok(!w.flats.buy('K'.repeat(43),now).error)
    const rowsOf=()=>[...w.pieces.all('a').map(r=>['a',r]),...w.pieces.all('b').map(r=>['b',r])]
    const money=()=>purse(w.money.state('a',now))+purse(w.money.state('b',now)),worth=()=>rowsOf().reduce((s,[,r])=>s+saleOf(r.paid,r.at,now),0)
    let start=money(),wealth=start,most=0
    for(let step=0;step<600;step++){
      const who=pick(['a','b']),op=roll(),before=rowsOf().length
      if(op<.3){
        const again=keys[who].length&&roll()<.25?pick(keys[who]):null,t=again?again[1]:pick(floorOnes),k=again?again[0]:key(),r=w.pieces.buy(who,t,k,priceOf(t),now,roll()<.3)
        if(!again&&!r.error)keys[who].push([k,t]);if(again)assert.equal(rowsOf().length,before)
      }else if(op<.45){
        const r=pick(rowsOf());if(r){const got=w.pieces.sell(pick(['a','b']),r[1].id,pick([0,0,r[1].paid]),now);if(got.got)assert.ok(got.got<=r[1].paid)}
      }else if(op<.9){
        // A page's save: some of what the player has, sometimes one too many, sometimes from an older release.
        const h=pick([...mine[who],null]),place=h?placeOf(who,h.id):flatPlace('K'.repeat(43)),have=[...w.pieces.free(who).map(r=>r.item),...Object.entries(w.pieces.placed(place)).flatMap(([t,k])=>Array(k).fill(t))].filter(()=>roll()<.7)
        if(roll()<.2)have.push(pick(floorOnes))
        const rm=h?roomOf(h):undefined,items=[],aside=[]
        for(const t of have){const q=snap(t,0,(roll()-.5)*8,(roll()-.5)*8,rm);if(roll()<.7&&items.length<limitOf(rm)&&canPlace(q,items,rm))items.push(q);else aside.push(t)}
        const v=wire(layoutOf(items,aside));if(roll()<.15)delete v.more
        h?w.homes.save(who,h.id,v,now):w.flats.save('K'.repeat(43),v,now,who)
      }else{const m=money(),v=worth();now+=pick([1000,back/2,back*2]);assert.ok(worth()<=v);const bankInterest=money()-m;start+=bankInterest;wealth+=bankInterest}
      const all=rowsOf();most=Math.max(most,all.length)
      const next=money()+worth();assert.ok(next<=wealth,'seed '+seed+' step '+step+': '+wealth+' → '+next);wealth=next
      assert.ok(money()+all.reduce((s,[,r])=>s+r.paid,0)<=start)
      // What stands somewhere is exactly what is tied to that place.
      for(const [q,h] of [['a',mine.a[0]],['a',mine.a[1]],['b',mine.b[0]]])assert.deepEqual(Object.entries(countPaid(readLayout(w.homes.view(q).layouts[h.id],roomOf(h)))).sort(),Object.entries(w.pieces.placed(placeOf(q,h.id))).sort())
      assert.deepEqual(Object.entries(countPaid(w.flats.get('K'.repeat(43)))).sort(),Object.entries(w.pieces.placed(flatPlace('K'.repeat(43)))).sort())
    }
    assert.ok(most>10,'enough was bought: '+most)
  }
})
test('two servers on one file (a deploy) and a restart: the same pieces, one purchase for a key',()=>{
  const w=world(),now=1e12,k=key();give(w,'a',300,now)
  const twin=piecesStore(w.file,w.money),one=w.pieces.buy('a','cuckoo',k,75,now);assert.equal(twin.buy('a','cuckoo',k,75,now).id,one.id)
  assert.equal(twin.sell('a',one.id,75,now).got,75);assert.ok(w.pieces.sell('a',one.id,0,now).error);assert.ok(w.pieces.buy('a','cuckoo',k,75,now).error)
  const db=new DatabaseSync(w.file);assert.equal(db.prepare('SELECT count(*) n FROM pieces').get().n,0);assert.equal(db.prepare('SELECT count(*) n FROM pieces_sold').get().n,1)
})
