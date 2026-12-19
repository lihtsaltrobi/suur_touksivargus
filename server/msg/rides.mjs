// B1630: a test server's look at the ride rules (server/rides.mjs, tests/rides.test.mjs): {rides:{test:'counts'}}
// answers {ridesTest:{counts}}, {rides:{test:{id}}} answers the server's record of that ride as the asker sees it
// ({ridesTest:{id,keeper:'me'|'other'|null,driver,made}}). Nothing else: the rides themselves go by change.
import {whoOf} from '../rides.mjs'

export const ridesField={
  rides(m,{s,p,w}){
    const o=m.rides
    if(!w.testClock||!o||typeof o!=='object')return
    if(o.test==='counts')return void w.send(s,{ridesTest:{counts:w.rides?.counts||null}})
    if(typeof o.test?.id==='string'){
      const r=w.rides?.record(o.test.id)
      w.send(s,{ridesTest:{id:o.test.id,...r&&{keeper:r.keeper===whoOf(p)?'me':r.keeper?'other':null,driver:r.driver,made:r.made}}})
    }
  }
}
