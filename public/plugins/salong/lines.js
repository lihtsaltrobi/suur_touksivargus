// B2343: what is said in the car salon. No digits in what is spoken: a voice reads these.
export const seller='Müüja Rehvo'
export const hello=[
  'Tere! Vaadake rahulikult ringi. Istuda võib, saiaga istuda ei või.',
  'Tere! Ma ei taha teile midagi pähe määrida. Aga see auto seal vaatas teid esimesena.',
  'Tere tulemast! Küsige julgelt. Kui ma vastust ei tea, köhatan ja vaatan kaugusesse.'
]
export const ask='Kuidas ma aidata saan?'
export const tips=[
  ['Saabas','Kui raha on vähe, võtke Saabas. Mootor on taga, nii et seda te esimesena ei kaota.'],
  ['Laada','Higuli käivitub enamasti. See sõna enamasti on garantii tingimustes ka.'],
  ['Turist','Turisti mahub kogu pere. Välja saab pere ka, see võtab lihtsalt kauem.'],
  ['Crossover','Põrsas on pereauto, mis ei tea, et ta on pereauto. Me pole talle öelnud.'],
  ['Fantoom','Fantoom on nii vaikne, et kuulete ise, kuidas raha otsa saab.']
]
export const sat=['Istub nagu valatud. Peeglit ärge keerake, see on ainus, mis on õiges asendis.','Teile sobib. Mulle sobis ka, aga mul on palk.','Rool on ees, see on hea märk.']
export const go='Võtmed on ees. Tiir ümber kvartali ja tagasi. Kui midagi kriiksub, siis see kriiksus enne ka.'
export const sold=['Õnnitlen! Auto on teie. Mured on nüüd ka teie, aga auto on ilus.','Tehtud! Võtmed on ees, auto on ukse ees ja mina olen kolmapäevani puhkusel.']
export const garaged='Tehtud! Auto viiakse teie garaaži. Meie poiss sõidab ettevaatlikult, tal pole kiiret kuhugi.'
// Why a test drive is over (salon-rules.js ends).
export const back={
  back:'Terve auto, terve klient. Ma ei jõua kunagi ära imestada.',
  time:'Aeg sai läbi. Auto tuli ise tagasi, ta teab teed paremini kui mina.',
  far:'Nii kaugele meie auto ei käi. Tal hakkas koduigatsus.',
  wreck:'Ärge muretsege, see oli juba enne nii. Peaaegu.',
  left:'Jätsite auto üksi! Me tõime ta ära, ta nuttis natuke.'
}
const all=[...hello,ask,...tips.map(t=>t[1]),...sat,go,...sold,garaged,...Object.values(back)]
export const voiced=all.map(text=>({who:seller,voice:'m2',text}))
