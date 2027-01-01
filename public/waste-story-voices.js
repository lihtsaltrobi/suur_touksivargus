// B2352: what the people of a waste firm's story (waste-story.js, docs/waste-story.md) say outside its missions, and who says what in which voice,
// for tools/voice-lines.mjs. Only the first part, the five missions of B2109, is recorded; the family's and the honest road's words are text still.
// Pure. A worker may be a man or a woman, so theirs is there twice: hers under the id with a w behind it (voice-rules.js staff).
import {cast} from './waste-story-people.js'
import {people} from './mission-people.js'
import {decisions} from './waste-story-rules.js'
import {voicedOf} from './scene-rules.js'
import {voiceId,voiceText,quotes} from './voice-rules.js'

export const part=['raskekast','kotlet','juubel','kviitung','talgud']
// Who calls before which mission, and what they say when one answers. who: null is the owner's own worker.
export const calls={
  raskekast:{who:null,text:'„Tule õuele. Kast number üheksa on natuke raske. Ja see tiksub.“'},
  kotlet:{who:'Kenno',text:'„Onu kutsub lõunale. Söökla taha. Ära süüa enne. Ja ära küsi, miks ma sosistan.“'},
  juubel:{who:'Leida',text:'„Mina olen Leida, Kenno ema. Saan täna seitsekümmend. Tule sööma, kartulisalatit on palju.“'},
  kviitung:{who:null,text:'„Kontoris heliseb kolm telefoni korraga. Üks on Vanahärra, üks on Sääsk ja üks nutab. Tule ruttu.“'},
  talgud:{who:null,text:'„Metsas on talgud. Terve linn otsib prügi. Vanahärra tuli ka. Oma labidaga.“'}
}
// What they say on the street once the last thing they remember is told.
export const street={
  vanahaerra:'Kotlet on täna hea. Istu, kui aega on.',
  leida:'Kartulisalatit on veel. Viis kaussi.',
  saask:'Ma lihtsalt joon siin kohvi. Avalik tänav.',
  virve:'Raamat klapib. Esimest korda elus on see ainult üks raamat.'
}
const whose={Kenno:'kenno',Leida:'leida'}
// [{id, who, voice, text, file}]: missions: the table of missions.js, handed in because that one is large.
export function voiced(missions){
  const out=[],seen=new Set()
  const put=(who,voice,text,file)=>{for(const t of who&&file==='waste-story-voices'&&quotes(text).length?quotes(text):[voiceText(text)])for(const her of who==='tootaja'?[false,true]:[false]){const id=voiceId(t)+(her?'w':'');if(!seen.has(id)){seen.add(id);out.push({id,who,voice:her?'w':voice,text:t,file:'public/'+file+'.js'})}}}
  for(const l of voicedOf(part.map(id=>missions[id])))put(l.who,l.voice,l.text,l.file.slice(7,-3))
  for(const who of ['tootaja','virve'])for(const text of Object.values(people[who].lines).flat())put(who,who==='tootaja'?'m':people[who].voice,text,'mission-people')
  for(const c of Object.values(calls)){const who=whose[c.who]||'tootaja';put(who,who==='tootaja'?'m':cast[who].voice,c.text,'waste-story-voices')}
  for(const [who,text] of Object.entries(street))put(who,cast[who].voice,text,'waste-story-voices')
  for(const d of Object.values(decisions))for(const o of Object.values(d))for(const [who,text] of Object.entries(o.who||{}))put(who,cast[who].voice,text,'waste-story-rules')
  return out
}
