// B2102: whether every street that counts for the explorer can really be found: a player walks along each of them the way the
// server hears of it, until it is theirs. node dev/explorer-reach.mjs [--drop] (OFFLINE=1; some minutes). Says which cannot;
// --drop takes them out of the list (pieces along a border between two settlements): run it after tools/pack-explorer.mjs.
import {catalogue,follower} from '../server/explorer.mjs'
import {archiveWays} from '../server/geo.mjs'
import {pointsOf} from '../public/explorer-rules.js'
const map=catalogue();let has=new Set(),good=0,t=0;const lost=[]
const f=follower({ways:archiveWays,map,known:(w,id)=>has.has(id),found:(p,id)=>has.add(id)})
for(const [k,town] of map.towns.entries())for(const [i,[name,m,lines]] of town.streets.entries()){
  has=new Set();const id=town.ids[i]
  search:for(const flat of lines){
    const line=pointsOf(flat),p={uid:'a',room:'city',x:line[0][0],z:line[0][1]};await f.look(p,t+=1000)
    for(let q=1;q<line.length;q++){
      const [a,b]=line[q-1],[c,d]=line[q],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/12))
      for(let u=1;u<=n;u++){p.x=a+(c-a)*u/n;p.z=b+(d-b)*u/n;await f.look(p,t+=1000);if(has.has(id))break search}
    }
  }
  if(has.has(id))good++;else lost.push([k,i,town.name,name,m,lines[0].slice(0,2)])
}
console.log(good+' of '+map.total+' streets can be found');for(const l of lost.slice(0,40))console.log('  not: '+l.slice(2).join(' · '))
if(process.argv.includes('--drop')&&lost.length){
  const {readFileSync,writeFileSync}=await import('node:fs'),{gunzipSync,gzipSync}=await import('node:zlib'),file=new URL('../server/explorer.json.gz',import.meta.url)
  const o=JSON.parse(gunzipSync(readFileSync(file))),out=new Set(lost.map(l=>l[0]+'|'+l[1]))
  o.towns=o.towns.map((t,k)=>[t[0],t[1],t[2].filter((s,i)=>!out.has(k+'|'+i))]).filter(t=>t[2].length)
  writeFileSync(file,gzipSync(JSON.stringify(o),{level:9}));console.log('taken out of the list: '+lost.length);process.exit(0)
}
process.exit(lost.length?1:0)
