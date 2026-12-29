// B2201: draws Jaani kirik (jaani-kirik-rules.js has the shapes and what of them is measured). Two meshes, made once with the tile in steps:
// the walls with everything on them, and the roofs of painted metal. In the evening the walls are lit by floodlights from below and the lantern from
// inside: how much is painted into the corners' colours (their fourth number) and comes on with the city's lamps, as at the Viru
// Gate, so no light of the scene is needed for it; nothing here runs in a frame.
import {T} from './art.js'
import {terrain} from './streets.js'
import {grounds} from './clearings.js'
import {late} from './build-steps.js'
import {builder,painting,speckle,stoneOf} from './vabaduse-art.js'
import {snowy} from './winter.js'
import {wetted} from './wet.js'
import {uplit} from './viru-gate-art.js'
import * as R from './jaani-kirik-rules.js'

grounds.push(R.taken)
const M=4,rgb=(hex,glow=0)=>[...new T.Color(hex).toArray(),1-glow],noise=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const wall=rgb(0xf7dc93),white=rgb(0xf6f3ea),panel=rgb(0xf1dfb4),grey=rgb(0x9b9ca0),stone=rgb(0xc4bdae),glass=rgb(0x3b3a39),lead=rgb(0x7d5a44),oak=rgb(0x6b4127),oakDark=rgb(0x40251a),louvre=rgb(0xb0702f),slat=rgb(0x7d4c1e),black=rgb(0x191a1c),
  gilt=rgb(0xe2b23a,.35),hole=rgb(0x33302c),paper=rgb(0xdcdad0),leaf=rgb(0x4c7a35),leaf2=rgb(0x5f8c3c),pipe=rgb(0xe9d093)
const green=rgb(0x4f9068),greenEdge=rgb(0x3c7352),dark=rgb(0x4b403b),darkEdge=rgb(0x38302d),inner=rgb(0xc79a5c)

