// B1234, B1235: natural wear and worn edges (wear-rules.js, wear.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {KINDS,kindIndex,wallKind,TYPE_KIND,STYLE_KIND,OLD_TOWN_KIND,STREAK,CHALK,MOSS,CORNER,code,decode,sills,FACADE_SILLS,OLD_SILLS,
  streak,streaked,edgeDistance,edgeWidth,metal,EDGE,TRACK,track,KERB,SURFACES,vertex,fragmentHead,fragment} from '../public/wear-rules.js'
import {STRIP_WINDOWS,OLD_WINDOWS,BAY} from '../public/facade-kits-rules.js'
import {TYPE_GRIME,STYLE_GRIME} from '../public/grime-rules.js'
import {STRIPS} from '../public/facades.js'
import {worn,wearOn} from '../public/wear.js'

const by=name=>KINDS[kindIndex(name)]

test('B1234 every building kind wears by its kind: Soviet blocks most and chalky, old walls mossy, glass nearly none',()=>{
  // Every housing type and style the grime knows has a kind of wear.
  for(const type of Object.keys(TYPE_GRIME))assert.ok(wallKind({type})>0,type)
  for(const style of Object.keys(STYLE_GRIME))assert.ok(wallKind({style:+style})>0,style)
  for(const k of Object.values(OLD_TOWN_KIND))assert.ok(kindIndex(k)>0,k)
  assert.equal(wallKind({type:'panel9'}),kindIndex('panel'))
  assert.equal(wallKind({style:4}),kindIndex('glass'))
  assert.equal(wallKind({}),kindIndex('plaster'))
  const glass=by('glass'),panel=by('panel')
  for(const k of KINDS.slice(1)){
    for(const v of [k.streak,k.chalk,k.moss,k.foot,k.corner])assert.ok(v>=0&&v<=1,k.name)
    if(k!==glass)for(const f of ['streak','chalk','moss','foot','corner'])assert.ok(glass[f]<=k[f],k.name+' '+f)
  }
  assert.ok(glass.streak<=.1&&glass.chalk===0&&glass.moss===0)
  // Soviet panel blocks: the most streaks and the most faded paint.
  assert.ok(KINDS.slice(1).every(k=>panel.streak>=k.streak&&panel.chalk>=k.chalk))
  // The Old Town and the town wall: the most moss under the eaves and at the foot.
  for(const name of ['oldtown','fort'])assert.ok(by(name).moss>=by('panel').moss*3&&by(name).foot>=.9,name)
  // Kept subtle: a streak's heart darkens by at most about half, paint pales by a third, moss tints by under two thirds.
  assert.ok(STREAK.dark<=.6&&CHALK.most<=.35&&MOSS.most<=.65&&CORNER.light<=.25)
  for(const c of [...STREAK.tint,...MOSS.tint])assert.ok(c>.4&&c<1)
  // Moss is greenish: more green than red or blue in its tint.
  assert.ok(MOSS.tint[1]>MOSS.tint[0]&&MOSS.tint[1]>MOSS.tint[2])
  for(const t of Object.values(TYPE_KIND))assert.ok(kindIndex(t)>0,t)
  for(const t of Object.values(STYLE_KIND))assert.ok(kindIndex(t)>0,t)
})

test('B1234 a wall quad\'s code survives as whole numbers: kind, own streaks, streaks from above, bays',()=>{
  for(const kind of [0,1,5,11])for(const bays of [0,.5,1,3.3,12,60])for(const own of [false,true])for(const above of [false,true]){
    const c=code(kind,bays,own,above)
    assert.ok(Number.isInteger(c)&&c<2**24,String(c))
    // Interpolation across a triangle with the same value on each vertex is off by a few ulps at most.
    for(const e of [0,1e-3,-1e-3])assert.deepEqual(decode(c+e),{kind,own,above,bays:Math.round(bays*100)/100})
  }
  assert.ok(KINDS.length<=32)
})

