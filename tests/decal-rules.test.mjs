// B1240: decals on the ground, on walls and on lamp posts (decal-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {hash,GRID,SIZE,TAGS,KINDS,layout,cellOf,uvOf,WALLS,wallRate,tagsAllowed,chance,MOST,FADE,fade,look,tints,clear,around,
  groundSpots,wallSpots,wallsOf,wallKind,windowed,SILL,planOf,postSpots,groundQuad,wallQuad,postQuads,SLOT,OFF} from '../public/decal-rules.js'
import {words} from './helpers/real-names.mjs'
import {inOldTown} from '../public/oldtown-rules.js'

const city=(...q)=>['tallinn',...q]
const KOPLI=city('pohja','kopli'),KALAMAJA=city('pohja','kalamaja'),KESKLINN=city('kesklinn'),VANALINN=city('kesklinn','vanalinn')

// A small world: houses as axis boxes, streets as lines with a width, zebras as points on a street.
function world({houses=[],streets=[],zebras=[],tags=KOPLI,water=()=>false,deck=()=>false}={}){
  const seg=(l,x,z)=>{let b=Infinity;for(let i=1;i<l.length;i++){const [a,c]=l[i-1],dx=l[i][0]-a,dz=l[i][1]-c,f=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)));b=Math.min(b,Math.hypot(x-a-dx*f,z-c-dz*f))}return b}
  return {
    tags:typeof tags==='function'?tags:()=>tags,
    house:(x,z,r)=>houses.some(([x0,z0,x1,z1])=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r),
    street:(x,z,r)=>streets.some(s=>seg(s.line,x,z)<s.width/2+r),
    marked:(x,z,r)=>streets.some(s=>s.width>=6&&seg(s.line,x,z)<s.width/2+r),
    zebra:(x,z,r)=>zebras.some(q=>Math.hypot(q.x-x,q.z-z)<r+q.width/2),
    water,deck
  }
}
const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]]
const inBox=list=>(x,z)=>list.some(([x0,z0,x1,z1])=>x>x0&&x<x1&&z>z0&&z<z1)

test('one small atlas: every picture in the 8 × 8 grid, none over another, a tag twice as wide as high',()=>{
  assert.equal(SIZE,1024)
  const used=new Set()
  for(const c of layout){
    assert.ok(c.col>=0&&c.row>=0&&c.col+c.w<=GRID&&c.row+c.h<=GRID,c.kind)
    for(let r=c.row;r<c.row+c.h;r++)for(let k=c.col;k<c.col+c.w;k++){assert.ok(!used.has(r+','+k),c.kind+' overlaps');used.add(r+','+k)}
  }
  for(const [kind,{n}] of Object.entries(KINDS))for(let i=0;i<n;i++){
    assert.ok(cellOf(kind,i),kind+i)
    const [u0,v0,u1,v1]=uvOf(kind,i)
    assert.ok(u0>0&&v0>0&&u1<1&&v1<1&&u1>u0&&v1>v0,kind+i)
  }
  const t=cellOf('tag',0);assert.equal(t.w,2*t.h)
  assert.ok(TAGS.length>=10&&TAGS.length<=16,TAGS.length+' tags')
})

test('the tags are made up: nonsense letters, no real brand, party or name, nothing offensive',()=>{
  const slurs=/NAZI|HEIL|SIEG|KKK|ACAB|1488|88|SS|FUCK|SHIT|CUNT|NIG|NEG|FAG|PEDE|PUTS|TÜRA|TURA|PERSE|LITS|HUI|HUJ|BLJ|JUDE|KIKE|DICK|COCK|SLUT|WHORE|ZOG|RAPE/
  const seen=new Set()
  for(const {text,style} of TAGS){
    assert.match(text,/^[A-Z]{3,5}$/)
    assert.ok(!words.test(text),text+' is a real name')
    assert.ok(!slurs.test(text),text+' reads as something offensive')
    assert.ok(['bubble','block','hand'].includes(style))
    assert.ok(!seen.has(text));seen.add(text)
  }
})

