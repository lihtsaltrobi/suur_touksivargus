// B1580: students on Pirogovi plats ("Piro") in Tartu (andres #21171). In the evening and at night they sit on the
// steps under the Pirogov bust and round the fountain with bottles (made-up labels), talk and sing; most on Thursday,
// Friday and Saturday nights, in the daytime only a couple. Now and then one falls over or is sick in a bush, and
// sometimes a police patrol walks by and they scatter for a while. All made-up people. Pure rules, so node tests can
// import them; piro.js draws the square and the students. Their lines are voiced (tools/voice-lines.mjs lists `voiced`
// with each speaker's voice, m or w).
import {headingOf} from './facing.js'
import {project} from './projection.js'
import {dayMs,cityEpoch,cityMinutes} from './clock.js'

// Pirogovi plats, OpenStreetMap relation 13156415 (© OpenStreetMap contributors, ODbL 1.0, 2026-12-18), between Lossi
// and Ülikooli south-west of Raekoja plats, and the bust "N. Pirogov" (OSM node 429770741) at its north-east end.
export const square=[[58.3793382,26.7191417],[58.3791806,26.7191506],[58.3792411,26.7197746],[58.3793367,26.7200482],
  [58.3793606,26.7203915],[58.3792621,26.7208689],[58.3793957,26.7210916],[58.3794346,26.7211665],[58.3796916,26.721639],
  [58.3798614,26.721384],[58.3800018,26.7211685],[58.380023,26.7211278],[58.3800653,26.7210189],[58.380104,26.7209064],
  [58.3801235,26.7207989],[58.38012,26.7207175],[58.3801154,26.7206458],[58.3801023,26.720518],[58.3799387,26.7196491],
  [58.379913,26.7195193],[58.3798385,26.7195706],[58.3797605,26.7196024],[58.3797146,26.719582],[58.3796652,26.7195436],
  [58.3795849,26.7194591],[58.3795064,26.7193621],[58.379469,26.7193183],[58.3794613,26.719308]].map(([lat,lon])=>project([lon,lat]))
const [bx,bz]=project([26.7207337,58.3799181])
export const bust={x:bx,z:bz}
export function inside(x,z,poly=square){
  let c=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[u,v]=poly[j];if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}
  return c
}
// The bust looks down the square: u from it towards the middle, v across.
const mid=square.reduce((s,[x,z])=>[s[0]+x/square.length,s[1]+z/square.length],[0,0])
const L=Math.hypot(mid[0]-bx,mid[1]-bz),U=[(mid[0]-bx)/L,(mid[1]-bz)/L],V=[-U[1],U[0]]
export const along={x:U[0],z:U[1]}
export const world=(u,v)=>({x:+(bx+u*U[0]+v*V[0]).toFixed(2),z:+(bz+u*U[1]+v*V[1]).toFixed(2)})
// A figure faces its -z: the yaw that turns it towards (dx, dz).
export const yaw=headingOf
export const front=yaw(U[0],U[1])

// The bust stands on a pedestal over three granite steps, each .35 high; [half width, top].
export const steps=[[4,.35],[3.1,.7],[2.2,1.05]]
export const pedestal={half:.75,top:3.4},head=3.95
// The fountain further down the square, a round basin with a low rim.
export const fountain={...world(13,0),r:2.6,rim:.5}
// Bushes along the edge of the square, where one goes to be sick.
export const bushes=[world(5,-11),world(6,10),world(16,-9.5),world(20,8)]

// Where the students are, in the order they come: on a quiet day only the first two, on a Friday night all of them.
// sit: on a step's edge (top h) or the fountain rim, facing out; stand: in a ring with the others round (cx, cz).
function onStep(k,u,v,side=0){
  const [half,h]=steps[k],e=half+.18
  const [uu,vv]=side?[u,side*e]:[e,v]
  return {...world(uu,vv),h,pose:'sit',a:side?yaw(side*V[0],side*V[1]):front}
}
function onRim(turn){
  const r=fountain.r+.15,x=fountain.x+Math.sin(turn)*r,z=fountain.z+Math.cos(turn)*r
  return {x:+x.toFixed(2),z:+z.toFixed(2),h:fountain.rim,pose:'sit',a:yaw(x-fountain.x,z-fountain.z)}
}
function inRing(cu,cv,turn){
  const c=world(cu,cv),x=c.x+Math.sin(turn)*.9,z=c.z+Math.cos(turn)*.9
  return {x:+x.toFixed(2),z:+z.toFixed(2),h:0,pose:'stand',a:yaw(c.x-x,c.z-z)}
}
export const spots=[
  onStep(1,0,-.8),onStep(1,0,.8),
  onRim(Math.PI*.15),onRim(Math.PI*.45),
  inRing(7,-7,0),inRing(7,-7,Math.PI*.7),inRing(7,-7,Math.PI*1.35),
  onStep(1,0,-2.4),onStep(1,0,2.4),onStep(2,0,-1.6),onStep(2,0,1.6),
  inRing(8,7,.4),inRing(8,7,2.4),inRing(8,7,4.3),
  onStep(1,1.2,0,-1),onStep(1,1.2,0,1),
]
export const most=spots.length

