// B1617: the other advert sites (ad-sites-rules.js): city-light boxes, shelter panels, advertising columns, a big screen
// at a busy junction, adverts on blank gable ends and blade signs over shops. Pure rules on the shipped tiles.
import test from 'node:test'
import assert from 'node:assert/strict'
import {sites,kinds,TALL,WIDE,central} from '../public/ad-sites-rules.js'
import {blankEnds,blankPlan,oldTown} from '../public/gable-rules.js'
import {ads,tall,tagsOf,squareOf,screenAd,slotOf,SCREEN,FRAMES,cycleOf,pick} from '../public/ads-rules.js'
import {cellUv,tallUv,cols,rows,tallCols,tallRows} from '../public/ads-art.js'
import {architecture} from '../public/facades.js'
import {labelsAt} from '../public/areas.js'
import {smoothWays} from '../public/smooth-rules.js'
import {pushApart} from '../public/road-joins.js'
import {clearVerge} from '../public/clearings.js'
import {distance,inside} from '../public/shapes.js'
import {project} from '../public/projection.js'
import {data,bundled} from '../server/geo.mjs'
import {words} from './helpers/real-names.mjs'

// A house as city.js makes it: bounds, the general look and its blank ends (facades.js draws them, flat roof here).
function house(line,h){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),face={y:0,...architecture(line,h,null)}
  const blank=blankPlan(line,h,{style:face.style}).walls.map(([a,b])=>({a,b,low:0,high:h}))
  if(blank.length&&!face.shop&&!face.church)face.blank=blank
  return {line,h,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),face}
}
// A shipped tile, its streets joined as city.js does it, its houses standing.
async function tileAt(i,j){
  const tile=await data('tile',i,j),joined=pushApart(smoothWays([...tile.ways,...tile.reach||[]])),n=tile.ways.length
  return {x:i*300,z:j*300,ways:joined.ways.slice(0,n),reach:joined.ways.slice(n),rails:tile.rails||[],stops:tile.stops||[],
    areas:tile.areas||[],sea:tile.sea||[],ponds:tile.ponds||[],solids:(tile.blocks||[]).filter(b=>b.line?.length>3&&b.h>2).map(b=>house(b.line,b.h)),
    rides:[],things:[],posts:[],platforms:[],signals:[],crossWalks:[],plates:[],height:()=>0}
}
const tagsAt=t=>(x,z)=>tagsOf(labelsAt(t.areas,x,z))
const run=t=>sites(t,{clearVerge,distance,inside,tagsAt:tagsAt(t)})
const spot=ll=>{const [x,z]=project(ll);return [Math.round(x/300),Math.round(z/300)]}
// Vabaduse väljak (Kesklinn by the Old Town), Kalamaja, Lasnamäe, Mustamäe.
const places={kesklinn:spot([24.7470,59.4335]),kalamaja:spot([24.7330,59.4460]),lasnamae:spot([24.8350,59.4370]),mustamae:spot([24.6900,59.4060])}
const tiles={}
for(const [name,[i,j]] of Object.entries(places))if(bundled(i,j))tiles[name]=await tileAt(i,j)
const kerb=w=>w/2+(w>=6?2:0)

test('the sites of a tile are the same every time, whatever else was built before',()=>{
  assert.ok(Object.keys(tiles).length>=3,'tiles: '+Object.keys(tiles))
  for(const [name,t] of Object.entries(tiles)){
    const a=run(t),b=run({...t,solids:[...t.solids]})
    assert.deepEqual(b.map(s=>[s.kind,s.x,s.z,s.id]),a.map(s=>[s.kind,s.x,s.z,s.id]),name)
  }
})

test('the mix follows the place: columns only in the centres, painted gables and lit boxes in town',()=>{
  const count={}
  for(const [name,t] of Object.entries(tiles)){
    const list=run(t),by={}
    for(const s of list)by[s.kind]=(by[s.kind]||0)+1
    count[name]=by
    for(const [kind,n] of Object.entries(by))assert.ok(n<=(kinds[kind].most??Infinity),name+' '+kind+' '+n)
    for(const s of list.filter(s=>s.kind==='column'))assert.ok(central(tagsAt(t)(s.x,s.z),s.x,s.z),name)
  }
  console.log(JSON.stringify(count))
  const all=Object.values(count)
  assert.ok(all.reduce((n,c)=>n+(c.light||0),0)>=6,'city-light boxes')
  assert.ok((count.kesklinn?.column||0)+(count.kalamaja?.column||0)>=1,'a column in the centre')
  assert.ok(!count.lasnamae?.column&&!count.mustamae?.column,'no columns in the bedroom districts')
  assert.ok(all.reduce((n,c)=>n+(c.gable||0),0)>=1,'gable adverts')
  // Nothing in the country.
  const country={x:0,z:0,ways:[{line:[[-140,0],[140,0]],width:7}],reach:[],rails:[],stops:[],areas:[],solids:[],rides:[],things:[],posts:[],platforms:[],signals:[],crossWalks:[],height:()=>0}
  assert.equal(sites({...country,x:30000},{clearVerge,distance,inside,tagsAt:()=>['country']}).length,0)
})

