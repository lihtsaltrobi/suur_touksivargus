// B1557: shoppers in a Christmas panic. In December (Tallinn time) a few people run round outside the shops and
// the Christmas market muttering about presents. Pure rules for xmas-panic.js and the tests.
import {headingOf} from './facing.js'
export const month=(date=new Date())=>+new Intl.DateTimeFormat('en',{timeZone:'Europe/Tallinn',month:'numeric'}).format(date)
// B1701: asked every frame; the calendar is slow to ask (a new Intl formatter each time), so once a minute is enough.
let askedAt=NaN,answer=false
export const season=(date=new Date())=>{
  const minute=Math.floor(+date/60000)
  if(minute!==askedAt){askedAt=minute;answer=month(date)===12}
  return answer
}
export const near=150,perPlace=2,most=6,speed=3.4
export const lines=['Kus see kink on?!','Kõik on läbi müüdud!','Mul on veel kuus kinki!','Ämmale veel midagi!','Kas sokid on liiga igav kink?!',
  'Eelmisel aastal kinkisin ka küünla…','Kas e-pood jõuab veel õigeks ajaks?!','Kingikaart! Kingikaart on alati hea!','Lapsed tahavad mingit tõuksi!',
  'Ma lubasin, et see aasta alustan varem…','Kas see on ikka õige suurus?!','Pakkepaber on otsas!']
export const lineOf=(seed,t)=>lines[Math.abs((seed|0)*7+t)%lines.length]
export const rounds={from:5.7,apart:1.15} // m from the tree: between the cash machine and the counters (B1688)
// Where runner k of a place is at time t (s). Round the open market square: a loop at its own radius, clear of the
// tree, the cash machine and the counters of the first ring (B1688). In front of a shop (a is its facing): back and forth along the shopfront, never into the building.
export function loop(place,k,t){
  if(place.a==null){
    const r=rounds.from+k*rounds.apart,w=speed/r*(k%2?1:-1),a=t*w+k*2.1
    return {x:place.x+Math.sin(a)*r,z:place.z+Math.cos(a)*r,a:headingOf(w*Math.cos(a),-w*Math.sin(a))}
  }
  const span=6,u=(t*speed/span*(1+k*.13)+k*.37)%2,f=u<1?u:2-u,s=(f-.5)*span,dir=u<1?1:-1
  return {x:place.x+Math.cos(place.a)*s,z:place.z-Math.sin(place.a)*s,a:headingOf(dir*Math.cos(place.a),-dir*Math.sin(place.a))}
}
// B1577: how long a runner who was shot, struck or run over stays down before another takes the place.
export const downFor=30000
