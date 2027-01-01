// B2418: what there is to do of the stories, as plain rows: the invitations, the mission that is on, who is along, the main story by chapters,
// the stories of the regions, what was come upon in town. Pure, and it does not know where it is drawn: story-book.js gathers what it needs
// and does what a row's button says, map-panel.js draws it beside the map.
//
// section {key, title, extra, group, line, part, done, open, note, rows}: group: a heading over this section and those after it; part: 0 to 1, a bar;
//   done: everything in it is done, so it begins folded; open: false when it begins folded for another reason
// row {key, name, sub, lines, word, mark, start, acts}: mark 'next', 'open', 'done', 'unknown' or '' (only words); start: the id of a start of
//   mission-starts.js, which the map shows when the row is chosen; acts: [[text, what, arg, kind]], what: a name in `doing` of story-book.js
import {missionOf} from './missions.js'
import {withOf} from './mission-rules.js'
import {toldAt} from './scene-rules.js'
import {people} from './mission-people.js'
import {acts,chapters,openTo} from './story-acts.js'
import {startOf} from './mission-list.js'
import {series,seriesOf,standing} from './series-rules.js'
import {things} from './perk-rules.js'

// Which story a mission is of: {key, name: on the badge, title, n: its place in it, of: how many, done, all: of the whole badge}.
const keyOf=d=>seriesOf(d.side)?d.side:d.debug?'proov':d.side?'side':'main'
const names={main:'Põhilugu',side:'Kõrvalmissioonid',proov:'Proovimiseks'}
export function storyOf(d,list,isDone){
  const key=keyOf(d),s=seriesOf(d.side),whole=s?s.missions.map(missionOf).filter(Boolean):list.filter(o=>keyOf(o)===key),part=key==='main'?whole.filter(o=>o.act===d.act):whole
  return {key,name:s?.place||names[key],title:s?.title||(key==='main'?acts.find(a=>a.n===d.act)?.title:names[key]),n:part.indexOf(d)+1,of:part.length,done:whole.filter(o=>isDone(o.id)).length,all:whole.length}
}
export const placeIn=s=>s.title+(s.of>1&&s.n?' · '+s.n+'. missioon '+s.of+'-st':'')
// The one to do now in each story: a set of ids. Not of what is only on a test server.
export function nextOnes(list,book,debug){
  const out=new Map()
  for(const d of list){const key=keyOf(d);if(key!=='proov'&&!out.has(key)&&!book.done[d.id]&&openTo(d,book,debug))out.set(key,d.id)}
  return new Set(out.values())
}
// The open ones this player has neither done, begun nor seen in the list yet.
export const freshOnes=(list,book,debug,seen)=>new Set(list.filter(d=>!d.debug&&!seen.has(d.id)&&!book.done[d.id]&&book.kept[d.id]===undefined&&openTo(d,book,debug)).map(d=>d.id))

const join=(...l)=>l.filter(Boolean).join(' · ')
// env: {list: shown(debug), book, debug, view: the mission that is on, m: my number, inside, running, party, asks, spots: starts(),
//       far: o => how far in words or '', metres: o => metres, next, fresh: sets of ids, name: m => who, more: sections of others}
export function rowsOf(env){return [...asked(env),...current(env),...along(env),...story(env),...regions(env),...found(env),...env.more||[]]}