test('every site keeps 2 m past the kerb, off houses, crossings and the boards, apart from its own kind',()=>{
  let n=0
  for(const [name,t] of Object.entries(tiles)){
    const list=run(t)
    for(const s of list){
      if(!['light','column'].includes(s.kind))continue
      n++
      // The drum's rim, or the box's corners.
      const points=s.kind==='column'?[...Array(16)].map((_,k)=>[s.x+Math.cos(k*Math.PI/8)*s.r,s.z+Math.sin(k*Math.PI/8)*s.r]):
        [-1,1].flatMap(u=>[-1,1].map(v=>[s.x+u*Math.cos(s.a)*(s.w/2+.1)+v*Math.sin(s.a)*.11,s.z-u*Math.sin(s.a)*(s.w/2+.1)+v*Math.cos(s.a)*.11]))
      for(const w of [...t.ways,...t.reach])if(w.width>=4)for(const [x,z] of points)assert.ok(distance(w.line,x,z)>=kerb(w.width)+2-.05,name+' '+s.kind+' by a '+w.width+' m street')
      assert.ok(!t.solids.some(b=>inside(b,s.x,s.z,1.35)),name+' '+s.kind+' by a house')
      for(const o of list)if(o!==s&&o.kind===s.kind)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>=kinds[s.kind].apart,name+' '+s.kind+' apart')
    }
  }
  assert.ok(n>=6,'checked '+n)
  // And with the crossings, posts and boards of a made-up street: none stands near them.
  const t={...tiles.kesklinn||Object.values(tiles)[0]}
  const before=run(t).filter(s=>s.kind==='light')
  assert.ok(before.length)
  const s=before[0]
  t.crossWalks=[{x:s.x,z:s.z,hw:3.5}];t.ads=[{x:s.x+2,z:s.z,id:0,big:false}]
  assert.ok(!run(t).some(o=>Math.hypot(o.x-s.x,o.z-s.z)<9.5))
})

test('neighbouring sites show different adverts, the notices only on columns',()=>{
  for(const [name,t] of Object.entries(tiles)){
    const list=run(t)
    for(const s of list){
      for(const o of list)if(o!==s&&Math.hypot(o.x-s.x,o.z-s.z)<40&&!s.cycle&&!o.cycle)assert.notEqual(o.id,s.id,name+' '+s.kind+'/'+o.kind)
      const q=ads[s.id]
      if(s.tall)assert.ok(q.tall,name+' upright '+q.brand)
      if(q.on)assert.ok(q.on.includes(s.kind),q.brand+' on '+s.kind)
      for(const id of s.ids||[])if(ads[id].on)assert.ok(ads[id].on.includes('column'))
      if(s.ids)assert.equal(new Set(s.ids).size,4)
    }
  }
  // Every upright advert can turn up on a column somewhere in the centre.
  const seen=new Set()
  for(let k=0;k<4000;k++){const q=pick(k*7.3,k*-3.1,['tallinn','kesklinn','vanalinn'],'column',true);if(q)seen.add(q.id)}
  assert.ok(seen.size>=tall.length-2,seen.size+' of '+tall.length)
  assert.ok(!pick(1,2,['tallinn'],'light',true,tall.filter(q=>!q.on).map(q=>q.id)),'the notices never go in a lit box')
})

test('new adverts: many topics, made up, on the atlas both ways',()=>{
  for(const brand of ['Laenupank','Õnneratas Kasiino','Nurrumaja Kassikohvik','Kadunud kass Nurri','Hambahaldjas','Kapimaailm','Raadio Ritsikas','Vuhh','Kiluprints','Leiliilm','Talendilaat','Kapsakarneval','Signaalisiil'])
    assert.ok(ads.some(q=>q.brand===brand),brand)
  assert.equal(ads.find(q=>q.brand==='Laenupank').line,'Raha kohe, mure hiljem')
  for(const q of ads)for(const text of [q.brand,q.line,q.small])assert.ok(!words.test(text),q.brand+': '+text)
  assert.match(ads.find(q=>q.jingle).small,/18\+/)
  assert.ok(tall.length<=tallCols*tallRows&&ads.length<=cols*rows)
  // No two cells overlap and all lie in the texture.
  const boxes=[...ads.map(q=>cellUv(q.id)),...tall.map(q=>tallUv(q.tallId))]
  for(const [u0,v0,u1,v1] of boxes)assert.ok(u0>=0&&v0>=0&&u1<=1&&v1<=1&&u1>u0&&v1>v0)
  for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
    const p=boxes[a],q=boxes[b]
    assert.ok(p[2]<=q[0]||q[2]<=p[0]||p[3]<=q[1]||q[3]<=p[1],'cells '+a+' and '+b+' overlap')
  }
  // Upright cells are as tall as the pictures they go on.
  const [u0,v0,u1,v1]=tallUv(0);assert.ok(Math.abs((v1-v0)*4096/((u1-u0)*2048)-TALL)<.05)
  const [a0,b0,a1,b1]=cellUv(0);assert.ok(Math.abs((a1-a0)*2048/((b1-b0)*4096)-WIDE)<.1)
})

