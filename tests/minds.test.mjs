// B2012: the companions and the opponents of the missions: the ground they walk on, their rules, and the server's word.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {world,party} from './mission-world.mjs'
import {router} from '../dev/mission-bot.mjs'
import {groundKeeper,refill} from '../server/mind-ground.mjs'
import {archiveBlocks,roadWays,bundledWater,data} from '../server/geo.mjs'
import {B,newTrail,note,along} from '../server/minds.mjs'
import {go,sees,unseen,FIRST,states} from '../public/mind-rules.js'
import {S,C,F} from '../public/mission-foes.js'
import {missions,missionOf} from '../public/missions.js'
import {bandOf,withOf,faults,M} from '../public/mission-rules.js'
import {people} from '../public/mission-people.js'
import {J} from '../public/crew-job-rules.js'
import {layouts,capacity} from '../public/seats.js'
import {appearance,fitOf} from '../public/appearance.js'

// A corner may be cut by less than half a cell: a body's half width is kept off the walls anyway.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// A house 20 by 10 m with its middle at 0,20, a street straight through another one at 60,20, and a square of streets.
const box=(x,z,w,d)=>({h:9,line:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]],holes:[]})
const flat=(...l)=>[6,0,...l]
const source={blocks:async(i,j)=>i||j?[]:[box(0,20,20,10),box(60,20,20,10)],ways:async(i,j)=>i||j?[]:[{line:[[60,0],[60,40]],width:4}],old:async()=>[],
  water:()=>({sea:[],ponds:[]}),roads:async()=>[flat(-100,0,100,0),flat(100,0,100,100),flat(100,100,-100,100),flat(-100,100,-100,0)]}
const until=async(g,...l)=>{for(let i=0;i<300&&!g.ready(l);i++)await new Promise(r=>setTimeout(r,5));assert.ok(g.ready(l))}
async function town(solid){const keep=groundKeeper(source),g=keep(solid);await until(g,{x:0,z:0});g.drive({x:0,z:0},{x:50,z:0});await new Promise(r=>setTimeout(r,20));refill();return {keep,g}}
function tiny(n,steps,{ground,...o}={}){
  const def={id:'tiny',title:'t',line:'l',start:{x:0,z:0,label:'s'},pay:100,steps:steps.map((s,i)=>({id:'s'+i,text:'t',...Array.isArray(s)?{do:s}:s})),...o}
  const g=world({missionOf:id=>id==='tiny'?def:null,ground}),all=party(g,n,'tiny',def.start);for(const q of all)q.bot=false
  const run=()=>g.w.parties.of?.(all[0].p.uid)?.run
  return {g,all,a:all[0],b:all[1],def,run,cast:i=>all[0].cast.get(i)}
}
const far={kind:'reach',text:'t',at:{x:900,z:900},r:4},put=(q,x,z,o={})=>Object.assign(q.p,{x,z,...o})
// Walks a player to a place at so many m/s.
const walk=(g,q,x,z,v=5,o={})=>{let left;do{left=Math.hypot(x-q.p.x,z-q.p.z);const k=Math.min(1,v*.25/(left||1));q.p.a=Math.atan2(q.p.x-x,q.p.z-z);put(q,q.p.x+(x-q.p.x)*k,q.p.z+(z-q.p.z)*k,o);g.run(250)}while(left>.01)}
const act=(q,o)=>q.ask({mission:{act:{run:q.view.run,step:q.view.step,part:q.view.part,...o}}},400)

