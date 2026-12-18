// B1562: the animals at Lapitalu: buying (paid from the purse), feeding once a game day, yield by feeding, the barn in
// the evening, the layout beside the plot farm, the server store and handler, and where the products go.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {dayMs,cityEpoch} from '../public/clock.js'
import {kinds,dayOf,evening,paddock,barn,stall,stallSpot,troughAt,troughSpot,troughNear,stallAt,most,buy,count,reviveHerd,
  hungry,ready,yieldOf,inBarn,feed,collect,driveIn,next,label,herdText,gotText} from '../public/farm-animals-rules.js'
import {sets,bedAt,beds,postAt,postNear,bedNear,signAt,glass,world,middle,reach,freshSet,reviveSet} from '../public/farm-rules.js'
import {ingredients,recipes} from '../public/bake-rules.js'
import {goods} from '../public/cotton-rules.js'
import {farmStore} from '../server/farm.mjs'
import {farm as handler} from '../server/msg/farm.mjs'
import {moneyStore,start} from '../server/money.mjs'

const M=n=>n*dayMs/1440
// A moment at hh:mm on game day d (a game day starts at 06:00).
const at=(d,hh,mm=0)=>{const m=d*1440+360+((hh*60+mm-360)%1440+1440)%1440;return cityEpoch+M(m-720)}

test('B1562 game days run 06:00 to 06:00 and the evening is 20:00 to 05:00',()=>{
  assert.equal(dayOf(at(100,6)),100);assert.equal(dayOf(at(100,23)),100);assert.equal(dayOf(at(100,5,59)),100)
  assert.equal(dayOf(at(100,5,59)+M(1)),101)
  assert.ok(!evening(at(100,12)));assert.ok(evening(at(100,20)));assert.ok(evening(at(100,2)));assert.ok(!evening(at(100,5)))
})

test('B1562 the paddock, barn, troughs and stall stand beside the plot farm without touching it',()=>{
  const rects=[[paddock.x0,paddock.x1,paddock.z0,paddock.z1],[barn.x0,barn.x1,barn.z0,barn.z1],[stall.x-stall.d/2,stall.x+stall.d/2,stall.z-stall.w/2,stall.z+stall.w/2]]
  const old=[[glass.x0,glass.x1,glass.z0,glass.z1],[signAt.x-1.2,signAt.x+1.2,signAt.z-.1,signAt.z+.1]]
  for(let i=0;i<sets;i++){for(let k=0;k<beds;k++){const b=bedAt(i,k);old.push([b.x-b.w/2,b.x+b.w/2,b.z-b.d/2,b.z+b.d/2])}const q=postAt(i);old.push([q.x-.1,q.x+.1,q.z-.1,q.z+.1])}
  for(const [a0,a1,b0,b1] of rects){
    for(const [c0,c1,d0,d1] of old)assert.ok(a1<=c0||c1<=a0||b1<=d0||d1<=b0,'overlaps the plot farm')
    for(const [x,z] of [[a0,b0],[a1,b0],[a0,b1],[a1,b1]])assert.ok(Math.hypot(x,z)<24&&Math.hypot(x,z)<reach-5,'within the cleared ground and reach')
  }
  assert.equal(paddock.x1,barn.x0,'the barn closes the paddock\'s east side');assert.ok(barn.door.z-barn.door.w/2>barn.z0&&barn.door.z+barn.door.w/2<barn.z1)
  for(let i=0;i<sets;i++){
    const s=troughSpot(i)
    assert.equal(troughNear(s),i);assert.equal(postNear(s),-1,'not the post');assert.equal(bedNear(s),null,'not a bed')
    assert.ok(troughAt(i).z>paddock.z0&&s.z<paddock.z0,'the trough inside the fence, the player outside')
    for(let j=0;j<most;j++){const q=stallAt(i,j);assert.ok(q.x>barn.x0+.3&&q.x<barn.x1-.3&&q.z>barn.z0+.3&&q.z<barn.z1-.3)}
  }
  assert.equal(troughNear(stallSpot),-1);assert.ok(Math.hypot(stallSpot.x-stall.x,stallSpot.z-stall.z)<2.5)
  // South of the farm centre: well away from the barns and the farm track north of the yard.
  assert.ok(Math.hypot(...Object.values(world(0,paddock.z0)).map((v,k)=>v-[middle.x,middle.z][k]))<reach)
})

test('B1562 kinds: a cow gives milk, sheep wool every other day, hens eggs; milk and eggs are pantry ingredients',()=>{
  assert.deepEqual(Object.keys(kinds),['lehm','lammas','kana'])
  assert.ok(kinds.lehm.price>kinds.lammas.price&&kinds.lammas.price>kinds.kana.price)
  assert.ok(kinds.lehm.price+kinds.kana.price<=start,'a new player can buy a cow and a hen')
  assert.equal(kinds.lammas.every,2)
  assert.ok(ingredients.piim&&ingredients.munad);assert.ok(goods.vill&&!ingredients.vill,'wool is a stores good, for selling later')
  assert.ok(Object.values(recipes).filter(r=>r.need.piim&&r.need.munad||r.need.piim&&r.need.kartulid).length>=2)
})

