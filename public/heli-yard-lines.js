// B2344: what is said at the helicopter yard. No digits in what is spoken: a voice reads these.
export const seller='Müüja Aino'
export const hello=[
  'Tere. Ma lendasin kolmkümmend aastat. Nüüd müün, sest maa peal on kohv soojem.',
  'Tere. Vaadake, istuge sisse. Tiiviku all hoidke müts kinni.',
  'Tere tulemast. Kui kardate kõrgust, siis kopter on just see koht, kus see üle läheb. Või ei lähe.'
]
export const ask='Mida teile näidata?'
export const tips=[
  ['saask','Alustajale Sääsk. Väike, pöörab kohapeal ja mahub igale lagedale platsile.'],
  ['kiil5','Perega võtke Kiil. Kolm kaasa, ja kõigil on aken, kust ema saab karta.'],
  ['kotkas','Kotkas on kiire ja kallis. Selles järjekorras te seda ka märkate.']
]
export const sat=['Kang on ees, jalad pedaalidel, naeratus peal. Rohkem pole vaja.','Siit paistab kõik. Kõige ilusam on see, kui maa tuleb aeglaselt vastu.','Teile sobib. Peegleid pole, taga ei sõida keegi.']
export const go='Oodake, kuni tiivik on täis tuurid. Siis üles, tiir ümber Ülemiste ja tagasi.'
export const sold=['Õnnitlen. Masin on teie ja ootab platsil. Laskuge aeglaselt, alati aeglaselt.','Tehtud. Võtmed on teie, taevas on ühine.']
export const later='Tehtud, masin on teie. Platsid on kinni, nii et kutsuge see telefonist enda juurde.'
// Why a test flight is over (salon-rules.js ends).
export const back={
  back:'Ühes tükis tagasi. Nii ongi mõeldud.',
  time:'Aeg sai täis. Tõin teid raadio teel tagasi, see on vana lenduri nipp.',
  far:'Nii kaugele proovikütust ei jätku. Tulime koju.',
  wreck:'Kõik kondid terved? Siis pole midagi juhtunud. Masin läheb sepa juurde.',
  left:'Kopterit ei jäeta üksi. Ta hakkab mõtlema.'
}
const all=[...hello,ask,...tips.map(t=>t[1]),...sat,go,...sold,later,...Object.values(back)]
export const voiced=all.map(text=>({who:seller,voice:'w2',text}))
