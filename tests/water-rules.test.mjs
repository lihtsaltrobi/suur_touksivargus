// B1500: rural water lies under bridges and roads, and its surface has no slivers or holes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {cover,cuts,wet,bridgeLift,liftAt,rise,clearance,clearOf} from '../public/water-rules.js'
import {deck,terrain,footing} from '../public/streets.js'
import {ponds,bridgeCuts,inPond} from '../public/sea.js'

const area=tris=>tris.reduce((s,[a,b,c])=>s+Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2,0)
const mid=([a,b,c])=>[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3]
const box=[-150,-150,150,150]

test('a concave lake with an island is covered exactly, in triangles of the ground grid',()=>{
  // An L with its inner corner at 10,10 and a 4 m island in the arm along x.
  const lake=[[0,0,40,0,40,10,10,10,10,40,0,40],[2,2,6,2,6,6,2,6]]
  for(const cell of [6.25,300/96]){
    const tris=cover(lake,box,[],cell)
    assert.ok(Math.abs(area(tris)-(40*10+10*30-16))<1e-6,'the L less its island')
    for(const t of tris){
      assert.equal(wet([lake],...mid(t)),true,'no piece outside the shore or on the island')
      // Each lies in its cell's triangle (col,row; upper over the x+z diagonal), so the ground's heights fit it.
      const [col,row,upper]=t.slice(3)
      for(const [x,z] of t.slice(0,3)){
        const u=x/cell-col,v=z/cell-row
        assert.ok(u>-1e-9&&v>-1e-9&&u<1+1e-9&&v<1+1e-9)
        assert.ok(upper?u+v>1-1e-9:u+v<1+1e-9)
      }
    }
  }
})

test('a self-crossing ring and a seam: even-odd like swimming, and only the tile\'s own square',()=>{
  assert.ok(Math.abs(area(cover([[0,0,10,10,10,0,0,10]],box))-50)<1e-6) // a bow tie: two triangles of 25
  const diamond=[[140,-20,160,0,140,20,120,0]]
  assert.ok(Math.abs(area(cover(diamond,box))-(800-100))<1e-6,'its tip past the seam is the next tile\'s')
})

test('a road crossing a river without a bridge keeps the water off its carriageway and shoulder',()=>{
  const river=[[-20,-100,20,-100,20,100,-20,100]],road={width:6,line:[[-80,5],[80,5]]}
  const tris=cover(river,box,cuts([road],box))
  const reach=road.width/2+2.2
  assert.ok(Math.abs(area(tris)-(40*200-40*2*reach))<1e-6)
  assert.ok(tris.every(t=>Math.abs(mid(t)[1]-5)>=reach-1e-9))
  // A bridge and a tunnel cut nothing: the water passes under the one and over the other.
  assert.equal(cuts([{...road,bridge:true},{...road,passage:true}],box).length,0)
})

test('a bridge rises over water so its deck stands clearance over it, easing in at its ends',()=>{
  const line=[[0,0],[20,0]],ground=()=>0,base=()=>0
  const lift=bridgeLift(line,base,ground,x=>x>2&&x<18)
  assert.equal(lift.over,true)
  assert.ok(Math.abs(lift.lift-(rise+clearance))<1e-9)
  assert.equal(liftAt(lift,0),0)
  assert.equal(liftAt(lift,20),0)
  assert.ok(Math.abs(liftAt(lift,10)-lift.lift)<1e-9)
  assert.deepEqual(bridgeLift(line,base,ground,()=>false).lift,0,'dry: as before')
})

// A tile on flat ground with a river across it, a bridge over it and a lane over it without one.
function riverTile(){
  const t={x:0,z:0,ways:[{bridge:true,width:2,line:[[-11,30],[11,30]]},{width:4,line:[[-40,-30],[40,-30]]}],
    ponds:[[[-10,-100,10,-100,10,100,-10,100]]],sea:[],g:new T.Group()}
  t.height=(x,z,y)=>footing(t,x,z,y)
  return t
}

test('water stays under a bridge deck less clearance, and off a lane without a bridge',()=>{
  const t=riverTile(),[bridge]=t.ways
  const top=deck(t,0,30)
  assert.ok(top>=terrain(t,0,30)+rise+clearOf(bridge.width<4)-1e-9,'the deck over the middle of the river')
  assert.equal(deck(t,0,30,bridge),top)
  assert.ok(footing(t,0,30,top)>=top-1e-9,'whoever walks on it stands on it, not in the water')
  assert.equal(inPond(t,0,30),false)
  ponds(t)
  const mesh=t.g.children.find(o=>o.name==='Tiigid'),p=mesh.geometry.attributes.position.array
  let under=0
  for(let i=0;i<p.length;i+=3){
    const [x,y,z]=[p[i],p[i+1],p[i+2]]
    if(Math.abs(z-30)<1.5&&Math.abs(x)<10){under++;assert.ok(y<=deck(t,x,30)-clearOf(bridge.width<4)+.1,'water under the deck')}
    assert.ok(Math.abs(z+30)>=4/2+.5-1e-6,'no water on the lane over its culvert')
  }
  assert.ok(under>0,'the river passes under the bridge')
  // Where the hump eases into the banks the deck is too low over the water, and the water is cut there.
  assert.ok(bridgeCuts(t).length>0)
})
