// B2264: what kind of place each stretch of road runs through (public/place-rules.js), laid on the ways as they go out: way.rural
// [[from, to, kind, share]…] in metres along its line where it is no town, way.road 0 on a main (põhimaantee), 1 and 2 on a secondary highway.
// The places come from server/settled.bin.gz (tools/pack-settled.mjs): one byte a hectare, the kind in its two low bits and how many people
// there are in the next four.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {OPEN,TOWN} from '../public/place-rules.js'
import {settlement} from './areas.mjs'

export const GRID={x0:-220000,z0:-40000,cell:100,w:4300,h:2600}
const LEVELS=15,LONE=.012 // in the open somebody walks here and there
export const levelOf=share=>Math.max(1,Math.round(Math.sqrt(share)*LEVELS))
const shareOf=level=>Math.round((level/LEVELS)**2*1000)/1000
// linn, alevik (an alev too) or küla, by the settlement's name as server/areas.json.gz has it: a town has no such word, a village's may
// be part of the name (Raikküla).
export const typeOf=name=>/\balev(ik)?\b/.test(name)?'alevik':/küla\b|küla /.test(name)?'küla':'linn'
const file=new URL('./settled.bin.gz',import.meta.url),cells=existsSync(file)?gunzipSync(readFileSync(file)):null
// {kind, share} at a point.
export function placeAt(x,z){
  const i=Math.round((x-GRID.x0)/GRID.cell),j=Math.round((z-GRID.z0)/GRID.cell),v=cells&&i>=0&&j>=0&&i<GRID.w&&j<GRID.h?cells[j*GRID.w+i]:cells?0:TOWN|LEVELS<<2
  return v?{kind:v&3,share:shareOf(v>>2)}:{kind:OPEN,share:LONE}
}
// B2262: the cities whose houses keep to the rules of a city (public/housing-rules.js); everywhere else is countryside or a small town.
export const CITIES=new Set(['Tallinn','Tartu','Narva','Kohtla-Järve','Pärnu'])
// By the hectare (as public/housing.js reads kindsOf()), so that everything asked about one house agrees. A hectare that a city's limit
// runs through is the city's, whole (looked at every 20 m): no house of a city takes a countryside look because its hectare's middle is outside.
const asked=new Map(),LOOKS=[-50,-30,-10,10,30,50]
export function countryside(x,z){
  const i=Math.round(x/100),j=Math.round(z/100),key=i*100003+j;let v=asked.get(key)
  if(v===undefined){
    if(asked.size>200000)asked.clear()
    asked.set(key,v=!LOOKS.some(a=>LOOKS.some(b=>CITIES.has(settlement(i*100+a,j*100+b)?.[1]))))
  }
  return v
}
// The kinds of the nine hectares of a tile, row by row from its north-west corner, as a word of digits ('000111332', public/housing.js);
// a hectare of one of the cities is '-'. null for a tile that is all city.
export function kindsOf(i,j){
  let out='';for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const x=i*300+u*100,z=j*300+v*100;out+=countryside(x,z)?placeAt(x,z).kind:'-'}
  return out==='---------'?null:out
}
const STEP=20,SHORT=50
export function runsOf(line,at=placeAt){
  const out=[];let s=0,town=true
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],len=Math.hypot(c-a,d-b),n=Math.ceil(len/STEP)
    for(let i=0;i<n;i++){
      const f=(i+.5)/n,{kind,share}=at(a+(c-a)*f,b+(d-b)*f),last=out[out.length-1],from=s+len*i/n,to=s+len*(i+1)/n
      if(kind!==TOWN||share<1)town=false
      if(last&&last.kind===kind){last.sum+=share*(to-from);last.to=to}
      else out.push({from,to,kind,sum:share*(to-from)})
    }
    s+=len
  }
  if(town||!out.length)return null
  // A corner of another place for a few steps is none.
  for(let k=out.length-1;k>=0&&out.length>1;k--)if(out[k].to-out[k].from<SHORT){
    const q=out[k],n=k?out[k-1]:out[1]
    n.sum+=n.sum/(n.to-n.from)*(q.to-q.from);n.from=Math.min(n.from,q.from);n.to=Math.max(n.to,q.to);out.splice(k,1)
    if(k&&out[k]&&out[k].kind===n.kind){n.sum+=out[k].sum;n.to=out[k].to;out.splice(k,1)}
  }
  return out.map(({from,to,kind,sum})=>[Math.round(from),Math.round(to),kind,Math.round(sum/(to-from)*1000)/1000])
}
// The main and secondary highways of the map of the country, in squares: roads [class, one way, from, to, x, z, dx, dz, …], class 0 to 2.
const SQUARE=100,NEAR=16
export function highwaysOf(roads){
  const squares=new Map()
  for(const [cls,,,,...f] of roads)if(cls<3)for(let k=2,x=f[0],z=f[1];k<f.length;k+=2){
    const u=x+f[k],v=z+f[k+1],n=Math.ceil(Math.hypot(u-x,v-z)/50)||1,piece=[x,z,u,v,cls],had=new Set()
    for(let e=0;e<=n;e++)for(const a of [-NEAR,NEAR])for(const b of [-NEAR,NEAR]){
      const c=Math.floor((x+(u-x)*e/n+a)/SQUARE)+','+Math.floor((z+(v-z)*e/n+b)/SQUARE)
      if(!had.has(c)){had.add(c);if(!squares.has(c))squares.set(c,[]);squares.get(c).push(piece)}
    }
    x=u;z=v
  }
  // The class of the highway a way lies along for most of its length, or undefined.
  return line=>{
    let all=0;const on=[0,0,0]
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k],len=Math.hypot(c-a,d-b);if(len<.1)continue
      const n=Math.ceil(len/25),dx=(c-a)/len,dz=(d-b)/len
      for(let i=0;i<n;i++){
        const x=a+(c-a)*(i+.5)/n,z=b+(d-b)*(i+.5)/n;let best=NEAR,cls=-1;all+=len/n
        for(const [p,q,u,v,k0] of squares.get(Math.floor(x/SQUARE)+','+Math.floor(z/SQUARE))||[]){
          const X=u-p,Z=v-q,l=Math.hypot(X,Z)||1;if(Math.abs(X*dx+Z*dz)/l<.87)continue
          const g=Math.max(0,Math.min(1,((x-p)*X+(z-q)*Z)/l/l)),m=Math.hypot(x-p-X*g,z-q-Z*g);if(m<best){best=m;cls=k0}
        }
        if(cls>=0)on[cls]+=len/n
      }
    }
    const most=Math.max(...on);return on[0]+on[1]+on[2]>all*.6?on.indexOf(most):undefined
  }
}
// Marks the ways of a tile in place.
export function settle(ways,highway,at=placeAt){
  for(const way of ways){
    if(!(way.width>0)||!(way.line?.length>1))continue // paths too, for who walks there
    const runs=runsOf(way.line,at);if(!runs)continue
    way.rural=runs
    if(way.width>=5){const c=highway?.(way.line);if(c!==undefined)way.road=c}
  }
  return ways
}
