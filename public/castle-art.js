// B2276: Kuressaare castle drawn from castle-rules.js into the Sheet of island-art.js: one mesh with the tile's other sights. The ground of the
// passage and the yard is paved over the tile's own; lamps are lit boxes as elsewhere.
import * as F from './old-farm-kit.js'
import {castle as C,bowl,benches,cannons,leaves,inCastle,gateU,floorOf} from './castle-rules.js'

const lime=0xcfc4a6,pale=0xddd4ba,grey=0xbcb092,warm=0xc4b48c,tile=0xa9543b,oldTile=0x8a4a38,dark=0x26272a,iron=0x33302d,oak=0x4a3524,wood=0x6e3a2b,cobble=0x8f897c,slabs=0xb6ad98
const G=C.gate,Y=C.yard,L=C.l/2,D=C.d/2
// A stretch of wall from a to b, its outside to the right: P(d along, y, out).
const face=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;return {l,a:Math.atan2(-z,x),P:(d,y,o=0)=>[a[0]+x*d-z*o,y,a[1]+z*d+x*o]}}
const flat=(s,f,d0,d1,y0,y1,colour,k=1,o=0)=>s.quad(f.P(d0,y0,o),f.P(d1,y0,o),f.P(d1,y1,o),f.P(d0,y1,o),colour,k)
const ring=(u0,u1,v0,v1)=>({s:face([u0,v1],[u1,v1]),e:face([u1,v1],[u1,v0]),n:face([u1,v0],[u0,v0]),w:face([u0,v0],[u0,v1])})
// Limestone blocks: the wall flat, its blocks of other tones a finger's width before it. free(d, y): no stone there.
function stones(s,f,d0,d1,y0,y1,{k=1,every=5,free=()=>true}={}){
  const n=Math.round((d1-d0)*(y1-y0)/every),tones=[pale,grey,warm,pale]
  for(let i=0;i<n;i++){const w=.6+s.r()*.8,d=d0+.1+s.r()*Math.max(0,d1-d0-w-.2),y=y0+Math.floor(s.r()*((y1-y0)/.5-1))*.5;if(d+w>d1||!free(d,y)||!free(d+w,y+.45))continue;flat(s,f,d+.03,d+w,y+.03,y+.46,tones[Math.floor(s.r()*4)],k*(.93+.1*s.r()),.012+.02*s.r())}
}
function window_(s,f,d,y,w,h,o=.02){flat(s,f,d-w/2-.16,d+w/2+.16,y-.16,y+h+.18,pale,1.06,o+.02);flat(s,f,d-w/2,d+w/2,y,y+h,dark,1,o+.045);if(w>.5){flat(s,f,d-.03,d+.03,y,y+h,pale,.9,o+.11);flat(s,f,d-w/2,d+w/2,y+h*.5-.03,y+h*.5+.03,pale,.9,o+.11)}}
// A pointed window with a mullion and two small lights under its point, as the three of the yard.
function gothic(s,f,d,y,w,h){
  const top=y+h,sp=y+h*.66,half=(r,o,c,k)=>{const q=[];for(let i=0;i<=5;i++){const t=i/5*Math.PI/3;q.push([r*(2*Math.cos(t)-1),sp+(top-sp)*(r/(w/2))*Math.sin(t)/.866])}
    flat(s,f,d-r,d+r,y-(r>w/2?.16:0),sp,c,k,o);for(let i=0;i<5;i++)s.quad(f.P(d-q[i][0],q[i][1],o),f.P(d+q[i][0],q[i][1],o),f.P(d+q[i+1][0],q[i+1][1],o),f.P(d-q[i+1][0],q[i+1][1],o),c,k)}
  half(w/2+.18,.03,pale,1.06);half(w/2,.05,dark,1)
  flat(s,f,d-.05,d+.05,y,sp+.25,pale,.95,.12);for(const e of [-1,1]){const u=d+e*w*.25;s.quad(f.P(u-w*.22,sp,.12),f.P(u-w*.15,sp-.06,.12),f.P(u+.02,sp+.34,.12),f.P(u-.04,sp+.42,.12),pale,.95);s.quad(f.P(u+w*.15,sp-.06,.12),f.P(u+w*.22,sp,.12),f.P(u+.04,sp+.42,.12),f.P(u-.02,sp+.34,.12),pale,.95)}
  flat(s,f,d-.16,d+.16,top-.62,top-.34,pale,.95,.12)
}
const arch=(n=8)=>Array.from({length:n+1},(_,i)=>{const t=Math.PI*i/n,m=(G.u1-G.u0)/2;return [gateU-Math.cos(t)*m,Math.sin(t)]}) // [u, 0..1 of the way from the spring to the top]
function lantern(s,u,y,v,e){s.box(iron,u,y+.1,v-e*.18,.05,.05,.36);s.box(iron,u,y+.42,v,.3,.06,.3);s.box(iron,u,y-.02,v,.2,.05,.2);for(const a of [-.1,.1])for(const b of [-.1,.1])s.box(iron,u+a,y+.2,v+b,.025,.4,.025)}
// The windows with light behind them in the evening: [u, y, v, along u, high, along v], between the dark glass and its bars (window_, gothic above).
export const litPanes=[...[5.4,13.6,-11].map(u=>[u,11.15,-D-.085,.73,1.48,.02]),...[2.1,4.6,7.1].map(d=>[Y.u0+.075,7.28,Y.v1-d,.02,2.1,1.1])]
export const lanterns=[[G.u0-.95,2.7,-D-.34,-1],[G.u1+.95,2.7,-D-.34,-1],[Y.u0+.9,2.9,Y.v0+.34,1],[Y.u1-.9,2.9,Y.v1-.34,-1]] // u, y over the passage's floor, v, out

