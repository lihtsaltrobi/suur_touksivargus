// B1644, B1645: what the ground and the pavements show at walking distance. Pure, for ground-detail.js, winter.js,
// city.js and the tests.
// B1644: the aerial photo is 512 texels over a 300 m tile, some 60 cm each: magnified at the feet it is a smear, and
// under snow nothing was left of it at all. A small baked detail map (bake: grass blades and clumps, grit, the snow's
// wind ripples and lumps with their slopes for the light) lies over it twice, at DETAIL.near and DETAIL.far metres,
// in patches each turned its own way (B1775, laidGLSL below); mipmapped and filtered anisotropically (ANISO by the quality tier), so it stays sharp at a
// low angle and calms to its mean far off instead of shimmering.
// B1645: a street's pavement is laid in the street's own frame (metres along the kerb, metres from it), so the joints
// along it run on to the distance as lines and only the ones across fade, to their share of tone. B1646: asphalt, a
// wide one split for bikes, cobbles in the old towns (PAVEMENT, pavementKind); pavers on pedestrian streets.
// The granite kerb catches the light on its arris and shows its upright face; in winter the snow lies in patches, in
// the joints, on the kerb's top in places and never on its face (SNOW).

import {roadClass} from './jams-rules.js'
import {inOldTown,onToompea} from './oldtown-rules.js'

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
// grain shows on a gravel, dirt or grass road or path (winter.js road patch, laid at stones metres).
// B1775: snowSize: how many times larger the map lies under snow, so its ripples keep their size; calm: the metres a
// pixel spans across the view from which the map fades and where it is gone to its mean; patch: see laidGLSL.
export const DETAIL={size:256,near:2,far:3,period:60,snowSize:1.9,stones:[1.1,1.7],calm:[.025,.12],
  patch:{trend:[.19,.115],wave:4.6,even:.72},grass:.42,grit:.2,snow:.12,bump:.7,trodden:.28,gravel:.9}

// B1646 (rob): "our pavements are asphalted; wider ones are split in two, for bikes and for people; paved are the old
// town and the pedestrian streets", and the old towns (Tallinn, Tartu, Pärnu, Viljandi) have cobblestones. So a
// street's pavement is asphalt (PAVEMENT asphalt), a wide one with its half at the kerb red for bikes (split) unless
// the street has cycle lanes or a cycle path of its own runs beside it, an old town's cobbled street and its
// pavements cobbles; pavers only on pedestrian streets (a named footway: the archives keep no highway tag, and a plain
// footway is rarely named). Everything else (setts, pavers, gravel the map says a way is made of) stays as it was.
// The pavement's look by the street's wear (asphalt-rules.js wear, .02..96). asphalt: color its linear shade new and
// worn; grain: how much its pale and dark stones show close up; crack: its cracks' darkness at full wear; patch: the
// share of its 3 x 1.7 m lots dug up and relaid darker at full wear (patches more), seam: the dark sealed joint along
// the kerb, metres. cobbles: size of a stone in metres, gap: the share of a stone's radius in its dark joint, grey and
// brown: their linear colours, gaps: the joints', tone: one stone's spread of shade, dome: how far its rounded top
// tilts the light. base: the wear of a pavement without a street code (a bend or a fork's piece of another way);
// stain: oil and gum, more with wear; spray: the road's spray over the first metre.
export const PAVING={
  asphalt:{color:[[.12,.12,.125],[.2,.198,.195]],grain:.16,crack:.45,patch:[.12,.3],seam:.05},
  cobbles:{size:.15,gap:.14,grey:[.2,.19,.18],brown:[.22,.16,.11],gaps:[.03,.027,.024],tone:.45,dome:.9},
  base:.46,stain:.1,spray:.12
}
// The kinds of a street's pavement and of a footway, as the shader numbers them.
export const PAVEMENT={asphalt:0,split:1,cobbles:2,pavers:3}
const KINDS=Object.keys(PAVEMENT)
// The road shader's pattern number of a cobbled carriageway or footway (road-surface.js classes run 0..7).
export const COBBLES=8
// The divided pavement. from: the pavement's width (metres from the carriageway, kerb-rules.js walkWidth, narrowed by the
// houses) from which it is split; the bike half at the kerb: share of the pavement past the kerb's stone, between min
// and max metres; line: the white line between the halves; color: its red, the cycle paths' (cycle-ways-rules.js red)
// as the shader sees it (linear).
const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
const rgb=hex=>[(hex>>16)&255,(hex>>8)&255,hex&255].map(v=>+linear(v/255).toFixed(4))
export const SPLIT={from:3.5,stone:.5,share:.5,min:1.5,max:2.5,line:.1,color:rgb(0xa9473a)}
// Metres of the bike half of a pavement W metres wide, down to a tenth (the walkers keep the rest); 0 where it is not
// split.
export function bikeWidth(W){
  if(!(W>=SPLIT.from))return 0
  return Math.floor(clamp((W-SPLIT.stone)*SPLIT.share,SPLIT.min,SPLIT.max)*10+1e-6)/10
}

