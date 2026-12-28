import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spots,fresh,brake,glow,facing,pool,pace,sluggish,far} from '../public/lamp-rules.js'
import {vehicles} from '../public/motion.js'

const run=(s,from,to,seconds,fps=60)=>{let on=false;for(let t=0;t<seconds;t+=1/fps)on=brake(s,from+(to-from)*t/seconds,1/fps);return on}
test('every vehicle one can drive has its lamps at its ends',()=>{
  for(const type of Object.keys(vehicles)){const s=spots[type],end=['Bike','Skate','Solo'].includes(type)?.4:.5;assert.ok(s,type);assert.ok(s.front[2]<-end&&s.rear[2]>end,type)}
})
test('the brake lamp shows real slowing and standing still, not coasting or speeding up',()=>{
  const s=fresh()
  assert.equal(run(s,0,14,4),false)
  assert.equal(run(s,14,14,2),false)
  assert.equal(run(s,14,11,3),false,'lifting off the throttle')
  assert.equal(run(s,11,3,1.2),true,'the brake')
  assert.equal(run(s,3,3,1),false)
  assert.equal(run(s,3,0,.5),true);assert.equal(run(s,0,0,2),true,'waiting at a light')
  assert.equal(run(s,0,6,2),false)
})
test('another player\'s speed arrives in steps and the lamp does not flicker',()=>{
  const s=fresh();for(let i=0;i<120;i++)brake(s,20,1/60)
  let flips=0,was=null,v=20
  for(let i=0;i<90;i++){if(i%6===0)v=Math.max(0,v-.6);const on=brake(s,v,1/60);if(i>20){if(was!==null&&on!==was)flips++;was=on}}
  assert.equal(was,true);assert.equal(flips,0)
})
test('night brings the pool of light, braking brightens the rear, a wreck is dark',()=>{
  const day=glow(0,false),night=glow(1,false)
  assert.equal(day.road,0);assert.ok(day.front>0&&night.front>day.front&&night.road===1)
  for(const n of [0,.5,1])assert.ok(glow(n,true).rear>glow(n,false).rear+.3)
  assert.equal(glow(1,false,2).other,0);assert.ok(glow(1,false,2).front>0)
  assert.deepEqual(Object.values(glow(1,true,3)).every(v=>v===0),true)
})
test('a lamp is seen from its own side and fades out far away; the pool fades at its edges',()=>{
  assert.ok(facing(1,10)===1&&facing(-.5,10)===0&&facing(1,far)===0&&facing(1,far-20)<1)
  for(const [x,y] of [[-1,.5],[1,.5],[0,0],[0,1]])assert.ok(pool(x,y)<.02,x+','+y)
  assert.ok(pool(.1,.35)>.4)
  let m=.016;for(let i=0;i<60;i++)m=pace(m,.2);assert.ok(m>sluggish);m=pace(.016,5);assert.ok(m<sluggish,'one long frame is no slow device')
})

