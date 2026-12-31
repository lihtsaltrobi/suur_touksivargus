// B2109: the story of a player's own waste firm: when it begins, what is remembered, both ends and the way back, what it takes from the
// firm, whose story it is, and that nothing counts twice.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import * as S from '../public/waste-story-rules.js'
import {fresh as firm,places,dayNumber,R} from '../public/waste-firm-rules.js'
import {businessStore} from '../server/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {wasteStory} from '../server/waste-story.mjs'
import {missionOf} from '../public/missions.js'
import {world,T0} from './mission-world.mjs'

const N=dayNumber
const rich=(now,n=7)=>{const b=firm(now);b.till=1e6;b.fame=70;b.deals=places.slice(0,n).map(({id})=>({p:id,price:'tava',due:N(b.day)+3,late:0,done:0,m:0,quiet:N(b.day)+99}));return b}
// What a player of each kind would decide wherever something is asked.
const players={
  pere:{kapp:'kennole',raamat:'jata',peatus:'tee',toost:'nali',leht:'ei',teene:'tee',virve:'vana',koht:'mooda',kasi:'labidas'},
  aus:{kapp:'politsei',raamat:'jata',peatus:'mooda',toost:'leida',leht:'anna',teene:'ei',virve:'saask',koht:'leiavad',kasi:'tass'},
  segu:{kapp:'peida',raamat:'loe',peatus:'vaata',toost:'vaiki',leht:'ei',teene:'ei',virve:'laev',koht:'mooda',kasi:'tass'},
  tagasi:{kapp:'kennole',raamat:'loe',peatus:'tee',toost:'nali',leht:'anna',teene:'ei',virve:'saask',koht:'leiavad',kasi:'tass'},
  hiline:{kapp:'politsei',raamat:'loe',peatus:'mooda',toost:'leida',leht:'ei',teene:'tee',virve:'vana',koht:'mooda',kasi:'labidas'}
}
// The ways back are asked in the fourth mission, of who has gone some way; the last hand only while it is held out.
const when={raskekast:['kapp','raamat'],kotlet:['peatus'],juubel:['toost'],kviitung:['leht','teene','virve'],talgud:['koht','kasi']}
function walk(want){
  let s=S.fresh(0),b=rich(T0);const said=[]
  for(const id of S.order){
    const chose={...s.chose}
    for(const k of when[id]){
      if(k==='leht'&&S.side(chose)!=='pere'||k==='teene'&&S.side(chose)!=='aus')continue
      if(k==='kasi'&&!S.offered(chose,want.kasi)){chose.kasi=want.kasi==='tass'?'labidas':'tass';continue}
      chose[k]=want[k]
    }
    said.push(...S.touch(b,S.news(s,chose),T0));s=S.won(s,id,chose,1)
  }
  return {s,b,said}
}

