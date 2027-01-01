// B2394: the story series of the regions: a few missions one after another, told where they happen (docs/series.md). Adding a region is
// one entry here and its mission files (public/missions/, docs/missions.md). Pure: the map, the server and the tests read it.
//
// id: the missions' `side`. {
//   title, place     what it is called and where it is; line: one sentence of what it is about
//   missions         their ids in order. One that is not in the list is closed to the players, so an unfinished one waits outside it
//   whole            false while more parts are to come: the map says so and the pay of the whole waits
//   start {x,z,label}, area [west, north, east, south]: who gets there is told once, quietly (series-hint.js), in the words of `hint`
//   pay, thing       once, when all of them are done: euros, and a thing of perk-rules.js
//   folk             the ids of its people, who are of this series alone
// }
export const series={
  hiiumaa:{
    title:'Valetuli',place:'Hiiumaa',line:'Kivisel rannal põleb öösiti tuli, mida seal olla ei tohiks.',
    missions:['eksam','tuli','kaup','lambad','linad','ristid','saar'],whole:true,
    start:{x:-96660,z:63575,label:'Heltermaa sadam'},area:[-156000,36000,-96610,84000],
    hint:'Heltermaal valab Hilja kohvi. Tema käest saab kõike, aga enne tuleb teha hiidlase eksam.',
    pay:600,thing:'latern',folk:['hilja','tornioie','parun','kaarel','kand','arved','meeta','juss','poiss','rebane','hunt','kits','karu','janes','kurg','okull','ilves','poder','hyljes','siil','kukk']
  }
}
export const seriesOf=(side,all=series)=>typeof side==='string'&&Object.hasOwn(all,side)?all[side]:null
// Whether a mission waits outside its series' list.
export const waits=(def,all=series)=>{const s=seriesOf(def?.side,all);return !!s&&!s.missions.includes(def.id)}
// How far somebody is: done: id => true. {done, all, next: the id of the one to do now or '', over}
export function standing(s,done){
  const n=s.missions.filter(done).length,next=s.missions.find(id=>!done(id))||''
  return {done:n,all:s.missions.length,next,over:!next&&s.missions.length>0}
}
// What the whole brings with this mission done: {id, title, pay, thing}, or null. The server pays it once (server/msg/mission.mjs).
export function wholeOf(def,done,all=series){
  const s=seriesOf(def?.side,all)
  return s?.whole&&s.missions.includes(def.id)&&standing(s,done).over?{id:def.side,title:s.title,pay:s.pay,thing:s.thing}:null
}
export const inArea=(s,x,z)=>x>=s.area[0]&&x<=s.area[2]&&z>=s.area[1]&&z<=s.area[3]
// What is wrong with an entry, in words; missions: id => definition.
export function wrong(id,s,missionOf){
  const no=[],num=Number.isFinite
  if(!/^[a-z]{3,16}$/.test(id))no.push('id')
  for(const k of ['title','place','line','hint'])if(!s[k])no.push(k)
  if(!(num(s.start?.x)&&num(s.start?.z)&&s.start.label))no.push('start')
  if(!(s.area?.length===4&&s.area.every(num)&&s.area[0]<s.area[2]&&s.area[1]<s.area[3]))no.push('area');else if(s.start&&!inArea(s,s.start.x,s.start.z))no.push('start outside its area')
  if(!(s.pay>0&&s.pay<=600))no.push('pay')
  if(new Set(s.missions).size!==s.missions.length)no.push('a mission twice')
  s.missions.forEach((m,i)=>{
    const d=missionOf(m),before=s.missions[i-1]
    if(!d)return no.push('no mission '+m)
    if(d.side!==id)no.push(m+': side')
    if(d.act||d.owner)no.push(m+': act or owner')
    if(before?!d.needs?.includes(before):d.needs?.length)no.push(m+': needs')
    if(!inArea(s,d.start.x,d.start.z))no.push(m+': starts outside the area')
    if(!i&&Math.hypot(d.start.x-s.start.x,d.start.z-s.start.z)>60)no.push(m+': not at the start of the series')
  })
  return no
}
