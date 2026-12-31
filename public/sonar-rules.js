// B2212: the submarine's sonar: what comes back of a sound sent one way. It says neither what is there nor where to go: one turns the
// beam, hears how long the echo takes, how loud and how clean it is, and reads the picture. Pure: sub-crew.js plays and draws it, the
// tests measure it. Bearings are radians to the right of the bow; distances are metres.
export const beam=.21            // half of how wide it hears, to where little is left
export const speed=600           // how fast sound goes here: slower than in water, so that one hears near from far
export const reaches=[150,300,600] // how far it listens: far takes longer
export const turnRate=.95        // radians a second under the operator's hand
export const longest=.35         // silence after the farthest echo
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Seconds from one ping to the next, and from a ping to the echo from d metres.
export const period=reach=>2*reach/speed+longest
export const delay=d=>2*d/speed
// How much the boat's own noise hides: 0 when it lies still under water … .8 at full speed; on the surface the waves as well.
export const noiseOf=(going,depth)=>clamp(clamp(Math.abs(going),0,1)*.65+(depth<3?.25:0),0,.8)
// How much of a sound is left that hits something of size big at d metres, off radians from the middle of the beam.
export function strength(big,d,off,noise=0){
  const q=off/beam
  return big*Math.exp(-q*q*1.5)/(1+(d/280)**2)*(1-noise)
}
export const faint=.06 // weaker is not heard
// The echoes of one ping, the nearest first: [{d, x, z, level 0…1, kind}]. kind: 'hard' (metal, timber: short and clean), 'soft' (fish:
// long and dull) or 'bank' (rock that rises: dull and wide). o: {x, z, way (the world's heading the beam looks along: 0 is −z, as a boat's a),
// reach, noise, things: [{x, z, big, soft}], floor: (x,z) => depth, or null}.
export function echoes({x,z,way,reach,noise=0,things=[],floor=null}){
  const out=[]
  for(const t of things){
    const u=t.x-x,v=t.z-z,d=Math.hypot(u,v);if(d>reach||d<4)continue
    const level=strength(t.big,d,wrap(Math.atan2(-u,-v)-way),noise)
    if(level>faint)out.push({d,x:t.x,z:t.z,level:Math.min(1,level),kind:t.soft?'soft':'hard'})
  }
  if(floor){
    // Where the floor climbs steeply towards the boat's own depth it answers too, never louder than a wreck.
    const sx=-Math.sin(way),sz=-Math.cos(way),step=Math.max(10,reach/30);let last=floor(x+sx*step,z+sz*step),hit=-99
    for(let d=2*step;d<=reach;d+=step){
      const h=floor(x+sx*d,z+sz*d),up=(last-h)/step*10;last=h
      if(up<1.6||d-hit<step*3)continue
      const level=strength(clamp((up-1.2)/7,0,.4),d,0,noise);if(level>faint){hit=d;out.push({d,x:x+sx*d,z:z+sz*d,level,kind:'bank'})}
    }
  }
  return out.sort((a,b)=>a.d-b.d)
}
// How an echo sounds: seconds till it comes, how loud, Hz and how long; near is brighter than far, hard cleaner than soft.
export const tone=e=>({after:delay(e.d),loud:Math.round(e.level*100)/100,hz:Math.round((e.kind==='hard'?1180:e.kind==='soft'?760:520)-Math.min(320,e.d*.5)),long:e.kind==='hard'?.16:e.kind==='soft'?.34:.42,clean:e.kind==='hard'})
// A bearing and a distance in words for the captain, no finer than one can steer by.
const ways=['otse ees','paremal ees','paremal','paremal taga','taga','vasakul taga','vasakul','vasakul ees']
export const side=b=>ways[((Math.round(wrap(b)/(Math.PI/4))%8)+8)%8]
export const inWords=(b,d)=>side(b)+', umbes '+Math.max(10,Math.round(d/(d<100?10:50))*(d<100?10:50))+' m'
// What the operator tells the captain, as it may come over the wire: {b, r} or null.
export const validCall=o=>o&&Number.isFinite(o.b)&&Math.abs(o.b)<=7&&Number.isFinite(o.r)&&o.r>=0&&o.r<=reaches.at(-1)+50?{b:Math.round(wrap(o.b)*100)/100,r:Math.round(o.r)}:null
