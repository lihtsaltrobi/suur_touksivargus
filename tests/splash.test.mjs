// B1260: raindrop splashes (splash-rules.js, splash.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,openSync,readSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import {hardAt,surfaceAt} from '../public/road-surface.js'
import {beside} from '../public/streets.js'
import {life,radius,rate,spot,surface,ring,droplet,fly,shine,pool,SIZE,most,fill,filled,long,meets,FAINT,SOFT,HARD,WATER} from '../public/splash-rules.js'

let r=.42
const rand=()=>(r=(r*9301+49297)%233280/233280)

test('as many as the rain is heavy, none in a drizzle, fewer on a slow device', () => {
  assert.equal(rate(0),0);assert.equal(rate(.01),0)
  assert.ok(rate(1)>rate(.4)&&rate(.4)>0);assert.ok(rate(1,4)<rate(1,0)*.5)
})

test('they land within reach of the eye, on a roof when there is one', () => {
  let ahead=0
  for(let i=0;i<300;i++){const s=spot(rand,10,-5,0);assert.ok(Math.hypot(s.x-10,s.z+5)<=radius+1e-9);if(s.x>10)ahead++}
  assert.ok(ahead>220,'mostly in front of the eye '+ahead)
  assert.equal(surface(3,-Infinity),3);assert.equal(surface(3,12.5),12.5);assert.equal(surface(3,3.05),3)
})

test('B2432: a small faint ring on hard ground and open water, nothing on grass, sand and gravel', () => {
  assert.equal(meets({paved:true}),HARD);assert.equal(meets({covered:true,water:true}),HARD);assert.equal(meets({water:true}),WATER)
  assert.equal(meets({}),SOFT)
  assert.ok(life<=.2&&FAINT<=.15);for(let t=0;t<=life;t+=.01){const c=ring(t);assert.ok(c.r*2>=.1&&c.r*2<=.25&&c.h<=.02,'10 to 25 cm '+c.r+' '+c.h)}
  assert.ok(ring(long,WATER).r*2<=.25&&ring(long*.5,WATER).h<.005)
  const l=pool(9);l.add(0,0,0,rand,WATER);l.add(1,0,0,rand);l.grow(.25)
  const e=new Float32Array(160),c=new Float32Array(30),P=new Float32Array(90);fill(l,e,c,P,P.slice(),1,1,1,1)
  assert.equal(l.count,2);assert.equal(filled.rings,1,'the other is gone, the ring behind it still runs');assert.equal(filled.drops,0);assert.equal(e[12],0)
})

test('a ring widens and fades in 0.2 s; droplets fly up and fall back', () => {
  assert.ok(ring(0).a===1&&ring(life*.5).r>ring(0).r&&ring(life).a===0)
  for(let i=0;i<50;i++){
    const d=droplet(rand),top=Math.max(...[.03,.05,.08].map(t=>fly(d,t)?.y??0))
    assert.ok(top>.008&&top<.05,'a few centimetres up '+top);assert.equal(fly(d,.16),null,'back down by then')
  }
})

test('lit by what it lies on and gone where the rain fades out, wired after the dust', () => {
  assert.equal(shine(0),0);assert.equal(shine(1),1)
  assert.match(readFileSync(new URL('../public/splash.js',import.meta.url),'utf8'),/blendSrc:T\.DstColorFactor,blendDst:T\.OneFactor/)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/cloudshade\.js' \/\/ B1219\r?\nimport '\.\/splash\.js' \/\/ B1260/)
  assert.match(readFileSync(new URL('../public/view.js',import.meta.url),'utf8'),/export const roofAt=\(x,z\)=>topAt\(roofs,x,z\)/)
})

