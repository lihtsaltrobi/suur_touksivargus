// B2142: draws the Viru Gate (viru-gate-rules.js has the shapes and what of them is measured): the two round towers with
// their stubs, wings and the gatehouse, the ivy, the flower kiosks under the terrace, the steps and the wall of the hill. Four
// meshes, made once with the tile in steps: the limestone, the red roofs, everything small, and the ivy. In the evening the
// stone itself is lit from below and under the eaves: how much is painted into the corners' colours (their fourth number) and
// comes on with the city's lamps (litLevel), so no light of the scene is needed for it; nothing here runs in a frame.
import {T,group,litLevel} from './art.js'
import {now,onSeason} from './season.js'
import {terrain} from './streets.js'
import {grounds} from './clearings.js'
import {late} from './build-steps.js'
import {parkLamp} from './road-lamps.js'
import {pantiles} from './oldtown.js'
import {builder,middle,bar,solidOf,canvas,stoneOf,outsideSteps} from './vabaduse-art.js'
import {limestoneSteps,band,turned as turnedOn} from './vabaduse-column-art.js'
import * as R from './viru-gate-rules.js'

grounds.push(R.taken)
const AT=[925,215] // the meshes' own middle
export const M=3.7 // metres of wall on the limestone's picture
const rgb=(hex,glow=0)=>[...new T.Color(hex).toArray(),1-glow],noise=(a,b=0)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const old=rgb(0xe6d5b4),pale=rgb(0xf0e4c8),worn=rgb(0xc9b893),tile=rgb(0xc8583c),cap=rgb(0xaea387,.12),frame=rgb(0xc9bb98,.25),dark=rgb(0x2b2823),oak=rgb(0x4d3a2a),iron=rgb(0x2c2f31),gilt=rgb(0xc99a3c),slab=rgb(0x9a968c),riser=rgb(0x6d6a62),
  gravel=rgb(0xa29b8a),awning=rgb(0x8a2f3a),stripe=rgb(0xa5424c),inside=rgb(0xd8b27a,.5),wood=rgb(0x8d6a45,.1),pail=rgb(0xe8e8e2,.14),leaf=rgb(0x3f7a3a,.14),panel=rgb(0x3a3530)
const EMBER=rgb(0xffd58a,1) // a strip of lamps
const warm=(tint,glow)=>[tint[0],tint[1],tint[2],1-glow]

// ---- Lit after dark ----
// A stone that shines by its corners' fourth number: its own colour in a lamp's light.
const lamplight=[1,.66,.3],GLOW=1.15
export function uplit(m,tint=lamplight,name="b2142"){
  const was=m.onBeforeCompile,key=m.customProgramCacheKey
  m.onBeforeCompile=(s,r)=>{
    was?.call(m,s,r);s.uniforms.litLevel=litLevel
    s.fragmentShader='uniform float litLevel;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=litLevel*${GLOW.toFixed(2)}*(1.-vColor.a)*diffuseColor.rgb*vec3(${tint.map(v=>v.toFixed(2)).join(',')});`)
  }
  m.customProgramCacheKey=()=>key.call(m)+'|'+name
  return m
}
let stones=null,plant=null
// The limestone and the plain stone, for the town wall too (town-wall-art.js): no materials or programs of its own.
export function* stoneLooks(){
  if(stones)return stones
  const lime=yield* limestoneSteps();if(late())yield
  const plaster=yield* outsideSteps();if(late())yield
  return stones??=[uplit(stoneOf(lime.map)),uplit(stoneOf(plaster.map))]
}
function* looks(){const both=yield* stoneLooks();return [...both,plant??=leaves()]}

// ---- Shapes ----
const ringOf=(x,z,r,n,from=0)=>Array.from({length:n},(_,k)=>{const a=from+k/n*Math.PI*2;return [x+Math.cos(a)*r,z+Math.sin(a)*r]})
// How the evening's lamps light a wall: from the street up, and down from the strip under the eaves.
// The foot itself stays dark: the pools of the street's lamps (night.js) brighten what lies half a metre over the ground.
const FOOT=7.2,washed=(h,eaves)=>Math.max(.12,Math.min(1,(h-FOOT)/.5+.12))*Math.min(.95,.62*Math.exp(-Math.max(0,h-7)/3.2)+(eaves?.95*Math.exp(-Math.max(0,eaves-h)/1.5):0))
// A round wall between two heights, `rows` [radius, height], the texture running on round it.
function drum(W,x,z,rows,tint,eaves,n=24){
  for(let i=1;i<rows.length;i++){
    const [r0,h0]=rows[i-1],[r1,h1]=rows[i]
    for(let k=0;k<n;k++){
      const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2,m=(a+b)/2,P=(a,r,h)=>[x+Math.cos(a)*r,h,z+Math.sin(a)*r],round=Math.round(rows[0][0]*Math.PI*2/M)*M/n,t=.93+.12*noise(k,i)
      const g=[washed(h0,eaves),washed(h1,eaves)],q=[P(a,r0,h0),P(b,r0,h0),P(b,r1,h1),P(a,r1,h1)],uv=[[k*round,h0],[(k+1)*round,h0],[(k+1)*round,h1],[k*round,h1]]
        tri(W,q,[Math.cos(m),(r0-r1)/(h1-h0),Math.sin(m)],tint,t,[g[0],g[0],g[1],g[1]],uv)
    }
  }
}
// A flat shape whose corners each have a glow of their own.
const tri=(B,q,to,tint,k,glow,uv)=>B.face(q,to,tint,k,undefined,uv,glow)
// A hole in a wall as one sees it: a stone frame with a dark pane in it. at: its middle, n: the wall's outward direction.
function opening(B,at,n,h,w,t,{pane=dark,edge=.09,tint=frame,bars=0}={}){
  const u=[-n[1],n[0]],P=(s,y,o)=>[at[0]+u[0]*s+n[0]*o,y,at[1]+u[1]*s+n[1]*o],to=[n[0],0,n[1]]
  const box=(s0,s1,y0,y1,o)=>{
    B.face([P(s0,y0,o),P(s1,y0,o),P(s1,y1,o),P(s0,y1,o)],to,tint);B.face([P(s0,y1,o),P(s1,y1,o),P(s1,y1,-.05),P(s0,y1,-.05)],[0,1,0],tint)
    B.face([P(s0,y0,o),P(s0,y1,o),P(s0,y1,-.05),P(s0,y0,-.05)],[-u[0],0,-u[1]],tint,.8);B.face([P(s1,y0,o),P(s1,y1,o),P(s1,y1,-.05),P(s1,y0,-.05)],[u[0],0,u[1]],tint,.8)
    B.face([P(s0,y0,o),P(s1,y0,o),P(s1,y0,-.05),P(s0,y0,-.05)],[0,-1,0],tint,.6)
  }
  const W=w/2,e=edge;box(-W-e,-W,h,h+t,.07);box(W,W+e,h,h+t,.07);box(-W-e*1.5,W+e*1.5,h+t,h+t+e*1.4,.1);box(-W-e*1.5,W+e*1.5,h-e,h,.1)
  B.face([P(-W,h,.02),P(W,h,.02),P(W,h+t,.02),P(-W,h+t,.02)],to,pane)
  for(let i=1;i<=bars;i++){const s=-W+w*i/(bars+1);B.face([P(s-.02,h,.035),P(s+.02,h,.035),P(s+.02,h+t,.035),P(s-.02,h+t,.035)],to,iron)}
}

