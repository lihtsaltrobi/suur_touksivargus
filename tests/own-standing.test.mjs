// B2299: what stands still as recordings in the game's own renderer (own/standing.js), against a stand-in for the card and for draw-list.js's choice.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/kit/three.js'
import {standing,ROUND,EVERY,CALM} from '../public/own/standing.js'

const PARTS=2
function stage(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,500),drawn=[],sent=[],settled=new Set(),states=new Map();let watcher=null,refuse=null
  const keep={now:1,fresh:new Uint8Array(PARTS).fill(1),stale:new Uint8Array(PARTS),ids:new Int32Array(PARTS),cast:null,stands:o=>o.userData.stands!==false,part:o=>o.userData.part??0,settle:o=>settled.add(o)}
  const info={frame:0,render:{drawCalls:0,triangles:0,calls:0,points:0,lines:0}},store={watch(f){watcher=f}}
  const stateOf=o=>{let s=states.get(o);if(!s)states.set(o,s={restless:0,changes:0,drawn:true,pipes:[{ready:true}],own:{moved:0,used:1,live:false,place:{}},things:{of:o.id},numbers:{r:{gpu:{index:o.id}}},corners:[{of:1,r:{gpu:{corners:o.id}}}],program:{attributes:[1]},count:36,first:0,many:1});return s}
  const b=standing({scene,keep,store,info,drawn(at,item){info.render.drawCalls++;at.gpu.draw?.(item.object.name);drawn.push(item.object.name);return item.object===refuse?null:stateOf(item.object)},
    numbers:({object},to)=>{to[0]=object.material.opacity;return to},renew:({object})=>sent.push(object.name),
    encoder:()=>{const l=[];return {draw:n=>l.push(n),finish:()=>({list:l})}},fresh(at){at.fresh=(at.fresh??0)+1}})
  const list=()=>({opaque:[],push(object,geometry,material,groupOrder,z,group){this.opaque.push({object,geometry,material,groupOrder,renderOrder:object.renderOrder,z,group,state:stateOf(object)})}})
  const pass={key:'k',to:{}}
  // One picture: what draw-list.js hands over (the fresh parts' things, what no recording is played for), and what comes out of it.
  function picture({into={eye:{},common:{}}}={}){
    info.frame++
    if(!b.steady(keep.stale))keep.stale.fill(1)
    for(let p=0;p<PARTS;p++){keep.fresh[p]=keep.stale[p];keep.stale[p]=0}
    const l=list();for(const o of scene.children)if(o.visible&&(keep.fresh[keep.part(o)]||!settled.has(o)||!keep.stands(o))){if(keep.stands(o))settled.delete(o);l.push(o,o.geometry,o.material,0,0,null)}
    keep.now=1;b.before(l,pass,into);const plays=b.picture(l,into,camera,pass),played=[],where={}
    if(plays)b.play({executeBundles:q=>{for(const {list} of q)played.push(...list)}},where,plays,0,Infinity,0)
    return {alone:l.opaque.map(i=>i.object.name).sort(),played:played.sort(),where}
  }
  const house=(name,x=0,part=0)=>{const o=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());o.name=name;o.position.set(x,0,-20);o.matrixAutoUpdate=false;o.updateMatrix();o.updateMatrixWorld();o.geometry.computeBoundingSphere();o.userData.part=part;scene.add(o);return o}
  camera.updateMatrixWorld();camera.updateProjectionMatrix()
  return {scene,camera,keep,b,picture,house,stateOf,drawn,sent,settled,lose:t=>watcher(t),refuse:o=>{refuse=o},pass}
}
test('what stands is recorded and played, and nothing of it is drawn by itself',()=>{
  const {picture,house,drawn,b}=stage();house('a');house('b',2);house('c',1,1)
  const one=picture();assert.deepEqual(one.alone,[]);assert.deepEqual(one.played,['a','b','c']);assert.ok(one.where.fresh)
  drawn.length=0;const two=picture();assert.deepEqual(two.played,['a','b','c']);assert.equal(b.recorded,2);assert.ok(drawn.length<=1,'one asked by turns at the most')
})
test('B2325: one that changed once is recorded again after a while, one that goes on changing later each time',()=>{
  const {picture,house,keep,stateOf}=stage(),a=house('a');house('b',2);picture();picture()
  const change=()=>{a.material=new T.MeshBasicMaterial();picture();return stateOf(a).restless},after=n=>{let q;while(n--)q=picture();return q}
  const first=change();assert.ok(first>0);assert.deepEqual(after(5).alone,['a'])
  after(CALM);keep.stale[0]=1;assert.deepEqual(picture().alone,[]);assert.deepEqual(picture().played,['a','b'])
  change();after(CALM);keep.stale[0]=1;assert.deepEqual(picture().alone,['a'],'twice as long the second time')
  after(CALM);keep.stale[0]=1;picture();assert.deepEqual(picture().played,['a','b'])
})
test('one that is hidden, or has another material, is out of the recording in the same picture',()=>{
  const {picture,house}=stage(),a=house('a');house('b',2);picture();picture()
  a.visible=false;assert.deepEqual(picture().played,['b'])
  a.visible=true;assert.deepEqual(picture().alone.concat(picture().played).filter(n=>n==='b').length,1)
  const q=stage(),c=q.house('c');q.house('d',2);q.picture();q.picture();c.material=new T.MeshBasicMaterial()
  const p=q.picture();assert.deepEqual(p.alone,['c'],'restless: by itself for a while');assert.deepEqual(p.played,['d'])
})
test('a material that is hidden without a new version is noticed in the same picture',()=>{
  const {picture,house}=stage(),a=house('a');house('b',2);picture();picture();a.material.visible=false
  assert.deepEqual(picture().played,['b'])
})
test('a buffer that goes takes the recordings drawn with it along, and all is drawn all the same',()=>{
  const {picture,house,stateOf,lose,b}=stage(),a=house('a');house('b',2);picture();picture();const n=b.recorded
  lose(stateOf(a).corners[0].r.gpu);stateOf(a).corners[0].r={gpu:{corners:'new'}}
  const p=picture();assert.deepEqual([...p.alone,...p.played].sort(),['a','b']);assert.ok(b.recorded>n)
})
test('one asked by turns that would be drawn otherwise is found, within ROUND pictures, and nothing is missing meanwhile',()=>{
  const {picture,house,stateOf}=stage(),a=house('a');house('b',2);picture();picture()
  stateOf(a).things={other:true};let found=false
  for(let i=0;i<ROUND+2;i++){const p=picture();assert.deepEqual([...p.alone,...p.played].sort(),['a','b'],'picture '+i);if(p.alone.includes('a'))found=true}
  assert.ok(found)
})
test('one that will not go with its own program is left out of the recording, and the others are recorded',()=>{
  const {picture,house,refuse}=stage();const a=house('a');house('b',2);refuse(a)
  const p=picture();assert.deepEqual([...p.alone,...p.played].sort(),['a','b'])
})
test('another kind of pass, or a camera with no place of its own: everything is drawn by itself, and then recorded anew',()=>{
  const {picture,house,pass}=stage();house('a');house('b',2);picture();picture()
  pass.key='other';const p=picture();assert.deepEqual([...p.alone,...p.played].sort(),['a','b'])
  const q=picture({into:null});assert.deepEqual(q.alone,['a','b']);assert.deepEqual(q.played,[])
  const r=picture();assert.deepEqual([...r.alone,...r.played].sort(),['a','b'])
})
test("a material's colour that changes without a word goes to all that have it, and the recordings hold",()=>{
  const {picture,house,stateOf,sent,b}=stage(),a=house('a'),c=house('b',2),d=house('c',4);c.material=a.material
  for(const o of [a,c,d])stateOf(o).own={...stateOf(o).own,live:true,place:{view:new Float32Array(32)}}
  picture();picture();const n=b.recorded;assert.deepEqual(sent,[])
  a.material.opacity=.5;let p;for(let i=0;i<EVERY;i++)p=picture();assert.deepEqual(sent.sort(),['a','b']);assert.deepEqual(p.played,['a','b','c']);assert.equal(b.recorded,n)
  picture();assert.equal(sent.length,2)
})
