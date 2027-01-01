// B1234, B1235 (rob M169, M170): natural wear of materials and wear marks at edges. On top of the variety of B1236-
// B1238 (material-variety-rules.js: each house and thing its own tone and a few weathered spots), wear.js puts these
// into the same shared shaders, with the variety's world place, seed and noise; no texture, mesh or draw of its own.
// * walls (facades.js, oldtown.js): dark rain streaks running down from under the window sills and balcony fronts of
//   their atlas (the openings of facade-kits-rules.js), a greenish dark band under the eaves and moss at the foot of
//   old walls, faded chalky paint on old Soviet blocks, lighter worn corners; a glass office hardly any of it.
// * edges (prims-art.js street things, facade-kits.js slabs): a box's or post's edges worn lighter, painted metal
//   (posts, poles, rails) darker steel at its edges.
// * streets (streets.js roadPaint): the wheel tracks of each lane a little darker and smoother all year, the kerb's
//   arris worn lighter.
// Kept subtle and stable: the fine detail fades to its mean where a pixel grows too big to show it. Pure, for tests.
import {STRIP_WINDOWS,OLD_WINDOWS,BAY} from './facade-kits-rules.js'
import {change} from './material-variety-rules.js'

// How each kind of wall wears, 0..1 of the most (below): streak the rain streaks, chalk faded paint, moss the band
// under the eaves, foot moss at the foot, corner the worn corners. The index is what the shader gets (kind 0: none).
export const KINDS=[
  null,
  {name:'panel',streak:1,chalk:1,moss:.25,foot:.2,corner:.8}, // Soviet large-panel and concrete blocks
  {name:'silicate',streak:.8,chalk:.6,moss:.3,foot:.25,corner:.7}, // khrushchovka, five-storey silicate brick
  {name:'oldtown',streak:.75,chalk:.35,moss:1,foot:.9,corner:1}, // the Old Town's merchants' houses
  {name:'fort',streak:.3,chalk:0,moss:1,foot:1,corner:.6}, // the town wall and its towers
  {name:'wood',streak:.55,chalk:.7,moss:.6,foot:.5,corner:.6}, // Tallinna maja, wooden houses
  {name:'plaster',streak:.6,chalk:.4,moss:.35,foot:.3,corner:.7}, // plastered houses, functionalism
  {name:'brick',streak:.35,chalk:.1,moss:.3,foot:.3,corner:.4},
  {name:'industrial',streak:.9,chalk:.5,moss:.4,foot:.4,corner:.8}, // warehouses, farm buildings
  {name:'church',streak:.4,chalk:.2,moss:.7,foot:.6,corner:.6},
  {name:'newbuild',streak:.15,chalk:.05,moss:.05,foot:.05,corner:.15},
  {name:'glass',streak:.06,chalk:0,moss:0,foot:0,corner:.05}, // offices and glass towers: nearly none
]
export const kindIndex=name=>KINDS.findIndex(k=>k?.name===name)
// The housing types (housing-rules.js) and the general styles of the shared atlas (facades.js architecture), as
// grime-rules.js TYPE_GRIME and STYLE_GRIME sort them.
export const TYPE_KIND={panel9:'panel',khrushchovka:'silicate',farmbuilding:'industrial',tallinnamaja:'wood',woodhouse:'wood',functionalist:'plaster',newbuild:'newbuild',teach:'plaster',bigshop:'newbuild',
  taluhoone:'wood',laudmaja:'wood',palkmaja:'wood',krohveramu:'plaster',silikaatmaja:'silicate',alevimaja:'plaster',kortermaja:'silicate',krohvmaja:'plaster',paneelmaja:'panel',
  laudkuur:'wood',kivikuur:'silicate',laut:'silicate',kuun:'wood',hall:'industrial'} // B2262
export const STYLE_KIND={0:'brick',1:'plaster',2:'plaster',3:'plaster',4:'glass',5:'panel',8:'wood',9:'wood',10:'oldtown',11:'oldtown',12:'industrial',13:'panel',16:'church'}
export const OLD_TOWN_KIND={house:'oldtown',fort:'fort'}
export function wallKind({type,style}={}){
  return kindIndex(TYPE_KIND[type]??STYLE_KIND[style]??'plaster')
}