test('tags by district: Kopli and Kalamaja the most, the centre less, Nõmme little, the Old Town none at all',()=>{
  for(const kind of WALLS){
    assert.equal(wallRate(kind,VANALINN),0,kind+' in the Old Town')
    assert.ok(wallRate(kind,KOPLI)>=wallRate(kind,KESKLINN),kind)
  }
  assert.ok(wallRate('home',KOPLI)>3*wallRate('home',KESKLINN))
  assert.ok(wallRate('home',KALAMAJA)>wallRate('home',city('pohja')))
  assert.ok(wallRate('home',city('lasnamae'))>wallRate('home',city('nomme')))
  assert.equal(wallRate('home',['country']),0)
  // Garage boxes, works and underpasses carry far more than a house; a glass office nearly none.
  for(const tags of [KOPLI,KESKLINN,city('lasnamae'),['town']]){
    assert.ok(wallRate('garage',tags)>wallRate('home',tags))
    assert.ok(wallRate('underpass',tags)>wallRate('home',tags))
    assert.ok(wallRate('new',tags)<=wallRate('home',tags))
  }
  // Inside the walls the Old Town has no tag, whatever its labels say.
  assert.equal(tagsAllowed(700,0,KESKLINN),false)
  assert.equal(tagsAllowed(-3000,-2500,KOPLI),true)
})

test('ground decals by place: gum by stops, oil in bays, scraps on lamp posts thin out in the country',()=>{
  assert.ok(chance('gum','stop',KESKLINN)>chance('gum','stop',['country']))
  assert.ok(chance('scrap','lamp',KALAMAJA)>chance('scrap','lamp',city('nomme')))
  assert.ok(chance('chalk','school',city('lasnamae'))>0)
  assert.equal(chance('nothing','stop',KESKLINN),0)
  for(const k of ['gum','oil','chalk','paint','scrap'])for(const tags of [KOPLI,VANALINN,['country']])for(const s of ['stop','shop','bay','forecourt','garage','school','yard','works','lamp']){
    const p=chance(k,s,tags);assert.ok(p>=0&&p<=1)
  }
})

test('the same place always gives the same decal; places side by side differ in picture, turn and size',()=>{
  assert.equal(hash(12.34,56.78,3),hash(12.34,56.78,3))
  assert.deepEqual(look('oil',100.5,-20.25,2),look('oil',100.5,-20.25,2))
  for(const kind of Object.keys(KINDS)){
    const many=Array.from({length:60},(_,k)=>look(kind,k*1.7,k*.9,0)),pictures=new Set(many.map(s=>s.i)),sizes=new Set(many.map(s=>s.w.toFixed(3)))
    assert.equal(pictures.size,KINDS[kind].n,kind+' uses all its pictures')
    assert.ok(sizes.size>20,kind+' sizes vary')
    if(KINDS[kind].ground)assert.ok(new Set(many.map(s=>Math.round(s.a*10))).size>30,kind+' turns vary')
    for(const s of many){assert.ok(s.alpha>0&&s.alpha<=1);assert.equal(s.tint.length,3)}
  }
  // A tag leans a little, never on its side; its tint is one of the spray paints.
  for(let k=0;k<50;k++){const s=look('tag',k,3*k);assert.ok(Math.abs(s.a)<.1);assert.ok(tints.tag.includes(s.tint))}
})