// The old towns, in game metres or by their labels (areas.js labelsAt: county, town, district, quarter). lanes: a
// narrow street there with no surface on the map (a street of the 'street' class under 7 m) is cobbled too; where the
// map is detailed (Tallinn) or the district reaches into newer streets (Rakvere) only the ones it says are setts or
// paving stones. Tallinn: the walled town and Toompea (oldtown-rules.js); Pärnu: the old town inside Ringi and
// Vallikäär, from its streets in the archive; Narva's old town was rebuilt in Soviet times with asphalt.
// stone: B1276: the ground between its houses is stone too (stone-ground-rules.js).
export const PARNU=[[-12760,117110],[-12120,117110],[-12120,117700],[-12760,117700]]
const inRing=(ring,x,z)=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,c]=ring[i],[e,d]=ring[j]
    if((c>z)!==(d>z)&&x<(e-a)*(z-c)/(d-c)+a)hit=!hit
  }
  return hit
}
export const OLD_TOWNS=[
  {name:'Tallinn',at:(x,z)=>inOldTown(x,z)||onToompea(x,z),lanes:false,stone:true},
  {name:'Tartu',town:'Tartu',quarter:'Vanalinna asum',lanes:true,stone:true},
  {name:'Viljandi',town:'Viljandi',district:'Vanalinna linnaosa',lanes:true,stone:true},
  {name:'Pärnu',at:(x,z)=>inRing(PARNU,x,z),lanes:true,stone:true},
  {name:'Rakvere',town:'Rakvere',district:'Vanalinna linnaosa',lanes:false},
]
// The old town at x,z with these labels, or null.
export function oldTownAt(labels=[],x=NaN,z=NaN){
  const [,town='',district='',quarter='']=labels||[]
  for(const o of OLD_TOWNS){
    if(o.at?o.at(x,z):o.town===town&&(!o.district||o.district===district)&&(!o.quarter||o.quarter===quarter))return o
  }
  return null
}
const stones=new Set(['sett','paving_stones'])
// Whether a carriageway (or a footway) in this old town is cobbled.
export function cobbled(way,old){
  if(!old||!way)return false
  if(stones.has(way.surface))return true
  return !!old.lanes&&!way.surface&&way.width<7&&roadClass(way)==='street'
}
// What a street's pavement is: cobbles beside a cobbled street, split where it is wide (W metres) and the street has
// no cycle lanes (cycle) and no cycle path beside it (beside), else asphalt.
export function pavementKind(way,{old=null,W=2,cycle=false,beside=false}={}){
  if(cobbled(way,old))return 'cobbles'
  if(bikeWidth(W)>0&&!cycle&&!beside)return 'split'
  return 'asphalt'
}
// What a footway is (way.width under 4, not a swept cycle path): cobbles in an old town where the map says stones,
// pavers on a pedestrian street (a named one with no surface on the map), plain asphalt on the rest that has none;
// null: the map's own surface (road-surface.js pattern).
export function footwayKind(way,old=null){
  if(cobbled(way,old)&&stones.has(way?.surface))return 'cobbles'
  if(way?.surface)return null
  return way?.name?'pavers':'asphalt'
}
// The number the road shader reads on a pavement or footway: minus one, minus its kind, minus four times its bike
// half in tenths of a metre, minus its street's wear (as asphalt-rules.js code, its kerbs bits free on a pavement).
export const pavementCode=(kind,wear=PAVING.base,bike=0)=>-(1+PAVEMENT[kind]+4*Math.round(clamp(bike,0,9.9)*10)+clamp(wear,.02,.96))
export function pavementOf(v){
  if(!(v<-.5))return null
  const c=-v-1,bits=Math.floor(c)
  return {kind:KINDS[bits&3],bike:(bits>>2)/10,wear:c-bits}
}

// The granite kerb: arris: how far its rounded road edge tilts the light, over round metres; face: the upright face's
// shade (road grime); top: the granite top a little lighter than the pavement's grey, so the edge reads.
export const KERB_LOOK={arris:.9,round:.03,face:.62,top:1.12}

