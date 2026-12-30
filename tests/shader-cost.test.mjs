// B1249: how long the graphics driver takes to build the big programs. On Windows the browser hands them to Direct3D's
// compiler (fxc), which copies a function's body to every place it is called from, works out both sides of a branch with a
// screen gradient in it, and needs far more than twice the time for twice the code. The road's grew to 6-10 s on an AMD
// 780M, the loading screen gave up waiting and there was no road in the picture. No driver runs here, so these tests count
// what the time was found to go into; the time itself is measured in a page (docs/screenshots.md, dev/live.mjs eval).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {snowy,wintry} from '../public/winter.js'
import {now} from '../public/season.js'
import {wetted} from '../public/wet.js'
import {patchChunks} from '../public/near-light-rules.js'
import {mirrorGlsl} from '../public/street-mirror-rules.js'
import {LOOKS,lit} from '../public/stand-in-rules.js'

const strip=s=>s.replace(/\/\/[^\n]*/g,'')
const calls=(s,name)=>(s.match(new RegExp('(?<![\\w])'+name+'\\s*\\(','g'))||[]).length-(new RegExp('(?:float|vec[234]|void)\\s+'+name+'\\s*\\(').test(s)?1:0)
const road=season=>{
  now.season=season;wintry()
  const m=wetted(snowy(new T.MeshStandardMaterial(),'road'),'road'),s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>\n#include <emissivemap_fragment>'}
  m.onBeforeCompile(s);now.season='summer';wintry();return strip(s.fragmentShader)
}
// The text between a brace and its partner, for every "if" and "for" of the main part.
function nested(s){
  const out=[]
  for(const m of s.matchAll(/\b(?:if|for)\s*\(/g)){
    let i=m.index+m[0].length,d=1;while(d&&i<s.length){d+=s[i]==='('?1:s[i]===')'?-1:0;i++}
    if(s[i]!=='{')continue
    const from=i;d=0;do{d+=s[i]==='{'?1:s[i]==='}'?-1:0;i++}while(d&&i<s.length)
    out.push(s.slice(from,i))
  }
  return out
}
test('the road calls its big patterns once each, and the winter is not in the summer\'s program',()=>{
  const summer=road('summer'),winter=road('winter')
  for(const f of ['cobbles','walkTone','streetMirror','streetBoxes','streetHouses','streetTap','herring'])assert.equal(calls(summer,f),1,f)
  assert.ok(!/winterR|winterW|winterB|specks\(xz/.test(summer));assert.ok(/winterR/.test(winter)&&/winterW/.test(winter)&&/winterB/.test(winter))
  // Noise is a third of the pattern: a new one should take the place of another.
  assert.ok(calls(summer,'slushNoise')<=29,'summer '+calls(summer,'slushNoise'))
  assert.ok(calls(winter,'slushNoise')<=79,'winter '+calls(winter,'slushNoise'))
})
test('no screen gradient inside a branch or a loop of the road\'s pattern',()=>{
  for(const s of [road('summer'),road('winter')])for(const part of nested(s.slice(s.indexOf('vec2 roadBump'))))
    assert.doesNotMatch(part,/\b(?:fwidth|dFd[xy]|texture2D|texture)\s*\(/)
})
test('a surface has only its part of the street\'s mirror, and nobody reads a texture there by the screen\'s gradient',()=>{
  assert.ok(!mirrorGlsl().includes('streetFoot')&&!mirrorGlsl().includes('A deck'));assert.ok(mirrorGlsl({foot:true}).includes('streetFoot'))
  assert.doesNotMatch(mirrorGlsl({deck:true,sharp:true,foot:true}),/\btexture(?:2D)?\s*\(/)
  assert.match(road('summer'),/#define NEAR_OUTSIDE/)
})
test('the lamps and the sky\'s map cost each lit surface little: no table by gradient, one look at the cube\'s faces',()=>{
  const c=patchChunks(W.ShaderChunk.lights_fragment_begin.includes('nearLights')?original:W.ShaderChunk,'',13)
  assert.ok(!c.lights_physical_pars_fragment.includes('texture2D( dfgLUT'))
  const loop=c.lights_fragment_begin.slice(c.lights_fragment_begin.indexOf('#define NEAR_PLAIN'))
  assert.equal(calls(loop.slice(0,loop.indexOf('#if defined( RE_IndirectDiffuse )')),'RE_Direct'),1,'only for the coated ones')
  const cube=c.cube_uv_reflection_fragment.split('vec4 textureCubeUV(')
  assert.equal(cube.length,2);assert.doesNotMatch(cube[1],/bilinearCubeUV|getFace|getUV|return[^;]*;[^}]*return/)
})
// The chunks as three.js has them: near-light.js patches the shared ones where the game itself runs.
const original=W.ShaderChunk
test('the sky\'s map is read at the same texel as three.js reads it',()=>{
  // three.js: getFace, getUV and the place in the map; ours: textureCubeUV in near-light-rules.js.
  const MAX=6,theirs=([x,y,z],mip)=>{
    const a=[x,y,z].map(Math.abs),face=a[0]>a[2]?a[0]>a[1]?x>0?0:3:y>0?1:4:a[2]>a[1]?z>0?2:5:y>0?1:4
    const [u,v]=[[z/a[0],y/a[0]],[-x/a[1],-z/a[1]],[-x/a[2],y/a[2]],[-z/a[0],y/a[0]],[-x/a[1],z/a[1]],[x/a[2],y/a[2]]][face].map(q=>.5*(q+1))
    const m=Math.max(mip,4),s=2**m
    return [u*(s-2)+1+face%3*s+Math.max(4-mip,0)*48,v*(s-2)+1+(face>2?s:0)+4*(2**MAX-s)]
  },ours=([x,y,z],mip)=>{
    const a=[x,y,z].map(Math.abs),X=a[0]>a[2]&&a[0]>a[1],Z=a[0]<=a[2]&&a[2]>a[1]
    const p=X?[z*Math.sign(x),y,x,0]:Z?[-x*Math.sign(z),y,z,2]:[-x,-z*Math.sign(y),y,1],[u,v]=[p[0],p[1]].map(q=>.5*(q/Math.abs(p[2])+1)),s=2**Math.max(mip,4)
    return [u*(s-2)+1+p[3]*s+Math.max(4-mip,0)*48,v*(s-2)+1+(p[2]>0?0:1)*s+4*(2**MAX-s)]
  }
  for(let i=0;i<400;i++){
    const d=[Math.sin(i*1.3),Math.sin(i*2.1+1),Math.sin(i*.7+2)];for(const mip of [-2,-1,0,3,4,6]){const [a,b]=[theirs(d,mip),ours(d,mip)];assert.ok(Math.abs(a[0]-b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9,d+' '+mip)}
  }
})
test('the stand-in of a road is lit by the sky and the sun, darker when wet, and dark at night',()=>{
  const day=lit(LOOKS.road,[2,2,2.4],[3,2.9,2.7],.6),wet=lit(LOOKS.road,[2,2,2.4],[3,2.9,2.7],.6,1),night=lit(LOOKS.road,[.05,.05,.08],[3,3,3],-.2)
  assert.ok(day[0]>.6&&day[0]<1.4);assert.ok(wet[0]<day[0]*.6);assert.ok(night[0]<.02)
  assert.deepEqual(lit(LOOKS.ground,[1,1,1],[0,0,0],.5,1),lit(LOOKS.ground,[1,1,1],[0,0,0],.5,0),'the lawns do not darken')
})