// The most each does at strength 1: STREAK.dark the share a streak's heart darkens towards its tint, reach the most
// storeys it runs down (never into the window under it), wash the share of it that is a soft stain between its
// lines; CHALK.most how far the paint pales to a chalky grey; MOSS: under the eaves (metres) and at the foot (metres
// up), the share towards the green; CORNER: how much lighter, how wide (metres).
export const STREAK={dark:.55,reach:.42,wash:.35,tint:[.6,.58,.54]}
export const CHALK={most:.32,rough:.1}
export const MOSS={eaves:1.3,foot:1.1,most:.6,tint:[.56,.68,.44]}
export const CORNER={light:.2,width:.12}

// What a wall's vertex carries in its wear attribute's second number: the kind, whether streaks start in this quad
// (it shows a whole storey of the atlas), whether they run in from a storey over it, and the bays of the quad (its
// corners are at u = 0 and bays / 4). Whole numbers, the same on every vertex of a quad, so they survive interpolation.
export function code(kind,bays=0,own=false,above=false){
  return kind+32*((own?1:0)+(above?2:0))+128*Math.round(Math.max(0,bays)*100)
}
export function decode(c){
  c=Math.floor(c+.5)
  return {kind:c%32,own:!!(Math.floor(c/32)%2),above:!!(Math.floor(c/64)%2),bays:Math.floor(c/128)/100}
}

// The sills of an atlas, for the shader: for each strip two [middle px, half width px, bottom (share of the storey,
// as the quad shows .02..98 of it), mask + reach]. reach (storeys) stops short of the top of the opening under it.
// Strips 5 and 13 paint a balcony on every other bay, its slab at px 115; strip 19 is a balcony front, streaked from
// under its rail cap.
export const BALCONY_FRONT={strip:19,cap:14}
const storey=px=>.02+.96*px/BAY
export function sills(table,rows,extra={}){
  const out=[]
  for(let s=0;s<rows;s++){
    const t=table[s],list=[]
    // B1713: a paired strip's windows (facade-kits-rules.js PAIR) stand apart in even and odd bays: two sills.
    for(const part of t?[t,t.more].filter(Boolean):[])for(const [x,y,w,h,mask] of part.open)
      if(part.shift)for(const [dx,m] of [[part.shift,mask&5],[-part.shift,mask&10]])list.push({x:x+w/2+dx,half:w/2-6,bottom:y+h,top:y,mask:m})
      else list.push({x:x+w/2,half:w/2-6,bottom:y+h,top:y,mask})
    const b=t?.balcony
    if(b)list.push({x:b.x+b.w/2,half:b.w/2-4,bottom:b.bottom,top:Math.min(...list.map(o=>o.top),b.top),mask:b.mask})
    if(extra[s])list.push(extra[s])
    const rows2=list.slice(0,2).map(o=>{
      // The next opening under this one is the same strip's, a storey down.
      const top=Math.min(...list.map(p=>p.top)),room=1-storey(o.bottom)+storey(top)-.03
      return [o.x,o.half,storey(o.bottom),o.mask+Math.max(0,Math.min(STREAK.reach,room,.99))]
    })
    while(rows2.length<2)rows2.push([0,0,0,0])
    out.push(...rows2)
  }
  return out
}
export const FACADE_SILLS=rows=>sills(STRIP_WINDOWS,rows,{[BALCONY_FRONT.strip]:{x:64,half:62,bottom:BALCONY_FRONT.cap,top:128,mask:15}})
export const OLD_SILLS=rows=>sills(OLD_WINDOWS,rows)

// The streak a point gets d storeys under a sill (JS twin of the GLSL): how dark, 0..1 before the kind's strength,
// for a streak of length share lf (0..1) of the reach; lines 0..1 the fine lines' noise, far 0..1 how far they faded.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function streak(d,reach,lf=1,lines=.5,far=0){
  if(!(d>=0)||!(reach>0))return 0
  const run=smooth(0,.015,d)*(1-smooth(reach*lf*.25,reach*lf,d))
  const fine=STREAK.wash+(1-STREAK.wash)*smooth(.45,.75,lines)
  return run*(fine+(STREAK.wash+.5*(1-STREAK.wash)-fine)*far)
}
// The colour of a wall of colour rgb with a streak a (0..1 after the kind's strength).
export const streaked=(rgb,a)=>rgb.map((c,i)=>c*(1-STREAK.dark*a*(1-STREAK.tint[i])/(1-STREAK.tint[0])))

