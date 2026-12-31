// B2092: the sea floor of Tallinn's bay and what lives there. Pure: the page draws it (deep-art.js), the submarine drives over it
// (sub-rules.js) and the tests measure it. The map knows where the sea is but not how deep, so the depth is made up from how far the
// land is (deep-map.js) and some hills; all of it follows from the place alone, so everybody has the same floor.
// Depths are metres under the surface, positive downwards.
import {grid,packed} from './deep-map.js'
import {wreckAt,evened,shelf,rise} from './wreck-rules.js' // B2212

// ---- The map, unpacked once.
async function unpack(){
  const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0))
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
}
export const map=await unpack()
const {x:X0,z:Z0,step:S,w:W,h:H}=grid
export const edge={x0:X0+200,x1:X0+(W-1)*S-200,z0:Z0+200,z1:Z0+(H-1)*S}
export const inside=(x,z)=>x>edge.x0&&x<edge.x1&&z>edge.z0&&z<edge.z1
// How far the nearest land is, metres.
export function offshore(x,z){
  const u=Math.max(0,Math.min(W-1.001,(x-X0)/S)),v=Math.max(0,Math.min(H-1.001,(z-Z0)/S)),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,n=j*W+i
  const a=map[n]+(map[n+1]-map[n])*f,b=map[n+W]+(map[n+W+1]-map[n+W])*f,q=(a+(b-a)*g)/4
  return q*q
}

