// B2291: the tyres of a car of one's own (autod-rules.js), changed in Jasper's bay (jasper-rules.js): which there are, what they cost
// and how they hold. A car on the tyres it came with ('' or no field at all) drives as if none of this were here. Pure: the server
// asks it for prices, tyre-service.js for words, rides.js for the grip.
export const swap=15 // to put on a set one has already, the first ones too
export const kinds={
  summer:{name:'Suverehv',price:60,line:'Hoiab vihmas paremini. Lumel ja jääl libe.'},
  winter:{name:'Talverehv',price:90,line:'Hoiab lumel ja jääl palju paremini. Kuival asfaldil veidi kehvem.'},
  gravel:{name:'Kruusarehv',price:120,line:'Hoiab kruusal ja pinnasel paremini. Asfaldil veidi kehvem.'}
}
export const plain={name:'Tavarehv',price:0,line:'Need, millega auto müüdi. Kõlbavad igale poole.'}
export const order=['','summer','winter','gravel']
export const known=k=>k===''||typeof k==='string'&&Object.hasOwn(kinds,k)
export const about=k=>k?kinds[k]:plain
// The sets a car has had, as the server keeps them: 'winter,gravel'.
export const setsOf=text=>String(text||'').split(',').filter(k=>k&&known(k))
export const cost=(kind,sets=[])=>!kind||sets.includes(kind)?swap:kinds[kind].price

// What each does to the grip there is already (grip-rules.js, gravel-rules.js). On an unpaved road: the share of what is lost there
// that it wins back (loose; packed: under snow), less than nothing when it holds worse. Elsewhere a factor: dry and soaked asphalt,
// slush, snow, ice.
const GRIP={
  summer:{loose:0,packed:-.12,dry:1,wet:1.12,slush:.9,snow:.8,ice:.8},
  winter:{loose:.04,packed:.25,dry:.95,wet:1,slush:1.12,snow:1.38,ice:1.7},
  gravel:{loose:.25,packed:.12,dry:.93,wet:.96,slush:1,snow:1.12,ice:1}
}
// hold: the grip as it is without them; unpaved, winter: on such a road, and in snow; lies: what is on the ground (surface-rules.js).
export function treadHold(kind,hold,{unpaved=false,winter=false,lies='',wet=0}={}){
  const g=GRIP[kind];if(!g)return hold
  if(unpaved){const w=winter?g.packed:g.loose;return w>0?hold+(1-hold)*w:hold*(1+w)}
  return Math.min(1,hold*(g[lies]??1)*(g.dry+(g.wet-g.dry)*Math.max(0,Math.min(1,wet))))
}

// ---- The change as it is seen: the wheels come off to the sides, stand there, and the new ones go on, ms after the server's word.
export const change=4200
// How far off the car the wheels are, 0..1, t ms into it.
export function off(t){
  if(!(t>0)||t>=change)return 0
  const u=t/change,s=v=>v*v*(3-2*v)
  return u<.35?s(u/.35):u<.6?1:s((1-u)/.4)
}
export const swapped=t=>!(t<change*.48) // from then on the new ones are what one sees
