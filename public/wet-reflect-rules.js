// B1262 (M202): lights mirrored in the wet road. Every bright thing near the camera (street lamps, the lights at the
// junctions, lit adverts and shop signs, the head and tail lamps of everything that drives) leaves a long streak of its
// own colour on wet asphalt, drawn out towards the viewer as on a real rainy night. Pure: wet-reflect.js lays the
// streaks and its shader shades them with the same numbers; how wet the road is comes from B1244 (wet-rules.js).

import {lane,lanes,fits} from './cycle-ways-rules.js'
import {loose} from './road-surface.js'

// A streak is the reflection's spread: the wet road is not a mirror but a rough one, so the light comes back over a
// small cone of angles round the mirror ray, LOBE radians each way. Seen at a grazing angle that cone covers a long
// stretch of road towards the viewer and little across it: the streak is about 1/sin(grazing) times longer than wide.
// Rain on the film roughens it (RIPPLE more cone in full rain) and breaks the streak up.
export const LOBE=.08,RIPPLE=.5
// Across, the cone is narrower than along (WIDE of it), plus the lamp's own size in metres.
export const WIDE=.14,SIZE=.35
// The streak runs EDGE cones each way from the mirror ray, where it has faded to nothing. B1641: 1.25 (was 1.5), so
// a lamp leaves an elongated but restrained streak, not a smear down the whole street.
export const EDGE=1.25
// Lights further than REACH metres from the camera leave no streak; it fades out between FADE metres (the light's
// distance), so none pops. At most CAP streaks, the brightest, in one draw.
export const REACH=120,FADE=[80,REACH],CAP=256
// Reflectance of water head on (Schlick's Fresnel); a grazing look reflects far more.
export const F0=.02
// How strong the streak is against the light it mirrors, before the Fresnel term (so ~GAIN×.6 at a grazing look).
// B1641: .6 (was .8): over a white snow bank or a lit pavement .8 came out at the screen's full, and the bloom spread it.
// B1742: .24: the streak is laid on in the screen's own values, where .6 still was .7 of full; now under half of it, well under
// the lamp's own glow (night-rules.js HALO) and under where the bloom starts at night (bloom-rules.js).
export const GAIN=.24
// B1742: the streaks' strength is their own: a light's colour is taken at most this bright, however strong the lamp's
// glow or pool is made, so later changes to the lamps leave the wet road alone.
export const LEVEL=1
// What a light whose brightest channel is `most` is multiplied by to be no brighter than LEVEL.
export const tame=most=>most>LEVEL?LEVEL/most:1
// By day the bright sky in the wet road drowns the lamps' streaks: they keep 1-DAY of their strength in full daylight.
export const DAY=.8
export const daylit=day=>1-DAY*clamp(day)
// B1641: how much of the streaks shows for the road's wet gloss g (the city's wetness × the carriageway's gloss,
// wet.js) at daylight day. It comes in slowly: a damp salted winter street (g about .18) gives a hint of a streak
// (about a tenth), a street wet from rain (g FULL and over) the whole of it. Before, 3g capped at 1 made the damp
// winter street half as bright as a soaked one.
// B1742: slower still (was .6 and 1.3): a merely damp road gives only a hint, the soaked one all of it.
export const FULL=.8,CURVE=1.5
export const strength=(g,day=0)=>clamp(g/FULL)**CURVE*daylit(day)
// A light must be this much over the road (metres) to be mirrored, and the camera too.
export const OVER=.12

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

