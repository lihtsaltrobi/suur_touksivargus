// B2298: how light falls on a surface, as WGSL written by hand after three.js r182's formulas (its physical, Lambert and Phong lighting models
// and its lights), for the programs of text.js. Pure text. The numbers of the scene's lights stand in the common buffer (places.js lights):
// for each light four places: 0 the colour times the strength, w the reach; 1 the way to it, w the fall-off; 2 its place, w the cosine of
// the cone; 3 a hemisphere's colour from below, w the cosine where the cone is full. Ways and places are the camera's own axes, a
// hemisphere's way the world's. text.js enter() writes them.
import {top} from '../cloudshade-rules.js'
import {FIXED,LIGHT} from './places.js'

const at=(i,k)=>`commons[${FIXED.lights[0]+LIGHT*i+k}]`

// What the parts below share. viewAt: the point, lightNormal, eyeWay: unit vectors, all in the camera's axes.
export const surface=`var<private> viewAt:vec3<f32>;
var<private> lightNormal:vec3<f32>;
var<private> eyeWay:vec3<f32>;
var<private> directDiffuse:vec3<f32>;
var<private> directSpecular:vec3<f32>;
var<private> irradiance:vec3<f32>;
var<private> ownDiffuse:vec3<f32>;`

// ---- what a surface does with the light from one side ----
// Lambert: what comes from below the surface gives nothing, so it is not asked for.
const lambert=`fn lightFrom(way:vec3<f32>,colour:vec3<f32>){
  let facing=clamp(dot(lightNormal,way),0.,1.);
  if(facing<=0.){return;}
  directDiffuse+=facing*colour*ownDiffuse*0.3183098861837907;
}`
// Blinn and Phong's gloss. shine, glossColour: the material's.
const phong=`var<private> shine:f32;
var<private> glossColour:vec3<f32>;
fn lightFrom(way:vec3<f32>,colour:vec3<f32>){
  let facing=clamp(dot(lightNormal,way),0.,1.);
  if(facing<=0.){return;}
  let come=facing*colour;
  directDiffuse+=come*ownDiffuse*0.3183098861837907;
  let half_=normalize(way+eyeWay);
  let nh=clamp(dot(lightNormal,half_),0.,1.);
  let vh=clamp(dot(eyeWay,half_),0.,1.);
  let f=exp2((vh*-5.55473-6.98316)*vh);
  directSpecular+=come*(glossColour*(1.-f)+vec3<f32>(f))*.25*(shine*.5+1.)*0.3183098861837907*pow(nh,shine);
}`
// GGX with what bounces more than once within the roughness (three.js's BRDF_GGX_Multiscatter). gloss: the colour of the mirror seen
// straight on, glossEdge: at the very edge; sheet: the table's pair for the eye's side (dfg.js).
const physical=`var<private> rough:f32;
var<private> gloss:vec3<f32>;
var<private> glossEdge:f32;
var<private> sheet:vec2<f32>;
fn lightFrom(way:vec3<f32>,colour:vec3<f32>){
  let nl=clamp(dot(lightNormal,way),0.,1.);
  if(nl<=0.){return;}
  let come=nl*colour;
  directDiffuse+=come*ownDiffuse*0.3183098861837907;
  let half_=normalize(way+eyeWay);
  let nv=clamp(dot(lightNormal,eyeWay),0.,1.);
  let nh=clamp(dot(lightNormal,half_),0.,1.);
  let vh=clamp(dot(eyeWay,half_),0.,1.);
  let f=exp2((vh*-5.55473-6.98316)*vh);
  let alpha=rough*rough;
  let a2=alpha*alpha;
  let seen=.5/max(nl*sqrt(a2+(1.-a2)*(nv*nv))+nv*sqrt(a2+(1.-a2)*(nl*nl)),.000001);
  let d=1.-nh*nh*(1.-a2);
  let one=(gloss*(1.-f)+vec3<f32>(glossEdge*f))*seen*(a2/(d*d)*0.3183098861837907);
  let sheetL=textureSampleLevel(@t{dfg},@s{dfg},vec2<f32>(rough,nl),0.).xy;
  let mean=gloss+(1.-gloss)*.047619;
  let lost=(1.-(sheet.x+sheet.y))*(1.-(sheetL.x+sheetL.y));
  let many=(gloss*sheet.x+glossEdge*sheet.y)*(gloss*sheetL.x+glossEdge*sheetL.y)*mean/(1.-lost*mean*mean+.000001);
  directSpecular+=come*(one+many*lost);
}`
export const models={standard:physical,physical,lambert,phong,basic:''}