// How the floodlights light it: from the square's side, strongest a little over the ground, again on the belfry; the sides less and the chancel
// least. The foot stays dark (the pools of the street's lamps, night.js, brighten it).
const beam=[[17.2,.06],[20.5,.52],[28.5,.32],[33.5,.28],[38.2,.2],[45,.36],[51,.24],[70,.25]]
// The dark glass with the light of the church behind it: more than its own colour (the fourth number goes below nothing).
const within=6
export function lit([u,w,h],to){
  let i=1;while(i<beam.length-1&&h>beam[i][0])i++
  const [h0,g0]=beam[i-1],[h1,g1]=beam[i],up=g0+(g1-g0)*Math.min(1,Math.max(0,(h-h0)/(h1-h0))),l=Math.hypot(...to)||1
  return Math.min(.95,up*(.62-.38*to[0]/l)*(u<9?1:Math.max(.55,1-(u-9)/70)))
}
// A flat convex shape in the church's own frame, [u,w,height] corners, seen from the side `to`. k: brightness; glow: a number for all, or null: as the floodlights have it.
function put(B,q,to,tint,k=1,glow=null,uv){
  const [dx,dz]=R.turn(to[0],to[1]);B.face(q.map(([u,w,h])=>{const p=R.at(u,w);return [p[0],h,p[1]]}),[dx,to[2]||0,dz],tint,k,undefined,uv,glow===null?q.map(p=>lit(p,to)):glow===undefined?undefined:q.map(()=>glow))
}
// A wall as one works on it: s metres along it from a, h up, o out of it.
function plane(a,b,to){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l]
  return {l,to,P:(s,h,o=0)=>[a[0]+d[0]*s+to[0]*o,a[1]+d[1]*s+to[1]*o,h],d}
}
const box=(B,W,s0,s1,h0,h1,o,tint,k=1,back=0,glow=null)=>{
  const {P,to,d}=W
  put(B,[P(s0,h0,o),P(s1,h0,o),P(s1,h1,o),P(s0,h1,o)],to,tint,k,glow)
  put(B,[P(s0,h1,o),P(s1,h1,o),P(s1,h1,back),P(s0,h1,back)],[0,0,1],tint,k,glow);put(B,[P(s0,h0,o),P(s1,h0,o),P(s1,h0,back),P(s0,h0,back)],[0,0,-1],tint,k*.6,glow)
  for(const [s,e] of [[s0,-1],[s1,1]])put(B,[P(s,h0,o),P(s,h1,o),P(s,h1,back),P(s,h0,back)],[d[0]*e,d[1]*e,0],tint,k*.86,glow)
}
// ---- Openings ----
// The rim of a pointed window, from its left foot over the point to the right foot: [s,h].
const rim=(p,n=5)=>{const list=[[-p.half,p.sill]];for(let i=-n;i<=n;i++){const s=p.half*Math.sin(i/n*Math.PI/2);list.push([s,R.arch(p,s)])}list.push([p.half,p.sill]);return list}
const circle=(r,h,n=20)=>Array.from({length:n},(_,k)=>{const a=(k+.5)/n*Math.PI*2-Math.PI/2;return [Math.cos(a)*r,h+Math.sin(a)*r]})
// A hole in a wall: where it begins and ends above `s`.
const pointed=(at,p)=>({at,p,half:p.half,cuts:rim(p).map(q=>at+q[0]),lo:()=>p.sill,hi:s=>R.arch(p,s-at)})
function round(at){
  const {r,h}=R.rose,c=circle(r,h),half=Math.max(...c.map(q=>q[0])),up=c.map((a,k)=>[a,c[(k+1)%c.length]]).filter(([a,b])=>a[1]+b[1]>2*h+.01)
  const y=s=>{const d=Math.max(-half,Math.min(half,s-at));for(const [a,b] of up)if((a[0]-d)*(b[0]-d)<=0&&a[0]!==b[0])return a[1]-h+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]);return 0}
  return {at,half,cuts:c.map(q=>at+q[0]),lo:s=>h-y(s),hi:s=>h+y(s)}
}
// The wall between two heights (either may be a function of s) with its holes left out; `steps`: heights the light needs a corner at.
function sheet(B,W,lo,hi,tint,holes=[],{o=0,bends=[]}={}){
  const f=v=>typeof v==='function'?v:()=>v,L=f(lo),H=f(hi),cuts=[0,W.l,...bends]
  for(const q of holes)cuts.push(...q.cuts)
  for(let s=5;s<W.l-2;s+=5)cuts.push(s)
  const s_=[...new Set(cuts.map(v=>Math.round(Math.min(W.l,Math.max(0,v))*1e4)/1e4))].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>.004)
  for(let i=1;i<s_.length;i++){
    const a=s_[i-1],b=s_[i],m=(a+b)/2,over=holes.filter(q=>Math.abs(m-q.at)<q.half).sort((p,q)=>p.lo(m)-q.lo(m)),edge=1e-5
    let from=s=>L(s);const pieces=[]
    for(const q of over){pieces.push([from,s=>q.lo(s)]);from=s=>q.hi(s)}
    pieces.push([from,s=>H(s)])
    for(const [p,q] of pieces){
      const A=[p(a+edge),q(a+edge)],C=[p(b-edge),q(b-edge)],low=Math.min(A[0],C[0]);if(A[1]-A[0]<.01&&C[1]-C[0]<.01)continue
      // the light of the floodlights changes most by the foot: a corner more there
      const k=low<R.FOOT&&Math.min(A[1],C[1])>R.LEDGE+.1?[R.LEDGE]:[];let u=A[0],v=C[0]
      for(const h of k){put(B,[W.P(a,u,o),W.P(b,v,o),W.P(b,h,o),W.P(a,h,o)],W.to,tint);u=v=h}
      put(B,[W.P(a,u,o),W.P(b,v,o),W.P(b,C[1],o),W.P(a,A[1],o)],W.to,tint)
    }
  }
}
// What is in a hole: its splayed sides, the glass and the wooden tracery. at: its middle along the wall.
function reveal(B,W,at,outer,inner,deep,tint=white,edge=null,glow=null){
  const {P,to,d}=W,n=outer.length
  for(let i=1;i<n;i++){
    const a=outer[i-1],b=outer[i],c=inner[i-1],e=inner[i],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],mid=[(c[0]+e[0])/2,(c[1]+e[1])/2],back=[mid[0]-m[0],mid[1]-m[1]]
    let nx=-(b[1]-a[1]),nh=b[0]-a[0];const inward=inner.reduce((s,q)=>[s[0]+q[0]/n,s[1]+q[1]/n],[0,0]);if((inward[0]-m[0])*nx+(inward[1]-m[1])*nh<0){nx=-nx;nh=-nh}
    put(B,[P(at+a[0],a[1]),P(at+b[0],b[1]),P(at+e[0],e[1],-deep),P(at+c[0],c[1],-deep)],[d[0]*nx+to[0]*.02,d[1]*nx+to[1]*.02,nh],tint,nh<-.3*Math.abs(nx)?.8:.95,glow)
if(edge){const p=edge.of,far=([s,h])=>[s*(1+edge.wide/p.half),h>p.spring?p.spring+(h-p.spring)*(1+edge.wide/(p.peak-p.spring)):h],q=far(a),r=far(b);put(B,[P(at+a[0],a[1],.025),P(at+b[0],b[1],.025),P(at+r[0],r[1],.025),P(at+q[0],q[1],.025)],to,tint,.94+.1*noise(i,1))}
  }
}
const flat=(B,W,at,list,o,tint,k=1,glow=0)=>put(B,list.map(([s,h])=>W.P(at+s,h,o)),W.to,tint,k,glow)
const strip=(B,W,a,b,wide,o,tint,k=1,glow=0)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l*wide/2,(b[0]-a[0])/l*wide/2];put(B,[[a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]],[b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]].map(([s,h])=>W.P(s,h,o)),W.to,tint,k,glow)}
// A window of leaded glass: a sill, two lights with pointed heads and a ring over them.
function window_(B,W,at,p,{bars=5,tint=white,sill=stone}={}){
  const g=p.glass,outer=rim(p),inner=rim(g),o=-p.deep
  reveal(B,W,at,outer,inner,p.deep,tint)
  put(B,[W.P(at-p.half,p.sill),W.P(at+p.half,p.sill),W.P(at+g.half,g.sill,o),W.P(at-g.half,g.sill,o)],[W.to[0],W.to[1],2],sill,.95)
  box(B,W,at-p.half-.12,at+p.half+.12,p.sill-.13,p.sill,.14,sill,.85)
  flat(B,W,at,inner,o,glass,1,bars>3?within:within/3)
  const f=o+.03,s=.045,line=(a,b,w=s)=>strip(B,W,[at+a[0],a[1]],[at+b[0],b[1]],w,f,lead)
  for(let i=1;i<inner.length;i++)line(inner[i-1],inner[i],.1)
  line([0,g.sill],[0,g.spring+(g.peak-g.spring)*.35])
  for(const e of [-1,1]){line([0,g.spring-.05],[e*g.half*.5,g.spring+(g.peak-g.spring)*.42]);line([e*g.half,g.spring-.05],[e*g.half*.5,g.spring+(g.peak-g.spring)*.42]);if(bars>3)line([e*g.half*.5,g.sill],[e*g.half*.5,g.spring],.03)}
  for(let k=1;k<bars;k++){const h=g.sill+(g.spring-g.sill)*k/bars;line([-g.half,h],[g.half,h],.035)}
}
function rosette(B,W,at){
  const {r,glass:g,deep,h}=R.rose,n=20,o=-deep,outer=circle(r,h,n),inner=circle(g,h,n)
  reveal(B,W,at,[...outer,outer[0]],[...inner,inner[0]],deep,stone)
  const wide=circle(r+.13,h,n);for(let i=0;i<n;i++){const j=(i+1)%n;flat(B,W,at,[outer[i],outer[j],wide[j],wide[i]],.03,stone,.92+.1*noise(i,3),null)}
  flat(B,W,at,inner,o,glass,1,within*1.3)
  const f=o+.04,ring=(c,q,m,w)=>{for(let i=0;i<m;i++){const a=i/m*Math.PI*2,b=(i+1)/m*Math.PI*2;strip(B,W,[at+c[0]+Math.cos(a)*q,c[1]+Math.sin(a)*q],[at+c[0]+Math.cos(b)*q,c[1]+Math.sin(b)*q],w,f,rgb(0x7a4a30))}}
  ring([0,h],g-.04,20,.1);ring([0,h],.13,8,.06);for(let k=0;k<6;k++){const a=(k+.5)/6*Math.PI*2;ring([Math.cos(a)*g*.62,h+Math.sin(a)*g*.62],g*.27,8,.05)}
}
function door(B,W,at){
  const p=R.windows.door,g=p.glass,o=-p.deep,f=o+.05,top=20.8
  reveal(B,W,at,rim(p,7),rim(g,7),p.deep,stone,{of:p,wide:.17})
  flat(B,W,at,rim(g,7),o,glass,1,within*1.3)
  flat(B,W,at,[[-g.half,g.sill],[g.half,g.sill],[g.half,top],[-g.half,top]],f-.02,oakDark,.6)
  for(const e of [-1,1]){ // two leaves, three panels each
    const a=e<0?-g.half:.02,b=e<0?-.02:g.half;flat(B,W,at,[[a,g.sill],[b,g.sill],[b,top],[a,top]],f,oak,1,null)
    for(const [y0,y1] of [[.25,.95],[1.1,2.1],[2.25,3.2]])flat(B,W,at,[[a+.12,g.sill+y0],[b-.12,g.sill+y0],[b-.12,g.sill+y1],[a+.12,g.sill+y1]],f+.02,oakDark,1,null)
  }
  box(B,W,at-g.half,at+g.half,top,top+.16,f+.05,oak,1,o)
  const line=(a,b,w=.05)=>strip(B,W,[at+a[0],a[1]],[at+b[0],b[1]],w,f,lead);const i=rim(g,7);for(let k=1;k<i.length;k++)line(i[k-1],i[k],.1);for(const s of [-.45,0,.45])line([s,top+.1],[s*.6,R.arch(g,s*.6)-.1])
  box(B,W,at-p.half-.25,at+p.half+.25,R.GROUND-.4,R.GROUND+.07,.85,stone,.9)
}

