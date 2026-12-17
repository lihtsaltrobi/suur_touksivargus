// B918: fictional weekly city elections. Pure rules for the server, the client and tests.
// Only the game's made-up parties (parody-names.js) and game money; no real party or politics.
// A week (ISO, Tallinn time): campaign Mon–Sat, voting until Sunday 20:00, then the result.
// The winner's playful platform sets some game prices for the week after (policy.js).
import {parties,partyOf} from './parody-names.js'
export {parties,partyOf}

export const rules={vote:10,act:1,perDay:5,near:80,voteAt:6*1440,closeAt:6*1440+20*60}
// fx: kind -> [multiplier, euros added]; kinds are priced through policy.js.
export const platforms={
  tousk:{text:'Kohv ja joogid −50% · autopesu +€2',fx:{drink:[.5,0],wash:[1,2]}},
  seapraad:{text:'Söök poodides −25% · kohv ja joogid +€1',fx:{food:[.75,0],drink:[1,1]}},
  kass:{text:'Ehitusplatsi krunt −40% · söök +€1',fx:{plot:[.6,0],food:[1,1]}},
  ratas:{text:'Autopesu tasuta · ehitusplatsi krunt +€10',fx:{wash:[0,0],plot:[1,10]}},
}
// A price under a party's platform; whole euros, never below zero. No party: the base price.
export function cost(party,kind,base){
  const f=platforms[party]?.fx[kind]
  return f?Math.max(0,Math.round(base*f[0]+f[1])):base
}

// Tallinn wall clock: date, ISO weekday (1 Mon … 7 Sun), hour and minute.
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export function local(now){
  const o=Object.fromEntries(fmt.formatToParts(new Date(now)).map(q=>[q.type,q.value]))
  const y=+o.year,m=+o.month,d=+o.day
  return {y,m,d,h:+o.hour,min:+o.minute,wd:new Date(Date.UTC(y,m-1,d)).getUTCDay()||7,day:o.year+'-'+o.month+'-'+o.day}
}
// ISO week key such as 2026-W51: the week belongs to the year of its Thursday.
export function weekOf(now){
  const t=local(now),thu=Date.UTC(t.y,t.m-1,t.d)+(4-t.wd)*864e5,y=new Date(thu).getUTCFullYear()
  return y+'-W'+String(1+Math.floor((thu-Date.UTC(y,0,1))/(7*864e5))).padStart(2,'0')
}
// Where the week is and when this phase ends (to the minute; a DST night may be an hour off).
export function phaseOf(now){
  const t=local(now),mins=(t.wd-1)*1440+t.h*60+t.min
  const [phase,end]=mins<rules.voteAt?['campaign',rules.voteAt]:mins<rules.closeAt?['voting',rules.closeAt]:['result',7*1440]
  return {week:weekOf(now),day:t.day,phase,ends:now-now%60000+(end-mins)*60000}
}
export const canVote=ph=>ph.phase!=='result'
export const canCampaign=ph=>ph.phase==='campaign'

// Shares per party: a vote counts rules.vote points, a leaflet rules.act. The winner has the most
// points, then the most votes; a full tie goes to the party first in a week-rotated order, so it
// is the same for everyone and not always the same party. Nothing counted: no winner.
export function tally(votes,acts,week){
  const rows=parties.map(q=>({id:q.id,votes:0,acts:0}))
  const of=id=>rows.find(r=>r.id===id)
  for(const v of votes)if(of(v.party))of(v.party).votes++
  for(const a of acts)if(of(a.party))of(a.party).acts+=a.n|0
  const total=rows.reduce((s,r)=>s+r.votes*rules.vote+r.acts*rules.act,0),turn=[...String(week)].reduce((s,c)=>s+c.charCodeAt(0),0)%rows.length
  for(const r of rows){r.points=r.votes*rules.vote+r.acts*rules.act;r.share=total?Math.round(r.points/total*1000)/10:0}
  const order=rows.map((r,i)=>({r,k:(i-turn+rows.length)%rows.length})).sort((a,b)=>b.r.points-a.r.points||b.r.votes-a.r.votes||a.k-b.k)
  return {week,winner:total?order[0].r.id:null,rows}
}
