import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {network,access,roadRoute,follow,find,distanceText,stepped,steps} from '../public/trip-rules.js'

const data=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
const net=network(data),town=name=>{const [,x,z]=data.towns.find(t=>t[0]===name);return {x,z}},office={x:0,z:0}
const small=roads=>network({roads})

test('Tallinn to Tartu follows one unbroken road of the right length',()=>{
  const r=roadRoute(net,office,town('Tartu'))
  assert.ok(r.metres>178000&&r.metres<195000,r.metres);assert.equal(r.ferry,false)
  for(let i=1;i<r.points.length;i++)assert.ok(Math.hypot(r.points[i][0]-r.points[i-1][0],r.points[i][1]-r.points[i-1][1])<9000)
  // It passes Põltsamaa and ends in Tartu.
  const p=town('Põltsamaa'),t=town('Tartu');assert.ok(r.points.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<3500));assert.ok(Math.hypot(r.points.at(-1)[0]-t.x,r.points.at(-1)[1]-t.z)<700)
})
test('every town can be reached from the office and back, and only islands need a ferry',()=>{
  for(const [name,x,z] of data.towns){
    const a=roadRoute(net,office,{x,z}),b=roadRoute(net,{x,z},office),straight=Math.hypot(x,z)
    assert.ok(a&&b,name);assert.ok(a.metres<straight*1.75+2500,name+' '+a.metres);assert.ok(Math.abs(a.metres-b.metres)<6000+a.metres*.05,name)
    assert.equal(a.ferry,['Kuressaare','Kärdla'].includes(name),name)
  }
})
test('B1016: a way against a one-way street is only taken where there is no other road',()=>{
  // A one-way road 0 → 1 of 1 km, and a two-way detour 1 → 2 → 0 of 2.4 km.
  const roads=c=>[[c,1,0,1,0,0,1000,0],[c,0,1,2,1000,0,0,1000],[c,0,2,0,1000,1000,-1000,-1000]],n=small(roads(0))
  assert.equal(Math.round(roadRoute(n,{x:100,z:0},{x:900,z:0}).metres),800)
  assert.ok(roadRoute(n,{x:900,z:0},{x:100,z:0}).metres>2400,'a trunk road is never driven backwards')
  assert.ok(roadRoute(small(roads(2)),{x:900,z:0},{x:100,z:0}).metres>2400)
  assert.equal(Math.round(roadRoute(small(roads(2).slice(0,1)),{x:900,z:0},{x:100,z:0}).metres),800)
  assert.equal(access(n,500,-30)[0].d,30);assert.equal(roadRoute(small([]),office,office),null)
})
test('progress runs along the route, reports how far off it is and survives a jump',()=>{
  const f=follow([[0,0],[1000,0],[1000,1000]])
  const left=q=>Math.round(f.at(q).left);assert.equal(left({x:400,z:10}),1600);assert.equal(f.now.off,10);assert.equal(left({x:1000,z:700}),300)
  assert.equal(left({x:100,z:0}),1900);assert.ok(f.at({x:500,z:400}).off>300)
})
test('search finds towns without Estonian letters and puts the best match first',()=>{
  const list=data.towns.map(([name])=>({name}))
  assert.equal(find(list,'pold')[0],undefined);assert.equal(find(list,'polts')[0].name,'Põltsamaa');assert.equal(find([{name:'Rakvere jaam'},{name:'Rakvere'}],'rakv')[0].name,'Rakvere');assert.equal(find(list,'Tar')[0].name,'Tartu');assert.equal(find(list,'nuia')[0].name,'Karksi-Nuia');assert.deepEqual(find(list,'  '),[])
  assert.equal(distanceText(186400),'186 km');assert.equal(distanceText(5240),'5,2 km');assert.equal(distanceText(512),'510 m')
  assert.equal(stepped(0,-1),0);assert.equal(stepped(steps.length-1,1),steps.length-1)
})
