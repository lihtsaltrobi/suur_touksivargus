// B1550: the advert boards (ads.js) are things of the street: a car knocks one over and drives on, and no board
// stands on a carriageway.
import test from 'node:test'
import assert from 'node:assert/strict'
import {things,thing,stand,clear,weight,lean,hurt,whole,crashBlow,felt} from '../public/thing-rules.js'
import {impact,masses} from '../public/mass-rules.js'
import {vehicles,drive} from '../public/physics.js'
import {crashWear} from '../public/crash.js'
import {formats,solidsOf,footprint,sites,reach} from '../public/ads.js'
import {smoothWays} from '../public/smooth-rules.js'
import {pushApart} from '../public/road-joins.js'
import {clearVerge} from '../public/clearings.js'
import {distance} from '../public/shapes.js'
import {hidden,crownsOf,viewsAlong} from '../public/ad-view-rules.js'
import {data,bundled} from '../server/geo.mjs'

const kmh=n=>n/3.6
// A board across the road 6 m ahead of a car driving along -z, as ads.js stands it.
const board=(f,a=0)=>{
  const t={props:[],things:[]},q=stand(t,thing(f.kind,0,0,-6),[],...solidsOf(f,0,0,-6,a))
  q.list=t.props;return q
}
// As things.js knock() does it (the same as tests/things.test.mjs).
const road=(q,speed,type='Car')=>{
  const p={ride:type,x:0,y:0,z:0,a:0,speed}
  const knock=(thing,v,angle)=>{
    const o=impact(weight(type),v,thing.kind,undefined,whole(thing))
    hurt(thing,o.gives==='breaks'?Infinity:crashBlow(thing.kind,o.spent)+lean(vehicles[type].power)/60)
    if(thing.left>0)return o
    if(o.gives==='stops'){o.gives='breaks';o.after=0}
    clear(thing);return o
  }
  let worst=0,frames=0
  while(frames++<240&&p.z>-14)worst=Math.max(worst,drive(p,0,1/60,q.solids.filter(b=>q.list.includes(b)),[],{knock}))
  return {p,worst}
}

test('B1550: both boards are breakable things with a row in the weight table',()=>{
  assert.deepEqual([formats.big.kind,formats.small.kind],['adBig','adSmall'])
  for(const kind of ['adBig','adSmall']){
    const m=masses[kind],q=things[kind]
    assert.ok(m.fixed&&m.strength>0&&Number.isFinite(m.strength)&&m.hard>0&&m.hard<=1,kind)
    assert.ok(q.name&&q.holds>0&&q.kg===m.kg,kind)
  }
  assert.deepEqual([masses.adBig.kg,masses.adBig.strength,masses.adBig.hard],[250,120,.9])
  assert.deepEqual([masses.adSmall.kg,masses.adSmall.strength,masses.adSmall.hard],[40,15,.5])
  // A big board stands a car at 30 km/h like a lamp post, gives way at town speed; a pavement board hardly slows it.
  const car=weight('Car')
  assert.equal(impact(car,kmh(30),'adBig').gives,'stops')
  assert.equal(impact(car,kmh(55),'adBig').gives,'breaks')
  assert.equal(impact(car,kmh(20),'adSmall').gives,'breaks')
  assert.ok(impact(car,kmh(50),'adSmall').after>kmh(45))
  // Bullets and a grenade work on them as on the other posts; kicks tip a pavement board over, not a big one.
  assert.equal(felt('adBig','fist',100),0);assert.ok(felt('adSmall','fist',100)>0)
  // What a car and a walker meet: the two legs of a big board (one walks under it), the whole pavement board.
  const big=board(formats.big),small=board(formats.small)
  assert.equal(big.solids.length,2);assert.ok(big.solids.every(b=>b.thing===big&&b.h>3&&b.w<.3))
  assert.equal(small.solids.length,1);assert.ok(small.solids[0].w>2.4&&small.solids[0].h>2)
})

test('B1550: a car at 50 km/h knocks a pavement board over and drives on, hardly dented',()=>{
  const q=board(formats.small),{p,worst}=road(q,kmh(50))
  assert.equal(q.list.length,0,'the board is out of the way')
  assert.ok(p.z<-14,'past it: '+p.z);assert.ok(p.speed>kmh(40),'speed after: '+p.speed*3.6)
  assert.ok(crashWear(0,worst)<.1,'wear: '+crashWear(0,worst))
})

