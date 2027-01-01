// B2357: a boat against a boat (public/boat-bump-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {serverPort} from './helpers/inbox.mjs'
import {boats,craft,stepBoat} from '../public/boat-rules.js'
import {touch,body,velocity,meet,thrown,drifts,sway,swing,apart,judgeBoats,went,sails,bump} from '../public/boat-bump-rules.js'

const sea=()=>true,at=(type,x,z,a=0)=>({type,x,z,a})
test('every boat has a weight, and hulls touch where they meet',()=>{
  for(const [k,b] of Object.entries(boats))assert.ok(b.kg>300&&b.kg<200000,k+' '+b.kg)
  assert.equal(touch(at('kala',0,0),at('jaht',5,0)),null)
  const c=touch(at('kala',2.3,0),at('jaht',0,0));assert.ok(Math.abs(c.nx-1)<1e-6&&Math.abs(c.depth-.2)<1e-6&&Math.abs(c.cx-1.2)<1e-6,JSON.stringify(c))
  const through=touch(at('kala',0,1,Math.PI/2),at('jaht',0,0));assert.ok(through.depth>2&&Math.hypot(through.nx,through.nz)>.99)
})
// A boat sails into one that lies moored, as boat-bump.js lets it.
function strike(type,moored,speed,water=sea,seconds=25){
  const b={...craft(type,{x:0,z:12,a:0}),speed},berth=at(moored,0,0,Math.PI/2),s=sway();let far=0,hard=0,after=null
  for(let i=0;i<seconds*60;i++){
    stepBoat(b,{throttle:after?0:speed/boats[type].speed},1/60,water);drifts(b,1/60,water)
    const o=at(moored,berth.x+s.x,berth.z+s.z,berth.a+s.a),c=touch(b,o)
    if(c){const B=body(o,s.vx,s.vz,s.w);const yields=Math.hypot(...velocity(b).slice(0,2))<bump.yields;if(s.held||yields){B.kg*=1e4;B.inertia*=1e4}const hit=meet(body(b,...velocity(b)),B,c);if(hit.closing>.05){thrown(b,hit.a.vx,hit.a.vz,hit.a.w);if(!yields)Object.assign(s,{vx:hit.b.vx,vz:hit.b.vz,w:hit.b.w});hard=Math.max(hard,hit.a.blow);after??=velocity(b)}apart(b,boats[type].kg,c,{kg:boats[moored].kg,s,at:berth},water,yields)}
    const on=swing(s,berth,1/60,water);far=Math.max(far,Math.hypot(s.x,s.z));if(after&&!on&&i>600)break
  }
  const c=touch(b,at(moored,berth.x+s.x,berth.z+s.z,berth.a+s.a))
  return {b,s,far,hard,after,in:c?.depth||0}
}
test('a moored boat gives by weight, no farther than its ropes, and comes back to its berth',()=>{
  const light=strike('rib','kala',8),heavy=strike('kala','rib',8),two=strike('kaater','kala',5)
  assert.ok(light.after[1]>-1,'the rubber boat is stopped: '+light.after);assert.ok(heavy.after[1]<-5,'the fishing boat goes on: '+heavy.after)
  assert.ok(light.hard>heavy.hard*3);assert.ok(heavy.far>light.far&&heavy.far<bump.rope.long+1.2,heavy.far+' '+light.far)
  // One that stays where it struck and only drifts is pushed off: the moored one is home, on every page.
  for(const r of [light,two,heavy])assert.ok(Math.hypot(r.s.x,r.s.z)<.05&&r.in<.05,JSON.stringify([r.s,r.in]))
  // Nobody at it: back where it lay.
  const s={...sway(),vx:3,w:.5};let n=0;while(swing(s,at('kala',0,0),1/60,sea)&&n<3600)n++
  assert.ok(n<1500&&Math.hypot(s.x,s.z)<.02,n+' '+s.x)
})
test('against the quay behind it, it is a wall, and never goes onto the land',()=>{
  const water=(x,z)=>z>-1.6,r=strike('kala','jaht',6,water,12);assert.ok(r.s.z>-.5,String(r.s.z));assert.ok(r.b.z>1,String(r.b.z))
})
test('the server works out the blow from how both really went',()=>{
  const now=10000,a={boat:'kala',x:0,z:5,a:0,y:0},q={boat:'rib',x:0,z:0,a:Math.PI/2,y:0},va=went({x:0,z:11,t:9000},a,now)
  assert.deepEqual(va,[0,-6]);assert.deepEqual(went({x:0,z:900,t:9000},a,now)[1]>-20,true);assert.deepEqual(went(null,a,now),[0,0])
  const hit=judgeBoats(a,q,va,[0,0],{x:0,z:0,a:Math.PI/2});assert.ok(hit.dz<-4&&hit.boat,JSON.stringify(hit))
  const back=judgeBoats({...q,x:0,z:5,a:0},{...a,x:0,z:0,a:Math.PI/2},[0,-6],[0,0],{x:0,z:0,a:Math.PI/2});assert.ok(Math.abs(back.dz)<1,'a light one hardly moves it: '+back.dz)
  assert.equal(judgeBoats(a,q,va,[0,0],{x:40,z:0,a:0}).why,'elsewhere');assert.equal(judgeBoats(a,q,[0,0],[0,0],{x:0,z:0,a:Math.PI/2}).why,'slow')
  assert.equal(judgeBoats({...a,z:30},q,va,[0,0],{x:0,z:0,a:0}).why,'touch');assert.equal(judgeBoats(a,q,va,[0,0],null).why,'shape')
  assert.equal(sails(a,{...q,sub:{d:5}}),false);assert.equal(sails({...a,chill:true},q),false)
})

