// B1219: the shadows of the clouds in the sky on the town (cloudshade.js draws them). The clouds of view.js repeat
// every five cells of 340 m (cloudPeriod in weather.js), so one square texture of 1700 m holds all their shadows.
export const period=1700,cell=340,x0=-2300,z0=-1500
// The height their shadows are cast from: the bottoms of the clouds lie between about 150 and 230 m.
export const height=185
// Nothing above this is shaded, so the clouds do not darken themselves.
export const top=150
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))

// The 25 clouds of one period, as view.js lays them out (i and j 0 to 4).
export function clouds(){
  const list=[]
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const u=i,v=j,k=u+v*3
    list.push({x:x0+i*cell+(u*37+v*13)%97,z:z0+j*cell+(u*11+v*29)%83,size:1+(k%4)*.35})
  }
  return list
}
// A cloud is five balls in a row along x; seen from below each is an ellipse.
export const balls=c=>[-2,-1,0,1,2].map(n=>({x:c.x+n*13*c.size,z:c.z+(n%2)*6,rx:18.5*c.size,rz:14.5*c.size}))

// How much of the sun a point of the period square loses: 1 under the middle of a cloud, falling off over the
// outer quarter of each ball, so the edges are soft.
export const cover=d=>clamp((1-d)/.25)
export function bake(size=256){
  const data=new Uint8Array(size*size),m=period/size
  for(const c of clouds())for(const b of balls(c)){
    const ix0=Math.floor((b.x-b.rx-x0)/m),ix1=Math.ceil((b.x+b.rx-x0)/m),iz0=Math.floor((b.z-b.rz-z0)/m),iz1=Math.ceil((b.z+b.rz-z0)/m)
    for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){
      const d=Math.hypot((x0+(ix+.5)*m-b.x)/b.rx,(z0+(iz+.5)*m-b.z)/b.rz),k=((iz%size+size)%size)*size+(ix%size+size)%size
      data[k]=Math.max(data[k],Math.round(255*cover(d)))
    }
  }
  return data
}

// The clouds drift east with city time (weather.js), and their shadow falls away from the sun: a point on the ground
// is shaded by the cloud that stands up the sun's way from it. sun: unit vector towards the sun.
export const drift=seconds=>seconds*.55%period
export function offset(seconds,sun){
  const up=Math.max(.2,sun.y)
  return {x:sun.x/up*height-(680+drift(seconds))-x0,z:sun.z/up*height-z0}
}
// How dark the shade is: nearly all of the sun is gone under a cloud, as in the shade of a house. In overcast weather
// the sun is already dimmed everywhere (weather.js), so the patches matter a little less.
export const depth=({cloud,indoors})=>indoors?0:.92*(1-.3*clamp(cloud))
// The texture lookup as the shader does it (wrapped, bilinear), for the tests and testApi.
export function shadeAt(data,size,x,z,o,d){
  const fx=((x+o.x)/period*size-.5)%size,fz=((z+o.z)/period*size-.5)%size
  const ax=(fx+size)%size,az=(fz+size)%size,ix=Math.floor(ax),iz=Math.floor(az),tx=ax-ix,tz=az-iz
  const at=(a,b)=>data[((b%size)*size)+(a%size)]/255
  const c=at(ix,iz)*(1-tx)*(1-tz)+at(ix+1,iz)*tx*(1-tz)+at(ix,iz+1)*(1-tx)*tz+at(ix+1,iz+1)*tx*tz
  return 1-d*c
}