test('B1550: a big board gives way to a car at 55 km/h, which feels it less than a lamp post; slower, the engine pushes it over',()=>{
  let q=board(formats.big,Math.PI/2),{p,worst}=road(q,kmh(55))
  assert.equal(q.list.length,0);assert.ok(p.z<-6,'not stuck: '+p.z)
  const wear=crashWear(0,worst)
  assert.ok(wear>0&&wear<crashWear(0,impact(weight('Car'),kmh(55),'lamp').blow),'dented: '+wear)
  // Slow, it stops the car, which leans on it until it gives (as a lamp post, tests/things.test.mjs).
  q=board(formats.big,Math.PI/2)
  const o=impact(weight('Car'),kmh(20),'adBig');assert.equal(o.gives,'stops')
  let frames=0;while(q.left!==0&&frames++<300)hurt(q,lean(vehicles.Car.power)/60)
  assert.ok(frames<300,'pushed over after '+frames+' frames')
})

// The tiles of central Tallinn and Tartu that the game ships (server/geo.mjs), the streets joined as city.js does it.
async function tileAt(i,j,trunks=[]){
  const tile=await data('tile',i,j),joined=pushApart(smoothWays([...tile.ways,...tile.reach||[]])),n=tile.ways.length
  const t={x:i*300,z:j*300,ways:joined.ways.slice(0,n),reach:joined.ways.slice(n),rails:tile.rails||[],stops:tile.stops||[],
    areas:tile.areas||[],sea:tile.sea||[],ponds:tile.ponds||[],solids:[],rides:[],things:[],posts:[],height:()=>0,g:{userData:{trunks}}}
  const run=sites(t,clearVerge,distance);let r;while(!(r=run.next()).done);
  return {t,boards:r.value}
}
test('B1550: no board stands on a carriageway or its shoulder, on sample tiles',async()=>{
  const sample=[[-1,-1],[0,-1],[1,-1],[2,2],[-3,2],[0,2]].filter(([i,j])=>bundled(i,j))
  assert.ok(sample.length>=4,'tiles bundled: '+sample.length)
  let big=0,small=0
  for(const [i,j] of sample){
    const {t,boards}=await tileAt(i,j)
    for(const b of boards){
      b.big?big++:small++
      // The whole face every 10 cm and every leg, against every street of the tile and those just past it.
      const f=b.big?formats.big:formats.small,ends=footprint(f,b.x,b.z,b.a),points=[...solidsOf(f,b.x,0,b.z,b.a)]
      for(let k=0;k<ends.length;k++)for(let s=0;s<(k+1<ends.length?5:1);s++)
        points.push({x:ends[k].x+(k+1<ends.length?(ends[k+1].x-ends[k].x)*s/5:0),z:ends[k].z+(k+1<ends.length?(ends[k+1].z-ends[k].z)*s/5:0)})
      for(const w of [...t.ways,...t.reach])for(const p of points){
        const d=distance(w.line,p.x,p.z)
        assert.ok(d>=reach(w.width,1),`tile ${i},${j} board at ${b.x.toFixed(1)},${b.z.toFixed(1)}: ${(d-w.width/2).toFixed(2)} m from a ${w.width} m street's edge`)
      }
    }
  }
  assert.ok(big>=5&&small>=10,'boards checked: '+big+' big, '+small+' small')
})
test('B1924: no crown in the picture, a tree over the lower picture or on one side only does no harm',()=>{
  const at=(x,z,kind='broadleaf',width=1,height=6)=>crownsOf({g:{userData:{trunks:[[x,z,width,kind,0,height]]}}})
  const big={x:0,z:0,a:0,w:6,top:5.7},small={x:0,z:0,a:0,w:2.4,top:2.25},views=viewsAlong(0,0,0,1)
  assert.ok(hidden(at(4,1),big)&&hidden(at(0,-2),big),'at its end, behind it')
  assert.ok(!hidden(at(7,1),big)&&!hidden(at(0,4),big))
  assert.ok(!hidden(at(0,1),small),'the crown begins over a pavement board');assert.ok(hidden(at(0,1,'spruce'),small))
  assert.ok(!hidden(at(0,5),big,views),'one face is free')
  assert.ok(hidden([...at(0,5),...at(0,-5)],big,views),'neither is')
  assert.ok(!hidden([...at(5,5),...at(5,-5)],big,views),'beside the view');assert.equal(hidden([],big,views),false)
})
test('B1924: among a street\'s trees the boards stand between the crowns',async()=>{
  const {boards}=await tileAt(2,2);assert.ok(boards.length>=2)
  // A tree in the picture of each of them: all find another place, or none.
  const trunks=boards.map(b=>[b.x+1,b.z,1,'spruce',0,6]),moved=(await tileAt(2,2,trunks)).boards
  assert.ok(moved.length>=1,'still some')
  for(const b of moved)for(const [x,z] of trunks)assert.ok(Math.hypot(b.x-x,b.z-z)>1.8,'clear of the tree at '+x+','+z)
})
