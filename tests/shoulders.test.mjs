// B1962: an arm stays on the trunk however it is turned, in every top and build, and a dancing trunk stays on its legs
// (public/shoulders.js, public/hinge.js sway).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {person,pedestrian} from '../public/person-art.js'
import {bakedGeometry} from '../public/prims-art.js'
import {load,use} from '../public/person-model.js'
import {tops} from '../public/appearance.js'
import {cuffPose} from '../public/cuffs-pose.js'
import {hangPose} from '../public/hang-rules.js'
import {dance} from '../public/plugins/bar/party.js'

const made=await load(),young={skin:2,hair:0,hairColor:2,gear:0,bag:3}
const look=(model,top,body)=>({...young,model,fit:[top,3,0,1,0,6],...body&&{body}})
function dressed(profile,walker){
  const old=use(made),g=new T.Group()
  try{const o=walker?pedestrian(g,0,profile,true):person(g,0,profile);if(!walker)o.userData.outline();return o}finally{use(old)}
}
const skins=o=>{const list=[];o.traverse(m=>{if(m.isSkinnedMesh)list.push(m)});return list}
// The triangles of a skin as it is drawn now: {arms: [his left, the right one], trunk}, each corner [x,y,z] in the body's space.
// An arm's are those with a corner on its limb, and those that share a corner with them down to the trunk.
const v=new T.Vector3(),inv=new T.Matrix4(),tri=new T.Triangle(),near=new T.Vector3()
function drawn(o,mesh){
  const {arms,body}=o.userData.joints,{skeleton,geometry}=mesh,{position,skinIndex}=geometry.attributes,index=geometry.index
  o.updateMatrixWorld(true);skeleton.update();inv.copy(body.matrixWorld).invert()
  const limbs=arms.map(a=>skeleton.bones.indexOf(a)),trunk=skeleton.bones.indexOf(body),count=(index||position).count
  assert.ok(trunk>=0&&limbs.every(i=>i>=0))
  const at=k=>index?index.getX(k):k,put=i=>v.fromBufferAttribute(position,i).applyMatrix4(skeleton.bones[skinIndex.getX(i)].matrixWorld).applyMatrix4(inv).toArray()
  const out={arms:[[],[]],trunk:[]},own=limbs.map(i=>new Set([i,...skeleton.bones.flatMap((b,k)=>o.userData.shoulders?.joints[limbs.indexOf(i)]===b?[k]:[])]))
  for(let k=0;k<count;k+=3){
    const c=[at(k),at(k+1),at(k+2)],on=c.map(i=>skinIndex.getX(i)),side=own.findIndex(s=>on.some(i=>s.has(i)))
    if(side>=0)out.arms[side].push(c.map((i,j)=>({p:put(i),held:on[j]===trunk})))
    else if(on.every(i=>i===trunk))out.trunk.push(c.map(put))
  }
  return out
}
// How far a place is outside the trunk, below zero inside it. Inside: the trunk's faces fill more than half of what one sees from
// there (the solid angle; the trunk is open at the neck and the waist).
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
function outside(p,trunk){
  let best=Infinity,turn=0;v.fromArray(p)
  for(const [a,b,c] of trunk){
    tri.a.fromArray(a);tri.b.fromArray(b);tri.c.fromArray(c);best=Math.min(best,tri.closestPointToPoint(v,near).distanceTo(v))
    A.fromArray(a).sub(v);B.fromArray(b).sub(v);C.fromArray(c).sub(v);const x=A.length(),y=B.length(),z=C.length()
    turn+=2*Math.atan2(A.dot(near.crossVectors(B,C)),x*y*z+A.dot(B)*z+A.dot(C)*y+B.dot(C)*x)
  }
  return Math.abs(turn)>2*Math.PI?-best:best
}
// How far the arm's end is out of the trunk at its worst corner; an arm that holds on nowhere: how far off its nearest corner is.
function gap(arm,trunk){
  const ends=arm.flat().filter(q=>q.held),one=new Map((ends.length?ends:arm.flat()).map(q=>[q.p.map(x=>x.toFixed(4)).join(),outside(q.p,trunk)]))
  return ends.length?Math.max(...one.values()):Math.max(0,Math.min(...one.values()))
}
const edges=arm=>arm.flatMap(t=>t.map(({p},i)=>Math.hypot(...p.map((x,k)=>x-t[(i+1)%3].p[k]))))
// Every way an arm is held in the game, and beyond: forwards and back (x), out from the body (z).
const turns=[];for(const x of [-1.2,-.5,0,.7,1.4,2.2,3])for(const z of [-.4,0,.5,1,1.57])turns.push([x,z]);turns.push([0,2.1],[0,2.6])
const hold=(o,x,z)=>o.userData.joints.arms.forEach((a,i)=>a.rotation.set(x,0,i?z:-z))
// mm: what is allowed. The faces between the trunk and a raised arm stretch (the armpit opens), but by no more than a hand's breadth or two.
function check(o,skin,name,wrong,poses,most=-5){
  poses[0][1]();const rest=drawn(o,skin).arms.map(edges)
  for(const [what,pose] of poses){
    pose();const {arms,trunk}=drawn(o,skin)
    arms.forEach((arm,side)=>{
      const g=gap(arm,trunk)*1000,long=Math.max(...edges(arm).map((l,i)=>l-rest[side][i]))*1000
      assert.ok(arm.length>20&&trunk.length>40,name)
      if(g>most)wrong.push(`${name} ${side} ${what}: gap ${g.toFixed()} mm`)
      if(long>MOST)wrong.push(`${name} ${side} ${what}: spike ${long.toFixed()} mm`)
    })
  }
}
const MOST=200,grid=o=>[['hangs',()=>hold(o,0,0)],...turns.map(([x,z])=>[x+','+z,()=>hold(o,x,z)])]
const dances=o=>[['stands',()=>{hold(o,0,0)}],...[0,1,2,3].flatMap(move=>Array.from({length:8},(_,k)=>['dance '+move+' beat '+k*.75,()=>dance(o.userData.joints,move,k*.75)]))]
const all=fn=>{for(let top=0;top<tops.length;top++)for(const model of [0,1])fn(top,model,tops[top]+(model?' (her)':' (him)'))}
const none=wrong=>assert.deepEqual(wrong.slice(0,15),[],wrong.length+' faults')

