// B1035: plans the holds and minutes that keep Tallinn's and Tartu's buses, trolleybuses and trams
// out of each other (server/transit-plan.mjs) and writes server/transit-plan.json, which geo.mjs
// hands out with the routes. Run after tools/fetch-transit.mjs; about a minute.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {lines} from '../public/transit.js'
import {plan} from '../server/transit-plan.mjs'

const network=JSON.parse(gunzipSync(readFileSync(new URL('../server/transit.json.gz',import.meta.url))))
// Only lines on the common headway: their meetings repeat every ten minutes.
const routes=lines(network.routes).filter(r=>!r.headway)
// Trams first (they keep to their rails), then trolleybuses, then buses.
const order=routes.map((r,i)=>i).sort((a,b)=>routes[b].mode-routes[a].mode||a-b)
const left=plan(routes,order)
const out={}
for(const r of routes)out[r.mode+'|'+r.ref+'|'+r.to]={offset:r.offset,waits:r.waits}
writeFileSync(new URL('../server/transit-plan.json',import.meta.url),JSON.stringify({date:network.date,lines:out})+'\n')
console.log(routes.length+' lines, '+Math.round(left)+' s of meeting left per headway, '+routes.reduce((a,r)=>a+r.hold.reduce((u,v)=>u+v,0),0)+' s held')
