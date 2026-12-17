// B974: the office of Tõukside Liit, the game's made-up party (parody-names.js), on Narva maantee.
// A satire of an invented party: no real party, person, case or office is shown.
// The door is on an ordinary OSM footprint (© OpenStreetMap contributors, ODbL 1.0, 2026-12-16).
const front=[1571.4,98.4],out=[.013,1],len=Math.hypot(...out)
export const normal={x:out[0]/len,z:out[1]/len}
export const door={x:front[0],z:front[1],a:Math.atan2(normal.x,normal.z)}
export const marker={x:+(door.x+normal.x*2.2).toFixed(2),z:+(door.z+normal.z*2.2).toFixed(2)}

export const party='Tõukside Liit',green='#59f7ac',deep='#0b3d2c',fee=15
// The talk never stops: pairs take turns, and everyone in the room hears the same line.
export const talks=[
  ['Vaja on ühte luba. Suur plats, palju tõukse.','Load on järjekorras. Järjekord on pikk.','Siin on järjekorrale üks ümbrik.','Näe, järjekord sai just otsa!',
   'Rattatee kriuksub.','Kriuksub seni, kuni õlitad.','Kui palju õli?','Kaks ümbrikku. Paksemat sorti.'],
  ['Mis siin ümbrikus on?','Annetus. Ühelt tõuksilt.','Kas tõuks tahab midagi vastu?','Ainult parkida. Igale poole. Igavesti.',
   'Kas kviitungit ka saab?','Mis kviitungit? Mis ümbrikku?','Lubasime kõigile tasuta tõuksid.','Enne valimisi lubame, pärast lubame uuesti.'],
  ['See asi on roostes.','Tilk õli ja liigub.','Kuhu see õli läheb?','Süsteemi. Süsteem armastab õli.',
   'Komisjon on vastu.','Komisjonile meeldivad ka ümbrikud.','Kes selle eest vastutab?','Keegi teine. Alati keegi teine.'],
]
// What they say while somebody takes a picture.
export const innocent=['Ilus ilm täna.','Meie siin joome ainult kohvi.','Ümbrik? See on retsept.','Tõuksid on toredad, eks.','Vaatan lage. Kena lagi.','Mina siin ei tööta.']
export const turn=3.8,hush=8
// Line and speaker (0 or 1) of a pair at a time in seconds.
export function says(pair,time){
  const list=talks[pair%talks.length],n=Math.floor((time+pair*1.3)/turn),i=((n%list.length)+list.length)%list.length
  return {text:list[i],who:i%2,n}
}
// The envelope goes back and forth between two hands: 0 at the first, 1 at the second.
export function handover(pair,time){
  const t=(((time+pair*1.3)/turn/2)%1+1)%1,ease=q=>q*q*(3-2*q)
  return t<.35?0:t<.5?ease((t-.35)/.15):t<.85?1:1-ease((t-.85)/.15)
}

// Permits the adviser hands out for an envelope. They do nothing, as promised.
export const permits=['parkida tõuks oma vannituppa','sõita rattateel, mida veel ei ole','helistada kella kell kolm öösel','nimetada auk teeks',
  'lubada seda, mida keegi ei küsinud','olla kahel koosolekul korraga','kutsuda kahte tõuksi ühistranspordiks','õlitada juba õlitatud asja']
// The next permit: one not held yet, or null when the player has them all.
export function nextPermit(held,random=Math.random()){
  const left=permits.map((_,i)=>i).filter(i=>!held.includes(i))
  return left.length?left[Math.min(left.length-1,Math.floor(random*left.length))]:null
}
export function readHeld(text){
  try{const list=JSON.parse(text);return Array.isArray(list)?[...new Set(list.filter(i=>Number.isInteger(i)&&i>=0&&i<permits.length))]:[]}catch{return []}
}
