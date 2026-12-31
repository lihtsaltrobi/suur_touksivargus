// B1517: what the Estonian pairs on the pavements (B1334, chats.js) really say, voiced by Chatterbox: a man's lines (m)
// to a man, a woman's (w) to a woman; in a pair of two men or two women the second one speaks in another voice (m2,
// w2), so it never sounds like one person talking to themselves. The clips are public/voice/<voiceId(text)>.ogg.
// B1936: the first 24 talks are here, the many later ones in chats-more.js, and which talk a pair begins is chosen
// here: one that fits who they are, where they stand, the hour, the season, the sky and what has just happened near by;
// never one the player has heard while there is a fitting one they have not, and not what a pair near by talks of.
// Pure, for chats.js, the extractor and the tests.
import {voiceId} from './voice-rules.js'
import {more} from './chats-more.js'
import {company} from './chats-company-talks.js' // B2313
import {duo} from './chats-company.js'
import {talk as office,clip,more as offices} from './office-talk-rules.js'
const first=[
  {pair:'mw',about:'tramm',lines:[['m','Kas sa nägid, tramm oli täna jälle täis?'],['w','Nägin. Ma läksin jala, oli kiirem.'],['m','Tõuksiga oleks veel kiirem olnud.'],['w','Kui keegi poleks seda ära varastanud.']]},
  {pair:'mw',about:'vihmavari',lines:[['w','Kas sa vihmavarju võtsid?'],['m','Ei, ilmateade lubas päikest.'],['w','Ilmateade lubab alati päikest.'],['m','Siis ma ostan uue vihmavarju.']]},
  {pair:'mw',about:'kohvik',lines:[['m','Kuule, kus siin lähim kohvik on?'],['w','Nurga taga, aga seal on alati järjekord.'],['m','Järjekord on hea märk.'],['w','Või siis on kohvimasin jälle katki.']]},
  {pair:'mw',about:'ehitus',lines:[['w','Mu naaber ehitab juba kolmandat kuud.'],['m','Mida ta seal ehitab?'],['w','Seda ei tea keegi. Aga trell käib iga hommik.'],['m','Võib-olla ehitab ta trelli.']]},
  {pair:'mm',about:'mäng',lines:[['m','Kas sa mängu eile nägid?'],['m2','Nägin küll. Kohtunik oli pime.'],['m','Kohtunik on alati pime, kui meie kaotame.'],['m2','Just. Täpselt nii.']]},
  {pair:'mm',about:'bensiin',lines:[['m','Bensiin läks jälle kallimaks.'],['m2','Ma ostsin tõuksi. Pole muret.'],['m','Aga talvel?'],['m2','Talvel ma jalutan ja kurdan.']]},
  {pair:'mm',about:'auto',when:{season:['winter']},lines:[['m','Kuule, mu auto ei käivitunud täna.'],['m2','Aku on tühi. Külmaga juhtub.'],['m','Või siis on keegi selle ära varastanud.'],['m2','Siis ta käivituks küll, lihtsalt mitte sinu jaoks.']]},
  {pair:'mm',about:'kalal',lines:[['m','Kas sa kalal käisid?'],['m2','Käisin. Ei saanud midagi.'],['m','Aga ilm oli ilus?'],['m2','Ilm oli ka halb. Aga termos oli soe.']]},
  {pair:'ww',about:'kingid',when:{season:['winter']},lines:[['w','Kas sa jõulukingid oled juba ostnud?'],['w2','Ei ole. Ma alustan alati kakskümmend kolmandal.'],['w','Siis on poed ju täis.'],['w2','Just see ongi traditsioon.']]},
  {pair:'ww',about:'kass',lines:[['w','Mu kass ei tulnud eile õhtul koju.'],['w2','Oh ei. Kas ta on nüüd tagasi?'],['w','Jah, hommikul istus ukse taga, nagu midagi poleks juhtunud.'],['w2','Kassid on sellised. Elavad oma elu.']]},
  {pair:'ww',about:'maasikad',when:{season:['winter']},lines:[['w','Turul olid täna maasikad.'],['w2','Detsembris? Kust nad need said?'],['w','Ma ei küsinud. Hind oli selline, et parem ei küsi.'],['w2','Targalt tehtud. Mõned asjad jäägu saladuseks.']]},
  {pair:'ww',about:'uus kohvik',lines:[['w','Kas sa uut kohvikut vanalinnas proovisid?'],['w2','Proovisin. Kook oli hea, aga tool oli kõva.'],['w','Toolid on alati kõvad, et keegi kauaks ei jääks.'],['w2','Siis ma võtan järgmine kord kaasa padja.']]},
  // More talks, so a pair goes from one to the next and does not repeat so soon (Andres #21207).
  {pair:'mw',about:'lumi',when:{season:['winter']},lines:[['m','Lumi tuli jälle maha.'],['w','Ja keegi pole veel kõnniteed lükanud.'],['m','Ma lükkasin oma maja eest ära.'],['w','Siis sa oled tänava kangelane.']]},
  {pair:'mw',about:'bussiliin',lines:[['w','Kas sa ka kuulsid, et bussiliini muudetakse?'],['m','Jälle? Ma alles harjusin vanaga.'],['w','Uus läheb ümber terve linna.'],['m','Siis ma võtan raamatu kaasa.']]},
  {pair:'mw',about:'saun',lines:[['m','Mis sa õhtul teed?'],['w','Mõtlesin, et lähen sauna.'],['m','Hea mõte. Mina vaatan telekat.'],['w','Sina vaatad alati telekat.']]},
  {pair:'mw',about:'verivorst',when:{season:['winter']},lines:[['w','Poes oli täna nii pikk järjekord.'],['m','Kõik ostavad pühadeks.'],['w','Üks mees ostis kakskümmend pakki verivorsti.'],['m','Tal on kas suur pere või suur isu.']]},
  {pair:'mm',about:'katus',lines:[['m','Kas su suvila katus pidas vastu?'],['m2','Pidas. Ainult üks ämber oli all.'],['m','Üks ämber on täitsa hea tulemus.'],['m2','Kevadel panen teise ämbri.']]},
  {pair:'mm',about:'grill',when:{season:['winter']},lines:[['m','Kuule, kas sa oled seda uut grilli proovinud?'],['m2','Detsembris? Ei ole.'],['m','Mina grillisin eile. Lumi ümberringi.'],['m2','Eestlane grillib alati, kui tahab.']]},
  {pair:'mm',about:'jõulutõuks',when:{season:['winter']},lines:[['m','Mu poeg tahab tõuksi jõuludeks.'],['m2','Osta talle siis tõuks.'],['m','Ta tahab kahte. Üks on varuks, kui esimene ära varastatakse.'],['m2','Tark poiss. Mõtleb ette.']]},
  {pair:'mm',about:'vaba päev',lines:[['m','Kas sa töölt said vaba päeva?'],['m2','Sain. Aga ülemus helistas kaks korda.'],['m','Siis see polnud päris vaba.'],['m2','Pool vaba. Telefon oli hääletu peal.']]},
  {pair:'ww',about:'jooks',lines:[['w','Ma hakkasin hommikuti jooksmas käima.'],['w2','Tõesti? Mitu korda oled käinud?'],['w','Üks kord. Aga tossud on mul uued.'],['w2','Tossud on kõige tähtsam osa.']]},
  {pair:'ww',about:'hoidised',lines:[['w','Mu ema saatis jälle hoidiseid.'],['w2','Jälle? Sul on ju kapp juba täis.'],['w','Nüüd on ka voodi all kurgid.'],['w2','Talveks oled sa küll valmis.']]},
  {pair:'ww',about:'sari',lines:[['w','Kas sa oled seda uut sarja näinud?'],['w2','Kolm osa vaatasin. Siis jäin magama.'],['w','Mina vaatasin kõik ühe õhtuga.'],['w2','Siis räägi mulle, kes mõrvar on. Ei, ära räägi!']]},
  {pair:'ww',about:'köök',lines:[['w','Ma värvisin köögi seinad ümber.'],['w2','Mis värvi?'],['w','Pakil oli „päikeseline hommik“. Päriselt on see väga kollane.'],['w2','Siis sul on köögis alati päike.']]}
]
// The pair in front of the Industry62 office talks of it first (office-talk-rules.js); its first talk has its own clips.
const kontor=[office,...offices].map((lines,k)=>({pair:null,about:'kontor',when:{place:'office'},lines,...k?{}:{clips:lines.map((l,i)=>clip(i).slice(6,-4))}}))
// Every talk: id (short and the same while its words stay, for the memory), clips (the names of its lines' clips).
export const talks=[...first,...more,...company,...kontor].map(t=>({when:null,clips:t.lines.map(l=>voiceId(l[1])),...t,id:voiceId(t.lines.map(l=>l[1]).join('|')).slice(0,7)}))
export const byId=new Map(talks.map(t=>[t.id,t]))
export const pairOf=people=>['mm','mw','ww'][people.filter(q=>q.woman).length]