// Winter on the kerb: kerb: the share of the kerb's top under snow; upright: the |normal.y| from which a face holds
// snow (below the first none, over the second all); wet: the shade of its wet upright face.
// B1668 (rob: "Vaata mingeid lumise tänava pilte netist"): winter as the photos of Tallinn's and Helsinki's streets
// show it (winter.js road patch; colours linear). The B1645 patches cleared to the stones and the B1652 painted bank
// are gone: they read as camouflage and as a painted band.
// walk, a street's pavement: packed: its packed, trampled snow, off-white to a light beige grey; worn: its walking
// lane's wet, grey-brown slush with grit (over the stones' own colour), wear: how far the lane goes to it; lane: the
// lane's half width (metres, wandering), from: metres from the kerb's face where the walkers' room begins (past the
// bank), middle: at most how far past that the lane runs (on a wide pavement it keeps to the same line, so pieces of
// a street meet); prints: footprints a metre (their noise's frequency); relief: how far they tilt the light.
// road, the carriageway: snow: a side street's packed snow, cleared: a main road's, side and main: the half widths
// (metres) between which a street counts as either, often: the wear (asphalt-rules.js) under which a road counts as a
// main one, cleared often, and over which as a street; lane: metres a lane (for its two wheel tracks), gauge: metres
// between a car's wheels, track: a track's half width, wobble: how far the tracks wander across; slush: the grey-brown
// slush thrown up beside the tracks and heaped between them, wet: the wet asphalt in the tracks, kerb: the compacted
// snow by the kerb (times the snow's white), foot: the dark slush at the bank's foot.
// heap: the plough's bank (snow-bank-rules.js): grime: its road-facing side's grey-brown, dirt: how far it goes to it;
// relief: its lumps' tilt. paint: the share of the markings hidden under the snow; gloss: the roughness of what is wet.
export const SNOW={kerb:.45,upright:[.55,.8],wet:.78,
  walk:{packed:[.68,.665,.635],worn:[.25,.225,.195],wear:.8,lane:.55,from:1.3,middle:1.1,prints:3.2,relief:.09},
  road:{snow:[.58,.59,.6],cleared:[.4,.395,.39],side:4,main:7,often:[.18,.38],lane:3.3,gauge:1.6,track:.3,wobble:.4,
    slush:[.3,.27,.23],wet:[.05,.047,.045],kerb:.8,foot:[.14,.13,.115]},
  heap:{grime:[.34,.31,.27],dirt:.9,relief:.28},
  paint:.6,gloss:.55}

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
// B1775: the map laid so that its repeat is never read. The ground is cut into winding patches some metres wide (the
// bands of patches(): a slope of the ground plan, DETAIL.patch.trend, bent by a slow noise, wave), and in each the map
// lies turned and shifted its own way. Two readings take turns: each has faded out where its patch ends, so there is no
// seam and no third reading. patches: the two patches' numbers at w and the first one's share.
// laid: patch k's reading at p (px, py: what p changes by over a pixel, taken outside any branch), about zero, its slopes turned back to the world's axes. The turn is a whole number of
// maps both ways over DETAIL.period metres, so a tile's edge (300 m) falls on the same place in every patch.
// evened: two readings mixed half and half have less contrast than one; this keeps it the same everywhere (even: the
// contrast of the two readings of B1644).
export const laidGLSL=`
      vec3 patches(vec2 w,float slow){float k=.5*(dot(w,vec2(${DETAIL.patch.trend}))+${DETAIL.patch.wave}*slow);
        return vec3(floor(k),floor(k+.5)+.5,smoothstep(.1,.9,1.-abs(2.*fract(k)-1.)));}
      vec4 laid(vec2 p,float k,float metres,vec2 px,vec2 py){float n=${DETAIL.period}./metres,t=6.2831853*fract(k*.7639320+.13);
        vec2 m=floor(n*vec2(cos(t),sin(t))+.5);
        mat2 T=mat2(m.x,m.y,-m.y,m.x)/${DETAIL.period}.;vec4 d=textureGrad(uDetail,T*p+fract(k*vec2(.7548777,.5698403)),T*px,T*py)-.5;
        return vec4(d.rg,vec2(m.x*d.b+m.y*d.a,m.x*d.a-m.y*d.b)/n);}
      float evened(float a){return ${DETAIL.patch.even}/sqrt(a*a+(1.-a)*(1.-a));}`

// A hash in [0,1) of integer lattice points, wrapped to a period so the map tiles.
function hash(i,j,p,seed){
  i=((i%p)+p)%p;j=((j%p)+p)%p
  let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(seed,1274126177)
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16
  return (h>>>0)/4294967296
}
// Smooth value noise with cells cells across the unit square, periodic over it.
export function noise(u,v,cells,seed){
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
