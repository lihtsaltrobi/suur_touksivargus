// B2111: the honest road of the waste firm's story and the ends of both roads: the tender, the plant's line, what the rival does, what a
// row of warned risks leads to, that neither road pays clearly better, and the server's half.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import * as C from '../public/waste-clean-rules.js'
import * as F from '../public/waste-family-rules.js'
import * as S from '../public/waste-story-rules.js'
import {fresh as firm,places,dayNumber,acts,seen,R} from '../public/waste-firm-rules.js'
import {businessStore} from '../server/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {wasteStory} from '../server/waste-story.mjs'
import {run,kinds,bestLine} from '../dev/waste-clean-year.mjs'
import {run as familyRun,kinds as familyKinds} from '../dev/waste-family-year.mjs'

const H=36e5,DAY=24*H,T0=Date.UTC(2026,11,24,10),aus={kapp:'politsei',peatus:'mooda',toost:'leida',virve:'saask',kasi:'tass'}
const good={hind:'aus',lubadus:'tosi',villem:'tee',lugu:'tosi',aeg:'hoiata',streik:'ise',abi:'kool',pidu:'tops'},bad={hind:'alla',lubadus:'koik',villem:'palka',lugu:'vale',aeg:'koik',streik:'murdjad',abi:'oma',pidu:'saast'}
const own=(n=7)=>{const b=firm(T0);b.deals=places.slice(0,n).map(({id})=>({p:id,price:'tava',due:dayNumber(b.day)+2,late:0,done:0,m:0,quiet:0}));b.till=1e5;b.fame=70;return b}