test('a pure, an honest and a mixed player each reach their end; both ends are there for who turns round, and it costs',()=>{
  for(const [who,end] of [['pere','pere'],['aus','aus'],['segu','aus'],['tagasi','aus'],['hiline','pere']]){
    const {s,b,said}=walk(players[who]);assert.equal(s.end,end,who+' '+S.lean(s.chose));assert.deepEqual(s.done,S.order);assert.equal(S.nextOf(s),end==='pere'?'istung1':'hange','the family rings on (B2110), or the city (B2111)')
    assert.ok(b.deals.length>=1&&b.lorries.length>=1&&b.fame>0,who+': the firm is still there')
    const t=S.sentence(s.chose,s.end);assert.ok(/^Sa .+ ja .+\. Sa .+ ja .+\. Nüüd on sul/.test(t),t)
    if(who==='tagasi')assert.ok(said.filter(t=>/Kaotasid ühe lepingu/.test(t)).length>=1,'the way back takes a contract')
    if(who==='hiline')assert.ok(b.fame<70||b.lorries.some(l=>l.down),'a favour costs too')
  }
  // Far to one side the other hand is not held out.
  const {tagasi,...far}={...players.pere};void tagasi;delete far.kasi
  assert.equal(S.offered(far,'tass'),false);assert.equal(S.offered(far,'labidas'),true);assert.equal(S.offered(players.aus,'labidas'),false);assert.ok(S.offered({},'tass')&&S.offered({},'labidas'))
})
test('every way through the story ends, whatever is decided',()=>{
  let n=0;const ends=new Set(),keys=Object.keys(S.decisions)
  const go=(i,want)=>{if(i<keys.length){for(const v of Object.keys(S.decisions[keys[i]]))go(i+1,{...want,[keys[i]]:v});return}
    const {s,b}=walk(want);n++;ends.add(s.end);assert.ok(s.end==='pere'||s.end==='aus');assert.ok(b.deals.length>=1&&b.lorries.length>=1)}
  go(0,{});assert.equal(ends.size,2);assert.ok(n>1000)
})
test('people remember deeds, four at most, and nobody is shown a number',()=>{
  const {s}=walk(players.pere)
  for(const who of Object.keys(S.names)){const l=S.memory(s.chose,who);assert.ok(l.length<=4);for(const t of l)assert.ok(!/\d/.test(t),t)}
  assert.ok(S.memory(s.chose,'vanahaerra').length===4);assert.equal(S.memory({},'kenno').length,0);assert.deepEqual(S.clean({kapp:'x',kostyym:'grill',raamat:'loe'}),{raamat:'loe'})
  for(const l of S.spoken())assert.ok(l.text.length<=110,l.text)
  assert.notDeepEqual(S.mood(players.pere),S.mood(players.aus))
})
test('what it does to the firm: contracts come and go, the last one and the last lorry never',()=>{
  const b=rich(T0,3),n=b.deals.length;S.touch(b,['peatus:tee'],T0);assert.equal(b.deals.length,n+3);assert.equal(b.deals.filter(d=>d.pere).length,3)
  S.touch(b,['leht:anna'],T0);assert.equal(b.deals.length,n+2);assert.equal(b.deals.filter(d=>d.pere).length,2,'theirs goes first')
  const full=rich(T0,R.deals);S.touch(full,['peatus:tee'],T0);assert.equal(full.deals.length,R.deals)
  const one=rich(T0,1);S.touch(one,['leht:anna','virve:saask'],T0);assert.equal(one.deals.length,1);assert.ok(one.fame<70)
  const l=rich(T0);S.touch(l,['teene:tee'],T0);assert.equal(l.lorries[0].down,0,'the only lorry is not lent')
  l.lorries.push({i:2,type:'uus',down:0});S.touch(l,['teene:tee'],T0);assert.equal(l.lorries.filter(q=>q.down>T0).length,1)
})
test('the server: it begins with six contracts, a good name and five days of work, waits for an answer, counts a mission once, survives a restart',()=>{
  const dir=mkdtempSync(join(tmpdir(),'touks-lugu-')),path=join(dir,'g.sqlite')
  const open=()=>{const money=moneyStore(path,{},true);money.open('mari','tab-aaaaaaa1',T0);const firms=businessStore(money,{skill:()=>({rounds:9})});return {money,firms,story:wasteStory(money,firms)}}
  let o=open();o.money.adjust('mari',5000,T0,'cash','bourse','test')
  assert.equal(o.story.ready('mari',T0),false,'no firm')
  assert.ok(o.firms.jaatmed.buy('mari',{room:'city'},{name:'Kastid',colour:2,sign:'kass',price:R.price,card:false},'k1-aaaaaaaa',T0).ok)
  let t=T0+60e3;assert.equal(o.story.ready('mari',t),false,'too young')
  const put=o.money.db.prepare("INSERT INTO business_book(who,id,day,kind,cents,n) VALUES ('mari','jaatmed',?,'sales',100,1)");for(const d of ['20','21','22','23'])put.run('2026-12-'+d)
  o.firms.jaatmed.does('mari',b=>{Object.assign(b,{deals:rich(t).deals.slice(0,6),fame:70});return {ok:true}},t);assert.equal(o.story.ready('mari',t+=60e3),false,'four days are not five')
  put.run('2026-12-19');assert.equal(o.story.ready('mari',t+=60e3),true);assert.equal(o.story.ready('mari',t+=60e3),false,'rings once')
  let v=o.story.view('mari');assert.equal(v.open,'raskekast');assert.equal(v.call.heard,false);assert.ok(v.worker.name);assert.ok(!('lean' in v))
  o.money.close();o=open();assert.equal(o.story.view('mari').open,'raskekast','an unanswered call waits');assert.ok(o.story.heard('mari',t));assert.ok(!o.story.heard('mari',t))
  assert.ok(o.story.may('mari','raskekast'));assert.ok(!o.story.may('mari','kotlet'));assert.ok(!o.story.may('teine','raskekast'))
  assert.equal(o.story.won('mari','kotlet',{peatus:'tee'},t),null,'not out of order')
  assert.ok(o.story.won('mari','raskekast',{kapp:'kennole',raamat:'loe'},t));assert.equal(o.story.won('mari','raskekast',{kapp:'politsei'},t),null);assert.equal(o.story.choseOf('mari').kapp,'kennole')
  assert.equal(o.story.ready('mari',t+=60e3),false,'a rest first');assert.equal(o.story.ready('mari',t+=S.REST),true);assert.equal(o.story.view('mari').open,'kotlet')
  const had=o.firms.jaatmed.view('mari',t).deals.length;assert.ok(o.story.won('mari','kotlet',{...o.story.choseOf('mari'),peatus:'tee'},t));assert.equal(o.firms.jaatmed.view('mari',t).deals.length,had+3)
  o.money.close();rmSync(dir,{recursive:true,force:true})
})

