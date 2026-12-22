// B1253, B1254: aerial perspective (aerial-rules.js, aerial.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {AIR,airAt,stretch,depthOf,hazeOf,greyOf,seen,glsl,chunks,patchFog} from '../public/aerial-rules.js'
import {haze} from '../public/skyline-rules.js'
import {plane} from '../public/plane-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const noon=airAt({day:1})
// How much of a colour the haze replaces at d metres, eye and target at these heights over the low ground.
const at=(d,air=noon,y0=1.7,y1=y0,end=365)=>hazeOf(depthOf(air,y0,y1,d,end),air.most)

test('the near and middle range stay clear, the haze tells from 200 m to the fog\'s end (B1436: no veil)',()=>{
  assert.equal(at(AIR.start),0);assert.ok(at(60)<.03,'60 m '+at(60));assert.ok(at(100)<.08,'100 m '+at(100))
  assert.ok(at(200)>.1&&at(200)<.25,'200 m '+at(200));assert.ok(at(300)>.15&&at(300)<.35,'300 m '+at(300))
  for(let d=0;d<600;d+=10)assert.ok(at(d+10)>=at(d),'grows with distance at '+d)
  assert.equal(at(2000),at(365),'nothing more past the fog\'s end (the skyline\'s own haze goes on)')
  assert.ok(at(1e5,{...noon,density:1})<=AIR.most)
})

test('thinner up high: from a plane or a roof the city stays sharp',()=>{
  const street=at(300),down=at(300,noon,plane.ceiling,0),level=at(300,noon,plane.ceiling),roof=at(300,noon,60,0)
  assert.ok(down<street/2,'looking down from '+plane.ceiling+' m '+down+' vs '+street)
  assert.ok(level<down,'level at that height is clearer still');assert.ok(roof<street&&roof>down)
  assert.ok(at(300,noon,1.7,100)<street,'a tower\'s top is clearer than its foot')
  assert.ok(Math.abs(depthOf(noon,3,3.0004,300)-depthOf(noon,3,3,300))<1e-6,'level rays match the sloped sum')
})

test('by the hour and the weather: dusk a little more, night little, rain and snow thick, frosty air clear',()=>{
  const night=airAt({day:0}),dusk=airAt({day:.5}),rain=airAt({day:1,cloud:.8,rain:.6}),snow=airAt({day:1,cloud:.8,rain:.6,snow:true,season:'winter'})
  assert.ok(night.density<noon.density/2);assert.ok(at(300,night)<.15,'night '+at(300,night))
  assert.ok(dusk.density>(night.density+noon.density)/2);assert.ok(rain.density>2*noon.density);assert.ok(snow.density>rain.density*.9)
  assert.ok(airAt({season:'winter'}).density<noon.density,'clear frost');assert.ok(airAt({cloud:1}).density>noon.density)
  assert.ok(airAt({mist:1}).density>noon.density)
  assert.ok(at(150,rain)>at(300,noon),'a rainy street greys sooner')
  assert.ok(night.tint>noon.tint&&dusk.tint<noon.tint,'a darker blue at night, the sunset\'s own colour at dusk')
  for(const a of [noon,night,dusk,rain,snow]){assert.ok(a.desat>0&&a.desat<=.8);assert.ok(a.most>0&&a.most<1)}
})

test('B1254: far colours lose saturation and their blacks lift, near ones are untouched',()=>{
  const haze=[.8,.82,.85],t=d=>depthOf(noon,1.7,1.7,d)
  assert.deepEqual(seen([.6,.1,.05],haze,t(30)),[.6,.1,.05])
  const sat=c=>Math.max(...c)-Math.min(...c),red=d=>seen([.6,.1,.05],haze,t(d),noon)
  assert.ok(sat(red(300))<sat(red(150))&&sat(red(150))<sat(red(60)))
  const black=seen([0,0,0],haze,t(300),noon);assert.ok(black[0]>.12&&black[2]>black[0],'blacks lift towards the haze '+black)
  for(const d of [100,300])assert.ok(greyOf(t(d),noon.desat)/noon.desat>hazeOf(t(d))/noon.most,'the colour goes sooner than the haze comes')
})

test('the haze follows the fog the binoculars or the camp make',()=>{
  assert.equal(stretch(365,365),1);assert.equal(stretch(365,365*5),.2);assert.ok(stretch(365,140)>2.5)
  assert.equal(stretch(365,1),3);assert.equal(stretch(365,1e6),.15)
})

test('into the fog chunks either side of the mist, the sky gradient under its own names',()=>{
  const fog=T.ShaderChunk.fog_fragment,line='\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );'
  assert.ok(fog.includes(line)&&fog.includes('\t#endif\n'),'three.js\'s fog chunk as aerial-rules.js expects it')
  const mist=s=>s.replace(line,'\tif ( heightFog.x > 0.0 ) { }\n'+line)
  for(const out of [patchFog(fog),patchFog(mist(fog)),mist(patchFog(fog))]){
    const h=out.indexOf('aerialHaze('),m=out.indexOf(line),s=out.indexOf('aerialSky( vAerialWay )')
    assert.ok(h>out.indexOf('float fogFactor')&&h<m&&m<s&&s<out.lastIndexOf('#endif'),out)
  }
  assert.ok(patchFog(fog).includes(line),'mist.js still finds its line')
  assert.match(glsl,/uniform vec3 aerialZenith;/);assert.doesNotMatch(glsl,/\bsky(Zenith|Mid|Horizon|Glow|Sun|At)\b/)
  assert.match(chunks.parsFragment,/#ifdef USE_FOG/)
  const a=src('aerial.js'),k=src('skyline.js')
  assert.match(a,/C\.fog_fragment=patchFog\(C\.fog_fragment\)/);assert.match(a,/seaMaterial,pondMaterial/)
  assert.match(k,/aerialHaze\(gl_FragColor\.rgb,vAerialWay,fogFar\)/)
  assert.match(src('features.js'),/import '\.\/aerial\.js' \/\/ B1253, B1254/)
})

test('the vertex shader finds the way from the eye in the world, as three.js places things',()=>{
  const cam=new T.PerspectiveCamera(60,1.6,.1,1000)
  for(const [pos,look] of [[[3,12,-7],[40,2,30]],[[-20,180,10],[-60,0,-200]]]){
    cam.position.set(...pos);cam.lookAt(...look);cam.updateMatrixWorld()
    const v=cam.matrixWorldInverse.elements
    for(const q of [[5,0,5],[-30,7.5,90]]){
      const mv=new T.Vector3(...q).applyMatrix4(cam.matrixWorldInverse),col=i=>v[4*i]*mv.x+v[4*i+1]*mv.y+v[4*i+2]*mv.z
      for(let i=0;i<3;i++)assert.ok(Math.abs(col(i)-(q[i]-pos[i]))<1e-6)
    }
  }
  assert.match(chunks.vertex,/dot\( viewMatrix\[ 0 \]\.xyz, mvPosition\.xyz \)/)
})

test('B1762: the skyline takes the houses\' haze and then its own, the two together about what it had before, never thinning',()=>{
  const total=(d,kind)=>1-(1-at(d))*(1-haze(d,300,365,kind))
  assert.ok(total(700)>.4&&total(700)<.55,'a far box on a clear day '+total(700))
  let last=0
  for(let d=0;d<9000;d+=5){const t=total(d);assert.ok(t>=last-1e-9,'at '+d);last=t}
  assert.match(src('skyline.js'),/gl_FragColor\.rgb=aerialHaze\(gl_FragColor\.rgb,vAerialWay,fogFar\);skyFog=aerialSky\(vAerialWay\);/)
})
