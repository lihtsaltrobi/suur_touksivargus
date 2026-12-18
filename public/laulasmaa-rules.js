// B1588: an old gentleman on a wind-bent pine at the edge of Laulasmaa beach (Karl #21220), west of Tallinn. A made-up
// strict old music teacher, not anyone real: he sits on the low crooked limb over the sand and talks in hard words
// (dodekafoonia, kontrapunkt, ostinato…), and at E asks what a word means, with one to three answers. Shot, struck or
// run over he falls off onto the sand and goes on mumbling. Pure rules, so node tests can import them; laulasmaa.js
// builds the pine and seats him. His lines are voiced (tools/voice-lines.mjs lists `voiced` with the man's voice).
import {project} from './projection.js'

// Laulasmaa rand, OpenStreetMap way 478827360 (natural=beach, © OpenStreetMap contributors, ODbL 1.0, 2026-12-18):
// the inland edge first, then the waterline back.
export const beach=[[59.374995,24.234124],[59.374692,24.234438],[59.374372,24.234684],[59.374187,24.234974],[59.373943,24.235165],
  [59.373655,24.235435],[59.373314,24.235632],[59.373134,24.23574],[59.37284,24.235922],[59.372426,24.236299],[59.372247,24.236413],
  [59.371898,24.236697],[59.371571,24.23693],[59.371575,24.236589],[59.371913,24.236339],[59.372329,24.236075],[59.37271,24.235701],
  [59.373043,24.235443],[59.373146,24.235387],[59.373312,24.235296],[59.373638,24.235068],[59.373829,24.234916],[59.373966,24.234758],
  [59.374143,24.234505],[59.374223,24.234452],[59.374389,24.234352],[59.374574,24.234157],[59.374774,24.233951],[59.374886,24.233993],
  [59.37498,24.233993]].map(([lat,lon])=>project([lon,lat]))
// The pine stands where the pine wood meets the sand, across from the waterline point: u points out to sea.
const inner=project([24.235435,59.373655]),outer=project([24.235068,59.373638])
const S0=Math.hypot(outer[0]-inner[0],outer[1]-inner[1]),U=[(outer[0]-inner[0])/S0,(outer[1]-inner[1])/S0],V=[-U[1],U[0]]
export const sea={x:U[0],z:U[1]}
export const root={x:+(inner[0]-U[0]*1.2).toFixed(2),z:+(inner[1]-U[1]*1.2).toFixed(2)}
export const world=(u,v)=>({x:root.x+u*U[0]+v*V[0],z:root.z+u*U[1]+v*V[1]})
// The trunk as points (u, height, v) from the root: up a little, bent flat along the beach by the sea wind at about
// sitting height, then up again leaning inland, the crown blown over to the wood. r: the trunk's radius there.
export const trunk=[[0,0,0,.24],[.25,.75,.1,.21],[.45,1.12,1,.19],[.5,1.2,2,.17],[.3,1.4,2.9,.15],[-.4,2.6,3.6,.13],[-1.3,4.6,4,.1],[-2.2,6.2,4.1,.07]]
// The crown: flat wind-shorn tufts at the top, leaning away from the sea.
export const crown=[[-2.2,6.4,4.1,3,1,2.6],[-1.4,5.5,3.6,2.2,.8,2],[-2.9,5.9,4.8,1.8,.7,1.6]]
// He sits on the flat stretch facing the sea, legs hanging over the sand.
export const perch={u:.48,v:1.5,h:1.18+.18}
export const seat=world(perch.u,perch.v)
export const face=Math.atan2(-U[0],-U[1]) // a figure faces its -z: this turns it out to sea
export const talkSpot=world(perch.u+1.7,perch.v)
// He lands on the sand in front of the limb, a little along the beach, so he is not under whoever stands at talkSpot,
// and lies along the beach, head to the south (-v), away from the talk spot.
export const fallSpot=world(perch.u+1.4,perch.v-1.4)
export const lying=Math.atan2(-V[0],-V[1]) // a group's +z along the beach (-v)
export const reach=2.8,hail=9,built=160
// Back on his pine a minute after a fall, once no one is close enough to see him climb up.
export const downFor=60,away=45
export const name='Vanahärra'
export const look={look:2,profile:{model:0,skin:0,hair:1,hairColor:6,gear:4,bag:3,jewel:0,fit:[9,3,1,5,1,2]}}

