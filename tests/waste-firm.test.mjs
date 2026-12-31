// B2108: a player's own waste firm: the places and streets, contracts and fines, Kolm Kotti's bids, the rounds of the staff, of the owner and
// of a friend, sorting and selling, no money out of nothing, and months of it by the simulation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import * as F from '../public/waste-firm-rules.js'
import * as P from '../public/waste-firm-places.js'
import {R,rates,H,DAY,fresh,settle,acts,offers,agrees,payOf,rivalOf,sellOf,helpOf,dealAt,dueOn,fits,holdOf,binsOf,riskOf,takes,emptied,brings,letGo,roundBy,whereRound,whereIs,closing,todo,seen,blind,mayFound,MINE,FRIEND,places,byId,dayNumber,stuffKeys,priceKeys} from '../public/waste-firm-rules.js'
import {voiced,surprises,chanceLooks,customers,sorts,stuff} from '../public/waste-firm-lines.js'
import * as W from '../public/waste-rules.js'
import * as Staff from '../public/business-staff.js'
import {dayOf} from '../public/firm-rules.js'
import {run as months,owners,holes,choices,weigh} from '../dev/waste-firm-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,refresh} from '../server/msg/business.mjs'
import {wasteFirmTick,firmsNow} from '../server/msg/waste-firm.mjs'
import {wasteKeeper} from '../server/waste.mjs'
import {wasteTick} from '../server/msg/waste.mjs'
import {moneyStore} from '../server/money.mjs'
import {world,player,put,lorry,run,play} from './waste-crew.mjs'

const T0=Date.UTC(2027,3,12,6),N=dayNumber(dayOf(T0)),half=()=>.5,look={name:'Mari Kastid',colour:2,sign:'kass'} // nine in the morning
const yard={room:'city',x:P.yard.x,z:P.yard.z},full={rounds:R.skill.rounds}
const open=(path=':memory:',skill=()=>full)=>{const money=moneyStore(path,{},true);money.open('mari','tab-aaaaaaa1',T0);money.open('teine','tab-aaaaaaa2',T0);return {money,firms:businessStore(money,{luck:half,skill})}}
const rich=(now=T0)=>{const b=fresh(now);b.till=1e6;return b}
const worker=(b,good='quick',bad='rain')=>{let n=b.seed;while(!(Staff.personOf(b.seed,n).good===good&&Staff.personOf(b.seed,n).bad===bad)||b.people.some(q=>q.n===n))n++;b.people.push({n,wage:rates.wage,less:false,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0});return n}
const wanted=(b,kind,now=T0)=>offers(b,dayNumber(dayOf(now))).find(p=>(!kind||byId[p].kind===kind)&&agrees(b,p,'tava',dayNumber(dayOf(now))))
const deal=(p,o={})=>({p,price:'tava',due:N,late:0,done:0,m:0,quiet:N+99,...o})
const booked=()=>{const book={};return [book,(k,c,n)=>{book[k]=(book[k]||0)+c}]}

