// B2135 part 2: Laksu- ja Molliamet's officers on the street (laks-officer.js). Big, polite and in no hurry. While a tax bill is
// late (server/tax.mjs, e-Laks), one of them turns up behind the debtor in the city and walks after them; reaching them, the
// page tells the server, which takes what may be taken and says laks or moll. From the third visit on there are two of them.
// Pure words and numbers, so node tests import them.
export const officer={name:'Ametnik Lauri Laks',second:'Ametnik Mall Moll',firm:'Laksu- ja Molliamet'}
export const lines={
  hello:'Tere päevast! Laksu- ja Molliamet. Teil on maks tasumata.',
  chase:['Palun ärge jookske, see on ebaviisakas.','Me oleme väga viisakad. Ja väga suured.','Maks on armastuse keel.',
    'Üks väike laks ja kõik on jälle hästi.','Riik ei kiirusta. Riigil on aega.','Kviitung on juba valmis kirjutatud.'],
  laks:'Vabandust väga. LAKS!',
  moll:'Kahjuks peame nüüd molli andma. Vabandust!',
  took:'Aitäh! Kviitung tuleb e-Laksi.',
  empty:'Taskud tühjad? Me tuleme tagasi. Viisakalt.',
  wait:'Me ootame siinsamas. Maksta saab e-Laksis.',
  hit:'Ametniku löömine on väga ebaviisakas. Järgmine kord tuleme kahekesi.',
  drive:'Ametnik parkis ameti valge Laada ja tuleb jala järele.',
  bye:'Täname, et olete aus maksumaksja!'
}
export const lineAt=(list,n)=>list[((n%list.length)+list.length)%list.length]
// Metres a second, how close counts as reached, where they turn up, how far off they come round by car instead, how near they wait.
export const pace={walk:5.4,slow:1.5,reach:1.8,appear:30,lost:90,back:30,keep:3.2}
// What a laks and a moll do to the player: health taken (never the last of it), the game slowed for a moment, and for a moll
// a fall of ms.
export const blow={laks:{health:4},moll:{health:12,down:3500},least:6}
export const hurtBy=(kind,health)=>Math.max(0,Math.min(blow[kind]?.health||0,Math.floor(health)-blow.least))
// The notice after a visit ({took, cash, account, left, done, kind}).
export function told(v){
  const got=[v.cash?'€'+v.cash+' sularaha':'',v.account?'€'+v.account+' kontolt':''].filter(Boolean).join(' ja ')
  const what=v.kind==='moll'?'Moll!':'Laks!'
  if(v.done)return what+' '+officer.firm+' võttis '+got+' · maks on tasutud'
  if(!got)return what+' '+officer.firm+': „'+lines.empty+'“ · maksu veel €'+v.left
  return what+' '+officer.firm+' võttis '+got+' · maksu veel €'+v.left
}
