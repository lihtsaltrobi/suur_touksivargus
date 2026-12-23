// B1919: buses, trolleybuses and coaches never turn about on the spot, and knock down what they drive over.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {route,lines,pose,point,withTurns,turnEdits,sharpTurns,ROAD} from '../public/transit.js'
import {under,breaks,BUS_KG} from '../public/transit-knock-rules.js'
import {breakSpeed} from '../public/breakables-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// The most a body on axles 7 m apart (buses.js place) turns within m metres of travel, in degrees, and where.
function spin(r,m=10,step=.5){
  const ys=[];for(let d=7;d<=r.length;d+=step)ys.push(pose(r,d,7,1.75).a)
  let worst=0,at=0
  for(let i=1;i<ys.length;i++){
    let acc=0
    for(let j=Math.max(1,i-m/step+1);j<=i;j++){const t=ys[j]-ys[j-1];acc+=Math.atan2(Math.sin(t),Math.cos(t))}
    if(Math.abs(acc)>worst){worst=Math.abs(acc);at=7+i*step}
  }
  return {deg:worst*180/Math.PI,at}
}
// Out 200 m east, back the same street, then 200 m on west: a route that turns round where the street ends.
const back=()=>route([1,'9','Tagasi',[0,0,200,0,-400,0],[20,150,380]])
// East, a 4 m spike north and back, then on east: a kink in the drawn line.
const spike=()=>route([1,'9','Sakk',[0,0,100,0,0,-4,0,4,100,0],[20,180]])

test('B1919: a route that turns back on itself turns round in a loop, not on the spot', () => {
  const r=back(),was=spin(r).deg
  assert.ok(was>170,'the bundled line spins '+was)
  assert.deepEqual(sharpTurns(r).map(Math.round),[200])
  withTurns(r)
  const now=spin(r)
  assert.ok(now.deg<100,'turns '+now.deg.toFixed(0)+' degrees in 10 m at '+now.at)
  // to the left, as one turns round in right-hand traffic: the loop swings to the side of -z (the game's left facing +x)
  const far=r.line.reduce((m,[,z])=>Math.min(m,z),0)
  assert.ok(far<-5&&far>-25,'loop reaches '+far)
  // it is longer by the loop, and ends where the street does
  assert.ok(r.length>600&&r.length<680,'length '+r.length)
  assert.ok(Math.abs(point(r,r.length).x+200)<1e-6)
})
test('B1919: a short spike is driven past, not round', () => {
  const r=withTurns(spike())
  assert.ok(spin(r).deg<60,'spins '+spin(r).deg)
  assert.ok(Math.max(...r.line.map(([,z])=>Math.abs(z)))<3)
})
test('B1919: stops and bus lanes move with the line, in order and to the same place', () => {
  const o=back(),r=withTurns(back())
  assert.equal(r.stops.length,3)
  for(let i=1;i<r.stops.length;i++)assert.ok(r.stops[i]>r.stops[i-1])
  // a stop before the loop stays, one after it is as far from the street's end as before
  assert.equal(r.stops[0],20)
  for(const i of [1,2]){const a=point(o,o.stops[i]),b=point(r,r.stops[i]);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-6,'stop '+i)}
  for(let d=0;d<o.length;d+=5)assert.ok(r.moved(d+5)>=r.moved(d),'at '+d)
  assert.ok(Math.abs(r.moved(o.length)-r.length)<1e-6)
})
test('B1919: a straight route is left as it is', () => {
  const r=route([1,'1','Otse',[0,0,100,0,100,10],[10,150]])
  assert.deepEqual(turnEdits(r),[])
  assert.equal(withTurns(r).moved(77),77)
})
test('B1919: the bundled bus, trolleybus and coach lines barely turn about anywhere', () => {
  const raw=JSON.parse(gunzipSync(readFileSync(new URL('../server/transit.json.gz',import.meta.url)))).routes
  const all=lines(raw)
  let before=0,after=0
  for(const r of all){
    if(!ROAD[r.mode])continue
    if(spin(route(raw[r.index]),10,1).deg>150)before++
    if(spin(r,10,1).deg>150)after++
    for(let i=1;i<r.stops.length;i++)assert.ok(r.stops[i]>=r.stops[i-1],r.ref)
  }
  // 23.12: about 70 lines turned round on the spot somewhere
  assert.ok(before>40,'before '+before)
  assert.ok(after<=2,'lines still turning about: '+after)
  // trams and trains keep their rails
  const tram=all.find(r=>r.mode===4)
  assert.deepEqual(tram.line,route(raw[tram.index]).line)
})
test('B1919: a bus knocks down what it drives over, and nobody is wanted for it', () => {
  const b={x:10,z:20,a:0,hl:6,hw:1.27} // facing -z
  assert.ok(under(b,10,15)&&under(b,11,25))
  assert.ok(!under(b,12,20)&&!under(b,10,27))
  // turned to face +x (yaw -90 degrees), it lies along x
  const e={...b,a:-Math.PI/2}
  assert.ok(under(e,15,20)&&!under(e,10,15))
  // a bus of 12 t breaks what a car breaks at a lower speed; standing, it breaks nothing
  for(const k of ['sign','lamp'])if(breakSpeed(k)<Infinity)assert.ok(breakSpeed(k,BUS_KG)<breakSpeed(k),k)
  assert.ok(!breaks('sign',0))
  assert.ok(breaks('sign',8.5))
  const knock=src('transit-knock.js')
  assert.match(knock,/fell\(q,b\.a,v\.speed,false,true\)/)
  assert.match(src('things.js'),/if\(!quiet\)on\.broke/)
  assert.match(src('features.js'),/import '\.\/transit-knock\.js'/)
  // bus lanes are measured on the bundled line by the server: moved with it
  assert.match(src('buses.js'),/r\.moved\?\.\(a\)/)
})