// ---- The towers ----
function tower(W,B,G,t){
  const {x,z,r,foot,eaves,tip,roof}=t,y=R.STREET-.5,n=24
  drum(W,x,z,[[foot+.06,y],[foot+.04,FOOT],[foot+.01,FOOT+.5],[foot,y+1.6],[r+.03,y+2.4],[r+.02,y+4.6],[r,y+7],[r-.02,y+9.4],[r-.03,eaves-1.05]],old,eaves,n)
  // The wall steps out under the roof, on a string course and a row of small corbels; the lamps lie behind them.
  drum(W,x,z,[[r+.07,eaves-1.05],[r+.07,eaves-.93]],pale,eaves,n);W.level(ringOf(x,z,r+.07,n),eaves-.93,pale)
  drum(W,x,z,[[r,eaves-.93],[r,eaves-.42],[r+.2,eaves-.3],[r+.22,eaves+.04]],pale,eaves,n)
  for(let k=0;k<n;k++){const a=(k+.5)/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);bar(B,[x+c*(r-.03),eaves-.62,z+s*(r-.03)],[x+c*(r+.21),eaves-.3,z+s*(r+.21)],.11,warm(cap,.55))}
  const lamps=ringOf(x,z,r+.3,n),in_=ringOf(x,z,r+.2,n)
  for(let k=0;k<n;k++){const l=(k+1)%n;B.face([[...lamps[k]],[...lamps[l]],[...in_[l]],[...in_[k]]].map(p=>[p[0],eaves-.02,p[1]]),[0,-1,0],EMBER)}
  // The roof: pantiles, a little flared at the eaves; a gilt ball and a vane on its rod.
  const slope=[[roof,eaves-.12],[roof-.42,eaves+.42],[.07,tip]]
  for(let i=1;i<slope.length;i++)for(let k=0;k<n;k++){
    const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2,m=(a+b)/2,[r0,h0]=slope[i-1],[r1,h1]=slope[i],P=(a,r,h)=>[x+Math.cos(a)*r,h,z+Math.sin(a)*r],u=18/n,v=i===1?0:.68,l=Math.hypot(r0-r1,h1-h0)
    G.face([P(a,r0,h0),P(b,r0,h0),P(b,r1,h1),P(a,r1,h1)],[Math.cos(m),(r0-r1)/(h1-h0),Math.sin(m)],tile,.92+.14*noise(k,i+t.x),undefined,[[k*u,v],[(k+1)*u,v],[(k+1)*u,v+l],[k*u,v+l]])
  }
  G.face([...ringOf(x,z,roof,n)].map(p=>[p[0],eaves-.12,p[1]]),[0,-1,0],worn,.45)
  turned(B,x,z,[[.13,tip-.2],[.1,tip+.05],[.03,tip+.1],[.025,tip+.62],[.11,tip+.68],[.14,tip+.8],[.1,tip+.92],[.02,tip+.98],[.018,tip+2]],gilt,6)
  const v=[Math.cos(.5),Math.sin(.5)],q=[[.03,1.5],[.62,1.5],[.5,1.66],[.62,1.82],[.03,1.82]].map(([s,h])=>[x+v[0]*s,tip+h,z+v[1]*s]);for(const o of [1,-1])B.face(q,[-v[1]*o,0,v[0]*o],gilt)
  // Loopholes at two heights and the high door towards the town, where a wooden stair once went up.
  const slit=(a,h,w=.2,t=.78)=>opening(B,[x+Math.cos(a)*(r-.02),z+Math.sin(a)*(r-.02)],[Math.cos(a),Math.sin(a)],h,w,t)
  const s=t.id==='s'?1:-1
  for(const [a,h] of [[-.42*s,17],[.55*s,17],[1.75*s,17],[-1.6*s,17],[2.75,17],[-.1*s,14],[1.35*s,12.6],[-1.15*s,12.4]])slit(a,h)
  opening(B,[x+Math.cos(t.door)*(r-.01),z+Math.sin(t.door)*(r-.01)],[Math.cos(t.door),Math.sin(t.door)],12.55,.78,2.05,{edge:.14,pane:rgb(0x2b2823,.0)})
}
const turned=(B,x,z,rows,tint,n)=>turnedOn(B,x,z,rows,tint,n)
// A stub: leaning sides of rough stone and a broken top.
function stub(W,B,{foot,top,high,niche}){
  const n=foot.length,m=middle(foot),low=R.STREET-.5
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=foot[i],b=foot[j],c=top[i],d=top[j],cut=[0,(FOOT-low)/(high[i]-low),(FOOT+.5-low)/(high[i]-low),.45,.7,1],steps=5,at=(p,q,h0,h1,f)=>[p[0]+(q[0]-p[0])*f,h0+(h1-h0)*f,p[1]+(q[1]-p[1])*f]
    const out=[(a[1]-b[1]),(b[0]-a[0])],flip=((a[0]+b[0])/2-m[0])*out[0]+((a[1]+b[1])/2-m[1])*out[1]<0?-1:1
    for(let k=0;k<steps;k++){
      const f=cut[k],g=cut[k+1],p=[at(a,c,low,high[i],f),at(b,d,low,high[j],f),at(b,d,low,high[j],g),at(a,c,low,high[i],g)],e=p.map(v=>washed(v[1],0)*1.1)
      tri(W,p,[out[0]*flip,.4,out[1]*flip],k===steps-1?worn:old,.88+.2*noise(i+k*3,a[0]),e)
    }
    if(i===niche&&foot[0][0]<906||i===niche&&foot[0][0]>909){ // the deep niche with its grate, on the side one walks past
      const P=(s,f,o)=>{const u=at(a,c,low,high[i],f),v=at(b,d,low,high[j],f),l=Math.hypot(...out);return [u[0]+(v[0]-u[0])*s+out[0]*flip/l*o,u[1]+(v[1]-u[1])*s,u[2]+(v[2]-u[2])*s+out[1]*flip/l*o]}
      const S0=.24,S1=.78,arch=[[S0,.1],[S1,.1],[S1,.5],[S1-.06,.6],[(S0+S1)/2,.66],[S0+.06,.6],[S0,.5]],wide=arch.map(([s,f])=>[s+(s-.51)*.22,f+(f-.36)*.12])
      B.face(wide.map(([s,f])=>P(s,f,.03)),[out[0]*flip,.4,out[1]*flip],worn,.8);B.face(arch.map(([s,f])=>P(s,f,.05)),[out[0]*flip,.4,out[1]*flip],rgb(0x221f1b),1)
      for(let k=1;k<6;k++){const s=S0+(S1-S0)*k/6;bar(B,P(s,.1,.07),P(s,.36,.07),.03,iron)}
      for(const f of [.17,.27,.36])bar(B,P(S0,f,.07),P(S1,f,.07),.03,iron)
    }
  }
  const h=Math.max(...high)+.1,c=middle(top);for(let i=0;i<n;i++){const j=(i+1)%n;W.face([[top[i][0],high[i],top[i][1]],[top[j][0],high[j],top[j][1]],[c[0],h-.35,c[1]]],[0,1,0],worn,.8+.2*noise(i,3))}
}
// The low iron fence round a tower's foot, in chords: [from, to].
export const fences=R.towers.flatMap(t=>{const [a,b]=t.fence,n=7,r=t.foot+.62,P=k=>{const q=a+(b-a)*k/n;return [t.x+Math.cos(q)*r,t.z+Math.sin(q)*r]};return Array.from({length:n},(_,k)=>[P(k),P(k+1)])})
function fence(B,street){
  for(const [a,b] of fences){
    const g=street(...a),k=street(...b);for(const h of [.18,.72])bar(B,[a[0],g+h,a[1]],[b[0],k+h,b[1]],.035,iron)
    for(let i=0;i<4;i++){const f=i/4,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;bar(B,[x,g-.05,z],[x,g+(i?.84:.95),z],i?.022:.05,iron)}
  }
}

