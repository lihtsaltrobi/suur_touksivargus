// B1448: where quad bikes stand and how their rider sits. Pure rules; speed and grip are in motion.js.
import {project} from './projection.js'

// Middle of a wheel: metres from the middle line, then along the length (front, rear).
export const axle=[.46,-.64,.64]
export const paints=[0xc23b2a,0x3f6b35,0x2f4f86,0xd98a1f,0x3a3d42]
// Lifeguards at the big beaches (their posts in OpenStreetMap) and the trail keepers of two ski centres: [name, lon, lat, heading].
export const posts=[
  ['Pirita rand',24.8266,59.46925,1.2,0xd98a1f],['Stroomi rand',24.68416,59.44294,1.9,0xd98a1f],['Pärnu rand',24.49873,58.37398,0,0xd98a1f],
  ['Nõmme spordikeskus',24.65304,59.38948,.4,0x3f6b35],['Tehvandi spordikeskus',26.5045,58.05355,2.2,0x3f6b35]
].map(([name,lon,lat,a,color])=>{const [x,z]=project([lon,lat]);return {name,x,z,a,color}})

// The clear ground nearest to a place, within 24 m: the quad and a step round it.
export function beside({x,z},free){
  for(let r=0;r<=24;r+=2)for(let k=0;k<(r?12:1);k++){
    const X=x+Math.sin(k*Math.PI/6)*r,Z=z+Math.cos(k*Math.PI/6)*r
    if(free(X,Z)&&[0,1,2,3,4,5].every(i=>free(X+Math.sin(i*Math.PI/3)*1.6,Z+Math.cos(i*Math.PI/3)*1.6)))return {x:X,z:Z}
  }
  return null
}
const hash=(x,z)=>{let h=Math.imul(Math.round(x),73856093)^Math.imul(Math.round(z),19349663);h=Math.imul(h^h>>>15,0x2c1b3c6d);return (h^h>>>13)>>>0}
const size=line=>Math.abs(line.reduce((s,p,k)=>k?s+line[k-1][0]*p[1]-p[0]*line[k-1][1]:0,0)/2)
// In the country, where a few low houses stand in a tile, every third such tile has one quad in a farmyard: beside the
// wall of a house, clear of streets and of the other houses. free(x,z) says whether the ground is clear.
export function farmyard(t,free){
  const houses=(t.blocks||[]).filter(b=>b.h<9&&Math.max(Math.abs(b.line[0][0]-t.x),Math.abs(b.line[0][1]-t.z))<135)
  if(!houses.length||t.blocks.length>14||t.blocks.some(b=>b.h>=12)||hash(t.x,t.z)%3)return null
  for(const b of houses.map(b=>[size(b.line),b]).filter(([m])=>m>50&&m<420).sort((a,c)=>c[0]-a[0]).map(q=>q[1])){
    const turn=b.line.reduce((s,p,k)=>k?s+b.line[k-1][0]*p[1]-p[0]*b.line[k-1][1]:0,0)>0?1:-1
    for(let k=1;k<b.line.length;k++){
      const [x,z]=b.line[k-1],[u,v]=b.line[k],len=Math.hypot(u-x,v-z);if(len<5)continue
      const nx=(v-z)/len*turn,nz=-(u-x)/len*turn,X=(x+u)/2+nx*1.6,Z=(z+v)/2+nz*1.6
      if([-1,0,1].every(d=>free(X+(u-x)/len*d,Z+(v-z)/len*d)))return {x:X,z:Z,a:Math.atan2(-(u-x),-(v-z)),color:paints[hash(X,Z)%paints.length]}
    }
  }
  return null
}
