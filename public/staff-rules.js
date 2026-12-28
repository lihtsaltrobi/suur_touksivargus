// B1524: someone works in every room a player can walk into, and now and then a few customers are there too. Each
// kind of room has its role (a cashier, a barista, a receptionist…) behind its counter or desk, an idle way of
// passing the time, a few lines said aloud and a short talk on E. At the Šnelli hotel a tired receptionist answers
// the player's questions and the Finnish tourists' silly ones. Who stands where comes from the room and a 10-minute
// window of the shared clock, so every player who walks in at the same time sees the same people. The people and
// their words are made up. Pure, for staff.js and the tests.
import {hash} from './chats-rules.js'
import {busy} from './diners-rules.js'
import {adviser,kind as tookassa} from './tookassa-rules.js'

const R=Math.PI/2,frac=n=>(n>>>0)/4294967296
export const idOf=id=>[...String(id)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)

// idle: how the time passes (staff.js poses it): scan goods, wipe the counter, type, polish glasses, stamp, look round.
// lines: said aloud now and then, short enough for a bubble. talk: what E at the counter opens.
export const roles={
  cashier:{title:'Kassapidaja',idle:'scan',
    lines:['Kas kotti on vaja?','Kliendikaarti on?','Kaardiga või sularahas?','Vabandust, see ei piiksu.','Teine kassa avatakse… millalgi.'],
    hello:'Tere. Kas kõik sai leitud?',
    topics:[{q:'Mis täna soodushinnaga on?',a:'Kilu. Kilu on alati soodushinnaga. Keegi ei tea, miks.'},
      {q:'Kas teil on värsket leiba?',a:'Hommikul oli. Praegu on lihtsalt leib.'},
      {q:'Kuidas päev läheb?',a:'Piiks. Piiks. Piiks. Nii ta läheb.'}]},
  barista:{title:'Barista',idle:'wipe',
    lines:['Kaerapiimaga?','Nimi topsi peale?','Kohv tuleb kohe… peaaegu.','Kaneelirullid on täna eriti kaneelised.','Wifi parool on „kohv123“.'],
    hello:'Tere! Mida tohib pakkuda?',
    topics:[{q:'Mis kohv on kõige kangem?',a:'Topeltespresso. Pärast seda kuuled värve.'},
      {q:'Kas saiakesed on värsked?',a:'Hommikused. Aga nad on hästi säilinud, nagu minagi.'},
      {q:'Kas siin saab tööd teha?',a:'Saab. Pool linna teeb siin ühe kohviga terve päeva tööd.'}]},
  bartender:{title:'Baarmen',idle:'polish',
    lines:['Mis tuleb?','Sama mis eile?','Klaasid on puhtad. Peaaegu.','Viimane tellimus kell kaks.','Kraanist on kali ka.'],
    hello:'Õhtust. Mis tuleb?',
    topics:[{q:'Mida soovitad?',a:'Kalja. Pärast seda ei kahetse keegi midagi.'},
      {q:'Kas siin on alati nii vaikne?',a:'Kuni keegi karaoket küsib. Ära küsi.'},
      {q:'Mis su nimi on?',a:'Siin kutsutakse mind lihtsalt „Kuule!“.'}]},
  server:{title:'Teenindaja',idle:'wipe',
    lines:['Järgmine, palun!','Friikad tulevad kohe.','Kaasa või kohapeal?','Kaste on laua peal.','Tühjad kandikud siia, palun.'],
    hello:'Tere! Mis saab olema?',
    topics:[{q:'Mis on päevapakkumine?',a:'Sama mis eile. Aga täna on see päevapakkumine.'},
      {q:'Kaua ootama peab?',a:'Kaks minutit. Või viis. Köök otsustab.'},
      {q:'Kas täna on kiire päev olnud?',a:'Lõuna ajal oli järjekord ukseni. Nüüd on rahu ja must laud.'}]},
  receptionist:{title:'Administraator',idle:'type',
    lines:['Tere tulemast.','Väljaregistreerimine kella kaheteistkümneni.','Hommikusöök on seitsmest kümneni.','Võtmekaart, palun.','Lift töötab. Täna.'],
    hello:'Tere. Kas registreerite sisse?',
    topics:[{q:'Kas vabu tube on?',a:'Üks on. Aknaga parkla poole. Väga rahulik vaade.'},
      {q:'Kus hommikusöök on?',a:'Teisel korrusel, seitsmest kümneni. Pannkoogid lõpevad kell üheksa.'},
      {q:'Kas saun on ka?',a:'On, keldris. Rätikud on toas.'}]},
  pharmacist:{title:'Proviisor',idle:'look',
    lines:['Isikukood, palun.','Kaks korda päevas pärast sööki.','Vitamiinid on vasakul riiulil.','Retsept on digiretseptis.','Kas kotti on vaja?'],
    hello:'Tere. Kuidas saan aidata?',
    topics:[{q:'Mul on nohu. Mida soovitate?',a:'Teed, sooja ja kannatust. Ja neid tablette, kui kannatus otsa saab.'},
      {q:'Kas teil on midagi väsimuse vastu?',a:'Und. Seda me kahjuks ei müü.'},
      {q:'Kas see maitseb hästi?',a:'Rohi ei pea maitsema. Rohi peab mõjuma.'}]},
  teller:{title:'Klienditeenindaja',idle:'type',
    lines:['Järjekorranumber, palun.','Süsteem mõtleb.','Allkiri siia ja siia.','Kas ID-kaart on kaasas?','Hetk, helistan kolleegile.'],
    hello:'Tere. Mis teid täna panka toob?',
    topics:[{q:'Ma tahaksin laenu.',a:'Tore. Täitke taotlus, lisage palgatõend ja kolm aastat kannatust.'},
      {q:'Kas intressid langevad?',a:'Kui ma seda teaksin, ei istuks ma siin.'},
      {q:'Miks pangaautomaat ei tööta?',a:'Ta puhkab. Nagu meie kõik vahel.'}]},
  postal:{title:'Postitöötaja',idle:'stamp',
    lines:['Kas kiri või pakk?','Kood, palun.','Tempel. Tempel. Tempel.','Pakiautomaat on väljas.','Mark maksab rohkem kui eile.'],
    hello:'Tere. Kas saadate või tulite järele?',
    topics:[{q:'Kaua kiri Tartusse läheb?',a:'Paar päeva. Jalgsi oleks kiiremgi, aga ärge seda kellelegi rääkige.'},
      {q:'Kas mu pakk on kohal?',a:'Kui SMS tuli, siis on. Kui ei tulnud, siis on ka võib-olla.'},
      {q:'Kas postkaarte müüte?',a:'Müüme. Tallinna vaade, teine Tallinna vaade ja üks kass.'}]},
  official:{title:'Ametnik',idle:'type',
    lines:['Täitke see vorm.','Vastuvõtuaeg on teisipäeval.','Taotlus on menetluses.','Digiallkirjaga saab ka.','Palun järjekorranumber.'],
    hello:'Tere. Mis küsimusega tulite?',
    topics:[{q:'Ma tahan ehitusluba.',a:'Tore. Esitage taotlus, joonised ja kooskõlastus. Siis veel üks kooskõlastus.'},
      {q:'Kaua see aega võtab?',a:'Seadus ütleb kolmkümmend päeva. Elu ütleb muud.'},
      {q:'Kas saab kiiremini?',a:'Saab, kui kõik paberid on korras. Need ei ole kunagi korras.'}]},
  secretary:{title:'Sekretär',idle:'type',
    lines:['Direktor on koosolekul.','Vahetusjalanõud, palun.','Kaotatud asjad on kastis.','Õpetajate tuba on teisel korrusel.','Tunnistused tulevad reedel.'],
    hello:'Tere. Kas olete lapsevanem?',
    topics:[{q:'Kus direktor on?',a:'Koosolekul. Ta on alati koosolekul. Vahel ma kahtlen, kas ta on päris.'},
      {q:'Millal vaheaeg algab?',a:'Kõik küsivad seda. Õpetajad kõige rohkem.'},
      {q:'Kas siin kohvi saab?',a:'Õpetajate toas. Aga seda kohvi ma ei soovita.'}]},
  verger:{title:'Köster',idle:'look',
    lines:['Palun vaikselt.','Küünlad on kahe euro eest.','Kontsert algab kell kuus.','Mütsid maha, palun.','Annetuskast on ukse juures.'],
    hello:'Tere. Tulite küünalt süütama?',
    topics:[{q:'Kui vana see kirik on?',a:'Vanem kui me mõlemad kokku. Isegi vanem kui orel, ja see on vana.'},
      {q:'Kas torni saab minna?',a:'Suvel saab. Trepp on järsk ja tuvid ei ole sõbralikud.'},
      {q:'Kas siin kummitab?',a:'Ainult mina, pärast kella kümmet.'}]},
  librarian:{title:'Raamatukoguhoidja',idle:'stamp',
    lines:['Sss!','Tähtaeg on kolme nädala pärast.','Viivis on kümme senti päevas.','Krimkad on tagumises riiulis.','Lugejakaart, palun.'],
    hello:'Tere. Sosinal, palun.',
    topics:[{q:'Mida soovitate lugeda?',a:'Midagi, mida te ära ei kaota. Eelmine lugeja kaotas kolm.'},
      {q:'Kas siin on arvutid?',a:'On. Neil mängitakse kaarte, aga ametlikult otsitakse infot.'},
      {q:'Kas tähtaega saab pikendada?',a:'Saab, kui keegi teine seda raamatut ei taha. Keegi ei taha.'}]},
  guard:{title:'Muuseumivalvur',idle:'look',
    lines:['Palun mitte puudutada.','Pildistada võib ilma välguta.','Näitus jätkub teisel korrusel.','See on originaal. Ärge hingake peale.','Garderoob on all.'],
    hello:'Tere. Pilet on olemas?',
    topics:[{q:'Mis siin kõige väärtuslikum on?',a:'See, mille juures ma seisan. Sellepärast ma siin seisangi.'},
      {q:'Kaua näitus aega võtab?',a:'Tund, kui lugeda kõiki silte. Kümme minutit, kui mitte.'},
      {q:'Kas teil igav ei ole?',a:'Kolmkümmend aastat sama maal. Iga päev leian sealt midagi uut. Eile leidsin koera.'}]},
  ticket:{title:'Piletimüüja',idle:'type',
    lines:['Pilet, palun.','Algab kümne minuti pärast.','Telefonid hääletuks, palun.','Kohad on numbritega.','Garderoob on tasuta.'],
    hello:'Tere. Mitu piletit?',
    topics:[{q:'Mis täna on?',a:'Kõik on välja müüdud peale selle ühe, mida keegi ei taha. Väga hea, väidetavalt.'},
      {q:'Kas see on hea?',a:'Ma pole näinud. Ma müün pileteid, ma ei vaata.'},
      {q:'Kas see lastele sobib?',a:'Lastele sobib kõik, kus on popkorni.'}]},
  host:{title:'Administraator',idle:'type',
    lines:['Ringid algavad kell kuus.','Saal on täna broneeritud.','Rahvatants on reedeti.','Kontserdile on pileteid veel.','Garderoob on tasuta.'],
    hello:'Tere. Ringi või üritusele?',
    topics:[{q:'Mis ringid teil on?',a:'Rahvatants, keraamika, male ja üks salapärane ring, kuhu käib ainult Ülle.'},
      {q:'Millal järgmine kontsert on?',a:'Laupäeval. Kohalik bänd, kõik kolm laulu.'},
      {q:'Kas saali saab rentida?',a:'Saab. Aga reede õhtul on Ülle rahvatants ja Ülle saali ei loovuta.'}]},
  clerk:{title:'Müüja',idle:'look',
    lines:['Kas saan aidata?','Naelad on tagumises riiulis.','Vestid on proovimiseks.','Garantii on aasta.','Seda ma ei soovitaks.'],
    hello:'Tere. Mida otsite?',
    topics:[{q:'Mis siin kõige parem on?',a:'Kõige kallim. Nii ütles ülemus.'},
      {q:'Kas see on kvaliteetne?',a:'Kvaliteetsem kui eelmine. Eelmine läks katki.'},
      {q:'Kas allahindlust saab?',a:'Saab. Järgmisel aastal.'}]},
  adviser, // B1698: at the Töötukassa
  // The minigame rooms that are businesses too (plugins/maakler, plugins/boutique).
  agent:{title:'Maakler',idle:'type',
    lines:['Asukoht, asukoht, asukoht.','See korter on hubane. Väike.','Vaade on tõesti olemas.','Sissekolimisvalmis! Peaaegu.','Hind on läbiräägitav. Üles.'],
    hello:'Tere! Kas otsite kodu?',
    topics:[{q:'Mis on kõige soodsam pakkumine?',a:'See, mis on lehel kõige all. Põhjusega.'},
      {q:'Kas naabrid on vaiksed?',a:'Väga. Eriti need, kes on suvilas.'},
      {q:'Kas hinnad langevad?',a:'Maaklerid seda sõna ei tea.'}]},
  // B2064: at the reception of Maakler Mõnus.
  frontdesk:{title:'Vastuvõtt',idle:'type',
    lines:['Tere tulemast Mõnusasse!','Maakler ootab akna all.','Kohv on seina ääres, võtke julgelt.','Lepingud käivad klaastoas.','Maketti palun mitte puutuda.'],
    hello:'Tere tulemast! Kas otsite kodu või tulite kohvi jooma?',
    topics:[{q:'Kuidas ma kodu osta saan?',a:'Paberid vormistab maakler ise, tema laud on vasakul suure akna all. Kuulutusi saan ka mina siin näidata.',toward:true},
      {q:'Mis see makett on?',a:'Tallinn meie silmade läbi: kõik on ilus ja miski ei lekita. Kuldse nööpnõela all on nädala kodu.'},
      {q:'Kas kohv on tasuta?',a:'Kohv on. Kodud ei ole. Seda aetakse vahel segi.'}]},
  stylist:{title:'Müüja',idle:'look',
    lines:['See sobib teile väga!','Proovikabiin on vaba.','Must on alati moes.','Seda on ka teist värvi.','Hooaja lõpu allahindlus!'],
    hello:'Tere! Kas saan aidata?',
    topics:[{q:'Kas see sobib mulle?',a:'Kõik sobib, kui seda enesekindlalt kanda. See sobib eriti.'},
      {q:'Mis praegu moes on?',a:'Mis iganes eelmisel aastal polnud. Ja must.'},
      {q:'Kas seda on suuremat numbrit?',a:'Vaatan laost. Laos on ainult väiksemad.'}]},
  sauna:{title:'Saunameister',idle:'wipe',
    lines:['Leil on valmis.','Rätik jääb ümber.','Vihad on ämbris.','Kaks leili ja siis jahtuma.','Kerisele ainult vett, palun.'],
    hello:'Tere. Saunakorda tulite?',
    topics:[{q:'Kui kuum leiliruumis on?',a:'Paras. Kes ütleb, et liiga kuum, pole veel õigel laval istunud.'},
      {q:'Kas vihta saab?',a:'Saab. Kask on värske, mina mitte.'},
      {q:'Kas pärast saab ujuma?',a:'Meri on sealpool. Talvel raiutakse auk, kui keegi viitsib.'}]},
}
// The shops with a room (shop-rules.js) and the place kinds of the map (places.js, tools/pack-places.mjs and the
// station places of tools/stations.mjs).
export const shopRoles={kribu:'cashier',kolde:'cashier',rita:'cashier',purks:'server',kunn:'server',puhvet:'server',
  kringel:'barista',alma:'clerk',raeapteek:'pharmacist',saun:'sauna',
  // B1442: the kinds of the shops from the map (shop-room-rules.js types), whose till is a counter of that id.
  toit:'cashier',kiosk:'cashier',alko:'cashier',loom:'cashier',apteek:'pharmacist',pagar:'barista',riided:'stylist',kingad:'stylist',
  kalts:'stylist',sport:'stylist',ilu:'stylist',elektroonika:'clerk',raud:'clerk',sisustus:'clerk',lilled:'clerk',raamat:'clerk'}
