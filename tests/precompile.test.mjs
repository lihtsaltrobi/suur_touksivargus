// B1686: the shader programs made ahead (precompile-rules.js), three.js's shader checks only in tests and on a DEBUG
// server (renderer-rules.js shaderChecks), and the hot geometry that no longer makes garbage gives the same answers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {built,settled,pending,tiers,others,combos,kindOf,madeAs,relit,castSide,meet,standsIn} from '../public/precompile-rules.js'
import {shaderChecks} from '../public/renderer-rules.js'
import {pictureWait,soft,limit} from '../public/loading-rules.js'
import {tierOf} from '../public/skylight-rules.js'
import {inside,solid} from '../public/shapes.js'
import {within} from '../public/roadway.js'
import {nearest} from '../public/grades.js'

const program=ready=>({program:{},isReady:()=>ready})

test('a program is built when the driver says so, or once it was released', ()=>{
  assert.equal(built(program(true)),true)
  assert.equal(built(program(false)),false)
  assert.equal(built({program:null,isReady:()=>false}),true,'released: nothing to wait for')
  assert.equal(built(undefined),true)
})

test('a see-through copy is not taken for its original, whose own program was made first',()=>{
  const bush={isInstancedMesh:true,receiveShadow:true},leaf={userData:{}},copy={userData:{seeThrough:leaf}}
  assert.notEqual(madeAs(bush,copy),madeAs(bush,leaf));assert.equal(madeAs(bush,copy),madeAs({...bush},{userData:{seeThrough:leaf}}),'its other copies share')
})

test('the wait ends when all are built or at its time limit', ()=>{
  assert.equal(settled([program(true),program(true)],0,100),true)
  assert.equal(settled([program(true),program(false)],50,100),false)
  assert.equal(settled([program(false)],100,100),true,'past the limit it waits no more')
  assert.equal(settled([],0,100),true)
  assert.equal(pending([()=>true,()=>false]),true)
  assert.equal(pending([()=>true,()=>true]),false)
  assert.equal(pending([]),false)
})

test('the other skylight tier is made ahead, whichever the game starts on', ()=>{
  for(const q of [0,1,2,3,4])assert.ok(tiers.includes(tierOf(q)),'every graphics tier lights by a known skylight tier')
  assert.deepEqual(others('ibl'),['hemi'])
  assert.deepEqual(others('hemi'),['ibl'])
})

test('every combination of the variants, single ones first, the state in use left out', ()=>{
  assert.deepEqual(combos(0),[])
  assert.deepEqual(combos(1),[[0]])
  assert.deepEqual(combos(2),[[0],[1],[0,1]])
  const three=combos(3)
  assert.equal(three.length,7)
  assert.deepEqual(three.slice(0,3),[[0],[1],[2]])
  assert.deepEqual(three.at(-1),[0,1,2])
  for(let i=1;i<three.length;i++)assert.ok(three[i].length>=three[i-1].length)
})

test('B1837 the first picture waits for its own programs, but never for ever', ()=>{
  assert.ok(pictureWait>soft&&pictureWait<=limit)
})

test('B1837 only what the lights shine on gets another program with them', ()=>{
  assert.equal(relit({isMeshStandardMaterial:true}),true)
  assert.equal(relit({isMeshLambertMaterial:true}),true)
  assert.equal(relit({isMeshBasicMaterial:true}),false)
  assert.equal(relit({isShaderMaterial:true,lights:false}),false)
  assert.equal(relit({isShaderMaterial:true,lights:true}),true)
  assert.equal(relit([{isMeshBasicMaterial:true},{isMeshPhongMaterial:true}]),true)
  assert.equal(relit(undefined),false)
})

test("three.js's shader checks: off for players, on in tests and on a DEBUG server, the stored choice wins", ()=>{
  assert.equal(shaderChecks('',null),false)
  assert.equal(shaderChecks('?x=1',null),false)
  assert.equal(shaderChecks('?test',null),true)
  assert.equal(shaderChecks('',null,true),true,'a DEBUG server')
  assert.equal(shaderChecks('?test','off'),false)
  assert.equal(shaderChecks('?test','off',true),false)
  assert.equal(shaderChecks('','on'),true)
})