// ---- The wings ----
function wing(W,B,G,w){
  const g=R.STREET,A=R.ARCH,n=10,from=w.at-A.half,to=w.at+A.half,cuts=[0,...Array.from({length:n+1},(_,i)=>from+(to-from)*(.5-.5*Math.cos(Math.PI*i/n))),w.len]
  const P=(s,h,c)=>{const p=R.on(w,s,c);return [p[0],h,p[1]]},top=s=>s<=from||s>=to?0:R.archAt(s-w.at)
  for(const side of [-1,1]){
    const c=side*w.half,to_=[-w.dz*side,0,w.dx*side]
    for(let i=1;i<cuts.length;i++){
      const s0=cuts[i-1],s1=cuts[i],mid=(s0+s1)/2,free=mid>from&&mid<to,h0=free?g+(top(s0)||A.spring):g-.5,h1=free?g+(top(s1)||A.spring):g-.5
      for(const [u,v] of free?[[0,.5],[.5,1]]:[[0,.135],[.135,.21],[.21,.45],[.45,1]]){
        const q=[P(s0,h0+(w.eaves-h0)*u,c),P(s1,h1+(w.eaves-h1)*u,c),P(s1,h1+(w.eaves-h1)*v,c),P(s0,h0+(w.eaves-h0)*v,c)];tri(W,q,to_,pale,1,q.map(p=>washed(p[1],0)*.8))
      }
    }
    // Cut stones round the arch, a keystone with a small hood over it, two windows.
    const m=9,rim=k=>{const f=-1+2*k/m,u=f*A.half;return [u,R.archAt(u*.9999)||A.spring]}
    for(let k=0;k<m;k++){
      const [u0,h0]=rim(k),[u1,h1]=rim(k+1),f=1.23,q=[P(w.at+u0,g+h0,c+side*.05),P(w.at+u1,g+h1,c+side*.05),P(w.at+u1*f,g+(h1-1)*1.15+1.02,c+side*.05),P(w.at+u0*f,g+(h0-1)*1.15+1.02,c+side*.05)]
      B.face(q,to_,warm(frame,.4),.9+.16*(k%2))
    }
    for(const u of [-1,1])for(let k=0;k<3;k++){const h=g-.1+k*(A.spring+.1)/3,H=(A.spring+.1)/3-.02,w0=A.half,w1=A.half+(k%2?.24:.36);B.face([P(w.at+u*w0,h,c+side*.05),P(w.at+u*w1,h,c+side*.05),P(w.at+u*w1,h+H,c+side*.05),P(w.at+u*w0,h+H,c+side*.05)],to_,warm(frame,k?.4:.05),.9+.1*(k%2))}
    for(const [dw,h0,h1,o] of [[.17,R.APEX-.05,R.APEX+.5,.12],[.34,R.APEX+.5,R.APEX+.6,.2]]){const q=[P(w.at-dw,g+h0,c+side*o),P(w.at+dw,g+h0,c+side*o),P(w.at+dw,g+h1,c+side*o),P(w.at-dw,g+h1,c+side*o)];B.face(q,to_,cap);B.face([q[3],q[2],P(w.at+dw,g+h1,c),P(w.at-dw,g+h1,c)],[0,1,0],cap)}
    for(const s of [w.at-.62,w.at+.62])opening(B,R.on(w,s,c),[to_[0],to_[2]],g+4.72,.34,.62,{pane:rgb(0x3a3126,.25),bars:1})
    // The eaves and the roof's slope.
    const over=w.half+.24,q=[P(-.1,w.eaves-.06,side*over),P(w.len+.1,w.eaves-.06,side*over),P(w.len+.1,w.ridge,0),P(-.1,w.ridge,0)],l=Math.hypot(over,w.ridge-w.eaves)
    G.face(q,[to_[0],1,to_[2]],tile,.98,undefined,[[0,0],[w.len+.2,0],[w.len+.2,l],[0,l]])
    B.face([P(-.1,w.eaves-.08,side*over),P(w.len+.1,w.eaves-.08,side*over),P(w.len+.1,w.eaves-.08,c),P(-.1,w.eaves-.08,c)],[0,-1,0],cap,.6)
    B.face([P(0,w.eaves-.24,c+side*.08),P(w.len,w.eaves-.24,c+side*.08),P(w.len,w.eaves-.06,c+side*.08),P(0,w.eaves-.06,c+side*.08)],to_,cap)
  }
  bar(G,P(0,w.ridge+.02,0),P(w.len,w.ridge+.02,0),.16,tile)
  // Inside the arch: its sides and the vault, warm from the lantern in it.
  for(let i=2;i<cuts.length-1;i++){const s0=cuts[i-1],s1=cuts[i],h0=g+(top(s0)||A.spring),h1=g+(top(s1)||A.spring);tri(W,[P(s0,h0,-w.half),P(s1,h1,-w.half),P(s1,h1,w.half),P(s0,h0,w.half)],[0,-1,0],old,.8,[.5,.5,.5,.5])}
  for(const u of [-1,1]){const s=w.at+u*A.half;for(const [y0,y1,e0,e1] of [[g-.5,FOOT,.06,.06],[FOOT,FOOT+.5,.06,.3],[FOOT+.5,g+A.spring,.3,.45]])tri(W,[P(s,y0,-w.half),P(s,y0,w.half),P(s,y1,w.half),P(s,y1,-w.half)],[-u*w.dx,0,-u*w.dz],old,.85,[e0,e0,e1,e1])}
  const [lx,lz]=R.on(w,w.at,0);bar(B,[lx,g+R.APEX,lz],[lx,g+R.APEX-.3,lz],.03,iron);turned(B,lx,lz,[[.05,g+R.APEX-.62],[.13,g+R.APEX-.56],[.15,g+R.APEX-.34],[.02,g+R.APEX-.26]],EMBER,6)
}

