// B2284: the green bridges (ecoducts): earth with grass and bushes on a concrete tunnel that cars drive through, found in the map
// (tools/extract-green.py) and measured from the laser ground. Writes server/green-bridges.json: for each one the line over the road from
// its foot to its foot with the height of its earth above the sea, how wide it is along the road and the carriageways under it (metres along that line).
//   node tools/green-bridges.mjs green.jsonl [--list]   --list tells of every tunnel what it was taken for
// A tunnel of a car road is one when no building, railway or paved street lies over it, and the map says so (man_made=wildlife_crossing)
// or the laser ground lies `cover` metres over the road along it. What is laid over it after the last flight has no height in the laser:
// there the earth lies `usual` over the road and comes down 1:5.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {E,N,project} from '../public/projection.js'
import {raster} from '../server/land.mjs'
import {unpack} from '../server/highway-profile.mjs'

const RUN=110,cover=4,usual=7.5,fall=5,foot=36,step=4,LEAST=15
const list=readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>JSON.parse(l)),told=process.argv.includes('--list')
const dir=new URL('../.debug/green/',import.meta.url);mkdirSync(dir,{recursive:true})
async function laser(x,z){
  const half=170,w=2*half,e0=Math.round(E+x-half),n1=Math.round(N-z+half),f=new URL(e0+'_'+n1+'.gz',dir);let a
  if(existsSync(f)){const b=gunzipSync(readFileSync(f));a=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}
  else{
    const r=await fetch('https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e0,n1-w,e0+w,n1]+'&WIDTH='+w+'&HEIGHT='+w,{headers:{'User-Agent':'map-build/1.0'}})
    if(!r.ok)throw Error('upstream '+r.status)
    const {read}=raster(Buffer.from(await r.arrayBuffer()));a=Float32Array.from({length:w*w},(_,i)=>read(i%w,Math.floor(i/w)));writeFileSync(f,gzipSync(Buffer.from(a.buffer)))
    await new Promise(r=>setTimeout(r,300))
  }
  return (X,Z)=>{const u=Math.floor(E+X-e0),v=Math.floor(n1-N+Z);return u<0||v<0||u>=w||v>=w?NaN:a[v*w+u]}
}
const profiles=unpack(JSON.parse(gunzipSync(readFileSync(new URL('../server/highways.json.gz',import.meta.url))))),known=([x,z])=>profiles.find(q=>q.line.some((p,i)=>{if(!i)return false;const [a,b]=q.line[i-1],dx=p[0]-a,dz=p[1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a-dx*f,z-b-dz*f)<2}))
const cross=([a,b],[c,d],[e,f],[g,h])=>{const o=(p,q,r,s,t,u)=>Math.sign((r-p)*(u-q)-(s-q)*(t-p));return o(a,b,c,d,e,f)*o(a,b,c,d,g,h)<0&&o(e,f,g,h,a,b)*o(e,f,g,h,c,d)<0} // not where one goes on from the other
const holds=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[u,v]=ring[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const near2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.3
const cars=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road)(_link)?$/,loose=/gravel|ground|unpaved|dirt|sand|grass|earth/
const all=[]
for(const q of list){
  const line=q.line.map(project),a=line[0],b=line.at(-1),length=Math.hypot(b[0]-a[0],b[1]-a[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],u=[(b[0]-a[0])/length,(b[1]-a[1])/length]
  const over=q.by.map(w=>({...w,line:w.line.map(project)})),t={id:q.id,tags:q.tags,length,mid,u,a,b,over},meets=w=>w.line.some((p,i)=>i&&line.some((s,k)=>k&&cross(line[k-1],s,w.line[i-1],p)))||w.tags.building&&holds(w.line,...mid)
  const on=w=>!w.tags.tunnel&&!(+w.tags.layer<0)
  t.wild=over.find(w=>w.tags.man_made==='wildlife_crossing'&&holds(w.line,...mid))
  t.why=length<LEAST?'short':over.some(w=>w.tags.building&&meets(w))?'under a building':over.some(w=>w.tags.railway&&!/razed|abandoned|proposed|disused/.test(w.tags.railway)&&on(w)&&meets(w))?'under a railway'
    :over.some(w=>cars.test(w.tags.highway||'')&&!loose.test(w.tags.surface||'')&&on(w)&&meets(w))?'under a street':''
  if(!t.why){
    t.ground=await laser(...mid)
    const at=s=>t.ground(mid[0]+u[0]*s,mid[1]+u[1]*s),out=[-1,1].map(k=>at(k*(length/2+10))),road=Math.max(...out),inner=[];for(let s=-length*.35;s<=length*.35;s+=2)inner.push(at(s))
    t.road=(out[0]+out[1])/2;t.earth=inner.filter(h=>h>road+cover).length/inner.length
    if(!t.wild&&t.earth<.8)t.why='no earth over it ('+Math.round(t.earth*100)+' %)'
  }
  all.push(t)
}
if(told)for(const t of all)console.log(t.id,t.tags.highway,t.tags.name||'',t.mid.map(Math.round)+'',Math.round(t.length)+' m',t.why||(t.wild?'GREEN (map)':'GREEN (laser)'))
const groups=[]
for(const t of all)if(!t.why){const g=groups.find(g=>g.some(q=>Math.hypot(q.mid[0]-t.mid[0],q.mid[1]-t.mid[1])<30&&Math.abs(q.u[0]*t.u[0]+q.u[1]*t.u[1])>.9));if(g)g.push(t);else groups.push([t])}
const r1=v=>+v.toFixed(1),r2=v=>+v.toFixed(2)
const bridges=groups.map(g=>{
  // Its frame: u along the road, v over it.
  const lead=g.reduce((p,q)=>q.length>p.length?q:p),U=[0,0];for(const q of g){const k=q.u[0]*lead.u[0]+q.u[1]*lead.u[1]<0?-1:1;U[0]+=q.u[0]*k;U[1]+=q.u[1]*k}
  const l=Math.hypot(...U),u=[U[0]/l,U[1]/l],n=[-u[1],u[0]],c=[0,1].map(i=>g.reduce((s,q)=>s+q.mid[i],0)/g.length)
  const across=q=>(q.mid[0]-c[0])*n[0]+(q.mid[1]-c[1])*n[1],along=p=>(p[0]-c[0])*u[0]+(p[1]-c[1])*u[1]
  const mean=k=>g.reduce((s,q)=>s+[along(q.a),along(q.b)].sort((a,b)=>a-b)[k],0)/g.length,s0=mean(0),s1=mean(1),mid=(s0+s1)/2,width=s1-s0
  const lanes=g.map(q=>r1(across(q))).sort((a,b)=>a-b),road=g.reduce((s,q)=>s+q.road,0)/g.length,measured=g.some(q=>q.earth>.3)
  const at=(s,v)=>[c[0]+u[0]*(mid+s)+n[0]*v,c[1]+u[1]*(mid+s)+n[1]*v],line=[]
  const reach=measured?foot:6+usual*fall+12,from=lanes[0]-reach,to=lanes.at(-1)+reach,count=Math.round((to-from)/step),center=(lanes[0]+lanes.at(-1))/2,flat=(lanes.at(-1)-lanes[0])/2+6
  for(let k=0;k<=count;k++){
    const v=from+(to-from)*k/count,seen=[];for(let s=-width/2+5;s<=width/2-5;s+=2)for(const d of [-1,0,1])seen.push(g[0].ground(...at(s,v+d)))
    seen.sort((a,b)=>a-b)
    const lane=v>lanes[0]-9&&v<lanes.at(-1)+9 // where the laser went into an open side of the tunnel
    line.push([v,measured?seen[Math.floor(seen.length*(lane?.8:.5))]:road+Math.max(0,usual-Math.max(0,Math.abs(v-center)-flat)/fall)])
  }
  // Over the carriageways the laser has the earth in places only: there it is as high as a string pulled over it.
  if(measured){
    const i0=line.findIndex(p=>p[0]>lanes[0]-12),i1=line.findLastIndex(p=>p[0]<lanes.at(-1)+12)
    for(let i=i0;i<i1;){let k=i+1;for(let m=i+2;m<=i1;m++)if((line[m][1]-line[i][1])*(k-i)>=(line[k][1]-line[i][1])*(m-i))k=m;for(let m=i+1;m<k;m++)line[m][1]=line[i][1]+(line[k][1]-line[i][1])*(m-i)/(k-i);i=k}
  }
  // Even: what grows on it and the flight's own noise are not in it.
  const h=line.map(([,y],i)=>{let s=0,w=0;for(let k=-2;k<=2;k++){const q=line[i+k];if(q){const e=3-Math.abs(k);s+=q[1]*e;w+=e}}return s/w})
  // A lesser road under it has no profile of server/highways.json.gz along all of it: its own, from the laser ground, RUN metres on both ways, straight
  // from end to end of the tunnel.
  const roads=g.filter(q=>!/^(trunk|primary|secondary|motorway)$/.test(q.tags.highway)).map(q=>{
    const next=(p,from)=>q.over.filter(w=>w.tags.highway&&!w.tags.tunnel&&!w.used).find(w=>{const l=w.line,k=near2(l[0],p)?1:near2(l.at(-1),p)?-1:0;if(!k)return false;const o=k>0?l:l.toReversed(),a=[o[1][0]-p[0],o[1][1]-p[1]],b=[p[0]-from[0],p[1]-from[1]];return (a[0]*b[0]+a[1]*b[1])/Math.hypot(...a)/Math.hypot(...b)>.7&&(w.used=o)})
    const go=(p,from)=>{const l=[p];for(let w,left=RUN;left>0&&(w=next(l.at(-1),l.at(-2)||from));)for(const e of w.used.slice(1)){const o=l.at(-1),d=Math.hypot(e[0]-o[0],e[1]-o[1]),f=Math.min(1,left/d);l.push([o[0]+(e[0]-o[0])*f,o[1]+(e[1]-o[1])*f]);left-=d;if(left<=0)break}return l}
    const back=go(q.a,q.b).toReversed(),on=go(q.b,q.a),line=[...back,...on],s=[0];for(let i=1;i<line.length;i++)s.push(s[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
    const in0=s[back.length-1]-6,in1=s[back.length]+6,total=s.at(-1),n=Math.round(total/5),pts=Array.from({length:n+1},(_,k)=>{const v=total*k/n;let i=1;while(i<s.length-1&&s[i]<v)i++;const e=(v-s[i-1])/(s[i]-s[i-1]);return {v,x:line[i-1][0]+(line[i][0]-line[i-1][0])*e,z:line[i-1][1]+(line[i][1]-line[i-1][1])*e}}),open=pts.filter(p=>p.v<=in0||p.v>=in1)
    for(const p of open)p.h=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>q.ground(p.x+a,p.z+b)).sort((a,b)=>a-b)[2]
    const i0=open.findLast(p=>p.v<=in0),i1=open.find(p=>p.v>=in1);for(const p of pts)if(p.h===undefined)p.h=i0.h+(i1.h-i0.h)*(p.v-i0.v)/(i1.v-i0.v)
    // A link between highways has a profile there, which ends in the tunnel: over that one.
    return {rank:(known(q.mid)?.rank??98)-.5,line:pts.map((p,i)=>{let e=0,w=0;for(let k=-5;k<=5;k++){const m=pts[i+k];if(m){const c=6-Math.abs(k);e+=m.h*c;w+=c}}return [r1(p.x),r1(p.z),r2(e/w)]})}
  })
  const name=g.map(q=>q.wild?.tags.name).find(Boolean)
  return {id:'green-'+at(0,0).map(Math.round).join(','),...name&&{name},measured,ways:g.map(q=>q.id),road:r2(road),width:r1(width),lanes:lanes.map(v=>r1(v-from)),...roads.length&&{roads},line:line.map(([v],i)=>[...at(0,v).map(r1),r2(h[i])])}
})
for(const b of bridges)console.log(b.id,b.name||'',b.width+' m wide, carriageways at '+b.lanes+(b.roads?', lesser roads '+b.roads.map(({line:l})=>l[0][2]+'…'+l.at(-1)[2]+' ('+l.length*5+' m)').join(', '):'')+', road '+b.road+', earth '+b.line.map(p=>p[2]).join(' ')+(b.measured?'':' (not in the laser)'))
writeFileSync(new URL('../server/green-bridges.json',import.meta.url),'{"source":"OpenStreetMap; Maa- ja Ruumiamet, laser ground (dtm-1)","bridges":[\n'+bridges.map(b=>JSON.stringify(b)).join(',\n')+'\n]}\n')
console.log(list.length+' tunnels, '+bridges.length+' green bridges');process.exit(0)
