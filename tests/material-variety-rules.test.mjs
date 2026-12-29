// B1236, B1237, B1238: colour patches, no visible repeat, no two neighbours alike (material-variety-rules.js,
// material-variety.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {KINDS,ROAD,features,seedOf,parts,own,snap,vertex,fragment,fragmentHead,mapFragment} from '../public/material-variety-rules.js'
import {varied} from '../public/material-variety.js'

test('B1238 a seed is in (0, 1], the same for everybody, and neighbours a few metres apart differ',()=>{
  for(let i=0;i<500;i++){
    const x=(i*37.3)%900-450,z=(i*91.7)%900-450,s=seedOf(x,z)
    assert.ok(s>0&&s<=1,String(s))
    assert.equal(s,seedOf(x,z))
  }
  // A row of benches or houses 8 m apart: no two next to each other get nearly the same tone.
  let close=0
  for(let i=0;i<200;i++){
    const a=own('building',seedOf(100+i*8,40)).rgb[1],b=own('building',seedOf(100+(i+1)*8,40)).rgb[1]
    if(Math.abs(a-b)<.005)close++
  }
  assert.ok(close<20,'neighbours alike: '+close)
})

test('B1238 own tone, hue, wear and gloss spread over their whole range and stay subtle',()=>{
  for(const kind of ['building','thing']){
    const o=KINDS[kind].own,seen=[[],[],[],[]]
    for(let i=0;i<2000;i++){
      const s=seedOf(i*3.1,-i*7.7),p=parts(s)
      p.forEach((v,k)=>{assert.ok(v>=0&&v<1);seen[k].push(v)})
      const {rgb,rough}=own(kind,s)
      for(const c of rgb)assert.ok(Math.abs(c-1)<=o.tone+o.hue+o.tone*o.hue+1e-9,kind+' '+c)
      assert.ok(Math.abs(rough)<=o.gloss+1e-9)
    }
    // Each of the four values fills its range (no clumping at one end) and they are not the same value.
    for(const list of seen){
      const mean=list.reduce((a,b)=>a+b,0)/list.length,low=list.filter(v=>v<.25).length,high=list.filter(v=>v>.75).length
      assert.ok(Math.abs(mean-.5)<.04,kind+' mean '+mean)
      assert.ok(low>350&&high>350,kind+' spread '+low+' '+high)
    }
    let same=0
    for(let i=0;i<seen[0].length;i++)if(Math.abs(seen[0][i]-seen[3][i])<.02)same++
    assert.ok(same<120,'tone and gloss move together: '+same)
    // Subtle: a toy-like city, natural not dirty.
    assert.ok(o.tone<=.1&&o.hue<=.05&&o.wear<=.12&&o.gloss<=.15)
  }
})

test('B1236 macro patches are soft and subtle; the ground and streets have no own (no seams between tiles)',()=>{
  for(const [kind,k] of Object.entries(KINDS)){
    assert.ok(k.macro.tone>0&&k.macro.tone<=.08,kind)
    assert.ok(k.macro.scale[0]>k.macro.scale[1]&&k.macro.scale[1]>=4,kind+' patches some metres across at least')
    if(k.macro.hue)for(const end of [k.macro.dry,k.macro.lush])for(const c of end)assert.ok(Math.abs(c-1)<=.2,kind)
  }
  // Every tile's ground and street is a mesh of its own: a seed per mesh would show the tile edges.
  for(const kind of ['ground','road','gravel','stone','paving'])assert.equal(features(kind).own,false,kind)
  // Dry grass is warmer (more red than green) and paler, lush grass darker and greener; B1712: towards the palette's
  // dry grass and woodland floor (docs/art-direction.md), neither more saturated than the lawn.
  const {dry,lush}=KINDS.ground.macro
  assert.ok(dry[0]>dry[1]&&dry[2]>dry[1]&&dry[0]>1&&lush[0]<lush[1]&&lush[2]>lush[1]&&lush[1]<1)
  // Markings stay crisp, pavements show their relaid patches most.
  assert.ok(ROAD.marking<ROAD.asphalt&&ROAD.pavement>ROAD.asphalt)
})

