// B924: Peastarvutus, the phone's mental arithmetic contest, and the Prangli house it wins.
// Pure rules shared by the server and the phone: the server deals the seed and scores the
// answers again from it, so a client never reports its own score.
export const math={seconds:60,gap:350,count:200,slack:3000,late:15000,top:10,zone:'Europe/Tallinn'}
export const house={x:15240,z:-20720}
// The boats between Pirita and the house; the server knows where a sailor steps off (B1369).
export const quays=[{x:5012,z:-3302,to:1,label:'Paat Pranglile',boat:{x:4986,z:-3302}},{x:house.x+18,z:house.z+12,to:0,label:'Paat Pirita sadamasse',boat:{x:house.x+30,z:house.z+12}}]

// mulberry32: small, fast and the same in every browser and in Node.
export function rand(seed){
  let a=seed>>>0
  return ()=>{a=a+0x6d2b79f5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
const pick=(r,lo,hi)=>lo+Math.floor(r()*(hi-lo+1))
// Mixed + − × ÷ with whole results; numbers grow a little as the round goes on.
export function questions(seed,n=math.count){
  const r=rand(seed),list=[]
  for(let i=0;i<n;i++){
    const hard=Math.min(3,Math.floor(i/10)),op='+−×÷'[Math.floor(r()*4)]
    let a,b,answer
    if(op==='+'){a=pick(r,2,20+hard*25);b=pick(r,2,20+hard*25);answer=a+b}
    else if(op==='−'){answer=pick(r,0,15+hard*25);b=pick(r,2,15+hard*25);a=answer+b}
    else if(op==='×'){a=pick(r,2,9+hard);b=pick(r,2,9+hard);answer=a*b}
    else{b=pick(r,2,9+hard);answer=pick(r,2,9+hard);a=answer*b}
    list.push({a,b,op,answer,text:a+' '+op+' '+b})
  }
  return list
}
// A correct answer is 10 points plus up to 3 for speed: 3 under a second, 0 from three seconds.
export const bonus=ms=>Math.max(0,3-Math.floor(ms/1000))
// answers: [[value,ms since the round began],…] in question order. elapsed: the server's own
// time since it dealt the seed. Timings may not run ahead of the server's clock, may not come
// faster than a person types, and answers after the bell do not count.
export function scoreRound(seed,answers,elapsed){
  if(!Array.isArray(answers)||answers.length>math.count)return {error:'Bad answers'}
  const qs=questions(seed),limit=math.seconds*1000
  let prev=0,score=0,correct=0
  for(const [i,a] of answers.entries()){
    if(!Array.isArray(a)||a.length!==2||!Number.isSafeInteger(a[0])||!Number.isFinite(a[1]))return {error:'Bad answers'}
    const t=a[1]
    if(t-prev<math.gap)return {error:'Too fast'}
    if(t>elapsed+math.slack)return {error:'Clock ahead'}
    if(t>limit)break
    if(a[0]===qs[i].answer){correct++;score+=10+bonus(t-prev)}
    prev=t
  }
  return {score,correct,answered:answers.length}
}

// ISO week (Monday first) of the calendar day in Tallinn, as '2026-W51'.
const day=864e5,pad=n=>String(n).padStart(2,'0')
export function localDate(ms,zone=math.zone){
  const [y,m,d]=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(ms).split('-').map(Number)
  return {y,m,d}
}
export function isoWeek(y,m,d){
  const t=Date.UTC(y,m-1,d),thu=t+(3-(new Date(t).getUTCDay()+6)%7)*day,year=new Date(thu).getUTCFullYear()
  return year+'-W'+pad(1+Math.floor((thu-Date.UTC(year,0,1))/day/7))
}
export const weekKey=ms=>{const {y,m,d}=localDate(ms);return isoWeek(y,m,d)}
// Midnight UTC of the week's Monday, as a calendar day number to count from.
export function monday(key){
  const [y,w]=key.split('-W').map(Number),jan4=Date.UTC(y,0,4)
  return jan4-((new Date(jan4).getUTCDay()+6)%7)*day+(w-1)*7*day
}
export const nextWeek=key=>{const t=new Date(monday(key)+7*day);return isoWeek(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())}
// The Sunday that ends the week, as Estonians write it: 27.12.2026.
export const sunday=key=>{const t=new Date(monday(key)+6*day);return pad(t.getUTCDate())+'.'+pad(t.getUTCMonth()+1)+'.'+t.getUTCFullYear()}

// The week's best: highest score, the earlier result on a tie.
export const ranked=rows=>[...rows].sort((a,b)=>b.score-a.score||a.at-b.at)
export const winner=rows=>ranked(rows.filter(r=>r.score>0))[0]||null
// At the week's end its winner holds the house through the next week. Nobody played: nobody
// holds it, the old holder's rights lapse all the same. A server asleep for weeks gives a
// holder whose week has passed, which counts as nobody.
export function rollover(week,rows,now){
  if(week===now)return null
  const top=winner(rows)
  return {week:now,holder:top?{name:top.name,week:nextWeek(week),...top.who?.startsWith('id:')?{who:top.who}:{}}:null}
}
// B1368: a holder with an identity (who, from server/identity.mjs) is that identity whatever its name;
// one from before goes by name.
export const holds=(holder,now,name,who)=>!!holder&&holder.week===now&&(holder.who?!!who&&holder.who===who:
  !!name&&holder.name.toLowerCase()===name.trim().toLowerCase())