// ---- The clock. A city day lasts 45 real minutes (clock.js); the first city day, 1 January 2026, was a Thursday.
export const cityDay=(now,epoch=cityEpoch)=>Math.floor((now-(epoch??cityEpoch))/dayMs+.5)
// ISO weekday, 1 Monday … 7 Sunday.
export const weekday=(now,epoch)=>((cityDay(now,epoch)+3)%7+7)%7+1
export const clock=(now,epoch)=>({day:weekday(now,epoch),minutes:cityMinutes(now,epoch)})
// How many are out at a weekday and hour. A night belongs to the evening before it: Friday night runs on into
// Saturday morning. Thursday is the students' own party night in Tartu, Friday and Saturday the town's.
export function crowd(day,minutes){
  const h=minutes/60,eve=h<6?(day+5)%7+1:day
  const big=eve===5||eve===6,thu=eve===4
  if(h>=21||h<3)return big?most:thu?12:7
  if(h>=18)return big?10:thu?8:5
  if(h<6)return big?8:thu?6:2
  if(h<10)return 0
  return 2
}
// Night (a lamp on the bottles' labels, songs): from 21 to 6.
export const night=minutes=>minutes>=21*60||minutes<6*60

// ---- Who they are: made-up students, each with a bottle of a made-up brew.
export const bottles=[
  {name:'Toomemäe Tume',glass:0x4a2a12,label:0xd8b25a},
  {name:'Emajõe Hele',glass:0x2f6b2a,label:0xf1efe2},
  {name:'Supilinna Lager',glass:0x6b4a1c,label:0x3f7ad9},
  {name:'Kassitoome Kali-Õlu',glass:0x5a3414,label:0xe05a3a},
  {name:'Rüütli Pilsner',glass:0x2a5a28,label:0xe9d24a},
  {name:'Vanemuise Vaarikasiider',glass:0xd8dccf,label:0xc2185b},
]
export const students=[
  ['Kärt','w'],['Mihkel','m'],['Liisu','w'],['Taavet','m'],['Grete','w'],['Rasmus','m'],['Triin','w'],['Sander','m'],
  ['Kadri','w'],['Joonas','m'],['Mari-Liis','w'],['Oskar','m'],['Helena','w'],['Siim','m'],['Elis','w'],['Rando','m'],
].map(([name,voice],i)=>({name,voice,woman:voice==='w',seed:i*7+3,bottle:(i*5+1)%bottles.length}))
// Their looks: a student's clothes from the join screen's ranges, a beanie or a cap on some.
export function lookOf(s){
  const k=s.seed
  return {model:s.woman?1:0,hair:(k*3)%8,hairColor:(k*7)%10,skin:k%4,gear:[0,2,5,6][k%4],
    fit:[s.woman?[0,1,4,6,8][k%5]:[0,1,5,9][k%4],(k*5)%12,s.woman?[1,3,4][k%3]:[0,1][k%2],(k*3)%12,k%3,(k*11)%12],bag:k%3?1:0,jewel:0}
}

