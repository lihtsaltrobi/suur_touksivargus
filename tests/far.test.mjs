// B1506: one straight-line distance from the player for every place, written one way, on the map and in the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {straight,distanceText,farText} from '../public/distance-rules.js'
import {goalText} from '../public/trip-rules.js'
import {projection} from '../public/minimap.js'
import {project} from '../public/projection.js'

test('distances are written one way: tens of metres, then kilometres with a comma',()=>{
  assert.deepEqual([243,994,995,1260,5240,19949,186400].map(distanceText),['240 m','990 m','1,0 km','1,3 km','5,2 km','19,9 km','186 km'])
  assert.equal(straight({x:3,z:4,y:50},{x:0,z:0,y:0}),5) // height does not count
  assert.equal(farText({x:60,z:-250},{x:147.97,z:-322.94}),'110 m')
})
// The case reported: from x 60, z -250 the map's list said 80, 100, 110 and 150 m, the HUD 120, 170, 230 and 230 m
// (the way along the streets). Now the HUD's first number is the list's, and the way is named as one.
test('the destination line starts with the same distance as the map list',()=>{
  const me={x:60,z:-250}
  for(const [shop,way] of [[{x:-15.77,z:-275.66},120],[{x:-4,z:-176},170],[{x:147.97,z:-322.94},230],[{x:197.44,z:-191.87},230]]){
    const line=goalText('Pood',me,shop,way,false),list=farText(me,shop)
    assert.ok(line.startsWith('Pood · '+list+' · teed mööda '+distanceText(way)),line)
    assert.ok(Math.abs(parseFloat(list)-straight(me,shop))<=5,list)
  }
  assert.equal(goalText('Pood',me,{x:60,z:-130},null,false),'Pood · 120 m')
  assert.equal(goalText('Pood',me,{x:60,z:-130},122,true),'Pood · 120 m · praamiga') // the same when it reads the same
})
test('the map draws world metres to scale, so its distances are the world distances',()=>{
  // The world is EPSG:3301 metres (projection.js, conformal, scale within 0.1 % in Estonia), not web-map pixels:
  // no cos(latitude) factor is missing. Tallinn's town hall and Balti jaam, about 540 m apart; Tartu, 160 km.
  const at=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
  const a=at(24.74535,59.43725),b=at(24.73748,59.44005)
  const earth=6371008.8,rad=Math.PI/180,lat=(59.43725+59.44005)/2*rad
  const true_=earth*Math.hypot((59.44005-59.43725)*rad,(24.73748-24.74535)*rad*Math.cos(lat))
  assert.ok(Math.abs(straight(a,b)/true_-1)<.01,straight(a,b)+' vs '+true_)
  const tartu=at(26.7225,58.3780),far=earth*Math.acos(Math.sin(59.43725*rad)*Math.sin(58.378*rad)+Math.cos(59.43725*rad)*Math.cos(58.378*rad)*Math.cos((26.7225-24.74535)*rad))
  assert.ok(Math.abs(straight(a,tartu)/far-1)<.01,straight(a,tartu)+' vs '+far)
  for(const zoom of [.0025,.2,4,11]){
    const {X,Y}=projection(a.x,a.z,zoom,960,720,0)
    assert.ok(Math.abs(Math.hypot(X(b.x,b.z)-X(a.x,a.z),Y(b.x,b.z)-Y(a.x,a.z))/zoom/straight(a,b)-1)<1e-9)
  }
})
