// B1576: in the clubs (Triinu baar and the night clubs of the map, places.js kind 'ooklubi') a few girls always stand
// together off the dance floor. Walk up and press E: the first answer is always that one of them has a boyfriend
// ("Mul on kutt olemas." or a variation). Go on and there are one to three things to try, each turned down with a
// funny no; now and then the boyfriend himself turns up beside them, a made-up big guy with a line or two. All of them
// are made up. Pure rules, so node tests can import them; club-girls.js builds the group and runs the talk. Their
// lines are voiced (tools/voice-lines.mjs lists `voiced`: the girls with a woman's voice, the boyfriend a man's).

// Where the group stands in each room {x,z}: the middle of the circle, off the dance floor, away from the counter,
// the DJ and the customers of staff-rules.js plans.club. reach: how close E works from the middle.
export const spots={
  bar:{x:5.4,z:4.6}, // Triinu baar: by the side tables on the east wall, the dance floor ends at z -2.3
  club:{x:4.6,z:2.7}, // a map club (places.js): the dance floor is x, z -3.5…3.5
}
export const reach=2.6,ring=.62
// Made-up names: three girls in a group, picked by the room so each club has its own.
export const names=['Kertu','Liisu','Grete','Mirjam','Kätlin','Getter','Merilin','Sandra','Helena','Eliis']
export const fellows=['Rauno','Kristo','Taavi','Sten','Marko','Janar']
// The first answer, every time: she has a boyfriend.
export const kutt=[
  'Mul on kutt olemas.',
  'Mul on kutt olemas, ta on just WC-s.',
  'Kutt on olemas, aga sõbrannal ka.',
  'Mul on kutt olemas. Ta tuleb kohe baarist tagasi.',
  'Mul on kutt olemas, ta parkis just auto ära.',
  'Kutt on olemas. Ta tantsib seal, see suur.',
  'Mul on kutt olemas, ta on kahemeetrine.',
  'Vabandust, mul on kutt olemas. Tal on kolm venda ka.',
  'Mul on kutt olemas, ta on just garderoobis.',
  'Kutt on olemas, juba kolm aastat. Täna on aastapäev.',
]
// What the player can try next [the player's own try, her no]. One to three of them each time.
export const tries=[
  ['Kas ma võin sulle joogi välja teha?','Ei, aitäh. Mu kutt teeb mulle terve baari välja.'],
  ['Lähme tantsima?','Ei. Ma tantsin ainult kutiga ja tema ei tantsi.'],
  ['Anna oma number.','Ei. Mu numbrit teavad ainult kutt ja mu ema.'],
  ['Ma viin su tõuksiga koju.','Tõuksiga? Ei, aitäh. Mu kutt sõidab traktoriga.'],
  ['Äkki saame lihtsalt sõpradeks?','Ei. Mul on sõpru küll, kõik on mu kuti sõbrad.'],
  ['Kas su kutt on üldse päris?','Täiesti päris. Ta lihtsalt kõnnib väga aeglaselt.'],
  ['Ma olen ka päris tugev.','Ei, sa oled päris armas. See ei ole sama asi.'],
  ['Kas ma võin teiega siin seista?','Ei. See koht on kutile kinni.'],
  ['Mis tähtkuju sa oled?','Võetud. See on mu tähtkuju.'],
  ['Ma kirjutan sulle luuletuse.','Ei, aitäh. Mu kutt kirjutab ka, ainult trahve.'],
  ['Su sõbranna on ka ilus.','Tal on ka kutt. Ja see on minu kuti vend.'],
  ['Kas me oleme varem kohtunud?','Ei. Ja mu kutt ütleb, et ei kohtu ka.'],
]
// The boyfriend: one line, sometimes a second after the player's "Ee…".
export const comes=[
  ['Tšau. Mina olengi see kutt.','Kõik on korras, ma ainult seisan siin. Väga lähedal.'],
  ['Kuule, vend. Sa seisad minu kohas.'],
  ['Tere. Ma olin just WC-s. Mis jutt siin käib?','Jook? Mulle sobib. Mina võtan kaks.'],
  ['Vaata, kui suur ma olen. Mu vend on veel suurem.'],
  ['Ära muretse, ma ei löö. Ma tulin ainult tantsima.','Ei, sinuga ma tantsima ei tule.'],
  ['Kas sa tahtsid minu tüdrukult midagi küsida? Küsi minult.'],
]
export const titles={girls:'Tüdrukud',fellow:'kutt'}
export const prompt='Räägi tüdrukutega'
// The player's buttons, shown only.
export const buttons={after:'Selge. Head õhtut.',uh:'Ee…',mhm:'Mhm…',leave:'Olgu, ma lähen.'}

// Every line said aloud, with the voice: w the girls, m the boyfriend.
export const voiced=[...kutt.map(text=>({text,voice:'w'})),...tries.map(([,text])=>({text,voice:'w'})),
  ...comes.flat().map(text=>({text,voice:'m'}))]

// A small stable number for a room id (a place's id or 'bar').
export function seedOf(id){
  let h=7;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))>>>0
  return h
}
const at=(list,n)=>list[((n%list.length)+list.length)%list.length]
// The group in a room: three girls on a ring round the middle, facing it, and the boyfriend's name.
export function group(id,kind){
  const s=seedOf(id),c=spots[kind]||spots.club
  const girls=[0,1,2].map(k=>{
    const a=(k/3)*Math.PI*2+s%7*.3
    return {name:at(names,s+k*3),x:+(c.x+Math.sin(a)*ring).toFixed(3),z:+(c.z+Math.cos(a)*ring).toFixed(3),
      a:a,seed:(s+k*131)%9973} // a figure faces its -z: rotation a turns it to the middle
  })
  // He stands a step beside the circle, on the side away from the wall.
  const fellow={name:at(fellows,s),x:c.x-1.35,z:c.z+.4,seed:(s+977)%9973}
  return {x:c.x,z:c.z,girls,fellow}
}
// The n-th talk in a room with seed s: who answers, her "kutt" line, the one to three tries and whether he comes.
export function talk(s,n){
  const k=(s+n)%3,count=1+(s+n*2)%3,start=(s+n*5)%tries.length
  const options=Array.from({length:count},(_,i)=>at(tries,start+i*3))
  const come=(s+n)%3===2
  return {who:k,first:at(kutt,s+n),options,come,fellow:come?at(comes,s+n):null}
}
export const say=(name,text)=>name+': „'+text+'“'
// The middle of the group is close enough for E.
export const near=(group,p)=>Math.hypot(p.x-group.x,p.z-group.z)<=reach
// He goes again this many seconds after he turned up.
export const stays=25
