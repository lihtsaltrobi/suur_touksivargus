// B1215: cascaded shadow maps (public/shadow-rules.js, public/csm.js).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import {sunBox} from '../public/shadow-rules.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import {wide,taps,patchSoft,band,near,cheap,cheapFade,cheapLeast,tiers,cascadesFor,plan,texel,axes,snap,centre,depth,biases,due,caster,off,smooth,edge,weights,pars,patchPars,patchVertexPars,patchVertex,patchLights,nearList,moved,regather,ball,split,fullScene,cut,boxSpan,missing,nearBox,shades} from '../public/shadow-rules.js'
import {shadow} from '../public/light-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const close=(a,b,e=1e-9)=>Math.abs(a-b)<=e

test('three maps on the full tier, two on every other; the near one as sharp as before',()=>{
  assert.deepEqual([0,1,2,3,4].map(t=>cascadesFor(t).length),[3,2,2,2,2])
  for(const t of [0,1,2,4])assert.equal(cascadesFor(t)[0],near)
  assert.equal(near.size,shadow.size);assert.equal(near.reach,shadow.reach);assert.equal(near.radius,shadow.radius)
  const fog=365 // main.js scene.fog far
  for(const list of tiers){
    // Each map further out reaches further and is coarser, and the last one reaches about the fog.
    for(let i=1;i<list.length;i++){
      assert.ok(list[i].reach>list[i-1].reach&&texel(list[i])>=texel(list[i-1]),'tier map '+i)
      assert.ok(list[i].ahead-list[i].reach<=list[i-1].ahead+list[i-1].reach*.6,'overlaps the one before')
      assert.ok(list[i].least>0&&list[i].every>=2)
    }
    const last=list.at(-1)
    assert.ok(last.ahead+last.reach>=fog-20&&last.ahead+last.reach<=fog+60,'to the fog: '+(last.ahead+last.reach))
    assert.ok(texel(last)<.4,'far shadows still a house wide: '+texel(last))
  }
  // Memory: no more than two maps beyond the near one, none over 1536 px.
  for(const list of tiers)for(const c of list)assert.ok(c.size<=1536)
})

test('a later, lower tier keeps the near and the farthest maps; a higher one keeps what there is',()=>{
  const full=cascadesFor(0),[n,m,f]=full
  assert.deepEqual(plan(full,0),[n,m,f])
  assert.deepEqual(plan(full,1),[n,null,f])
  assert.deepEqual(plan(full,3),[n,null,{...f,...cheap}])
  const two=cascadesFor(1)
  assert.deepEqual(plan(two,0),two)
  assert.deepEqual(plan(two,2),[two[0],{...two[1],...cheap}])
  assert.equal(cascadesFor(4),two) // begun on a low tier the game has the maps of tier 1: a change of tier compiles nothing
  assert.deepEqual(plan([near],0),[near])
})

