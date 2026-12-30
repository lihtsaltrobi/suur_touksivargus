// B2262: the houses of the countryside: what they are drawn as, per kind of place, and that the cities' have not changed.
//   node dev/houses-check.mjs --places [--n 0]              ten farms and five small towns in different counties, drawn by a fixed seed, each with a view from its road
//   node dev/houses-check.mjs --count --before ROOT         the share of house types in the open, villages, small towns and towns (every 25th tile of the country)
//   node dev/houses-check.mjs --cities --before ROOT        every house of Tallinn, Tartu and Pärnu: its type, look, height and roof; and the walls of some tiles, number by number
//   node dev/houses-check.mjs --build --before ROOT         the ms the houses of the places' tiles take to build, and their triangles
// ROOT: another checkout (docs/screenshots.md). --db FILE: a server's disk cache with the building model (elevation.sqlite), --beforedb FILE: the older one's.
// Fills nothing: a municipality that is not in the file has only the map's houses.
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {DatabaseSync} from 'node:sqlite'
process.env.OFFLINE='1'
const here=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const {values:o}=parseArgs({options:{places:{type:'boolean'},count:{type:'boolean'},cities:{type:'boolean'},build:{type:'boolean'},before:{type:'string'},db:{type:'string',default:'.debug/elevation.sqlite'},beforedb:{type:'string'},json:{type:'boolean'},every:{type:'string',default:'25'}}})
const SEED=2262
function random(seed){let a=seed>>>0;return ()=>{a=a+0x6d2b79f5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const area=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
const mid=l=>{let x=0,z=0;for(const p of l){x+=p[0];z+=p[1]}return [x/l.length,z/l.length]}

// One checkout with its own server data, building model and client rules.
async function load(root,db){
  const at=p=>import(pathToFileURL(resolve(root,p)).href)
  const [geo,lod2,city,walls,parts,job,areas,settled]=await Promise.all(['server/geo.mjs','server/lod2.mjs','public/city.js','public/facade-walls.js','public/facade-kit-parts.js','public/house-job-rules.js','server/areas.mjs','server/settled.mjs'].map(at))
  const file=new DatabaseSync(resolve(here,db),{readOnly:true}),has=n=>file.prepare('SELECT 1 FROM sqlite_master WHERE name=?').get(n)
  const v=settled.countryside&&has('lod2_v4')?'v4':'v3',row=file.prepare(`SELECT blocks FROM lod2_${v} WHERE tile=?`)
  const top=(i,j)=>lod2.mergeAreas(lod2.areasAt(i,j).map(z=>{const r=row.get(z+'|'+i+','+j);return r?JSON.parse(r.blocks):[]})).map(lod2.tidy)
  const tile=async(i,j)=>{
    const t=await geo.data('tile',i,j);if(!t)return null
    const houses=top(i,j),blocks=city.mergeBlocks(t.blocks||[],houses.length?houses:null)||[]
    return {...t,x:i*300,z:j*300,blocks,sources:{houses},addresses:(t.labels||[]).filter(r=>r.length===6)}
  }
  // The houses as a tile worker lays them.
  const lay=async(t,looks=false)=>{
    const s={season:'summer'},page={ponds:[],lie:null,...t,ponds:t.ponds||[],sources:{tile:[],live:[],houses:t.sources.houses},decks:[],grid:null,places:[]}
    const get=(it)=>{for(;;){const q=it.next();if(q.done)return q.value}}
    const data=get(job.houseData(page,{up:b=>b.h>0,ratios:{}}))
    data.ways=t.ways;data.season=s.season
    const t0=performance.now(),laid=get(job.layHouses(data));return {laid,ms:performance.now()-t0}
  }
  return {root,geo,tile,lay,placeAt:settled.placeAt,settlement:areas.settlement,ruralTiles:geo.ruralTiles,own:(b,i,j)=>Math.round(b.line[0][0]/300)===i&&Math.round(b.line[0][1]/300)===j}
}
const CITY=/^(Tallinn|Tartu|Narva|Kohtla-Järve|Pärnu)$/,KIND=['open country','village','small town','town']
const after=await load(here,o.db),before=o.before&&await load(resolve(o.before),o.beforedb||o.db)

// ---- The places: tiles of the country archive by the seed: a farm is a home in the open or a village with two outbuildings by it, a small
// town an alevik, alev or a town outside the cities, its tile with the most homes; one a county, as long as there are counties left.
export async function places(){
  const draw=random(SEED),keys=after.ruralTiles(),out=[],had=new Set()
  const view=(t,c)=>{ // from the nearest road, looking at it
    let best=null,d=Infinity
    for(const w of t.ways)if(w.width>=3&&!w.bridge)for(let k=1;k<w.line.length;k++){const [a,b]=w.line[k-1],[u,v]=w.line[k],L=Math.hypot(u-a,v-b)||1,f=Math.max(0,Math.min(1,((c[0]-a)*(u-a)+(c[1]-b)*(v-b))/L/L)),x=a+(u-a)*f,z=b+(v-b)*f,m=Math.hypot(x-c[0],z-c[1]);if(m<d){d=m;best=[x,z]}}
    return best&&d>9&&d<70?{road:best.map(v=>+v.toFixed(1)),far:+d.toFixed(0)}:null
  }
  for(let n=0;n<9000&&out.filter(p=>p.group==='farm').length<10;n++){
    const [i,j]=keys[Math.floor(draw()*keys.length)].split(',').map(Number),name=after.settlement(i*300,j*300);if(!name||had.has(name[0])||after.placeAt(i*300,j*300).kind>1)continue
    const t=await after.tile(i,j);if(!t)continue
    const mine=t.blocks.filter(b=>after.own(b,i,j)),home=mine.find(b=>b.etak===1&&b.eaves&&area(b.line)>70&&area(b.line)<300&&mine.filter(q=>q.etak===2&&Math.hypot(mid(q.line)[0]-mid(b.line)[0],mid(q.line)[1]-mid(b.line)[1])<60).length>=2&&view(t,mid(b.line)))
    if(!home)continue
    had.add(name[0]);out.push({group:'farm',name:name[1],county:name[0],at:mid(home.line).map(v=>+v.toFixed(1)),...view(t,mid(home.line)),tile:[i,j]})
  }
  const towns=new Map()
  for(const key of keys){const [i,j]=key.split(',').map(Number);if(after.placeAt(i*300,j*300).kind<2)continue;const s=after.settlement(i*300,j*300);if(s&&!CITY.test(s[1])&&!/küla/.test(s[1])){const k=s.join('|');if(!towns.has(k))towns.set(k,[]);towns.get(k).push([i,j])}}
  const names=[...towns.keys()].sort(),counties=new Set()
  while(out.filter(p=>p.group==='town').length<5){
    const name=names[Math.floor(draw()*names.length)],[county,town]=name.split('|');if(counties.has(county))continue
    let best=null,most=11
    for(const [i,j] of towns.get(name)){const t=await after.tile(i,j),mine=t.blocks.filter(b=>after.own(b,i,j)&&b.etak===1);if(mine.length>most){const at=mine.map(b=>mid(b.line)).find(c=>view(t,c));if(at){most=mine.length;best={at:at.map(v=>+v.toFixed(1)),...view(t,at),tile:[i,j]}}}}
    if(best){counties.add(county);out.push({group:'town',name:town,county,...best})}
  }
  return out
}
if(o.places){
  const list=await places()
  if(o.json)console.log(JSON.stringify(list));else for(const p of list)console.log([p.group,p.county,p.name,'house '+p.at,'road '+p.road,p.far+' m','tile '+p.tile].join(' · '))
}

// ---- What each house is drawn as.
const looks=async(side,t)=>{const {laid}=await side.lay(t);return laid.houses.map(h=>{const b=t.blocks[h.i],plan=h.roof;return {b,type:h.kind||'style '+h.face?.style,pitched:!!plan,h:+(h.h-h.y).toFixed(2),face:h.face&&JSON.stringify([h.face.style,h.face.tint,h.face.shop]),roof:plan&&JSON.stringify(plan)}})}
if(o.count){
  const sum={},keys=after.ruralTiles().filter((_,k)=>k%+o.every===0)
  for(const key of keys){
    const [i,j]=key.split(',').map(Number)
    for(const [name,side] of [['before',before],['after',after]])if(side){
      const t=await side.tile(i,j);if(!t?.blocks.length)continue
      for(const q of await looks(side,t)){
        const [x,z]=q.b.line[0];if(!side.own(q.b,i,j)||CITY.test(after.settlement(x,z)?.[1]))continue
        const kind=KIND[after.placeAt(x,z).kind],s=((sum[kind]??={})[name]??={all:0,pitched:0,types:{}});s.all++;s.pitched+=q.pitched?1:0;s.types[q.type]=(s.types[q.type]||0)+1
      }
    }
  }
  for(const [kind,both] of Object.entries(sum))for(const [name,s] of Object.entries(both)){
    console.log(`\n${kind}, ${name}: ${s.all} houses, ${(s.pitched/s.all*100).toFixed(0)} % under a pitched roof`)
    console.log('  '+Object.entries(s.types).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+(n/s.all*100).toFixed(1)+' %').join(', '))
  }
}
if(o.cities){
  // The middle of the unlike lists: the same houses, asked of both.
  const box={Tallinn:[-38,45,-28,34],Tartu:[372,405,368,398],Pärnu:[-52,-28,378,406]}
  for(const [city,[i0,i1,j0,j1]] of Object.entries(box)){
    let n=0,changed=0,walls=0,same=0;const odd=[]
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      if(after.settlement(i*300,j*300)?.[1]!==city)continue
      const [a,b]=[await before.tile(i,j),await after.tile(i,j)];if(!a?.blocks.length)continue
      const [p,q]=[await before.lay(a),await after.lay(b)],inCity=k=>after.settlement(...k.line[0])?.[1]===city
      const say=(t,h)=>JSON.stringify([t.blocks[h.i].line,h.kind,h.h-h.y,h.roof,h.face])
      const list=(t,l)=>l.houses.filter(h=>inCity(t.blocks[h.i])).map(h=>say(t,h)).sort(),A=list(a,p.laid),B=list(b,q.laid)
      n+=A.length;const have=new Set(B);for(const s of A)if(!have.has(s)){changed++;if(odd.length<5)odd.push(s.slice(0,160))}
      changed+=Math.max(0,B.length-A.length)
      if(a.blocks.every(inCity)&&p.laid.walls&&q.laid.walls){ // and every corner and colour of the tile's walls
        walls++;const get=(l,k)=>l.walls.attributes.find(q=>q[0]===k)[2],eq=(u,v)=>u.length===v.length&&u.every((x,k)=>x===v[k])
        same+=eq(get(p.laid,'position'),get(q.laid,'position'))&&eq(get(p.laid,'color'),get(q.laid,'color'))&&eq(get(p.laid,'grime'),get(q.laid,'grime'))?1:0
      }
    }
    console.log(`${city}: ${n} houses, ${changed} changed; walls and roofs of ${walls} whole tiles compared corner by corner, ${same} the same`,odd)
  }
}
if(o.build){
  const list=await places(),row=[]
  for(const p of list){
    const cost={}
    for(const [name,side] of [['before',before],['after',after]])if(side){
      const t=await side.tile(...p.tile),ms=[];let l;for(let k=0;k<9;k++){l=await side.lay(t);ms.push(l.ms)}
      cost[name]={ms:+ms.sort((a,b)=>a-b)[4].toFixed(1),triangles:(l.laid.walls?.index.length||0)/3,parts:(l.laid.kits?.cells||[]).reduce((s,[,...q])=>s+q.filter(Boolean).reduce((n,x)=>n+x.length,0),0)}
    }
    row.push({place:p.group+' '+p.tile,...Object.fromEntries(Object.entries(cost).flatMap(([k,c])=>Object.entries(c).map(([m,v])=>[k+' '+m,v])))})
  }
  console.table(row)
}
process.exit()