test('a mission may say that a house of the map is not there (bare), and put things on that ground (solid)',async()=>{
  const keep=groundKeeper(source),g=keep([[0,20,1,1]],[[0,20,8,20,0]]),was=keep();await until(g,{x:0,z:0})
  assert.ok(!was.free(2,20)&&g.free(2,20)&&!g.free(0,20)&&!g.free(7,20)&&g.clear(2,8,2,32))
})
test('the ground: houses are shut, a passage and a courtyard are open, and a way leads round',async()=>{
  const {keep,g}=await town()
  assert.equal(g.free(0,20),false);assert.equal(g.free(60,20),true,'the street through the house');assert.equal(g.free(66,20),false);assert.equal(g.free(0,5),true)
  assert.equal(g.clear(0,5,0,35),false);assert.equal(g.clear(60,5,60,35),true)
  const w=g.way({x:0,z:5},{x:0,z:35});let at=[0,5],l=0
  for(const q of w){assert.ok(g.clear(...at,...q),'no corner of it leads through');l+=Math.hypot(q[0]-at[0],q[1]-at[1]);at=q}
  assert.deepEqual(at,[0,35]);assert.ok(l>32&&l<42,'round the nearer end: '+l)
  const own=keep([[0,0,8,2,0]]);assert.equal(own.free(0,0),false);assert.equal(own.free(0,2),true);assert.equal(g.free(0,0),true,'only for that mission')
  const f={x:0,z:5,a:0,st:'stand'};let now=0
  for(let i=0;i<100;i++){refill();go(f,{x:0,z:35},5,.125,{now:now+=125,ground:g});assert.ok(g.free(f.x,f.z))}
  assert.ok(gap(f,{x:0,z:35})<.2)
  assert.equal(sees({x:0,z:5,a:Math.PI},{x:0,z:35},50,1,g),false,'not through a house');assert.equal(sees({x:20,z:5,a:Math.PI},{x:20,z:35},50,1,g),true);assert.equal(sees({x:20,z:5,a:0},{x:20,z:35},50,1,g),false,'not behind the back')
})
test('a player\'s track: hops are left out, climbs are kept, a jump across town begins a new one',()=>{
  const t=newTrail(),p={x:0,y:0,z:0,room:'city'}
  for(let i=0;i<20;i++){p.x+=.5;note(t,p)}
  const n=t.at.length;p.jump=5;p.y=1;p.x+=1;note(t,p);assert.equal(t.at.length,n);p.jump=0;p.y=0;p.x+=1;note(t,p);assert.equal(t.at.length,n+1)
  p.mantle=9;p.y=1.5;p.z=1;note(t,p);assert.equal(t.at.at(-1).air,true);p.mantle=0
  assert.ok(Math.abs(along(t,3.25).x-3.75)<1e-6)
  p.room='shop:1';p.x=2;p.z=2;note(t,p);assert.equal(along(t,1e9).room,'shop:1')
  const id=t.id;p.room='city';p.x=5;note(t,p);p.x=500;note(t,p);assert.equal(t.id,id+1);assert.equal(t.at.length,1)
  p.ride='Car';note(t,p);assert.equal(t.on,false)
})
test('every companion and every mission\'s cast is whole',()=>{
  for(const [id,q] of Object.entries(people)){
    assert.ok(q.name&&q.look>=0,id)
    for(const k of ['hello','car','lift','fight','work','back'])assert.ok(q.lines[k]?.length&&q.lines[k].every(l=>l.length<=90),id+' '+k)
    const seen=appearance(q.profile,q.look);assert.deepEqual(fitOf(q.profile),q.profile.fit);for(const k of ['skin','hair','gear'])if(k in seen)assert.equal(seen[k],q.profile[k],id+' '+k+': a look the game knows')
  }
  for(const m of Object.values(missions))for(const who of bandOf(m))assert.ok(people[who],m.id+' '+who)
  const d=missionOf('proovkaks');assert.deepEqual(bandOf(d),['rasmus','liis']);assert.deepEqual(withOf(d,1,0).map(q=>q.who+!!q.at),['rasmusfalse','liistrue'])
  const wrong=faults({...d,with:['keegi'],solid:[[1,2]],steps:[{id:'a',text:'t',do:[{kind:'fight',text:'t',at:d.start,n:[3,9]},{kind:'sneak',text:'t',to:{x:0,z:0},guards:[]},{kind:'chase',text:'t',from:[{x:0,z:0}],n:[1,1]}]}]})
  for(const k of ['with keegi','solid','part 0 n','opponents 0 m','guards for six','from for six'])assert.ok(wrong.some(t=>t.includes(k)),k+' in '+wrong)
})
test('companions keep to the player\'s own way, over any wall and into a room, and stand off when the player stands',async()=>{
  const {keep}=await town(),t=tiny(1,[[far]],{with:['rasmus','liis'],ground:keep}),{g,a}=t
  g.run(1000);assert.equal(t.cast(FIRST+2),undefined);assert.ok(t.cast(FIRST)&&t.cast(FIRST+1))
  let worst=0;const watch=()=>{for(const i of [0,1]){const c=t.cast(FIRST+i);assert.ok(keep().free(c.x,c.z),'in a wall '+c.x+','+c.z)}}
  walk(g,a,-14,5);watch();walk(g,a,-14,32,8);watch();walk(g,a,0,33);g.run(4000,watch)
  for(const i of [0,1]){const l=gap(t.cast(FIRST+i),a.p);assert.ok(l>1.2&&l<5,'behind by '+l);assert.equal(t.cast(FIRST+i).st,'stand')}
  // Through a door: the server only hears the room change.
  put(a,3,2,{room:'shop:7'});g.run(5000);for(const i of [0,1])assert.equal(t.cast(FIRST+i).more.r,'shop:7','in at once, though the player stands at the door')
  walk(g,a,8,2,3,{room:'shop:7'});g.run(4000)
  for(const i of [0,1]){assert.equal(t.cast(FIRST+i).more.r,'shop:7');assert.ok(gap(t.cast(FIRST+i),a.p)<5.5)}
  put(a,0,33,{room:'city'});g.run(500);walk(g,a,6,34);g.run(4000);for(const i of [0,1])assert.equal(t.cast(FIRST+i).more.r,undefined)
  g.done()
})
test('a player who stands where the map has a wall, at a shop\'s porch, is followed in too',async()=>{
  const {keep}=await town(),t=tiny(1,[[far]],{with:['rasmus','liis'],ground:keep}),{g,a}=t;put(a,0,14.8);g.run(3000)
  put(a,0,14.8,{room:'shop:7'});g.run(8000);for(const i of [0,1])assert.equal(t.cast(FIRST+i).more.r,'shop:7');g.done()
})
test('they take the free seats, leave them to players, get out, and ride a tram',()=>{
  const t=tiny(2,[[far]],{with:['rasmus','liis']}),{g,a,b}=t,run=()=>g.engine&&t.all[0]
  g.run(1500);put(a,2,0,{ride:'Car',a:0,speed:0});put(b,6,0);g.run(5000)
  const seats=()=>[0,1].map(i=>t.cast(FIRST+i)?.more?.s).filter(Boolean)
  assert.equal(seats().length,2);assert.ok(seats().every(s=>s[0]===a.p.id&&s[2]==='Car'));assert.notEqual(seats()[0][1],seats()[1][1])
  const taken=seats()[0][1];b.p.seat={with:a.p.id,at:taken};g.run(1000);assert.ok(seats().every(s=>s[1]!==taken),'the player\'s seat is the player\'s');assert.equal(seats().length,Math.min(2,capacity('Car')-1))
  a.p.speed=14;for(let i=0;i<40;i++){a.p.x+=3.5;b.p.x=a.p.x;g.run(250)}
  assert.ok(gap(t.cast(FIRST),a.p)<8);a.p.speed=0;b.p.seat=null;b.p.z=6;a.p.ride='';a.p.x-=layouts.Car.side;g.run(4000)
  assert.equal(seats().length,0);for(const i of [0,1])assert.ok(gap(t.cast(FIRST+i),a.p)<9)
  a.p.bus='4:12';g.run(1500);for(const i of [0,1])assert.equal(t.cast(FIRST+i).more.b,'4:12')
  for(let i=0;i<20;i++){a.p.x+=3;g.run(250)}
  a.p.bus='';g.run(2500);for(const i of [0,1]){assert.equal(t.cast(FIRST+i).more?.b,undefined);assert.ok(gap(t.cast(FIRST+i),a.p)<6)}
  g.done()
})
test('who is left behind comes after unseen: nobody has them appear or go before their eyes',()=>{
  const t=tiny(1,[[far]],{with:['rasmus','liis']}),{g,a}=t
  g.run(1500);let last=[0,1].map(i=>({...t.cast(FIRST+i)})),hops=0
  const look=()=>{for(const i of [0,1]){const c=t.cast(FIRST+i),w=last[i];if(gap(c,w)>4){hops++;const eye=[{x:a.p.x,z:a.p.z,a:a.p.a,room:'city'}];assert.ok(unseen({...c,room:'city'},eye),'came where it is seen')};last[i]={...c}}}
  // A flight of two kilometres, then a walk.
  a.p.heli=1;for(let i=0;i<60;i++){a.p.x+=34;g.run(250,look)}
  assert.equal(hops,0);a.p.heli=0;g.run(20e3,look);assert.ok(hops>=2);for(const i of [0,1])assert.ok(gap(t.cast(FIRST+i),a.p)<30)
  walk(g,a,a.p.x+20,0);g.run(5000);for(const i of [0,1])assert.ok(gap(t.cast(FIRST+i),a.p)<6);g.done()
})
test('alone, companions do the parts for several; by three and more they do nothing',()=>{
  const spots=Array.from({length:6},(_,i)=>({x:i*14,z:8}))
  for(const [n,want] of [[1,true],[3,false]]){
    const t=tiny(n,[[{kind:'hold',text:'t',r:4,secs:4,n:3,spots}],[far]],{with:['rasmus','liis']});for(const [i,q] of t.all.entries())put(q,n===1?0:i*.5,8)
    t.g.run(20e3);assert.equal(t.a.view.step===1,want,n+' players');t.g.done()
  }
  const c=tiny(1,[[{kind:'carry',text:'t',name:'kast',n:3,items:spots,to:{x:0,z:-20,r:4}}],[far]],{with:['rasmus','liis']});c.g.run(60e3);assert.equal(c.a.view.step,1,'carried by them');c.g.done()
  const u=tiny(1,[[{kind:'use',text:'t',verb:'v',secs:2,n:2,spots}],[far]],{with:['rasmus']});u.g.run(30e3);assert.equal(u.a.view.step,1);u.g.done()
  const r=tiny(2,[[{kind:'reach',text:'t',at:{x:0,z:0},r:6,all:true}],[far]],{with:['rasmus']});r.g.run(2000);assert.equal(r.a.view.step,1,'nobody waits for a companion');r.g.done()
})
test('they help up who lies there, twice; then all down is all down, and the step begins anew',()=>{
  const t=tiny(1,[[far]],{with:['rasmus']}),{g,a}=t;g.run(1500)
  for(let i=0;i<2;i++){a.die();g.run(6000+4500);assert.equal(a.p.dead,0,'up again');assert.equal(a.view.try,0)}
  a.die();g.run(M.lie+3000);assert.equal(a.view.try,1);assert.equal(a.p.dead,0);assert.ok(a.said.some(q=>q[0]===FIRST&&people.rasmus.lines.lift.includes(q[1])))
  a.die();g.run(10e3);assert.equal(a.view.try,1,'a new try, new hands');g.done()
  const none=tiny(1,[[far]]);none.a.die();none.g.run(M.lie+3000);assert.equal(none.a.view.try,1);none.g.done()
})
test('fight: they surround, two at a time go in, nobody stands in a wall, and the badly hurt keep off',async()=>{
  const {keep}=await town(),t=tiny(1,[[{kind:'fight',text:'t',at:{x:0,z:32},n:8}]],{ground:keep}),{g,a}=t,free=keep();a.hurt=false;put(a,20,32);g.run(1000);put(a,18,8)
  let most=0,through=0,last=new Map(),struck=0;const sides=new Set()
  g.run(40e3,()=>{
    let close=0
    for(const [i,f] of a.cast){if(!free.open(f.x,f.z,.5))through++;if(f.st==='swing')close++;const w=last.get(i);if(w)assert.ok(gap(f,w)<2.2,'no leaps');last.set(i,{...f});if(gap(f,a.p)<9)sides.add(Math.floor((Math.atan2(f.z-a.p.z,f.x-a.p.x)+Math.PI)/(Math.PI/2)))}
    most=Math.max(most,close);struck=a.shots
  })
  assert.equal(through,0);assert.ok(most>=1&&most<=F.most,'at once '+most);assert.ok(sides.size>=3,'from all sides')
  assert.ok([...a.cast.values()].every(f=>gap(f,a.p)<16));g.done()
})
test('fight: more players, more of them, each as tough; hits only from where one stands, one at a time',()=>{
  const n=[2,1.5];for(const [k,want] of [[1,2],[2,3],[6,9]]){const t=tiny(k,[[{kind:'fight',text:'t',at:{x:0,z:40},n}]]);assert.deepEqual(t.a.view.s.hp,Array(want).fill(J.hp));t.g.done()}
  const t=tiny(1,[[{kind:'fight',text:'t',at:{x:0,z:60},n:1}],[far]]),{g,a}=t
  act(a,{do:'hit',i:0,k:'blow'});assert.equal(a.errors.at(-1),'far');for(const o of [{i:9,k:'shot'},{i:0,k:'nuke'},{i:'0',k:'shot'},{i:-1,k:'blow'},{i:0,k:'__proto__'}])act(a,{do:'hit',...o});assert.equal(a.view.s.hp[0],J.hp)
  put(a,0,40);g.run(250);for(let i=0;i<20;i++)a.ask({mission:{act:{run:a.view.run,step:0,part:0,do:'hit',i:0,k:'shot'}}},0)
  assert.equal(a.view.s.hp[0],J.hp-J.kinds.shot.dmg,'twenty at once are one')
  // What a page sends as a place of a character is nobody's word.
  a.ask({mission:{cast:{k:'x',c:[[0,0,0,0,0,0,0]],all:1},say:[0,'x']}},400);assert.equal(a.view.s.hp.length,1)
  g.done()
})
test('guards see before them, hear steps, look, chase, search and give up',async()=>{
  const {keep}=await town(),guards=[{way:[{x:0,z:-60,a:0}]},...Array(5).fill({way:[{x:300,z:300}]})]
  const make=()=>tiny(1,[[{kind:'sneak',text:'t',to:{x:0,z:-90,r:4},n:1,guards}],[far]],{ground:keep}),st=t=>t.cast(0)?.st
  // From behind, slowly: nothing. He looks to -z.
  let t=make();walk(t.g,t.a,0,-54,8);assert.ok(['stand','walk'].includes(st(t))||st(t)==='look');t.g.done()
  // Running close behind him: he turns to look.
  t=make();put(t.a,7,-40);let looked=false;for(const [x,z] of [[7,-60],[7,-50],[7,-60],[7,-50]]){walk(t.g,t.a,x,z,8);looked||=st(t)!=='stand'&&st(t)!=='walk'}assert.ok(looked,'heard');t.g.done()
  // Before his eyes: chased, and struck where they stand.
  t=make();put(t.a,0,-72);t.a.hurt=true;t.g.run(4000);assert.ok(t.a.view.s.hot);t.g.run(5000);assert.ok(t.a.shots>0);assert.ok(t.a.said.some(q=>S.lines.chase.includes(q[1])))
  const hp=t.a.hp;put(t.a,0,-90);t.g.run(1500);assert.equal(t.a.view.step,0,'not while one is after them')
  // Out of sight behind the house: he searches, then goes back to his round.
  put(t.a,0,34);t.g.run(4000);assert.ok(['search','chase'].includes(st(t)));t.g.run(30e3);assert.ok(['stand','walk'].includes(st(t)));assert.ok(gap(t.cast(0),{x:0,z:-60})<14);assert.ok(!t.a.view.s.hot)
  put(t.a,3,-90);t.g.run(600);assert.equal(t.a.view.step,1);t.g.done()
})
test('a chase keeps to the streets and to the track of who is chased, and is over when they are shaken off',async()=>{
  const {keep}=await town(),from=[{x:-90,z:50},{x:-90,z:60},...Array(4).fill({x:300,z:300})],t=tiny(1,[[{kind:'chase',text:'t',from,n:2,secs:3,gap:60}],[far]],{ground:keep}),{g,a}=t,free=keep()
  put(a,60,0,{ride:'Car',speed:10});a.hurt=false;let hits=0;a.s.push=null
  const watch=()=>{for(const f of a.cast.values()){assert.ok(free.open(f.x,f.z,.5),'through a house at '+f.x+','+f.z)}}
  g.run(15e3,watch);assert.ok([...a.cast.values()].some(f=>gap(f,a.p)<25),'they come: '+[...a.cast.values()].map(f=>gap(f,a.p)));assert.equal(a.view.step,0)
  // Round the square, by the street through the house, faster than they are.
  const drive=(x,z,v)=>{let left;do{left=Math.hypot(x-a.p.x,z-a.p.z);const k=Math.min(1,v*.25/(left||1));put(a,a.p.x+(x-a.p.x)*k,a.p.z+(z-a.p.z)*k);g.run(250,watch)}while(left>.01)}
  drive(60,60,12);drive(20,60,12);drive(20,100,12);assert.ok([...a.cast.values()].some(f=>gap(f,a.p)<40),'on the track')
  drive(400,100,25);g.run(4000);assert.equal(a.view.step,1);g.done()
})
test('while a shared scene runs the companions stand still, there are no opponents and nobody is hurt; then all begins',()=>{
  const t=tiny(1,[[{kind:'reach',text:'t',at:{x:0,z:20},r:4}],[{kind:'fight',text:'t',at:{x:0,z:34},n:3}]],{with:['rasmus','liis']}),{g,a}=t;a.bot=false;g.run(1500)
  t.def.steps[1].scene={at:{x:0,z:20,a:0},told:'Üks. Kaks.',cast:[{who:'rasmus',at:[0,1]}],shots:[{cut:{pos:[0,1.7,-1],look:[0,1.4,1]},dur:6}],lines:[{who:'liis',text:'Nonii.'}]}
  for(let i=0;i<60&&!a.view.film;i++){a.p.z=Math.min(20,a.p.z+1.4);g.run(250)}
  assert.ok(a.view.film,'a scene');g.run(300);const was=[0,1].map(i=>({...a.cast.get(FIRST+i)}));let n=0
  a.view.film&&g.run(4000,()=>{if(!a.view.film)return;n++;assert.equal(a.view.s,undefined);for(const i of [0,1]){const c=a.cast.get(FIRST+i);assert.ok(gap(c,was[i])<1e-9,'stands still')}assert.equal([...a.cast.keys()].filter(i=>i<FIRST).length,0);act(a,{do:'hit',i:0,k:'blow'})})
  assert.ok(n>4);assert.equal(a.shots,0);g.run(8000);assert.ok(!a.view.film);assert.equal(a.view.s.hp.length,3);assert.ok(a.view.s.hp.some(h=>h<=J.hp))
  assert.ok([...a.cast.keys()].filter(i=>i<FIRST).length===3);g.done()
})
test('restart and a new process: the characters begin anew, and a step\'s try is the step from its beginning',()=>{
  const t=tiny(2,[[{kind:'fight',text:'t',at:{x:0,z:40},n:3}]],{with:['liis']}),{g,a,b}=t;a.hurt=b.hurt=false
  put(a,0,30);b.quit&&0;g.run(3000);act(a,{do:'hit',i:0,k:'shot'});assert.ok(a.view.s.hp[0]<J.hp)
  const row=g.w.parties.of?.(a.p.uid)||null
  if(row){const packed=JSON.parse(JSON.stringify(g.engine.pack(row)));assert.ok(!JSON.stringify(packed).includes('liis'),'not on disk');row.run=g.engine.unpack(packed,row,g.now);g.run(1500);assert.deepEqual(a.view.s.hp,Array(3).fill(J.hp));assert.ok(a.cast.get(FIRST))}
  g.done()
})
test('somebody who joins midway hears of everybody within two seconds; who is not in it hears nothing',()=>{
  const t=tiny(2,[[far]],{with:['rasmus','liis']}),{g,a,b}=t,c=g.join('Võõras',{x:0,z:3});g.run(3000)
  assert.equal(c.cast.size,0);b.ask({mission:{leave:true}},400);b.cast.clear();g.run(2500);b.ask({mission:{join:true}},400);g.run(2500)
  assert.equal(b.cast.size,2);for(const [i,f] of a.cast)assert.ok(gap(f,b.cast.get(i))<1e-9);assert.equal(c.cast.size,0);g.done()
})
test('the proof mission by the real map: nobody ever stands in a house, alone and by six',async()=>{
  const json=async(k,i,j)=>JSON.parse(gunzipSync(await data(k,i,j))),keep=groundKeeper({blocks:archiveBlocks,ways:roadWays,water:bundledWater,old:(i,j)=>json('oldtown',i,j),roads:(i,j)=>json('roads',i,j)})
  const s=missionOf('proovkaks').start,free=keep(),l=[];for(let x=-150;x<=300;x+=150)for(let z=-150;z<=300;z+=150)l.push({x:s.x+x,z:s.z+z})
  await until(free,...l);for(let k=0;k<200&&(refill(),!free.drive(s,{x:s.x+100,z:s.z+50}));k++)await new Promise(r=>setTimeout(r,100)) // B2425: the streets are here when they are
  for(const n of [1,6]){
    const g=world({ground:keep}),all=party(g,n,'proovkaks');let bad=[],most=0
    const routes=all.map(()=>router(free,refill)),route=(a,b)=>routes[Math.max(0,all.findIndex(q=>q.p===a))](a,b)
    g.run(400e3,()=>{const v=all[0].view;if(!v)return true;if(v.result)return true;let k=0;for(const [i,f] of all[0].cast){k++;if(!f.more?.s&&!free.open(f.x,f.z,.5))bad.push(`${v.step}/${v.part} ${i} ${f.st} ${f.x},${f.z}`)}most=Math.max(most,k)},route)
    assert.equal(all[0].view?.result,'won');assert.deepEqual(bad.slice(0,5),[]);assert.ok(most>=(n===1?5:8));for(const q of all)assert.equal(q.ends.length,1);g.done()
  }
})