test('B1234 the streaks start under each opening and never run into the window under it',()=>{
  const facade=FACADE_SILLS(STRIPS),old=OLD_SILLS(13)
  assert.equal(facade.length,STRIPS*2);assert.equal(old.length,26)
  const check=(rows,table)=>{
    for(let s=0;s<rows.length/2;s++)for(const [x,half,bottom,w] of rows.slice(2*s,2*s+2)){
      if(!w)continue
      const mask=Math.floor(w),reach=w-mask
      assert.ok(mask>=1&&mask<=15,s+' mask');assert.ok(reach>.1&&reach<=STREAK.reach+1e-9,s+' reach '+reach)
      assert.ok(x-half>=0&&x+half<=BAY,s+' span');assert.ok(bottom>.02&&bottom<.98,s+' bottom')
      // The top of the highest opening of the strip, a storey down, lies beyond the streak's end.
      const t=table?.[s],tops=t?[t,t.more].filter(Boolean).flatMap(p=>p.open.map(o=>o[1])):[]
      if(tops.length)assert.ok(bottom+reach<1+.02+.96*Math.min(...tops)/BAY,s+' runs into the window under it')
    }
  }
  check(facade,STRIP_WINDOWS);check(old,OLD_WINDOWS)
  // Every strip with windows has streaks; the office (4) and the curtain wall (26) have none; a balcony front (19) does.
  for(const s of Object.keys(STRIP_WINDOWS))assert.ok(facade[2*s][3]>0,'strip '+s)
  for(const s of [4,26])assert.equal(facade[2*s][3],0)
  assert.ok(facade[2*19][3]>0)
  // The painted balconies of strips 5 and 13 streak from their slab, in every other bay.
  for(const s of [5,13])assert.equal(Math.floor(facade[2*s+1][3]),0b1010)
  assert.deepEqual(sills({},2),[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]])
})

test('B1234 a streak darkens from the sill down and fades out; far off its lines become their mean',()=>{
  const reach=.4
  assert.equal(streak(-.1,reach),0)
  assert.ok(streak(.05,reach)>streak(.3,reach))
  assert.equal(streak(reach+.01,reach),0)
  for(let d=0;d<=reach;d+=.02)for(const lines of [0,.5,1]){
    const s=streak(d,reach,1,lines),far=streak(d,reach,1,lines,1)
    assert.ok(s>=0&&s<=1)
    // Far off every line gives the same value: no pattern left to shimmer.
    assert.ok(Math.abs(far-streak(d,reach,1,.5,1))<1e-12)
  }
  // On a panel block at the heart of a streak: darker, a little warmer (less blue lost than red), never black.
  const rgb=streaked([.8,.8,.8],1)
  assert.ok(rgb.every(c=>c<.8&&c>.25))
  assert.ok(rgb[2]<=rgb[0])
})

test('B1235 edges: a box\'s nearest edge, a post\'s rim, worn bands of a few centimetres; posts and rails are metal',()=>{
  const size=[2,.45,.06] // a bench seat: long, deep, thin
  // On the top face (z is the thin axis here, y across): the edge is the nearer of the long sides.
  assert.ok(Math.abs(edgeDistance(1,[0,.4,.5],size)-.1*.45)<1e-9)
  assert.ok(Math.abs(edgeDistance(1,[.49,0,.5],size)-.01*2)<1e-9)
  assert.equal(edgeDistance(1,[.5,.5,.5],size),0)
  // A post's side: the distance to its top or bottom rim; its cap: to the rim round it.
  assert.ok(Math.abs(edgeDistance(2,[.5,.3,0],[.1,3,.1])-.2*3)<1e-9)
  assert.ok(Math.abs(edgeDistance(2,[.2,.5,0],[.1,3,.1])-.3*.1)<1e-9)
  assert.equal(edgeDistance(0,[0,0,0],[1,1,1]),Infinity)
  for(const s of [[.04,.04,2],[2,.45,.06],[3,3,3],[.1,3,.1]]){const w=edgeWidth(s);assert.ok(w>=EDGE.least&&w<=EDGE.most)}
  assert.ok(EDGE.most<=.04)
  assert.equal(metal(2,[.1,3,.1]),true)
  assert.equal(metal(1,[.04,.04,2]),true) // a rail
  assert.equal(metal(1,[2,.45,.06]),false) // a bench's seat
  assert.equal(metal(1,[.5,.5,1]),false) // a step, a kiosk
  // Painted metal goes darker at its edges, a worn edge lighter.
  assert.ok(EDGE.steel.every(c=>c<.25)&&EDGE.light>0&&EDGE.light<=.3)
})