const sleep=ms=>new Promise(r=>setTimeout(r,ms))
test('on the server: whose boat was hit hears it once, with the blow the server worked out',async()=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  try{
    const port=await serverPort(server)
    const join=async()=>{const s=new WebSocket('ws://127.0.0.1:'+port),got=[];s.on('message',d=>got.push(JSON.parse(d)));await once(s,'open');const o={rams:()=>got.filter(m=>m.contact?.ram).map(m=>m.contact.ram),send:m=>s.send(JSON.stringify(m)),end:()=>s.terminate()}
      for(let i=0;i<200&&!got.some(m=>m.id&&m.slot!==undefined);i++)await sleep(10);o.id=got.find(m=>m.id&&m.slot!==undefined).id;return o}
    const a=await join(),b=await join(),X=1560,Z=-1300,pos=(z,boat,a=0)=>({room:'city',x:X,y:-14,z,a,look:1,name:'Tester',boat})
    b.send({pos:pos(Z,'rib',Math.PI/2)})
    for(let i=20;i>=0;i--){a.send({pos:pos(Z+4.3+i*.5,'kala')});await sleep(60)}
    const hit={id:b.id,ram:{x:X,z:Z,a:Math.PI/2}}
    a.send({pos:pos(Z+4.3,'kala'),contact:hit});await sleep(200)
    assert.equal(b.rams().length,1,JSON.stringify(a.rams()));const r=b.rams()[0];assert.equal(r.by,a.id);assert.ok(r.boat&&r.dz<-3&&r.dz>-12.1,JSON.stringify(r))
    a.send({pos:pos(Z+4.3,'kala'),contact:hit});await sleep(200);assert.equal(b.rams().length,1,'the same blow again')
    await sleep(450);a.send({pos:pos(Z+4.3,'kala'),contact:{id:b.id,ram:{x:X+90,z:Z,a:0}}});await sleep(200)
    assert.equal(a.rams().at(-1)?.no,'elsewhere');assert.equal(b.rams().length,1);a.end();b.end()
  }finally{server.kill()}
})
