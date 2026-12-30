// B1888: where the pylons of the ski lifts stand and how high their cable hangs, from the bundled elevation grids of the
// slopes: public/ski-lifts-data.js, {lift id: [[metres up the line, ground, cable], …]}, the two stations included. A carpet
// lift has none. Run again after tools/fetch-slopes.mjs or a change of `types` in public/ski-lift-rules.js.
//   node tools/ski-lifts.mjs
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const file=new URL('../public/ski-lifts-data.js',import.meta.url)
if(!existsSync(file))writeFileSync(file,'export default {}\n')
const {areas}=await import('../public/ski.js'),{typeOf,kindOf,beside,sag}=await import('../public/ski-lift-rules.js'),{terrain}=await import('../public/streets.js')
const dem=JSON.parse(gunzipSync(readFileSync(new URL('../server/slopes.json.gz',import.meta.url)))).grids
const ground=(x,z)=>{const i=Math.round(x/300),j=Math.round(z/300);return terrain({x:i*300,z:j*300,grid:dem[i+','+j]},x,z)}
const out={},round=v=>Math.round(v*100)/100
for(const a of areas)for(const q of a.lifts){
  if(kindOf(q)==='carpet')continue
  const t=typeOf(q),L=q.length,near=kindOf(q)==='chair'?11:9
  const at=(d,side)=>{const p=beside(q,d,side);return ground(p.x,p.z)}
  // Both cables hang clear of the ground under them.
  const high=d=>Math.max(at(d,0),at(d,2*t.radius))
  const n=Math.max(1,Math.round((L-2*near)/t.pylons)),ds=Array.from({length:n+1},(_,i)=>near+(L-2*near)*i/n)
  const nodes=[[0,at(0,t.radius),high(0)+t.low],...ds.map(d=>[d,at(d,t.radius),high(d)+t.up]),[L,at(L,t.radius),high(L)+t.low]]
  // Over a hump the pylons on both sides of it grow until the cable is clear.
  for(let turn=0;turn<60;turn++){
    let ok=true
    for(let i=2;i<nodes.length-1;i++){
      const [d0,,h0]=nodes[i-1],[d1,,h1]=nodes[i]
      let least=0
      for(let d=d0;d<=d1;d+=2){const f=(d-d0)/(d1-d0);least=Math.max(least,high(d)+t.clear-(h0+(h1-h0)*f-sag(d1-d0)*4*f*(1-f)))}
      if(least>.01){ok=false;nodes[i-1][2]+=least*.6;nodes[i][2]+=least*.6}
    }
    if(ok)break
  }
  out[q.id]=nodes.map(p=>p.map(round))
  console.log(a.name,q.kind,Math.round(L)+' m',n+1,'pylons, highest',Math.max(...nodes.map(p=>p[2]-p[1])).toFixed(1)+' m')
}
writeFileSync(file,'export default '+JSON.stringify(out)+'\n')
