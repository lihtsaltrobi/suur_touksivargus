// B2432: where the lightning strikes, how it flickers and when it is heard. Each strike of the shared storm (weather-rules.js bolt, every 13 s) falls
// somewhere in every CELL of the map, so whoever stands near sees the nearest at the same place as the others. Pure: weather.js picks the strike,
// thunder.js draws it, weather-paint.js lights the clouds round it.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const CELL=1150,SOUND=343,SHOWS=.62
export const some=(a,b,c)=>{let t=Math.imul(a*73856093^b*19349663^c*83492791,0x5bd1e995);t^=t>>>15;t=Math.imul(t,0x2c1b3c6d);t^=t>>>12;t=Math.imul(t,0x297a2d39);return((t^t>>>15)>>>0)/4294967296}
// The strike n nearest to x, z: {x, z, d: metres off, seed, ground: it comes down, not only from cloud to cloud}.
export function strikeAt(n,x,z,out={}){
  const ci=Math.floor(x/CELL),cj=Math.floor(z/CELL);out.d=Infinity
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
    const px=(i+.08+.84*some(i,j,n*3+1))*CELL,pz=(j+.08+.84*some(i,j,n*3+2))*CELL,d=Math.hypot(px-x,pz-z)
    if(d<out.d){out.d=d;out.x=px;out.z=pz;out.seed=some(i,j,n*3+3)}
  }
  out.ground=out.seed>.25;return out
}
// How bright it is `age` seconds on: two to four strokes, each dying within a twentieth of a second. 1 as it begins.
const strokes=[[0,.11,.3],[0,.07,.19,.36],[0,.16],[0,.09,.24]]
export function flicker(age,n=0){
  if(!(age>=0)||age>=SHOWS)return 0
  let v=0;const list=strokes[((n|0)%4+4)%4]
  for(let k=0;k<list.length;k++)if(age>=list[k])v=Math.max(v,(1-.16*k)*Math.exp(-(age-list[k])/.055))
  return v*(1-clamp((age-.5)/(SHOWS-.5)))
}
// How much of its light reaches one that far off, and after how many seconds its sound.
export const nearness=d=>.3+.7/(1+(d/700)**2)
export const late=d=>d/SOUND
// The sound at that distance: how loud, how bright (Hz of the low-pass), how slowly it swells, how long it rolls, and how much of the sharp crack is left.
export const sounds=d=>({level:1/(1+(d/750)**1.3),hz:110+900*Math.exp(-d/420),swell:.012+.4*clamp(d/1600),long:2.4+3.2*clamp(d/1400),crack:clamp(1-d/650)})
// The bolt's way from `high` metres down to the ground at 0, and its branches: [[{x, y, z, w}]], w its thickness, 1 the stem. Straight in the large, jagged in the small.
export const JOINTS=26,TWIGS=6,BENDS=8
export function boltOf(seed,high){
  const s=Math.floor(seed*1e6),r=k=>some(s,k,7)-.5,lean=[r(1)*high*.5,r(2)*high*.5],stem=[],out=[stem]
  let dx=0,dz=0
  for(let i=0;i<JOINTS;i++){
    const t=i/(JOINTS-1);if(i&&i<JOINTS-1){dx=dx*.72+r(i*2+10)*high*.075;dz=dz*.72+r(i*2+11)*high*.075}
    const k=i<JOINTS-1?Math.sin(Math.PI*t)**.5:0;stem.push({x:lean[0]*(1-t)+dx*k,y:high*(1-t),z:lean[1]*(1-t)+dz*k,w:1})
  }
  for(let b=0;b<TWIGS;b++){
    const from=stem[3+Math.floor((JOINTS-9)*(b+some(s,b,9))/TWIGS)],way=some(s,b,11)*Math.PI*2,far=from.y*(.25+.4*some(s,b,12)),twig=[]
    for(let i=0;i<BENDS;i++){const t=i/(BENDS-1),j=i?high*.035:0;twig.push({x:from.x+Math.cos(way)*far*.75*t+r(b*40+i*2+100)*j,y:from.y-far*t*(.55+.45*t),z:from.z+Math.sin(way)*far*.75*t+r(b*40+i*2+101)*j,w:.5*(1-.85*t)})}
    out.push(twig)
  }
  return out
}
