// B913: the gangs' jobs by their name on the wire, for the server's engine, the table in the hideout and the page. What a
// definition has is told in crew-job-common.js.
import {job as kast,words as w1} from './crew-job-rules.js'
import {job as kolimine,words as w2} from './crew-move-rules.js'
import {job as sildid,words as w3} from './crew-signs-rules.js'
export {common,waitText,wholeEuros} from './crew-job-common.js'
export const jobs={kast,kolimine,sildid}
export const jobWords={kast:w1,kolimine:w2,sildid:w3}
export const validJob=k=>typeof k==='string'&&Object.hasOwn(jobs,k)
export const words={home:'Töö algab peidiku laua juurest',on:'Töö juba käib',none:'Seda ei saa praegu teha',calm:'Rahulikus režiimis ei saa lüüa. Vajuta P.'}
// What anybody may see of a run: no sums, no names, whose it is.
export const seenOf=(s,crew)=>({id:s.id,crew,kind:s.kind,spot:s.spot,start:s.start,result:s.result,...jobs[s.kind].view(s)})
export const viewOf=s=>s?{id:s.id,kind:s.kind,spot:s.spot,start:s.start,end:s.end,result:s.result,over:s.over,paid:s.paid,till:s.till,...jobs[s.kind].view(s)}:undefined
