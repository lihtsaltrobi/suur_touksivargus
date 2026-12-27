// B1837: what the lower graphics tiers leave out or do less often to spare the processor (lod-rules.js, shadow-rules.js,
// freeze.js listed(), tiny.js). On tiers 0 and 1 only what cannot be seen (B1982).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {span,tiny,tinyPx,castLeast,LAYERS,layerOf,layerRange,rests,REST,RESTFAR,RESTS,promptEvery} from '../public/lod-rules.js'
import {keptFor,renew,kitsCast,farCarsCast,near,cascadesFor} from '../public/shadow-rules.js'
import {begin,end,casting} from '../public/tiny.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
test('the two best tiers leave nothing out',()=>{
  for(const level of [0,1]){
    assert.equal(tinyPx(level),0);assert.equal(castLeast(level),0);assert.ok(keptFor(level).every<keptFor(2).every&&keptFor(level).stride<keptFor(2).stride)
    assert.ok(kitsCast(level)&&farCarsCast(level))
    for(const list of Object.values(LAYERS))assert.equal(layerRange(list,level),Infinity)
  }
})
test('each lower tier leaves out as much as the one above or more',()=>{
  for(let l=1;l<5;l++){
    assert.ok(tinyPx(l)>=tinyPx(l-1)&&castLeast(l)>=castLeast(l-1))
    for(const list of Object.values(LAYERS))assert.ok(list.length===5&&layerRange(list,l)<=layerRange(list,l-1)&&layerRange(list,l)>=70)
  }
})
test('a thing goes at a few pixels and comes back a little nearer, so it never flickers at the edge',()=>{
  const per=span(1,1,720,59),px=tinyPx(4),gone=[...Array(4000)].map((_,i)=>10+i/10).find(d=>tiny(.3,d,per,px,false)),back=[...Array(4000)].map((_,i)=>10+i/10).find(d=>tiny(.3,d,per,px,true))
  assert.ok(gone>back+5,gone+' '+back)
  // A hand's or a bag's width stays to some 70 m on a 720 px picture, a car or a person far past the fog.
  assert.ok(back>70);assert.equal(tiny(2,300,per,px),false)
})
test('names of the tile layers: the street name plates of any tile, not the shop signs',()=>{
  assert.equal(layerOf('Plakatid'),LAYERS.Plakatid);assert.ok(layerOf('street12,5signs'));assert.equal(layerOf('shop signs'),null);assert.equal(layerOf('Valgusfoorid'),null)
})
test('traffic rests on every tier, only out of the picture, away from the player and shorter than a step may be',()=>{
  const far=(RESTFAR+1)**2
  for(let l=0;l<5;l++){assert.ok(rests(l,true,far,1/60),'tier '+l);assert.ok(REST[l]<.1&&promptEvery(l)<90)}
  assert.equal(rests(0,true,far,1/25),true);assert.equal(rests(0,true,far,2/25),false);assert.equal(rests(0,true,far,4/60),true);assert.equal(rests(0,true,far,5/60),false,'every fifth frame of 60, every second of 25')
  // B1982: with a picture's work over several frames they come 0.05 to 0.07 s apart: every second one is left out.
  for(const gap of [.045,.05,.066]){assert.equal(rests(0,true,far,gap,0,true),true);assert.equal(rests(0,true,far,gap*2,1,true),false)}
  assert.equal(rests(0,false,far,.05,0,true),false,'one in the picture never waits');assert.equal(rests(0,true,100,.05,0,true),false)
  assert.ok(promptEvery(0,true)<90)
  // B1982: at a car's speed, forwards or back, half as often on a slow computer; never otherwise.
  assert.ok(promptEvery(0,true,20)>150&&promptEvery(0,true,-20)>150&&promptEvery(0,true,20)<200);assert.ok(promptEvery(0,true,5)<90);assert.equal(promptEvery(0,false,20),50)
  assert.equal(rests(4,true,far,0,RESTS),false,'never for ever on a clock that stands')
  for(const [unseen,d2,since] of [[false,far,.02],[undefined,far,.02],[true,100,.02],[true,far,REST[4]],[true,far,-1]])assert.equal(rests(4,unseen,d2,since),false)
})
test('the still part of the near shadow map is drawn anew after its frames, its metres or a turn of the sun',()=>{
  const k=keptFor(4),way={x:0,y:1,z:0},at={x:0,y:0,z:0},last={at,way,frame:8}
  assert.equal(renew(k,11,null,{at,way}),true);assert.equal(renew(k,11,last,{at,way}),false)
  assert.equal(renew(k,8+k.every,last,{at,way}),true);assert.equal(renew(k,7,last,{at,way}),true)
  assert.equal(renew(k,11,last,{at:{x:k.stride+.1,y:0,z:0},way}),true)
  assert.equal(renew(k,11,last,{at,way:{x:Math.sin(.01),y:Math.cos(.01),z:0}}),true)
  // B1982: by its time alone it comes in a frame in which no further map is due, a few frames late at the most.
  for(const tier of [0,4])for(let from=0;from<4;from++){
    const q=keptFor(tier);let prev={at,way,frame:from}
    for(let f=from+1;f<from+60;f++)if(renew(q,f,prev,{at,way})){assert.equal(f%4,0);assert.ok(f-prev.frame<q.every+4);prev={at,way,frame:f};for(const c of cascadesFor(tier).slice(1))assert.notEqual((f+c.phase)%c.every,0)}
  }
  assert.ok(k.stride<near.reach*.1,'the map still holds what is round the player')
})
test('the frustum asks for the size only while the picture is drawn, and never drops what glows',()=>{
  const cam=new T.PerspectiveCamera(59,16/9,.1,1000);cam.updateMatrixWorld()
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const ball=(r,z,material=new T.MeshStandardMaterial())=>{const m=new T.Mesh(new T.SphereGeometry(r),material);m.position.z=-z;m.updateMatrixWorld();return m}
  const small=ball(.2,200),lamp=ball(.2,200,new T.MeshStandardMaterial({emissive:0xffffff})),big=ball(2,200)
  assert.equal(view.intersectsObject(small),true)
  begin(4,cam,720)
  try{assert.equal(view.intersectsObject(small),false);assert.equal(view.intersectsObject(lamp),true);assert.equal(view.intersectsObject(big),true)
    casting(4,()=>{assert.equal(view.intersectsObject(small),false);assert.equal(view.intersectsObject(big),true)})
  }finally{end()}
  assert.equal(view.intersectsObject(small),true)
  begin(0,cam,720);assert.equal(view.intersectsObject(small),true);end()
})
test('the prompts are looked for at once after a key',()=>{
  assert.match(src('game.js'),/runKey=e=>\{G\.promptAt=0/)
})
