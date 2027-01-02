// B1537: windows, lamps and paint of the cars without a draw call more. lenses() sorts the parts of a model before it
// is baked (car-shine-rules.js kindOf); the baked geometry carries the kind in its colour (red + 2 × kind, prims-art.js
// bakedGeometry) and shine() teaches a material to read it: dark glossy glass with a streak of the sky, lamps that
// glow by their own colour from dusk on (lamps.js sets the level every frame) and paint with a little gloss.
import * as T from './kit/shaded.js'
import {HEAD,TAIL,kindOf,lensGlow,skyIn,FIGURE,LENS,OFF,METAL,bare,CABIN,DRIVER} from './car-shine-rules.js'
import {glassOf} from './car-lamps-rules.js'
import {glassGlsl,LEFT,RIGHT,HIGH,BACKING} from './light-kit-rules.js' // B2410
import {deep} from './light-rules.js'
import {ENV_CLASS} from './skylight-rules.js'
import {cityShader,PANE,BEND} from './mirror-rules.js'
import {cityMirror} from './city-mirror.js'
import {backLit,BACK,EAR,tint} from './back-light-rules.js'
import {STEPS,POWER,MOST,RUST,tones,rowOf} from './car-wear-rules.js'
import {coats,hairs,skins,SEATS,TIMES,SOMEBODY} from './car-people-rules.js' // B2426

