// B2069: where helicopters and boats of one's own are brought, tried in the real city at some fifty places: from each, the largest
// helicopter and two boats. Every place found is measured again here with a finer net than own-place-rules.js uses: ground
// height, water and its depth under the hull, streets, houses, trees and parked cars, the way ashore, the distance.
//   DEBUG=1 PORT=9110 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/own-place-check.mjs http://127.0.0.1:9110 [out.json] [--pages 3] [--only name]
import {writeFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {project} from '../public/projection.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf(k);return i<0?d:argv.splice(i,2)[1]}
const pages=+opt('--pages',3),only=opt('--only','')
const [url='http://127.0.0.1:9110',out='']=argv
// name, lon, lat, whether a boat must be found (1), must not (0), or either (-1).
// The Pirita river is not water in the game, so its bridge may go without.
const places=[
  ['Raekoja plats',24.7453,59.4370,0],['Toompea',24.7396,59.4360,0],['Viru värav',24.7505,59.4363,0],['Paks Margareeta',24.7495,59.4425,-1],['Harju tänav',24.7443,59.4347,0],['Vabaduse väljak',24.7455,59.4335,0],
  ['Linnahall',24.7590,59.4475,1],['Reisisadam',24.7680,59.4440,1],['Rotermann',24.7530,59.4385,0],['Kadrioru loss',24.7910,59.4385,-1],['Russalka',24.8020,59.4455,1],['Lauluväljak',24.8080,59.4445,-1],
  ['Pirita rand',24.8340,59.4710,1],['Pirita sadam',24.8270,59.4685,1],['Pirita sild',24.8335,59.4668,-1],['Kose',24.8620,59.4640,-1],['Merivälja muul',24.8255,59.4960,1],
  ['Noblessner',24.7330,59.4530,1],['Lennusadam',24.7390,59.4515,1],['Kalamaja',24.7350,59.4460,-1],['Kopli liinid',24.6560,59.4620,-1],['Kopli Kase park',24.6640,59.4600,-1],['Stroomi rand',24.6840,59.4420,1],['Paljassaare',24.7030,59.4790,-1],
  ['Harku järv',24.6260,59.4130,1],['Õismäe tiik',24.6470,59.4130,-1],['Ülemiste',24.7990,59.4170,-1],['Mustamäe',24.6900,59.4050,0],['Lasnamäe',24.8600,59.4380,0],['Nõmme',24.6850,59.3860,0],
  ['Tartu Raekoja plats',26.7224,58.3802,1],['Tartu Emajõgi',26.7270,58.3815,1],['Tartu Anne kanal',26.7420,58.3790,1],['Tartu Toomemägi',26.7160,58.3800,-1],['Tartu Annelinn',26.7700,58.3780,-1],
  ['Pärnu rand',24.4990,58.3700,-1],['Pärnu jõgi',24.4990,58.3880,1],['Viljandi järv',25.6000,58.3600,1],['Võru Tamula',26.9980,57.8430,1],['Haapsalu',23.5270,58.9555,1],['Narva jõgi',28.2010,59.3790,-1],['Kuressaare',22.4720,58.2460,-1],['Pühajärv',26.4640,58.0500,1],['Mustvee',26.9450,58.8470,1],
  ['Paide',25.5570,58.8850,-1],['Rakvere',26.3560,59.3460,0],['Suur Munamägi',27.0590,57.7140,0],['Rapla',24.7930,59.0070,-1],['Valga',26.0470,57.7770,-1],['Jõgeva põld',26.3700,58.7600,0]
].filter(([n])=>n.toLowerCase().includes(only.toLowerCase())).map(([name,lon,lat,boat])=>{const [x,z]=project([lon,lat]);return {name,x,z,boat}})

// In the page: goes there, asks for each place and measures it.
async function look({name,x,z}){
  const {inside,distance}=await import('./shapes.js'),{boats}=await import('./boat-rules.js'),{craftBy}=await import('./autod-rules.js')
  const p=test.w.p,town=test.town,t0=performance.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))
  debug.teleport(x,z)
  let calm=0
  while(performance.now()-t0<45000){
    await sleep(150);p.x=x;p.z=z
    const near=[...town.tiles.values()].filter(t=>Math.hypot(t.x-x,t.z-z)<330)
    calm=town.current(x,z)?.built&&near.length>=2&&near.every(t=>t.built&&t.grid)&&!debug.landing?calm+1:0
    if(calm>3)break
  }
  const all=[...town.tiles.values()],walls=all.flatMap(t=>[...t.solids,...t.lids||[],...t.covers||[],...t.props||[]]),ways=all.flatMap(t=>t.ways||[])
  const hit=(u,v)=>walls.some(b=>(b.line?u>b.minX-1&&u<b.maxX+1&&v>b.minZ-1&&v<b.maxZ+1:Math.abs(b.x-u)<b.w+b.d&&Math.abs(b.z-v)<b.w+b.d)&&inside(b,u,v,.1))
  const out={name,ms:Math.round(performance.now()-t0),loaded:calm>3,found:{},late:calm>3?'':[...town.tiles.values()].filter(t=>Math.hypot(t.x-x,t.z-z)<330).map(t=>[t.x/300,t.z/300,!!t.built,!!t.grid].join()).join(' ')+' '+!!debug.landing}
  for(const type of ['kotkas','rib','kaater']){
    const t=performance.now(),q=test.own.place(type),r=out.found[type]={ms:Math.round(performance.now()-t)}
    if(!q){Object.assign(r,test.own.nowhere(type));continue}
    const bad=[];Object.assign(r,{x:q.x,z:q.z,a:q.a,d:Math.round(q.d),way:q.way,pad:q.pad,bad})
    if(type==='kotkas'){
      const R=craftBy[type].size;let lo=Infinity,hi=-Infinity
      for(let u=-R;u<=R;u+=.7)for(let v=-R;v<=R;v+=.7)if(u*u+v*v<=R*R){
        const X=q.x+u,Z=q.z+v,h=town.height(X,Z);lo=Math.min(lo,h);hi=Math.max(hi,h)
        if(town.water(X,Z))bad.push('vesi');if(hit(X,Z))bad.push('takistus')
        if(!q.pad&&ways.some(w=>distance(w.line,X,Z)<w.width/2))bad.push('tee')
      }
      r.uneven=+(hi-lo).toFixed(2);if(hi-lo>.8)bad.push('kaldu')
      if(q.d>220)bad.push('kaugel')
    }else{
      const {length:L,beam:B}=boats[type],fx=-Math.sin(q.a),fz=-Math.cos(q.a);let least=9,known=0
      for(let u=-L/2;u<=L/2;u+=.4)for(let v=-B/2;v<=B/2;v+=.35){
        const X=q.x+fx*u-fz*v,Z=q.z+fz*u+fx*v,level=town.waterAt(X,Z)
        if(!town.water(X,Z))bad.push('kuiv');if(hit(X,Z))bad.push('takistus')
        if(level!=null){known++;least=Math.min(least,level-town.height(X,Z))}
      }
      r.depth=known?+least.toFixed(2):'meri';if(known&&least<.45)bad.push('madal')
      const s=q.step;r.step=+(s.y-q.y).toFixed(2);r.off=+Math.hypot(s.x-q.x,s.z-q.z).toFixed(1)
      if(hit(s.x,s.z)&&!(s.y>town.height(s.x,s.z)+.3))bad.push('samm seinas')
      if(r.off>L/2+4)bad.push('samm kaugel')
      if(q.d>420)bad.push('kaugel')
      for(let u=L/2;u<L/2+12;u+=.7)if(!town.water(q.x+fx*u,q.z+fz*u)){bad.push('nina kaldas');break}
      r.run=Math.round(q.run)
    }
    r.bad=[...new Set(bad)]
  }
  return out
}
const {browser}=await launch(),rows=[],t0=Date.now()
let left=places.slice()
try{
  await Promise.all(Array.from({length:Math.min(pages,places.length)},async(_,i)=>{
    const {page}=await open(browser,url,{...parseArgs(['--at','0,0']),size:[640,400],'no-freeze':true},'leht '+(i+1))
    for(let q;q=left.shift();){try{rows.push({...await page.evaluate(look,q),boat:q.boat,from:q})}catch(e){rows.push({name:q.name,error:e.message.slice(0,200),found:{},boat:q.boat})}}
    await page.close()
  }))
}finally{await browser.close()}
rows.sort((a,b)=>places.findIndex(q=>q.name===a.name)-places.findIndex(q=>q.name===b.name))
let wrong=0
for(const r of rows){
  const say=[],f=r.found
  if(r.error||!r.loaded)say.push('EI LAADINUD '+(r.error||r.late))
  for(const [k,v] of Object.entries(f))if(v.bad?.length)say.push(k+': '+v.bad.join(', '))
  const boats=['rib','kaater'].filter(k=>f[k]?.x!==undefined).length
  if(r.boat===1&&!boats)say.push('paadile kohta ei leitud');if(r.boat===0&&boats)say.push('paat leiti sisemaal')
  if(say.length)wrong++
  const one=(k,v)=>v?.x===undefined?k+' – '+(v?.text||'').slice(-60):k+' '+v.d+' m '+v.way+(k==='kotkas'?' tasane '+v.uneven+(v.pad?' plats':''):' sügav '+v.depth+' samm '+v.step+' ees '+v.run)
  console.log((say.length?'✗ ':'✓ ')+r.name.padEnd(20)+Object.entries(f).map(([k,v])=>one(k,v)).join(' | ')+(say.length?'  !! '+say.join('; '):''))
}
const found=k=>rows.filter(r=>r.found[k]?.x!==undefined).length,slow=Math.max(...rows.flatMap(r=>Object.values(r.found).map(v=>v.ms||0)))
console.log(`${rows.length} places in ${Math.round((Date.now()-t0)/1000)} s · helicopter ${found('kotkas')}, rubber boat ${found('rib')}, motor boat ${found('kaater')} · longest search ${slow} ms · ${wrong} wrong`)
if(out)writeFileSync(out,JSON.stringify(rows,null,1))
process.exit(wrong?1:0)
