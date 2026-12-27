// B1249: the street in its wet ground. A wet road mirrored the sky, a made-up wall by its kerbs and the streaks of the
// lamps (wet.js, wet-reflect.js); now it mirrors the street itself: the houses with their lit windows from the panorama
// that the glass mirrors too (mirror-rules.js, B1814), and what stands or drives close by, cars, buses and people, as
// plain boxes in their own colours. No second picture of the scene and no march through the screen: the mirrored ray is
// tried against at most BOXES boxes, so nothing breaks off at the screen's edge and nothing hidden goes missing.
// Rough wet asphalt blurs the picture, along the view far more than across it; a puddle (puddle.js) shows it sharp.
// Pure: street-mirror.js picks the boxes, the shaders of wet.js and puddle.js draw with `shader`, `houses` and `boxHit`
// are its twins for the tests.
import {TOP,HIGH} from './mirror-rules.js'

// The most boxes at once, by the quality level (the levels under them have no panorama either), and from how far (m).
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const BOXES=8,MOST=[8,5],REACH=48
// The last FADE metres before the first box left out a box fades, so none comes or goes at once.
export const FADE=7
// How the picture blurs per unit of roughness: up and down (radians) and across, and what an edge is soft by anyway (m).
export const BLUR={up:.75,across:.28,edge:.05}
// The share of the light on a wall that falls on a car or a person on the whole, and the dark of glass and of the gap
// under the sills. band: from where to where (of the height) a vehicle's windows reach; gap: how high its sills are.
export const LOOK={light:.8,glass:.07,band:[.56,.9],gap:.17}
// What is mirrored is dimmer than the sky's own colours in the emissive sheen (puddle.js SKY).
export const DIM=.35
// How much of the wet road's roughness blurs the street in it: the film of water is smoother than the stones under it.
// LAMP: of the light of the lit windows; the panorama's are more and brighter than the houses' own, right for a glint in
// the glass of a car, but on a whole road they were a flood. windows(share, how many are lit): all of it while two fifths of the homes' windows are lit (night-rules.js), less
// as they go out.
export const FILM=.42,LAMP=.13
// NIGHT: of the walls' light in the deep night: the wet road by the lamps is dark, and the walls in it lay over it like a
// lit floor.
export const NIGHT=.35,walls=day=>NIGHT+(1-NIGHT)*clamp(day)
export const windows=share=>LAMP*clamp(share/.4)

const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