// ---- The engine: a mission of one's own story, with a friend along.
const made={id:'omalugu',side:'prygi',owner:true,friend:40,title:'Oma',line:'Oma lugu',start:{x:0,z:0,label:'Õu'},pay:100,minutes:3,people:[1,6],folk:{kenno:{name:'Kenno',voice:'m'}},
  steps:[{id:'a',text:'Vali',cp:{x:0,z:0,a:0},do:[{kind:'choose',id:'kapp',text:'Kuhu?',options:[{id:'kennole',text:'A'},{id:'peida',text:'B'},{id:'politsei',text:'C',when:c=>c.raamat==='loe'}]}]},
    {id:'b',text:'Mine',cp:{x:100,z:0,a:0},bring:true,do:[{kind:'reach',text:'Mine',at:{x:120,z:0},r:4}]}]}
const of=id=>id==='omalugu'?made:missionOf(id)
const story=(log=[])=>({log,may:()=>true,choseOf:()=>({raamat:'jata'}),workerOf:()=>({name:'Katre',look:1,profile:{model:1}}),state:()=>null,view:()=>null,won(who,id,chose){log.push([who,id,{...chose}]);return log.length===1?{}:null}})
const two=g=>{const a=g.join('A'),b=g.join('B',{x:1,z:0});a.bot=b.bot=false;a.ask({party:{invite:b.p.id}},1600);b.ask({party:{yes:b.asks[0].id}},300);a.ask({mission:{start:'omalugu'}},400);return [a,b]}
const vote=(q,i)=>q.ask({mission:{act:{run:q.view.run,step:q.view.step,part:q.view.part,do:'choose',i}}},400)

test('the owner decides, the friend sees it, helps, has a day\'s pay, and nothing of the friend\'s own story is touched',()=>{
  const g=world({missionOf:of,testState:false});g.w.wasteStory=story();const [a,b]=two(g)
  g.run(600);assert.ok(a.view?.s,'began');assert.equal(b.view.lead,a.party.m);assert.equal(b.view.worker.name,'Katre');assert.deepEqual(b.view.s.no,[2],'what is not offered is told')
  vote(b,1);assert.equal(b.errors.at(-1),'owner');vote(a,2);assert.deepEqual(a.view.s.votes,{},'not offered');vote(a,0);g.run(600)
  assert.equal(b.view.step,1);assert.equal(b.view.chose.kapp,'kennole');assert.equal(b.view.chose.raamat,'jata');assert.equal(a.p.x,100,'there at once');assert.equal(b.p.x,100)
  const cash=[a,b].map(q=>q.cash());a.bot=b.bot=true;g.run(8000);assert.equal(a.view?.result,'won')
  assert.equal(a.cash()-cash[0],100);assert.equal(b.cash()-cash[1],40);assert.deepEqual(g.w.wasteStory.log,[[a.p.uid,'omalugu',{raamat:'jata',kapp:'kennole'}]])
  assert.ok(a.book.done.omalugu);assert.ok(!b.book.done.omalugu);assert.equal(b.book.kept.omalugu,undefined);g.done()
})
test('left by the owner it is over and kept for them alone; it goes on where it was, also over a restart',()=>{
  const g=world({missionOf:of,testState:false});g.w.wasteStory=story();const [a,b]=two(g)
  g.run(600);vote(a,1);g.run(600);assert.equal(a.view.step,1)
  const packed=g.engine.pack(g.w.parties.of(a.p.uid)),back=g.engine.unpack(packed,g.w.parties.of(a.p.uid),g.now);assert.equal(back.own,a.p.uid);assert.equal(back.lead,a.party.m);assert.equal(back.worker.name,'Katre')
  a.ask({mission:{out:true}},400);assert.equal(a.view.result,'left');assert.equal(a.book?.kept?.omalugu??g.book.kept(a.p.uid,'omalugu')?.step,1);assert.equal(g.book.kept(b.p.uid,'omalugu'),null)
  g.run(15e3);Object.assign(a.p,{x:0,z:0});a.ask({mission:{start:'omalugu'}},400);g.run(300);assert.equal(a.view.step,1);assert.equal(a.view.chose.kapp,'peida')
  g.w.wasteStory.may=()=>false;a.ask({mission:{out:true}},400);g.run(15e3);Object.assign(a.p,{x:0,z:0});a.ask({mission:{start:'omalugu'}},400);assert.equal(a.errors.at(-1),'story');g.done()
})
