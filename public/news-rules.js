// B1520: Tõuksi Tõde, the phone's made-up city paper (news.js, server/news.mjs). The server writes a story only
// for something it saw itself (a robbery it settled, a knockout it judged, the shoplifter handed over at a station,
// a math round it scored…), with the name the server already shows for that player. Between stories, made-up
// filler about the game world keeps the paper going. No real person, brand, party or outlet; the shops, banks,
// cars and parties come from parody-names.js. Pure rules for the server, the phone app and the tests.
import {parties,shops,banks,cars,pensions,agency} from './parody-names.js'
import {thief} from './thief-rules.js'
import {boss} from './seaboss-rules.js'
import {show,crew} from './tv-rules.js'

export const paper={name:'Tõuksi Tõde',motto:'Kajakas nägi, meie kirjutasime'}
// keep: items in the ring. window: the per-player span; perPlayer: different stories a player may get in it;
// again: a repeat of the same story is merged into one item, at most this often. filler: a world story at most
// this often, and only when nothing else came for quiet. headline/body: lengths in code points.
export const news={keep:100,window:600e3,perPlayer:3,again:30e3,filler:300e3,quiet:240e3,headline:120,body:220,rich:2000}

// The name the server shows for a player, as a story may print it: no control or format characters, single
// spaces, at most 16 code points (server/state.mjs playerName), and no angle brackets.
export const newsName=s=>typeof s==='string'?[...s.replace(/\p{C}/gu,'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim()].slice(0,16).join('').trim():''
const cut=(s,n)=>{const c=[...String(s).replace(/\s+/g,' ').trim()];return c.length>n?c.slice(0,n-1).join('').trimEnd()+'…':c.join('')}

// The section shown above a story.
export const sections={rob:'Krimi',ko:'Krimi',thief:'Krimi',escape:'Krimi',diamond:'Krimi',math:'Mõistus',vote:'Poliitika',bill:'Poliitika',
  sea:'Meri',build:'Kodu',rich:'Raha',debt:'Raha',tv:'Teler',alarm:'Linn',kilekott:'Linn',world:'Linn',
  sead:'Maa',rebane:'Maa',vargus:'Krimi',bourse:'Börs',peletus:'Maa',talgud:'Maa',poria:'Maa',climate:'Ilm',money:'Raha',pank:'Raha',lepingud:'Raha',kulud:'Raha'}
const euros=n=>n.toLocaleString('et-EE').replace(/\s/g,' ')+' €'

// The stories. o: what the server saw (names already cleaned), n: which time this player did it in the window.
// Names stay in the nominative (Estonian names cannot be inflected safely), so they stand after a colon or as a
// subject. Each list gives a [headline, body] for every case; who: the names the story needs, anon: it names nobody.
export const stories={
  rob:{who:['by','on'],
    fresh:[
      o=>o.n>=200?['SUURRÖÖV! '+o.by+' lahkus saagiga '+euros(o.n),'Kannatanu '+o.on+' kinnitas Tõuksi Tõele, et raha oli „peaaegu säästudeks mõeldud”. Politsei soovitab kanda rahakotti sokis.']:
        o.n>0?['Rööv keset tänavat: '+o.by+' napsas '+euros(o.n),'Kannatanu '+o.on+' lubas edaspidi kõndida ainult kõnnitee keskel ja kahe käega taskus.']:
        ['Tänavarööv! Kahtlusalune '+o.by+', kannatanu '+o.on,'Kui palju raha kadus, ei osanud keegi öelda. Kajakas, kes kõike pealt nägi, keeldus kommenteerimast.'],
      o=>['Taskud tühjaks! '+o.by+' röövis linlast nimega '+o.on,o.n>0?'Saak: '+euros(o.n)+'. Pealtnägijad kirjeldavad röövlit kui „väga kiiret ja natuke uhket”.':'Pealtnägijad kirjeldavad röövlit kui „väga kiiret ja natuke uhket”.']
    ],
    again:[(o,n)=>[o.by+' röövis jälle! Juba '+n+'. kord kümne minutiga','Viimati jäi ilma '+o.on+'. Linlased hoiavad rahakotte nüüd kahe käega.']]
  },
  ko:{who:['by','on'],
    fresh:[
      o=>['Nokaut! '+o.by+' võitis tänavaduelli, '+o.on+' vaatab nüüd tähti','Pealtnägija sõnul oli löök „nagu tramm, aga kiirem”.'],
      o=>['Tänavakaklus: '+o.by+' 1, '+o.on+' 0','Kohtunikku polnud, aga pingil istunud pensionär luges kümneni ja kuulutas võitja välja.']
    ],
    again:[(o,n)=>[o.by+' jagab jälle nokauteid: '+n+' kümne minutiga','Viimati kukkus '+o.on+'. Kiirabi palub vahepeal teed anda.']]
  },
  thief:{who:['by'],
    fresh:[
      o=>[thief.name+' trellide taga! Kangelane: '+o.by,'Pelgulinna nurgapoe müüja teatas, et kommiriiul hingab taas vabalt. Kangelane keeldus autogrammidest.'],
      o=>['Pelgulinna poevaras tabatud, politseisse viis ta '+o.by,thief.name+' lubas kongis uue albumi kirjutada. Pealkiri: „Lutt ja trellid”.']
    ],
    again:[(o,n)=>['Jälle '+o.by+'! '+thief.name+' on politseis juba '+n+'. korda','Pelgulinna nurgapood kaalub kangelasele tasuta piima pakkumist.']]
  },
  escape:{who:[],
    fresh:[o=>[thief.name+' lipsas jälle minema',o.by?'Kinnipidaja '+o.by+' ütles, et vaatas ainult hetkeks telefoni.':'Pelgulinna poepidaja on jälle valvel ja kommiriiul lukus.']],
    again:[o=>[thief.name+' lipsas jälle minema','Politsei soovitab: hoidke poevargast kõvemini kinni.']]
  },
  diamond:{who:['by','on'],
    fresh:[
      o=>['Teemandirööv galeriis! Süüdlased: '+o.by+' ja '+o.on,'Rubiin, safiir ja teemant kadusid vähem kui poolteise minutiga. Valvur oli parajasti lõunal.'],
      o=>['Galerii jäi kividest ilma: tööd tegid '+o.by+' ja '+o.on,'Muuseumi juhataja lubab uued kivid tellida ja seekord need liimiga kinnitada.']
    ],
    again:[(o,n)=>['Jälle teemandid läinud! '+o.by+' ja '+o.on+' tegid seda '+n+'. korda','Galerii kaalub uksele kella panemist.']]
  },
  math:{who:['by'],
    fresh:[o=>['Peastarvutuse uus tipp: '+o.by+', '+o.score+' punkti','Matemaatikaõpetajad üle linna pühivad rõõmupisaraid. Kalkulaatorimüüjad on mures.']],
    again:[(o,n)=>[o.by+' parandas jälle peastarvutuse tippu: '+o.score+' punkti','Konkurendid kahtlustavad, et tal on peas kalkulaator. Tema ise ütleb, et see on lihtsalt müts.']]
  },
  vote:{who:[],anon:true, // a party wins, no player
    fresh:[o=>o.party?['Valimised läbi: võitis '+o.party+'!','Kaotajad lubasid järgmisel nädalal jagada rohkem voldikuid ja vähem lubadusi.']:
      ['Valimistel ei hääletanud keegi','Linn jääb nädalaks ilma uue otsuseta. Valimiskast ütles, et tal oli igav.']],
    again:[o=>['Valimised läbi','Tulemus on Valimiste äpis.']]
  },
  // B1503: an MP or minister voted on the game day's bill (friends-rules.js); friend: a made-up friend it pleased.
  bill:{who:['by'],
    fresh:[
      o=>['Riigikogu: '+o.by+' hääletas eelnõu „'+o.title+'“ '+(o.yes?'poolt':'vastu'),o.friend?'Kuluaarides naeratas laialt '+o.friend+'. Juhus, kinnitavad kõik osapooled.':'Kuluaarides on vaikne. Keegi ei saanud ümbrikut, räägivad kajakad.'],
      o=>['Eelnõu „'+o.title+'“: '+o.by+' ütles '+(o.yes?'jah':'ei'),o.friend?'Sõber '+o.friend+' saatis kohe lilled. Lillepoe sõnul „täiesti tavaline neljapäev”.':'Lobistid lahkusid saalist pahaselt ja unustasid vihmavarjud.']
    ],
    again:[o=>['Riigikogu hääletas jälle: '+o.by,'Eelnõu „'+o.title+'“ sai hääle '+(o.yes?'poolt':'vastu')+'. Kohvik on kuluaarides avatud.']]
  },
  sea:{who:[],
    fresh:[o=>o.caught?[boss.short+' taas trellide taga!',(o.crew>0?'Merekarvast piraati taltsutas '+o.crew+(o.crew===1?' meremees':' meremeest'):'Merekarvane piraat on tabatud')+(o.by?', kõige rohkem pauke andis '+o.by+'.':'.')]:
      [boss.short+' põgenes jälle','Aegna saarevangla valvurid lubavad järgmiseks korraks osta suurema kassiliiva.']],
    again:[o=>[boss.short+' jälle uudistes','Lahel oli jälle palju kära.']]
  },
  build:{who:['by'],
    fresh:[o=>['Rapla sai uue maja! Ehitaja: '+o.by,'Naabrid kinnitavad, et kirvekolin on lõpuks vaibunud. Soolaleiba oodatakse laupäeval.']],
    again:[(o,n)=>[o.by+' ehitas jälle maja','Ehitaja sõnul oli see '+n+'. maja ja „iga järgmine läheb kiiremini”.']]
  },
  // B1514: an interview at the Tervisekassa door that the server let air (server/tv.mjs).
  tv:{who:['by'],
    fresh:[
      o=>['Teler: '+o.by+' andis saatele „'+show.name+'“ intervjuu mulliveekraanidest','Saade on eetris '+show.air+'. Reporter '+crew.reporter.name+' lubab mullid üles leida, maksku mis maksab.'],
      o=>[o.by+' rääkis saate „'+show.name+'“ kaamera ees mullidest','Lugu Tervisekassa ukse eest on eetris '+show.air+'. Mulliveekraane ei leitud ka seekord.']
    ],
    again:[(o,n)=>[o.by+' jälle telekas! Intervjuu saatele „'+show.name+'“ juba '+n+'. korda',crew.reporter.name+' kaalub talle oma saadet.']]
  },
  // B913: somebody brought the paper a plastic bag (server/kilekott.mjs), once a player.
  kilekott:{who:['by'],
    fresh:[
      o=>['Pink on olemas ainult paberil! Arve tõi toimetusse '+o.by,'Avamisele kulus 12 meetrit linti ja tort 40 inimesele. Pinke osteti 0 tükki. Arve on igaks juhuks kahes eksemplaris.'],
      o=>[o.by+' leidis kilekotist linna kõige kallima pingi','Abilinnapea Velmar Pidulint: „Pink on lihtsalt väga tagasihoidlik.” Tunni pärast oli pink kohal.']
    ],
    again:[o=>['Pink on ikka alles, teatab '+o.by,'Istuda saab. Tort on otsas.']]
  },
  // B1525: the city-wide alert (alarm-rules.js) that the player's wild deed set off.
  alarm:{who:['by'],
    fresh:[
      o=>['Sireenid üle linna! '+agency.name+' hoiatas kõiki: '+o.by,'Hädaohuteade jõudis igasse telefoni. Kajakad tõusid lendu, pensionär pingil ei liigutanud kulmugi.'],
      o=>['Linn ärkas sireeni peale, süüdi on '+o.by,agency.name+' palus kodanikel jääda rahulikuks. Enamik jäi, mõni peitis tõuksi kappi.']
    ],
    again:[(o,n)=>['Jälle sireenid! '+o.by+' ajas linna ärevile juba '+n+'. korda',agency.name+' kaalub tema nime lisamist sireeni tekstile.']]
  },
  // B1596: Võlakotkas OÜ's Inkasso-Ilmar caught an overdue debtor (server/money.mjs dun), once a loan.
  debt:{who:['by'],
    fresh:[
      o=>['Inkasso tänaval! Võlakotkas OÜ jõudis järele: '+o.by,'Inkasso-Ilmar võttis kaasa '+euros(o.n)+' ja jättis visiitkaardi. „Meil on alati aega,” ütles ta viisakalt.'],
      o=>['Laenu tähtaeg möödas, Ilmar kohal: '+o.by,'Pealtnägijate sõnul oli vestlus lühike ja väga viisakas. Rahakott jäi '+euros(o.n)+' võrra kergemaks.']
    ],
    again:[(o,n)=>['Võlakotkas OÜ jälle väljas: '+o.by,'Inkasso-Ilmar tervitas vana tuttavat juba '+n+'. korda. Ta kaalub sõbrakaardi väljastamist.']]
  },
  // B1727: a player set the season or the weather of all Estonia at a weather station (server/msg/climate.mjs): title is
  // what was set (talv, vihm …), place the station.
  climate:{who:['by'],
    fresh:[
      o=>o.season?['Keset aastat käes '+o.title+'! Süüdi on '+o.by,o.by+' keeras '+(o.place?o.place+' ':'')+'ilmajaamas aastaaja ümber. Keskkonnaagentuur palub kõigil riided vastavalt vahetada.']:
        ['Ilmajaam teatab: '+o.title+' terves Eestis. Tellis '+o.by,(o.place?o.place+' ilmajaama':'Ilmajaama')+' andur näitas raha ja ilm tuli. Sünoptikud vaatavad seda kulm kortsus.'],
      o=>o.season?['Aastaaeg vahetus kassaaparaadi kõlinal: '+o.title,'Selle eest maksis '+o.by+'. Puud ja lumi said teate hiljem, nagu ikka.']:
        [o.by+' tellis Eestile ilma: '+o.title,'Ilmateenistus kinnitab, et sellist teenust neil ametlikult ei ole. Ilm tuli ikkagi.']
    ],
    again:[(o,n)=>[o.by+' mängib jälle ilmaga: '+o.title,'Juba '+n+'. tellimus. Sünoptikud kaaluvad talle oma ilmakaardi andmist.']]
  },
  // B1565: Lapitalu's countryside (farm-events-rules.js): the boars, the fox, a potato thief, the boars chased off, talgud
  // and PÕRIA's money, all judged by the server.
  sead:{who:['by'],
    fresh:[
      o=>['Metssead öises Lapitalus! Kannatanu: '+o.by,'Kartulipeenrad on läbi tuhnitud. Sead lahkusid metsa enne koitu ja jätsid maha ainult jäljed ja hea tuju.'],
      o=>['Seakari pidas Lapitalus kartulipidu, peremees '+o.by+' magas','Kohalik jahimees soovitab elektrikarjust. Sead soovitavad rohkem kartuleid.']
    ],
    again:[(o,n)=>['Jälle metssead! '+o.by+' kaotas kartuleid juba '+n+'. korda','Sead on Lapitalu kandis nüüd püsikliendid.']]
  },
  rebane:{who:['by'],
    fresh:[
      o=>['Rebane kanalas! '+o.by+' jäi hommikustest munadest ilma',o.n>0?'Kadunud on '+o.n+' muna. Kanad on terved ja nõuavad uut ust.':'Kanad on terved ja nõuavad uut ust.'],
      o=>['Lapitalu rebane tegi jälle hommikusöögi: kannatanu '+o.by,'Rebane ei kahjustanud ühtegi kana. Munade kohta ta kommentaari ei andnud.']
    ],
    again:[(o,n)=>['Rebane käis jälle: '+o.by+' kaotas mune '+n+'. korda','Kanad kaaluvad öise valve palkamist.']]
  },
  vargus:{who:['by','on'],
    fresh:[
      o=>['Kartulivargus Lapitalus! Kahtlusalune '+o.by+', kannatanu '+o.on,'Pealtnägija sõnul läks varas minema „kott seljas ja nägu süütu”. Politsei uurib kartuleid.'],
      o=>['Peenrarööv: '+o.by+' korjas võõra saagi, omanik '+o.on+' on nördinud','Kohalik vanaema lubas kartulid ära tunda igal pool.']
    ],
    again:[(o,n)=>[o.by+' varastas jälle kartuleid, juba '+n+'. korda','Viimati jäi saagist osaliselt ilma '+o.on+'. Külarahvas hoiab peenardel silma peal.']]
  },
  peletus:{who:['by','on'],
    fresh:[o=>['Naabriabi: '+o.by+' peletas metssead Lapitalust minema','Kartulid jäid terveks, peenra omanik '+o.on+' saab rahulikult magada. Sead läksid metsa solvunult.']],
    again:[(o,n)=>[o.by+' ajas metssead jälle minema, juba '+n+'. korda','Metssead peavad teda nüüd kohalikuks vaenlaseks number üks. '+o.on+' on tänulik.']]
  },
  talgud:{who:['by','on'],
    fresh:[o=>['Talgud Lapitalus! Heina ja kartulitega olid ametis '+o.by+' ja '+o.on,'Koos tehtud töö edeneb kiiremini ja saaki tuli rohkem. Supp oli ka hea.']],
    again:[(o,n)=>['Jälle talgud Lapitalus: '+o.by+' ja '+o.on,'Naabrid kinnitavad, et koos rabada on lõbusam kui üksi.']]
  },
  poria:{who:['by'],
    fresh:[
      o=>['PÕRIA maksis! '+o.by+' sai toetust'+(o.n>0?' '+euros(o.n):''),'Ametkonna esindaja sõnul jõudis raha kohale „kunagi”, täpselt nagu lubatud.'],
      o=>['Ime maal: PÕRIA taotlus läks läbi, rõõmus on '+o.by,'Taotlusel küsiti lehma välisreiside kohta. Vastus oli ilmselt õige.']
    ],
    again:[(o,n)=>['PÕRIA maksis jälle: '+o.by+' sai toetust '+n+'. korda','Teised talunikud uurivad, kuidas lehma välismaale saata.']]
  },
  // B2035: the Börs (server/market.mjs), whose stories and price moves come ready.
  bourse:{who:[],anon:true,
    fresh:[o=>[String(o.headline||'Börs'),String(o.text||'Maaklerid vaatavad numbreid.')]],
    again:[o=>[String(o.headline||'Börs'),String(o.text||'Maaklerid vaatavad numbreid.')]]
  },
  // B2252: the weekly economy page is out (server/economy-page.mjs): title is its headline.
  money:{who:[],anon:true,
    fresh:[o=>['Majandusleht ilmus: '+(o.title||'nädala raha'),'Loe seda Uudiste äpis lehelt „Majandusleht“. Kellegi rahakotti seal ei näidata.']],
    again:[o=>['Majandusleht ilmus: '+(o.title||'nädala raha'),'Loe seda Uudiste äpis lehelt „Majandusleht“.']]
  },
  pank:{who:[],anon:true, // B2247: new terms of the banks: told, and begun
    fresh:[o=>o.begun?['Pankade uued intressid kehtivad','Vanad hoiused lõpevad vanadel tingimustel. Tabel on telefoni äpis Pank.']:
      ['Pangad muudavad intresse'+(o.day?' alates '+o.day:''),'Ka aktsiate dividendid muutuvad. Enne seda tehtud hoiused lõpevad vanadel tingimustel. Tabel on telefoni äpis Pank.']],
    again:[o=>['Pangad räägivad ikka veel intressidest','Tabel on telefoni äpis Pank.']]
  },
  lepingud:{who:[],anon:true, // B2248: new terms of insured shops and friends in the Riigikogu: told, and begun
    fresh:[o=>o.begun?['Poodide kindlustuse uued tingimused kehtivad','Enne seda tehtud lepingud lõpevad vanadel tingimustel. Uued on telefoni äpis Kindlustus.']:
      ['Poodide kindlustus muutub'+(o.day?' alates '+o.day:''),'Iga järgmine pood maksab vähem ja mõni omanik tahab kindlustajat vahel ise näha. Muutub ka sõprade tänu Riigikogus. Loe äppidest Kindlustus ja Sõbrad.']],
    again:[o=>['Kindlustuse tingimused muutuvad','Loe telefoni äpist Kindlustus.']]
  },
  kulud:{who:[],anon:true, // B2254: what owning things costs: told, and begun
    fresh:[o=>o.begun?['Asjade omamine maksab nüüd ka midagi','Kodul on kommunaalkulud ja sõidukil hooldus, iga mängitud mängupäeva eest. Kui sa ei mängi, ei maksa sa midagi. Kõik on telefoni äpis Kulud.']:
      ['Kodud ja sõidukid hakkavad midagi maksma'+(o.day?' alates '+o.day:''),'Mida kallim asi, seda suurem kulu. Eemal oldud aja eest ei maksa keegi. Oma summad näed juba praegu telefoni äpis Kulud.']],
    again:[o=>['Kodudel ja sõidukitel on nüüd püsikulud','Oma summad näed telefoni äpis Kulud.']]
  },
  rich:{who:['by'],
    fresh:[o=>['Linna rikkaim on nüüd '+o.by,banks.kalev+' pakkus kohe kuldset pangakaarti ja tasuta kringlit. Kringel oli eile tehtud.']],
    again:[o=>[o.by+' on jälle linna rikkaim','Konkurendid lubavad rohkem tööd teha. Või rohkem röövida.']]
  }
}

// World filler: [section, headline, body]. Made-up news about the game world; the shops, banks, cars and parties
// are the game's parody names.
const party=id=>parties.find(q=>q.id===id)?.name||parties[0].name
export const filler=[
  ['Linn','Kajakas varastas Kalamajas tšebureki otse käest','Tunnistaja: „Ta vaatas mulle silma ja ei kahetsenud midagi.”'],
  ['Linn','Pensionär pingil: „Vanasti olid tõuksid aeglasemad”','Pensionär istub samal pingil juba aastaid ja lubab istuda veel kaua.'],
  ['Liiklus','Tramm seisis Viru ringil viis minutit: rööbastel puhkas tuvi','Tuvi ütles, et ta oli esimene.'],
  ['Ilm','Homme sajab lund, vihma ja natuke ka kringleid',shops.kringel+' eitab igasugust seost.'],
  ['Liiklus','Pärnu maanteel ummik: põhjus on '+shops.part+' uus friikartul','Järjekord ulatus kolme ristmikuni ja ühe kajakani.'],
  ['Poliitika',party('seapraad')+' lubab igale linlasele tasuta seapraadi','Taimetoitlased lubavad vastu tulla hapukapsaga.'],
  ['Poliitika',party('kass')+': kassid peavad saama hääleõiguse','Partei esimees nurrus nõustuvalt ja läks magama.'],
  ['Poliitika',party('tousk')+' nõuab tõukslastele oma sõidurada ka trepil','Trepid ei olnud kommenteerimiseks kättesaadavad.'],
  ['Poliitika',party('ratas')+' korraldas meeleavalduse, aga kõik sõitsid mööda','Korraldajad loevad seda siiski õnnestumiseks: liiklus oli sujuv.'],
  ['Meri','Aegna saarevangla: '+boss.short+' sõi jälle valvuri võileiva','Valvur lubab edaspidi võtta kaasa kaks võileiba.'],
  ['Krimi','Politsei: '+thief.name+' nähti poe juures uue lutiga','Lutt oli kuldne. Kust see pärit on, uuritakse.'],
  ['Krimi','Jõugusõda lõppes rahuga: keegi ei teadnud, kelle kord on poodi minna','Läbirääkimised jätkuvad homme kell kaks.'],
  ['Liiklus','Kolonn sõitis Toompeale: viis musta autot ja üks kogemata kaasa sattunud '+cars.Car,cars.Car+' juht ütles, et tal oli lihtsalt sama tee.'],
  ['Krimi','Politsei jälitas tõukslast poolteist tundi','Tõukslane tegi vahepeal ka kohvipausi. Politsei ootas viisakalt.'],
  ['Linn','Uuring: üheksa kajakat kümnest soovitab '+shops.raim,'Kümnes kajakas oli parajasti suu täis.'],
  ['Ilm','Tuul on nii tugev, et tõuksid sõidavad ise','Linnavalitsus palub tõukse mitte ootamatult lahti lasta.'],
  ['Meri','Sadamas nähti laeva, mis oli suurem kui linn. Ekspert: „See oli pilv.”','Pilv sõitis edasi Soome poole.'],
  ['Raha',banks.toomas+' kinnitab: hoiused on turvalised','Võti on igaks juhuks vaiba all.'],
  ['Linn','Kalamaja hipster leidis kohviku, millest keegi ei tea','Nüüd teavad kõik ja kohvik on täis.'],
  ['Söök',shops.soorik+' tähistas tuhandendat sõõrikut','Pidu jäi lühikeseks: 999 sõõrikut söödi ära juba enne.'],
  ['Liiklus','Bussijuht ootas peatuses viis sekundit kauem ja reisijad ehmusid','Liikluseksperdi sõnul on tegu sel aastal juba teise juhtumiga.'],
  ['Liiklus','Valgusfoor Kristiine ristmikul mõtles hetkeks järele','Nüüd põleb tal korraga roheline ja natuke kollane.'],
  ['Ilm','Päike tuli välja, vaatas ringi ja läks tagasi','Järgmine külaskäik on lubatud märtsis.'],
  ['Linn','Pensionär pingil andis kajakatele nimed','Kõigi nimi on Raivo. Raivod ise on rahul.'],
  ['Krimi','Toompeal kadus jälle tõuks, kahtlustatakse tuult','Tuul eitab ja on kadunud.'],
  ['Söök',shops.putka+': uus tšeburek vajab oma parkimiskohta','Esimesed kliendid sõid seda kolmekesi.'],
  ['Teadus','Teadlased: lörts on tegelikult jäätis, mis andis alla','Uuringut rahastas jäätiseputka, mis on talvel kinni.'],
  ['Linn','Linnahalli juures müüakse merevaadet, hind on üks kajakas','Müüja jäi ilma kaubata: kajakas lendas ära.'],
  ['Linn','Kesklinnas tekkis järjekord ja keegi ei tea, milleks','Igaks juhuks seisavad kõik ikka.'],
  ['Sport',cars.Moto+' rekord: Piritalt Kalamajja kolme minutiga','Sõitja ütles, et ummikut ta ei märganudki.'],
  ['Krimi','Tõuksivargusi on vähem: kõik tõuksid on juba varastatud','Politsei peab seda omamoodi edusammuks.'],
  ['Linn','Trammipeatuses vaidlesid kaks tuvi, kumb on vanem','Vaidluse võitis kolmas tuvi.'],
  ['Raha',banks.veski+': laenu antakse ainult tuulise ilmaga','Täna on tuul, nii et järjekord on pikk.'],
  ['Ilm','Jõuluvana nähti tõuksiga: põhjapõdrad on streigil','Põhjapõdrad nõuavad rohkem samblikku ja vähem korstnaid.'],
  ['Raha',pensions.kiik+' investeerib kiiktoolidesse','Tootlus käib edasi-tagasi, aga fond on rahul.'],
  ['Söök',shops.kunn+' lubab burgerit, mis ei kuku laiali','Tõotust kontrollitakse homme kell 12. Kaasa võtta salvrätik.'],
  ['Liiklus','Lumesahk ajas Lasnamäel tänavat taga, aga tänav pääses','Sahajuht lubab homme uuesti proovida.'],
  ['Linn','Kalamaja kassid valisid endale linnapea','Linnapea magab ja võtab vastu ainult krõbuskitega.'],
  // B1196: the street events (street-events-rules.js kinds[].line), now and then in the paper too.
  ['Linn','Tänavamuusik mängib „Mu isamaa armas“ lõõtsal, väike rahvas koguneb','Kübarasse kogunes kaks eurot, üks nööp ja trammipilet.'],
  ['Söök','Jäätiseauto peatus, järjekord tekkis kohe','Müüja sõnul ostetakse jäätist ka lörtsiga. „Eriti lörtsiga.”'],
  ['Linn','Kolimisauto seisab sõidurajal, kaks meest tassivad diivanit','Diivan ei mahtunud uksest sisse. Nüüd proovitakse aknast.'],
  ['Linn','Koer Muri pääses rihma otsast, peremees jookseb järele','Muri oli kogu aeg kahe meetri kaugusel ja väga rahul.'],
  ['Liiklus','Veetoru purunes, tänaval on lomp ja veevärgi mehed kaevavad','Kohalikud pardid kolisid juba sisse.'],
  ['Kultuur','Võttegrupp filmib, silt ütleb „Vaikust! Võte käib“','Režissöör palus kajakatel vaiksemalt karjuda. Kajakad keeldusid.']
]

// The next filler: a shuffled pass through the pool, so nothing repeats before all have come (deck: kept between calls).
export function nextFiller(deck,rand=Math.random){
  if(!deck.length){
    const order=filler.map((_,i)=>i)
    for(let i=order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
    deck.push(...order)
  }
  const [section,headline,body]=filler[deck.shift()]
  return {kind:'world',section,headline:cut(headline,news.headline),body:cut(body,news.body)}
}

// A story for kind from what the server saw, or null when it has no story or misses a name it needs.
// n: the how-many-th time in the window (1 the first time, then the merged repeat).
export function write(kind,o={},n=1,rand=Math.random){
  const s=Object.hasOwn(stories,kind)&&stories[kind]
  if(!s)return null
  const clean={...o}
  for(const k of ['by','on'])clean[k]=s.anon?'':newsName(o[k])
  if(s.who.some(k=>!clean[k]))return null
  clean.n=Number.isSafeInteger(o.n)&&o.n>0?o.n:0
  clean.score=Number.isSafeInteger(o.score)?o.score:0
  clean.crew=Number.isSafeInteger(o.crew)?o.crew:0
  clean.party=typeof o.party==='string'?cut(o.party,40):''
  clean.title=typeof o.title==='string'?cut(o.title,60):''
  clean.friend=typeof o.friend==='string'?cut(o.friend,30):''
  clean.yes=o.yes===true
  clean.place=typeof o.place==='string'?cut(o.place,40):'' // B1727
  clean.season=o.season===true
  const list=n>1?s.again:s.fresh,[headline,body]=list[Math.floor(rand()*list.length)%list.length](clean,n)
  return {kind,section:sections[kind],headline:cut(headline,news.headline),body:cut(body,news.body),who:clean.by||undefined}
}

// "5 min tagasi" for a story's time.
export function ago(at,now){
  const s=Math.max(0,now-at)/1000
  if(s<60)return 'äsja'
  if(s<3600)return Math.floor(s/60)+' min tagasi'
  if(s<86400)return Math.floor(s/3600)+' h tagasi'
  return Math.floor(s/86400)+' p tagasi'
}
// How many stories are newer than the last one seen (ids only grow; a fresh server database starts again).
export function unseen(items,seen){
  const top=items.reduce((m,i)=>Math.max(m,i.id),0)
  if(seen>top)return {count:0,seen:top}
  return {count:items.filter(i=>i.id>seen).length,seen}
}
