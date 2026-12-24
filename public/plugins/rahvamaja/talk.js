// B1928: what Litri-Leopold, the host in the sequin jacket, says between the songs, and whom he fetches from the hall.
// He, the band and the guests are made up. Everybody hears the same line, as it is picked by the song's number.
export const guests=[
  {name:'Proua Õnne kolmandast reast',good:true,look:{model:1,skin:0,hair:3,hairColor:6,gear:0,fit:[3,2,3,2,0,5],bag:3,jewel:2}},
  {name:'Bussijuht Valdur',good:false,look:{model:0,skin:0,hair:1,hairColor:2,gear:0,fit:[6,3,1,2,0,2],bag:3,jewel:0}},
  {name:'Garderoobitädi Salme',good:true,look:{model:1,skin:0,hair:5,hairColor:4,gear:0,fit:[8,5,2,4,0,7],bag:3,jewel:1}},
  {name:'Noormees, kes tuli sooja',good:false,look:{model:0,skin:1,hair:4,hairColor:1,gear:3,fit:[1,1,0,5,0,3],bag:1,jewel:0}},
]
export const lines={
  hello:['Tere õhtust, kallis saal! Mina olen Litri-Leopold. Litritega, mitte liitritega!','Tere-tere! Kes viisi ei pea, see peab vähemalt takti. Kes takti ei pea, see peab rinda!',
    'Tere tulemast! Pileteid me ei müü, sest häbi on niigi kallis.','Tere, laulurahvas! Mu pintsakul on tuhat litrit ja ükski neist ei laula. Laulate teie!'],
  alone:['Oh, keegi tahab laulda! Oodake, ma panen litrid põlema.','Üks laulja on ka publik. Saal, püsti, meil on tööd!','Proov või päris, mul vahet pole. Pintsak on sama!','Orkester, ärgake üles! Meil on laulja.'],
  kaerajaan:['Nüüd Kaera-Jaan! Iga salm läheb kiiremaks. Kes maha jääb, saab kaerahelbeputru.','Kaera-Jaan! Kes jalga ei keeruta, keerutagu vähemalt keelt.'],
  ildaja:['Järgmises laulus kutsutakse külla ja koer ei luba. Koerad saalis, palun vaikust!','Kuusalu laul! Poiss kutsub, tüdruk põikleb, lammas määgib. Nagu päris elus.'],
  parmumatus:['Järgmine laul on matuselaul. Parmule. Palume mitte väga nutta.','Võtame hetkeks tõsise näo. Suri parm. Nii, aitab küll, valss!'],
  uni:['Nüüd unelaul. Hoidke noote pikalt ja naabrit püsti.','Unelaul! Eelmine kord jäi trummar magama ja see oli meie parim õhtu.'],
  touksituli:['Meie oma nutulaul kõigile, kes on tõuksi puu najale jätnud. Taskurätid valmis!','See laul põhineb tõestisündinud lool. Minu omal. Tõuks, kui sa kuulad, tule koju!'],
  up:['Tule aga lavale! Mikrofon ei hammusta, ta ainult piiksub.','Sina seal, jah, sina! Lavale, enne kui ma ümber mõtlen.','Sellel näol on salm sees. Tule välja, salm!'],
  asked:['Käsi püsti ja jalad juba laval! Selliseid me armastame.','Vabatahtlik! Kontrollige kiiresti, kas uks on lukus.'],
  guest:['Tooge see julge inimene siia. Ei, mitte tooli koos!','Saalist tuleb külaline! Kes tõi kaasa, see viib pärast koju ka.','Üks vapper hing saalist! Aplaus ette ära, igaks juhuks.'],
  great:['Lühter hakkas kaasa laulma! See ei olnud isegi sisse lülitatud.','Kalamaja akendes läksid tuled põlema. Ja siis jälle kustu, et paremini kuulda!','Mul tõusis iga litter püsti. Eraldi!','Nii ilus, et ma unustasin vahele rääkida. Seda pole veel juhtunud.'],
  fine:['Väga kena! Paar nooti läks jalutama, aga tulid tagasi.','Tubli! Kes kõrval mööda laulis, laulis vähemalt südamest.','Täitsa laul! Mu ema oleks öelnud: söö ka midagi.','Viis oli enam-vähem sama. Seda on meil saalis harva.'],
  bad:['Imeline! Me laulsime korraga viit laulu ja kõik olid ilusad.','See oli nii vaba esitus, et noodid läksid suvepuhkusele.','Kajakad saatsid tänukirja. Nad ei ole enam linna kõige valjemad.','Kõik koos ja mööda, nagu lubatud! Aplaus ausatele inimestele.','Akordionist tahab koju. Me ei luba. Uuesti!'],
  best:['See on tänase õhtu parim! Kirjutage seinale, seina me värvime homme.','Õhtu rekord! Ma annaksin auhinnaks litri, aga ta on külge õmmeldud.'],
  crash:['Kes selle noodi maha pillas?','Hoidke rütmist kinni, ta jookseb ukse poole!','Vasak pool laulab eilset laulu!','Ärge peatuge, publik arvab, et see on seade!'],
  roar:['Nii! Katus kerkib!','Kuulake seda saali!','Käed ümber naabri, ta ei pane pahaks!'],
  bye:['Aitäh, kallis saal! Homme samal ajal, samas kohas, samas pintsakus.','Head aega! Kes oma hääle siia unustas, küsigu garderoobist.','Meie õhtu on läbi. Laulge koduteel vaikselt, politsei on ka inimene.'],
}
export const of=(kind,seed)=>{const l=lines[kind];return l[Math.floor(Math.abs(seed))%l.length]}
export const voiced=Object.values(lines).flat()
// A number from a round's id, the same on every page.
export const seedOf=id=>{let n=7;for(const c of String(id))n=(n*31+c.charCodeAt(0))%9973;return n}