export const placeRoles={majutus:'receptionist',toitlustus:'server',pood:'cashier',apteek:'pharmacist',pank:'teller',post:'postal',
  vald:'official',kool:'secretary',kirik:'verger',raamatukogu:'librarian',muuseum:'guard',kino:'ticket',teater:'ticket',
  kontserdimaja:'ticket',kultuurikeskus:'host',ooklubi:'bartender',[tookassa]:'adviser'}
// An eatery from the map: a café gets a barista, a pub a bartender, the rest someone serving.
export function placeRole(place){
  if(place.shop&&shopRoles[place.shop])return shopRoles[place.shop] // B1442: the shops from the map by their kind
  if(place.kind!=='toitlustus')return placeRoles[place.kind]||'clerk'
  const type=String(place.type||'').toLowerCase(),name=String(place.name||'').toLowerCase()
  if(type==='kohvik'||/kohvik|café|cafe|pagar|kondiit/.test(name))return 'barista'
  if(type==='baar ja pubi'||/pubi|baar|pub\b/.test(name))return 'bartender'
  return 'server'
}
// The room's floor plan for its people: which furniture the staff stands behind, where customers stand or sit.
// Places: the counter of most kinds, the bar of a club, the hall of a cinema or theatre, the rows of a museum or library.
export function placePlan(place){
  const k=place.kind
  if(k==='ooklubi')return 'club'
  if(['kino','teater','kontserdimaja','kultuurikeskus'].includes(k))return 'hall'
  if(k==='muuseum'||k==='raamatukogu')return 'gallery'
  return 'counter'
}

