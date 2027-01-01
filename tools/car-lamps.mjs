// B2410: where the lamps of the cars are. Reads the models (public/models/*.glb) and writes public/car-lamp-places.js: for each body every
// piece of lamp glass on its right side and in its middle, what it is for and its size, so that the light of a lamp begins at the
// glass one sees (car-lamps-rules.js). Run it after a car's model is new or changed:
//   node tools/car-lamps.mjs            writes the file
//   node tools/car-lamps.mjs --check    says only whether it is as it should be
import {readFileSync,writeFileSync} from 'node:fs'
import {blender} from '../public/sport-model.js'

// What the rules below take for something else than it is: {type: {part: {number of the piece: role}}}.
const known={
  Fantoom:{head:{0:'day',1:'day',2:'main',3:'high'}},
  Van:{head:{0:'main',1:'day',2:'none'}},Hatch:{head:{1:'day',2:'none'}},Touring:{head:{1:'day',2:'none'}},Patrol:{head:{3:'none'}},
  Sport:{head:{0:'day',1:'day',2:'main'}},Taigen:{head:{0:'high',1:'main',2:'high',3:'main'}},
}
const file=new URL('../public/car-lamp-places.js',import.meta.url),n2=v=>+v.toFixed(3)
// The pieces of a part: what hangs together, corner on corner (2 mm).
export function pieces(g){
  const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,first=new Map(),up=[],top=k=>{while(up[k]!==k)k=up[k];return k},tris=[],by=new Map()
  for(let i=0;i<n;i+=3){
    const at=[0,1,2].map(k=>{const c=ix?ix.getX(i+k):i+k;return [p.getX(c),p.getY(c),p.getZ(c)]})
    const id=at.map(v=>{const k=v.map(x=>Math.round(x*500)).join();if(!first.has(k)){first.set(k,up.length);up.push(up.length)}return first.get(k)})
    up[top(id[1])]=top(id[0]);up[top(id[2])]=top(id[0]);tris.push([id[0],at])
  }
  for(const [id,at] of tris){const k=top(id);(by.get(k)||by.set(k,[]).get(k)).push(at)}
  return [...by.values()].map(measure)
}
function onto(tris,mid){
  let at=mid,best=Infinity
  for(const [a,b,c] of tris)for(let i=0;i<=6;i++)for(let j=0;j<=6-i;j++){const v=a.map((_,k)=>(a[k]*i+b[k]*j+c[k]*(6-i-j))/6),d=Math.hypot(...v.map((q,k)=>q-mid[k]));if(d<best){best=d;at=v}}
  return at
}
function measure(tris){
  const lo=[9,9,9],hi=[-9,-9,-9],mid=[0,0,0],way=[0,0,0];let area=0,flat=0
  for(const [a,b,c] of tris){
    for(const v of [a,b,c])for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
    const u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],s=Math.hypot(...x)/2
    area+=s;flat+=Math.abs(x[2])/2;for(let k=0;k<3;k++){mid[k]+=s*(a[k]+b[k]+c[k])/3;way[k]+=x[k]/2}
  }
  for(let k=0;k<3;k++)mid[k]/=area||1
  // Its middle, on the glass itself: on a lens bent round the corner the mean of its points lies in the air.
  const at=onto(tris,mid)
  const [w,h,d]=hi.map((v,k)=>v-lo[k])
  return {at,lo,hi,w,h,d,n:tris.length,fill:flat/(w*h||1),side:Math.abs(way[0])/(Math.hypot(...way)||1),tris,c:lo.map((v,k)=>(v+hi[k])/2)}
}
const roundish=q=>q.n>=24&&q.fill>.6&&q.fill<.86&&q.w/q.h<1.9&&q.w/q.h>.5&&q.w<.24
export function lampsIn(type,parts){
  const out=[],nose=Math.min(...pieces(parts.get('paint')).map(q=>q.lo[2])),tail=Math.max(...pieces(parts.get('paint')).map(q=>q.hi[2]))
  const put=(part,role,q,more='')=>out.push([part,role,...q.at.map(n2),n2(q.w),n2(q.h),(roundish(q)?'o':'')+more])
  const right=part=>parts.has(part)?pieces(parts.get(part)).filter(q=>q.c[0]>-.02):[]
  const heads=right('head').filter(q=>q.c[0]>.1),fixed=known[type]?.head
  const strip=q=>!roundish(q)&&q.fill<.45&&q.w>.15||q.side>.8,eyes=heads.filter(q=>!strip(q)).sort((a,b)=>b.c[0]-a.c[0])
  heads.forEach((q,i)=>put('head',fixed?.[i]??(!eyes.length?'main':q===eyes[0]?'main':strip(q)?'day':'high'),q))
  for(const q of right('tail')){
    const middle=Math.abs(q.c[0])<.03
    if(middle&&q.w>.6)q.at=onto(q.tris,[q.w*.38,q.c[1],q.c[2]]) // one lamp right across: its light comes from both its ends
    put('tail',middle?q.w<.4?'stop':'main':q.h<.07&&q.c[1]<.6&&q.w<.27?'none':'main',q)
  }
  for(const q of right('amber')){
    if(q.c[1]>1.2&&q.w<.1)continue
    put('amber','turn',q)
  }
  for(const q of right('white')){
    const ahead=q.c[2]<0,near=ahead?q.lo[2]-nose:tail-q.hi[2]
    if(Math.abs(q.c[0])<.15||near>.5||q.d>.6||q.w*q.h>.085||q.side>.85)continue // a number plate, the strips on a roof, the housing of a lamp
    const ring=ahead&&roundish(q)&&heads.some(e=>Math.hypot(e.c[0]-q.c[0],e.c[1]-q.c[1])<.03)
    put('white',ahead?q.c[1]<.5&&q.w<.3||q.c[1]<.58&&roundish(q)?'fog':'day':'back',q,ring?'ring':'')
  }
  return out
}
if(import.meta.url===new URL('file:///'+process.argv[1].replaceAll('\\','/')).href){
  const rows=[]
  for(const [type,parts] of Object.entries(blender))if(type!=='Machine'&&parts?.has('paint')&&parts.has('head')&&parts.has('tail'))rows.push(`  ${type}:${JSON.stringify(lampsIn(type,parts)).replaceAll('"',"'")}`)
  const text=`// Written by tools/car-lamps.mjs from the models; not by hand.
// B2410: every piece of lamp glass of the cars, on the right side and in the middle (the left is its mirror): [part of the model, role
// (light-kit-rules.js ROLES), x, y, z of its middle, width, height, 'o' a round one, 'ring' one that lies round another lamp].
export const places={
${rows.join(',\n')}
}
`.replaceAll('\n','\r\n')
  if(process.argv.includes('--check')){const same=readFileSync(file,'utf8')===text;console.log(same?'as the models are':'public/car-lamp-places.js is old: node tools/car-lamps.mjs');process.exitCode=+!same}
  else{writeFileSync(file,text);console.log(rows.length+' bodies')}
}