// The boxes worth showing, kept in one array of numbers: x, y (the foot), z, height, cos and sin of the turn, half
// width, half length (below 0: a deck that hangs over the water, B1265), r, g, b, kind (1 a vehicle, -1 a person or thing), distance,
// B1961: whose figure it is (its number in street-mirror.js, -1 none).
export const SIZE=14
export function shelf(most=BOXES){
  const data=new Float32Array((most+1)*SIZE),s={n:0,data}
  // Nearest first; one more than is shown, whose distance tells where the last one fades.
  s.clear=()=>{s.n=0}
  s.put=(x,y,z,h,a,hw,hl,r,g,b,kind,d,cap=most,who=-1)=>{
    let i=Math.min(s.n,cap)
    if(i===cap&&s.n>cap&&d>=data[cap*SIZE+12])return
    if(s.n<=cap)s.n++
    while(i>0&&data[(i-1)*SIZE+12]>d){data.copyWithin(i*SIZE,(i-1)*SIZE,i*SIZE);i--}
    const k=i*SIZE
    data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=h;data[k+4]=Math.cos(a);data[k+5]=Math.sin(a);data[k+6]=hw;data[k+7]=hl
    data[k+8]=r;data[k+9]=g;data[k+10]=b;data[k+11]=kind;data[k+12]=d;data[k+13]=who
  }
  // Into the shader's three arrays; how many there are.
  s.fill=(at,turn,look,cap=most)=>{
    const n=Math.min(s.n,cap),end=s.n>cap?data[cap*SIZE+12]:REACH
    for(let i=0;i<n;i++){
      const k=i*SIZE,j=i*4,w=smooth(0,FADE,Math.min(end,REACH)-data[k+12])
      for(let q=0;q<4;q++){at[j+q]=data[k+q];turn[j+q]=data[k+4+q];look[j+q]=data[k+8+q]}
      look[j+3]*=Math.max(w,.001)
    }
    return n
  }
  return s
}
// What the ray from `from` along d (a unit vector) meets of one box: how much of it (0..1) and how high (m, over the foot).
// How long the ray runs inside it softens its corners only: a side seen square on is deep right to its edge, and that edge
// was cut as with a knife. So also by how far beside the box's outline, as wide as it is across the ray, the ray passes.
export function boxHit(from,d,{x,y,z,h,c=1,s=0,hw,hl},rough=0){
  const ox=from.x-x,oy=from.y-y,oz=from.z-z,px=c*ox-s*oz,pz=s*ox+c*oz
  let vx=c*d.x-s*d.z,vz=s*d.x+c*d.z
  if(Math.abs(vx)<1e-4)vx=1e-4;if(Math.abs(vz)<1e-4)vz=1e-4
  const soft=BLUR.edge+BLUR.across*rough*Math.hypot(ox,oz),ex=hw+soft,ez=hl+soft
  const a=(-ex-px)/vx,b=(ex-px)/vx,e=(-ez-pz)/vz,f=(ez-pz)/vz
  const near=Math.max(Math.min(a,b),Math.min(e,f),0),far=Math.min(Math.max(a,b),Math.max(e,f))
  if(far<=near)return {share:0,high:0}
  const high=oy+d.y*near,up=BLUR.edge+BLUR.up*rough*near
  const flat=Math.hypot(vx,vz),wide=(Math.abs(vz)*hw+Math.abs(vx)*hl)/flat,beside=Math.abs(px*vz-pz*vx)/flat
  return {share:smooth(0,3*soft,far-near)*(1-smooth(wide-soft,wide+soft,beside))*(1-smooth(h-up,h+up,high)),high}
}
// What one rides astride or standing is mostly air: as a box of its full width and height a scooter lay on the wet road as a
// green slab. So a low narrow box (half width, height; m; its colour where it always has the one, vehicles-art.js: the motorbike is red, but mostly tyres and engine), and its rider over it as a person.
export const THIN={Bolt:[.07,.42,0x0ae08b],Bike:[.06,.72],Cargo:[.2,.62],Moto:[.15,.6,0x5e2c26],Skate:[.1,.12],Solo:[.1,.3]}
const F=v=>(+v).toFixed(4)
// B1961: a person in a puddle is no box: legs, trunk, arms and head as flat shapes that face the mirrored ray, in the
// colours of the clothes and in the stride of this moment. The metres are person-art.js's own; size: how tall the box of
// such a figure is there. folkAt: top, bottom, skin and hair, each as 0xrrggbb (below 0: no person); folkPose: how far the
// legs and the arms swing ahead (radians, left and right).
export const FOLK={size:1.96,hip:[.116,.91],leg:[.8,.1],shoulder:[.27,1.42],arm:[.6,.075],trunk:[1,1.36,.17,.25],head:[1.75,.155]}
const V=l=>`vec2(${l.map(F).join()})`
const folkGlsl=`uniform vec4 folkAt[${BOXES}];
uniform vec4 folkPose[${BOXES}];
vec3 folkInk(float v){vec3 c=vec3(floor(v/65536.),floor(mod(v,65536.)/256.),mod(v,256.))/255.;return c*c;}
float folkLimb(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
vec4 streetPerson(vec3 o,vec3 d,vec2 turn,float tall,vec4 ink,vec4 pose){
  float f=max(length(d.xz),1e-3),scale=${F(FOLK.size)}/tall;
  vec2 g=d.xz/f,n=vec2(-g.y,g.x);
  float t=-dot(o.xz,g);
  vec2 q=vec2(dot(o.xz,n),o.y+d.y*t/f)*scale;
  if(t<=0.||abs(q.x)>.8||q.y>2.)return vec4(0.);
  // How much of the figure's own right and of its way ahead lies across the ray, and whether one sees its back.
  float side=turn.x*n.x-turn.y*n.y,ahead=-(turn.y*n.x+turn.x*n.y),back=-(turn.y*g.x+turn.x*g.y),soft=.008+.002*t,w=0.;
  vec3 c=vec3(0.),top=folkInk(ink.x),low=folkInk(ink.y),skin=folkInk(ink.z);
  for(int i=0;i<2;i++){
    float s=float(i)*2.-1.,a=i==0?pose.x:pose.y;
    vec2 hip=vec2(s*${F(FOLK.hip[0])}*side,${F(FOLK.hip[1])}),foot=hip+vec2(sin(a)*ahead,-cos(a))*${F(FOLK.leg[0])};
    float k=1.-smoothstep(-soft,soft,folkLimb(q,hip,foot,${F(FOLK.leg[1])}));
    c=mix(c,mix(vec3(.04),low,smoothstep(-soft,soft,q.y-foot.y)),k);w=max(w,k);
  }
  float k=1.-smoothstep(-soft,soft,folkLimb(q,vec2(0.,${F(FOLK.trunk[0])}),vec2(0.,${F(FOLK.trunk[1])}),mix(${F(FOLK.trunk[2])},${F(FOLK.trunk[3])},abs(side))));
  c=mix(c,top,k);w=max(w,k);
  for(int i=0;i<2;i++){
    float s=float(i)*2.-1.,a=i==0?pose.z:pose.w;
    vec2 from=vec2(s*${F(FOLK.shoulder[0])}*side,${F(FOLK.shoulder[1])}),hand=from+vec2(sin(a)*ahead+s*.12*side,-cos(a))*${F(FOLK.arm[0])};
    k=1.-smoothstep(-soft,soft,folkLimb(q,from,hand,${F(FOLK.arm[1])}));
    // A little darker than the trunk, so an arm before it can be told.
    c=mix(c,mix(skin,top*.8,smoothstep(-soft,soft,length(q-hand)-.1)),k);w=max(w,k);
  }
  k=1.-smoothstep(-soft,soft,length((q-vec2(0.,${F(FOLK.head[0])}))*vec2(1.,.85))-${F(FOLK.head[1])});
  c=mix(c,mix(skin,folkInk(ink.w),smoothstep(-soft,soft,q.y-mix(1.8,1.66,step(0.,back)))),k);w=max(w,k);
  return vec4(c,w);
}
`
// streetMirror(at, d, rough): what the ray from the world point at along d meets of the street, its colour times how much of the ray (a)
// it takes; the rest is the sky's. Both kinds of picture are blurred by the roughness.
// Each surface has only the parts it can use, as the driver builds a big program slowly (tests/shader-cost.test.mjs):
// deck: things that hang over the water, sharp: a picture without any blur, foot: what stands in the water (B1265), folk: people in their shape (B1961).
export const mirrorGlsl=({deck=false,sharp=false,foot=false,folk=false}={})=>`uniform sampler2D cityWas;
uniform sampler2D cityNow;
uniform float cityMix;
uniform float cityOn;
uniform vec3 cityLight;
uniform vec3 cityLamp;
uniform vec2 cityShare;
uniform float boxes;
uniform vec4 boxAt[${BOXES}];
uniform vec4 boxTurn[${BOXES}];
uniform vec4 boxLook[${BOXES}];
vec4 streetTap(vec2 uv,float lod){
  // (One picture is read while there is no fade, whichever of the two that is: skylight.js.)
  vec4 c;
  if(cityMix>.999)c=textureLod(cityNow,uv,lod);
  else{c=textureLod(cityWas,uv,lod);if(cityMix>.001)c=mix(c,textureLod(cityNow,uv,lod),cityMix);}
  float a=min(c.a*2.,1.);
  vec3 w=c.rgb/max(a,.1);
  return vec4((w*w*cityLight*cityShare.y+cityLamp*cityShare.x*max(c.a*2.-1.,0.))*a,a);
}
vec4 streetHouses(vec3 d,float rough){
  float up=asin(clamp(d.y,0.,1.))/${F(TOP)},s=rough*${F(BLUR.up/TOP)},u=atan(d.x,d.z)*.15915494+1.,lod=rough*8.,low=${F(.5/HIGH)};
  ${sharp?'if(rough<.02)return streetTap(vec2(u,clamp(up,low,1.)),0.)*step(up,1.);':''}
  vec4 c=vec4(0.);
  for(int i=0;i<4;i++){float v=up+s*(float(i)*.5-.75);if(v<1.)c+=streetTap(vec2(u,max(v,low)),lod)*.25;}
  return c;
}
${folk?folkGlsl:''}vec4 streetBoxes(vec3 at,vec3 d,float rough){
  vec4 got=vec4(0.);
  for(int i=0;i<${BOXES};i++){
    if(float(i)>=boxes)break;
    vec4 A=boxAt[i],B=boxTurn[i],C=boxLook[i];
    vec3 o=at-A.xyz;
    ${folk?`if(folkAt[i].x>=0.){
      vec4 f=streetPerson(o,d,B.xy,A.w,folkAt[i],folkPose[i]);
      got+=vec4(f.rgb*cityLight*cityShare.y*${F(LOOK.light)},1.)*(f.a*abs(C.w)*(1.-got.a));
      continue;
    }`:''}
    vec2 p=vec2(B.x*o.x-B.y*o.z,B.y*o.x+B.x*o.z),v=vec2(B.x*d.x-B.y*d.z,B.y*d.x+B.x*d.z);
    v+=step(abs(v),vec2(1e-4))*2e-4;
    float soft=${F(BLUR.edge)}+${F(BLUR.across)}*rough*length(o.xz);
    vec2 e=vec2(B.z,abs(B.w))+soft,t0=(-e-p)/v,t1=(e-p)/v,lo=min(t0,t1),hi=max(t0,t1);
    float tn=max(max(lo.x,lo.y),0.),tf=min(hi.x,hi.y);
    if(tf>tn){
      float high=o.y+d.y*tn,up=${F(BLUR.edge)}+${F(BLUR.up)}*rough*tn;
      vec2 n=normalize(vec2(-v.y,v.x));
      float wide=dot(abs(n),vec2(B.z,abs(B.w)));
      float k=smoothstep(0.,3.*soft,tf-tn)*(1.-smoothstep(wide-soft,wide+soft,abs(dot(p,n))))*(1.-smoothstep(A.w-up,A.w+up,high))*abs(C.w);
      vec3 c=C.rgb;
      ${deck?`// A deck over the water: its edge where the ray comes in at its height, else its dark underside.
      if(B.w<0.){k*=smoothstep(-up,up,o.y+d.y*tf);c*=mix(.2,1.,smoothstep(-up,up,high));}`:''}
      if(C.w>0.){
        float r=high/A.w,q=up/A.w;
        float band=smoothstep(${F(LOOK.band[0])}-q,${F(LOOK.band[0])}+q,r)*(1.-smoothstep(${F(LOOK.band[1])}-q,${F(LOOK.band[1])}+q,r));
        c=mix(c,vec3(${F(LOOK.glass)}),band)*smoothstep(${F(LOOK.gap)}-q-.08,${F(LOOK.gap)}+q,r);
      }
      got+=vec4(c*cityLight*cityShare.y*${F(LOOK.light)},1.)*(k*(1.-got.a));
    }
  }
  return got;
}
${foot?`// B1265: what of the boxes stands in the water within far metres along d, the eye's ray under the surface.
vec4 streetFoot(vec3 at,vec3 d,float far){
  for(int i=0;i<${BOXES};i++){
    if(float(i)>=boxes)break;
    vec4 A=boxAt[i],B=boxTurn[i];
    vec3 o=at-A.xyz;
    vec2 p=vec2(B.x*o.x-B.y*o.z,B.y*o.x+B.x*o.z),v=vec2(B.x*d.x-B.y*d.z,B.y*d.x+B.x*d.z);
    if(abs(v.x)<1e-4)v.x=1e-4;
    if(abs(v.y)<1e-4)v.y=1e-4;
    vec2 e=vec2(B.z,abs(B.w)),t0=(-e-p)/v,t1=(e-p)/v,lo=min(t0,t1),hi=max(t0,t1);
    float tn=max(max(lo.x,lo.y),0.);
    if(B.w>0.&&min(hi.x,hi.y)>tn&&tn<far&&o.y+d.y*tn<A.w)return vec4(boxLook[i].rgb*.7,1.);
  }
  return vec4(0.);
}
`:''}vec4 streetMirror(vec3 at,vec3 d,float rough){
  vec4 b=vec4(0.);
  if(cityOn>0.){b=streetBoxes(at,d,rough);if(b.a<.995)b+=streetHouses(d,rough)*(1.-b.a);}
  return b*cityOn;
}
`
