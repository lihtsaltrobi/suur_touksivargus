// B1640: the simple shapes come where they are small in the picture, never right by the player.
import test from 'node:test'
import assert from 'node:assert/strict'
import {span,reach,range,simpler,SPECS,stepped,STEPS,SWAP,TREE_SWAP} from '../public/lod-rules.js'
import * as cars from '../public/far-cars-rules.js'
import {share as carShare} from '../public/far-cars-rules.js'
import * as walkers from '../public/throng-rules.js'
import {swap,real,near,leave,shapes,shapeShare,fades} from '../public/parked-rules.js'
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
  // B2322: the full picture on a desktop window: cars stay whole to some 170–320 m, so a plain one is some 14 px long.
  assert.ok(range('car',0,600,59)>=80)
  assert.ok(range('car',0,1000,59)>270&&range('car',0,1000,59)<290)
  assert.equal(range('car',0,1440,59),SPECS.car.cap)
  assert.ok(span(4.4,range('car',0,1000,59),1000,59)<=14+1e-9)
  // A standing car keeps its wheels and round corners to where it is some 14 px long.
  assert.ok(range('parked',0,1000,59)>270)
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

test('B1838: trees stay whole up to the distance they are given, then change by time and are done where the camera stands',()=>{
  const g=new T.Group()
  grove(g,[[0,0,'broadleaf']],()=>0,()=>{})
  const [mesh]=g.children,full=mesh.geometry
  mesh.userData.treeRange({x:110,z:0},false,false,120)
  assert.equal(mesh.geometry,full,'110 m with 120 m given: whole')
  mesh.userData.treeRange({x:110,z:0},false,false)
  assert.notEqual(mesh.geometry,full,'without it, 105 m: the silhouette')
  const look=(x,now,zoom=false)=>{mesh.userData.treeRange({x,z:0},false,zoom,120,now);return mesh.geometry===full?'full':mesh.geometry.attributes.treeFade?mesh.geometry.attributes.treeFade.array[0]:'simple'}
  assert.equal(look(119,10),'full');assert.equal(look(121.5,10.1),'full','a little slack')
  // Past the switch both, the silhouette's share growing, though the camera stands still; then the silhouette alone.
  let was=0,both=0
  for(let t=10.2;t<10.2+TREE_SWAP-1e-6;t+=.02){const f=look(124,t);assert.ok(f>=was&&f>0&&f<127,t+': '+f);was=f;both++}
  assert.ok(both>20&&was>100);assert.equal(look(124,10.21+TREE_SWAP),'simple');assert.equal(look(121,10.9),'simple')
  // Turned round half way it goes back from where it is.
  const back=look(116,11);assert.ok(back>100&&back<127);assert.ok(look(116,11.3)<back);assert.equal(look(116,11.7),'full')
  // A jump, a zoom or a long look elsewhere: at once.
  assert.equal(look(300,11.8),'simple');assert.equal(look(300,11.9,true),'full');assert.equal(look(300,20),'simple')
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

test('B1647: over a cross-fade neither model is alone, one material a step',()=>{
  assert.equal(stepped(0),0);assert.equal(stepped(1),1)
  assert.equal(stepped(1e-4),1/STEPS);assert.equal(stepped(1-1e-4),(STEPS-1)/STEPS)
  // B1838: no kind fades over a band of distance any more: whoever stands anywhere is whole after SWAP seconds.
  for(const kind in SPECS)assert.equal(SPECS[kind].band,undefined,kind)
  for(const [level,height] of [[0,0],[0,1080],[2,720],[4,600]]){
    const at=walkers.farFor(level,height,59)
    for(let d=at-12;d<=at+12;d+=.5){
      const s={on:d<at};walkers.share(s,d,0,true,level,height,59)
      for(let t=0;t<SWAP;t+=.05)walkers.share(s,d,t,false,level,height,59)
      const f=walkers.share(s,d,SWAP+.05,false,level,height,59)
      assert.ok(f===0||f===1,d+' m: '+f);assert.equal(f===1,!!s.on)
    }
    // Walking out over the switch it fades, a step at a time.
    const s={};assert.equal(walkers.share(s,at-10,0,true,level,height,59),0)
    const half=walkers.share(s,at+10,1,false,level,height,59);assert.ok(half>0&&half<=2/STEPS)
    assert.equal(walkers.share(s,at+10,1+SWAP,false,level,height,59),1)
  }
})

test('B1773: a standing car is drawn whole in exactly one shape, or for a quarter of a second shared between two',()=>{
  // Of the pixels: a share v > 0 keeps 1 - v (going), v < 0 takes -v (coming), 0 all of them.
  const cover=v=>v===undefined?0:v>0?1-v:v<0?-v:1
  for(const [is,was] of [['whole',null],['near',null],['far',null],['near','whole'],['whole','near'],['far','near'],['near','far']]){
    let last=0
    for(let t=0;t<.5;t+=.01){
      const drawn=shapes.map(s=>shapeShare(s,is,was,t)),n=drawn.filter(v=>v!==undefined).length
      assert.ok(Math.abs(drawn.reduce((a,v)=>a+cover(v),0)-1)<1e-9,'all of the car, once: '+[is,was,t,drawn])
      assert.equal(n,was&&t<SWAP?2:1,[is,was,t]+'')
      const now=cover(shapeShare(is,is,was,t));assert.ok(now>=last);last=now
    }
    assert.equal(shapeShare(is,is,was,SWAP),0)
  }
  // It fades between shapes only, and not when the camera has jumped.
  assert.ok(fades('near','far',2)&&!fades('near','near',2)&&!fades('real','whole',2)&&!fades(undefined,'near',2)&&!fades('near','far',1e9))
})

test('B1773: a traffic car changes by time once past the switch, does not go back and forth, and never stays half drawn',()=>{
  const at=range('car',0,600,59),s={}
  assert.equal(carShare(s,at-1,0,true,0,600,59),0)
  // Standing anywhere round the switch it is whole again within a quarter of a second.
  for(const d of [at-9,at,at+3.9,at+4.1,at+9,at,at-3.9,at-9]){carShare(s,d,1,false,0,600,59);const f=carShare(s,d,1+SWAP,false,0,600,59);assert.ok(f===0||f===1,d+' '+f)}
  const q={};carShare(q,at-9,0,true,0,600,59)
  assert.ok(carShare(q,at+9,1,false,0,600,59)<.1);const half=carShare(q,at+9,1+SWAP/2,false,0,600,59);assert.ok(half>.4&&half<.6)
  // Turned round half way it goes back from there, without a jump.
  assert.ok(Math.abs(carShare(q,at-9,1+SWAP/2,false,0,600,59)-half)<=1/STEPS+1e-9)
  // One that comes into the picture is there at once.
  assert.equal(carShare({},at+30,5,true,0,600,59),1);assert.equal(carShare({on:true,at:4.9},at-30,5,true,0,600,59),0)
})
test('B1982: a new tile\'s roads are made ready beforehand behind the mist too, for they are drawn there',async()=>{
  const {soonDrawn}=await import('../public/lod-rules.js')
  assert.equal(soonDrawn(false,false,400,213,120,20),true,'one mesh: the mist does not take it out')
  assert.equal(soonDrawn(true,false,400,213,120,20),false);assert.equal(soonDrawn(true,false,230,213,120,20),true);assert.equal(soonDrawn(true,false,245,213,120,20),false)
  assert.equal(soonDrawn(true,false,245,213,120,48),true,'at speed what lies ahead is drawn earlier')
  assert.equal(soonDrawn(true,true,150,213,120,20),false);assert.equal(soonDrawn(true,true,130,213,120,20),true)
  // The picture's own rule, which this one follows: only what stands there in many copies is taken out.
  const {readFileSync}=await import('node:fs');assert.match(readFileSync(new URL('../public/unseen.js',import.meta.url),'utf8'),/if\(!o\.isInstancedMesh\|\|!o\.visible\)continue/)
})