// The clerks of the shops' rooms. Most stand behind the plain counter with a look from the shop's id (shop-art.js);
// the hand-made ones keep the look and the place they had in their own houses.
const made={rita:{look:2,profile:{model:1,hair:3,skin:1},x:.2},puhvet:{look:4,profile:{model:1,hair:2,skin:2},x:-.2},
  raeapteek:{look:1,profile:{model:1,hair:2,skin:0},x:-.4}}
export function clerkOf(id){
  if(made[id])return {...made[id],z:-4.45,a:Math.PI}
  const n=[...id].reduce((a,ch)=>a+ch.charCodeAt(0),0)
  return {look:n%4,profile:{model:n%2,hair:n%5,skin:n%4},x:-.6,z:-4.45,a:Math.PI}
}

// Where the staff stands {x,z,a}, where E opens the talk (a box {x0,x1,z0,z1}, none when the counter's own menu
// offers it), furniture to add {x,z,w,d,h} and the spots for customers {x,z,a,sit?} (sit: how far the body is
// lowered, as in diners-rules.js; a person looks along -sin a, -cos a).
const stand=(x,z,a)=>({x,z,a})
const seat=(x,z,a,sit)=>({x,z,a,sit})
export const plans={
  // The plain place room (places.js): the counter across the back, four tables with benches.
  counter:{staff:stand(1.3,-5.95,Math.PI),talk:{x0:-4,x1:4,z0:-4.3,z1:-2},
    spots:[stand(-1.9,-3.45,0),stand(-1.75,-2.6,-.15),stand(2.6,-3.4,.2),
      // At the tables' benches, as the guests of an eatery sit (diners-rules.js layouts.place).
      ...[-3.7,3.7].flatMap(x=>[seat(x-.42,-2.05,Math.PI,-.35),seat(x+.42,.05,0,-.35),seat(x-.42,1.95,Math.PI,-.35)])]},
  club:{staff:stand(1.2,-6.1,Math.PI),talk:{x0:-3,x1:3,z0:-4.6,z1:-3.2},
    spots:[stand(-1.8,-4.15,0),stand(-.6,-4.1,.1),stand(2.1,-1.5,2.6),stand(-2.4,1.2,-2.2),stand(1.5,2.2,-.5)]},
  hall:{staff:stand(5.95,5.6,R),talk:{x0:3.6,x1:4.8,z0:4.4,z1:6.8},desk:{x:5.05,z:5.6,w:.6,d:1.7,h:1},
    spots:[seat(-3.9,.7,0,-.25),seat(-2.1,-.95,0,-.25),seat(2.5,2.35,0,-.25),seat(3.6,.7,0,-.25),seat(-1.6,4,0,-.25)]},
  gallery:{staff:stand(0,-6.4,Math.PI),talk:{x0:-1.6,x1:1.6,z0:-5.1,z1:-3.7},desk:{x:0,z:-5.6,w:2.4,d:.7,h:.95},
    spots:[stand(1.85,-1.85,-R),stand(-1.85,.9,R),stand(1.85,3.65,-R),stand(-1.85,-1.85,R)]},
}
// The shop rooms: shelves to browse, a queue at the till, the benches of the sauna. Rooms whose guests sit at the
// tables (diners-rules.js) need nobody else.
export const shopSpots={
  kribu:[stand(-3.6,-.15,0),stand(3.6,-.15,0),stand(-3.6,2.65,0),stand(3.6,2.65,0)],
  kolde:[stand(-3.6,-.15,0),stand(3.6,-.15,0),stand(-3.6,2.65,0),stand(3.6,2.65,0)],
  alma:[stand(-3.4,1.75,Math.PI),stand(3.4,1.75,Math.PI),stand(-1.7,-.6,-R)],
  rita:[stand(-3.6,-.25,R),stand(-1.25,1.05,R),stand(-3.6,1.65,R)],
  raeapteek:[stand(3.9,-1.2,-R),stand(-3.9,-1.6,R),stand(-2.35,1.6,R)],
  saun:[seat(-3.6,-1.3,-R,-.35),seat(-3.6,.2,-R,-.35),seat(-3.6,1.9,-R,-.35),seat(-4.3,.9,-R,.1)],
}

