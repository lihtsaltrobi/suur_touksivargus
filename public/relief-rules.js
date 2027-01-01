// B1229, B1230 (rob M164, M165): the walls' relief. The atlas (facades.js, oldtown.js) paints joints, boards, ribs and
// seams at even steps, so the shader knows where they are without another picture: for each strip of the atlas the step
// and the place of its joints both ways, and from that the slope the light meets there. A brick's edge towards the sun
// is lit and the one away from it dark, and the other way round when the sun, a street lamp or a sign stands on the
// other side (near-light.js uses the same normal). Over it a fine grain of plaster, concrete and stone: one reading of a
// small map worked out at the start (bake: trowelled unevenness, sand and pores).
// Calm far off: a slope is the change of height over the whole pixel (slope below), so what is smaller than a pixel
// cancels out by itself, and the last of it fades (FADE); the grain has its mipmaps.
// B1227 (rob M162): roughness inside a surface from the same places: bricks, boards and painted metal a little smoother
// than their joints. The wall's own colours stay; only a joint lies in a little shade of its own (CAVITY).
// No picture file, mesh or draw of its own. Pure, for the tests.
import {STRIP,METAL} from './housing-rules.js'
import {change} from './material-variety-rules.js'
import {row} from './oldtown-rules.js'
import {noise} from './ground-detail-rules.js'

// Pixels of the atlas a storey is high and four bays wide, and metres of a pixel (a bay is some 3.3 m, facades.js).
export const PX={storey:128,wide:512,metre:.0258}
// A strip's relief, in pixels of the atlas. x, y: [step, middle of the first joint] along the wall and down it, null for
// none; shift: how much further along the joints stand in every other course; half: from the middle of a joint to the
// brick's face; tilt: how far the edge leans (below 0: what stands there stands out, a batten or a rib); lap: the
// courses are boards that lie over each other, this many pixels thick at the foot; grain: how rough the surface is up
// close; smooth: how much of the roughness the face loses against its joints.
const brick=(y,x,o)=>({y:[y,.5],x:[x,.5],half:1.1,tilt:.5,grain:.5,smooth:.12,...o})
const plaster={grain:1,smooth:0},concrete={grain:1.2,smooth:.05}
export const NONE={grain:0,smooth:0}
export const FACADE={
  0:brick(8,24,{x:[24,12.5],shift:-12}),1:plaster,2:plaster,3:plaster,
  5:{...concrete,x:[256,2],y:[128,0],half:3,tilt:.45},6:plaster,7:{...concrete,grain:1.4},
  8:{y:[8,.5],lap:.7,grain:.25,smooth:.18},9:{y:[8,.5],lap:.7,grain:.25,smooth:.18},10:plaster,11:plaster,
  12:{x:[13,1.5],half:2,tilt:-.5,grain:0,smooth:.3},13:{...concrete,x:[256,2],y:[128,0],half:3,tilt:.45},
  14:concrete,15:concrete,16:brick(10,40,{shift:20,grain:1}),
  [STRIP.brick5]:brick(4,10,{shift:5,half:.6,tilt:.3}),[STRIP.panel9]:{...concrete,x:[256,1.5],y:[128,126],half:2.6,tilt:.45},
  [STRIP.balcony]:NONE,[STRIP.boards]:{y:[7,.5],lap:.7,grain:.25,smooth:.18},[STRIP.battens]:{x:[10,1],half:1.6,tilt:-.45,grain:.25,smooth:.15},
  [STRIP.stoneGround]:{y:[11,.5],half:1.2,tilt:.28,grain:.8,smooth:.05},[STRIP.stair]:{y:[11,.5],half:1.2,tilt:.28,grain:.8,smooth:.05},
  [STRIP.plaster30]:plaster,[STRIP.cladding]:{y:[9,.5],half:1.1,tilt:.4,grain:.2,smooth:.2},[STRIP.barn]:brick(5,12,{shift:6,half:.6,tilt:.3}),
  [STRIP.ribbon]:plaster,
  // B2262: the ribs of corrugated roofing, a shed's planks, round logs
  [STRIP.sheet]:{x:[8,1.5],half:1.6,tilt:-.5,grain:.3,smooth:.05},[STRIP.planks]:{x:[9,.5],half:.9,tilt:-.4,grain:.7,smooth:-.05},[STRIP.logs]:{y:[11,10],half:2.4,tilt:.5,grain:.5,smooth:0}
}
export const OLD_TOWN={
  ...Object.fromEntries([row.plain,row.sash,row.hood,row.cross,row.shutter,row.door,row.shop,row.loft,row.gothic,row.belfry].map(k=>[k,{grain:1.1,smooth:0}])),
  ...Object.fromEntries([row.stone,row.slit,row.arcade].map(k=>[k,{y:[12,.5],half:1.6,tilt:.42,grain:1.2,smooth:.06}]))
}
if(!STRIP||METAL!==12)throw Error('relief: the atlas has changed')
export const CAVITY=.2     // how much darker the bottom of a joint is
export const FADE=[.3,.65] // the share of a step one pixel covers from which its joints fade, and at which they are gone
export const GRAIN={size:128,metres:.9,tilt:.42,pore:.16} // the grain map: texels a side, its size on a wall, its lean, how dark its pores are
export const LEAST=.18     // pixels of the atlas the slope is taken over at least