test('wall tags: slots along a wall, 0.6 to 2.5 m wide, from 0.4 m up to a reach high, just off the wall',()=>{
  const walls=[]
  for(let k=0;k<40;k++)walls.push({x0:-3000+k*20,z0:-2500,x1:-3000+k*20+15,z1:-2500,nx:0,nz:1,base:2,top:4.6,kind:'garage',piers:null})
  const spots=wallSpots(walls,world())
  assert.ok(spots.length>20,spots.length+' tags on 40 garage walls in Kopli')
  for(const s of spots){
    assert.ok(s.w>=.6-1e-9&&s.w<=2.5+1e-9,'width '+s.w)
    assert.ok(s.y-s.h/2>=2+.4-1e-9,'bottom '+(s.y-s.h/2))
    assert.ok(s.y<=2+2.2+1e-9,'middle '+s.y)
    assert.ok(s.y+s.h/2<=4.6-.15+1e-9,'under the top')
    assert.ok(Math.abs(s.z-(-2500+OFF))<1e-9,'just off the wall')
  }
  // A works' wall: under its ribbon windows.
  const works=wallSpots(walls.map(w=>({...w,kind:'industrial',sill:SILL,top:9})),world())
  assert.ok(works.length>0)
  for(const s of works)assert.ok(s.y+s.h/2<=2+SILL+1e-9,'under the sill')
  // Never two tags in one slot, so they do not overlap along a wall.
  for(const a of spots)for(const b of spots)if(a!==b&&Math.abs(a.z-b.z)<1e-6&&Math.abs(a.x-b.x)<(a.w+b.w)/2)assert.fail('overlap at '+a.x)
  // The same tags whatever order the walls come in.
  assert.deepEqual(wallSpots([...walls].reverse(),world()).map(s=>[s.x,s.y,s.z,s.i]),spots.map(s=>[s.x,s.y,s.z,s.i]))
  // None in the Old Town: neither by its labels nor inside its walls.
  assert.equal(wallSpots(walls,world({tags:VANALINN})).length,0)
  const old=Array.from({length:30},(_,k)=>({...walls[0],x0:450+k*12,x1:460+k*12,z0:0,z1:0}))
  assert.ok(old.every(w=>inOldTown(w.x0,0)&&inOldTown(w.x1,0)))
  assert.equal(wallSpots(old,world({tags:KOPLI})).length,0,'not even with labels that ask for many')
  assert.ok(wallSpots(old.map(w=>({...w,x0:w.x0-3600,x1:w.x1-3600})),world({tags:KOPLI})).length>0,'the same walls elsewhere do')
  // What already hangs on a wall keeps its place.
  assert.equal(wallSpots(walls,world(),{keep:()=>false}).length,0)
  assert.ok(wallSpots(walls,world(),{most:5}).length<=5)
})

test('on a wall with windows a tag is small and goes between two windows; without their places on none',()=>{
  const walls=[]
  for(let k=0;k<200;k++)walls.push({x0:k*30-6000,z0:-2400,x1:k*30-6000+20,z1:-2400,nx:0,nz:-1,base:0,top:15,kind:'home',windows:true,piers:null})
  assert.equal(wallSpots(walls,world()).length,0,'no tag over a low sill')
  const piered=walls.map(w=>({...w,piers:[{at:5,clear:1.05},{at:10,clear:1.05},{at:15,clear:1.05}]}))
  const onPiers=wallSpots(piered,world())
  assert.ok(onPiers.length>5&&onPiers.length<300,onPiers.length+' tags on 200 Kopli houses')
  for(const s of onPiers){
    assert.ok(s.w<=1.05*.9+1e-9,'fits the pier');assert.ok(s.y-s.h/2>=.4-1e-9)
    const along=s.x-(Math.floor((s.x+6000)/30)*30-6000)
    assert.ok([5,10,15].some(p=>Math.abs(along-p)<.5),'on a pier: '+along)
  }
  // A row of garage boxes drawn with windows: many more tags than a house, as small.
  const boxes=wallSpots(piered.map(w=>({...w,kind:'garage',top:3})),world())
  assert.ok(boxes.length>onPiers.length)
  for(const s of boxes){assert.ok(s.w<=.95+1e-9);assert.ok(s.y+s.h/2<=3-.15+1e-9)}
  // Kesklinn's houses far fewer than Kopli's.
  assert.ok(wallSpots(piered,world({tags:KESKLINN})).length<onPiers.length)
})

test('walls of a plan face out, skip the side shared with the next house; kinds by look and plan',()=>{
  const a=box(0,0,10,6),b=box(10,0,20,6),inside=inBox([[0,0,10,6],[10,0,20,6]])
  const walls=wallsOf(a,{base:0,top:3,kind:'garage',inside})
  assert.equal(walls.length,3,'the wall against the next box is left out')
  for(const w of walls){
    const mx=(w.x0+w.x1)/2+w.nx,mz=(w.z0+w.z1)/2+w.nz
    assert.ok(!inside(mx,mz),'faces out')
  }
  assert.equal(wallsOf(b,{base:0,top:3,kind:'garage',inside}).length,3)
  assert.deepEqual(planOf(box(0,0,24,6)),{long:24,short:6})
  assert.equal(wallKind({style:12},3,{long:30,short:6}),'garage')
  assert.equal(wallKind({style:12},9,{long:60,short:30}),'industrial')
  assert.equal(wallKind({style:2},2.8,{long:24,short:6}),'garage','a low long box: a row of garage boxes')
  assert.equal(wallKind({style:2},12,{long:24,short:12}),'home')
  assert.equal(wallKind({style:4},40,{long:30,short:20}),'new')
  assert.equal(wallKind({style:2,shop:true},6,{long:20,short:10}),null)
  assert.equal(wallKind({style:16,church:true},20,{long:30,short:15}),null)
  assert.equal(windowed({style:12}),false);assert.equal(windowed({style:2}),true);assert.equal(windowed({style:18}),true)
  // Piers are asked only of a wall with windows.
  assert.equal(wallsOf(a,{base:0,top:3,kind:'garage',inside,piers:()=>[{at:1,clear:1}]})[0].piers,null)
  assert.deepEqual(wallsOf(a,{base:0,top:3,kind:'garage',inside,windows:true,piers:()=>[{at:1,clear:1}]})[0].piers,[{at:1,clear:1}])
})

