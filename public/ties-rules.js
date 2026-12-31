// B2121: how one stands with each group of the game (the parties, the masked gang, the lads of Põlva and Võru), kept by the server
// (server/ties.mjs) apart from the reputation: that is what people think of one, this is what one group does. −100 an enemy, 100 an ally.
// And the pacts between players' own gangs (server/crew.mjs). Made-up parties and gangs only. Pure rules.
import {parties} from './parody-names.js'
export const groups={
  ...Object.fromEntries(parties.map(q=>[q.id,{name:q.name,kind:'party'}])),
  sukk:{name:'Sukkmaskide jõuk',kind:'gang'},polva:{name:'Põlvakad',kind:'gang'},voru:{name:'Võrukad',kind:'gang'}
}
export const keys=Object.keys(groups),isParty=k=>groups[k]?.kind==='party'
export const FRIEND=30,FOE=-30,HALF=30 // days in which a tie fades by half
export const against={tousk:'ratas',ratas:'tousk',seapraad:'kass',kass:'seapraad'} // who takes one's help for the other ill
// What moves a tie: how much at nought, and what it is called. The nearer the end, the less one deed moves.
export const acts={
  join:[30,'liitusid erakonnaga'],left:[-35,'lahkusid erakonnast'],leaflet:[7,'jagasid voldikuid'],vote:[10,'hääletasid nende poolt'],
  rival:[-5,'aitasid nende vastaseid'],raid:[-22,'lõid nende poisse Koplis'],goods:[3,'vedasid kaupa, millest nemadki elavad'],
  backed:[14,'olid kakluses nende poolel'],beaten:[-10,'lõid neid koos vastastega'],peace:[7,'lepitasid nad ära']
}
export const levels=[[60,'Liitlane'],[FRIEND,'Sõber'],[10,'Tuttav'],[-9,'Ükskõik'],[FOE+1,'Umbusklik'],[-59,'Vastane'],[-Infinity,'Vaenlane']]
export const levelOf=n=>levels.find(([least])=>n>=least)[1]
export const now_=(e,now)=>e?e.n*.5**(Math.max(0,now-e.at)/864e5/HALF):0
// One deed: the book with it. {group: {n, at, why, d}}
export function did(book,k,act,now){
  const a=acts[act];if(!a||!Object.hasOwn(groups,k))return book
  const was=now_(book[k],now),room=a[0]>0?1-Math.max(0,was)/100:1+Math.min(0,was)/100,n=Math.max(-100,Math.min(100,Math.round((was+a[0]*room)*10)/10))
  return {...book,[k]:{n,at:now,why:act,d:Math.round((n-was)*10)/10}}
}
// Helping one party: [group, act] of everybody it touches.
export const touches=(k,act)=>[[k,act],...isParty(k)&&(acts[act]?.[0]||0)>0&&against[k]?[[against[k],'rival']]:[]]
export const view=(book,now)=>Object.fromEntries(keys.map(k=>{const e=book[k];return [k,e?{n:Math.round(now_(e,now)),why:e.why,d:Math.round(e.d),at:e.at}:{n:0}]}))
// ---- What a tie does.
// The platform of the party in power (election-rules.js cost): friends get 10 % more off, enemies no discount; what is dearer stays.
export function priceBy(n,base,cost){return cost>=base?cost:n>=FRIEND?Math.max(0,Math.round(cost*.9)):n<=FOE?base:cost}
export const spared=n=>n>=FRIEND // the masked gang does not shoot first at a friend
export const peaceBy=(a,b)=>Math.max(-.2,Math.min(.2,(a+b)/300)) // on the chance to make peace between Põlva and Võru
export const bruise=(mine,theirs)=>Math.max(0,10+(theirs<=FOE?6:0)-(mine>=FRIEND?6:0)) // health a fight at their side costs
export const effect=(k,n)=>isParty(k)?(n>=FRIEND?'võimul olles saad nende soodsaid asju veel 10 % odavamalt':n<=FOE?'võimul olles nende soodustus sulle ei kehti':'')
  :k==='sukk'?(n>=FRIEND?'nad ei tulista sind esimesena':''):n>=FRIEND?'kakluses kaitsevad nad sind':n<=FOE?'kakluses löövad nad sind kõvemini':''
// ---- Pacts of players' gangs: what the leaders of both agree on, and war, which one declares alone.
export const pacts={liit:'liit',rahu:'vaherahu',rivaal:'rivaal',soda:'sõda'},PACTGAP=6*36e5 // ms between two changes with the same gang
// what a gain in a district takes from the crew that holds it, times: allies and those at truce leave each other's alone.
export const takes=pact=>pact==='liit'||pact==='rahu'?0:pact==='soda'?2:1