test('B1562 buying: at most so many of each kind, starting hungry with nothing to collect today',()=>{
  const herd=[],t=at(10,9)
  assert.ok(buy(herd,'lehm',t));assert.ok(!buy(herd,'lehm',t),'one cow')
  for(let j=0;j<kinds.kana.most;j++)assert.ok(buy(herd,'kana',t))
  assert.ok(!buy(herd,'kana',t));assert.ok(!buy(herd,'hobune',t))
  assert.equal(count(herd,'kana'),kinds.kana.most)
  assert.ok(hungry(herd[0],t));assert.ok(!ready(herd[0],t))
  assert.equal(next(herd,t),'feed');assert.equal(label(herd,t),'Sööda loomi')
  assert.equal(herdText(herd),'1 lehm, 3 kana');assert.equal(next([],t),'none')
})

test('B1562 fed once a day the yield is full; unfed it is smaller but never nothing, and nothing is lost by waiting',()=>{
  const fed=[],none=[],t=at(20,8)
  buy(fed,'lehm',t);buy(fed,'kana',t);buy(none,'lehm',t);buy(none,'kana',t)
  assert.equal(feed(fed,t),2);assert.equal(feed(fed,t+M(60)),0,'once a game day')
  assert.equal(next(fed,t+M(60)),'wait');assert.ok(!hungry(fed[0],at(20,23)));assert.ok(hungry(fed[0],at(21,7)))
  assert.deepEqual(collect(fed,t+M(60)),[],'nothing the same day')
  const got=collect(fed,at(21,7))
  assert.deepEqual(got,[{k:'lehm',item:'piim',n:kinds.lehm.full},{k:'kana',item:'munad',n:kinds.kana.full}])
  assert.equal(gotText(got),'+3 piima, +2 mune')
  assert.deepEqual(collect(fed,at(21,9)),[],'once a day')
  // Never fed: a smaller yield, at least one; left for weeks it is still there, still the same.
  const small=collect(none,at(60,10))
  assert.ok(small.every(g=>g.n>=1&&g.n<kinds[g.k].full),JSON.stringify(small))
  // The sheep: sheared every other day; fed one of the two days gives less than fed both.
  const sheep=[];buy(sheep,'lammas',at(30,8));buy(sheep,'lammas',at(30,8))
  feed(sheep,at(30,9));assert.ok(!ready(sheep[0],at(31,9)));feed(sheep.slice(0,1),at(31,9))
  const wool=collect(sheep,at(32,9))
  assert.equal(wool[0].n,kinds.lammas.full);assert.ok(wool[1].n<kinds.lammas.full&&wool[1].n>=1)
  assert.equal(yieldOf({k:'lehm',meals:0}),Math.max(1,Math.round(kinds.lehm.full*.4)))
})

test('B1562 in the evening a fed animal goes into the barn by itself; the rest are driven in with E',()=>{
  const herd=[];buy(herd,'lehm',at(40,8));buy(herd,'kana',at(40,8))
  assert.equal(driveIn(herd,at(40,12)),0,'not by day')
  feed(herd.slice(0,1),at(40,12))
  assert.ok(!inBarn(herd[0],at(40,12)),'grazing by day')
  assert.ok(inBarn(herd[0],at(40,21)),'fed: in by itself');assert.ok(!inBarn(herd[1],at(40,21)))
  assert.equal(next(herd,at(40,21)),'feed','the hen still waits for its feed')
  assert.equal(driveIn(herd,at(40,21)),1);assert.ok(inBarn(herd[1],at(40,22)));assert.ok(inBarn(herd[1],at(40,4)),'all night')
  assert.ok(!inBarn(herd[1],at(41,8)),'out in the morning')
  const unfed=[];buy(unfed,'lammas',at(40,8))
  assert.equal(next(unfed,at(40,21)),'feed');feed(unfed,at(40,21));assert.equal(next(unfed,at(40,21)),'wait');assert.ok(inBarn(unfed[0],at(40,21)))
  const late=[];buy(late,'kana',at(40,8));feed(late,at(40,8));late[0].fed=39
  assert.equal(label(late,at(40,12)),'Sööda loomi')
})

