// B1960: the film's order: what comes when. 120 beats a minute, so every cut is on a beat of half a second. Read by the sound (in the page)
// and by the cutter (dev/trailer-cut.mjs). card: a full picture of dev/trailer-cards.js instead of a shot; over: cards
// laid over the picture, [name, from, to] in seconds of the shot; phone: the upright film stands in a phone;
// light: a dark shot lifted a little in the cut (gamma).
export const beat=.5
const list=[
  ['laht',3.5,'Laht'],{card:'esitleb',secs:2,label:'INDUSTRY62 esitleb'},['vana',3.5,'Vanalinn'],['kangelane',5,'Patkuli vaade'],
  {card:'riik',secs:1,label:'VÄIKE RIIK.'},['kiik',2,'Kiiking'],{card:'touks',secs:1,label:'PALJU TÕUKSE.'},['tuvid',5,'Tõuksid ja tuvid'],{card:'lukk',secs:1,label:'VÄHE LUKKE.'},['vargus',2,'Vargus'],
  ['minek',2,'Minek'],['kolimine',2,'Kolimine'],['klipp1',3,'Vilks: auguekskursioon',{phone:true}],['limusiin',2.5,'Limusiin ja pudelid',{light:1.18}],['techno',1.5,'Techno',{light:1.12}],['peatus',2.5,'Bussipeatus'],['tiib',2,'Tiibvari'],['klipp2',2.5,'Vilks: korrapidu',{phone:true}],['hobune',2,'Hobune tanklas'],['turg',1,'Talv: jõuluturg'],['sugis',1,'Sügis: traktor'],['kevad',1,'Kevad: tank']
  ,['politsei',2.5,'Politsei'],['jaht1',2,'Tagaajamine'],['jaht2',2,'Ülalt'],['jaht3',2,'Märg Narva mnt',{light:1.12}],['hype',1.5,'Hüpe'],['kapijaht',2,'Kapp põgeneb'],['paraad',4,'Kõik järele'],
  ['kusimus',4.5,'Küsimus',{light:1.2}],['vastus',3.5,'Vastus',{light:1.12}],['loojang',8,'Pealkiri',{over:[['logo',1.5,8],['aadress',4.5,8]]}],['saun',5,'Saun']
]
let at=0
export const line=list.map(q=>{const o=Array.isArray(q)?{shot:q[0],secs:q[1],label:q[2],...q[3]}:{...q};o.at=at;at+=o.secs;return o})
export const total=at
export const when=name=>line.find(q=>q.shot===name||q.card===name).at
// What is said, [seconds into the shot, until, text], written under the picture: many watch without sound.
export const spoken=[['kangelane',.45,3.9,'Eesti suvi on kaks nädalat ja vihmavari.'],['tuvid',.1,2.2,'Tõukse on rohkem kui tuvisid.'],['tuvid',2.3,4.95,'Tuvid vähemalt lendavad ära.'],
  ['politsei',.15,2.45,'Politsei! Laiali, kõik!'],['kusimus',.35,4.4,'Kas sa oled see, kes tõukse varastab?'],['vastus',.9,3.1,'Ilus ilm täna.'],
  ['saun',.2,2.6,'Täna õhtul lähen sauna.'],['saun',2.7,4.9,'Kõik muu võib oodata.']].map(([shot,from,to,text])=>({from:when(shot)+from,to:when(shot)+to,text}))