export function castle(s,ground,up,base,snow){
  const roof=snow?F.colours.snow:tile,roof2=snow?F.colours.snow:oldTile,H=C.h,out=ring(-L,L,-D,D),yard={w:face([Y.u0,Y.v1],[Y.u0,Y.v0]),n:face([Y.u0,Y.v0],[Y.u1,Y.v0]),e:face([Y.u1,Y.v0],[Y.u1,Y.v1]),s:face([Y.u1,Y.v1],[Y.u0,Y.v1])}
  const g0=floorOf(ground)-up,spring=g0+G.spring,top=g0+G.top,curve=arch().map(([u,k])=>[u,spring+(top-spring)*k])
  // ---- Outside: three whole walls, the front with the gate's arch, a foot of larger stones, the windows, the parapet.
  const holed=(f,d0,d1,y1)=>{ // a wall over its height with the arch left open; d0 < d1 the arch's sides along f
    flat(s,f,0,d0,-base,y1,lime);flat(s,f,d1,f.l,-base,y1,lime)
    const n=curve.length-1,at=f.P(0,0)[0]>f.P(1,0)[0]?curve.slice().reverse():curve
    for(let i=0;i<n;i++){const u=d0+(d1-d0)*Math.abs(at[i][0]-at[0][0])/(G.u1-G.u0),v=d0+(d1-d0)*Math.abs(at[i+1][0]-at[0][0])/(G.u1-G.u0);s.quad(f.P(u,at[i][1]),f.P(v,at[i+1][1]),f.P(v,y1),f.P(u,y1),lime)}
  }
  const gd=[L-G.u1,L-G.u0] // along the front, which runs from +u to -u
  for(const k of 'senw'){
    const f=out[k],gate=k==='n',clear=gate?(d,y)=>!(d>gd[0]-.5&&d<gd[1]+.5&&y<top+4.9):()=>true
    if(gate)holed(f,...gd,H);else flat(s,f,0,f.l,-base,H,lime)
    stones(s,f,0,f.l,0,H,{free:clear})
    if(gate){flat(s,f,0,gd[0],-base,.7,grey,.96,.05);flat(s,f,gd[1],f.l,-base,.7,grey,.96,.05)}else flat(s,f,0,f.l,-base,.7,grey,.96,.05)
    const gothicAt=k==='s'?[f.l-6]:k==='e'?[5.5]:[]
    for(let d=4,i=0;d<f.l-2.5;d+=4.1,i++)if(clear(d,6)){
      if(gothicAt.some(q=>Math.abs(q-d)<2.2))continue
      window_(s,f,d,6.4,i%3?.6:.8,i%3?.95:1.3);if(i%2)window_(s,f,d,10.4,.75,1.5);if(i%2===0)window_(s,f,d,2.4,.42,.42)
    }
    for(const d of gothicAt)gothic(s,f,d,6,1.1,3.4)
    // The parapet, half a metre thick, with broad merlons under tiles.
    const P0=H-.15;flat(s,f,0,f.l,P0,P0+.16,pale,1.05,.14);s.quad(f.P(0,P0+.16,.14),f.P(f.l,P0+.16,.14),f.P(f.l,P0+.16,0),f.P(0,P0+.16,0),pale,1)
    const n=Math.round(f.l/3.3),w=f.l/n
    flat(s,f,0,f.l,H,H+.75,lime,.98);s.quad(f.P(f.l,H-.2,-.5),f.P(0,H-.2,-.5),f.P(0,H+.75,-.5),f.P(f.l,H+.75,-.5),lime,.82)
    s.quad(f.P(0,H+.75,0),f.P(f.l,H+.75,0),f.P(f.l,H+.75,-.5),f.P(0,H+.75,-.5),pale,1)
    for(let i=0;i<n;i++){const d=(i+.5)*w,q=f.P(d,H+1.2,-.25);if(C.towers.some(t=>Math.abs(q[0]-t.u)<t.w/2+.4&&Math.abs(q[2]-t.v)<t.d/2+.4))continue;s.box(lime,...q,w*.64,.9,.5,f.a);s.box(roof2,...f.P(d,H+1.7,-.25),w*.68,.12,.64,f.a)}
  }
  // ---- The way in: portcullis, the arch's stones, lanterns, the two halves of the door folded back, the vault, the small door.
  {
    const f=out.n,m=(gd[0]+gd[1])/2
    for(let i=0;i<curve.length-1;i++){const [u,y]=curve[i],[u2,y2]=curve[i+1],e=q=>gateU+(q-gateU)*1.2,h=q=>spring+(q-spring)*1.2;s.quad([u2,y2,-D-.06],[u,y,-D-.06],[e(u),h(y),-D-.06],[e(u2),h(y2),-D-.06],pale,1.02-.08*(i%2))}
    for(const u of [G.u0,G.u1]){const e=u<gateU?-1:1;s.box(pale,u+e*.16,(spring+g0)/2-.15,-D-.03,.32,spring-g0+.3,.1)}
    const y0=top+.35,w=3.5,h=4.2;for(const e of [-1,1])s.box(pale,gateU+e*(w/2+.2),y0+h*.35,-D-.16,.26,h*1.2,.32)
    flat(s,f,m-w/2,m+w/2,y0,y0+h,0x201c19,1,.1);for(let i=0;i<=8;i++)s.box(iron,gateU-w/2+w*i/8,y0+h/2-.15,-D-.2,.1,h+.3,.1);for(let i=0;i<=9;i++)s.box(oak,gateU,y0+h*i/9,-D-.17,w,.12,.07)
    for(const e of [-1,1])s.pole(iron,[gateU+e*w*.34,y0+h,-D-.2],[gateU,y0+h+2.4,-D-.2],.035,4);s.pole(iron,[gateU,y0+h+2.4,-D-.2],[gateU,H-.4,-D-.2],.03,4);window_(s,f,m,y0+h+.35,.4,.55)
    for(const [u,v] of leaves){const e=u<gateU?1:-1;s.box(oak,u+e*.03,g0+spring*.5-g0*.5+.1,v,.1,G.spring+.2,1.5);for(let i=0;i<4;i++)s.box(iron,u+e*.09,g0+.35+i*.62,v,.03,.07,1.42)}
    // The walls and the vault of the passage, seen from within.
    const v0=-D,v1=Y.v0,left=face([G.u0,v1],[G.u0,v0]),right=face([G.u1,v0],[G.u1,v1]),K=.8
    for(const q of [left,right]){flat(s,q,0,q.l,-base,spring,lime,K);stones(s,q,0,q.l,g0,spring,{k:K,every:1.6})}
    for(let i=0;i<curve.length-1;i++){const [a,y]=curve[i],[b,y2]=curve[i+1];for(let n=0;n<8;n++){const p=v0+(v1-v0)*n/8,q=v0+(v1-v0)*(n+1)/8;s.quad([b,y2,p],[b,y2,q],[a,y,q],[a,y,p],[lime,grey,warm][(i*5+n*7)%3],K*(.78+.08*((i+n)%2)))}}
    const d=face([G.u0,v1],[G.u0,v0]),at=9.6;flat(s,d,at-.62,at+.62,g0,g0+2.2,pale,K,.05);flat(s,d,at-.45,at+.45,g0,g0+2.02,oak,.9,.08);s.box(iron,...d.P(at+.3,g0+1.05,.12),.05,.05,.2)
  }
  // ---- The yard's walls: the three windows on the side towards the thick tower, doors, rows of small windows, drainpipes.
  {
    const f=yard.n,a=G.u0-Y.u0,b=G.u1-Y.u0;holed(f,a,b,H);stones(s,f,0,f.l,0,H,{every:3.2,k:.97,free:(d,y)=>!(d>a-.6&&d<b+.4&&y<top+.4)})
    for(let i=0;i<curve.length-1;i++){const [u,y]=curve[i],[u2,y2]=curve[i+1],e=q=>gateU+(q-gateU)*1.14,h=q=>spring+(q-spring)*1.17;s.quad([u,y,Y.v0+.05],[u2,y2,Y.v0+.05],[e(u2),h(y2),Y.v0+.05],[e(u),h(y),Y.v0+.05],pale,1-.08*(i%2))}
    for(const k of 'wes'){const q=yard[k];flat(s,q,0,q.l,-base,H,lime,.97);stones(s,q,0,q.l,0,H,{every:3.2,k:.97})}
    const w=yard.w,door=(q,d)=>{flat(s,q,d-.75,d+.75,g0-.2,g0+2.5,pale,1,.04);flat(s,q,d-.55,d+.55,g0-.2,g0+2.25,oak,.95,.07);s.box(iron,...q.P(d+.38,g0+1.1,.1),.05,.16,.06)}
    for(const d of [2.1,4.6,7.1])gothic(s,w,d,6.2,1.15,3.3);door(w,8.6);window_(s,w,5.4,1.5,.8,1.05);for(const [d,y] of [[3.6,11.2],[5.2,11.2],[5.9,11.2],[8.9,10.6],[9.1,7]])window_(s,w,d,y,.6,1.1)
    for(const [d,y] of [[5.4,6.6],[8.6,6.6],[5.4,10.6],[9,10.6]])window_(s,yard.n,d,y,.85,1.3)
    for(const d of [2,5.4,8.8])for(const y of [5.8,10.4])window_(s,yard.e,d,y,.8,1.3);window_(s,yard.e,8.6,1.5,.8,1.05)
    door(yard.s,8.2);for(const d of [2,5.4,8.8])for(const y of [5.8,10.4])window_(s,yard.s,d,y,.8,1.3)
    for(const [u,v] of [[Y.u0+.16,Y.v0+.16],[Y.u1-.16,Y.v1-.16]])s.pole(0x8d9398,[u,g0,v],[u,H-.2,v],.07,6)
    // Cobbles with bands of slabs across, on the ground as it lies.
    const low=q=>{const o=inCastle(...q);return ground(o.x,o.z)-up+.07},pave=(u0,u1,v0,v1,c,nu,nv)=>{for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=u0+(u1-u0)*i/nu,b=u0+(u1-u0)*(i+1)/nu,p=v0+(v1-v0)*j/nv,q=v0+(v1-v0)*(j+1)/nv;s.quad([a,low([a,q]),q],[b,low([b,q]),q],[b,low([b,p]),p],[a,low([a,p]),p],c(i,j),.9+.16*s.r())}}
    const open=snow?0xe4e8ec:0,near=(a,b)=>Math.abs(a-b)<.5
    pave(Y.u0,Y.u1,Y.v0,Y.v1,(i,j)=>open||(near(i,5)||near(j,6)||i===0||i===11||j===11?slabs:cobble),12,12)
    pave(G.u0,G.u1,-D-.4,Y.v0,(i)=>i===2?slabs:cobble,4,14)
    // The bowl with flowers, two white benches.
    const o=low([bowl.u,bowl.v]);s.lathe(0x9a927f,bowl.u,bowl.v,[[o-.05,.55],[o+.14,.55],[o+.15,.3],[o+.5,.17],[o+.62,.2],[o+.82,.5],[o+.98,.64],[o+1.08,.66],[o+1.08,.54]],12)
    s.lathe(snow?F.colours.snow:0x4d6a35,bowl.u,bowl.v,[[o+1.02,.54],[o+1.16,.42],[o+1.24,.1]],9,.3);if(!snow)for(let i=0;i<9;i++){const t=i*2.4,r=.12+.035*i;s.box([0xd8475a,0xe8c04a,0xe7e2ee][i%3],bowl.u+Math.cos(t)*r,o+1.24-.1*r,bowl.v+Math.sin(t)*r,.09,.07,.09,t)}
    for(const b of benches){const y=low([b.u,b.v]),ca=Math.cos(b.a),sa=Math.sin(b.a),B=(x,h,z,W,T,Q,c=0xd9d3c4)=>s.box(c,b.u+x*ca+z*sa,y+h,b.v-x*sa+z*ca,W,T,Q,b.a);const e=b.a?-1:1;for(const z of [-.16,0,.16])B(0,.45,z,1.7,.05,.13);for(const h of [.62,.8])B(0,h,e*.24,1.7,.1,.05);for(const x of [-.7,.7]){B(x,.22,0,.07,.44,.42,iron);B(x,.62,e*.22,.07,.5,.05,iron)}}
  }
  for(const b of cannons){const q=inCastle(b.u,b.v),y=ground(q.x,q.z)-up;s.box(oak,b.u,y+.34,b.v+.1,.62,.2,1.5);for(const x of [-.42,.42])for(const z of [-.35,.6]){s.pole(oak,[b.u+x-.06,y+.22,b.v+z],[b.u+x+.06,y+.22,b.v+z],.22,8,1,true);s.pole(oak,[b.u+x+.06,y+.22,b.v+z],[b.u+x-.06,y+.22,b.v+z],.22,8,1,true)}
    s.pole(iron,[b.u,y+.6,b.v+.75],[b.u,y+.74,b.v-1.05],.15,8,1.15,true);s.pole(iron,[b.u,y+.6,b.v+.72],[b.u,y+.59,b.v+.85],.15,8,1.1,true)}
  for(const [u,y,v,e] of lanterns)lantern(s,u,g0+y,v,e)
  // ---- The roof: two slopes over each wing between the wall walk and the yard.
  {
    const o=[[-L+1.5,D-1.5],[L-1.5,D-1.5],[L-1.5,-D+1.5],[-L+1.5,-D+1.5]],e=.45,i=[[Y.u0+e,Y.v1-e],[Y.u1-e,Y.v1-e],[Y.u1-e,Y.v0+e],[Y.u0+e,Y.v0+e]],m=o.map((q,k)=>[(q[0]+i[k][0])/2,(q[1]+i[k][1])/2]),lay=(a,b,c,d,ya,yb,k)=>s.quad([a[0],ya,a[1]],[b[0],ya,b[1]],[c[0],yb,c[1]],[d[0],yb,d[1]],roof,k)
    for(let k=0;k<4;k++){const n=(k+1)%4;lay(o[k],o[n],m[n],m[k],H-.1,C.ridge,.92+.08*(k%2));lay(m[k],m[n],i[n],i[k],C.ridge,H-.05,.84+.08*(k%2));const f=face(i[n],i[k]);flat(s,f,0,f.l,H-.22,H-.03,oak,1);s.quad([i[k][0],H-.22,i[k][1]],[i[n][0],H-.22,i[n][1]],...[n,k].map(q=>{const a=[[Y.u0,Y.v1],[Y.u1,Y.v1],[Y.u1,Y.v0],[Y.u0,Y.v0]][q];return [a[0],H-.22,a[1]]}),oak,.8)}
    for(let k=0;k<4;k++){const n=(k+1)%4,q=ring(-L+.5,L-.5,-D+.5,D-.5)['senw'[k]];s.quad(q.P(0,H-.12),q.P(q.l,H-.12),q.P(q.l-1,H-.12,-1),q.P(1,H-.12,-1),snow?F.colours.snow:0x6f675a,1)}
  }
  // ---- The towers, and the wooden house on the wall beside the thick one.
  for(const t of C.towers){
    const thin=t.id==='hermann',q=ring(t.u-t.w/2,t.u+t.w/2,t.v-t.d/2,t.v+t.d/2)
    for(const k of 'senw'){
      const f=q[k],outer=k==='n'||k===(thin?'e':'w'),from=outer?-base:H-1;flat(s,f,0,f.l,Math.max(from,outer?H:from),t.h,lime,1,outer?.02:0);stones(s,f,0,f.l,H,t.h,{})
      if(thin){
        // The top stands out on small arches, with slits between.
        flat(s,f,-.35,f.l+.35,t.h-2.9,t.h,pale,1,.35);s.quad(f.P(0,t.h-3.5,0),f.P(f.l,t.h-3.5,0),f.P(f.l+.35,t.h-2.9,.35),f.P(-.35,t.h-2.9,.35),grey,.8)
        for(let d=.35;d<f.l;d+=1)flat(s,f,d,d+.45,t.h-2.7,t.h-1.9,dark,1,.37);for(let d=.2;d<f.l-.3;d+=1.3)flat(s,f,d,d+.6,t.h-.95,t.h-.25,dark,1,.37)
        for(const y of [20.5])window_(s,f,f.l/2,y,.4,1)
      }else{flat(s,f,0,f.l,t.h-5.2,t.h-4.95,pale,1.04,.1);for(const d of [f.l*.25,f.l*.72]){window_(s,f,d,t.h-2,.8,1.1);window_(s,f,d,t.h-4.3,.75,1.1)}window_(s,f,f.l*.5,18.8,.5,.8)}
    }
    const r=thin?.75:.45,a=[[t.u-t.w/2-r,t.v+t.d/2+r],[t.u+t.w/2+r,t.v+t.d/2+r],[t.u+t.w/2+r,t.v-t.d/2-r],[t.u-t.w/2-r,t.v-t.d/2-r]],y=t.h-.05
    for(let i=0;i<4;i++){const b=a[i],e=a[(i+1)%4];s.tri([b[0],y,b[1]],[e[0],y,e[1]],[t.u,y+t.spire,t.v],thin?roof:roof2,.88+.12*(i%2))}
    s.quad(...[3,2,1,0].map(i=>[a[i][0],y,a[i][1]]),oak,.8)
    s.pole(iron,[t.u,y+t.spire-.3,t.v],[t.u,y+t.spire+1.9,t.v],.05,4);s.box(0xb08a3a,t.u+.45,y+t.spire+1.5,t.v,.9,.4,.04)
  }
  {
    const u=-4.9,w=3.6,v=-D+.6,y=H+.7;s.box(wood,u,y+1.5,v,w,4.1,2.6);for(let i=0;i<9;i++)s.box(0x54291f,u-w/2+.2+i*.4,y+1.5,v-1.31,.05,4.1,.04);flat(s,out.n,L-u-w/2+.5,L-u+w/2-.5,y+2.2,y+2.9,dark,1,.74);for(const e of [-1,1])s.pole(oak,[u+e*1.4,H-1.2,-D],[u+e*1.4,y-.5,-D-.6],.1,4)
    const a=y+3.55,b=a+1.1;s.quad([u-w/2-.3,a,v-1.6],[u-w/2-.3,a,v+1.6],[u-w/2-.3,b,v+.1],[u-w/2-.3,b,v-.1],wood,.8);s.quad([u+w/2+.3,a,v+1.6],[u+w/2+.3,a,v-1.6],[u+w/2+.3,b,v-.1],[u+w/2+.3,b,v+.1],wood,.8)
    s.quad([u+w/2+.3,a,v-1.6],[u-w/2-.3,a,v-1.6],[u-w/2-.3,b,v],[u+w/2+.3,b,v],roof2,1);s.quad([u-w/2-.3,a,v+1.6],[u+w/2+.3,a,v+1.6],[u+w/2+.3,b,v],[u-w/2-.3,b,v],roof2,.9)
  }
}