// ---- What they say. [voice, words]: each line has its speaker's voice, so a man never gets a woman's clip.
export const chatter=[
  ['w','Kes tõi avaja? Keegi tõi ju avaja?'],
  ['m','Homme on eksam. Ma kordan siin trepil.'],
  ['w','Ma kirjutan seminaritööd. Peas. Praegu.'],
  ['m','Pirogov vaatab meid nii pettunult.'],
  ['w','Kuule, mis aine see oli, kus meie koos olime?'],
  ['m','Mul on stipendium tulnud. Ma olen kõigile võlgu.'],
  ['w','Veel üks ja siis läheme raamatukokku.'],
  ['m','Raamatukogu on kinni. Meie oleme lahti.'],
  ['w','Kes see poiss on? Ta on igal reedel siin.'],
  ['m','Ma ei maganud kaks ööd. Ma olen kristallselge.'],
  ['w','Keegi pani mu õlle purskkaevu jahtuma.'],
  ['m','Supilinnas on pidu, aga siin on parem.'],
  ['w','Ma vahetan eriala. Jälle.'],
  ['m','Kas Emajõgi voolab tegelikult tagurpidi?'],
  ['w','Ära räägi mulle Kantist, ma tahan friikartuleid.'],
  ['m','Ühikas on vesi ära. Siin on vähemalt purskkaev.'],
]
// The day's two, quieter.
export const daytime=[
  ['w','Loeng jäi ära, nii et me õpime siin.'],
  ['m','Päike paistab, Pirogov on paigas, elu on ilus.'],
  ['w','Üks pudel ja siis tõesti raamatukokku.'],
  ['m','Õhtul tuleb siia terve kursus. Tule ka.'],
]
// A song for all, the lead's line in the bubble and notes over the others.
export const songs=[
  ['m','Kõik Tartu tuled põlevad ja meie laulame!'],
  ['w','Oh Emajõgi, sa voolad ja me jääme!'],
  ['m','Üks pudel veel ja siis me läheme koju!'],
  ['w','Toomemäel tuul ja trepil soe on meil!'],
]
export const fall=[
  ['m','Oi. Maa tuli vastu.'],
  ['w','Ma olen täiesti korras. Ma lihtsalt lamasin.'],
  ['m','Trepp liikus. Ausalt, see trepp liikus.'],
  ['w','Ma tahtsin tähti vaadata. Selili on parem.'],
]
export const sick=[
  ['m','Vabandust, põõsas. Ma tulen kohe.'],
  ['w','Ma ei taha sellest rääkida. Kunagi.'],
  ['m','Asi oli kebabis. Mitte õlles. Kebabis.'],
]
export const cops=[
  ['w','Politsei! Laiali, kõik!'],
  ['m','Patrull tuleb! Pudelid ära!'],
]
export const after=[
  ['m','Õhk on puhas. Tagasi trepile!'],
  ['w','Läksid ära. Kus mu pudel on?'],
]
// E: something said to the player, then a beer asked for.
export const talk=[
  ['w','Tere! Sa ei ole vist tudeng? Pole hullu.'],
  ['m','Istu maha, siin trepil on ruumi kõigile.'],
  ['w','Kas sa tead, kes see onu seal kujul on? Kirurg!'],
  ['m','Me tähistame. Mida? Reedet. Või neljapäeva.'],
  ['w','Kas sul avajat on? Ei? Mina avan hammastega.'],
  ['m','Ma õpin filosoofiat. Seepärast ma siin istungi.'],
]
export const give=[
  ['m','Võta, mul on kotis veel. Terviseks!'],
  ['w','Ühe ikka annan. Aga järgmine kord tood sina.'],
  ['m','Hea küll, sõber. Ainult ära kõike korraga joo.'],
  ['w','Võta. Tudengid peavad kokku hoidma.'],
]
export const refuse=[
  ['m','Ma andsin sulle juba. Mine poodi!'],
  ['w','Viimane pudel. Seda ma ei anna.'],
  ['w','Sa jõid eelmise juba ära? Ei, aitab.'],
]
export const hurt=[
  ['w','Appi! Mis sa teed?'],
  ['m','Hei! Mis see olema pidi?'],
  ['w','Keegi kutsuge kiirabi!'],
]
export const lines={chatter,daytime,songs,fall,sick,cops,after,talk,give,refuse,hurt}
// Every line said aloud, with its voice, for the clips.
export const voiced=Object.values(lines).flat().map(([voice,text])=>({voice,text}))
// The n-th line of a list in the voice of the one who says it (the next fitting one from n on).
export function lineFor(list,n,voice){
  const k=((n%list.length)+list.length)%list.length
  for(let i=0;i<list.length;i++){const l=list[(k+i)%list.length];if(l[0]===voice)return l[1]}
  return list[k][1]
}