test('the map\'s axes are three.js\'s, and snapping moves a point across the light to whole texels only',()=>{
  const way=new T.Vector3(.4,.62,-.5).normalize(),cam=new T.OrthographicCamera()
  cam.position.copy(way).multiplyScalar(80);cam.lookAt(0,0,0);cam.updateMatrixWorld()
  const e=cam.matrixWorld.elements,a=axes(way)
  for(const [k,o] of [['x',0],['y',4],['z',8]])for(const [c,j] of [['x',0],['y',1],['z',2]])assert.ok(close(a[k][c],e[o+j],1e-9),k+c)
  const step=texel(cascadesFor(0)[2])
  for(const p of [{x:12.34,y:3.2,z:-71.9},{x:-1500.2,y:-11,z:920.77}]){
    const s=snap(p,way,step),d={x:s.x-p.x,y:s.y-p.y,z:s.z-p.z}
    const along=d.x*a.z.x+d.y*a.z.y+d.z*a.z.z,u=s.x*a.x.x+s.y*a.x.y+s.z*a.x.z,v=s.x*a.y.x+s.y*a.y.y+s.z*a.y.z
    assert.ok(close(along,0,1e-9),'not along the light')
    assert.ok(Math.hypot(d.x,d.y,d.z)<=step*Math.SQRT1_2+1e-9,'at most half a texel each way')
    assert.ok(close(u/step,Math.round(u/step),1e-6)&&close(v/step,Math.round(v/step),1e-6),'on the texel grid')
    // Moving less than a texel's worth may move the map only by whole texels: the shadows stay put on the ground.
    const q=snap({x:p.x+step*.3,y:p.y,z:p.z-step*.2},way,step),m={x:q.x-s.x,y:q.y-s.y,z:q.z-s.z}
    const mu=(m.x*a.x.x+m.y*a.x.y+m.z*a.x.z)/step,mv=(m.x*a.y.x+m.y*a.y.y+m.z*a.y.z)/step
    assert.ok(close(mu,Math.round(mu),1e-6)&&close(mv,Math.round(mv),1e-6))
  }
  // Straight above (never in Estonia) still gives axes.
  const up=axes({x:0,y:1,z:0});assert.ok(close(Math.hypot(up.x.x,up.x.y,up.x.z),1))
})

test('the square lies ahead along the view, under the camera looking down; its size never changes as it turns',()=>{
  const eye={x:100,y:40,z:-20}
  const level=centre(eye,{x:0,y:0,z:-1},170,3);assert.deepEqual(level,{x:100,y:3,z:-190})
  const down=centre(eye,{x:0,y:-1,z:0},170,3);assert.deepEqual(down,{x:100,y:3,z:-20})
  // Turning moves the middle on a circle; the reach and texel are the spec's, whatever the view.
  const far=cascadesFor(0)[2]
  for(let a=0;a<6.3;a+=.7){const c=centre(eye,{x:Math.sin(a),y:0,z:Math.cos(a)},far.ahead,0);assert.ok(close(Math.hypot(c.x-eye.x,c.z-eye.z),far.ahead,1e-9))}
})

test('the box holds the ground across the square and what stands 150 m up towards the sun, at any sun',()=>{
  for(const s of [.41,.6,.83,1]){
    const reach=200,box=depth(reach,s),cot=Math.sqrt(1-s*s)/s
    // The light's ray from a point at height h, across the square at its edge: depth = distance - (along the way).
    const deepest=box.distance-(-reach*cot-60/s),shallowest=box.distance-(reach*cot+150/s)
    assert.ok(shallowest>=box.near-1e-9,'the tallest top at the far edge is in front of the near plane '+s)
    assert.ok(deepest<=box.far+1e-9,'the lowest ground at the near edge is before the far plane '+s)
    assert.ok(box.far-box.near<1600)
  }
  // The near map keeps its biases; the far ones lift mostly towards the light, a little along the normal.
  const b=biases(near,{near:1,far:160});assert.equal(b.normalBias,.025);assert.equal(b.bias,-.00015)
  for(const f of cascadesFor(0).slice(1)){
    const box=depth(f.reach,.6),fb=biases(f,box)
    assert.ok(close(fb.normalBias,.45*texel(f),1e-4)&&fb.normalBias<.15)
    assert.ok(close(-fb.bias*(box.far-box.near),2.5*texel(f),1e-9))
  }
})

