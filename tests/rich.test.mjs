// B2227: the list of the rich: what each kind of property is worth is what its sale pays, asking changes nothing, and the list itself: order,
// places and sums of the last issue, restarts, who has been long away, stories, and nothing in it of who is behind a name.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore,start} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'
import {piecesStore} from '../server/pieces.mjs'
import {estateStore} from '../server/estate.mjs'
import {rentStore} from '../server/rent.mjs'
import {autodStore} from '../server/autod.mjs'
import {businessStore} from '../server/business.mjs'
import {projectStore} from '../server/project.mjs'
import {dealStore} from '../server/deals.mjs'
import {goodsStore} from '../server/goods.mjs' // B2255
import {haulKeeper} from '../server/haul.mjs'
import {chipStore} from '../server/casino-chips.mjs'
import {fameStore} from '../server/fame.mjs'
import {netWorth} from '../server/net-worth.mjs'
import {richStore,every,DAY} from '../server/rich.mjs'
import {storyOf,fieldsOf} from '../server/rich-stories.mjs'
import {richField} from '../server/msg/rich.mjs'
import {catalogue,colors} from '../public/autod-rules.js'
import {priceOf} from '../public/plugins/home/price-rules.js'
import {rates,hall} from '../public/business-rules.js'
import {kinds as projects} from '../public/project-rules.js'
import * as C from '../public/haul-career-rules.js'
import {long,moved,percent,euro} from '../public/rich-rules.js'

let T0=Date.UTC(2027,2,1,8),dirs=[],shut=[],mari='mariMARI0001',jaan='jaanJAAN0002',liis='liisLIIS0003',peep='peepPEEP0004'
after(()=>{for(const s of shut)try{s.close()}catch{};for(const d of dirs)rmSync(d,{recursive:true,force:true})})
let marks=0
const key=()=>'rich-test-'+String(++marks).padStart(4,'0')
function world(){
  const dir=mkdtempSync(join(tmpdir(),'touks-rich-')),file=join(dir,'g.db');dirs.push(dir)
  const money=moneyStore(file,{},true,{now:T0-8*DAY}),pieces=piecesStore(file,money),homes=estateStore(file,money,pieces),cars=autodStore(file,money)
  const s={money,pieces,homes,cars,bourse:investStore(money,{now:T0}),rents:rentStore(money,homes,pieces,{luck:()=>.37}),firms:businessStore(money,{luck:()=>.5}),projects:projectStore(money,{luck:()=>.9}),
    deals:dealStore(money,{luck:()=>.9,seed:()=>7}),hauls:haulKeeper(file),fame:fameStore(file)}
  shut.push(s.cars,s.hauls,s.fame,money)
  const rich=(who,n)=>{money.open(who,'tab-aaaaaaa1',T0);money.adjust(who,n-start,T0)}
  s.goods=goodsStore(money,{firms:s.firms}) // B2255
  const wrecks=new Set(),of=netWorth(s,{wrecked:id=>wrecks.has(id)})
  const all=(who,now=T0)=>{const st=money.state(who,now);return st.cash+st.bank.balance}
  return {...s,file,rich,of,all,wrecks}
}
// Every row of every table.
const print=w=>{
  const h=createHash('sha256'),{db}=w.money
  for(const {name} of db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all())h.update(name+JSON.stringify(db.prepare('SELECT * FROM "'+name+'"').all()))
  return h.digest('hex')
}
// kind of who's is worth just what selling it brings.
function same(w,kind,sell,now=T0){
  const before=w.of(mari,now),had=w.all(mari,now);assert.ok(before.v[kind]>0,kind+' is worth something')
  const r=sell();assert.ok(!r?.error,kind+': '+r?.error)
  assert.equal(w.all(mari,now)-had,before.v[kind],kind);assert.equal(w.of(mari,now).v[kind],0,kind+' is gone');assert.equal(w.of(mari,now).total,before.total)
}

