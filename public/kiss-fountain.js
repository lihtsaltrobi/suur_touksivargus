// B1607: the fountain of Tartu's Raekoja plats in front of the town hall, in a made-up form after the kissing
// students: a round stone basin, a plinth and two bronze figures leaning into a kiss under one umbrella, the water
// running off its rim. Its place and size come from the landmark's "fountain" (landmark-rules.js).
import {group,box,cyl,orb,spire} from './art.js'

const bronze='#6e5636',stone='#9a948a',water='#6f9fb8'
export function kissFountain(t,e){
  const f=e.fountain,yb=t.height(f.x,f.z),g=group(t.g,f.x,yb,f.z,f.a)
  g.name='Purskkaev'
  cyl(g,stone,0,.3,0,f.r*2,.6,f.r*2)
  cyl(g,water,0,.56,0,f.r*2-.5,.1,f.r*2-.5)
  cyl(g,stone,0,.9,0,1.6,1.4,1.6)
  // The two: bodies leaning in, heads all but touching, an arm round the other.
  for(const k of [-1,1]){
    const body=cyl(g,bronze,k*.32,2.45,0,.5,1.7,.42);body.rotation.z=k*.16
    cyl(g,bronze,k*.22,1.85,0,.36,.9,.3)
    orb(g,bronze,k*.17,3.5,0,.36,.4,.36)
    const arm=box(g,bronze,k*.05,2.9,.12,.6,.12,.12);arm.rotation.z=-k*.3
  }
  // The umbrella over both, held up by one of them, and the water falling off its rim.
  cyl(g,bronze,.28,3.6,.1,.05,1.3,.05)
  spire(g,bronze,.1,4.45,.05,2.3,.55,2.3)
  for(let k=0;k<6;k++){const a=k*Math.PI/3;cyl(g,water,.1+Math.cos(a)*1.1,2.5,.05+Math.sin(a)*1.1,.06,3.7,.06)}
  t.solids.push({line:f.line,h:yb+1.6,minX:f.x-f.r,maxX:f.x+f.r,minZ:f.z-f.r,maxZ:f.z+f.r})
}