// ---- Chance that depends on the place alone.
export function hash(i,j,k=0){let h=Math.imul(i|0,0x9e3779b1)^Math.imul(j|0,0x85ebca6b)^Math.imul(k|0,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296}
export function noise(x,z,k=0){
  const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
  const a=hash(i,j,k),b=hash(i+1,j,k),c=hash(i,j+1,k),d=hash(i+1,j+1,k)
  return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g
}
// ---- How deep it is. Off a shore it goes down quickly at first, then slowly to some forty metres.
const far=[0,25,60,130,260,500,1000,2200,4100],down=[1.6,3.2,6.5,11,16,22,29,37,43]
export const deepest=54,least=1.6
export function depthAt(x,z){
  const w=wreckAt(x,z,shelf),own=wild(x,z);if(!w)return own
  // B2212: a wreck lies on even ground of a known depth, which the server knows without this map.
  const f=evened(w,x,z);return own+(w.floor+(noise(x/11,z/11,4)-.5)*.3-own)*f
}
// How much water is over what stands there: the floor, or a wreck on it.
export const clear=(x,z)=>depthAt(x,z)-rise(x,z)
function wild(x,z){
  const d=offshore(x,z);let i=1;while(i<8&&d>far[i])i++
  const p=down[i-1],base=p+(down[i]-p)*Math.max(0,Math.min(1,(d-far[i-1])/(far[i]-far[i-1])))
  // Hills and hollows, more of them where there is room for them; ridges of rock here and there.
  const room=Math.min(1,base/16),ridge=1-Math.abs(2*noise(x/170,z/170,3)-1),rock=ridge>.86?(ridge-.86)/.14:0
  return Math.max(least,Math.min(deepest,base+room*((noise(x/240,z/240,1)-.5)*15+(noise(x/55,z/55,2)-.5)*4.5-rock*rock*5)+(noise(x/11,z/11,4)-.5)*.7))
}
// What the floor is made of there: 0 sand … 1 rock, and how much grows on it (light ends the plants, not the mussels).
export const rocky=(x,z)=>{const v=noise(x/90,z/90,5)*.65+noise(x/23,z/23,6)*.35;return Math.max(0,Math.min(1,(v-.5)*5))}
export const green=d=>Math.max(0,Math.min(1,(30-d)/16))*Math.min(1,d/4)
// How much daylight is left at a depth, 0…1.
export const daylight=d=>Math.exp(-Math.max(0,d)/20)

// ---- The floor in squares: what stands in each. cell metres a side.
export const cell=36
// Things of a square: [{kind,x,z,a,s,t}], kind: 'weed' (long, sways), 'tuft' (bladderwrack), 'stone', 'shells', 'sponge'; s size, t a tint 0…1.
export const things=(i,j,most=1)=>{
  const out=[],n=Math.round(130*most)
  for(let k=0;k<n;k++){
    const x=(i+hash(i,j,k*5+11))*cell,z=(j+hash(i,j,k*5+12))*cell,d=depthAt(x,z);if(d<2.4||offshore(x,z)<8||rise(x,z))continue
    const r=rocky(x,z),g=green(d),c=hash(i,j,k*5+13),s=hash(i,j,k*5+14),a=hash(i,j,k*5+15)*6.283,patch=noise(x/19,z/19,7)
    if(r>.35){
      if(c<.3)out.push({kind:'stone',x,z,a,s:.35+s*s*s*3.4,t:hash(i,j,k*5+16)})
      else if(c<.3+.55*g)out.push({kind:'tuft',x,z,a,s:.7+s*1.1,t:patch})
      else if(c<.95-.2*g)out.push({kind:'shells',x,z,a,s:.5+s,t:patch})
      else out.push({kind:'sponge',x,z,a,s:.4+s*.7,t:patch})
    }else if(patch>.45&&c<g)out.push({kind:'weed',x,z,a,s:.9+s*1.6,t:patch})
    else if(c>.96)out.push({kind:'stone',x,z,a,s:.25+s*s*1.2,t:s})
  }
  return out
}

// ---- Shoals and single fish near a place. Each has a home; it goes round it by the clock, so everybody meets it at the same spot.
export const kinds={
  raim:{name:'Räim',many:46,long:.24,spread:3.4,speed:1.5,up:[4,16],look:0},
  kilu:{name:'Kilu',many:60,long:.14,spread:2.6,speed:1.7,up:[5,14],look:1},
  ahven:{name:'Ahven',many:9,long:.36,spread:2.2,speed:.7,up:[1,3],look:2},
  tursk:{name:'Tursk',many:3,long:.8,spread:3.5,speed:.5,up:[.6,1.6],look:3},
  lohe:{name:'Lõhe',many:4,long:.95,spread:4,speed:2.1,up:[6,14],look:4},
  lest:{name:'Lest',many:3,long:.4,spread:5,speed:.18,up:[.07,.09],look:5},
  meduus:{name:'Meririst',many:14,long:.3,spread:9,speed:.12,up:[4,15],look:6},
  hyljes:{name:'Hallhüljes',many:1,long:2.1,spread:0,speed:2.6,up:[5,12],look:7}
}
const order=['raim','raim','kilu','ahven','ahven','tursk','lohe','lest','lest','meduus','meduus','hyljes']
export const wood=64 // metres a side of the square each shoal has its home in
export function shoalOf(i,j){
  if(hash(i,j,90)<.2)return null
  const x=(i+.2+.6*hash(i,j,91))*wood,z=(j+.2+.6*hash(i,j,92))*wood,d=depthAt(x,z);if(d<6||offshore(x,z)<45)return null
  const kind=order[Math.floor(hash(i,j,93)*order.length)],k=kinds[kind],from=k.up[0]+(k.up[1]-k.up[0])*hash(i,j,94)
  return {id:i+','+j,kind,x,z,r:k.look===5?3:8+13*hash(i,j,95),turn:hash(i,j,96)<.5?-1:1,phase:hash(i,j,97)*6.283,up:Math.max(.07,Math.min(from,d-3)),seed:Math.floor(hash(i,j,98)*1e6)}
}
// Where its middle is at t seconds, into out: x, z, a (the way it goes), up over the floor.
export function swimming(s,t,out){
  const k=kinds[s.kind],w=k.speed/s.r*s.turn,q=s.phase+w*(t%1e6),wob=1+.22*Math.sin(q*3+s.phase),dw=.66*Math.cos(q*3+s.phase)
  out.x=s.x+Math.cos(q)*s.r*wob;out.z=s.z+Math.sin(q)*s.r*wob
  const vx=(-Math.sin(q)*wob+Math.cos(q)*dw)*s.turn,vz=(Math.cos(q)*wob+Math.sin(q)*dw)*s.turn
  out.a=Math.atan2(-vx,-vz);out.up=s.up;return out
}
