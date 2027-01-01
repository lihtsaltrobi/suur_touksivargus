// B2410: the light kit: every light is a fixture (glass, a source in it, a beam), and no light begins where there is no fixture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {T,vehicle} from '../public/art.js'
import {dentsOf,atOnce} from '../public/dents.js'
import {HEAD,TAIL,SIGNAL,lampState} from '../public/car-shine-rules.js'
import {SOURCES,BEAMS,ROLES,GLASSES,LOOKS,codeOf,readCode,lookOf,warm,beamPatch,litAt,placesOf,hides,past,hide,stopsAt,stopped,fadeTo,turnOver,limitOf,LEFT,RIGHT,HIGH} from '../public/light-kit-rules.js'
import {carFixtures,faces,styles,styleOf,fixturesOf} from '../public/car-lamps-rules.js'
import {beamOn,beamRecord,bentTo,beacon,beaconAt,beacons} from '../public/light-kit.js'
import {model,toneOf} from '../public/street-model.js'
import {cars} from '../public/car-types.js'
import {faceAt,FAR,groundNear} from '../public/lamp-rules.js'
import {roll} from '../public/light-rules.js'
import {scatterFrom} from '../public/volfog-rules.js'
import {lampOn,CAR,LAMP,SIGNS,carShare,nearest} from '../public/near-light-rules.js'
import '../public/patrol.js'
import '../public/hatch-art.js'

atOnce()
const types=Object.keys(carFixtures),levels={core:2,head:.95,tail:.6,brake:2.2}
// The panes of lamp glass of a car as it is drawn: {kind, role, wink, tri}.
function panes(o){
  const out=[];o.updateMatrixWorld(true)
  o.traverse(m=>{
    const c=m.geometry?.attributes?.color;if(!m.isMesh||!c)return
    const ix=m.geometry.index,p=m.geometry.attributes.position
    for(let i=0;i<(ix?ix.count:p.count);i+=3){
      const q=[0,1,2].map(k=>ix?ix.getX(i+k):i+k),kind=Math.floor(c.getX(q[0])/2)
      if(kind!==HEAD&&kind!==TAIL&&kind!==SIGNAL)continue
      const code=[c.getY(q[0]),c.getZ(q[0])].map(v=>Math.floor(Math.floor(v/2)/64))
      out.push({kind,...readCode(code),tri:new T.Triangle(...q.map(k=>new T.Vector3().fromBufferAttribute(p,k).applyMatrix4(m.matrixWorld)))})
    }
  })
  return out
}
const v=new T.Vector3(),near=(list,at)=>{let d=9;for(const q of list)d=Math.min(d,q.tri.closestPointToPoint(at,v).distanceTo(at));return d}
const car=(type,crush)=>vehicle(new T.Group(),['Hatch','Touring','Patrol'].includes(type)?'Car':type,0x3458ee,crush?2.9:0,0,type,crush)