test('after the cup the city rings, and both roads come to one last evening',()=>{
  for(const [end,list] of [['aus',C.order],['pere',F.order]]){
    let s={...S.fresh(0),done:[...S.order],end,chose:{}};for(const id of [...list,C.LAST]){assert.equal(S.nextOf(s),id);s=S.won(s,id,id===C.LAST?{ots:'aukodanik'}:{},1);assert.equal(s.end,end)}
    assert.equal(S.nextOf(s),'');assert.equal(S.lastOf(s),'aukodanik')
  }
  assert.ok(S.won({...S.fresh(0),done:[...S.order,...C.order.slice(0,-1)],end:'aus'},'laulupidu',{},0).next>=C.C.rest,'the last evening waits for another day')
  const all=[S.decisions,F.decisions].flatMap(o=>Object.keys(o));for(const [k,d] of Object.entries(C.decisions)){assert.ok(!all.includes(k),k);for(const o of Object.values(d))for(const [who,t] of Object.entries(o.who)){assert.ok(S.names[who],who);assert.ok(t.length<=110&&!/\d/.test(t),t)}}
})
test('the tender: price, promise, name and days count; nobody is left without work, and the best price is not the lowest',()=>{
  const got=new Set();for(const hind of ['alla','aus','kallis'])for(const lubadus of ['koik','tosi','vana'])for(const fame of [20,50,70,90])for(const late of [0,1]){const c=C.tender({hind,lubadus},{fame,late});got.add(c);assert.ok(C.cities[c])}
  assert.equal(got.size,3);assert.equal(C.tender({hind:'aus',lubadus:'tosi'},{fame:70}),'terve','an honest offer of a good firm wins it all');assert.equal(C.tender({hind:'aus',lubadus:'tosi'},{fame:30,late:1}),'aar')
  const take=(hind,city)=>C.brings({...C.fresh(0),city,order:{line:bestLine('tava'),to:'',load:'tava',day:1}},{hind}).sort
  assert.ok(take('aus','terve')>take('alla','terve'));assert.ok(take('kallis','pool')>take('aus','aar'))
  assert.deepEqual(C.answers({hind:'aus'},'lubadus','tosi',{fame:70}),{linn:'terve'});assert.equal(C.answers({},'hind','aus',{}),null)
})
test('the line: every load has an order without a fault, no order does for all of them, and each fault is told in words',()=>{
  const best=new Set();for(const [id,l] of Object.entries(C.loads)){const o=bestLine(id),s=C.sorted(id,o);assert.equal(s.share,1,id);assert.deepEqual(s.faults,[]);best.add(o.join());assert.equal(C.sorted(id,[...o].reverse()).faults.length,l.before.length);assert.ok(C.sorted(id,[...o].reverse()).share>=C.C.floor)}
  assert.ok(best.size>=5);for(const o of best)assert.ok(Object.keys(C.loads).some(id=>C.sorted(id,o.split(',')).share<.8),o)
  const seenLoads=new Set();for(let d=0;d<60;d++)seenLoads.add(C.loadOf(d));assert.equal(seenLoads.size,6);for(const no of [null,[],['soel','soel','ohk','kasi'],['soel','magnet','ohk'],'soel'])assert.equal(C.isLine(no),false)
})
test('the plant runs once a day when it is sent to, brings its money when the belt stops, and nothing by itself',()=>{
  let p={...C.fresh(0),city:'terve'};assert.ok(C.run(C.fresh(0),{line:bestLine('tava')},DAY).error);assert.equal(C.back(p,{},0,9*DAY),null)
  assert.ok(C.run(p,{line:null,to:'soe'},DAY).error,'no fire without a boiler');const r=C.run(p,{line:bestLine(C.loadOf(1))},DAY);p=r.p
  assert.ok(C.run(p,{line:bestLine('tava')},DAY+1).error);assert.equal(C.back(p,{},0,DAY+1),null);const b=C.back(p,{hind:'aus'},0,DAY+C.C.wait);assert.ok(b.cents>5000&&b.fame===1);assert.equal(b.p.order,null)
  assert.ok(C.run(b.p,{line:bestLine('tava')},DAY+2*H).error,'once a day');const m=C.buy(b.p,'katel');assert.equal(m.till,C.C.boiler*100);assert.ok(C.buy(m.p,'katel').error)
  assert.ok(C.run(m.p,{line:bestLine('tava'),to:'x'},2*DAY).error);const f=C.run(m.p,{line:null,to:'soe'},2*DAY);assert.equal(f.p.risks.length,1);assert.ok(C.back(f.p,{},0,3*DAY).cents<b.cents);assert.equal(C.energy('oma',5,0),0);assert.ok(C.energy('oma',5,3)>C.energy('oma',5,1))
  const t=C.town(m.p,{id:'paide',how:'koos'},C.order);assert.ok(t.p.towns.paide);assert.ok(C.town(t.p,{id:'paide',how:'osta'},C.order).error);assert.ok(C.town(m.p,{id:'paide',how:'koos'},[]).error);assert.ok(C.town(m.p,{id:'__proto__',how:'koos'},C.order).error)
})
test('the rival: one thing at a time, a way out of each that costs little, and each dirty way is warned of beforehand',()=>{
  const got=new Set();for(let nr=0;nr<40;nr++){const p=C.notice({...C.fresh(0),city:'pool',nr,next:0},1,3);got.add(p.event.id);assert.equal(C.notice(p,DAY*50,3),p)}
  assert.equal(got.size,5);assert.equal(C.notice(C.fresh(0),DAY*50,3).event,null,'not before the contract')
  for(const [id,v] of Object.entries(C.visits)){
    assert.ok(v.title&&v.text.length<=240);const ways=C.waysOf({event:{id}});assert.ok(ways.length>=2)
    for(const w of ways)for(const deeds of [{fame:80,late:0},{fame:30,late:1}]){
      const p={...C.fresh(0),city:'pool',event:{id,at:0},risks:['a','b','c','d']},r=C.meet(p,w.id,DAY,deeds);assert.ok(r.said,id+w.id);assert.equal(r.p.event,null);assert.ok(r.till<=C.C.stop*100)
      if(id!==C.STOP)assert.equal(r.p.risks.length>p.risks.length,!!w.warn,id+' '+w.id)
    }
    if(id!==C.STOP)assert.ok(ways.some(w=>!w.warn),id)
  }
  assert.ok(C.meet(C.fresh(0),'pump',0).error);assert.ok(C.meet({...C.fresh(0),event:{id:'rehvid'}},'__proto__',0).error)
})
test('the ends: each can be reached on both roads; the spade only after a row of warnings and one last word that was not heard',()=>{
  const p=C.fresh(0);assert.deepEqual(C.offered({...aus,...good},p),['aukodanik']);assert.ok(C.offered({...aus,...bad},p).includes('kuningas'))
  const fam={amet:'leida',kastid:'tagasi',luik:'raagi',tasu:'sai',jagu:'pool',kahtlus:'vaikselt',saatus:'andeks'},hard={amet:'kenno',luik:'hirm',tasu:'raha',jagu:'koik',raha:'ise',kahtlus:'koik',saatus:'laev'}
  assert.deepEqual(C.offered({...fam,lopp:'valja'},null),['aukodanik']);assert.deepEqual(C.offered({...hard,lopp:'ise'},null),['kuningas'])
  // Whatever one decides, an end is held out, and never the spade by itself.
  const keys=Object.keys(C.decisions).filter(k=>k!=='ots');for(let n=0;n<4000;n++){const c={};let v=n*7919;for(const k of keys){const l=Object.keys(C.decisions[k]);c[k]=l[v%l.length];v=Math.floor(v/3)+n}const l=C.offered(c,p);assert.ok(l.length&&!l.includes('labidas'))}
  // One risk, or three, is never enough.
  for(const c of [{hind:'alla'},{hind:'alla',lubadus:'koik',lugu:'vale'}])assert.equal(C.mustStop(c,p),false);assert.ok(C.mustStop(bad,p));assert.ok(C.mustStop(hard,null),'on the family\'s road too')
  const stop=C.meet({...p,event:{id:C.STOP,at:0}},'peatu',1),on=C.meet({...p,event:{id:C.STOP,at:0}},'edasi',1);assert.equal(C.mustStop(bad,stop.p),false);assert.ok(!C.offered(bad,stop.p).includes('labidas'));assert.deepEqual(C.offered(bad,on.p),['labidas']);assert.equal(C.mustStop(bad,on.p),false)
  assert.deepEqual(C.hints(bad,on.p),{seis:'labidas'})
})
test('what an end leaves: the firm goes on after each, with one lorry and one contract at the least',()=>{
  for(const ots of Object.keys(C.decisions.ots)){const b=own();b.lorries.push({i:2,type:'uus',down:0},{i:3,type:'elekter',down:0});b.people=[{n:3,k:'crew',from:0},{n:4,k:'crew',from:0}];const was=b.deals.length
    assert.ok(S.touch(b,['ots:'+ots],T0).length);assert.equal(seen(b,T0).lopp,ots);assert.ok(C.ends[ots])
    if(ots==='labidas'){assert.equal(b.deals.length,1);assert.equal(b.lorries.length,1);assert.equal(b.people.length,1);assert.equal(b.till,R.cash);assert.ok(b.rest===false)}else assert.ok(b.deals.length>=was)}
  // A round under way is driven to its end.
  const b=own();b.lorries.push({i:2,type:'uus',down:0});b.rounds=[{i:1,m:2,who:-1,ids:[b.deals[3].p],did:[]}];S.touch(b,['ots:labidas'],T0);assert.equal(b.rounds.length,1);assert.ok(b.lorries.some(l=>l.i===2));assert.ok(b.deals.some(d=>d.p===b.rounds[0].ids[0]));assert.equal(b.deals.length,1)
  const e=own();assert.ok(acts.buy(e,{type:'elekter',price:R.lorries.elekter.price},T0).error);e.volt=1;e.till=1e6;assert.ok(acts.buy(e,{type:'elekter',price:R.lorries.elekter.price},T0).ok)
})
test('a year of each road: neither pays clearly better, reading the load pays, and the dirty ways do not',()=>{
  const a=run(kinds.careful,{days:365}).aDay,f=familyRun(familyKinds.careful,{days:365}).aDay;assert.ok(Math.abs(a-f)<=.15*f,a+' '+f);assert.ok(a<=180)
  assert.ok(run(kinds.blind,{days:365}).aDay<a-15);assert.ok(run(kinds.dirty,{days:365}).aDay<a-30);assert.ok(run(kinds.lazy,{days:365}).aDay<a/2);const keen=run(kinds.keen,{days:365});assert.ok(keen.aDay<a+30&&keen.best<=180)
})
test('the server: the call, the plant, a visit, the last word and the end; nothing counts twice and a restart loses nothing',()=>{
  const dir=mkdtempSync(join(tmpdir(),'touks-aus-')),path=join(dir,'g.sqlite')
  const open=()=>{const money=moneyStore(path,{},true);money.open('mari','tab-aaaaaaa1',T0);const firms=businessStore(money,{skill:()=>({rounds:9})});return {money,firms,story:wasteStory(money,firms,{luck:()=>.5})}}
  let o=open(),t=T0;o.money.adjust('mari',5000,t,'cash','bourse','test');assert.ok(o.firms.jaatmed.buy('mari',{room:'city'},{name:'Kastid',colour:2,sign:'kass',price:R.price,card:false},'k1-aaaaaaaa',t).ok)
  o.firms.jaatmed.does('mari',b=>{b.till=2e5;b.fame=70;b.deals=places.slice(0,7).map(({id})=>({p:id,price:'tava',due:dayNumber(b.day)+60,late:0,done:0,m:0,quiet:dayNumber(b.day)+99}));return {ok:true}},t)
  const cash=()=>o.firms.jaatmed.view('mari',t).till,aus_=()=>o.story.view('mari',t).aus
  o.story.set('mari',{done:[...S.order],end:'aus',chose:{...aus},next:0},t);assert.equal(o.story.ready('mari',t+=60e3),true);assert.equal(o.story.view('mari',t).open,'hange')
  assert.deepEqual(o.story.answers('mari','lubadus','tosi',{hind:'aus'}),{linn:'terve'});assert.ok(o.story.deed('mari',{op:'run',line:bestLine('tava'),key:'a0'},t).error)
  assert.ok(o.story.won('mari','hange',{hind:'aus',lubadus:'tosi',linn:'terve'},t));assert.equal(o.story.won('mari','hange',{hind:'alla'},t),null);assert.equal(aus_().city,'terve');assert.ok(!('good' in aus_()),'what it leads to is not told')
  // A load: sent once, paid once, when the belt has stopped.
  const line=bestLine(aus_().load);let was=cash();assert.ok(o.story.deed('mari',{op:'run',line,key:'a1'},t).ok);assert.ok(o.story.deed('mari',{op:'run',line,key:'a1'},t).ok);assert.ok(o.story.deed('mari',{op:'run',line,key:'a2'},t).error)
  assert.equal(o.story.stirs('mari',t+=60e3),'');assert.equal(o.story.stirs('mari',t+=20*60e3),'back');assert.equal(cash()-was,6700);assert.equal(o.story.stirs('mari',t+=60e3),'');assert.ok(o.firms.jaatmed.view('mari',t).book.some(l=>l.kind==='jaam'&&l.cents===6700))
  was=cash();assert.ok(o.story.deed('mari',{op:'buy',what:'katel',key:'b1'},t).ok);assert.equal(was-cash(),35000);assert.equal(o.firms.jaatmed.view('mari',t).volt,1);assert.ok(aus_().sells.soe)
  o.money.close();o=open();assert.equal(aus_().boiler,true);assert.equal(aus_().works===undefined,true)
  // The rival, and a mission done again.
  const days=n=>{for(;n>0;n--){t+=DAY;o.firms.jaatmed.does('mari',b=>{b.seen=t;return {ok:true}},t)}} // the owner looks in
  days(5);assert.equal(o.story.stirs('mari',t),'door');const e=aus_().event;assert.ok(C.visits[e.id]);assert.ok(o.story.deed('mari',{op:'meet',way:e.ways[0].id,key:'c1'},t).said);assert.equal(aus_().event,null)
  for(const [id,c] of [['oovalve',{villem:'tee'}],['ajaleht',{lugu:'vale'}],['plaan',{aeg:'koik'}],['streik',{streik:'murdjad'}],['torm',{abi:'oma'}],['laulupidu',{pidu:'saast'}]]){assert.ok(o.story.ready('mari',(days(1),t+=60e3))||o.story.view('mari',t).open,id);assert.equal(o.story.view('mari',t).open,id);assert.ok(o.story.won('mari',id,c,t),id)}
  days(1);was=cash();assert.ok(o.story.may('mari','torm',t));assert.ok(o.story.won('mari','torm',{abi:'kool'},t));assert.equal(cash()-was,2700);assert.equal(o.story.may('mari','torm',t),false);assert.equal(o.story.choseOf('mari',t).abi,'oma')
  assert.ok(o.story.deed('mari',{op:'town',id:'paide',how:'koos',key:'d1'},t).ok)
  // Four warned risks: the phone waits until Virve has been answered.
  const s=o.story.state('mari');o.story.set('mari',{aus:{...s.aus,works:3,event:null},next:0},t);assert.ok(aus_().risks.length>=4);assert.equal(o.story.ready('mari',t+=60e3),false);assert.equal(o.story.stirs('mari',t),'door');assert.equal(aus_().event.id,C.STOP);assert.equal(o.story.ready('mari',t+=60e3),false)
  assert.ok(o.story.deed('mari',{op:'meet',way:'edasi',key:'e1'},t).ok);assert.ok(o.story.ready('mari',t+=60e3));assert.equal(o.story.view('mari',t).open,C.LAST);assert.equal(o.story.choseOf('mari',t).seis,'labidas')
  assert.ok(o.story.won('mari',C.LAST,{ots:'labidas'},t));const b=o.firms.jaatmed.view('mari',t);assert.equal(b.lopp,'labidas');assert.equal(b.deals.length,1);assert.ok(b.till<=R.cash);assert.equal(o.story.view('mari',t).open,'')
  assert.equal(o.firms.jaatmed.front(['mari'],t).lopp,'labidas')
  // On the family's road the same last word, and nothing else of this one.
  o.story.set('mari',{done:[...S.order,...F.order],end:'pere',call:null,next:0,aus:undefined,pere:{...F.fresh(t),named:{who:'kolk',right:true,true:'kolk',fate:'andeks'}},chose:{amet:'kenno',luik:'hirm',jagu:'koik',kahtlus:'koik',lopp:'ise'}},t)
  assert.equal(o.story.ready('mari',t+=60e3),false);assert.equal(o.story.stirs('mari',t),'door');assert.equal(aus_().event.id,C.STOP);assert.equal(aus_().city,undefined);assert.ok(o.story.deed('mari',{op:'run',line,key:'f0'},t).error)
  o.firms.jaatmed.does('mari',b=>{b.till=3e4;return {ok:true}},t);assert.ok(o.story.deed('mari',{op:'meet',way:'peatu',key:'f1'},t).ok);assert.equal(cash(),1e4);assert.ok(o.story.ready('mari',t+=60e3));assert.equal(o.story.choseOf('mari',t).seis,'kuningas')
  for(const no of [{},{op:'run',line:[1,2],key:'z'},{op:'town',id:'x',how:'y',key:'y'},{op:'meet',way:{},key:'w'},{op:'run',key:{}}])assert.ok(o.story.deed('mari',no,t).error);assert.ok(o.story.deed('teine',{op:'run',key:'q'},t).error)
  o.money.close();rmSync(dir,{recursive:true,force:true})
})