test('far maps are drawn on their turn when something changed, at once after a jump, and not all in one frame',()=>{
  const [,m,f]=cascadesFor(0),way={x:0,y:.8,z:.6},at={x:0,y:0,z:0}
  assert.ok(due(f,7,null,{at,way}),'never drawn')
  const last={at,way,frame:10}
  const turns=c=>[...Array(16).keys()].map(k=>10+k).filter(n=>due(c,n,{...last,frame:n-1},{at:{x:c===f?9:1,y:0,z:0},way}))
  assert.deepEqual(turns(m).map(n=>n%2),turns(m).map(()=>1))
  assert.deepEqual(turns(f).map(n=>n%4),turns(f).map(()=>2))
  assert.ok(turns(m).every(n=>!turns(f).includes(n)),'the middle and far maps take turns')
  // B1982: the far one waits until its middle has moved some metres, well inside what its edge fades over, or a tile has been built.
  const step=(d,n=14,mark)=>due(f,n,last,{at:{x:d,y:0,z:0},way,mark})
  assert.ok(!step(1)&&!step(f.step-.1)&&step(f.step)&&!step(f.step,15)&&step(1,14,6))
  assert.ok(f.step<=band*2*f.reach/2.9)
  // The middle one has every other turn when nothing that moves has moved in it.
  const calm=(stirred,by=1)=>[...Array(16).keys()].map(k=>10+k).filter(n=>due(m,n,{...last,frame:n-4},{at:{x:by,y:0,z:0},way,stirred}))
  assert.equal(calm(true).length,8);assert.equal(calm(undefined).length,8);assert.equal(calm(false).length,4)
  assert.equal(calm(false,20).length,16,'a jump does not wait')
  // Nothing moved: only after idle frames.
  const still=n=>due(f,n,last,{at,way})
  assert.ok(!still(14)&&!still(38)&&still(42))
  // The sun turned enough, or a jump.
  assert.ok(due(f,14,last,{at,way:{x:0,y:.8-.003,z:Math.sqrt(1-(.8-.003)**2)}}))
  assert.ok(due(f,13,last,{at:{x:f.reach*.2,y:0,z:0},way}),'a jump does not wait')
  assert.ok(!due(f,13,last,{at:{x:1,y:0,z:0},way}),'a step does')
})

// B1805: house shadows stood on the road only 33 m ahead from tier 2 down.
test('the cheap far map: drawn after a stride, a new tile or a turn of the sun, and it holds its whole fade until then',()=>{
  for(const built of [cascadesFor(0),cascadesFor(2)]){
    const c=plan(built,2).at(-1),way={x:0,y:.8,z:.6},last={at:{x:0,y:0,z:0},way,frame:10,mark:5}
    const moved=(d,n=14,mark=5,w=way)=>due(c,n,last,{at:{x:d,y:0,z:0},way:w,mark})
    assert.ok(!moved(c.stride-.1)&&moved(c.stride)&&!moved(c.stride,15),'on its turn, after a stride')
    assert.ok(moved(c.stride*2,15),'a jump does not wait')
    assert.ok(moved(0,14,6),'a tile built')
    assert.ok(!moved(0,14,5,{x:0,y:.8-.002,z:Math.sqrt(1-(.8-.002)**2)})&&moved(0,14,5,{x:0,y:.8-.005,z:Math.sqrt(1-(.8-.005)**2)}))
    assert.ok(!moved(0,606)&&moved(0,610),'and now and then')
    // At 25 m/s about once a second, under two.
    assert.ok(25/c.stride<2)
    assert.equal(c.radius,0);assert.ok(c.still);assert.equal(c.least,cheapLeast)
    // Shadows at least 150 m ahead, gone before the square ends, whichever way the square lies, a stride (and the
    // metres driven until its turn) late, over the 50 degrees either side of the view.
    assert.ok(cheapFade[0]>=150&&cheapFade[1]-cheapFade[0]>=40)
    for(let a=0;a<=50;a+=5){
      const x=Math.sin(a*Math.PI/180)*cheapFade[1],z=Math.cos(a*Math.PI/180)*cheapFade[1]-c.ahead
      for(let t=0;t<Math.PI;t+=.1)assert.ok(Math.max(Math.abs(x*Math.cos(t)+z*Math.sin(t)),Math.abs(z*Math.cos(t)-x*Math.sin(t)))<=c.reach-1,'square turned '+t)
    }
    assert.ok(cheapFade[1]+c.stride+2<=c.ahead+c.reach,'a stride late, straight ahead')
  }
  // One sample and the fade by distance, only for a map with radius 0; the near map never asks.
  assert.equal(pars.split('csmS.shadowRadius == 0.0').length,4)
  assert.ok(pars.includes(`1.0 - smoothstep( ${cheapFade.map(v=>v.toFixed(1)).join(', ')}, length( at ) )`))
})

