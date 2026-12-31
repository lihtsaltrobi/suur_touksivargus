// B1248: the rooms' own picture in smooth things (room-mirror-rules.js).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import {HALLS,LOOK,coloursOf,cover,roomLook,seenAt,slot,step} from '../public/room-mirror-rules.js'
import {lightRoom,pack,packCover,underAt,patchChunks,roomGlsl,boxGlsl,PER_ROOM,GRID} from '../public/near-light-rules.js'
import {types,sizes} from '../public/shop-room-rules.js'
import {frameOf,facade} from '../public/interior-rules.js'

const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b
const ways=[];for(let i=0;i<600;i++){const y=1-2*(i+.5)/600,r=Math.sqrt(1-y*y),a=i*2.39996;ways.push({x:Math.cos(a)*r,y,z:Math.sin(a)*r})}
const shop=(key,a=.7,size=sizes[0])=>{const place={kind:'pood',shop:key};return lightRoom({f:frameOf({x:9,z:-4,a},size),h:4.4,place,size})}
const garage=cover({x:0,z:0,a:1,wide:5,deep:7,h:2.8,colours:{wall:0x3b3a37,floor:0x77746d,ceiling:0x262524,goods:[0x5d646b,0x7b4a2c,0x8a6a44],band:[.4,1.9,.9,.5]}})
const all=[...Object.keys(types).map(k=>shop(k)),lightRoom({closed:true}),...Object.values(HALLS),garage]

