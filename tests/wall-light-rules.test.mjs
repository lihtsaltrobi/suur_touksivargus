// B1204, B1205: the light of sunlit walls on the street beside them (wall-light-rules.js).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/kit/shaded.js'
import {due,AGAIN,SIZE,CELL,HALF,WALL,corner,moved,view,shaded,outlines,light,shifted,strength,patchLights} from '../public/wall-light-rules.js'
import {sunDisc,sunWay} from '../public/clock.js'

const box=(x,z,w,d,h,tint='#ff0000',flip)=>{const line=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];if(flip)line.reverse();return {line,h,face:{y:0,tint},minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2}}
const south={x:0,y:.6,z:.8}
const draw=(list,way=south,x=0,z=0)=>{const out=new Uint8Array(SIZE*SIZE*4);for(const _ of light(list,{x,z,way,base:-16},out));const [x0,z0]=corner(x,z);return (X,Z)=>{const i=(Math.floor((Z-z0)/CELL)*SIZE+Math.floor((X-x0)/CELL))*4;return [...out.slice(i,i+3)].map(v=>(v/255)**2).concat(out[i+3]/255*64-16)}}

test('the ground before a sunlit wall takes its colour, less the farther off, and nothing on its shaded sides',()=>{
  for(const flip of [false,true]){
    const at=draw([box(0,-10,20,10,10,'#ff0000',flip)]) // its sunny face at z -5
    const near=at(0,-3.5),mid=at(0,0),far=at(0,8.5)
    assert.ok(near[0]>.2&&near[0]<.5,'near '+near);assert.ok(mid[0]<near[0]*.8&&mid[0]>.03);assert.equal(far[0],0)
    assert.ok(near[1]<.001);assert.ok(Math.abs(near[3]-10)<.3,'the top of the wall')
    assert.equal(at(0,-17)[0],0,'behind the house');assert.ok(at(12.5,-12)[0]<.02,'beside it')
    assert.ok(at(0,-6)[0]>.2,'under the wall itself, for the reads beside it')
  }
})
test('no light from a wall that another house shades, less when the sun reaches only its upper part',()=>{
  const wall=box(0,-10,20,10,10,'#ffffff'),open=draw([wall])(0,-3.5)[0]
  assert.equal(draw([wall,box(0,12,60,10,40)])(0,-3.5)[0],0)
  const half=draw([wall,box(0,12,60,10,13)])(0,-3.5)[0];assert.ok(half>0&&half<open*.8,half+' '+open)
  assert.equal(shaded(outlines([box(0,12,60,10,10)]),0,1,-4,south),true);assert.equal(shaded(outlines([box(0,12,60,10,10)]),0,9,-4,south),false)
  assert.equal(shaded(outlines([box(0,12,60,10,10)]),0,1,-4,{x:0,y:.6,z:-.8}),false)
})
test('a long wall fills no more of the view than it can, and it ends at the reach',()=>{
  for(const d of [1,3,6]){let v=0;for(let s=-60;s<60;s+=3)v+=view(d,Math.hypot(d,s+1.5),3,10);const whole=.5*(1-d/Math.hypot(d,10));assert.ok(v<whole*1.15&&v>whole*.3,d+' '+v+' '+whole)}
  assert.equal(view(1,WALL.reach,3,10),0)
})
test('the map moves by whole cells and keeps what both see',()=>{
  const a=corner(0,0),b=corner(6.4,-3.2),from=new Uint8Array(SIZE*SIZE*4),out=new Uint8Array(SIZE*SIZE*4)
  assert.equal(a[0],-HALF);from[(30*SIZE+30)*4]=99;shifted(from,a,b,out)
  const dx=(b[0]-a[0])/CELL,dz=(b[1]-a[1])/CELL;assert.equal(dx%1,0);assert.equal(out[((30-dz)*SIZE+30-dx)*4],99);assert.equal(out.reduce((s,v)=>s+v,0),99)
  assert.ok(moved(null,{}));const at=(x,m)=>({x,z:0,way:sunWay(m)});assert.ok(!moved(at(0,800),at(5,801)));assert.ok(moved(at(0,800),at(7,800)));assert.ok(moved(at(0,800),at(0,830)))
})
test('nothing at night, and the shader part goes in once behind its switch',()=>{
  assert.equal(strength(3,sunDisc(60).y),0);assert.equal(strength(2,sunDisc(780).y),2*WALL.gain)
  const s=patchLights(W.ShaderChunk.lights_fragment_begin);assert.equal(s.split('textureLod( wallLight').length,2);assert.ok(!/NaN|undefined/.test(s));assert.throws(()=>patchLights(''))
})
test('the fade is over in its time and takes a third of the sendings at most',()=>{
  for(const dt of [1/120,1/60,1/38,1/10]){
    let fade=0,waited=0,t=0,sent=0
    while(fade<1&&t<3){t+=dt;waited+=dt;if(!due(waited,(1-fade)*AGAIN.fade))continue;fade=Math.min(1,fade+waited/AGAIN.fade+1e-9);waited=0;sent++}
    assert.ok(t<=AGAIN.fade+dt*1.01,dt+' took '+t);assert.ok(sent<=Math.ceil(AGAIN.fade/AGAIN.step)+1,dt+' sent '+sent)
  }
})
