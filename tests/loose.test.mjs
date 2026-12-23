// B1289, B1290: what hangs loose lags, swings on, settles and never gets longer (loose-rules.js, loose-art.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {person,pedestrian} from '../public/person-art.js'
import {load,use} from '../public/person-model.js'
import {kinds,still,rest,motion,follow,swing,draught,lift,freeOf,flare} from '../public/loose-rules.js'

const made=await load(),him={model:0,skin:2,hair:0,hairColor:2,gear:0,bag:3,fit:[0,0,0,1,0,6]}
const dressed=(p,build=person)=>{const old=use(made);try{return build(new T.Group(),0,{...him,...p})}finally{use(old)}}
// Somebody who goes along `at` (seconds → {x, z, yaw}) for some seconds: the spring at every moment.
function go(kind,at,seconds,fps=60,wind=[0,0]){
  const s=still(),m=motion(),out=[]
  for(let i=0;i<=seconds*fps;i++){const q=at(i/fps);if(follow(m,q.x,q.z,q.yaw||0,i?1/fps:1e-3))swing(s,kinds[kind],m,wind[0],wind[1],1/fps);else rest(s);out.push({t:i/fps,p:s.p,r:s.r,k:s.t})}
  return out
}
const peak=(l,a,b,f)=>Math.max(...l.filter(q=>q.t>=a&&q.t<=b).map(f))
const run=t=>({x:0,z:-4*Math.min(t,2)}) // 4 m/s ahead (-z) for two seconds, then still

