// B2105: the fish as a book of nature-rules.js: what the museum's hints tell (where, when) and the pictures' names. The fish, their
// waters and the law are in fish-rules.js. A fish counts when the server lands it (server/msg/fishing.mjs): no page can say it saw one.
import * as F from './fish-rules.js'

// name of the picture (public/fish/<pic>.webp), latin, where, when.
const told={
  'särg':['sarg','Rutilus rutilus','Šnelli tiigis, Emajõel Tartus ja Võrtsjärvel Valmas','aasta läbi, päikesega kõige paremini'],
  ahven:['ahven','Perca fluviatilis','kaldast lähedal, Šnelli tiigis, Haapsalu lahel ja Aegviidu Nikerjärves','päeval, aasta läbi'],
  linask:['linask','Tinca tinca','mudase põhja kohal, Šnelli tiigis ja Aegviidu Nikerjärves','suvel koidikul ja õhtul'],
  haug:['haug','Esox lucius','roo ääres, Emajõel Tartus, Haapsalu lahel ja Aegviidu Nikerjärves','sügisel ja talvel pilves ilmaga'],
  karpkala:['karpkala','Cyprinus carpio','kaugel sügavas, Šnelli tiigis','suvel õhtust hommikuni'],
  latikas:['latikas','Abramis brama','põhja lähedal, Emajõel Tartus ja Võrtsjärvel Valmas','kevadel ja suvel, õhtul ja öösel'],
  koha:['koha','Sander lucioperca','sügavas, Võrtsjärvel Valmas, Peipsil Mustvees ja Emajõel Tartus','suvel ja sügisel, õhtul ja öösel'],
  'säinas':['sainas','Leuciscus idus','Haapsalu lahel, Emajõel Tartus ja Pärnu jõel Sindis','kevadel'],
  luts:['luts','Lota lota','põhjas, Emajõel Tartus ja Peipsil Mustvees','talveööl, mida vihmasem, seda parem'],
  'räim':['raim','Clupea harengus membras','merel, Linnahalli kail, Käsmus ja Sõrve säärel','kevadel, hommikul ja õhtul'],
  tuulehaug:['tuulehaug','Belone belone','merel, Sõrve säärel ja Linnahalli kail','kevadel, kui sirel õitseb, päeval'],
  meriforell:['meriforell','Salmo trutta trutta','merel, Käsmus, Sõrve säärel ja Linnahalli kail','kevadel ja sügisel koidikul, tuulega'],
  lest:['lest','Platichthys flesus','liivasel põhjal, Sõrve säärel ja Linnahalli kail','suvel ja sügisel'],
  'ümarmudil':['umarmudil','Neogobius melanostomus','kivide vahel, Linnahalli kai ääres','suvel päeval'],
  'rääbis':['raabis','Coregonus albula','kaugel sügavas, Peipsil Mustvees','suvel, püük on lubatud 21. juunist 20. augustini'],
  'peipsi tint':['tint','Osmerus eperlanus','Peipsil Mustvees','talvel ja varakevadel'],
  siig:['siig','Coregonus lavaretus','kaugel kaldast, Käsmus ja Peipsil Mustvees','sügisel koidikul ja õhtul'],
  angerjas:['angerjas','Anguilla anguilla','põhjas, Võrtsjärvel Valmas ja Narva jõel Narva-Jõesuus','suveöösel'],
  vimb:['vimb','Vimba vimba','Pärnu jõel Sindis ja Narva jõel Narva-Jõesuus','kevadel, kui ta merest jõkke tõuseb'],
  'lõhe':['lohe','Salmo salar','Narva jõel Narva-Jõesuus ja Käsmus','suvel ja sügisel koidikul'],
  silm:['silm','Lampetra fluviatilis','Narva jõel Narva-Jõesuus ja Pärnu jõel Sindis','sügisöösel'],
  'jõeforell':['joeforell','Salmo trutta fario','kiires vees, Ahja jõel Taevaskojas','kevadel ja suvel, koidikul ja õhtul'],
  koger:['koger','Carassius carassius','väikeses metsajärves, Aegviidu Nikerjärves','suvel'],
  'hõbekoger':['hobekoger','Carassius gibelio','Aegviidu Nikerjärves ja Haapsalu lahel','suvel'],
  'roosärg':['roosarg','Scardinius erythrophthalmus','roo ääres, Haapsalu lahel ja Võrtsjärvel Valmas','suvel päeval, päikesega'],
  kiisk:['kiisk','Gymnocephalus cernua','Peipsil Mustvees ja Võrtsjärvel Valmas','aasta läbi, talvel kõige rohkem'],
  turb:['turb','Squalius cephalus','Ahja jõel Taevaskojas ja Pärnu jõel Sindis','suvel päeval, päikesega'],
  harjus:['harjus','Thymallus thymallus','kiires vees, Ahja jõel Taevaskojas','sügisel päeval'],
  'tõugjas':['tougjas','Leuciscus aspius','Emajõel Tartus ja Võrtsjärvel Valmas','suvel hommikust õhtuni'],
  'säga':['saga','Silurus glanis','kõige sügavamas, Emajõel Tartus ja Võrtsjärvel Valmas','soojal suveööl']
}
const year=['spring','summer','autumn','winter']
// The first catch brings no money of its own: a fish is paid by its weight (reason 'fishing'), the steps of the book by the museum.
export const kinds=Object.fromEntries(F.names.map(name=>{
  const f=F.kinds[name],[pic,latin,where,when]=told[name]
  return [name,{name,pic,latin,where,when,say:f.say,pay:0,seasons:year.filter((s,i)=>f.season[i]>=.5)}]
}))
export const names=F.names
export const places=F.spotIds.flatMap(id=>names.filter(n=>F.kinds[n].in[id]).map(kind=>({id:kind+'@'+id,kind,spot:id,x:F.spots[id].x,z:F.spots[id].z})))
export const about=(kind,now)=>kinds[kind].seasons.includes(now.season)
export const placeOf=()=>null
export const reach=()=>0
// The law of a kind in a few lines, the same for several waters said once; a water is named where its kind of water does not all share it.
const lawful={sise:'väikesed järved ja ojad',merejogi:'merre voolavad jõed',ema:'Emajõgi',peipsi:'Peipsi',vorts:'Võrtsjärv',meri:'meri'}
const up=s=>s[0].toUpperCase()+s.slice(1)
export function law(n){
  if(F.kinds[n].barred===true)return ['Kaitsealune liik, läheb alati tagasi vette.']
  const ids=F.spotIds.filter(id=>F.kinds[n].in[id]),lines=say=>{
    const by=new Map();for(const id of ids){const t=say(id);if(t)by.set(t,[...by.get(t)||[],id])}
    return [...by].map(([t,at])=>{
      if(at.length===ids.length)return up(t)+'.'
      const names=new Set(at.map(id=>{const same=ids.filter(k=>F.spots[k].law===F.spots[id].law);return same.every(k=>at.includes(k))?lawful[F.spots[id].law]:F.spots[id].name.split(',')[0]}))
      return up(t)+': '+[...names].join(', ')+'.'
    })
  }
  return [...lines(id=>F.barredAt(n,id)?'püük keelatud':''),...lines(id=>!F.barredAt(n,id)&&F.leastAt(n,id)?'alammõõt '+F.leastAt(n,id)+' cm':''),...lines(id=>!F.barredAt(n,id)&&F.closedAt(n,id)?'püügikeeld '+F.daysOf(F.closedAt(n,id)):'')]
}
