// B1509: what is happening right now round Estonia, for the top of the start list on the welcome screen
// (start-map.js), and where on the map a start may be picked. Every entry asks the feature's own pure rules on the
// same shared clock the game plays it by (net.now(): the concerts, the ferries and Maestro Mart run on its seconds,
// the planes on the city clock's seconds, the day and night on the 45-minute city day), so the list never promises
// what the player does not find there. Pure, so node tests can import it; the browser loads it once the game is in.
import {places,inWorld} from './start-rules.js'
import {cityEpoch,cityMinutes,cityTime} from './clock.js'
import {inverse} from './projection.js'
import {concert,nextConcert,artist,roaming,nextRoam,roamer,spot as singerAt} from './concerts.js'
import {lines,departures as sailings,harbours} from './ferry-rules.js'
import {departures as flights,into,price,estonian} from './flight-rules.js'
import {out as maestroOut,current,pieces,who as maestro} from './maestro-rules.js'
import {present,night as dark,dayOf,name as lady,pay} from './daam-rules.js'
import {camps,daylight} from './camps-rules.js'
import {sides} from './gang-rules.js'

const place=id=>places.find(q=>q.id===id)
const at=(id,o={})=>{const q=place(id);return {x:q.x,z:q.z,a:q.a,...o}}
// Wall-clock HH:MM in Tallinn, as the club's sign shows it (the ferries' times are the city's, B2261).
const hhmm=new Intl.DateTimeFormat('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export const wall=s=>hhmm.format(new Date(s*1000))
// How far ahead a thing still counts as happening now: a concert about to start, a singer about to turn up, a ferry
// or a plane about to leave (seconds).
export const soon={concert:600,singer:300,ferry:900,flight:600}
// Where each starts: on free ground in the bundled tiles near the thing (tests/start.test.mjs checks them all).
// The club's door in Rapla; beside the ticket booths of each ferry harbour, facing its lanes; outside each camp's gate, facing it.
export const spots={
  club:{x:3866.6,z:48183.1,a:.49},
  ferry:{VK:[{x:-70153.9,z:96473.3,a:.48},{x:-77084.7,z:96461.9,a:-1.68}],RH:[{x:-74750.9,z:59292.2,a:2.2},{x:-96707.6,z:63718.5,a:-.8}],
    RS:[{x:-74710.2,z:59496.3,a:2.08},{x:-81209.6,z:52095,a:3.1}],MK:[{x:-34802.6,z:134864.8,a:-2.7},{x:-40561.7,z:144780.6,a:-1.17}]},
  desk:{x:3574,z:2410,a:-1.57},
  camps:{paldiski:{x:-37118.1,z:11200,a:-1.4},tapa:{x:69456,z:20056.6,a:-2.41},amari:{x:-29412.7,z:20422.7,a:.5}},
}
// Three metres west of the singer on the station square, facing him.
export const singerSpot=town=>{const s=singerAt(town);return s&&{x:Math.round((s.x-3)*10)/10,z:Math.round(s.z*10)/10,a:-Math.PI/2}}

// An entry: key (stored with the choice), name and what for the list, text for the line under it, and the spot.
// now: milliseconds of the server clock (Date.now() before joining); season: season.js; crowd: {place id: players}.
// All that is on: where players are, what runs at this time, and what always runs.
export function events(now,{season='',crowd={}}={}){
  const t=now/1000,clock=(now-cityEpoch)/1000,minutes=cityMinutes(now)
  const players=Object.entries(crowd).filter(([id,n])=>place(id)&&n>0).sort((a,b)=>b[1]-a[1]).slice(0,2)
    .map(([id,n])=>({key:'players:'+id,name:place(id).name,what:n===1?'1 mängija':n+' mängijat',text:'Siin mängib praegu '+(n===1?'üks mängija':n+' mängijat')+' · '+place(id).text,...at(id)}))
  const timed=[]
  // B893: Helmi Neoon in Rapla's night club every hour at :45, and Rasmus Rändpill at a station square.
  const show=concert(t),next=nextConcert(t)
  if(show)timed.push({key:'concert',name:'Rapla ööklubi',what:show.live?'kontsert käib':'kontsert algab',
    text:artist.name+(show.live?' laulab praegu „'+artist.song+'“':' alustab kohe, kell '+wall(show.start))+' · ööklubi Raplas',...spots.club})
  else if(next-t<=soon.concert)timed.push({key:'concert',name:'Rapla ööklubi',what:'kontsert '+wall(next),text:artist.name+' laulab kell '+wall(next)+' Rapla ööklubis',...spots.club})
  const busk=roaming(t)||(r=>r&&r.start-t<=soon.singer?r:null)(nextRoam(t))
  if(busk&&singerSpot(busk.town))timed.push({key:'singer',name:busk.town+' · jaam',what:busk.into!=null?'tänavalaulja':'laulja tuleb',
    text:roamer.name+(busk.into!=null?' laulab jaamaplatsil „'+roamer.song+'“':' tuleb kitarriga jaama kell '+wall(busk.start)),...singerSpot(busk.town)})
  // B1598: the white lady always at night, by day only in the slots her rules pick.
  if(present(now))timed.push({key:'daam',name:'Haapsalu linnus',what:lady.toLowerCase(),
    text:(dark(now)?'Öö: ':'Päise päeva ajal! ')+lady+' hõljub linnuse hoovis · püüa kinni, €'+pay,...at('haapsalu')})
  // B1516: Maestro Mart rides round the ruupor from 9 to 21 on the city clock.
  if(maestroOut(minutes)){const piece=pieces[current(t)]
    timed.push({key:'maestro',name:'Rakvere keskväljak',what:'Maestro Mart',text:maestro+' tiirutab ruupori ümber: '+piece.composer+', „'+piece.title+'“',...at('rakvere')})}
  // B1512: the ferry that leaves soonest from either end of any line.
  let sail=null
  for(const q of lines)for(const end of [0,1]){
    const d=sailings(q,end,t,1)[0]
    if(d&&d.time-t<=soon.ferry&&(!sail||d.time<sail.d.time))sail={q,end,d}
  }
  if(sail){const {q,end,d}=sail
    timed.push({key:'ferry:'+q.id.toLowerCase()+end,name:harbours[q.ends[end]].name+' sadam',what:'praam '+cityTime(d.time),
      text:'Praam '+d.name+' väljub '+d.toward+' kell '+cityTime(d.time)+' · jalgsi €3',...spots.ferry[q.id][end]})}
  // B1581: the next plane at Tallinn airport's ticket desk, on the city clock.
  const plane=flights(clock,1)[0]
  if(plane&&plane.roll-clock<=soon.flight)timed.push({key:'flight',name:'Tallinna lennujaam',what:'lend '+plane.off,
    text:'Lend '+(into[plane.place]||plane.place)+' kell '+plane.off+' · pilet piletilauast €'+price(plane.place),...spots.desk})
  // B1572: in the dark the guards see half as far; one camp a night, in turn.
  if(daylight(minutes)<.5){const c=camps[((dayOf(now)%camps.length)+camps.length)%camps.length]
    timed.push({key:'camp:'+c.id,name:c.name,what:'öö linnakus',text:'Pime: valvurid näevad poole lähemale · '+(c.plane?'hävitaja':'tank')+' ootab',...spots.camps[c.id]})}
  // B1594: Pärnu's beach is full of Finns in summer.
  if(season==='summer')timed.push({key:'parnu',name:'Pärnu rand',what:'suvi',text:'Rand on päevitajaid ja Soome turiste täis',...at('parnu-rand')})
  // Always on: B1494 the gang war (a clash every 90 s near anyone in Põlva and Võru counties), B1486 Kaarel and Andrus
  // on the Varbola court's bench, B1519 the neighbours from Valka on Valga's streets.
  const always=[
    {key:'gang',name:'Põlva',what:'gängisõda',text:sides.polva.name+' ja '+sides.voru.name.toLowerCase()+' kaklevad jälle · vali pool või lepita',...at('polva')},
    {key:'varbola',name:'Varbola',what:'Kaarel ja Andrus',text:'Pingil istuvad Kaarel ja Andrus · Andrus ootab „viie miinuse“ mängu',...at('varbola')},
    {key:'valga',name:'Valga–Valka',what:'naabrid',text:'Valka naabrid käivad Valga tänavatel ja räägivad läti keelt',...at('valga')},
  ]
  return {players,timed,always}
}
// The top of the list: at most two places with players, four things that run at this time in the order above, and
// what always runs to fill it up to six, so there are always at least three.
export function happening(now,o={},most=6){
  const {players,timed,always}=events(now,o)
  return [...players,...timed.slice(0,4),...always].slice(0,most)
}

// ---- A point picked on the map. border: shapes() of the country outline (flight-rules.js, /country land), or null
// while it has not come: then any point the server has tiles for goes, and the landing still keeps it out of water.
function inRing(ring,x,z){
  let odd=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[u,v]=ring[j]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
export const onLand=(border,x,z)=>border.some(({ring,box:[x0,z0,x1,z1]})=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&inRing(ring,x,z))
export const why={abroad:'See on väljaspool Eestit · vali koht Eesti maismaal',sea:'Seal on vesi · vali koht Eesti maismaal'}
// {ok:true}, or {ok:false, why, text}. Off the land it is abroad past the sea border, south of the Latvian border or
// east of the Narva river; otherwise water (the sea, Peipus, the river).
export function pick(border,x,z){
  if(!inWorld(x,z))return {ok:false,why:'abroad',text:why.abroad}
  if(!border||onLand(border,x,z))return {ok:true}
  const [lon,lat]=inverse(x,z)
  if(!estonian(border,x,z)||lat<57.95&&lon>24.42||lon>28.1)return {ok:false,why:'abroad',text:why.abroad}
  return {ok:false,why:'sea',text:why.sea}
}