test('no room is black or blinding from any side, by day or by night',()=>{
  for(const q of all)for(const day of [0,1]){
    const u=roomLook(q,day);let sum=0
    for(const d of ways){const c=seenAt(u,d);for(const v of c)assert.ok(v>=0&&v<1.5*LOOK.lamp&&Number.isFinite(v));sum+=lum(c)}
    assert.ok(sum/ways.length>(q.reach?.0005:.01),'black '+sum/ways.length);assert.ok(sum/ways.length<1)
  }
})
test('lamps shine above, the floor lies below in its own colour, and it is no sky: a shop by night looks as by day',()=>{
  const q=shop('toit',0),u=roomLook(q,1),n=roomLook(q,0),up=ways.filter(d=>d.y>.5)
  assert.ok(Math.max(...up.map(d=>lum(seenAt(u,d))))>3*lum(seenAt(u,{x:0,y:-1,z:0})))
  assert.deepEqual(seenAt(u,{x:0,y:1,z:0}),seenAt(n,{x:0,y:1,z:0}))
  const warm=seenAt(roomLook(shop('raamat',0)),{x:0,y:-1,z:0});assert.ok(warm[0]>warm[2]*1.5,'the bookshop\'s wooden floor')
})
test('the doorway lies on the side of the street, whichever way the house stands',()=>{
  for(const a of [0,.7,2.4,-1.9]){
    const q=shop('apteek',a),u=roomLook(q,1),out={x:Math.sin(a),y:0,z:Math.cos(a)}
    assert.deepEqual(seenAt(u,out),u.street);assert.notDeepEqual(seenAt(u,{x:-out.x,y:0,z:-out.z}),u.street)
  }
  assert.ok(lum(roomLook(shop('toit'),0).street)<.1*lum(roomLook(shop('toit'),1).street))
  assert.deepEqual(roomLook(lightRoom({closed:true})).door,[0,0],'a separate room has no street')
})
test('the colours are those the rooms are built with',()=>{
  assert.equal(coloursOf({shop:'toit'}).wall,types.toit.tone[0]);assert.equal(coloursOf({shop:'toit'}).floor,types.toit.tone[1])
  assert.equal(coloursOf({kind:'toitlustus'}).wall,0xe9ba83);assert.equal(coloursOf({kind:'ooklubi'}).wall,0x342551);assert.equal(coloursOf(null).goods.length,3)
})
test('a picture is drawn once on coming in, fades in, and the next one waits until the last is gone',()=>{
  const s=slot(),a={name:'a'},b={name:'b'},drawn=[],draw=q=>{assert.equal(s.share,0,'only when nobody sees it');drawn.push(q)}
  let last=0;const go=(want,n)=>{for(let i=0;i<n;i++){step(s,want,{dt:.05,draw});assert.ok(Math.abs(s.share-last)<=.05/LOOK.fade+1e-9,'no jump');last=s.share}}
  go(a,30);assert.equal(s.share,1);go(null,30);assert.equal(s.on,a,'kept: nobody outside sees it');go(a,30);assert.deepEqual(drawn,[a])
  go(b,30);assert.deepEqual(drawn,[a,b]);assert.equal(s.share,1);assert.equal(s.on,b)
})
test('a hall that everything mirrors fades out behind the player, and a cut fades nothing',()=>{
  const s=slot(),draw=()=>{};step(s,HALLS.bar,{dt:.016,cut:true,draw});assert.equal(s.share,1)
  for(let i=0;i<5;i++)step(s,null,{dt:.05,draw});assert.ok(s.share>.4&&s.share<.6)
  for(let i=0;i<8;i++)step(s,null,{dt:.05,draw});assert.equal(s.share,0);assert.equal(s.on,null)
  step(s,HALLS.bar,{cut:true,draw});step(s,null,{cut:true,draw});assert.equal(s.share,0);assert.equal(s.on,null)
})
test('the daylight in the doorway is drawn again when it has changed, and not each frame',()=>{
  const s=slot(),a={};let n=0;const draw=()=>n++
  for(let i=0;i<=100;i++)step(s,a,{dt:.05,day:1-i/100,draw});assert.ok(n>=4&&n<=6,n+'')
})
test('a covered place changes no light, only the mirror, and that by and by from its opening',()=>{
  const out=new Float32Array(PER_ROOM*4);garage.mirror=.5;garage.y0=2;packCover(out,0,garage)
  assert.equal(out[3],0);assert.deepEqual([...out.slice(8,11)],[0,0,0]);assert.equal(out[14],.5);assert.ok(out[15]>0)
  assert.equal(underAt(garage,{z:facade}),0);assert.equal(underAt(garage,{z:facade-garage.reach}),1)
  let last=0;for(let z=facade;z>facade-3;z-=.1){const v=underAt(garage,{z});assert.ok(v>=last&&v-last<.08);last=v}
  const q=lightRoom({});q.mirror=.25;pack(out,0,q);assert.equal(out[14],.25);assert.equal(out[15],0)
  assert.match(roomGlsl(1),/if\(e\.w>0\.\)\{[^}]*continue;\}/);assert.match(boxGlsl(1),/\.w>0\.\)continue;/)
})
test('the picture is looked up from where the point is: the box and its middle are those it was drawn with',()=>{
  const cube=patchChunks(W.ShaderChunk,'',13).cube_uv_reflection_fragment,glsl=roomGlsl(1)
  // The walls in the shader (b.z-.4, b.w+.4, c.w-.19 of the packed room) and in the picture.
  assert.match(glsl,/#ifdef ROOM_MIRROR\s+if\(e\.z>0\.\)\{roomHere=l;roomWalls=vec4\(b\.z-\.4,b\.w\+\.4,c\.w-\.19,1\.\);roomWay=b\.xy;\}\s+#endif/)
  const q=shop('toit'),out=new Float32Array(PER_ROOM*4),{box}=roomLook(q,1);pack(out,0,q)
  for(const [v,w] of [[out[6]-.4,box[0]],[out[7]+.4,box[1]],[out[11]-.19,box[3]]])assert.ok(Math.abs(v-w)<1e-4,v+' '+w)
  assert.ok(cube.includes('min( '+LOOK.eye+', roomWalls.z * 0.6 )'));assert.ok(cube.indexOf('roomWalls.w > 0.0')<cube.indexOf('roughnessToMip( roughness )'))
})
test('the lamps of Viru keskus are mirrored where they hang',async()=>{
  const u=roomLook(HALLS['keskus-viru'],1),up=(x,z)=>lum(seenAt(u,{x,y:GRID.h-LOOK.eye,z})),art=readFileSync(new URL('../public/mall-art.js',import.meta.url),'utf8')
  assert.equal(u.row,-GRID.every);for(const [x,z] of [[0,0],[4,0],[0,-4],[8,4]]){assert.ok(up(x,z)>8*up(x+2,z));assert.ok(up(x,z)>8*up(x,z+2))}
  // The same grid in every centre, whatever its size: every 4 m from x=2, z=0.
  const [,ex,x,dx,ez,dz]=/for\(let x=Math\.ceil\(\(xa-2\)\/(\d)\)\*4\+(\d);x<xb;x\+=(\d)\)for\(let z=Math\.ceil\(za\/(\d)\)\*4;z<zb;z\+=(\d)\)if\(!over/.exec(art).map(Number),z=0
  assert.deepEqual([ex,ez],[4,4])
  assert.deepEqual([dx,dz],[GRID.every,GRID.every]);for(const [v,at] of [[x,GRID.at[0]],[z,GRID.at[1]]])assert.equal(Math.abs(v-at)%GRID.every,0)
  const {TALL,yOf}=await import('../public/mall-rules.js'),{default:mall}=await import('../public/viru-mall-data.js');assert.equal(TALL,GRID.h)
  for(const l of mall.levels)assert.equal(yOf(mall,l.n)%HALLS['keskus-viru'].storey,0)
})
test('one look at the map for both, the generator\'s own programs left as they are, none on the ground',()=>{
  const c=patchChunks(W.ShaderChunk,'',13),cube=c.cube_uv_reflection_fragment
  assert.match(cube,/#ifdef STANDARD\s+#define SKY_TEXEL \( CUBEUV_TEXEL_WIDTH \* 0\.5 \)\s+#ifndef NEAR_OUTSIDE\s+#define ROOM_MIRROR/)
  assert.equal((cube.match(/textureLod\( envMap/g)||[]).length,4);assert.match(cube,/if \( roomLook \)/)
  assert.equal((c.lights_fragment_maps.match(/getIBLRadiance\( geometryViewDir, geometryNormal/g)||[]).length,1)
})
