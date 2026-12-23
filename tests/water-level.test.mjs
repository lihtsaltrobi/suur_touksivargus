// B1743: lakes, ponds and rivers lie level and the ground gives way to them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {stillLevel,riverLevels,riverField,levelAt,carve,carved,pack,unpack,bodyAt,sheet,wade} from '../public/water-level-rules.js'
import {bodiesOf,laid,approaches} from '../server/water-level.mjs'
import {terrain,waterLevel,surfaceOf,footing,datum,fineGround,overWater} from '../public/streets.js'
import {inPond,swims,waterbed,ponds} from '../public/sea.js'
import {rise} from '../public/water-rules.js'
import {T} from '../public/art.js'

const close=(a,b,e=.02)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b)
// Ground that climbs to the east by one in ten, as the elevation grid of the tile at X,Z.
const hill=(X,Z)=>Array.from({length:289},(_,k)=>30+(X-150+k%17*18.75)*.1)
const ring=(x0,z0,x1,z1)=>[x0,z0,x1,z0,x1,z1,x0,z1]
// A page's tile with that water.
const page=(X,Z,bodies,extra={})=>{
  const grid=hill(X,Z),made=carve({X,Z,grid,bodies,...extra})
  return {x:X,z:Z,grid,ways:[],ponds:bodies.filter(b=>b.rings).map(b=>b.rings),lie:{...unpack(pack(made)),levels:bodies.map(b=>b.level),known:bodies.map(()=>true)}}
}

