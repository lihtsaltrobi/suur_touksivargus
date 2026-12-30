// B1649: the join screen's look choices in four groups, one shown at a time, so the character stays in view on a phone.
// Each group lists the form field names it holds, in the order they are shown; character is the jacket colour
// (fieldset), hairColor the dye swatches (.dyes). No DOM here, so the tests can use it.
// B1655: and how each list is shown (kindOf): colours as swatches, two or three choices as a switch, height and weight
// as a slider, the rest as a row of picture cards (icons) that scrolls sideways.
import {shades} from './appearance.js'

export const groups=[
  {id:'body',name:'Keha',icon:'🧍',fields:['model','skin','tall','mass','shape']},
  {id:'hair',name:'Juuksed',icon:'💇',fields:['hair','hairColor']},
  {id:'wear',name:'Riided',icon:'👕',fields:['character','preset','top','topColor','bottom','bottomColor','shoes','shoeColor']},
  {id:'extra',name:'Lisad',icon:'🎒',fields:['gear','bag','jewel']}
]
// The group a field is in, or undefined for one that stays outside the tabs (the name, the start place).
export const groupOf=name=>groups.find(g=>g.fields.includes(name))?.id
// The next option of a list of n for a step of -1 or +1, round the end.
export const stepped=(at,n,by)=>n>0?((at+by)%n+n)%n:0
// The tab shown first: the one kept from last time if it still exists, else the first.
export const firstTab=kept=>groups.some(g=>g.id===kept)?kept:groups[0].id

// B1655: the skin tones as person-art.js draws them (Hele, Pruun, Kuldne, Vaskne).
export const skinTones=[0xffad73,0x9c5e40,0xffc28d,0xc58254]
const swatchFields={skin:()=>skinTones,topColor:()=>shades.map(s=>s[1]),bottomColor:()=>shades.map(s=>s[1]),shoeColor:()=>shades.map(s=>s[1])}
// How a field is shown: 'swatch', 'switch', 'slider' or 'cards'.
export function kindOf(name){
  if(swatchFields[name])return 'swatch'
  if(name==='model'||name==='shape')return 'switch'
  if(name==='tall'||name==='mass')return 'slider'
  return 'cards'
}
// The colours of a swatch field, one per option; null where the option has no colour of its own (shades 0 is the
// jacket colour, which the screen fills in from the jacket chosen).
export const swatches=name=>(swatchFields[name]?.()||[]).map(c=>c===undefined?null:c)
export const hex=c=>'#'+c.toString(16).padStart(6,'0')
// The picture on a card or a switch, by the option's text; a plain dot for what has none.
const icons={
  Mees:'👨',Naine:'👩',Tavaline:'🧍',Kurvikas:'💃',Sportlik:'💪',
  Puudub:'✖️',Puuduvad:'✖️','Oma valik':'✏️',
  Tutimüts:'🧶',Päikeseprillid:'🕶️',Nokamüts:'🧢','Kuldne nokamüts':'🧢',Prillid:'👓',Barett:'🎨',Päikesekübar:'👒',
  Rinnakott:'👝',Käekott:'👜',Õlakott:'🎒',
  Kõrvarõngad:'✨',Kaelakee:'📿','Kõrvarõngad ja kee':'💎',
  'Pusa ja teksad':'🧥','Kleit':'👗','Seelik ja topp':'🎽','Pikk mantel':'🧥','Kombinesoon':'🥼','Pintsak ja püksid':'🤵',
  'Pintsak ja seelik':'👩‍💼','Särk ja lühikesed':'🩳',
  Pusa:'🧥','T-särk':'👕',Topp:'🎽',Maika:'🎽',Särk:'👔',Pintsak:'🤵',Jakk:'🧥',Kampsun:'🧶',
  Teksad:'👖',Püksid:'👖','Lühikesed püksid':'🩳',Seelik:'👗','Pikk seelik':'👗',
  Tossud:'👟',Kingad:'👞',Saapad:'🥾',Kontsad:'👠',Sandaalid:'🩴',
  Lühike:'💇‍♂️',Bob:'💇‍♀️',Hobusesaba:'🐴',Krunn:'🍙','Pikad sirged':'💁‍♀️',Lokid:'🌀','Kaks patsi':'👧','Kaks krunni':'🐼'
}
export const iconOf=text=>icons[text]||'•'