test('B1562 a saved herd is cleaned when read back, and only a held set keeps animals',()=>{
  const ok={k:'kana',at:1,fed:2,meals:1,got:2,home:1}
  assert.deepEqual(reviveHerd([ok,{...ok,k:'karu'},{...ok,meals:-1},{...ok,fed:'x'},null,ok,ok,ok,{k:'lehm',at:1,fed:1,meals:99,got:1,home:1,x:5}]),
    [ok,ok,ok,{k:'lehm',at:1,fed:1,meals:9,got:1,home:1}])
  assert.deepEqual(reviveHerd('x'),[])
  assert.equal(reviveSet({who:'u',animals:[ok]}).animals.length,1);assert.deepEqual(reviveSet({animals:[ok]}).animals,[])
  assert.deepEqual(freshSet().animals,[])
})

test('B1562 the server sells animals from the purse, keeps them with the set and judges each step',()=>{
  const dir=mkdtempSync(join(tmpdir(),'animals-')),file=join(dir,'g.db')
  try{
    const money=moneyStore(':memory:',{}),t=at(50,9)
    money.open('uid-a','tab-aaaaaaaa',t);money.open('uid-b','tab-bbbbbbbb',t)
    let store=farmStore(file,money)
    assert.equal(store.act('uid-a','Mari',{buy:'lehm'},t).error,'Sul pole siin põllulappi')
    store.act('uid-a','Mari',{claim:0},t)
    const r=store.act('uid-a','Mari',{buy:'lehm'},t)
    assert.ok(r.ok);assert.equal(r.money.cash,start-kinds.lehm.price);assert.equal(money.state('uid-a',t).cash,start-kinds.lehm.price)
    assert.equal(store.act('uid-a','Mari',{buy:'lehm'},t).error,'Rohkem lehma ei mahu')
    assert.ok(store.act('uid-a','Mari',{buy:'kana'},t).ok)
    assert.equal(store.act('uid-a','Mari',{buy:'lammas'},t).error,'Raha ei jätku','€'+(start-kinds.lehm.price-kinds.kana.price)+' left')
    assert.equal(money.state('uid-a',t).cash,start-kinds.lehm.price-kinds.kana.price,'a refused buy takes nothing')
    assert.equal(store.act('uid-a','Mari',{buy:'karu'},t).error,'?')
    assert.equal(store.act('uid-a','Mari',{collect:true},t).error,'Seda ei saa praegu teha')
    assert.ok(store.act('uid-a','Mari',{feed:true},t).ok);assert.equal(store.act('uid-a','Mari',{feed:true},t).error,'Seda ei saa praegu teha')
    assert.equal(store.act('uid-a','Mari',{home:true},t).error,'Seda ei saa praegu teha','not by day')
    const v=store.view('uid-b',t)
    assert.deepEqual(v.sets[0].animals.map(a=>a.k),['lehm','kana'],'everyone sees them');assert.deepEqual(v.sets[1].animals,[])
    store.close()
    store=farmStore(file,money) // read back
    assert.equal(store.view('uid-a',t).sets[0].animals.length,2)
    store.skip(1440)
    const c=store.act('uid-a','Mari',{collect:true},t)
    assert.deepEqual(c.goods,[{k:'lehm',item:'piim',n:kinds.lehm.full},{k:'kana',item:'munad',n:kinds.kana.full}])
    assert.ok(store.act('uid-a','Mari',{till:0},t).ok,'the beds still work')
    assert.ok(store.act('uid-a','Mari',{release:true},t).ok);assert.deepEqual(store.view('uid-a',t).sets[0].animals,[])
    store.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('B1562 the handler: the yield to the sender only, the new cash to the buyer\'s tabs, the herd to everyone',()=>{
  const now=at(70,10),money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money),sent=[]
  const me={money:{tab:'tab-aaaaaaaa'}},other={money:{tab:'tab-bbbbbbbb'}}
  money.open('uid-a',me.money.tab,now);money.open('uid-b',other.money.tab,now)
  const peers=new Map([[me,{id:1,uid:'uid-a',room:'city'}],[other,{id:2,uid:'uid-b',room:'city'}]])
  const w={farm,money,peers,send:(s,m)=>sent.push([s,m]),testClock:true}
  const p={uid:'uid-a',name:'Mari',room:'city',...world(0,5)},c={}
  const to=(s,f)=>sent.filter(([q,m])=>q===s&&m[f]).map(([,m])=>m[f])
  let n=now
  const go=o=>{n+=300;handler.farm({farm:o},{s:me,p,now:n,c,w})}
  go({claim:2});go({buy:'kana'})
  assert.equal(to(me,'money').at(-1).cash,start-kinds.kana.price);assert.equal(to(other,'money').length,0)
  assert.equal(to(other,'farm').at(-1).sets[2].animals.length,1)
  go({buy:'x'.repeat(30)});assert.equal(farm.state()[2].animals.length,1)
  go({feed:true});go({skip:1440});sent.length=0;go({collect:true})
  assert.deepEqual(to(me,'farm').at(-1).goods,[{k:'kana',item:'munad',n:kinds.kana.full}])
  assert.ok(!to(other,'farm').some(m=>m.goods),'the eggs are the sender\'s')
})
