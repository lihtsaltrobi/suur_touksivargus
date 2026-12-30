// B2263: the height of every main and secondary highway of Estonia, worked out once by tools/smooth-highways.mjs into
// server/highways.json.gz; the server only cuts the lines into tiles. The elevation model has a height each 18.75 m, off the road as
// often as on it, so a highway laid straight on it jumped at random: a car left the ground some two times a kilometre.
//
// A line is a 'road' line of public/grades.js with a rank (net): there the road and the ground beside it lie on the profile and on
// nothing else, up or down, and where two of them meet the bigger road (the lower rank) lies over the lesser. They are cut from whole
// roads, so a tile's edge or a change of source is no place of its own.
import {allowed} from './highway-norm.mjs'
export const VERGE=2,size=300
// A line's end: OPEN it goes on (in the next tile, on another highway), DECK a bridge begins there, FREE it eases into the ground.
// OVER as a first end: the whole line lies on a bridge without a deck of its own.
export const OPEN=0,DECK=1,FREE=2,OVER=3,EASE=5
// {rank, width, ends, line:[[x,z,H]…]} to whole numbers (dm, dm, cm), each the step from the one before, and back.
export const pack=rows=>rows.map(({rank,width,ends,line})=>{let a=0,b=0,c=0;return [rank,Math.round(width*10),...ends,...line.flatMap(([x,z,h])=>{const X=Math.round(x*10),Z=Math.round(z*10),H=Math.round(h*100),q=[X-a,Z-b,H-c];a=X;b=Z;c=H;return q})]})
export const unpack=rows=>rows.map(([rank,w,e0,e1,...f])=>{const line=[];let a=0,b=0,c=0;for(let k=0;k<f.length;k+=3)line.push([(a+=f[k])/10,(b+=f[k+1])/10,(c+=f[k+2])/100]);return {rank,width:w/10,ends:[e0,e1],line}})
// 'i,j' → the tile's lines: the pieces that come within `margin` metres of their reach (grades.js: half, shoulder, slope) of it.
export function highwayTiles(rows,margin=12){
  const tiles=new Map()
  for(const {rank,width,ends,line} of rows){
    const full=width+2*VERGE,R=size/2+full/2+12.5+margin,runs=new Map()
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k]
      for(let i=Math.ceil((Math.min(a,c)-R)/size);i<=Math.floor((Math.max(a,c)+R)/size);i++)for(let j=Math.ceil((Math.min(b,d)-R)/size);j<=Math.floor((Math.max(b,d)+R)/size);j++){
        if(!crosses(a-i*size,b-j*size,c-i*size,d-j*size,R))continue
        const q=i+','+j;let l=runs.get(q);if(!l)runs.set(q,l=[])
        if(l.at(-1)?.[1]===k-1)l.at(-1)[1]=k;else l.push([k-1,k])
      }
    }
    for(const [q,l] of runs){
      if(!tiles.has(q))tiles.set(q,[])
      for(const [f,t] of l){
        if(ends[0]===OVER){tiles.get(q).push({kind:'road',net:rank,id:'hw-'+rank,over:true,width:full,blend:[0,0],default:true,smooth:true,line:line.slice(f,t+1)});continue}
        const e=[f?OPEN:ends[0],t<line.length-1?OPEN:ends[1]]
        const cap=[!f&&e[0]!==FREE,t===line.length-1&&e[1]!==FREE] // past its end the other road there says how high it is
        tiles.get(q).push({kind:'road',net:rank,id:'hw-'+rank,width:full,blend:e.map(v=>v===FREE?EASE:0),...cap.some(v=>v)&&{cap},default:true,smooth:true,line:line.slice(f,t+1)})
      }
    }
  }
  return tiles
}
export function crosses(a,b,c,d,R){ // whether a piece enters the square of half-size R round 0,0
  let f=0,t=1
  for(const [p,q] of [[a,c-a],[b,d-b]]){
    if(Math.abs(q)<1e-9){if(Math.abs(p)>R)return false;continue}
    const u=(-R-p)/q,v=(R-p)/q;f=Math.max(f,Math.min(u,v));t=Math.min(t,Math.max(u,v))
  }
  return f<=t
}
// The heights of one road from those measured along it: s the metres along, d the measured heights (NaN: none), w their weights (over
// `hard`: a height that is given), limit(k,sag) the sharpest bend 1/m the norm allows at point k. A smoothing spline whose stiffness
// goes up wherever it still bends more sharply than that, and measured heights far off it (a ditch, a bush) lose their weight.
const soft=15,most=400,off=.25
export const hard=1e8
export function profile(s,d,w,limit,rounds=60){
  const n=s.length,h=Float64Array.from(d),lam=new Float64Array(n).fill(soft**4),W=Float64Array.from(w,(v,k)=>Number.isFinite(d[k])?v:0)
  if(n<3){for(let k=0;k<n;k++)if(!(h[k]===h[k]))h[k]=h.find(v=>v===v);return h}
  // A line without any height at all stays one; one with a single height is level.
  const bend=(k,q)=>{const a=s[k]-s[k-1],b=s[k+1]-s[k];return 2*((q[k+1]-q[k])/b-(q[k]-q[k-1])/a)/(a+b)}
  const D=new Float64Array(n),U=new Float64Array(n),V=new Float64Array(n),r=new Float64Array(n),grow=new Float64Array(n)
  for(let round=0;round<rounds;round++){
    D.fill(0);U.fill(0);V.fill(0);r.fill(0)
    for(let k=0;k<n;k++){
      const ds=(Math.min(n-1,k+1)===k+1?s[k+1]-s[k]:0)/2+(k?s[k]-s[k-1]:0)/2
      let v=W[k]*ds;if(v&&round&&W[k]<hard){const e=(d[k]-h[k])/off;v/=Math.sqrt(1+e*e)}
      D[k]+=v+1e-9;r[k]=v*(W[k]?d[k]:0)
    }
    for(let k=1;k<n-1;k++){
      const a=s[k]-s[k-1],b=s[k+1]-s[k],m=(a+b)/2,p=1/(a*m),q=1/(b*m),c=-p-q,L=lam[k]*m
      D[k-1]+=L*p*p;D[k]+=L*c*c;D[k+1]+=L*q*q;U[k-1]+=L*p*c;U[k]+=L*c*q;V[k-1]+=L*p*q
    }
    // LDL' of a matrix with two bands beside the middle one.
    const l1=U,l2=V
    for(let k=0;k<n;k++){
      if(k>0)D[k]-=l1[k-1]*l1[k-1]*D[k-1]
      if(k>1)D[k]-=l2[k-2]*l2[k-2]*D[k-2]
      if(k<n-1){if(k>0)l1[k]-=l2[k-1]*D[k-1]*l1[k-1];l1[k]/=D[k]}
      if(k<n-2)l2[k]/=D[k]
    }
    for(let k=0;k<n;k++){if(k>0)r[k]-=l1[k-1]*r[k-1];if(k>1)r[k]-=l2[k-2]*r[k-2]}
    for(let k=n-1;k>=0;k--){r[k]/=D[k];if(k<n-1)r[k]-=l1[k]*r[k+1];if(k<n-2)r[k]-=l2[k]*r[k+2]}
    h.set(r)
    let past=0;grow.fill(round<rounds*.6?.75:1) // stiffer than it has to be, it would leave the ground: softer again, but not in the last rounds
    for(let k=1;k<n-1;k++){
      const e=bend(k,h),o=Math.abs(e)/limit(k,e>0);if(o<=.8)continue
      if(o>1.02)past++
      for(let m=Math.max(1,k-3);m<=Math.min(n-2,k+3);m++)grow[m]=Math.max(grow[m],o>1?Math.min(6,o**1.5)**(1-Math.abs(m-k)*.2):1)
    }
    if(round>rounds*.6&&!past)break
    for(let k=0;k<n;k++)lam[k]=Math.max(soft**4,Math.min(most**4,lam[k]*grow[k]))
  }
  return h
}
// The measured decks of server/grades.json as even as their asphalt: the surface model reads cars, signs and railings into
// them, half a metre up and down from one point to the next. The longest first; a line that begins on another keeps to it, and all
// ends stay where they were measured. beside: the pavements' own decks of the same bridge too. fixes → the same with new heights.
export function evenDecks(fixes,kmh=70,beside=false){
  const cars=new Set(fixes.flatMap(f=>f.lines||[]).filter(g=>g.kind==='deck'&&g.width>=7).map(g=>g.name)),{crest,sag}=allowed(kmh),car=g=>g.kind==='deck'&&!g.foot&&!g.walk&&(g.width>=7||beside&&cars.has(g.name))&&g.line?.length>4,done=[]
  const all=fixes.flatMap(f=>f.lines?.filter(car)||[]).map(g=>{const s=[0];for(let k=1;k<g.line.length;k++)s.push(s[k-1]+Math.hypot(g.line[k][0]-g.line[k-1][0],g.line[k][1]-g.line[k-1][1]));return {g,s}}).sort((a,b)=>b.s.at(-1)-a.s.at(-1)),was=new Map()
  for(const {g,s} of all){
    const n=s.length,d=g.line.map(p=>p[2]),w=d.map((_,k)=>k&&k<n-1?1:hard)
    g.line.forEach(([x,y,h],k)=>{for(const [X,Y,H,now] of done)if(Math.abs(X-x)<1&&Math.abs(Y-y)<1&&Math.abs(H-h)<.1){d[k]=now;w[k]=hard;break}})
    const h=s.every((v,k)=>!k||v>s[k-1])?profile(s,d,w,(k,up)=>1/(up?sag:crest)):d
    was.set(g,g.line.map((p,k)=>[p[0],p[1],+h[k].toFixed(3)]))
    g.line.forEach(([x,y,H],k)=>done.push([x,y,H,h[k]]))
  }
  return fixes.map(f=>f.lines?.some(g=>was.has(g))?{...f,lines:f.lines.map(g=>was.has(g)?{...g,line:was.get(g)}:g)}:f)
}
// The decks out of the surface model (server/viaducts.json.gz tops, lists of [x, z, height]) the same: a point each 10 to 20 m, of which the
// last often stands on a sign or a car. Bent no more than a crest at that speed either way, so that no end turns up; the ends count as the rest.
// Where that would move a point by more than `most` it is no such error, and the deck stays as it was measured.
export function evenTops(tops,kmh=70,most=.3){
  const bend=1/allowed(kmh).crest
  return tops.map(l=>{const s=[0];for(let k=1;k<l.length;k++)s.push(s[k-1]+Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]));if(l.length<4||!s.every((v,k)=>!k||v>s[k-1]))return l;const h=profile(s,l.map(p=>p[2]),l.map(()=>1),()=>bend);if(l.some((p,k)=>Math.abs(p[2]-h[k])>most))return l;return l.map((p,k)=>[p[0],p[1],+h[k].toFixed(2)])})
}