test('money: pocket, account, deposits and chips add up, a loan is taken off',()=>{
  const w=world();w.rich(mari,5000);let q=0
  assert.equal(w.money.bank(mari,'tab-aaaaaaa1',++q,{choose:'kalev'},T0).result.ok,true)
  assert.ok(w.money.bank(mari,'tab-aaaaaaa1',++q,{deposit:3000},T0).result.ok)
  assert.ok(w.money.bank(mari,'tab-aaaaaaa1',++q,{term:{n:1000,hours:24}},T0).result.ok)
  const risk=w.money.bank(mari,'tab-aaaaaaa1',++q,{risk:{n:1000,id:'julge'}},T0).result;assert.ok(risk.ok,JSON.stringify(risk))
  const {v,total}=w.of(mari,T0),st=w.money.state(mari,T0)
  assert.equal(v.cash,st.cash);assert.equal(v.bank,st.bank.balance);assert.equal(v.terms,2000);assert.equal(total,v.cash+v.bank+v.terms)
  assert.ok(w.money.bank(mari,'tab-aaaaaaa1',++q,{borrow:200},T0).result.ok)
  const l=w.of(mari,T0);assert.equal(l.v.loan,200);assert.equal(l.v.bank,v.bank+200);assert.equal(l.total,total)
  const chips=chipStore(w.money);shut.push({close(){}});const r=chips.buy(mari,'op-aaaaaaaa',100,'cash',T0);assert.ok(r.ok!==false,JSON.stringify(r))
  const c=w.of(mari,T0);assert.equal(c.v.cash,v.cash);assert.equal(c.total,total)
})
test('shares: what the sale of each pays',()=>{
  const w=world();w.rich(mari,50000);const now=T0,b=w.bourse,cents=id=>b.market.price(id)
  assert.ok(b.buyShare(mari,'KRAAN',300,now,cents('KRAAN'),'cash').text);assert.ok(b.buyShare(mari,'KRINGEL',200,now,cents('KRINGEL'),'cash').text)
  const fund=b.view(mari,now,true).more.fund.cents;assert.ok(b.more.fundTrade(mari,'buy',5,fund,'cash',key(),now).text)
  same(w,'shares',()=>{for(const [id,n] of [['KRAAN',300],['KRINGEL',200]]){const r=b.sellShare(mari,id,n,now,cents(id));if(r.error)return r}return b.more.fundTrade(mari,'sell',5,b.view(mari,now,true).more.fund.cents,'cash',key(),now)})
  // Euros that wait for a price are still one's own; a bond is worth what was lent.
  const t=w.of(mari,now).total;assert.ok(!b.orders.place(mari,'KRAAN','buy',10,Math.floor(cents('KRAAN')*.5),now,'cash').error);assert.equal(w.of(mari,now).total,t)
})
test('homes and furniture: the sale at once, and the shop',()=>{
  const w=world();w.rich(mari,60000)
  for(const [i,id] of ['paide','ehitajate'].entries())assert.ok(!w.homes.buy(mari,id,T0+i).error,id)
  const now=T0+3*DAY,bare=w.of(mari,now),r=w.pieces.buy(mari,'cornersofa',key(),priceOf('cornersofa'),now);assert.ok(!r.error,r.error)
  assert.equal(bare.homes,2);assert.equal(bare.v.homes,w.rents.view(mari,now).homes.reduce((n,h)=>n+h.sale.now,0))
  const had=w.of(mari,now);assert.ok(had.v.homes>bare.v.homes,'the sofa counts')
  let was=w.all(mari,now);const sofa=w.pieces.all(mari)[0],sold=w.pieces.sell(mari,sofa.id,0,now);assert.ok(!sold.error,sold.error)
  assert.equal(w.all(mari,now)-was,had.v.homes-bare.v.homes,'what the shop gave for the sofa')
  // Let a second home go: the euros and what is left in the till.
  was=w.all(mari,now);const lived=w.rents.view(mari,now),h=lived.homes.find(h=>h.id!==lived.live)
  const q=w.rents.act(mari,'sell',{home:h.id,least:h.sale.now,sure:true},key(),now);assert.ok(!q.error,q.error)
  assert.equal(w.all(mari,now)-was,h.sale.now);const end=w.of(mari,now);assert.equal(end.homes,1);assert.equal(end.total,had.total,'a sale changes the kind, not the sum')
})
test('cars: a part of the price, a wreck less its recovery; a lorry less what is owed',()=>{
  const w=world();w.rich(mari,90000);const a=catalogue[0],b=catalogue.at(-1)
  for(const c of [a,b]){const r=w.cars.buy(mari,c.type,colors[0],T0,0,0,'buy-'+c.type);assert.ok(!r.error,c.type+': '+r.error)}
  const [one,two]=w.cars.list(mari),whole=w.of(mari,T0).v.cars;w.wrecks.add(two.id)
  assert.ok(w.of(mari,T0).v.cars<whole,'a wreck is worth less');const v=w.of(mari,T0).v.cars,was=w.all(mari,T0)
  assert.ok(!w.cars.sell(mari,one.id,T0).error);assert.ok(!w.cars.sell(mari,two.id,T0,true).error)
  assert.equal(w.all(mari,T0)-was,v);assert.equal(w.of(mari,T0).v.cars,0)
  assert.equal(w.hauls.has(mari),false,'asking makes no haulier')
  const d=w.hauls.of(mari);C.deals.buy(d,{type:'uus',loan:true,color:C.paints[0],price:C.trucks.uus.price}).do()
  assert.equal(w.of(mari,T0).v.cars,-Math.min(0,C.deals.sell(d).cost));assert.ok(w.of(mari,T0).v.cars>=0)
})
test('firms: what closing one pays',()=>{
  const w=world();w.rich(mari,50000);const p={room:'city',x:hall.x,z:hall.z}
  const r=w.firms.buy(mari,p,{name:'Mari Rent',colour:1,sign:'kilu',price:rates.price},key(),T0)
  assert.ok(!r.error,r.error);assert.ok(!w.firms.act(mari,p,'put',{n:100},key(),T0).error)
  assert.deepEqual(w.of(mari,T0).firms,[{id:'rent',name:'Mari Rent'}])
  same(w,'firms',()=>w.firms.act(mari,p,'close',{least:0},key(),T0))
})
test('projects and deals: the euros put in are still counted',()=>{
  const w=world();w.rich(mari,9000);const kind=Object.keys(projects)[0],t=w.of(mari,T0).total
  const r=w.projects.act(mari,{room:'city',x:0,z:0,name:'Mari'},'put',{kind,run:null,n:1000,name:'Proov'},key(),T0);assert.ok(!r.error,r.error)
  const q=w.of(mari,T0);assert.equal(q.v.other,1000);assert.equal(q.total,t)
})