test('a still body takes the low flat part of what the laser saw, not reeds, a jetty or missing points',()=>{
  close(stillLevel([...Array(60).fill(12.3),...Array(30).fill(14),0,0,NaN]),12.3)
  assert.equal(stillLevel([0,0,0,0,0,0,0,0]),null)
})
test('a river falls one way, whichever way its axis is drawn, with no bridge in it',()=>{
  const raw=Array.from({length:60},(_,k)=>40-k*.02+(k%3===0?.05:0));raw[20]=raw[21]=43;raw[40]=NaN
  for(const list of [raw,raw.slice().reverse()]){
    const h=riverLevels(list),down=h[0]>h.at(-1)?h:h.slice().reverse()
    for(let k=1;k<down.length;k++)assert.ok(down[k]<=down[k-1]+1e-9)
    assert.ok(Math.max(...h)<40.2&&Math.min(...h)>38.7)
  }
  assert.equal(riverLevels([0,0,0,41]),null)
})
test('a river lies level across and is the same from both tiles of a seam',()=>{
  const axis=Array.from({length:61},(_,k)=>[-300+k*10,0,20-k*.03]),a=riverField(axis,0,0),b=riverField(axis,300,0)
  for(const x of [-100,0,90])close(levelAt(a,0,0,x,-20),levelAt(a,0,0,x,20),.03)
  for(const z of [-40,-7,0,13])close(levelAt(a,0,0,150,z),levelAt(b,300,0,150,z),1e-9)
  assert.ok(levelAt(a,0,0,-140,0)>levelAt(a,0,0,140,0)+.5)
})
test('the bed deepens from the shore and the bank comes down to the water evenly',()=>{
  close(carved(0,10,14),10,.01);close(carved(-20,10,14),8)
  let last=-1
  for(let d=-8;d<20;d+=.5){const h=carved(d,10,14);assert.ok(h>=last-1e-9);assert.ok(h-last<.8||last<0);last=h}
  close(last,14)
  close(carved(3,10,14,2,0),14) // a road there keeps its ground
})
test('a pond on a slope: one level, water where the outline has it, the ground hides its rim and a road stays',()=>{
  const t=page(600,300,[{level:85.5,rings:[ring(560,260,640,340)]}],{roads:[[[[500,352],[700,352]],2]]})
  assert.equal(fineGround(t),true)
  for(const [x,z] of [[565,265],[600,300],[634,335]]){close(waterLevel(t,x,z),85.5-datum,1e-6);assert.ok(terrain(t,x,z)<85.5-datum);assert.ok(inPond(t,x,z)&&waterbed(t,x,z))}
  assert.equal(waterLevel(t,520,300),null);assert.equal(inPond(t,520,300),false);assert.equal(inPond(t,646,300),false)
  const bare={...t,lie:null}
  for(let x=510;x<690;x+=5)close(terrain(t,x,352),terrain(bare,x,352),1e-4)
  for(const [a,b,c,d,e,f] of sheet(t.lie.wet,0,600,300))for(const [x,z] of [[a,b],[c,b],[e,f],[a,f]]){
    const k=Math.round((z-150)/3.125)*97+Math.round((x-450)/3.125)
    if(!t.lie.wet[k])assert.ok(terrain(t,x,z)>85.5-datum-.05,x+','+z)
  }
  // The surface that is drawn: all its points at the level.
  t.g=new T.Group();ponds(t)
  const pos=t.g.children[0].geometry.attributes.position
  assert.ok(pos.count>50)
  for(let k=0;k<pos.count;k++)close(pos.getY(k),85.5-datum,1e-4)
})
test('one wades, then swims, without a jump in height; a car drowns earlier',()=>{
  const t=page(600,300,[{level:85.5,rings:[ring(560,260,640,340)]}])
  let y=null,swum=false,sunk=false
  for(let x=545;x<=600;x+=.25){
    const h=footing(t,x,300,y??undefined)
    if(y!=null)assert.ok(Math.abs(h-y)<.3,x+': '+y+' to '+h)
    y=h
    if(swims(t,x,300,.5))sunk=true
    if(swims(t,x,300)){assert.ok(sunk);swum=true;close(h,85.5-datum-wade)}
  }
  assert.ok(swum)
})
test('water without a level is as before: on the ground and a little, no finer mesh',()=>{
  const t={x:600,z:300,grid:hill(600,300),ways:[],ponds:[[ring(560,260,640,340)]]}
  assert.equal(fineGround(t),false);assert.equal(waterLevel(t,600,300),null)
  assert.ok(inPond(t,600,300)&&swims(t,600,300))
  close(surfaceOf(t,600,300),terrain(t,600,300)+rise,1e-9)
  t.g=new T.Group();ponds(t)
  const pos=t.g.children[0].geometry.attributes.position
  for(let k=0;k<pos.count;k+=7)close(pos.getY(k),terrain(t,pos.getX(k),pos.getZ(k))+rise,1e-3)
})
test('both tiles of a seam lay the same ground on it',()=>{
  const body={level:99,rings:[ring(700,280,800,330)]},a=page(600,300,[body]),b=page(900,300,[body])
  for(let z=155;z<445;z+=3.3)close(terrain(a,750,z),terrain(b,750,z),1e-4)
  close(waterLevel(a,749.9,300),waterLevel(b,750.1,300),1e-6)
})
test('a narrow brook has a bed all along, whichever way it runs over the mesh',()=>{
  const line=[[480,180],[561,263],[600,300],[720,335]],t=page(600,300,[{level:77,line,width:3,deep:.6}])
  for(let k=1;k<line.length;k++)for(let f=0;f<1;f+=.05){
    const x=line[k-1][0]+(line[k][0]-line[k-1][0])*f,z=line[k-1][1]+(line[k][1]-line[k-1][1])*f
    assert.ok(terrain(t,x,z)<77-datum-.02,x+','+z)
    assert.equal(swims(t,x,z),false) // one wades through it
  }
})
test('a bridge over level water clears the surface, not the bed',()=>{
  const bridge={line:[[540,300],[660,300]],width:6,bridge:true},t=page(600,300,[{level:85.5,rings:[ring(560,260,640,340)]}])
  t.ways=[bridge]
  const {over,lift}=overWater(t,bridge)
  assert.equal(over,true);assert.ok(lift>=0&&lift<=2.5)
  const mid=terrain(t,540,300)+(terrain(t,660,300)-terrain(t,540,300))/2+lift
  assert.ok(mid>=85.5-datum+.6||lift===2.5)
})
test('what goes over the wire comes back',()=>{
  const made=carve({X:0,Z:0,grid:hill(0,0),bodies:[{level:28,rings:[ring(-40,-40,40,40)]}]}),back=unpack(JSON.parse(JSON.stringify(pack(made))))
  for(let k=0;k<97*97;k++){assert.equal(back.wet[k],made.wet[k]);assert.equal(Number.isNaN(back.bed[k]),Number.isNaN(made.bed[k]));if(made.bed[k]===made.bed[k])close(back.bed[k],made.bed[k],.0051)}
  assert.equal(bodyAt(back.wet,0,0,0,0),0);assert.equal(bodyAt(back.wet,0,0,100,0),-1)
})
test('the server: a lake by its number, a river by its axis, a bundled piece by what lies under it, its cut no shore',async()=>{
  const sq=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d],[a,b]],asked=[]
  const around={still:[{id:7,rings:[sq(-100,-100,400,-40)]}],flow:[{rings:[sq(-300,60,300,100)]}],lines:[{id:9,line:[[-300,80],[300,80]],area:true,width:0}]}
  const keep={still:async id=>(asked.push(id),12),flow:async(id,line)=>line.map(([x,z],k)=>[x,z,11-k*.5])}
  const all=await bodiesOf(0,0,around,null,keep)
  assert.equal(all.length,2);assert.equal(all[0].level,12);assert.ok(Array.isArray(all[1].level))
  assert.ok(asked.every(id=>id===7))
  const cut=(ax,az,bx,bz)=>ax===152&&bx===152
  const own=await bodiesOf(0,0,around,[{rings:[ring(-90,-90,152,-50)],skip:cut},{rings:[ring(-140,120,-120,140)],skip:cut}],keep)
  assert.equal(own[0].level,12);assert.equal(own.length,2) // the second is in no map of ETAK: by its own outline
  const lie=laid(0,0,all,[[ring(-100,-100,152,-40)],[ring(-60,120,-40,140)]],hill(0,0),{})
  assert.deepEqual(lie.known,[true,false])
  assert.equal(laid(0,0,[],[],hill(0,0),{}),null)
})
test('two ponds of different levels a step apart: a dam between them, no water hanging over the other',()=>{
  const t=page(600,300,[{level:85.5,rings:[ring(560,260,600,340)]},{level:84.2,rings:[ring(602,260,650,340)]}])
  for(const [body,L] of [[0,85.5],[1,84.2]])for(const [a,b,c,,,f] of sheet(t.lie.wet,body,600,300))for(const x of [a,c])for(const z of [b,f]){
    const k=Math.round((z-150)/3.125)*97+Math.round((x-450)/3.125)
    if(t.lie.wet[k]!==body+1)assert.ok(terrain(t,x,z)>L-datum-.02,body+': '+x+','+z)
  }
  assert.equal(waterLevel(t,580,300),85.5-datum);assert.equal(waterLevel(t,625,300),84.2-datum)
})
test('the drawn shore follows a slanting outline, no teeth, on flat land and under a hill',()=>{
  for(const h of [85.8,95]){
    const off=[]
    for(let d1=.1;d1<3;d1+=.2){const d2=3.1-d1,a=85.5-carved(-d1,85.5,h,2),b=carved(d2,85.5,h,2)-85.5;off.push(3.1*a/(a+b)-d1)}
    assert.ok(Math.max(...off)-Math.min(...off)<.1,h+': '+off.map(v=>v.toFixed(2)))
  }
})
test('the water runs on under a small bridge, and its ends stand on ground that stays',()=>{
  const ways=[{line:[[560,300],[594,300]],width:2},{line:[[594,300],[606,300]],width:2,bridge:true},{line:[[606,300],[640,300]],width:2}]
  const t=page(600,300,[{level:85.5,rings:[ring(596,200,604,400)]}],{roads:approaches(ways)}),bare={...t,lie:null}
  for(let z=290;z<=310;z+=2)assert.ok(terrain(t,600,z)<85.5-datum-.2,'z '+z)
  for(const x of [592,608])close(terrain(t,x,300),terrain(bare,x,300),.35)
})
