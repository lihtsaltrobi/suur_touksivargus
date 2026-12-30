// B2084: what is said and poured in the casino Kuldne Tamm. Everybody is made up and grown up; no drink has alcohol in it and none is a real brand.
import {words} from '../../casino-rules.js'
export const drinks=[
  {id:'toru',name:'Tõrukohv',price:4,heal:8,boost:15,look:'cup',drink:true},
  {id:'leht',name:'Kuldne Leht',price:6,boost:24,look:'glass',drink:true},
  {id:'null',name:'Roheline Null',price:5,boost:20,look:'glass',drink:true},
  {id:'kaks',name:'Kakskümmend Üks',price:7,boost:30,look:'glass',drink:true},
  {id:'tramm',name:'Viimane Tramm',price:5,heal:12,boost:12,look:'cup',drink:true}
]
export const shop={id:'kasiino',name:'Kuldne Tamm',menu:drinks}
export const roles={valvur:'Valvur',garderoob:'Garderoob',kassa:'Kassapidaja',rulett:'Krupjee',blackjack:'Diiler',pokker:'Diiler',baar:'Baarmen',laulja:'Laulja',pianist:'Pianist'}
// By role, taken in turn; choose() shows them.
export const said={
  valvur:['Tere tulemast Kuldsesse Tamme! Siia saavad ainult täiskasvanud. Saal on otse, kassa paremal, garderoob vasakul.','Rahulikult ja viisakalt, nagu tamm. Siis saame kõik läbi.','Tõuksi jäta õue. Garderoob on proovinud, nagi ei pidanud vastu.'],
  garderoob:['Mantel siia, number kätte. Number 21 on alati juba kellegi käes.','Mul on siin kaheksateist musta mantlit ja üks väga kurb vihmavari.','Tõrud taskust välja. Need lähevad soojas kasvama.'],
  kassa:['Raha siia, žetoonid sinna. Tule akna juurde ja vajuta E.','Seif on kinni ja töötab. Mõlemad on hea märk.','Loen iga õhtu kõik üle. Tammetõrusid on alati üks rohkem.'],
  rulett:['Üks null, kolmkümmend seitse pesa. Istu ja lao žetoonid lauale.','Ratas ei mäleta, mis enne tuli. Iga ring algab puhtalt.','Süsteeme olen näinud palju. Võitvat veel mitte.'],
  blackjack:['Lähemale kahekümne ühele kui mina, aga mitte üle. Istu ja pane žetoon ringi.','Kuus pakki, iga jagu segan uuesti. Lugeda tasub ainult oma käsi.','Blackjack maksab kolm kahele. Poolikut eurot mul ei ole, see ümardub alla.'],
  pokker:['Texas hold\'em, pimepanused viis ja kümme. Nägu hoia külm.','Istu, kui tool on vaba. Külaline annab koha viisakalt ära.'],
  baar:['Mida valan? Kõik on tammeleti all jahutatud ja keegi ei lähe sellest purju.'],
  laulja:['Aitäh! Pärast lugu räägime.'],pianist:['Must klahv, valge klahv. Rohkem saladusi ei ole.']
}
export const soon={automaat:'Avame peagi. Automaat vilgub, aga raha veel ei võta.',onneratas:'Avame peagi. Ratas on õlitatud ja õnn tellitud.',vip:'VIP-korrus avame peagi. Kuldne lift ootab juba.',privaat:'Privaatsaal avame peagi. Köis on sametist, aga päriselt ees.',tootajad:'Siit käivad ainult töötajad. Ja üks kass, aga tema on ka tööl.'}
// B2070: the cashier over the counter, taken in turn.
export const cashierLines={
  buy:['Palun, žetoonid. Õnne juurde ei pane, see on omast käest.','Loetud ja laotud. Kaduma ei lähe, need on ainult sinu nimel.','Siin nad on. Värv näitab väärtust, mitte iseloomu.','Head mängu! Ja homme on ka päev.'],
  sell:['Raha tagasi, kõik klapib.','Tark lõpetab siis, kui veel naeratab.','Žetoonid lähevad puhkama, raha tuleb sulle.','Aitäh! Seif ütles ka aitäh.']
}
// B2308: the voice of each role (m, w, m2, w2); folk-rules.js gives a role only men or only women.
export const voices={valvur:'m',garderoob:'w',kassa:'w2',rulett:'w',blackjack:'m2',pokker:'w2',baar:'m',laulja:'w',pianist:'m2'}
export const welcome='Valvur: „Tere tulemast! Kuldne Tamm on täiskasvanutele.“'
export const voiced=[...Object.entries(said).flatMap(([who,l])=>l.map(text=>({who,voice:voices[who],text}))),{who:'valvur',voice:voices.valvur,text:welcome},
  ...[...Object.values(cashierLines).flat(),words('cap')].map(text=>({who:'kassa',voice:voices.kassa,text}))]
