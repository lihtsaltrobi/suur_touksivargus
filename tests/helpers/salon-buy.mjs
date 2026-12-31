// B2343: cars are bought in the salon, B2344: helicopters at their yard, B2345: boats and yachts at their quay (public/salon-rules.js; tests/salon.test.mjs,
// tests/heli-yard.test.mjs, tests/boat-quay.test.mjs). For the
// tests that are about something else and need one: it is bought there, and then waits in no street, garage or pad until it is called.
// say: what sends to the server, values: the city's.
import {siteBy,sales,stands,wareOf} from '../../public/salon-rules.js'
export const buying=(p,values,say)=>(o,...rest)=>{
  const kind=o?.buy&&wareOf(o.buy.type),sale=Object.hasOwn(sales,kind)&&sales[kind];if(!sale)return say(o,...rest)
  const was={room:p.room,spot:p.spot,x:p.x,z:p.z},site=sale.sites[0],full=kind==='car'?[]:stands(site,kind).map((q,i)=>['craft:kinni'+i,q])
  Object.assign(p,kind==='car'?{room:'salong',spot:siteBy.tallinn}:{room:'city',x:site.x,z:site.z})
  for(const [k,q] of full)values()[k]=q
  const r=say(o,...rest),v=values();Object.assign(p,was);for(const [k] of full)delete v[k]
  if(r?.bought&&v['ride:'+r.bought]){delete v['ride:'+r.bought];r.cars.find(c=>c.id===r.bought).out=false}
  return r
}
