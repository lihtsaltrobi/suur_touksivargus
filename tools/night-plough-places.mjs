// B2280: the streets of the snow plough's night round (public/night-plough-places.js), made from the game's own tiles: the middle of each
// street, smoothed so that the round's snow can follow it, the cars that always stand at its kerb, the wooden posts put out for the winter
// where nothing else stands, the cars the plough has walled in, and where the foreman and the tractor wait.
//   node tools/night-plough-places.mjs --url http://127.0.0.1:PORT
// Run it again when the map, the widths or the kerbside cars (kerb-parking-rules.js) of one of these streets change.
import {writeFileSync} from 'node:fs'
import {build} from './tile-world.mjs'
import {inside,nearer} from '../public/shapes.js'
import {hulls} from '../public/thing-rules.js'

const from=process.argv[process.argv.indexOf('--url')+1]
// from, to: two points near the street's ends; the round goes up the street from the first one and back.
const streets=[
  {id:'vasara',street:'Vasara',title:'Vasara tänav',part:'Pelguranna',from:[-3047,-1825],to:[-3421,-1428]},
  {id:'kungla',street:'Kungla',title:'Kungla tänav',part:'Kalamaja',from:[-266,-989],to:[-639,-590]},
  {id:'videviku',street:'Videviku',title:'Videviku tänav',part:'Kristiine',from:[20,1562],to:[372,1770]},
  {id:'kivimurru',street:'Kivimurru',title:'Kivimurru tänav',part:'Sikupilli',from:[2788,1020],to:[3393,1403]}
]
const ENDS=14,STRIP={len:4.4,wide:1.6,gap:.25},POST={every:26,out:.4},r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000
const tiles=new Map()
async function tile(x,z){const k=Math.round(x/300)+','+Math.round(z/300);if(!tiles.has(k))tiles.set(k,(await build(...k.split(',').map(Number),{from}))?.t);return tiles.get(k)}
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function chain(list){ // pieces of one street, end to end
  const left=[...list];let line=left.shift().slice()
  for(let go=true;go;){go=false;for(const L of left){
    const a=line[0],b=line.at(-1)
    if(gap(L[0],b)<1.5)line=line.concat(L.slice(1));else if(gap(L.at(-1),b)<1.5)line=line.concat(L.slice(0,-1).reverse());else if(gap(L.at(-1),a)<1.5)line=L.slice(0,-1).concat(line);else if(gap(L[0],a)<1.5)line=L.slice(1).reverse().concat(line);else continue
    left.splice(left.indexOf(L),1);go=true;break}}
  return line
}
const lengths=l=>{const c=[0];for(let i=1;i<l.length;i++)c.push(c[i-1]+gap(l[i],l[i-1]));return c}
function at(l,c,s){let i=1;while(i<l.length-1&&c[i]<s)i++;const f=(s-c[i-1])/(c[i]-c[i-1]||1);return [l[i-1][0]+(l[i][0]-l[i-1][0])*f,l[i-1][1]+(l[i][1]-l[i-1][1])*f]}
function nearestS(l,c,[x,z]){let best=0,d=1e9;for(let s=0;s<=c.at(-1);s+=.5){const q=at(l,c,s),e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;best=s}}return best}
function thin(l,tol){if(l.length<3)return l;let k=0,most=0;const [a,b]=[l[0],l.at(-1)],L=gap(a,b)||1;for(let i=1;i<l.length-1;i++){const d=Math.abs((l[i][0]-a[0])*(b[1]-a[1])-(l[i][1]-a[1])*(b[0]-a[0]))/L;if(d>most){most=d;k=i}}return most<=tol?[a,b]:[...thin(l.slice(0,k+1),tol).slice(0,-1),...thin(l.slice(k),tol)]}
const out=[]
for(const q of streets){
  const n=Math.ceil(gap(q.from,q.to)/50),pieces=new Map(),widths=new Set(),near=new Set()
  for(let i=0;i<=n;i++)near.add(await tile(q.from[0]+(q.to[0]-q.from[0])*i/n,q.from[1]+(q.to[1]-q.from[1])*i/n))
  for(const t of near)for(const w of t.ways)if(w.name===q.street&&w.width>=6.5&&!w.oneway){pieces.set(w.line[0].map(Math.round)+'|'+w.line.at(-1).map(Math.round),w.line);widths.add(w.width)}
  let raw=chain([...pieces.values()]),c=lengths(raw),s0=nearestS(raw,c,q.from),s1=nearestS(raw,c,q.to)
  if(s0>s1){raw=raw.reverse();c=lengths(raw);s0=nearestS(raw,c,q.from);s1=nearestS(raw,c,q.to)}
  s0=Math.max(s0,ENDS);s1=Math.min(s1,c.at(-1)-ENDS)
  // Smoothed over some metres, then only the points that matter.
  const smooth=[];for(let s=s0;s<=s1+1e-6;s+=2){let x=0,z=0,m=0;for(let d=-10;d<=10;d+=2){const e=at(raw,c,Math.max(0,Math.min(c.at(-1),s+d)));x+=e[0];z+=e[1];m++}smooth.push([x/m,z/m])}
  const line=thin(smooth,.05).map(p=>p.map(r2)),cum=lengths(line),len=Math.floor(cum.at(-1)*2)/2,wide=Math.min(...widths)
  const local=(x,z)=>{let best=null;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],L=cum[i]-cum[i-1],dx=(line[i][0]-a)/L,dz=(line[i][1]-b)/L,l=(x-a)*dx+(z-b)*dz,f=Math.max(i===1?-99:0,Math.min(i===line.length-1?L+99:L,l)),d=Math.hypot(x-a-dx*f,z-b-dz*f);if(!best||d<best.d)best={d,u:cum[i-1]+f,v:(z-b)*dx-(x-a)*dz,h:Math.atan2(dz,dx)}}return best}
  const world=(u,v)=>{let i=1;while(i<line.length-1&&cum[i]<u)i++;const [a,b]=line[i-1],L=cum[i]-cum[i-1],dx=(line[i][0]-a)/L,dz=(line[i][1]-b)/L,l=u-cum[i-1];return [a+dx*l-dz*v,b+dz*l+dx*v,Math.atan2(dz,dx)]}
  const taken=async(x,z,r)=>{const t=await tile(x,z);for(const b of [...t.solids,...t.props])if(inside(b,x,z,r)&&!(b.base>t.height(x,z)+2.2))return true;return false}
  const other=async(x,z,r)=>{const t=await tile(x,z);return t.ways.some(w=>w.name!==q.street&&w.width>=2.2&&nearer(w.line,x,z,w.width/2+r)&&!alongside(w.line,x,z))}
  // A pavement mapped beside the street crosses nothing.
  const alongside=(l,x,z)=>{let best=99,par=false;for(let i=1;i<l.length;i++){const [a,b]=l[i-1],dx=l[i][0]-a,dz=l[i][1]-b,L=Math.hypot(dx,dz)||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/L/L)),d=Math.hypot(x-a-dx*f,z-b-dz*f);if(d<best){best=d;const h=local(x,z).h;par=Math.abs(Math.cos(Math.atan2(dz,dx)-h))>.94}}return par}
  const cars=[]
  for(const t of near)for(const o of t.standing||[]){if(o.use)continue;const l=local(o.x,o.z);if(l.u<-4||l.u>len+4||Math.abs(l.v)>wide/2+1.5)continue
    const [w,d]=hulls[o.type].size;if(!cars.some(k=>gap([k.o.x,k.o.z],[o.x,o.z])<1))cars.push({o,u:l.u,v:l.v,w:d,d:w,h:l.h})}
  cars.sort((a,b)=>a.u-b.u)
  // A car with room before its nose or behind it: what the last round left there is the work for the shovel.
  const digs=[]
  for(const k of cars){
    if(k.u<30||k.u>len-30||digs.some(o=>Math.abs(o.k.u-k.u)<90))continue
    for(const dir of [1,-1]){
      const u=k.u+dir*(k.w/2+STRIP.gap+STRIP.len/2);if(cars.some(o=>o!==k&&Math.abs(o.u-u)<STRIP.len/2+o.w/2+.9&&o.v*k.v>0))continue
      let free=true;for(const du of [-2,0,2])for(const dv of [-.6,0,.6,1.9]){const [x,z]=world(u+du,k.v+dv*Math.sign(k.v));if(await taken(x,z,.3)||dv<1&&await other(x,z,.2))free=false}
      if(free){digs.push({k,u,dir});break}
    }
  }
  const some=digs.filter((_,i)=>i===Math.floor(digs.length/3)||i===Math.floor(digs.length*2/3)).slice(0,2)
  const posts=[]
  for(let u=9;u<len-6;u+=POST.every/2){
    const side=posts.length%2?-1:1,v=side*(wide/2+POST.out),[x,z]=world(u,v)
    if(cars.some(o=>o.v*v>0&&Math.abs(o.u-u)<o.w/2+1.4)||some.some(o=>o.k.v*v>0&&Math.abs(o.u-u)<5)||await taken(x,z,.45)||await other(x,z,1)||posts.length&&u-posts.at(-1)[0]<POST.every*.49)continue
    posts.push([r2(u),r2(v)])
  }
  // The foreman on the pavement and the tractor in the lane, both before the start.
  let boss=null;for(const v of [1.5,2,1.2,2.6])for(const u of [-3,-1,1,3,-5,5])for(const side of [1,-1]){if(boss)break;const [x,z]=world(u,side*(wide/2+v));if(!await taken(x,z,.7)&&!await other(x,z,.1)&&!cars.some(o=>o.v*side>0&&Math.abs(o.u-u)<o.w/2+1.2))boss=[r2(u),r2(side*(wide/2+v))]}
  if(!boss)throw Error(q.id+': nowhere to stand')
  const limit=Math.max(...line.slice(1,-1).map((p,i)=>{const a=line[i],b=line[i+2],h=Math.atan2(p[1]-a[1],p[0]-a[0]),g=Math.atan2(b[1]-p[1],b[0]-p[0]);return Math.abs(Math.atan2(Math.sin(g-h),Math.cos(g-h)))*57.3}),0)
  console.log(q.id,'len',len,'wide',[...widths].join('/'),'points',line.length,'sharpest',limit.toFixed(1)+'°','cars',cars.length,'digs',digs.length,'posts',posts.length,'boss',boss.join())
  out.push({id:q.id,title:q.title,part:q.part,len,wide,line,boss,cars:cars.map(k=>[r2(k.u),r2(k.v),r2(k.w),r2(k.d)]),posts,
    digs:some.map(o=>{const [x,z,h]=world(o.u,o.k.v),a=o.dir>0?h:Math.atan2(-Math.sin(h),-Math.cos(h));return {u:r2(o.u),v:r2(o.k.v),x:r2(x),z:r2(z),a:r3(a),house:o.k.v*o.dir>0?0:1,car:{x:r2(o.k.o.x),z:r2(o.k.o.z),a:r3(o.k.o.a),w:r2(o.k.d),l:r2(o.k.w)}}})})
}
const row=q=>`  {id:'${q.id}',title:'${q.title}',part:'${q.part}',len:${q.len},wide:${q.wide},boss:${JSON.stringify(q.boss)},
    line:${JSON.stringify(q.line)},
    cars:${JSON.stringify(q.cars)},
    posts:${JSON.stringify(q.posts)},
    digs:[${q.digs.map(d=>`\n      {u:${d.u},v:${d.v},x:${d.x},z:${d.z},a:${d.a},house:${d.house},car:{x:${d.car.x},z:${d.car.z},a:${d.car.a},w:${d.car.w},l:${d.car.l}}}`).join(',')}]}`
writeFileSync(new URL('../public/night-plough-places.js',import.meta.url),`// B2280: the streets of the night round, made by tools/night-plough-places.mjs from the game's own tiles. line: the middle of the street,
// len and wide in metres; the rest along it and across it (u from the start, v to the right of the way up): where the foreman stands, the
// cars that always stand at the kerb [u, v, length, width], the wooden posts [u, v], and the cars walled in by snow: the strip before each
// one that the shovel clears (its middle, its angle away from the car, the side of it that is the street), and the car itself.
export const streets=[
${out.map(row).join(',\n')}
]
`)
process.exit()
