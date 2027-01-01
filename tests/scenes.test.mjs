// B2013: the scenes a party sees together and the talk during play: the rules, the server's clock and votes, the voice list,
// and what the phone shows.
import test from 'node:test'
import assert from 'node:assert/strict'
import {world,party,T0} from './mission-world.mjs'
import {missions,missionOf} from '../public/missions.js'
import {faults,cpOf} from '../public/mission-rules.js'
import {F,T,need,lasts,toldAt,queue,speaking,lineMs,voicedOf,sceneFaults,placeOf,scriptOf,characters} from '../public/scene-rules.js'
import {canWatch,torn,canPlay,broken} from '../public/cutscene-rules.js'
import {chapters,acts} from '../public/story-acts.js'
import {seriesOf} from '../public/series-rules.js'
import {missions as listed,starts} from '../public/mission-starts.js'
import {startOf} from '../public/mission-list.js'
import {collect} from '../tools/voice-lines.mjs'
import {voiceId} from '../public/voice-rules.js'

const folk={a:{name:'Aa',voice:'w',look:1,profile:{model:1}},b:{name:'Bee',voice:'m'}}
const shots=[{cut:{pos:[0,2,-4],look:[0,1,0]},dur:12}],reach={kind:'reach',text:'t',at:{x:20,z:0},r:4}
const scene=(o={})=>({at:{x:0,z:5,a:0},told:'Aa ootas kaua. Nüüd on kiire.',cast:[{who:'a',at:[0,1.5]}],shots,lines:[{who:'a',text:'Tere, inimesed.'}],...o})
const tiny=(n,steps,o={})=>{
  const def={id:'tiny',title:'t',line:'l',start:{x:0,z:0,label:'s'},pay:100,debug:true,folk,steps:steps.map((s,i)=>({id:'s'+i,text:'t',...s})),...o}
  const g=world({missionOf:id=>id==='tiny'?def:null}),all=party(g,n,'tiny',def.start);for(const q of all)q.bot=false
  return {g,all,a:all[0],b:all[1],def}
}
const word=(q,o)=>q.ask({mission:{film:{run:q.view.run,step:q.view.step,...o}}})
// Every watching page says so every two seconds.
const watch=(g,l,ms,each)=>{let next=0;return g.run(ms,()=>{if(g.now>=next){next=g.now+F.beat;for(const q of l)if(q.view?.film)word(q,{on:true})}return each?.()})}

