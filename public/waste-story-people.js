// B2109: the people of the waste firm's story (docs/waste-story.md), for its five missions and for the street. All made up.
// dyes, shades and heights are the numbers of appearance.js.
import {chanceLooks} from './waste-firm-lines.js'
export const cast={
  // Seventy-four: silver hair, a dark coat, straight as a post. Speaks so softly that everybody leans in.
  vanahaerra:{name:'Vanahärra Leopold',voice:'m2',look:0,profile:{model:0,skin:0,hair:0,hairColor:6,gear:0,fit:[9,2,1,2,1,2],bag:3,jewel:0,tall:4,mass:5}},
  // Twenty-seven: a loud red jacket, sunglasses in December, a phone with his mother in it.
  kenno:{name:'Kenno',voice:'m',look:2,profile:{model:0,skin:0,hair:5,hairColor:1,gear:2,fit:[6,6,0,2,0,4],bag:3,jewel:2,tall:6,mass:6}},
  // Seventy: blond by her own decision, a red dress and a necklace. Sees everything, says a third of it.
  leida:{name:'Leida',voice:'w2',look:1,profile:{model:1,skin:0,hair:5,hairColor:4,gear:0,fit:[8,6,3,2,3,2],bag:3,jewel:3,tall:2,mass:6}},
  // Fifty-eight: a blue coat, glasses, a knot of grey hair, two notebooks.
  virve:{name:'Virve',voice:'w',look:1,profile:{model:1,skin:0,hair:3,hairColor:6,gear:4,fit:[9,3,4,5,1,2],bag:2,jewel:0,tall:2,mass:3}},
  // Forty-five: a beige coat, always a cup. Good questions.
  saask:{name:'Uurija Sääsk',voice:'w',look:1,profile:{model:1,skin:0,hair:1,hairColor:0,gear:0,fit:[9,7,1,3,2,10],bag:3,jewel:1,tall:4,mass:4}},
  kolk:{name:'Ülo Kolk',voice:'m',look:0,profile:chanceLooks.kolk},
  mari:{name:'Naaber Mari',voice:'w2',look:1,profile:{model:1,skin:1,hair:1,hairColor:2,gear:5,fit:[7,8,1,10,2,10],bag:3,jewel:0,tall:3,mass:8}},
  harri:{name:'Onu Harri',voice:'m2',look:3,profile:{model:0,skin:0,hair:0,hairColor:6,gear:3,fit:[7,8,1,10,2,2],bag:3,jewel:0,tall:5,mass:12}},
  // B2110: the rival family: Proua Asta in white from hat to shoes, her Väike Villem, who is the biggest man in town; and a seller of suitcases.
  asta:{name:'Proua Asta',voice:'w2',look:1,profile:{model:1,skin:0,hair:5,hairColor:6,gear:0,fit:[10,10,3,10,3,10],bag:3,jewel:3,tall:5,mass:4}},
  villem:{name:'Väike Villem',voice:'m2',look:3,profile:{model:0,skin:0,hair:0,hairColor:4,gear:0,fit:[10,2,1,2,2,2],bag:3,jewel:0,tall:9,mass:16}},
  toivo:{name:'Müüja Toivo',voice:'m',look:0,profile:{model:0,skin:0,hair:3,hairColor:2,gear:4,fit:[3,7,1,3,1,2],bag:3,jewel:0,tall:2,mass:3}},
  // B2111: the honest road. A journalist in a yellow coat who counts what one does not say; the deputy mayor, who has a table, a bell and no memory for names.
  kaja:{name:'Ajakirjanik Kaja',voice:'w',look:2,profile:{model:1,skin:1,hair:4,hairColor:3,gear:5,fit:[9,11,1,1,2,2],bag:1,jewel:0,tall:3,mass:3}},
  arvo:{name:'Abilinnapea Arvo',voice:'m2',look:0,profile:{model:0,skin:0,hair:3,hairColor:6,gear:4,fit:[5,2,1,2,1,3],bag:3,jewel:0,tall:4,mass:11}},
  tiiu:{name:'Tädi Tiiu',voice:'w2',look:0,profile:{model:1,skin:0,hair:5,hairColor:2,gear:0,fit:[8,9,3,2,1,2],bag:3,jewel:2,tall:1,mass:9}}
}
// Those a mission needs, for its `folk`.
export const some=(...ids)=>Object.fromEntries(ids.map(id=>[id,cast[id]]))