test('B1234 wheel tracks: two per half carriageway as winter\'s slush tracks, slightly darker and smoother',()=>{
  const winter=readFileSync(new URL('../public/winter.js',import.meta.url),'utf8')
  // B891's slush tracks lay at these places; B1668 lays winter's in each lane by a car's gauge (wavering), and summer
  // keeps its own.
  assert.match(winter,/float dT=min\(abs\(lf-laneW\*\.5-wob\+gauge\),abs\(lf-laneW\*\.5-wob-gauge\)\)/)
  assert.deepEqual(TRACK.at,[.24,.72])
  assert.equal(track(.24),1);assert.equal(track(.72),1)
  assert.equal(track(0),0);assert.equal(track(.48),0);assert.equal(track(1),0)
  assert.ok(TRACK.dark>0&&TRACK.dark<=.1&&TRACK.rough>0&&TRACK.rough<=.25)
  assert.ok(KERB.light>0&&KERB.light<=.2&&KERB.from[1]<KERB.to[0])
})

test('B1234, B1235 the GLSL: tables from the rules, fine detail faded by the pixel, declarations up front only',()=>{
  assert.deepEqual(SURFACES,['wall','oldwall','thing','kit','road'])
  const head=fragmentHead('wall',STRIPS),body=fragment('wall',STRIPS)
  assert.match(head,new RegExp(`const vec4 wearSill\\[${STRIPS*2}\\]`))
  assert.match(head,new RegExp(`const vec4 wearKind\\[${KINDS.length}\\]`))
  assert.doesNotMatch(head,/varNoise|\{/) // the variety's noise comes after this head
  assert.match(body,/#ifdef USE_MAP/)
  assert.match(body,/fwidth\(wAlong\)/) // the streaks' lines fade far off
  assert.match(body,/smoothstep\(\.02,\.07,wPix\)/) // the corners too
  assert.match(body,/vGrime\.z/)
  assert.match(fragmentHead('oldwall',13),/const vec4 wearSill\[26\]/)
  assert.match(vertex('wall').head,/attribute vec3 wearAt;/)
  assert.match(vertex('thing').head,/attribute float wearShape;/)
  assert.match(fragment('thing'),/fwidth\(e\)/)
  assert.match(fragment('kit'),/p\.z-=\.5;/)
  assert.doesNotMatch(fragment('kit'),/steel=sz/) // facade parts only wear lighter
  assert.match(fragment('road'),/inPatch\(vMeet\.xy/)
  assert.match(fragment('road'),/roughnessFactor=max/)
  assert.throws(()=>fragment('nope'))
  assert.throws(()=>vertex('nope'))
})

test('B1234 worn() goes on top of varied(), before its lines and the wet, with a switch and its own program key',()=>{
  const m={onBeforeCompile(s){s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nVARIETY();WET();')},customProgramCacheKey:()=>'b1237buildingx'}
  worn(m,'wall',STRIPS)
  const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'HEAD;\n#include <roughnessmap_fragment>'}
  m.onBeforeCompile(s)
  assert.equal(m.customProgramCacheKey(),'b1234wallb1237buildingx')
  assert.equal(s.uniforms.uWearOn,wearOn)
  assert.ok(s.fragmentShader.indexOf('wearSill')<s.fragmentShader.indexOf('HEAD;'))
  assert.ok(s.fragmentShader.indexOf('if(uWearOn>.5)')<s.fragmentShader.indexOf('VARIETY();'))
  assert.match(s.vertexShader,/vWear=vec4\(wearAt/)
})

test('B1234, B1235 the shared wall, street-thing, facade-part and street materials wear, no new ones',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('facades.js'),/worn\(varied\(wetted\(grimy\(streetAtlas\(painted\)\),'building'\),'building'\),'wall',STRIPS\)/)
  assert.match(src('facade-walls.js'),/\['wearAt',3,/)
  assert.match(src('oldtown.js'),/'oldwall',rows\)/)
  assert.match(src('oldtown.js'),/setAttribute\('wearAt'/)
  assert.match(src('prims-art.js'),/worn\(grimed,'thing'\)/)
  assert.match(src('prims-art.js'),/setAttribute\('wearShape'/)
  assert.match(src('facade-kits.js'),/worn\(varied\(wetted\(grimy\(m\),'building'\),'building'\),'kit'\)/)
  assert.match(src('road-mesh.js'),/worn\(varied\(roadPaint,'road'\),'road'\)/)
})
