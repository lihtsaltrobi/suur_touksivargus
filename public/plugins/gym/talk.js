// B1940: what the people in the gym say. Each list goes round without the same line twice in a row.
export const people=[
  {name:'Treener Urve',voice:'w',look:1,profile:{model:1,skin:0,hair:2,hairColor:4,gear:0,fit:[1,6,1,2,0,4],bag:3,jewel:0,tall:4}},
  {name:'Vana Raivo',voice:'m2',look:2,profile:{model:0,skin:0,hair:0,hairColor:6,gear:0,fit:[3,4,2,3,0,2],bag:3,jewel:0,mass:11,gym:40}},
  {name:'Kevin',voice:'m',look:3,profile:{model:0,skin:1,hair:0,hairColor:1,gear:3,fit:[2,11,2,2,0,4],bag:3,jewel:0,mass:4}}
]
// [who, what]: 0 Urve, 1 Raivo, 2 Kevin.
export const lines={
  fail:[[0,'Kang võitis. Kang on siin kauem käinud.'],[1,'See oli soojendus, eks?'],[2,'Ma ei filminud. Ausõna. Natuke filmisin.'],[0,'Gravitatsioon üks, sina null.'],
    [1,'Minu ajal kukkus kang ka, aga uhkemalt.'],[0,'Põrand on kindlustatud, proovi julgelt uuesti!'],[2,'Vend, see oli peaaegu stiilne.'],[1,'Kõige raskem on ikka uksest sisse tulla.']],
  pass:[[0,'Puhas! Paneme juurde?'],[1,'Näed, Kevin, nii käib.'],[2,'Kas ma tohin su veepudelit hoida?'],[0,'Ilus. Selg sirge nagu Tartu maantee.'],[1,'Üks veel. Alati üks veel.'],[2,'Mina tõstan nii palju ainult telefoni.']],
  rack:[[0,'Kirja läks. Mõistus on ka lihas.'],[1,'Õigel ajal lõpetada oskavad vähesed.'],[2,'Tark. Ma oleks juurde pannud ja maha pillanud.']],
  record:[[0,'Uus REKORD! Kohvi kõigile, ise ostate!'],[1,'Rekord! Ma tõusen selle peale püsti. Ma juba seisan.'],[2,'REKORD! Kas ma võin öelda, et me oleme sõbrad?']],
  quit:[[0,'Pooleli jäi. Kang ootab, tal pole kiiret.'],[1,'Kas buss tuli?']],
  hello:[[0,'Tere! Rätik kaasa ja rekord seinale.'],[1,'Kükirack on vaba. Biitseps jookseb eest ära.'],[2,'Ma lähen kohe trenni. Kohe-kohe.']]
}
export function talker(random=Math.random){
  const was={}
  return kind=>{
    const list=lines[kind];let n=Math.floor(random()*list.length)
    if(n===was[kind])n=(n+1)%list.length
    was[kind]=n;return {who:list[n][0],text:list[n][1]}
  }
}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
export const voiced=Object.values(lines).flat().map(([i,text])=>({who:people[i].name,voice:people[i].voice,text}))
