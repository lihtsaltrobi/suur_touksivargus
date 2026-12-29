// B2160: where the platforms of the halts stand, for public/rail-stops.js: each platform mapped in OpenStreetMap becomes
// a boarding point 3.6 m beside the middle of its track, as near the middle of the real platform as lets it run longest
// along that track. A halt on a double line has a platform by each track, or one island between the two (deep: how far
// behind the point its other track's edge may lie). Prints the rows; the names to lay are arguments, or the line below.
//   node tools/lay-halts.mjs [name ...]     (asks Overpass once, kept in .test/halts.json)
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {project,inverse} from '../public/projection.js'
import {rails,off} from '../server/train-stops.mjs'
import {reach} from '../public/platform-rules.js'

// B2161: the ones after Männiku are the rest of the country, line by line.
const names=process.argv.length>2?process.argv.slice(2):['Lilleküla','Tondi','Järve','Rahumäe','Nõmme','Hiiu','Kivimäe','Pääsküla','Laagri','Urda','Padula','Saue','Valingu',
  'Vasalemma','Kibuna','Laitse','Jaanika','Riisipere','Kitseküla','Ülemiste','Vesse','Lagedi','Kulli','Aruküla','Raasiku','Parila','Kehra','Lahinguvälja','Mustjõe',
  'Tallinn-Väike','Liiva','Valdeku','Männiku',
  'Kulna','Niitvälja','Klooga','Klooga-Aedlinn','Põllküla','Laoküla','Kloogaranna','Nelijärve','Jäneda','Lehtse',
  'Kadrina','Kabala','Sonda','Kiviõli','Püssi','Kohtla-Nõmme','Oru','Vaivara','Tamsalu','Kiltsi','Rakke','Vägeva','Pedja','Kaarepere','Tabivere','Kärkna',
  'Aardla','Ropka','Nõo','Tõravere','Peedu','Palupera','Puka','Mägiste','Keeni','Sangaste',
  'Kirsi','Ülenurme','Uhti','Reola','Vana-Kuuste','Rebase','Vastse-Kuuste','Valgemetsa','Kiidjärve','Taevaskoja','Holvandi','Ruusa','Veriora','Ilumetsa','Orava','Piusa',
  'Saku','Kasemetsa','Kiisa','Roobuka','Vilivere','Kohila','Lohu','Hagudi','Keava','Lelle','Käru','Taikse','Kärevere','Ollepa','Võhma','Olustvere','Sürgavere']