test('the market of goods: goods by what the city pays, a wish by the money put aside',()=>{
  const w=world();w.rich(mari,1000);w.goods.give(mari,'osa',20);const v=()=>w.of(mari,T0).v,g=v().other;assert.ok(g>40&&g<60)
  assert.ok(w.goods.act(mari,'offer',{g:'osa',n:20,cents:400},key(),T0).ok);assert.equal(v().other,g);assert.ok(w.goods.act(mari,'wish',{g:'kala',n:50,cents:120},key(),T0).ok);assert.equal(v().other,g+60);assert.equal(v().cash,940)
  assert.ok(w.goods.act(mari,'cancel',{n:1},key(),T0).ok);const r=w.goods.act(mari,'sell',{g:'osa',n:20,least:0},key(),T0);assert.ok(r.ok);assert.equal(v().cash+v().other,1000+g,'the city pays what was counted')
})
test('asking what somebody is worth changes no row of any table',()=>{
  const w=world();w.rich(mari,60000);assert.ok(!w.homes.buy(mari,'paide',T0).error);assert.ok(!w.cars.buy(mari,catalogue[0].type,colors[0],T0).error)
  w.firms.buy(mari,{room:'city',x:hall.x,z:hall.z},{name:'Mari Rent',colour:1,sign:'kilu',price:rates.price},key(),T0)
  const was=print(w);for(const at of [0,3600e3,DAY,9*DAY]){w.of(mari,T0+at);w.fame.peek(mari,T0+at)}
  assert.equal(w.of('nobodyNOBO00',T0),null);w.hauls.flush?.(T0+9*DAY);assert.equal(print(w),was)
})

