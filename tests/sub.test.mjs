// B2092: submarines: diving, air and battery (sub-rules.js), the made-up floor of the bay (deep-rules.js) and what the server takes and keeps.
import test from 'node:test'
import assert from 'node:assert/strict'
import {subs,fresh,plumb,room,divable,under,validSub,validDive,pack,ahead,again} from '../public/sub-rules.js'
import {boats,openSea} from '../public/boat-rules.js'
import {models} from '../public/yard-lines.js'
import {craftBy,craftKey} from '../public/autod-rules.js'
import {depthAt,offshore,things,shoalOf,swimming,kinds,cell,wood,least,deepest,inside,edge} from '../public/deep-rules.js'
import {parkSub} from '../server/msg/position.mjs'
import {validate,snapshot} from '../public/resume.js'

const run=(type,s,o,seconds)=>{const said=new Set();for(let t=0;t<seconds;t+=.05)said.add(plumb(type,s,o,.05));said.delete('');return said}
test('each is a boat on sale, as long and wide as the yard builds it',()=>{
  for(const [k,v] of Object.entries(subs)){assert.ok(boats[k].sub&&craftBy[k].kind==='boat'&&craftBy[k].sub,k);assert.deepEqual([v.long,v.round],[models[k].long,models[k].wide],k);assert.equal(boats[k].length,v.long)}
})
test('it dives, keeps its depth, stays off the floor and comes up again',()=>{
  for(const type of Object.keys(subs)){
    const s=fresh(type);run(type,s,{up:-1,floor:30},6);const d=s.depth;assert.ok(d>5,type)
    run(type,s,{floor:30},3);const held=s.depth;run(type,s,{floor:30},10);assert.ok(Math.abs(s.depth-held)<.02&&held-d<2,'keeps it')
    assert.ok(run(type,s,{up:-1,floor:30},40).has('floor'));assert.equal(s.depth,room(type,30));assert.ok(30-s.depth>subs[type].round)
    // The floor rises before it: over it without a jump.
    let was=s.depth;for(let f=30;f>14;f-=.05){plumb(type,s,{floor:f,speed:6},.05);assert.ok(was-s.depth<.5);was=s.depth}
    run(type,s,{floor:14},3);assert.ok(s.depth<=room(type,14)+1e-9)
    run(type,s,{up:1,floor:30},40);assert.equal(s.depth,0);assert.ok(Math.abs(s.pitch)<.02)
  }
})
test('no diving where it is shallow or off the map; just under the surface it comes up by itself',()=>{
  const s=fresh('vaatleja');assert.ok(run('vaatleja',s,{up:-1,floor:4},5).has('shallow'));assert.equal(s.depth,0);assert.ok(!divable('vaatleja',0))
  run('vaatleja',s,{up:-1,floor:30},1.1);assert.ok(s.depth>0&&s.depth<under('vaatleja')*.6,s.depth);run('vaatleja',s,{floor:30},9);assert.equal(s.depth,0)
})
test('air and battery run down below, one is told once, it rises by itself and dives again after a breath',()=>{
  for(const spent of ['air','power']){
    const type='vaatleja',s=fresh(type);run(type,s,{up:-1,floor:40},12);s[spent]=.01
    const list=[];for(let t=0;t<14;t+=.05){const m=plumb(type,s,{floor:40,pull:1},.05);if(m)list.push(m)}
    assert.deepEqual(list.filter(m=>m==='out'),['out'],spent);assert.ok(s.rise||s.depth===0)
    run(type,s,{floor:40},30);assert.equal(s.depth,0);assert.equal(s.rise,false)
    s.air=s.power=.1;s.out=true;assert.ok(run(type,s,{up:-1,floor:40},.2).has('empty'));run(type,s,{floor:40},45);assert.ok(Math.min(s.air,s.power)>again)
    run(type,s,{up:-1,floor:40},4);assert.ok(s.depth>1)
  }
  const a=fresh('kuldkala'),b=fresh('kuldkala');for(const [s,pull] of [[a,0],[b,1]]){s.depth=20;run('kuldkala',s,{floor:50,pull},60)}
  assert.ok(a.power>b.power&&a.air===b.air&&b.air>.9)
})
test('it does not come up into a ship',()=>{
  const s=fresh('aknalaev');s.depth=12;assert.ok(run('aknalaev',s,{up:1,floor:40,roof:ahead.ship},20).has('roof'));assert.ok(Math.abs(s.depth-ahead.ship)<.7)
  run('aknalaev',s,{up:1,floor:40},20);assert.equal(s.depth,0)
})
test('what the server takes of it: only for a submarine and within its depth',()=>{
  const s=fresh('vaatleja');s.depth=7.126;s.pitch=.1;assert.deepEqual(validSub(pack(s,true),'vaatleja'),{d:7.13,p:.1,l:1})
  for(const [o,t] of [[{d:3,p:0},'kala'],[{d:3,p:0},'toString'],[{d:-1,p:0},'vaatleja'],[{d:90,p:0},'vaatleja'],[{d:3,p:9},'vaatleja'],[{d:'3',p:0},'vaatleja'],[null,'vaatleja'],[{d:NaN,p:0},'vaatleja']])assert.equal(validSub(o,t),undefined)
  assert.equal(validDive({id:'x',type:'vaatleja',depth:1,air:1,power:1}),null);assert.equal(validDive({id:'own-a-c1',type:'kala',depth:1,air:1,power:1}),null)
  assert.deepEqual(validDive({id:'own-a-c1',type:'vaatleja',depth:900,air:2,power:.5,x:1}),{id:'own-a-c1',type:'vaatleja',depth:38,air:1,power:.5})
})
test('a reload keeps it; an old snapshot has none',()=>{
  const dive={id:'own-a-c1',type:'vaatleja',depth:9,air:.5,power:.6},o=snapshot({p:{x:1,y:-20,z:2,a:0},stats:{health:100,ammo:10,owned:[0],rounds:[],grenades:0},w:{},dive})
  assert.deepEqual(validate(o).dive,dive);delete o.dive;assert.equal(validate(o).dive,null)
})
test('a captain whose connection is gone leaves it at the surface over the place it was, nobody in it',()=>{
  const key=craftKey('own-me-c1'),state={rev:0,values:{[key]:{id:'own-me-c1',type:'vaatleja',color:1,x:0,y:-14,z:0,a:0,owner:5}}},kept=[],w={room:()=>state,inRoom(){},autod:{place:(id,v)=>kept.push([id,v.x,v.y])}}
  parkSub(w,{id:6,room:'city',boat:'vaatleja',sub:{d:9,p:0},x:80,y:-25,z:90,a:1});assert.equal(state.values[key].owner,5,'not somebody else\'s')
  const p={id:5,room:'city',boat:'vaatleja',sub:{d:9,p:0},x:80,y:-25,z:90,a:7};parkSub(w,p);const v=state.values[key]
  assert.deepEqual([v.x,v.y,v.z,v.owner,state.rev],[80,-14,90,undefined,1]);assert.deepEqual(kept,[['own-me-c1',80,-14]]);assert.equal(p.sub,undefined)
})
test('the floor: deeper away from land, never above the water, without cliffs; the same for everybody',()=>{
  assert.ok(depthAt(40,-1700)<10);assert.ok(depthAt(-60,-2250)>14&&depthAt(1500,-3500)>24);assert.equal(depthAt(12,-3000),depthAt(12,-3000))
  let steep=0;for(let i=0;i<4000;i++){const x=edge.x0+(i*7919%12000),z=edge.z0+(i*104729%17000),d=depthAt(x,z);assert.ok(d>=least&&d<=deepest);if(d>6)steep=Math.max(steep,Math.abs(depthAt(x+2,z)-d)/2)}
  assert.ok(steep<1.6,steep);assert.ok(openSea(0,-12000)&&offshore(0,-12000)>1000&&inside(0,-12000));assert.ok(!inside(0,3000)&&!inside(40000,0))
})
test('what stands and swims there stands on the floor and swims in the water',()=>{
  let all=0;const seen=new Set()
  for(let i=-6;i<6;i++)for(let j=-70;j<-60;j++)for(const t of things(i,j)){all++;assert.ok(t.x>=i*cell&&t.x<=(i+1)*cell&&t.z>=j*cell&&t.z<=(j+1)*cell&&offshore(t.x,t.z)>=8)}
  assert.ok(all>1500,all);const o={}
  for(let i=-40;i<30;i++)for(let j=-90;j<-30;j++){const s=shoalOf(i,j);if(!s)continue;seen.add(s.kind);swimming(s,1.7e9+i,o);assert.ok(Math.hypot(o.x-s.x,o.z-s.z)<wood&&Number.isFinite(o.a));assert.deepEqual(swimming(s,99,{}),swimming(shoalOf(i,j),99,{}))}
  assert.deepEqual([...seen].sort(),Object.keys(kinds).sort())
})
