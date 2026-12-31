// B2328: somebody shot, struck or run over falls by the compiled physics (public/fall-core.js): joints that bend one way, the ground, the stairs and
// the walls there. The same seed is the same fall, whether one saw it from the start or comes later.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T,person} from '../public/art.js'
import {fromWasm} from '../public/phys.js'
import {falls,limits} from '../public/fall-core.js'
import {solid} from '../public/shapes.js'
import {tumble,stance} from '../public/physics.js'
import {poseNpc} from '../public/npc-motion.js'

falls.phys=await fromWasm(readFileSync(new URL('../public/tuum/phys.wasm',import.meta.url)))
const make=()=>person(new T.Group())
const at=(m,y,part='body',i=null)=>{m.updateMatrixWorld(true);const j=m.userData.joints[part];return (i===null?j:j[i]).localToWorld(new T.Vector3(0,y,0))}
const turns=[0,Math.PI/2,Math.PI,-Math.PI/2],seeds=Array.from({length:12},(_,n)=>1.7e12+n*1777)
const rest=(seed,o,m=make())=>{tumble(seed,true,{ground:()=>0,...o})(m,1.1);return m} // nobody saw it: it lies there at once

test('a blow throws one down within a second along its way; a shot lets the knees give and the body sink',()=>{
  let up=0,all=0
  for(const shot of [false,true])for(const turn of turns)for(const seed of seeds){
    const m=make(),pose=tumble(seed,true,{shot,turn,ground:()=>0});let down=9,hip=9
    pose(m,0);assert.ok(at(m,1.7).y>1.5,'it starts upright')
    for(let i=1;i<=66;i++){pose(m,i/60-(i===66?1e-4:0));if(down===9&&at(m,1.7).y<.6)down=i/60;if(i===24)hip=at(m,.91).y}
    if(!shot)assert.ok(down>.3&&down<.95,'down after '+down);else assert.ok(hip<.72&&hip>.15,'the hips after .4 s: '+hip)
    const l=rest(seed,{shot,turn}),h=at(l,1.7),along=h.x*Math.sin(turn)-h.z*Math.cos(turn)
    assert.ok(h.y>.04,[shot,turn,seed,h.y].join(' '));if(Math.max(h.y,at(l,.91).y)>.55)up++;all++
    if(!shot)assert.ok(along>.5,'thrown '+along)
  }
  assert.ok(up<=all*.04,up+' of '+all+' do not lie')
})
test('no knee or elbow bends the wrong way, no shoe or fist is in the ground, the parts hold together',()=>{
  const X=new T.Vector3()
  for(const shot of [false,true])for(const turn of turns)for(const seed of seeds.slice(0,6)){
    const m=make(),pose=tumble(seed,true,{shot,turn,ground:()=>0}),{shins,forearms}=m.userData.joints
    for(let i=12;i<=66;i+=3){
      pose(m,i/60-1e-4)
      for(const n of [0,1]){
        // The end of the shin against the front (-z) of the thigh, that of the forearm against the back of the arm.
        assert.ok(X.set(0,-1,0).applyQuaternion(shins[n].quaternion).z>-.35,'a knee');assert.ok(X.set(0,-1,0).applyQuaternion(forearms[n].quaternion).z<.35,'an elbow')
        assert.ok(at(m,-.342,'forearms',n).y>-.03&&at(m,-.45,'shins',n).y>-.03)
        assert.ok(at(m,0,'legs',n).distanceTo(at(m,.91))<.2,'the hips hold')
      }
    }
  }
})
test('the same seed is the same fall, seen from the start or later; one who gets up stands as before',()=>{
  for(const seed of seeds.slice(0,5)){
    const seen=make(),pose=tumble(seed,true,{ground:()=>0});for(let i=0;i<=limits.frames;i++)pose.own.to(i);pose(seen,1.1)
    assert.ok(at(seen,1.7).distanceTo(at(rest(seed),1.7))<1e-9)
    pose(seen,1.65);assert.ok(at(seen,1.8).distanceTo(at(make(),1.8))<1e-6)
  }
  const m=make();poseNpc(m.userData.joints,1.2,1.4,0);const leg=m.userData.joints.legs[0].quaternion.clone()
  tumble(5,true,{shot:true,was:stance(m),ground:()=>0})(m,0);assert.ok(m.userData.joints.legs[0].quaternion.angleTo(leg)<1e-6,'it goes on from the step it was in')
})
test('it lies over a kerb and on the stairs, and against a wall instead of through it, anywhere in the country',()=>{
  for(const [X,Z] of [[0,0],[121000,118000]])for(const a of [0,1.1]){
    const world=(m,y)=>{const v=at(m,y);return [X+v.x*Math.cos(a)+v.z*Math.sin(a),Z+v.z*Math.cos(a)-v.x*Math.sin(a),v.y]},front=[-Math.sin(a),-Math.cos(a)]
    // How far before the feet of the one who falls something is: along the way it faces.
    const far=(x,z)=>(x-X)*front[0]+(z-Z)*front[1],place=o=>({x:X,y:0,z:Z,a,scale:1,height:()=>0,walls:[],...o})
    for(const seed of seeds.slice(0,6)){
      const steps=(x,z)=>Math.max(0,Math.floor((far(x,z)-.3)/.3)+1)*.16,up=rest(seed,{place:place({height:steps})}),[hx,hz,hy]=world(up,1.7)
      assert.ok(hy>steps(hx,hz)-.05,'the head on the stairs, not in them: '+hy+' '+steps(hx,hz))
      const wall={...solid(X+front[0]*.9,Z+front[1]*.9,8,.3,4),a},on=rest(seed,{place:place({walls:[wall]})})
      for(const y of [.91,1.3,1.7]){const [x,z]=world(on,y);assert.ok(far(x,z)<.76,'through the wall at '+y+': '+far(x,z))}
    }
  }
})
test('somebody taken away in mid-fall leaves nothing open for good',()=>{
  const list=Array.from({length:limits.open+6},(_,i)=>{const p=tumble(i,true,{ground:()=>0});p(make(),.2);return p})
  assert.ok(list.slice(0,6).every(p=>p.own.frame===limits.frames)&&list.at(-1).own.frame<limits.frames)
})
