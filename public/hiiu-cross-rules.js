// B2378: Ristimägi, the hill of crosses by the road from Kärdla to Luidja. By old custom who comes this way for the first time makes a cross of twigs found there and
// leaves it. Here the player does too: two sticks from a heap under the pines, then a cross set into the ground, which stays there for everybody: one of each player,
// KEPT in all (the oldest gives way), no words on it. Shared by the page and the server (server/crosses.mjs). Pure.
export const hill={x:-119270,z:47182}
// The path over it, as the map has it: in from the car park, out into the wood.
export const path=[[-119329.9,47157.9],[-119312.5,47178.3],[-119247.1,47185.2],[-119196.2,47197.3]]
// Crosses stand on both sides of this stretch of it.
const from=[-119304,47179.2],to=[-119229,47189.5]
export const WIDE=14,CLEAR=1.35,GAP=.42,REACH=3,KEPT=500
export const woods=['mänd','kask','kadakas']
// Metres from x,z to the stretch a-b.
const gap=(x,z,[a,b],[c,d])=>{const l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));return Math.hypot(x-a-t*(c-a),z-b-t*(d-b))}
export const offPath=(x,z)=>Math.min(...path.slice(1).map((q,i)=>gap(x,z,path[i],q)))
// The edge of the ground with crosses is no straight line.
const edge=(x,z)=>WIDE-2.4+1.6*Math.sin(x*.21+z*.13)+.8*Math.sin(x*.53-z*.37)
export const onHill=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&gap(x,z,from,to)<edge(x,z)&&offPath(x,z)>CLEAR
const cm=v=>Math.round(v*100)/100
const noise=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}
// The pines on it: [x, z, kind, size].
export const pines=(()=>{const o=[];for(let i=0;o.length<30&&i<900;i++){const x=hill.x-48+96*noise(i,1),z=hill.z-20+44*noise(i,2);if(onHill(x,z)&&offPath(x,z)>2.2&&o.every(q=>Math.hypot(q[0]-x,q[1]-z)>4.2))o.push([+x.toFixed(1),+z.toFixed(1),noise(i,3)<.8?'pine':'spruce',+(1.05+.4*noise(i,4)).toFixed(2)])}return o})()
// The crosses that have always stood there: [x, z, turn, height, lean, look]; look 0 to 2 twigs of a wood, 3 boards painted white, 4 blue, 5 grey boards. Thick by the path
// and about the trees, thinner farther off.
export const old=(()=>{
  const o=[],add=(x,z,a,h,lean,look)=>o.push([x,z,+a.toFixed(2),+h.toFixed(2),+lean.toFixed(2),look])
  for(let i=0;o.length<26&&i<2000;i++){const x=cm(hill.x-44+88*noise(i,11)),z=cm(hill.z-17+38*noise(i,12));if(onHill(x,z)&&offPath(x,z)>2&&pines.every(q=>Math.hypot(q[0]-x,q[1]-z)>1.2)&&o.every(q=>Math.hypot(q[0]-x,q[1]-z)>3))add(x,z,(noise(i,13)-.5)*1.2,1.25+1.1*noise(i,14),(noise(i,15)-.5)*.3,3+Math.floor(noise(i,16)*3))}
  for(let i=0;o.length<1100&&i<30000;i++){
    const x=cm(hill.x-48+96*noise(i,21)),z=cm(hill.z-20+44*noise(i,22));if(!onHill(x,z))continue
    const tree=pines.reduce((m,q)=>Math.min(m,Math.hypot(q[0]-x,q[1]-z)),9),by=offPath(x,z);if(noise(i,23)>Math.max(tree<1.6?1:0,1.15-by/11))continue
    if(tree<.45||o.some(q=>Math.hypot(q[0]-x,q[1]-z)<(tree<1.6?.24:.4)))continue
    add(x,z,noise(i,24)*6.28,.3+.75*noise(i,25)**1.6,(noise(i,26)-.5)*(tree<1.6?1.2:.7),Math.floor(noise(i,27)*3))
  }
  return o
})()
// Heaps of fallen twigs, each of one wood: [x, z, wood].
export const heaps=[[-119310,47175.4,0],[-119299,47182.8,1],[-119281,47179.2,2],[-119262,47186.9,0],[-119246,47182.2,1],[-119232,47191.6,2]]
export const heapBy=q=>heaps.find(([x,z])=>Math.hypot(x-q.x,z-q.z)<1.7)||null
// Whether a cross may be set up at x,z beside those of the others ([x,z,…]…), but one's own.
export const free=(x,z,others)=>onHill(x,z)&&pines.every(q=>Math.hypot(q[0]-x,q[1]-z)>.5)&&others.every(q=>Math.hypot(q[0]-x,q[1]-z)>=GAP)
// A place for it a step before who looks along a (the game's heading: ahead is -sin, -cos), or the nearest free one; null: none within reach.
export function spot(q,a,others){
  const x=q.x-Math.sin(a)*.95,z=q.z-Math.cos(a)*.95
  for(let r=0;r<=1.6;r+=.2)for(let i=0;i<(r?10:1);i++){const b=a+i*.628,u=Math.round((x+Math.cos(b)*r)*100)/100,v=Math.round((z+Math.sin(b)*r)*100)/100;if(free(u,v,others)&&old.every(q=>Math.hypot(q[0]-u,q[1]-v)>.2))return [u,v]}
  return null
}
