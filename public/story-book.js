// B2013: the main story in the phone's „Lugu“: the invitations, the mission that is on, who is along, the acts and the side
// missions with the way there, and playing again. One app for it all: the party's own page (party.js, Brigaad) opens from
// here and has no tile. The places are those of the map (mission-starts.js), and the way is trip.js. story.js draws the
// page and has „Kuldne Tõuks“ under it; until there is something to do for a party (any()), only that is there.
import {shown,missionOf} from './missions.js'
import {M} from './mission-rules.js'
import {toldAt} from './scene-rules.js'
import {chapters,openTo} from './story-acts.js'
import {starts,card as about,follow} from './mission-starts.js'
import {startOf} from './mission-list.js'
import {series,seriesOf,standing} from './series-rules.js' // B2394
import {things} from './perk-rules.js'
import {now,def,running,inside,join,leave,send,joinText} from './mission.js'
import {mine} from './perks.js'
import {party,invitations} from './party.js'
import {el,button,actions,card,heading,text,note,row,list,bar} from './phone-ui.js'
import {distanceText} from './distance-rules.js'
import {p,w,phoneApp,distance} from './game.js'

export const any=()=>shown(now.debug).length>0||!!party.view||party.asks.length>0
export {inside}
for(const d of shown(true))follow(startOf(d.id),{open:()=>openTo(d,mine.book,now.debug),done:()=>!!mine.book.done[d.id]})

