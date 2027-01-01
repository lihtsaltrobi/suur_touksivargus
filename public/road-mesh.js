// B1982: the mesh of a tile's street surface, from the plain arrays streets.js lays: on the page (pavement()) or, for a
// tile's own streets, in a tile worker (street-job-rules.js, laid()).
import {T} from './art.js'
import {snowy,cover as seasonCover} from './winter.js'
import {varied} from './material-variety.js'
import {worn} from './wear.js'
import {wetted} from './wet.js'
import {stands} from './stand-in.js'
import {streetSurface} from './streets.js'
import {streetData,layStreets} from './street-job-rules.js'
import {streets as streetWork,padJobs,sideJobs} from './tile-pool.js'
import {finish} from './build-steps.js'
import {now as season} from './season.js'

const roadPaint=wetted(snowy(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}),'road'),'road') // B1244: wet after rain
stands(worn(varied(roadPaint,'road'),'road'),'road') // B1236, B1237: asphalt and paving laid in other years; B1234, B1235: wheel tracks, worn kerbs
const triangulate=ring=>T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[])
const snowNow=()=>seasonCover.snow.value>0

function put(t,laid){
  if(!laid)return
  const geo=new T.BufferGeometry()
  for(const [name,size,array] of laid.attributes)geo.setAttribute(name,new T.BufferAttribute(array,size))
  geo.setIndex(new T.BufferAttribute(laid.index,1));geo.setAttribute('normal',new T.BufferAttribute(laid.normals,3))
  const m=new T.Mesh(geo,roadPaint)
  m.renderOrder=.5 // B1385: after the houses in front of it, before the ground under it
  m.receiveShadow=m.userData.tileGeometry=true;t.g.add(m)
}
// A surface laid here piece by piece; build() puts its mesh on the tile.
// B1668: snow: whether the plough's banks are laid along the kerbs (winter; the season is set once at load, season.js).
export function pavement(t,{snow=snowNow()}={}){
  const s=streetSurface(t,{snow,triangulate})
  return Object.assign(Object.create(s),{*build(){put(t,yield* s.build())},finish(){finish(this.build())}})
}
// A tile's streets, asked of a worker. free(x,z): whether a junction's rounded corner may lie there (B1964).
export function* laying(t,rails,free){
  const padded=padJobs.on&&!sideJobs.on // B2302: where the worker that makes the side of the streets makes the pads, nothing is kept for them
  return Object.assign(yield* streetWork(yield* streetData(t,{rails,free,triangulate,snow:snowNow(),season:season.season,padded})),{padded})
}
// Their mesh, once the worker has laid them; else, or if it takes too long, they are laid here. Returns the lakes' arrays,
// for sea.js pondSteps().
export function* laid(t,work){
  while(!work.done&&performance.now()<work.late)yield 'wait'
  const {surface,props,water,yards}=work.data||(yield* layStreets(work.job))
  work.job=work.data=null // the traffic's functions keep `work` as long as the tile stands
  t.props?.push(...props)
  if(yards){t.yardTrees=yards.trees;t.yardKeep=yards.keep;t.yardCount=yards.count;t.yardCars=yards.cars}delete t.yard // B2262: for verges.js
  yield
  put(t,surface)
  return water
}