// ---- Mouldings ----
// A course of a profile [out,up] pairs from below along a line from a to b (points of the frame with heights); e0, e1: how far it
// runs on at its ends for each metre it stands out, so that two meet round a corner.
function course(B,a,b,to,profile,tint,{e0=0,e1=0,ends=false}={}){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l],rise=(b[2]-a[2])/l
  const P=(end,[o,y])=>{const p=end?b:a,x=(end?e1:-e0)*o;return [p[0]+d[0]*x+to[0]*o,p[1]+d[1]*x+to[1]*o,p[2]+rise*x+y]}
  for(let i=1;i<profile.length;i++){
    const p=profile[i-1],q=profile[i],up=q[0]<p[0]?1:q[0]>p[0]?-1:0,face=q[1]-p[1]
    put(B,[P(0,p),P(1,p),P(1,q),P(0,q)],face>.001?[to[0],to[1],up*.4*Math.abs(q[0]-p[0])/face]:[0,0,up],tint,up<0?.88:1)
  }
  if(ends)for(const [end,s] of [[0,-1],[1,1]]){for(let i=1;i<profile.length;i++){const p=profile[i-1],q=profile[i];if(q[1]-p[1]>.001)put(B,[P(end,[0,p[1]]),P(end,p),P(end,q),P(end,[0,q[1]])],[d[0]*s,d[1]*s,0],tint,.9)}}
}
const cornice=[[0,-1],[.07,-1],[.07,-.72],[.15,-.64],[.15,-.4],[.28,-.3],[.28,-.17],[.42,-.06],[.42,0]],small=cornice.map(([o,y])=>[o*.75,y*.62])
const plinth=[[.16,-3],[.16,-.1],[0,0]],ledge=[[0,-.16],[.1,-.13],[.1,-.04],[0,0]]
// The grey foot and the ledge along a wall that stands on the ground.
function skirt(B,a,b,to,ends={}){
  course(B,[...a,R.FOOT],[...b,R.FOOT],to,plinth,grey,ends);course(B,[...a,R.LEDGE],[...b,R.LEDGE],to,ledge,grey,ends)
}
// ---- Roofs ----
// A slope of painted metal: q from its lower edge [a,b] to the upper [c,d]; the seams run up it.
function slope(G,q,to,tint,under){
  const [a,b,c,d]=q,wide=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=[(b[0]-a[0])/wide,(b[1]-a[1])/wide],s=p=>(p[0]-a[0])*e[0]+(p[1]-a[1])*e[1],t=p=>Math.hypot(...p.map((v,i)=>v-a[i]-(i<2?e[i]*s(p):0)))
  put(G,q,to,tint,1,0,q.map(p=>[s(p),t(p)]))
  if(under){ // its edge along the eaves
    put(G,[a,b,[b[0],b[1],b[2]-.12],[a[0],a[1],a[2]-.12]],[to[0],to[1],0],under,1,.1,[[0,0],[.1,0],[.1,.1],[0,.1]])
    const back=[-to[0]*under.in,-to[1]*under.in];put(G,[a,b,[b[0]+back[0],b[1]+back[1],b[2]-.12],[a[0]+back[0],a[1]+back[1],a[2]-.12]],[0,0,-1],under,.6,.2,[[0,0],[.1,0],[.1,.1],[0,.1]])
  }
}
const edge=(tint,in_=.4)=>Object.assign([...tint],{in:in_})
const rake=(G,a,b,to,tint)=>put(G,[a,b,[b[0],b[1],b[2]-.14],[a[0],a[1],a[2]-.14]],to,tint,1,.1,[[0,0],[.1,0],[.1,.1],[0,.1]]) // the roof's edge over a gable