const kept=new URL('../.test/halts.json',import.meta.url)
if(!existsSync(kept)){
  const box='(57.5,23.3,59.75,28.3)'
  const query=`[out:json][timeout:120];(node["railway"~"^(halt|station)$"]${box};way["railway"="platform"]${box};way["public_transport"="platform"]["train"="yes"]${box};);out geom;`
  const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'halt-tool'}})
  if(!r.ok)throw Error('Overpass '+r.status)
  mkdirSync(new URL('./',kept),{recursive:true});writeFileSync(kept,await r.text())
}
const {elements}=JSON.parse(readFileSync(kept))
const nodes=elements.filter(e=>e.type==='node'&&/^(halt|station)$/.test(e.tags?.railway)).map(n=>{const [x,z]=project([n.lon,n.lat]);return {id:n.id,name:n.tags.name,x,z}})
const nodeAt=(x,z)=>nodes.reduce((m,n)=>Math.hypot(n.x-x,n.z-z)<Math.hypot(m.x-x,m.z-z)?n:m)
// A platform along its longest side: its middle c, its way d and its length.
const platforms=elements.filter(e=>e.type==='way'&&e.geometry?.length>1).map(e=>{
  const g=e.geometry.map(p=>project([p.lon,p.lat])),closed=g.length>3&&Math.hypot(g[0][0]-g.at(-1)[0],g[0][1]-g.at(-1)[1])<.01
  let d=[g.at(-1)[0]-g[0][0],g.at(-1)[1]-g[0][1]]
  if(closed){let l=0;for(let i=1;i<g.length;i++){const q=[g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]];if(Math.hypot(...q)>l){l=Math.hypot(...q);d=q}}}
  const l=Math.hypot(...d);d=d.map(v=>v/l)
  const u=g.map(q=>q[0]*d[0]+q[1]*d[1]),v=g.map(q=>q[1]*d[0]-q[0]*d[1]),mu=(Math.min(...u)+Math.max(...u))/2,mv=closed?(Math.min(...v)+Math.max(...v))/2:v.reduce((s,q)=>s+q,0)/v.length
  return {id:e.id,c:[mu*d[0]-mv*d[1],mu*d[1]+mv*d[0]],d,long:Math.max(...u)-Math.min(...u)}
}).filter((p,i,all)=>!all.slice(0,i).some(q=>Math.hypot(q.c[0]-p.c[0],q.c[1]-p.c[1])<6)) // Lehtse: each both as a line and as an area
const round=(v,n)=>+v.toFixed(n)
for(const name of names){
  const node=nodes.find(n=>n.name===name);if(!node)throw Error('no halt '+name)
  const near=rails.filter(l=>l.some((p,i)=>i&&off([node.x,node.z],l[i-1],p)<400))
  // The tracks beside a platform u metres along it: metres to its right (+) and left.
  const beside=(p,u)=>{
    const list=[];for(const l of near)for(let i=1;i<l.length;i++){
      const [[a,b],[c,e]]=[l[i-1],l[i]].map(([x,z])=>[(x-p.c[0])*p.d[0]+(z-p.c[1])*p.d[1]-u,(z-p.c[1])*p.d[0]-(x-p.c[0])*p.d[1]])
      if((a>0)!==(c>0)){const v=b-(e-b)*a/(c-a);if(Math.abs(v)<14)list.push(v)}
    }
    return {right:Math.min(...list.filter(v=>v>0)),left:-Math.max(...list.filter(v=>v<0))}
  }
  const here=platforms.filter(p=>Math.hypot(p.c[0]-node.x,p.c[1]-node.z)<220&&nodeAt(...p.c)===node&&Object.values(beside(p,0)).some(v=>v<8)).sort((a,b)=>Math.hypot(a.c[0]-node.x,a.c[1]-node.z)-Math.hypot(b.c[0]-node.x,b.c[1]-node.z))
  if(!here.length||here.length>2)throw Error(name+': '+here.length+' platforms')
  const laid=here.map((p,n)=>{
    const {right,left}=beside(p,0),other=here[1-n],ends=[-.4,.4].map(f=>beside(p,f*p.long)),wide=right+left
    // Two platforms side by side have the main tracks between them; else the nearest track is the platform's.
    const across=other&&(other.c[1]-p.c[1])*p.d[0]-(other.c[0]-p.c[0])*p.d[1],along=other&&Math.abs((other.c[0]-p.c[0])*p.d[0]+(other.c[1]-p.c[1])*p.d[1])
    const side=other&&along<60&&Math.min(right,left)<8&&(across>0?right:left)<8?Math.sign(across):right<left?1:-1
    const island=!other&&wide<14&&ends.every(q=>Math.abs(q.right+q.left-wide)<1.2)
    // The track's points along the platform.
    const track=u=>{const q=beside(p,u),v=side>0?q.right:-q.left;return Number.isFinite(v)?[p.c[0]+p.d[0]*u-p.d[1]*v,p.c[1]+p.d[1]*u+p.d[0]*v]:null}
    const want=Math.min(120,Math.round(p.long));let best=null
    for(let u=0;Math.abs(u)<=Math.max(0,(p.long-want)/2+10);u=u>0?-u:-u+5)for(const h of [8,20,35,50]){
      const m=track(u),a=track(u-h),b=track(u+h);if(!m||!a||!b)continue
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,nx=side*dz,nz=-side*dx // from the track to the platform
      const s={x:m[0]+3.6*nx,z:m[1]+3.6*nz,a:Math.atan2(nx,nz)},L=reach(near,s,want)
      if(!best||L>best.L)best={s,L,u}
    }
    if(!best)throw Error(name+': no track by '+p.id)
    const {s,L,u}=best,[lon,lat]=inverse(s.x,s.z)
    return {row:[name+(n?' 2':''),...n?[name]:[],round(lon,7),round(lat,7),round(s.a,5),want,...island?[round(wide-3.6,1)]:[]],L,note:`OSM w${p.id}${n?'':', halt n'+node.id}`,u}
  })
  for(const q of laid)console.log('  '+JSON.stringify(q.row).replaceAll('"',"'")+', // '+q.note+(process.env.SAY?'  runs '+q.L+' m, '+q.u+' m from the middle':''))
}
