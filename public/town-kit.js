// B2378: the parts of a small Estonian wooden town for old-farm-kit.js's Sheet: boarded walls flat and upright, framed windows, doors, awnings,
// roofs of tiles, tin, shingles or sheet that end in a gable, a hip or half of each, dormers, chimneys, picket fences, lamps and benches. A house
// is a short description (house() below); what is particular of one is drawn beside it. Pure geometry: no three.js; tests/kardla.test.mjs.
// Metres in a house's own frame: u along its front (to the right of who stands before it), v out of the front, y up.
import {colours} from './old-farm-kit.js'

export const SNOW=colours.snow,GLASS=0x2c3a42,white=0xeae7dc,stack=0xcfc9bb,dark=0x2a2521
// A stretch of wall from a to b, its outside to the right of the way: P(d along, y, out).
export const face=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;return {l,x,z,a:Math.atan2(-z,x),P:(d,y,o=0)=>[a[0]+x*d-z*o,y,a[1]+z*d+x*o]}}
// The four walls of a box by the sides they look to: s the front (+v), e +u, n the back, w -u; at(q): metres along the wall of the place q on the axis it follows.
export const ring=(u0,u1,v0,v1)=>({s:{...face([u0,v1],[u1,v1]),at:u=>u-u0},e:{...face([u1,v1],[u1,v0]),at:v=>v1-v},n:{...face([u1,v0],[u0,v0]),at:u=>u1-u},w:{...face([u0,v0],[u0,v1]),at:v=>v-v0}})
export const flat=(s,f,d0,d1,y0,y1,c,k=1,o=0)=>s.quad(f.P(d0,y0,o),f.P(d1,y0,o),f.P(d1,y1,o),f.P(d0,y1,o),c,k)
// A plate o1 before the wall with its four edges.
export function plate(s,f,d0,d1,y0,y1,c,o1=.1,k=1,o0=0){
  const P=f.P;flat(s,f,d0,d1,y0,y1,c,k,o1)
  s.quad(P(d0,y1,o1),P(d1,y1,o1),P(d1,y1,o0),P(d0,y1,o0),c,k*1.08);s.quad(P(d0,y0,o0),P(d1,y0,o0),P(d1,y0,o1),P(d0,y0,o1),c,k*.7)
  s.quad(P(d0,y0,o0),P(d0,y0,o1),P(d0,y1,o1),P(d0,y1,o0),c,k*.86);s.quad(P(d1,y0,o1),P(d1,y0,o0),P(d1,y1,o0),P(d1,y1,o1),c,k*.9)
}
// Boards: 'flat' lap over each other, 'up' stand side by side, 'smooth' is plaster.
export function boarded(s,f,d0,d1,y0,y1,c,lay='flat'){
  if(lay==='smooth')return flat(s,f,d0,d1,y0,y1,c)
  if(lay==='flat'){const n=Math.max(1,Math.round((y1-y0)/.21)),h=(y1-y0)/n;for(let i=0;i<n;i++){const y=y0+i*h,k=.94+.1*s.r();s.quad(f.P(d0,y,.045),f.P(d1,y,.045),f.P(d1,y+h,.012),f.P(d0,y+h,.012),c,k);s.quad(f.P(d0,y,.005),f.P(d1,y,.005),f.P(d1,y,.045),f.P(d0,y,.045),c,.6)}return}
  const n=Math.max(1,Math.round((d1-d0)/.28)),w=(d1-d0)/n;for(let i=0;i<n;i++)flat(s,f,d0+i*w,d0+(i+1)*w,y0,y1,c,i%2?.91+.05*s.r():1+.05*s.r(),.02)
}
// A window at d, its glass from y, w wide and h high: frame, glass, bars in cols × rows.
export function pane(s,f,d,y,w,h,{trim=white,cols=2,rows=3,glass=GLASS,sill=true,rim=.11}={}){
  plate(s,f,d-w/2-rim,d+w/2+rim,y-rim,y+h+rim,trim,.08);flat(s,f,d-w/2,d+w/2,y,y+h,glass,.85+.35*s.r(),.095)
  for(let i=1;i<cols;i++){const q=d-w/2+w*i/cols;flat(s,f,q-.025,q+.025,y,y+h,trim,.96,.14)}
  for(let i=1;i<rows;i++){const q=y+h*i/rows;flat(s,f,d-w/2,d+w/2,q-.02,q+.02,trim,.96,.132)}
  s.panes?.push([f.P(d,y+h/2,.105),w,h,f.a])
  if(sill)plate(s,f,d-w/2-rim-.05,d+w/2+rim+.05,y-rim-.06,y-rim,trim,.15,1.02)
}
// A square window on its tip.
export function diamond(s,f,d,y,r,trim=white){const q=(e,o,c,k)=>s.quad(f.P(d,y-e,o),f.P(d+e,y,o),f.P(d,y+e,o),f.P(d-e,y,o),c,k);q(r+.13,.07,trim,1);q(r,.09,GLASS,1);for(const e of [-1,1])s.quad(f.P(d-.02-r*.5,y-e*r*.5-.02,.105),f.P(d-.02-r*.5+.04,y-e*r*.5-.02,.105),f.P(d+r*.5+.02,y+e*r*.5+.02,.105),f.P(d+r*.5-.02,y+e*r*.5+.02,.105),trim,.95)}
// Under a round head: w wide, h to its top. fill(half width, spring, top): what is in it.
export function arched(s,f,d,y,w,h,{trim=white,glass=GLASS,rim=.14,bars=true,o=.05}={}){
  const r=w/2,sp=y+h-r,half=(R,oo,c,k,y0)=>{flat(s,f,d-R,d+R,y0,sp,c,k,oo);const n=8;for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n;s.tri(f.P(d,sp,oo),f.P(d+Math.cos(a)*R,sp+Math.sin(a)*R,oo),f.P(d+Math.cos(b)*R,sp+Math.sin(b)*R,oo),c,k)}}
  half(r+rim,o,trim,1,y-rim);half(r,o+.03,glass,1,y)
  if(!bars)return
  // Two lights under round heads and a wheel over them, as in the church's windows.
  const O=o+.06;flat(s,f,d-.04,d+.04,y,sp,trim,1,O);for(let i=1;i<4;i++)flat(s,f,d-r,d+r,y+(sp-y)*i/4-.022,y+(sp-y)*i/4+.022,trim,.96,O-.008);for(const e of [-.5,.5])flat(s,f,d+e*r-.018,d+e*r+.018,y,sp,trim,.96,O-.004)
  const loop=(cx,cy,R,a0,a1,n)=>{for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,q=(t,z)=>f.P(d+cx+Math.cos(t)*z,cy+Math.sin(t)*z,O);s.quad(q(a,R-.03),q(a,R+.03),q(b,R+.03),q(b,R-.03),trim,1)}}
  for(const e of [-1,1])loop(e*r/2,sp,r/2-.03,0,Math.PI,6);loop(0,sp+r*.6,r*.3,0,2*Math.PI,8)
}
// A door of w × h: 'panel', 'glass' (bars and glass over a low panel), 'slant' (a shed's big door, its boards in herringbone).
export function door(s,f,d,y,w,h,{trim=white,tone=0x7a6a52,kind='panel',leaves=w>1.3?2:1}={}){
  plate(s,f,d-w/2-.12,d+w/2+.12,y,y+h+.12,trim,.07)
  if(kind==='slant'){
    flat(s,f,d-w/2,d+w/2,y+.04,y+h,tone,.8,.085);const n=Math.round(h/.24)
    for(const e of [-1,1])for(let i=-3;i<n;i++){const a=y+.04+i*h/n,b=a+w/2*.75,t=h/n*.86,c=v=>Math.max(y+.04,Math.min(y+h,v)),[p,q]=e<0?[d-w/2+.02,d-.02]:[d+.02,d+w/2-.02];const [l0,r0]=e<0?[a,b]:[b,a];if(Math.min(l0,r0)>y+h)continue;s.quad(f.P(p,c(l0),.1),f.P(q,c(r0),.1),f.P(q,c(r0+t),.1),f.P(p,c(l0+t),.1),tone,.94+.12*s.r())}
    for(const e of [-1,1])for(const yy of [.35,h*.52,h-.3])flat(s,f,Math.min(d+e*(w/2-.03),d+e*w*.2),Math.max(d+e*(w/2-.03),d+e*w*.2),y+yy-.035,y+yy+.035,0x2b2927,1,.115);return
  }
  const W=w/leaves;for(let i=0;i<leaves;i++){
    const a=d-w/2+i*W+.03,b=a+W-.06;flat(s,f,a,b,y+.04,y+h-.02,tone,1,.085)
    if(kind==='glass'){flat(s,f,a+.1,b-.1,y+.75,y+h-.14,GLASS,1.1,.1);for(let j=1;j<4;j++)flat(s,f,a+.1,b-.1,y+.75+(h-.89)*j/4-.02,y+.75+(h-.89)*j/4+.02,tone,1,.112)}
    else for(const [p,q] of [[.18,.78],[.95,h-.2]]){flat(s,f,a+.1,b-.1,y+p,y+q,tone,.8,.098);flat(s,f,a+.15,b-.15,y+p+.05,y+q-.05,tone,1.08,.108)}
    flat(s,f,i?a+.03:b-.08,i?a+.08:b-.03,y+1,y+1.14,0x3a3936,1,.13)
  }
}
export function steps(s,f,d,y,w,n,{tone=0x9a958a,deep=.32,rise=.16}={}){for(let i=0;i<n;i++){const q=f.P(d,0,deep*(n-i)/2);stop(s,q[0],q[2],w,deep*(n-i),y-rise*i,f.a);s.box(tone,q[0],y-rise*(i+.5)-.5,q[2],w,rise+1,deep*(n-i),f.a,0,.94+.05*(i%2))}}
// A striped or plain awning over a shop's door: a quarter of a barrel.
export function awning(s,f,d,y,w,{tone=0xe7b62c,r=.75}={}){
  const n=4,q=i=>{const a=Math.PI/2*i/n;return [y+Math.sin(a)*r,Math.cos(a)*r]}
  for(let i=0;i<n;i++){const [a,o]=q(i),[b,p]=q(i+1);s.quad(f.P(d-w/2,a,o),f.P(d+w/2,a,o),f.P(d+w/2,b,p),f.P(d-w/2,b,p),tone,.86+.06*i);s.quad(f.P(d+w/2,a,o),f.P(d-w/2,a,o),f.P(d-w/2,b,p),f.P(d+w/2,b,p),tone,.55);for(const e of [-1,1]){const t=[f.P(d+e*w/2,y,0),f.P(d+e*w/2,a,o),f.P(d+e*w/2,b,p)];s.tri(...e<0?t.reverse():t,tone,.78)}}
  plate(s,f,d-w/2,d+w/2,y-.16,y,tone,r,1.05,r-.02)
}
// ---- A roof over L × D round (cu,cv) whose ridge runs along u (turn 0) or v (turn 1), the walls' top at y. ends: for the -u and the +u end (the +v and the
// -v one when turned) [in, up]: how far the ridge ends before the wall's, and from what part of the height the end slopes; [0,0] is a gable.
// kind: 'tile' rows that lap, 'shingle' finer and uneven ones, 'tin' wide sheets with seams, 'sheet' corrugated.
const style={tile:{col:.95,row:.62,lap:.05,rough:.12},shingle:{col:1.3,row:.42,lap:.04,rough:.26},tin:{col:1.25,row:99,lap:0,rough:.07},sheet:{col:.62,row:99,lap:0,rough:.1}}
export function roof(s,{cu=0,cv=0,turn=0,l:L,d:D,y,rise,ends=[[0,0],[0,0]],over=.5,out=.45,kind='tile',tone=0x9c452f,edge=white,snow=false,under=0x8d8574}){
  const q=turn?(u,yy,v)=>[cu+v,yy,cv-u]:(u,yy,v)=>[cu+u,yy,cv+v],w=D/2+over,foot=y-over*rise/(D/2),H=y+rise-foot,X=L/2+out,st=style[kind],c=snow?SNOW:tone,lift=snow?.12:0
  const slab=(P,lo,hi,t0,top,mirror,breaks)=>{ // columns from lo to hi, each up to top(x)
    const n=Math.max(1,Math.round((hi-lo)/st.col)),xs=[...new Set([...Array.from({length:n+1},(_,i)=>+(lo+(hi-lo)*i/n).toFixed(4)),...breaks.map(b=>+b.toFixed(4))])].filter(x=>x>=lo-1e-6&&x<=hi+1e-6).sort((a,b)=>a-b)
    const long=Math.hypot(D/2+over,H)*(1-t0),rows=snow?1:Math.max(1,Math.round(long/st.row))
    for(let i=0;i+1<xs.length;i++){
      const a=xs[i],b=xs[i+1];if(b-a<.02)continue
      for(let r=0;r<rows;r++){
        const p=t0+(1-t0)*r/rows,z=t0+(1-t0)*(r+1)/rows,ta=top(a),tb=top(b);if(Math.max(ta,tb)<=p+1e-6)break
        const h=(t,x)=>P(x,Math.min(t,top(x)),lift+(rows>1&&t<=p+1e-9?st.lap:0)),k=snow?.97+.04*s.r():1-st.rough/2+st.rough*s.r()-(st.row>9&&i%2?.05:0),u=[h(p,a),h(p,b),h(z,b),h(z,a)];if(mirror)u.reverse();s.quad(...u,c,k)
        if(rows>1&&r){const v=[P(a,Math.min(p,ta),0),P(b,Math.min(p,tb),0),h(p,b),h(p,a)];if(mirror)v.reverse();s.quad(...v,c,.62)}
      }
    }
  }
  const E=ends.map(([a,up])=>({a,up,cap:a?up+(1-up)*out/Math.max(a,out+.01):1}))
  const along=u=>{const e=u<0?E[0]:E[1];if(!e.a)return 1;const from=X-e.a,m=Math.abs(u);return m<=from?1:e.up+(1-e.up)*(X-m)/e.a}
  for(const e of [1,-1]){
    const P=(u,t,up=0)=>q(u,foot+H*t+up,e*w*(1-t)),no=e<0
    slab(P,-X,X,0,along,no,[-X+E[0].a,X-E[1].a].filter((_,i)=>E[i].a))
    const f=(a,b,cc,k)=>{const v=[...a,...b];if(no)v.reverse();s.quad(...v,cc,k)}
    f([P(-X,0,-.16),P(X,0,-.16)],[P(X,0,lift+st.lap),P(-X,0,lift+st.lap)],snow?SNOW:edge,snow?.86:.95)
    const d2=D/2-.02,S=(u,v,yy)=>q(u,yy,e*v);f([S(-X,d2,foot-.16),S(X,d2,foot-.16)],[S(X,w,foot-.16),S(-X,w,foot-.16)],under,.72) // the eaves from below
  }
  for(const [i,g] of [[0,-1],[1,1]]){
    const e=E[i],W=w*(1-e.up),apex=X-e.a
    if(e.a){
      const P=(v,t,up=0)=>q(g*(e.up<1?X-e.a*(t-e.up)/(1-e.up):X),foot+H*t+up,v);slab(P,-W,W,e.up,v=>1-Math.abs(v)/w,g>0,[0])
      const b=[P(-W,e.up,-.14),P(W,e.up,-.14),P(W,e.up,lift+st.lap),P(-W,e.up,lift+st.lap)];if(g>0)b.reverse();s.quad(...b,snow?SNOW:edge,snow?.86:.92)
      const yy=foot+H*e.up-.14,z=[q(g*(L/2-.02),yy,-W),q(g*(L/2-.02),yy,W),q(g*X,yy,W),q(g*X,yy,-W)];if(g>0)z.reverse();s.quad(...z,under,.72)
    }
    // Barge boards up the gable, as far as it goes, and the underside of what stands out there.
    const t1=e.a?e.up:1;if(t1>.02)for(const m of [-1,1]){
      const B=(t,up,o)=>q(g*(X+o),foot+H*t+up,m*w*(1-t)),a=[B(0,-.2,.02),B(0,lift+.07,.02),B(t1,lift+.07,.02),B(t1,-.2,.02)];if(g*m>0)a.reverse();s.quad(...a,edge,.97)
      const u=[q(g*X,foot-.02,m*w),q(g*X,foot+H*t1-.02,m*w*(1-t1)),q(g*L/2,foot+H*t1-.02,m*w*(1-t1)),q(g*L/2,foot-.02,m*w)];if(g*m<0)u.reverse();s.quad(...u,under,.72)
    }
  }
  // The ridge.
  const r0=-X+E[0].a,r1=X-E[1].a;if(r1-r0>.1){const A=q(r0,y+rise,0),B=q(r1,y+rise,0),m=q((r0+r1)/2,y+rise+.03+lift,0);s.box(c,...m,turn?.3:Math.abs(B[0]-A[0]),.1,turn?Math.abs(B[2]-A[2]):.3,0,0,.9)}
  return {cap:i=>y+(E[i].cap*H+foot-y)}
}
// The wall under a roof's end: boards up to the slope, flat-topped where the end slopes too. f: the face of the wall under it.
export function gable(s,f,y,rise,{top=Infinity,c,lay='up',from=0}){
  const D=f.l,hi=d=>Math.min(top,y+rise*(1-Math.abs(d/D*2-1)))
  if(lay==='flat'){const n=Math.max(2,Math.round((Math.min(top,y+rise)-y-from)/.21)),T=Math.min(top,y+rise)
    for(let i=0;i<n;i++){const a=y+from+(T-y-from)*i/n,b=y+from+(T-y-from)*(i+1)/n,e=h=>D/2*(h-y)/rise;s.quad(f.P(e(a),a,.045),f.P(D-e(a),a,.045),f.P(D-e(b),b,.012),f.P(e(b),b,.012),c,.94+.1*s.r());s.quad(f.P(e(a),a,0),f.P(D-e(a),a,0),f.P(D-e(a),a,.045),f.P(e(a),a,.045),c,.6)}return}
  const n=Math.max(4,Math.round(D/.28)),cut=Math.min(top,y+rise),q=D/2*(1-(rise-(cut-y))/rise),xs=[...new Set([...Array.from({length:n+1},(_,i)=>D*i/n),q,D-q,D/2])].sort((a,b)=>a-b)
  for(let i=0;i+1<xs.length;i++){const a=xs[i],b=xs[i+1];if(b-a<.01)continue;s.quad(f.P(a,y+from,.02),f.P(b,y+from,.02),f.P(b,Math.max(y+from,hi(b)),.02),f.P(a,Math.max(y+from,hi(a)),.02),c,lay==='smooth'?1:i%2?.91+.05*s.r():1+.05*s.r())}
}
export function chimney(s,u,v,y0,y1,{w=.75,d=.75,tone=stack}={}){s.box(tone,u,(y0+y1)/2,v,w,y1-y0,d,0,0,.97);s.box(tone,u,y1+.05,v,w+.16,.14,d+.16,0,0,1.05);s.box(dark,u,y1+.13,v,w*.6,.03,d*.6);s.box(tone,u,y1-.28,v,w+.08,.07,d+.08,0,0,.9)}
// A dormer on the +v slope (side 1) or the -v one (-1) of a roof along u: w wide at u, its front at v, from y0 up to its own eaves y1, a small roof of its own that
// runs back into the big one: deep is how far. ends as in roof().
export function dormer(s,{u,v,side=1,w,y0,y1,rise,deep,c,lay='flat',trim=white,tone,kind='tile',windows=[],snow,hip=.6,edge=trim}){
  const a=side>0?[[u-w/2,v],[u+w/2,v]]:[[u+w/2,v],[u-w/2,v]],f=face(...a),L=face(side>0?[u-w/2,v-deep]:[u+w/2,v+deep],a[0]),R=face(a[1],side>0?[u+w/2,v-deep]:[u-w/2,v+deep])
  boarded(s,f,0,w,y0,y1,c,lay);for(const q of [L,R])boarded(s,q,0,q.l,y0,y1,c,lay)
  for(const d of [.05,w-.05])flat(s,f,d-.07,d+.07,y0,y1,trim,1,.055)
  for(const [d,y,W,H,o] of windows)pane(s,f,d,y,W,H,{trim,...o})
  const r={cu:u,cv:v-side*deep/2,turn:1,l:deep,d:w,y:y1,rise,over:.3,out:.3,kind,tone,snow,edge,ends:side>0?[[hip,hip?.35:0],[0,0]]:[[0,0],[hip,hip?.35:0]]}
  const cap=roof(s,r).cap(side>0?0:1);gable(s,f,y1,rise,{top:hip?cap:Infinity,c,lay:'up'})
}
// ---- A house from a description: {l, d, h, foot, rise, turn, paint, lay, upper:{from, paint, lay}, trim, corners, stone, ends, kind, tone, edge, out, over, gables:{paint,lay},
// open:[[side, place, y, w, h, 'pane'|'door'|'diamond'|'arched', options]…], stacks:[[u, v, over the eaves]…]}; base: how deep its foot goes. Everything over its floor line y 0.
export const spread=(n,from,to)=>Array.from({length:n},(_,i)=>n<2?(from+to)/2:from+(to-from)*i/(n-1))
export function house(s,h,base=.6,snow=false){
  const {cu=0,cv=0,l,d,foot=.35,paint,lay='flat',trim=white,stone=0xa59e8f,rise=0,turn=0,upper}=h,W=ring(cu-l/2,cu+l/2,cv-d/2,cv+d/2),top=foot+h.h,mid=upper?foot+upper.from:top
  for(const k of 'senw'){
    const f=W[k];flat(s,f,-.06,f.l+.06,-base,foot,stone,.92+.08*s.r(),.06);s.quad(f.P(-.06,foot,.06),f.P(f.l+.06,foot,.06),f.P(f.l,foot,0),f.P(0,foot,0),stone,1)
    boarded(s,f,0,f.l,foot,mid,paint,lay);if(upper){boarded(s,f,0,f.l,mid,top,upper.paint||paint,upper.lay||lay);plate(s,f,-.05,f.l+.05,mid-.1,mid+.08,h.band||trim,.1)}
    if(h.corners!==0)for(const q of [0,f.l])plate(s,f,q?f.l-.16:-.06,q?f.l+.06:.16,foot,top,h.corners||trim,.07)
  }
  if(rise){
    const r=roof(s,{cu,cv,turn,l:turn?d:l,d:turn?l:d,y:top,rise,ends:h.ends,over:h.over??.5,out:h.out??.45,kind:h.kind,tone:h.tone,edge:h.edge||trim,snow})
    for(const [i,k] of (turn?['s','n']:['w','e']).entries()){const e=h.ends?.[i]||[0,0];if(e[0]&&!e[1])continue;gable(s,W[k],top,rise,{top:e[0]?r.cap(i):Infinity,c:h.gables?.paint||upper?.paint||paint,lay:h.gables?.lay||'up'})}
  }
  for(const [k,q,y,w,t,kind='pane',o={}] of h.open||[]){const f=W[k],at=f.at(q);if(kind==='door')door(s,f,at,y,w,t,{trim,...o});else if(kind==='diamond')diamond(s,f,at,y,w,trim);else if(kind==='arched')arched(s,f,at,y,w,t,{trim,...o});else pane(s,f,at,y,w,t,{trim,...o})}
  for(const [u,v,up,o] of h.stacks||[])chimney(s,u,v,top+.2,top+rise+up,o)
  return W
}
// ---- What stands between houses. What stops one is told to s.stops, when there is one: [u, v, wide, deep, top, turn].
export const stop=(s,...a)=>s.stops?.push(a)
// Pickets along a line of [u,v] on the ground g(u,v); gaps are the line's own ends.
export function pickets(s,line,g,{tone=0xe3dfd2,h=1,step=.17,snow=false}={}){
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/step)),at=Math.atan2(-(d-b),c-a),m=Math.max(1,Math.round(l/2.4))
    for(let j=0;j<n;j++){const t=(j+.5)/n,u=a+(c-a)*t,v=b+(d-b)*t,y=g(u,v);const f=face([u-(c-a)/l*.05,v-(d-b)/l*.05],[u+(c-a)/l*.05,v+(d-b)/l*.05]),r=face([u+(c-a)/l*.05,v+(d-b)/l*.05],[u-(c-a)/l*.05,v-(d-b)/l*.05]),H=h*(.97+.06*s.r());for(const q of [f,r]){flat(s,q,0,.1,y+.06,y+H-.07,tone,.9+.15*s.r(),.02);s.tri(q.P(0,y+H-.07,.02),q.P(.1,y+H-.07,.02),q.P(.05,y+H,.02),tone,1)}}
    for(let j=0;j<m;j++){const t=(j+.5)/m,u=a+(c-a)*t,v=b+(d-b)*t;stop(s,u,v,l/m,.14,g(u,v)+h,at)}
    for(let j=0;j<m;j++){const p=j/m,q=(j+1)/m,A=[a+(c-a)*p,b+(d-b)*p],B=[a+(c-a)*q,b+(d-b)*q];for(const y of [.3,.75])s.pole(tone,[A[0],g(...A)+y*h,A[1]],[B[0],g(...B)+y*h,B[1]],.035,4,.85)}
    for(let j=0;j<=m;j++){const t=j/m,u=a+(c-a)*t,v=b+(d-b)*t;s.box(tone,u,g(u,v)+h*.5,v,.1,h*1.06,.1,at,0,.8);if(snow)s.box(SNOW,u,g(u,v)+h*1.05,v,.13,.06,.13,at)}
  }
}
export function bench(s,u,y,v,a=0,{tone=0x8a5f3b,iron=0x3b3e42,l=1.8}={}){stop(s,u,v,l,.5,y+.5,a);const c=Math.cos(a),n=Math.sin(a),B=(t,x,h,z,W,T,Q)=>s.box(t,u+x*c+z*n,y+h,v-x*n+z*c,W,T,Q,a);for(const z of [-.16,0,.16])B(tone,0,.45,z,l,.05,.13);for(const h of [.63,.8])B(tone,0,h,-.24,l,.1,.05);for(const e of [-1,1]){B(iron,e*l*.38,.22,0,.07,.44,.42);B(iron,e*l*.38,.62,-.22,.07,.5,.05)}}
// A white post with a lantern of four panes, as they stand before Pikk maja. The light itself is the tile's (kardla-art.js).
export function lantern(s,u,y,v,{h=3,tone=0xe9e7e0}={}){stop(s,u,v,.26,.26,y+h,0);s.pole(tone,[u,y-.3,v],[u,y+h-.55,v],.055,6);s.lathe(tone,u,v,[[y-.2,.13],[y+.5,.11],[y+.56,.07]],8);s.box(tone,u,y+h-.53,v,.26,.05,.26);for(const e of [-1,1])for(const q of [-1,1])s.pole(tone,[u+e*.1,y+h-.52,v+q*.1],[u+e*.16,y+h-.12,v+q*.16],.014,3);s.lathe(0x54585c,u,v,[[y+h-.13,.25],[y+h+.06,.06],[y+h+.14,.02]],4)}
// A tub of flowers.
export function tub(s,u,y,v,{r=.42,tone=0xa9a59a,bloom=[0xffffff,0xd9486a,0x7e56b8],snow=false}={}){stop(s,u,v,r*1.7,r*1.7,y+.5,0);s.lathe(tone,u,v,[[y-.1,r*.82],[y+.42,r],[y+.43,r*.86]],6);s.lathe(snow?SNOW:0x4e7a36,u,v,[[y+.4,r*.9],[y+.58,r*.75],[y+.66,r*.2]],7,.3);if(!snow)for(let i=0;i<9;i++){const a=i*2.4,q=r*(.25+.07*i);s.box(bloom[i%bloom.length],u+Math.cos(a)*q,y+.63-.02*i*.6,v+Math.sin(a)*q,.1,.08,.1,a)}}
