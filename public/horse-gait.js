// B1800: how a horse moves its legs, as pure numbers (tests/horse-gait.test.mjs). A hoof on the ground goes back exactly as fast as
// the horse goes forward, so it never slides: the leg is worked out from where the hoof is. horse-model.js puts it on the figure.
// Metres, the ground at y 0, forward positive here (the model looks along -z); an angle swings a leg forward when positive.
const fore={y:1.10,f:.47,upper:[-.0,-.63],lower:[.022,-.47],shift:.26,knee:1}
const hind={y:1.04,f:-.53,upper:[-.205,-.465],lower:[.087,-.575],shift:.18,knee:-1}
const angle=(f,y)=>Math.atan2(f,-y)
for(const l of [fore,hind]){
  l.a=Math.hypot(...l.upper);l.b=Math.hypot(...l.lower);l.a0=angle(...l.upper);l.b0=angle(...l.lower)
  l.rest=l.f+l.upper[0]+l.lower[0]
}
// The legs in the order of the figure: left fore, right fore, left hind, right hind.
export const legs=[fore,fore,hind,hind],bones={fore,hind}
// Each gait: the way of one stride (metres at speed v), the share of it a hoof stands, when each hoof comes down, how high it swings.
export const gaits={
  walk:{stride:v=>.9+.4*v,duty:.62,down:[.25,.75,0,.5],lift:.10},
  trot:{stride:v=>1.9+.22*v,duty:.40,down:[.5,1,0,.5],lift:.19},
  gallop:{stride:v=>2.6+.31*v,duty:.23,down:[.36,.5,0,.12],lift:.30}
}
export const speeds={walk:1.7,trot:4.2,gallop:11.5}
const smooth=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)}
// How much of the trot and of the gallop is in the gait at a speed.
export const trotting=v=>smooth(2.2,3.1,v),galloping=v=>smooth(6.2,7.6,v)
export const gaitName=v=>v<.15?'stand':v<2.65?'walk':v<6.9?'trot':'gallop'
const between=(a,b,c,t,g)=>{const u=a+(b-a)*t;return u+(c-u)*g}
const {walk,trot,gallop}=gaits
export function stride(v){v=Math.abs(v);return between(walk.stride(v),trot.stride(v),gallop.stride(v),trotting(v),galloping(v))}
// The part of a stride (0..1) after another way metres at speed v.
export const onward=(phase,v,way)=>{const p=phase+way/stride(v);return p-Math.floor(p)}
export const blank=()=>({y:0,pitch:0,neck:0,head:0,tail:0,legs:legs.map(()=>({shift:0,upper:0,lower:0,f:0,h:0,down:true}))})
const mod=x=>x-Math.floor(x)
// Fills out with the horse at speed v, phase of the stride; air: 0..1 through a jump (or -1), graze and lie 0..1, t: seconds for its breath.
export function pose(out,v,phase,{air=-1,graze=0,lie=0,t=0,turn=0}={}){
  const back=v<0?-1:1;v=Math.abs(v)
  const T=trotting(v),A=galloping(v),much=Math.min(1,v/.5),turnOf=2*Math.PI
  const duty=between(walk.duty,trot.duty,gallop.duty,T,A),long=stride(v),lift=between(walk.lift,trot.lift,gallop.lift,T,A)*much,reach=long*duty*Math.min(1,much*1.0)
  const jump=air>=0?Math.sin(Math.PI*Math.min(1,air))**.7:0
  out.y=much*(1-jump)*between(-.012-.010*Math.cos(2*turnOf*phase),-.050-.035*Math.cos(2*turnOf*(phase-trot.duty/2)),-.075+.070*Math.cos(turnOf*(phase-.86)),T,A)-.68*lie
  out.pitch=much*(1-jump)*A*.085*Math.cos(turnOf*(phase-.97))+(air>=0?.34*Math.cos(Math.PI*Math.min(1,air)):0)
  out.neck=(1-graze)*((1-lie)*between(-.08+.05*Math.cos(2*turnOf*phase),.05,-.26,T,A)*much-out.pitch*.8+.015*Math.sin(t*1.3))-1.9*graze-.35*lie*(1-graze)
  out.head=graze*(1.35+.05*Math.sin(t*2.3))+(1-graze)*(much*(.10*A-.05)+.12*lie)
  out.tail=-1.0*lie-much*between(.05,.18,.62,T,A)-jump*.3+.05*Math.sin(t*1.9)
  const sin=Math.sin(out.pitch),cos=Math.cos(out.pitch)
  for(let i=0;i<4;i++){
    const l=legs[i],o=out.legs[i],at=mod((back>0?phase:1-phase)-between(walk.down[i],trot.down[i],gallop.down[i],T,A))
    let f,h=0
    o.down=at<duty
    if(o.down)f=reach*(.5-at/duty)
    else{
      const u=(at-duty)/(1-duty),m=-reach*Math.min(1.2,(1-duty)/duty)
      f=reach*(-.5*(2*u*u*u-3*u*u+1)+.5*(3*u*u-2*u*u*u))+m*(2*u*u*u-3*u*u+u);h=lift*Math.sin(Math.PI*u)*(l===hind?.8:1)
    }
    f*=back
    if(graze&&i===0)f+=.16*graze*(1-much)
    // Over a fence: the forelegs folded under the chest, the hind ones trailing and then drawn up.
    if(jump){const tf=l===fore?.22:-.30+.35*air,th=l===fore?.62:.25+.35*air;f+=(tf-f)*jump;h+=(th-h)*jump;o.down=false}
    if(lie){f+=((l===fore?.08:.28)-f)*lie;h+=((l===fore?.05:.03)-h)*lie}
    o.f=f;o.h=h
    const s=l.shift*f*(1-lie),hy=out.y+l.y*cos+(l.f+s)*sin,hf=(l.f+s)*cos-l.y*sin
    let df=l.rest+f-hf,dy=h-hy
    const most=l.a+l.b-.0015,least=Math.abs(l.a-l.b)+.03
    // Too far to stay flat on the ground: the heel comes up, the hoof stays where it is.
    if(df*df+dy*dy>most*most){df=Math.max(-most*.9,Math.min(most*.9,df));dy=-Math.sqrt(most*most-df*df)}
    const d=Math.max(least,Math.hypot(df,dy)),way=angle(df,dy),bend=Math.acos(Math.max(-1,Math.min(1,(l.a*l.a+d*d-l.b*l.b)/(2*l.a*d))))
    const U=way+l.knee*bend,W=angle(df-l.a*Math.sin(U),dy+l.a*Math.cos(U))
    o.shift=s;o.upper=U-l.a0-out.pitch;o.lower=W-l.b0-(U-l.a0)
  }
  return out
}
// Where a hoof ends up from the joints of a pose, [forward, up]: what the figure shows (for the tests).
export function hoofOf(out,i){
  const l=legs[i],o=out.legs[i],p=out.pitch,turned=([f,y],a)=>[f*Math.cos(a)-y*Math.sin(a),y*Math.cos(a)+f*Math.sin(a)]
  const hip=turned([l.f+o.shift,l.y],p),u=turned(l.upper,p+o.upper),w=turned(l.lower,p+o.upper+o.lower)
  return [hip[0]+u[0]+w[0],out.y+hip[1]+u[1]+w[1]]
}
