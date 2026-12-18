// B1599: the prompters on the Industry62 floor. Four made-up colleagues at a high table with a laptop prompt the
// Suur Tõuksivargus and wonder aloud whether they are in a computer game themselves. Pure rules: who they are,
// what they say in turn by the shared clock (everyone hears the same line) and the answers to the player.
export const spot={u:-4.4,v:-11.5} // in front of the "Tere, Tallinn!" wall, in the office frame (office-lot.js)
export const people=[
  {name:'Mirjam',look:1,model:1,hair:3,skin:1},
  {name:'Taavo',look:0,model:0,hair:5,skin:2},
  {name:'Siiri',look:2,model:1,hair:6,skin:0},
  {name:'Rasmus',look:3,model:0,hair:1,skin:3}
]
// [who, line]: a talk that goes round, one line every `every` seconds.
export const talk=[
  [0,'Prompt: „Lisa Jõgevale Pudeli-Enn.“ Enter.'],
  [1,'…ja Jõgeval ongi nüüd Pudeli-Enn. Kahtlaselt kiire.'],
  [2,'Kas te olete märganud, et jalakäijad räägivad ainult siis, kui keegi on lähedal?'],
  [3,'Nagu meie praegu.'],
  [0,'Mis siis, kui keegi promptib meid?'],
  [1,'„Lisa i62 kontorisse grupp, kes arutab, kas nad on mängus.“'],
  [2,'…'],
  [3,'Ärge naerge. Ma tahtsin hommikul kohvi ja silme ette tuli „E · Võta kohvi“.'],
  [0,'Vaadake aknast: ükski auto ei sõida kiiremini kui 33 m/s. Füüsika või konstant?'],
  [1,'Backlogis on üle 1600 rea. Kes need kõik kirjutas?'],
  [2,'Mul on tunne, et keegi vaatab meid kogu aeg veidi ülevalt ja selja tagant.'],
  [3,'Kolmandast isikust. Täpselt.'],
  [0,'Kui sa trepikojast välja astud, kas linn on ikka veel olemas?'],
  [1,'Ainult 300 meetrit korraga. Ülejäänu laaditakse.'],
  [2,'Ära ütle seda valjult, muidu tuleb deploy.'],
  [3,'Ma lähen nüüd koju. Kui ma homme jälle siin seisan samas poosis, siis ma tean.']
]
export const every=4.5
export const lineAt=t=>talk[Math.floor(t/every)%talk.length]
export const replies=[
  'Mirjam vaatab sind kaua: „Kas sina oled… mängija?“',
  'Taavo: „Ära tee nägu, et sa ei näe seda kollast E-silti oma pea kohal.“',
  'Siiri: „Kui sa oled mängija, siis palun ütle arendajatele, et kohvimasin tööle teha.“',
  'Rasmus sosistab: „Vajuta Esc. Vaata, mis juhtub.“',
  'Mirjam: „Me promptisime sind siia. Vist.“'
]
