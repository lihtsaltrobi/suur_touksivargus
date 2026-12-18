// B1457: the outdoor adverts beside town streets (ads.js draws them): food, drinks, beer and cider, insurance, banks,
// shops, services and the game's own city elections. Every brand, slogan and candidate is made up or is one of the
// game's parody names (parody-names.js); no real company, logo, party or politician. Pure rules for ads.js and tests.
import {banks,shops,cars,pensions,iceTea,chains,partyOf} from './parody-names.js'
import {platforms} from './election-rules.js'

// A chain's advert in its sign colours (parody-names.js) with an accent.
const chain=(name,accent,line,small,motif,more)=>{const q=chains.find(c=>c.name===name);return ad('pood',name,line,small,[q.sign[0],q.sign[1],accent],motif,more)}
// One advert: category, brand, slogan, fine print, colours [background, letters, accent], a drawn motif
// (ads-art.js) and optionally the places where it shows more often (home) or only (only).
const ad=(cat,brand,line,small,colors,motif,more={})=>({cat,brand,line,small,colors,motif,...more})
const vote=(id,person,nr)=>{
  const q=partyOf(id)
  return ad('valimised',q.name,'Vali '+person+'!|Kandidaat nr '+nr,platforms[id].text,[q.color,'#172537','#ffffff'],'ballot',{party:id})
}
export const ads=[
  // Food
  ad('toit',shops.part,'Nii hea, et kõnnid nagu part','Topeltpart €3.90',['#ffcc33','#2a1a10','#e2462b'],'burger'),
  ad('toit',shops.putka,'Õli on kuum, hind on külm','Tšeburekk €1.50',['#f3e2c0','#7a2c12','#d9822b'],'pie',{home:['lasnamae','kopli']}),
  ad('toit',shops.kringel,'Kringel on ring, mis ei lõpe','Telliskivi hoovis',['#7b3f1d','#ffe9c2','#f2b366'],'kringel',{home:['kalamaja','vanalinn']}),
  ad('toit',shops.raim,'Räim otse vagunist taldrikule','Praetud räim €4',['#1d5c7a','#ffffff','#9fd3e8'],'fish',{home:['kalamaja','pohja']}),
  ad('toit',shops.soorik,'Auk on sees, et kalorid välja pääseks','Kolm sõõrikut €2',['#ff8fb8','#4a1630','#fff4c2'],'donut'),
  ad('toit',shops.kunn,'Krooksuvalt hea burger','Balti jaamas',['#3f9a3a','#ffffff','#ffd23f'],'burger'),
  ad('toit',shops.purks,'Burger, mis ei mahu suhu','Kopli 4',['#c62f2f','#fff3d6','#ffd23f'],'burger',{home:['pohja']}),
  ad('toit','Pitsapõrgu','Kuum nagu põrgu, kohal poole tunniga','Teine pitsa pool hinnaga',['#201818','#ffb347','#e8452c'],'pizza',{home:['mustamae','tartu']}),
  ad('toit','Seljanka Sõber','Sööd ühe kausi, teine jääb homseks','Supp + leib €3',['#b8331f','#fff0d0','#f0a03c'],'bowl',{home:['lasnamae']}),
  ad('toit','Mulgimõnu','Puder, mis paneb mulgi laulma','Kõrvitsast ja kartulist',['#f2c14e','#3b2a14','#8a5a2b'],'bowl',{home:['town','tartu']}),
  ad('toit','Kiluleib Ekspress','Kilu, muna, leib. Valmis enne rohelist tuld','Igas Ärrkioskis',['#2c4a6e','#ffffff','#f2d16b'],'fish'),
  ad('toit','Kohupiimakomando','Kohuke, mis teeb tõuksi kiiremaks','Šokolaadi sees',['#5a2d82','#ffffff','#ffcf5a'],'bar'),
  // Drinks without alcohol
  ad('jook',iceTea,'Jääteeke, mis jahutab ka ummikus','Sidruniga · külmalt',['#fff07a','#1f6f3a','#3fb34f'],'bottle'),
  ad('jook','Kaljakas','Leib, mida saab juua','Leivakali · alkoholivaba',['#6b3a1f','#ffe1a8','#c98b3c'],'bottle',{home:['lasnamae','tartu']}),
  ad('jook',shops.ootepaus,'Kohv enne, kui buss tuleb','Bussijaamas, alati lahti',['#2d2a26','#f4e3c3','#c98b3c'],'cup'),
  ad('jook','Mullikas','Mullid ninna, mured minema','Mineraalvesi · klaaspudelis',['#58b7e8','#ffffff','#1d5c7a'],'bottle'),
  ad('jook','Turbotõuks','Energia enne esimest loengut','Joo külmalt, sõida rahulikult',['#151515','#c6ff3a','#3ad1ff'],'can',{home:['mustamae','tartu']}),
  // Beer, cider and liqueur: made-up labels, adults only, nothing aimed at children
  ad('alkohol','Sprotipruul','Hapu õlu Kalamaja hoovidest','Joo mõõdukalt · 18+',['#e8e1cf','#1f3d2e','#c9a227'],'beer',{home:['kalamaja','kopli','pohja']}),
  ad('alkohol','Emajõe Hele','Jõgi voolab, jutt jookseb','Joo mõõdukalt · 18+',['#f2b632','#2b1d0e','#ffffff'],'beer',{home:['tartu'],only:['tartu','town','country']}),
  ad('alkohol','Lahepõhja Lager','Külm nagu Läänemeri jaanipäeval','Joo mõõdukalt · 18+',['#0f3b57','#ffffff','#7fc8e8'],'beer',{home:['pirita','pohja']}),
  ad('alkohol','Tornikiivri Liköör','Magus nagu raekella keskpäev','Naudi vastutustundlikult · 18+',['#3a0d12','#f4d27a','#b5121b'],'bottle',{home:['vanalinn','kesklinn']}),
  ad('alkohol','Viinamäe Villu','Lõuna-Eesti päike pudelis','Eesti marjavein · 18+',['#6d1a36','#ffe6ee','#d8a7b1'],'wine',{home:['nomme','kadriorg']}),
  ad('alkohol','Pikk Jalg','Pikk jook pikkadeks õhtuteks','Long drink · 18+',['#ff6f61','#ffffff','#2a9d8f'],'can',{home:['kesklinn']}),
  ad('alkohol','Õunaaia Siider','Vanaema aed, aga mullidega','Joo mõõdukalt · 18+',['#bfe08a','#2f4f1f','#d9452b'],'bottle',{home:['nomme','town']}),
  // Insurance
  ad('kindlustus','Kilpkonna Kindlustus','Aeglane, aga kindel','Kasko alates €9 kuus',['#2e7d32','#ffffff','#a5d6a7'],'shield'),
  ad('kindlustus','Rahulik Rebane','Tõuks varastati? Meie ei küsi, kuidas','Tõuksikindlustus €2 kuus',['#f57c00','#ffffff','#2b2b2b'],'shield',{home:['kesklinn','kalamaja']}),
  ad('kindlustus','Lombikaitse','Kindlustus ka sügisese lombi vastu','Kodu ja auto',['#455a9e','#ffffff','#9fb4ff'],'umbrella'),
  ad('kindlustus','Põdrakaitse','Kui põder tuleb teele, tuleme meie ka','Liikluskindlustus',['#5d4037','#fff3e0','#ffb74d'],'shield',{home:['town','country','lasnamae']}),
  ad('kindlustus','Paneeli Parim','Naaber ujutas üle? Meie kuivatame','Korterikindlustus €4 kuus',['#00838f','#ffffff','#80deea'],'house',{home:['lasnamae','mustamae']}),
  // Banks: the game's three (bank-rules.js) and its pension funds
  ad('pank',banks.kalev,'Laen nii suur, et kannad seda õlgadel','Kodulaen kiirelt',['#1b3a6b','#ffffff','#f2c14e'],'coin',{home:['kesklinn']}),
  ad('pank',banks.toomas,'Raha seisab kindlalt nagu Vana Toomas tornis','Hoius 3% aastas',['#0e5e4e','#f6e7b0','#d4af37'],'coin',{home:['vanalinn','kesklinn']}),
  ad('pank',banks.veski,'Kiirlaen kiirem kui tuul','Laenamine on vastutusrikas kohustus',['#e0e7ef','#23364d','#e8452c'],'coin',{home:['lasnamae','kopli']}),
  ad('pank',pensions.porsas,'Pane põrsasse, pensionil pidu','II sammas, aga rõõmsam',['#f8bbd0','#6a1b4d','#ec407a'],'piggy'),
  ad('pank',pensions.kiik,'Kiiktool kiigub, raha kasvab','Kindel nagu vanaema tool',['#3e2723','#ffe0b2','#a1887f'],'coin',{home:['nomme','pirita']}),
  // Shops: the game's parody chains and corner shops
  chain('Pelver','#ffd23f','Värske kraam igas nurgas','Nädala pakkumised','cart'),
  chain('Rimpsu','#ffffff','Rimpsu-rampsu ostukorvi','Kaardiga soodsam','cart'),
  chain('Liidel','#e8452c','Odav nagu eile','Igal neljapäeval uus kraam','cart',{home:['lasnamae','mustamae']}),
  ad('pood',shops.kribu,'Kõik vajalik ja natuke veel','Vabriku 7, Kalamaja',['#f6d365','#3b2a14','#c0392b'],'cart',{home:['kalamaja'],only:['pohja','kesklinn']}),
  chain('Ärrkiosk','#d5001c','Kohv, pirukas ja pool elu','Igal nurgal','cup'),
  chain('Teie Oma Pood','#5a3a00','Pood, kus müüja teab su nime','Küla ja linna vahel','cart',{home:['town','country']}),
  // Services, cars and the rest of town life
  ad('teenus',cars.SUV,'Kõrge kliirens, sügav sarvehääl','Uus mudel salongides',['#2b2f36','#ffffff','#c9a227'],'car'),
  ad('teenus',cars.Car,'Pisike, kiire ja tüütult säästlik','Liising €99 kuus',['#e3f2fd','#0d47a1','#ff7043'],'car',{home:['mustamae','lasnamae']}),
  ad('teenus',shops.saun,'Leil nagu laevakatlas','Vana-Kalamaja 9a',['#8d2c1f','#fff1e0','#ffb74d'],'steam',{home:['kalamaja','pohja','kopli'],only:['tallinn']}),
  ad('teenus','Kõnekaru','Levi ka keldris ja liftis','Piiramatu jutt €7 kuus',['#6a1b9a','#ffffff','#ffd54f'],'phone',{home:['lasnamae']}),
  ad('teenus','Pilvepiim','Kiire nagu Mustamäe tuul','Kodune internet 1000 Mbit',['#e1f5fe','#01579b','#29b6f6'],'wifi',{home:['mustamae','tartu']}),
  ad('teenus','Tõuksitankla','Tõuks tühi? Laeme viie minutiga','Akud ja kiivrid',['#0ae08b','#172537','#ffffff'],'scooter',{home:['kesklinn','kalamaja','tartu']}),
  ad('teenus','Lihaskloostri Jõusaal','Jõulud tulevad, kõht ka','Esimene kuu €1',['#212121','#ffeb3b','#ff5722'],'dumbbell',{home:['mustamae','kristiine','haabersti']}),
  ad('teenus','Paneelipärl Kinnisvara','Vaade naabri aknale tasuta','Kolmetoalised müügil',['#cfd8dc','#263238','#ef6c00'],'house',{home:['lasnamae','mustamae']}),
  ad('teenus','Puumaja Pärl','Kalamaja puumaja, hind nagu lossil','Ahjuküte ja hipster-naabrid',['#d7ccc8','#3e2723','#8d6e63'],'house',{home:['kalamaja','kopli'],only:['tallinn']}),
  ad('teenus','Kassitoome Ekskursioonid','Tartu, kus isegi kassid on targad','Jalgsimatk vanalinnas',['#5c6bc0','#ffffff','#ffca28'],'star',{home:['tartu'],only:['tartu']}),
  ad('teenus','Takso Tähnik','Su sõit, meie raadio','Tellimine telefonist',['#43a047','#ffffff','#ffeb3b'],'car',{home:['kesklinn','haabersti']}),
  // The game's city elections (election-rules.js): made-up parties and candidates, their playful platforms
  vote('tousk','Tiiu Tõukur',101),
  vote('seapraad','Peeter Pekk',202),
  vote('kass','Miisu Lõvisüda',303),
  vote('ratas','Raivo Rattur',404),
  vote('tousk','Kalle Kiivrita',117),
  vote('seapraad','Malle Hapukapsas',218)
].map((q,i)=>({...q,id:i,cls:i%9}))
export const categories=[...new Set(ads.map(q=>q.cat))]