// ---- What he says. Near: one line as you come, then another every few seconds while you stay.
export const mumbles=[
  'Dodekafoonia, noormees. Kaksteist tooni ja ükski ei kordu.',
  'Kontrapunkt on kahe hääle vaidlus, kus mõlemal on õigus.',
  'Polüfoonia! Mitu meloodiat korraga ja keegi ei jää varju.',
  'Ostinato on nagu need lained. Ikka sama motiiv, ikka uuesti.',
  'Enharmoonika: cis ja des kõlavad ühtmoodi, aga mõtlevad teisiti.',
  'Kromaatika on poolsammude trepp. Ära jookse, astu igale astmele.',
  'Fuuga algab üksi. Siis tuleb vastus ja enam ei pääse keegi.',
  'Epistemoloogia küsib, kust sa tead, et see oli si-bemoll.',
  'Tuul painutas selle männi nagu dissonantsi, mis jäi püsima.',
  'Seeria, inversioon, retrograad. Kirjuta üles, ma ei korda.',
  'Passacaglia ja chaconne on vennad. Ära aja neid segi.',
  'Kadents ei ole lõpp. Kadents on lubadus, et lõpp tuleb.',
  'Heterofoonia: kõik laulavad sama viisi, igaüks pisut valesti.',
  'Mis sa vahid? Tritoon ei hammusta. Tavaliselt.',
]
// E by him, every other time: a remark instead of a question.
export const remarks=[
  'Seisa sirgelt, kui vanema inimesega räägid. Nii. Parem.',
  'Mina õppisin kontrapunkti kaheksa aastat. Sina võid alustada täna.',
  'Eile käis siin üks noormees, arvas, et ostinato on pasta.',
  'Meri teeb pidevalt sünkoope. Kuula, kuidas ta rõhku nihutab.',
]
// What does the word mean? [answer, right, his reply]; one to three answers.
export const quizzes=[
  {ask:'Mis on dodekafoonia?',options:[
    ['Kaheteisttoonimuusika',true,'Õige. Viis. Mine nüüd ja ära kiitle.'],
    ['Hambaarsti hirm',false,'Vale! Kaksteist tooni, kõik võrdsed. Kirjuta sada korda.'],
    ['Kreeka saar',false,'Saar? Sa oled ise saar, keset teadmatuse merd.']]},
  {ask:'Mis on kontrapunkt?',options:[
    ['Hääl hääle vastu',true,'Just. Noot noodi vastu. Vähemalt keegi kuulas.'],
    ['Jalgpallitrikk',false,'Ei! Häbi. Punctus contra punctum, noot noodi vastu.']]},
  {ask:'Mis on ostinato?',options:[
    ['Ikka ja jälle korduv motiiv',true,'Hea. Kordamine on tarkuse ema.'],
    ['Itaalia juust',false,'Juust! Sa mõtled ainult söögile.'],
    ['Aeglane tants',false,'Ei. Aeglane oled sina. Ostinato kordub ja kordub.']]},
  {ask:'Mis on fuuga?',options:[
    ['Ei tea, õpetaja',false,'Aus vastus. Fuuga on põgenemine: hääled jooksevad üksteisel järel.']]},
  {ask:'Mis on enharmoonika?',options:[
    ['Sama heli, eri nimi',true,'Õige. Üks klahv, kaks hinge.'],
    ['Harmooniumi remont',false,'Vale. Cis ja des, üks klahv, kaks nime. Õpi!']]},
  {ask:'Mis on epistemoloogia?',options:[
    ['Õpetus teadmisest',true,'Jah. Nüüd tead sa, et sa tead. Haruldane.'],
    ['Nahahaigus',false,'Nahahaigus? See on epidermis. Mine koju ja mõtle järele.'],
    ['Kreeka kirjatäht',false,'Epsilon on kirjatäht. Epistemoloogia on teadmise õpetus.']]},
  {ask:'Mis on polüfoonia?',options:[
    ['Mitu iseseisvat häält korraga',true,'Väga hea. Sa ei olegi lootusetu.'],
    ['Palju telefone',false,'Telefone! Mis ajastu see on. Mitu häält korraga, noormees.']]},
]
// Down on the sand he goes on, quieter.
export const fallen=[
  'Oi. Liiv. Liiv on ka omamoodi polüfoonia.',
  'Fermaat. Pikk paus. Keegi lõi mu männilt maha.',
  'Lained kirjutavad kanonit ja mina lamasin siin.',
  'Barbar. Dodekafoonia oleks sulle hästi mõjunud.',
  'Generaalpaus. Kõik vaikivad. Ainult mina mitte.',
]
export const thanks='Jah, õpetaja'
// Every line he says aloud, for the voice clips.
export const voiced=[...mumbles,...remarks,...quizzes.flatMap(q=>[q.ask,...q.options.map(o=>o[2])]),...fallen]

// The n-th line in a list, from a start of its own, so each visit does not open the same way.
export const lineAt=(list,n)=>list[((n%list.length)+list.length)%list.length]
// The n-th press of E: a question on even ones, a remark on odd ones.
export function turn(n){
  return n%2===0?{kind:'quiz',quiz:lineAt(quizzes,n/2)}:{kind:'remark',text:lineAt(remarks,(n-1)/2)}
}
export const reply=(quiz,i)=>quiz?.options[i]?.[2]??''
export const right=(quiz,i)=>!!quiz?.options[i]?.[1]
// He speaks up when someone comes within hail, then every `every` seconds while they stay (a little further off).
export const every=9
export function greet(was,d){
  if(d<=hail&&!was)return {near:true,say:true}
  return {near:d<=hail+3&&(was||d<=hail),say:false}
}
// He is back on the pine once the fall is old enough and no one stands close.
export const back=(since,d)=>since>=downFor&&d>away