// One set of numbers for every car material, so all the programs see the same level.
// carLamps: lensGlow's core, head, tail and brake.
export const carLight={carLamps:{value:new T.Vector4()},carSky:{value:new T.Color().fromArray(skyIn(1))},carFigure:{value:new T.Vector4()},carCabin:{value:0},carWet:{value:0}} // B2432: carWet: how soaked the clothes are (puddle.js); B1245: carCabin 1: one sees into the cars (night.js)
// B1208: k, how much of the hand-made sky the glass keeps when the environment map mirrors the real one (skylight.js).
export const mirrored={k:1}
export function setLight(night,day){
  const {core,head,tail,brake}=lensGlow(night)
  carLight.carFigure.value.set(...FIGURE.rim,FIGURE.flat).multiplyScalar(deep(day))
  carLight.carLamps.value.set(core,head,tail,brake);carLight.carSky.value.fromArray(skyIn(day)).multiplyScalar(mirrored.k)
}
// B1772: whether a car's lamps are on (car-shine-rules.js OFF, RUNNING, BRAKING) is its own, but all the cars are drawn with
// one material. The one number a mesh sends for itself anyway is its matrix, and the last row of that is always
// 0 0 0 1: the state goes into its first place, so small that no position changes by it (1 + it is 1 in the 32 bits of
// the graphics card). lamps.js notes the state on the actor each frame, lampRow (a mesh's onBeforeRender, prims-art.js
// bake) hands it over. An actor lamps.js no longer notes, one nobody drives, is dark.
const UNIT=2**-32 // B2410: the state goes up to 31
// B2426: who sits in it (car-people-rules.js glassOf) goes along as a fraction of that unit, below 4096 parts of it: 17 digits in all of the 24 a number there has.
// seatPeople notes it on the actor; a driven one nobody said it of has somebody at the wheel, one nobody drives is empty.
const PARTS=4096
export function seatPeople(actor,n){if(n==null)delete actor.userData.people;else actor.userData.people=n;return actor}
export const lampClock={tick:0}
// B1790: shineLamps, not lamps: that is the group of blue lights (patrol.js flash) or hazard lamps (accident.js) on the actor.
export function noteLamps(actor,state){const q=actor.userData.shineLamps??={state:OFF,tick:0};q.state=state;q.tick=lampClock.tick}
export const lampsNow=actor=>{const q=actor.userData.shineLamps;return q&&q.tick===lampClock.tick?q.state:OFF}
export function lampRow(){
  let o=this,row=null;while(o&&!o.userData.shineLamps){row??=o.userData.worn;o=o.parent}
  const e=this.matrixWorld.elements
  const state=o?lampsNow(o):0
  e[3]=o?(state+(o.userData.people??(state?SOMEBODY:0))/PARTS)*UNIT:0
  row??=o?.userData.worn // B2188: how worn it is (noteWorn), in the two places after that
  if(row){e[7]=row[0];e[11]=row[1]}else e[7]=e[11]=0
}
lampRow.place=true // B1674: it writes into the mesh's place only (own/standing.js)
// B2188: a car drawn with a mesh of its own, how worn it is (car-wear-rules.js wornOf; 0: as good as new). The instanced ones take
// their numbers themselves (parked-cars.js, far-cars.js).
export function noteWorn(actor,type,n){
  const row=rowOf(type,n);if(row||actor.userData.worn)actor.userData.worn=row
  return actor
}
// The kind from the colour of a baked vertex: its own colour back in vColor, the kind in vShine.
const plain='vShine=floor(color.r*.5);vColor.r-=2.*vShine;'
const ownLamps=`floor(modelMatrix[0][3]*${1/UNIT}.+${.25/PARTS})`,ownPeople=`floor(fract(modelMatrix[0][3]*${1/UNIT}.+${.25/PARTS})*${PARTS}.+.25)`
// B1772: a lamp's place in its lens (lensCorners) in vLens.xy, its state in vLens.z. B2410: what it is in vLamp.
const lensVertex=(state,people)=>`vLens=vec3(0.);vLamp=vec2(0.);if(vShine>1.5&&vShine<3.5||vShine>8.5){vec2 lensStep=floor(color.gb*.5);vColor.gb=color.gb-2.*lensStep;vLamp=floor(lensStep/64.);vLens=vec3((lensStep-64.*vLamp)/${LENS}.-1.,${state});}else if(vShine>.5&&vShine<1.5){vec2 cabStep=floor(color.gb*.5);vColor.gb=color.gb-2.*cabStep;vLens=vec3(cabStep,${people});}`
// B2188: how worn the car is and where its doors and wheels are (car-wear-rules.js rowOf), out of the last row of its place, for its
// paint in vLens, which is only a lamp's and a window's otherwise. 2 to the POWER in two halves: as one number it has too many digits.
const wornVertex=`
#ifdef USE_INSTANCING
vec2 wornRow=vec2(instanceMatrix[1][3],instanceMatrix[2][3]);
#else
vec2 wornRow=vec2(modelMatrix[1][3],modelMatrix[2][3]);
#endif
if(wornRow.x>0.&&vShine>3.5&&vShine<4.5){
  wornRow=floor(wornRow*${2**(POWER/2)}.*${2**(POWER/2)}.+.5);float wornTop=floor(wornRow.x/32768.),wornMore=floor(wornRow.y/32768.);
  vLens=vec3(wornRow.x-32768.*wornTop,wornRow.y-32768.*wornMore,wornTop+64.*wornMore);
}
`
// B1228: is: the shader's words for where a surface is bare metal. Also the street things' (street-model.js).
export const bareMetal=is=>`float bareM=${is};
#ifdef USE_ENVMAP
metalnessFactor=mix(metalnessFactor,${bare.metal},bareM);
#else
metalnessFactor=mix(metalnessFactor,${bare.plain},bareM);
#endif
roughnessFactor=mix(roughnessFactor,${bare.rough},bareM);`
const fragment=`
float carLit=1.-step(.5,abs(vShine-6.)),carRoom=1.-step(.5,abs(vShine-5.)),carGlass=max(carLit,1.-step(.5,abs(vShine-1.))),carPaint=1.-step(.5,abs(vShine-4.));
vec3 carOwn=vColor.rgb; // its colour as it glows in the deep night (FIGURE)
float skyEnvPaint=1.-${(1-ENV_CLASS.paint).toFixed(3)}*carPaint;` // B1208: the paint mirrors less of the sky (skylight-rules.js)
// B2410: a lamp as a lamp: the glass is a pane and what one sees is behind it (light-kit-rules.js kitGlass): the reflector, the ball of a
// projector, cells, the bulb. The view ray goes on behind it in the car's own frame, which comes from how vSpot and the place seen from
// the eye change from pixel to pixel, so no number more goes from the corners to the pixels.
const lensFragment=`
vec3 cabX=dFdx(vSpot),cabY=dFdy(vSpot),eyeX=dFdx(vViewPosition),eyeY=dFdy(vViewPosition);
float lensHead=1.-step(.5,abs(vShine-2.)),lensTail=1.-step(.5,abs(vShine-3.)),lensSign=step(8.5,vShine),lensOn=lensHead+lensTail+lensSign,lensSrc=0.,lensBody=0.,lensRing=0.,lensFace=0.;
vec2 lensCode=floor(vLamp+.5);
if(lensOn>.5){
  vec3 en=cross(eyeX,eyeY),seen=vec3(0.);float det=max(dot(en,en),1e-24),rim=0.;
  vec3 d=normalize(dot(cross(eyeY,en),vViewPosition)/det*cabX+dot(cross(en,eyeX),vViewPosition)/det*cabY-dot(en,vViewPosition)/det*cross(cabX,cabY));
  kitGlass(vLens.xy,lensCode.x+512.*lensCode.y,d,max(length(cabX),length(cabY)),vColor.rgb,seen,lensSrc,lensBody,lensRing,rim);
  lensFace=smoothstep(.2,.97,abs(d.z));
  diffuseColor.rgb=seen*(1.-.8*rim);lensBody*=1.-.8*rim;
}`
// B1245: the inside of a car behind its windows, drawn by the glass itself as the rooms are behind the houses' (room-rules.js):
// the view ray, bent a little by the pane, goes on through the car in the car's own frame and meets the backs of the seats,
// the doors, the roof lining, or the glass on the other side, where the houses and the sky beyond stand (the
// panorama of mirror-rules.js): so one sees through both panes. The car's frame comes from how vSpot and the place seen from
// the eye change from pixel to pixel, so no number more goes from the corners to the pixels. Near by only (CABIN.far).
const shaded=hex=>`vec3(${new T.Color(hex).toArray().map(v=>(v*CABIN.shade).toFixed(3)).join(',')})`
const g1=v=>v.toFixed(3),g3=c=>`vec3(${c.map(g1).join(',')})`,{seat,head,colour}=CABIN
const cabinHead=`uniform float carCabin;
vec3 cabinOutside(vec3 w){
  vec3 seen=carSky*2.5,street=carSky*.5;
#ifdef USE_ENVMAP
#ifdef ENVMAP_TYPE_CUBE_UV
  seen=textureCubeUV(envMap,envMapRotation*w,.2).rgb*envMapIntensity;
#endif
  street=cityLight*.13;
  float up=asin(clamp(w.y,-1.,1.))/${PANE.top.toFixed(3)};
  if(cityOn>0.&&up<1.){
    vec4 c=mix(textureLod(cityWas,vec2(atan(w.x,w.z)*.15915494+1.,max(up,.008)),0.),textureLod(cityNow,vec2(atan(w.x,w.z)*.15915494+1.,max(up,.008)),0.),cityMix);
    seen=mix(seen,c.rgb*c.rgb*cityLight+cityLamp*max(c.a*2.-1.,0.),min(c.a*2.,1.)*cityOn);
  }
#endif
  return mix(street,seen,smoothstep(-.05,.01,w.y));
}
float cabinBlock(vec3 p,vec3 i,vec3 middle,vec3 size){
  vec3 m=i*(middle-p),k=abs(i)*size,a=m-k,b=m+k;float n=max(max(a.x,a.y),a.z),f=min(min(b.x,b.y),b.z);
  return n<f&&f>0.?max(n,0.):99.;
}
// How far along the ray the nearest seat of the row at z is.
float cabinSeats(vec3 p,vec3 i,float belt,float z){
  vec3 back=vec3(${g1(seat.wide)},.4,${g1(seat.thick)}),rest=vec3(${g1(head.wide)},${g1((head.high-seat.high)/2)},${g1(head.thick)});
  float y=belt+${g1(seat.high)}-.4,h=belt+${g1((head.high+seat.high)/2)};
  return min(min(cabinBlock(p,i,vec3(${g1(seat.out)},y,z),back),cabinBlock(p,i,vec3(${g1(-seat.out)},y,z),back)),
    min(cabinBlock(p,i,vec3(${g1(seat.out)},h,z),rest),cabinBlock(p,i,vec3(${g1(-seat.out)},h,z),rest)));
}
// B2006: a round thing of half sizes r at m: how upright its surface is where the ray meets it, and how far along that is.
vec2 cabinRound(vec3 p,vec3 d,vec3 m,vec3 r){
  vec3 o=(p-m)/r,e=d/r;float a=dot(e,e),b=dot(o,e),h=b*b-a*(dot(o,o)-1.);
  if(h<0.)return vec2(0.,99.);
  float t=(-b-sqrt(h))/a;return t<0.?vec2(0.,99.):vec2(normalize((o+e*t)/r).y,t);
}
// B2427: who sits in a car, in the seat at x, z: as cabinDriver. B2426: who is their number (car-people-rules.js); wheel: whether they have it before them.
vec3 cabinOf(float i,${Array.from({length:8},(_,i)=>'vec3 c'+i).join(',')}){return i<3.5?(i<1.5?(i<.5?c0:c1):(i<2.5?c2:c3)):(i<5.5?(i<4.5?c4:c5):(i<6.5?c6:c7));}
vec4 cabinPilot(vec3 p,vec3 d,float belt,float top,float x,float z,float who,bool wheel,float far){
  vec3 coat=cabinOf(mod(who,8.),${coats.map(shaded).join(',')}),hair=cabinOf(mod(floor(who/8.),4.),${[...hairs,...hairs].map(shaded).join(',')}),skin=cabinOf(mod(floor(who/32.),4.),${[...skins,...skins].map(shaded).join(',')});
  vec4 seen=vec4(0.,0.,0.,far);float y=min(belt+${g1(CABIN.driver.at[0])},top-.17);z+=${g1(CABIN.driver.at[1])};
  vec2 q=cabinRound(p,d,vec3(x,y-${g1(CABIN.driver.low)},z+.02),${g3(CABIN.driver.body)});if(q.y<seen.w)seen=vec4(coat*(.7+.5*q.x),q.y);
  if(wheel){
    for(float s=-1.;s<2.;s+=2.){q=cabinRound(p,d,vec3(x+s*.19,y-.36,z-.24),${g3(CABIN.driver.arm)});if(q.y<seen.w)seen=vec4(coat*(.75+.5*q.x),q.y);}
    q=cabinRound(p,d,vec3(x,y-.34,z-.42),${g3(CABIN.driver.wheel)});if(q.y<seen.w)seen=vec4(${g3(CABIN.colour.trim)},q.y);
  }
  if(who>127.5){q=cabinRound(p,d,vec3(x,y-.07,z+.05),${g3(CABIN.driver.hair)});if(q.y<seen.w)seen=vec4(hair*(.75+.35*q.x),q.y);}
  q=cabinRound(p,d,vec3(x,y,z),${g3(CABIN.driver.head)});
  if(q.y<seen.w)seen=vec4((q.x>.35||p.z+d.z*q.y>z+.045?hair:skin)*(.8+.35*q.x),q.y);
  return seen;
}
// The driver of a tram and what stands round them, before the walls at a distance of far: the colour, and how far away it is.
vec4 cabinDriver(vec3 p,vec3 d,vec3 i,float belt,float front,float back,float far){
  vec4 seen=vec4(0.,0.,0.,far);float z=back-${g1(DRIVER.at.back)},y=mix(belt+${g1(DRIVER.at.belt)},${g1(DRIVER.at.high)},.5);
  float t=cabinBlock(p,i,vec3(0.,belt-${g1(DRIVER.desk)},front+.4),vec3(1.1,.3,.24));if(t<seen.w)seen=vec4(${g3(DRIVER.colour.desk)},t);
  t=cabinBlock(p,i,vec3(0.,y-.5,z+.24),vec3(.25,.42,.05));if(t<seen.w)seen=vec4(${g3(DRIVER.colour.seat)},t);
  vec2 q=cabinRound(p,d,vec3(0.,y-.5,z+.03),${g3(DRIVER.body)});if(q.y<seen.w)seen=vec4(${g3(DRIVER.colour.coat)}*(.7+.5*q.x),q.y);
  for(float s=-1.;s<2.;s+=2.){q=cabinRound(p,d,vec3(s*.25,y-.42,z-.2),${g3(DRIVER.arm)});if(q.y<seen.w)seen=vec4(${g3(DRIVER.colour.coat)}*(.75+.5*q.x),q.y);}
  q=cabinRound(p,d,vec3(0.,y,z),${g3(DRIVER.head)});
  if(q.y<seen.w)seen=vec4((q.x>.3||p.z+d.z*q.y>z+.04?${g3(DRIVER.colour.hair)}:${g3(DRIVER.colour.skin)})*(.8+.35*q.x),q.y);
  return seen;
}
`
const cabinFragment=`
vec3 cabOut=vec3(0.);float cabShow=0.;
if(carCabin>0.&&vShine>.5&&vShine<1.5&&vLens.x>.5){
  float cabDriver=step(${DRIVER.flag-.5},vLens.y);
  cabShow=1.-smoothstep(mix(${g1(CABIN.near)},${g1(DRIVER.near)},cabDriver),mix(${g1(CABIN.far)},${g1(DRIVER.far)},cabDriver),length(vViewPosition)/carCabin);
  if(cabShow>0.){
    vec3 en=cross(eyeX,eyeY),cn=normalize(cross(cabX,cabY));float det=max(dot(en,en),1e-24);
    vec3 d=normalize(dot(cross(eyeY,en),vViewPosition)/det*cabX+dot(cross(en,eyeX),vViewPosition)/det*cabY-dot(en,vViewPosition)/det*cross(cabX,cabY));
    vec3 pn=normalize(vPane);pn=dot(cross(eyeY,en),pn)/det*cabX+dot(cross(en,eyeX),pn)/det*cabY+dot(en,pn)/det*cross(cabX,cabY);cn=normalize(dot(pn,cn)<0.?-pn:pn); // B2427: the bent pane's own normal
    vec3 slant=(d-cn*dot(d,cn))*${g1(1/BEND)};d=slant+cn*sign(dot(d,cn))*sqrt(max(1.-dot(slant,slant),0.));
    vec2 box=floor(vLens.xy+.5);
    float belt=mod(box.x,64.)*${CABIN.step},top=floor(box.x/64.)*${CABIN.step},front=mod(box.y,128.)*${CABIN.along}-${CABIN.ahead},back=mod(floor(box.y/128.),128.)*${CABIN.along}-${CABIN.ahead},len=back-front;
    vec3 way=step(0.,d)*2.-1.,i=way/max(abs(d),vec3(1e-4)),p=vSpot;
    float side=max(abs(p.x),mix(.62,${g1(DRIVER.side)},cabDriver));
    vec3 t=vec3(way.x*side-p.x,(way.y>0.?top+.02:belt-.8)-p.y,(way.z>0.?back:front)-p.z)*i;
    float far=max(min(min(t.x,t.y),t.z),0.),y=p.y+d.y*far;
    vec3 seen=t.y<=far&&way.y>0.?${g3(colour.roof)}:${g3(colour.trim)};
    // Out through the glass on the other side, or its frame.
    float open=t.y<=far?0.:smoothstep(belt+.02,belt+.05,y)*(1.-smoothstep(top-.09,top-.06,y));
    if(cabDriver>.5){
      // B2006: the wall to the saloon with its glass door, lit from the saloon after dark, and the driver before it.
      vec2 on=p.xy+d.xy*far;float pane=step(abs(on.x),.38)*step(1.2,on.y)*step(on.y,2.25);
      bool wall=way.z>0.&&t.z<=far;if(wall){open=0.;seen=mix(${g3(DRIVER.colour.wall)},${g3(DRIVER.colour.door)},pane);}
      vec4 who=cabinDriver(p,d,i,belt,front,back,far);if(who.w<far){seen=who.rgb;open=0.;wall=false;}
      cabOut=(seen*${g1(DRIVER.night)}+(wall?pane*.5:0.))*${g3(DRIVER.colour.lamp)}*carLamps.y*cabShow;
    }else{
    if(way.z>0.&&t.z<=far)open*=step(16383.5,box.y);
    float sit=len<${g1(CABIN.short)}?cabinSeats(p,i,belt,front+${g1(CABIN.cab)}*len):min(cabinSeats(p,i,belt,front+${g1(CABIN.rows[0])}*len),cabinSeats(p,i,belt,front+${g1(CABIN.rows[1])}*len));
    if(sit<far){seen=${g3(colour.seat)};open=0.;far=sit;}
    float cabWho=floor(vLens.z+.5),cabTaken=floor(cabWho/256.),cabRow=front+(len<${g1(CABIN.short)}?${g1(CABIN.cab)}:${g1(CABIN.rows[0])})*len;cabWho-=256.*cabTaken;
${Object.values(SEATS).map((bit,i)=>`    if(mod(floor(cabTaken/${bit}.),2.)>.5){vec4 who=cabinPilot(p,d,belt,top,${g1(i%2?seat.out:-seat.out)},${i<2?'cabRow':`front+${g1(CABIN.rows[1])}*len`},${i?`mod(cabWho*${TIMES[i][0]}.+${TIMES[i][1]}.,256.)`:'cabWho'},${i?'false':'true'},far);if(who.w<far){seen=who.rgb;open=0.;far=who.w;}}`).join('\n')}
    }
    cabOut+=cabinOutside(normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz))*open*${g1(CABIN.through)}*cabShow;
    diffuseColor.rgb=mix(diffuseColor.rgb,seen*(2.+1.4*cabDriver),cabShow); // B2006: a cab has glass all round, so more daylight in it
  }
}`
// B2188: the paint of a worn car: a door or a wing of another colour, and rust that grows up from the foot of the doors and the
// sills and out round the wheels, in patches with straight edges: a line of heights a hand's breadth apart, joined point to point. On
// the flanks only, and gone where a patch is smaller than a pixel. Rust and primer do not shine as the paint does.
const linear=hex=>g3(new T.Color(hex).toArray()),stepped=(k,i)=>`(${g1(STEPS[k][0])}+${g1(STEPS[k][1])}*${i})`
const wornHead=`
float wornAt(float i,float s){return fract(sin(i*12.9898+s*78.233)*43758.5453);}
float wornLine(float u,float s){float i=floor(u);return mix(wornAt(i,s),wornAt(i+1.,s),u-i);}
// How high the rust stands at u along its edge: patches with a flat, sloping top, and gaps between them (below 0).
float wornHigh(float u,float s,float cut){return clamp((wornLine(u,s)-cut)*4.,-1.,1.)*(.5+wornLine(u*.31,s+7.));}
`
const wornFragment=`
if(carPaint>.5&&vLens.x>.5){
  vec3 wornN=floor(vLens+.5),wornFace=abs(normalize(cross(cabX,cabY)));
  float wornIs=mod(wornN.x,${MOST}.),wornRust=mod(wornIs,4.),wornPart=mod(floor(wornIs/4.),8.),wornTone=mod(floor(wornIs/32.),8.),wornSeed=floor(wornIs/256.);
  float wornTyre=${stepped('tyre',`floor(wornN.x/${MOST}.)`)},wornSill=${stepped('sill','mod(wornN.y,32.)')},wornWaist=${stepped('waist','mod(floor(wornN.y/32.),32.)')},wornAxle=${stepped('axle','floor(wornN.y/1024.)')};
  float wornHinge=-${stepped('hinge','mod(wornN.z,64.)')},wornDoor=${stepped('door','floor(wornN.z/64.)')},wornPixel=max(length(cabX),length(cabY));
  bool wornLeft=vSpot.x<0.;
  if(wornPart>.5&&wornLeft==(mod(wornPart,2.)>.5)&&vSpot.y>wornSill&&(wornPart<2.5?vSpot.z>wornHinge&&vSpot.z<wornHinge+wornDoor&&vSpot.y<wornWaist+.02:vSpot.z<wornHinge&&wornFace.x>.5)){
    diffuseColor.rgb=${tones.slice(0,-1).map((c,i)=>`wornTone<${i}.5?${linear(c)}:`).join('')}${linear(tones.at(-1))};
    if(wornTone<1.5)carPaint=.2;
  }
  if(wornRust>.5&&wornFace.x>.35){
    vec2 wornWheel=vec2(abs(vSpot.z)-wornAxle,vSpot.y-wornTyre*.5);
    float wornSide=wornSeed+(wornLeft?17.:0.)+(vSpot.z<0.?31.:0.),wornBig=.045+.02*wornRust,wornCut=.66-.09*wornRust;
    float wornSills=wornHigh(vSpot.z*6.5,wornSeed+(wornLeft?17.:0.),wornCut)*wornBig-(vSpot.y-wornSill+.03);
    float wornArch=wornHigh(atan(wornWheel.x,wornWheel.y)*2.4,wornSide+53.,wornCut)*wornBig*.8-(length(wornWheel)-wornTyre*.5-.06);
    float wornDeep=max(wornSills,wornArch),wornShow=clamp(wornDeep/max(wornPixel,1e-4)+.5,0.,1.)*(1.-smoothstep(.05,.11,wornPixel));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(${linear(RUST.rim)},${linear(RUST.core)},clamp((wornDeep-.013)/max(wornPixel,1e-4)+.5,0.,1.)),wornShow);
    carPaint*=1.-wornShow;
  }
  carOwn=diffuseColor.rgb;
}`
// B2410: which lamps of the car are lit (light-kit-rules.js litAt) and how much. The source alone is as bright as white, the glass round it well below,
// so nothing burns to one white spot; both are brighter from straight ahead, where the reflector throws them.
const on=bit=>`mod(floor(lensState/${bit}.),2.)`
const lensLight=lampsOff=>`
if(lensOn>.5&&vLens.z>.5){
  float lensState=floor(vLens.z+.5),lensBase=mod(lensState,4.),lensRun=step(.5,lensBase),lensStop=1.-step(.5,abs(lensBase-2.)),lensRole=mod(floor(lensCode.x/32.),8.),lensLook=floor(lensCode.y/32.),lensWink=step(15.5,lensLook)*(vSpot.x<0.?${on(LEFT)}:${on(RIGHT)});lensLook=mod(lensLook,16.);
  vec2 lensLit=vec2(0.); // of the source, of the glass
  if(lensRole<.5)lensLit=lensTail>.5?vec2(lensStop>.5?carLamps.w:carLamps.z*lensRun):vec2(carLamps.x,carLamps.y)*lensRun;
  else if(lensRole<1.5)lensLit=vec2(carLamps.x,carLamps.y)*lensRun*${on(HIGH)};
  else if(lensRole<2.5)lensLit=vec2(1.-.6*carLamps.y)*lensRun;
  else if(lensRole>3.5&&lensRole<4.5)lensLit=vec2(1.4*(vSpot.x<0.?${on(LEFT)}:${on(RIGHT)}));
  else if(lensRole>4.5&&lensRole<5.5)lensLit=vec2(.9*step(${BACKING-.5},lensBase));
  else if(lensRole>6.5)lensLit=vec2(carLamps.w*lensStop);
  // An indicator within another lamp: its outer part, or all of a small one.
  if(lensRole<.5)lensWink*=step(.3,vLens.x*sign(vSpot.x));
  if(lensWink>.5)lensLit=vec2(1.4);
  lensLit*=step(.001,carLamps.x)*(.5+.5*lensFace);
  bool lensClear=lensLook<7.5&&lensTail<.5&&lensWink<.5;vec3 lensHue=lensWink>.5?vec3(1.,.33,.02):lensClear?kitTint(lensLook):vColor.rgb;
  // B2452: of a coloured lamp it is the glass that is seen to be lit: no glow stands before it any more (lamp-rules.js TAIL).
  totalEmissiveRadiance+=(lensHue*(min(lensBody*lensLit.y*(lensClear?.42:.8),1.)+lensRing*lensLit.x*.55)+(lensClear?lensHue:mix(lensHue,vec3(1.,.55,.3),.2))*lensSrc*lensLit.x*(lensClear?1.:.9))${lampsOff};
}`
// light: the numbers it reads; a wreck's are dark for good.
export const darkLamps={...carLight,carLamps:{value:new T.Vector4()}}
// B1149: broken, when given, is {panes, lamps} (two vec4 uniforms, glass-rules.js looks): the pane a glass face belongs
// to comes from its normal in the model (windscreen -z, rear +z, left -x, right +x); a cracked one gets a pale web of
// cracks, one that is gone is a dark hole without the sky in it; a broken lamp (left of the middle or right, front or
// back) is a dark lens that never glows. Without it the program is exactly the one before.
// B2427: the normal of a bent pane (prims-art.js smoothPanes) as the eye sees it; the paint itself is drawn in flat faces.
const paneVertex=`
#ifdef USE_INSTANCING
vPane=normalMatrix*(mat3(instanceMatrix)*normal);
#else
vPane=normalMatrix*normal;
#endif
`
const brokenVertex='vSpotN=normal;'
const brokenFragment=`
vec3 nAbs=abs(vSpotN);
vec4 paneOn=nAbs.z>=nAbs.x?(vSpotN.z<0.?vec4(1,0,0,0):vec4(0,1,0,0)):(vSpotN.x<0.?vec4(0,0,1,0):vec4(0,0,0,1));
float paneState=dot(paneOn,carPanes),paneGone=carGlass*step(1.5,paneState),paneCracked=carGlass*step(.5,paneState)*(1.-paneGone);
vec2 web=nAbs.z>=nAbs.x?vec2(vSpot.x+.2,vSpot.y-1.1):vec2(vSpot.z-.3,vSpot.y-1.1);
float webR=length(web),webA=atan(web.y,web.x);
float webLine=max(1.-smoothstep(.0,.035,abs(fract(webA*1.43+webR*.7)-.5)*webR*2.),1.-smoothstep(.0,.02,abs(fract(webR*3.3)-.5)*.6))*(1.-smoothstep(.4,.9,webR));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.8,.82),paneCracked*webLine*.85);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.018,.02),paneGone*(1.-cabShow));cabOut*=1.-paneCracked*webLine;
float lampOut=(vSpot.z<0.?vSpot.x<0.?lampsBroken.x:lampsBroken.y:vSpot.x<0.?lampsBroken.z:lampsBroken.w)*min(lensOn,1.)*step(.08,abs(vSpot.x));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.09,.1),lampOut);`
// lamps: the vertex shader's words for the state of this car's lamps.
export function shine(material,decode=plain,key='b1537',light=carLight,broken=null,lamps=ownLamps,people=lamps===ownLamps?ownPeople:'0.'){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,light,cityMirror)
    if(broken)Object.assign(s.uniforms,{carPanes:{value:broken.panes,still:true},lampsBroken:{value:broken.lamps,still:true}})
    const head=broken?'varying vec3 vSpotN;uniform vec4 carPanes,lampsBroken;':'',lampsOff=broken?'*(1.-lampOut)':'',glassOn=broken?'carGlass>.5&&paneGone<.5':'carGlass>.5'
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot,vLens,vPane;varying vec2 vLamp;'+(broken?'varying vec3 vSpotN;':''))
      .replace('#include <color_vertex>',`#include <color_vertex>\n${decode}${lensVertex(lamps,people)}${wornVertex}vSpot=position;${paneVertex}${broken?brokenVertex:''}`)
    s.fragmentShader='#define SKY_ENV_PAINT\n'+cityShader+s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShine;varying vec3 vSpot,vLens,vPane;varying vec2 vLamp;uniform vec3 carSky;uniform vec4 carFigure,carLamps;uniform float carWet;'+head)
      .replace('void main() {',cabinHead+wornHead+glassGlsl+'void main() {')
      .replace('#include <color_fragment>',`#include <color_fragment>${fragment}${lensFragment}${cabinFragment}${wornFragment}${broken?brokenFragment:''}\ndiffuseColor.rgb*=1.-.5*carGlass;`)
      // B2432: cloth, hair and fur darken in the rain, first what faces up: the head, the shoulders.
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(carGlass>.5){vec3 pane=normalize(vPane);normal=dot(pane,normal)<0.?-pane:pane;}\nif(carWet>0.&&vShine<.5){float wetUp=(vec4(normal,0.)*viewMatrix).y;diffuseColor.rgb*=1.-.36*smoothstep(0.,1.,1.7*carWet-.35*(1.-wetUp));}')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.22-.1*carLit,max(carGlass,lensOn)),.5,carPaint);'+(broken?'roughnessFactor=mix(roughnessFactor,1.,paneGone);':''))
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+bareMetal(`1.-step(.5,abs(vShine-${METAL}.))`))
      // B1814: the windows mirror the houses and the sky round them, more than plain glass would, as they are dark inside.
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
#ifdef USE_ENVMAP
if(${glassOn})cityGlass=mix(${PANE.car.toFixed(2)},${CABIN.glass.toFixed(2)},cabShow)*(1.-.75*carLit); // B1821: a bus's great flat panes would fill with one pale wall, or with the sun's glare
#endif
${lensLight(lampsOff)}
totalEmissiveRadiance+=carLamps.y*(carRoom*.85*vColor.rgb+carLit*vec3(.5,.39,.23)*(.55+.45*smoothstep(1.1,2.4,vSpot.y))); // B1821
totalEmissiveRadiance+=carOwn*carFigure.w+carFigure.rgb*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),${FIGURE.soft.toFixed(1)}+${(FIGURE.paint-FIGURE.soft).toFixed(1)}*carPaint);
if(${glassOn}){
  float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.),s=fract(vSpot.x*.21+vSpot.y*.85+vSpot.z*.55);
  totalEmissiveRadiance+=carSky*(.15*(1.-${(1-CABIN.flat).toFixed(2)}*cabShow)+.7*fres+1.1*(1.-${(1-CABIN.streak).toFixed(2)}*cabShow)*smoothstep(0.,.05,s)*(1.-smoothstep(.13,.2,s)));
}
totalEmissiveRadiance+=cabOut*(1.-pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.));`)
    // B1220: the edge towards a sun that stands behind it; B1251: through an animal's ear.
    backLit(s,{rim:'1.',thin:'1.-step(.5,abs(vShine-7.))',tight:`${BACK.tight.toFixed(1)}+${(BACK.paint-BACK.tight).toFixed(1)}*max(carPaint,carGlass)`,tint:tint(EAR)})
  }
  material.customProgramCacheKey=()=>key
  return material
}
const inv=new T.Matrix4(),m4=new T.Matrix4(),centre=new T.Vector3(),size=new T.Vector3()
// Marks each part of the model o (facing -z) with its kind for bakedGeometry. paint: the body colour, which gets the
// gloss; single: one lamp in the middle at each end (a motorbike). type: whose lamps they are
// (car-lamps-rules.js otherStyles), for what does not say so itself.
export function lenses(o,paint=null,single=false,type=null){
  o.updateWorldMatrix(true,true);inv.copy(o.matrixWorld).invert()
  const parts=[],all=new T.Box3()
  o.traverse(m=>{
    if(!m.isMesh||!m.material?.color)return
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
    const b=m.geometry.boundingBox.clone().applyMatrix4(m4.multiplyMatrices(inv,m.matrixWorld))
    parts.push([m,b]);all.union(b)
  })
  for(const [m,b] of parts){
    // B1619: a part that knows what it is (the Blender models, sport-model.js) says so itself.
    const k=m.userData.kind??kindOf(m.material.color.getHex(),b.getCenter(centre),b.getSize(size),all.min,all.max,paint,single)
    if(k)m.userData.shine=k;else delete m.userData.shine
    if(type&&!m.userData.lens&&(k===HEAD||k===TAIL))m.userData.lens=glassOf(type,k===HEAD?'head':'tail')
  }
  return o
}