test('places: every customer is known, their bins stand apart from each other and from those of the job, every way there is',()=>{
  assert.equal(places.length,18);const ids=['yard','tip',...places.map(p=>p.id)]
  for(const p of places){
    assert.ok(customers[p.id]&&sorts[p.kind]&&R.area[p.district],p.id);assert.ok(R.kinds[p.kind])
    for(let j=0;j<p.bins;j++){const b=P.binAt(p,j);assert.ok(Math.hypot(b.x-p.x,b.z-p.z)<W.reach.home,'near enough to count as put back');assert.ok(Math.hypot(b.x-p.x,b.z-p.z)>.7)}
    for(const o of places)if(o!==p)assert.ok(Math.hypot(o.x-p.x,o.z-p.z)>40)
  }
  for(const a of ids)for(const b of ids)if(a!==b){const w=P.way(a,b);assert.ok(w.m>100&&w.m<9000,a+' '+b+' '+w.m);let n=0;for(let i=1;i<w.line.length;i++)n+=Math.hypot(w.line[i][0]-w.line[i-1][0],w.line[i][1]-w.line[i-1][1]);assert.ok(Math.abs(n-w.m)<w.m*.03+4,a+' '+b+' '+n+' '+w.m)}
  for(const [x,z] of [[4,2],[-7,-9]]){const q=P.inYard(x,z),[u,v]=P.toYard(q.x,q.z);assert.ok(Math.abs(u-x)<1e-6&&Math.abs(v-z)<1e-6)}
})
test('the route: the shortest order, whatever the order it was asked in; a customer on the way costs less than one across the town',()=>{
  const a=P.tour(['linna','kohver','pakk','lift']),b=P.tour(['lift','pakk','linna','kohver']);assert.deepEqual(a,b)
  const all=[],mix=(rest,done)=>{if(!rest.length)all.push(done);for(const p of rest)mix(rest.filter(q=>q!==p),[...done,p])};mix(a.ids,[])
  const long=ids=>['yard',...ids,'tip','yard'].reduce((s,p,i,l)=>i?s+P.metres(l[i-1],p):0,0);assert.equal(a.m,Math.min(...all.map(long)))
  const m=ids=>P.tour(ids).m;assert.ok(m(['pakk','praad'])-m(['pakk'])<700);assert.ok(m(['pakk','linna'])-m(['pakk'])>3000);assert.equal(P.lineOf(['pakk']).length>10,true)
})
test('contracts: signed, full at once, paid when emptied, late costs a fine and half the pay, three times late and they go to Kolm Kotti',()=>{
  const b=rich(),p=wanted(b,'maja'),[book,note]=booked()
  for(const o of [{p:'x',price:'tava'},{p,price:'toString'},{p,price:'__proto__'},{}])assert.ok(acts.sign(b,o,T0).error);assert.ok(acts.sign(b,{p,price:'tava'},T0).ok);assert.ok(acts.sign(b,{p,price:'tava'},T0).error);assert.deepEqual(dueOn(b,N),[p])
  const t=takes(b,{m:1,ids:[p]},T0);assert.ok(t.ok);assert.ok(takes(b,{m:1,ids:[p]},T0).error,'one round at a time');const got=emptied(b,t.round.i,p,T0,note);assert.equal(got.pay,payOf(p,'tava'));assert.ok(emptied(b,t.round.i,p,T0,note).error,'once');assert.equal(book.sales,got.pay)
  assert.equal(dealAt(b,p).due,N+byId[p].every);assert.deepEqual(dueOn(b,N),[]);const over=brings(b,t.round.i,T0,note);assert.equal(over.bins,byId[p].bins);assert.equal(book.gate,-Math.round(byId[p].bins*R.gate));assert.ok(book.fuel<0);assert.ok(brings(b,t.round.i,T0,note).error);assert.ok(emptied(b,t.round.i,p,T0,note).error)
  const l=rich(),[lb,ln]=booked();l.deals=[deal(p)];l.seen=T0+DAY;settle(l,T0+DAY,()=>0,ln);assert.equal(lb.fine,-F.fineOf(p));assert.equal(dealAt(l,p).late,1);assert.equal(binsOf(dealAt(l,p),N+1),byId[p].bins+1)
  const r=takes(l,{m:1},T0+DAY).round;assert.equal(emptied(l,r.i,p,T0+DAY,ln).pay,Math.round(payOf(p,'tava')*R.half/100)*100);brings(l,r.i,T0+DAY,ln)
  const g=rich();g.deals=[deal(p)];for(let i=1;i<=4;i++){g.seen=T0+i*DAY;settle(g,T0+i*DAY)}assert.equal(g.deals.length,0);assert.equal(g.lost.p,p);assert.equal(g.lost.why,'late');assert.ok(g.fame<rates.fame);assert.ok(!offers(g,N+4).includes(p))
  const d=rich();d.deals=[deal(p)];const had=d.till;assert.ok(acts.drop(d,{p},T0).ok);assert.equal(d.till,had-R.drop);assert.ok(acts.sign(d,{p,price:'odav'},T0).error,'not at once again')
})
test('Kolm Kotti: asks a price everybody can see, bids under whoever is dear, and is answered from the phone, on the spot or not at all',()=>{
  const b=rich();for(const p of offers(b,N))for(const k of priceKeys)assert.equal(!acts.sign(structuredClone(b),{p,price:k},T0).error,agrees(b,p,k,N),p+k)
  assert.ok(places.every(p=>agrees(b,p.id,'odav',N)),'cheap is always taken');assert.ok(places.some(p=>!agrees(b,p.id,'kallis',N)));const poor=rich();poor.fame=5;assert.ok(places.some(p=>!agrees(poor,p.id,'odav',N)),'nobody wants a firm with a bad name at any price')
  const bids=price=>{let n=0;for(let s=1;s<=25;s++){const b=rich();b.seed=s*77;b.deals=places.slice(0,8).map(p=>deal(p.id,{price,quiet:0,due:N+99}));b.seen=T0+DAY;settle(b,T0+DAY);if(b.deals.some(d=>d.bid))n++}return n};const dear=bids('kallis'),usual=bids('tava'),cheap=bids('odav');assert.ok(dear>usual&&usual>cheap,[dear,usual,cheap]+'')
  const base=rich();base.deals=[deal('pakk',{price:'kallis',due:N+9,bid:{until:T0+R.bid.stands,at:T0}})]
  const m=structuredClone(base);assert.ok(acts.match(m,{p:'pakk'},T0).ok);assert.equal(dealAt(m,'pakk').price,'odav');assert.ok(!dealAt(m,'pakk').bid);assert.ok(acts.match(m,{p:'pakk'},T0).error)
  const t=structuredClone(base),had=t.till;assert.ok(acts.talk(t,{p:'pakk'},T0).ok);assert.equal(dealAt(t,'pakk').price,'kallis');assert.equal(t.till,had-R.bid.talk);assert.ok(t.fame>base.fame)
  const l=structuredClone(base);l.seen=T0+DAY;settle(l,T0+R.bid.stands+H);assert.equal(l.deals.length,0);assert.equal(l.lost.why,'kolk');assert.equal(todo(base,T0).k,'bid')
  const r=rich();r.fame=90;r.deals=[deal('pakk',{price:'odav',done:R.raise})];assert.ok(acts.raise(r,{p:'pakk'},T0).ok);assert.equal(dealAt(r,'pakk').price,'tava');assert.ok(acts.raise(r,{p:'pakk'},T0).error,'not again at once')
})
test('a round of the staff: in working hours, by the clock, the same in one go or in many looks; it fits the lorry; the wage once a day',()=>{
  const make=()=>{const b=rich();worker(b);b.deals=['pakk','praad','kruvi','kohver','viigipuu','raama'].map(p=>deal(p));b.seen=T0+DAY;return b},a=make(),c=make()
  const [book,note]=booked();settle(a,T0+9*H,()=>0,note);for(let t=T0;t<=T0+9*H;t+=7*60e3)settle(c,t);settle(c,T0+9*H);assert.ok(Math.abs(a.till-c.till)<300,a.till+' '+c.till);assert.equal(a.total,c.total);assert.equal(a.total,6);assert.equal(book.wage>=-rates.wage-4*rates.over*2,true)
  const b=make();settle(b,T0+30*60e3);const r=b.rounds[0];assert.ok(r&&r.ids.length>1);assert.ok(r.bins.reduce((s,v)=>s+v,0)<=holdOf(b,b.lorries[0]));assert.equal(r.ts.length,F.steps(r));assert.ok(r.ts.every((t,i)=>!i||t>r.ts[i-1]))
  // Where it is by the clock: between two places, then at the first customer.
  const w=whereRound(r,r.at+1);assert.equal(w.from,'yard');assert.equal(w.to,r.ids[0]);assert.equal(whereRound(r,(r.ts[0]+r.ts[1])/2).at,r.ids[0]);assert.equal(whereRound(r,r.ts.at(-2)-1).at,'tip');assert.equal(whereRound(r,r.ts.at(-1)+1),null);assert.equal(whereIs(b,b.people[0],(r.ts[0]+r.ts[1])/2).p,r.ids[0])
  const night=rich(T0-4*H);worker(night);night.deals=[deal('pakk')];settle(night,T0-4*H+60e3);assert.equal(night.rounds.length,0);const owl=rich(T0-4*H);worker(owl,'night','rain');owl.deals=[deal('pakk')];settle(owl,T0-4*H+11*60e3);assert.equal(owl.rounds.length,1)
  const own=rich();own.deals=[deal('pakk',{m:2})];worker(own);settle(own,T0+H);assert.equal(own.rounds.length,0,'that lorry is not there');acts.lorry(own,{p:'pakk',m:0});settle(own,T0+2*H);assert.equal(own.rounds.length,1);assert.ok(acts.drop(own,{p:'pakk'},T0+2*H).error)
  const gone=make();settle(gone,T0+30*60e3);acts.fire(gone,{n:gone.people[0].n},T0+30*60e3);assert.equal(gone.rounds.length,0);assert.equal(dueOn(gone,N).length,6)
})
test('an overloaded lorry breaks down more often, a workshop and good hands help; what was not emptied stays full',()=>{
  const b=rich(),l=b.lorries[0],h=holdOf(b,l);assert.ok(riskOf(b,l,h)<.05);assert.ok(riskOf(b,l,Math.round(h*1.35))>.25);b.kit=['tookoda'];worker(b,'hands');assert.ok(riskOf(b,l,Math.round(h*1.35))<.08)
  b.kit=['press'];assert.ok(holdOf(b,l)>h);b.load='triiki';const ids=['pakk','praad','kruvi','kohver','viigipuu'];b.deals=ids.map(p=>deal(p));const brim=fits(b,l,ids,N);b.load='paras';assert.ok(brim.length>fits(b,l,ids,N).length)
  let broke=0;for(let s=1;s<80;s++){const q=rich();q.seed=s*131;q.load='triiki';worker(q);q.deals=ids.map(p=>deal(p));q.seen=T0+DAY;settle(q,T0+30*60e3);assert.ok(!('broke' in (blind(q).rounds[0]||{})),'nobody is told');settle(q,T0+7*H);if(q.broke){broke++;const till=q.broke.at;assert.ok(q.lorries[0].down===till+R.down);assert.ok(q.deals.some(d=>d.due===N)||q.total)}}
  assert.ok(broke>8&&broke<45,broke+' of 79');const late=rich();late.deals=[deal('viigipuu',{due:N-1}),deal('pakk')];late.lorries[0].type='vana';assert.ok(fits(late,late.lorries[0],['pakk','viigipuu'],N).includes('viigipuu'))
  assert.ok(takes(Object.assign(rich(),{deals:places.slice(0,12).map(p=>deal(p.id))}),{m:1,ids:places.slice(0,12).map(p=>p.id)},T0).error,'not all of the town in one lorry')
})
test('sorting: what was in the bins comes to the yard, is sold once at the price of the day, spoils in the rain, and cannot be bought',()=>{
  const b=rich();b.sort=true;worker(b);b.deals=['pakk','praad','viigipuu'].map(p=>deal(p));b.seen=T0+DAY;const [book,note]=booked();settle(b,T0+8*H,()=>0,note);for(const k of stuffKeys)assert.ok(b.store[k]>1,k);assert.equal(b.total,3);assert.ok(-book.gate<10*R.gate*.8)
  const n=Math.floor(b.store.paber),price=sellOf('paber',N),had=b.till;assert.ok(acts.trade(b,{k:'paber',price:price+1},T0).error);assert.ok(acts.trade(b,{k:'x',price},T0).error);assert.ok(acts.trade(b,{k:'paber',price},T0).ok);assert.equal(b.till,had+n*price);assert.ok(acts.trade(b,{k:'paber',price},T0).error)
  const wet=rich();wet.store.paber=100;wet.store.metall=50;const dry=structuredClone(wet);dry.kit=['katus'];for(const q of [wet,dry]){q.seen=T0+6*H;settle(q,T0+6*H,()=>1)}assert.ok(wet.store.paber<60);assert.equal(dry.store.paber,100);assert.equal(wet.store.metall,50)
  for(const k of stuffKeys){const v=Array.from({length:200},(_,i)=>sellOf(k,N+i)/R.sells[k]);assert.ok(Math.min(...v)<.75&&Math.max(...v)>1.25);assert.ok(Math.abs(v.reduce((a,b)=>a+b)/200-1)<.12);for(let i=1;i<200;i++)assert.ok(Math.abs(v[i]-v[i-1])<.35)}
  const h=rich();h.store.paber=1e3;h.sort=true;h.deals=[deal('pakk')];const r=takes(h,{},T0).round;emptied(h,r.i,'pakk',T0);brings(h,r.i,T0);assert.ok(h.store.paber<=F.heapOf(h))
})
test('lorries, help and closing: nothing gives back more than it cost',()=>{
  const b=rich();assert.ok(acts.buy(b,{type:'__proto__',price:1},T0).error);assert.ok(acts.buy(b,{type:'uus',price:1},T0).error);const had=b.till;assert.ok(acts.buy(b,{type:'uus',price:R.lorries.uus.price},T0).ok);assert.equal(b.till,had-R.lorries.uus.price);const back=b.till;assert.ok(acts.part(b,{m:2},T0).ok);assert.ok(b.till-back<=R.lorries.uus.price*rates.back);assert.ok(acts.part(b,{m:1},T0).error,'the last one stays')
  const h=rich();h.deals=[deal('praad')];const t=h.till;assert.ok(acts.help(h,{p:'praad'},T0).ok);assert.equal(h.till,t-helpOf(h,'praad')+payOf('praad','tava'));assert.ok(h.till<t);assert.ok(acts.help(h,{p:'praad'},T0).error)
  assert.ok(closing(fresh(T0))<R.price);const r=rich();r.deals=[deal('praad')];const q=takes(r,{},T0).round;assert.ok(F.mayClose(r));settle(r,T0+R.own.away+20*60e3);assert.equal(r.rounds.length,0,'left somewhere: the bins stay full');assert.deepEqual(dueOn(r,N),['praad']);assert.ok(q)
})
test('the owner stays away: after two days all stands still, no debt grows, and it goes on where it was',()=>{
  const b=rich();worker(b);b.deals=[deal('pakk'),deal('praad')];settle(b,T0+9*DAY);assert.ok(b.rest);assert.equal(b.rounds.length,0);const till=b.till;settle(b,T0+30*DAY);assert.equal(b.till,till);assert.ok(acts.wake(b,{},T0+30*DAY).ok);assert.equal(b.deals.length,2);assert.ok(b.deals.every(d=>d.due===N+30&&!d.late));assert.equal(todo(b,T0+30*DAY).k,'due')
  const poor=fresh(T0);poor.till=0;poor.deals=places.slice(0,10).map(p=>deal(p.id));for(let i=1;i<6;i++){poor.seen=T0+i*DAY;settle(poor,T0+i*DAY)}assert.ok(poor.till>=-rates.floor)
})
test('months: whoever keeps it well grows, whoever lets it be or takes too much loses, whoever looks for holes loses',()=>{
  const bad={greedy:0,idle:0}
  for(let seed=1;seed<=3;seed++){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,months({...q,days:90,seed,till:300})]))
    assert.ok(o.good.day>o.solo.day&&o.good.day>o.phone.day*2.5&&o.good.day>o.careless.day*1.4&&o.keen.day>o.good.day*1.4,JSON.stringify(Object.entries(o).map(([k,q])=>[k,q.day])))
    for(const k in bad){assert.ok(o[k].day<0,k+' '+o[k].day);bad[k]+=o[k].day}
    for(const q of Object.values(o)){assert.ok(q.low>=-rates.floor/100);assert.ok(q.day<700,'under the ceiling of a firm')}
    assert.ok(o.solo.day/o.solo.minutes<20&&o.busy.day/o.busy.minutes<30,'a minute on the round');assert.ok(holes({days:90,seed}).net<-R.price)
    const first=months({...owners.solo,days:12,seed});assert.ok(first.day*12>R.price*.8,'the firm is earned back in a fortnight '+first.day)
  }
})
test('no choice is always right',()=>{for(const c of choices){const q=weigh(c),v=q.values;assert.ok(v[0]>v[1]&&v[2]<v[3],q.question+' '+q.one+'/'+q.other+' '+v)}})

