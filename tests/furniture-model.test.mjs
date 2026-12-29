// B1828: the furniture made in Blender (furniture-model.js): its file, the sizes of the pieces, every room's pieces and
// colours, and the colliders of the rooms, which are to the last number what they were before.
import {homePieces} from '../public/home-pieces.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fakeCanvas} from './helpers/canvas.mjs'
const {T,box,group,batch}=await import('../public/art.js'),{kit}=await import('../public/prims-art.js')
const {solid}=await import('../public/city.js'),{furnish}=await import('../public/places.js'),{room}=await import('../public/shop-art.js')
const {shops}=await import('../public/shop-rules.js'),{types}=await import('../public/shop-room-rules.js'),{office}=await import('../public/office-lot.js')
const {pieces,hung,gloss,glossOf,packGloss,unpackGloss,MATT,FAR}=await import('../public/furniture-rules.js'),{catalog}=await import('../public/plugins/home/layout.js')
const {place,want,ready,names,model,merge,without,paint,glossy}=await import('../public/furniture-model.js')

const data=readFileSync(new URL('../public/models/furniture.glb',import.meta.url))
const {menuFor}=await import('../public/eatery.js')
// Building a room and what it writes down: the pieces it places and its colliders.
function build(fn){
  globalThis.document=fakeCanvas()
  const had=kit.gather,used=[],w={root:new T.Group(),solids:[],p:{name:'x',x:0,z:0},net:{id:1},warp(){},prompt(){},toast(){},
    wall(x,z,a,b,h,c){if(c!==null)box(this.root,c,x,h/2,z,a,h,b);this.solids.push(solid(x,z,a,b,h))}}
  kit.gather=(g,inv,list)=>{for(const o of list){used.push(...o.userData.kit);delete o.userData.kit}}
  try{fn(w)}finally{kit.gather=had;delete globalThis.document}
  return {used,solids:w.solids}
}
const key=s=>createHash('sha1').update(JSON.stringify(s,(k,v)=>typeof v==='number'?+v.toFixed(4)+0:v)).digest('hex').slice(0,10)
const shopRooms={kribu:'0dc718bb89',purks:'90ef7651a3',alma:'649dbd8e60',kunn:'9ddc1690c5',kringel:'c896308cc6',rita:'7ef515084b',puhvet:'c6d93ea4b6',raeapteek:'fc4f4e74ca',saun:'98d3104c05',kolde:'0dc718bb89'}
// B1972: toit and alko have a longer counter, for their goods.
const mapped={toit:'2cec5540fe',kiosk:'39e9cdfe7c',riided:'3c3fc1bfcd',kingad:'ef949791ff',apteek:'39e9cdfe7c',ilu:'cf3a6adc86',elektroonika:'27ddc75aff',raud:'b06cd45d24',sisustus:'ffe1047921',pagar:'39e9cdfe7c',
  lilled:'963f338564',raamat:'ffe1047921',alko:'2cec5540fe',kalts:'3c3fc1bfcd',loom:'b06cd45d24',sport:'3c3fc1bfcd',keskus:'335f4c2a61'}
const places={majutus:'3489e32db7',kino:'ea96a7f38c',raamatukogu:'79ea65dd78',ooklubi:'fd31d7455b',pank:'3489e32db7'}
const plugins={bar:'d8d639d97a',boutique:'3517e49015',maakler:'c10aa4a9d3'}
const lot=()=>({g:new T.Group(),dynamic:new T.Group(),addresses:[],blocks:[],solids:[],rides:[],lamps:[],traffic:[],props:[],things:[],height:()=>0})

