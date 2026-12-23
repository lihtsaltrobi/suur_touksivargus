// B1256: volumetric fog (volfog-rules.js, volfog.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {CLEAR,clearAt,TIERS,MAX_LIGHTS,planFor,hazeAt,amountsAt,active,MEDIUM,RAYS,LAMP,BEAM,PHASE,CORE,MOST,phase,soft,pick,scatterFrom,cone,PATCH,patchFactor,drift,ease,patchChunks,patchMist,passGlsl,joinGlsl} from '../public/volfog-rules.js'
import {strength} from '../public/mist-rules.js'
import {daylightAt} from '../public/clock.js'
import {patchFog} from '../public/aerial-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// The amounts at a clock time in a season, with the mist mist.js would have then.
const at=(minutes,{season='autumn',cloud=0,rain=0,snow=false,...o}={})=>
  amountsAt({mist:strength({minutes,season,cloud,rain,snow}),day:daylightAt(minutes),cloud,rain,snow,...o})

test('nothing on a clear or a merely cloudy day, indoors, in a minigame or from tier 2 on',()=>{
  for(const season of ['spring','summer','autumn','winter'])for(const m of [660,780,900])for(const cloud of [0,.5,1]){
    const a=at(m,{season,cloud})
    assert.ok(!active(a)&&a.patches===0&&a.density===0,`${season} ${m} ${cloud}`)
  }
  for(const o of [{indoors:true},{tier:2},{tier:3}])for(const m of [330,780,1380]){
    const a=at(m,{rain:1,...o});assert.ok(!active(a)&&a.halos===0&&a.rays===0&&a.patches===0)
  }
  assert.equal(planFor(2),null);assert.equal(planFor(0),TIERS[0]);assert.equal(planFor(undefined),TIERS[0])
})

test('the lamps glow in mist, rain and snow at night and on an overcast evening, not by day',()=>{
  const mist=at(1380),rain=at(1380,{rain:.8,cloud:.9}),snow=at(1380,{season:'winter',rain:.8,cloud:.9,snow:true})
  for(const a of [mist,rain,snow])assert.ok(active(a)&&a.halos>.9&&a.rays===0)
  assert.ok(snow.density>rain.density&&rain.density>mist.density)
  assert.ok(at(780,{rain:1,cloud:1}).halos===0,'not in the rain by day')
  const evening=o=>amountsAt({day:.2,...o})
  assert.ok(evening({cloud:.9}).halos>evening({cloud:.6}).halos);assert.equal(evening({cloud:.3}).halos,0)
  assert.equal(hazeAt({}),0);assert.ok(hazeAt({mist:1,rain:1,cloud:1,day:0})<=1);assert.equal(hazeAt({mist:NaN,day:NaN}),0)
})

test('the sun shines through the dawn mist on tier 0 only, and not from behind a rain cloud',()=>{
  assert.ok(at(345).rays>.9);assert.equal(at(345,{tier:1}).rays,0);assert.ok(at(345,{tier:1}).patches>0)
  assert.equal(at(1380).rays,0);assert.equal(at(780).rays,0)
  assert.equal(amountsAt({mist:0,rain:.8,cloud:.3,day:1}).rays,0);assert.ok(amountsAt({mist:.6,cloud:1,day:1}).rays<.15)
  assert.ok(TIERS[0].steps>=8&&TIERS[0].steps<=16&&TIERS[1].steps===0)
  assert.ok(MAX_LIGHTS<=12&&TIERS[1].lamps+TIERS[1].cars<TIERS[0].lamps+TIERS[0].cars)
  assert.ok(RAYS.sky<1&&RAYS.height<30)
})

test('the light comes and goes smoothly with the weather and the hour',()=>{
  // From minute to minute (two real seconds, and volfog.js eases over it).
  let was=at(0)
  for(let m=0;m<=1440;m++){
    const a=at(m%1440);for(const k of ['halos','rays','patches'])assert.ok(Math.abs(a[k]-was[k])<.15,k+' '+m);was=a
  }
  // An hour of the clear day (two real minutes) after a misty dawn: the eased rest is no longer drawn.
  const rest=at(345);for(let i=0;i<120*60;i++)for(const k of ['halos','rays','density'])rest[k]=ease(rest[k],at(700)[k],1/60,1.5)
  assert.ok(rest.rays>0&&!active(rest))
  assert.ok(Math.abs(ease(0,1,.1,1.5)-.0645)<.001);assert.equal(ease(.4,.4,9,1.5),.4);assert.equal(ease(.4,1,0,1.5),.4)
})

