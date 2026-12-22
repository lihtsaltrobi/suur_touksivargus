// B1783: how a crash bends a car's own body. Pure: a point of the whole body, the body's measures (measure) and the whole
// dents of its sides ([front, rear, left, right], each 0..3, crush-rules.js crushShown) give the point's new place. The
// same place always moves the same way, so corners that lie together stay together and every player sees the same car.
// A front hit pushes the nose in, more on the right than on the left, folds the bonnet up along a slanting line and lets
// the bumper hang on the right; a rear hit does the same to the boot, the other way round; a side hit caves the doors in
// between the wheels and lowers the sill. By level: 1 a clear dent, 2 folded, 3 crushed. dents.js makes the meshes.
import {GLASS} from './car-shine-rules.js'
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
export const PUSH=[0,.15,.32,.5]   // the nose goes in, metres in the middle
export const FOLD=[0,.085,.23,.33]   // the bonnet's ridge comes up
export const HANG=[0,.05,.13,.2]  // the bumper's low corner goes down
export const CAVE=[0,.11,.27,.39]   // the doors go in
export const ROUGH=[0,.01,.03,.045] // the small creases
// Nothing goes further out than OUT past where it was, nor lower than ROAD (what was lower stays there).
export const OUT=.07,ROAD=.1
// The body breaks along planes at fixed shares of its width, of its height to the glass and of the zone's depth, and is
// straight between them: the mesh gets corners there (folds), so a crease is one clean line, and what lies on the paint
// follows it. The unevenness is a fixed random height at each, the same for everybody.
const ACROSS=[-1.25,-.74,-.5,-.16,.22,.5,.74,1.25],UP=[-.5,.2,.45,.72,1,1.22,2.5],DEEP=[0,.25,.5,.75,.88,1]
const ALONG=[-1,-.62,-.3,.1,.42,.7,1],DOOR=[0,.72,.8,1,.84,.62,0] // a flank from its front to its back, how far it goes in
const rnd=n=>{let h=Math.imul(n+1,374761393);h=Math.imul(h^h>>>13,1103515245);return ((h^h>>>16)>>>0)/2147483647.5-1}
const heights=Float64Array.from({length:432},(_,i)=>rnd(i))
function rough(v,at,seed){
  let i=1;while(i<at.length-1&&v>at[i])i++
  const t=clamp((v-at[i-1])/(at[i]-at[i-1])),a=heights[seed*8+i-1];return a+(heights[seed*8+i]-a)*t
}
// The measures of a body from its baked numbers (prims-art.js bakedGeometry), its loose pieces (wheels, wipers) left out:
// half width, both ends, the foot of the glass and the roof, the first and last glass along it, and the wheels.
export function measure(coords,colors,pieces=[]){
  const loose=pieces.map(q=>[q.from,q.from+q.count]),s={x:.3,front:Infinity,rear:-Infinity,belt:Infinity,roof:0,cowl:Infinity,tail:-Infinity}
  const each=f=>{let n=0;for(let i=0;i<coords.length/3;i++){while(n<loose.length&&i>=loose[n][1])n++;if(n<loose.length&&i>=loose[n][0]){i=loose[n][1]-1;continue}f(coords[i*3],coords[i*3+1],coords[i*3+2],i)}}
  each((x,y,z,i)=>{
    s.front=Math.min(s.front,z);s.rear=Math.max(s.rear,z);s.roof=Math.max(s.roof,y)
    if(Math.floor(colors[i*3]/2)===GLASS){s.belt=Math.min(s.belt,y);s.cowl=Math.min(s.cowl,z);s.tail=Math.max(s.tail,z)}
  })
  const long=s.rear-s.front
  if(!(s.belt<s.roof)){s.belt=s.roof*.6;s.cowl=s.front+long*.25;s.tail=s.rear-long*.2}
  each((x,y)=>{if(y<s.belt*.9)s.x=Math.max(s.x,Math.abs(x))}) // below the mirrors
  const wheels=pieces.filter(q=>q.kind==='wheel').map(q=>({z:q.matrix.elements[14],r:q.radius})).sort((a,b)=>a.z-b.z)
  s.r=wheels[0]?.r||.33;s.axles=wheels.length?[wheels[0].z,wheels.at(-1).z]:[s.front+long*.2,s.rear-long*.2]
  s.k=Math.min(1,long/4) // what is smaller than a car gives way less
  s.edge=s.r>.4?.7:.36 // the longest edge in a bent place: a lorry, a bulldozer is plainer
  return s
}
// One end's zone: how deep it goes, how much of a bonnet (or boot) it has, and the way to the wheel arch.
function zone(s,back){
  const lid=back?s.rear-s.tail:s.cowl-s.front,over=back?s.rear-s.axles[1]-s.r:s.axles[0]-s.r-s.front
  // With a lid the zone ends at the foot of the glass (a van's windscreen stays put); a steep end leans in .6 m deep.
  return {deep:(lid<.3?.6:clamp(lid,.42,1.35))*s.k,fold:Math.max(.05,Math.min(lid,1.35)*s.k),lid:smooth((lid-.2)/.45),over:clamp(over,.2,.9)*s.k}
}
const zones=new WeakMap()
export const zoneOf=(s,back)=>{let q=zones.get(s);if(!q)zones.set(s,q=[zone(s,false),zone(s,true)]);return q[back?1:0]}
// Where the lid stands along its zone, 0 at the lip, .5 on the fold, 1 at the glass. The fold slants across the car (low:
// the way of the worse side), so a line of one place is straight, and the mesh is cut along those where the lid breaks.
const foldAt=(x,s,low)=>.5+.13*low*x/s.x
const place=(u,at)=>u<at?.5*u/at:.5+.5*(u-at)/(1-at)
// The lid's height along it by level, [place, share of FOLD]: a dip behind the lip, the fold, a hollow before the glass.
const lids=[[[0,0],[1,0]],[[0,0],[.22,-.35],[.5,1],[.8,0],[1,0]],[[0,-.12],[.2,-.4],[.5,1],[.74,.04],[1,0]],[[0,-.1],[.13,-.42],[.3,.42],[.39,.1],[.54,1],[.74,.02],[1,0]]]
const along=(list,t)=>{for(let i=1;i<list.length;i++)if(t<=list[i][0]){const [a,b]=list[i-1],[c,d]=list[i];return b+(d-b)*(t-a)/(c-a)}return list.at(-1)[1]}
const top=n=>lids[n].reduce((a,b)=>b[1]>a[1]?b:a)[0]
// Across the car the hit went deepest a little to the worse side: a kink there, straight to both flanks.
const KINK=.22
const across=a=>{const k=a-KINK;return 1-(k>0?k/(1-KINK)*.3:-k/(1+KINK)*.55)}
// The part of the flank that a side hit caves in: its middle and half its length, clear of the wheel arches.
export function flank(s){
  const [a,b]=s.axles
  return {mid:(a+b)/2-.06,half:Math.min(1.7,Math.max(.3*s.k,(b-a)/2-s.r*1.2-.08))}
}
const crease=(z,s,mid)=>.6*s.belt+.1*(z-mid)
export function bend(x,y,z,s,crush,out=[0,0,0]){
  let dx=0,dy=0,dz=0
  const belt=s.belt,h=y/belt,over=y>belt?1-clamp((y-belt)/(s.roof-belt)):1 // the roof stays, what is under it leans
  for(let e=0;e<2;e++){
    const n=crush[e]
    if(!n)continue
    const {deep,fold:long,lid,over:arch}=zoneOf(s,!!e),d=e?s.rear-z:z-s.front
    if(d>=deep)continue
    const u=clamp(d/deep),a=clamp((e?-x:x)/s.x,-1.15,1.15),side=clamp((Math.abs(a)-.5)/.24),wide=across(a),k=12*e
    // In: the middle by its depth, the corners less, short of the wheel behind them.
    const all=PUSH[n]*s.k*(wide+.16*rough(a,ACROSS,k))*(.8+.2*clamp(h))
    // A steep end with no lid to fold (a tailgate, a cab) caves in along the line at .72 instead,
    // up to the foot of the glass or, all steep, a little over it.
    const reach=1.35-.35*clamp(lid*3),cave=.85*PUSH[n]*s.k*(1-lid)*(h<.72?clamp((h-.2)/.52):clamp((reach-h)/(reach-.72)))
    const mid=Math.min(all+cave,[0,.4,.64,.86][n]*deep)*(1-u),corner=Math.min(all,arch*.55)*clamp(1-d/(arch+.16))
    dz+=(e?-1:1)*(mid+(corner-mid)*side)*over
    // Up: the lid folds; the top of the wings goes with it.
    const up=(h<.72?clamp((h-.45)/.54):Math.min(1,.5+(h-.72)/.56))*lid*over,fold=d<long?along(lids[n],place(clamp(d/long),foldAt(x,s,e?-1:1))):0
    dy+=FOLD[n]*s.k*up*fold*(wide+.22*rough(a,ACROSS,k+1))
    // Down: the bumper on its low corner.
    dy-=HANG[n]*s.k*clamp((.72-h)/.27)*clamp(1-d/(arch+.1))*clamp(.45+.65*a)
    // Out: the wings buckle beside the fold.
    dx+=Math.sign(x)*side*Math.max(0,fold)*up*[0,.02,.045,.06][n]
    const q=ROUGH[n]*s.k*(1.5-.5*lid)*(1-u)*over*(1-.5*side)
    dx+=q*(rough(h,UP,k+2)+rough(u,DEEP,k+3));dy+=q*up*(rough(a,ACROSS,k+4)+rough(u,DEEP,k+5));dz+=q*(rough(a,ACROSS,k+6)+rough(h,UP,k+7))
  }
  dx=clamp(dx,-OUT,OUT)
  for(let e=2;e<4;e++){
    const n=crush[e],way=e===2?-1:1
    if(!n)continue
    const {mid,half}=flank(s),f=(z-mid)/half,within=clamp(1-(s.x-way*x)/(s.x*.95))
    if(f<=-1||f>=1||within<=0)continue
    let i=1;while(f>ALONG[i])i++
    const by=DOOR[i-1]+(DOOR[i]-DOOR[i-1])*(f-ALONG[i-1])/(ALONG[i]-ALONG[i-1]),line=crease(z,s,mid)
    // Deepest along a line across the doors; the sill gives less, the side windows lean in with it.
    const deep=y>belt?.66*over:y>line?1-.34*(y-line)/(belt-line):.4+.6*clamp((y-.2*belt)/(line-.2*belt))
    dx-=way*CAVE[n]*s.k*by*deep*within
    dy-=[0,.012,.03,.05][n]*s.k*by*within*clamp((.45-h)/.25)
    const q=ROUGH[n]*s.k*by*within*over
    dx-=way*q*(rough(f,ALONG,20+e*4)+rough(h,UP,21+e*4));dy+=q*.7*rough(f,ALONG,22+e*4);dz+=q*rough(h,UP,23+e*4)
  }
  if(x>0)dx=Math.min(dx,OUT);else if(x<0)dx=Math.max(dx,-OUT)
  out[0]=x+dx;out[1]=dy<0?Math.max(y+dy,Math.min(y,ROAD)):y+dy;out[2]=z+dz
  return out
}
// What lies on the paint (glass, lamps, a plate, a grille, a wordmark) stands a little further off it where it is bent: its own
// triangles lie across the creases otherwise than those under it, which would come through.
export function proud(x,y,z,s,crush,out){
  for(let e=0;e<2;e++)if(crush[e]){const d=e?s.rear-z:z-s.front;out[2]+=(e?1:-1)*[0,.007,.016,.024][crush[e]]*clamp((zoneOf(s,!!e).deep-d)/.06)}
  for(let e=2;e<4;e++)if(crush[e]&&(e===2?-x:x)>.75*s.x){
    const {mid,half}=flank(s),t=1-Math.abs(z-mid)/half
    if(t>0)out[0]+=(e===2?-1:1)*[0,.006,.012,.016][crush[e]]*Math.min(1,t*4)
  }
}
// The planes the body breaks along, [a, b, c, d, side 0..3] with a·x + b·y + c·z = d.
const BARE=[0,0,.02,.03] // half the width of the metal along the fold, as a share of the lid
export function folds(s,crush){
  const out=[]
  for(let e=0;e<2;e++)if(crush[e]){
    const {deep,fold,lid}=zoneOf(s,!!e),n=crush[e],end=e?s.rear:s.front,way=e?-1:1
    for(const u of DEEP.slice(1))out.push([0,0,1,end+way*deep*u,e])
    for(const a of ACROSS.slice(1,-1))out.push([way,0,0,a*s.x,e])
    for(const h of UP.slice(1,-1))out.push([0,1,0,h*s.belt,e])
    if(lid<.05)continue
    const at=t=>{
      // place = t is the line u = 2t·fold, or 1 - u = 2(1 - t)·(1 - fold).
      const k=t<=.5?2*t:2*(1-t),slant=.13*way/s.x*k,u=t<=.5?k*.5:1-k*.5
      out.push([-fold*way*slant,0,1,end+way*fold*u,e])
    }
    for(const [t] of lids[n].slice(1,-1))at(t)
    if(BARE[n]){at(top(n)-BARE[n]);at(top(n)+BARE[n])}
  }
  for(let e=2;e<4;e++)if(crush[e]){
    const {mid,half}=flank(s)
    for(const f of ALONG)out.push([0,0,1,mid+f*half,e])
    for(const h of UP.slice(1,-1))out.push([0,1,0,h*s.belt,e])
    for(const d of crush[e]>1?[-.02,0,.02]:[0])out.push([0,1,-.1,.6*s.belt-.1*mid+d,e])
  }
  return out
}
// Whether the hit on side e reaches the box between two points: only what is there is cut into smaller pieces.
export function reached(ax,ay,az,bx,by,bz,s,e){
  if(Math.min(ay,by)>=s.roof)return false
  if(e===0)return Math.min(az,bz)<s.front+zoneOf(s,false).deep
  if(e===1)return Math.max(az,bz)>s.rear-zoneOf(s,true).deep
  const {mid,half}=flank(s)
  return Math.min(az,bz)<mid+half&&Math.max(az,bz)>mid-half&&(e===2?Math.min(ax,bx)<-.35*s.x:Math.max(ax,bx)>.35*s.x)
}
// Whether the paint is scraped to the metal in a face with its middle there: on the folds, in stretches.
export function scraped(x,y,z,s,crush){
  for(let e=0;e<2;e++)if(crush[e]>1&&y>.6*s.belt&&y<s.belt*1.05){
    const {fold,lid}=zoneOf(s,!!e),u=(e?s.rear-z:z-s.front)/fold
    if(lid>.5&&u<1&&Math.abs(place(u,foldAt(x,s,e?-1:1))-top(crush[e]))<BARE[crush[e]]&&Math.abs(x)<.85*s.x&&rough((e?-x:x)/s.x,ACROSS,50)>-.1)return true
  }
  for(let e=2;e<4;e++)if(crush[e]>1&&(e===2?-x:x)>.7*s.x){
    const {mid,half}=flank(s)
    if(Math.abs(z-mid)<.75*half&&Math.abs(y-crease(z,s,mid))<.02&&rough((z-mid)/half,ALONG,51-e)>-.2)return true
  }
  return false
}
// A crushed front leaves its worse wheel crooked: [x sign, turned about y, leaning about z] or null.
export const crooked=crush=>crush[0]>2?[1,.24,-.1]:null