// ---- The gatehouse ----
function gatehouse(W,B,G){
  const H=R.house,ring=H.ring,m=middle(ring),n=ring.length,low=R.STREET-.5;let u=0
  const out=(p,o)=>{const l=Math.hypot(p[0]-m[0],p[1]-m[1]);return [p[0]+(p[0]-m[0])/l*o,p[1]+(p[1]-m[1])/l*o]}
  for(let i=0;i<n;i++){
    const a=ring[i],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),to=[(a[0]+b[0])/2-m[0],0,(a[1]+b[1])/2-m[1]]
    for(const [h0,h1,o0,o1,tint] of [[low,FOOT,.14,.12,old],[FOOT,FOOT+.5,.12,.1,old],[FOOT+.5,8.6,.1,.05,old],[8.6,H.band-.12,.03,0,pale],[H.band-.12,H.band+.1,.12,.12,cap],[H.band+.1,H.eaves-.4,0,0,pale],[H.eaves-.4,H.eaves,.1,.18,cap]]){
      const q=[[...out(a,o0)],[...out(b,o0)],[...out(b,o1)],[...out(a,o1)]].map((p,k)=>[p[0],k<2?h0:h1,p[1]]),e=q.map(p=>washed(p[1],0)*.6)
      tri(W,q,[to[0],.1,to[2]],tint,.95+.08*noise(i,h0),e,[[u,h0],[u+l,h0],[u+l,h1],[u,h1]])
      if(tint===cap)W.face([q[0],q[1],[...out(b,-.05)],[...out(a,-.05)]].map((p,k)=>k<2?p:[p[0],h0,p[1]]),[0,-1,0],cap,.6) // from below one would see through
      if(h0===H.band-.12)W.face([q[3],q[2],[b[0],h1,b[1]],[a[0],h1,a[1]]],[0,1,0],cap)
    }
    // The hipped roof: every length of the eaves goes up to its nearest place on the ridge.
    const near=p=>{const [x0,z0]=H.from,[x1,z1]=H.to,d=[x1-x0,z1-z0],f=Math.min(1,Math.max(0,((p[0]-x0)*d[0]+(p[1]-z0)*d[1])/(d[0]**2+d[1]**2)));return [x0+d[0]*f,z0+d[1]*f]}
    const e0=out(a,.42),e1=out(b,.42),r0=near(a),r1=near(b),t=Math.hypot(e0[0]-r0[0],e0[1]-r0[1],H.ridge-H.eaves),same=Math.hypot(r0[0]-r1[0],r0[1]-r1[1])<.05
    G.face([[e0[0],H.eaves-.05,e0[1]],[e1[0],H.eaves-.05,e1[1]],[r1[0],H.ridge,r1[1]],...same?[]:[[r0[0],H.ridge,r0[1]]]],[to[0],3,to[2]],tile,.94+.1*noise(i,9),undefined,[[u,0],[u+l,0],[u+l*(same?.5:1),t],[u,t]])
    B.face([[e0[0],H.eaves-.06,e0[1]],[e1[0],H.eaves-.06,e1[1]],[b[0],H.eaves-.02,b[1]],[a[0],H.eaves-.02,a[1]]],[0,-1,0],cap,.55)
    u+=l
  }
  // On the ridge: its tiles, a comb of iron and a short chimney.
  const [x0,z0]=H.from,[x1,z1]=H.to;bar(G,[x0,H.ridge+.03,z0],[x1,H.ridge+.03,z1],.2,tile)
  for(let k=0;k<8;k++){const f=k/8,g=(k+1)/8,P=(f,h)=>[x0+(x1-x0)*f,H.ridge+h,z0+(z1-z0)*f];bar(B,P(f,.1),P(g,.55),.025,iron);bar(B,P(f,.55),P(g,.1),.025,iron)}
  bar(B,[x0,H.ridge+.55,z0],[x1,H.ridge+.55,z1],.025,iron)
  {const ring=[[909.75,219.5],[910.45,219.5],[910.45,220.2],[909.75,220.2]];for(let i=0;i<4;i++)W.upright(ring[i],ring[(i+1)%4],[16.5,16.5],[18.9,18.9],[910.1,219.85],worn);W.level([[909.65,219.4],[910.55,219.4],[910.55,220.3],[909.65,220.3]],18.92,cap)}
  // Windows: of the upper floor under the eaves, of the middle one, small ones by the street; the blind pointed niche to the town.
  const on=(k,f)=>{const a=ring[k],b=ring[(k+1)%n],p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let v=[(b[1]-a[1])/l,-(b[0]-a[0])/l];if((p[0]-m[0])*v[0]+(p[1]-m[1])*v[1]<0)v=[-v[0],-v[1]];return [p,v]}
  const lit=rgb(0x5a4a34,.55)
  for(const [k,f,h,w,t,pane] of [[1,.5,13.2,.42,.5,lit],[3,.5,13.2,.42,.5],[5,.5,13.2,.42,.5],[9,.5,13.2,.42,.5],[13,.5,13.2,.42,.5,lit],[14,.6,13.2,.42,.5],[17,.4,13.2,.42,.5],[1,.5,10.2,.5,.8],[4,.5,10.2,.5,.8,lit],[13,.35,10.6,.5,.8],[14,.6,10.6,.5,.8,lit],[17,.4,10.2,.45,.75],[1,.5,7.3,.7,.4],[4,.3,7.5,.7,.4]]){const [p,v]=on(k,f);opening(B,p,v,h,w,t,{pane:pane??rgb(0x3a3630),bars:2})}
  {const [p,v]=on(3,.35),c=[-v[1],v[0]],P=(s,h,o)=>[p[0]+c[0]*s+v[0]*o,h,p[1]+c[1]*s+v[1]*o],arch=k=>[[-.55*k,8],[.55*k,8],[.55*k,9.9],[.3*k,10.5+.1*k],[0,10.85+.1*k],[-.3*k,10.5+.1*k],[-.55*k,9.9]]
    B.face(arch(1.25).map(([s,h])=>P(s,h,.06)),[v[0],0,v[1]],frame);B.face(arch(1).map(([s,h])=>P(s,h,.08)),[v[0],0,v[1]],worn,.62)}
  // The low door by the steps, with a lantern.
  {const [p,v]=on(15,.5);opening(B,p,v,7.02,.95,1.95,{pane:oak,edge:.16});const q=[p[0]+v[0]*.3,p[1]+v[1]*.3];turned(B,q[0]+.9,q[1],[[.06,9],[.11,9.05],[.13,9.28],[.03,9.38]],EMBER,6)}
}