test('driving along a street no lamp pops in or out of the nearest ones',()=>{
  const street=Array.from({length:80},(_,i)=>({x:i*17,z:i%2?7:-7,y:6}))
  let was=new Map(),most=0
  for(let x=100;x<900;x+=.25){ // 15 m/s at 60 pictures a second
    const now=new Map(pick(street.map((l,i)=>({...l,i,d:Math.hypot(l.x-x,l.z,l.y)})),TIERS[0].lamps,LAMP.reach).map(l=>[l.i,l.w]))
    assert.ok(now.size<=TIERS[0].lamps&&Math.max(...now.values())>.6)
    for(const i of new Set([...now.keys(),...was.keys()]))if(was.size)most=Math.max(most,Math.abs((now.get(i)||0)-(was.get(i)||0)))
    was=now
  }
  assert.ok(most<.03,'the largest step of a weight between two pictures: '+most)
  assert.deepEqual(pick([],8,90),[]);assert.deepEqual(pick([{d:95}],8,90),[])
  assert.equal(pick([{d:0}],8,90)[0].w,1)
})

// ∫ lobe·phase·e^(...) / (r²+core²) dt in small steps.
function sum(L,dir,length,{sigma=0,range=Infinity,g=PHASE.lamp,lobe=()=>1}={}){
  let s=0;const n=40000,dt=length/n
  for(let k=0;k<n;k++){
    const t=(k+.5)*dt,p=dir.map((v,i)=>v*t-L[i]),r=Math.hypot(...p)||1e-6,u=p.map(v=>v/r)
    s+=lobe(u)*phase(-(u[0]*dir[0]+u[1]*dir[1]+u[2]*dir[2]),g)*Math.exp(-sigma*(t+r)-r/range)/(r*r+CORE*CORE)*dt
  }
  return s
}
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)}

test('the closed form is the light along the ray: exact when even, close with the cone from three samples',()=>{
  for(const [L,dir,len] of [[[0,3,-20],[0,0,-1],200],[[5,1,-8],unit([.2,.1,-1]),12],[[0,2,6],[0,0,-1],50]]){
    const a=scatterFrom(L,dir,len,{g:0}),b=sum(L,dir,len,{g:0});assert.ok(Math.abs(a-b)<b*.002,`${a} ${b}`)
  }
  const lobe=u=>cone(-u[1],LAMP),o={sigma:.02,range:LAMP.range,lobe}
  for(const h of [1.5,3,5]){
    const L=[0,h,-20],a=scatterFrom(L,[0,0,-1],200,{...o,taps:TIERS[0].taps}),b=sum(L,[0,0,-1],200,o)
    assert.ok(Math.abs(a-b)<b*.35,`${h} m under the lamp: ${a} for ${b}`)
  }
})

test('what stands in front of a lamp hides its glow; it fades with the distance from the lamp and lies under it',()=>{
  const o={sigma:.02,range:LAMP.range,lobe:u=>cone(-u[1],LAMP)},dir=[0,0,-1]
  assert.ok(scatterFrom([0,1,-20],dir,10,o)<scatterFrom([0,1,-20],dir,200,o)*.1,'a wall 10 m before it')
  const near=scatterFrom([0,1,-20],dir,200,o),far=scatterFrom([0,12,-20],dir,200,o)
  assert.ok(far<near*.05,'no veil over the whole street')
  assert.ok(scatterFrom([0,3,-20],dir,200,o)>1.5*scatterFrom([0,-3,-20],dir,200,o),'brighter below the lamp than above')
  assert.equal(scatterFrom([0,1,-20],dir,0,o),0)
  assert.equal(cone(1,BEAM),1);assert.ok(Math.abs(cone(0,BEAM)-BEAM.spill)<1e-9)
})

test('the scattering leans forward and even through the middle; no pixel is burnt out',()=>{
  assert.equal(phase(.3,0),1);assert.ok(phase(1,PHASE.sun)>phase(0,PHASE.sun)&&phase(0,PHASE.sun)>phase(-1,PHASE.sun))
  let s=0;for(let k=0;k<2000;k++)s+=phase(-1+(k+.5)/1000,PHASE.lamp)/2000;assert.ok(Math.abs(s-1)<1e-3)
  assert.ok(soft(1e6)<=MOST&&MOST<.6&&Math.abs(soft(.01)-.01)<.001);assert.equal(soft(0),0)
})