// B1641: the pools of light on the ground light what they fall on and lie on it; the headlights' a patch of beam.
test('B1641 a car\'s headlight pool is a patch of beam in front of it, never a white sheet down the road',async()=>{
  const {BEAM,beamLevel,GRID,corner,FALL}=await import('../public/lamp-rules.js')
  assert.ok(BEAM.long<30&&BEAM.wide<17&&BEAM.smallLong<16&&BEAM.smallWide<8,'shorter and narrower than B1225')
  assert.ok(BEAM.level<.55&&BEAM.rear<.5)
  assert.ok(FALL>1.7,'falls off sooner towards its far end')
  assert.ok(pool(0,.9)<pool(0,.5)*.35)
  assert.equal(beamLevel(1,0),1)
  assert.ok(Math.abs(beamLevel(1,1)-BEAM.snow)<1e-12&&BEAM.snow<1)
  // The grid's corners span the quad.
  assert.deepEqual(corner(0,0),[-.5,-.5]);assert.deepEqual(corner(GRID,GRID),[.5,.5])
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const lamps=src('lamps.js')
  // Multiplied (dst × (1 + pool)), so it can at most double what is there; no more 4 pixels' depth slope.
  assert.match(lamps,/blendSrc:T\.DstColorFactor,blendDst:T\.OneFactor/)
  assert.match(lamps,/polygonOffsetFactor:-1,/)
  assert.doesNotMatch(lamps,/polygonOffsetFactor:-4/)
  assert.match(lamps,/new T\.PlaneGeometry\(1,1,GRID,GRID\)/)
  assert.match(lamps,/registerEffects\(mesh,\.\.\.lies\)/)
  assert.match(lamps,/laid\.put\(m\.elements,rise\(m,undefined,keep\),\.13\/m\.elements\[9\],/)
  assert.match(src('night.js'),/rest\(m,undefined,lay\.keep\),add=\.14\/m\.elements\[9\]/)
})

// B1643: a pool's grid corners alone let a pavement on its kerb's lift between them rise through the pool, and the
// unlit pavement showed as a long dark wedge up to the sign standing on it. Each cell now rides over its highest ground.
test('B1643 a pool lies over every bit of ground in its cells, so a kerb\'s lift between its corners never hides it',async()=>{
  const {GRID,COVER,samples,overGround:cover}=await import('../public/lamp-rules.js')
  const T=await import('../public/vendor/three.module.min.js')
  // The surface three.js draws: the grid's own triangles, corner (i,j) at local (i/GRID-.5, j/GRID-.5).
  const geo=new T.PlaneGeometry(1,1,GRID,GRID),pos=geo.attributes.position.array,idx=geo.index.array
  const cornerOf=v=>[Math.round((pos[v*3]+.5)*GRID),Math.round((pos[v*3+1]+.5)*GRID)]
  function drawn(r,x,y){
    for(let k=0;k<idx.length;k+=3){
      const [a,b,c]=[idx[k],idx[k+1],idx[k+2]].map(v=>[pos[v*3],pos[v*3+1],r[cornerOf(v)[1]*(GRID+1)+cornerOf(v)[0]]])
      const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),l1=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d
      const l2=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,l3=1-l1-l2
      if(l1>-1e-9&&l2>-1e-9&&l3>-1e-9)return l1*a[2]+l2*b[2]+l3*c[2]
    }
    throw Error('outside '+x+','+y)
  }
  const lattice=(su,sv,f)=>{const W=GRID*su+1,H=GRID*sv+1,r=[];for(let q=0;q<H;q++)for(let p=0;p<W;p++)r.push(f(p/(W-1)-.5,q/(H-1)-.5));return r}
  const over=(su,sv,f,r)=>{const W=GRID*su+1,H=GRID*sv+1;let low=Infinity;for(let q=0;q<H;q++)for(let p=0;p<W;p++){const x=p/(W-1)-.5,y=q/(H-1)-.5;low=Math.min(low,drawn(r,x,y)-f(x,y))}return low}
  // A street lamp's 15 m pool: 4 samples a 5 m cell; a car's 20 x 10 m beam: 6 along, 3 across; never 0, capped.
  assert.equal(samples(15),4);assert.equal(samples(20),6);assert.equal(samples(10),3);assert.equal(samples(.5),1);assert.equal(samples(500),COVER.most)
  // Flat and evenly sloping ground: the corners stay where the ground is.
  for(const f of [()=>0,(x,y)=>.3*x-.2*y+1]){
    const r=cover(lattice(4,4,f),4,4)
    for(let j=0;j<=GRID;j++)for(let i=0;i<=GRID;i++)assert.ok(Math.abs(r[j*(GRID+1)+i]-f(i/GRID-.5,j/GRID-.5))<1e-9)
  }
  // Toompuiestee: a pavement on its kerb's lift (.14 m, 2 m wide of 15) runs between corners on the plaza and the road.
  // Laid by its corners alone the pool sank under it; covered, it lies on or over every sample of it.
  const kerb=(x,y)=>Math.abs(x*15-1.3)<1?.14:0
  const corners=lattice(4,4,kerb).filter((_,n)=>n%(GRID*4+1)%4===0&&Math.floor(n/(GRID*4+1))%4===0)
  assert.ok(over(4,4,kerb,corners)<-.1,'the corners alone leave the lifted pavement over the pool')
  const r=cover(lattice(4,4,kerb),4,4)
  assert.ok(over(4,4,kerb,r)>=-1e-9,'covered: never under a sample')
  assert.ok(Math.max(...r)<=.14+1e-9,'and no higher than the lift')
  // A wall or a deck in a cell is another level, not a bump: the pool rises at most COVER.cap for it.
  const wall=(x,y)=>x>.3&&x<.35?3:0
  assert.ok(Math.max(...cover(lattice(4,4,wall),4,4))<=COVER.cap+1e-9)
  // A beam's lattice (6 along x, 3 across) over a bumpy street is covered too.
  const bumps=(x,y)=>.05*Math.sin(x*17)+.14*(Math.abs(y*10-2)<.8)
  assert.ok(over(6,3,bumps,cover(lattice(6,3,bumps),6,3))>=-1e-9)
  const src=readFileSync(new URL('../public/lamps.js',import.meta.url),'utf8')
  assert.match(src,/r=overGround\(rises,su,sv,/)
})

test('B1837: a dark beam is passed over in the shader, and stays in the scene however slow the frames get',async()=>{
  const {ShaderChunk}=await import('../public/vendor/three.module.min.js'),{darkSpot}=await import('../public/lamp-rules.js'),{readFile}=await import('node:fs/promises')
  const was=ShaderChunk.lights_fragment_begin,s=darkSpot(was.replaceAll('if ( directLight.visible ) RE_Direct','RE_Direct'))
  const spot=s.slice(s.indexOf('getSpotLightInfo('),s.indexOf('DirectionalLight directionalLight;'))
  assert.match(spot,/if \( directLight\.visible \) RE_Direct\(/)
  assert.equal(s.split('if ( directLight.visible ) RE_Direct(').length,2,'the spot light only')
  assert.throws(()=>darkSpot('void main(){}'))
  const code=await readFile(new URL('../public/lamps.js',import.meta.url),'utf8')
  assert.doesNotMatch(code,/beam\.removeFromParent|beam=null;|variant\(/,'taking a light away rebuilds every lit material')
})
test('B1982: what drives near the camera or the player, and the rest, each in one of the two lists',async()=>{
  const {split,CLOSE}=await import('../public/lamp-rules.js'),at=(x,z,me)=>({pos:{x,z},me}),near=[],rest=[]
  const list=[at(0,0),at(CLOSE-1,0),at(CLOSE+1,0),at(500,CLOSE-1),at(500,-CLOSE-1),at(900,900,true),at(0,-CLOSE-1)]
  split(list,{x:0,z:0},{x:500,z:0},near,rest)
  assert.deepEqual(near.map(v=>list.indexOf(v)),[0,1,3,5]);assert.deepEqual(rest.map(v=>list.indexOf(v)),[2,4,6])
  // Nobody of the short list's users looks further than CLOSE less a cut's metres.
  const {far:puffs}=await import('../public/puffs-rules.js'),{detailRange}=await import('../public/parts-rules.js')
  assert.ok(puffs+6<CLOSE&&detailRange(4000,20)+8+6<CLOSE)
})
