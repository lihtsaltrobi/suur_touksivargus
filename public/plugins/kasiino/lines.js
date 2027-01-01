// B2084: what is said and poured in the casino Kuldne Tamm. Everybody is made up and grown up; no drink has alcohol in it and none is a real brand.
import {words,limits} from '../../casino-rules.js'
export const drinks=[
  {id:'toru',name:'Tõrukohv',price:4,heal:8,boost:15,look:'cup',drink:true},
  {id:'leht',name:'Kuldne Leht',price:6,boost:24,look:'glass',drink:true},
  {id:'null',name:'Roheline Null',price:5,boost:20,look:'glass',drink:true},
  {id:'kaks',name:'Kakskümmend Üks',price:7,boost:30,look:'glass',drink:true},
  {id:'tramm',name:'Viimane Tramm',price:5,heal:12,boost:12,look:'cup',drink:true}
]
export const shop={id:'kasiino',name:'Kuldne Tamm',menu:drinks}
export const roles={valvur:'Valvur',garderoob:'Garderoob',kassa:'Kassapidaja',rulett:'Krupjee',blackjack:'Diiler',pokker:'Diiler',baar:'Baarmen',laulja:'Laulja',pianist:'Pianist',portjee:'Portjee',teener:'Süvamere perenaine'}
// By role, taken in turn; choose() shows them.
export const said={
  valvur:['Tere tulemast Kuldsesse Tamme! Siia saavad ainult täiskasvanud. Saal on otse, kassa paremal, garderoob vasakul.','Rahulikult ja viisakalt, nagu tamm. Siis saame kõik läbi.','Tõuksi jäta õue. Garderoob on proovinud, nagi ei pidanud vastu.'],
  garderoob:['Mantel siia, number kätte. Number 21 on alati juba kellegi käes.','Mul on siin kaheksateist musta mantlit ja üks väga kurb vihmavari.','Tõrud taskust välja. Need lähevad soojas kasvama.'],
  kassa:['Raha siia, žetoonid sinna. Tule akna juurde ja vajuta E.','Seif on kinni ja töötab. Mõlemad on hea märk.','Loen iga õhtu kõik üle. Tammetõrusid on alati üks rohkem.'],
  rulett:['Üks null, kolmkümmend seitse pesa. Istu ja lao žetoonid lauale.','Ratas ei mäleta, mis enne tuli. Iga ring algab puhtalt.','Süsteeme olen näinud palju. Võitvat veel mitte.'],
  blackjack:['Lähemale kahekümne ühele kui mina, aga mitte üle. Istu ja pane žetoon ringi.','Kuus pakki, iga jagu segan uuesti. Lugeda tasub ainult oma käsi.','Blackjack maksab kolm kahele. Poolikut eurot mul ei ole, see ümardub alla.'],
  pokker:['Texas hold\'em, pimepanused viis ja kümme. Nägu hoia külm.','Istu, kui tool on vaba. Külaline annab koha viisakalt ära.'],
  baar:['Mida valan? Kõik on tammeleti all jahutatud ja keegi ei lähe sellest purju.'],
  laulja:['Aitäh! Pärast lugu räägime.'],pianist:['Must klahv, valge klahv. Rohkem saladusi ei ole.'],
  portjee:['Lift sõidab otse mere põhja. Kindad jäävad kuivaks, luban.','Alla pääseb see, kes on siin palju mänginud. Rahakotti ma ei vaata.'],
  teener:['Tere tulemast Süvamerre! Kilud on omad, vesi on ehtne, panused on suuremad.','Klaas peab. Olen seda iga päev kontrollinud, alati seestpoolt.','Kui mõni kilu sulle silma teeb, ära tee vastu. Ta teeb seda kõigile.']
}
export const soon={automaat:'Avame peagi. Automaat vilgub, aga raha veel ei võta.',onneratas:'Avame peagi. Ratas on õlitatud ja õnn tellitud.',privaat:'Privaatsaal avame peagi. Köis on sametist, aga päriselt ees.',tootajad:'Siit käivad ainult töötajad. Ja üks kass, aga tema on ka tööl.'}
// B2070: the cashier over the counter, taken in turn.
export const cashierLines={
  buy:['Palun, žetoonid. Õnne juurde ei pane, see on omast käest.','Loetud ja laotud. Kaduma ei lähe, need on ainult sinu nimel.','Siin nad on. Värv näitab väärtust, mitte iseloomu.','Head mängu! Ja homme on ka päev.'],
  sell:['Raha tagasi, kõik klapib.','Tark lõpetab siis, kui veel naeratab.','Žetoonid lähevad puhkama, raha tuleb sulle.','Aitäh! Seif ütles ka aitäh.']
}
// B2308: the voice of each role (m, w, m2, w2; B2365: m3 and w3, which nobody else in the house has); folk-rules.js gives a role only men or only women.
export const voices={valvur:'m',garderoob:'w',kassa:'w2',rulett:'w',blackjack:'m2',pokker:'w2',baar:'m',laulja:'w',pianist:'m2',portjee:'m3',teener:'w3'}
// B2234, B2365: what the two of the VIP floor say to this one player. What is heard stands in „…“; the name, the sums and the friend are told beside
// it, as they are different for everybody, so text and voice say the same (voice-rules.js quotes).
const eur=n=>String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g,' ')+' €'
export const vip={hello:'Tere õhtust! Sinu lift ootab.',bring:'Ühe kaaslase võid kaasa võtta. Kaaslane vaatab, sina panustad.',friend:'Sina oled siin kutsega. Vaata julgelt, panustab sinu kutsuja.',
  missing:'Süvameri avaneb sellele, kes on siin laudades ja masinatel küllalt panustanud. Arvesse läheb iga lõpuni mängitud panus, võit või kaotus ükskõik.',
  alone:'Kasiinos ei ole praegu kedagi teist. Too kaaslane siia ja ütle mulle tema nimi.',whom:'Kelle sa kaasa võtad?',sea:'Tere tulemast Süvamerre!'}
export const missing=(staked,turn=0)=>'„'+[vip.missing,said.portjee[1]][turn%2]+'“ Vaja on '+eur(limits.vip.from)+'. Sul on koos '+eur(staked)+', puudu veel '+eur(Math.max(0,limits.vip.from-staked))+'.'
export const vipHello=name=>'Portjee noogutab sulle, '+name+': „'+vip.hello+'“',seaHello=name=>'Perenaine naeratab sulle, '+name+': „'+vip.sea+'“'
export const porterVip=friend=>'„'+said.portjee[0]+'“ '+(friend?'Sinuga võib tulla '+friend+'.':'„'+vip.bring+'“')
export const friendHello=(name,host)=>'Portjee noogutab sulle, '+name+': „'+vip.friend+'“ Sind kutsus '+host+'.'
export const welcome='Valvur: „Tere tulemast! Kuldne Tamm on täiskasvanutele.“'
const {sea:seaLine,...door}=vip
export const voiced=[...Object.entries(said).flatMap(([who,l])=>l.map(text=>({who,voice:voices[who],text}))),{who:'valvur',voice:voices.valvur,text:welcome},
  ...Object.values(door).map(text=>({who:'portjee',voice:voices.portjee,text})),{who:'teener',voice:voices.teener,text:seaLine},
  ...[...Object.values(cashierLines).flat(),words('cap')].map(text=>({who:'kassa',voice:voices.kassa,text}))]