// B1642: what the light falls on decides how it comes back. Smooth wet asphalt is the best mirror: the longest
// streak, still restrained (EDGE). A painted red cycle lane or a cycle path, paving tiles or sett and the pavement's
// flags are rougher: they scatter the light over a wider cone, so their streak is blurrier and wider (wide, × the
// asphalt's across), shorter (reach, × its length) and fainter (gain, × its strength). Snow is no mirror at all: it
// scatters the light every way, so only the lamp's soft pool of light (night.js) lies on it; grass and anything off
// the street, none.
export const SURFACE={
  road:{gain:1,wide:1,reach:1},
  lane:{gain:.35,wide:2,reach:.6},
  tiles:{gain:.3,wide:2.4,reach:.5},
  walk:{gain:.22,wide:2.6,reach:.45},
  snow:{gain:0,wide:3,reach:.4},
  off:{gain:0,wide:3,reach:.4}
}
export const SURFACES=Object.keys(SURFACE)
// The pavement beside a carriageway 4 m wide or more reaches PAVE metres past its kerb, as road-surface.js surfaceAt
// has it; a way 3 m wide or less is a path of its own (streets.js), used to its edge.
export const PAVE=3.5,PATH=3
// The ground under a streak is told from the one street nearest its mirror point, in a code of bits: 1 a red cycle
// lane along the right kerb (cycle-ways-rules.js: the way's +x side is right of its line), 2 one along the left, and
// 4 × the way's kind (WAYS).
export const WAYS={street:0,paved:1,cycle:2,foot:3}
// A way's code, or null when it is no mirror at all (gravel, dirt, grass: road-surface.js loose).
export function code(way){
  if(!way)return null
  const kind=way.surface||'asphalt'
  if(loose(kind))return null
  if(way.bike)return WAYS.cycle*4
  if(way.width<=PATH)return WAYS.foot*4
  const c=way.cycle,on=c&&way.width>=6&&fits(way.width,c)
  return (kind==='paving_stones'||kind==='sett'?WAYS.paved:WAYS.street)*4+(on&&c[0]===lanes.red?1:0)+(on&&c[1]===lanes.red?2:0)
}
// The surface at across metres right of a way's line (half width hw, code as above; snow: the season's cover 0..1).
export function part(across,hw,c,snow=0){
  const a=Math.abs(across),kind=c>>2&3,red=across>=0?c&1:c>>1&1
  if(kind>=WAYS.cycle)return a>hw+.1?'off':kind===WAYS.cycle?'lane':snow>.5?'snow':'walk'
  if(a<=hw){
    if(red&&a>hw-lane.kerb-lane.width&&a<hw-lane.kerb)return 'lane'
    return kind===WAYS.paved?'tiles':'road'
  }
  return a<=hw+PAVE?snow>.5?'snow':'walk':'off'
}
// The way nearest (x,z) of ways (as road-surface.js surfaceAt: within its pavement's reach) and its line there as
// across = nx·x + nz·z - c, metres right of it. null off every way.
// B1982: the ways are asked by the boxes round them first, all in one list of numbers kept with the tile's list of ways: most
// of a tile's points are far from the one place, and going through them all was 16 kB of garbage a picture on a drive.
const boxes=new WeakMap()
function boxesOf(ways){
  let b=boxes.get(ways)
  if(b?.length===ways.length*4)return b
  b=new Float64Array(ways.length*4);boxes.set(ways,b)
  for(let i=0;i<ways.length;i++){
    const w=ways[i],line=w.line,r=w.width/2+(w.width>=4?PAVE:.1)+.01
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(let k=0;k<line.length;k++){const x=line[k][0],z=line[k][1];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    b[i*4]=x0-r;b[i*4+1]=x1+r;b[i*4+2]=z0-r;b[i*4+3]=z1+r
  }
  return b
}
export function street(ways,x,z){
  if(!ways?.length)return null
  const box=boxesOf(ways)
  let best=Infinity,way=null,at=0
  for(let i=0;i<ways.length;i++){
    if(!(x>=box[i*4]&&x<=box[i*4+1]&&z>=box[i*4+2]&&z<=box[i*4+3]))continue
    const w=ways[i],half=w.width/2,reach=half+(w.width>=4?PAVE:.1),line=w.line
    for(let k=1;k<line.length;k++){
      const p=line[k-1],q=line[k],a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b,l=dx*dx+dz*dz||1
      const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l)),u=x-a-dx*f,v=z-b-dz*f,gap=Math.sqrt(u*u+v*v)-half
      if(gap<best&&gap<reach-half){best=gap;way=w;at=k}
    }
  }
  const c=way&&code(way)
  if(c==null)return null
  const p=way.line[at-1],q=way.line[at],dx=q[0]-p[0],dz=q[1]-p[1],s=Math.sqrt(dx*dx+dz*dz||1),nx=-dz/s,nz=dx/s
  return {way,nx,nz,c:nx*p[0]+nz*p[1],hw:way.width/2,code:c}
}
// The streak's look on a surface (with the rain's ripple, lobe()): along, the angle (radians) its light falls off
// over, so it ends EDGE of them each way from the mirror ray; spread, its half width per metre from the camera.
export const form=(surface,rain=0)=>{const S=SURFACE[surface]||SURFACE.off,l=lobe(rain);return {along:l*S.reach,spread:l*WIDE*S.wide}}

