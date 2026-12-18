import test from 'node:test'
import assert from 'node:assert/strict'
import {ads,categories,tagsOf,mixOf,weight,adAt,colourOf,squareOf,size} from '../public/ads-rules.js'
import {cols,rows} from '../public/ads-art.js'
import {parties,chains} from '../public/parody-names.js'

// Real brands, banks, insurers, telecoms, shops, drinks and parties a street advert could be tempted to copy.
const real=['Saku','A\\. Le Coq','Le Coq','Viru Valge','Vana Tallinn','Kalev','Salvest','Rimi','Maxima','Selver','Lidl','Prisma',
  'Swedbank','SEB','LHV','Luminor','Citadele','Coop','Inbank','Bigbank','If','ERGO','Seesam','BTA','Gjensidige','Compensa','Salva',
  'Telia','Elisa','Tele2','Wolt','Hesburger','McDonald','Coca','Pepsi','Fanta','Sprite','Red Bull','Fazer','Tere','Farmi','Valio',
  'Rakvere','Nõo','Värska','Kelluke','Linnamäe','Premia','Balbiino','Laima','Põltsamaa','Felix','Härma','Tallegg','Ösel','Liviko',
  'Pühaste','Põhjala','Olvi','Heineken','Carlsberg','Utenos','Kännu Kukk','Reval','Isamaa','Keskerakond','Reformierakond','EKRE',
  'SDE','Eesti 200','Parempoolsed','Rohelised','Kallas','Ratas','Michal','Helme','Karis','Bolt','Circle K','Neste','Alexela','Olerex',
  'Apollo','Rahva Raamat','Telliskivi Õlu','R-Kiosk','Narva Rahvapank','Kaubamaja','Stockmann','Ikea','Jysk','Pepco','Bauhof']
const words=new RegExp('(^|[^\\p{L}])('+real.join('|')+')(?![\\p{L}])','iu')

test('many adverts in every category the row asks for, each on the atlas',()=>{
  assert.ok(ads.length>=50&&ads.length<=cols*rows,ads.length+' adverts')
  for(const c of ['toit','jook','alkohol','kindlustus','pank','pood','teenus','valimised'])assert.ok(ads.filter(q=>q.cat===c).length>=4,c)
  assert.deepEqual(categories.sort(),Object.keys(mixOf([])).sort())
  for(const q of ads){
    assert.ok(q.brand&&q.line&&q.small&&q.colors.length===3&&q.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c)),q.brand)
    assert.ok(q.motif,q.brand)
  }
  assert.equal(new Set(ads.map(q=>q.brand+q.line)).size,ads.length,'no advert twice')
})

test('all copy is made up: no real brand, bank, insurer, party or politician',()=>{
  for(const q of ads)for(const text of [q.brand,q.line,q.small])assert.ok(!words.test(text),q.brand+': '+text)
  // Nor a name the parody list recognises as a real chain (parody-names.js chains[].match).
  for(const q of ads)for(const c of chains)assert.ok(!c.match.test(q.brand),q.brand)
  // The parody bank Rimpsu or Kalevipoja Pank must not trip the word check, but a real name inside would.
  assert.ok(words.test('Joo Saku õlut')&&words.test('Swedbank laen')&&!words.test('Kalevipoja Pank')&&!words.test('Rimpsu'))
  // Alcohol is for adults and never tied to children; election adverts only name the game's own parties.
  for(const q of ads.filter(q=>q.cat==='alkohol'))assert.match(q.small,/18\+/,q.brand)
  for(const q of ads.filter(q=>q.cat==='alkohol'))assert.ok(!/laps|kool|mängu|õpila/i.test(q.line+' '+q.small),q.brand)
  const names=parties.map(q=>q.name)
  for(const q of ads.filter(q=>q.cat==='valimised'))assert.ok(names.includes(q.brand)&&parties.some(p=>p.id===q.party),q.brand)
  assert.equal(new Set(ads.filter(q=>q.cat==='valimised').map(q=>q.party)).size,parties.length,'every party advertises')
})

