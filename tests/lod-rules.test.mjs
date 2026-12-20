// B1640: the simple shapes come where they are small in the picture, never right by the player.
import test from 'node:test'
import assert from 'node:assert/strict'
import {span,reach,range,simpler,SPECS} from '../public/lod-rules.js'
import * as cars from '../public/far-cars-rules.js'
import * as walkers from '../public/throng-rules.js'
import {swap,real,near,leave} from '../public/parked-rules.js'
import {T,dispose} from '../public/art.js'
import {grove} from '../public/grove.js'

const close=(a,b,e=1e-9)=>Math.abs(a-b)<e
test('pixels and distance are two sides of one projection',()=>{
  assert.ok(close(span(4.4,reach(4.4,40,1000,59),1000,59),40))
  // Twice as far, half as big; a picture twice as tall, twice as many pixels; a narrower view, bigger.
  assert.ok(close(span(2,20,600,59),2*span(2,40,600,59)))
  assert.ok(close(span(2,20,1200,59),2*span(2,20,600,59)))
  assert.ok(span(2,20,600,30)>span(2,20,600,59))
  // At the game's 59° a 4.4 m car on a 1000 px picture is some 39 px long at 100 m.
  assert.ok(Math.abs(span(4.4,100,1000,59)-38.9)<.1)
})

test('a switch is never nearer than its floor nor further than its cap, and goes with the picture',()=>{
  for(const [kind,s] of Object.entries(SPECS)){
    for(let level=0;level<5;level++){
      const floor=s.floor[level]
      assert.equal(range(kind,level),floor,kind+' without a picture: the floor')
      if(level)assert.ok(floor<=s.floor[level-1]&&s.px[level]>=s.px[level-1],kind+' slower tiers switch no further')
      for(const height of [300,600,900,1200,2160])for(const fov of [20,40,59,68,80]){
        const d=range(kind,level,height,fov)
        assert.ok(d>=floor&&d<=s.cap,kind+' '+[level,height,fov,d])
        // Where it is not held by the floor or the cap, the thing spans just the tier's pixels there.
        if(d>floor&&d<s.cap)assert.ok(close(span(s.size,d,height,fov),s.px[level],1e-6))
      }
      assert.ok(range(kind,level,1200,59)>=range(kind,level,600,59),kind+' a bigger picture, further')
      assert.ok(range(kind,level,900,30)>=range(kind,level,900,59),kind+' a zoom, further')
    }
    assert.ok(range(kind,0,900,59)>=range(kind,4,900,59))
  }
})

test('no simple shape is nearer than before B1640, nor a plain car box near the player even on the slowest tier',()=>{
  const before={car:[60,54,48,42,36],walker:[44,40,36,32,28],parked:[70,70,70,70,70],tree:[95,95,95,95,95],whole:[16,16,16,16,16]}
  for(const [kind,list] of Object.entries(before))for(let level=0;level<5;level++)for(const height of [200,600,1000])
    assert.ok(range(kind,level,height,59)>=list[level],kind+' '+level+' '+height)
  for(let level=0;level<5;level++)assert.ok(range('car',level,200,90)>=50)
  // The full picture on a desktop window: cars stay whole to some 85–130 m, so a plain one is under ~40 px long.
  assert.ok(range('car',0,600,59)>=80)
  assert.ok(range('car',0,1000,59)>95&&range('car',0,1000,59)<100)
  assert.ok(range('car',0,1440,59)>135)
  assert.ok(span(4.4,range('car',0,1000,59),1000,59)<=40+1e-9)
  // A standing car keeps its wheels and round corners to where it is some 30 px long.
  assert.ok(range('parked',0,1000,59)>125)
})

test('a stand-in comes and goes with slack, so nothing flickers at the edge',()=>{
  assert.equal(simpler(101,false,100,.05),false);assert.equal(simpler(106,false,100,.05),true)
  assert.equal(simpler(99,true,100,.05),true);assert.equal(simpler(94,true,100,.05),false)
  assert.equal(simpler(103,false,100,0,4),false);assert.equal(simpler(105,false,100,0,4),true)
  // The traffic and walker rules keep their old slack at the floor and grow it with the distance.
  for(const [rules,kind] of [[cars,'car'],[walkers,'walker']])for(let level=0;level<5;level++){
    const f=rules.farFor(level)
    assert.equal(f,SPECS[kind].floor[level])
    assert.equal(rules.simple(f+rules.slack+.1,false,level),true);assert.equal(rules.simple(f,false,level),false)
    assert.equal(rules.simple(f-rules.slack-.1,true,level),false)
    const g=rules.farFor(level,1440,59),edge=Math.max(rules.slack,g*SPECS[kind].slack)
    assert.ok(g>=f)
    assert.equal(rules.simple(g+edge-.1,false,level,1440,59),false);assert.equal(rules.simple(g+edge+.1,false,level,1440,59),true)
    assert.equal(rules.simple(g-edge+.1,true,level,1440,59),true);assert.equal(rules.simple(g-edge-.1,true,level,1440,59),false)
  }
  // A traffic car 85 m off on a 1000 px picture is its own model, on the slowest tier a plain one.
  assert.equal(cars.simple(85,false,0,1000,59),false);assert.equal(cars.simple(85,false,4,1000,59),true)
})

