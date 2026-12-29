// B2074: the plot of a luxury home, drawn from its words (plot in luxury-rules.js), metres in the home's frame; the ground goes its own
// way: under(x, z) is how high it lies there. The same words give the city its solids and tell the grass where not to grow (luxury.js).
//   clear   [x0,z0,x1,z1]                         nothing wild grows here
//   bands   [paving, x0,z0,x1,z1, step, joints]   laid in strips that follow the ground
//   ramp    [x0,z0,x1,z1]                         from the floor (z0) down to the ground
//   steps   {x, z, w, n}                          before the door
//   walls   [x0,z0,x1,z1] of `wall`, posts [x,z] with a lamp, hedges [x0,z0,x1,z1,high], beds [x0,x1,z], pines and birches
//   [x,z,size,lean], lights [x,z], wagon [x,z]: a coal wagon with a garden in it, on its rails
import {T,group,box,cyl,orb} from './art.js'
import {late} from './build-steps.js'
const PANEL=0xfff0d2,LED=0xffe3b0,paved={paving:0xbcb3a2,drive:0x8f8a82,cobble:0x857d75},green=[0x47704a,0x3d6343,0x567f4e]
const dim=(hex,k)=>new T.Color(hex).multiplyScalar(k).getHex()
export function* grounds(h,o,under,L,col){
  const put=(c,x,y,z,w,hh,d)=>box(o,c,x,y,z,w,hh,d),P=h.plot,wall=P.wall||'stone',stone=col(wall)
  for(const [kind,x0,z0,x1,z1,step,joint] of P.bands||[]){
    const x=(x0+x1)/2,line=joint==='line'?L.line:0x7b766f
    for(let z=z0;z<z1-.01;z+=step){
      const e=Math.min(z1,z+step),a=under(x,z)+.05,b=under(x,e)+.05,q=put(paved[kind],x,(a+b)/2-.13,(z+e)/2,x1-x0,.3,Math.hypot(e-z,b-a)+.02)
      q.rotation.x=Math.atan2(a-b,e-z);if(joint)put(line,x,(a+b)/2+.021,e,x1-x0,.004,.03)
    }
    if(late())yield
  }
  if(P.ramp){const [x0,z0,x1,z1]=P.ramp,x=(x0+x1)/2,b=under(x,z1)+.05,q=put(0x9b968d,x,b/2-.13,(z0+z1)/2,x1-x0,.3,Math.hypot(z1-z0,b)+.04);q.rotation.x=Math.atan2(-b,z1-z0)}
  if(P.steps){const {x,z,w,n}=P.steps,low=under(x,z+1.1);for(let i=0;i<n;i++)put(0xd3cab8,x,low*i/n-.3,z+i*.55,w+i*.9,.6,.7)}
  for(const [x0,z0,x1,z1] of P.walls||[]){
    const X=x1-x0>z1-z0,n=Math.max(1,Math.round(Math.max(x1-x0,z1-z0)/4))
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,x=X?x0+(x1-x0)*u:(x0+x1)/2,z=X?(z0+z1)/2:z0+(z1-z0)*u,w=X?(x1-x0)/n:x1-x0,d=X?z1-z0:(z1-z0)/n,m=under(x,z)
      put(stone,x,m+.35,z,w,1.4,d);put(dim(stone,1.12),x,m+1.07,z,X?w+.1:w+.1,.07,X?d+.1:d+.1)
    }
  }
  if(late())yield
  for(const [x,z] of P.posts||[]){const y=under(x,z);put(stone,x,y+.75,z,.6,1.7,.6);put(PANEL,x,y+1.72,z,.34,.24,.34);put(L.frame,x,y+1.88,z,.6,.08,.6)}
  for(const [x0,z0,x1,z1,high=1.15] of P.hedges||[]){
    const X=x1-x0>z1-z0,n=Math.max(1,Math.round(Math.max(x1-x0,z1-z0)/1.2))
    for(let i=0;i<n;i++){const u=(i+.5)/n,x=X?x0+(x1-x0)*u:(x0+x1)/2,z=X?(z0+z1)/2:z0+(z1-z0)*u;put(green[i%3],x,under(x,z)+high/2,z,X?(x1-x0)/n+.03:x1-x0,high+(i%2)*.05,X?z1-z0:(z1-z0)/n+.03)}
  }
  if(late())yield
  for(const [x0,x1,at] of P.beds||[]){
    const y=under((x0+x1)/2,at);put(0x5f4a38,(x0+x1)/2,y+.08,at,x1-x0,.26,1)
    for(let x=x0+.3;x<x1;x+=.42){const k=(x*7.3%1+1)%1,z=at-.25+k*.5,q=box(o,[0xb9a35c,0x8fa05a,0x7d5f86][Math.floor(k*3)],x,y+.45+k*.12,z,.09,.6+k*.25,.09);q.rotation.z=(k-.5)*.5;const r=box(o,0x7e9450,x+.14,y+.38,z+.1,.07,.5,.07);r.rotation.z=.3-k*.4}
    if(late())yield
  }
  for(const [x,z,s,a] of P.pines||[]){ // that lean from the sea wind
    const y=under(x,z),q=group(o,x,y,z);q.rotation.z=a;put(0xcfc6b3,x,y+.04,z,2.2*s,.14,2.2*s)
    cyl(q,0x9a5f3d,0,2.1*s,0,.26*s,4.4*s,.26*s);for(const [u,v,w,r] of [[0,4.7,0,2.1],[.9,4,.5,1.5],[-.8,3.7,-.4,1.4],[.2,5.5,-.1,1.4]])orb(q,green[Math.round(r*5)%3],u*s,v*s,w*s,r*1.25*s,r*.72*s,r*1.15*s)
  }
  for(const [x,z,s] of P.birches||[]){
    const y=under(x,z),q=group(o,x,y,z);put(0x6d665d,x,y+.05,z,1.7*s,.12,1.7*s)
    cyl(q,0xe9e6dc,0,2.6*s,0,.17*s,5.2*s,.17*s);for(let i=0;i<6;i++)box(q,0x33302c,(i%2?.06:-.06)*s,(.8+i*.7)*s,.05*s,.1*s,.05*s,.1*s)
    for(const [u,v,w,r] of [[0,5.6,0,1.5],[.5,4.6,.3,1.15],[-.55,4.4,-.2,1.1],[.1,3.7,-.5,.9]])orb(q,[0x86a94c,0x779c45,0x93b558][Math.round(r*7)%3],u*s,v*s,w*s,r*s,r*1.25*s,r*s)
  }
  if(P.wagon){
    const [x,z]=P.wagon,y=under(x,z);for(const d of [-.55,.55])put(0x6a5a50,x,y+.1,z+d,9,.1,.09);for(let u=-4.2;u<4.4;u+=.7)put(0x54483c,x+u,y+.06,z,.22,.08,1.9)
    put(0x2f3336,x,y+.62,z,3,.16,1.3);for(const u of [-.9,.9])for(const d of [-.55,.55]){const w=cyl(o,0x3b3f42,x+u,y+.42,z+d,.6,.1,.6);w.rotation.x=Math.PI/2}
    for(const [a,b,c,e] of [[0,-.78,3,.08],[0,.78,3,.08],[-1.5,0,.08,1.64],[1.5,0,.08,1.64]])put(0x8a4a2c,x+a,y+1.12,z+b,c,.9,e);put(0x4b3a2c,x,y+1.42,z,2.9,.1,1.5)
    for(let i=0;i<9;i++)orb(o,[0x8f6fa3,0x6f9150,0xa9b05e][i%3],x-1.2+i*.3,y+1.7+(i%2)*.12,z+(i%3-1)*.4,.5,.55,.5)
  }
  for(const [x,z] of P.lights||[]){const y=under(x,z);put(0x3b3530,x,y+.25,z,.12,.6,.12);put(LED,x,y+.5,z,.14,.08,.14)}
}