// Where a point is, as tags (labels from areas.js labelsAt: county, town, district, quarter).
const districtTags={'Kesklinna linnaosa':'kesklinn','Põhja-Tallinna linnaosa':'pohja','Lasnamäe linnaosa':'lasnamae',
  'Mustamäe linnaosa':'mustamae','Kristiine linnaosa':'kristiine','Haabersti linnaosa':'haabersti','Nõmme linnaosa':'nomme','Pirita linnaosa':'pirita'}
const quarterTags={'Vanalinna asum':'vanalinn','Kalamaja asum':'kalamaja','Kopli asum':'kopli','Kadrioru asum':'kadriorg'}
export function tagsOf([,city='',district='',quarter='']=[]){
  const tags=[city==='Tallinn'?'tallinn':city==='Tartu'?'tartu':city?'town':'country']
  if(districtTags[district])tags.push(districtTags[district])
  if(quarterTags[quarter])tags.push(quarterTags[quarter])
  return tags
}
// The mix of categories in a place: a town-wide base, changed by the district and quarter.
const base={toit:3,jook:2,alkohol:1.4,kindlustus:1.5,pank:1.5,pood:2,teenus:2,valimised:1.6}
const lean={
  kesklinn:{pank:2,kindlustus:1.5,teenus:1.3,pood:.7},
  vanalinn:{toit:1.6,alkohol:1.5,pank:.6,valimised:.6,pood:.6},
  pohja:{alkohol:1.5,toit:1.3,pank:.6,kindlustus:.8},
  kalamaja:{alkohol:1.3,toit:1.3,teenus:1.2,pank:.6},
  kopli:{pood:1.4,valimised:1.4},
  lasnamae:{pood:1.8,kindlustus:1.4,valimised:1.5,alkohol:.7,pank:1.2},
  mustamae:{teenus:1.8,toit:1.2,alkohol:.8},
  nomme:{toit:1.2,alkohol:.8,teenus:1.2},
  tartu:{alkohol:1.3,teenus:1.4,toit:1.2,pank:.8},
  town:{pood:1.4,pank:.8},
  country:{pood:1.5,kindlustus:1.4,valimised:.6}
}
export function mixOf(tags){
  const mix={...base}
  for(const t of tags)for(const [k,f] of Object.entries(lean[t]||{}))mix[k]*=f
  return mix
}
const allowed=(q,tags)=>!q.only||q.only.some(t=>tags.includes(t))
export const weight=(q,tags,mix=mixOf(tags))=>allowed(q,tags)?mix[q.cat]*(q.home?.some(t=>tags.includes(t))?3:1):0

// No two boards side by side show the same advert. The ground is cut into squares of `size` metres, which divides the
// 300 m tile, so each square belongs to one tile. A square's colour is (i mod 3, j mod 3): the eight squares round it
// all have other colours, and each advert belongs to one colour (cls), so a board can only meet its own advert again
// two whole squares away. Within the colour the place's mix and a hash of the square choose.
export const size=30
export const squareOf=(x,z)=>[Math.floor(x/size),Math.floor(z/size)]
export const colourOf=(i,j)=>((i%3)+3)%3+3*(((j%3)+3)%3)
export function hash(i,j){
  let h=Math.imul(i|0,0x27d4eb2d)^Math.imul(j|0,0x165667b1)
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
  return ((h^(h>>>16))>>>0)/4294967296
}
export function adAt(i,j,tags){
  const own=ads.filter(q=>q.cls===colourOf(i,j)),mix=mixOf(tags)
  const w=own.map(q=>weight(q,tags,mix)),sum=w.reduce((a,b)=>a+b,0)
  if(!sum)return own[Math.floor(hash(i,j)*own.length)]
  let r=hash(i,j)*sum
  for(let k=0;k<own.length;k++){r-=w[k];if(r<0)return own[k]}
  return own.at(-1)
}