test('B1982: the splashes in one list of numbers fly as the objects did, and the oldest go first', () => {
  const seeded=s=>()=>(s=(s*9301+49297)%233280)/233280
  const a=seeded(7),b=seeded(7),l=pool(20),old=[];let past=0
  for(let step=0;step<400;step++){
    const dt=.005+.02*(step%5),n=step%7
    for(let i=0;i<n&&old.length<20;i++){old.push({x:step,y:i,z:-step,age:0,drops:Array.from({length:3},()=>droplet(a))});l.add(step,i,-step,b)}
    if(old.length===20)assert.equal(l.add(0,0,0,()=>assert.fail('no room, no dice')),-1)
    for(let i=old.length-1;i>=0;i--)if((old[i].age+=dt)>=life){old.splice(i,1);past++}
    l.grow(dt);assert.equal(l.count,old.length)
    for(let i=0;i<old.length;i++){
      const o=l.at(i),q=old[i]
      assert.deepEqual([...l.v.slice(o,o+SIZE)],[q.x,q.y,q.z,q.age,HARD,...q.drops.flatMap(d=>[d.vx,d.vz,d.vy])])
    }
  }
  assert.ok(past>300);assert.equal(pool().v.length,most*SIZE)
})

test('B1982: what is drawn of the splashes is what ring() and fly() say, the newest first', () => {
  const l=pool(30),f=n=>new Float32Array(n),e=f(480),c=f(90),P=f(270),C=f(270),R=[.72,.84,1],close=(a,b,w)=>assert.ok(Math.abs(a-b)<1e-5,w+' '+a+' '+b)
  for(let i=0;i<25;i++){l.add(i,i%3,-i,rand);l.grow(.005)}
  fill(l,e,c,P,C,.8,...R)
  assert.equal(filled.rings,l.count);let k=0
  for(let n=0;n<l.count;n++){
    const o=l.at(l.count-1-n),[x,y,z,age]=l.v.slice(o,o+4),{r,a,h}=ring(age)
    ;[r,0,0,0,0,h,0,0,0,0,r,0,x,y+.012,z,1].forEach((w,i)=>close(e[n*16+i],w,'matrix'));R.forEach((w,i)=>close(c[n*3+i],w*a*FAINT*.8,'colour'))
    for(let q=0;q<3;q++){
      const [vx,vz,vy]=l.v.slice(o+5+q*3,o+8+q*3),p=fly({vx,vz,vy},age);if(!p)continue
      ;[x+p.x,y+.012+p.y,z+p.z].forEach((w,i)=>close(P[k*3+i],w,'droplet'));R.forEach((w,i)=>close(C[k*3+i],w*.8,'its colour'));k++
    }
  }
  assert.equal(filled.drops,k);assert.ok(k>10)
})

test('B2432: no ring on a green strip: a street is hard as far as its carriageway and its own pavement go', () => {
  const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url))),fd=openSync(new URL('../server/cities.bin',import.meta.url))
  const tile=(i,j)=>{const [o,n]=index[i+','+j],b=Buffer.alloc(n);readSync(fd,b,0,n,o);return {x:i*300,z:j*300,...JSON.parse(inflateRawSync(b))}}
  const ask=(t,x,z)=>hardAt(t.ways,x,z,beside(t),.35)
  // Toompuiestee: carriageway and pavement, the strip of grass (which counts as the street for grip and steps), then the path behind it.
  const street=tile(0,2)
  for(const z of [508,515,520])assert.ok(ask(street,-20+(z-515)*.5,z),'the carriageway at '+z)
  assert.equal(surfaceAt(street.ways,-12,515),'asphalt');assert.equal(ask(street,-12,515),false,'the strip');assert.ok(ask(street,-8,515),'the path')
  // A lawn between blocks of flats beside a drive, which has no pavement.
  const block=tile(2,5);assert.ok(ask(block,521,1510),'the drive')
  for(const x of [516,517.5,526])assert.equal(ask(block,x,1510),false,'the lawn at '+x)
  // A tram's green bed beside a street; a wide pavement, one side only; a road below the ground; a loose one.
  const way={line:[[0,0],[100,0]],width:7},on=(w,z,walk,inset)=>hardAt([w],50,z,walk,inset),right=(w,s,side)=>side<0?5:0
  assert.equal(on(way,6.9,()=>2),false);assert.ok(on(way,5.4,()=>2));assert.equal(on(way,5.4,()=>2,.35),false)
  assert.notEqual(on(way,8,right),on(way,-8,right));assert.equal(on({...way,tunnel:true},0),false);assert.equal(on({...way,surface:'gravel'},0),false)
})
