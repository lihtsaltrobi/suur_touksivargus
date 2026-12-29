// B2261: every railway track lies on a smooth profile, and what is drawn follows it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {stations,smoother,simplify,pack,unpack,railBeds} from '../server/rail-smooth.mjs'
import {prepare,shape,beds,surface,yards} from '../public/grades.js'

const ways=unpack(JSON.parse(gunzipSync(readFileSync(new URL('../server/rail-smooth.json.gz',import.meta.url)))))
// The height at every 10 m of a line of [x,z,h].
const every=(line,step=10)=>{const out=[];let s=0,next=0;for(let k=1;k<line.length;k++){const [a,b,c]=line[k-1],[d,e,f]=line[k],l=Math.hypot(d-a,e-b);for(;next<=s+l;next+=step){const t=l?(next-s)/l:0;out.push([a+(d-a)*t,b+(e-b)*t,c+(f-c)*t])}s+=l}return out}

test('no track of the country breaks its slope: a step of 10 m bends by some centimetres at most',()=>{
  const bends=ways.flatMap(({line})=>{const h=every(line);return h.slice(2).map((p,k)=>Math.abs(p[2]-2*h[k+1][2]+h[k][2]))}).sort((a,b)=>a-b),at=q=>bends[Math.floor((bends.length-1)*q)]
  assert.ok(ways.length>2500&&bends.length>150000)
  assert.ok(at(.9)<.03,'9 of 10: '+at(.9));assert.ok(at(.99)<.08,'99 of 100: '+at(.99)) // on the bare model: 28 and 120 cm
})
test('tracks that follow each other or run side by side meet at one height',()=>{
  const ends=new Map();let most=0
  for(const {line} of ways)for(const p of [line[0],line.at(-1)]){const k=p[0]+','+p[1],was=ends.get(k);if(was!==undefined)most=Math.max(most,Math.abs(was-p[2]));else ends.set(k,p[2])}
  assert.ok(most<.6,'at a joint '+most)
  // A bumpy bed with a hole in it, two tracks 4 m apart.
  const at=[];for(const z of [0,4])for(let x=0;x<=1000;x+=5)at.push([x,z,20+x*.008+.4*Math.sin(x/9)+(x>480&&x<500?-6:0),1,0,1])
  const h=smoother(at);let bend=0
  for(let x=100;x<=900;x+=10){const [a,b,c]=[x-10,x,x+10].map(u=>h(u,0,1,0));bend=Math.max(bend,Math.abs(a-2*b+c));assert.ok(Math.abs(b-20-x*.008)<.35,x+': '+b);assert.ok(Math.abs(h(x,4,1,0)-b)<.02)}
  assert.ok(bend<.05,''+bend)
})
test('packed and unpacked it is the same line, and a tile gets the pieces that touch it',()=>{
  const line=simplify(stations([[-400,10],[500,40]]).map(([x,z,s])=>[x,z,30+s*.005]))
  const [{line:back,over}]=unpack(pack([{line,over:true}]));assert.equal(over,true)
  back.forEach((p,k)=>p.forEach((v,i)=>assert.ok(Math.abs(v-line[k][i])<.06)))
  const tiles=railBeds([{line,over:false}]);assert.deepEqual([...tiles.keys()].sort(),['-1,0','0,0','1,0','2,0'].sort())
})
test('the ground, the rails and a level crossing all take the profile',()=>{
  const bed={kind:'bed',width:5,line:[[-200,0,12],[200,0,14]]},road={kind:'road',smooth:true,default:true,width:8,blend:[0,0],line:[[0,-100,12],[0,100,12]]}
  const g=prepare([bed],0),base=10
  assert.ok(Math.abs(shape(g,0,0,base)-13)<1e-9);assert.equal(shape(g,0,9,base),base);assert.ok(Math.abs(beds(g,100,0,base)-13.5)<1e-9)
  const both=prepare([bed,road],0);assert.ok(Math.abs(shape(both,0,0,base)-13)<.02,'the rails are not dug out: '+shape(both,0,0,base))
  const over=prepare([{...bed,over:true}],0);assert.equal(shape(over,0,0,base),base,'the ground under a bridge stays');assert.ok(beds(over,0,0,base)>12.9)
})
