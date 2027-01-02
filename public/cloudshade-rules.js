// B1219: the shadows of the clouds in the sky on the town (cloudshade.js draws them). The clouds (clouds-rules.js) repeat every `period` metres, so one
// square texture holds all their shadows. B2432: it is baked anew as they grow and thin out.
import {clouds,skyOf,grown,drift,period} from './clouds-rules.js'
export {period}
// The height their shadows are cast from: the bottoms of the clouds lie between about 150 and 230 m.
export const height=185
// Nothing above this is shaded, so the clouds do not darken themselves.
export const top=150
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))

// How much of the sun a point of the period square loses: 1 under the middle of a cloud, falling off over the
// outer quarter of each ball, so the edges are soft.
export const cover=d=>clamp((1-d)/.25)
// size: of the texture; cloud: the forecast's. data: the list to fill again.
const sky={}
export function bake(size=256,cloud=0,data=new Uint8Array(size*size)){
  const m=period/size;data.fill(0);skyOf(cloud,sky)
  for(const c of clouds()){
    const g=grown(c.rank,sky);if(g<=.02)continue
    for(const b of c.puffs){
      const r=b.r*g*sky.wide,x=c.x+b.x*g*sky.wide,z=c.z+b.z*g*sky.wide
      for(let iz=Math.floor((z-r)/m);iz<=Math.ceil((z+r)/m);iz++)for(let ix=Math.floor((x-r)/m);ix<=Math.ceil((x+r)/m);ix++){
        const u=(ix+.5)*m-x,v=(iz+.5)*m-z,k=((iz%size+size)%size)*size+(ix%size+size)%size,q=Math.round(255*cover(Math.sqrt(u*u+v*v)/r))
        if(q>data[k])data[k]=q
      }
    }
  }
  return data
}

// Their shadow falls away from the sun: a point on the ground is shaded by the cloud that stands up the sun's way from it. sun: unit vector towards the
// sun. What is added to a place to find it in the texture.
const gone={x:0,z:0}
export function offset(seconds,sun){
  const up=Math.max(.2,sun.y);drift(seconds,gone)
  return {x:sun.x/up*height-gone.x,z:sun.z/up*height-gone.z}
}
// How dark the shade is: nearly all of the sun is gone under a cloud, as in the shade of a house. In overcast weather
// the sun is already dimmed everywhere (weather.js) and comes from all over the sky, so the patches fade.
export const depth=({cloud,indoors})=>indoors?0:.92*(1-.8*clamp(cloud)**2)
// The texture lookup as the shader does it (wrapped, bilinear), for the tests and testApi.
export function shadeAt(data,size,x,z,o,d){
  const fx=((x+o.x)/period*size-.5)%size,fz=((z+o.z)/period*size-.5)%size
  const ax=(fx+size)%size,az=(fz+size)%size,ix=Math.floor(ax),iz=Math.floor(az),tx=ax-ix,tz=az-iz
  const at=(a,b)=>data[((b%size)*size)+(a%size)]/255
  const c=at(ix,iz)*(1-tx)*(1-tz)+at(ix+1,iz)*tx*(1-tz)+at(ix,iz+1)*(1-tx)*tz+at(ix+1,iz+1)*tx*tz
  return 1-d*c
}
