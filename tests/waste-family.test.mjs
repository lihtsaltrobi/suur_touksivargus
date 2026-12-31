// B2110: the mafia road of the waste firm's story: steps, black money and the books, heat and who comes, what a mistake costs, the traitor
// who can be found out, that no way of keeping it brings money without end, and the server's half.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import * as F from '../public/waste-family-rules.js'
import * as S from '../public/waste-story-rules.js'
import {fresh as firm,places,dayNumber,R} from '../public/waste-firm-rules.js'
import {businessStore} from '../server/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {who as staffOf} from '../public/business-staff.js'
import {wasteStory} from '../server/waste-story.mjs'
import {run,kinds} from '../dev/waste-family-year.mjs'

const H=36e5,DAY=24*H,T0=Date.UTC(2026,11,24,10),pere={kapp:'kennole',peatus:'tee',toost:'nali',virve:'jaab',kasi:'labidas'}
const at=(o={})=>({...F.fresh(0),traitor:'kolk',...o})

test('after the spade the family rings, after the cup the city does; the end that was chosen stays',()=>{
  let s={...S.fresh(0),done:[...S.order],end:'pere',chose:pere};assert.equal(S.nextOf({...s,end:'aus'}),'hange')
  for(const [i,id] of F.order.entries()){assert.equal(S.nextOf(s),id);assert.equal(F.rankOf(s.done),i<1?0:i<4?1:i<7?2:3,id);s=S.won(s,id,{amet:'leida',lopp:'ise'},1);assert.equal(s.end,'pere')}
  assert.equal(S.nextOf(s),'viimane');assert.equal(s.chose.amet,'leida');assert.ok(S.memory(s.chose,'leida').length<=4)
  for(const d of Object.values(F.decisions))for(const o of Object.values(d))for(const [who,t] of Object.entries(o.who)){assert.ok(S.names[who],who);assert.ok(t.length<=110&&!/\d/.test(t),t)}
})
test('one of three talks: whoever was treated badly is likelier, nobody is out of it, and three jobs are enough to know',()=>{
  const w=F.weights({kapp:'politsei',toost:'leida'});assert.ok(w.kenno>w.kolk&&w.kenno>w.tootaja);for(const v of Object.values(F.weights(pere)))assert.ok(v>0)
  const got=new Set();for(let i=0;i<50;i++)got.add(F.draw(pere,i/50));assert.equal(got.size,3)
  for(const traitor of Object.keys(F.suspects)){
    let p=at({traitor});const parts=['teab1','teab2','teab3'],told=Object.keys(F.suspects)
    for(const [i,id] of ['pohi','kaitse','lepe'].entries()){assert.equal(F.answers(p,parts[i],told[i]).leke,told[i]===traitor?'jah':'ei');p=F.done(p,id,{[parts[i]]:told[i],tasu:'raha'},true,i*DAY*9).p}
    assert.deepEqual(p.tests.filter(t=>t.leak).map(t=>t.who),[traitor],'the one whose word came back');assert.equal(p.tests.length,3)
    assert.equal(F.hints(p).vihje,F.suspects[traitor].sign)
  }
  assert.equal(F.answers(at(),'teab1','keegi').leke,'ei');assert.equal(F.answers(at(),'jagu','pool'),null);assert.deepEqual(F.answers(at(),'nimi','kenno'),{oige:'ei',tegi:'kolk'})
  // Named: nobody tells any more.
  const p=F.done(at(),'reetur',{nimi:'kolk',saatus:'andeks',lopp:'ise'},true,0).p;assert.ok(p.named.right);assert.equal(F.answers(p,'teab1','kolk').leke,'ei');assert.equal(F.hints(p).vihje,undefined)
})
test('a job fills the jar, a leak costs, a second time brings half and only after a day',()=>{
  const {p}=F.done(at(),'pohi',{teab1:'keegi'},true,0),bad=F.done(at(),'pohi',{teab1:'kolk'},true,0).p,two=F.done(p,'pohi',{teab1:'keegi'},false,DAY*3).p
  assert.equal(p.black,170);assert.ok(bad.black<p.black&&bad.heat>p.heat);assert.equal(two.black-p.black,85)
  const done=F.order.slice(0,4);assert.equal(F.mayAgain(p,'pohi',done,H),false);assert.equal(F.mayAgain(p,'pohi',done,21*H),true);assert.equal(F.mayAgain(p,'lepe',F.order,99*DAY),false);assert.equal(F.mayAgain(p,'kaitse',done,99*DAY),false)
  assert.ok(F.done(at({black:1490}),'pohi',{},true,0).p.black<=F.F.jar);assert.equal(F.done(at(),'kaitse',{tasu:'sai'},true,0).p.black,0)
})
test('the books bear a part of what the firm earns; more than that is noticed, and is worse business',()=>{
  const c={raha:'leida'},limit=F.bears(Array(7).fill(40000),c);assert.equal(limit,160);assert.equal(F.bears([],c),F.F.least)
  const p=at({black:600}),ok=F.wash(p,160,{day:5,limit,chose:c,now:0});assert.equal(ok.over,false);assert.equal(ok.p.heat,0);assert.equal(ok.cents,12800);assert.equal(F.room(ok.p,5,limit),0);assert.equal(F.room(ok.p,6,limit),160)
  const more=F.wash(p,320,{day:5,limit,chose:c,now:0});assert.ok(more.over&&more.p.heat>40&&more.p.event?.id==='pealt');assert.ok(more.cents<ok.cents*2)
  // In two halves it is the same.
  const half=F.wash(ok.p,160,{day:5,limit,chose:c,now:0});assert.ok(half.over);assert.ok(Math.abs(half.p.heat-more.p.heat)<.01)
  for(const n of [0,-5,9,1.5,NaN,'50',601])assert.ok(F.wash(p,n,{day:5,limit,chose:c,now:0}).error,String(n))
  assert.ok(F.wash(at({black:600,event:{id:'reid',at:0}}),20,{day:5,limit,chose:c,now:0}).error)
})
test('heat goes by itself, and one visit waits at a time without growing while one is away',()=>{
  assert.equal(F.cool(at({heat:50}),DAY).heat,50-F.F.cool);assert.equal(F.cool(at({heat:50}),99*DAY).heat,0)
  let p=F.notice(at({heat:40}),0);assert.equal(p.event.id,'pealt');p=F.notice({...p,heat:70},1);assert.equal(p.event.id,'pealt');p=F.notice({...p,heat:90},2);assert.equal(p.event.id,'reid','a raid does not wait')
  for(const [id,v] of Object.entries(F.visits))for(const way of Object.keys(v.ways)){
    const q=at({heat:F.F.start[id]+3,black:400,event:{id,at:0}}),r=F.meet(q,way,10);assert.ok(r.said.length>10);assert.equal(r.p.event,null);assert.ok(r.p.heat<q.heat,id+' '+way);assert.ok(r.p.black>=0&&r.p.black<=400);assert.equal(F.notice({...r.p,heat:F.F.start[id]},20).event?.id===id,false,'not the same again at once')
  }
  assert.ok(F.meet(at(),'ilm',0).error);assert.ok(F.meet(at({event:{id:'pealt',at:0}}),'auto',0).error);assert.ok(F.meet(at({event:{id:'pealt',at:0}}),'toString',0).error)
  // The jar in the wrong hands is a sign of its own; the same lie works once.
  const s=at({heat:65,black:200,event:{id:'otsing',at:0}});assert.equal(F.meet(s,'kolk',0).p.black,100);assert.equal(F.meet(s,'kolk',0).p.tests[0].leak,true);assert.equal(F.meet(s,'kenno',0).p.black,200)
  const lie=q=>F.meet({...q,heat:40,event:{id:'pealt',at:0}},'vale',0).p;assert.ok(lie(at()).heat<20);assert.ok(lie(lie(at())).heat>40)
})
test('the boss sends somebody once a day; a held district keeps it quiet; the traitor brings nothing',()=>{
  const all=F.order.slice(0,-1),c={kasi2:'leida'};assert.ok(F.send(at(),{job:'kaup',who:'kenno'},F.order.slice(0,6),0).error);assert.ok(F.send(at(),{job:'x',who:'kenno'},all,DAY).error)
  const go=who=>F.send(at(),{job:'kaup',who},all,DAY).p,p=go('kenno');assert.ok(F.send(p,{job:'kaup',who:'kenno'},all,DAY).error);assert.equal(F.back(p,c,false,DAY+H/6),null)
  const a=F.back(p,c,false,DAY+H),b=F.back(p,c,true,DAY+H),bad=F.back(go('kolk'),c,false,DAY+H);assert.equal(a.p.black,100);assert.ok(b.p.heat<a.p.heat);assert.equal(bad.p.black,0);assert.ok(bad.p.heat>a.p.heat);assert.equal(bad.p.tests[0].leak,true)
  assert.ok(F.send(a.p,{job:'kaup',who:'kenno'},all,DAY+2*H).error);assert.ok(F.send(a.p,{job:'kaup',who:'kenno'},all,3*DAY).p)
  // The last meeting: three works, or two and a district; whoever has no gang is not shut out.
  assert.equal(F.left(at(),all,false),3);assert.equal(F.left(at({works:2}),all,true),0);assert.equal(F.left(at({works:3}),all,false),0);assert.equal(F.left(at(),F.order.slice(0,3),false),0)
})
test('the wrong name costs a person, a contract\'s worth of name or a friendship, never the firm; the end is there to be read',()=>{
  for(const who of ['tootaja','kolk','kenno']){const b=firm(T0);b.fame=60;b.people=[{n:3}];const t=F.blame(b,who,staffOf(b,b.people[0]).first);assert.ok(t);assert.ok(b.fame<60&&b.fame>0);assert.equal(b.people.length,who==='tootaja'?0:1);assert.equal(b.lorries.length,1)}
  const c={...pere,nimi:'kenno',saatus:'laev',lopp:'jagas'},p=F.done(at(),'reetur',c,true,0).p
  assert.deepEqual(F.familyEnd({done:F.order,chose:c,pere:p}),{lopp:'jagas',named:'kenno',right:false,traitor:'kolk',fate:'laev',heat:0});assert.equal(F.familyEnd({done:[],chose:{},pere:p}),null)
  assert.ok(F.gone(p,'kolk'));assert.ok(!F.hands(p,c).includes('kolk'));for(const k of Object.keys(F.decisions.lopp))assert.ok(F.lastWords[k])
})
test('sixty days: no way of keeping it brings more than a day\'s firm, and greed brings less than patience',()=>{
  const mean=k=>{let n=0,most=0;for(let s=1;s<=6;s++){const r=run(kinds[k],{seed:s});n+=r.aDay/6;most=Math.max(most,r.best)}return {n,most}}
  const careful=mean('careful'),greedy=mean('greedy'),loose=mean('loose');assert.ok(careful.n>80&&careful.n<=180,careful.n);assert.ok(greedy.n<careful.n,greedy.n+' '+careful.n);assert.ok(loose.n<careful.n);assert.ok(mean('idle').n<90);assert.equal(mean('lazy').n,0)
  // Twice as rich a firm: twice the books, not more than there is black money to put there.
  assert.ok(run(kinds.careful,{sales:3000}).aDay<=260)
})
test('the server: a call, a job, the till, a visit, a restart; nothing counts twice and nobody hears who it is',()=>{
  const dir=mkdtempSync(join(tmpdir(),'touks-pere-')),path=join(dir,'g.sqlite');let held=false
  const open=()=>{const money=moneyStore(path,{},true);money.open('mari','tab-aaaaaaa1',T0);const firms=businessStore(money,{skill:()=>({rounds:9})});return {money,firms,story:wasteStory(money,firms,{holds:()=>held,luck:()=>.5})}}
  let o=open(),t=T0;o.money.adjust('mari',5000,t,'cash','bourse','test');assert.ok(o.firms.jaatmed.buy('mari',{room:'city'},{name:'Kastid',colour:2,sign:'kass',price:R.price,card:false},'k1-aaaaaaaa',t).ok)
  o.firms.jaatmed.does('mari',b=>{b.till=1e5;b.fame=70;b.deals=places.slice(0,7).map(({id})=>({p:id,price:'tava',due:dayNumber(b.day)+30,late:0,done:0,m:0,quiet:dayNumber(b.day)+99}));return {ok:true}},t)
  o.story.set('mari',{done:[...S.order],end:'pere',chose:{...pere},next:0},t)
  assert.equal(o.story.ready('mari',t+=60e3),true);assert.equal(o.story.view('mari',t).open,'istung1');assert.equal(o.story.view('mari',t).pere.rank,0)
  assert.ok(o.story.won('mari','istung1',{amet:'leida',vanne:'kohv'},t));assert.equal(o.story.won('mari','istung1',{amet:'kenno'},t),null)
  const secret=o.story.state('mari').pere.traitor;assert.ok(F.suspects[secret]);assert.ok(!JSON.stringify(o.story.view('mari',t).pere).includes(secret))
  assert.equal(o.story.may('mari','kaovad',t),false,'not before the call');assert.ok(o.story.ready('mari',t+=20*60e3));assert.ok(o.story.may('mari','kaovad',t))
  o.story.won('mari','kaovad',{kastid:'alles'},t);assert.equal(o.story.view('mari',t).pere.black,130);assert.equal(o.story.may('mari','kaovad',t),false);assert.equal(o.story.won('mari','kaovad',{},t),null)
  assert.ok(o.story.act('mari',{op:'wash',n:50,key:'a1'},t).error,'an errand boy sees no books')
  t+=21*H;assert.ok(o.story.may('mari','kaovad',t));assert.ok(o.story.won('mari','kaovad',{kastid:'tagasi',amet:'kolk'},t));assert.equal(o.story.choseOf('mari',t).kastid,'alles','a job done again is not remembered')
  for(const [id,c] of [['pohi',{teab1:secret}],['istung2',{raha:'virve',luik:'raagi'}]]){o.story.ready('mari',t+=20*60e3);assert.ok(o.story.won('mari',id,c,t),id)}
  assert.equal(o.story.answers('mari','teab2',secret).leke,'jah')
  const cash=()=>o.firms.jaatmed.view('mari',t).till,was=cash(),black=o.story.view('mari',t).pere.black
  assert.ok(o.story.act('mari',{op:'wash',n:40,key:'a2'},t).ok);assert.ok(o.story.act('mari',{op:'wash',n:40,key:'a2'},t).ok);assert.equal(cash()-was,3520);assert.equal(o.story.view('mari',t).pere.black,black-40)
  assert.ok(o.firms.jaatmed.view('mari',t).book.some(l=>l.kind==='erivedu'&&l.cents===3520))
  o.money.close();o=open();assert.equal(o.story.state('mari').pere.traitor,secret);assert.equal(o.story.view('mari',t).pere.black,black-40)
  // The raid: the only lorry stays.
  o.story.set('mari',{pere:{...o.story.state('mari').pere,heat:95,at:t,event:null}},t);assert.equal(o.story.stirs('mari',t+=60e3),'door');assert.equal(o.story.view('mari',t).pere.event.id,'reid');assert.equal(o.story.stirs('mari',t+=60e3),'')
  assert.match(o.story.act('mari',{op:'meet',way:'auto',key:'a3'},t).said,/^Ainsat autot/);assert.equal(o.firms.jaatmed.view('mari',t).lorries[0].down>t,false);assert.equal(o.story.view('mari',t).pere.event,null)
  for(const bad of [{},{op:'wash',n:1e9,key:'z'},{op:'send',job:'kaup',who:'kenno',key:'y'},{op:'x',key:'w'},{op:'wash',n:20,key:{}}])assert.ok(o.story.act('mari',bad,t).error)
  assert.ok(o.story.act('teine',{op:'wash',n:20,key:'q'},t).error)
  // The last meeting waits for works, and rings once they are done.
  o.story.set('mari',{done:[...S.order,...F.order.slice(0,-1)],call:null,next:0,pere:{...o.story.state('mari').pere,heat:0,works:2}},t);assert.equal(o.story.ready('mari',t+=60e3),false);assert.equal(o.story.view('mari',t).pere.wait,1)
  assert.ok(o.story.act('mari',{op:'send',job:'kastid',who:'kenno',key:'b1'},t).ok);assert.equal(o.story.stirs('mari',t+=60e3),'');assert.equal(o.story.stirs('mari',t+=21*60e3),'back');assert.ok(o.story.view('mari',t).pere.tale)
  held=true;assert.ok(o.story.ready('mari',t+=60e3));assert.equal(o.story.view('mari',t).open,'reetur')
  const people=o.firms.jaatmed.view('mari',t).people.length;o.story.won('mari','reetur',{nimi:'keegi',saatus:'laev',lopp:'kenno'},t);const v=o.story.view('mari',t);assert.equal(v.pere.named.true,secret);assert.equal(v.end,'pere');assert.equal(v.open,'');assert.equal(o.firms.jaatmed.view('mari',t).people.length,people)
  // Whoever worked beside one leaves when blamed for nothing, and when they talked and were sent away; forgiven they stay.
  for(const [traitor,nimi,saatus,goes] of [['kenno','tootaja','andeks',true],['tootaja','tootaja','laev',true],['tootaja','kolk','saask',true],['tootaja','tootaja','andeks',false],['kolk','kolk','laev',false]]){
    let first;o.firms.jaatmed.does('mari',b=>{b.people=[{n:3,k:'crew',from:0}];first=staffOf(b,b.people[0]).first;return {ok:true}},t)
    const s=o.story.state('mari');o.story.set('mari',{done:s.done.filter(d=>d!=='reetur'),worker:{name:first},pere:{...s.pere,traitor,named:null}},t)
    assert.ok(o.story.won('mari','reetur',{nimi,saatus,lopp:'ise'},t));assert.equal(o.story.workerOf('mari').name!==first,goes,traitor+nimi+saatus);assert.equal(o.firms.jaatmed.view('mari',t).people.length,goes?0:1)
  }
  o.money.close();rmSync(dir,{recursive:true,force:true})
})