test('districts mix differently: Kalamaja pours beer, Kesklinn banks, Lasnamäe shops, Tartu stays in Tartu',()=>{
  const at=(...labels)=>tagsOf(['Harju maakond',...labels])
  assert.deepEqual(at('Tallinn','Põhja-Tallinna linnaosa','Kalamaja asum'),['tallinn','pohja','kalamaja'])
  assert.deepEqual(tagsOf(['','Tartu','','']),['tartu']);assert.deepEqual(tagsOf(['Rapla maakond','','','']),['country'])
  const share=(tags,cat)=>{
    const seen=new Map()
    for(let i=0;i<60;i++)for(let j=0;j<60;j++){const q=adAt(i,j,tags);seen.set(q.cat,(seen.get(q.cat)||0)+1)}
    return (seen.get(cat)||0)/3600
  }
  const kalamaja=at('Tallinn','Põhja-Tallinna linnaosa','Kalamaja asum'),kesklinn=at('Tallinn','Kesklinna linnaosa','Kesklinna asum')
  const lasna=at('Tallinn','Lasnamäe linnaosa','Seli asum'),tartu=tagsOf(['Tartu maakond','Tartu','','']),musta=at('Tallinn','Mustamäe linnaosa','')
  assert.ok(share(kalamaja,'alkohol')>share(kesklinn,'alkohol')*1.3)
  assert.ok(share(kesklinn,'pank')>share(kalamaja,'pank')*1.5)
  assert.ok(share(lasna,'pood')>share(kesklinn,'pood')*1.5)
  assert.ok(share(musta,'teenus')>share(kesklinn,'teenus'))
  // Place-bound adverts show only there: the Tartu tour never in Tallinn, the Kalamaja sauna never in Tartu.
  const only=(tags,brand)=>{for(let i=0;i<60;i++)for(let j=0;j<60;j++)if(adAt(i,j,tags).brand===brand)return true;return false}
  assert.ok(only(tartu,'Kassitoome Ekskursioonid')&&!only(kesklinn,'Kassitoome Ekskursioonid'))
  assert.ok(only(kalamaja,'Kalamaja Leililaev')&&!only(tartu,'Kalamaja Leililaev'))
  assert.equal(weight(ads.find(q=>q.brand==='Emajõe Hele'),kesklinn),0)
  // Every place still gets plenty of different adverts.
  for(const tags of [kalamaja,kesklinn,lasna,tartu,musta,tagsOf(['','Rapla','',''])]){
    const seen=new Set();for(let i=0;i<30;i++)for(let j=0;j<30;j++)seen.add(adAt(i,j,tags).id)
    assert.ok(seen.size>=25,tags.join()+' '+seen.size)
  }
})

test('no advert next to itself, also where districts meet and across tile edges',()=>{
  const places=[['','Tallinn','Kesklinna linnaosa','Vanalinna asum'],['','Tallinn','Põhja-Tallinna linnaosa','Kalamaja asum'],
    ['','Tallinn','Lasnamäe linnaosa',''],['','Tartu','',''],['','Rapla','','']].map(tagsOf)
  // A patchwork of districts: every square may lie in another one than its neighbour.
  const tagsAt=(i,j)=>places[((Math.imul(i,73856093)^Math.imul(j,19349663))>>>0)%places.length]
  for(let i=-40;i<40;i++)for(let j=-40;j<40;j++){
    const q=adAt(i,j,tagsAt(i,j))
    // The eight around: always another advert.
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++)if(di||dj)assert.notEqual(adAt(i+di,j+dj,tagsAt(i+di,j+dj)).id,q.id,[i,j,di,dj].join())
  }
  // Each colour has adverts of several kinds, so a district's mix works in every square.
  for(let c=0;c<9;c++)assert.ok(new Set(ads.filter(q=>q.cls===c).map(q=>q.cat)).size>=4,'colour '+c)
  // The squares divide the 300 m tiles, so the square of a board never belongs to two tiles.
  assert.equal(300%size,0);assert.equal(150%size,0)
  assert.deepEqual(squareOf(-0.1,29.9),[-1,0]);assert.equal(colourOf(-1,-1),8);assert.equal(colourOf(2,2),8)
})
