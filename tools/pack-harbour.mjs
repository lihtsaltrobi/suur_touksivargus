// B1394: the floating jetties of Tallinn's yacht harbours, from OpenStreetMap, into public/harbour-data.js.
// Usage: node tools/pack-harbour.mjs <overpass.json>, the answer to
//   [out:json];way["man_made"="pier"](59.43,24.70,59.48,24.84);out geom;
// Each jetty becomes a straight strip [x, z, u, v, width]: its middle line and width in metres. Strips that the
// game's own coast already shows as land are left out.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'

const areas={vanasadam:[1300,-560,1530,-320],noblessner:[-420,-1900,70,-1500],lennusadam:[60,-1800,295,-1615],pirita:[4700,-3700,5010,-3180]}
const coast=JSON.parse(gunzipSync(readFileSync(new URL('../server/coast.json.gz',import.meta.url))))
const sea=(x,z)=>{
  const i=Math.round(x/300),j=Math.round(z/300)
  return (coast[i+','+j]||[]).some(([a,b,u,v])=>x-i*300>=a&&x-i*300<=b&&z>=u&&z<=v)
}
const ways=JSON.parse(readFileSync(process.argv[2],'utf8')).elements.filter(e=>e.geometry&&e.tags?.man_made==='pier')
// A closed outline: the rectangle along its longest edge, if it fills that rectangle well enough.
function strip(ring){
  let best=0,c=1,s=0
  for(let i=1;i<ring.length;i++){const dx=ring[i][0]-ring[i-1][0],dz=ring[i][1]-ring[i-1][1],l=Math.hypot(dx,dz);if(l>best){best=l;c=dx/l;s=dz/l}}
  const u=ring.map(([x,z])=>x*c+z*s),v=ring.map(([x,z])=>z*c-x*s),[a,b,d,e]=[Math.min(...u),Math.max(...u),Math.min(...v),Math.max(...v)]
  let area=0;for(let i=1;i<ring.length;i++)area+=(ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1])/2
  if(Math.abs(area)<(b-a)*(e-d)*.55)return
  const m=(d+e)/2,at=q=>[q*c-m*s,q*s+m*c]
  return b-a>=e-d?[...at(a),...at(b),e-d]:undefined
}
const out={}
for(const [name,[x0,z0,x1,z1]] of Object.entries(areas)){
  const list=[]
  const add=(x,z,u,v,w)=>{
    const l=Math.hypot(u-x,v-z);if(l<4)return
    let wet=0;for(let i=0;i<=10;i++)wet+=sea(x+(u-x)*i/10,z+(v-z)*i/10)
    if(wet<8||[[x,z],[u,v]].some(([a,b])=>a<x0||a>x1||b<z0||b>z1))return
    list.push([x,z,u,v,w].map(q=>Math.round(q*10)/10))
  }
  for(const {geometry} of ways){
    const line=geometry.map(q=>project([q.lon,q.lat])),closed=line.length>3&&line[0][0]===line.at(-1)[0]&&line[0][1]===line.at(-1)[1]
    if(closed){const s=strip(line);if(s)add(...s.slice(0,4),Math.max(1.2,Math.min(4,s[4])))}
    else for(let i=1;i<line.length;i++){const l=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);add(...line[i-1],...line[i],l<16?1.2:2.4)}
  }
  // Fingers across a jetty whose own outline is a comb: the jetty runs through their middles.
  const lone=list.filter(a=>a[4]===1.2&&!list.some(b=>b[4]>1.2&&near(b,(a[0]+a[2])/2,(a[1]+a[3])/2)<9))
  for(const row of rows(lone))add(...row,2.4)
  // A long jetty that touches the shore nowhere gets a gangway: it goes on straight until it reaches land.
  for(const a of list)if(a[4]>1.2&&Math.hypot(a[2]-a[0],a[3]-a[1])>40){
    const l=Math.hypot(a[2]-a[0],a[3]-a[1]),c=(a[2]-a[0])/l,s=(a[3]-a[1])/l
    const gap=way=>{for(let d=0;d<45;d++)if(!sea(way>0?a[2]+c*d:a[0]-c*d,way>0?a[3]+s*d:a[1]-s*d))return d;return 99}
    const [back,on]=[gap(-1),gap(1)];if(Math.min(back,on)<4||Math.min(back,on)>45)continue
    const r=q=>Math.round(q*10)/10
    if(on<back){a[2]=r(a[2]+c*(on+1));a[3]=r(a[3]+s*(on+1))}else{a[0]=r(a[0]-c*(back+1));a[1]=r(a[1]-s*(back+1))}
  }
  // The same jetty mapped twice, as an outline and as a line.
  out[name]=list.filter((a,i)=>!list.some((b,j)=>j!==i&&(b[4]>a[4]||b[4]===a[4]&&j<i)&&near(b,a[0],a[1])<b[4]/2+.3&&near(b,a[2],a[3])<b[4]/2+.3))
  console.log(name,out[name].length)
}
function near([x,z,u,v],a,b){const dx=u-x,dz=v-z,t=Math.max(0,Math.min(1,((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz)));return Math.hypot(a-x-t*dx,b-z-t*dz)}
function rows(list){
  const left=[...list],found=[]
  while(left.length){
    const row=[left.pop()]
    for(let i=0;i<left.length;i++)if(row.some(a=>Math.min(Math.hypot(a[0]-left[i][0],a[1]-left[i][1]),Math.hypot(a[0]-left[i][2],a[1]-left[i][3]),Math.hypot(a[2]-left[i][0],a[3]-left[i][1]),Math.hypot(a[2]-left[i][2],a[3]-left[i][3]))<11)){row.push(left.splice(i,1)[0]);i=-1}
    if(row.length<6)continue
    // Across the fingers, through the middle of them all.
    const f=row[0],l=Math.hypot(f[2]-f[0],f[3]-f[1]),c=-(f[3]-f[1])/l,s=(f[2]-f[0])/l
    const mid=row.map(a=>[(a[0]+a[2])/2,(a[1]+a[3])/2]),mx=mid.reduce((n,q)=>n+q[0],0)/mid.length,mz=mid.reduce((n,q)=>n+q[1],0)/mid.length
    const u=mid.map(([x,z])=>(x-mx)*c+(z-mz)*s),a=Math.min(...u)-3,b=Math.max(...u)+3
    found.push([mx+a*c,mz+a*s,mx+b*c,mz+b*s])
  }
  return found
}
// Berths: side by side along both sides of each jetty, wherever a boat has water under it and nothing else in its way.
const sizes=[[9.4,3],[7.6,2.6],[8,2.8],[5.6,2.1]]
let seed=1394
const rand=()=>(seed=(seed*16807)%2147483647)/2147483647
const hull=([x,z,a,l,b],n=5)=>{
  const c=-Math.sin(a),s=-Math.cos(a),q=[]
  for(let i=0;i<=n;i++)for(const j of [-1,0,1]){const u=l*(i/n-.5),v=b/2*j;q.push([x+c*u-s*v,z+s*u+c*v])}
  return q
}
const inside=([x,z,a,l,b],u,v,r)=>{const c=-Math.sin(a),s=-Math.cos(a),dx=u-x,dz=v-z;return Math.abs(dx*c+dz*s)<l/2+r&&Math.abs(dz*c-dx*s)<b/2+r}
const moorings={}
for(const [name,list] of Object.entries(out)){
  const boats=[]
  for(const [x,z,u,v,w] of list){
    if(w<1.3)continue
    const l=Math.hypot(u-x,v-z),c=(u-x)/l,s=(v-z)/l
    for(const side of [-1,1])for(let d=2;d<l-1;){
      const type=Math.floor(rand()*4),[len,beam]=sizes[type],off=side*(w/2+.5+len/2),m=d+beam/2
      const a=Math.atan2(-s*side,c*side)+(rand()<.3?Math.PI:0),q=[x+c*m-s*off,z+s*m+c*off,a,len,beam]
      const free=hull(q).every(([a,b])=>sea(a,b)&&!list.some(j=>near(j,a,b)<j[4]/2+.25)&&!boats.some(o=>inside(o,a,b,.35)))&&!boats.some(o=>hull(o).some(([a,b])=>inside(q,a,b,.35)))
      if(free){boats.push([...q,type]);d+=beam+.9}else d+=.7
    }
  }
  // No harbour is full: at most this many, spread evenly.
  const most=84,share=Math.min(1,most/boats.length)
  moorings[name]=boats.filter((_,i)=>Math.floor((i+1)*share)>Math.floor(i*share)).map(([x,z,a,,,type])=>[Math.round(x*10)/10,Math.round(z*10)/10,Math.round(Math.atan2(Math.sin(a),Math.cos(a))*100),type])
  console.log(name,'boats',boats.length)
}
const text=o=>JSON.stringify(o).replace(/("\w+":)/g,'\n  $1')+'\n'
writeFileSync(new URL('../public/harbour-data.js',import.meta.url),'// Made by tools/pack-harbour.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0).\n'+
  '// Floating jetties: [x, z, u, v, width] in metres.\nexport const jetties='+text(out)+
  '// Berths for yachts: [x, z, heading in hundredths of a radian, type].\nexport const moorings='+text(moorings))