// ---- edges of street things and facade parts
// A box (shape 1) or a post (shape 2) of size [x, y, z] metres; p in the unit shape (-.5..5). The metres from p to the
// nearest edge: a box's second nearest pair of faces, a post's rim.
export function edgeDistance(shape,p,size){
  if(shape===1){
    const q=p.map((v,i)=>(.5-Math.abs(v))*size[i]).sort((a,b)=>a-b)
    return q[1]
  }
  if(shape===2){
    const r=(.5-Math.hypot(p[0],p[2]))*Math.min(size[0],size[2]),h=(.5-Math.abs(p[1]))*size[1]
    return Math.max(r,h)
  }
  return Infinity
}
// light: how much lighter a worn edge goes; steel: painted metal's own colour at its edges and metal how far it goes
// there; width: the worn band, share of the thing's smallest size within [least, most] metres; thin: a box this thin
// both ways across is a rail or a bar of metal; kit: facade parts (window boxes, slabs, steps) wear only lighter.
export const EDGE={light:.24,metal:.5,steel:[.16,.16,.17],gloss:.45,share:.15,least:.012,most:.035,thin:.07}
export const edgeWidth=size=>Math.min(EDGE.most,Math.max(EDGE.least,EDGE.share*Math.min(...size)))
export function metal(shape,size){
  if(shape===2)return true
  const s=[...size].sort((a,b)=>a-b)
  return shape===1&&s[1]<EDGE.thin
}

// ---- streets: wheel tracks in each half of a carriageway at a = .24 and .72 of the way to the kerb (winter.js B891's
// slush tracks), darker and smoother, and the kerb's arris (vSlush 4.05 + from metres) worn lighter.
export const TRACK={at:[.24,.72],inner:.05,outer:.12,dark:.07,rough:.2}
export function track(a){
  const d=Math.min(...TRACK.at.map(t=>Math.abs(a-t)))
  return 1-smooth(TRACK.inner,TRACK.outer,d)
}
export const KERB={from:[.025,.04],to:[.06,.09],light:.16}

// ---- GLSL
const n=v=>(+v).toFixed(4)
const v3=a=>`vec3(${a.map(n).join(',')})`
const kindTable=()=>`const vec4 wearKind[${KINDS.length}]=vec4[](${KINDS.map(k=>k?`vec4(${n(k.streak)},${n(k.chalk)},${n(k.moss)},${n(k.foot)})`:'vec4(0.)').join(',')});
const float wearCorner[${KINDS.length}]=float[](${KINDS.map(k=>n(k?k.corner:0)).join(',')});`
const sillTable=(list)=>`const vec4 wearSill[${list.length}]=vec4[](${list.map(r=>`vec4(${r.map(n).join(',')})`).join(',')});`