// B1641: one flat quad from the streak's near end to its far one floats over the road wherever the road sags or
// bends between them (measured up to 0.9 m over a 90 m streak by Tehnika and Luise), and that floating part, nearer
// than a bus or a car standing on the road behind it, was drawn over their lower body: the depth test was right, the
// streak was not on the road. It is drawn in ROWS rows instead, each row's edge laid on the ground there.
export const ROWS=8
// B1742: between its rows and across its width the road still bends a few centimetres over the streak and cut it with
// straight edges. Its depth (not its place in the picture) is taken as if it lay this much higher, dist metres away:
// more further off, where the rows are longer, but never over what hides the foot of a car or of a person.
export const RAISE={least:.04,grow:.004,most:.2}
export const raise=dist=>Math.min(RAISE.most,RAISE.least+RAISE.grow*Math.max(0,dist))
// How far (metres) each of the ROWS-1 inner row edges of a streak from near (height ny) to far (fy) must rise to lie
// on the ground (heights h, near to far) instead of on the straight line between its ends.
export function rises(ny,fy,h){
  const out=[]
  for(let r=1;r<ROWS;r++)out.push(h[r-1]-(ny+(fy-ny)*r/ROWS))
  return out
}

// The point on the road (ground height g) where the camera at (cx,cy,cz) sees the light at (sx,sy,sz) mirrored: the
// line from the camera to the light's mirror image under the road meets the road there. k is its share of the way
// from the camera to the light's foot; d its distance from the camera, D the light's, both along the ground; hc and
// hs the camera's and the light's height over the road. null when either is not over the road.
export function mirror(cx,cy,cz,sx,sy,sz,g){
  const hc=cy-g,hs=sy-g
  if(hc<OVER||hs<OVER)return null
  const k=hc/(hc+hs),D=Math.hypot(sx-cx,sz-cz)
  return {x:cx+(sx-cx)*k,z:cz+(sz-cz)*k,k,d:D*k,D,hc,hs}
}
// Fresnel's share reflected at grazing angle a (radians over the road).
export const fresnel=a=>F0+(1-F0)*(1-Math.sin(clamp(a,0,Math.PI/2)))**5
// The cone's half angle when it rains this hard (0..1).
export const lobe=(rain=0)=>LOBE*(1+RIPPLE*clamp(rain))
// The streak of a light whose mirror point m (mirror above) lies on a road wet w (0..1, wet-rules.js local × gloss),
// rain 0..1: from near to far metres from the camera along the ground, the mirror point at, its width at the far end
// (metres) and its gain, the share of the light's colour it gets at the mirror point (no Fresnel: the shader has it
// per pixel). null when there is nothing to see.
// B1642: surface is what the mirror point lies on (SURFACE): it sets the streak's length (along: the angle its light
// falls off over), width (spread: its half width per metre) and strength.
export function streak(m,w,rain=0,surface='road'){
  const S=SURFACE[surface]
  if(!m||w<=0||m.D>REACH||!S?.gain)return null
  const {along,spread}=form(surface,rain),a=Math.atan2(m.hc,m.d)
  // The near end, where the cone's steepest ray meets the road; the far end the shallowest, never past the light's foot.
  const e=EDGE*along,near=m.hc/Math.tan(Math.min(a+e,1.5)),far=a-e>.002?Math.min(m.D,m.hc/Math.tan(a-e)):m.D
  const fade=1-smooth(FADE[0],FADE[1],m.D)
  const gain=GAIN*S.gain*clamp(w)*fade
  if(gain<=.002||far-near<.1)return null
  return {near,far,at:m.d,a,along,spread,width:2*(spread*far+SIZE/2)*1.8,gain,surface}
}
// B1742: the streets under the streak's two halves, besides the one at its mirror point: where they are looked up, halfway
// (metres from the camera) to its near and to its far end. One street's straight line ran on where the street itself
// bends or meets another, and the asphalt beyond counted as grass: the streak ended there in a straight slanting edge.
export const nearHalf=s=>(s.near+s.at)/2,farHalf=s=>(s.at+s.far)/2
// A street's half width and code in one number, for the shader; the widest half width kept is 60 m.
export const pack=(hw,c)=>c*64+Math.min(hw,60)
// How much a streak of gain g mirroring a light of brightness level (its colour's largest channel) is worth showing;
// the Fresnel term of its mirror angle a counts.
export const worth=(g,level,a)=>g*level*fresnel(a)
// The cap best of list (each with .worth), best first; the list is sorted in place.
export function pick(list,cap=CAP){
  list.sort((p,q)=>q.worth-p.worth)
  if(list.length>cap)list.length=cap
  return list
}
// Where a light of the junction faces (turn a about up, local +z out) and the camera at (dx,dz) from it: how much of
// its face the camera sees, as lamp-rules.js facing does for car lamps.
export const facing=(a,dx,dz)=>{const l=Math.hypot(dx,dz)||1;return clamp((Math.sin(a)*dx+Math.cos(a)*dz)/l*2.2+.25)}