// ---- Shared happenings, the same in every browser from the server clock (seconds).
const hash=n=>{let h=Math.imul(n|0,2654435761)^0x9e3779b9;h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^h>>>16)>>>0}
// One talks every few seconds.
export const every=4.5
export function speaker(t,count){
  const n=Math.floor(t/every)
  return count?{n,who:hash(n)%count}:null
}
// A song every 40 s at night, for its first 8 s; up to five sing.
export const songEvery=40,songFor=8
export function song(t,count,minutes){
  const n=Math.floor(t/songEvery),at=t-n*songEvery
  if(count<4||!night(minutes)||at>=songFor||hash(n+77)%3===0)return null
  return {n,lead:hash(n)%count,singers:Math.min(5,count),line:songs[n%songs.length]}
}
// A standing one falls over now and then: 2 s staggering, 9 s on the ground, then up (where(): since, s on the ground).
export const fallEvery=55
export function falling(t,count){
  const n=Math.floor(t/fallEvery),at=t-n*fallEvery-10
  const standing=spots.slice(0,count).map((s,i)=>s.pose==='stand'?i:-1).filter(i=>i>=0)
  if(!standing.length||at<0||at>=11||hash(n+5)%2)return null
  return {n,who:standing[hash(n)%standing.length],phase:at<2?'stagger':'down',at}
}
// Now and then one walks to a bush, is sick there and comes back: 10 s there, 7 s at it, 10 s back.
export const sickEvery=80,walkFor=10,sickFor=7
export function sickness(t,count){
  const n=Math.floor(t/sickEvery),at=t-n*sickEvery-20
  if(count<3||at<0||at>=2*walkFor+sickFor||hash(n+9)%3===0)return null
  const who=hash(n+1)%count,s=spots[who]
  const bush=bushes.map((b,i)=>({i,d:Math.hypot(b.x-s.x,b.z-s.z)})).sort((a,b)=>a.d-b.d)[0].i
  return {n,who,bush,phase:at<walkFor?'there':at<walkFor+sickFor?'sick':'back',k:at<walkFor?at/walkFor:at<walkFor+sickFor?1:1-(at-walkFor-sickFor)/walkFor}
}
// ---- The patrol: in about half of the 7-minute slots of the evening and night two officers walk across the
// square along u, from beyond the fountain to past the bust. When they come within reach the students run off
// in all directions, are gone while the patrol is there and come back a while after it has left.
export const patrolEvery=420,crossFor=60,awayFor=50,returnFor=14,fleeFor=6
export const route={from:world(40,-6),to:world(-14,-3)}
export function patrol(t,count){
  const n=Math.floor(t/patrolEvery),start=n*patrolEvery+60+hash(n+3)%240,at=t-start
  if(count<4||hash(n+11)%2||at<0||at>=crossFor+awayFor+returnFor)return null
  const k=Math.min(1,at/crossFor)
  return {n,at,k,x:route.from.x+(route.to.x-route.from.x)*k,z:route.from.z+(route.to.z-route.from.z)*k,
    here:at<crossFor,phase:at<10?'coming':at<10+fleeFor?'flee':at<crossFor+awayFor?'away':'return'}
}
// Where a student runs to: straight away from the bust's square middle, 35 m out.
export function refuge(i){
  const s=spots[i],dx=s.x-mid[0],dz=s.z-mid[1],d=Math.hypot(dx,dz)||1,turn=hash(i+21)%100/100-.5
  const c=Math.cos(turn),sn=Math.sin(turn),ux=(dx*c-dz*sn)/d,uz=(dx*sn+dz*c)/d
  return {x:+(s.x+ux*35).toFixed(2),z:+(s.z+uz*35).toFixed(2)}
}
// Where student i is and what they do at t: {x, z, a, pose: sit|stand|walk|run|gone|stagger|down|sick}.
export function where(i,t,count,minutes){
  const s=spots[i],home={x:s.x,z:s.z,a:s.a,pose:s.pose,h:s.h}
  const cop=patrol(t,count)
  if(cop&&cop.phase!=='coming'){
    const r=refuge(i),lerp=(k,a,b)=>({x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k})
    if(cop.phase==='flee'){const k=(cop.at-10)/fleeFor;return {...lerp(k,s,r),a:yaw(r.x-s.x,r.z-s.z),pose:'run',h:0}}
    if(cop.phase==='away')return {...r,a:0,pose:'gone',h:0}
    // Back one by one, the last at the end of the return.
    const k=Math.min(1,Math.max(0,(cop.at-crossFor-awayFor)/returnFor*1.6-(i%5)*.15))
    if(k<1)return {...lerp(k,r,s),a:yaw(s.x-r.x,s.z-r.z),pose:k>0?'walk':'gone',h:0}
  }
  const f=falling(t,count)
  if(f&&f.who===i)return {...home,pose:f.phase,h:0,since:f.at-2}
  const ill=sickness(t,count)
  if(ill&&ill.who===i){
    const b=bushes[ill.bush],dx=b.x-s.x,dz=b.z-s.z,d=Math.hypot(dx,dz)||1,stop={x:b.x-dx/d*1.1,z:b.z-dz/d*1.1}
    const at={x:s.x+(stop.x-s.x)*ill.k,z:s.z+(stop.z-s.z)*ill.k}
    return {...at,a:ill.phase==='back'?yaw(-dx,-dz):yaw(dx,dz),pose:ill.phase==='sick'?'sick':'walk',h:0}
  }
  return home
}
// E and a beer: one beer per student every two minutes.
export const reach=2.4,beerAgain=120,boost=12
export const beer=(lastGiven,now)=>lastGiven==null||now-lastGiven>=beerAgain*1000
// Hit: down on the back; up again after downFor s once no one is within away m.
export const downFor=45,away=40
export const back=(since,d)=>since>=downFor&&d>away
// Built and drawn within this distance of the bust.
export const built=170