// ---- The parts ----
function aisles(B,G){
  const {u0,u1,half:h,eaves,top,over}=R.aisle,n=R.nave.half,rise=(top-eaves)/(h-n),p=R.windows.aisle
  for(const s of [1,-1]){
    // the front and the back, cut off aslant under the roof
    for(const [u,d,hole] of [[u0,-1,8.4],[u1,1,0]]){
      const W=plane([u,s*n],[u,s*h],[d,0]),holes=hole?[pointed(hole-n,p)]:[],H=v=>top-rise*v-.05
      sheet(B,W,R.LOW,H,wall,holes);for(const q of holes)window_(B,W,q.at,p)
      if(hole){const e=[s*n,s*h].map(w=>[u,w]);skirt(B,...e,[d,0]);box(B,W,.36,.52,28.8,29.5,.02,hole?rgb(0x2b2925):wall,1,0,0);box(B,W,.28,.6,29.5,29.58,.1,grey)}else skirt(B,[u,s*5.6],[u,s*h],[d,0])
      // its cornice goes up with the roof, and lies level for a metre at the eaves
      const bend=h-1;course(B,[u,s*n,top-.06],[u,s*bend,eaves+rise-.06],[d,0],cornice,white);course(B,[u,s*bend,eaves+rise-.06],[u,s*(h+.42),eaves-.12],[d,0],cornice,white,{ends:true})
    }
    const W=plane([u0,s*h],[u1,s*h],[0,s]),holes=R.bays.map(u=>pointed(u-u0,p));sheet(B,W,R.LOW,eaves-.05,wall,holes)
    for(const q of holes)window_(B,W,q.at,p)
    course(B,[u0,s*h,eaves-.06],[u1,s*h,eaves-.06],[0,s],cornice,white,{e0:1,e1:1})
    const a=[R.annex.u-R.annex.half,R.annex.u+R.annex.half];skirt(B,[u0,s*h],[a[0],s*h],[0,s]);skirt(B,[a[1],s*h],[u1,s*h],[0,s])
    const w=s*(h+over),low=eaves-rise*over+.12;slope(G,[[u0-.5,w,low],[u1+.5,w,low],[u1+.5,s*n,top+.12],[u0-.5,s*n,top+.12]],[0,s,2],green,edge(greenEdge))
    for(const [u,d] of [[u0-.5,-1],[u1+.5,1]])rake(G,[u,w,low],[u,s*n,top+.12],[d,0],greenEdge)
    for(const u of [15,34.4,50.6])post(B,[u,s*(h+.32)],R.GROUND,eaves-.5,.13,pipe)
  }
}
const post=(B,[u,w],h0,h1,wide,tint,k=1,glow=null)=>{const r=wide/2;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])put(B,[[u+(a-b)*r,w+(b+a)*r,h0],[u+(a+b)*r,w+(b-a)*r,h0],[u+(a+b)*r,w+(b-a)*r,h1],[u+(a-b)*r,w+(b+a)*r,h1]],[a,b,0],tint,k,glow)}
function middle(B,G){
  const {u0,u1,half:n,eaves,ridge,over}=R.nave,rise=(ridge-eaves)/n,p=R.windows.nave
  for(const [u,d,low] of [[u0,-1,R.LOW],[u1,1,28]]){
    const W=plane([u,-n],[u,n],[d,0]);sheet(B,W,low,s=>ridge-rise*Math.abs(s-n)-.05,wall,[],{bends:[n]})
    for(const s of [1,-1])course(B,[u,0,ridge-.06],[u,s*(n+.42),eaves-rise*.42-.06],[d,0],cornice,white,{ends:true})
    if(d<0){skirt(B,[u,3.85],[u,n],[d,0],{e1:1});skirt(B,[u,-n],[u,-3.85],[d,0],{e0:1})}
  }
  for(const s of [1,-1]){
    sheet(B,plane([u0,s*n],[R.aisle.u0,s*n],[0,s]),R.LOW,34,wall);skirt(B,[u0,s*n],[R.aisle.u0,s*n],[0,s],{e0:1})
    const W=plane([u0,s*n],[u1,s*n],[0,s]),holes=R.high.map(u=>pointed(u-u0,p));sheet(B,W,33.1,eaves-.05,wall,holes);for(const q of holes)window_(B,W,q.at,p,{bars:3})
    course(B,[u0,s*n,eaves-.06],[u1,s*n,eaves-.06],[0,s],cornice,white,{e0:1,e1:1})
    const w=s*(n+over),low=eaves-rise*over+.12;slope(G,[[u0-.5,w,low],[u1+.5,w,low],[u1+.5,0,ridge+.12],[u0-.5,0,ridge+.12]],[0,s,1.5],green,edge(greenEdge))
    for(const [u,d] of [[u0-.5,-1],[u1+.5,1]])rake(G,[u,w,low],[u,0,ridge+.12],[d,0],greenEdge)
    for(const u of [16.2,25,33.5,42.6])post(B,[u,s*(n+.3)],33.6,eaves-.5,.12,pipe)
  }
  // The little white block with a ball at the eastern end of the ridge.
  capped(B,[u1-.25,0],.42,ridge-.3,ridge+.95);ball(B,[u1-.25,0],[[.05,ridge+.95],[.04,ridge+1.25],[.17,ridge+1.36],[.17,ridge+1.52],[.03,ridge+1.62],[.02,ridge+2.4]],black)
}
function capped(B,[u,w],r,h0,h1){
  post(B,[u,w],h0,h1-.3,r*2,white,1);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])course(B,[u+a*r-b*r,w+b*r-a*r,h1],[u+a*r+b*r,w+b*r+a*r,h1],[a,b],[[0,-.35],[.06,-.35],[.06,-.2],[.16,-.08],[.16,0]],white,{e0:1,e1:1})
  const q=r+.18;put(B,[[u-q,w-q,h1],[u+q,w-q,h1],[u+q,w+q,h1],[u-q,w+q,h1]],[0,0,1],white,.8)
}
const ball=(B,[u,w],rows,tint,n=8,glow=0)=>{for(let i=1;i<rows.length;i++)for(let k=0;k<n;k++){const [r0,h0]=rows[i-1],[r1,h1]=rows[i],a=(k-.5)/n*Math.PI*2,b=(k+.5)/n*Math.PI*2,P=(t,r,h)=>[u+Math.cos(t)*r,w+Math.sin(t)*r,h],q=[P(a,r0,h0),P(b,r0,h0),P(b,r1,h1),P(a,r1,h1)],m=(a+b)/2
  put(B,r0<.001?[q[0],q[2],q[3]]:r1<.001?q.slice(0,3):q,[Math.cos(m),Math.sin(m),Math.abs(h1-h0)<.001?(r1<r0?9:-9):(r0-r1)/(h1-h0)],tint,1,glow)}}

