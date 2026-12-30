// B2024: the stories and missions that have a place, for „Lugu“ on the map (mission-starts.js says what each field means).
// Names, places and what one gets come from the phone's book (job-list.js) where it has them, so nothing is typed twice.
// Small and repeated work is not here: it stays under Tööd. The minutes are estimates, the ways included.
import {mission} from './mission-starts.js'
import {job,payOf} from './job-registry.js'
import './job-list.js'

const of=(id,kind,minutes,o={})=>{
  const j=job(id)
  mission({id,kind,name:j.title,line:j.line,at:j.at,hint:j.hint,minutes,players:[1,1],gets:()=>payOf(j),...o})
}
of('story','main',120,{at:()=>null,gets:'lugu neljas peatükis; iga peatüki töö maksab eraldi'}) // the place: story.js
of('udunefoto','side',45,{again:true})
of('hobusevaras','side',15,{again:true})
of('kilekott','side',15)
of('vargamae','side',25,{again:true})
of('vabaohu','side',10,{again:true})
of('loomaaed','side',10,{again:true})
of('varbola','side',10,{again:true})
of('vosu','side',10,{again:true})
of('kutse','side',20,{again:true})
of('cider','side',20,{again:true})
mission({id:'joukutoo',kind:'crew',name:'Jõugu töö',line:'Vali peidiku laua juures, mida jõuk täna teeb.',at:()=>null,open:false,minutes:10,players:[1,4],gets:'raha igaühele ja jõugu kassasse',again:true}) // crew-job.js
// B2013: the missions a party plays (missions.js), from their own files; story-book.js says which are open. Not told here:
// a name like one of those above would be another's.
import {missions as played} from './missions.js'
export const startOf=id=>'missioon'+id
for(const d of Object.values(played))mission({id:startOf(d.id),kind:d.side?'side':'main',name:d.title,line:d.line,at:{x:d.start.x,z:d.start.z,label:d.start.label},open:false,
  minutes:d.minutes,players:d.people||[1,6],gets:'esimesel korral igaühele €'+d.pay,again:true})