// ---- The server.
test('the store: rounds for Kolm Kotti come first, a message twice counts once, a restart loses nothing',()=>{
  const dir=mkdtempSync(join(tmpdir(),'jaatmed-')),file=join(dir,'g.sqlite')
  try{
    const {money,firms}=open(file,who=>who==='mari'?full:{rounds:1}),f=firms.jaatmed;money.adjust('mari',5000,T0);money.adjust('teine',5000,T0)
    assert.match(f.buy('teine',yard,{...look,price:R.price},'jaat-buy-t',T0).error,/1\/2/);assert.ok(f.buy('mari',yard,{...look,price:1},'jaat-buy-0',T0).error);const had=money.state('mari',T0).cash;assert.ok(f.buy('mari',yard,{...look,price:R.price},'jaat-buy-1',T0).ok);assert.ok(f.buy('mari',yard,{...look,price:R.price},'jaat-buy-1',T0).again);assert.equal(money.state('mari',T0).cash,had-R.price)
    const p=wanted(f.view('mari',T0));assert.ok(f.act('mari',yard,'sign',{p,price:'tava'},'jaat-act-1',T0+1).ok);assert.ok(f.act('mari',yard,'sign',{p,price:'tava'},'jaat-act-1',T0+1).again)
    assert.ok(f.act('mari',yard,'talk',{p},'jaat-act-2',T0+2).error,'not from afar');assert.ok(!f.act('mari',yard,'__proto__',{},'jaat-act-3',T0+2).ok)
    const got=f.does('mari',b=>takes(b,{who:MINE},T0+3),T0+3);assert.ok(got.ok);assert.ok(f.act('mari',yard,'close',{least:0},'jaat-act-5',T0+4).error);const till=f.view('mari',T0+5).till;money.close()
    const again=open(file),v=again.firms.jaatmed.view('mari',T0+6);assert.equal(v.deals[0].p,p);assert.equal(v.rounds[0].who,MINE);assert.equal(v.till,till);assert.equal(v.name,look.name)
    // A state from before something was added to it is read all the same.
    again.money.db.prepare("UPDATE business SET state=json_remove(state,'$.slips','$.after','$.store') WHERE id='jaatmed'").run();assert.ok(again.firms.jaatmed.view('mari',T0+7).store);again.money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
// A town with a firm of Mari's in it, and players of paper.
function town({skill=()=>full}={}){
  const {money,firms}=open(':memory:',skill);money.adjust('mari',5000,T0);const w=world(':memory:',{money});Object.assign(w,{firms,testState:true,all(){},refresh:(k,u,now)=>refresh(w,k,u,now)})
  const mari=put(player(w,'mari',T0),yard.x,yard.z);let n=0
  const say=(p,o,now)=>{w.out.length=0;handler.jaatmed({jaatmed:{...o,key:'k-'+String(n++).padStart(8,'0')}},{s:p.s,p,now,c:p.c??={},w});return w.out.filter(([t])=>t===p.s).map(([,m])=>m.jaatmed).filter(Boolean)}
  const view=now=>firms.jaatmed.view('mari',now);say(mari,{op:'found',...look,price:R.price},T0);return {w,mari,say,view,firms,money}
}
test('the owner drives a round: the lorry in the firm\'s colour stands in the yard, each customer pays the till at once, the purse gets nothing',()=>{
  const {w,mari,say,view,money}=town();let now=T0
  for(let i=0;i<3;i++)assert.ok(say(mari,{op:'sign',p:wanted(view(now)),price:'tava'},now+=200)[0].did)
  const purse=money.state('mari',now).cash;put(mari,0,0).say({own:true},now+=200);assert.equal(w.waste.all().length,0,'only at the yard');put(mari,yard.x,yard.z).say({own:true},now+=200);const r=run(w);assert.ok(r?.own);assert.notEqual(lorry(w).color,0xe8842a);assert.ok(Math.hypot(lorry(w).x-yard.x,lorry(w).z-yard.z)<20)
  const ids=r.own.ids,pays=ids.map(p=>payOf(p,'tava')).reduce((a,b)=>a+b),till=view(now).till;assert.equal(view(now).rounds[0].who,MINE);w.out.length=0;now=play(w,[mari],now)
  const paid=w.out.map(([,m])=>m.prygi?.paid).filter(Boolean);assert.equal(paid.length,ids.length);assert.equal(paid.reduce((s,q)=>s+q.cents,0),pays)
  const over=w.out.map(([,m])=>m.prygi?.over).filter(Boolean);assert.equal(over.length,1);assert.equal(over[0].pay,0);assert.equal(over[0].firm.till,pays);assert.equal(money.state('mari',now).cash,purse);const v=view(now);assert.ok(v.till>till+pays-10000&&v.till<=till+pays+4000);assert.equal(v.rounds.length,0);assert.ok(v.deals.every(d=>d.due>N));assert.equal(w.waste.skill('mari').rounds,0,'not one of Kolm Kotti\'s')
  mari.say({own:true},now+=200);assert.equal(w.waste.all().length,0,'nobody\'s bins are full')
})
test('another player drives a round of the firm: only when the owner lets them, for a share out of the till, and two of them make no money out of nothing',()=>{
  const {w,mari,say,view,firms,money}=town();let now=T0;const teine=put(player(w,'teine',T0),yard.x,yard.z),k=firms.jaatmed.rowOf('mari')
  for(let i=0;i<3;i++)say(mari,{op:'sign',p:wanted(view(now)),price:'tava'},now+=200);teine.say({own:k},now+=200);assert.equal(w.waste.all().length,0,'not asked for');assert.ok(say(mari,{op:'open',on:true},now+=200)[0].did);teine.say({own:k+99},now+=200);assert.equal(w.waste.all().length,0)
  const cash=u=>money.state(u,now).cash,had=[cash('mari'),cash('teine'),view(now).till];teine.say({own:k},now+=200);const ids=run(w).own.ids,pays=ids.map(p=>payOf(p,'tava')).reduce((a,b)=>a+b);assert.equal(view(now).rounds[0].who,FRIEND);now=play(w,[teine],now)
  const share=Math.floor(pays*R.friend/100);assert.equal(cash('teine'),had[1]+share);assert.equal(cash('mari'),had[0]);assert.ok(view(now).till<=had[2]+pays-share*100+4000,'the share came out of the till');assert.ok(view(now).book.some(l=>l.kind==='friend'&&l.cents===-share*100))
  // Driven off and left: nothing is paid for what was not done.
  now+=4*DAY;say(mari,{op:'load',to:'paras'},now);const v=view(now);if(v.rest)say(mari,{op:'wake'},now+=200);const was=cash('teine');put(teine,yard.x,yard.z).say({own:k},now+=200);assert.equal(w.waste.all().length,1);teine.say({quit:true},now+=200);assert.equal(cash('teine'),was);assert.equal(view(now).rounds.length,0);assert.ok(dueOn(view(now),dayNumber(dayOf(now))).length)
})
test('two on one round of the firm: the loader who is not the owner gets the share, the owner the till',()=>{
  const {w,mari,say,view,money}=town();let now=T0;const teine=put(player(w,'teine',T0),yard.x,yard.z);for(let i=0;i<2;i++)say(mari,{op:'sign',p:wanted(view(now)),price:'tava'},now+=200)
  mari.say({own:true},now+=200);put(teine,lorry(w).x+3,lorry(w).z).say({join:run(w).id},now+=200);assert.equal(run(w).crew.length,1,'nobody was asked for')
  say(mari,{op:'open',on:true},now+=200);teine.say({join:run(w).id},now+=200);assert.equal(run(w).crew.length,2);const had=[money.state('mari',now).cash,money.state('teine',now).cash];now=play(w,[mari,teine],now);assert.equal(money.state('mari',now).cash,had[0]);assert.ok(money.state('teine',now).cash>had[1])
})
test('what everybody sees: whose bins stand where and where the staff\'s lorries are, sent once and again only when it is another',()=>{
  const {w,mari,say,view}=town();let now=T0;const q=put(player(w,'keegi',T0),P.byId.pakk.x,P.byId.pakk.z);say(mari,{op:'sign',p:wanted(view(now)),price:'tava'},now+=200)
  const heard=()=>w.out.filter(([t,m])=>t===q.s&&m.jaat);w.out.length=0;wasteFirmTick(w,now);assert.equal(heard().length,1);const f=heard()[0][1].jaat.firms[0];assert.equal(f.name,look.name);assert.equal(f.ids.length,1);assert.ok(!JSON.stringify(f).includes('mari'));wasteFirmTick(w,now+1000);assert.equal(heard().length,1,'nothing new');put(q,0,0)
  const c=Staff.candidates(view(now),now).find(q=>q.bad!=='late');say(mari,{op:'hire',n:c.n},now+=200);say(mari,{op:'sign',p:wanted(view(now)),price:'tava'},now+=200);const l=firmsNow(w,now+20*60e3)[0].rounds;assert.equal(l.length,1);assert.ok(l[0].ts.length);assert.ok(!('broke' in l[0]));w.out.length=0;wasteFirmTick(w,now+20*60e3);assert.equal(heard().length,0,'too far away')
})
test('rounds for Kolm Kotti are counted when they are driven to the end; the words are fit to be spoken',()=>{
  const w=world(':memory:'),p=put(player(w,'mina'),W.bossAt.x,W.bossAt.z);let now=1e9;p.say({take:true},now);w.waste.set({seed:5},now);assert.ok(!mayFound(w.waste.skill('mina')));now=play(w,[p],now);assert.deepEqual(w.waste.skill('mina'),{rounds:1});assert.equal(w.out.map(([,m])=>m.prygi?.over).find(Boolean).rounds,1);assert.deepEqual(w.waste.skill(''),{rounds:0});w.waste.close()
  for(const l of voiced()){assert.ok(/^[mw]$/.test(l.voice));assert.ok(l.text.length<130&&!/\d/.test(l.text),l.text)}
  for(const [k,s] of Object.entries(surprises)){assert.ok(s.jaatmed);assert.equal(s.near.length,2);assert.ok(s.far);assert.ok(chanceLooks[k],k)}
  assert.ok(Object.keys(stuff).every(k=>stuffKeys.includes(k)));assert.ok(seen(fresh(T0)).lorries.length)
})
