// B2213: the bar: the rules of an evening, months of it with every sort of owner, the store and its messages, the room by the clock, its music and its place.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rates,R,H,DAY,fresh,settle,acts,guest,guestPrice,priceOf,offers,eveOf,moodOf,moods,pullOf,evening,inside as within_,placesOf,limitOf,gladness,noiseOf,slotAt,inTrouble,plays,closing,worth,seen,todo,isOpen,lesson,goodKeys,nightKeys,artistKeys,artists,drinks,nights,feeOf,mayPlan,dayNumber,kinds,baar,room,atPlace} from '../public/bar-rules.js'
import {voiced,surprises,stage,boards,intros,chanceLooks} from '../public/bar-lines.js'
import {dayOf} from '../public/business-rules.js'
import * as Staff from '../public/business-staff.js'
import {run,owners,holes,friends,choices,weigh} from '../dev/bar-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,businessTick} from '../server/msg/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {foodOf} from '../public/foods.js'
import {songs,songAt} from '../public/bar-music.js'
import {hall,placesOf as spots,guestOf,stateAt,turnOf,cycle,staffAt,stageAt} from '../public/plugins/nurk/room-rules.js'

const T0=Date.UTC(2027,2,1,16),half=()=>.5,door={room:'city',x:baar.x,z:baar.z},inside={room},look={name:'Mari Baar',colour:2,sign:'kass'},N=dayNumber('2027-03-01') // six in the evening
const whos=['mari','teine','kolmas'],calm=b=>{b.slot=2;b.chance=null;return b}
const open=()=>{const money=moneyStore(':memory:',{},true);for(const [i,who] of whos.entries())money.open(who,'tab-aaaaaaa'+i,T0);return {money,firms:businessStore(money,{luck:half})}}
const rich=(money,n=20000,who='mari')=>money.adjust(who,n,T0)
const crew=(b,n=2,now=T0)=>{b.till=1e6;for(let i=0,k=b.seed;b.people.length<n;i++,k++){const p=Staff.personOf(b.seed,k);if(p.bad==='late')continue;b.people.push({n:k,wage:p.wage,less:false,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}return b}
function started(money,firms,who='mari'){
  assert.ok(firms.baar.buy(who,door,{...look,price:R.price},'baar-buy-'+who,T0).ok);let k=0
  const act=(op,o={},now=T0+60e3,p=inside)=>firms.baar.act(who,p,op,o,'baar-act-'+who+'-'+k++,now)
  assert.ok(act('put',{n:600}).ok);for(const q of Staff.candidates(firms.baar.view(who,T0),T0).slice(0,2))act('hire',{n:q.n});return act
}
const kOf=(firms,who)=>firms.baar.shops(who).find(q=>q.mine).k

test('four months: a good owner earns, a careless one loses, whoever looks for holes loses a lot, a friend at the counter makes nothing',()=>{
  for(const seed of [1,2]){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,run({...q,days:120,seed,till:300})]))
    assert.ok(o.good.day>o.evening.day*2&&o.good.day>o.middling.day*2&&o.good.day>o.phone.day*2,'good '+o.good.day);assert.ok(o.keen.day>o.good.day);assert.ok(o.middling.day>0&&o.phone.day>0&&o.phone.day<90);assert.ok(o.careless.day<0)
    assert.ok(o.keen.day<R.price*.06,'never bought back within weeks: '+o.keen.day);assert.ok(o.good.day/o.good.minutes<85,'a minute of the good one '+o.good.day/o.good.minutes)
    for(const q of Object.values(o))assert.ok(q.low>=-rates.floor/100);assert.ok(o.careless.fines>3&&o.good.fines===0)
    assert.ok(holes({days:90,seed}).net<-R.price);const f=friends({seed});assert.ok(f.gain<=0,'two together gain '+f.gain);assert.ok(f.moved<=R.guests.each*8)
  }
})
test('no choice is always right',()=>{for(const c of choices){const q=weigh(c),v=q.values;assert.ok(v[0]>v[1]&&v[2]<v[3],q.question+' '+q.one+'/'+q.other+' '+v)}})
test('an evening comes out as the book says, however often one looks',()=>{
  const b=crew(fresh(T0)),c=structuredClone(b);let sum=0;const note=(k,n)=>{sum+=n};b.seen=c.seen=T0+DAY;for(let i=1;i<=150;i++)settle(b,T0+i*11*60e3+i*777,()=>0,note);settle(c,T0+150*11*60e3+150*777)
  assert.equal(b.till,1e6+sum);assert.ok(Math.abs(b.total-c.total)<=c.total*.05+2,b.total+' '+c.total);assert.ok(b.was&&b.was.came>10);assert.match(lesson(b.was),/^Tuju oli/);assert.equal(lesson({came:0}),'Keegi ei käinud.')
})
test('the evening of a performer: three to choose from, the fee when they step on the stage, no money no show',()=>{
  for(let n=N;n<N+300;n++){const l=offers(n);assert.equal(new Set(l).size,3);for(const a of l)assert.ok(artists[a])}
  const all=new Set();for(let n=N;n<N+60;n++)offers(n).forEach(a=>all.add(a));assert.equal(all.size,artistKeys.length)
  const a=offers(N)[0],b=calm(crew(fresh(T0))),other=artistKeys.find(k=>!offers(N).includes(k));assert.ok(acts.eve(b,{n:N,night:'jutt',act:other},T0).error);assert.ok(acts.eve(b,{n:N,night:'jutt',act:a},T0).ok);assert.ok(acts.eve(b,{n:N+2,night:'jutt',act:''},T0).error);assert.ok(acts.eve(b,{n:N-1,night:'jutt',act:''},T0).error);assert.ok(acts.eve(b,{n:N,night:'__proto__',act:''},T0).error)
  const book={},note=(k,c)=>{book[k]=(book[k]||0)+c},poor=structuredClone(b);settle(b,T0+1.9*H,()=>0,note);assert.ok(!book.act);assert.equal(plays(b,T0+1.9*H),'');settle(b,T0+2.2*H,()=>0,note);assert.equal(book.act,-feeOf(a));assert.equal(plays(b,T0+2.2*H),a);assert.ok(!mayPlan(b,N,T0+2.2*H));assert.ok(acts.eve(b,{n:N,night:'jutt',act:''},T0+2.2*H).error);assert.ok(acts.eve(b,{n:N+1,night:'tants',act:''},T0+2.2*H).ok)
  settle(b,T0+5*H,()=>0,note);assert.equal(book.act,-feeOf(a),'once');poor.till=-14000;settle(poor,T0+3*H);assert.equal(poor.noAct,poor.day);assert.equal(plays(poor,T0+3*H),'')
})
test('what the owner sets does what it says: loudness, drinks, how full, the door, the town, too often the same',()=>{
  const b=crew(fresh(T0)),glad=(night,loud,o={})=>gladness({...b,loud,...o},{night,act:''},{d:.6});assert.ok(glad('jutt',0)>glad('jutt',2));assert.ok(glad('tants',2)>glad('tants',0));assert.ok(glad('mang',1)>glad('mang',2))
  assert.ok(gladness(b,{night:'jutt',act:'kaja'},{d:.5})>gladness(b,{night:'jutt',act:'muts'},{d:.5}));assert.ok(gladness(b,{night:'jutt',act:''},{d:1.1})<gladness(b,{night:'jutt',act:''},{d:.5}));assert.ok(gladness(b,{night:'tants',act:''},{d:.1})<gladness(b,{night:'tants',act:''},{d:.9}))
  assert.ok(limitOf({...b,full:'hore'})<limitOf({...b,full:'puupusti'}));assert.ok(noiseOf({...b,loud:2},'muts',1)>R.quiet&&noiseOf({...b,loud:0},'',1)<R.quiet&&noiseOf({...b,loud:2,kit:['isol']},'',1)<noiseOf({...b,loud:2},'',1))
  assert.ok(pullOf({...b,tired:{jutt:3}},'jutt',N)<pullOf(b,'jutt',N));const fri=[...Array(7).keys()].map(i=>N+i).find(n=>(n+4)%7===5);assert.ok(pullOf(b,'tants',fri)>pullOf(b,'tants',fri-3))
  const town=new Set();for(let n=N;n<N+300;n++)town.add(moodOf(n));assert.equal(town.size,Object.keys(moods).length)
  assert.ok(acts.tap(b,{i:0,g:'kass'}).ok);assert.ok(acts.tap(b,{i:1,g:'kass'}).error);assert.ok(acts.tap(b,{i:3,g:'meri'}).error);assert.ok(acts.tap(b,{i:0,g:'constructor'}).error);for(const [k,to] of [['loud',3],['loud','1'],['full','x'],['full','toString'],['door',1]])assert.ok(acts[k](b,{to}).error);assert.ok(evening(b,N)>0&&within_(b,N,3)===0)
})
test('too loud after ten: first the neighbour in slippers, then the fine; quiet costs nothing; it is settled on the spot, by phone or by the staff',()=>{
  const go=o=>{const b=calm(Object.assign(crew(fresh(T0),3),{fame:90,...o})),sum={};b.seen=T0+DAY;settle(b,T0+4*H,()=>0);const chances=[];for(let i=0;i<24;i++){settle(b,T0+4*H+i*5*60e3,()=>0,(k,c)=>{sum[k]=(sum[k]||0)+c});if(b.chance&&!chances.includes(b.chance.id))chances.push(b.chance.id)}return {b,sum,chances}}
  const l=go({loud:2,full:'puupusti',usual:'tants',cross:.9}),q=go({loud:0});assert.deepEqual(l.chances,['naaber']);assert.ok(l.sum.fine<=-R.fine);assert.ok(!q.sum.fine&&!q.chances.length);assert.ok(l.b.fame<90)
  const b=crew(fresh(T0));b.loud=2;b.chance={id:'naaber',until:T0+4.5*H,at:T0+4*H};b.cross=.8;const c=structuredClone(b),fame=b.fame;assert.ok(acts.meet(b,{id:'naaber',way:0},T0+4*H,half).ok);assert.equal(b.loud,1);assert.equal(b.cross,0);assert.ok(b.fame>fame);assert.ok(acts.meet(b,{id:'naaber',way:0},T0+4*H,half).error,'once')
  assert.ok(acts.meet(c,{id:'naaber',way:'far'},T0+4*H,half).ok);assert.equal(c.fame,fame)
  const d=calm(crew(fresh(T0)));settle(d,T0+H);d.chance={id:'kork',until:T0+H+R.stands,at:T0+H};assert.ok(inTrouble(d,T0+H+1));settle(d,T0+H+R.stands+20*60e3);assert.equal(d.chance,null,'the staff saw to it');assert.ok(d.till>9e5)
  for(let s=0;s<50;s++){const b={seed:s*7919};assert.ok(slotAt(b,N,0)>=18&&slotAt(b,N,0)<20.1&&slotAt(b,N,1)>=21&&slotAt(b,N,1)<22.6)}
})
test('the owner opens the evening once, inside, before ten; the right words do more',()=>{
  const b=calm(crew(fresh(T0))),f=b.fame;settle(b,T0+60e3);assert.ok(acts.intro(b,{k:'x'},T0+60e3).error);const r=acts.intro(b,{k:'jutt'},T0+60e3);assert.ok(r.ok&&r.right);assert.ok(b.glow>0&&b.fame>f);assert.ok(acts.intro(b,{k:'jutt'},T0+70e3).error)
  const c=calm(crew(fresh(T0)));settle(c,T0+60e3);assert.equal(acts.intro(c,{k:'tants'},T0+60e3).right,false);assert.ok(c.glow<b.glow);assert.ok(acts.intro(crew(fresh(T0)),{k:'jutt'},T0+5*H).error);assert.ok(acts.intro(crew(fresh(T0)),{k:'jutt'},T0-4*H).error)
})
test('hours, away for long, nobody at work',()=>{
  const b=crew(fresh(T0));assert.ok(isOpen(b,T0)&&!isOpen(b,T0-2*H)&&!isOpen(b,T0+6.1*H));assert.ok(!isOpen({...b,people:[]},T0));settle(b,T0+30*DAY);assert.equal(b.rest,true);const till=b.till;settle(b,T0+60*DAY);assert.equal(b.till,till);assert.ok(acts.loud(b,{to:0}).error&&acts.eve(b,{n:N,night:'jutt',act:''},T0).error)
  assert.ok(acts.wake(b,{},T0+60*DAY).ok);const d=fresh(T0);settle(d,T0+3*H);assert.equal(d.total,0);assert.equal(todo(d,T0).k,'people')
})
test('bought at the door for its price, once; closed it brings less than was paid; what was used of the day stays used',()=>{
  const {money,firms}=open();rich(money);const f=firms.baar,buy=(o={},key='baar-buy-1',p=door)=>f.buy('mari',p,{...look,price:R.price,...o},key,T0),had=money.state('mari',T0).cash
  assert.ok(buy({},undefined,{room:'city',x:0,z:0}).error);assert.match(buy({price:1}).error,/Hind/);assert.ok(buy().ok);assert.ok(buy().again);assert.ok(buy({},'baar-buy-2').error);assert.equal(money.state('mari',T0).cash,had-R.price);assert.equal(firms.view('mari',T0),null);assert.equal(firms.cafe.view('mari',T0),null)
  const act=(op,o={},p=inside,now=T0+60e3)=>f.act('mari',p,op,o,'baar-x-'+op+act.n++,now);act.n=0;act('put',{n:900});for(const q of Staff.candidates(f.view('mari',T0),T0).slice(0,3))act('hire',{n:q.n});assert.match(act('intro',{k:'jutt'},door).error,/lavale/)
  const open_=act('intro',{k:'jutt'}).ok;act('more');const v=f.view('mari',T0+60e3);assert.ok(worth(v)<R.price*.4);assert.ok(f.act('mari',inside,'close',{least:closing(v)},'baar-close-1',T0+60e3).ok);assert.ok(money.state('mari',T0).cash<had-R.price*.6)
  assert.ok(buy({},'baar-buy-3').ok);if(open_){act('put',{n:300});for(const q of Staff.candidates(f.view('mari',T0),T0).slice(0,3))act('hire',{n:q.n});assert.match(act('intro',{k:'jutt'}).error,/juba kõnelenud|Õhtu algab/)}money.close()
})
test('another player buys a drink: the owner\'s price, once; the till and the book have it, nothing is made between two',()=>{
  const {money,firms}=open();rich(money);rich(money,300,'teine');started(money,firms);const f=firms.baar,k=kOf(firms,'mari'),now=T0+90*60e3;assert.ok(isOpen(f.view('mari',now),now))
  const v=f.view('mari',now),g=v.taps[1],price=guestPrice(v,g),cash=money.state('teine',now).cash,all=()=>money.state('mari',now).cash+money.state('teine',now).cash+f.view('mari',now).till/100,both=all();let n=0
  const drink=(o={},key='jook-'+String(n++).padStart(4,'0'),p=inside,who='teine')=>f.guest(who,p,{of:k,g,price,...o},key,now);assert.ok(drink({},'jook-first').ok);assert.ok(drink({},'jook-first').again);assert.equal(money.state('teine',now).cash,cash-price);assert.ok(all()<both,'the drink itself costs')
  assert.equal(f.view('mari',now).book.find(l=>l.kind==='guest').cents,price*100);assert.equal(kinds.guest,'Teised mängijad');const other=goodKeys.find(k=>!v.taps.includes(k))
  assert.match(drink({price:1}).error,/Hind/);assert.ok(drink({price:-5}).error);assert.ok(drink({},undefined,door).error);assert.match(drink({},undefined,inside,'mari').error,/enda baar/);assert.ok(drink({g:other,price:9}).error);assert.ok(drink({g:'constructor'}).error);assert.match(drink({of:999}).error,/baari enam/)
  for(let i=0;i<9;i++)drink();assert.equal(f.view('mari',now).book.find(l=>l.kind==='guest').n,R.guests.each);assert.equal(f.view('mari',now).guests.by.teine,undefined);assert.ok(f.guest('teine',inside,{of:k,g,price},'jook-late-1',T0+9*H).error,'shut at night');money.close()
})
test('the messages: whose bar one sees, those in the room hear the owner and see what was set, nobody else\'s sums are told',()=>{
  const {money,firms}=open();rich(money);rich(money,20000,'teine');started(money,firms);started(money,firms,'teine');const sent=[],peers=new Map(),s={};for(const [i,who] of whos.entries()){s[who]={who};peers.set(s[who],{uid:who,id:i+1,name:who,...inside})}
  const w={firms,money,peers,send:(t,m)=>sent.push([t,m]),all(){}};let k=0,now=T0+90*60e3;const say=(who,o)=>{now+=200;sent.length=0;handler.baar({baar:{key:'baar-m-'+String(k++).padStart(3,'0'),...o}},{s:s[who],p:peers.get(s[who]),now,c:{},w});return sent.filter(q=>q[0]===s[who]).at(-1)?.[1].baar}
  let m=say('kolmas',{view:true});assert.equal(m.view,null);assert.equal(m.shops.length,2);assert.ok(m.front&&m.of);assert.ok(!/till|price|wage|cost|"mood"|"who"|mari"|"by/.test(JSON.stringify(m.front)+JSON.stringify(m.shops)),JSON.stringify(m.front))
  const hers=firms.baar.shops('mari').find(q=>q.mine).k;m=say('kolmas',{view:true,of:hers});assert.equal(m.of,hers);m=say('mari',{op:'loud',to:0});assert.equal(m.did,'loud');let heard=sent.find(([t])=>t===s.kolmas)?.[1].baar;assert.equal(heard.front.loud,0);assert.equal(heard.did,undefined)
  m=say('mari',{op:'intro',k:'jutt'});assert.equal(m.did,'intro');assert.equal(m.right,true);heard=sent.find(([t])=>t===s.kolmas)?.[1].baar;assert.equal(heard.intro,'jutt');assert.equal(heard.by,1)
  m=say('teine',{view:true,of:hers});assert.ok(m.view&&m.front&&m.of===hers);const v=firms.baar.view('mari',now);m=say('kolmas',{op:'eat',of:hers,g:v.taps[0],price:guestPrice(v,v.taps[0])});assert.equal(m.did,'eat');heard=sent.find(([t,q])=>t===s.mari&&q.baar)?.[1].baar;assert.equal(heard.news,'guest')
  assert.ok(say('mari',{op:'__proto__'}).error);businessTick(w,now+H);sent.length=0;handler.baar({baar:{view:true}},{s:s.mari,p:peers.get(s.mari),now:now+=200,c:{},w:{...w,firms:null}});assert.ok(!sent.some(([,q])=>q.baar?.view||q.baar?.shops?.length),'BUSINESS=off');money.close()
})
test('what goes wrong is told once to the owner in the game; things of a later release are left alone; a restart loses nothing',()=>{
  const {money,firms}=open();rich(money);started(money,firms);const f=firms.baar;let told=[];for(let d=0;d<8;d++)for(let i=0;i<36;i++){const now=T0+d*DAY+i*10*60e3;const q=f.news('mari',now);if(q)told.push(q);f.act('mari',inside,'loud',{to:1},'baar-n-'+d+'-'+String(i).padStart(3,'0'),now)}assert.ok(told.length<40);const seenOf=told.filter(q=>q==='trouble').length;assert.ok(seenOf<=16)
  money.db.prepare("UPDATE business SET state=json_set(state,'$.kit',json('[\"rakett\"]'),'$.chance',json('{\"id\":\"ufo\",\"until\":9e15,\"n\":0}'),'$.hiljem',5) WHERE id='baar'").run();const t=T0+8*DAY,v=f.view('mari',t);assert.equal(v.hiljem,5);f.news('mari',t);assert.equal(businessStore(money,{luck:half}).baar.view('mari',t).till,f.view('mari',t).till);assert.ok(todo(v,t).text);money.close()
})
test('the bar stands on the ground floor of a real house by the street, clear of shops and other places',async()=>{
  const {data}=await import('../server/geo.mjs'),{inside:within}=await import('../public/shapes.js'),{bound}=await import('../public/plugins/maakler/rules.js'),{gunzipSync}=await import('node:zlib')
  const blocks=(await data('tile',Math.round(baar.x/300),Math.round(baar.z/300))).blocks.filter(b=>b.line).map(bound)
  const house=(u,v)=>{const x=baar.x+u*Math.cos(baar.a)+v*Math.sin(baar.a),z=baar.z-u*Math.sin(baar.a)+v*Math.cos(baar.a);return blocks.some(b=>within(b,x,z,0))};for(const u of [-5,0,5])assert.ok(house(u,-2.2),'wall at '+u);for(const u of [-4,0,4])for(const v of [.2,2,4])assert.ok(!house(u,v),'free at '+u+' '+v)
  const read=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url))));for(const q of read('shops.json.gz').shops)assert.ok(Math.hypot((q.door?.[0]??q.x)-baar.x,(q.door?.[1]??q.z)-baar.z)>10,q.name);assert.ok(atPlace(door)&&atPlace({room})&&!atPlace({room:'city',x:0,z:0}))
})
test('the words: every line once, no digits, no sum; everything has its words, its looks and its food',()=>{
  const l=voiced().map(q=>q.voice+q.text);assert.equal(new Set(l).size,l.length);for(const q of voiced())assert.ok(!/\d|€|·/.test(q.text),q.text)
  for(const [k,s] of Object.entries(surprises)){assert.ok(s.baar&&s.trouble&&s.text&&s.near.length===2&&s.far);assert.ok(chanceLooks[k])}for(const k of artistKeys){const a=artists[k];assert.ok(stage[k]&&(a.song?songs[a.song]:boards[k]),k);for(const n of nightKeys)assert.ok(a.fit[n]>=0&&a.fit[n]<=1)}
  for(const n of nightKeys)assert.ok(intros[n]&&songs[n]&&nights[n]);for(const g of goodKeys){assert.ok(drinks[g].line);assert.ok(priceOf(null,g)>R.drinks[g].cost);const d=foodOf('nurk:'+g);assert.ok(d?.drink&&d.name===drinks[g].name)}assert.equal(foodOf('nurk:x'),null)
})
test('the guests of the room: the same for everybody, each in a place of their own, in and out by the door, gone at midnight',()=>{
  const o={},at=(q,t)=>stateAt(q,t,o)&&{...o},t0=1.77e9,shut=t0+3000
  for(const night of nightKeys)for(const more of [0,2]){
    const l=spots(night,more),all=[];for(const p of l)for(let c=turnOf(p,t0);c<=turnOf(p,shut);c++){const q=guestOf(p,c,777,1,shut,['kali','kass','meri'],l.length);assert.deepEqual(q,guestOf(p,c,777,1,shut,['kali','kass','meri'],l.length));if(q)all.push(q)}
    assert.ok(all.length>20,night+' '+all.length);for(const q of all){assert.ok(q.gone<=shut+.01&&q.gone<=q.p.i*97+(turnOf(q.p,q.at)+1)*cycle(q.p),'gone before the next one comes');const a=at(q,q.at+.01),z=at(q,q.gone-.01);for(const e of [a,z])assert.ok(e.z>hall.Z-1&&Math.abs(e.x)<1,'by the door');assert.equal(at(q,q.up-1).how,q.p.kind);assert.equal(at(q,q.gone+.1),false)}
    let most=0;for(let t=t0+400;t<shut;t+=2){const still=[];for(const q of all){const e=at(q,t);if(e&&['seat','stool','dance'].includes(e.how))still.push(e);if(e)assert.ok(e.x>hall.counter.x+.6&&e.z>hall.stage.z+hall.stage.d/2&&e.z<hall.Z,'in front of the counter and the stage')}most=Math.max(most,still.length);for(let i=0;i<still.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(still[i].x-still[j].x,still[i].z-still[j].z)>.6)}assert.ok(most>8&&most<=26,String(most))
    assert.equal(l.filter(p=>guestOf(p,turnOf(p,t0),777,0,shut,['kali'],l.length)).length,0);for(const p of l)if(p.table){const x=p.x-Math.sin(p.a)*.72,z=p.z-Math.cos(p.a)*.72;assert.ok(Math.hypot(x-p.table.x,z-p.table.z)<1e-6,'looks at the table')}
  }
  assert.ok(staffAt(1,2,true).x>-3&&staffAt(1,2,false).x<-6&&staffAt(0,1,true).x<-6);for(let i=0;i<3;i++)assert.ok(Math.abs(stageAt(i,3,.3).x-hall.stage.x)<hall.stage.w/2)
})
test('the music: every song in tune with itself, on the clock, none longer than its breath',()=>{
  for(const [k,s] of Object.entries(songs)){let n=0;for(let i=0;i<1024;i++)for(const e of s.events(i)){n++;assert.ok(e.g>0&&e.g<=.9,k);for(const q of [].concat(e.n??60))assert.ok(Number.isFinite(q)&&q>20&&q<100,k+' '+q)}assert.ok(n>100,k)}
  const o={};songAt('polka',1e6+3,o);const f=o.from;songAt('polka',f+1,o);assert.equal(o.from,f);assert.equal(o.clap,false);songAt('polka',f+50,o);assert.equal(o.clap,true);assert.ok(seen(fresh(T0)).taps.length===R.taps&&eveOf(fresh(T0),N).night==='jutt'&&placesOf(fresh(T0))===R.places)
})