test('a standing car gets its close shape by the camera and becomes real by the player',()=>{
  const upTo=range('parked',0,1000,59)
  // The camera 100 m from it on a big picture: close shape, though the player is far.
  assert.equal(swap('far',1e9,false,100,upTo),'near')
  assert.equal(swap('near',1e9,false,upTo+5,upTo),'near');assert.equal(swap('near',1e9,false,leave(upTo)+1,upTo),'far')
  // The player beside it, the camera anywhere: real.
  assert.equal(swap('far',real[0]-1,false,500,upTo),'real');assert.equal(swap('real',real[1]-1,false,500,upTo),'real')
  // Leaving real with the camera still near: back to the close shape, never straight to the far one.
  assert.equal(swap('real',real[1]+1,false,real[1]+1,upTo),'near')
  assert.equal(swap('near',1,true,1,upTo),'taken')
  // Without a picture, as before B1640: 70 m on, 80 m off.
  assert.equal(leave(near[0]),near[1])
  assert.equal(swap('far',near[0]-1,false),'near');assert.equal(swap('near',near[1]-1,false),'near');assert.equal(swap('near',near[1]+1,false),'far')
})

test('trees stay whole up to the distance they are given, then cross-fade over the band',()=>{
  const g=new T.Group()
  grove(g,[[0,0,'broadleaf']],()=>0,()=>{})
  const [mesh]=g.children,full=mesh.geometry,band=SPECS.tree.band
  mesh.userData.treeRange({x:110,z:0},false,false,120)
  assert.equal(mesh.geometry,full,'110 m with 120 m given: whole')
  mesh.userData.treeRange({x:110,z:0},false,false)
  assert.notEqual(mesh.geometry,full,'without it, the old 95 m: fading')
  mesh.userData.treeRange({x:130,z:0},false,false,120)
  assert.ok(mesh.geometry.attributes.treeFade,'in the band: both shapes')
  mesh.userData.treeRange({x:120+band+1,z:0},false,false,120)
  assert.ok(!mesh.geometry.attributes.treeFade&&mesh.geometry!==full,'past the band: the silhouette')
  dispose(g)
})

test('closest to the camera a standing car has the body of a driven one, in its own paint',async()=>{
  const {wholeShape,closeUps,styles}=await import('../public/parked-cars.js')
  const {vehicle}=await import('../public/art.js')
  for(const type of styles){
    const geo=wholeShape(type),c=geo.attributes.color,driven=vehicle(new T.Group(),type,0x3458ee).children[0].geometry
    assert.equal(geo.attributes.position.count,driven.attributes.position.count,type+': the driven body')
    let paint=0;for(let i=0;i<c.count;i++)if(c.getX(i)<0)paint++
    assert.ok(paint>c.count*.1,type+' paint '+paint+'/'+c.count)
  }
  const g=new T.Group(),whole=closeUps(g,3,wholeShape,'Pargitud autod terved')
  assert.equal(g.children.length,styles.length)
  for(const [type,mesh] of whole.meshes){assert.equal(mesh.name,'Pargitud autod terved');assert.notEqual(mesh.geometry,wholeShape(type))}
  dispose(g)
})

test('a standing car: whole body close by, close shape further, plain beyond, real by the player',()=>{
  const upTo=range('parked',0,900,59),wholeTo=range('whole',0,900,59)
  assert.ok(wholeTo>=30&&wholeTo<upTo)
  assert.equal(swap('far',1e9,false,5,upTo,wholeTo),'whole')
  assert.equal(swap('far',1e9,false,wholeTo+1,upTo,wholeTo),'near')
  assert.equal(swap('whole',1e9,false,wholeTo+5,upTo,wholeTo),'whole')
  assert.equal(swap('whole',1e9,false,leave(wholeTo)+1,upTo,wholeTo),'near')
  assert.equal(swap('near',1e9,false,wholeTo-1,upTo,wholeTo),'whole')
  assert.equal(swap('whole',real[0]-1,false,5,upTo,wholeTo),'real')
  assert.equal(swap('real',real[1]+1,false,5,upTo,wholeTo),'whole')
  // The slowest tier keeps the whole body at least 20 m round the camera.
  for(let level=0;level<5;level++)assert.ok(range('whole',level,300,80)>=20)
})
