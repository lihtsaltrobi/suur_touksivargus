// B2223: the yards whoever plays the number plate game too may send one to: small car parks of a big town, each with the house address nearest to it.
// parking: {tile: {b: rows}} as in server/parking.json.gz; streets: rows of the street index [name, town, km out, x, z, 'no x z|…'].
import {rowsOf} from '../public/car-parks-rules.js'
import {towns} from '../public/plate-hunt-rules.js'

const least=4,most=36,near=110 // cars a yard has room for; metres to an address that still says where it is
export function yardsOf(parking,streets){
  const all=[],middles=[],cell=(x,z)=>Math.floor(x/200)+','+Math.floor(z/200),houses=new Map()
  const inTown=(x,z,more=0)=>Object.values(towns).some(t=>Math.hypot(x-t.x,z-t.z)<t.r+more)
  for(const [name,,,sx,sz,list] of streets){
    if(name.startsWith('(')||!inTown(sx,sz,3000))continue
    middles.push({name,x:sx,z:sz})
    if(list)for(const h of list.split('|')){
      const [no,x,z]=h.split(' '),q={name:name+' '+no,x:+x,z:+z};if(!no||!Number.isFinite(q.x)||!Number.isFinite(q.z))continue
      const k=cell(q.x,q.z);if(!houses.has(k))houses.set(k,[]);houses.get(k).push(q)
    }
  }
  for(const key in parking){
    const [i,j]=key.split(',').map(Number);if(!inTown(i*300,j*300))continue
    const rows=rowsOf(parking[key],i*300,j*300),n=rows.reduce((s,r)=>s+r.n,0);if(n<least||n>most)continue
    const r=rows.reduce((a,b)=>b.n>a.n?b:a),m=(r.n-1)/2*r.pitch,x=Math.round(r.x+r.along[0]*m),z=Math.round(r.z+r.along[1]*m);let best=null,d=near
    for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const h of houses.get(cell(x+u*200,z+v*200))||[]){const k=Math.hypot(h.x-x,h.z-z);if(k<d){d=k;best=h}}
    // Not every town's houses are in the index: then the street alone.
    if(!best){d=350;for(const h of middles){const k=Math.hypot(h.x-x,h.z-z);if(k<d){d=k;best=h}}}
    if(best)all.push({x,z,n,street:best.name})
  }
  return all
}
export const yardsFrom=list=>(x,z,from,to)=>list.filter(y=>{const d=Math.hypot(y.x-x,y.z-z);return d>=from&&d<=to})
