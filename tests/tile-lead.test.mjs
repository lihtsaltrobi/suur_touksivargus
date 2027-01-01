// B1669: the city is loaded and built round a point ahead of a fast player too (public/tile-ahead.js, city.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {leadPoint,velocity,lead,sky,airborne,passed} from '../public/tile-ahead.js'

test('B1669: the lead point lies some seconds of travel ahead, at most lead.most, none when slow', () => {
  assert.equal(leadPoint(0,0,3,0),null,'walking: no lead')
  assert.deepEqual(leadPoint(0,0,14,0),[56,0],'50 km/h in town: four seconds, 56 m')
  assert.ok(leadPoint(0,0,25,0)[0]>270&&lead.most<300,'B2422: 90 km/h on the open road: nearly a tile')
  for(let v=8;v<80;v++)assert.ok(leadPoint(0,0,v+1,0)[0]>=leadPoint(0,0,v,0)[0])
  const [x,z]=leadPoint(100,50,0,-80);assert.equal(x,100);assert.equal(z,50-lead.most,'fast: capped')
  assert.equal(leadPoint(0,0,500,0),null,'a teleport is no speed')
})
test('B1669: the velocity eases in from positions and forgets a long pause', () => {
  const v=velocity()
  v(0,0,0);let s
  for(let t=100;t<=3000;t+=100)s=v(t/100*2,0,t) // 20 m/s
  assert.ok(Math.abs(s[0]-20)<1&&Math.abs(s[1])<1e-9)
  assert.deepEqual(v(60,0,5000),[0,0],'two seconds without a frame: no speed')
})
test('B1669: city.js keeps the tiles round the player and round the lead, and loads both', () => {
  const src=readFileSync(new URL('../public/city.js',import.meta.url),'utf8')
  assert.ok(src.includes(':!near(t,i,j)&&!near(t,li,lj)||air&&passed('),'a tile goes only when it is near neither')
  // B1982: one loop over the nine round the player's tile and then the nine round the lead's; only one nine when they are the same.
  assert.ok(src.includes('for(let n=li===i&&lj===j?9:0;n<18;n++)')&&src.includes('(n<9?i:li)+NINE[n%9*2],b=(n<9?j:lj)+NINE[n%9*2+1]'))
  const nine=src.match(/const NINE=\[([^\]]+)\]/)[1].split(',').map(Number),pairs=nine.flatMap((u,k)=>k%2?[]:[u+','+nine[k+1]])
  assert.equal(pairs[0],'0,0','its own first')
  assert.deepEqual([...pairs].sort(),[-1,0,1].flatMap(u=>[-1,0,1].map(v=>u+','+v)).sort())
})
test('B1879: high up and fast the lead is longer, and it holds a little lower and slower than it begins', () => {
  assert.ok(airborne(44,136)&&!airborne(44,5)&&!airborne(2,136)&&!airborne(500,136),'the plane; a fast car; on a tower; a warp')
  assert.ok(!airborne(44,30)&&airborne(44,30,true)&&!airborne(44,20,true))
  assert.deepEqual(leadPoint(0,0,44,0,true),[44*sky.seconds,0]);assert.deepEqual(leadPoint(0,0,68,0,true),[sky.most,0],'the jet: capped')
})
test('B1879: flying, no more tiles live than on a drive, the one below always, and those ahead asked for long before', () => {
  for(let a=0;a<Math.PI/2;a+=.05)for(const speed of [30,44,68]){
    const vx=Math.cos(a)*speed,vz=Math.sin(a)*speed,live=new Map();let most=0
    for(let s=0;s<60;s+=.05){
      const x=vx*s,z=vz*s,i=Math.round(x/300),j=Math.round(z/300),[X,Z]=leadPoint(x,z,vx,vz,true),li=Math.round(X/300),lj=Math.round(Z/300)
      const near=(t,a,b)=>Math.abs(t.x-300*a)<=300&&Math.abs(t.z-300*b)<=300
      for(const [k,t] of live)if(!near(t,i,j)&&!near(t,li,lj)||passed(t,x,z,vx,vz,sky.gone))live.delete(k)
      for(const [a,b] of [[i,j],[li,lj]])for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){
        const t={x:(a+u)*300,z:(b+v)*300,at:s},k=t.x+','+t.z
        if(!live.has(k)&&!passed(t,x,z,vx,vz,sky.behind))live.set(k,t)
      }
      most=Math.max(most,live.size)
      const here=live.get(i*300+','+j*300);assert.ok(here,'the tile below');if(s>15)assert.ok(s-here.at>7,'asked for '+(s-here.at)+' s before')
    }
    assert.ok(most<=16,most+' tiles at '+a)
  }
})
test('B1669: the graphics setting fixes the tier the features use; Automaatne keeps the measured one', async () => {
  const {presets,presetNames,readPreset,tierOf,pixelTier,last}=await import('../public/quality-rules.js')
  assert.deepEqual(Object.values(presetNames),['Automaatne','Madal','Keskmine','Kõrge'])
  assert.equal(readPreset('low'),'low');assert.equal(readPreset('ultra'),'auto');assert.equal(readPreset(null),'auto')
  for(const k of Object.keys(presets))assert.equal(readPreset(k),k)
  for(const k of ['toString','__proto__','',undefined,0])assert.equal(readPreset(k),'auto') // B1982: looked up among the table's own names
  assert.equal(tierOf('auto',3),3);assert.equal(tierOf('high',3),0);assert.equal(tierOf('low',0),4);assert.equal(tierOf('medium',0),2)
  assert.equal(pixelTier('low',0,1),last(1),'as few pixels as this screen allows');assert.equal(pixelTier('auto',2,1),2)
  assert.equal(presets.high,0)
})