// ---- When a talk fits. at: {places: Set of place names (placesAt), minutes, season, sky: Set (skiesOf), events: Set}.
// hour: [from, to[, over midnight when from > to.
const within=([a,b],minutes)=>{const h=((minutes/60)%24+24)%24;return a<b?h>=a&&h<b:h>=a||h<b}
export function fits(t,pair,at){
  if(t.pair?t.pair!==pair:!duo(pair))return false // B2313: pair is a sort of chats-company.js
  const w=t.when
  if(!w)return true
  return (!w.place||at.places.has(w.place))&&(!w.hour||within(w.hour,at.minutes))&&(!w.season||w.season.includes(at.season))&&
    (!w.sky||at.sky.has(w.sky))&&(!w.event||at.events.has(w.event))
}
// The place names of a spot. tags: ads-rules.js tagsOf of the map's areas there; old, beach, parnu, office: told by chats.js.
export function placesAt(tags,{old=false,beach=false,parnu=false,office=false}={}){
  const out=new Set()
  if(old)out.add('old')
  if(beach)out.add('beach')
  if(parnu)out.add('parnu')
  if(office)out.add('office')
  if(tags.includes('lasnamae'))out.add('lasna')
  if(tags.includes('tartu'))out.add('tartu')
  if(!parnu&&(tags.includes('country')||tags.includes('town')))out.add('country')
  return out
}
// The sky's names from the shared weather (weather-npc-rules.js mood).
export function skiesOf(m){
  const out=new Set()
  if(m.rain>.12)out.add('rain')
  if(m.snowfall>.12)out.add('snow')
  if(m.wind>.45)out.add('wind')
  if(m.fog>.45)out.add('fog')
  if(m.sun>.5)out.add('sun')
  return out
}
// What happened near by lately: {kind: 'chase'|'crash'|'motorcade'|'shot', at (s), x, z}. Talked of for `fresh` seconds
// after, within `around` metres.
export const fresh=150,around=220
export function eventsAt(seen,x,z,now){
  const out=new Set()
  for(const e of seen)if(now-e.at<fresh&&Math.hypot(e.x-x,e.z-z)<around)out.add(e.kind)
  return out
}