// The surfaces: wall (facades.js atlas of STRIPS rows), oldwall (oldtown.js atlas), thing (prims-art.js), kit
// (facade-kits.js) and road (streets.js).
export const SURFACES=['wall','oldwall','thing','kit','road']
export function vertex(surface){
  if(surface==='wall'||surface==='oldwall')return {head:'attribute vec3 wearAt;varying vec4 vWear;',body:`{
      vec3 wearN=mat3(modelMatrix)*objectNormal;
      vWear=vec4(wearAt.xy,1.-smoothstep(.45,.8,abs(wearN.y)/max(length(wearN),1e-4)),wearAt.z);
    }`}
  if(surface==='thing'||surface==='kit')return {head:'attribute float wearShape;varying vec3 vWearObj;varying vec4 vWearSize;',body:`vWearObj=transformed;
      #ifdef USE_INSTANCING
      vWearSize=vec4(length((modelMatrix*instanceMatrix)[0].xyz),length((modelMatrix*instanceMatrix)[1].xyz),length((modelMatrix*instanceMatrix)[2].xyz),wearShape);
      #else
      vWearSize=vec4(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz),wearShape);
      #endif`}
  if(surface==='road')return {head:'',body:''}
  throw Error('wear: no surface '+surface)
}
export function fragmentHead(surface,rows){
  if(surface==='wall')return 'varying vec4 vWear;\n'+kindTable()+'\n'+sillTable(FACADE_SILLS(rows))
  if(surface==='oldwall')return 'varying vec4 vWear;\n'+kindTable()+'\n'+sillTable(OLD_SILLS(rows))
  if(surface==='thing'||surface==='kit')return 'varying vec3 vWearObj;varying vec4 vWearSize;'
  return ''
}
// After roughnessmap_fragment, next to the variety's lines (material-variety-rules.js): its vVarAt, vVarSeed and
// varNoise, varMacro; the walls' vGrime (grime.js) for the foot.
export function fragment(surface,rows){
  if(surface==='wall'||surface==='oldwall')return wallFragment(rows)
  if(surface==='thing'||surface==='kit')return edgeFragment(surface==='kit')
  if(surface==='road')return roadFragment()
  throw Error('wear: no surface '+surface)
}
function wallFragment(rows){
  return `{
#ifdef USE_MAP
  float wC=floor(vWear.y+.5),wK=mod(wC,32.),wF=mod(floor(wC/32.),4.),wBays=floor(wC/128.)/100.,wUp=vWear.z;
  if(wK>.5&&wUp>.01){
    int wI=int(wK+.5);vec4 wP=wearKind[wI];
    vec3 wPx=${change('x')},wPy=${change('y')};vec2 wUx=dFdx(vMapUv),wUy=dFdy(vMapUv);
    float wPix=max(length(wPx),length(wPy)),wDet=wUx.x*wUy.y-wUx.y*wUy.x;
    // Faded chalky paint in patches of a few metres: paler, greyer, rougher.
    float wCh=wP.y*${n(CHALK.most)}*smoothstep(.38,.72,varMacro(vVarAt.xz+vVarAt.y*vec2(.31,.17),vec2(9.,2.7)))*wUp;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*1.05+.035,wCh);
    roughnessFactor=min(1.,roughnessFactor+${n(CHALK.rough)}*wCh/${n(CHALK.most)});
    // Rain streaks down from the sills: the storey's frame in the atlas, the bay, px along the wall.
    float wS=(1.-vMapUv.y)*${n(rows)},wRow=floor(wS),wFy=fract(wS),wBay=floor(vMapUv.x*4.),wBx=fract(vMapUv.x*4.)*${n(BAY)};
    float wAlong=vMapUv.x*${n(4*BAY)},wFar=smoothstep(.6,2.2,fwidth(wAlong)),wStreak=0.;
    if(wF>.5&&wRow>=0.&&wRow<${n(rows)}){
      float lf=.45+.55*varNoise(vec2(wAlong*.061,vVarAt.y*.23+wBay*1.7));
      for(int k=0;k<2;k++){
        vec4 e=wearSill[int(wRow)*2+k];float m=floor(e.w),reach=fract(e.w);
        if(m<.5)continue;
        float d=wFy-e.z,on=mod(floor(m/exp2(mod(wBay,4.))),2.);
        // Under the sill in this storey (it shows the whole storey), or run in from the storey over it.
        if(d<0.){d+=1.;on*=step(1.5,wF);}else on*=mod(wF,2.);
        float run=smoothstep(0.,.015,d)*(1.-smoothstep(reach*lf*.25,reach*lf,d));
        float span=1.-smoothstep(-5.,2.,abs(wBx-e.x)-e.y);
        wStreak=max(wStreak,on*run*span);
      }
      float lines=smoothstep(.45,.75,varNoise(vec2(wAlong*.33,vVarAt.y*.35+vVarSeed*41.)));
      float fine=${n(STREAK.wash)}+${n(1-STREAK.wash)}*lines;
      wStreak*=mix(fine,${n(STREAK.wash+.5*(1-STREAK.wash))},wFar)*wP.x*wUp;
      diffuseColor.rgb*=1.-${n(STREAK.dark)}*wStreak*(1.-${v3(STREAK.tint)})/${n(1-STREAK.tint[0])};
    }
    // Greenish dark under the eaves and moss at the foot of old walls, in patches.
    float wE=vWear.x-vVarAt.y,wN=varNoise(vVarAt.xz*.9+vVarAt.y*vec2(.7,-.5));
    float wPatch=smoothstep(.32,.72,.6*wN+.4*varNoise(vVarAt.xz*3.1-vVarAt.y*1.9+5.));
    float wMoss=wP.z*step(-.05,wE)*(1.-smoothstep(.15,${n(MOSS.eaves)}*(.5+wN),wE));
    wMoss=max(wMoss,wP.w*(1.-smoothstep(.1,${n(MOSS.foot)}*(.45+wN),vGrime.z)));
    diffuseColor.rgb*=mix(vec3(1.),${v3(MOSS.tint)},${n(MOSS.most)}*wMoss*wPatch*wUp);
    // Corners worn lighter: metres from the quad's ends (its bays at 3.3 m or so, from the atlas's own frame).
    if(wBays>.01&&abs(wDet)>1e-12){
      vec3 wT=(wPx*wUy.y-wPy*wUx.y)/wDet;float wM=length(wT)*.25*min(vMapUv.x*4.,wBays-vMapUv.x*4.);
      float wW=${n(CORNER.width)}*(.5+varNoise(vec2(vVarAt.y*2.3,vVarSeed*37.)));
      float wC2=wearCorner[wI]*(1.-smoothstep(.3*wW,wW,wM))*smoothstep(.25,.6,varNoise(vec2(vVarAt.y*7.,wM*19.+vVarSeed*13.)))*(1.-smoothstep(.02,.07,wPix));
      diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*1.25+.06,vec3(1.)),${n(CORNER.light/.2)}*wC2*wUp);
    }
  }
#endif
}`
}
function edgeFragment(kit){
  return `{
  float wSh=floor(vWearSize.w+.5);
  if(wSh>.5){
    vec3 p=vWearObj,sz=vWearSize.xyz;${kit?'p.z-=.5;':''}
    float e,least;bool steel=false;
    if(wSh<1.5){
      vec3 q=(.5-abs(p))*sz;float lo=min(q.x,min(q.y,q.z)),hi=max(q.x,max(q.y,q.z));e=q.x+q.y+q.z-lo-hi;
      float s0=min(sz.x,min(sz.y,sz.z)),s2=max(sz.x,max(sz.y,sz.z));least=s0;
      ${kit?'':`steel=sz.x+sz.y+sz.z-s0-s2<${n(EDGE.thin)};`}
    }else{
      e=max((.5-length(p.xz))*min(sz.x,sz.z),(.5-abs(p.y))*sz.y);least=min(min(sz.x,sz.z),sz.y);steel=true;
    }
    float w=clamp(${n(EDGE.share)}*least,${n(EDGE.least)},${n(EDGE.most)});
    float chips=smoothstep(.28,.68,varNoise(vVarAt.xz*7.3+vVarAt.y*vec2(5.1,-6.7)+vVarSeed*29.));
    float a=(1.-smoothstep(.35*w,w,e))*(.35+.65*chips)*(1.-smoothstep(.45*w,1.3*w,fwidth(e)))*(.6+.4*fract(vVarSeed*421.3+.61));
    if(steel){diffuseColor.rgb=mix(diffuseColor.rgb,${v3(EDGE.steel)},${n(EDGE.metal)}*a);roughnessFactor=mix(roughnessFactor,${n(EDGE.gloss)},a);}
    else diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*1.2+.06,vec3(1.)),${n(EDGE.light/.24)}*a);
  }
}`
}
function roadFragment(){
  const [f0,f1]=KERB.from,[t0,t1]=KERB.to
  return `{
  float wA=abs(vSlush);
  if(vPaving<.5&&wA<1.5){
    // The wheel tracks of winter.js's slush (B891), all year: rubber and polish, a little darker and smoother.
    float wJ=max(inPatch(vMeet.xy,vReach.x,1.3),inPatch(vMeet.zw,vReach.y,1.3));
    float wT=(1.-smoothstep(${n(TRACK.inner)},${n(TRACK.outer)},min(abs(wA-${n(TRACK.at[0])}),abs(wA-${n(TRACK.at[1])}))))*(1.-wJ)*(1.-uSnow);
    wT*=.7+.6*varNoise(vVarAt.xz*.21+vec2(3.7,1.9));
    diffuseColor.rgb*=1.-${n(TRACK.dark)}*wT;
    roughnessFactor=max(.05,roughnessFactor-${n(TRACK.rough)}*wT);
  }else if(vSlush>4.&&vSlush<4.2){
    // The kerb's arris, where wheels and feet chip it: lighter granite in patches, faded out far off.
    float from=vSlush-4.05,pix=fwidth(vSlush);
    float k=smoothstep(${n(f0)},${n(f1)},from)*(1.-smoothstep(${n(t0)},${n(t1)},from))*smoothstep(.3,.65,varNoise(vVarAt.xz*4.3))*(1.-smoothstep(.008,.025,pix));
    diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*1.2+.04,vec3(1.)),${n(KERB.light/.16)}*k*(1.-uSnow));
  }
}`
}
