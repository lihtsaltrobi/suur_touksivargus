// B1649: the join screen's look choices in four groups, one shown at a time, so the character stays in view on a phone.
// Each group lists the form field names it holds, in the order they are shown; character is the jacket colour
// (fieldset), hairColor the dye swatches (.dyes). No DOM here, so the tests can use it.
export const groups=[
  {id:'body',name:'Keha',fields:['model','skin','tall','mass','shape']},
  {id:'hair',name:'Juuksed',fields:['hair','hairColor']},
  {id:'wear',name:'Riided',fields:['character','preset','top','topColor','bottom','bottomColor','shoes','shoeColor']},
  {id:'extra',name:'Lisad',fields:['gear','bag','jewel']}
]
// The group a field is in, or undefined for one that stays outside the tabs (the name, the start place).
export const groupOf=name=>groups.find(g=>g.fields.includes(name))?.id
// The next option of a list of n for a step of -1 or +1, round the end.
export const stepped=(at,n,by)=>n>0?((at+by)%n+n)%n:0
// The tab shown first: the one kept from last time if it still exists, else the first.
export const firstTab=kept=>groups.some(g=>g.id===kept)?kept:groups[0].id
