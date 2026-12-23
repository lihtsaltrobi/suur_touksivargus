// The two people who stand talking in front of the Industry62 office (B1334 pair nearest the office front) speak
// real words: a short talk about the office, voiced by Chatterbox (public/voice/kontor-N.ogg), Albert and Mari in
// turn. Pure, for chats.js and the tests.
import {spot} from './venues.js'
import {front} from './office-rules.js'
export const talk=[
  ['m','Need kontoriinimesed jooksevad alati sülearvutiga kuhugi.'],
  ['w','Toredad jah. Üks hoidis mulle ust lahti.'],
  ['m','Kontoriaknas põleb tuli ka südaööl. Kas nad elavad seal?'],
  ['w','Kiire neil on. Kohvimasin ei jõua järele.'],
  ['m','Üks kontoritüüp seletas mulle pilvest. Taevas oli selge.'],
  ['w','Andku neile jõudu. Ja vahel päikest ka.']
]
export const clip=i=>'voice/kontor-'+(i+1)+'.ogg'
// More office talks after the first, so it does not repeat so soon (Andres, #21197). Voiced like the street talks:
// public/voice/<voiceId(text)>.ogg (tools/voice-lines.mjs lists them).
export const more=[
  [['w','Näed seda musta autot seal ülemuse kohal?'],['m','Ülemuse oma. Keegi ei julge sinna parkida.'],
   ['w','Eile parkis üks kuller. Täna on ta kuller ainult jala.'],['m','Karm firma. Aga kohv on neil tasuta.']],
  [['m','Kuule, nad müüvad seal mingit tarkvara.'],['w','Mis tarkvara?'],['m','Ma küsisin. Ta rääkis kümme minutit.'],
   ['w','Ja?'],['m','Ma ei tea siiani. Aga pilt oli ilus.']],
  [['w','Reedeti tulevad nad välja ja söövad pitsat.'],['m','Kõik korraga? Terve kontor?'],
   ['w','Terve kontor. Pitsamees teab juba nende uksekoodi.'],['m','Siis tean, kus ma reedel olen.']]
]
// Gaps: after a line, before the next one; after the last line before it starts again.
export const gap=.7,rest=9
// The pair it is: the nearest pair to the office front within reach (metres), or none.
export const reach=70
export function pick(pairs,at=spot([front.u,front.v])){
  let best=null,bd=reach
  for(const q of pairs){const d=Math.hypot(q.x-at.x,q.z-at.z);if(d<bd){bd=d;best=q}}
  return best
}
// Which of the two speaks a line: the man's lines go to a man if there is one, the woman's to a woman.
// who: m or w, or m2 / w2 for the second man or woman of a pair of two.
export function speaker(people,who){
  const want=who[0]==='w',all=people.map((q,i)=>!!q.woman===want?i:-1).filter(i=>i>=0)
  const k=who.length>1?all[1]??all[0]:all[0]
  return k===undefined?(want?1:0):k
}
