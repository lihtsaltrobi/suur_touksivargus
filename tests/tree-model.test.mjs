// B1825: the trees made in Blender (tools/blender/trees.py, public/models/trees.glb).
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,dispose} from '../public/art.js'
import {grove} from '../public/grove.js'
import {treeParts,load} from '../public/tree-model.js'
import {KINDS,evergreen} from '../public/tree-rules.js'

const file=new URL('../public/models/trees.glb',import.meta.url)
// The shape of a kind near and far as grove.js hands it to the graphics card.
function shape(kind,season,far=false){
  const g=new T.Group();grove(g,[[0,0,kind]],()=>0,()=>{},season)
  const mesh=g.children[0];mesh.userData.treeRange({x:far?250:0,z:0},false)
  const {position:p,normal,color,treeCrown}=mesh.geometry.attributes,box=new T.Box3().setFromBufferAttribute(p),v=new T.Vector3()
  let foot=0,crown=0;const mean=[0,0,0]
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);if(v.y<.05)foot=Math.max(foot,Math.hypot(v.x,v.z))
    if(treeCrown.getX(i)===1){crown++;mean[0]+=color.getX(i);mean[1]+=color.getY(i);mean[2]+=color.getZ(i)}
  }
  const out={tris:p.count/3,box,foot,crown,wood:p.count-crown,mean:mean.map(c=>c/(crown||1)),counts:[normal.count,color.count,treeCrown.count,p.count],finite:[...p.array,...color.array].every(Number.isFinite)}
  dispose(g);return out
}
// Triangles at most: near, and far no more than the hand-built shapes of before (in leaf, bare).
const near=kind=>kind==='bush'?90:kind==='oak'||kind==='birch'?280:240
const farMost=kind=>kind==='bush'||kind==='spruce'?[20,20]:evergreen(kind)?[28,28]:[28,46]
// Height of before, which grove.js stretches to the tree's own.
const tall={broadleaf:6,birch:6,spruce:6,bush:1.6,pine:6.15,linden:6.44,maple:6.04,oak:5.73,rowan:5.61,willow:5.84}

test('B1825: every kind is in the file, near and far, in leaf and bare, within its triangles',()=>{
  assert.ok(statSync(file).size<150e3,'size '+statSync(file).size)
  for(const kind of KINDS){
    const bare=!evergreen(kind)
    for(const far of [false,true]){
      const leaf=treeParts(kind,false,far);assert.ok(leaf?.crown,kind+(far?' far':'')+' crown')
      if(bare)assert.ok(treeParts(kind,true,far)?.wood&&!treeParts(kind,true,far).crown,kind+(far?' far':'')+' bare')
      else assert.equal(treeParts(kind,true,far),null)
    }
    for(const season of ['summer','winter']){
      const a=shape(kind,season),b=shape(kind,season,true)
      assert.ok(a.tris<=near(kind),`${kind} ${season} near ${a.tris}`)
      assert.ok(b.tris<=farMost(kind)[season==='winter'?1:0],`${kind} ${season} far ${b.tris}`)
    }
  }
})

test('B1825: a kind keeps its height and stands on its foot; near and far agree in size and colour',()=>{
  for(const kind of KINDS)for(const season of ['summer','winter','autumn','spring']){
    const a=shape(kind,season),b=shape(kind,season,true),name=kind+' '+season,leafless=season==='winter'&&!evergreen(kind)
    for(const s of [a,b]){
      assert.ok(s.finite);assert.equal(new Set(s.counts).size,1,name)
      assert.ok(Math.abs(s.box.max.y-tall[kind])<(leafless?.9:.1),name+' height '+s.box.max.y)
      assert.ok(s.box.min.y>-.1&&(s.box.min.y<.05||kind==='bush'),name+' foot '+s.box.min.y)
      assert.equal(s.crown>0,!leafless,name+' crown')
      assert.ok(s.wood>0||kind==='bush',name+' wood')
    }
    assert.ok(a.foot<.6,name+' foot '+a.foot)
    for(const k of ['x','z'])for(const end of ['min','max'])assert.ok(Math.abs(a.box[end][k]-b.box[end][k])<1,`${name} far ${end} ${k} ${a.box[end][k]} ${b.box[end][k]}`)
    if(!leafless)a.mean.forEach((c,i)=>assert.ok(Math.abs(c-b.mean[i])<.16,name+' colour '+a.mean+' | '+b.mean))
  }
})

test('B1825: without the file the hand-built trees stand in',async()=>{
  const warn=console.warn;console.warn=()=>{}
  try{
    await load(new URL('../public/models/none.glb',import.meta.url))
    assert.equal(treeParts('oak'),null)
    // A look of a season not yet built, as grove.js keeps each shape it has made.
    const g=new T.Group();grove(g,[[0,0,'oak']],()=>0,()=>{},'early')
    assert.equal(g.children[0].geometry.attributes.position.count,144*3);dispose(g)
  }finally{console.warn=warn;await load()}
  assert.ok(treeParts('oak').crown)
})