test('the patches keep the mist as thick on the whole and drift with the wind',()=>{
  assert.equal(patchFactor(.5,1),1);assert.equal(patchFactor(.1,0),1)
  assert.ok(patchFactor(0,1)>=PATCH.least&&patchFactor(1,1)<=2.5)
  let still=[0,0],windy=[0,0];for(let i=0;i<600;i++){still=drift(still,1/60,0);windy=drift(windy,1/60,1)}
  assert.ok(Math.hypot(...still)>2&&Math.hypot(...windy)<25&&Math.hypot(...windy)>Math.hypot(...still)*2)
  assert.deepEqual(drift([1,2],0,1),[1,2]);assert.ok(Math.hypot(...drift([0,0],60,1))<1,'no leap after a pause')
  assert.ok(Math.hypot(...drift([0,0],.1,0))>0) // B1258: along the one wind (wind-rules.test.mjs)
})

test('the shaders: into the mist\'s own line of the fog chunk, and the same numbers as here',()=>{
  const line='\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',m=src('mist.js')
  assert.ok(m.includes(patchChunks.from),'the mist\'s line volfog.js multiplies')
  const fog=patchFog(T.ShaderChunk.fog_fragment.replace(line,`\tmist( ${patchChunks.from} );\n${line}`)),out=patchMist(fog)
  assert.ok(out.includes('mistMean * mistPatchAt()'));assert.throws(()=>patchMist(T.ShaderChunk.fog_fragment),/mist/)
  assert.match(patchChunks.parsFragment,/if \( mistPatch\.x <= 0\.0 \) return 1\.0;/)
  const day=passGlsl({lights:MAX_LIGHTS,taps:3,steps:12}),night=passGlsl({lights:MAX_LIGHTS,taps:3,steps:0})
  assert.match(day,/#define STEPS 12/);assert.match(night,/#define STEPS 0/)
  assert.ok(day.indexOf('#if STEPS>0')<day.indexOf('sampler2DShadow'),'no shadow sampler without the march')
  assert.ok(day.includes((CORE*CORE).toFixed(4)));assert.ok(joinGlsl.includes(MEDIUM.sky.toFixed(1)))
  for(const s of [day,night,joinGlsl,patchChunks.parsFragment])assert.doesNotMatch(s,/undefined|NaN|\btime\b/,'a fixed pattern: nothing crawls')
})

test('wired in: after the lamps, into the last pass, nothing drawn when it is not wanted',()=>{
  const f=src('features.js'),v=src('volfog.js'),b=src('bloom.js')
  assert.match(f,/import '\.\/volfog\.js' \/\/ B1256/)
  assert.ok(f.indexOf("'./volfog.js'")>f.indexOf("'./night.js'")&&f.indexOf("'./volfog.js'")>f.indexOf("'./aerial.js'"))
  assert.match(b,/\+volAt\(vUv\)/);assert.match(b,/ao!=='off'\|\|aa\|\|fog/);assert.match(b,/!aa&&!fog/)
  assert.match(v,/w\?\.game/);assert.match(v,/!wanted\(\)\)\{uniforms\.volOn\.value=0/)
  assert.match(src('night.js'),/export const nearLamps/);assert.match(src('lamps.js'),/export const beams/)
})
test('B1218: a low sun makes weak shafts in clear air on the full tier, none about noon, at night, under clouds or indoors',()=>{
  const low=o=>amountsAt({day:1,up:.35,...o})
  assert.ok(low().rays>.4&&active(low()));assert.equal(low().halos,0);assert.equal(low().patches,0)
  assert.ok(low().rays<=CLEAR.share&&low().density<MEDIUM.density/3,'much thinner than mist')
  for(const o of [{up:.8},{tier:1},{indoors:true},{cloud:.7},{rain:.4},{day:0}])assert.equal(low(o).rays,0,JSON.stringify(o))
  // Smooth as the sun goes down.
  for(let u=.2;u<.8;u+=.01)assert.ok(Math.abs(clearAt({up:u})-clearAt({up:u+.01}))<.08)
})
