// B2012: the companions of the story (docs/story.md), all grown up, their looks and what they say of themselves when something
// happens. Pure; the looks are the game's own (appearance.js: the numbers are places in its lists). What belongs to one
// mission is said by its `talk`, its scenes may have them too (scene-rules.js). A new companion is an entry here.
//   lines: hello (joins) · car (gets in) · lift (helps up) · fight · work · back (caught up)
import {cast} from './waste-story-people.js' // B2109
export const people={
  // Thirty-something, brown hair, a green jacket and a cap that has seen every shift; sure of himself and wrong.
  rasmus:{name:'Rasmus',voice:'m',look:2,profile:{model:0,skin:0,hair:0,hairColor:0,gear:3,fit:[6,8,0,1,2,10],bag:2,jewel:0,tall:5,mass:6},
    lines:{hello:['Mina juhatan. Või sina. Lähme.'],car:['Ma istun ette, ma tean teed.','Vöö on kinni. Vist.'],lift:['Püsti! Sul on veel tööd.','Pole hullu, mul on hullem olnud.'],
      fight:['Rahulikult, mehed! No hästi, mitte rahulikult.','Mina võtan selle väiksema!'],work:['Seda ma oskan.','Jah, see käib nii. Vist.'],back:['Oota mind ka!','Ma läksin otse. See ei olnud otse.']}},
  // Forty, a red coat, glasses and a knot of fair hair: the engineer who does not want to be saved, only believed.
  liis:{name:'Liis',voice:'w',look:1,profile:{model:1,skin:0,hair:3,hairColor:4,gear:4,fit:[9,6,1,2,2,2],bag:2,jewel:1,tall:4,mass:4},
    lines:{hello:['Ma tulen kaasa. Aga mind ei ole vaja päästa.'],car:['Sõida nii, nagu aku oleks tühi.','Ma arvutasin: me jõuame.'],lift:['Tõuse. Sa oled täiesti terve, peaaegu.','Hinga. Ja nüüd püsti.'],
      fight:['Selle peale ma juhendit ei kirjutanud!','Vaata selja taha!'],work:['Lase ma vaatan.','See on lihtsam, kui paistab.'],back:['Sa kõnnid kiiremini kui su tõuks.','Siin ma olen.']}},
  // The twins Pukk: broad men of fifty in the same brown jersey, told apart by the hat.
  aivo:{name:'Aivo',voice:'m2',look:3,profile:{model:0,skin:0,hair:0,hairColor:6,gear:1,fit:[7,10,1,2,2,2],bag:3,jewel:0,tall:6,mass:12},
    lines:{hello:['Ema ei tohi sellest teada.'],car:['Raivo istub keskel.'],lift:['Hopsti! Nagu diivan.'],fight:['Raivo, sina vasakult!'],work:['Mina tõstan, Raivo vaatab.'],back:['Raivo jäi vahtima.']}},
  raivo:{name:'Raivo',voice:'m',look:3,profile:{model:0,skin:0,hair:0,hairColor:6,gear:3,fit:[7,10,1,5,2,2],bag:3,jewel:0,tall:6,mass:13},
    lines:{hello:['Tere! Tohib või?'],car:['Miks mina alati keskel istun?'],lift:['Tule-tule, tõuse üles.'],fight:['Tere! Vabandust! Tere!'],work:['Aivo tõstab, mina vaatan.'],back:['Aivo ütles, et otse.']}}
}
// B2109: one of the owner's own staff: who it is the server says with the mission (view.worker); the name and the looks are put on here.
people.tootaja={name:'Rein',voice:'m',look:3,profile:{model:0,skin:0,hair:0,hairColor:3,gear:3,fit:[7,10,1,2,2,2],bag:3,jewel:0,tall:5,mass:7},
  lines:{hello:['Ma olen siin. Tunde kirjutan ise.'],car:['Ma istun kaardi poole.','Vöö on kinni, prügi on peal.'],lift:['Tõuse, ülemus. Külm on.','Püsti. Kindlustus küsib muidu küsimusi.'],
    fight:['Seda minu lepingus ei olnud!','Ma hoian su kinnast!'],work:['Seda ma teen iga päev.','Selg sirgu, jalad kõveraks.'],back:['Ma parkisin vahepeal ümber.','Ootasin rohelist tuld.']}}
// Virve rides along in the fourth mission of that story.
people.virve={...cast.virve,lines:{hello:['Tere. Kohver on raske, küsimused jäta endale.'],car:['Kviitung istub süles. Mina ka peaaegu.'],lift:['Tõuse. See läheb kulude alla.'],fight:['Mina kirjutan selle kõik üles!'],work:['Ma loen, sina tõsta.'],back:['Kviitung pidi puu juures peatuma.']}}
export const helper=({name,look,profile})=>{Object.assign(people.tootaja,{name,look:look||0,profile,voice:profile?.model===1?'w':'m'})}
export const personOf=id=>typeof id==='string'&&Object.hasOwn(people,id)?people[id]:null
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
// B2352: those of the waste firm's story (the worker, Virve) come with its own lines, waste-story-voices.js.
export const voiced=Object.entries(people).filter(([id])=>id!=='tootaja'&&id!=='virve').map(q=>q[1]).flatMap(q=>Object.values(q.lines).flat().map(text=>({who:q.name,voice:q.voice,text})))