// The customers in room `id` at t seconds of the shared clock and the game's minutes: up to three of the spots,
// {spot, seed}. Busy at lunch and after work, nearly empty at night. Each window of 10 minutes is a little out of
// step from room to room.
export const stay=600
export function customers(id,t,minutes,spots,most=3){
  if(!spots?.length)return []
  const home=idOf(id),n=Math.floor((t+home%stay)/stay),seed=hash(home,n)
  const share=Math.min(1,busy(minutes)/.55),count=Math.min(most,spots.length,Math.floor(frac(seed)*(most+1)*share))
  const order=spots.map((s,i)=>[hash(seed,i+1),i]).sort((a,b)=>a[0]-b[0]).map(([,i])=>i)
  return order.slice(0,count).map((spot,k)=>({spot,seed:hash(seed,101+k)%99991}))
}
// What the staff says aloud, every 16 s or so when a player is near: the line, or -1 in a quiet span.
export const every=16,said=4.5
export function chatter(seed,t,lines){
  const k=Math.floor(t/every),into=t-k*every,h=hash(seed,k)
  return h%3!==0&&into>=.5&&into<.5+said?h%lines.length:-1
}

// ---- Šnelli. The hotel Go Hotel Shnelli by Balti jaam (in the game Mine Hotell Snelli, places.json id 246976).
export const snelliId=246976
export const isSnelli=place=>place?.kind==='majutus'&&(place.id===snelliId||/s(h|č)?nelli/i.test(place.name||''))
export const snelli={
  name:'Maie',title:'Maie · administraator',
  // Bubbles over the desk between the tourists' questions.
  lines:['*haigutab*','Jah. Saun on keldris.','Neljas kohv täna.','Tere tulemast… jälle.','*ohkab*'],
  hello:['*haigutab* Tere. Mine Hotell Snelli. Kuidas saan… aidata.','Tere. Kui küsite sauna kohta, siis see on keldris.',
    'Tere-tere. Vabandust, öövahetus läks hommikuvahetuseks üle.'],
  topics:[
    {q:'Kas teil vabu tube on?',a:'*vaatab ekraani kaua* On. Üks. Kolmandal korrusel, aken tiigi poole. Pardid ärkavad kell viis.'},
    {q:'Kus hommikusöök on?',a:'Teisel korrusel, seitsmest kümneni. Kell kümme null üks on see juba ajalugu. Soomlased teavad.'},
    {q:'Kas saun on?',a:'*ohkab* On. Keldris. Jah, ka täna. Ja homme. Seda küsitakse minult umbes sada korda päevas.'},
    {q:'Mida siin lähedal teha saab?',a:'Šnelli tiik on üle tee, talvel jääkeegel. Balti jaama turg on kõrval. Vanalinn on mäest üles.'},
    {q:'Miks te nii väsinud olete?',a:'Öövahetus. Ja siis hommikuvahetus. Kolleeg läks Soome tööle. Kuulsin, et seal küsitakse vähem.'},
    {q:'Kas wifi on tasuta?',a:'On. Parool on kaardi peal. Ei, mitte sellel. Jah, sellel. Ei, see on menüü.'},
  ],
  bye:'Aitäh, head aega!',
  // The Finnish tourists' silly questions in Finnish or Finnish-flavoured Estonian, and her weary answer.
  tourists:[
    ['Missä on sauna?','*ohkab* Keldris. Saun on keldris. Nagu eile.'],
    ['Onko täällä poroja?','Põhjapõtru meil ei ole. Pardid on tiigil.'],
    ['Paljonko kello on Suomessa?','Sama palju. Ikka sama palju.'],
    ['Missä on laiva? Me tultiin laivalla!','Sadam on sinnapoole. Laev hotelli ette ei tule.'],
    ['Saako täältä salmiakkia?','Ei saa. Aga kilu saab. Kilu on peaaegu sama. Ei ole.'],
    ['Onko tämä Tallinna vai Tukholma?','Tallinn. Teie olete siin. Punane täpp.'],
    ['Voiko saunassa olla kolme tuntia?','Võib. Palun ainult mitte laulda kell neli öösel.'],
    ['Miksi kaikki puhuu viroa?','*ohkab sügavalt* Sest see on Eesti.'],
    ['Kas sauna on soe? Onko lämmin?','On soe. Ta on alati soe. *ohkab*'],
    ['Missä on vanha kaupunki?','Mäest üles. Seal, kus kõik teised soomlased.'],
  ],
}
// How many Finns stand in the lobby (one to three) and which of them asks what: every 14 s, two times in three, one
// asks (3.8 s), then she answers (4 s). {who, line, phase: 'ask'|'answer'|''}.
export const round=14
export function tourists(t){return 1+hash(idOf('snelli'),Math.floor(t/stay))%3}
// out: an object to fill instead of a new one, for every frame.
const asker=idOf('snelli-ask')
export function exchange(t,count,out={}){
  const k=Math.floor(t/round),into=t-k*round,h=hash(asker,k)
  if(h%3===0||count<1){out.who=out.line=-1;out.phase='';return out}
  out.who=(h>>>3)%count;out.line=(h>>>7)%snelli.tourists.length
  out.phase=into>=.5&&into<4.3?'ask':into>=4.8&&into<8.8?'answer':''
  return out
}
// The Finns stand at the desk and by the lobby's table with their suitcases.
export const lobby=[stand(.35,-3.45,0),stand(2.35,-3.35,-.25),stand(-1.2,-2.9,.35)]

