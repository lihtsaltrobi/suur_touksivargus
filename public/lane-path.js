// B1441: the line a car drives along the streets of its trip: in its own lane, over to another lane gradually where
// the street grows wider or narrower, and round the corners in a curve at a slower speed.
import {longTurn} from './long-turn-rules.js'
import {tow} from './trucks-rules.js'
import {specOf} from './drive-rules.js'
const dir=(a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z)||1;return [x/l,z/l]}
const gap=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]
const right=(p,d,o)=>[p[0]-d[1]*o,p[1]+d[0]*o]
// Fewer points for the same line, at most `off` metres from it; those for which keep(point) holds stay.
export function thin(line,keep=()=>false,off=.15){
  const stay=new Set([0,line.length-1]);line.forEach((p,k)=>{if(keep(p))stay.add(k)})
  const halve=(a,b)=>{
    const [x,z]=line[a],dx=line[b][0]-x,dz=line[b][1]-z,l=Math.hypot(dx,dz);let far=off,best=-1
    for(let k=a+1;k<b;k++){const d=l<.01?gap(line[k],line[a]):Math.abs((line[k][0]-x)*dz-(line[k][1]-z)*dx)/l;if(d>far){far=d;best=k}}
    if(best>0){stay.add(best);halve(a,best);halve(best,b)}
  }
  const set=[...stay].sort((a,b)=>a-b);for(let k=1;k<set.length;k++)halve(set[k-1],set[k])
  return line.filter((p,k)=>stay.has(k))
}
const SHARP=.8,EASE=10
// offset(leg): metres to the right of the street's centre line. closed: the last leg leads into the first. type: what drives there: its corners are as wide as
// its wheels need them (B2388), and B2369: a lorry with a trailer takes them as long-turn-rules.js says.
export function lanePath(legs,offset,closed=false,type='Car'){
  const tows=tow[type]?type:null
  // Long legs in three, so that a change of lanes happens near the joints only.
  const parts=[]
  for(const l of legs){
    if(l.len<.1)continue
    const d=dir(l.from,l.to),o=offset(l),at=s=>[l.from[0]+d[0]*s,l.from[1]+d[1]*s],cuts=l.len>2.4*EASE?[0,EASE,l.len-EASE,l.len]:[0,l.len]
    for(let k=1;k<cuts.length;k++)parts.push({a:k>1?at(cuts[k-1]):l.from,b:k<cuts.length-1?at(cuts[k]):l.to,d,o,one:!!l.oneway,w:l.width,len:cuts[k]-cuts[k-1]})
  }
  const n=parts.length
  if(!n)return []
  const next=i=>i+1<n?i+1:closed?0:-1,prev=i=>i?i-1:closed?n-1:-1
  const bend=(i,j)=>i<0||j<0||dot(parts[i].d,parts[j].d)<SHARP
  // The mean lane within EASE metres of the joint after part i, as far as the street runs on without a corner.
  const mean=(i,j)=>{
    let sum=0,all=0
    for(let k=i,run=0;k>=0&&run<EASE;k=bend(prev(k),k)?-1:prev(k)){const w=Math.min(parts[k].len,EASE-run);sum+=parts[k].o*w;all+=w;run+=parts[k].len}
    for(let k=j,run=0;k>=0&&run<EASE;k=bend(k,next(k))?-1:next(k)){const w=Math.min(parts[k].len,EASE-run);sum+=parts[k].o*w;all+=w;run+=parts[k].len}
    // B2136: where the two carriageways of a street meet in one, their lines end in its middle, and a mean lane there lay on the
    // way of the oncoming ones: over to the lane of the two-way part by then.
    return parts[i].one===parts[j].one?sum/all:Math.max(sum/all,parts[parts[i].one?j:i].o)
  }
  const lanes=parts.map((q,i)=>{
    const p=prev(i),f=next(i),o=bend(p,i)?q.o:mean(p,i),e=bend(i,f)?q.o:mean(i,f),a=right(q.a,q.d,o),b=right(q.b,q.d,e)
    return {a,b,d:dir(a,b)}
  })
  // Each lane joined to the one before where they cross. One that would then run backwards lies wholly inside the
  // corner and is left out.
  const out=[],join=(l,m)=>{
    const c=dot(l.d,m.d)
    if(c>.966){
      const p=[(l.b[0]+m.a[0])/2,(l.b[1]+m.a[1])/2]
      return dot([p[0]-l.a[0],p[1]-l.a[1]],l.d)<=.01?'last':dot([m.b[0]-p[0],m.b[1]-p[1]],m.d)<=.01?'next':p
    }
    const cross=l.d[0]*m.d[1]-l.d[1]*m.d[0]
    if(Math.abs(cross)<.15)return null
    const f=((m.a[0]-l.a[0])*m.d[1]-(m.a[1]-l.a[1])*m.d[0])/cross,g=((m.a[0]-l.a[0])*l.d[1]-(m.a[1]-l.a[1])*l.d[0])/cross
    if(f<=.01)return 'last'
    if(g>=gap(m.a,m.b)-.01)return 'next'
    const p=[l.a[0]+l.d[0]*f,l.a[1]+l.d[1]*f]
    return gap(p,l.b)>8&&f>gap(l.a,l.b)?null:p
  }
  const add=m=>{
    for(;;){
      const l=out.at(-1);if(!l)return out.push(m)
      const p=join(l,m)
      if(p==='last'){out.pop();continue}
      if(p==='next')return
      if(p){l.b=p;m.a=p}
      return out.push(m)
    }
  }
  // Begin on the longest part, so that the closing joint is an easy one.
  const from=closed?lanes.reduce((b,l,i)=>gap(l.a,l.b)>gap(lanes[b].a,lanes[b].b)?i:b,0):0
  for(let k=0;k<n;k++)add(lanes[(from+k)%n])
  if(closed&&out.length>2){const p=join(out.at(-1),out[0]);if(Array.isArray(p)){out.at(-1).b=p;out[0].a=p}}
  const line=[];for(const l of out)for(const p of [l.a,l.b])if(!line.length||gap(line.at(-1),p)>.05)line.push(p)
  if(closed&&gap(line[0],line.at(-1))<.05)line.pop()
  return eased(closed?thin([...line,line[0]]).slice(0,-1):thin(line),closed,tows&&((p,u,v,before,after)=>wide(tows,parts,p,u,v,before,after)),specOf(type).tight*EASY)
}
// The street of the part that runs along d by p, as long-turn-rules.js wants it: from the line of the lane to its kerbs and its middle.
function street(parts,p,d){
  let best=null,low=Infinity
  for(const q of parts){
    const c=dot(q.d,d);if(c<.8)continue
    const x=p[0]-q.a[0],z=p[1]-q.a[1],on=x*q.d[0]+z*q.d[1],off=Math.abs(x*q.d[1]-z*q.d[0]),v=off+Math.max(0,-on,on-q.len)+6*(1-c);if(v<low){low=v;best=q}
  }
  return best&&{right:best.w/2-best.o,left:best.w/2+best.o,middle:best.one?undefined:best.o,half:1.6}
}
function wide(type,parts,p,u,v,before,after){
  const I=street(parts,p,u),O=street(parts,p,v)
  if(!I||!O)return null
  const way=longTurn(type,{t:Math.atan2(u[0]*v[1]-u[1]*v[0],dot(u,v)),before,after,in:I,out:O})
  return way&&way.map(([x,y,f])=>f<1?[p[0]+u[0]*x-u[1]*y,p[1]+u[1]*x+u[0]*y,f]:[p[0]+u[0]*x-u[1]*y,p[1]+u[1]*x+u[0]*y])
}
// EASY: how much wider than with the wheels at their lock. FAR: m before and behind a corner at the most that it begins and ends.
const EASY=1.08,FAR=9
// The corners rounded off and driven slower: the third number of a point is the share of full speed.
function eased(line,closed,wide=null,R=4.1){
  const out=[],n=line.length,at=i=>line[i]||closed&&line[(i+n)%n]
  // Most of a piece where the next corner is hardly one, else half of it.
  const room=(j,l)=>{const a=at(j-1),p=at(j),b=at(j+1);return Math.min(30,l*(!a||!b||dot(dir(a,p),dir(p,b))>.94?.9:.5))}
  for(let i=0;i<n;i++){
    const p=line[i],a=line[i-1]||closed&&line.at(-1),b=line[i+1]||closed&&line[0]
    if(!a||!b){out.push(p);continue}
    const u=dir(a,p),v=dir(p,b),c=dot(u,v),lu=gap(a,p),lv=gap(p,b)
    if(c>.94){out.push(p);continue}
    const far=wide&&wide(p,u,v,room(i-1,lu),room(i+1,lv))
    if(far){out.push(...far);continue}
    // The narrowest place of this curve has the radius R.
    const pace=c>.6?.75:.5,half=Math.acos(Math.max(-.99,c))/2,d=Math.min(FAR,Math.max(4.5,R*Math.sin(half)/Math.cos(half)**2)),on=(d,w)=>[p[0]+w[0]*d,p[1]+w[1]*d],s=on(-Math.min(d,lu*.45),u),e=on(Math.min(d,lv*.45),v)
    if(lu>2*d+13)out.push([...on(-d-6.5,u),.95])
    for(let k=0;k<=4;k++){const f=k/4,g=1-f;out.push([g*g*s[0]+2*f*g*p[0]+f*f*e[0],g*g*s[1]+2*f*g*p[1]+f*f*e[1],pace])}
    if(lv>2*d+13)out.push([...on(d+6.5,v),.95])
  }
  if(closed)out.push(out[0])
  return out
}