test('the screens change advert every few seconds of the shared clock, all in step',()=>{
  const ids=cycleOf(500,-300,['tallinn','kesklinn'])
  assert.equal(ids.length,FRAMES);assert.equal(new Set(ids).size,FRAMES)
  assert.deepEqual(cycleOf(500,-300,['tallinn','kesklinn']),ids)
  const a={cycle:ids,phase:0},b={cycle:ids,phase:1}
  // The same advert for the whole slot, the next one after it, round in FRAMES slots.
  assert.equal(screenAd(a,0),ids[0]);assert.equal(screenAd(a,SCREEN-.01),ids[0]);assert.equal(screenAd(a,SCREEN),ids[1])
  assert.equal(screenAd(a,SCREEN*FRAMES),ids[0]);assert.equal(screenAd(b,0),ids[1])
  assert.deepEqual([0,1,2,3].map(k=>screenAd(a,k*SCREEN+3)).sort(),[...ids].sort())
  // The shader's sum (ads.js): mod(slot + phase, FRAMES) of the slot night.js hands it.
  for(let s=0;s<200;s+=1.7)assert.equal(ids[(slotOf(s)+1)%FRAMES],screenAd(b,s))
  // Half the screens sing the casino's song.
  let casino=0
  for(let k=0;k<200;k++)if(cycleOf(k*37,k*-53,['tallinn']).some(id=>ads[id].jingle))casino++
  assert.ok(casino>70&&casino<160,'casino on '+casino)
})

test('a screen stands back from the corner of a busy junction among shops, never over a carriageway',()=>{
  const road=(line,w=14)=>({line,width:w,noise:72})
  // Two main roads crossing with shops round the corner, on the first tile east whose hash allows a screen.
  const tileAt=k=>{
    const X=k*300,shop=(x,z)=>({line:[[x,z],[x+8,z],[x+8,z+8],[x,z+8],[x,z]],h:12,minX:x,maxX:x+8,minZ:z,maxZ:z+8,face:{y:0,style:1,shop:true}})
    return {x:X,z:0,ways:[road([[X-140,40],[X+140,40]]),road([[X+60,-140],[X+60,140]])],reach:[],rails:[],stops:[],areas:[],
      solids:[...Array(6)].map((_,n)=>shop(X+90+n*10,70)),rides:[],things:[],posts:[],platforms:[],crossWalks:[],height:()=>0,
      signals:[{x:X+60,z:40,lead:'main',cross:'arterial',box:10,arms:[],roads:[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dz])=>({dx,dz,width:14}))}]}
  }
  const opts={clearVerge,distance,inside,tagsAt:()=>['tallinn','kesklinn']}
  const found=[...Array(12)].map((_,k)=>sites(tileAt(k),opts).find(s=>s.kind==='screen'))
  const n=found.filter(Boolean).length
  assert.ok(n>=3&&n<=11,'screens on '+n+' of 12 such tiles')
  const k=found.findIndex(Boolean),t=tileAt(k),screen=found[k]
  for(const w of t.ways){
    assert.ok(distance(w.line,screen.x,screen.z)>=kerb(14)+3,'mast')
    for(const u of [-1,1]){const x=screen.x+u*Math.cos(screen.a)*screen.w/2,z=screen.z-u*Math.sin(screen.a)*screen.w/2;assert.ok(distance(w.line,x,z)>=kerb(14)+1,'picture')}
  }
  assert.ok(!t.solids.some(b=>inside(b,screen.x,screen.z,1)))
  // It faces the junction.
  assert.ok(Math.sin(screen.a)*(t.signals[0].x-screen.x)+Math.cos(screen.a)*(40-screen.z)>0)
  // A quiet crossing gets none, nor a busy one without shops.
  const quiet=tileAt(k);quiet.signals[0].lead=quiet.signals[0].cross='street'
  assert.ok(!sites(quiet,opts).some(s=>s.kind==='screen'))
  const bare=tileAt(k);bare.solids=[]
  assert.ok(!sites(bare,opts).some(s=>s.kind==='screen'))
})

