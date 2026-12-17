// B908: how well the game's buildings and places around each rail stop match OSM.
// node tools/check-stations.mjs [Jõgeva ...] [--out docs/stations.md]
// OSM answers are cached in .test/stations/ (delete a file to fetch it again).
// The game side is read through server/geo.mjs exactly as the client gets its tiles.
process.env.OFFLINE='1'
import {writeFileSync} from 'node:fs'
import {stops} from '../public/rail.js'
import {inverse} from '../public/projection.js'
import {compare,unmatched,osmAround,osmBuildings,osmPois,stationHouse,platformLength} from './stations.mjs'

const args=process.argv.slice(2),out=args.includes('--out')?args[args.indexOf('--out')+1]:null
const names=args.filter((a,i)=>!a.startsWith('--')&&args[i-1]!=='--out')
const chosen=names.length?stops.filter(s=>names.includes(s.name)):stops.filter(s=>s.name!=='Tallinn')
const R=500

async function gameAround({x,z}){
  const {data}=await import('../server/geo.mjs')
  const blocks=[],places=[],I=Math.round(x/300),J=Math.round(z/300)
  for(let i=I-3;i<=I+3;i++)for(let j=J-3;j<=J+3;j++){
    const t=await data('tile',i,j)
    if(!t)continue
    blocks.push(...(t.blocks||[]))
    places.push(...(t.places||[]).filter(p=>Math.hypot(p.x-x,p.z-z)<=R))
  }
  return {blocks,places}
}

if(import.meta.url===`file://${process.argv[1]}`){
  const rows=[],lines=[]
  for(const stop of chosen){
    const [lon,lat]=inverse(stop.x,stop.z)
    const json=await osmAround(stop.name,lon.toFixed(6),lat.toFixed(6))
    const game=await gameAround(stop)
    const c=compare(game.blocks,osmBuildings(json),stop,R)
    const pois=osmPois(json).filter(q=>Math.hypot(q.x-stop.x,q.z-stop.z)<=R)
    const lost=unmatched(pois,game.places)
    const station=json.elements.find(e=>/^(station|halt)$/.test(e.tags?.railway)&&e.tags?.name)
    const house=stationHouse(json,stop)
    rows.push({name:stop.name,...c,pois:pois.length,places:game.places.length,poisMissing:lost.length,missingList:undefined,phantomList:undefined})
    lines.push('## '+stop.name,'',
      '- buildings within '+R+' m: game '+c.game+' ('+c.gameArea+' m²), OSM '+c.osm+' ('+c.osmArea+' m²), matched '+c.coverage+' %',
      '- missing from game: '+c.missing+' ('+c.missingArea+' m²); phantom in game: '+c.phantom+' ('+c.phantomArea+' m²)',
      '- OSM station: '+(station?.tags.name||'none')+'; mapped platform: '+(platformLength(json,stop)||'none')+' m; station house in OSM: '+(house?house.id+' '+(house.tags.name||house.tags.building):'none'),
      '- POIs in OSM: '+pois.length+', game places: '+game.places.length+', OSM POIs without a game place: '+lost.length)
    for(const q of lost.slice(0,30))lines.push('  - '+q.kind+' '+(q.name||'(nimetu)')+' '+q.id+' at '+Math.round(Math.hypot(q.x-stop.x,q.z-stop.z))+' m')
    for(const b of c.missingList.sort((a,b)=>b.a-a.a).slice(0,8))lines.push('  - missing '+Math.round(b.a)+' m² '+(b.id||'')+' '+(b.tags?.name||b.tags?.building||''))
    for(const b of c.phantomList.sort((a,b)=>b.a-a.a).slice(0,8))lines.push('  - phantom '+Math.round(b.a)+' m² at '+b.c.map(Math.round).join(','))
    lines.push('')
  }
  const head='| stop | game | OSM | matched % | missing | phantom | POIs | game places | POIs unmatched |\n|---|---|---|---|---|---|---|---|---|'
  const table=rows.map(r=>`| ${r.name} | ${r.game} | ${r.osm} | ${r.coverage} | ${r.missing} | ${r.phantom} | ${r.pois} | ${r.places} | ${r.poisMissing} |`)
  const sum=k=>rows.reduce((s,r)=>s+r[k],0)
  const total=`| all | ${sum('game')} | ${sum('osm')} | ${Math.round(100*(sum('osm')-sum('missing'))/Math.max(1,sum('osm')))} | ${sum('missing')} | ${sum('phantom')} | ${sum('pois')} | ${sum('places')} | ${sum('poisMissing')} |`
  const report=['# Station surroundings (B908)','','Buildings and POIs within '+R+' m of each rail stop, game tiles against OSM (Overpass, '+new Date().toISOString().slice(0,10)+'). Regenerate with `node tools/check-stations.mjs --out docs/stations.md`.','',head,...table,total,'',...lines].join('\n')
  console.log([head,...table,total].join('\n'))
  if(out)writeFileSync(out,report+'\n')
  process.exit(0)
}
