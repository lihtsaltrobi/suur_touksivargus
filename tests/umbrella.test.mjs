// B1787: the player's own umbrella (umbrella-rules.js, umbrella-art.js, umbrella.js) and what the server lets through.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kinds,known,stored,fits,allowed,fresh,step,press,over,pause,opacity,levelOf,LEVELS,patter,held,raised,spread} from '../public/umbrella-rules.js'
import {shape,top,radius,deep} from '../public/umbrella-art.js'
import {T} from '../public/art.js'
import {person} from '../public/person-art.js'
import {load,use} from '../public/person-model.js'
import {lay} from '../public/hand-place-rules.js'
import {holdArm,holdFore} from '../public/npc-motion.js'
import {bindings,keyName} from '../public/controls-data.js'
import {layout} from '../public/touch-rules.js'
import {flip,canopy} from '../public/weather-npc-rules.js'
import {presence} from '../server/msg/position.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const foot={room:'city',ride:'',weapon:0,aim:false},now=1e6
const run=(s,o,seconds,dt=.1)=>{let up;for(let t=0;t<seconds-1e-9;t+=dt)up=step(s,o,dt);return up}
const rain={fall:.5,free:true,fight:false}

test('eight umbrellas with their own ids and names',()=>{
  assert.equal(kinds.length,8);assert.deepEqual(kinds.map(k=>k.id),[1,2,3,4,5,6,7,8]);assert.equal(new Set(kinds.map(k=>k.name)).size,8)
})
test('the choice is kept as text; anything else gives the first one',()=>{
  for(const k of kinds)assert.equal(stored(String(k.id)),k.id)
  for(const bad of [null,undefined,'','0','9','-1','1.5','must','[2]x'])assert.equal(stored(bad),1,String(bad))
})
test('it is held on foot, on a scooter and on a bicycle',()=>{
  for(const ride of ['','Bolt','Bike','Cargo'])assert.ok(fits({...foot,ride},now),ride)
})
test('it goes away in vehicles, rooms, water, the air, on walls, in fights and with full hands',()=>{
  for(const ride of ['Car','Van','Moto','Quad','Skate','Tractor'])assert.ok(!fits({...foot,ride},now),ride)
  for(const o of [{room:'home'},{seat:{type:'Car'}},{bus:{}},{heli:{}},{boat:{}},{glide:0},{swimming:true},{climb:true},{hang:true},{hide:{}},{dead:5},
    {aim:true},{weapon:2},{act:{}},{carry:true},{food:{}},{drone:{}},{fall:now-300},{mantle:now-300}])assert.ok(!fits({...foot,...o},now),JSON.stringify(o))
  assert.ok(fits({...foot,fall:now-9000,mantle:now-9000},now),'an old fall is over');assert.ok(!fits(null,now))
})
test('it folds for a ride or a fight and comes back by itself, later after a fight',()=>{
  const s=fresh();assert.equal(run(s,rain,1),false,'not before it is opened')
  s.open=true;assert.equal(run(s,rain,.1),true)
  assert.equal(run(s,{...rain,free:false},5),false);assert.ok(s.open)
  assert.equal(run(s,rain,pause.hands-.2),false);assert.equal(run(s,rain,.4),true)
  run(s,{...rain,free:false,fight:true},.2);assert.equal(run(s,rain,pause.fight-.3),false);assert.equal(run(s,rain,.6),true)
})
test('it closes when the rain has stopped for a while, not in a short break',()=>{
  const s=fresh();s.open=true
  assert.equal(run(s,{...rain,fall:0},over-2),true);run(s,rain,.2);assert.equal(run(s,{...rain,fall:0},over-2),true,'the count starts again')
  assert.equal(run(s,{...rain,fall:0},3),false);assert.equal(s.open,false);assert.equal(run(s,rain,1),false,'new rain does not open it')
})
test('a press opens, closes, or says why not',()=>{
  assert.equal(press({open:false},{fall:.5,place:true}),'open');assert.equal(press({open:true},{fall:0,place:false}),'close')
  assert.equal(press({open:false},{fall:0,place:true}),'dry');assert.equal(press({open:false},{fall:.5,place:false}),'inside')
})
test('see-through near the camera and when it looks down on the own one',()=>{
  assert.equal(levelOf(opacity(true,4,.1)),LEVELS);assert.equal(levelOf(opacity(false,4,.9)),LEVELS)
  assert.ok(opacity(true,4,.9)<.35);assert.ok(opacity(false,.5,0)<.2);assert.equal(levelOf(0),1)
})
test('the patter follows the rain, snow is nearly silent, shut is silent',()=>{
  assert.equal(patter(0,0,1),0);assert.equal(patter(1,0,0),0);assert.ok(patter(.6,0,1)>patter(.2,0,1));assert.ok(patter(0,1,1)<.2&&patter(1,1,1)<=1)
})
test('only a strong wind turns it, the same way on every page',()=>{
  let turned=0
  for(let s=0;s<600;s+=.5){assert.equal(flip('player7',s,.4),0);const f=flip('player7',s,1);if(f>.5)turned++;assert.equal(f,flip('player7',s,1))}
  assert.ok(turned>5&&turned<400,String(turned))
})
test('each umbrella is one small mesh, inside out too',()=>{
  for(const {id} of kinds)for(const out of [false,true]){
    const {at,uv}=shape(id,out);assert.ok(at.length%9===0&&at.length/3===uv.length/2);assert.ok(at.length/9<600,id+': '+at.length/9)
    assert.ok([...at].every(Number.isFinite)&&[...uv].every(n=>n>=0&&n<=1))
  }
})
test('the server passes a known id only, and only where one can be held',()=>{
  for(const k of kinds)assert.equal(allowed(k.id,foot,now),k.id)
  for(const bad of [0,9,-1,1.5,'5',true,null,undefined,NaN,{},[3]])assert.equal(allowed(bad,foot,now),undefined,String(bad));assert.equal(known(1e9),undefined)
  assert.equal(allowed(3,{...foot,ride:'Car'},now),undefined)
  const w={venues:new Map(),plugins:[],awayAfter:1e9,leaps:{step:()=>'ok'},contest:{holds:()=>false},room:()=>({values:{}}),leave(){},sendTags(){},send(){},all(){},broken:{}}
  const p={id:1,uid:'a',name:'Mari',room:'city',x:0,y:0,z:0,a:0,ride:'',active:0},c={trail:{x:0,z:0}}
  const send=o=>{presence.pos({pos:{room:'city',x:0,y:0,z:0,a:0,look:0,name:'Mari',...o}},{s:{},p,now,c,w});return p.umbrella}
  assert.equal(send({umbrella:7}),7);assert.equal(send({umbrella:7,ride:'Bolt'}),7);assert.equal(send({umbrella:7,ride:'Car'}),undefined)
  assert.equal(send({umbrella:42}),undefined);assert.equal(send({umbrella:7}),7);assert.equal(send({}),undefined,'an old page sends none')
  assert.equal(send({umbrella:7,aim:true}),undefined)
})
test('a key of its own, in the controls list, and a touch button while it rains',()=>{
  const mine=bindings.filter(b=>b.keys.includes('Slash'));assert.equal(mine.length,1);assert.match(mine[0].text,/vihmavari/);assert.equal(keyName('Slash'),'-')
  const base={mode:'foot',room:'',fists:true,armed:true}
  const chip=o=>layout({...base,...o}).chips.find(c=>c.id==='umbrella')
  assert.equal(chip({}),undefined);assert.equal(chip({umbrella:'shut'}).key,'Slash');assert.match(chip({umbrella:'open'}).label,/Sule/);assert.equal(chip({umbrella:'shut',room:'blocks'}),undefined)
})
test('sounds go through the master, so the volume and the mute hold',()=>{
  const code=read('public/umbrella.js');assert.doesNotMatch(code,/ctx\.destination/);assert.match(code,/connect\(master\)/)
})
test('B1962: no hat and no hair comes through the canopy, open or opening, for a player and for a walker',async()=>{
  const old=use(await load()),low=[],v=new T.Vector3(),stick=new T.Group(),inv=new T.Matrix4(),size=new T.Vector3(),p=new T.Vector3(),palm=[0,-.342,-.065]
  try{
    for(const build of [{},{tall:0,mass:19},{tall:9,mass:0}])for(const model of [0,1])for(let gear=0;gear<7;gear++)for(let hair=0;hair<8;hair++){
      const g=new T.Group(),o=person(g,0,{model,skin:1,hair,hairColor:1,gear,bag:3,fit:[0,0,0,1,0,6],...build}),{arms,forearms,head,body}=o.userData.joints,arm=arms[1],fore=forearms[1]
      g.updateMatrixWorld(true);body.getWorldScale(size)
      const over=(name,wide,roof)=>{
        g.updateMatrixWorld(true);stick.updateMatrixWorld(true);inv.copy(stick.matrixWorld).invert();let least=9
        head.traverse(m=>{
          if(!m.isMesh||!m.visible)return
          const at=m.geometry.attributes.position
          for(let i=0;i<at.count;i++){
            v.fromBufferAttribute(at,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);const r=Math.hypot(v.x,v.z)
            if(r<wide*.98)least=Math.min(least,roof(r/wide)-v.y)
          }
        })
        if(least<.02)low.push([name,JSON.stringify(build),model,gear,hair,Math.round(least*1000)+' mm'].join(' '))
      }
      // A player's (umbrella.js draw), standing and at speed.
      arm.parent.localToWorld(p.copy(arm.position));p.x+=held.palm[0]*size.x;p.y+=held.palm[1]*size.y;p.z+=held.palm[2]*size.z
      arm.parent.worldToLocal(p).sub(arm.position);lay(arm,fore,p);g.updateMatrixWorld(true)
      const up=[arm.quaternion.clone(),fore.quaternion.clone()],down=[new T.Quaternion().setFromEuler(new T.Euler(.03,0,.129)),new T.Quaternion()]
      for(const pace of [0,1])for(const k of [.2,.4,.5,.6,.7,.8,.9,1]){
        arm.quaternion.slerpQuaternions(down[0],up[0],raised(k));fore.quaternion.slerpQuaternions(down[1],up[1],raised(k));g.updateMatrixWorld(true)
        fore.localToWorld(stick.position.set(...palm));stick.rotation.set(held.lean[1]-.2*pace*raised(k),0,held.lean[0],'YXZ');stick.scale.setScalar(size.y)
        over('player '+pace+' '+k,radius*spread(k),q=>top-deep*q**1.75)
      }
      // A walker's (weather-npc.js umbrellaOf): in the hand of the raised forearm.
      arm.rotation.set(holdArm,0,.05);fore.rotation.set(holdFore,0,0);g.updateMatrixWorld(true)
      const hand=new T.Group();hand.position.set(0,-.27,-.02);hand.rotation.set(-(holdArm+holdFore),0,-.05);fore.add(hand);hand.updateMatrixWorld(true)
      hand.matrixWorld.decompose(stick.position,stick.quaternion,stick.scale)
      for(const k of [canopy.up+.01,.5,.7,1])over('walker '+k,canopy.radius*canopy.spread(k),q=>canopy.tip-(canopy.tip-canopy.rim)*q)
    }
  }finally{use(old)}
  assert.deepEqual(low.slice(0,10),[],String(low.length))
})
