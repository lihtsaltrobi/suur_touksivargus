// B1823: the figure made in Blender (tools/blender/people.py, public/models/people.glb, person-model.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {person,figure,pedestrian,faceOf} from '../public/person-art.js'
import {load,use,wanted,shades,folkFor,faces} from '../public/person-model.js'
import {cuts,wear,tops,bottoms,shoes,hats} from '../public/appearance.js'
import {wardrobe} from '../public/crowd.js'

const file=new URL('../public/models/people.glb',import.meta.url),made=await load()
const young={model:0,skin:2,hair:0,hairColor:2,gear:0,bag:3,fit:[0,0,0,1,0,6]}
const triangles=geo=>(geo.index||geo.attributes.position).count/3
const all=(o,fn)=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=fn(m)});return n}
// person() with the file's pieces, and the switch back as it was.
const dressed=(profile,build=person)=>{const old=use(made),g=new T.Group();try{return build(g,0,profile)}finally{use(old)}}

test('every page uses it but one with ?oldfolk; the server never loads it',()=>{
  assert.ok(wanted('')&&wanted(undefined)&&wanted('?test&newfolk'))
  assert.ok(!wanted('?oldfolk')&&!wanted('?test&oldfolk=1'))
  assert.equal(folkFor({}),null,'no page here')
  assert.ok(readFileSync(new URL('../public/person-model.js',import.meta.url),'utf8').includes("if(typeof document!=='undefined'&&wanted(location.search))folk=await load()"))
})
test('the file has every piece, in the size of the plan',()=>{
  for(let i=0;i<8;i++)for(const name of ['hair','high'])assert.ok(made.pieces.has(name+i),name+i)
  for(const [name,list] of made.pieces)for(const {parts} of list)for(const [what] of parts)assert.ok(shades[what],name+' '+what)
  assert.ok(statSync(file).size<330e3)
  const n=all(dressed(young),m=>m.name==='lids'||m.visible===false?0:triangles(m.geometry))
  assert.ok(n>2000&&n<=3000,'triangles '+n)
})
test('every profile the editor can give is built of the file, within the triangles of the plan',()=>{
  const old=use(made),size=name=>made.pieces.get(name)[0].parts.reduce((n,[,g])=>n+triangles(g),0),two=/^(arm|fore|hand|thigh|shin|shoe|flap)/
  const bare=2*(size('hand')+size('iris')+size('pupil')),sums=[]
  try{
    for(const woman of [false,true])for(let style=0;style<cuts.length;style++)for(let gear=0;gear<wear.gear.length;gear++)for(let top=0;top<tops.length;top++)
      for(let bottom=0;bottom<bottoms.length;bottom++)for(let feet=0;feet<shoes.length;feet++){
        const f=folkFor({woman,style,gear,top,bottom,feet});assert.ok(f,[woman,style,gear,top,bottom,feet].join())
        let n=bare;for(const [slot,name] of Object.entries(f.wear))if(slot!=='high'||!hats.includes(gear))n+=size(name)*(two.test(slot)?2:1)
        sums.push(n)
      }
    for(let face=0;face<faces[0];face++)assert.ok(folkFor({style:0,gear:0,top:0,bottom:0,feet:0,face}),'his face '+face)
    for(let face=0;face<faces[1];face++)assert.ok(folkFor({woman:true,style:0,gear:0,top:0,bottom:0,feet:0,face}),'her face '+face)
    assert.ok(folkFor({style:0,gear:0,top:0,bottom:0,feet:0,scarf:1}).wear.scarf)
  }finally{use(old)}
  sums.sort((a,b)=>a-b);const at=k=>sums[Math.floor(k*(sums.length-1))]
  assert.ok(at(.5)<2400&&at(1)<=2820, // B1962: 2800 before the arms went on into the trunk
    `triangles: half ${at(.5)}, 99 % ${at(.99)}, most ${at(1)}`)
})
test('a skirt and a long coat hang on the body and on both legs, whole at rest and round the legs in a stride',()=>{
  for(const fit of [[1,3,3,0,0,6],[1,3,4,0,2,6],[8,3,0,0,3,6],[9,3,0,1,2,6],[9,3,4,1,2,6]])for(const model of [0,1]){
    const o=dressed({...young,model,fit}),{legs}=o.userData.joints,limbs=o.children.filter(c=>c.userData.cloth);assert.ok(limbs.length>1,String(fit))
    // At rest the cloth is where the body has it.
    for(const g of limbs){g.updateMatrix();g.matrix.elements.forEach((v,i)=>assert.ok(Math.abs(v-(i%5?0:1))<.12,g.name+' '+fit))}
    legs[0].rotation.x=.6;legs[1].rotation.x=-.6
    const [front,back]=limbs;front.updateMatrix();back.updateMatrix()
    const p=new T.Vector3(0,.5,0),z=g=>p.clone().applyMatrix4(g.matrix).z
    if(fit[0]!==9)assert.ok(z(front)<-.18&&z(back)>.18,'open to both sides: '+z(front)+' '+z(back))
    const w=dressed({...young,model,fit},(g,l,p)=>pedestrian(g,l,p,true)),m=w.children.find(c=>c.isSkinnedMesh)
    assert.ok(Math.max(...m.geometry.attributes.skinIndex.array)<m.skeleton.bones.length)
  }
})
test('somebody of the street always has the same face, a player the common one',()=>{
  const seen=[0,1].map(()=>new Set())
  for(let i=0;i<300;i++){const p=wardrobe(i);assert.equal(faceOf(i%4,p),faceOf(i%4,{...p}));seen[p.model===1?1:0].add(faceOf(i%4,p))}
  assert.deepEqual(seen.map(q=>q.size),faces)
})
test('his joints, eyes and colours are those of the hand-built figure',()=>{
  const a=dressed(young),b=person(new T.Group(),0,young)
  for(const k of ['legs','shins','arms','forearms'])a.userData.joints[k].forEach((j,i)=>assert.deepEqual(j.position.toArray(),b.userData.joints[k][i].position.toArray(),k))
  assert.deepEqual(a.userData.palette,b.userData.palette)
  const box=new T.Box3().setFromObject(a),was=new T.Box3().setFromObject(b)
  assert.ok(Math.abs(box.min.y-was.min.y)<.03&&Math.abs(box.max.y-1.79)<.02,'stands on the ground, 1.79 m to the top of the hair: '+box.max.y)
  const {eyes}=a.userData,iris=a.userData.joints.head.children.filter(m=>m.isMesh&&!m.matrixAutoUpdate&&m!==eyes.lids)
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
  assert.notEqual(count(young),plain(young))
  const top=p=>new T.Box3().setFromObject(dressed(p)).max.y
  assert.ok(all(dressed({...young,gear:3}),m=>m.geometry===made.pieces.get('high0')[0].parts[0][1]?1:0)===0&&top(young)>1.7)
  const wide=p=>{const o=dressed(p),b=new T.Box3();o.userData.joints.arms.forEach(a=>a.removeFromParent());b.setFromObject(o);return b.max.z-b.min.z}
  assert.ok(wide({...young,mass:19})>wide(young)*1.1)
})
test('B1965: under a hat the fringe lies against the head and does not stick out past the rim like a peak',()=>{
  const far=geo=>{const a=geo.attributes.position.array;let r=0;for(let i=0;i<a.length;i+=3)if(a[i+1]>1.7)r=Math.max(r,Math.hypot(a[i],a[i+2]));return r}
  for(const hair of [0,5])for(const gear of [1,3,5,6]){
    const raw=made.pieces.get('hair'+hair)[0].parts.map(p=>p[1]),hats=new Set((made.pieces.get('gear'+gear)||[]).flatMap(q=>q.parts.map(p=>p[1].attributes.position.count))),sizes=new Set(raw.map(g=>g.attributes.position.count).filter(n=>!hats.has(n))),seen=[]
    dressed({...young,hair,gear}).traverse(m=>{if(m.isMesh&&!raw.includes(m.geometry)&&sizes.has(m.geometry.attributes.position.count))seen.push(far(m.geometry))})
    if(!hair)assert.ok(Math.max(...raw.map(far))>.25,'it stands out without one')
    assert.ok(seen.length&&Math.max(...seen)<.25,'hair '+hair+' under hat '+gear+': '+seen)
  }
})
test('without the file the hand-built figure stands in',async()=>{
  const {warn}=console;let said='';console.warn=(...a)=>said+=a.join(' ')
  try{assert.equal(await load(()=>Promise.reject(Error('http 404'))),null)}finally{console.warn=warn}
  assert.match(said,/hand-built/)
})