test('wall adverts only on blank ends of long blocks, never in the Old Town, never over windows',()=>{
  const block=(x,z,w,l)=>[[x,z],[x+w,z],[x+w,z+l],[x,z+l],[x,z]]
  // A 12 by 60 m block of flats: its two short ends may be blank, its long walls never.
  let ends=0
  for(let k=0;k<40;k++){
    const e=blankEnds(block(3000+k*97,2000,12,60),15,{style:5})
    for(const i of e)assert.ok(i===0||i===2,'an end, not a long side')
    ends+=e.length
  }
  assert.ok(ends>20&&ends<70,'blank ends '+ends+' of 80')
  // Not low, not a square plan, not wooden or glass, not in the Old Town, not an odd plan.
  const any=(line,h,look)=>[...Array(30)].some((_,k)=>blankEnds(line.map(([x,z])=>[x+k*53,z]),h,look).length)
  assert.ok(!any(block(3000,2000,12,60),6,{style:5}),'low')
  assert.ok(!any(block(3000,2000,20,24),15,{style:5}),'square')
  assert.ok(!any(block(3000,2000,12,60),15,{style:8}),'wooden')
  assert.ok(!any(block(3000,2000,12,60),15,{style:4}),'glass')
  assert.ok(!any(block(3000,2000,12,60),15,{type:'woodhouse'}),'a wooden house type')
  assert.ok(any(block(3000,2000,12,60),15,{type:'panel9'}),'a panel block')
  assert.ok(oldTown(640,-90))
  // The end of each wing of a U-shaped block, never the inner end of its yard; a point along an end changes nothing.
  const U=[[0,0],[40,0],[40,52],[28,52],[28,12],[12,12],[12,52],[0,52],[0,0]]
  let wings=0
  for(let k=0;k<40;k++){
    const X=3000+k*97,Z=2000+k*31
    for(const [a,b] of blankPlan(U.map(([x,z])=>[x+X,z+Z]),15,{style:5}).walls){
      assert.ok(Math.abs(a[1]-Z-52)<.01&&Math.abs(b[1]-Z-52)<.01,'a wing end, not the yard: '+[a,b].join(' '))
      wings++
    }
  }
  assert.ok(wings>15,'wing ends '+wings)
  assert.equal(blankEnds([[3000,2000],[3006,2000],[3012,2000],[3012,2060],[3000,2060],[3000,2000]],15,{style:5}).filter(i=>i<2).length%2,0,'both edges of a split end, or neither')
  assert.equal(blankEnds(block(620,-120,12,60),15,{style:5}).length,0,'Old Town')
  // On the tiles every gable advert lies on a blank end, inside it, under the eaves and over the ground floor.
  let n=0
  for(const [name,t] of Object.entries(tiles))for(const s of run(t).filter(s=>s.kind==='gable')){
    n++
    const b=t.solids.find(b=>b.face?.blank?.some(e=>Math.abs((e.a[0]+e.b[0])/2-s.x+s.nx*.06)<.01&&Math.abs((e.a[1]+e.b[1])/2-s.z+s.nz*.06)<.01))
    assert.ok(b,name+' gable on a blank end')
    const e=b.face.blank.find(e=>Math.abs((e.a[0]+e.b[0])/2-s.x+s.nx*.06)<.01)
    assert.ok(s.w<=s.wall*.86&&s.y>=e.low+kinds.gable.base-1e-9&&s.y+s.h<=e.high-kinds.gable.top+1e-9,name)
    assert.ok(Math.abs(s.h-(s.tall?s.w*TALL:s.w/WIDE))<1e-9)
  }
  assert.ok(n>=1,'gables checked '+n)
})

test('the casino sings once as its advert comes up on a screen near by, never far off',async()=>{
  const {JINGLE,jingleLevel,singing}=await import('../public/ads-rules.js')
  const casino=ads.find(q=>q.jingle).id,other=ads.find(q=>!q.jingle).id
  const screen={cycle:[other,casino,other,other],phase:0}
  // Its slot is the second: from SCREEN to 2 × SCREEN seconds, it sings in the first two of them, once.
  assert.ok(!singing(screen,1,-1));assert.ok(singing(screen,SCREEN+.5,-1));assert.ok(!singing(screen,SCREEN+.5,1))
  assert.ok(!singing(screen,SCREEN+3,-1),'not when one comes by halfway through')
  assert.ok(singing(screen,SCREEN*(FRAMES+1)+.2,1),'again the next round')
  assert.equal(jingleLevel(JINGLE.reach),0);assert.equal(jingleLevel(5),1);assert.ok(jingleLevel(30)>0&&jingleLevel(30)<1)
  assert.ok(JINGLE.notes.at(-1)[1]+JINGLE.notes.at(-1)[2]<2.5,'a short jingle')
})