// A list over made-up sums. seen: when each last came; sums: euros in the pocket.
function made(o={}){
  const dir=mkdtempSync(join(tmpdir(),'touks-rich-')),path=join(dir,'r.db'),sums={[mari]:5000,[jaan]:9000,[liis]:300,[peep]:20000},cheats=new Set(),first=[],faults=[];dirs.push(dir)
  const names={[mari]:'Mari',[jaan]:'Jaan',[liis]:'Liis',[peep]:'Peep'},seen={[mari]:T0,[jaan]:T0,[liis]:T0,[peep]:T0-61*DAY}
  const worth=who=>({v:{cash:sums[who],bank:0,terms:0,shares:0,homes:0,cars:0,firms:0,other:0,loan:0},total:sums[who],cheat:cheats.has(who),homes:0,firms:[]})
  const i={everybody:()=>Object.keys(sums),worth,known:who=>({name:names[who],look:1,profile:{hair:1},seen:seen[who]}),facts:()=>({work:[],cars:[],crafts:0}),first:(...a)=>first.push(a),fault:e=>faults.push(e),...o}
  const open=now=>{const s=richStore(path,i,{now});shut.push(s);return s}
  return {sums,names,seen,cheats,first,faults,open}
}
const order=v=>v.rows.map(r=>r.name)
test('the list: by worth, away or not; long away stand below the line',()=>{
  const m=made(),s=m.open(T0);s.all(T0);const v=s.view(mari,0)
  assert.deepEqual(order(v),['Jaan','Mari','Liis','Peep']);assert.deepEqual(v.rows.map(r=>r.n),[1,2,3,0]);assert.equal(v.rows[3].away,true)
  assert.equal(v.count,3);assert.equal(v.all,14300,'the long away are not in the sum');assert.equal(v.mine.n,2);assert.equal(v.rows[1].me,true)
  assert.ok(v.rows.every(r=>r.had===undefined&&r.was===0),'nothing to compare with yet')
})
test('a new issue a day: place, change, the one who rose and the one who fell; a restart keeps them all',()=>{
  const m=made();let s=m.open(T0);s.all(T0)
  m.sums[mari]=12000;m.sums[jaan]=8500;s.all(T0+3600e3);assert.equal(s.view(mari).rows[0].had,undefined,'the same issue')
  assert.deepEqual(m.first.map(a=>a[1]),['Mari'],'a new richest is told once')
  m.sums[liis]=700;s.all(T0+DAY);let v=s.view(mari)
  assert.deepEqual(v.rows.slice(0,3).map(r=>[r.name,r.n,r.was,r.had,r.sum]),[['Mari',1,1,12000,12000],['Jaan',2,2,8500,8500],['Liis',3,3,300,700]])
  m.sums[jaan]=15000;m.sums[mari]=11000;s.all(T0+DAY+3600e3);v=s.view(mari)
  assert.deepEqual(v.rows.slice(0,2).map(r=>[r.name,r.n,r.was]),[['Jaan',1,2],['Mari',2,1]]);assert.equal(v.up.name,'Jaan');assert.equal(v.up.d,6500);assert.equal(v.down.name,'Mari');assert.equal(v.down.d,-1000)
  assert.equal(v.grew,6500-1000+400)
  assert.deepEqual(m.first.map(a=>a[1]),['Mari','Jaan']);s.all(T0+DAY+5400e3);s.all(T0+DAY+6000e3);assert.equal(m.first.length,2,'one who stays the richest is no news')
  v=s.view(mari)
  s.close();s=m.open(T0+DAY+7200e3);const again=s.view(mari)
  assert.deepEqual(again.rows.map(r=>[r.k,r.name,r.n,r.was,r.had,r.sum,r.story]),v.rows.map(r=>[r.k,r.name,r.n,r.was,r.had,r.sum,r.story]),'at once, before any round');assert.equal(again.up.d,6500);assert.equal(again.at,v.at)
})
test('a round goes in short steps, and one whose things cannot be reckoned keeps the last row',()=>{
  const m=made();let t=0;const s=richStore(':memory:',{everybody:()=>Object.keys(m.sums),worth:who=>{t+=5;if(who===jaan&&m.broken)throw new Error('x');return {v:{cash:m.sums[who],bank:0,terms:0,shares:0,homes:0,cars:0,firms:0,other:0,loan:0},total:m.sums[who],homes:0,firms:[]}},
    known:who=>({name:m.names[who],seen:T0}),fault:e=>m.faults.push(e)},{clock:()=>t,now:T0});shut.push(s)
  let n=0;while(s.step(T0))n++;assert.ok(n>=4,'one player a step here: '+n);assert.equal(s.size,4);assert.equal(s.step(T0+1000),false,'rests until the next round')
  m.broken=true;m.sums[liis]=99999;while(s.step(T0+every)){}
  assert.equal(m.faults.length,1);assert.deepEqual(order(s.view(mari)).slice(0,2),['Liis','Peep']);assert.ok(order(s.view(mari)).includes('Jaan'))
})
test('names and faces stay when the stores forget them; the nameless with nothing are left out; cheat money is marked and no news',()=>{
  const m=made(),s=m.open(T0);s.all(T0)
  delete m.names[jaan];m.sums['nobodyNOBO00']=start;m.sums['nobodyNOBO11']=start+5000;m.sums[mari]=99999;m.cheats.add(mari);s.all(T0+every)
  const v=s.view(jaan);assert.ok(order(v).includes('Jaan'));assert.equal(v.rows.filter(r=>r.name==='Nimetu rikas').length,1);assert.equal(v.rows[0].cheat,true);assert.equal(m.first.length,0)
})
test('a story of one\'s own: cleaned, short, kept over a restart, and taken back',()=>{
  const m=made();let s=m.open(T0);s.all(T0);const own=s.view(mari).mine.story
  s.write(mari,'  Korjab\u202e pudeleid.\n\n'+'x'.repeat(900),T0);let t=s.view(jaan).rows.find(r=>r.name==='Mari');assert.ok(t.own);assert.ok([...t.story].length<=long);assert.ok(!/\p{Cf}|\n/u.test(t.story));assert.equal(t.long,t.story)
  s.close();s=m.open(T0);assert.equal(s.view(jaan).rows.find(r=>r.name==='Mari').story,t.story);assert.equal(s.view(mari).mine.auto,own)
  s.write(mari,'  ',T0);assert.equal(s.view(jaan).rows.find(r=>r.name==='Mari').story,own)
})
test('what is sent names nobody but by the game name',()=>{
  const m=made(),s=m.open(T0);s.all(T0);const sent=[],c={},w={rich:s,peers:new Map([[1,{uid:jaan}]]),send:(x,o)=>sent.push(o)}
  richField.rikkad({rikkad:{page:0}},{s:{},p:{uid:mari},now:T0,c,w});richField.rikkad({rikkad:{page:0}},{s:{},p:{uid:mari},now:T0+10,c,w});assert.equal(sent.length,1,'not faster than that')
  const text=JSON.stringify(sent);for(const who of [mari,jaan,liis,peep])assert.ok(!text.includes(who));assert.equal(sent[0].rikkad.rows[0].on,true)
  for(const bad of [null,1,[],{page:'x'},{page:-5},{page:1e9},{write:7},{test:true}])richField.rikkad({rikkad:bad},{s:{},p:{uid:mari},now:T0+=1000,c,w})
  richField.rikkad({rikkad:{page:0}},{s:{},p:{uid:''},now:T0+1000,c,w});assert.ok(sent.every(o=>o.rikkad.rows.length===4))
  richField.rikkad({rikkad:{write:'Tere'}},{s:{},p:{uid:mari},now:T0+=5000,c,w});richField.rikkad({rikkad:{write:'Tere jälle'}},{s:{},p:{uid:mari},now:T0+=500,c,w})
  assert.equal(sent.at(-2).rikkad.written,true);assert.ok(sent.at(-1).rikkad.error)
})
test('stories: every field has its own, neighbours never read alike, no gaps in any',()=>{
  const v={cash:0,bank:0,terms:0,shares:0,homes:0,cars:0,firms:0,other:0,loan:0},base={v,total:0,homes:0,firms:[],work:[],cars:[],crafts:0,haul:null,fish:null,streets:0,missions:0,fame:null,days:0}
  const near=[];let last=''
  for(let k=1;k<=60;k++){const s=storyOf(base,k,near);assert.notEqual(s.story,last);last=s.story}
  const some=[{v:{...v,homes:9000},total:9000,homes:3},{v:{...v,shares:900,loan:400},total:500},{v:{...v,firms:3000},total:3000,firms:[{id:'cafe',name:'Mari Kohvik'}]},{work:[{why:'taxi',n:9,d:800}],cars:['Tesla'],fish:{n:1200,kg:4.25},streets:120,missions:7,days:12,fame:{law:-40,folk:30,under:0}}]
  for(const f of some)for(let k=1;k<=40;k++){
    const s=storyOf({...base,...f},k,near);for(const t of [s.field,s.story,s.long,s.head])assert.ok(t&&!/undefined|NaN|null|\[object/.test(t),t);assert.ok(s.story.length<=260,s.story)
  }
  assert.deepEqual(fieldsOf({...base,...some[2]}),['toitlustus']);assert.deepEqual(fieldsOf({...base,...some[3]}),['transport'])
  assert.ok(storyOf({...base,...some[2]},3).story.includes('Mari Kohvik'))
})
test('words for places and sums',()=>{
  assert.deepEqual(moved(3,5),['up','enne 5.']);assert.deepEqual(moved(5,3),['down','enne 3.']);assert.equal(moved(2,2)[0],'same');assert.equal(moved(2,0)[0],'new')
  assert.equal(euro(1234567),'€1\u00a0234\u00a0567');assert.equal(percent(330,1000),'+33%');assert.equal(percent(-15,1000),'−1,5%');assert.equal(percent(5,0),'')
})