const asked=({asks})=>asks.length?[{key:'asks',title:'Kutsed',rows:asks.map(a=>({key:'ask'+a.id,name:a.by+' kutsub sind brigaadi',sub:'Brigaad teeb missioone koos.',acts:[['Tulen','yes',a.id,'go'],['Ei tule','no',a.id]]}))}]:[]
// With whom: the players who are there and the companions of this part.
export function withWhom({view:v,name}){
  const d=missionOf(v.id);return [...v.who.filter(q=>q.in).map(q=>name(q.m)),...withOf(d,v.step,v.part).map(q=>people[q.who]?.name)].filter(Boolean)
}
function current(env){
  const v=env.view;if(!v||!env.running)return []
  const d=missionOf(v.id),l=withWhom(env),so=toldAt(d,v.step,v.chose)
  return [{key:'now',title:'Praegu',rows:[{key:'on',start:'',name:d.title,sub:'Samm '+(v.step+1)+'/'+d.steps.length+' · '+d.steps[v.step].text,lines:[so,l.length>1?'Koos: '+l.join(', '):'Oled üksi'].filter(Boolean),
    acts:env.inside?[v.go?.length&&['Näita teed','goal'],['Lahku missioonilt','leave',null,'sure']].filter(Boolean):[['Mine brigaadi juurde','join',null,'go']]}]}]
}
function along({party}){
  const l=party?.members||[]
  return [{key:'along',title:'Kaaslased',rows:[{key:'party',name:l.length>1?l.map(q=>q.m===party.m?'Sina':q.name).join(', '):'Oled üksi',sub:l.length>1?'Brigaad '+l.length+'/6':'Kaasa saab kutsuda kuni viis mängijat. Üksi saab ka.',acts:[['Brigaad','party']]}]}]
}
function row(d,env){
  const {book,far}=env,done=book.done[d.id],kept=book.kept[d.id]!==undefined,next=env.next.has(d.id)
  return {key:d.id,start:startOf(d.id),name:d.title,mark:done?'done':next?'next':'open',word:done?done.ahead?'Ette tehtud':'Tehtud':kept?'Pooleli':env.fresh.has(d.id)?'Uus':next?'Järgmine':'',sub:join(far(d.start),d.minutes+' min',d.start.label)}
}
const waiting=(n,one,many)=>!n?'':n===1?one:many.replace('#',n)
function story(env){
  const main=new Set(acts.map(a=>a.title));let was=''
  return chapters(env.list,env.book,env.debug).map(a=>({key:'act'+a.title,title:a.title,extra:a.done+'/'+a.all,done:a.done===a.all,group:was===(was=main.has(a.title)?'Põhilugu':'Muud missioonid')?'':was,
    rows:a.open.map(d=>row(d,env)),note:waiting(a.later,'Veel üks avaneb hiljem.','Veel # avaneb hiljem.')}))
}
// B2394: the stories of the regions. One that has no mission open yet is not told of.
const ready=s=>s.missions.length>0&&s.missions.every(id=>missionOf(id))
function regions(env){
  const {book,debug}=env,l=Object.entries(series).filter(([,s])=>ready(s))
  return l.map(([id,s],i)=>{
    const q=standing(s,id=>!!book.done[id]),all=s.missions.map(missionOf),open=all.filter(d=>book.done[d.id]||openTo(d,book,debug)),later=all.length-open.length,thing=things[s.thing].name
    return {key:id,group:i?'':'Eestimaa lood',title:s.title,extra:s.place+' · '+q.done+'/'+q.all,line:s.line,part:q.done/q.all,done:q.over,open:l.length<3||q.done>0||i===0,rows:open.map(d=>row(d,env)),
      note:[q.over&&!s.whole?'Seni kõik tehtud. Lugu läheb edasi.':'',waiting(later,'Veel üks avaneb, kui eelmine on tehtud.','Veel # avaneb ükshaaval.'),
        book.things.includes(s.thing)?'Sinu käes: '+thing+'.':s.whole?'Kui kõik on tehtud: €'+s.pay+' ja '+thing.toLowerCase()+', üks kord.':'Loo lõpp tuleb hiljem.'].filter(Boolean).join(' ')}
  })
}
// The other side missions, as on the map: those come upon, nearest first.
function found({spots,far,metres}){
  const l=spots.filter(s=>s.part==='side'&&!missionOf(s.mission.slice(8))),known=l.filter(s=>s.found).sort((a,b)=>metres(a)-metres(b)),left=l.length-known.length
  return l.length?[{key:'found',title:'Linnas leitud',extra:known.length+'/'+l.length,done:!left&&known.every(s=>s.done),rows:known.map(s=>({key:s.mission,start:s.mission,name:s.name,mark:s.done?'done':'open',word:s.done?'Tehtud':'',sub:far(s)})),
    note:waiting(left,'Kaardil on veel üks küsimärk, mida uurida.','Kaardil on veel # küsimärki, mida uurida.')}]:[]
}