test('it stays behind at a start, swings on at a stop and is still a second later',()=>{
  for(const kind in kinds){
    const l=go(kind,run,5),k=kinds[kind]
    assert.ok(peak(l,0,.5,q=>-q.p)>.12,kind+' back at the start');assert.ok(peak(l,2,2.5,q=>q.p)>.12,kind+' on at the stop')
    assert.ok(peak(l,3.2,5,q=>Math.abs(q.p))<.04&&peak(l,4,5,q=>Math.abs(q.p))<.006,kind+' settles')
    for(const q of l)assert.ok(Math.abs(q.p)<=k.max&&Math.abs(q.r)<=k.side&&Math.abs(q.k)<=k.spin)
  }
})
test('a turn on the spot leaves it behind the other way, then it settles',()=>{
  for(const kind in kinds){
    const l=go(kind,t=>({x:0,z:0,yaw:Math.PI*Math.min(1,t/.3)}),2.5)
    assert.ok(peak(l,0,.5,q=>-q.k)>=kinds[kind].spin*.5,kind);assert.ok(peak(l,1.5,2.5,q=>Math.abs(q.k))<.03,kind)
    if(kinds[kind].arm)assert.ok(peak(l,0,.4,q=>-q.r)>.05,kind+' to the side')
  }
})
test('alike at 30, 60 and 144 pictures a second',()=>{
  for(const kind in kinds){
    const [a,b,c]=[30,60,144].map(fps=>{const l=go(kind,run,4,fps);return [.25,.5,2.2,2.5].map(t=>l.reduce((x,q)=>Math.abs(q.t-t)<Math.abs(x.t-t)?q:x).p)})
    a.forEach((v,i)=>{assert.ok(Math.abs(v-b[i])<.09,kind+' '+v+' '+b[i]);assert.ok(Math.abs(c[i]-b[i])<.06,kind)})
  }
})
test('a teleport, a respawn or a jump into a seat starts it at rest',()=>{
  for(const [dx,dyaw] of [[300,0],[3,0],[0,2.5]]){
    const l=go('hair',t=>t<1?{x:0,z:dx?-4*t:0}:{x:dx,z:dx?-4+dx:0,yaw:dyaw},1.6)
    assert.deepEqual(l.filter(q=>q.t>=1&&q.t<1.02).map(q=>[q.p,q.r,q.k])[0],[0,0,0]);assert.ok(peak(l,1,1.6,q=>Math.abs(q.p)+Math.abs(q.r))<.3)
  }
  const m=motion();follow(m,5,5,1,.016);assert.ok(follow(m,5,5,1,0)&&m.ahead===0,'a frozen moment changes nothing')
})
test('the wind moves it a little, along its way, and not without wind',()=>{
  const out=draught([0,0],{x:0,z:-1},1,1,0,3,1);assert.ok(out[0]>.4&&Math.abs(out[1])<.3)
  assert.deepEqual(draught([0,0],{x:0,z:-1},0,1,0,3,1).map(v=>v+0),[0,0])
  const l=go('cloth',()=>({x:0,z:0}),2,60,[1.2,0]);assert.ok(l.at(-1).p>.08&&l.at(-1).p<.2)
})
test('cloth goes away from the legs only and lies still on a lap',()=>{
  for(const p of [-.4,-.1,0,.1,.4])for(const t of [-.2,0,.2]){const s={p,t};assert.ok(lift(s,true,1)>=0&&lift(s,false,1)<=0);assert.equal(Math.abs(lift(s,true,0)),0)}
  assert.equal(freeOf(1.5,1.53),0);assert.equal(freeOf(.9,-.6),1);assert.ok(flare({t:9})<=.1)
})
test('a skirt and a coat hang as they did while still; swinging, the waist keeps its place and the length stays',()=>{
  for(const fit of [[8,3,0,0,3,6],[1,3,4,0,2,6],[9,3,0,1,2,6]]){
    const o=dressed({model:1,fit}),{cloth}=o.userData.loose,limbs=o.children.filter(c=>c.userData.cloth),{legs,shins}=o.userData.joints
    const at=(g,y,z)=>new T.Vector3(.1,y,z).applyMatrix4(g.matrix),all=()=>limbs.map(g=>{g.updateMatrix();return [at(g,.9,0),at(g,.5,0)]})
    const calm=all();cloth.p=.4;cloth.r=.15;cloth.t=.2;const now=all()
    now.forEach(([waist,low],i)=>{
      // The first two limbs hang from the waist, a long skirt's other two from the hem of those, by the knee.
      const knee=fit[2]===4&&i>1;if(!knee)assert.ok(waist.distanceTo(calm[i][0])<.03,'the waist '+waist.distanceTo(calm[i][0]))
      else{const gap=at(limbs[i],.42,0).distanceTo(at(limbs[i-2],.42,0));assert.ok(gap<.02,'the seam by the knee '+gap)}
      if(i<2)assert.ok(Math.abs(low.distanceTo(waist)-calm[i][1].distanceTo(calm[i][0]))<.05,'as long as it was')
    })
    assert.ok(now[0][1].z<calm[0][1].z-.08,'the front swings on');assert.ok(now[1][1].z>calm[1][1].z-.05,'the back stays behind the legs')
    legs.forEach(l=>{l.rotation.x=1.53});shins.forEach(l=>{l.rotation.x=-1.52});const seated=all();rest(cloth);const calmly=all()
    seated.forEach((q,i)=>q.forEach((v,j)=>assert.ok(v.distanceTo(calmly[i][j])<1e-9,'on a seat nothing swings')))
  }
  assert.equal(dressed({}).userData.loose?.cloth??null,null)
  assert.ok(dressed({model:1,fit:[8,3,0,0,3,6]},(g,l,p)=>pedestrian(g,l,p,true)).userData.loose.cloth)
})
test('a ponytail, long hair, braids, earrings, a bag, a scarf and a jacket turn about where they are fastened, in the same one mesh',()=>{
  const cases=[[{model:1,hair:2},'high tail'],[{hair:2},'tail'],[{hair:4},'long hair'],[{model:1,hair:6},'braid 1'],[{model:1,jewel:1},'earring 1'],[{bag:0},'satchel'],[{bag:1},'purse'],[{bag:2},'tote'],[{scarf:1},'scarf'],[{fit:[5,0,0,0,1,1]},'jacket front']]
  for(const [p,name] of cases)for(const build of [(g,l,q)=>pedestrian(g,l,q,true),(g,l,q)=>{const o=person(g,l,q);o.userData.outline();return o}]){
    const o=dressed({jewel:0,...p},build),{strands}=o.userData.loose,skins=o.children.filter(m=>m.isSkinnedMesh),{skeleton,geometry}=skins[0],i=strands.marks.findIndex(m=>m.name==='loose '+name)
    assert.ok(i>=0,name);assert.ok(skins.length<=2)
    const bone=strands.first+i,{skinIndex,position}=geometry.attributes,corners=[];for(let k=0;k<skinIndex.count;k++)if(skinIndex.getX(k)===bone)corners.push(k)
    assert.ok(corners.length>5,name+' has corners: '+corners.length);assert.ok(corners.length<position.count*.35,name+' is a part: '+corners.length+' of '+position.count)
    assert.equal(skeleton.bones[bone],strands.limbs[i],'at rest it hangs on its limb')
    const where=()=>{o.updateMatrixWorld(true);skeleton.update();const m=new T.Matrix4().fromArray(skeleton.boneMatrices,bone*16);return corners.map(k=>new T.Vector3().fromBufferAttribute(position,k).applyMatrix4(m))}
    const calm=where();strands.show(true);const still=where();still.forEach((v,k)=>assert.ok(v.distanceTo(calm[k])<1e-6))
    Object.assign(strands.springs[strands.list[i].spring],{p:.3,r:.2,t:.1});const on=where();Object.assign(strands.springs[strands.list[i].spring],{p:-.3});const off=where()
    assert.ok(Math.max(...on.map((v,k)=>v.distanceTo(off[k])))>.02,name+' swings')
    // The length: no two corners come nearer or further, and the fastening stays.
    for(let k=1;k<corners.length;k++)assert.ok(Math.abs(on[k].distanceTo(on[0])-calm[k].distanceTo(calm[0]))<.05*calm[k].distanceTo(calm[0])+1e-3,name+' keeps its size') // a figure is scaled a little more to one side
    // Somewhere else at once: it is there with its owner (a player's joints are against the mesh, a walker's against the world).
    o.position.set(500,3,-200);const by=skeleton.mesh?new T.Vector3():new T.Vector3(500,3,-200);where().forEach((v,k)=>assert.ok(v.distanceTo(off[k].add(by))<1e-2))
    strands.show(false);assert.equal(skeleton.bones[bone],strands.limbs[i])
  }
  assert.ok(!dressed({jewel:0}).userData.loose,'nothing loose, nothing kept')
})
