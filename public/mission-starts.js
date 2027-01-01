// B2024: the one list of the places a story or a mission starts from, for „Lugu“ on the map (trip.js). Pure: no Three.js
// and no page, so node tests import it. mission-list.js has the lines; docs/jobs.md tells how to add one.
//
// mission({id, name, kind, at, line, minutes, players, gets, again, ...live}):
//   kind     'main' (põhimissioon), 'side' (kõrvalmissioon) or 'crew' (work for a gang or a party)
//   at       {x,z,label} or a function giving it, null when there is no place now
//   line     one short sentence on what it is about
//   minutes  about how long it takes, the ways included
//   players  [fewest, most]
//   gets     what one gets, in words: a text or a function giving one
//   again    whether it can be played again once done
// and, here or later through follow(id, {...}) from the module that runs it, all optional:
//   open()   whether it can be begun now; what is not open is not on the map (default: yes)
//   found()  whether the player has come upon it; until then the map shows only a „?“ and no name (default: yes)
//   done()   whether the player has done it: pale on the map
//   hint     what is said of one not found yet
//   next()   whether it is the one to do now in its story: it stands out on the map (B2418)
//   story()  the story it is a part of, {key, name, done, all}: from far off all of a story are one badge
//   of(), state(), why()   for its card: which part of the story it is, how far it is, why it cannot be begun from here
//   acts()   what can be done with it from here, before the way there: [[text, fn], …]
// The map goes by distance only: never sort or mark a mission by what it brings.
export const kinds={main:'Põhimissioon',side:'Kõrvalmissioon',crew:'Jõugu töö'}
const all=new Map(),live=new Map()
export function mission(def){
  if(!/^[a-z0-9]{2,30}$/.test(def.id)||all.has(def.id))throw Error('mission-starts: bad or double id '+def.id)
  if(!Object.hasOwn(kinds,def.kind)||!def.name||!def.line||!def.at||!(def.minutes>0)||!(def.players?.[0]>=1&&def.players[1]>=def.players[0])||!def.gets)throw Error('mission-starts: '+def.id+' is not complete')
  all.set(def.id,def);return def
}
export const follow=(id,o)=>{live.set(id,{...live.get(id),...o})}
export const missions=()=>[...all.values()]
const ask=(def,what,other)=>{const f=live.get(def.id)?.[what]??def[what];return f===undefined?other:typeof f==='function'?f():f}
// The starts open now, as places of the map (spots.js): main ones first, so they keep their room where it is tight.
const order=Object.keys(kinds)
export function starts(){
  return missions().flatMap(def=>{
    if(!ask(def,'open',true))return []
    const at=ask(def,'at',null);if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.z))return []
    const done=!!ask(def,'done',false),found=done||!!ask(def,'found',true)
    return [{kind:'story',mission:def.id,part:def.kind,x:at.x,z:at.z,reach:12,done,found,name:found?def.name:'Keegi ootab abi',rumour:found?'':ask(def,'hint','')||'',next:!done&&!!ask(def,'next',false),story:ask(def,'story',null)}]
  }).sort((a,b)=>order.indexOf(a.part)-order.indexOf(b.part))
}
const people=([a,b])=>a===b?a+(a===1?' mängija':' mängijat'):a+'–'+b+' mängijat'
export const lasts=m=>'umbes '+(m<60?m+' min':String(Math.round(m/30)/2).replace('.',',')+' h')
// What the card on the map says of a start: {name, line, facts, gets, state, go}. go: whether the way is offered.
export function card(spot){
  const def=all.get(spot.mission);if(!def)return null
  const facts=[kinds[def.kind],lasts(def.minutes),people(def.players)]
  if(!spot.found)return {name:spot.name,line:ask(def,'hint','')||'Mine kohale ja uuri, mis lahti on.',facts,gets:'selgub kohapeal',state:'',of:'',why:'',acts:[],go:true}
  const again=!!ask(def,'again',false)
  return {name:def.name,line:ask(def,'line',''),facts,gets:ask(def,'gets',''),state:ask(def,'state','')||(spot.done?again?'Tehtud · saab uuesti':'Tehtud':''),of:ask(def,'of',''),why:ask(def,'why',''),acts:ask(def,'acts',[]),go:!spot.done||again}
}
