// B1982: the sun's maps at 200 km/h: what stands in them is drawn and looked for as often as when walking, and nothing that casts into one is left out
// (public/shadow-rules.js lead, public/nearcast.js, public/keep-rules.js castDue).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {freeze,hold} from '../public/freeze.js'
import {nearCasters} from '../public/nearcast.js'
import {near,keptFor,lead,LEAD,renew,nearList} from '../public/shadow-rules.js'
import {ahead,going,step,castChoice,castDue,ROOM,push} from '../public/keep-rules.js'

const scene=hold(new T.Scene()),town=new T.Group(),box=new T.BoxGeometry(6,8,6)
const all=[];for(let z=-1500;z<=100;z+=20){const row=new T.Group();for(let x=-60;x<=60;x+=20){const o=new T.Mesh(box);o.position.set(x,4,z);o.castShadow=true;row.add(o);all.push(o)}town.add(row)}
freeze(town);scene.add(town)
const wayTo=new T.Vector3(.5,.7,.3).normalize(),still={x:0,y:0,z:0}
// The part of csm.js that places the near map and lists what casts into it. forward: whether it goes ahead.
function drive(speed,fps,forward,pictures=400){
  const sun=new T.DirectionalLight(0xffffff,1),cam=sun.shadow.camera,k=keptFor(0),list=nearCasters(scene),moving=[]
  Object.assign(cam,{left:-near.reach,right:near.reach,top:near.reach,bottom:-near.reach,near:1,far:160});cam.updateProjectionMatrix()
  let last=null,more=0,drawn=0,whole=0,least=Infinity,asked=0,was=0
  going({x:0,y:0,z:0},1);going({x:1e9,y:0,z:0},2) // from rest
  for(let f=3,z=0;f<3+pictures;f++){
    z-=speed/fps;const now={at:{x:0,y:0,z},way:wayTo},by=forward?going(now.at,f):still
    const anew=renew(k,f,last,now,more)
    if(anew){
      const on=lead(k,by);more=on?.long||0;last={...now,at:{x:on?.x||0,y:0,z:z+(on?.z||0)},frame:f}
      if(f>60){drawn++;asked+=list.stats.still}
    }
    if(f>60)least=Math.min(least,z-last.at.z) // how far before the player its middle is
    sun.target.position.copy(last.at);sun.position.copy(last.at).addScaledVector(wayTo,83);sun.updateMatrixWorld();sun.target.updateMatrixWorld()
    const stand=list.list(sun,f,moving,anew,by)
    if(f>60&&list.stats.whole>was)whole++
    was=list.stats.whole
    if(anew){const frustum=sun.shadow.getFrustum(),there=new Set(stand.children);for(const o of all)if(frustum.intersectsObject(o))assert.ok(there.has(o),'in the list at '+f)}
  }
  return {drawn:drawn/(pictures-58),whole,least,asked:asked/drawn}
}
test('the near map: at 200 km/h drawn every fourth picture, never behind the player, its casters never looked for in one go',()=>{
  for(const fps of [40,60]){
    const before=drive(55.6,fps,false),after=drive(55.6,fps,true)
    if(process.env.SHOW)console.log(fps,before,after)
    assert.ok(before.drawn>.32);if(fps===40)assert.ok(before.whole>10);assert.ok(after.drawn<.26,'drawn '+after.drawn);assert.equal(after.whole,0);assert.ok(after.least>=-1e-6,'behind '+after.least)
  }
  const walk=drive(5,60,true);assert.ok(Math.abs(walk.drawn-.25)<.02);assert.equal(walk.whole,0)
})
test('how far ahead: not at all as long as the usual room is enough, never past the map',()=>{
  const k=keptFor(0);assert.equal(lead(k,still),null);assert.equal(lead(k,{x:.4,y:0,z:0}),null);assert.equal(lead(null,{x:9,y:0,z:0}),null)
  const q=lead(k,{x:1.4,y:3,z:0});assert.ok(Math.abs(q.x-5.6)<1e-9&&q.z===0&&Math.abs(q.long-5.6)<1e-9)
  assert.equal(lead(k,{x:0,y:0,z:4}).long,LEAD);assert.ok(LEAD<near.reach/3)
})
test('a further map keeps its choice along its way, and what casts into it anywhere on the way was in it',()=>{
  const c=castChoice(),found=[],at=z=>({x:0,y:0,z});c.at=at(0);c.from=found;c.way=ahead({x:0,y:0,z:-1.4})
  let n=0;for(let z=0;!castDue(c,at(z),found);z-=8)n++;assert.ok(n>=4,'the far map moves by 8 m: '+n)
  assert.ok(castDue(c,{x:ROOM,y:0,z:-10},found));assert.ok(castDue(c,at(0),[]))
  // A plane of the map wherever it is on the way is within the one pushed out.
  for(const [x,z] of [[1,0],[0,1],[0,-1],[.6,.8]])for(let s=0;s<=1;s+=.25)assert.ok(push(c.way,x,0,z)>=-(x*c.way.x+z*c.way.z)*s-1e-9)
})