test('B1237 only the repeating maps get the two-sample lookup; joints stay on their lattice',()=>{
  assert.deepEqual(Object.keys(KINDS).filter(k=>features(k).tiling),['gravel','stone','paving'])
  // The limestone courses run on: no move up or down. The pavers move by whole bricks and pairs of rows.
  for(let i=0;i<50;i++){
    const o=[Math.sin(3*i)*.5+.5,Math.sin(7*i)*.5+.5]
    const s=snap(o,KINDS.stone.tiling.lattice)
    assert.equal(s[0],o[0]);assert.ok(s[1]===0||s[1]===1)
    const p=snap(o,KINDS.paving.tiling.lattice)
    for(const v of p)assert.ok(Math.abs(v*4-Math.round(v*4))<1e-9)
    assert.deepEqual(snap(o,KINDS.gravel.tiling.lattice),o)
  }
  assert.match(fragmentHead('stone'),/vec2 varSnap\(vec2 o\)\{return vec2\(o\.x,floor\(o\.y\/1\.0000\+\.5\)\*1\.0000\);\}/)
  assert.match(fragmentHead('gravel'),/textureGrad\(t,uv\+oa,dx,dy\)/)
  assert.doesNotMatch(fragmentHead('building'),/varTexture/)
  assert.match(mapFragment,/varTexture\(map,vMapUv,vVarAt\.xz\)/)
})

test('B1238 the seed comes from the attribute, else from the instance or the mesh',()=>{
  const b=vertex('building')
  assert.match(b.head,/attribute float variety;/)
  assert.match(b.body,/vVarSeed=variety>0\.\?variety:/)
  assert.match(b.body,/instanceMatrix\[3\]/)
  assert.match(b.body,/modelMatrix\[3\]/)
  assert.doesNotMatch(vertex('ground').head,/variety/)
  assert.match(fragment('road'),/vSlush/)
  assert.match(fragment('ground'),/varVeg/)
  assert.doesNotMatch(fragment('ground'),/vVarSeed/)
  assert.throws(()=>features('nope'))
})

test('B1237 varied() goes on top of the material\'s own patches, before the wet, with its own program key',()=>{
  let ran=0
  const m={onBeforeCompile(s){ran++;s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nWET();').replace('#include <map_fragment>','#include <map_fragment>\nSNOW();')},customProgramCacheKey:()=>'own'}
  varied(m,'stone')
  const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'}
  m.onBeforeCompile(s)
  assert.equal(ran,1)
  assert.equal(m.customProgramCacheKey(),'b1237stoneown')
  assert.match(s.vertexShader,/#include <project_vertex>\n#ifdef USE_INSTANCING/)
  // The map's own lookup instead of three.js's, the snow still after it; the variety before the wet.
  assert.ok(s.fragmentShader.indexOf('varTexture(map')<s.fragmentShader.indexOf('SNOW();'))
  assert.doesNotMatch(s.fragmentShader,/#include <map_fragment>/)
  assert.ok(s.fragmentShader.indexOf('varMacro(vVarAt.xz')<s.fragmentShader.indexOf('WET();'))
  const b={onBeforeCompile(){},customProgramCacheKey:()=>'w'}
  varied(b,'building')
  const t={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'}
  b.onBeforeCompile(t)
  assert.match(t.fragmentShader,/#include <map_fragment>/)
  assert.match(t.fragmentShader,/roughnessFactor=clamp/)
  assert.equal(b.customProgramCacheKey(),'b1237buildingw')
})

test('B1236, B1237, B1238 the shared ground, street, house and street-thing materials are varied, no new ones',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('city.js'),/varied\(wetted\(snowy\(new T\.MeshStandardMaterial\(\{color:0x94bb66\}\),'ground'\),'ground'\),'ground'\)/)
  assert.match(src('road-mesh.js'),/varied\(roadPaint,'road'\)/)
  assert.match(src('facades.js'),/varied\(wetted\(grimy\(streetAtlas\(painted\)\),'building'\),'building'\)/)
  assert.match(src('facade-walls.js'),/\['variety',1,/)
  assert.match(src('facade-kits.js'),/varied\(wetted\(grimy\(m\),'building'\),'building'\)/)
  assert.match(src('facade-kits.js'),/setAttribute\('variety'/)
  assert.equal((src('oldtown.js').match(/varied\(/g)||[]).length,3)
  assert.match(src('oldtown.js'),/setAttribute\('variety'/)
  assert.equal((src('townhouse.js').match(/varied\(/g)||[]).length,2)
  assert.match(src('prims-art.js'),/grimed=varied\(grimy\(/)
  assert.match(src('prims-art.js'),/setAttribute\('variety'/)
  assert.match(src('toompark.js'),/'stone'\)/)
  assert.match(src('toompark.js'),/'gravel'\)/)
  assert.match(src('busstation.js'),/varied\(mat\(paving,\{side:T\.FrontSide\}\),'paving'\)/)
})