// ---- B1788: about one in five of the staff (always the same person, by the room's id) has the long blank stare.
// Greeted, they look at the player without a blink for a while, then answer short and flat; the talk goes on as
// usual, and what is sold is sold as before. Each greeting picks one of a few ways: a stare, a sigh, a glance at the
// phone or a shrug. Grown-ups at work; the words are made up.
export const zoomer=id=>hash(idOf(id),1788)%5===0
export const deadpan={stare:2.4,kinds:['stare','sigh','phone','shrug'],
  replies:{stare:['…mhm.','Okei.','Ma lihtsalt töötan siin.','Jah?'],
    sigh:['*ohkab* …jah?','*ohkab* Mhm.','*ohkab sügavalt* Mida.'],
    phone:['*vaatab telefoni* …mis?','*ei tõsta pilku telefonist* Okei.','*keerab telefoni ümber* Jah.'],
    shrug:['*kehitab õlgu* Mhm.','*kehitab õlgu* Vist on.','*kehitab õlgu* Okei, lihtsalt ütle.']},
  lines:['Mhm.','…','*vaatab telefoni*','*ohkab*','Okei.','Vahetus lõpeb kell kuus.','See ei ole minu probleem.']}
// The n-th greeting of this person: how they react and what they say after the stare.
export function reaction(seed,n){
  const h=hash(seed,n+7),kind=deadpan.kinds[h%deadpan.kinds.length],list=deadpan.replies[kind]
  return {kind,text:list[(h>>>3)%list.length]}
}
