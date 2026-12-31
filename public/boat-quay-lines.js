// B2345: what is said at the quay of the boats. No digits in what is spoken: a voice reads these.
export const seller='Müüja Priidik'
export const hello=[
  'Tere. Paadid on siin, meri on seal. Vahepeal olen mina.',
  'Tere-tere. Astuge peale, aga jätke üks jalg kaile, kuni te kindel olete.',
  'Tere tulemast kaile. Varvas saab märjaks igaühel, sellepärast ongi silt selline.'
]
export const ask='Mida teile vette lasta?'
export const tips=[
  ['rib','Võtke Hüljes. Kummist, pöörab kohapeal, ja kui kaldasse sõidate, siis põrkab.'],
  ['kala','Räim on aeglane, aga miski seda ei murra. Minu eelmine abikaasa ütles sama minu kohta.'],
  ['purje','Tuulelinnuga on kütus tasuta. Tuul küsib oma hinna muidugi kannatuses.'],
  ['kaater','Nool on kiire. Nii kiire, et müts jääb kaile. Mütse ma kahjuks ei müü.'],
  ['merineitsi','Merineitsi on laev, kus saab ära eksida. Käige enne läbi, trepid on ahtris.']
]
export const sat=['Rool on ees, laine on all, mõistus võiks olla kaasas.','Hoidke rool otse ja kõht sees. Rohkem ma koolis ka ei õppinud.','Sobib teile. Merehaigus tuleb alles lahe peal.']
export const go='Tiir lahel ja tagasi. Praamidega ärge vaielge, neil on alati õigus.'
export const sold=['Õnnitlen. Teie paat ootab pika silla ääres, otsad on kinni.','Tehtud. Nüüd olete kapten, muud ametit teil enam vaja ei ole.']
export const later='Tehtud, laev on teie. Kohad on kinni, nii et kutsuge see telefonist enda juurde.'
// Why a test ride is over (salon-rules.js ends).
export const back={
  back:'Tagasi ja kuiv. Selline klient mulle meeldib.',
  time:'Aeg sai täis. Tõmbasin teid nööriga tagasi, pikk nöör on mul alati käepärast.',
  far:'Sealt edasi algab juba Soome. Tulime koju.',
  wreck:'Ujuda oskate, see on hea. Paadi tõstan ise üles, see pole esimene kord.',
  left:'Paati merele üksi ei jäeta. Ta hakkab kajakatega sõbrustama.'
}
const all=[...hello,ask,...tips.map(t=>t[1]),...sat,go,...sold,later,...Object.values(back)]
export const voiced=all.map(text=>({who:seller,voice:'m',text}))