// A gable that lies level at its corners, goes up and carries a little block: of the porch and of both annexes. W: its wall, `mid` its middle on it, half: its width.
function gable(B,G,W,back,{half,eaves,flat:f,top,cap,peak},holes){
  const mid=W.l/2,H=s=>{const v=Math.abs(s-mid);return v>f?eaves:v<cap?top:eaves+(top-eaves)*(f-v)/(f-cap)},bends=[mid-f,mid-cap,mid+cap,mid+f]
  sheet(B,W,R.LOW,s=>H(s)-.05,wall,holes,{bends})
  const p=(s,h)=>W.P(s,h),run=(a,b,o)=>course(B,p(a,H(a)-.04),p(b,H(b)-.04),W.to,small,white,o)
  course(B,p(0,eaves-.04),p(mid-f,eaves-.04),W.to,small,white,{e0:1});run(mid-f,mid-cap);run(mid+cap,mid+f);course(B,p(mid+f,eaves-.04),p(W.l,eaves-.04),W.to,small,white,{e1:1})
  box(B,W,mid-cap,mid+cap,top-.66,peak-.3,.24,white,1,-.5);course(B,p(mid-cap-.05,peak-.04),p(mid+cap+.05,peak-.04),W.to,small.map(([o,y])=>[o+.12,y*.62]),white,{e0:1,e1:1,ends:true})
  const over=.36,rows=[[-over,eaves],[mid-f,eaves],[mid-cap,top],[mid+cap,top],[mid+f,eaves],[W.l+over,eaves]]
  for(let i=1;i<rows.length;i++){
    const [s0,h0]=rows[i-1],[s1,h1]=rows[i],up=.1,a=W.P(s0,h0+up,over),b=W.P(s1,h1+up,over),c=W.P(s1,h1+up,-back),d=W.P(s0,h0+up,-back),e=h1-h0,l=Math.hypot(e,s1-s0)
    put(G,[a,b,c,d],[-W.d[0]*e,-W.d[1]*e,s1-s0],green,1,0,[[0,0],[0,l],[back,l],[back,0]]);rake(G,a,b,W.to,greenEdge)
    if(i===1||i===5){const o=i===1?a:b,q=i===1?d:c,x=i===1?-1:1;rake(G,o,q,[W.d[0]*x,W.d[1]*x],greenEdge);put(G,[W.P(s0,eaves-.03,over),W.P(s1,eaves-.03,over),W.P(s1,eaves-.03,-back),W.P(s0,eaves-.03,-back)],[0,0,-1],greenEdge,.6,.3,[[0,0],[.1,0],[.1,.1],[0,.1]])}
  }
  {const q=cap+.3,a=W.P(mid-q,peak,.5),b=W.P(mid+q,peak,.5),c=W.P(mid+q,peak,-.65),d=W.P(mid-q,peak,-.65),m=W.P(mid,peak+.28,-.08),e=[[0,0],[1.4,0],[.7,.8]];for(const [x,y,t] of [[a,b,W.to],[c,d,W.to.map(v=>-v)],[b,c,W.d],[d,a,W.d.map(v=>-v)]])put(G,[x,y,m],[...t,3],green,1,0,e)}
}
function entrance(B,G){
  const Q=R.porch,W=plane([Q.u0,-Q.half],[Q.u0,Q.half],[-1,0]),p=R.windows.porch
  gable(B,G,W,Q.u1-Q.u0,Q,[pointed(Q.half,R.windows.door),round(Q.half)]);door(B,W,Q.half);rosette(B,W,Q.half)
  skirt(B,[Q.u0,-Q.half],[Q.u0,-1.5],[-1,0],{e0:1});skirt(B,[Q.u0,1.5],[Q.u0,Q.half],[-1,0],{e1:1})
  for(const s of [-1,1]){
    const S=plane([Q.u0,s*Q.half],[Q.u1,s*Q.half],[0,s]),q=pointed(2.7,p);sheet(B,S,R.LOW,Q.eaves,wall,[q]);window_(B,S,q.at,p,{bars:4});skirt(B,[Q.u0,s*Q.half],[Q.u1,s*Q.half],[0,s],{e0:1})
    course(B,[Q.u0,s*Q.half,Q.eaves-.04],[Q.u1,s*Q.half,Q.eaves-.04],[0,s],small,white,{e0:1})
    // The notice boards beside the door.
    const c=Q.half+s*2.35;box(B,W,c-.36,c+.36,18.35,19.4,.12,oak);flat(B,W,c,[[-.29,18.43],[.29,18.43],[.29,19.3],[-.29,19.3]],.13,rgb(0xb89468),1,null);flat(B,W,c,[[-.18,18.6],[.06,18.6],[.06,19.05],[-.18,19.05]],.14,paper,1,null);box(B,W,c-.44,c+.44,19.4,19.47,.2,oakDark)
  }
}
function sides(B,G){
  const A=R.annex,p={...R.pane(.8,20.9,23,24.2,.4,[.5,21.2,22.9,23.8])}
  for(const s of [1,-1]){
    const W=plane([A.u-A.half,s*A.out],[A.u+A.half,s*A.out],[0,s]),back=A.out-R.aisle.half
    gable(B,G,W,.9,A,[pointed(A.half,R.windows.door),round(A.half)]);door(B,W,A.half);rosette(B,W,A.half)
    skirt(B,[A.u-A.half,s*A.out],[A.u-1.5,s*A.out],[0,s],{e0:1});skirt(B,[A.u+1.5,s*A.out],[A.u+A.half,s*A.out],[0,s],{e1:1})
    for(const d of [-1,1]){
      const u=A.u+d*A.half,S=plane([u,s*A.out],[u,s*R.aisle.half],[d,0]),q=pointed(back/2,p);sheet(B,S,R.LOW,A.eaves,wall,[q]);window_(B,S,q.at,p,{bars:4})
      skirt(B,[u,s*A.out],[u,s*R.aisle.half],[d,0],{e0:1});course(B,[u,s*A.out,A.eaves-.04],[u,s*R.aisle.half,A.eaves-.04],[d,0],small,white,{e0:1})
      const e=u+d*.4;slope(G,[[e,s*(A.out-.85),A.eaves],[e,s*(R.aisle.half-.5),A.eaves],[A.u,s*(R.aisle.half-.5),A.ridge],[A.u,s*(A.out-.85),A.ridge]],[d,0,1.8],green,edge(greenEdge))
    }
  }
}
function props(B,G){
  const {out,eaves,peak}=R.buttress
  for(const {at:[u,w],to,half} of R.buttresses){
    const t=[-to[1],to[0]],P=(s,o)=>[u+t[0]*s+to[0]*o,w+t[1]*s+to[1]*o],W=plane(P(-half,out),P(half,out),to)
    sheet(B,W,R.LOW,s=>eaves+(peak-eaves)*(1-Math.abs(s-half)/half),wall,[],{bends:[half]});skirt(B,P(-half,out),P(half,out),to,{e0:1,e1:1})
    // The blind panel with its trefoil head on a sill.
    const r=.29,h=20.62,top=[[-r,h],[r,h],[r,24.45],[r*.62,24.62],[r*.6,24.9],[0,25.12],[-r*.6,24.9],[-r*.62,24.62],[-r,24.45]];flat(B,W,half,top,.02,panel,1,null);box(B,W,half-r-.06,half+r+.06,h-.1,h,.1,grey)
    for(const e of [-1,1]){const d=[t[0]*e,t[1]*e],S=plane(P(half*e,0),P(half*e,out),d);sheet(B,S,R.LOW,eaves+.02,wall);skirt(B,P(half*e,0),P(half*e,out),d,{e1:1})
      const q=half+.16,low=eaves-.12;slope(G,[[...P(q*e,-.05),low],[...P(q*e,out+.16),low],[...P(0,out+.16),peak+.1],[...P(0,-.05),peak+.1]],[d[0],d[1],1],green,edge(greenEdge,.15));rake(G,[...P(q*e,out+.16),low],[...P(0,out+.16),peak+.1],to,greenEdge)}
    ball(B,P(0,out+.1),[[.02,peak+.1],[.02,peak+.2],[.07,peak+.27],[.02,peak+.35],[.01,peak+.75]],gilt,5)
  }
}
function altar(B,G){
  const {ring,eaves,peak}=R.chancel,p=R.windows.aisle,way=i=>Math.atan2(ring[i+1][1]-ring[i][1],ring[i+1][0]-ring[i][0]),bent=ring.map((_,i)=>i&&i<5?Math.tan((way(i)-way(i-1))/2):0)
  for(let i=0;i<ring.length-1;i++){
    const a=ring[i],b=ring[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),to=[(b[1]-a[1])/l,-(b[0]-a[0])/l],W=plane(a,b,to),ends={e0:bent[i],e1:bent[i+1]},holes=i===0||i===4?[]:[pointed(l/2,p)]
    sheet(B,W,R.LOW,eaves-.05,wall,holes);for(const q of holes)window_(B,W,q.at,p);skirt(B,a,b,to,ends);course(B,[...a,eaves-.06],[...b,eaves-.06],to,cornice,white,ends)
    const far=q=>[q[0]+(q[0]>52?(q[0]-52)*.09:0),q[1]*1.09],c=far(a),d=far(b);slope(G,[[...c,eaves],[...d,eaves],[peak[0],0,peak[1]]],[...to,2],green,edge(greenEdge))
  }
}
function* steeple(B,G){
  const K=R.tower,h=K.half,u=K.u,[b0,b1]=K.band,[f0,f1]=K.frieze,p=R.windows.belfry,L=R.lantern
  for(const [k,to] of [[-1,0],[0,1],[1,0],[0,-1]].entries()){
    const t=[-to[1],to[0]],P=(s,o)=>[u+to[0]*(h+o)+t[0]*s,to[1]*(h+o)+t[1]*s],W=plane(P(-h,0),P(h,0),to),low=k===2?36:25
    // The shaft, smooth up to the panel; over it the corners stand out by a hand's breadth.
    const slits=k===0?[[h,33.5,34.7]]:k===2?[]:[[h,35.3,36.3],[h,40.3,41.4]],cut=(k===0?slits:slits.slice(0,1)).map(([s,a,b])=>({at:s,half:.27,cuts:[s-.27,s+.27],lo:()=>a,hi:()=>b}))
    sheet(B,W,low,K.panel,wall,cut)
    const c=K.corner,S=-K.set,In=plane(P(-h+c,S),P(h-c,S),to),m=In.l/2,three=[-1.38,0,1.38].map(s=>pointed(m+s,p))
    sheet(B,In,K.panel,b0,wall);sheet(B,In,b1,f0,wall,three);sheet(B,In,f0,K.top,wall)
    put(B,[In.P(0,K.panel,0),In.P(In.l,K.panel,0),In.P(In.l,K.panel,K.set),In.P(0,K.panel,K.set)],[0,0,1],grey,.8);box(B,W,c-.05,h*2-c+.05,K.panel-.12,K.panel,.05,darkEdge)
    for(const e of [0,1]){
      const s=e?h*2-c:0;sheet(B,plane(P(-h+s,0),P(-h+s+c,0),to),K.panel,K.pinnacle,wall)
      const q=e?In.l:0,d=e?-1:1;put(B,[In.P(q,K.panel,0),In.P(q,K.panel,K.set),In.P(q,K.top,K.set),In.P(q,K.top,0)],[t[0]*d,t[1]*d,0],wall,.9)
      // over the parapet the pinnacle has an inner side as well, and a blind panel outside
      const i=e?h-c:-h+c;put(B,[[...P(i,0),K.top-.6],[...P(i,-c),K.top-.6],[...P(i,-c),K.pinnacle],[...P(i,0),K.pinnacle]],[t[0]*d,t[1]*d,0],wall,.9)
      const x=s+c/2,r=.21,y=50.05;flat(B,W,x,[[-r,y],[r,y],[r,51.6],[r*.6,51.75],[r*.55,51.95],[0,52.1],[-r*.55,51.95],[-r*.6,51.75],[-r,51.6]],.02,panel,1,null);box(B,W,x-r-.05,x+r+.05,y-.1,y,.08,darkEdge)
    }
    const band=(a,b,out=.2)=>course(B,[...P(-h+c,S),b],[...P(h-c,S),b],to,[[0,a-b],[.05,a-b],[.05,(a-b)*.7],[.1,(a-b)*.62],[.1,(a-b)*.34],[.17,(a-b)*.24],[out,-.05],[out,0],[0,.03]],white)
    band(b0,b1,.3);box(B,In,0,In.l,b1,b1+.06,.34,darkEdge,1,0,.15);band(f0,f1);box(B,In,-.02,In.l+.02,K.top-.02,K.top+.07,.22,darkEdge,1,-.5,.15)
    for(const q of three){
      const g=p.glass;reveal(B,In,q.at,rim(p),rim(g),p.deep,[...white.slice(0,3),.25],null,.75);put(B,[In.P(q.at-p.half,p.sill),In.P(q.at+p.half,p.sill),In.P(q.at+g.half,p.sill,-p.deep),In.P(q.at-g.half,p.sill,-p.deep)],[0,0,1],white,.9)
      flat(B,In,q.at,rim(g),-p.deep,louvre,1,.5);for(let y=45.25;y<47.7;y+=.3)strip(B,In,[q.at-g.half+.03,y],[q.at+g.half-.03,y],.07,-p.deep+.02,slat,1,.35);strip(B,In,[q.at,45],[q.at,48.3],.05,-p.deep+.03,slat,1,.35)
    }
    for(const [i,[s,a,b]] of slits.entries()){const V=k&&i?In:W,x=k&&i?m:s;box(B,V,x-.35,x+.35,a-.12,a,.08,white);if(k&&i){box(B,V,x-.3,x+.3,a,b,.03,white)}flat(B,V,x,[[-.22,a],[.22,a],[.22,b],[-.22,b]],k&&i?.04:-.25,hole,1,0)
      if(!(k&&i))reveal(B,V,x,[[-.27,a],[-.27,b],[.27,b],[.27,a],[-.27,a]],[[-.2,a],[-.2,b-.05],[.2,b-.05],[.2,a],[-.2,a]],.25,white)}
    if(k===0){ // the clock: ten past ten, as clocks in pictures
      const at=m,y=K.clock,disc=(r,o,tint,g)=>flat(B,In,at,circle(r,y,24),o,tint,1,g);disc(.96,.03,white,null);disc(.8,.05,black,0)
      for(let i=0;i<12;i++){const a=i/12*Math.PI*2,q=i%3?.05:.09;strip(B,In,[at+Math.sin(a)*.6,y+Math.cos(a)*.6],[at+Math.sin(a)*.74,y+Math.cos(a)*.74],q,.06,gilt,1,.6)}
      for(const [a,r,w] of [[305,.42,.1],[60,.62,.07]]){const q=a*Math.PI/180*-1;strip(B,In,[at-Math.sin(q)*.1,y-Math.cos(q)*.1],[at+Math.sin(q)*r,y+Math.cos(q)*r],w,.07,gilt,1,.6)}
    }
    if(late())yield
  }
  for(const s of [-1,1])for(const e of [-1,1]){const q=[u+s*(h-K.corner/2),e*(h-K.corner/2)];capped(B,q,K.corner/2+.01,K.pinnacle-.05,K.capped);ball(B,q,[[.05,K.capped],[.03,K.capped+.2],[.1,K.capped+.3],[.03,K.capped+.42],[.01,K.capped+.8]],black,5)}
  put(G,[[u-h+.2,-h+.2,K.top-.05],[u+h-.2,-h+.2,K.top-.05],[u+h-.2,h-.2,K.top-.05],[u-h+.2,h-.2,K.top-.05]],[0,0,1],dark,.8,0)
  // The dark roof: out of the parapet up to the lantern, the lantern with its eight open arches, and the spire.
  const n=8,A=k=>(k-.5)/n*Math.PI*2,square=(r,h)=>k=>{const c=Math.cos(A(k)),s=Math.sin(A(k)),f=r/Math.max(Math.abs(c),Math.abs(s));return [u+c*f,s*f,h]},eight=(r,h)=>k=>[u+Math.cos(A(k))*r,Math.sin(A(k))*r,h]
  const tier=(p,q,tint,g=0,k=1,B_=G)=>{for(let i=0;i<n;i++){const a=p(i),b=p(i+1),c=q(i+1),d=q(i),m=(A(i)+A(i+1))/2,dr=Math.hypot(a[0]-u,a[1])-Math.hypot(d[0]-u,d[1]),dh=d[2]-a[2],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.hypot(dr,dh)
    put(B_,[a,b,c,d],[Math.cos(m),Math.sin(m),Math.abs(dh)<.001?Math.sign(dr)*9:dr/dh],tint,k*(.94+.1*noise(i,p(0)[2])),g,[[0,0],[l,0],[l/2+Math.hypot(c[0]-d[0],c[1]-d[1])/2,t],[l/2-Math.hypot(c[0]-d[0],c[1]-d[1])/2,t]])}}
  tier(square(3.02,K.top-.05),square(2.25,52.35),dark,.8);tier(square(2.25,52.35),eight(1.72,L.foot-.35),dark,1);tier(eight(1.86,L.foot-.35),eight(1.86,L.foot-.12),darkEdge,.5);tier(eight(1.86,L.foot-.12),eight(L.r+.05,L.foot),dark,.5)
  tier(eight(1.72,L.foot-.35),eight(1.86,L.foot-.35),darkEdge,.4,.7)
  if(late())yield
  const [o0,o1]=L.open;tier(eight(L.r,L.foot),eight(L.r,o0),dark,1);tier(eight(L.r-.14,o0),eight(L.r-.14,L.foot),darkEdge,.5) // (its inside is seen through the arches)
  for(let i=0;i<n;i++){
    const a=eight(L.r,0)(i),b=eight(L.r,0)(i+1),l=Math.hypot(b[0]-a[0],b[1]-a[1]),to=[(b[1]-a[1])/l,-(b[0]-a[0])/l],W=plane(a,b,to),e=.27,q={half:l/2-e,sill:o0,spring:o1-.3,peak:o1},H=pointed(l/2,q)
    // the arches, seen from outside and, lit by the lamps in it, from within
    const lay=(o,d,tint,g)=>{for(const s of [0,l-e])put(G,[W.P(s,o0,o),W.P(s+e,o0,o),W.P(s+e,L.head,o),W.P(s,L.head,o)],d,tint,1,g,[[.1,.1],[.2,.1],[.2,.2],[.1,.2]]);for(let k=1;k<H.cuts.length;k++){const s=H.cuts[k-1],t=H.cuts[k];if(t-s>.004)put(G,[W.P(s,H.hi(s),o),W.P(t,H.hi(t),o),W.P(t,L.head,o),W.P(s,L.head,o)],d,tint,1,g,[[.1,.1],[.2,.1],[.2,.2],[.1,.2]])}}
    lay(0,to,dark,1);lay(-.14,to.map(v=>-v),inner,1)
    for(const [s,d] of [[e,1],[l-e,-1]])put(G,[W.P(s,o0),W.P(s,o1-.3),W.P(s,o1-.3,-.14),W.P(s,o0,-.14)],[W.d[0]*d,W.d[1]*d,0],inner,1,.9,[[.1,.1],[.2,.1],[.2,.2],[.1,.2]])
  }
  tier(eight(1.2,L.head-.02),eight(0,L.head-.021),inner,1,1);put(G,Array.from({length:n},(_,k)=>eight(1.3,L.head-.02)(k)),[0,0,-1],inner,1,1);put(G,Array.from({length:n},(_,k)=>eight(1.3,o0-.02)(k)),[0,0,1],darkEdge,1,.6)
  tier(eight(L.r,L.head),eight(L.wide-.1,L.head+.16),darkEdge,.4,.85);tier(eight(L.wide-.1,L.head+.16),eight(L.wide,L.head+.3),dark,.35);tier(eight(L.wide,L.head+.3),eight(L.wide,L.head+.42),darkEdge,.25);tier(eight(L.wide,L.head+.42),eight(L.spire+.06,L.neck),dark,.1)
  const D=L.tip-L.neck,r=f=>L.spire+(.1-L.spire)*f;for(const [f,g] of [[0,.25],[.25,.5],[.5,.75],[.75,1]])tier(eight(r(f),L.neck+D*f),eight(r(g),L.neck+D*g),dark,.05*(1-f))
  tier(eight(.1,L.tip),eight(.27,L.tip+.14),darkEdge);tier(eight(.27,L.tip+.14),eight(.27,L.tip+.4),dark);tier(eight(.27,L.tip+.4),eight(.12,L.tip+.55),dark)
  const y=L.ball;ball(B,[u,0],[[.12,y-.32],[.26,y-.2],[.33,y],[.26,y+.2],[.08,y+.33],[.06,y+.4]],gilt,10,.35);post(B,[u,0],y+.35,L.cross,.13,gilt,1,.35)
  // the cross faces the square
  const X=plane([u,-.6],[u,.6],[-1,0]);box(B,X,0,1.2,L.cross-.72,L.cross-.59,.065,gilt,1,-.065,.35);put(B,[X.P(0,L.cross-.72,-.065),X.P(1.2,L.cross-.72,-.065),X.P(1.2,L.cross-.59,-.065),X.P(0,L.cross-.59,-.065)],[1,0,0],gilt,1,.35)
}
// Bushes along a line, on the ground as it is.
function bushes(B,street){
  for(const [n,[a,b]] of R.hedges.entries()){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.round(l/.62),thick=n<2?1:.75
    for(let i=0;i<m;i++){
      const f=(i+.5)/m,x=a[0]+(b[0]-a[0])*f+(noise(i,n)-.5)*.2,z=a[1]+(b[1]-a[1])*f+(noise(i,n+9)-.5)*.2,y=street(x,z),r=(.46+.12*noise(i,n+4))*thick,h=(n<2?.62:.8)+.22*noise(i,n+2),c=noise(i,n+6)>.5?leaf:leaf2
      const rows=[[r*.8,y-.1],[r,y+h*.45],[r*.7,y+h*.85],[0,y+h]];for(let j=1;j<rows.length;j++)for(let k=0;k<6;k++){const s=(k+noise(i,1))/6*Math.PI*2,t=s+Math.PI/3,[r0,h0]=rows[j-1],[r1,h1]=rows[j],P=(q,e,v)=>[x+Math.cos(q)*e,v,z+Math.sin(q)*e],q=[P(s,r0,h0),P(t,r0,h0),P(t,r1,h1),P(s,r1,h1)];B.face(r1?q:q.slice(0,3),[Math.cos(s+.5),(r0-r1)/(h1-h0)+.2,Math.sin(s+.5)],c,.72+.14*j)}
    }
  }
}