const fract=v=>v-Math.floor(v),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// The height at p (along or down) in a pattern of joints: 0 in the middle of a joint, 1 from its edge on.
export const height=(p,[step,at],half)=>Math.min(1,Math.abs(fract((p-at)/step+.5)-.5)*step/half)
export const fade=(a,step)=>{const t=clamp((a/step-FADE[0])/(FADE[1]-FADE[0]));return 1-t*t*(3-2*t)}
// The slope of relief r at p for a pixel a wide (pixels of the atlas): along the wall for axis 'x', down it for 'y'.
export function slope(r,p,a,axis='y'){
  const j=r[axis];if(!j)return 0
  a=Math.max(a,LEAST)
  if(r.lap&&axis==='y'){const w=Math.max(a,1);return (fract((p+w/2-j[1])/j[0])-fract((p-w/2-j[1])/j[0]))*r.lap/w*fade(a,j[0])}
  return (height(p+a/2,j,r.half)-height(p-a/2,j,r.half))/a*r.half*r.tilt*fade(a,j[0])
}

// The grain as RGBA bytes, tiling: r the pores (1 in the middle of one), g the height, b and a its slopes along and down
// the wall (.5 flat). Soft unevenness a hand wide, sand of a centimetre or two and here and there a pore.
export function bake(size=GRAIN.size){
  const out=new Uint8Array(size*size*4),h=new Float32Array(size*size),pore=new Float32Array(size*size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,k=y*size+x
    pore[k]=clamp((noise(u,v,40,23)-.84)/.1)*(noise(u,v,7,24)>.42?1:.3)
    h[k]=.5*noise(u,v,5,21)+.32*noise(u,v,11,22)+.13*noise(u,v,30,25)+.11*noise(u,v,64,26)-.16*pore[k]
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x,at=(i,j)=>h[((j+size)%size)*size+(i+size)%size]
    out[k*4]=Math.round(pore[k]*255);out[k*4+1]=Math.round(clamp(h[k])*255)
    out[k*4+2]=Math.round(clamp(.5+(at(x+1,y)-at(x-1,y))*2)*255);out[k*4+3]=Math.round(clamp(.5+(at(x,y+1)-at(x,y-1))*2)*255)
  }
  return out
}

