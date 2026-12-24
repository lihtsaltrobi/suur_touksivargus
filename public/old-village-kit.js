// B1802: more of the old country for old-farm-kit.js's Sheet: houses from a short description (log, stone, boulder, board or brick
// walls, thatch, shingle or tin roofs, porches, dormers, a gallery of posts), post and tower mills with their sails, a water wheel, the
// great sweep well, a village swing, boats, nets, cheap long fences. Pure geometry, no three.js; tests/old-village-kit.test.mjs.
import {colours,corners,wall,thatch,boards,along} from './old-farm-kit.js'

const shingleTone=0x8b8780,reed=0x787268,dark=colours.dark
// A stretch of wall as its own frame: P(metres along, height, metres out of it).
function face([u0,w0],[u1,w1]){const l=Math.hypot(u1-u0,w1-w0),x=(u1-u0)/l,z=(w1-w0)/l;return {l,P:(d,y,o)=>[u0+x*d-z*o,y,w0+z*d+x*o]}}
// On such a wall: a flat plate, and a thick one with its edges but without its back.
const plate=(s,f,d0,d1,y0,y1,o,c,k=1)=>s.quad(f.P(d0,y0,o),f.P(d1,y0,o),f.P(d1,y1,o),f.P(d0,y1,o),c,k)
function slab(s,f,d0,d1,y0,y1,o0,o1,c,k=1){
  plate(s,f,d0,d1,y0,y1,o1,c,k);const P=f.P
  s.quad(P(d0,y1,o1),P(d1,y1,o1),P(d1,y1,o0),P(d0,y1,o0),c,k*1.12);s.quad(P(d0,y0,o0),P(d1,y0,o0),P(d1,y0,o1),P(d0,y0,o1),c,k*.7)
  s.quad(P(d0,y0,o0),P(d0,y0,o1),P(d0,y1,o1),P(d0,y1,o0),c,k*.85);s.quad(P(d1,y0,o1),P(d1,y0,o0),P(d1,y1,o0),P(d1,y1,o1),c,k*.92)
}
// ---- What sits in a wall at d metres along it, the floor there at y.
export const sizes={window:[.84,.78,.8],wide:[1.9,1.35,.85],wide2:[1.9,1.3,3.55],stair:[1.35,2.9,2.75],cellar:[.95,.42,-.72],pane:[1,1.4,.85],pane2:[1,1.3,3.55],hatch:[.55,.36,1.15],half:[1.05,1.82,0],gate:[2.5,2.1,0],ticket:[2,1,1.05]}
export function hole(s,f,d,y,kind,{trim=0,doors='',lace=false,shutters=0}={}){
  const [W,H,up]=sizes[kind],a=d-W/2,b=d+W/2,q=y+up,t=trim||colours.oldLog
  if(kind==='hatch'){slab(s,f,a,b,q,q+H,.03,.1,colours.oldLog);plate(s,f,a+.07,b-.07,q+.06,q+H-.06,.104,dark);return}
  if(kind==='cellar'){slab(s,f,a,b,q,q+H,.13,.16,0x9b2a22);plate(s,f,a+.07,b-.07,q+.06,q+H-.06,.165,dark);return}
  if(kind==='half'||kind==='gate'){
    // Planks with two iron bands between posts under a lintel, a flat stone before it.
    plate(s,f,a,b,y,q+H,.1,dark)
    const n=Math.round(W/(kind==='gate'?.42:.26))
    if(doors==='muhu')for(let i=0;i<5;i++)for(const [e,c] of [[0,0xe9e5da],[.05,0x24221f]]){
      // Muhu: black and white lozenges, one in the other.
      const r=(1-i/5),w=W/2*r-e,h=H/2*r-e;if(w>.03&&h>.03){const m=q+H/2,o=.11+i*.004+e*.04;s.quad(f.P(d,m-h,o),f.P(d+w,m,o),f.P(d,m+h,o),f.P(d-w,m,o),(i%2)^(e>0)?0x24221f:0xe9e5da)}
    }else for(let i=0;i<n;i++)plate(s,f,a+(i+.04)*W/n,a+(i+.96)*W/n,y+.03,q+H-.03,.125,colours.door,.8+.35*s.r())
    if(!doors)for(const e of [.32,H-.32])plate(s,f,a+.08,b-.08,y+e-.035,y+e+.035,.135,colours.iron)
    for(const [u,v] of [[a-.16,a],[b,b+.16]])slab(s,f,u,v,y,q+H,.02,.17,t)
    slab(s,f,a-.24,b+.24,q+H,q+H+.17,.02,.2,t,1.05);slab(s,f,a+.1,b-.1,y-.22,y-.02,.1,.8,colours.stone);return
  }
  slab(s,f,a-.09,b+.09,q-.09,q+H+.09,.02,.12,trim||colours.frame);plate(s,f,a,b,q,q+H,.123,colours.glass,.9+.3*s.r())
  if(kind==='ticket'){slab(s,f,a-.15,b+.15,q-.12,q-.04,.1,.5,colours.board);plate(s,f,d-.02,d+.02,q,q+H,.135,colours.frame);return}
  if(kind==='stair'){for(const e of [.33,.66])plate(s,f,a,b,q+H*e-.05,q+H*e+.05,.135,trim);return}
  if(shutters&&kind==='pane')for(const [u,v] of [[a-.66,a-.12],[b+.12,b+.66]]){slab(s,f,u,v,q-.05,q+H+.05,.02,.09,shutters);plate(s,f,u+.09,v-.09,q+.1,q+H*.42,.095,shutters,.8);plate(s,f,u+.09,v-.09,q+H*.52,q+H-.08,.095,shutters,.8)}
  for(const m of kind.startsWith('wide')?[a+W*.3,a+W*.62]:[d])plate(s,f,m-.025,m+.025,q,q+H,.135,trim||colours.frame);const bars=kind.startsWith('wide')?[]:kind==='window'?[.5]:[.36,.7]
  for(const e of bars)plate(s,f,a,b,q+H*e-.02,q+H*e+.02,.135,trim||colours.frame)
  // Carved boards of the lake shore: a pointed crown and a scalloped sill.
  if(lace){for(const e of [-1,1])s.tri(f.P(d-.62*e*(e<0?1:1),q+H+.08,.13),f.P(d+(e<0?-.62:.62)*(e<0?-1:0),q+H+.08,.13),f.P(d,q+H+.46,.13),trim);slab(s,f,a-.16,b+.16,q+H+.06,q+H+.16,.02,.2,trim);slab(s,f,a-.12,b+.12,q-.24,q-.08,.02,.16,trim)}
}
// ---- Roofs with two sides. The gables are closed in the walls' own kind.
function gable(s,e,L,D,y,high,kind,paint){
  if((kind==='board'||kind==='stone'||kind==='field')&&paint===tan)paint=0
  // e: -1 the -u end, 1 the +u end.
  const [a,b]=corners(L,D)[e>0?'e':'w'],f=face(a,b),n=kind==='log'||kind==='siding'?Math.max(3,Math.round(high/.28)):0,at=t=>[D/2*t,D-D/2*t]
  // Behind the steps between its boards, and under the lowest one.
  if(n){s.tri(f.P(0,y,.02),f.P(D,y,.02),f.P(D/2,y+high,.02),dark,1.2);s.quad(f.P(0,y,-.12),f.P(D,y,-.12),f.P(D,y,.08),f.P(0,y,.08),dark,1.2)}
  if(n)for(let i=0;i<n;i++){const [p,q]=at(i/n),[r,v]=at((i+1)/n),c=paint||colours.log;s.quad(f.P(p,y+high*i/n,.08),f.P(q,y+high*i/n,.08),f.P(v,y+high*(i+1)/n,.03),f.P(r,y+high*(i+1)/n,.03),c,.84+.24*s.r())}
  else{const m=Math.max(4,Math.round(D/.34)),top=d=>y+high*(1-Math.abs(d/D*2-1)),c=kind==='brick'?0x9a6f46:paint||colours.board;for(let i=0;i<m;i++){const p=D*i/m,q=D*(i+1)/m;s.quad(f.P(p,y,.07),f.P(q,y,.07),f.P(q,top(q),.07),f.P(p,top(p),.07),c,.8+.3*s.r())}}
}
// kind: shingle (rows of short split boards) or sheet (tin, eternite, tiles: long strips).
export function gabled(s,L,D,y,high,{kind='shingle',tone=shingleTone,over=.45,ends=.4,snow=false,edge=0}={}){
  const w=D/2+over,foot=y-over*high/(D/2),l=L/2+ends,slope=Math.hypot(w,y+high-foot),c=snow?colours.snow:tone
  for(const e of [-1,1]){
    const P=(u,t,up=0)=>[u,foot+(y+high-foot)*t+up,e*w*(1-t)],Q=(a,b,d,g,k,cc=c)=>e>0?s.quad(a,b,d,g,cc,k):s.quad(b,a,g,d,cc,k)
    if(kind==='shingle'){
      const rows=snow?1:Math.max(3,Math.round(slope/.62)),n=snow?1:Math.max(2,Math.round(2*l/2.1)) // B1964: snow lies whole
      for(let i=0;i<rows;i++)for(let j=0;j<n;j++){const a=-l+2*l*j/n,b=-l+2*l*(j+1)/n;Q(P(a,i/rows,.09),P(b,i/rows,.09),P(b,(i+1)/rows,.03),P(a,(i+1)/rows,.03),snow?1:.8+.32*s.r());if(!snow)Q(P(a,i/rows,0),P(b,i/rows,0),P(b,i/rows,.09),P(a,i/rows,.09),.55)}
    }else{
      const n=Math.max(3,Math.round(2*l/.62));for(let j=0;j<n;j++){const a=-l+2*l*j/n,b=-l+2*l*(j+1)/n;Q(P(a,0,.05),P(b,0,.05),P(b,1,.05),P(a,1,.05),snow?1:j%2?.93:1.05)}
    }
    // Its underside and its edges.
    Q(P(l,0,-.06),P(-l,0,-.06),P(-l,1,-.06),P(l,1,-.06),edge?.9:1.5,edge||dark);Q(P(-l,0,edge?-.22:-.06),P(l,0,edge?-.22:-.06),P(l,0,.06),P(-l,0,.06),edge?1:snow?.84:.6,edge||c)
    for(const g of [-1,1]){const u=g*l,q=[P(u,0,-.16),P(u,0,.08),P(u,1,.08),P(u,1,-.16)];if(g*e>0)q.reverse();s.quad(...q,edge||(kind==='shingle'?colours.oldLog:tone),edge?1:.8)}
  }
  s.box(snow?colours.snow:kind==='shingle'?colours.oldLog:tone,0,y+high+.05,0,2*l,.09,.3,0,0,.9)
}
const pyramid=(s,c,r,y,h,k=1)=>{const q=[[-r,y,r],[r,y,r],[r,y,-r],[-r,y,-r]];for(let i=0;i<4;i++)s.tri(q[i],q[(i+1)%4],[0,y+h,0],c,k*(.8+.12*i));s.quad(q[3],q[2],q[1],q[0],dark,1.2)}
// ---- A house. h: {l,d,h,rise,use,roof,walls,open:[[side,metres along,kind]],...}, its frame its middle at the height of the threshold; base: how far
// its foot goes down. What else it may have is said where it is drawn.
const tan=0x6d604f // logs that have stood a hundred years
export const inset=h=>Math.max(0,...(Array.isArray(h.walls.s)?h.walls.s:[]).map(p=>p[2]||0))
export function building(s,h,base=.6,snow=false){
  const {l,d,rise}=h,paint=h.paint||tan,F=h.foot||0,ends=corners(l,d),high=F+h.h+(h.upper?.h||0),kindOf=k=>{const w=h.walls[k]||h.walls.all||'log';return Array.isArray(w)?w[0][1]:w}
  if(h.shelter){for(let u=-l/2+.3;u<=l/2-.2;u+=(l-.6)/6)for(const e of [-1,1])s.box(colours.oldLog,u,(high-base)/2,e*(d/2-.3),.24,high+base,.24);for(const e of [-1,1])s.box(colours.oldLog,0,high-.1,e*(d/2-.3),l,.22,.22);s.box(colours.board,0,.06-base/2,0,l-.6,.16+base,d-.8,0,0,.95)}
  else{
    s.box(colours.field,0,(F-base)/2+.01,0,l+.24,base+F,d+.24,0,0,.9)
    for(const k of 'senw'){
      const [a,b]=ends[k],w=h.walls[k]||h.walls.all||'log',parts=Array.isArray(w)?w:[[1,w]],f=face(a,b);let t=0
      for(const [share,kind,back=0] of parts){
        const p=t*f.l,q=(t+share)*f.l,at=(m,o)=>{const v=f.P(m,0,o);return [v[0],v[2]]};t+=share
        wall(s,at(p,-back),at(q,-back),F,F+h.h,kind,kind==='log'?paint:h.paint)
        if(back){
          // Set back under the roof behind a row of posts.
          wall(s,at(p,0),at(p,-back),F,F+h.h,'log',paint);wall(s,at(q,-back),at(q,0),F,F+h.h,'log',paint);const n=Math.max(2,Math.round((q-p)/2.7))
          for(let i=1;i<n;i++){const v=f.P(p+(q-p)*i/n,0,-.15);s.box(colours.oldLog,v[0],F+h.h/2,v[2],.22,h.h,.22)}
          const m=f.P((p+q)/2,0,-.15);s.box(colours.oldLog,m[0],F+h.h-.12,m[2],q-p,.24,.24);const g=f.P((p+q)/2,0,-back/2);s.box(colours.stone,g[0],F-.02,g[2],q-p,.12,back,0,0,.9)
        }
      }
      // Where two walls that are not of crossed logs meet, a corner board or stone closes the gap between their faces.
      const own=parts.at(-1),next=h.walls[{s:'e',e:'n',n:'w',w:'s'}[k]]||h.walls.all||'log',other=Array.isArray(next)?next[0][1]:next
      if(own[1]!=='log'&&other!=='log'&&!own[2]){const v=f.P(f.l,0,0);s.box(own[1]==='stone'?colours.stone:own[1]==='field'?0xa39c8c:own[1]==='brick'?h.paint||0xcfc6b0:h.paint||colours.board,v[0],F+h.h/2,v[2],own[1]==='siding'?.2:.13,h.h,own[1]==='siding'?.2:.13)}
      const cut=m=>{let t=0;for(const [share,,back=0] of parts){t+=share*f.l;if(m<t)return back}return 0}
      const holes={trim:h.trim,doors:h.doors,lace:h.lace,shutters:h.shutters}
      for(const [side,m,kind] of h.open)if(side===k){const o=cut(m);hole(s,o?{l:f.l,P:(x,y,z)=>f.P(x,y,z-o)}:f,Math.max(sizes[kind][0]/2+.3,Math.min(f.l-sizes[kind][0]/2-.3,m)),F,kind,holes)}
      if(h.upper){const o=h.upper.out,[p,q]=corners(l+2*o,d+2*o)[k];wall(s,p,q,F+h.h,high,h.upper.kind,paint);if(o&&k==='s'){s.box(colours.board,0,F+h.h,0,l+2*o,.1,d+2*o);const g=face(p,q);hole(s,g,g.l/2,F+h.h+.05,'half',holes)}}
    }
  }
  const D=d+2*(h.upper?.out||0),L=l+2*(h.upper?.out||0)
  if(!h.roof){
    const hips=h.hip===undefined?D*.42:h.hip,over=h.eaves||.6;thatch(s,L,D,high,rise,{hip:hips,over,snow,tone:h.reed||reed,moss:.35})
    if(Array.isArray(hips))hips.forEach((v,i)=>{if(!v){const e=i?1:-1;gable(s,e,L,D,high,rise,'log',paint);const w=D/2+over,foot=high-over*rise/(D/2)*.8,u=e*(L/2+over);for(const g of [-1,1]){const q=[[u,foot-.2,g*w],[u,foot+.08,g*w],[u,high+rise+.05,0],[u,high+rise-.3,0]],r=[[u,foot-.2,g*w],[u,high+rise-.3,0],[e*L/2,high+rise-.3,0],[e*L/2,foot-.2,g*w]];if(e*g>0){q.reverse();r.reverse()}s.quad(...q,h.reed||0x877f70,.7);s.quad(...r,dark,1.4)}}})
    if(h.eaves)for(const e of [-1,1])for(const g of [-1,1])s.box(colours.oldLog,e*(l/2+h.eaves-.3),high/2-.35,g*(d/2+h.eaves-.35),.15,high+.4,.15)
  }else if(h.roof==='board')boards(s,L,D,high,rise,{snow})
  else{gabled(s,L,D,high,rise,{kind:h.roof,tone:h.tone||shingleTone,over:h.posts?1.5:h.edge?.8:.5,snow,edge:h.edge});if(!h.shelter)for(const e of [-1,1])gable(s,e,L,D,high,rise,h.gables||kindOf(e>0?'e':'w'),h.gables?colours.log:paint)}
  if(h.posts)for(let u=-l/2+.4;u<=l/2-.3;u+=(l-.8)/8)s.box(colours.oldLog,u,high/2-.45,d/2+1.2,.18,high-.7,.18)
  if(h.porch){const w=d/2+1.05;s.box(colours.board,0,.02,d/2+.6,l-.3,.12,1.2);for(let u=-l/2+.4;u<=l/2-.3;u+=(l-.8)/Math.max(2,Math.round(l/2.6)))s.box(colours.oldLog,u,h.h/2-.15,w,.16,h.h-.3,.16)}
  for(const q of h.chimneys||[]){s.box(h.stack||(h.roof?0xa8583f:0xd8d2c4),(q-.5)*l,high+rise+.15,d*.06,.7,1.5,.7,0,0,.95);s.box(0x6f665a,(q-.5)*l,high+rise+.92,d*.06,.82,.12,.82)}
  if(h.annex)annex(s,h,F,snow);if(h.dormer)dormer(s,h,high,snow)
  if(h.balcony){const u=(h.balcony.at-.5)*l,w=h.balcony.w,y=F+2.85;s.box(0xe9e6de,u,y,d/2+.75,w,.14,1.5);for(const [x,z,W,D2] of [[u,d/2+1.46,w,.07],[u-w/2,d/2+.75,.07,1.4],[u+w/2,d/2+.75,.07,1.4]])s.box(0xe9e6de,x,y+.55,z,W,.85,D2);for(const e of [-1,0,1])s.box(h.trim,u+e*(w/2-.2),F+1.4,d/2+1.35,.2,2.8,.2)}
}
// A small gabled porch before the front: open on posts with a lattice, or glazed.
function annex(s,h,F,snow){
  const q=h.annex,u=(q.at-.5)*h.l,z=h.d/2,c=q.paint||h.paint||colours.board,t=h.trim||0xf0ebe0,y=F+q.h
  s.box(colours.field,u,F/2-.3,z+q.d/2,q.w,F+.62,q.d,0,0,.95)
  if(q.kind==='box'){s.box(0xc9c0ae,u,F+q.h/2,z+q.d/2,q.w,q.h,q.d,0,0,.95);s.box(0x8f908c,u,y+.06,z+q.d/2,q.w+.4,.14,q.d+.5);const f=face([u-q.w/2,z+q.d],[u+q.w/2,z+q.d]);for(const [i,k] of [[.12,1],[.5,.85]])slab(s,f,q.w*i,q.w*(i+.36),F,F+2.1,.01,.05,0x9b2a22,k);plate(s,f,q.w*.56,q.w*.8,F+1.2,F+1.8,.055,colours.glass);for(const [i,k] of [[0,.5],[1,.25]])s.box(colours.stone,u,F*k-.05,z+q.d+.25+i*.35,q.w,F*k+.1,.36);return}
  if(q.kind==='glass'){
    // Low boards, then panes nearly to the roof.
    for(const [a,b,door] of [[[u-q.w/2,z],[u-q.w/2,z+q.d]],[[u-q.w/2,z+q.d],[u+q.w/2,z+q.d],1],[[u+q.w/2,z+q.d],[u+q.w/2,z]]]){
      const f=face(a,b);plate(s,f,0,f.l,F,y,0,c);plate(s,f,.12,f.l-.12,F+.95,y-.22,.02,colours.glass,1.3);const n=Math.max(2,Math.round(f.l/.7))
      for(let i=0;i<=n;i++)plate(s,f,Math.max(0,f.l*i/n-.05),Math.min(f.l,f.l*i/n+.05),F+.9,y-.18,.04,t);for(const v of [.95,1.55,q.h-.25])plate(s,f,.05,f.l-.05,F+v-.035,F+v+.035,.045,t)
      if(door){plate(s,f,f.l/2-.45,f.l/2+.45,F,F+1.95,.05,t);plate(s,f,f.l/2-.33,f.l/2+.33,F+.9,F+1.8,.06,colours.glass,1.2);slab(s,f,f.l/2-.7,f.l/2+.7,F-.3,F-.05,.02,.5,colours.stone)}
    }
  }else{
    for(const e of [-1,1])for(const v of [q.d-.12,.15])s.box(q.paint||t,u+e*(q.w/2-.1),F+q.h/2,z+v,.14,q.h,.14)
    for(const e of [-1,1]){
      s.box(t,u+e*(q.w/2-.1),F+.9,z+q.d/2,.08,.08,q.d-.3);const W=q.w/2-.75,m=u+e*(q.w/2-W/2-.1);s.box(t,m,F+.9,z+q.d-.12,W,.08,.08)
      // The lattice under the rail.
      for(let i=0;i<4;i++)for(const g of [-1,1])s.pole(t,[m-W/2+W*i/4,F+(g>0?.1:.85),z+q.d-.12],[m-W/2+W*(i+1)/4,F+(g>0?.85:.1),z+q.d-.12],.03,3)
    }
  }
  // Its own little roof, the ridge out from the house.
  const w=q.w/2+.35,v=z+q.d+.35,r=y+q.rise,tone=snow?colours.snow:h.tone||shingleTone,lip=y-.35*q.rise/(q.w/2)
  for(const e of [-1,1]){const a=[u+e*w,lip,-.4+z],b=[u+e*w,lip,v],c2=[u,r,v],d=[u,r,-.4+z-Math.min(1.6,h.d*.3)],up=([x,yy,zz])=>[x,yy-.1,zz];if(e>0){s.quad(b,a,d,c2,tone);s.quad(...[b,a,d,c2].map(up).reverse(),dark,1.4)}else{s.quad(a,b,c2,d,tone,.9);s.quad(...[a,b,c2,d].map(up).reverse(),dark,1.4)}}
  s.tri([u-q.w/2,y,z+q.d+.02],[u+q.w/2,y,z+q.d+.02],[u,r-.05,z+q.d+.02],c,.95)
  for(const e of [-1,1])s.pole(t,[u+e*w,lip,v],[u,r,v],.07,4)
}
function dormer(s,h,high,snow){
  const q=h.dormer,u=(q.at-.5)*h.l,W=q.w/2,z=h.d*.36,y=high+h.rise*.22,t=y+q.h,r=t+W*.62,back=-h.d*.05,c=h.paint||colours.board
  const f=face([u-W,z],[u+W,z]);plate(s,f,0,q.w,y-.8,t,0,c);s.tri([u-W,t,z],[u+W,t,z],[u,r,z],c,.95);hole(s,f,q.w/2,y-.5,'pane',{trim:h.trim})
  s.quad([u-W,y-.8,back],[u-W,y-.8,z],[u-W,t,z],[u-W,t,back],c,.85);s.quad([u+W,y-.8,z],[u+W,y-.8,back],[u+W,t,back],[u+W,t,z],c,.9)
  const o=W+.3,lo=t-.19,v=z+.35,tone=snow?colours.snow:h.tone||shingleTone
  s.quad([u-o,lo,back],[u-o,lo,v],[u,r+.06,v],[u,r+.06,back],tone,.9);s.quad([u+o,lo,v],[u+o,lo,back],[u,r+.06,back],[u,r+.06,v],tone,1.05);s.quad([u,r-.06,v],[u-o,lo-.12,v],[u-o,lo-.12,z],[u,r-.06,z],dark,1.4);s.quad([u-o+.6*W,lo,v],[u-o,lo,v],[u,r+.06,v],[u,r-.12,v],h.trim||c);s.quad([u+o,lo,v],[u+o-.6*W,lo,v],[u,r-.12,v],[u,r+.06,v],h.trim||c)
}
// ---- Little towers on a ridge: the chapel's (a spire and its cross) and the fire shed's (louvres and a vane). y: the ridge.
export function turret(s,u,y,w,h,spire,paint,kind='cross',snow=false){
  const needle=kind==='cross'?3:1.5
  const r=w/2,q=[[u-r,r],[u+r,r],[u+r,-r],[u-r,-r]]
  for(let i=0;i<4;i++){const f=face(q[i],q[(i+1)%4]);wall(s,q[i],q[(i+1)%4],y-1.1,y+h,'board',paint);slab(s,f,w*.28,w*.72,y+h*.42,y+h*.82,.03,.1,dark);if(kind!=='cross')for(let k=0;k<3;k++)slab(s,f,w*.28,w*.72,y+h*(.46+k*.12),y+h*(.5+k*.12),.08,.16,0xf0ebe0)}
  const x=s.x,z=s.z;s.x=x+u*s.c;s.z=z-u*s.s;pyramid(s,snow?colours.snow:kind==='cross'?0x5a5046:shingleTone,r+.28,y+h,spire);s.x=x;s.z=z
  s.pole(colours.iron,[u,y+h+spire-.3,0],[u,y+h+spire+needle,0],kind==='cross'?.055:.035,4)
  if(kind==='cross'){s.lathe(0xb08a3a,u,0,[[y+h+spire+needle-.12,.03],[y+h+spire+needle,.13],[y+h+spire+needle+.14,.03]],6);s.box(colours.iron,u,y+h+spire+needle+.45,0,.3,.05,.04);s.box(colours.iron,u,y+h+spire+needle+.42,0,.05,.6,.04)}
  else s.box(0xb7bcc0,u+.3,y+h+spire+1.25,0,.62,.3,.03)
}
// ---- Mills. The frame is the mill's middle on the ground, its sails to -w. m: a row of vabaohu-place.js mills.
export function mill(s,m,snow=false){
  const wood=0x5f5347
  if(m.kind==='dutch'){
    // Eight boarded sides that lean in, a cap with its tail beams.
    const P=(i,t,y)=>{const a=(i+.5)*Math.PI/4,r=m.r0+(m.r1-m.r0)*t;return [Math.cos(a)*r,y,Math.sin(a)*r]}
    s.lathe(colours.field,0,0,[[-.7,m.r0+.35],[.5,m.r0+.25]],8)
    for(let i=0;i<8;i++){
      const a0=P(i,0,.4),b0=P(i+1,0,.4),a1=P(i,1,m.h),b1=P(i+1,1,m.h),mix=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t)
      for(let j=0;j<7;j++)for(let k=0;k<2;k++){const lo=k/2,hi=(k+1)/2,p=j/7,q=(j+1)/7;const A=mix(mix(a0,b0,p),mix(a1,b1,p),lo),B=mix(mix(a0,b0,q),mix(a1,b1,q),lo),C=mix(mix(a0,b0,q),mix(a1,b1,q),hi),D=mix(mix(a0,b0,p),mix(a1,b1,p),hi);s.quad(B,A,D,C,0x7a7166,.74+.4*s.r())}
    }
    const f=face([-1.4,m.r0*.93],[1.4,m.r0*.93]);hole(s,f,1.4,.4,'half');const g=face([-1,m.r0*.72],[1,m.r0*.72]);hole(s,g,1,5.2,'window')
    s.lathe(snow?colours.snow:0x6b6157,0,0,[[m.h-.1,m.r1+.45],[m.h+.9,m.r1+.3],[m.h+1.9,m.r1*.62],[m.h+2.5,.12]],10)
    for(const e of [-1,1])s.pole(colours.pole,[e*m.r1,m.h+.7,1.2],[e*1.1,.7,m.r0+6.6],.13,5);s.pole(colours.pole,[0,m.h+1,2],[0,.5,m.r0+7],.16,5);s.pole(colours.pole,[-m.r1-1.3,m.h+.75,1],[m.r1+1.3,m.h+.75,1],.12,5)
    s.pole(colours.oldLog,[0,m.h+.9,0],[0,m.h+.9,-3.1],.3,8);return
  }
  if(m.foot==='cone')s.lathe(m.tone,0,0,[[-.7,m.w*.86],[0,m.w*.8],[m.up*.25,m.w*.75],[m.up*.5,m.w*.7],[m.up*.75,m.w*.65],[m.up,m.w*.6]],13,.03)
  else if(m.foot==='log')for(let y=.1,k=0;y<m.up;y+=.22,k++)for(const e of [-1,1])k%2?s.box(colours.log,e*m.w*.38,y,0,.24,.22,m.w*1.05,0,0,.8+.3*s.r()):s.box(colours.log,0,y,e*m.w*.38,m.w*1.05,.22,.24,0,0,.8+.3*s.r())
  else{for(const a of [0,Math.PI/2])s.box(colours.oldLog,0,.25,0,m.w*1.15,.4,.42,a);s.lathe(colours.field,0,0,[[-.5,m.w*.62],[.12,m.w*.55]],8,.1)}
  s.pole(colours.oldLog,[0,0,0],[0,m.up+.3,0],.32,8)
  const c=corners(m.w,m.d),top=m.up+m.h
  for(const k of 'senw')wall(s,...c[k],m.up,top,'board',wood);s.box(wood,0,m.up,0,m.w,.14,m.d,0,0,.7)
  // Its roof runs along the axle: turned a quarter, drawn, turned back.
  const [C,S]=[s.c,s.s];s.c=S;s.s=-C;boards(s,m.d,m.w,top,m.w*.36,{over:.25,snow});s.c=C;s.s=S
  const f=face(...c.s);hole(s,f,m.w*.68,m.up+.1,'half');hole(s,f,m.w*.4,m.up+m.h*.55,'hatch')
  // The stair and the tail beam that turns it.
  const z=m.d/2,run=m.up+.9;for(const e of [-1,1])s.pole(colours.pole,[m.w*.18+e*.42,m.up+.05,z+.15],[m.w*.18+e*.42,0,z+run],.06,4);for(let i=0;i<Math.round(m.up/.27);i++){const t=(i+.5)/Math.round(m.up/.27);s.box(colours.board,m.w*.18,m.up*(1-t),z+.15+(run-.15)*t,.84,.05,.2)}
  const tail=[-m.w*.1,.5,z+m.up+6.2];s.pole(colours.pole,[-m.w*.2,m.up+.3,z],tail,.13,5);for(const e of [-1,1])s.pole(colours.pole,[e*m.w*.48,m.up+m.h*.75,z-.2],tail,.06,4);s.pole(colours.pole,tail,[tail[0]-.5,-.1,tail[2]+.2],.06,4)
  s.pole(colours.oldLog,[0,top-.75,0],[0,top-.75,-m.d/2-.6],.24,8)
}
// Four sails about their hub, in the plane across the axle; to be turned about w. len: hub to tip.
export function sails(s,len,wide=len*.2){
  s.lathe(colours.oldLog,0,0,[[-.01,.01],[0,.02]],4)
  for(let k=0;k<4;k++){
    const c=Math.round(Math.cos(k*Math.PI/2)),q=Math.round(Math.sin(k*Math.PI/2)),P=(a,b,o=0)=>[c*a-q*b,q*a+c*b,-.1+o+(k%2)*.12]
    s.pole(0x7d6f5d,P(-.2,0),P(len,0),.085,4)
    const a0=len*.17,n=Math.round((len-a0)/.55);for(let i=0;i<=n;i++){const a=a0+(len-a0)*i/n;s.pole(0x8a7c69,P(a,-wide*.16,.02),P(a,wide*.84,-.16),.026,3)}
    for(const b of [.28,.56,.84])s.pole(0x8a7c69,P(a0,wide*b,.02-.18*b),P(len,wide*b,.02-.18*b),.026,3)
  }
}
// A wheel under which the water runs, about its axle along w.
export function waterwheel(s,r,w){
  for(const e of [-1,1])for(let i=0;i<16;i++){const a=i*Math.PI/8,b=a+Math.PI/8;s.pole(colours.oldLog,[Math.cos(a)*r,Math.sin(a)*r,e*w/2],[Math.cos(b)*r,Math.sin(b)*r,e*w/2],.07,4);if(i%4===0)s.pole(colours.oldLog,[0,0,e*w/2],[Math.cos(a)*r,Math.sin(a)*r,e*w/2],.06,4)}
  for(let i=0;i<16;i++){const a=(i+.5)*Math.PI/8,c=Math.cos(a),q=Math.sin(a),i0=r-.42,o=r+.12,A=[c*i0,q*i0,-w/2],B=[c*i0,q*i0,w/2],C=[c*o,q*o,w/2],D=[c*o,q*o,-w/2];s.quad(A,B,C,D,colours.board,.85);s.quad(D,C,B,A,colours.board,.7)}
  s.pole(colours.oldLog,[0,0,-w/2-1.4],[0,0,w/2+.35],.17,8,1,true)
}
// ---- The great well of a village: a forked post 11 m high, a sweep of 25 m and a rod of 15 m. The frame is at the post, the shaft towards +u.
export function sweepWell(s,{high,sweep}){
  const tilt=.17,c=Math.cos(tilt),q=Math.sin(tilt),arm=sweep*.4,P=d=>[d*c,high-.5+d*q,0]
  for(const e of [-1,1]){s.pole(colours.pole,[0,-.5,e*.42],[0,high-.9,e*.2],.24,7);s.pole(colours.pole,[0,high-1,e*.2],[0,high+.8,e*.5],.15,6);s.pole(colours.pole,[-2.6,0,e*2.2],[0,high*.45,e*.35],.12,5);s.pole(colours.pole,[2.6,0,e*2.2],[0,high*.45,e*.35],.12,5)}
  s.pole(colours.pole,P(-(sweep-arm)),P(arm),.2,7);s.pole(colours.iron,[0,high-.5,-.7],[0,high-.5,.7],.06,5)
  for(let i=0;i<3;i++)s.box(colours.field,...P(-(sweep-arm)+.7+i*.8),.8,.8,.8,i,0,.8,.3)
  const tip=P(arm);s.pole(colours.pole,tip,[tip[0],1.5,0],.045,4);s.lathe(colours.log,tip[0],0,[[1.1,.2],[1.55,.26]],8)
  for(let k=0;k<3;k++)for(let i=0;i<8;i++){const a=i*Math.PI/4+k*.4;s.box(colours.stone,tip[0]+Math.cos(a)*1.15,.18+k*.3,Math.sin(a)*1.15,.42,.32,.9,-a,0,.75+.4*s.r(),.15)}
  s.box(0x16212a,tip[0],.62,0,1.5,.02,1.5);return tip[0]
}
// ---- The village swing: the frame that stands; the part that swings (swingBoard) hangs from its axle at height `axle`.
export const axle=4.7,rope=3.95
export function swingFrame(s){
  for(const e of [-1,1]){const w=e*1.75;for(const g of [-1,1])s.pole(colours.pole,[g*1.9,-.4,w],[g*.1,axle+.45,w],.14,6);s.pole(colours.pole,[-1.2,1.9,w],[1.2,1.9,w],.09,5)}
  s.pole(colours.oldLog,[0,axle,-2.2],[0,axle,2.2],.16,8,1,true)
}
export function swingBoard(s){
  for(const e of [-1,1])for(const g of [-1,1])s.pole(colours.pole,[g*.12,0,e*1.35],[g*1.05,-rope,e*1.1],.06,5)
  s.box(colours.board,0,-rope,0,2.7,.09,2.1);for(const g of [-1,1]){s.box(colours.board,g*1.05,-rope+.48,0,.32,.07,2.1);for(const e of [-1,1])s.box(colours.oldLog,g*1.05,-rope+.24,e*.9,.1,.44,.1);s.pole(colours.pole,[g*.78,-rope+1.35,-1.18],[g*.78,-rope+1.35,1.18],.05,5)}
}
// ---- A summer kitchen of poles set against each other.
export function coneHut(s,r,h){
  s.lathe(0x6a5a48,0,0,[[0,r*.86],[h*.55,r*.42],[h*.93,.12]],11,.05)
  for(let i=0;i<30;i++){const a=i*Math.PI/15+.05*s.r();if(Math.abs(Math.atan2(Math.sin(a-1.57),Math.cos(a-1.57)))<.24)continue;const o=.35+.2*s.r();s.pole(i%3?colours.oldLog:colours.pole,[Math.cos(a)*r,-.1,Math.sin(a)*r],[-Math.cos(a)*o*.3,h+.5*s.r(),-Math.sin(a)*o*.3],.075,4,.8+.35*s.r())}
  s.quad([-.42,0,r*.93],[.42,0,r*.93],[.3,1.55,r*.62],[-.3,1.55,r*.62],dark)
}
export function boat(s,l=5){
  const at=[0,.18,.5,.82,1].map((t,i)=>{const w=[.05,.62,.8,.66,.42][i],y=[.75,.55,.5,.52,.6][i];return [t*l-l/2,w,y]})
  for(let i=1;i<at.length;i++){const [a,w,y]=at[i-1],[b,v,x]=at[i];for(const e of [-1,1]){const q=[[a,.05,e*w*.35],[b,.05,e*v*.35],[b,x,e*v],[a,y,e*w]],r=q.map(([p,k,z])=>[p,k+.04,z*.93]);if(e<0)q.reverse();else r.reverse();s.quad(...q,0x3b3631,.85+.3*s.r());s.quad(...r,colours.board,.75)}s.quad([a,.1,-w*.35],[a,.1,w*.35],[b,.1,v*.35],[b,.1,-v*.35],colours.board,.7)}
  for(const u of [-.12,.2])s.box(colours.board,u*l,.42,0,.3,.05,1.3);s.pole(colours.pole,[-l*.3,.6,.5],[l*.42,.62,.2],.035,3)
}
export function net(s,line,ground){
  s.frame();const p=[...along(line,3.2)];p.push({...p.at(-1),x:line.at(-1)[0],z:line.at(-1)[1]})
  for(const q of p){const y=ground(q.x,q.z);s.pole(colours.pole,[q.x,y-.2,q.z],[q.x,y+1.9,q.z],.05,4)}
  for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],A=ground(a.x,a.z),B=ground(b.x,b.z);s.pole(colours.pole,[a.x,A+1.75,a.z],[b.x,B+1.75,b.z],.03,3)
    for(let k=0;k<9;k++)for(const e of [-1,1]){const t=k/9,u=t+e*.16;if(u<0||u>1)continue;s.pole(0x5d6a5a,[a.x+(b.x-a.x)*t,A+(B-A)*t+1.72,a.z+(b.z-a.z)*t],[a.x+(b.x-a.x)*u,A+(B-A)*u+.3,a.z+(b.z-a.z)*u],.008,3)}}
}
// ---- Long fences, cheap. A wall of flat limestone: both its faces in courses, and its top.
export function dryWall(s,line,ground,high=1.05,snow=false){
  s.frame();const p=[...along(line,.78)];if(!p.length)return;p.push({...p.at(-1),x:line.at(-1)[0],z:line.at(-1)[1]})
  const G=p.map(q=>ground(q.x,q.z)),H=p.map(()=>high*(.88+.2*s.r()))
  for(let i=1;i<p.length;i++)for(const e of [-1,1]){
    const a=p[i-1],b=p[i],at=(q,g,h,y)=>{const o=e*(.4-.16*y/h);return [q.x-q.dz*o,g+y,q.z+q.dx*o]}
    for(let k=0;k<3;k++){const y0=k?high*k/3:-.2,y1=k===2?0:high*(k+1)/3,A=at(a,G[i-1],high,y0),B=at(b,G[i],high,y0),C=at(b,G[i],high,y1||H[i]),D=at(a,G[i-1],high,y1||H[i-1]),t=s.r(),c=t<.18?colours.moss:t<.4?0x8f897b:colours.stone;if(e>0)s.quad(A,B,C,D,c,.6+.42*s.r());else s.quad(B,A,D,C,c,.6+.42*s.r())}
    if(e>0){const t=(q,g,h,o)=>[q.x-q.dz*o,g+h,q.z+q.dx*o];s.quad(t(a,G[i-1],H[i-1],.26),t(b,G[i],H[i],.26),t(b,G[i],H[i],-.26),t(a,G[i-1],H[i-1],-.26),snow?colours.snow:colours.stone,.8+.3*s.r())}
  }
}
const both=(s,a,b,c,d,colour,k)=>{s.quad(a,b,c,d,colour,k);s.quad(d,c,b,a,colour,k*.9)}
// Pointed laths on two rails.
export function lathFence(s,line,ground,high=1.1,colour=0xa79a84,step=.2){
  s.frame();for(const q of along(line,step)){const y=ground(q.x,q.z),w=.045,h=high*(.96+.06*s.r()),a=[q.x-q.dx*w,q.z-q.dz*w],b=[q.x+q.dx*w,q.z+q.dz*w],k=.85+.25*s.r();both(s,[a[0],y+.08,a[1]],[b[0],y+.08,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]],colour,k);s.tri([a[0],y+h,a[1]],[b[0],y+h,b[1]],[q.x,y+h+.09,q.z],colour,k);s.tri([b[0],y+h,b[1]],[a[0],y+h,a[1]],[q.x,y+h+.09,q.z],colour,k)}
  rails(s,line,ground,[.32,.85],colour)
}
export function rails(s,line,ground,at=[.5,1],colour=colours.pole,step=2.8){
  s.frame();const p=[...along(line,step)];if(!p.length)return;p.push({...p.at(-1),x:line.at(-1)[0],z:line.at(-1)[1]})
  for(let i=0;i<p.length;i++){const q=p[i],y=ground(q.x,q.z);s.pole(colours.oldLog,[q.x,y-.2,q.z],[q.x,y+at.at(-1)+.14,q.z],.06,4);if(i)for(const h of at){const a=p[i-1],g=ground(a.x,a.z);both(s,[a.x,g+h-.05,a.z],[q.x,y+h-.05,q.z],[q.x,y+h+.05,q.z],[a.x,g+h+.05,a.z],colour,.85+.25*s.r())}}
}
// A tall close fence of slanting poles.
export function highFence(s,line,ground,high=1.9){
  s.frame();for(const q of along(line,.16)){const y=ground(q.x,q.z),o=1.5;s.pole(colours.pole,[q.x-q.dx*o,y,q.z-q.dz*o],[q.x+q.dx*o,y+high*(.95+.1*s.r()),q.z+q.dz*o],.045,3,.7+.45*s.r())}
  for(const q of along(line,2.2)){const y=ground(q.x,q.z);s.pole(colours.oldLog,[q.x,y-.3,q.z],[q.x,y+high+.35,q.z],.09,5)}
}
// ---- A pond: flat water in a ring of sod. top: its level.
export function pond(s,ring,top,ground,snow=false){
  s.frame();const n=ring.length,m=[0,1].map(k=>ring.reduce((a,p)=>a+p[k],0)/n),area=ring.reduce((a,p,i)=>{const q=ring[(i+1)%n];return a+p[0]*q[1]-q[0]*p[1]},0),line=area>0?ring:[...ring].reverse()
  for(let i=0;i<n;i++){
    const a=line[i],b=line[(i+1)%n],out=p=>{const d=Math.hypot(p[0]-m[0],p[1]-m[1])||1;return [p[0]+(p[0]-m[0])/d*1.5,p[1]+(p[1]-m[1])/d*1.5]},A=out(a),B=out(b),g=p=>[p[0],Math.min(top+.1,ground(p[0],p[1]))-.05,p[1]]
    s.tri([m[0],top,m[1]],[b[0],top,b[1]],[a[0],top,a[1]],snow?0xc9dbe4:0x2b4648,.94+.1*(i%2));s.quad([a[0],top-.02,a[1]],[b[0],top-.02,b[1]],[b[0],top+.12,b[1]],[a[0],top+.12,a[1]],colours.earth)
    s.quad([a[0],top+.12,a[1]],[b[0],top+.12,b[1]],g(B),g(A),snow?colours.snow:i%3?colours.sod:colours.moss,.85+.2*s.r())
  }
}
// Beds of a kitchen garden in rows.
export function beds(s,l,d,snow=false){
  const n=Math.max(2,Math.round(d/1.15));for(let i=0;i<n;i++){const w=-d/2+(i+.5)*d/n;s.box(snow?colours.snow:colours.earth,0,.06,w,l,.26,.72,0,0,.85+.2*s.r());if(!snow){const c=[0x6f9a3e,0x8bb04a,0x4f7f3a,0x9fae4a][i%4],m=Math.round(l/.7);for(let k=0;k<m;k++){const u=-l/2+(k+.5)*l/m,r=.2+.1*s.r(),h=.3+.25*s.r();for(let j=0;j<3;j++){const a=j*2.1+k,b=a+2.1;s.tri([u+Math.cos(b)*r,.18,w+Math.sin(b)*r],[u+Math.cos(a)*r,.18,w+Math.sin(a)*r],[u,.18+h,w],c,.8+.3*s.r())}}}}
}
export function table(s,l=2.3){s.box(colours.board,0,.76,0,l,.08,.85);for(const e of [-1,1]){s.box(colours.board,0,.45,e*.82,l,.07,.3);s.box(colours.oldLog,e*(l/2-.35),.38,0,.12,.72,.5);s.box(colours.oldLog,e*(l/2-.35),.38,0,.1,.08,1.9)}}
export function outhouse(s,snow=false){
  const L=1.4,D=1.4;for(const k of 'senw')wall(s,...corners(L,D)[k],0,2.05,'board');const f=face(...corners(L,D).s);plate(s,f,.25,L-.25,.05,1.85,.07,colours.door);for(const e of [-1,1])s.quad(f.P(L/2,1.3,.08),f.P(L/2+.1*(e>0?1:0),1.45+.0*(e>0),.08),f.P(L/2+e*.05,1.55,.08),f.P(L/2-.1*(e<0?1:0),1.45,.08),dark)
  s.box(snow?colours.snow:colours.board,0,2.2,0,L+.5,.08,D+.5,0,.12)
}
// ---- What stands about a block of flats of the seventies: washing, a milk stand, letter boxes and a red saloon car on bricks of its owner's hope.
export function washing(s,l=7){for(const e of [-1,1]){s.pole(0x8d9296,[e*l/2,-.2,0],[e*l/2,2.1,0],.05,5);s.box(0x8d9296,e*l/2,2.05,0,.07,.07,1.3)}for(const w of [-.5,.5])s.pole(0xe4e4e0,[-l/2,2.05,w],[l/2,2.0,w],.012,3);const c=[0xe8e6df,0xb8473d,0x5d83a8,0xe3c24f,0xe8e6df,0x7a9a60];for(let i=0;i<9;i++){const u=-l/2+.6+i*.7,w=i%2?-.5:.5,h=[.9,.5,1.1][i%3];both(s,[u,2.0-h,w],[u+.52,2.0-h,w],[u+.52,2.0,w],[u,2.0,w],c[i%6],.95)}}
export function milkStand(s){for(const x of [-.8,.8])for(const z of [-.4,.4])s.box(colours.oldLog,x,.35,z,.12,.7,.12);s.box(colours.board,0,.74,0,1.9,.08,1.1);for(const x of [-.5,0,.5]){s.lathe(0xaeb6ba,x,0,[[.78,.17],[1.2,.17],[1.3,.1],[1.42,.13]],8)}}
export function saloon(s,c=0x9e2a24){s.box(c,0,.62,0,4,.52,1.55);s.box(0x26313a,-.1,1.08,0,1.9,.46,1.38);s.box(c,-.1,1.34,0,1.75,.08,1.36);for(const x of [-1.25,1.25])for(const e of [-1,1])for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+Math.PI/4;s.tri([x,.33,e*.8],[x+Math.cos(e>0?a:b)*.33,.33+Math.sin(e>0?a:b)*.33,e*.8],[x+Math.cos(e>0?b:a)*.33,.33+Math.sin(e>0?b:a)*.33,e*.8],0x1d1d1f)}for(const e of [-1,1]){s.box(0xf2ecd0,2.01,.68,e*.55,.04,.17,.2);s.box(0xc9ccce,e*2.03,.42,0,.06,.1,1.5)}}
