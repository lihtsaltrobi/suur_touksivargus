// B1276: the old towns' ground is stone between the houses, their parks stay green (public/stone-ground-rules.js), and
// nothing changes elsewhere.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STONE,CODE,townEdges,kept,greens,stoneField,alphaOf,deepOf,vergeOf,codeOf,pit,stoneAt} from '../public/stone-ground-rules.js'
import {groundPaint,PAINT,gapOf} from '../public/ground-paint-rules.js'
import {groundJob} from '../public/ground-job-rules.js'
import {SIDE,CELL,PARK,YARD,NONE} from '../public/landcover-rules.js'
import {inOldTown,onToompea} from '../public/oldtown-rules.js'
import {oldTownAt} from '../public/ground-detail-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const box=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const grid=f=>Array.from({length:SIDE*SIDE},(_,n)=>f(n%SIDE*CELL+CELL/2,Math.floor(n/SIDE)*CELL+CELL/2)).join('')
const corner=(x,z)=>[Math.round(x/300)*300-150,Math.round(z/300)*300-150]
// The painted map of the tile at x,z with these houses, asked at that place.
const paved=(x,z,{cover=null,houses=[],areas=[]}={})=>{
  const [x0,z0]=corner(x,z),town=townEdges(areas,x0,z0)
  if(!town.length)return false
  return stoneAt({x0,z0,...groundPaint(cover,x0,z0,[],null,{town,houses})},x,z)
}
const yards=grid(()=>YARD),park=grid(()=>PARK),by=(x,z)=>[[box(x-14,z-8,8,16)]] // a house 6 m west

