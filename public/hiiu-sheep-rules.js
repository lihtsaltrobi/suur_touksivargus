// B2417: the strays of Sääretirp. Six sheep have walked out along the spit and are to be brought back into the fold by the trail. They keep away from people, run wild when
// somebody runs at them, and want to be where the others are. The server (server/hiiu-sheep.mjs) moves them, here, five times a second and only while somebody is near, so
// that everybody has the same sheep; pages draw them between what they hear. Pure.
import {headingOf} from './facing.js'
import {trail,beside,junipers,rocks} from './hiiu-spit.js'

export const names=['Ulla','Maali','Vaike','Kiki','Manni','Põikpea'] // the last one is the ram
export const ram=5,many=names.length
const P=1752,at=beside(P,10.2),way=trail.place(P)
// The fold: round, its gate towards the end of the spit. gate: half its width; wings: fences that lead into it, [x0, z0, x1, z1].
export const fold={x:at[0],z:at[1],r:6.5,gate:2.3,dx:way.dx,dz:way.dz}
const F=fold,to=(u,v)=>[F.x+F.dx*u-F.dz*v,F.z+F.dz*u+F.dx*v] // u towards the end of the spit, v to the right of the trail
export const door=to(F.r,0),half=Math.asin(F.gate/F.r)
export const wings=[-1,1].map(s=>[...to(Math.cos(half)*F.r,s*F.gate),...to(Math.cos(half)*F.r+6,s*(F.gate+4.6))])
// The fence in straight pieces [x0, z0, x1, z1], the gate left open.
export const panels=(()=>{const n=9,o=[];for(let i=0;i<n;i++){const a=half+(2*Math.PI-2*half)*i/n,b=half+(2*Math.PI-2*half)*(i+1)/n;o.push([...to(Math.cos(a)*F.r,Math.sin(a)*F.r),...to(Math.cos(b)*F.r,Math.sin(b)*F.r)])}return [...o,...wings]})()
export const shut=[...to(Math.cos(half)*F.r,-F.gate),...to(Math.cos(half)*F.r,F.gate)]
export const clear=[[F.x,F.z,F.r+1.5],[...to(F.r+4,0),7].flat()] // free of junipers and boulders: [x, z, r]
export const sign=(()=>{const [x,z]=to(1,-F.r-.9);return {x,z,a:headingOf(-F.dz,F.dx)}})()
// Where they are found, along the trail and beside it.
export const found=[[1917,6],[1923,-3],[1928,9],[1912,1],[1935,3],[1959,-6]]
export const middle=beside(1860,4),hear=330 // who is so near hears of them
// How far down to the water on the left and out to the grass on the right they go, by metres along the trail.
const left=[[1690,-26],[1900,-25],[1955,-23],[1990,-18],[2025,-18],[2060,-20],[2100,-22],[2160,-26],[2260,-28]],right=34,ends=[1700,2230]
export function edge(d){let i=1;while(i<left.length-1&&left[i][0]<d)i++;const [a,b]=left[i-1],[c,e]=left[i];return b+(e-b)*Math.max(0,Math.min(1,(d-a)/(c-a)))}
const near=(x,z)=>{const q=trail.near(x,z);return q.at>ends[0]-40&&q.at<ends[1]+40&&q.d<48}
export const bumps=[...junipers.filter(q=>q[2]>1).map(([x,z,,w])=>[x,z,Math.min(.6,w*.55)+.35]),...rocks.filter(q=>q[2]>.7).map(([x,z,w])=>[x,z,w*.42+.35])]
  .filter(([x,z])=>near(x,z)&&!clear.some(([a,b,r])=>Math.hypot(a-x,b-z)<r))

