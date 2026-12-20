// B1644, B1645: what the ground and the pavements show at walking distance. Pure, for ground-detail.js, winter.js,
// city.js and the tests.
// B1644: the aerial photo is 512 texels over a 300 m tile, some 60 cm each: magnified at the feet it is a smear, and
// under snow nothing was left of it at all. A small baked detail map (bake: grass blades and clumps, grit, the snow's
// wind ripples and lumps with their slopes for the light) lies over it twice, at DETAIL.near and DETAIL.far metres, the
// second at right angles; mipmapped and filtered anisotropically (ANISO by the quality tier), so it stays sharp at a
// low angle and calms to its mean far off instead of shimmering.
// B1645: a street's pavement is laid in the street's own frame (metres along the kerb, metres from it), so the joints
// along it run on to the distance as lines and only the ones across fade, to their share of tone: pavers on a main or
// new street, concrete slabs on an older one, worn asphalt on the oldest (PAVING, by the street's wear, asphalt-rules.js).
// The granite kerb catches the light on its arris and shows its upright face; in winter the snow lies in patches, in
// the joints, on the kerb's top in places and never on its face (SNOW).

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const fract=v=>v-Math.floor(v)

// Texture filtering by the quality tier (quality-rules.js steps, 0 the sharpest): the renderer clamps it to what the
// graphics card can do.
export const ANISO=[16,8,4,4,4]
export const anisotropy=(level=0)=>ANISO[clamp(Math.floor(Number(level)||0),0,ANISO.length-1)]

// The ground's detail map. size: texels a side; near, far: metres it is laid over (both divide period, which divides
// a 300 m tile, so the tiles meet without a seam and the map is placed from each tile's own corner, precise far from
// the world's origin); grass: how much the blades and clumps lighten and darken green ground (share either way),
// grit: the same for bare ground and paving in the photo, snow: for the snow's tone; bump: how far the slopes of the
// snow tilt the light; trodden: how grey the snow goes over the photo's paving and paths; gravel: how much the map's
// grain shows on a gravel, dirt or grass road or path (winter.js road patch, laid at half of near and at near).
export const DETAIL={size:256,near:2,far:5,period:10,grass:.42,grit:.2,snow:.12,bump:.7,trodden:.28,gravel:.9}

// The pavement by the street's wear (asphalt-rules.js wear, .02..96): pavers below slabs.from, slabs below
// asphalt.from, then asphalt. size: metres along and across the kerb; joint: its width in metres; tone: the spread of
// one stone's shade; bevel: how far a stone's rounded edge tilts the light, over edge metres; tilt: how far an old
// slab heaves; crack: the share of slabs cracked at full wear; grey: how much of the pavement's warm colour goes to
// grey and shade how much darker it is; dark: how much a joint darkens; base: the wear of a pavement without a street code (a bend, a fork's piece of
// another way). stain: oil and gum, more with wear; spray: the road's spray over the first metre.
export const PAVING={
  pavers:{size:[.2,.1],joint:.004,tone:.16,bevel:.5,edge:.012,grey:.85,dark:.38,shade:.86},
  slabs:{from:.4,size:[.5,.5],joint:.008,tone:.2,bevel:.6,edge:.02,tilt:.06,crack:.35,grey:.7,dark:.42,shade:.94},
  asphalt:{from:.7,color:[.36,.36,.37],crack:.5},
  base:.46,stain:.1,spray:.16
}
export const kindOf=wear=>wear<PAVING.slabs.from?'pavers':wear<PAVING.asphalt.from?'slabs':'asphalt'

// The granite kerb: arris: how far its rounded road edge tilts the light, over round metres; face: the upright face's
// shade (road grime); top: the granite top a little lighter than the pavement's grey, so the edge reads.
export const KERB_LOOK={arris:.9,round:.03,face:.62,top:1.12}

// Winter on the pavement and the kerb: pavement: the share of a street's pavement under packed snow (the rest cleared
// to the stones, wet (wet: their shade), with snow in the joints), path: the same for a footway; joints: how white the
// joints of the cleared stones are; bank: metres of the plough's bank along the kerb; kerb: the share of the kerb's
// top under snow; upright: the |normal.y| from which a face holds snow (below the first none, over the second all).
export const SNOW={pavement:.5,path:.6,joints:.75,bank:.35,kerb:.45,upright:[.55,.8],wet:.78}