test('the light of every car begins at its own glass, left and right, dented and broken too',()=>{
  const wrong=[];let seen=0
  for(const type of types)for(const crush of [null,[3,0,2,0],[0,3,0,2]]){
    const o=car(type,crush),list=panes(o),bent=crush?dentsOf(o):null,face=faceAt(type)
    if(crush)assert.ok(bent,type+' has dents')
    const part={front:q=>q.kind===HEAD&&q.role==='main',rear:q=>q.kind===TAIL&&q.role==='main',turnFront:q=>q.role==='turn'||q.wink,turnRear:q=>q.role==='turn'||q.wink,back:q=>q.role==='back',high:q=>q.role==='high',day:q=>q.role==='day'}
    for(const [name,ok] of Object.entries(part)){
      const f=face[name];if(!f)continue
      const glass=list.filter(ok)
      for(const side of [1,-1]){
        const d=near(glass,bentTo(bent,side*f.at[0],f.at[1],f.at[2]));seen++
        if(d>.05)wrong.push(`${type} ${crush} ${name} ${side}: ${d.toFixed(2)}`)
      }
    }
    // The beams, from a car that stands somewhere and turned.
    const heads=list.filter(part.front);o.position.set(40,3,-70);o.rotation.set(.05,1.1,.03);o.updateMatrixWorld(true)
    const back=o.matrixWorld.clone().invert()
    for(const broken of [0,1,2]){
      const b=beamOn(beamRecord(),o,bent,...face.front.at,broken),at=placesOf(b).map(p=>new T.Vector3(...p).applyMatrix4(back))
      assert.equal(at.length,broken?1:2,type)
      for(const p of at){if(near(heads,p)>.05)wrong.push(`${type} ${crush} beam ${broken}`);if(broken)assert.ok(broken===1?p.x>0:p.x<0,'of the lamp still whole')}
      assert.ok(Math.abs(Math.hypot(b.dx,b.dy,b.dz)-1)<1e-6)
    }
  }
  assert.ok(seen>1500,String(seen));assert.deepEqual(wrong,[])
})
test('the places are as the models are now',()=>{
  assert.equal(execFileSync(process.execPath,[fileURLToPath(new URL('../tools/car-lamps.mjs',import.meta.url)),'--check'],{encoding:'utf8'}).trim(),'as the models are')
})
test('cars have clearly different lamps, each kind on several of them, and every car all it needs',()=>{
  const looks=new Map()
  for(const type of types){
    const f=faces[type];assert.ok(f.front&&f.rear&&f.turnFront&&f.turnRear,type)
    looks.set(lookOf(f.front)+'/'+lookOf(f.rear),(looks.get(lookOf(f.front)+'/'+lookOf(f.rear))||0)+1)
    for(const q of fixturesOf(type)){assert.ok(SOURCES[q.source]&&q.beam in BEAMS&&ROLES.includes(q.role),type);assert.ok(q.lens.h>0&&q.at.length===3)}
  }
  assert.ok(looks.size>=6&&[...looks.values()].every(n=>n>=3),JSON.stringify([...looks]))
  assert.ok(new Set(types.map(t=>lookOf(faces[t].front))).size>=6)
  for(const c of cars)assert.ok(c.light in styles,c.type+' says what lamps it has');assert.ok(types.every(t=>styleOf[t]))
})
test('what the glass is goes through the two numbers of its corners and back',()=>{
  for(const type of types)for(const f of carFixtures[type]){
    const q=readCode(codeOf(f));assert.equal(q.role,f.role);assert.equal(q.look,lookOf(f));assert.equal(q.wink,!!f.wink)
    for(const k of ['w','h'])assert.ok(q[k]/Math.max(f.lens[k],.03)>.9&&q[k]/Math.max(f.lens[k],.03)<1.11,type+' '+k)
  }
  assert.ok(Math.max(...Object.values(LOOKS))<16)
})
test('a lamp is lit when it is to be: indicators by their side, reversing and brake lamps, nothing on a car nobody drives',()=>{
  const off=lampState(false,true),run=lampState(true,false),stop=lampState(true,true),left=lampState(false,false,{left:true}),back=lampState(true,false,{back:true,right:true,high:true})
  assert.ok([off,run,stop,left,back].every(n=>n>=0&&n<32))
  for(const role of ROLES)assert.equal(litAt(role,off,levels),0)
  assert.ok(litAt('main',run,levels)>1&&litAt('main',stop,levels,{tail:true})>2*litAt('main',run,levels,{tail:true}))
  assert.ok(litAt('turn',left,levels,{side:-1})>1);assert.equal(litAt('turn',left,levels,{side:1}),0);assert.equal(litAt('main',left,levels),0)
  assert.ok(litAt('back',back,levels)>0&&litAt('high',back,levels)>0&&litAt('turn',back,levels)>0&&back&RIGHT&&back&HIGH&&!(back&LEFT))
  assert.equal(litAt('high',run,levels),0);assert.ok(litAt('stop',stop,levels)>0&&litAt('stop',run,levels)===0)
})
test('each source comes on in its own way: a bulb warms up, a gas lamp flares, a diode is there at once',()=>{
  assert.ok(warm('bulb',.03)<.5&&warm('bulb',1)===1);assert.equal(warm('led',0),1)
  assert.ok(warm('xenon',.03)>.9&&warm('xenon',.4)<.6&&warm('xenon',5)===1)
})
test('a low beam starts as narrow as its glass and is cut off above, a little later on the right',()=>{
  const width=along=>{let n=0;for(let x=-1;x<=1;x+=.005)if(beamPatch(x,along)>.5*beamPatch(0,along))n++;return n*.005*3.5}
  assert.ok(width(.015)<.35,'metres wide at the glass: '+width(.015));assert.ok(width(.3)>1)
  assert.ok(beamPatch(.1,.7)>1.3*beamPatch(-.1,.7),'further out on the right')
  for(const q of [[-1,.5],[1,.5],[0,1],[0,0]])assert.ok(beamPatch(...q)<.02)
})
test('on a wall the light lies before each lamp, ends above the cut-off and there is none behind the car',()=>{
  const q={x:0,y:.7,z:0,reach:CAR.reach,foot:0,hood:false,dx:0,dy:0,dz:-1,half:.65,cut:BEAMS.low.cut},on=(x,y,z,n={x:0,y:0,z:1})=>lampOn(q,{x,y,z},n)
  assert.ok(on(.65,.6,-1.2)>1.5*on(0,.6,-1.2)&&Math.abs(on(.65,.6,-1.2)-on(-.65,.6,-1.2))<1e-9,'two spots, not one from the number plate')
  assert.ok(on(0,.5,-8)>4*on(0,1.6,-8));assert.equal(on(0,.6,3,{x:0,y:0,z:-1}),0)
  const one={...q,half:0,x:.65};assert.ok(lampOn(one,{x:.65,y:.6,z:-2},{x:0,y:0,z:1})>3*lampOn(one,{x:-.65,y:.6,z:-2},{x:0,y:0,z:1}))
})
test('a car behind does not light the road before one\'s own bonnet',()=>{
  assert.equal(hides(4,.5,.85),1);assert.equal(hides(-3,0,.85),0,'what is behind the lamp');assert.equal(hides(4,3,.85),0,'the next lane');assert.equal(hides(4,0,.85,4),0,'on the bridge above')
  const way=past({});assert.equal(way.free,1);hide(way,1,3);assert.equal(way.free,0);assert.equal(stopsAt(way),3)
  hide(past(way),.5,4);hide(way,.5,8);assert.equal(way.free,.25);assert.equal(stopsAt(way),6)
  const q={x:0,y:.7,z:0,reach:stopped(CAR.reach,3),foot:0,hood:false,dx:0,dy:0,dz:-1,half:.65,cut:BEAMS.low.cut},up={x:0,y:1,z:0}
  assert.ok(lampOn(q,{x:.6,y:.6,z:-3},{x:0,y:0,z:1})>.5*lampOn({...q,reach:CAR.reach},{x:.6,y:.6,z:-3},{x:0,y:0,z:1}),'its tail is lit')
  assert.equal(lampOn(q,{x:.6,y:0,z:-8},up),0);assert.ok(lampOn({...q,reach:CAR.reach},{x:.6,y:0,z:-8},up)>0)
})
test('nothing comes or goes at a limit: every share changes little by little with the distance',()=>{
  const smoothly=(f,from,to,most,what,by=.15)=>{for(let d=from,was=f(from);d<=to;d+=by){const now=f(d);assert.ok(Math.abs(now-was)<=most,what+' at '+d.toFixed(2)+': '+was+' '+now);was=now}}
  // .15 m: a car meeting one's own at 65 km/h, in one picture of 120 a second; 30 steps of a fade are four tenths of a second there.
  for(const [n,at] of Object.entries(FAR))smoothly(d=>turnOver(d,at),0,80,.035,n)
  smoothly(d=>fadeTo(d,110,16.5),60,130,.02,'patch')
  smoothly(d=>carShare(d,CAR.near),0,50,.03,'near light');assert.equal(carShare(CAR.near,CAR.near),0)
  for(const aside of [0,.6,1,1.6])smoothly(g=>hides(g,aside,.85),-5,45,.12,'hidden at the gap, aside '+aside)
  smoothly(x=>hides(5,x,.85),-4,4,.06,'hidden sideways',.05);smoothly(h=>hides(5,0,.85,h),0,5,.04,'hidden from below',.03) // up a slope of one in five
  // The lamps' places as cars take them, a part at a time.
  const near=nearest();near.start(8);[3,8,12,14,21,33,40,55,60].forEach(d=>near.offer(d));assert.equal(near.cutWith(0),near.cut)
  smoothly(n=>near.cutWith(n),0,1.5,.16,'the lamps',.01);assert.equal(near.cutWith(1),55)
})
test('the ground under a moving patch goes up and down with it, not a metre at a time',()=>{
  const hill=(x,z)=>.15*x-.08*z;let was=groundNear(hill,-3,2)
  for(let x=-3;x<3;x+=.05){const now=groundNear(hill,x,2+(x+3)*.3);assert.ok(Math.abs(now-was)<.02&&Math.abs(now-hill(x,2+(x+3)*.3))<1e-9);was=now}
})
test('who is among the nearest three changes in the dark',()=>{
  const sum=new Map(),step=(t,ds)=>{
    const list=ds.map((d,id)=>({id,d})).sort((a,b)=>a.d-b.d),limit=limitOf(list,CAR.most,CAR.near),seen=list.filter(q=>carShare(q.d,limit)>0)
    assert.ok(seen.length<=CAR.most);let worst=0
    for(let id=0;id<ds.length;id++){const now=seen.some(q=>q.id===id)?carShare(ds[id],limit):0;if(t)worst=Math.max(worst,Math.abs(now-sum.get(id)));sum.set(id,now)}
    return worst
  }
  let worst=0;for(let t=0;t<4000;t++)worst=Math.max(worst,step(t,[0,1,2,3,4].map(k=>14+k*.7+1.6*Math.sin(t*.09+k*1.7))))
  assert.ok(worst<.16,String(worst))
})
test('the haze lit by the nearer lamp of a pair, and the other put on top, is about the sum of both',()=>{
  // As volfog-rules.js lampLight has it.
  const S=[.65,0,0],opt={taps:3,core:.22,range:18},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  let worst=0
  for(const L of [[0,-.6,-9],[3,-.5,-14],[-5,-1,-20],[.4,-.4,-6]])for(const way of [[0,-.05,-1],[.1,0,-1],[-.2,-.03,-1]]){
    const k=Math.hypot(...way),dir=way.map(c=>c/k),[A,B]=[1,-1].map(s=>L.map((c,i)=>c+s*S[i])),h=P=>Math.sqrt(Math.max(0,dot(P,P)-dot(P,dir)**2)+.22**2)
    const near=h(A)<h(B)?A:B,one=scatterFrom(near,dir,60,opt)*(.5+.5*Math.min(h(A),h(B))/Math.max(h(A),h(B))),both=(scatterFrom(A,dir,60,opt)+scatterFrom(B,dir,60,opt))/2
    worst=Math.max(worst,Math.abs(one/both-1))
  }
  assert.ok(worst<.12,String(worst))
})
test('B2410: a flashing light shines from the middle of its lamps, not when it is hidden, and is forgotten once it is gone',()=>{
  const world=new T.Scene(),car=new T.Group(),bar=new T.Group(),lamps=[-.5,.5].map(x=>{const m=new T.Object3D();m.position.x=x;bar.add(m);return m})
  car.position.set(10,0,4);bar.position.y=2;car.add(bar);world.add(car)
  const q=beacon(lamps)
  assert.ok(beaconAt(q));assert.ok(q.at.distanceTo(new T.Vector3(10,2,4))<1e-9)
  car.visible=false;assert.equal(beaconAt(q),false);car.visible=true
  world.remove(car);for(let i=0;i<=901;i++)beaconAt(q)
  assert.ok(!beacons.has(q))
})
test('B2410: the glass of a street lamp tells where in it each corner lies, its bowl and its lantern apart',()=>{
  for(const [name,look] of [['lamp',GLASSES.street],['parklamp',GLASSES.lantern]]){
    const areas=model(name).area.filter(a=>a.name==='glow')
    assert.ok(areas.length>1)
    for(const a of areas){assert.equal(toneOf(a)[3],1);assert.equal(Math.round(toneOf(a)[2]/40),look)}
    assert.deepEqual([...new Set(areas.map(a=>a.tone[1]))].sort((x,y)=>x-y).filter(v=>v===0||v===255),[0,255])
  }
})
test('B2410: no lamp burns a wall white, however near it stands, and from three metres on its light is as it was',()=>{
  const sources={street:[LAMP.colour,LAMP.power],wide:[LAMP.colour,LAMP.power*LAMP.wide],car:[[1,.95,.88],CAR.power],screen:[[1,1,1],SIGNS.screen.power],blue:[[.1,.32,1],7]}
  for(const [name,[c,power]] of Object.entries(sources)){
    const [r,g,b]=c.map(v=>v*power),q={r,g,b,x:0,y:2,z:0,reach:19,foot:0,hood:false,dx:0,dy:0,dz:0,half:0,cut:0}
    const wall=(d,side=0,albedo=.6)=>{const k=lampOn(q,{x:side,y:2,z:-d},{x:0,y:0,z:1},albedo);return [r,g,b].map(v=>v*k*albedo/Math.PI)}
    let was=9
    for(let d=.05;d<12;d+=.05){
      const seen=roll(wall(d)),top=Math.max(...seen)
      assert.ok(top<=.9,`${name} ${d.toFixed(2)} m: ${top}`)
      // It keeps its colour: the weakest part of it stays as far under the strongest as the lamp's own.
      assert.ok(Math.min(...seen)/top<Math.min(...c)+.06,name+' pales at '+d)
      assert.ok(d>=3||Math.max(...roll(wall(d,0,.9)))<=.95,name+': a white wall at '+d)
      if(d>=3){const plain=(1-(d*d/361)**2)**2/(d*d+LAMP.soft)*Math.max(r,g,b)*.6/Math.PI;assert.ok(Math.abs(Math.max(...wall(d))-plain)<1e-9);assert.ok(top<=was)}
      was=top
    }
    // A bright spot with an edge that fades, not a flat plate.
    if(name==='street'){const at=s=>Math.max(...wall(1,s));assert.ok(at(0)>.7&&at(0)<.85);assert.ok(at(1.5)<.65*at(0)&&at(2.5)<.4*at(0))}
  }
})
