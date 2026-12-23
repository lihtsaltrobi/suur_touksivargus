// B1901: a patch of measured ground for server/grades.json (public/grades.js patched()) from Maa- ja Ruumiamet's 1 m
// ground model (dtm-1, WCS): the mean of 3 x 3 m round each point, over a box of game metres.
// node tools/grade-patch.mjs x0,z0,x1,z1 [--step 3] [--edge 12]
import {raster} from '../server/land.mjs'
import {E,N} from '../public/projection.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:+argv[i+1]}
const [x0,z0,x1,z1]=argv[0].split(',').map(Number),step=opt('step',3)
const cols=Math.round((x1-x0)/step)+1,rows=Math.round((z1-z0)/step)+1,e0=Math.floor(E+x0)-2,n1=Math.ceil(N-z0)+2
const w=Math.ceil((cols-1)*step)+5,h=Math.ceil((rows-1)*step)+5
const url='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e0,n1-h,e0+w,n1]+'&WIDTH='+w+'&HEIGHT='+h
const {read}=raster(Buffer.from(await (await fetch(url)).arrayBuffer())),out=[]
for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const u=Math.floor(E+x0+i*step-e0),v=Math.floor(n1-(N-z0-j*step))
  let sum=0
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)sum+=read(u+a,v+b)
  out.push(Math.round(sum/9*10)/10)
}
console.log(JSON.stringify({nw:[+(E+x0).toFixed(1),+(N-z0).toFixed(1)],step,cols,rows,edge:opt('edge',12),h:out}))