test('ground decals keep off houses, carriageways and their markings, zebras, water and decks',()=>{
  const houses=[[0,0,20,12]],streets=[{line:[[-50,20],[80,20]],width:8},{line:[[30,-40],[30,60]],width:7}],zebras=[{x:30,z:20,width:7}]
  const w=world({houses,streets,zebras,tags:KESKLINN})
  const stops=[],shops=[]
  for(let k=0;k<60;k++){stops.push({x:-40+k*2,z:26});shops.push({x:2+k%18,z:-2,kiosk:k%3===0})}
  const spots=groundSpots({stops,shops},w)
  assert.ok(spots.length>10,spots.length+' gum patches')
  for(const s of spots){
    const r=Math.max(s.w,s.h)/2
    assert.ok(!w.house(s.x,s.z,r*.6),'in a house at '+s.x+','+s.z)
    assert.ok(!w.street(s.x,s.z,r*.5),'on a street at '+s.x+','+s.z)
    assert.ok(!w.zebra(s.x,s.z,r+2),'by a zebra at '+s.x+','+s.z)
  }
  assert.equal(groundSpots({stops},world({streets,tags:KESKLINN,water:()=>true})).length,0)
  assert.equal(groundSpots({stops},world({streets,tags:KESKLINN,deck:()=>true})).length,0)
  assert.equal(clear(w,30,20,.5,{onStreet:true}),false,'not on a zebra')
  assert.equal(clear(w,-20,21,.5,{onStreet:true}),false,'oil on a car park, not on a marked street')
  assert.equal(clear(w,-30,40,.5,{onStreet:true}),true)
})

test('oil where cars stand, chalk by schools and in yards, paint by garages; in winter only the forecourts',()=>{
  const w=world({tags:KOPLI})
  const bays=Array.from({length:80},(_,k)=>({x:k*2.5,z:100,a:Math.PI})),forecourts=[{x:500,z:500,a:.3,l:20,w:16}]
  const schools=Array.from({length:10},(_,k)=>({x:-500+k*40,z:-500})),yards=Array.from({length:20},(_,k)=>({x:-800+k*30,z:-800}))
  const garages=Array.from({length:60},(_,k)=>({x:k*3,z:300,nx:0,nz:1}))
  const all=groundSpots({bays,forecourts,schools,yards,garages},w),of=k=>all.filter(s=>s.kind===k)
  assert.ok(of('oil').length>15,of('oil').length+' oil stains')
  assert.ok(of('chalk').length+of('hopscotch').length>5,'chalk')
  assert.ok(of('paint').length>0,'paint')
  // Under the engine: in front of the bay's middle (cars point along a, forward is -sin a, -cos a: +z here).
  for(const s of of('oil').filter(s=>Math.abs(s.z-100)<3))assert.ok(s.z>100.2&&s.z<101.6,'oil at '+s.z)
  // On the forecourt rectangle.
  const fc=of('oil').filter(s=>Math.hypot(s.x-500,s.z-500)<20)
  assert.ok(fc.length>=2,fc.length+' on the forecourt')
  const winter=groundSpots({bays,forecourts,schools,yards,garages},w,{winter:true})
  assert.ok(winter.length>0&&winter.every(s=>s.kind==='oil'&&Math.hypot(s.x-500,s.z-500)<20),'only the forecourt in winter')
  // Same decals whatever order the sources come in; at most MOST.ground.
  const again=groundSpots({bays:[...bays].reverse(),forecourts,schools:[...schools].reverse(),yards,garages:[...garages].reverse()},w)
  assert.deepEqual(again.map(s=>[s.kind,s.x,s.z]).sort(),all.map(s=>[s.kind,s.x,s.z]).sort())
  assert.ok(groundSpots({bays,garages},w,{most:7}).length<=7)
  // No two lie on top of each other.
  for(const a of all)for(const b of all)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=(Math.max(a.w,a.h)+Math.max(b.w,b.h))*.3-1e-9)
})