test('the file is a valid glb with every piece, in the size and with the colour areas its table says',async()=>{
  assert.equal(data.toString('latin1',0,4),'glTF');assert.equal(data.readUInt32LE(8),data.length)
  assert.ok(data.length<500000,data.length+' bytes')
  assert.equal(await want(),true);assert.ok(ready())
  assert.deepEqual(names().sort(),Object.keys(pieces).sort());assert.ok(names().length>=50)
  for(const name of names()){
    const m=model(name),{size,colours}=pieces[name],lo=[9,9,9],hi=[-9,-9,-9]
    assert.deepEqual(m.area.map(a=>a.name).sort(),Object.keys(colours).sort(),name)
    assert.equal(m.area.reduce((n,a)=>n+a.count,0),m.n)
    for(let i=0;i<m.n;i++){
      for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],m.pos[i*3+k]);hi[k]=Math.max(hi[k],m.pos[i*3+k])}
      assert.ok(Math.abs(Math.hypot(...m.way.slice(i*3,i*3+3))-1)<.03&&m.shade[i]>0&&m.shade[i]<=1,name)
    }
    assert.equal(m.index.length%3,0);assert.ok(m.index.every(i=>i<m.n)&&m.index.length/3<=1450,name)
    const own=lo.map((v,k)=>hi[k]-v);if(!hung.has(name)){assert.ok(lo[1]>-.03&&lo[1]<.4,name+' stands on the floor');own[1]=hi[1]}
    size.forEach((v,k)=>assert.ok(Math.abs(own[k]-v)<.03,name+' '+own.map(v=>v.toFixed(2))+' for '+size))
  }
})
test('each piece for a home exists and stays within the place it takes in saved homes',()=>{
  for(const [t,c] of Object.entries(catalog)){
    if(homePieces[c.piece||t])continue // tests/home-pieces.test.mjs
    if(c.parts&&!c.piece)continue // B2068: made of plain boxes (items.js)
    const s=c.scale||1,[w,h,d]=pieces[c.piece||t].size.map((v,i)=>v*(Array.isArray(s)?s[i]:s))
    assert.ok(w<=c.w+.001&&d<=c.d+.05,t+' '+[w,d]+' in '+[c.w,c.d])
    if(!c.flat&&!c.parts)assert.ok(Math.abs(h-c.h)<((c.piece||t)==='bed'||t==='desk'?.41:.27),t+' '+h+' high for '+c.h)
  }
})
test('the rooms use only pieces and colours there are, and their colliders are as before',async()=>{
  const all=new Set(),look=(name,{used,solids},was)=>{
    assert.equal(key(solids),was,name+': the colliders changed')
    for(const {name:n,colours,e} of used){
      all.add(n);assert.ok(e.every(Number.isFinite),name+' '+n)
      for(const [a,c] of Object.entries(colours||{}))assert.ok(a in pieces[n].colours||['wall','paper','band','glass'].includes(a),name+' '+n+' '+a),assert.ok(c>=0&&c<=0xffffff,name+' '+n+' '+a+' '+c)
    }
    return used
  }
  for(const [id,was] of Object.entries(shopRooms)){const u=look(id,build(w=>room(w,shops.find(s=>s.id===id),solid)),was);if(id!=='saun')assert.ok(u.length>5,id)}
  for(const [shop,was] of Object.entries(mapped))assert.ok(look(shop,build(w=>furnish(w,{id:5,name:'X',kind:'pood',shop},null)),was).length>2,shop)
  for(const [kind,was] of Object.entries(places))look(kind,build(w=>furnish(w,{id:5,name:'X',kind},null)),was)
  // An eatery: its counter and four tables with a bench on either side.
  const cafe=build(w=>furnish(w,{id:5,name:'X',kind:'kohvik'},menuFor({id:5,name:'X',kind:'kohvik'})))
  assert.equal(key(cafe.solids),places.majutus);assert.equal(cafe.used.filter(q=>q.name==='bench').length,8)
  for(const [name,was] of Object.entries(plugins)){
    const m=await import('../public/plugins/'+name+'/index.js')
    look(name,build(w=>{try{m.enter(w)}finally{try{m.exit()}catch{/* half built without a player */}}}),was)
  }
  // B1968: with the shaft of the lift and its little house on the roof.
  const t=lot();build(()=>office(t,[]));assert.equal(key(t.solids),'af76bd9dc7');assert.ok(t.officeRooms.g)
  assert.ok(all.size>=45,all.size+' pieces used')
})
test('a room becomes one mesh; stretched and mirrored pieces keep their faces outwards',()=>{
  const g=new T.Group();box(g,0xff0000,0,.5,0,1,1,1);place(group(g,2,0,0,.7),'chair',{x:1,z:2,a:.4});place(g,'unit',{scale:[2,1.1,.8]});batch(g)
  assert.equal(g.children.filter(o=>o.isMesh).length,1)
  const m=g.children.find(o=>o.isMesh);assert.equal(m.material,paint);assert.equal(m.geometry.index.count,36+model('chair').index.length+model('unit').index.length);assert.ok(m.geometry.boundingSphere.radius>1)
  for(const s of [[1,1,1],[2,.5,1],[-1,1,1]]){
    const {geometry:{index,attributes:{position:p,normal:n}}}=merge([{name:'bench',e:new T.Matrix4().makeRotationY(.6).scale(new T.Vector3(...s)).elements}],0,0,0)
    let good=0;const [a,b,c,w]=[0,0,0,0].map(()=>new T.Vector3())
    for(let i=0;i<index.count;i+=3){a.fromBufferAttribute(p,index.getX(i));b.fromBufferAttribute(p,index.getX(i+1)).sub(a);c.fromBufferAttribute(p,index.getX(i+2)).sub(a);w.fromBufferAttribute(n,index.getX(i));if(b.cross(c).dot(w)>0)good++}
    assert.ok(good>index.count/3*.97,s+' '+good)
  }
})
test('without the file a plain box of each piece\'s size stands in',()=>without(()=>{
  const g=new T.Group();place(g,'sofa',{x:3});place(g,'fridge');batch(g)
  const m=g.children[0];assert.equal(m.geometry.index.count,72);m.geometry.computeBoundingBox();assert.ok(Math.abs(m.geometry.boundingBox.max.y+m.position.y-1.8)<.01)
}))
test('B1248: what is glass, metal or polished says so beside its colour; cloth, paper, bread and wood stay matt',()=>{
  for(const [kind,[rough,metal=0]] of Object.entries(gloss)){const [r,m]=unpackGloss(packGloss(kind));assert.ok(Math.abs(r-rough)<1e-9&&m===metal,kind);assert.ok(rough<FAR.rough)}
  assert.equal(packGloss(null),1);assert.deepEqual(unpackGloss(1),[MATT,0])
  for(const [name,{colours}] of Object.entries(pieces))for(const a of Object.keys(colours)){
    const g=glossOf(name,a);assert.ok(g===null||g in gloss,name+' '+a)
    if(/^(cloth|cloth2|wood|label|bun|cut|soil|leaf|leaf2|book\d?|sheet|duvet|pillow|field)$/.test(a))assert.equal(g,null,name+' '+a)
  }
  assert.equal(glossOf('bottle','glass'),'glass');assert.equal(glossOf('pack','paper'),null);assert.equal(glossOf('can','paper'),'tin')
  const g=new T.Group();glossy(box(g,0xffffff,0,0,0,1,.1,1),'tile');box(g,0xffffff,0,1,0,1,1,1);place(g,'bottle');batch(g)
  const {array,itemSize}=g.children.find(o=>o.isMesh).geometry.attributes.color,seen=new Set();for(let i=3;i<array.length;i+=itemSize)seen.add(array[i])
  assert.deepEqual([...seen].sort(),[...new Set([null,'tile','glass','steel'].map(k=>Math.floor(packGloss(k)*65535)))].sort())
})
test('B1248: the gloss is no clearness: the furniture material takes it out of the opacity again',()=>{
  const s={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};paint.onBeforeCompile(s)
  const at=t=>{const i=s.fragmentShader.indexOf(t);assert.ok(i>0,t);return i}
  assert.ok(at('diffuseColor.a=opacity;')<at('float glossMetal')&&at('float glossMetal')<at('metalnessFactor=mix('))
  assert.match(s.fragmentShader,/#if defined\(USE_COLOR_ALPHA\)&&defined\(USE_ENVMAP\)/)
})
test('no goods go through the uprights or the ends of a shelf',async()=>{
  const {shelves}=await import('../public/furniture-set.js'),g=new T.Group(),wide=2.6
  shelves(g,0,0,wide,1.8,1,{two:true,levels:[.36,.82],goods:(o,x,y,z)=>{place(o,'books',{x:x+.07,y,z});return .23}})
  let n=0
  g.traverse(o=>{for(const {name,e} of o.userData.kit||[])if(name==='books')for(const post of [-1.3,0,1.3]){n++;assert.ok(Math.abs(e[12]-post)>.11&&Math.abs(e[12])<1.2,e[12]+' at '+post)}})
  assert.ok(n>=3*4*8,n+'')
})
test('B1982: a shop\'s goods are merged a few at a time, into the same mesh',async()=>{
  const {batching}=await import('../public/prims-art.js'),{begin,whole}=await import('../public/build-steps.js')
  const shop=()=>{const g=new T.Group();for(let i=0;i<300;i++)place(g,i%3?'bottle':'carton',{x:i%20*.3,y:i%4*.5,z:i*.02,a:i,colours:i%5?null:{band:0xff0000}});box(g,0x224466,0,1,0,3,2,.1);return g}
  const run=(g,before)=>{let n=0;for(const job=batching(g);;n++){before();if(job.next().done)return [n,g.children.find(o=>o.name==='Sisustus').geometry]}}
  // whole(): never late; without begin() a step is late at once, so there is a pause at every one of them.
  const [once,a]=run(shop(),whole),[many,b]=run(shop(),()=>{begin();const t=performance.now();while(performance.now()-t<1.05);})
  assert.ok(once<8,once+' pauses');assert.ok(many>300,many+' pauses')
  for(const k of ['position','normal','color'])assert.deepEqual(b.attributes[k].array,a.attributes[k].array)
  assert.deepEqual(b.index.array,a.index.array);assert.equal(b.boundingSphere.radius,a.boundingSphere.radius)
})
