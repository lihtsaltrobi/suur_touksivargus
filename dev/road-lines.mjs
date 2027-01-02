// B2448: lays the streets of tiles as the page does (street-job-rules.js) and walks along their highways on what was laid: how wide the
// asphalt is every 2 m and whether there is paint on its middle. It lists where the asphalt grows or shrinks at a step, and where the middle
// line stops and starts on a road that goes on alike, more than `clear` metres from the nearest other road. Plain node, without the heights.
// node dev/road-lines.mjs [--at i,j;i,j…] [--tiles 120 (that many, spread over Estonia's numbered roads)] [--seed 1] [--all-roads] [--top 30]
import {pathToFileURL} from 'node:url'
process.env.OFFLINE='1'
const {data,archiveTiles,ruralTiles}=await import('../server/geo.mjs')
const {joinStreets}=await import('../public/tile-prep-rules.js')
const {prepare}=await import('../public/grades.js')
const {layStreets,streetData}=await import('../public/street-job-rules.js')
const {finish}=await import('../public/build-steps.js')
const {T}=await import('../public/art.js')
const {look}=await import('../public/road-surface.js')
const {laneMarks}=await import('../public/traffic.js')
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const clear=30,GAP=+opt('gap',13.5),STEP=.7,top=+opt('top',30),every=argv.includes('--all-roads')
const triangulate=ring=>T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[])
export async function lay(i,j){
  const d=await data('tile',i,j),t={x:i*300,z:j*300,...d,...joinStreets([...d.ways,...d.reach||[]],d.ways.length,d.beyond||[],[i*300,j*300])}
  Object.assign(t,{grades:prepare(d.grades||[],14.8),solids:[],lots:[],props:[],decks:[],lie:null,crossings:d.crossings||[],grid:null})
  return {t,...finish(layStreets(finish(streetData(t,{free:()=>true,triangulate,snow:false,season:'summer'})))) }
}
// Which kinds of surface lie over a point: 1 a carriageway, 2 paint.
function cover({surface:{attributes,index}}){
  const of=name=>attributes.find(a=>a[0]===name)[2],P=of('position'),S=of('slush'),R=of('rank'),C=of('color'),cells=new Map()
  for(let k=0;k<index.length;k+=3){
    const [a,b,c]=[index[k],index[k+1],index[k+2]],s=Math.max(S[a],S[b],S[c]),kind=S[a]===3&&C[3*a]>.8?2:s<=1.01&&R[a]===5?1:0;if(!kind)continue
    if(Math.abs((P[3*b]-P[3*a])*(P[3*c+2]-P[3*a+2])-(P[3*b+2]-P[3*a+2])*(P[3*c]-P[3*a]))<2e-3)continue // no size
    const q=[P[3*a],P[3*a+2],P[3*b],P[3*b+2],P[3*c],P[3*c+2],kind],x0=Math.min(q[0],q[2],q[4]),x1=Math.max(q[0],q[2],q[4]),z0=Math.min(q[1],q[3],q[5]),z1=Math.max(q[1],q[3],q[5])
    for(let u=Math.floor(x0/4);u<=Math.floor(x1/4);u++)for(let v=Math.floor(z0/4);v<=Math.floor(z1/4);v++){const e=u*100003+v;let l=cells.get(e);if(!l)cells.set(e,l=[]);l.push(q)}
  }
  return (x,z,kind)=>{for(const [a,b,c,d,e,f,k] of cells.get(Math.floor(x/4)*100003+Math.floor(z/4))||[]){if(k!==kind)continue
    const u=(c-a)*(z-b)-(d-b)*(x-a),v=(e-c)*(z-d)-(f-d)*(x-c),w=(a-e)*(z-f)-(b-f)*(x-e);if(u>=-1e-4&&v>=-1e-4&&w>=-1e-4||u<=1e-4&&v<=1e-4&&w<=1e-4)return true}return false}
}
const gapTo=(line,x,z)=>{let best=Infinity;for(let k=1;k<line.length;k++){const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))}return best}
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
// What is wrong in one tile: {steps, gaps, metres}.
export async function walk(i,j){
  const steps=[],gaps=[];let metres=0;const laid=await lay(i,j),none={steps,gaps,metres}
  const {t}=laid,d0=t;if(!laid.surface)return none
  const on=cover(laid),inside=(x,z)=>Math.abs(x-t.x)<149&&Math.abs(z-t.z)<149,ways=t.ways.filter(w=>w.width>=5&&!w.passage&&w.line.length>1)
  // The roads as driven: a way and what runs on from it.
  const used=new Set()
  for(const first of ways){
    if(used.has(first)||first.bridge||!(every||first.road!==undefined||/—/.test(first.name||'')))continue
    let line=first.line.map(p=>[p[0],p[1],first]);used.add(first)
    for(const end of [1,0])for(;;){
      const p=end?line.at(-1):line[0],q=end?line.at(-2):line[1],l=Math.hypot(p[0]-q[0],p[1]-q[1])||1
      const here=ways.flatMap(w=>used.has(w)?[]:key(w.line[0])===key(p)?[[w,w.line]]:key(w.line.at(-1))===key(p)?[[w,[...w.line].reverse()]]:[])
      const next=here.map(([w,m])=>[w,m,((m[1][0]-m[0][0])*(p[0]-q[0])+(m[1][1]-m[0][1])*(p[1]-q[1]))/l/(Math.hypot(m[1][0]-m[0][0],m[1][1]-m[0][1])||1)]).filter(e=>e[2]>.9&&!e[0].bridge).sort((a,b)=>b[2]-a[2])[0];if(!next)break
      used.add(next[0]);const more=next[1].slice(1).map(p=>[p[0],p[1],next[0]]);line=end?[...line,...more]:[...more.reverse(),...line]
    }
    const mine=new Set(line.map(p=>p[2])),others=ways.filter(w=>!mine.has(w)||w.bridge),small=t.ways.filter(w=>w.width<5),halts=[...t.stops||[],...d0.stops||[]].map(s=>[s.x??s[0],s.z??s[1]])
    const free_=(X,Z)=>inside(X+14*Math.sign(X-t.x),Z+14*Math.sign(Z-t.z))&&others.every(w=>gapTo(w.line,X,Z)>clear+w.width/2)&&small.every(w=>w.line.length<2||gapTo(w.line,X,Z)>18)&&halts.every(h=>Math.hypot(h[0]-X,h[1]-Z)>45)
    let s=0,was=null,paint=null,free=true
    for(let k=1;k<line.length;k++){
      const [x,z]=line[k-1],[u,v]=line[k],way=line[k][2],len=Math.hypot(u-x,v-z);if(len<.05)continue
      const dx=(u-x)/len,dz=(v-z)/len
      for(let d=0;d<len;d+=.5){
        const X=x+dx*d,Z=z+dz*d;s+=Math.min(.5,len-d);if(!inside(X,Z)){was=null;paint=null;free=true;continue}
        metres+=.5
        const far=others.every(w=>gapTo(w.line,X,Z)>clear+w.width/2)
        const wants=look(way).paved&&look(way).lined&&!way.oneway
        if(wants&&[-.12,0,.12].some(o=>on(X+dz*o,Z-dx*o,2))){if(paint!==null&&free&&s-paint>GAP)gaps.push([Math.round(X),Math.round(Z),+(s-paint).toFixed(1),(way.name||'-')+' '+way.width+' ('+i+','+j+')']);paint=s;free=true}
        else if(!wants){paint=null}
        if(!far)free=false
        if(Math.round(s*2)%4===0){
          const side=e=>{let o=0;while(o<14&&[0,.3,-.3].some(m=>on(X+dx*m+dz*e*(o+.1),Z+dz*m-dx*e*(o+.1),1)))o+=.1;return o}
          const w=side(1)+side(-1),far=free_(X,Z)
          if(was&&far&&was.far&&Math.abs(w-was.w)>=STEP)steps.push([Math.round(X),Math.round(Z),was.w.toFixed(1)+' -> '+w.toFixed(1),(way.name||'-')+' '+way.width+' ('+i+','+j+')'])
          was={w,far}
        }
      }
    }
    if(paint!==null&&free&&s-paint>GAP)gaps.push([line.at(-1)[0]|0,line.at(-1)[1]|0,+(s-paint).toFixed(1),(first.name||'-')+' '+first.width+' end ('+i+','+j+')'])
  }
  return {steps,gaps,metres}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  let list=opt('at',null)?.split(';').map(p=>p.split(',').map(Number))
  if(!list){
    const all=[];for await(const [i,j,t] of archiveTiles(ruralTiles()))if(t.ways?.some(w=>w.width>=7&&/—/.test(w.name||'')))all.push([i,j])
    let s=+opt('seed',1);const rnd=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296,n=+opt('tiles',120);list=[];while(list.length<n)list.push(all[Math.floor(rnd()*all.length)])
  }
  const steps=[],gaps=[];let metres=0,done=0
  for(const [i,j] of list){
    try{const t=await walk(i,j);steps.push(...t.steps);gaps.push(...t.gaps);metres+=t.metres}catch(e){console.error(i,j,e.message);continue}
    if(++done%20===0)console.error(done+' tiles')
  }
  console.log(done+' tiles, '+Math.round(metres/1000)+' km of road: '+steps.length+' steps of the asphalt, '+gaps.length+' gaps of the middle line')
  for(const [what,l] of [['steps',steps],['gaps',gaps]]){console.log(what);for(const q of l.slice(0,top))console.log('  '+q.join('  '))}
  process.exit()
}