test('candidates round a source stay in their ring and are kept by chance',()=>{
  const pts=around(10,20,{inner:2,outer:5,count:200,p:1,salt:1})
  assert.equal(pts.length,200)
  for(const q of pts){const d=Math.hypot(q.x-10,q.z-20);assert.ok(d>=2-1e-9&&d<=5+1e-9)}
  const half=around(10,20,{outer:5,count:400,p:.5,salt:2}).length
  assert.ok(half>150&&half<250,half)
  assert.equal(around(10,20,{count:50,p:0}).length,0)
})

test('scraps and stickers on lamp posts: over the foot, under the election posters, a few per post',()=>{
  const posts=Array.from({length:200},(_,k)=>({x:k*7,z:k*3,y:1.5}))
  const spots=postSpots(posts,world({tags:KALAMAJA}))
  assert.ok(spots.length>40&&spots.length<300,spots.length)
  for(const s of spots){
    assert.ok(s.y-s.h/2>=1.5+.74,'over the foot');assert.ok(s.y+s.h/2<=1.5+2.3,'under the posters')
    assert.ok(s.w<=Math.PI*s.r,'at most half round the post')
    assert.ok(['scrap','sticker'].includes(s.kind))
  }
  const perPost=new Map();for(const s of spots)perPost.set(s.x,(perPost.get(s.x)||0)+1)
  assert.ok(Math.max(...perPost.values())<=3)
  assert.ok(postSpots(posts,world({tags:['country']})).length<spots.length/2)
})

test('quads: ground faces up and lies on the surface, a tag faces out of its wall, a scrap bends round its post',()=>{
  const cross=([a,b,c])=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);return [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]}
  for(let k=0;k<20;k++){
    const s={...look('oil',k*3,k,0),x:k*3,z:k},q=groundQuad(s,(x,z)=>5+x*.01)
    assert.ok(cross(q.corners)[1]>0,'faces up')
    for(const [x,y,z] of q.corners){assert.ok(Math.abs(y-(5+x*.01))<1e-9);assert.ok(Math.hypot(x-s.x,z-s.z)<=Math.hypot(s.w,s.h)/2+1e-9)}
  }
  for(const [nx,nz] of [[1,0],[0,1],[-.6,.8]]){
    const s={...look('tag',1,2,0),x:1,y:1.5,z:2,nx,nz},q=wallQuad(s),n=cross(q.corners),len=Math.hypot(...n)
    assert.ok(n[0]/len*nx+n[2]/len*nz>.99,'faces out of the wall')
    for(const [x,,z] of q.corners)assert.ok(Math.abs((x-1)*nx+(z-2)*nz)<1e-9,'flat on the wall')
  }
  const s={kind:'scrap',x:3,z:4,y:1.6,b:.7,r:.0575,w:.15,h:.3},qs=postQuads(s)
  assert.equal(qs.length,2)
  for(const q of qs){
    const n=cross(q.corners),out=[Math.sin(s.b),Math.cos(s.b)]
    assert.ok(n[0]*out[0]+n[2]*out[1]>0,'faces out of the post')
    for(const [x,,z] of q.corners)assert.ok(Math.abs(Math.hypot(x-3,z-4)-(s.r+.004))<1e-9,'on the post')
  }
})

test('decals fade from 60 m and are gone at 120 m',()=>{
  assert.equal(FADE.near,60);assert.equal(FADE.far,120)
  assert.equal(fade(10),1);assert.equal(fade(60),1);assert.equal(fade(90),.5);assert.equal(fade(120),0);assert.equal(fade(400),0)
  assert.ok(MOST.ground<=500&&MOST.wall<=400)
  assert.ok(SLOT>2.5)
})