export const fear={walk:9.5,slow:5,run:14,ride:17},PANIC=8
const hyp=Math.hypot
export function flock(random=Math.random){return found.map(([d,o],i)=>{const [x,z]=beside(d,o);return {i,x,z,a:random()*6.28,v:0,in:false,panic:0,wild:0,hurry:0,hx:0,hz:0,rest:random()*6,go:0,ga:0}})}
const away=new Map() // filled and read within one step
// One step of dt seconds. people: [{id, x, z, v}], v metres a second, ride. Returns who has moved a sheep: a map of id -> sheep frightened (the same map each time).
export function step(sheep,people,dt,random=Math.random){
  away.clear()
  let cx=0,cz=0,n=0;for(const s of sheep)if(!s.in){cx+=s.x;cz+=s.z;n++}
  for(const s of sheep){
    if(s.in){penned(s,dt,random);continue}
    let fx=0,fz=0,fright=0
    for(const q of people){
      const dx=s.x-q.x,dz=s.z-q.z,d=hyp(dx,dz)||.01,wild=q.ride||q.v>4.4,R=(q.ride?fear.ride:wild?fear.run:q.v<1.6?fear.slow:fear.walk)*(s.i===ram?.72:1);if(d>R)continue
      const k=1-d/R;fx+=dx/d*(k+.15);fz+=dz/d*(k+.15);fright=Math.max(fright,k);away.set(q.id,(away.get(q.id)||0)+1)
      if(wild&&d<PANIC*(q.ride?1.6:1)&&!s.panic){s.panic=3;s.wild=headingOf(dx,dz)+(random()-.5)*2.2}
    }
    let speed=0,tx=0,tz=0
    const ox=n>1?(cx-s.x)/(n-1):s.x,oz=n>1?(cz-s.z)/(n-1):s.z,gx=ox-s.x,gz=oz-s.z,gd=n>1?hyp(gx,gz):0
    const u=(s.x-door[0])*F.dx+(s.z-door[1])*F.dz,side=Math.abs(-(s.x-door[0])*F.dz+(s.z-door[1])*F.dx)
    // The company in the fold draws the last ones in, round the fence.
    let call=null;if(sheep.length-n>2&&hyp(s.x-F.x,s.z-F.z)<22){const v=-(s.x-F.x)*F.dz+(s.z-F.z)*F.dx,r=Math.sign(v||1),V=Math.abs(v)
      // Beside the fold, past the end of the wing, before the gate, in.
      call=u<-1.5&&V<F.r+6?to(F.r+5,r*(F.r+5)):u<6.8&&V>F.gate+Math.max(0,u)*.77?to(F.r+8.5,r*9):u>=6.8&&V>4.5?to(F.r+8.5,r*2):[F.x,F.z]}
    if(s.panic>0){s.panic=Math.max(0,s.panic-dt);tx=-Math.sin(s.wild);tz=-Math.cos(s.wild);speed=4.3}
    else if(fright){
      const l=hyp(fx,fz)||1,c=gd?Math.min(1,gd/7)*(s.i===ram?.25:.75)/gd:0;tx=fx/l+gx*c;tz=fz/l+gz*c;speed=1.9+2.5*fright;s.hurry=2.2+fright*2;s.hx=fx/l;s.hz=fz/l
      if(call){const hx=call[0]-s.x,hz=call[1]-s.z,h=hyp(hx,hz)||1;tx=tx*.5+hx/h*1.6;tz=tz*.5+hz/h*1.6}
      // By the gate they see where the hay is.
      if(u>-F.r&&u<9&&side<F.gate+u*.7){const hx=F.x-s.x,hz=F.z-s.z,h=hyp(hx,hz)||1;tx+=hx/h*1.1;tz+=hz/h*1.1}
    }else if(s.hurry>0){ // on a while in the way it was sent, close to the others
      s.hurry-=dt;const c=gd?Math.min(1,gd/5)*(s.i===ram?.3:.9)/gd:0;tx=s.hx+gx*c;tz=s.hz+gz*c;speed=Math.min(2.1,.6+.6*s.hurry)
      if(u>-F.r&&u<9&&side<F.gate+u*.7){const hx=F.x-s.x,hz=F.z-s.z,h=hyp(hx,hz)||1;tx+=hx/h*1.1;tz+=hz/h*1.1}
    }else if(call){tx=call[0]-s.x;tz=call[1]-s.z;speed=1.1
    }else if(gd>(s.i===ram?16:8)){tx=gx;tz=gz;speed=.9}
    else{s.rest-=dt;if(s.rest<0){s.go=1.5+random()*2;s.ga=random()*6.28;s.rest=s.go+4+random()*9}if(s.go>0){s.go-=dt;tx=-Math.sin(s.ga);tz=-Math.cos(s.ga);speed=.45}}
    if(speed){const l=hyp(tx,tz)||1;tx/=l;tz/=l}
    for(const o of sheep)if(o!==s&&o.in===s.in){const dx=s.x-o.x,dz=s.z-o.z,d=hyp(dx,dz);if(d<1.5&&d>.001){const k=(1.5-d)*(speed?.9:.5);tx+=dx/d*k;tz+=dz/d*k;speed=Math.max(speed,.5)}}
    // The water on one side, the high grass on the other.
    const q=trail.near(s.x,s.z),w=trail.place(q.at),off=(s.x-w.x)*-w.dz+(s.z-w.z)*w.dx,lo=edge(q.at),inl=Math.max(0,(lo+4-off)/4),inr=Math.max(0,(off-right+4)/4)
    if(speed){tx+=-w.dz*(inl-inr)*1.3;tz+=w.dx*(inl-inr)*1.3;if(q.at>ends[1]-6){tx-=w.dx*1.5;tz-=w.dz*1.5}if(q.at<ends[0]+6){tx+=w.dx*1.5;tz+=w.dz*1.5}}
    const l=hyp(tx,tz);s.v+=(speed-s.v)*Math.min(1,dt*3.5);if(speed&&l>.01){const want=headingOf(tx,tz);s.a+=Math.atan2(Math.sin(want-s.a),Math.cos(want-s.a))*Math.min(1,dt*6)}
    if(s.v<.04){s.v=0;continue}
    let x=s.x-Math.sin(s.a)*s.v*dt,z=s.z-Math.cos(s.a)*s.v*dt
    for(const [a,b,r] of bumps){const dx=x-a,dz=z-b,d=hyp(dx,dz);if(d<r){x=a+dx/(d||1)*r;z=b+dz/(d||1)*r}}
    const e=trail.near(x,z),c=trail.place(e.at),o=(x-c.x)*-c.dz+(z-c.z)*c.dx,held=Math.max(edge(e.at),Math.min(right,o));if(held!==o){x+=-c.dz*(held-o);z+=c.dx*(held-o)}
    // The fence: round it from outside, or in by the gate.
    for(const [x0,z0,x1,z1] of wings)if(crosses(s.x,s.z,x,z,x0,z0,x1,z1)){const ux=x1-x0,uz=z1-z0,L=ux*ux+uz*uz,k=((x-s.x)*ux+(z-s.z)*uz)/L;x=s.x+ux*k;z=s.z+uz*k}
    // One that stands against a gatepost slips off it to the middle.
    {const U=(x-door[0])*F.dx+(z-door[1])*F.dz,V=-(x-door[0])*F.dz+(z-door[1])*F.dx;if(U>-1.6&&U<1.8&&Math.abs(V)>F.gate*.55&&Math.abs(V)<F.gate+.9){const k=-Math.sign(V)*1.1*dt;x-=F.dz*k;z+=F.dx*k}}
    const px=x-F.x,pz=z-F.z,r=hyp(px,pz),was=hyp(s.x-F.x,s.z-F.z),open=(px*F.dx+pz*F.dz)/(r||1)>Math.cos(half*.86)
    if(r<F.r+.45&&!open){const k=(was<F.r?F.r-.5:F.r+.46);if(was>=F.r||r>k){x=F.x+px/r*k;z=F.z+pz/r*k}}
    s.x=x;s.z=z;if(hyp(x-F.x,z-F.z)<F.r-1.3){s.in=true;s.panic=s.hurry=0}
  }
  return away
}
// In the fold they go to the hay and stay there.
function penned(s,dt,random){
  s.rest-=dt;const r=hyp(s.x-F.x,s.z-F.z),a=s.i*2.4,hx=F.x+Math.cos(a)*3.1-s.x,hz=F.z+Math.sin(a)*3.1-s.z,d=hyp(hx,hz)
  const want=d>.35?Math.min(1.3,d):0;s.v+=(want-s.v)*Math.min(1,dt*3);if(s.v<.05||r>F.r){if(r>F.r){s.x=F.x;s.z=F.z}s.v=0;return}
  const h=headingOf(hx,hz);s.a+=Math.atan2(Math.sin(h-s.a),Math.cos(h-s.a))*Math.min(1,dt*6);const go=Math.min(s.v*dt,d);s.x+=hx/(d||1)*go;s.z+=hz/(d||1)*go
}
const turn=(ax,az,bx,bz,cx,cz)=>(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
const crosses=(a,b,c,d,e,f,g,h)=>turn(a,b,c,d,e,f)*turn(a,b,c,d,g,h)<0&&turn(e,f,g,h,a,b)*turn(e,f,g,h,c,d)<0
export const pay=12,rest=600e3,left_=900e3 // euros to each who helped; ms the gate stays shut; ms after which strays left alone are where they were
export const share=6 // so many seconds one must have moved sheep to have helped
export const inside=sheep=>sheep.reduce((n,s)=>n+(s.in?1:0),0)