test('every scene is at most 60 s and a mission has 90 s of them at most; a wrong one is told why',()=>{
  for(const d of Object.values(missions)){
    assert.deepEqual(faults(d),[]);const l=d.steps.map((s,i)=>lasts(d,i));for(const s of l)assert.ok(s<=60,d.id+' '+s);assert.ok(l.reduce((a,b)=>a+b,0)<=F.total,d.id)
  }
  assert.ok(lasts(missionOf('proov'),1)>10)
  const bad=(o,s={})=>sceneFaults({folk,start:{x:0,z:0},steps:[{id:'s',do:[reach],scene:scene(o),...s}]},cpOf).join('|')
  assert.equal(bad({}),'')
  for(const [o,why] of [[{told:'Üks lause.'},/two sentences/],[{shots:[{move:{from:{pos:[-.55,1.6,-3],look:[0,1,0]},to:{pos:[-.55,1.6,3],look:[0,1,9]}},dur:9}]},/through somebody/],[{told:'Üks. Kaks. Kolm.'},/two sentences/],[{at:{x:900,z:0,a:0}},/far/],[{at:{x:0,z:0}},/scene at/],[{party:[[0,0]]},/six places/],[{cast:[{who:'a',at:[-.55,-1.6]}]},/two in one place/],
    [{cast:[{who:'b',at:[0,2]}]},/actor/],[{lines:[{who:'x',text:'Ah.'}]},/who/],[{lines:[{who:'a',text:'A'.repeat(130)}]},/too long/],[{shots:Array(4).fill({...shots[0],dur:20})},/longer than 60/]])assert.match(bad(o),why)
  assert.match(sceneFaults({folk,start:{x:0,z:0},steps:[1,2].map(i=>({id:'s'+i,do:[reach],scene:scene({shots:Array(3).fill({...shots[0],dur:19})})}))},cpOf).join(),/114 s in all/)
  for(const t of [[{who:'x',text:'Ah.'}],[{who:'a',text:''}],[{who:'a',text:'x'.repeat(120)}],Array(9).fill({who:'a',text:'Ah.'}),'a'])assert.match(bad({},{do:[{...reach,talk:t}]}),/talk/)
  assert.match(bad({},{stand:[{who:'b',at:{x:0,z:0,a:0}}]}),/stand b/)
})
test('six places, each its own',()=>{const l=Array.from({length:6},(_,n)=>placeOf({},n).join());assert.equal(new Set(l).size,6);assert.equal(scriptOf({id:'x',steps:[{id:'s'}]},0),null)})
test('more than half of those who watch skip it: 1 of 1, 2 of 2, 2 of 3, 4 of 6',()=>{
  assert.deepEqual([0,1,2,3,4,5,6].map(need),[0,1,2,2,3,3,4])
  for(const [n,votes] of [[1,1],[2,2],[3,2],[6,4]]){
    const {g,all,a}=tiny(n,[{scene:scene(),do:[reach]}]);assert.ok(a.view.film);assert.equal(a.view.s,undefined);assert.equal(a.view.film.cast.length,n)
    watch(g,all,2000);assert.equal(a.view.film.need,votes)
    for(let i=0;i<votes-1;i++){word(all[i],{skip:true});word(all[i],{skip:true})}
    watch(g,all,1000);assert.ok(a.view.film,n+': '+(votes-1)+' are not enough');assert.equal(a.view.film.votes,votes-1)
    word(all[votes-1],{skip:true});g.run(250);assert.equal(a.view.film,undefined);assert.ok(a.view.s,'the step begins');g.done()
  }
})
test('unskipped it ends by the clock; the step begins then, and nothing before',()=>{
  const {g,all,a}=tiny(2,[{scene:scene(),do:[{kind:'escape',text:'t',from:{x:30,z:0},n:2}]}]),{at,end}=a.view.film
  assert.equal(end-at,12000);assert.ok(at-g.now<=F.lead)
  watch(g,all,11000);assert.ok(a.view.film);assert.equal(a.shots,0);assert.ok(g.engine.filming(g.w.parties.of(a.p.uid),a.p.uid));assert.equal(g.engine.filming(null,'x'),false)
  watch(g,all,2500);assert.equal(a.view.film,undefined);assert.equal(a.view.s.foes.length,2);assert.equal(g.engine.filming(g.w.parties.of(a.p.uid),a.p.uid),false);g.done()
})
test('a silent page holds nobody up: not the vote, not the end; at first it is waited for',()=>{
  const {g,a,b}=tiny(2,[{scene:scene(),do:[reach]}]);watch(g,[a],1000);word(a,{skip:true});g.run(500);assert.ok(a.view.film,'the other page may just be slow')
  watch(g,[a],4000);assert.equal(a.view.film,undefined);g.done()
  const s=tiny(2,[{scene:scene(),do:[reach]}]);s.g.run(5000);assert.equal(s.a.view.film,undefined,'nobody watches at all');s.g.done()
  // One that watched and then froze.
  const f=tiny(2,[{scene:scene(),do:[reach]}]);watch(f.g,f.all,2500);word(f.a,{skip:true});watch(f.g,[f.a],1000);assert.ok(f.a.view.film);watch(f.g,[f.a],6500);assert.equal(f.a.view.film,undefined);f.g.done()
  // One who only reads the words keeps it on, and has no vote to wait for.
  const w=tiny(2,[{scene:scene(),do:[reach]}]);watch(w.g,[w.a],1500,()=>{word(w.b,{on:true,words:true})});assert.equal(w.a.view.film.need,1);w.g.done()
})
test('who leaves or drops out does not count; the rest decide',()=>{
  for(const how of ['out','quit']){
    const {g,all,a,b}=tiny(3,[{scene:scene(),do:[reach]}]),c=all[2];watch(g,all,2000);word(a,{skip:true});assert.ok(a.view.film)
    if(how==='out')b.ask({mission:{out:true}},400);else b.quit()
    watch(g,[a,c],500);assert.ok(a.view.film,'1 of 2');assert.deepEqual(a.view.film.cast,[1,2,3]);assert.deepEqual(a.view.film.who,[1,3])
    if(how==='out')c.ask({mission:{out:true}},400);else c.quit()
    g.run(250);assert.equal(a.view.film,undefined,'the last one had asked already');g.done()
  }
  const {g,a}=tiny(1,[{scene:scene(),do:[reach]}]);a.quit();g.run(1000);const again=g.join('M1',{x:0,z:0});assert.equal(again.view.film,undefined);assert.ok(again.view.s||again.view.step===0);g.done()
})
test('who comes late or back is not in it, and is told two sentences',()=>{
  const {g,a,b,def}=tiny(2,[{scene:scene(),do:[reach]}]);watch(g,[a,b],2000);b.quit();const back=g.join('M2',{x:1,z:0});back.bot=false
  assert.deepEqual(back.view.film.who,[1]);assert.equal(toldAt(def,back.view.step,back.view.chose),def.steps[0].scene.told)
  const c=g.join('late',{x:5000,z:0});c.bot=false;a.ask({party:{invite:c.p.id}},2000);c.ask({party:{yes:c.asks[0].id}},400);c.ask({mission:{join:true}},400)
  assert.deepEqual(c.ups,[{hp:0,x:0,z:0,a:0}]);assert.ok(!c.view.film?.who.includes(3));word(c,{skip:true});assert.ok(c.view.film||c.view.s);g.done()
  const d={steps:[{scene:{told:'x'}},{},{when:q=>q.z,scene:{told:'y'}},{}]};assert.equal(toldAt(d,3,{}),'x');assert.equal(toldAt(d,3,{z:1}),'y');assert.equal(toldAt({steps:[{}]},0),'')
})
test('all down: the step again without its scene; a death as it begins is no hospital',()=>{
  const {g,a}=tiny(1,[{do:[{...reach,at:{x:0,z:0}}]},{scene:scene(),do:[reach]}]);g.run(500);assert.ok(a.view.film);a.die();assert.equal(a.saved,true);g.run(500);assert.equal(a.p.dead,0);assert.ok(a.view.film)
  watch(g,[a],14000);assert.ok(a.view.s);put(a,8,0);g.run(500);a.die();g.run(4000);assert.equal(a.view.try,1);assert.equal(a.view.film,undefined);g.done()
})
const put=(q,x,z)=>Object.assign(q.p,{x,z})
test('a restart of the server in the middle: the step begins, the scene is not played again',()=>{
  const g=world(),[a]=party(g,1);assert.ok(g.run(200e3,()=>!!a.view.film));assert.equal(a.view.step,1);g.w.parties.saveAll(g.now)
  const h=world({path:g.file,now:g.now+20e3}),x=h.join('M1',cpOf(missionOf('proov'),1));h.run(500);assert.equal(x.view.step,1);assert.equal(x.view.film,undefined);assert.ok(x.view.s)
  assert.ok(h.run(300e3,()=>!!x.view?.result));assert.equal(x.ends[0].euros,120);h.close();g.done()
})
test('a page cannot vote for another step or run, twice, or from outside',()=>{
  const {g,a,b}=tiny(2,[{scene:scene(),do:[reach]}]);watch(g,[a,b],1500)
  for(const o of [{run:'x',step:0,skip:true},{run:a.view.run,step:1,skip:true},{run:a.view.run,step:0,skip:'yes'},{},null,5])a.ask({mission:{film:o}});assert.equal(a.view.film.votes,0)
  const c=g.join('x');c.ask({mission:{film:{run:a.view.run,step:0,skip:true}}});assert.equal(a.view.film.votes,0);g.done()
})
test('talk: in order, one after the other, the rest dropped when the part is over, a kept line said after it',()=>{
  const d={folk,steps:[{do:[{talk:[{who:'a',text:'Üks.'},{who:'b',text:'Kaks.',wait:3},{who:'a',text:'Kolm.',keep:true},{who:'b',text:'Neli.',when:c=>c.z}]},{talk:[{who:'b',text:'Viis.'}]}]}]}
  const l=queue([],d,0,0,{},0);assert.deepEqual(l.map(q=>q.n),[0,1,2]);assert.equal(l[0].at,T.first)
  for(let i=1;i<l.length;i++)assert.ok(l[i].at>=l[i-1].to+T.gap);assert.equal(l[1].at-l[0].to,T.gap+3000);assert.equal(queue([],d,0,0,{z:1},0).length,4)
  assert.equal(speaking(l,l[0].at).n,0);assert.equal(speaking(l,l[0].to),null)
  // The next part begins while the first line is in the air.
  const t=l[0].at+500,m=queue(l,d,0,1,{},t);assert.deepEqual(m.map(q=>q.k+'.'+q.n),['0.0','0.2','1.0']);assert.equal(m[0].to,l[0].to);assert.ok(m[1].at>=m[0].to+T.gap)
  assert.deepEqual(queue(l,d,0,1,{},l[2].to+1).map(q=>q.k),[1],'said already')
  // Kept again and again it is out of date in the end.
  let rows=l,now=t;for(let i=0;i<9;i++){rows=queue(rows,d,0,1,{},now);now+=2500}
  assert.ok(!rows.some(q=>q.keep));assert.equal(lineMs('Ah.'),2400);assert.equal(lineMs('x'.repeat(500)),7000)
})
test('the server says each part once, also after everybody was down, and never over a scene',()=>{
  const talk=[{who:'a',text:'Lähme nüüd.'}],{g,a}=tiny(1,[{do:[{...reach,talk}]},{scene:scene(),do:[{...reach,at:{x:60,z:0},talk}]}])
  assert.equal(a.view.talk.length,1);assert.equal(a.view.talk[0].at-g.now,T.first);a.die();g.run(5000);assert.equal(a.view.try,1);assert.equal(speaking(a.view.talk,g.now),null);assert.ok((a.view.talk||[]).length<2)
  put(a,20,0);g.run(500);assert.ok(a.view.film);assert.deepEqual(a.view.talk||[],[]);watch(g,[a],14000);assert.equal(a.view.talk.length,1);assert.equal(a.view.talk[0].i,1);g.done()
})
test('the lines are listed for the voice tool, but not those of the missions for trying out',()=>{
  const d={id:'x',folk,steps:[{scene:scene(),do:[{...reach,talk:[{who:'b',text:'Proovime seda häält siin.'}]}]}]}
  assert.deepEqual(voicedOf([d]).map(l=>[l.who,l.voice]),[['a','w'],['b','m']]);assert.deepEqual(voicedOf([{...d,debug:true}]),[])
  const rows=collect(undefined,[d]),r=rows.find(r=>r.id===voiceId('Proovime seda häält siin.'));assert.deepEqual([r.voice,r.speaker,r.file],['m','mission:b','public/missions/x.js'])
  const now=new Set(collect().map(r=>r.id));for(const l of voicedOf(Object.values(missions),{debug:true}))if(missionOf('proov').steps.some(s=>s.scene?.lines.includes(l)))assert.ok(!now.has(voiceId(l.text)),l.text)
})
test('who can watch: in a car too, not in the air',()=>{
  assert.ok(canWatch({room:'city',ride:true,modal:true}));assert.ok(!canPlay({room:'city',ride:true}));for(const k of ['heli','flying','cab','down','game','loading'])assert.ok(!canWatch({room:'city',[k]:true}),k)
  assert.ok(!torn({room:'city',ride:true})&&broken({room:'city',ride:true})&&torn({room:'city',down:true})&&torn({room:'x'}))
})
test('the phone and the map: nothing of the unfinished story for an ordinary player',()=>{
  const book={done:{},kept:{}};assert.equal(acts.length,5)
  const real=Object.values(missions).filter(d=>!d.debug);assert.equal(chapters(real,book,false).reduce((n,a)=>n+a.all,0),real.filter(d=>!seriesOf(d.side)).length,'the regions have a page of their own (B2394)')
  for(const d of Object.values(missions)){assert.ok(listed().some(m=>m.id===startOf(d.id)));assert.ok(!starts().some(s=>s.mission===startOf(d.id)),'closed until the page opens it')}
  const list=[{id:'a',act:1},{id:'b',act:1,needs:['a']},{id:'c',side:'Salme'}],l=chapters(list,{done:{b:{}}},false)
  assert.deepEqual(l.map(a=>[a.done,a.all,a.later]),[[1,2,1],[0,1,1]],'one that is not listed is not open')
})
test('a mission is of an act or a side one',()=>{const d={...missionOf('proov'),debug:false};assert.match(faults(d).join(),/act or side/);assert.deepEqual(faults({...d,act:1}),[]);assert.match(faults({...d,act:1,side:'x'}).join(),/act or side/)})
test('the characters have the shape cutscene.js asks for',()=>{const c=characters({folk});assert.deepEqual(c.a.look,{index:1,profile:{model:1}});assert.equal(c.b.look,undefined);assert.ok(T0)})
