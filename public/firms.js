// B2035: the made-up firms of the Börs (server/market.mjs keeps their prices, public/bourse.js shows them). What stands here is
// what everybody may read about a firm; its price, news and results come from the server alone.
// id: six letters or more, so it is never a player's coin (three to five, invest-rules.js validSym); KRAAN came first (B1569).
// most: shares one person may hold. rate: the dividend, % of the holding's value a day (B2247), 0: none; was: until the
// new terms begin (server/money.mjs notice), a share of the value an hour. temper: how much the price moves. No real firm; the names come from places, signs and adverts of the game itself.
export const sectors={taristu:'Taristu',transport:'Transport',teave:'Teave ja tarkvara',toit:'Toit ja kaubandus',ehitus:'Ehitus ja mets',raha:'Raha'}
export const sectorColor={taristu:'#5aa9e6',transport:'#f2a65a',teave:'#b58cf0',toit:'#e58fa6',ehitus:'#8fbf6a',raha:'#e0c25a'}
export const firms=[
  {id:'KRAAN',name:'Kraanivee AS',sector:'taristu',temper:'rahulik',most:1000,rate:.3,was:.004,motto:'Iga tilk on dividend',about:'Müüb linnale vett. Vesi tuleb järvest ja arve posti teel.'},
  {id:'TUULEK',name:'Tuulekoti Energia AS',sector:'taristu',temper:'keskmine',most:600,rate:0,motto:'Kui puhub, siis teenib',about:'Tuulikud rannikul ja üks väga suur ventilaator kontoris.'},
  {id:'PRAAMI',name:'Praamipraam AS',sector:'transport',temper:'keskmine',most:500,rate:.24,was:.0004,motto:'Saarele ja tagasi',about:'Sõidutab autosid, inimesi ja lambaid mandri ja saarte vahet.'},
  {id:'TÕUKUR',name:'Tõukur AS',sector:'transport',temper:'heitlik',most:800,rate:0,motto:'Sõidab, kuni keegi ära viib',about:'Rendib tõukse. Osa tõukse tuleb õhtul ise koju, osa mitte kunagi.'},
  {id:'SPROTI',name:'Sprotipruul AS',sector:'toit',temper:'keskmine',most:700,rate:.18,was:.0003,motto:'Hapu õlu Kalamaja hoovidest',about:'Pruulib hoovis õlut. Naabrid on kas kliendid või kaebajad.'},
  {id:'KRINGEL',name:'Kalamaja Kringel AS',sector:'toit',temper:'heitlik',most:900,rate:0,motto:'Auk on hinna sees',about:'Küpsetab kringleid ja avab kohvikuid kiiremini, kui taigen kerkib.'},
  {id:'KAPSAS',name:'Kapsa Kauplused AS',sector:'toit',temper:'rahulik',most:600,rate:.18,was:.0003,motto:'Kapsas on alati olemas',about:'Toidupoed igas linnaosas. Kõige rohkem müüb leiba ja kilekotte.'},
  {id:'TOOMAS',name:'Vana Toomase Hoius AS',sector:'raha',temper:'rahulik',most:300,rate:.3,was:.0005,motto:'Võti on vaiba all',about:'Vana pank Raekoja platsil. Hoiab raha, võtmeid ja vanu harjumusi.'},
  {id:'SAUNAVIHK',name:'Saunavihk Tarkvara AS',sector:'teave',temper:'heitlik',most:400,rate:0,motto:'Meie kood on kuum',about:'Teeb äppi, mis ütleb, kas saun on soe. Investoreid on rohkem kui kasutajaid.'},
  {id:'KAJAKAS',name:'Kajaka Meedia AS',sector:'teave',temper:'keskmine',most:900,rate:.12,was:.0002,motto:'Kajakas nägi, meie kirjutasime',about:'Annab välja ajalehte Tõuksi Tõde. Kajakas on vabakutseline.'},
  {id:'VILDAK',name:'Vildaka Seina Ehitus AS',sector:'ehitus',temper:'keskmine',most:800,rate:.12,was:.0002,motto:'Peaaegu loodis',about:'Ehitab maju üle Eesti. Seinad on omanäolised, garantii ka.'},
  {id:'KÄNNUKÄBI',name:'Kännu ja Käbi Mets AS',sector:'ehitus',temper:'rahulik',most:600,rate:.18,was:.0003,motto:'Käbi ei kuku kännust kaugele',about:'Istutab, raiub ja saeb. Metsas on vaikne, saeveskis mitte.'}
]
// B2038: firms that come to the Börs later, one after another in this order, each with a subscription first (server/invest-more.mjs). cents: what
// a share costs then, supply: the shares on offer, ask: the most one person may ask for.
export const coming=[
  {id:'KILUKARP',name:'Kilukarbi Kala AS',sector:'toit',temper:'keskmine',most:600,rate:.06,was:.0001,cents:800,supply:20000,ask:300,motto:'Kõik ühes karbis',about:'Püüab kilu ja paneb karpi. Karbi peal on linn, sees on meri.'},
  {id:'PITSADROON',name:'Pitsadroon AS',sector:'transport',temper:'heitlik',most:500,rate:0,cents:1200,supply:15000,ask:200,motto:'Kuum ja kõrgelt',about:'Viib pitsa kohale õhust. Enamasti õigele aknale.'},
  {id:'RABAMAA',name:'Rabamaa Matkad AS',sector:'transport',temper:'keskmine',most:700,rate:.06,was:.0001,cents:600,supply:25000,ask:400,motto:'Peaaegu kuiva jalaga',about:'Viib inimesed laudteed mööda rappa ja enamasti ka tagasi.'},
  {id:'VANARAUD',name:'Vana Raua Varad AS',sector:'ehitus',temper:'heitlik',most:900,rate:0,cents:500,supply:30000,ask:400,motto:'Rooste on ka värv',about:'Ostab vana rauda ja müüb seda natuke uuemana.'}
]
export const every=[...firms,...coming],firstOnes=new Set(firms.map(f=>f.id))
export const firmOf=id=>every.find(f=>f.id===id)
export const quarter=14*86400e3 // the game's quarter: every firm tells its results this often
// Thousands of euros in words: €640 tuhat, €1,2 mln, −€35 tuhat.
export function grand(k){
  const a=Math.abs(k),n=a>=1000?(a/1000).toFixed(a<9950?1:0).replace('.',',')+' mln':Math.round(a)+' tuhat'
  return (k<0?'−':'')+'€'+n
}
export const percent=part=>(part<0?'−':'+')+Math.abs(part*100).toFixed(1).replace('.',',')+'%'
// B2247: the euros a share at `cents` brings from the time t0 to t1; from: when the new terms begin.
export function dividendOf(f,cents,t0,t1,from=0){
  if(!f.rate||!(t1>t0))return 0
  const turn=Math.min(t1,Math.max(t0,from))
  return cents/100*(f.was*(turn-t0)/3600e3+f.rate/100*(t1-turn)/864e5)
}
// Whether the new terms pay less than the old ones; such shares held when it was told are sold without the fee until then (server/invest.mjs).
export const falls=f=>f.rate>0&&f.was*2400>f.rate
// The dividend a day in % at a time.
export const dividendDay=(f,now,from=0)=>now<from?+(f.was*2400).toFixed(2):f.rate
