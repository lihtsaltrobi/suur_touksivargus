// B1814: the houses in the glass (mirror-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {WIDE,HIGH,TOP,panorama,columnOf,colourOf,moved,wallLight,cityShader,AGAIN,near,REACH} from '../public/mirror-rules.js'

const box=(x,z,w,d,h,face={style:0,y:0})=>({line:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]],h,face,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2})
const eye={x:0,y:1.6,z:0}
const draw=(list,o)=>{const out=new Uint8Array(WIDE*HIGH*4);let steps=0;for(const _ of panorama(list,eye,out,o))steps++;return {out,steps,at:(x,z,up)=>{const c=Math.floor(columnOf(x,z)),r=Math.floor(up/TOP*HIGH),i=(r*WIDE+c)*4;return [...out.slice(i,i+4)]}}}

test('a house stands in its own direction, as high as it looks from the eye, under the sky',()=>{
  const {at}=draw([box(0,30,20,10,20)])
  assert.ok(at(0,1,.2)[3]>=128);assert.equal(at(0,1,.75)[3],0) // the roof at atan(18.4/25) = 0.63
  assert.ok(at(0,1,.58)[3]>=128)
  assert.equal(at(0,-1,.1)[3],0);assert.equal(at(1,0,.1)[3],0)
  assert.ok(draw([box(30,0,10,20,20)]).at(1,0,.2)[3]>=128);assert.ok(draw([box(0,-30,20,10,20)]).at(0,-1,.2)[3]>=128)
})
test('the nearer house hides the farther one whatever their order',()=>{
  const red=box(0,30,20,10,20,{tint:'#ff0000',church:true,y:0}),blue=box(0,60,60,10,40,{tint:'#0000ff',church:true,y:0})
  for(const list of [[red,blue],[blue,red]]){
    const {at}=draw(list,{share:0})
    assert.ok(at(0,1,.2)[0]>200&&at(0,1,.2)[2]<20);assert.ok(at(.5,1,.2)[2]>200)
  }
})
test('no holes round a wall that surrounds the eye, across the seam of the compass too',()=>{
  const {out}=draw([box(0,0,40,40,30)])
  for(let c=0;c<WIDE;c++)assert.ok(out[(4*WIDE+c)*4+3]>=128,'column '+c)
})
test('a wall towards the sun is brighter, windows are darker than their wall and some are lit',()=>{
  const list=[box(0,30,20,10,20,{tint:'#ffffff',church:true,y:0})]
  assert.ok(draw(list,{sun:{x:0,z:-1},share:.6}).at(0,1,.2)[0]>draw(list,{sun:{x:0,z:1},share:.6}).at(0,1,.2)[0]+60)
  const {out}=draw([box(0,30,40,10,20)]),alphas=new Set();for(let i=3;i<out.length;i+=4)alphas.add(out[i])
  assert.ok(alphas.has(128)&&alphas.has(255))
})
test('far, low and lineless things stay out; many walls are drawn in steps',()=>{
  assert.ok(!near(box(0,REACH+20,10,10,20),eye))
  assert.ok(draw([box(0,30,20,10,1.8),{h:30,minX:0,maxX:1,minZ:5,maxZ:6}]).out.every(v=>!v))
  assert.ok(draw(Array.from({length:60},(_,k)=>box(k*3-90,40,2,2,9))).steps>=6)
})
test('drawn again after a few metres or when the sun has turned',()=>{
  const a={x:0,y:0,z:0,sx:0,sz:1}
  assert.ok(moved(null,a));assert.ok(!moved(a,{...a,x:3}));assert.ok(moved(a,{...a,x:AGAIN.far+1}));assert.ok(moved(a,{...a,sx:1,sz:0}))
})
test('the walls are as bright as the light on them; the shader keeps the sky without houses',()=>{
  const {colour,share}=wallLight([1,1,1],1,[1,1,1],2)
  assert.ok(Math.abs(colour[0]-3/Math.PI)<1e-9);assert.ok(Math.abs(share-2/3)<1e-9)
  assert.ok(colourOf({style:0})[0]>colourOf({style:0})[2]);assert.deepEqual(colourOf(undefined),colourOf({style:99}))
  assert.match(cityShader,/if \( cityOn <= 0\.0 \|\| rough > 0\.7 \) return sky/)
})
test('B1982: the two panoramas of the houses stay in their places: another texture there has the whole city drawn anew under WebGPU',()=>{
  const dir=new URL('../public/',import.meta.url),src=readFileSync(new URL('skylight.js',dir),'utf8')
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js')))assert.doesNotMatch(readFileSync(new URL(f,dir),'utf8'),/city(?:Was|Now)\.value=(?!=)/,f)
  // Run by itself: what is seen never jumps, a new one is drawn only where nothing is seen, and comes in over the fade.
  const body=src.slice(src.indexOf('function houses(at,dt){'),src.indexOf('\n}',src.indexOf('function houses(at,dt){'))+2)
  const tex=n=>({value:{n,image:{data:new Uint8Array(1)},sent:0,shown:0,set needsUpdate(v){this.sent++;this.shown=this.image.data[0]}}}),m={cityWas:tex('a'),cityNow:tex('b'),cityMix:{value:1},cityOn:{value:0}}
  const city={job:null,at:null,next:null,spare:null,now:true,fade:1,on:true,drawn:0,maxMs:0};let k=0
  const run=runInNewContext('('+body+')',{m,city,G:{solids:[1]},FADE:1,performance,depth:null,Math,moved:()=>true,panorama:function*(list,now,data){yield;data[0]=++k}})
  const seen=()=>m.cityWas.value.shown*(1-m.cityMix.value)+m.cityNow.value.shown*m.cityMix.value,at={eye:{x:0,y:0,z:0},way:{x:0,z:1}},a=m.cityWas.value,b=m.cityNow.value;let was=null
  for(let i=0;i<60;i++){run(at,.25);if(city.drawn){const s=seen();if(was!==null)assert.ok(s-was>=0&&s-was<=.2501,`${was} > ${s}`);was=s}}
  assert.ok(k>5&&was>4);assert.equal(m.cityWas.value,a);assert.equal(m.cityNow.value,b);assert.ok(a.sent>2&&b.sent>2)
})
