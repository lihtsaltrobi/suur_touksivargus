// B2035: the made-up firms of the Börs (server/market.mjs keeps their prices, public/bourse.js shows them). What stands here is
// what everybody may read about a firm; its price, news and results come from the server alone.
// id: six letters or more, so it is never a player's coin (three to five, invest-rules.js validSym); KRAAN came first (B1569).
// most: shares one person may hold. rate: the dividend, a share of the holding's value an hour. temper: how much the price
// moves. No real firm; the names come from places, signs and adverts of the game itself.
export const sectors={taristu:'Taristu',transport:'Transport',teave:'Teave ja tarkvara',toit:'Toit ja kaubandus',ehitus:'Ehitus ja mets',raha:'Raha'}
export const sectorColor={taristu:'#5aa9e6',transport:'#f2a65a',teave:'#b58cf0',toit:'#e58fa6',ehitus:'#8fbf6a',raha:'#e0c25a'}
export const firms=[
  {id:'KRAAN',name:'Kraanivee AS',sector:'taristu',temper:'rahulik',most:1000,rate:.004,motto:'Iga tilk on dividend',about:'Müüb linnale vett. Vesi tuleb järvest ja arve posti teel.'},
  {id:'TUULEK',name:'Tuulekoti Energia AS',sector:'taristu',temper:'keskmine',most:600,rate:0,motto:'Kui puhub, siis teenib',about:'Tuulikud rannikul ja üks väga suur ventilaator kontoris.'},
  {id:'PRAAMI',name:'Praamipraam AS',sector:'transport',temper:'keskmine',most:500,rate:.0004,motto:'Saarele ja tagasi',about:'Sõidutab autosid, inimesi ja lambaid mandri ja saarte vahet.'},
  {id:'TÕUKUR',name:'Tõukur AS',sector:'transport',temper:'heitlik',most:800,rate:0,motto:'Sõidab, kuni keegi ära viib',about:'Rendib tõukse. Osa tõukse tuleb õhtul ise koju, osa mitte kunagi.'},
  {id:'SPROTI',name:'Sprotipruul AS',sector:'toit',temper:'keskmine',most:700,rate:.0003,motto:'Hapu õlu Kalamaja hoovidest',about:'Pruulib hoovis õlut. Naabrid on kas kliendid või kaebajad.'},
  {id:'KRINGEL',name:'Kalamaja Kringel AS',sector:'toit',temper:'heitlik',most:900,rate:0,motto:'Auk on hinna sees',about:'Küpsetab kringleid ja avab kohvikuid kiiremini, kui taigen kerkib.'},
  {id:'KAPSAS',name:'Kapsa Kauplused AS',sector:'toit',temper:'rahulik',most:600,rate:.0003,motto:'Kapsas on alati olemas',about:'Toidupoed igas linnaosas. Kõige rohkem müüb leiba ja kilekotte.'},
  {id:'TOOMAS',name:'Vana Toomase Hoius AS',sector:'raha',temper:'rahulik',most:300,rate:.0005,motto:'Võti on vaiba all',about:'Vana pank Raekoja platsil. Hoiab raha, võtmeid ja vanu harjumusi.'},
  {id:'SAUNAVIHK',name:'Saunavihk Tarkvara AS',sector:'teave',temper:'heitlik',most:400,rate:0,motto:'Meie kood on kuum',about:'Teeb äppi, mis ütleb, kas saun on soe. Investoreid on rohkem kui kasutajaid.'},
  {id:'KAJAKAS',name:'Kajaka Meedia AS',sector:'teave',temper:'keskmine',most:900,rate:.0002,motto:'Kajakas nägi, meie kirjutasime',about:'Annab välja ajalehte Tõuksi Tõde. Kajakas on vabakutseline.'},
  {id:'VILDAK',name:'Vildaka Seina Ehitus AS',sector:'ehitus',temper:'keskmine',most:800,rate:.0002,motto:'Peaaegu loodis',about:'Ehitab maju üle Eesti. Seinad on omanäolised, garantii ka.'},
  {id:'KÄNNUKÄBI',name:'Kännu ja Käbi Mets AS',sector:'ehitus',temper:'rahulik',most:600,rate:.0003,motto:'Käbi ei kuku kännust kaugele',about:'Istutab, raiub ja saeb. Metsas on vaikne, saeveskis mitte.'}
]
export const firmOf=id=>firms.find(f=>f.id===id)
export const quarter=14*86400e3 // the game's quarter: every firm tells its results this often
// Thousands of euros in words: €640 tuhat, €1,2 mln, −€35 tuhat.
export function grand(k){
  const a=Math.abs(k),n=a>=1000?(a/1000).toFixed(a<9950?1:0).replace('.',',')+' mln':Math.round(a)+' tuhat'
  return (k<0?'−':'')+'€'+n
}
export const percent=part=>(part<0?'−':'+')+Math.abs(part*100).toFixed(1).replace('.',',')+'%'