// ---- The kiosks, the terrace and the steps ----
const petals=[0xd9333f,0xf2c230,0xf6f1e6,0xe87ba8,0xb14fb0,0xf08a2c,0xffffff,0xc2203a].map(c=>rgb(c,.26))
function* kiosks(W,B,street){
  const K=R.K,bay=K.len/K.bays,P=(s,d,h)=>{const p=R.kiosk(s,d);return [p[0],h,p[1]]},to=[K.dz,0,-K.dx],top=9.42
  const plane=(s0,s1,d,h0,h1,tint,k,B_=B)=>B_.face([P(s0,d,h0),P(s1,d,h0),P(s1,d,h1),P(s0,d,h1)],to,tint,k)
  // The wall over the stalls holds the terrace, with a parapet and a rail on it.
  for(let k=0;k<K.bays;k++)plane(k*bay,(k+1)*bay,0,top,10.42,pale,1,W)
  W.face([P(-.05,-.06,10.42),P(K.len+.05,-.06,10.42),P(K.len+.05,.4,10.42),P(-.05,.4,10.42)],[0,1,0],cap);plane(-.05,K.len+.05,-.06,10.3,10.42,cap)
  W.face([P(0,.34,10.1),P(K.len,.34,10.1),P(K.len,.34,10.42),P(0,.34,10.42)],[-to[0],0,-to[2]],pale)
  bar(B,P(0,.17,11.12),P(K.len,.17,11.12),.045,iron);bar(B,P(0,.17,10.78),P(K.len,.17,10.78),.025,iron)
  for(let k=0;k<=K.bays*2;k++)bar(B,P(k*bay/2,.17,10.4),P(k*bay/2,.17,11.12),.04,iron)
  W.upright(R.kiosk(K.len,0),R.kiosk(K.len,7),[6.4,8],[10.42,10.6],R.kiosk(K.len-2,3),pale)
  W.upright(R.kiosk(0,0),[913.7,217.5],[6.4,6.4],[10.42,10.42],[916,216],pale)
  yield
  for(let k=0;k<K.bays;k++){
    const s0=k*bay,s1=s0+bay,g=street(...R.kiosk(s0+bay/2,-1)),open=k!==5&&k!==11,pier=.32
    for(const [a,b] of [[s0,s0+pier/2],[s1-pier/2,s1]]){plane(a,b,0,g-.4,top,old,1,W)}
    for(const [s,o] of [[s0+pier/2,1],[s1-pier/2,-1]])W.face([P(s,0,g-.4),P(s,1.5,g-.4),P(s,1.5,top),P(s,0,top)],[K.dx*o,0,K.dz*o],old,.7)
    if(!open){ // a closed one: boarded with its shutter
      plane(s0+pier/2,s1-pier/2,.12,g-.4,top,panel);for(let i=1;i<7;i++)plane(s0+pier/2,s1-pier/2,.1,g+i*.34,g+i*.34+.03,iron)
      continue
    }
    // The stall: lit inside, shelves of flowers, a counter, and the awning over the pavement.
    plane(s0+pier/2,s1-pier/2,1.5,g-.2,top,inside);B.face([P(s0,0,top),P(s1,0,top),P(s1,1.5,top),P(s0,1.5,top)],[0,-1,0],inside,.8)
    B.level([[0,0],[1,0],[1,1.5],[0,1.5]].map(([f,d])=>R.kiosk(s0+f*bay,d)),g+.03,slab,.8)
    const a0=s0+.12,a1=s1-.12,h0=top+.16,h1=top-.42,D=1.55;for(let i=0;i<8;i++){const u=a0+(a1-a0)*i/8,v=a0+(a1-a0)*(i+1)/8,c=i%2?awning:stripe
      B.face([P(u,-.03,h0),P(v,-.03,h0),P(v,-D,h1),P(u,-D,h1)],[to[0],2,to[2]],c);B.face([P(u,-.03,h0-.03),P(v,-.03,h0-.03),P(v,-D,h1-.03),P(u,-D,h1-.03)],[0,-1,0],warm(c,.35),.7);plane(u,v,-D,h1-.2,h1,c,.9)}
    bar(B,P(s0+.5,.3,top-.12),P(s1-.5,.3,top-.12),.07,EMBER)
    // Steps of wood with pails of flowers, taller at the back.
    const f0=s0+.45,f1=s1-(k%3===1?1.5:.45);for(const [d0,d1,h] of [[-.35,.05,.62],[-.75,-.35,.38],[-1.1,-.75,.16]]){B.face([P(f0,d0,g+h),P(f1,d0,g+h),P(f1,d1,g+h),P(f0,d1,g+h)],[0,1,0],wood);plane(f0,f1,d0,g-.1,g+h,wood,.75);for(const [s,o] of [[f0,-1],[f1,1]])B.face([P(s,d0,g-.1),P(s,d1,g-.1),P(s,d1,g+h),P(s,d0,g+h)],[K.dx*o,0,K.dz*o],wood,.6)}
    const n=Math.floor((f1-f0)/.5);for(const [j,[d,h]] of [[-.15,.62],[-.55,.38],[-.93,.16]].entries())for(let i=0;i<n;i++){
      const s=f0+.21+i*(f1-f0-.42)/(n-1),[x,z]=R.kiosk(s,d),q=noise(k*31+i,j),y=g+h,tall=.2+.16*noise(i,k+j),c=petals[Math.floor(noise(k*7+Math.floor(i/2),j*3)*petals.length)]
      turned(B,x,z,[[.1,y],[.13,y+.24]],pail,5);turned(B,x,z,[[.12,y+.22],[.17,y+.22+tall*.6]],leaf,5);turned(B,x,z,[[.15,y+.2+tall*.6],[.23+.04*q,y+.3+tall*.8],[.13,y+.38+tall],[0,y+.4+tall]],c,6)
    }
    for(const [d,h] of [[1.3,1.2],[1.3,1.75]]){B.face([P(s0+.3,d-.2,g+h),P(s1-.3,d-.2,g+h),P(s1-.3,d+.18,g+h),P(s0+.3,d+.18,g+h)],[0,1,0],wood);for(let i=0;i<7;i++){const [x,z]=R.kiosk(s0+.6+i*(bay-1.2)/6,d);turned(B,x,z,[[.07,g+h],[.09,g+h+.14],[.19,g+h+.25],[0,g+h+.37]],petals[(i*3+k)%petals.length],5)}}
    if(late())yield
  }
  // Slabs before the stalls and at the gatehouse's foot, where the map has grass; the stalls light theirs.
  for(let k=0;k<K.bays*2;k++){const a=k*bay/2,b=a+bay/2,shut=k>>1===5||k>>1===11,q=[[a,.05],[b,.05],[b,-1.75],[a,-1.75]].map(([s,d])=>{const [x,z]=R.kiosk(s,d);return [x,street(x,z)+.045,z]});B.face(q,[0,1,0],slab,.86+.1*noise(k,3),undefined,undefined,shut?undefined:[.55,.55,.25,.25])}
  for(const q of [[[908.6,212.6],[911.8,212.6],[911.8,214.6],[908.6,214.6]],[[910.6,214.6],[911.8,214.6],[911.8,215.2],[910.6,215.2]]])B.face(q.map(([x,z])=>[x,street(x,z)+.03,z]),[0,1,0],slab,.9)
  // The terrace, of gravel and slabs along its edge.
  for(const [i,d] of R.decks.entries())B.level(d,i?10.135:10.13,gravel)
  for(let k=0;k<32;k++){const a=K.len*k/32,b=K.len*(k+1)/32;B.level([[a,.4],[b-.02,.4],[b-.02,2.2],[a,2.2]].map(([s,d])=>R.kiosk(s,d)),10.15,slab,.92+.14*noise(k))}
}
function steps(W,B){
  const drop=2.6
  for(const f of R.flights){
    const r=(f.hb-f.ha)/f.steps,l=f.len/f.steps,P=(s,c)=>[f.a[0]+f.dx*s-f.dz*c,f.a[1]+f.dz*s+f.dx*c]
    for(let k=0;k<f.steps;k++){
      const h=f.ha+r*(k+1),s=l*k,e=k===f.steps-1?l:l+.01
      B.level([P(s,-f.half),P(s+e,-f.half),P(s+e,f.half),P(s,f.half)],h,slab,.94+.12*noise(k,f.steps));B.upright(P(s,-f.half),P(s,f.half),[h-r-.05,h-r-.05],[h,h],P(s+1,0),riser)
      for(const c of [-1,1])W.upright(P(s,c*f.half),P(s+l,c*f.half),[h-drop,h-drop],[h,h],P(s,0),old)
    }
  }
  const {landing:L,LANDING:h}=R,m=middle(L);B.level(L,h,slab);L.forEach((a,i)=>{const b=L[(i+1)%L.length];W.upright(a,b,[h-drop,h-drop],[h,h],m,old)})
}
function walls(W,B,street){
  for(const p of R.parapets)coped(W,B,p.a,p.b,.3,[p.a,p.b].map(q=>Math.min(6.4,street(...q)-.4)),p.top)
  const l=R.hill.line;for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3)
    for(let k=0;k<n;k++){const P=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],p=P(k/n),q=P((k+1)/n),g=hillFoot(street,p,q);coped(W,B,p,q,R.hill.thick,g.map(v=>v-.6),g.map(v=>v+R.hill.high))}
  }
}
// The street before the hill's wall at both ends of a piece of it.
export const hillFoot=(street,p,q)=>[p,q].map(v=>street(v[0]-1.4,v[1]-.65))
function coped(W,B,a,b,thick,low,top){
  const r=band(a,b,thick),m=middle(r),c=band(a,b,thick+.12),H=[0,1,1,0]
  r.forEach((p,i)=>{const j=(i+1)%4;W.upright(p,r[j],[low[H[i]],low[H[j]]],[top[H[i]]-.1,top[H[j]]-.1],m,pale);B.upright(c[i],c[j],[top[H[i]]-.12,top[H[j]]-.12],[top[H[i]],top[H[j]]],m,cap,.9)})
  B.face(c.map((p,i)=>[p[0],top[H[i]],p[1]]),[0,1,0],cap)
}