test('in every top, man and woman, an arm turned any way has its end inside the trunk and no spike',()=>{
  const wrong=[]
  all((top,model,name)=>{const o=dressed(look(model,top));check(o,skins(o)[0],name,wrong,grid(o))})
  none(wrong)
})
test('so it is in every build',()=>{
  const wrong=[],some=[['hangs',0,0],['up',3,.2],['out',0,1.57],['before',1.4,-.4],['behind',-1.2,.5]]
  for(const body of [{tall:0,mass:19},{tall:9,mass:0},{tall:5,mass:13,shape:1},{shape:1},{shape:2},{mass:19,shape:2}])
    all((top,model,name)=>{const o=dressed(look(model,top,body));check(o,skins(o)[0],name+JSON.stringify(body),wrong,some.map(([w,x,z])=>[w,()=>hold(o,x,z)]))})
  none(wrong)
})
test('a street walker and the dark outline too',()=>{
  const wrong=[]
  all((top,model,name)=>{
    const walker=dressed(look(model,top),true),o=dressed(look(model,top)),[skin,rim]=skins(o)
    assert.equal(rim.name,'outline')
    check(walker,skins(walker)[0],'walker '+name,wrong,grid(walker).filter((_,i)=>i%5===0))
    // The outline lies 6 mm outside of what it follows, its ends as well.
    check(o,rim,'outline '+name,wrong,grid(o).filter((_,i)=>i%5===0),1)
  })
  none(wrong)
})
test('handcuffed, hanging from an edge, running, riding and on skis',()=>{
  const wrong=[]
  all((top,model,name)=>{
    const o=dressed(look(model,top)),j=o.userData.joints
    check(o,skins(o)[0],name,wrong,[['hangs',()=>hold(o,0,0)],...['Moto','Ski','Board','Bolt'].map(r=>[r,()=>o.userData.animate(0,false,r,false)]),['runs',()=>o.userData.animate(.4,true,'',false,undefined,1.3)],
      ['carries',()=>o.userData.animate(0,false,'',true)],['on an edge',()=>hangPose(j,1)],['pinned',()=>assert.ok(cuffPose(o,'pinned'))],['tied',()=>assert.ok(cuffPose(o,'tied'))]])
  })
  none(wrong)
})
test('in every dance the arms stay on the trunk, and the trunk on the hips',()=>{
  const wrong=[],at=new T.Vector3()
  all((top,model,name)=>{
    const o=dressed(look(model,top)),{body}=o.userData.joints
    check(o,skins(o)[0],name,wrong,dances(o))
    for(const [what,pose] of dances(o)){
      pose();body.updateMatrix();at.set(0,.91,0).applyMatrix4(body.matrix)
      if(Math.hypot(at.x,at.z)>.005)wrong.push(`${name} ${what}: the waist ${(1000*Math.hypot(at.x,at.z)).toFixed()} mm off the hips`)
    }
  })
  none(wrong)
})
// A seller of the Christmas market is baked whole in one pose (market.js posed()), not hung on joints: its tile was never built when the
// marks of the shoulders had no matrix to answer with, and the player stood before the loading screen.
test('a figure baked whole in a pose has its arms where the jointed one has them',()=>{
  const old=use(made)
  try{
    for(const top of [0,4,7,10])for(const model of [0,1])for(const turn of [[.75,0,.12],[2.6,0,-.3],[0,0,1.4]]){
      const pose=o=>{const {arms,forearms}=o.userData.joints;for(const s of [0,1]){arms[s].rotation.set(turn[0],turn[1],s?-turn[2]:turn[2]);forearms[s].rotation.set(.6,0,0)}}
      const root=new T.Group(),whole=person(root,0,look(model,top));whole.userData.eyes.lids.removeFromParent();pose(whole);root.updateMatrixWorld(true)
      const p=bakedGeometry([root]).attributes.position,o=dressed(look(model,top)),cells=new Set(),key=(x,y,z)=>x+' '+y+' '+z,step=.02
      for(let i=0;i<p.count;i++){const c=[p.getX(i),p.getY(i),p.getZ(i)];assert.ok(c.every(Number.isFinite));cells.add(key(...c.map(v=>Math.round(v/step))))}
      pose(o);o.updateMatrixWorld(true)
      const seen=(x,y,z)=>{for(const a of [-1,0,1])for(const b of [-1,0,1])for(const c of [-1,0,1])if(cells.has(key(x+a,y+b,z+c)))return true;return false}
      const limbs=new Set([...o.userData.joints.arms,...o.userData.shoulders.joints]);let n=0
      const m=skins(o).find(m=>m.geometry.attributes.color)??skins(o)[0];m.skeleton.update()
      const {position,skinIndex}=m.geometry.attributes
      for(let i=0;i<position.count;i++){
        const bone=m.skeleton.bones[skinIndex.getX(i)];if(!limbs.has(bone))continue
        v.fromBufferAttribute(position,i).applyMatrix4(bone.matrixWorld);n++
        assert.ok(seen(...v.toArray().map(q=>Math.round(q/step))),`top ${top}, model ${model}, ${turn}: a corner of the arm at ${v.toArray().map(q=>q.toFixed(2))}`)
      }
      assert.ok(n>50)
    }
  }finally{use(old)}
})