test('main.js sets the checks on the renderer it made, debug-gate.js on a DEBUG server', ()=>{
  const main=readFileSync(new URL('../public/main.js',import.meta.url),'utf8'),gate=readFileSync(new URL('../public/debug-gate.js',import.meta.url),'utf8')
  assert.match(main,/renderer\.debug\.checkShaderErrors=shaderChecks\(location\.search/)
  assert.match(gate,/checkShaderErrors=shaderChecks\(location\.search,.*,true\)/)
  const loading=readFileSync(new URL('../public/loading.js',import.meta.url),'utf8'),sky=readFileSync(new URL('../public/skylight.js',import.meta.url),'utf8')
  assert.match(loading,/if\(state\.reason==='join'\)made\?\?=ahead\(\)\n?\r?\n?\s*state=null/,'made from when the loading screen lifts')
  assert.match(loading,/pictured\.add\(\)/,'the first picture\'s own are made while the tiles come in')
  assert.match(sky,/variant\('skylight'/)
  assert.match(sky,/prepare\('skylight'\)/,'a switch in play waits for its programs')
})

// The answers of the rewritten loops, against the plain forms they replaced.
const oldWithin=(line,x,z)=>{let hit=false;for(let i=1;i<line.length;i++){const [u,v]=line[i-1],[a,c]=line[i];if((v>z)!==(c>z)&&x<(a-u)*(z-v)/(c-v)+u)hit=!hit}return hit}
function oldNearest(line,x,z){
  let best=null
  for(let i=1;i<line.length;i++){
    const [ax,az,ah,as]=line[i-1],[bx,bz,bh,bs]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
    if(len2<1e-4)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    if(!best||d<best.d)best={d,h:ah+(bh-ah)*f,s:as+(bs-as)*f}
  }
  return best
}
const ring=[[0,0],[10,0],[10,8],[0,8],[0,0]],hole=[[3,3],[6,3],[6,5],[3,5],[3,3]]
const house={line:ring,holes:[hole],gaps:[{line:[[10,4],[7,4]],half:1}],minX:0,maxX:10,minZ:0,maxZ:8}
const oldInside=(b,x,z,r=.32)=>{
  const dist=(line,x,z)=>{let best=Infinity;for(let i=1;i<line.length;i++){const [a,c]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-c,f=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,(x-a-dx*f)**2+(z-c-dz*f)**2)}return Math.sqrt(best)}
  if(b.line){
    if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)return false
    if(b.gaps?.some(g=>dist(g.line,x,z)<g.half))return false
    return oldWithin(b.line,x,z)&&!b.holes?.some(h=>oldWithin(h,x,z))||dist(b.line,x,z)<r||!!b.holes?.some(h=>dist(h,x,z)<r)
  }
  x-=b.x;z-=b.z
  return Math.abs(x*b.c-z*b.s)<b.w/2+r&&Math.abs(z*b.c+x*b.s)<b.d/2+r
}

test('inside(), within() and nearest() give the same answers as before', ()=>{
  const box=solid(4,5,3,2,6,.4),plain={...house,holes:undefined,gaps:undefined}
  const line=[[0,0,1,0],[5,0,2,5],[5,0,2,5],[9,4,4,10.66],[9,12,0,18.66]]
  for(let x=-2;x<=12;x+=.37)for(let z=-2;z<=14;z+=.41){
    assert.equal(within(ring,x,z),oldWithin(ring,x,z))
    for(const b of [house,plain,box])assert.equal(inside(b,x,z),oldInside(b,x,z),`${x},${z}`)
    assert.equal(inside(house,x,z,1),oldInside(house,x,z,1))
    assert.deepEqual(nearest(line,x,z),oldNearest(line,x,z))
  }
  assert.equal(nearest([[1,1,0,0]],0,0),null)
  assert.equal(nearest([[1,1,0,0],[1,1,0,0]],0,0),null,'only segments too short')
})

test('B1837 meshes drawn with the same program are of one kind, and what changes the program makes another', ()=>{
  const plain={receiveShadow:true,geometry:{morphAttributes:{}}}
  assert.equal(kindOf(plain),kindOf({...plain,name:'another'}))
  const kinds=[plain,{...plain,receiveShadow:false},{...plain,isInstancedMesh:true},{...plain,isInstancedMesh:true,instanceColor:{}},{...plain,isSkinnedMesh:true}].map(kindOf)
  assert.equal(new Set(kinds).size,kinds.length)
})

test('B1837 behind the loading screen every program gets its first questions, a share at a time and once each', ()=>{
  let time=0
  const asked=[],known=new WeakSet(),list=['a','b','c','d'].map(name=>({name,program:{}})),ask=q=>{asked.push(q.name);time+=10}
  list[1].program=null
  const go=()=>meet(list,known,ask,15,()=>time)
  assert.equal(go(),false);assert.deepEqual(asked,['a','c'],'the released one is left out')
  assert.equal(go(),true);assert.deepEqual(asked,['a','c','d'])
  assert.equal(go(),true);assert.equal(asked.length,3)
})

test('B1837 a shadow is made ahead with the side the shadow pass draws', ()=>{
  assert.equal(castSide({side:0}),1);assert.equal(castSide({side:1}),0);assert.equal(castSide({side:2}),2)
  assert.equal(castSide({side:0,shadowSide:null}),1);assert.equal(castSide({side:0,shadowSide:2}),2);assert.equal(castSide({side:2,shadowSide:0}),0)
})

test('B1982 the lights of what stands in the scene are not given a second time', ()=>{
  const scene={parent:null},tile={parent:scene},lamp={parent:tile},loose={parent:{parent:null}}
  assert.equal(standsIn(scene,scene),true);assert.equal(standsIn(lamp,scene),true);assert.equal(standsIn(loose,scene),false)
  const from=name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8')
  assert.match(from('unseen'),/standsIn\(g,scene\)\?\(\)=>\{\}/)
  assert.match(from('loading'),/if\(!pictured\)\{pictured=current\(\);[^\n]*return\}/,'not before the sky\'s light is in the scene')
  assert.match(from('skylight'),/variant\('skylight'.*asked:true/,'the other tier\'s only when a switch is due')
})