test('far maps take houses, buses and trees, not the instanced props, facade details or people',()=>{
  const least=cascadesFor(0)[2].least
  assert.ok(caster({instanced:false,radius:60},least),'a tile\'s houses')
  assert.ok(caster({instanced:false,radius:6},least),'a bus')
  assert.ok(!caster({instanced:false,radius:.9},least),'a limb')
  assert.ok(!caster({instanced:true,radius:80},least),'a tile\'s facade kits')
  assert.ok(caster({flag:true,instanced:true,radius:0},least),'trees')
  assert.ok(!caster({flag:false,instanced:false,radius:90},least),'marked off')
  assert.ok(caster({instanced:false,radius:2.4},cascadesFor(0)[1].least),'a car in the middle map')
})

test('the maps blend over their last band and the last fades out: no step anywhere, the near map wins inside',()=>{
  assert.equal(edge({x:.5,y:.5,z:.5}),.5);assert.equal(edge({x:.5,y:.5,z:1.2}),-1);assert.ok(edge({x:-.1,y:.5,z:.5})<0)
  // A walk from the middle of the near map out through two more maps: the near map spans 68 m, the others more.
  const widths=[68,128,400],mids=[0,40,150]
  const edgesAt=x=>widths.map((w,i)=>edge({x:.5+(x-mids[i])/w,y:.5,z:.5}))
  let prev=null
  for(let x=0;x<=360;x+=.1){
    const {weights:ws,lit}=weights(edgesAt(x)),sum=ws.reduce((a,b)=>a+b,0)+lit
    assert.ok(close(sum,1,1e-9))
    if(x<34-68*band)assert.deepEqual([ws[0],lit],[1,0],'only the near map inside it at '+x)
    if(prev)for(let i=0;i<3;i++)assert.ok(Math.abs(ws[i]-prev.weights[i])<.05,'smooth at '+x)
    prev={weights:ws,lit}
  }
  assert.equal(weights(edgesAt(400)).lit,1,'lit past the last map')
  assert.ok(close(smooth(0,band,band/2),.5))
})

