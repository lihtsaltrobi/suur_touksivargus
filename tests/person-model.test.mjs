// B1823: the figure made in Blender (tools/blender/people.py, public/models/people.glb, person-model.js), a trial behind ?newfolk.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {person,figure,pedestrian} from '../public/person-art.js'
import {load,use,wanted,shades,folkFor} from '../public/person-model.js'

const file=new URL('../public/models/people.glb',import.meta.url),made=await load()
const young={model:0,skin:2,hair:0,hairColor:2,gear:0,bag:3,fit:[0,0,0,1,0,6]}
const triangles=geo=>(geo.index||geo.attributes.position).count/3
const all=(o,fn)=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=fn(m)});return n}
// person() with the file's pieces, and the switch back as it was.
const dressed=(profile,build=person)=>{const old=use(made),g=new T.Group();try{return build(g,0,profile)}finally{use(old)}}

test('it is used only where it is asked for, and otherwise not even fetched',()=>{
  assert.ok(wanted('?newfolk',null)&&wanted('?a=1&newfolk=1',null)&&wanted('','1'))
  assert.ok(!wanted('',null)&&!wanted(undefined,null)&&!wanted('?old','0'))
  assert.equal(folkFor({}),null,'off in a page without the switch')
  assert.ok(readFileSync(new URL('../public/person-model.js',import.meta.url),'utf8').includes('?.search,stored))folk=await load()'))
})
test('the file has every piece, in the size of the plan',()=>{
  assert.deepEqual([...made.pieces.keys()].sort(),['arm','face','fore','hair','hand','head','high','iris','lids','pupil','shin','shoe','thigh','torso'])
  for(const [name,list] of made.pieces)for(const {parts} of list)for(const [what] of parts)assert.ok(shades[what],name+' '+what)
  assert.ok(statSync(file).size<90e3)
  const n=all(dressed(young),m=>m.name==='lids'||m.visible===false?0:triangles(m.geometry))
  assert.ok(n>2000&&n<=3000,'triangles '+n)
})
test('his joints, eyes and colours are those of the hand-built figure',()=>{
  const a=dressed(young),b=person(new T.Group(),0,young)
  for(const k of ['legs','shins','arms','forearms'])a.userData.joints[k].forEach((j,i)=>assert.deepEqual(j.position.toArray(),b.userData.joints[k][i].position.toArray(),k))
  assert.deepEqual(a.userData.palette,b.userData.palette)
  const box=new T.Box3().setFromObject(a),was=new T.Box3().setFromObject(b)
  assert.ok(Math.abs(box.min.y-was.min.y)<.03&&Math.abs(box.max.y-1.79)<.02,'stands on the ground, 1.79 m to the top of the hair: '+box.max.y)
  const {eyes}=a.userData,iris=a.userData.joints.body.children.filter(m=>m.isMesh&&!m.matrixAutoUpdate&&m!==eyes.lids)
  assert.equal(iris.length,4,'two irises and two pupils')
  const x=iris.map(m=>m.position.x);eyes.look(1,0)
  iris.forEach((m,i)=>assert.ok(m.position.x>x[i]&&m.matrix.elements[12]===m.position.x,'both look the same way'))
  assert.equal(eyes.lids.visible,false);eyes.blink(0,true);assert.equal(eyes.lids.visible,true)
})
test('welded he is one skin and one outline that stands a little out all round; as a street walker one mesh',()=>{
  const o=dressed(young),before=new T.Box3().setFromObject(o);o.userData.outline()
  const [skin,rim]=o.children.filter(m=>m.isSkinnedMesh);assert.ok(skin&&rim)
  o.updateMatrixWorld(true)
  const box=rim.boundingBox.applyMatrix4(rim.matrixWorld),out=before.min.y-box.min.y
  assert.ok(out>.002&&out<.012&&box.max.y>before.max.y,'the outline: '+out)
  assert.ok(rim.geometry.attributes.position.array.every(Number.isFinite))
  assert.ok(dressed(young,(g,l,p)=>pedestrian(g,l,p,true)).children.some(m=>m.isSkinnedMesh))
  assert.ok(dressed(young,figure).children.some(m=>m.isSkinnedMesh))
})
test('only the clothes and the hair it covers; a hat takes the high locks off; the weight widens the hoodie, not the neck',()=>{
  const count=p=>all(dressed(p),()=>1),plain=p=>all(person(new T.Group(),0,p),()=>1)
  const others=[{model:1},{hair:1},{kit:1},{scarf:1},{fit:[1,0,0,1,0,6]},{fit:[0,0,1,1,0,6]},{fit:[0,0,0,1,1,6]}]
  for(const p of others.map(o=>({...young,...o})))assert.equal(count(p),plain(p),JSON.stringify(p))
  assert.notEqual(count(young),plain(young))
  const top=p=>new T.Box3().setFromObject(dressed(p)).max.y
  assert.ok(all(dressed({...young,gear:3}),m=>m.geometry===made.pieces.get('high')[0].parts[0][1]?1:0)===0&&top(young)>1.7)
  const wide=p=>{const o=dressed(p),b=new T.Box3();o.userData.joints.arms.forEach(a=>a.removeFromParent());b.setFromObject(o);return b.max.z-b.min.z}
  assert.ok(wide({...young,mass:19})>wide(young)*1.1)
})
test('without the file the hand-built figure stands in',async()=>{
  const {warn}=console;let said='';console.warn=(...a)=>said+=a.join(' ')
  try{assert.equal(await load(()=>Promise.reject(Error('http 404'))),null)}finally{console.warn=warn}
  assert.match(said,/hand-built/)
})