// ---- The ivy ----
// Cards of leaves on the stone, thick below and thinner above; green, red in the autumn, in winter only the stems.
const green={spring:0x86b04a,summer:0x5d9440,autumn:0xb8452e,winter:0x5e5042}
function leaves(){
  const map=canvas(256,(g,rnd)=>{
    g.clearRect(0,0,256,256);g.fillStyle='#cfcfcf';g.fillRect(0,0,14,14) // (the stems')
    for(let i=0;i<46;i++){
      const x=22+rnd()*212,y=22+rnd()*212,r=15+rnd()*11,a=rnd()*6.3,v=165+rnd()*90|0;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${v},${v},${v*.9|0})`
      g.beginPath();g.moveTo(0,-r);g.lineTo(r*.42,-r*.4);g.lineTo(r,-r*.25);g.lineTo(r*.62,r*.3);g.lineTo(0,r*.85);g.lineTo(-r*.62,r*.3);g.lineTo(-r,-r*.25);g.lineTo(-r*.42,-r*.4);g.fill();g.restore()
    }
  })
  const m=new T.MeshStandardMaterial({map,alphaTest:.45,side:T.DoubleSide,roughness:.85,color:green[now.season]??green.summer})
  onSeason(s=>m.color.set(green[s]??green.summer));return m
}
export function ivy(){
  const pos=[],nor=[],uv=[],index=[];let bare=0
  const list=R.towers.flatMap(t=>{
    const [a0,a1,high]=t.ivy,out=[],n=Math.round((a1-a0)*t.r/.42),m=Math.round(high/.42)
    for(let i=0;i<n;i++){const f=(i+.5)/n,edge=Math.sin(Math.PI*f),reach=high*(.42+.58*edge)*(.72+.34*noise(i,t.x));for(let j=0;j<m;j++){const h=(j+noise(i,j)*.7)*.42;if(h<reach&&noise(j,i+t.z)>.12*h/high)out.push([t,a0+(a1-a0)*(f+(noise(i+j*3,1)-.5)/n),h,noise(i,j+5)])}}
    return out
  })
  // The stems, first in the list: from the foot up, wandering and thinner towards the top, each with a branch or two.
  for(const t of R.towers){
    const [a0,a1,high]=t.ivy,n=Math.round((a1-a0)*t.r/.5)
    const stem=(a,h,to,w,seed)=>{for(let k=0;h<to&&k<30;k++){const l=.45+.3*noise(seed,k),b=a+(noise(seed+k,7)-.5)*.16,u=w*(1-.6*h/high),o=q=>(q<2?t.foot:t.r)+.05,base=pos.length/3
      for(const [q,y,s] of [[a,h,-1],[a,h,1],[b,h+l,1],[b,h+l,-1]]){const r=o(y),x=Math.cos(q),z=Math.sin(q);pos.push(t.x+x*r-z*s*u-AT[0],R.STREET+y,t.z+z*r+x*s*u-AT[1]);nor.push(x,0,z);uv.push(.02,.98)}
      index.push(base,base+2,base+1,base,base+3,base+2);if(w>.03&&noise(k,seed)>.55)stem(b,h+l,Math.min(to,h+2.4),w*.5,seed+k*13+1);a=b;h+=l}}
    for(let i=0;i<n;i++){const f=(i+.5)/n;stem(a0+(a1-a0)*f,-.2,high*(.4+.5*Math.sin(Math.PI*f)),.045,i*17+t.x)}
  }
  bare=index.length
  for(const [t,a,h,q] of list){
    const r=(h<1.6?t.foot+.03:t.r+.04)+.05+.16*q,c=Math.cos(a),s=Math.sin(a),x=t.x+c*r-AT[0],z=t.z+s*r-AT[1],y=R.STREET+h+.2,w=.36+.12*q,tilt=.1+.18*noise(q,2),roll=(q-.5)*1.2,base=pos.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const U=(u*Math.cos(roll)-v*Math.sin(roll))*w,V=(u*Math.sin(roll)+v*Math.cos(roll))*w;pos.push(x-s*U-c*V*tilt,y+V,z+c*U-s*V*tilt);const l=Math.hypot(1,.5);nor.push(c/l,.5/l,s/l);uv.push((u+1)/2,(v+1)/2)}
    index.push(base,base+2,base+1,base,base+3,base+2)
  }
  const g=new T.BufferGeometry();for(const [name,a,k] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(new Float32Array(a),k));g.setIndex(index);g.userData.bare=bare;return g
}

// ---- What stands in the way ----
const lineSolid=(line,h,base)=>({line:[...line,line[0]],h,...(base!=null&&{base}),minX:Math.min(...line.map(q=>q[0])),maxX:Math.max(...line.map(q=>q[0])),minZ:Math.min(...line.map(q=>q[1])),maxZ:Math.max(...line.map(q=>q[1]))})
const boxOf=(q,top,more)=>{const [a,b,c]=q,l=Math.hypot(c[0]-b[0],c[1]-b[1]);return solidOf(a,b,[(c[0]-b[0])/l,(c[1]-b[1])/l],l,top,more)}
export function barriers(street){
  const solids=[],D=R.datum
  for(const t of R.towers)solids.push(lineSolid(ringOf(t.x,t.z,t.foot,16),t.eaves+1.5-D))
  for(const s of R.stubs)solids.push(lineSolid(s.foot,Math.min(...s.high)-D))
  for(const w of R.wings){
    const q=(s0,s1)=>[R.on(w,s0,-w.half),R.on(w,s1,-w.half),R.on(w,s1,w.half),R.on(w,s0,w.half)],a=w.at-R.ARCH.half,b=w.at+R.ARCH.half
    solids.push(boxOf(q(0,a),w.ridge-.4),boxOf(q(b,w.len),w.ridge-.4),boxOf(q(a,b),w.ridge-.4,{base:R.STREET+2.75-D}))
  }
  solids.push(lineSolid(R.house.ring,R.house.eaves+1.5-D))
  for(const [a,b] of fences)solids.push(boxOf(band(a,b,.12),Math.max(street(...a),street(...b))+.85))
  const K=R.K,bay=K.len/K.bays,q=(s0,s1,d0,d1)=>[R.kiosk(s0,d0),R.kiosk(s1,d0),R.kiosk(s1,d1),R.kiosk(s0,d1)]
  for(let k=0;k<K.bays;k++){
    const g=street(...R.kiosk((k+.5)*bay,-1.6));solids.push(boxOf(q(k*bay,(k+1)*bay,0,.34),10.42),boxOf(q(k*bay,(k+1)*bay,.34,K.deep),10.1),boxOf(q(k*bay,(k+1)*bay,.1,.24),11.12))
    if(k!==5&&k!==11)solids.push(boxOf(q(k*bay+.45,(k+1)*bay-(k%3===1?1.5:.45),-1.12,0),g+.75))
  }
  for(const p of R.parapets)solids.push(boxOf(band(p.a,p.b,.3),Math.max(...p.top)))
  const l=R.hill.line;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6);for(let k=0;k<n;k++){const P=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],p=P(k/n),r=P((k+1)/n);solids.push(boxOf(band(p,r,R.hill.thick),Math.max(...hillFoot(street,p,r))+R.hill.high))}}
  return solids
}

// Two lanterns on the street's far side: before the kiosks their light would climb the terrace.
export const posts=[[943.2,194.6],[970.8,192.3]]

// ---- On the tile ----
export const holds=t=>t.x===R.tile.x&&t.z===R.tile.z&&!!t.grid
export function* viruGate(t){
  if(!holds(t))return
  const street=(x,z)=>terrain(t,x,z)+R.datum;for(const [x,z] of posts){const y=street(x,z)-R.datum;parkLamp(group(t.g,x,y,z));t.solids.push({x,z,w:.24,d:.24,h:y+3.9});t.lamps?.push([x,y+3.7,z,0,.2])}
  const W=builder(M,AT),B=builder(4,AT),G=builder(3,AT)
  for(const q of R.towers){tower(W,B,G,q);yield}
  for(const s of R.stubs){stub(W,B,s);if(late())yield}
  for(const w of R.wings){wing(W,B,G,w);if(late())yield}
  yield;gatehouse(W,B,G);if(late())yield;fence(B,street);yield
  yield* kiosks(W,B,street);yield;steps(W,B);if(late())yield;walls(W,B,street);yield
  const g=group(t.g,AT[0],-R.datum,AT[1]),[stone,small,leaf_]=yield* looks();yield
  const parts=[yield* W.meshing(stone,'Viru värava müürid',4),yield* B.meshing(small,'Viru värava pisiasjad',4),yield* G.meshing(yield* pantiles(),'Viru värava katused')];yield
  for(const m of parts)m.castShadow=m.receiveShadow=true
  const plant=new T.Mesh(ivy(),leaf_),all=plant.geometry.index.count;plant.name='Viru värava luuderohi';plant.userData.tileGeometry=true;plant.receiveShadow=true
  plant.onBeforeRender=()=>plant.geometry.setDrawRange(0,now.season==='winter'?plant.geometry.userData.bare:all)
  plant.geometry.setDrawRange(0,now.season==='winter'?plant.geometry.userData.bare:all)
  g.add(...parts,plant);if(late())yield;t.solids.push(...barriers(street))
}
