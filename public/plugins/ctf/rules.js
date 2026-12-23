// Capture-the-flag rules, kept free of the browser so they can be tested.
// Team 0 (blue) holds the +z end of the house and team 1 (red) the -z end.
export const GOAL=3,RETURN=20000,REACH=1.4,STAND=22.5
export const side=t=>t?-1:1
export const stand=t=>({x:0,y:0,z:side(t)*STAND})
// Everyone keeps their side. Newcomers join the smaller team. Returns null when nothing changes.
export function assign(teams={},members){
  const next={},count=[0,0]
  for(const id of members)if(teams[id]===0||teams[id]===1)count[next[id]=teams[id]]++
  for(const id of members)if(next[id]===undefined)count[next[id]=count[1]<count[0]?1:0]++
  return members.some(id=>teams[id]!==next[id])?next:null
}
// A flag is home, carried ({by}) or dropped ({x,y,z,t}). A carrier who left the room and a drop older than RETURN count as home,
// because the change a leaving player sends cannot be retried.
export function flag(f,members,now){
  if(f?.by!==undefined)return members.includes(f.by)?{by:f.by}:{home:true}
  if(f&&Number.isFinite(f.x)&&Number.isFinite(f.z)&&now-f.t<RETURN)return {x:f.x,y:f.y||0,z:f.z,t:f.t}
  return {home:true}
}
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<REACH&&Math.abs((a.y||0)-(b.y||0))<2
// The patch a touch sends for player id on team t standing at p, or null.
export function touch(s,t,id,p,members,now){
  const own=flag(s['f'+t],members,now),theirs=flag(s['f'+(1-t)],members,now)
  if(theirs.by===id&&own.home&&near(p,stand(t))){
    const scores=[...(s.scores||[0,0])],last={by:id,team:t,t:now}
    scores[t]++
    if(scores[t]<GOAL)return {['f'+(1-t)]:null,scores,last}
    return {f0:null,f1:null,scores:[0,0],last,won:{team:t,t:now},round:(s.round||0)+1}
  }
  if(theirs.home?near(p,stand(1-t)):theirs.t&&near(p,theirs))return {['f'+(1-t)]:{by:id}}
  if(own.t&&near(p,own))return {['f'+t]:null}
  return null
}
// A knocked-out or leaving carrier drops the flag where they stood.
export function drop(s,t,id,p,members,now){
  return flag(s['f'+(1-t)],members,now).by===id?{['f'+(1-t)]:{x:p.x,y:p.y,z:p.z,t:now}}:null
}
// The toast for a flag that changed from a to b, both from flag().
export const teams=['Sinised','Punased'],flags=['sinine lipp','punane lipp'],flagOf=['sinise lipu','punase lipu']
export function news(a,b,t,name,captured){
  const cap=x=>x[0].toUpperCase()+x.slice(1)
  if(a.home&&b.by!==undefined)return name(b.by)+' võttis '+flagOf[t]
  if(a.t&&b.by!==undefined)return name(b.by)+' korjas üles '+flagOf[t]
  if(a.by!==undefined&&b.t)return cap(flags[t])+' kukkus maha'
  if(!a.home&&b.home&&!captured)return cap(flags[t])+' on oma kohal tagasi'
  return ''
}