// ---- What the two are made of ----
let stones=null
// Painted walls: they take the snow and the rain as other stone, but not its stains (material-variety.js).
const even=map=>wetted(snowy(new T.MeshStandardMaterial({vertexColors:true,roughness:.93,map}),'roof'),'building')
const pale=[1,.8,.36]
function* looks(){
  if(stones)return stones
  const plaster=yield* painting(256,function*(g,rnd){ // smooth plaster, hardly a cloud on it
    g.fillStyle='#f4f4f4';g.fillRect(0,0,256,256);yield* speckle(g,rnd,256,1500,.012)
  });if(late())yield
  const seams=yield* painting(256,g=>{g.fillStyle='#e4e4e4';g.fillRect(0,0,256,256);for(let i=0;i<8;i++){const x=i*32;g.fillStyle='#707070';g.fillRect(x,0,4,256);g.fillStyle='#ffffff';g.fillRect(x+4,0,3,256);g.fillStyle=`rgba(0,0,0,${.03+.05*noise(i,2)})`;g.fillRect(x+4,0,28,256)}g.fillStyle='rgba(60,60,60,.35)';for(let i=0;i<8;i++)g.fillRect(i*32,(i*97)%256,32,2)})
  if(late())yield
  const metal=uplit(stoneOf(seams),pale,'b2201');metal.roughness=.8
  return stones??=[uplit(even(plaster),pale,'b2201'),metal]
}
export function* jaaniKirik(t){
  const [x,z]=R.at(28,0),street=(x,z)=>terrain(t,x,z)+R.datum,B=builder(M,[x,z]),G=builder(M,[x,z])
  aisles(B,G);if(late())yield
  middle(B,G);if(late())yield
  entrance(B,G);if(late())yield
  sides(B,G);if(late())yield
  props(B,G);if(late())yield
  altar(B,G);if(late())yield
  yield* steeple(B,G);if(late())yield
  bushes(B,street);if(late())yield
  const [m,r]=yield* looks()
  for(const [b,material,name] of [[B,m,'Jaani kirik'],[G,r,'Jaani kiriku katused']]){
    const mesh=yield* b.meshing(material,name,4);mesh.position.set(x-t.g.position.x,-R.datum-t.g.position.y,z-t.g.position.z);mesh.castShadow=mesh.receiveShadow=true;t.g.add(mesh);if(late())yield
  }
  t.solids.push(...R.solids())
}
// The stones round it, with the square's (plaza.js): its yard and the way past the southern side.
export function* yardStones(s){for(const ring of R.yard)yield* s.fielding(ring,.028,0x8b8780,'sett')}
