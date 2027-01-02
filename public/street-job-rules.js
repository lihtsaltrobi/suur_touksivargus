// B1982: a tile's streets, its rails, car parks and lakes laid as one job of plain data: the road surface with its kerbs, paint
// and pavements (streets.js streetSurface) as finished vertex arrays. It was over half of what a tile's build takes of
// the page's thread. A tile worker does it (tile-worker.js) while the page makes the cars and walkers; without workers
// the page does the same, in steps (road-mesh.js laid()).
import {streetSurface,cornerFans,footing} from './streets.js'
import {waterLaid} from './water-mesh-rules.js'
import {bends,mitres} from './road-bends.js'
import {edges} from './road-joins.js'
import {laneMarks} from './traffic.js'
import {linesOf} from './car-parks-rules.js'
import {floorAt} from './linnahall-rules.js'
import {now as season} from './season.js'
import {late} from './build-steps.js'
import {layYards} from './country-yard-job.js' // B2262
import {look} from './road-surface.js'
import {DASH,LINED} from './road-section-rules.js' // B2448

// What the surface is laid from. Everything goes in one message, so what is one object here is one there as well (a fork's
// way, a crossing's). A house only by its outline: the rest of it has functions.
// B2262: the drives and patches of the yards have four convex sides (country-yard-rules.js): laid in one piece.
const WHOLE=[[0,1,2,3]]
const plan=b=>({line:b.line,minX:b.minX,maxX:b.maxX,minZ:b.minZ,maxZ:b.maxZ,kind:b.kind,...b.one&&{one:true}})
export function* streetData(t,{rails=t.rails||[],free,triangulate,snow,season,padded=false}){
  const data={snow,season,tracks:rails}
  if(padded)data.padded=true // B2302: the worker keeps all of it, for the shadows under what will stand there
  for(const key of ['x','z','ways','reach','beyond','bans','forks','areas','grades','grid','lie','ponds','decks','crossings','stops','rails','trams','fine','fineOf','fineFor','fineBy','floors'])data[key]=t[key]
  if(t.medians)data.medians={islands:t.medians.islands} // not its index: the surface asks nothing of it, and it is the heaviest to send
  yield
  data.solids=(t.solids||[]).filter(b=>b.line?.length>2&&b.minX!=null&&!b.beyond&&!b.parkHouse).map(plan)
  if(t.yard)data.yard=t.yard // B2262
  data.lots=[]
  for(const l of t.lots||[]){if(late())yield;data.lots.push(l.ring?{ring:l.ring,triangles:triangulate(l.ring)}:l.lines?{lines:l.lines,nose:l.nose}:l.row?{lines:linesOf(l.row),nose:l.row.nose}:l.fields?{fields:l.fields}:{blocks:l.blocks})}
  // Whether each corner may be rounded: the page knows the water and all that stands there.
  data.free=[]
  for(const {at} of yield* cornerFans(t)){if(late())yield;data.free.push(free(...at))}
  yield
  return data
}
// The tile of such a job, with the height one stands at. B2001: Linnahall is ground too, under a tram. No snow kicker lies on a track.
export const standing=data=>({...data,props:[],height(x,z,y,heading){return floorAt(x,z,y,heading,footing(this,x,z,y,heading),!!this.grid)}})
// B2425: the dashes between the lanes of a stretch of pieces cut to one another, 4 m in each 10 or so, as streets.js add() lays one on a
// straight piece: counted along the whole stretch, for its pieces are as short as its bend is tight.
function* dashes(surface,t,way,marks,run,from,to){
  // B2448: outside the towns as the norm has them, and as many as come nearest to it: half a gap at each end of a way, so they run on over it.
  const start=run[0].from,L=run.at(-1).to-start,count=way.sec?L<DASH.least?0:Math.max(1,Math.round(L/DASH.every)):Math.ceil(L/10),half=way.sec?Math.min(DASH.long,L/2)/2:Math.min(4,L/count*.6)/2
  for(let i=0,k=0;i<count;i++){
    const s=start+L/count*(i+.5);if(s-half<from||s+half>to)continue
    while(k<run.length-1&&run[k].to<s)k++
    const at=run[k],p=at.point(s);if(Math.max(Math.abs(p[0]-t.x),Math.abs(p[1]-t.z))>165)continue
    if(late())yield
    const parts=run.filter(r=>r.to>s-half+.01&&r.from<s+half-.01).map(r=>[r.point,Math.max(s-half,r.from),Math.min(s+half,r.to)])
    surface.dash(parts,at.point,s,half,way,marks,edges(way,s))
  }
}
// {surface: streets.js build(), props: what the gardens put up, water: water-mesh-rules.js waterLaid()}
export function* layStreets(data){
  // A worker has no season of its own.
  if(season.season!==data.season)season.season=data.season
  const t=standing(data)
  const surface=streetSurface(t,{snow:data.snow})
  for(const line of data.tracks){yield;yield* surface.rail(line)}
  for(const line of t.trams||[]){yield;yield* surface.tram(line)}
  // B2262: the yards of the homes outside the cities, planned here and laid like the car parks.
  const yards=t.yard?yield* layYards(t):null
  if(yards){t.props.push(...yards.props);t.lots=[...t.lots,...yards.lots];t.drives=yards.drives}
  // B959; B1538: and the kerbs and hedge strips of the car parks, as blocks of the surface.
  for(const {ring,triangles,blocks,lines,nose,fields} of t.lots){yield;if(fields){for(const f of fields){if(late())yield;surface.field(f.ring,.044,look({surface:f.kind}).path,f.kind,WHOLE)}}else if(ring)surface.lot(ring,triangles);else if(lines)surface.bays(lines,nose);else for(const b of blocks)surface.block(...b)}
  yield
  yield* surface.forks() // B1837: which streets run into which, before the first is laid
  const cut=new Map();for(const way of t.ways){const m=way.width>3&&(mitres(way.line,way.width/2+5)||way.sec&&way.width>=LINED&&new Float64Array(way.line.length));if(m)cut.set(way,m)} // B2425
  const trims=yield* bends(t,surface,cut)
  for(const f of t.forks||[])if(Math.max(Math.abs(f.at[0]-t.x),Math.abs(f.at[1]-t.z))<165){if(late())yield;surface.fork(f)}
  yield* surface.islands(t.medians?.islands) // B1746
  yield* surface.corners((x,z,k)=>data.free[k]) // B1964
  yield* surface.crossingSteps() // B1539: zebra crossings and stop lines at the junctions
  for(const way of t.ways){
    yield
    const {line,width}=way,marks=laneMarks(way),[trimStart,trimEnd]=trims.get(way)||[0,0],total=line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
    surface.arrows(way,trimStart,total-trimEnd) // B1418
    const met=cut.get(way),run=[] // run: the pieces of a stretch without a joint, for its dashes
    let along=0
    for(let k=1;k<line.length;k++){
      const [x,z]=line[k-1],[u,v]=line[k],len=Math.hypot(u-x,v-z)
      if(len<.1)continue
      const dx=(u-x)/len,dz=(v-z)/len,count=Math.ceil(len/10)
      // B2425: d is metres along the whole way, so that the asphalt's patches and cracks do not begin anew at each piece of a bend.
      // Of a piece between two nodes it is cut to, what lies aside of the line starts and ends further on or back.
      const t0=met?-met[k-1]:0,t1=met?(met[k]-t0)/len:0,start=along
      const point=t0||t1?(d,side=0)=>{const e=d-start+side*(t0+t1*(d-start));return [x+dx*e+dz*side,z+dz*e-dx*side]}:(d,side=0)=>[x+dx*(d-start)+dz*side,z+dz*(d-start)-dx*side]
      for(let j=0;j<count;j++){
        const d=along+len/count*(j+.5),p=point(d)
        if(Math.max(Math.abs(p[0]-t.x),Math.abs(p[1]-t.z))>165)continue
        if(late())yield // B1730: a long street with its pavements took 10 ms in one go
        surface.add(point,d,len/count,width,trimStart,total-trimEnd,way,met?[]:marks,edges(way,d),0)
        surface.cycle(point,d,len/count,way,d,trimStart,total-trimEnd,edges(way,d)) // B1447
      }
      if(met){
        run.push({point,from:along,to:along+len})
        if(!met[k]){yield* dashes(surface,t,way,marks,run,trimStart,total-trimEnd);run.length=0}
      }
      along+=len
    }
  }
  yield
  const laid=yield* surface.build()
  yield
  let water=null
  try{water=yield* waterLaid(t)}catch{} // the page tries it, and tells what is wrong with it
  return {surface:laid,props:t.props,water,...yards&&{yards:{trees:yards.trees,keep:yards.keep,count:yards.count,cars:yards.cars}}}
}
// The buffers of what a job gives, to be handed over instead of copied.
export const buffersOf=({surface,water})=>[...surface?[...surface.attributes.map(a=>a[2].buffer),surface.index.buffer,surface.normals.buffer]:[],
  ...(water||[]).flatMap(w=>[w.position.buffer,w.normals.buffer,...w.depth?[w.depth.buffer]:[]])]
