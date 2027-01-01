// B2369: how a lorry with a trailer takes a corner (lane-path.js). The axles of the trailer cut the corner (trucks-rules.js follow), so its driver goes out
// to the other side first, turns later and wider, and comes back into the lane behind the corner. How far out and how late is tried here on the
// trailer itself: the way with the least of it over the kerb, then over the middle of the road, then out of its own lane.
import {tow,follow} from './trucks-rules.js'
import {hulls} from './thing-rules.js'

const STEP=.7,OUT=[0,.4,.8,1.2,1.6,2,2.5,3],LATE=[4.5,6,8,10,12.5],KERB=20,MIDDLE=1,LANE=.3,LESS=.35
const smooth=f=>f*f*(3-2*f)
// The corner in its own plane: it comes along x, its lane's line on y=0, y to the right, and turns by t (right above 0) at 0,0. g, h: metres out before and
// behind it; cut: how far before the corner of the two lines so moved the curve begins; before, after: the metres there are.
export function line({t,before,after},g,h,cut){
  const s=Math.sign(t),c=Math.cos(t),n=Math.sin(t),y1=-s*g,o2=-s*h // right of the new way: (-n,c)
  const x0=n?(y1*c-o2)/n:0 // where y=y1 meets the line o2 right of the new way
  const a=(x0*c+y1*n) // and how far along the new way that is
  const lead=Math.max(6,6*g),tail=Math.max(6,6*h),from=x0-cut,to=a+cut,out=[]
  const on=(k,d)=>{const o=o2*(1-smooth(Math.min(1,Math.max(0,(k-to)/tail))));return [c*k-n*o,n*k+c*o,d]}
  const l=Math.min(lead,before+from),m=Math.min(tail,after-to)
  if(l<4||m<4||from>-.5&&g)return null
  for(let k=0;k<4;k++){const f=k/4;out.push([from-l+l*f,y1*smooth(f),k<2?1:.8])}
  const e=on(to)
  for(let k=0;k<=6;k++){const f=k/6,q=1-f;out.push([q*q*from+2*f*q*x0+f*f*e[0],q*q*y1+2*f*q*y1+f*f*e[1],.45])}
  for(let k=1;k<=4;k++)out.push(on(to+m*k/4,k<3?.8:1))
  return out
}
// What of it goes where it should not, summed along the way. in, out: {right, left: metres from the line of the lane to the kerbs, middle: to the
// middle of a two-way street, half: half the lane}. most, if given, gets the farthest of each.
export function sweep(type,w,points,most=null,bad=Infinity){
  const {t}=w,c=Math.cos(t),n=Math.sin(t),I=w.in,O=w.out,[wide,long]=hulls[type].size,T=tow[type],turn=Math.max(.5,Math.abs(n))
  const far=(t>0?O.left:O.right)/turn,near=(t>0?O.right:O.left)/turn,deep=(t>0?I.left:I.right)/turn,close=(t>0?I.right:I.left)/turn
  let sum=0,s=null
  const look=(x,z,a,from,to)=>{
    for(let k=0;k<3;k++)for(let side=-1;side<=1;side+=2){
      const m=from+(to-from)*k/2,px=x+Math.sin(a)*m+Math.cos(a)*wide/2*side,py=z+Math.cos(a)*m-Math.sin(a)*wide/2*side
      const u=px*c+py*n,r=-px*n+py*c
      const k1=Math.max(py-I.right,-I.left-py,px-far,0),k2=Math.max(r-O.right,-O.left-r,-deep-u,0),kerb=Math.min(k1,k2)
      // Before the other street and behind it; between them is the junction.
      const before=px<-near,y=before?py:u>close?r:null,S=before?I:O
      const over=y===null||S.middle===undefined?0:Math.max(0,-S.middle-y),lane=y===null?0:Math.max(0,Math.abs(y)-Math.max(S.half,wide/2+.15))
      sum+=Math.max(0,kerb-.15)*KERB+over*MIDDLE+lane*LANE
      if(most){most.kerb=Math.max(most.kerb||0,kerb);most.over=Math.max(most.over||0,over);most.lane=Math.max(most.lane||0,lane)
        if(over>.25){if(before)most.back=Math.max(most.back||0,-px);else most.on=Math.max(most.on||0,u)}}
    }
  }
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,l=Math.hypot(dx,dz),a=Math.atan2(-dx,-dz)
    for(let d=0;d<l;d+=STEP){const X=x+dx/l*d,Z=z+dz/l*d;look(X,Z,a,-long/2,long/2);s=follow(s,type,X,Z,a);look(s.x,s.z,s.a,T.from,T.to)}
    if(sum>bad)return sum
  }
  return sum
}
const known=new Map()
// The best way round: the points of it, or null where the easy corner of every car does as well or there is no room for another.
export function longTurn(type,w){
  const r=v=>v===undefined?'':Math.round(v*5),key=[type,Math.round(w.t*20),Math.round(Math.min(30,w.before)),Math.round(Math.min(30,w.after)),r(w.in.right),r(w.in.left),r(w.in.middle),r(w.in.half),r(w.out.right),r(w.out.left),r(w.out.middle),r(w.out.half)].join()
  let best=known.get(key)
  if(best===undefined){
    best=null;let low=Infinity
    const price=(g,h,k)=>{const p=line(w,OUT[g],OUT[h],LATE[k]);if(!p)return;const v=sweep(type,w,p,null,low)+(OUT[g]+OUT[h])*LESS;if(v<low-1e-9){low=v;best=[g,h,k]}}
    for(const g of [0,3,6])for(const h of [0,3,6])for(const k of [0,2,4])price(g,h,k)
    for(let again=0;best&&again<4;again++){
      const [g,h,k]=best,was=low
      for(let d=-1;d<=1;d++)for(let e=-1;e<=1;e++)for(let f=-1;f<=1;f++)if((d||e||f)&&OUT[g+d]!==undefined&&OUT[h+e]!==undefined&&LATE[k+f])price(g+d,h+e,k+f)
      if(low===was)break
    }
    if(known.size>4000)known.clear()
    known.set(key,best)
  }
  return best&&line(w,OUT[best[0]],OUT[best[1]],LATE[best[2]])
}
