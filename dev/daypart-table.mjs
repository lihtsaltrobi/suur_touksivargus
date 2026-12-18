// B1197: the role mix of the street walkers by the hour (public/daypart-rules.js), on a weekday and a Saturday.
//   node dev/daypart-table.mjs
// "city" blends the kinds of street: a central street with shops and a stop 30 %, a plain residential street 30 %,
// near a school 10 %, in a park 15 %, the Old Town or Telliskivi by the bars 15 %. Percent of the walkers out.
import {daypart,roleMix,roles} from '../public/daypart-rules.js'

const kinds={
  centre:[{stop:true,shops:true},.3],home:[{},.3],school:[{school:true},.1],park:[{park:true},.15],bars:[{shops:true,bars:true,quarter:true},.15]
}
const hours=[3,7,8,12,15,18,21,23]
const short={commuter:'commut',shopper:'shop',parent:'pram',kid:'kid',jogger:'jog',dogwalker:'dog',reveller:'revel',sweeper:'sweep',plain:'plain'}
const pad=(s,n)=>String(s).padStart(n)
function table(label,ctxFor){
  console.log('\n'+label)
  console.log(pad('',4)+pad('day',4)+pad('part',14)+pad('walk',6)+roles.map(r=>pad(short[r],7)).join(''))
  for(const [day,name] of [[3,'Wed'],[6,'Sat']])for(const h of hours){
    const d=daypart(h*60,day),mix=ctxFor(h*60,day)
    console.log(pad(String(h).padStart(2,'0'),4)+pad(name,4)+pad(d.name,14)+pad(d.walkers.toFixed(2),6)+roles.map(r=>pad((mix[r]*100).toFixed(0),7)).join(''))
  }
}
table('City (blend of street kinds), % of walkers by role',(m,day)=>{
  const out=Object.fromEntries(roles.map(r=>[r,0]))
  for(const [ctx,w] of Object.values(kinds)){const mix=roleMix(m,day,ctx);for(const r of roles)out[r]+=w*mix[r]}
  return out
})
for(const [name,[ctx]] of Object.entries(kinds))if(process.argv.includes('--all')||name==='centre')table('Street kind: '+name,(m,day)=>roleMix(m,day,ctx))