test('B1276 Viru, Lai, Raekoja plats and Rüütli in Tartu are stone', () => {
  for(const [name,x,z] of [['Viru',800,196],['Lai',640,-182],['Raekoja plats',622,118],['Pikk',640,0],['Toom-Kooli',248,225]])
    assert.ok(paved(x,z,{cover:yards,houses:by(x,z)}),name)
  assert.ok(paved(-12440,117508,{cover:yards,houses:by(-12440,117508)}),'Rüütli in Pärnu')
  // Tartu's comes by its name, its outline as the server cuts it: only the edges east of the tile.
  const [x,z]=[117494,114695],e=[117800,114400,117800,115100],areas=[[['Tartu maakond','Tartu'],e],[['','','','Vanalinna asum'],e]]
  assert.ok(paved(x,z,{cover:yards,houses:by(x,z),areas}),'Rüütli in Tartu')
  assert.ok(!paved(x,z,{cover:yards,houses:by(x,z),areas:[[['Tartu maakond','Tartu'],e],[['','','','Karlova asum'],e]]}),'not in Karlova')
})
test('B1276 a square is stone to its middle, however far its houses are', () => {
  const [x0,z0]=corner(622,118),rim=[[box(560,60,8,120)],[box(676,60,8,120)]]
  const m={x0,z0,...groundPaint(yards,x0,z0,[],null,{town:townEdges([],x0,z0),houses:rim})}
  for(let x=575;x<670;x+=5)assert.ok(stoneAt(m,x,120),'at '+x)
})
test('B1276 parks stay green: Hirvepark, Toompark, Toomemägi in the towns, Kadriorg outside them', () => {
  for(const [x,z] of [[60,480],[100,-10],[380,330]])assert.ok(!paved(x,z,{cover:park}),x+','+z)
  // By a house too: a park runs up to its walls.
  assert.ok(!paved(380,330,{cover:park,houses:by(380,330)}))
  const e=[117800,114400,117800,115100]
  assert.ok(!paved(117200,114800,{cover:park,areas:[[['Tartu maakond','Tartu'],e],[['','','','Vanalinna asum'],e]]}))
  assert.equal(townEdges([],...corner(2900,-500)).length,0,'Kadriorg')
})
test('B1276 a strip of grass is stone, a square of 20 m is not; the paths of a park go with the park', () => {
  const cells=new Uint8Array(SIDE*SIDE).fill(YARD),at=(r,c)=>r*SIDE+c
  for(let c=5;c<15;c++)cells[at(4,c)]=PARK
  for(const [r,c] of [[10,10],[10,11],[11,10],[11,11]])cells[at(r,c)]=PARK
  const stay=kept(cells)
  assert.equal(stay[at(4,8)],0);assert.equal(stay[at(10,10)],1);assert.equal(stay.reduce((a,b)=>a+b),4)
  // Blank cells in the park: green away from the houses, stone by one.
  const wood=new Uint8Array(SIDE*SIDE).fill(PARK);wood[at(20,20)]=wood[at(5,5)]=NONE
  const out=greens(wood,0,0,[[box(60,50,10,10)]])
  assert.equal(out[at(20,20)],1);assert.equal(out[at(5,5)],0)
})
test('B1276 outside the old towns the painted map is what it was, byte for byte', () => {
  // Kalamaja and Lasnamäe.
  for(const [x,z] of [[-300,-1200],[6000,300]]){
    const [x0,z0]=corner(x,z),roads=[{line:[[x0+20,z0],[x0+200,z0+300]],half:4}]
    assert.deepEqual(townEdges([],x0,z0),[])
    const a=groundPaint(yards,x0,z0,roads),b=groundJob({cover:yards,x0,z0,roads,stone:null})
    assert.equal(a.size,PAINT.size);assert.deepEqual(a.data,b.data)
    const n=(64*PAINT.size+20)*4+3
    assert.ok(gapOf(a.data[n]/255)>=-PAINT.inside&&gapOf(a.data[n]/255)<=PAINT.reach)
  }
})
test('B1276 the alpha tells the verge and the stone apart', () => {
  for(let g=-1;g<=STONE.verge;g+=.5)assert.ok(Math.abs(vergeOf(alphaOf(g,-9))-g)<1e-6)
  for(let d=-1.9;d<=STONE.reach;d+=.1)for(const g of [-1,3,9])assert.ok(Math.abs(deepOf(alphaOf(g,d))-d)<1e-6,d+' '+g)
  // No verge is read anywhere near the stone's edge.
  assert.ok(vergeOf(alphaOf(-1,-1.9))>PAINT.verge.width)
  // The shader's numbers.
  const s=read('winter.js')
  assert.ok(s.includes('(diffuseColor.a-.75)*${F(4*STONE.reach)}')&&s.includes('diffuseColor.a*${F(2*(STONE.verge+1))}-1.'))
})
test('B1276 a stone texel\'s colour keeps the wall\'s distance and way, and looks like stone', () => {
  const lin=b=>{const c=b/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4},{from,to}=STONE.wall
  for(let w=0;w<=3;w+=.25)for(const way of [.1,.5,.9]){
    const [r,g]=codeOf(w,way)
    assert.ok(Math.abs(lin(r)/CODE.wall*(to-from)+from-w)<.04,'wall '+w)
    assert.ok(Math.abs(lin(g)/CODE.turn-way)<.012,'way '+way)
  }
  codeOf(9,.5).forEach((b,k)=>assert.ok(Math.abs(lin(b)-CODE.mean[k])<.004))
})
test('B1276 the wall field: metres out from a wall, along it one way', () => {
  const N=STONE.size,f=stoneField({town:[[-50,-50,-50,400,-50,400,400,400,400,400,400,-50,400,-50,-50,-50]],houses:[[box(100,100,50,40)]]},0,0,()=>0),at=(x,z)=>Math.round(z/300*(N-1))*N+Math.round(x/300*(N-1))
  assert.ok(Math.abs(f.wall[at(125,97)]-3)<.7);assert.ok(f.wall[at(125,104)]<0)
  assert.ok(f.way[at(125,98)]<.01||f.way[at(125,98)]>.99,'along x');assert.ok(Math.abs(f.way[at(98,120)]-.5)<.01,'along z')
})
test('B1276 a tree stands in a round of soil in the stone', () => {
  const x=640,z=10,[x0,z0]=corner(x,z),m={x0,z0,...groundPaint(yards,x0,z0,[],null,{town:townEdges([],x0,z0),houses:by(x,z)})}
  for(let k=0;k<12;k++){
    const X=x+k*.37,Z=z+k*4.13;pit(m,X,Z)
    assert.ok(!stoneAt(m,X,Z));for(let a=0;a<6.2;a+=.5)assert.ok(stoneAt(m,X+1.9*Math.cos(a),Z+1.9*Math.sin(a)))
  }
})
test('B1276 the stone lies in the old towns only, and the game asks the map it is painted in', () => {
  assert.ok(inOldTown(622,118)&&onToompea(248,225)||inOldTown(248,225))
  assert.equal(oldTownAt(['','Rakvere','Vanalinna linnaosa'],0,1e6)?.stone,undefined)
  assert.match(read('surface.js'),/stoneAt\(t\?\.stone,x,z\)\?'sett'/)
  assert.match(read('rides.js'),/onRoad\(p\.x,p\.z\)\|\|stony/)
  assert.match(read('verges.js'),/stoneAt\(t\.stone,x,z\)\|\|standing\(/)
  assert.equal(stoneAt(null,0,0),false);assert.equal(stoneAt(undefined,0,0),false)
})
