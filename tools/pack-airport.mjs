// B1395: the runway, taxiways and aprons of Tallinn airport, from OpenStreetMap, into public/airport-data.js.
// Usage: node tools/pack-airport.mjs <overpass.json>, the answer to
//   [out:json];way["aeroway"~"runway|taxiway|apron|terminal"](59.40,24.79,59.425,24.88);out geom;
import {readFileSync,writeFileSync} from 'node:fs'
import {project} from '../public/projection.js'

const ways=JSON.parse(readFileSync(process.argv[2],'utf8')).elements.map(e=>({kind:e.tags.aeroway,ref:e.tags.ref,line:e.geometry.map(q=>project([q.lon,q.lat]))}))
// Drop points that lie within a few centimetres or decimetres of the line between their neighbours.
function simple(line,off){
  let far=0,at=0;const [x,z]=line[0],[u,v]=line.at(-1),l=Math.hypot(u-x,v-z)
  for(let i=1;i<line.length-1;i++){
    const [a,b]=line[i],d=l<.01?Math.hypot(a-x,b-z):Math.abs((a-x)*(v-z)-(b-z)*(u-x))/l
    if(d>far){far=d;at=i}
  }
  return far<=off?[line[0],line.at(-1)]:[...simple(line.slice(0,at+1),off).slice(0,-1),...simple(line.slice(at),off)]
}
const flat=line=>line.flatMap(q=>q.map(v=>Math.round(v*10)/10))
const ends=ways.filter(w=>w.kind==='runway').flatMap(w=>w.line).sort((a,b)=>a[0]-b[0])
// Taxiway A and those down to the runway are wider than the lanes on the aprons.
const taxi=ways.filter(w=>w.kind==='taxiway').map(w=>[w.ref?23:15,...flat(simple(w.line,.3))])
const ring=w=>flat(simple(w.line,.5).slice(0,-1))
writeFileSync(new URL('../public/airport-data.js',import.meta.url),'// Made by tools/pack-airport.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0).\n'+
  '// Tallinn airport in metres: the runway from west to east, taxiways as [width, x, z, ...], outlines of the aprons.\n'+
  'export const runway='+JSON.stringify(flat([ends[0],ends.at(-1)]))+'\nexport const taxiways='+JSON.stringify(taxi).replace(/\],\[/g,'],\n[')+
  '\nexport const aprons='+JSON.stringify(ways.filter(w=>w.kind==='apron').map(ring)).replace(/\],\[/g,'],\n[')+'\n')
console.log(taxi.length,'taxiways',ways.filter(w=>w.kind==='apron').length,'aprons')