const f=v=>(+v).toFixed(4)
// The shader's own copy: along the streak the light falls off as the angle leaves the mirror ray (in lobes); across,
// the cone's width grows with the distance. near, far: the streak's ends; hc: the camera's height; at: the mirror
// point; dist: this pixel's distance from the camera along the ground; x: metres across the streak's middle line.
// B1642: lobe is the streak's own along and spread its spread (form above). reflectGain is part() above as each
// surface's gain, at across metres right of the street's line (code c, snow the season's cover).
const G=k=>f(SURFACE[k].gain)
export const glsl=`
float reflectLobe(float dist,float hc,float at,float lobe){return (atan(hc,dist)-atan(hc,at))/lobe;}
// B1742: to nothing at its ends, EDGE lobes from the mirror ray, with no edge to be seen.
float reflectEnd(float along){float e=max(0.,1.-along*along*${f(1/EDGE**2)});return e*e;}
float reflectHalf(float dist,float spread){return spread*dist+${f(SIZE/2)};}
float reflectFresnel(float a){return ${f(F0)}+${f(1-F0)}*pow(1.-sin(clamp(a,0.,1.5708)),5.);}
float reflectGain(float across,float hw,float c,float snow){
  float a=abs(across),kind=mod(floor((c+.5)/4.),4.),red=floor(mod((across>=0.?c:c/2.)+.25,2.));
  float walk=snow>.5?${G('snow')}:${G('walk')};
  if(kind>${f(WAYS.cycle-.5)})return a>hw+.1?${G('off')}:kind<${f(WAYS.cycle+.5)}?${G('lane')}:walk;
  if(a<=hw){
    if(red>.5&&a>hw-${f(lane.kerb+lane.width)}&&a<hw-${f(lane.kerb)})return ${G('lane')};
    return kind>${f(WAYS.paved-.5)}?${G('tiles')}:${G('road')};
  }
  return a<=hw+${f(PAVE)}?walk:${G('off')};
}
// The same with its steps softened over soft metres (the pixel's own size and a little more); line: a street's nx, nz, c
// and pack().
float reflectOn(vec2 xz,vec4 line,float snow,float soft){
  float c=floor(line.w/64.),hw=line.w-c*64.,across=dot(xz,line.xy)-line.z;
  return (reflectGain(across-soft,hw,c,snow)+2.*reflectGain(across,hw,c,snow)+reflectGain(across+soft,hw,c,snow))*.25;
}
float reflectRaise(float dist){return min(${f(RAISE.most)},${f(RAISE.least)}+${f(RAISE.grow)}*dist);}`

// By day the wet road mirrors the sky and, low down, the street's walls (wet.js): a mirrored ray that leaves a
// carriageway across it runs over the rest of the road and a pavement (pave metres) and meets the wall on that side
// unless it has risen over the eaves (metres) by then; one along the street sees the sky. The walls mirror wall of the
// low sky's colour, and the whole mirror is brighter (more of the Fresnel term) than B1244's sheen alone.
export const STREET={pave:4,eaves:14,wall:.25,brighter:1.4}
// The share of a ray mirrored at across (-1..1 over the carriageway, half width hw metres) that meets a wall: cos the
// ray's horizontal direction against the across one (+ towards across 1), tanE its rise per metre.
export function walled(across,hw,cos,tanE){
  const run=((cos>0?1-across:1+across)*hw+STREET.pave)/Math.max(Math.abs(cos),.03)
  return 1-smooth(.8,1.2,tanE*run/STREET.eaves)
}