const go=(name,o)=>w.trip?.choose({kind:'place',name,x:o.x,z:o.z})
const way=(name,o)=>button('Tee',()=>go(name,o),'sm','route')
function current(){
  if(!running())return []
  const v=now.view,d=def(),so=toldAt(d,v.step,v.chose),at=v.go?.[0]
  return [heading('Praegu'),card(el('b','ph-big',d.title),text(d.steps[v.step].text),so&&note(so),note('Samm '+(v.step+1)+'/'+d.steps.length+' · kohal '+v.who.filter(q=>q.in).length),
    actions(...inside()?[at&&button('Näita teed',()=>go(d.title,{x:at[0],z:at[1]}),'sm','route'),button('Lahku missioonilt',leave,'sm')].filter(Boolean):[button(joinText,join,'go')]))]
}
function along(){
  const l=party.view?.members||[]
  return [heading('Kaaslased'),list(row({lead:'friends',title:l.length>1?l.map(q=>q.m===party.view.m?'Sina':q.name).join(', '):'Oled üksi',sub:l.length>1?'Brigaad '+l.length+'/6':'Kaasa saab kutsuda kuni viis mängijat. Üksi saab ka.',
    value:button('Brigaad',()=>phoneApp.use('brigaad'),'sm')}))]
}
function mission(d){
  const done=mine.book.done[d.id],kept=mine.book.kept[d.id]!==undefined,near=now.debug||p.room==='city'&&distance(d.start)<=M.start,free=!running()&&(!party.view||party.view.lead===party.view.m)
  const c=about({mission:startOf(d.id),found:true,done:!!done})
  const state=done?done.ahead?'ette tehtud':'tehtud':kept?'pooleli':''
  const r=row({lead:done?'check':'story',title:d.title,sub:[state,d.line,...c.facts.slice(1),p.room==='city'&&distanceText(distance(d.start))].filter(Boolean).join(' · '),
    value:done&&d.owner&&!now.debug?null:near&&free?button(kept?'Jätka':done?'Uuesti':'Alusta',()=>send({start:d.id}),'go sm'):way(d.title,d.start)})
  return near&&free&&kept?[r,row({lead:'back',title:'Alusta algusest',sub:'Senine koht läheb kaduma.',value:button('Algusest',()=>send({start:d.id,fresh:true}),'sm')})]:[r]
}
// The other side missions, as on the map: those come upon, nearest first.
function sides(){
  const l=starts().filter(s=>s.part==='side'&&!missionOf(s.mission.slice(8))),found=l.filter(s=>s.found).sort((a,b)=>distance(a)-distance(b)),left=l.length-found.length
  return l.length?[heading('Linnas leitud'),found.length?list(...found.map(s=>{const c=about(s);return row({lead:s.done?'check':'star',title:c.name,sub:[c.state,distanceText(distance(s)),c.facts[1]].filter(Boolean).join(' · '),value:c.go?way(c.name,s):null})})):null,
    left?note('Suurel kaardil on '+(left===1?'veel üks küsimärk, mida':'veel '+left+' küsimärki, mida')+' uurida.'):null].filter(Boolean):[]
}
// B2394: the stories of the regions (series-rules.js): a card each, and behind it a page of its own with the missions in their order. One
// that has no mission open yet is not told of.
let page='',redraw=()=>{}
const open=s=>s.missions.length>0&&s.missions.every(id=>missionOf(id))
const far=s=>standing(s,id=>!!mine.book.done[id])
const turnTo=id=>{page=id;redraw()}
export const onRedraw=f=>{redraw=f}
export const pageOf=()=>seriesOf(page)?.title||''
export const back=()=>!!page&&(turnTo(''),true)
const said=(s,q)=>q.over?s.whole?'Läbi.':'Seni kõik tehtud. Lugu läheb edasi.':q.done?'Järgmine: '+missionOf(q.next).title:'Algab: '+s.start.label
function regions(){
  const l=Object.entries(series).filter(([,s])=>open(s));if(!l.length)return []
  return [heading('Eestimaa lood'),...l.map(([id,s])=>{
    const q=far(s),d=missionOf(q.next)
    return card(el('b','ph-big',s.title),note(s.place+' · '+q.done+'/'+q.all+(s.whole?'':' · osa 1')),bar(q.done/q.all),text(s.line),note(said(s,q)),
      actions(...[button('Ava lugu',()=>turnTo(id),'go sm'),d&&button('Näita kaardil',()=>go(d.title,d.start),'sm','route')].filter(Boolean)))
  })]
}
function region(s){
  const q=far(s),l=s.missions.map(missionOf).filter(d=>mine.book.done[d.id]||openTo(d,mine.book,now.debug)),later=s.missions.length-l.length
  return [heading(s.title,s.place),card(text(s.line),bar(q.done/q.all),note(said(s,q)),
      note(mine.book.things.includes(s.thing)?'Sinu käes: '+things[s.thing].name:s.whole?'Kui kõik on tehtud: €'+s.pay+' ja '+things[s.thing].name.toLowerCase()+', üks kord.':'Loo lõpp tuleb hiljem.')),
    heading('Missioonid',q.done+'/'+q.all),list(...l.flatMap(mission)),later?note(later===1?'Veel üks avaneb, kui eelmine on tehtud.':'Veel '+later+' avaneb ükshaaval.'):null,
    actions(button('Kõik lood',()=>turnTo(''),'sm','back'))].filter(Boolean)
}
export function sections(){
  if(page&&seriesOf(page))return [...invitations(),...current(),...region(seriesOf(page))]
  return [...invitations(),...current(),...along(),
    ...chapters(shown(now.debug),mine.book,now.debug).flatMap(a=>[heading(a.title,a.done+'/'+a.all),list(...a.open.flatMap(mission)),a.later?note(a.later===1?'Veel üks avaneb hiljem.':'Veel '+a.later+' avaneb hiljem.'):null].filter(Boolean)),
    ...regions(),...sides()]
}
// What makes the page be drawn anew while it is open: distances, and being at a start.
export const pulse=()=>[now.view?.run,now.view?.step,now.view?.result,!!now.view?.go,inside(),now.debug].join()+shown(now.debug).map(d=>Math.round(distance(d.start)/20)+(distance(d.start)<=M.start?'!':'')).join()+(p.room==='city')