test('the shader: three.js\'s loop takes csmShadow for the sun and passes over the black cascades',()=>{
  const lights=W.ShaderChunk.lights_fragment_begin,patched=patchLights(lights)
  assert.equal(patchLights(patched),patched,'once')
  assert.equal(patched.split('csmShadow( geometryPosition, geometryNormal, dot( geometryNormal, directLight.direction ) )').length,2)
  assert.match(pars,/float csmShadow\([^)]*\) \{\s*#if defined\( SHADOWMAP_TYPE_PCF \)[^#]+#endif\s*if \( facing <= 0\.0 \) return 1\.0;/) // turned from the sun: no samples
  assert.ok(!patched.includes('getShadow( directionalShadowMap[ i ]'))
  // three.js unrolls the loop up to the first } followed by its end pragma: the guard stays inside it.
  const unroll=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*NUM_DIR_LIGHTS\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/
  const body=patched.match(unroll)[2]
  assert.match(body,/^\s*#if \( UNROLLED_LOOP_INDEX == 0 \) \|\| ! defined\( USE_SHADOWMAP \) \|\| \( UNROLLED_LOOP_INDEX >= NUM_DIR_LIGHT_SHADOWS \)/)
  assert.match(body,/RE_Direct\([^\n]*\n\t\t#endif\n\t$/)
  // cloudshade.js's hook still finds its place, before or after.
  assert.equal(patched.split('getDirectionalLightInfo( directionalLight, directLight );').length,2)
  assert.throws(()=>patchLights('void main(){}'))
  const p=patchPars(W.ShaderChunk.shadowmap_pars_fragment)
  assert.ok(p.endsWith(pars)&&patchPars(p)===p)
  // B1805: only the near map's place is carried from the vertices; the others' are worked out for the pixels past it.
  assert.ok(p.includes('varying vec4 vDirectionalShadowCoord[ 1 ];')&&p.split('vDirectionalShadowCoord[ 1 ]').length===2&&!p.includes('vDirectionalShadowCoord[ NUM'))
  const vp=patchVertexPars(W.ShaderChunk.shadowmap_pars_vertex),v=patchVertex(W.ShaderChunk.shadowmap_vertex)
  assert.ok(vp.includes('varying vec4 vDirectionalShadowCoord[ 1 ];')&&patchVertexPars(vp)===vp&&patchVertex(v)===v)
  assert.match(v,/#if UNROLLED_LOOP_INDEX == 0\s+shadowWorldPosition = [^\n]+\n\s+vDirectionalShadowCoord\[ i \] = [^\n]+\n\s+#endif/)
  assert.throws(()=>patchVertex('void main(){}'))
  for(const i of [1,2,3])assert.ok(pars.includes(`#if NUM_DIR_LIGHT_SHADOWS > ${i}`)&&pars.includes(`directionalShadowMatrix[ ${i} ]`)&&pars.includes(`directionalShadowMap[ ${i} ]`))
  assert.ok(pars.includes(`smoothstep( 0.0, ${band.toFixed(3)}, csmE )`))
  // Balanced preprocessor blocks.
  const ifs=s=>(s.match(/#if/g)||[]).length-(s.match(/#endif/g)||[]).length
  assert.equal(ifs(patched),ifs(lights));assert.equal(ifs(pars),0)
})

test('wired: the sun stays first and the near map, the others find it; trees and far woods cast far; a cascade off maps outside',()=>{
  const view=read('public/view.js')
  assert.ok(view.indexOf('scene.add(sky,sun,sun.target)')<view.indexOf('cascades(scene,sun,renderer)'))
  for(const f of ['public/ao.js','public/cloudshade.js','public/unseen.js'])assert.match(read(f),/children\.find\(o=>o\.isDirectionalLight&&o\.castShadow\)/,f)
  assert.match(read('dev/debug.js'),/if\(o\.isDirectionalLight&&o\.castShadow\)s\?\?=o/)
  const grove=read('public/grove.js')
  assert.ok(grove.includes('mesh.count=light?.userData.cascade?total:near')&&grove.includes('mesh.userData.farShadow=true'))
  assert.ok(read('public/tile-join.js').includes('mesh.userData.farShadow=true')) // B1708
  const m=new T.Matrix4().set(...off)
  for(const p of [new T.Vector4(0,0,0,1),new T.Vector4(1500,-20,900,1)]){const c=p.applyMatrix4(m);assert.ok(edge({x:c.x/c.w,y:c.y/c.w,z:c.z/c.w})<0)}
  assert.match(read('public/features.js')+read('public/main.js')+view,/csm\.js/)
})

// B1705: the near map drawn from a list of its casters (public/nearcast.js).
const box=(o={})=>({at:{x:100,y:0,z:50},way:{x:0,y:1,z:0},distance:83,reach:near.reach,near:1,far:160,...o})
test('the near list: its margin outlasts a car between gatherings, and a few frames of the fastest drive',()=>{
  const r=nearList
  assert.ok(r.every>=10&&r.every<=60,'every '+r.every)
  // 30 m/s (108 km/h) for a whole turn of `every` frames at 60 fps stays inside the margin: no gathering on the way.
  assert.ok(30*r.every/60<=r.margin+1e-9,'margin '+r.margin)
  // A margin far smaller than the map: the larger box holds little more than the map does.
  assert.ok(r.margin>0&&r.margin<=near.reach*.5)
  assert.ok(r.least>0&&r.slack>=1&&r.big>2*r.least&&r.again>=2)
})
test('moved: the middle and the depth shift the box, a turn swings its farthest corner',()=>{
  assert.equal(moved(box(),box()),0)
  assert.ok(close(moved(box(),box({at:{x:103,y:0,z:54}})),5))
  assert.ok(close(moved(box(),box({distance:86})),3))
  // The light turned by a small angle: the corner furthest from the middle moves angle × its distance.
  const a=.01,way={x:Math.sin(a),y:Math.cos(a),z:0},corner=Math.hypot(near.reach,near.reach,Math.max(83-1,160-83))
  assert.ok(close(moved(box(),box({way})),a*corner,1e-6))
  // Facing the other way (a teleport of the light): the most it can be.
  assert.ok(moved(box(),box({way:{x:0,y:-1,z:0}}))>100)
})
test('regather: at first, on its turn, on a new box, or once the box may have left the larger one',()=>{
  const r=nearList,last={...box(),frame:100}
  assert.equal(regather(r,0,null,box()),true)
  assert.equal(regather(r,101,last,box()),false)
  assert.equal(regather(r,100+r.every-1,last,box()),false)
  assert.equal(regather(r,100+r.every,last,box()),true)
  assert.equal(regather(r,99,last,box()),true) // a counter that went back
  assert.equal(regather(r,101,last,box({reach:near.reach*2})),true)
  assert.equal(regather(r,101,last,box({far:200})),true)
  assert.equal(regather(r,101,last,box({at:{x:100+r.margin*.5,y:0,z:50}})),false)
  assert.equal(regather(r,101,last,box({at:{x:100+r.margin,y:0,z:50}})),true)
  // A still thing that reaches into the box now lay within the margin of the box as gathered, as long as no rule fired.
  for(const d of [1,5,r.margin-.01])assert.equal(regather(r,101,last,box({at:{x:100,y:0,z:50+d}})),d>=r.margin)
})
test('ball and split: what moves is looked at as large as it was seen, at the least; unknown or empty goes to three.js',()=>{
  const r=nearList
  assert.equal(ball(r,0),r.least+r.slack)
  assert.equal(ball(r,10),10+r.slack)
  assert.equal(ball(r,Infinity),Infinity)
  assert.equal(ball(r,-1),Infinity)
  assert.equal(ball(r,NaN),Infinity)
  assert.equal(split(r,r.big+1,false),true)
  assert.equal(split(r,r.big+1,true),false) // a thing that draws itself is never split: three.js would draw it with its parts
  assert.equal(split(r,r.big,false),false)
  assert.equal(split(r,Infinity,false),true)
  assert.equal(split(r,-1,false),false)
})
test('fallback: the whole scene with localStorage nearShadow=scene or ?nearshadow=scene',()=>{
  assert.equal(fullScene(null,''),false)
  assert.equal(fullScene('scene',''),true)
  assert.equal(fullScene('list','?test'),false)
  assert.equal(fullScene(null,'?nearshadow=scene'),true)
  assert.equal(fullScene(null,'?test&nearshadow=scene'),true)
  assert.equal(fullScene(null,'?nearshadow=scenes'),false)
})
test('wired: csm.js draws the sun from the list unless the fallback is on, other lights by the whole scene',()=>{
  const csm=read('public/csm.js'),cast=read('public/nearcast.js')
  // B1805: the cheap map's casters come with the near map's walk; a tile built has both gathered anew.
  assert.match(csm,/part\.spec\.still&&!whole\?casters\.far:found/)
  assert.match(csm,/if\(mark!==marked\)\{marked=mark;nearOf\?\.want\(mark\)\}/)
  assert.match(csm,/draw\(\[sun\],casters\.list\(sun,frame\),camera\)/)
  assert.match(csm,/if\(whole\|\|idle\|\|!nearList\.includes\(sun\)\)draw\(nearList,root,camera\)/)
  assert.match(csm,/if\(others\.length\)draw\(others,root,camera\)/)
  // The stand-in walks like the scene for three.js: shown, its own layers, the scene's traverse for material updates.
  assert.match(cast,/stand=\{visible:true,layers:new T\.Layers\(\),children:\[\],traverse:f=>scene\.traverse\(f\)\}/)
})
test('B1206: the near map reaches further towards a low sun, in few steps, with the same depth bias in metres',()=>{
  assert.deepEqual(sunBox(.8),{distance:83,far:160,bias:-.02385/159});assert.ok(Math.abs(sunBox(.8).bias+.00015)<1e-9)
  // A house 27 m high still casts from as far as the lowest light lets it.
  const low=sunBox(.2);assert.ok(low.distance>=135&&low.far-low.distance===77)
  const steps=new Set();for(let y=.19;y<1;y+=.001){const b=sunBox(y);steps.add(b.far);assert.ok(Math.abs(b.bias*(b.far-1)+.02385)<1e-9)}
  assert.ok(steps.size<=8)
})

test('B1318: the soft edge is an even ramp: no noise, no steps, the same shares wherever the pixel lies',()=>{
  // The light at u (texels) beside a shadow that covers every texel up to 0, as the card blends each sample from two.
  const at=(radius,u)=>{
    const base=Math.floor(u+.5),f=u+.5-base
    return taps(radius,f).reduce((s,[o,share])=>{const x=base-.5+o-.5,i=Math.floor(x),k=x-i;return s+share*((i>=0?1-k:0)+(i+1>=0?k:0))},0)
  }
  for(const [radius,half] of [[near.radius,2.6],[1.5,1.6]]){
    for(const f of [0,.3,.7,.999])assert.ok(close(taps(radius,f).reduce((s,[,share])=>s+share,0),1))
    assert.ok(close(at(radius,-half-.5),0));assert.ok(close(at(radius,half+.5),1))
    let was=0
    for(let u=-half-.5;u<=half+.5;u+=.05){const v=at(radius,u);assert.ok(v>=was-1e-9&&v-was<.03,u+': '+v);was=v}
  }
  assert.ok(near.radius>=wide&&tiers.flat().every(c=>c===near||c.radius<wide))
  const chunk=W.ShaderChunk.shadowmap_pars_fragment,p=patchSoft(chunk)
  assert.equal(patchSoft(p),p,'once');assert.throws(()=>patchSoft('void main(){}'))
  const sun=p.slice(p.indexOf('float getShadow( sampler2DShadow'),p.indexOf('SHADOWMAP_TYPE_VSM'))
  assert.ok(!sun.includes('interleavedGradientNoise')&&!sun.includes('vogelDiskSample'))
  assert.equal(sun.split('csmTap(').length-1,13);assert.ok(sun.includes('return mix( 1.0, shadow, shadowIntensity );'))
  // The slope of the surface is taken before the first branch.
  assert.ok(pars.indexOf('dFdx')<pars.indexOf('if ( facing <= 0.0 )'))
})

// B1986: trees past 48 m were left out of the near map, which with a low sun holds ground 140 m off: their shadows jumped in.
test('every tree that shades ground the near map answers for is drawn into it, at any sun',()=>{
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(const up of [.2,.28,.4,.6,.83]){
    const turn=rnd()*6.28,c=Math.sqrt(1-up*up),way={x:Math.cos(turn)*c,y:up,z:Math.sin(turn)*c},{distance,far}=sunBox(up)
    const b=nearBox({x:0,y:0,z:0},way,distance,far),{x:ax,y:ay,z:az}=axes(way)
    let hit=0,past=0,out=0
    for(let i=0;i<40000;i++){
      const x=(rnd()-.5)*400,z=(rnd()-.5)*400,h=2+rnd()*12,r=1+rnd()*2
      // A point of the tree, and where on the ground its shadow falls.
      const py=rnd()*h,a=rnd()*6.28,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,gx=px-way.x*py/up,gz=pz-way.z*py/up
      const u=gx*ax.x+gz*ax.z,v=gx*ay.x+gz*ay.z,deep=distance-(gx*az.x+gz*az.z),caster=deep-py/up
      if(!shades(b,x,0,z,h,r))out++
      // Off the map's square, sideways or up it, none is drawn for nothing.
      else assert.ok(Math.abs(x*ax.x+z*ax.z)<=near.reach+r+4&&Math.abs(x*ay.x+z*ay.z+h*ay.y/2)<=near.reach+r+4+h*ay.y/2)
      if(Math.abs(u)>near.reach||Math.abs(v)>near.reach||deep<0||deep>far)continue
      hit++;if(Math.hypot(x,z)>48)past++
      if(missing(deep,up)<1)assert.ok(caster>-h/up&&shades(b,x,0,z,h,r),`sun ${up}: a tree at ${x|0},${z|0}`)
    }
    assert.ok(hit>200&&out>20000,'and most trees around are not')
    if(up<.3)assert.ok(past>hit*.4,'much of it from past 48 m: '+past+' of '+hit)
  }
})

test('the further maps help out only where what casts may stand beyond the near map\'s box',()=>{
  for(let up=.2;up<=.83;up+=.01){
    const {distance,far}=sunBox(up)
    assert.ok(Math.abs(boxSpan(up)-(far-1))<=4.01,'the box as deep as the shader takes it')
    // Up to cut[0] metres high nothing that stands beyond the light is missed: its top is as deep as the light's plane.
    assert.equal(missing(cut[1]/up,up),0);assert.equal(missing(cut[0]/up,up),1)
    // At the player's feet the near map stays alone, as sharp as it was.
    assert.equal(missing(distance,up),0,'at the player, sun '+up.toFixed(2))
  }
})

test('the box keeps its number until the sun has turned, the ground risen or the light\'s box grown',()=>{
  const at={x:0,y:2,z:0},way={x:0,y:.6,z:.8},a=nearBox(at,way,83,160)
  assert.equal(nearBox({x:9,y:3,z:4},way,83,160,false,a),a)
  const t=(d,y=2,far=160,whole=false)=>nearBox({x:0,y,z:0},{x:0,y:Math.sin(Math.asin(.6)+d),z:Math.cos(Math.asin(.6)+d)},83,far,whole,a).mark
  assert.equal(t(.005),a.mark);assert.equal(t(.02),a.mark+1);assert.equal(t(0,5),a.mark+1);assert.equal(t(0,2,168),a.mark+1);assert.equal(t(0,2,160,true),a.mark+1)
})

test('the shader mixes the two as the rules say',()=>{
  assert.match(pars,/csmMiss = 1\.0 - smoothstep\( 18\.0, 26\.0, csmC\.z \/ csmC\.w \* csmUp \* \( 159\.0 \+ 56\.0 \* clamp\( \( 0\.5 - csmUp \) \/ 0\.3, 0\.0, 1\.0 \) \) \)/)
  assert.match(pars,/return mix\( lit, min\( csmNear, mix\( 1\.0, lit, csmMiss \) \), csmHold \);/)
})

test('B1982: one shadow map a picture: another one waits two pictures at the most, and one never drawn does not wait',async()=>{
  const {waitsTurn,WAITS}=await import('../public/shadow-rules.js')
  const part={on:true,last:{}}
  assert.equal(waitsTurn(part,false),false);assert.equal(part.owed,undefined)
  for(let i=0;i<WAITS;i++)assert.equal(waitsTurn(part,true),true)
  assert.equal(waitsTurn(part,true),false,'its turn comes whatever else is drawn')
  assert.equal(waitsTurn({on:false,last:null},true),false);assert.equal(waitsTurn({on:true,last:null},true),false)
})