// ---- What the player has heard, the latest last. Every talk at most once, so it cannot grow past the list of talks;
// kept as a short string (localStorage), and ids no longer in the list are dropped.
export const memoryKey='chatsHeard'
export function memory(text=''){
  let ids=String(text||'').split(',').filter((id,i,all)=>byId.has(id)&&all.indexOf(id)===i)
  return {
    get ids(){return ids},
    has:id=>ids.includes(id),
    age:id=>{const i=ids.lastIndexOf(id);return i<0?Infinity:ids.length-i}, // 1: the last one heard
    add(id){if(byId.has(id))ids=[...ids.filter(q=>q!==id),id]},
    get text(){return ids.join(',')}
  }
}
// How much more likely a talk about just this place, hour or event is than one that fits anywhere.
export const pull=t=>!t.when?1:t.when.event?200:t.when.place==='office'?60:t.when.place||t.when.sky||t.when.hour?8:3
// The talk a pair begins. roll: 0..1. near: the talks pairs near by are telling or have just told: none of them, and
// none about the same thing. What the player has not heard goes first; when all that fits has been heard, the one
// heard the longest ago. Null only if nothing fits.
export function choose(pair,at,heard,near=[],roll=0){
  const busy=new Set(near.map(t=>t.id)),said=new Set(near.map(t=>t.about))
  const fit=talks.filter(t=>fits(t,pair,at)&&!busy.has(t.id)),apart=fit.filter(t=>!said.has(t.about)),list=apart.length?apart:fit
  const unheard=list.filter(t=>!heard.has(t.id))
  if(!unheard.length)return list.length?list.reduce((a,b)=>heard.age(b.id)>heard.age(a.id)?b:a):null
  let r=roll*unheard.reduce((s,t)=>s+pull(t),0)
  for(const t of unheard){r-=pull(t);if(r<0)return t}
  return unheard.at(-1)
}
// How long a line without a clip stands over the speaker, by its length (s).
export const reading=text=>Math.max(1.5,.9+.06*text.length)
// The longest line a bubble holds in three rows.
export const longest=90