// ---- GLSL
const n=v=>(+v).toFixed(4),FAR=1e5 // no joints that way: one step that never comes
const vec=a=>`vec4(${a.map(n).join(',')})`
export function tables(list,rows){
  const a=[],b=[]
  for(let k=0;k<rows;k++){
    const r=list[k]||NONE,x=r.x||[FAR,-FAR/4],y=r.y||[FAR,-FAR/4]
    a.push([x[0],x[1],y[0],y[1]])
    // The lap in place of the tilt, marked by a half below 0; the shift and the smoothness.
    b.push([r.lap?-1:r.half||1,r.lap||r.tilt||0,r.shift||0,(r.smooth||0)+4*Math.round((r.grain||0)*20)])
  }
  return {a,b}
}
export const fragmentHead=(list,rows)=>{
  const t=tables(list,rows)
  return `uniform sampler2D uGrain;uniform float uRelief;
const vec4 reliefA[${rows}]=vec4[](${t.a.map(vec).join(',')});
const vec4 reliefB[${rows}]=vec4[](${t.b.map(vec).join(',')});`
}
// After the normal is known (normal_fragment_maps) and before the light: turns it by the slopes, darkens the joints a
// little and sets the roughness. It reads the wear's vWear (top of the wall, its code, upright, metres along), the
// variety's vVarAt the grime's snow (grime.js grimeSnow)
// and the panes' picture (lit-windows.js paneAt: blue where something is painted over the wall).
export const fragment=rows=>`{
  vec2 rPx=dFdx(vMapUv),rPy=dFdy(vMapUv);vec3 rWx=${change('x')},rWy=${change('y')};
  // A quad that shows a whole storey goes by the atlas; a blank end or a plinth, stretched over it, by metres.
  float rOwn=mod(floor(floor(vWear.y+.5)/32.),2.),rS=(1.-vMapUv.y)*${n(rows)};
  vec2 rM=vec2(vWear.w,vWear.x-vVarAt.y),rP=rOwn>.5?vec2(fract(vMapUv.x)*${n(PX.wide)},fract(rS)*${n(PX.storey)}):rM*${n(1/PX.metre)};
  vec2 rA=rOwn>.5?(abs(rPx)+abs(rPy))*vec2(${n(PX.wide)},${n(rows*PX.storey)}):vec2(length(rWx.xz)+length(rWy.xz),abs(rWx.y)+abs(rWy.y))*${n(1/PX.metre)};
  vec4 rG=texture2D(uGrain,rP*${n(PX.metre/GRAIN.metres)});
  float rUp=uRelief*vWear.z*(1.-smoothstep(.1,.6,paneAt.b))*(1.-grimeSnow);
  if(rUp>.01&&min(rA.x,rA.y)<8.){
    int rI=clamp(int(rS),0,${rows-1});vec4 rJ=reliefA[rI],rK=reliefB[rI];
    float rGrain=floor(rK.w*.25+.5)*.05,rSmooth=rK.w-80.*rGrain,rLap=step(rK.x,0.),rHalf=abs(rK.x);
    rA=max(rA,vec2(${n(LEAST)}));
    vec2 rStep=rJ.xz,rAt=vec2(rJ.y+rK.z*mod(floor((rP.y-rJ.w)/rJ.z),2.),rJ.w),rFade=1.-smoothstep(${n(FADE[0])},${n(FADE[1])},rA/rStep);
    vec2 rWide=vec2(rA.x,mix(rA.y,max(rA.y,1.),rLap));
    vec4 rQ=fract((vec4(rP-.5*rWide,rP+.5*rWide)-rAt.xyxy)/rStep.xyxy+vec2(.5,.5-.5*rLap).xyxy);
    vec4 rH=min(abs(rQ-.5)*rStep.xyxy/rHalf,1.);
    // Boards: from thin at the head to thick at the foot, then the drop to the next.
    if(rLap>.5)rH.yw=rQ.yw;
    vec2 rSlope=(rH.zw-rH.xy)/rWide*vec2(rHalf*rK.y)*rFade;
    // The bottom of a joint, or the shade under a board's foot.
    vec2 rIn=.5*(rH.xy+rH.zw);
    float rJoint=clamp(max((1.-rIn.x)*rFade.x,(rLap>.5?1.-min(rIn.y*6.,1.):1.-rIn.y)*rFade.y),0.,1.);
    if(rK.y<0.)rJoint=1.-rJoint;
    rSlope+=(rG.ba-.5)*${n(GRAIN.tilt)}*rGrain;
    vec3 rT=rWx*rPy.y-rWy*rPx.y;rT*=rPx.x*rPy.y<rPx.y*rPy.x?-1.:1.;rT/=max(length(rT),1e-9);
    normal=normalize(normal-(viewMatrix*vec4(rT*rSlope.x-vec3(0.,rSlope.y,0.),0.)).xyz*rUp);
    diffuseColor.rgb*=1.-rUp*(${n(CAVITY)}*rJoint*step(0.,rK.y)+${n(GRAIN.pore)}*rGrain*rG.r);
    roughnessFactor=clamp(roughnessFactor-rUp*(rSmooth*(1.-rJoint)-.05*rGrain),.3,1.);
  }
}`