// ---- the lights ----
const fallOff=`fn lightFade(far:f32,reach:f32,power:f32)->f32{
  let fade=1./max(pow(far,power),.01);
  if(reach<=0.){return fade;}
  let part=far/reach;
  let edge=clamp(1.-part*part*part*part,0.,1.);
  return fade*edge*edge;
}`
// B2410: a lamp with a cone; with a fraction in its reach it is the player's two headlights (lamp-rules.js twin, the same sums).
const coneText=`fn lightCone(to:vec3<f32>,axis:vec3<f32>,wide:f32,full:f32,reach:f32)->f32{
  let plain=smoothstep(wide,full,dot(normalize(to),axis));
  let half_=fract(reach);
  if(half_<=.01){return plain;}
  let up=(camera.view*vec4<f32>(0.,1.,0.,0.)).xyz;
  let right=normalize(cross(up,axis));
  let u=normalize(to+right*half_);
  let v=normalize(to-right*half_);
  let a=dot(u,axis);
  let b=dot(v,axis);
  let lit=.5*(smoothstep(wide,full,a)+smoothstep(wide,full,b))+.45*(smoothstep(.982,.9995,a)+smoothstep(.982,.9995,b));
  if(reach>=100.){return lit;}
  return lit*(1.-.75*smoothstep(0.,.025,dot(axis-.5*(u+v),up)-.055-.04*smoothstep(0.,.12,-dot(u,right))));
}`
// kinds: a letter for each light in the order of the common buffer: D a sun, with S if text.js's shade_0() has worked out its
// shadow, with C under the clouds; H a hemisphere, K one whose part the sky's own text does (near-light.js), A an even light, P a lamp, T a lamp with a cone.
// near: whether the rooms' text stands before (n_roomIn: how far inside a lit room; the sun does not get there).
export function lightsText(kinds,{near}){
  const all=kinds.match(/[DHKAPT][SC]*/g)??[],lines=[],indirect=[];let far=false,cloud=false,cones=false
  all.forEach((k,i)=>{
    const c=at(i,0),way=at(i,1),place=at(i,2),low=at(i,3)
    if(k[0]==='D'){
      const parts=[`${c}.xyz`];if(k.includes('S'))parts.push('c_csmLit');if(near)parts.push('(1.-n_roomIn)')
      if(k.includes('C')){cloud=true;parts.push('cloudLit()')}
      lines.push(`  lightFrom(${way}.xyz,${parts.join('*')});`)
    }else if(k==='P'||k==='T'){
      far=true
      if(k==='T')cones=true
      const cone=k==='T'?`*lightCone(to,${way}.xyz,${place}.w,${low}.w,${c}.w)`:''
      lines.push(`  {let to=${place}.xyz-viewAt;let long=length(to);let way=to/long;lightFrom(way,${c}.xyz${cone}*lightFade(long,${c}.w,${way}.w));}`)
    }else if(k==='A')indirect.push(`  irradiance+=${c}.xyz;`)
    else if(k==='H')indirect.push(`  irradiance+=mix(${low}.xyz,${c}.xyz,dot(normalize((vec4<f32>(lightNormal,0.)*camera.view).xyz),${way}.xyz)*.5+.5);`)
  })
  return {head:(far?fallOff+'\n':'')+(cones?coneText+'\n':'')+(cloud?cloudText:''),direct:lines.join('\n'),indirect:indirect.join('\n')}
}
// The clouds' shadows on the sun's light (cloudshade.js): nothing above the clouds is in them.
const cloudText=`fn cloudLit()->f32{
  let at=camera.eye.xyz+(vec4<f32>(viewAt,0.)*camera.view).xyz;
  if(at.y>=${top.toFixed(1)}){return 1.;}
  let shade=@u{cloudShade};
  return 1.-textureSampleLevel(@t{cloudMap},@s{cloudMap},(at.xz+shade.xy)*shade.w,0.).x*shade.z;
}
`

// ---- the light from everywhere ----
// The sky's fill and what the surface mirrors of it, shared between its own colour and its gloss (three.js's computeMultiscattering).
// f0: the gloss of what is no metal; ownColour: the colour before the metal's share is taken off it; radiance: what is mirrored.
export const mirrorText=`fn scatter(f0:vec3<f32>,sheet_:vec2<f32>)->array<vec3<f32>,2>{
  let once=f0*sheet_.x+vec3<f32>(glossEdge*sheet_.y);
  let lost=1.-(sheet_.x+sheet_.y);
  let mean=f0+(1.-f0)*.047619;
  return array<vec3<f32>,2>(once,once*mean/(1.-lost*mean)*lost);
}
fn mirrorLight(f0:vec3<f32>,ownColour:vec3<f32>,metal:f32,radiance:vec3<f32>,fill:vec3<f32>)->array<vec3<f32>,2>{
  let sheet_=textureSampleLevel(@t{dfg},@s{dfg},vec2<f32>(rough,clamp(dot(lightNormal,eyeWay),0.,1.)),0.).xy;
  let plain=scatter(f0,sheet_);
  let metals=scatter(ownColour,sheet_);
  let spread=fill*0.3183098861837907;
  return array<vec3<f32>,2>(ownDiffuse*(1.-(plain[0]+plain[1]))*spread,radiance*mix(plain[0],metals[0],metal)+mix(plain[1],metals[1],metal)*spread);
}`
