// B2104: what stands in Tallinn's zoo besides the map's own paths, houses and ponds: the fence round it, the gate, the till, the plans, and each
// enclosure's fence, sand, rocks, house and board. Every tile puts what is on it into one mesh, in short steps (build-steps.js), as the
// open air museum does (vabaohu-art.js). zoo-place.js says where, zoo.js has what lives.
import {group,sign} from './art.js'
import {floors,grounds} from './clearings.js'
import {late} from './build-steps.js'
import {solid,inside} from './shapes.js'
import {grove} from './grove.js'
import {post} from './props-rules.js'
import {now} from './season.js'
import {meshOf} from './vabaohu-art.js'
import {Sheet,along,boards} from './old-farm-kit.js'
import {rails} from './old-village-kit.js'
import * as Z from './zoo-place.js'
import {kinds,main,denAt,ledges,plan} from './zoo-rules.js'

grounds.push(Z.ground)
export const built=new Map() // tile key -> triangles, for the checks
const green=0x3d5a45,steel=0x5f6a66,wood=0x6e4a2c,stone=0x9b958a,snowy=0xf0f4f8,cream='#f6efdc',dark='#26352b'
// ---- Fences. Each draws along a line, its feet on the ground; solids go with it in pieces.
const mark=(s,p,q,h0,h1,c,ground,r=.03,n=3)=>s.pole(c,[p.x,ground(p.x,p.z)+h0,p.z],[q.x,ground(q.x,q.z)+h1,q.z],r,n)
function posts(line,step){const p=[...along(line,step)];p.push({...p.at(-1),x:line.at(-1)[0],z:line.at(-1)[1]});return p}
const draws={
  // Upright bars between posts, a rail at the foot and the top, the top leaning in: a cat's or a bear's.
  bars(s,line,ground,inward){
    s.frame();const P=posts(line,3);P.forEach((p,i)=>{const y=ground(p.x,p.z);s.pole(steel,[p.x,y-.3,p.z],[p.x,y+3.1,p.z],.055,5);s.pole(steel,[p.x,y+3.1,p.z],[p.x+inward[0]*.45,y+3.5,p.z+inward[1]*.45],.04,4);if(i){mark(s,P[i-1],p,.14,.14,steel,ground,.04,4);mark(s,P[i-1],p,1.6,1.6,steel,ground);mark(s,P[i-1],p,3.02,3.02,steel,ground,.04,4)}})
    for(const p of along(line,.24)){const y=ground(p.x,p.z);s.pole(steel,[p.x,y+.12,p.z],[p.x,y+3.04,p.z],.016,3,.9+.2*s.r())}
  },
  // Four thick pipes on short stout posts: it holds an elephant, and a child can see through.
  pipes(s,line,ground){
    s.frame();const P=posts(line,2.8);P.forEach((p,i)=>{const y=ground(p.x,p.z);s.pole(0x7b6a55,[p.x,y-.4,p.z],[p.x,y+2.1,p.z],.14,7,1,true);if(i)for(const h of [.42,.88,1.34,1.8])mark(s,P[i-1],p,h,h,0x8d9490,ground,.065,5)})
  },
  // Round timbers and boards.
  wood(s,line,ground){
    s.frame();const P=posts(line,2.6);P.forEach((p,i)=>{const y=ground(p.x,p.z);s.pole(wood,[p.x,y-.3,p.z],[p.x,y+2.1,p.z],.09,6,1,true);if(i)for(const h of [.25,.62,1.0,1.4,1.85])mark(s,P[i-1],p,h,h,0x8a6a45,ground,.045,4)})
  },
  // Fine mesh in frames, a board at the foot.
  net(s,line,ground){
    s.frame();const P=posts(line,1.8);P.forEach((p,i)=>{const y=ground(p.x,p.z);s.pole(green,[p.x,y-.2,p.z],[p.x,y+2.35,p.z],.045,4);if(!i)return;const a=P[i-1];for(const h of [.04,.14])mark(s,a,p,h,h,green,ground,.07,4);mark(s,a,p,2.3,2.3,green,ground,.04,4)
      const at=(u,h)=>{const x=a.x+(p.x-a.x)*u,z=a.z+(p.z-a.z)*u;return [x,ground(x,z)+h,z]};for(let k=-6;k<8;k++)for(const e of [1,-1]){const n=8,f=h=>(k/n+(e>0?h:2.2-h)/1.8*.75),lo=Math.max(.1,e>0?-k/n/.75*1.8:0);let h0=.12,h1=2.28;const u0=f(h0),u1=f(h1);if(Math.max(u0,u1)<=0||Math.min(u0,u1)>=1)continue;const cut=u=>h0+(h1-h0)*(u-u0)/(u1-u0),A=Math.max(0,Math.min(u0,u1)),B=Math.min(1,Math.max(u0,u1));s.pole(0x7d8a80,at(A,cut(A)),at(B,cut(B)),.006,3)}})
  }
}
const lies=(t,ring)=>ring.some(([x,z])=>Math.abs(x-t.x)<152&&Math.abs(z-t.z)<152)
floors.push(function*(t){
  if(!Z.near(t))return
  const s=new Sheet(),ground=(x,z)=>t.height(x,z),own=(x,z)=>Z.owns(t,x,z),snow=now.season==='winter'
  const add=(x,z,w,d,top,a=0,bare=false)=>t.solids.push(Object.assign(solid(x,z,w,d,top,a),{free:true,bare})) // no enclosure shuts anybody in for good (zoo.js takes them out)
  const put=(q,x=q.x,z=q.z)=>{const y=ground(x,z);s.frame(x,y,z,q.a||0);return y}
  // One straight side of a fence, the pieces of it that this tile owns.
  function* side([a,b],[c,d],step,draw,solid){
    const l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/step)),at=i=>[a+(c-a)*i/n,b+(d-b)*i/n];let run=null
    for(let i=0;i<n;i++){const p=at(i),q=at(i+1);if(own((p[0]+q[0])/2,(p[1]+q[1])/2)&&solid(p,q)){run??=[p];run[1]=q}else if(run){draw(run);run=null}if(late())yield}
    if(run)draw(run)
  }
  // ---- Round the whole: rails one can climb over; the paths go through.
  if(lies(t,Z.boundary)||Z.boundary.some(([x,z],i)=>{const [c,d]=Z.boundary[i+1]||[x,z];return Math.min(x,c)<t.x+150&&Math.max(x,c)>t.x-150&&Math.min(z,d)<t.z+150&&Math.max(z,d)>t.z-150})){
    const ways=t.ways.filter(w=>w.line.some(([x,z])=>Math.abs(x-t.x)<230&&Math.abs(z-t.z)<230))
    const open=(x,z)=>ways.some(w=>{for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[c,d]=w.line[i],l=(c-a)**2+(d-b)**2||1,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));if(Math.hypot(x-a-(c-a)*k,z-b-(d-b)*k)<w.width/2+.9)return true}return false})
    for(let i=1;i<Z.boundary.length;i++)yield* side(Z.boundary[i-1],Z.boundary[i],2.4,line=>rails(s,line,ground,[.35,.75,1.15],green,2.4),(p,q)=>{
      const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;if(open(x,z)||open(...p)||open(...q)||t.solids.some(b=>b.line&&(inside(b,x,z,.05)||inside(b,...p,.05)||inside(b,...q,.05))))return false // a house closes it by itself
      add(x,z,Math.hypot(q[0]-p[0],q[1]-p[1])+.05,.15,ground(x,z)+1.15,Math.atan2(p[1]-q[1],q[0]-p[0]));return true})
  }
  // ---- The enclosures.
  for(const q of Z.enclosures){
    if(Math.abs(q.centre.x-t.x)>150+q.r+4||Math.abs(q.centre.z-t.z)>150+q.r+4)continue
    const F=Z.fences[q.fence],turn=Math.sign(q.ring.reduce((a,[x,z],i)=>{const [c,d]=q.ring[(i+1)%q.ring.length];return a+x*d-c*z},0))
    for(let i=0;i<q.ring.length;i++){
      const a=q.ring[i],b=q.ring[(i+1)%q.ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*turn,(b[0]-a[0])/l*turn]
      yield* side(a,b,3,line=>draws[q.fence](s,line,ground,n),(p,r)=>{const x=(p[0]+r[0])/2,z=(p[1]+r[1])/2,h=Math.max(ground(...p),ground(...r),ground(x,z))+F.top;add(x,z,Math.hypot(r[0]-p[0],r[1]-p[1])+.3,.3,h,Math.atan2(p[1]-r[1],r[0]-p[0]),true);return true})
      if(late())yield
    }
    // The keeper's door, and a rail that keeps the visitors a step off.
    const e=q.edge,k=q.at(-2.2,0),a=Math.atan2(e.nx,e.nz)
    if(own(k.x,k.z)){s.frame(k.x,ground(k.x,k.z),k.z,a);for(const o of [-.06,.06])s.box(green,0,1.05,o,1.05,2.1,.04);s.box(0xd9b34a,.36,1.05,.1,.08,.18,.04);for(const u of [-.56,.56])s.box(steel,u,1.1,0,.1,2.3,.16)}
    if(q.sand){ // trodden ground: squares, those over the edge drawn in to it
      const step=2.5,C=snow?0xe3e6e8:q.sand
      for(let x=Math.floor((q.centre.x-q.r)/step)*step;x<q.centre.x+q.r;x+=step)for(let z=Math.floor((q.centre.z-q.r)/step)*step;z<q.centre.z+q.r;z+=step){
        if(!own(x+step/2,z+step/2))continue
        const c=[[x,z],[x,z+step],[x+step,z+step],[x+step,z]],isIn=c.map(p=>Z.within(q.ring,...p));if(!isIn.some(Boolean))continue
        const at=c.map((p,i)=>{if(isIn[i])return p;let best=null,least=1e9;for(let j=0;j<q.ring.length;j++){const [a,b]=q.ring[j],[c,d]=q.ring[(j+1)%q.ring.length],l=(c-a)**2+(d-b)**2,k=Math.max(0,Math.min(1,((p[0]-a)*(c-a)+(p[1]-b)*(d-b))/l)),u=a+(c-a)*k,v=b+(d-b)*k,m=Math.hypot(p[0]-u,p[1]-v);if(m<least){least=m;best=[u,v]}}return best})
        s.frame();s.quad(...at.map(([u,v])=>[u,ground(u,v)+.09,v]),C,.9+.16*s.r());if(late())yield
      }
    }
    for(const [x,z,r,h] of q.rocks)if(own(x,z)){
      const y=ground(x,z),L=ledges;s.frame(x,y,z,x%3);s.lathe(stone,0,0,[[-.8,r*1.04],[h*L[0][1],r],[h*L[0][1],r*L[1][0]],[h*L[1][1],r*L[1][0]*.97],[h*L[1][1],r*L[2][0]],[h,r*L[2][0]*.95]],11,.07)
      // Boulders half in each step's face, so that it is a hill and not a cake; none stands over the ledge above it.
      let foot=0;for(const [k,u] of L){const n=Math.round(4+r*k*1.6),high=h*u-foot;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+s.r()*.6,b=Math.min(1.5,high*1.1)*(.7+.5*s.r()),y=foot+high*.42;s.box([0x8c867b,0xa39c90,0x958d7f][i%3],Math.cos(a)*r*k*.96,y,Math.sin(a)*r*k*.96,b,Math.min(b,high*1.05),b*.9,s.r()*3,(s.r()-.5)*.35,.85+.3*s.r(),.3)}foot=h*u}
      if(snow)for(const [k,u] of L)s.lathe(snowy,0,0,[[h*u,r*k*.93],[h*u+.05,r*k*.86]],11,.05)
      for(let i=0;i<3;i++)add(x,z,r*1.72,r*.96,y+h*L[0][1],i*Math.PI/3);add(x,z,r*L[1][0]*1.6,r*L[1][0]*1.6,y+h*L[1][1],.4);add(x,z,r*L[2][0]*1.6,r*L[2][0]*1.6,y+h,.9);if(late())yield
    }
    // Its house: a back, two sides, a front round a dark doorway.
    const D=q.den
    if(own(D.x,D.z)){
      const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>ground(...denAt(q,u*D.w/2,v*D.d/2))),y=Math.min(...c),up=Math.max(...c)-y,H=D.h+up,big=Math.max(...q.kinds.map(k=>kinds[k].wide)),W=Math.min(D.w*.72,big*2+.9),tall=Math.min(D.h*.86,D.h-.25)+up*.5,wall=q.fence==='wood'?0x86613c:q.fence==='pipes'?0xa89a84:0x7d776d
      s.frame(D.x,y,D.z,D.a);s.box(wall,0,H/2-.2,-D.d/2+.1,D.w,H+.4,.2);for(const e of [-1,1]){s.box(wall,e*(D.w/2-.1),H/2-.2,0,.2,H+.4,D.d,0,0,.92);s.box(wall,e*(D.w+W)/4,H/2-.2,D.d/2-.1,(D.w-W)/2,H+.4,.2,0,0,1.05)}
      s.box(wall,0,(H+tall)/2,D.d/2-.1,W,H-tall,.2,0,0,1.05);s.box(0x14110f,0,tall/2-.1,D.d/2-.32,W,tall+.2,.04);s.box(snow?snowy:green,0,H+.06,.1,D.w+.5,.16,D.d+.7);add(D.x,D.z,D.w,D.d,y+H,D.a);if(late())yield
    }
    const trees=q.trees.filter(([x,z])=>own(x,z));if(trees.length)grove(t.g,trees.map(([x,z,k])=>[x,z,k,.8]),ground,(x,z,top)=>t.props?.push(post(x,z,.3,top)))
    // The board: who it is, in the tongue of the land and of the learned.
    const S=q.sign,k0=main(q)
    if(own(S.x,S.z)){
      const y=put(S);for(const e of [-1,1])s.box(green,e*.82,.75,-.06,.09,1.9,.09);s.box(0xf6efdc,0,1.3,0,1.8,.92,.06);s.box(green,0,1.79,0,1.9,.08,.12);t.props.push(post(S.x,S.z,.35,1.7))
      const g=group(t.g,S.x,y,S.z,S.a);sign(g,k0.name.toUpperCase(),0,1.5,.036,1.68,.34,cream,dark);sign(g,k0.latin+' · süüa kell '+q.feed,0,1.12,.036,1.6,.2,cream,'#7a4a20')
    }
    if(late())yield
  }
  // ---- By the gate.
  const G=Z.gate
  if(own(G.x,G.z)){
    const y=put(G),L=G.w;for(const e of [-1,1]){s.box(stone,e*(L/2+.1),1.9,0,.9,4.2,.9);s.box(green,e*(L/2+.1),4.1,0,1.1,.2,1.1);add(G.x+e*(L/2+.1),G.z,.9,.9,y+4.1);for(const o of [-1,1]){
      const P=(u,v,r)=>{for(let i=0;i<7;i++){const a=i*Math.PI*2/7,b=a+Math.PI*2/7,A=[e*(L/2+.1)+u,v,o*.462],B=[A[0]+Math.cos(a)*r,v+Math.sin(a)*r,A[2]],C=[A[0]+Math.cos(b)*r,v+Math.sin(b)*r,A[2]];if(o>0)s.tri(A,B,C,0xe8b04a);else s.tri(A,C,B,0xe8b04a)}};P(0,2.7,.17);for(const [u,v] of [[-.23,2.92],[-.08,3.05],[.08,3.05],[.23,2.92]])P(u,v,.075)}}
    s.box(green,0,4.5,0,L+2,.9,.34);boards(s,L+2.2,.8,4.95,.4,{over:.2,snow})
    const g=group(t.g,G.x,y,G.z);for(const e of [0,Math.PI])sign(group(g,0,4.5,0,e),e?'TALLINNA LOOMAAED':'HEAD TEED · KÄED PESTUD?',0,0,.18,e?6.2:5.4,.62,'#3d5a45','#fff1cf')
  }
  const T0=Z.till
  if(own(T0.x,T0.z)){
    const y=put(T0),w=0xc9b48a;s.box(stone,0,-.3,0,3.4,.9,2.8);s.box(w,0,1.45,-1.1,3,2.7,.12);for(const e of [-1,1]){s.box(w,e*1.44,1.45,0,.12,2.7,2.2,0,0,.93);s.box(w,e*1.15,1.45,1.1,.7,2.7,.12);s.box(0xbfdcec,e*1.51,1.75,.1,.03,.9,1.2)}
    s.box(w,0,.62,1.1,1.6,1,.12);s.box(wood,0,1.14,1.22,1.8,.07,.5);s.box(w,0,2.6,1.1,1.6,.4,.12);s.box(green,0,2.87,.2,3.7,.14,3.2);s.box(green,0,3.0,0,3.0,.12,2.4)
    add(T0.x,T0.z,3,2.4,y+2.9,T0.a);const g=group(t.g,T0.x,y,T0.z,T0.a);sign(g,'PILETID',0,2.6,1.17,1.5,.32,'#3d5a45','#fff1cf');sign(g,'Suvel 9–20 · talvel 9–18',0,.7,1.17,1.5,.22,cream,dark)
  }
  const M=Z.machine
  if(own(M.x,M.z)){const y=put(M);s.box(green,0,.85,0,.7,1.7,.5);s.box(0x1d2b33,0,1.25,.26,.46,.34,.02);s.box(0xd9b34a,.18,.85,.26,.1,.14,.03);s.box(0x14110f,-.08,.55,.26,.3,.1,.03);t.props.push(post(M.x,M.z,.4,1.7));sign(group(t.g,M.x,y,M.z,M.a),'PILET',0,1.56,.262,.6,.18,'#3d5a45','#fff1cf')}
  for(const b of Z.boards)if(own(b.x,b.z)){
    const y=put(b);for(const e of [-1,1])s.box(green,e*1.15,1.15,-.06,.13,2.5,.13);s.box(0xe6dfc9,0,1.4,0,2.2,1.35,.07);boards(s,2.6,.5,2.2,.35,{over:.22,snow});add(b.x,b.z,2.4,.3,y+2.3,b.a)
    // The plan in little: the fence, the houses of the animals, oneself.
    const P=([x,z])=>[(x-Z.centre.x)*1.9/1300,1.36-(z-2040)*1.15/1300,.05],flat=(a,b)=>s.pole(0x3d5a45,a,b,.008,3);for(let i=1;i<Z.boundary.length;i++)flat(P(Z.boundary[i-1]),P(Z.boundary[i]));for(const q of Z.enclosures){const [u,v,o]=P([q.centre.x,q.centre.z]);s.box(q.fence==='bars'?0xb0413a:0xd9902f,u,v,o,.06,.06,.02)}{const [u,v,o]=P([b.x,b.z]);s.box(0x1d62c9,u,v,o+.01,.05,.05,.03,0,.785)}
    sign(group(t.g,b.x,y,b.z,b.a),'LOOMAAIA PLAAN',0,2.02,.045,1.9,.16,'#3d5a45','#fff1cf')
  }
  const N=Z.pointer
  if(own(N.x,N.z)){const y=put(N);s.box(0x6b6e70,-.7,1.15,-.04,.07,2.3,.07);s.box(0x6b6e70,.7,1.15,-.04,.07,2.3,.07);s.box(0x6e4426,0,2,0,2.2,.56,.05);sign(group(t.g,N.x,y,N.z,N.a),'← LOOMAAED',0,2,.035,2.1,.46,'#6e4426','#ffffff');t.props.push(post(N.x,N.z,.3,1.5))}
  if(own(Z.base.x,Z.base.z)){ // the feed: crates, sacks and churns by the keepers' corner
    const B=Z.base,y=put(B);for(const [u,v,w,c] of [[0,.3,0,wood],[.75,.3,.1,0x8a6a45],[.3,.88,.05,wood]])s.box(c,u,v,w,.7,.56,.6,.1*u);s.lathe(0xaab2b4,-.8,.1,[[0,.2],[.55,.2],[.68,.12],[.8,.13]],8);s.lathe(0xc2a95a,1.55,.1,[[0,.3],[.4,.36],[.7,.2]],7,.1);add(B.x,B.z,2.6,.9,y+1.1,B.a)
  }
  if(s.at.length){built.set(t.x+','+t.z,s.triangles);yield* meshOf(s,t.g,'Loomaaed')}
  // The spots of the enclosures here are worked out now, a place at a step, not when the first animal comes.
  for(const q of Z.enclosures)if(own(q.centre.x,q.centre.z)){yield;plan(q)}
})
