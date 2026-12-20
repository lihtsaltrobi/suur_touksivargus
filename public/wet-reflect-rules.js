// B1262 (M202): lights mirrored in the wet road. Every bright thing near the camera (street lamps, the lights at the
// junctions, lit adverts and shop signs, the head and tail lamps of everything that drives) leaves a long streak of its
// own colour on wet asphalt, drawn out towards the viewer as on a real rainy night. Pure: wet-reflect.js lays the
// streaks and its shader shades them with the same numbers; how wet the road is comes from B1244 (wet-rules.js).

// A streak is the reflection's spread: the wet road is not a mirror but a rough one, so the light comes back over a
// small cone of angles round the mirror ray, LOBE radians each way. Seen at a grazing angle that cone covers a long
// stretch of road towards the viewer and little across it: the streak is about 1/sin(grazing) times longer than wide.
// Rain on the film roughens it (RIPPLE more cone in full rain) and breaks the streak up.
export const LOBE=.08,RIPPLE=.5
// Across, the cone is narrower than along (WIDE of it), plus the lamp's own size in metres.
export const WIDE=.14,SIZE=.35
// The streak runs EDGE cones each way from the mirror ray, where it has faded to nothing.
export const EDGE=1.5
// Lights further than REACH metres from the camera leave no streak; it fades out between FADE metres (the light's
// distance), so none pops. At most CAP streaks, the brightest, in one draw.
export const REACH=120,FADE=[80,REACH],CAP=256
// Reflectance of water head on (Schlick's Fresnel); a grazing look reflects far more.
export const F0=.02
// How strong the streak is against the light it mirrors, before the Fresnel term (so ~GAIN×.6 at a grazing look).
export const GAIN=.8
// By day the bright sky in the wet road drowns the lamps' streaks: they keep 1-DAY of their strength in full daylight.
export const DAY=.8
export const daylit=day=>1-DAY*clamp(day)
// A light must be this much over the road (metres) to be mirrored, and the camera too.
export const OVER=.12

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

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
export function streak(m,w,rain=0){
  if(!m||w<=0||m.D>REACH)return null
  const dl=lobe(rain),a=Math.atan2(m.hc,m.d)
  // The near end, where the cone's steepest ray meets the road; the far end the shallowest, never past the light's foot.
  const e=EDGE*dl,near=m.hc/Math.tan(Math.min(a+e,1.5)),far=a-e>.002?Math.min(m.D,m.hc/Math.tan(a-e)):m.D
  const fade=1-smooth(FADE[0],FADE[1],m.D)
  const gain=GAIN*clamp(w)*fade
  if(gain<=.002||far-near<.1)return null
  return {near,far,at:m.d,a,width:2*(dl*WIDE*far+SIZE/2)*1.8,gain}
}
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
export const glsl=`
float reflectLobe(float dist,float hc,float at,float lobe){return (atan(hc,dist)-atan(hc,at))/lobe;}
float reflectHalf(float dist,float lobe){return lobe*${f(WIDE)}*dist+${f(SIZE/2)};}
float reflectFresnel(float a){return ${f(F0)}+${f(1-F0)}*pow(1.-sin(clamp(a,0.,1.5708)),5.);}`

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
