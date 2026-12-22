// B1774: the paved yards of the petrol stations, planned once each (public/fuel-yard-rules.js) from the bundled streets,
// houses, tracks and water of the tiles round them, so every tile a yard or its drives touch gets the same plan.
import {site,covers} from '../public/fuel-rules.js'
import {plan,away} from '../public/fuel-yard-rules.js'
import {outlines} from '../public/car-parks-rules.js'
import {within} from '../public/roadway.js'
import {airside} from '../public/airport-rules.js'

const R=110,tileOf=v=>Math.round(v/300)
// A pond is a list of rings, its islands among them (sea.js).
const pond=(ponds,x,z)=>ponds.some(rings=>rings.reduce((odd,r)=>odd!==within(r,x,z),false))
// about(i,j): {ways, blocks, rails, trams, ponds, parking, crossings} of one tile, without any yards.
export function fuelYards(stations,about){
  const plans=new Map(),near=new Map()
  stations.forEach((row,n)=>{for(let i=tileOf(row[0]-R);i<=tileOf(row[0]+R);i++)for(let j=tileOf(row[1]-R);j<=tileOf(row[1]+R);j++){const k=i+','+j;if(!near.has(k))near.set(k,[]);near.get(k).push(n)}})
  function of(n){
    if(!plans.has(n))plans.set(n,make(n))
    return plans.get(n)
  }
  async function make(n){
    const raw=stations[n],[x,z]=raw,I=tileOf(x),J=tileOf(z),tiles=[]
    if(airside(x,z))return null // the airfield's apron is paved already (airfield.js)
    for(let i=tileOf(x-R);i<=tileOf(x+R);i++)for(let j=tileOf(z-R);j<=tileOf(z+R);j++)tiles.push([i,j,await about(i,j)])
    const home=tiles.find(([i,j])=>i===I&&j===J)[2]
    const row=site(raw,home.ways)
    // The stations before it in the list, close by, have their yards and drives already.
    const others=[]
    for(let k=0;k<n;k++)if(Math.hypot(stations[k][0]-x,stations[k][1]-z)<R)others.push({row:site(stations[k],home.ways),yard:await of(k)})
    const have=new Set(),ways=[],fuel=[row,...others.map(o=>o.row)]
    for(const [,,t] of tiles)for(const w of t.ways){const k=w.line.length+'|'+w.line[0]+'|'+w.line.at(-1);if(!have.has(k)){have.add(k);ways.push(w)}}
    for(const o of others)if(o.yard)ways.push(...o.yard.drives)
    const mid=l=>l.reduce((s,p)=>[s[0]+p[0]/l.length,s[1]+p[1]/l.length],[0,0])
    // The houses that stay (city.js dropped()): a low one on a station's plot gives way to it.
    const blocks=tiles.flatMap(([,,t])=>t.blocks||[]).filter(b=>b.line?.length>3&&!(b.h<12&&fuel.some(f=>covers(f,...mid(b.line)))))
    const under=b=>within(b.line,row[0],row[1])?!b.holes?.some(h=>within(h,row[0],row[1])):away([...b.line,b.line[0]],row[0],row[1])<2
    if(blocks.some(under))return null // no station is drawn there (city.js)
    const ponds=tiles.flatMap(([,,t])=>t.ponds||[])
    return plan(row,{ways,blocks,rails:tiles.flatMap(([,,t])=>t.rails||[]),trams:tiles.flatMap(([,,t])=>t.trams||[]),wet:(u,v)=>pond(ponds,u,v),
      lots:tiles.flatMap(([i,j,t])=>outlines(t.parking,i*300,j*300)),laid:others.flatMap(o=>o.yard?.rings||[]),
      zebras:tiles.flatMap(([,,t])=>t.crossings||[])})
  }
  return {plan:of,
    // The yards of one tile and the drives that touch it.
    async at(i,j){
      const x=i*300,z=j*300,yards=[],ways=[]
      for(const n of near.get(i+','+j)||[]){
        const y=await of(n)
        if(!y?.zone.length)continue
        if(y.box[0]<x+150&&y.box[1]>x-150&&y.box[2]<z+150&&y.box[3]>z-150){const {drives,...rest}=y;yards.push(rest)}
        for(const w of y.drives)if(w.line.some(([u,v])=>Math.abs(u-x)<158&&Math.abs(v-z)<158))ways.push(w)
      }
      return {yards,ways}
    }}
}