// The share of a pixel footprint a wide (cells) round c that falls on joints of half width w at whole cells: the
// box-filtered pulse train, exact for any footprint, so a joint is crisp near, a faint line a bit further and its mean
// share (2 w) far off, along each axis on its own. The GLSL in winter.js (pulse) is the same.
export function pulse(c,a,w){
  const I=x=>Math.floor(x)*2*w+Math.min(fract(x),w)+Math.max(0,fract(x)-(1-w))
  if(!(a>1e-6))return Math.min(fract(c),1-fract(c))<w?1:0
  return clamp((I(c+a/2)-I(c-a/2))/a)
}
export const pulseGLSL=`float pulseI(float x,float w){float f=fract(x);return floor(x)*2.*w+min(f,w)+max(0.,f-(1.-w));}
      float pulse(float c,float a,float w){a=max(a,1e-4);return clamp((pulseI(c+a*.5,w)-pulseI(c-a*.5,w))/a,0.,1.);}`

// ---- the detail map
// A hash in [0,1) of integer lattice points, wrapped to a period so the map tiles.
function hash(i,j,p,seed){
  i=((i%p)+p)%p;j=((j%p)+p)%p
  let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(seed,1274126177)
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16
  return (h>>>0)/4294967296
}
// Smooth value noise with cells cells across the unit square, periodic over it.
function noise(u,v,cells,seed){
  const x=u*cells,y=v*cells,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j
  const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy)
  const a=hash(i,j,cells,seed),b=hash(i+1,j,cells,seed),c=hash(i,j+1,cells,seed),d=hash(i+1,j+1,cells,seed)
  return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy
}
export const GRASS_SPREAD=.18
// RGBA bytes, size texels a side, tiling: r the grass (blades over clumps, a few dark gaps), g the snow's height (wind
// ripples bent by lumps, over soft lumps and a fine grain), b and a its slopes along x and y (.5 flat).
export function bake(size=DETAIL.size){
  const out=new Uint8Array(size*size*4),h=new Float32Array(size*size),g=new Float32Array(size*size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,k=y*size+x
    // Blades of a centimetre or two over clumps of 10..50 cm, which still show at walking distance once the blades are
    // gone to their mean; dark gaps between the clumps and pale tips.
    const blades=noise(u,v,128,1)*.3+noise(u,v,48,2)*.2+noise(u,v,16,3)*.25+noise(u,v,6,11)*.25,gap=noise(u,v,24,4)
    g[k]=blades-(gap<.25?.08:0)+(noise(u,v,128,5)>.84?.06:0)
    // Ripples with whole waves across the map (7 along x, 3 along y; 2 and 6 the other way), so they tile, bent by
    // the lumps and each only in patches, so no row of them repeats.
    const bend=noise(u,v,4,6)-.5,r1=Math.sin(2*Math.PI*(7*u+3*v+2.2*bend)),r2=Math.sin(2*Math.PI*(-2*u+6*v+1.8*bend))
    const m1=Math.max(0,noise(u,v,3,9)*2-.8),m2=Math.max(0,noise(u,v,3,12)*2-.8)
    const lumps=noise(u,v,3,7)*.6+noise(u,v,8,8)*.4
    h[k]=.5*lumps+.12*(m1*r1+m2*r2)+.1*noise(u,v,24,13)+.06*noise(u,v,64,10)
  }
  // The grass about its mean, GRASS_SPREAD a standard deviation, so DETAIL.grass says how strong it shows.
  let sum=0,sq=0
  for(const v of g){sum+=v;sq+=v*v}
  const mean=sum/g.length,sd=Math.sqrt(Math.max(1e-9,sq/g.length-mean*mean))
  for(let k=0;k<g.length;k++)out[k*4]=Math.round(clamp(.5+(g[k]-mean)/sd*GRASS_SPREAD)*255)
  // The height stretched to 0..1; the slopes from the wrapped neighbours, height per texel times scale, so a ripple's
  // flank lies about .3 off flat (.5).
  let lo=Infinity,hi=-Infinity
  for(const v of h){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  for(let k=0;k<h.length;k++)h[k]=(h[k]-lo)/(hi-lo||1)
  const scale=size/40
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x,at=(i,j)=>h[((j+size)%size)*size+(i+size)%size]
    const gx=(at(x+1,y)-at(x-1,y))/2*scale,gy=(at(x,y+1)-at(x,y-1))/2*scale
    out[k*4+1]=Math.round(h[k]*255)
    out[k*4+2]=Math.round(clamp(.5+gx)*255)
    out[k*4+3]=Math.round(clamp(.5+gy)*255)
  }
  return out
}
