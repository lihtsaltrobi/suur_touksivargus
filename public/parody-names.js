// B909: one list of the game's made-up business and model names, so no real brand
// shows on a sign, a prompt or a panel. Every name is a playful Estonian parody that
// copies no trademark. Bolt keeps its real name for now (the crew's choice), and so does the Varbola village
// shop that Karl asked for after his own photos (B1402), and the plainly named roadside café at Vaimõisa (B1403).
// B1414: a landmark building keeps its own name on its sign (Kristiine keskus); the shops inside get made-up ones.
// B1473: so does Raeapteek, a historic place more than a brand.
import {table} from './car-types.js'
export const keep=['Bolt','Meie Toidukaubad','Puhvet 24h','Kristiine keskus','Viru keskus','Raeapteek','Kolu kõrts','Lau külapood']
// Banks (bank-rules.js ids).
export const banks={kalev:'Kalevipoja Pank',toomas:'Vana Toomase Hoius',veski:'Tuuleveski Krediit'}
// Car makes by vehicle type, shown with the drive prompt (rides.js). B1904: rob chose these, two real words each, as in Põrsas Tšilli; the
// types and files keep their first names (Aukude, Tosla, Hiiluks …).
export const cars={...table(c=>c.make),Van:'Pakipunn',Moto:'Pirita Pörr',Sidecar:'Urraal M-66',Bike:'Vändakas',Cargo:'Kastikunn',Quad:'Mättahüppaja',Skate:'Krõbin',Solo:'Üksratas',
  Truck:'Koormakaru',Rig:'Maanteemammut',Timber:'Palgipõder',BinLorry:'Neelaja N3',Bus:'Linnaliini Lohv',Troll:'Sarviline Sõõr',Dozer:'Mullamutt D6',Tank:'Kilpkonn KK-1',Tractor:'Vagur V-85'}
// Shops and eateries (shop-rules.js ids).
export const shops={kribu:'Kalamaja Kribu-Krabu',purks:'Purksikunn',part:'Pardiburger',alma:'Alma äri',kunn:'Burgerikunn',putka:'Tšeburekiputka',
  kringel:'Kringliklubi',raim:'Räimeraudtee',soorik:'Sõõrikusaar',rita:'Meie Toidukaubad',puhvet:'Puhvet 24h',ootepaus:'Ootepaus',raeapteek:'Raeapteek',saun:'Kalamaja Leililaev',kolde:'Pelgu Poeke',
  kolu:'Kolu kõrts',lau:'Lau külapood',
  saaremesi:'Meelise mesi',saaresuits:'Ruudi suitsuahi',saaretalu:'Leida talukorv',saarepaju:'Aino astelpaju',
  kardlalest:'Peedu lestaahi',kardlaleib:'Ella leivalaud',kardlamoos:'Helgi hoidised'} // B1802: houses of the Open Air Museum, as they are called there
// B2004: the big buildings with a model of their own (landmark-models.js): the malls under made-up names, the public ones by
// what they are.
export const landmarkSigns={t1:'RATAS',ulemiste:'ÜLEÜLDSE',rocca:'ROKAMERI',solaris:'SOLAARIUM',nautica:'NAUTLEJA',magistrali:'MAGISTER',estonia:'OOPER',kumu:'KUNST',airport:'LENNUJAAM',viruhotell:'HOTELL',lennusadam:'VESILENNUKID'}
// B1449: the gun stall in Balti jaama turg (service-places.js), a counter of the Kopli Relvapood.
export const gunStall='Padrunipunker'
// B1486: the bottled lemon iced tea that Kaarel wants from the Puhvet 24h; a made-up brand, no real label.
export const iceTea='Tsitrus-Tiiu'
// B1513: the Finnish tourists (finns-rules.js). The karaoke bar by the Viru hotel, the shops the trolleys leave from,
// the made-up drinks on their crates (lonkero is long drink) and what is said. No real bar, brand or song.
export const finns={
  bar:'Karaoke Hölsinki',
  shops:{rotermann:'Kastikuningas',portofranco:'Sadamasahver',sadamaturg:'Laevalaadung'},
  // crate: the crate's colour, label: [background, letters] of the name on its side.
  brands:[
    {name:'Lonkku Longero',kind:'lonkero',crate:0x2f8f4e,label:['#f4d03f','#123d22']},
    {name:'Greippi-Gunnar',kind:'lonkero',crate:0xd9607e,label:['#ffe1e8','#7a1c34']},
    {name:'Gini Gini',kind:'gini',crate:0x2f6fd8,label:['#ffffff','#163a7a']},
    {name:'Katajakuningas',kind:'gini',crate:0x1f5a4a,label:['#d8efe4','#0f2e25']},
    {name:'Kaljakeiju',kind:'kalja',crate:0x8a5a2b,label:['#f6deb0','#3d2410']},
    {name:'Siideri-Sirkka',kind:'siideri',crate:0xd9a62e,label:['#fff4cf','#6b4a05']}
  ],
  // The lines by language, so the Estonian voices (tools/voice-lines.mjs) take only the Estonian ones.
  lines:{
    fi:{
      // Made-up silly snippets, sung to no real tune.
      song:['Laalaa, Tallinna, Tallinna!','Oi Tallinna, satama ja laiva!','Lonkero-oo, sydämeni lonkero!','Laiva lähtee, minä jään!',
        'Hölsinki, Hölsinki, laulan sulle!','Vanha kaupunki, uusi rakkaus!','Laalaa-laa, ja yksi vielä!','Humppa, humppa, koko yö!'],
      shout:['Kippis!','Yksi vielä!','Moi moi!','Tallinna on paras!','Missä mun lonkero?','Vielä yksi biisi!','Kaikki laulamaan!'],
      toast:['Kippis!','Kippis kaikille!','Skool ja kippis!'],
      hug:['Sinä olet paras ystävä…','Älä mene minnekään, tolppa.','Tolppa ymmärtää minua.'],
      kerb:['Mä istun vähän…','Missä meidän hotelli?','Jalat on väsyneet.','Pieni tauko vaan.'],
      haul:['Moi!','Halpaa!','Missä satama?','Kippis!','Laiva lähtee kohta!','Vielä yksi laatikko!','Hyvä hinta, hyvä mieli!','Anteeksi, tulossa!','Kiitos, Tallinna!'],
      oops:['Hups!','Voi ei, laatikko!','Hups, hups…'],
      fixed:['Ei hätää, ehjä on!','Kaikki hyvin!'],
      thanks:['Kiitos, ystävä!','Kiitos paljon! Kippis!','Olet kultaa!']},
    // The Estonians who watch them: weary, never unkind.
    et:{local:['Jälle soomlased…','Ja jälle üks kärutäis…','Sadam on sinnapoole, sõbrad.','Neil on vähemalt lõbus.','Igal reedel sama pilt.','Kippis-kippis, jah, jah.']}
  }
}
// B1594: Pärnu, the summer capital (parnu-rules.js). The karaoke bar the Finns are sent to (the map's Coco Loco
// Karaoke Baar on Rüütli, server/parody.mjs), the ice cream stall on the beach promenade and what is said. Finnish lines
// in the fi block, so the Estonian voices (tools/voice-lines.mjs) leave them out. No real bar, brand or song.
// {bar} is the bar, {brand} the long drink of finns.brands, {dist} and {dir} the way to the bar (talk.js).
export const parnu={
  bar:'Karaoke Kokko-Lokko',
  kiosk:'Jäätisejänku',
  lines:{
    fi:{
      // A Finn passing the player.
      hello:['Moi!','Moi moi!','Hei hei!','Päivää!','Ihana kesä!'],
      // A pair on the promenade or a street in summer, a line a turn.
      chat:['Missä on karaokebaari?','Onko täällä longeroa?','Kippis!','Pärnu on kesäpääkaupunki!','Ranta on ihana!',
        'Vesi on lämmin. Melkein.','Mennään illalla laulamaan!','Yksi longero vielä.','Laalaa, Pärnu, Pärnu!',
        'Aurinko paistaa, jee!','Missä meidän hotelli on?','Huomenna taas rannalle.','Halpaa ja hyvää!'],
      // The same in winter, on the way to the spa.
      cold:['Kylmä!','Kylpylään, nopeasti!','Missä kaikki ihmiset on?','Talvi-Pärnu on hiljainen.','Sauna ja allas, kiitos.',
        'Kesällä tullaan taas!'],
      // E on one: his question, karaoke or long drink.
      ask:{karaoke:['Anteeksi, missä on karaokebaari?','Moi! Missä täällä lauletaan?','Karaoke? Pärnussa? Missä?'],
        longero:['Anteeksi, onko täällä longeroa?','Mistä saa {brand}a?','Longero loppui! Missä kauppa?']},
      // His answer to each of the player's three replies (et.reply), in the same order.
      answer:{
        karaoke:[['{bar}! {dist} {dir}? Kiitos! Laulamaan!','{bar}? Kiitos, ystävä! Koko yö!'],
          ['Laalaa, Pärnu, Pärnu, kesäpääkaupunki!','Hyvä yleisö! Laalaa-laa, kippis!'],
          ['Ei haittaa! Kippis silti!','Ei mitään. Etsitään itse!']],
        longero:[['Longeroa JA karaokea? {bar}! Kiitos!','{bar}, {dist} {dir}? Mennään!'],
          ['Kama? Mikä on kama? …No, yksi vielä!','Kalja käy myös! Kippis!'],
          ['Meri on liian kylmä! Kippis silti!','Hups. Sitten uimaan!']]
      },
      dirs:['pohjoiseen','koilliseen','itään','kaakkoon','etelään','lounaaseen','länteen','luoteeseen'],
      // When the world ends the talk (talk.js end): wanted, run over, hurt, or the player walked off.
      refuse:['En nähnyt mitään!','Ei, ei, me ollaan lomalla.'],
      angry:['Ajoit päälleni! Ei puhuta.'],
      leave:['No niin, moi moi!'],
      hurt:['Auts! Me lähdetään!']
    },
    et:{
      // What the player says back.
      reply:{karaoke:['{bar} on vanalinnas, sealpool.','Laula siinsamas, ma kuulan.','Vabandust, ma ei räägi soome keelt.'],
        longero:['Longerot? {bar} pakub ka karaoket.','Siin on ainult kali ja kama.','Pood on kinni, aga meri on lahti.']},
      // A restaurant owner in front of his door in winter, sighing.
      moan:['Kliente pole…','Kliente pole… Suvel olid soomlased.','Terve päev mitte ühtegi klienti.','Ootan juunit. Juuni ei tule.',
        'Supp läheb jälle koera kõhtu.','Kus on kõik soomlased?','Talvel on Pärnu nagu muuseum.','Kokk mängib köögis kaarte.']
    }
  }
}
// Spare names for the next shops, so new ones stay in the same voice.
export const spare=['Sprotisahver','Tõuksitankla','Kilukarbi Kohvik']
// B1442: the Tallinn shops from OpenStreetMap (tools/pack-shops.mjs) go by a made-up name of a homely word and a
// shop word of their kind, "Kapsa Kamber" or "Siili Rohukapp"; a chain keeps its parody (chains below). No real name.
export const shopWords={
  stems:['Kilu','Kapsa','Porgandi','Vorstikese','Kama','Leivakõrre','Sepiku','Kringli','Piruka','Kartuli','Hapukurgi',
    'Tatra','Kohukese','Mustika','Pohla','Muraka','Kadaka','Varese','Siili','Mutionu','Rebase','Jänku','Põdra','Mõmmi',
    'Kärbse','Sipelga','Konna','Käo','Rästa','Tiku','Nööbi','Pliiatsi','Lusika','Kahvli','Kausi','Tassi','Kannu','Paja',
    'Panni','Sussi','Sokikese','Kindakese','Mütsi','Salli','Kuuse','Kase','Vahtra','Pärna','Tamme','Sõnajala','Nurme',
    'Laine','Tuule','Vihma','Lume','Udu','Pilve','Kivi','Liiva','Ranna','Silla','Nurga','Hoovi','Akna','Trepi','Korstna',
    'Katuse','Pööningu','Keldri','Kaevu','Värava','Postkasti','Kella','Tellise','Vurri','Tuti','Pätu','Muki','Tipsu','Nupsu',
    'Lontu','Sipsiku','Kribu','Mõnusa','Krõbeda','Sooja','Rõõmsa','Unise','Kiire','Targa','Krutski','Vunki'],
  // By the kind of shop (shop-room-rules.js types).
  nouns:{toit:['Toidupood','Poeke','Kauplus','Toidukamber','Sahver','Turuke'],kiosk:['Kiosk','Putka','Lehekiosk','Kioskike'],
    riided:['Butiik','Moepood','Garderoob','Rõivakamber','Riidekapp'],kingad:['Kingakamber','Saapapood','Tallapood','Kingakapp'],
    apteek:['Apteek','Rohukapp','Rohupood','Rohutuba'],ilu:['Ilutuba','Ilupood','Peeglikamber','Säravpood'],
    elektroonika:['Vidinapood','Juhtmekamber','Pistikupood','Akupood'],raud:['Rauapood','Naelakamber','Tööriistapood','Kruvikamber'],
    sisustus:['Sisustus','Mööblikamber','Padjapood','Lambipood'],pagar:['Pagarikoda','Leivakoda','Saiakamber','Koogituba'],
    lilled:['Lillepood','Õiekamber','Lillekiosk','Kimbutuba'],raamat:['Raamatukamber','Lehekülg','Kirjatuba','Vidinatuba'],
    alko:['Pudelipood','Veinikelder','Joogikamber','Korgikamber'],kalts:['Kaltsukas','Vanakraam','Taaskasutus','Kirbukamber'],
    loom:['Loomapood','Kutsu-Kiisu','Konutuba','Krõbinakamber'],sport:['Spordipood','Higipood','Tossukamber','Trenn']}
}
// B1409: what else there is in a shopping centre (mall-rules.js), after the same homely words.
export const mallWords={kuld:['Ehtekapp','Kellakamber','Kullakarp','Sõrmusepood'],optika:['Prillituba','Prillikamber','Silmaklaas'],
  mängud:['Mänguasjad','Karutuba','Klotsikamber','Nukumaja'],kohv:['Kohvik','Kohvituba','Kohvinurk'],maius:['Kommipood','Maiusetuba','Kommikarp'],
  juuksur:['Juuksur','Lokituba','Kääritool'],kingsepp:['Kingsepp','Võtmeputka','Lukuabi'],kott:['Kotikamber','Kohvrikoda','Rahakotid'],
  eat:['Supiköök','Pannkoogid','Võileivalett','Pitsaahi','Nuudlituba','Burgerilett','Salatibaar','Pelmeenid','Pirukalett','Pudrubaar']}
// B1280: the signs over the generic ground-floor shops of the houses (shop-sign-rules.js): by kind, the plain word of
// the kind (for a mapped shop whose own sign hangs at its door, and the big roof letters of a service building) and a
// few homely made-up names. Harmless, no real shop or chain; tests/shop-sign-rules.test.mjs checks them against chains.
export const signWords={toit:'TOIDUKAUBAD',kiosk:'KIOSK',apteek:'APTEEK',lilled:'LILLED',juuksur:'JUUKSUR',kohvik:'KOHVIK',
  restoran:'RESTORAN',baar:'BAAR',kingsepp:'KINGAPARANDUS',riided:'RÕIVAD',kingad:'JALATSID',raamat:'RAAMATUD',
  pagar:'PAGARIÄRI',kalts:'TAASKASUTUS',optika:'OPTIKA',remont:'REMONT',ilu:'ILUSALONG',alko:'VEINID',
  elektroonika:'ELEKTROONIKA',raud:'EHITUSKAUP',sisustus:'SISUSTUS',loom:'LEMMIKLOOM',sport:'SPORT'}
export const signNames={
  toit:['Kodune Pood','Nurga Poeke','Hommikupood','Kapsa Kauplus','Päikese Toidupood','Leivakõrre Pood'],
  kiosk:['Nurgakiosk','Kioskike Nupsu','Lehe-Leida','Ajalehe Putka'],
  apteek:['Apteek','Siili Apteek','Kummeli Apteek','Pärna Apteek','Rohukapp Ravi'],
  lilled:['Lillepood Moon','Õiekamber','Kimbutuba Roos','Nurmenuku Lilled'],
  juuksur:['Juuksur Säde','Salong Siidi','Kääride Tuba','Lokituba','Juuksur Tukk'],
  kohvik:['Kohvik Kannike','Tassike','Kohvik Vahtra','Kringlituba','Kohvik Muki'],
  restoran:['Söögituba Paja','Kõrts Kaevu Ääres','Supiköök Kulp'],
  baar:['Baar Korgike','Pubi Tõrs','Õllekelder Vaat'],
  kingsepp:['Kingaparandus','Kingsepp Konts','Tallatöökoda','Võtmed & Kingad'],
  riided:['Butiik Salli','Moepood Mütsike','Rõivakamber','Garderoob Kase'],
  kingad:['Kingakamber','Saapapood Sussike','Tallapood'],
  raamat:['Raamatukamber','Lehekülg','Kirjatuba Pliiats'],
  pagar:['Pagarikoda Sepik','Saiakamber','Leivakoda Kõrre','Koogituba Vurr'],
  kalts:['Kaltsukas','Vanakraam Kirbu','Teine Ring'],
  optika:['Optika Selge Silm','Prillikamber','Prillitoos'],
  remont:['Telefoniremont','Vidinaarst','Ekraaniparandus','Akutohter'],
  ilu:['Ilutuba Säravik','Küünetuba','Peeglikamber'],
  alko:['Pudelipood','Veinikelder Kork','Korgikamber'],
  elektroonika:['Vidinapood','Pistikupood','Juhtmekamber'],
  raud:['Naelakamber','Kruvikamber','Haamri Kaup'],
  sisustus:['Padjapood','Lambipood','Mööblikamber'],
  loom:['Kutsu-Kiisu','Krõbinakamber'],
  sport:['Higipood','Tossukamber']
}
// B903: pension sellers on the street; made-up funds, no real fund or bank.
export const pensions={porsas:'Pensionipõrsas',kiik:'Kindla Kiiktooli Fond',kuld:'Kuldsete Aastate Kassa'}
// B1525: the made-up crisis agency behind the city's emergency alert (alarm-rules.js). No real agency.
export const agency={name:'Hädaolukorra Hüüdja',motto:'Kui meie hüüame, on juba natuke hilja'}
// B1572: the made-up army of the military camps in Paldiski, Tapa and at Ämari (camps-rules.js), its units, the tank and
// the jet. No real unit, insignia, flag or symbol, and no real make of tank or aircraft.
export const army={name:'Tõuksivägi',motto:'Sõidame, kuni aku vastu peab',tank:'Kilpkonn KK-1',jet:'Kiirkajakas K-9',
  units:{paldiski:'Tõuksiväe 1. Rattapataljon',tapa:'Tõuksiväe Soomuskapsa Pataljon',amari:'Tõuksiväe Õhutiib „Kajakas“'}}
// B923/B918: the four made-up game parties (photo adverts, the campaign bus, city elections). No real party.
export const parties=[
  {id:'tousk',name:'Tõukside Liit',color:'#59f7ac'},
  {id:'seapraad',name:'Seapraadi Erakond',color:'#ffb347'},
  {id:'kass',name:'Vanalinna Kasside Partei',color:'#c58cff'},
  {id:'ratas',name:'Rattarahva Ühendus',color:'#5ab8ff'}
]
export const partyOf=id=>parties.find(q=>q.id===id)
// B939: the kinds of map places that are businesses, and the chains among them. A chain's sign keeps
// its familiar colours and a rough shape ([background, letters, shape]) but never copies a logo.
export const business=['pood','toitlustus','apteek','pank','post','majutus','ooklubi']
export const chains=[
  {name:'Pelver',sign:['#d8232a','#ffffff','round'],match:/selver$/i},
  {name:'Rimpsu',sign:['#c8102e','#ffffff','round'],match:/\brimi\b/i},
  {name:'Maksiima',sign:['#1f3f94','#ffd400','box'],match:/^maxima( x+)?$/i},
  {name:'Liidel',sign:['#0a50a1','#ffe300','disc'],match:/^lidl$/i},
  {name:'Krossi Toidukaubad',sign:['#1d7a3a','#ffffff','box'],match:/^grossi toidukaubad/i},
  {name:'Konsumm',sign:['#e4002b','#ffffff','round'],match:/konsum$/i},
  {name:'Keilakas',sign:['#0071b8','#ffffff','round'],match:/^keila tü/i},
  {name:'Teie Oma Pood',sign:['#f08a00','#ffffff','round'],match:/^meie /i},
  {name:'Kuup',sign:['#0071b8','#ffffff','box'],match:/^coop( (aegviidu|võru) kauplus)?$/i},
  {name:'Magasiin',sign:['#2b2b2b','#ffffff','box'],match:/^magaziin/i},
  {name:'Turult Tulnu',sign:['#e2001a','#ffe600','box'],match:/^peremarket$/i},
  {name:'Pipko',sign:['#003da5','#ffffff','round'],match:/^pepco$/i},
  {name:'Jüst',sign:['#143c8a','#ffffff','box'],match:/^jysk$/i},
  {name:'Kliki-Klõks',sign:['#ff6a00','#ffffff','round'],match:/^klick$/i},
  {name:'Ärrkiosk',sign:['#ffffff','#d5001c','disc'],match:/^r-?kiosk$/i},
  {name:'Keila Laama Kiosk',sign:['#ffffff','#d5001c','box'],match:/^keila jaama kiosk$/i},
  {name:'Pauhof',sign:['#00693c','#ffffff','box'],match:/^bauhof$/i},
  {name:'Espakk',sign:['#e30613','#ffffff','box'],match:/^espak$/i},
  {name:'Vürts',sign:['#cc0000','#ffffff','box'],match:/^würth$/i},
  {name:'Kramp',sign:['#d40f14','#ffffff','box'],match:/^cramo/i},
  {name:'Põsk Teenindus',sign:['#ffffff','#e20015','box'],match:/^bosch/i},
  {name:'Alekseela',sign:['#f58220','#ffffff','round'],match:/^alexela/i},
  {name:'Hessburks',sign:['#d81e2c','#ffd100','disc'],match:/^hesburger/i},
  {name:'Meetri Pitsa',sign:['#007a3d','#ffffff','round'],match:/^peetri pizza$/i},
  {name:'Pennu Apteek',sign:['#00857c','#ffffff','round'],match:/^benu$/i},
  {name:'Eurokopteek',sign:['#0b8f3c','#ffffff','round'],match:/euroapteek$/i},
  {name:'Krossi Apteek',sign:['#1d7a3a','#ffffff','round'],match:/grossi keskuse apteek$/i},
  {name:'Maksiima Apteek',sign:['#1f3f94','#ffffff','round'],match:/maxima apteek$/i},
  {name:'Konsummi Apteek',sign:['#e4002b','#ffffff','round'],match:/konsumi apteek$/i},
  {name:'SEPP Pank',sign:['#45b400','#ffffff','round'],match:/^seb$/i},
  {name:'Sveta Pank',sign:['#f58a00','#ffffff','disc'],match:/^swedbank$/i},
  {name:'Omnibuss Post',sign:['#ff6a13','#ffffff','round'],match:/^omniva$/i}
]
// B1405: petrol station chains by their key in server/fuel.json (tools/pack-fuel.mjs maps the real brands).
// Each keeps a familiar colour language, [fascia, stripe, letters], but a made-up name and no logo.
export const fuelChains={
  nastik:{name:'Nastik',look:['#1c4fa0','#3aa655','#ffffff']},
  kolmnurk:{name:'Kolmnurk K',look:['#d8232a','#f28c1b','#ffffff']},
  alekseela:{name:'Alekseela',look:['#f58220','#ffffff','#ffffff']},
  olirex:{name:'Õlirex',look:['#1f8a3c','#ffd400','#ffffff']},
  troonik:{name:'Troonik',look:['#ffc400','#c8102e','#c8102e']},
  termos:{name:'Termos',look:['#123a73','#e03a3e','#ffffff']},
  lennuoli:{name:'Lennuõli',look:['#2a2f36','#ffd200','#ffd200']},
  preemia:{name:'Preemia 8',look:['#5b2a86','#f2c14e','#ffffff']},
  gaasikoll:{name:'Gaasikoll',look:['#00857c','#9bd34f','#ffffff']},
  '':{name:'TANKLA',look:['#17725c','#ffc21a','#ffffff']}
}
// B1512: the island ferries. The real lines are run by TS Laevad and Kihnu Veeteed; here a made-up company sails
// them, and each ferry has a name that only winks at a real one (Piret, Tõll, Leiger, Tiiu, Ormsö, Kihnu Virve).
export const ferries={company:'Praamipraam AS',short:'PRAAMIPRAAM',
  ships:{VK:['PIRUKAS','TÕLLAKAS','KRINGEL'],RH:['LEIVAKAS','TIIBUKE','KARASK','SAIAKE'],RS:['ORMSÖÖK','VORSTIKE'],MK:['KIHNU VIRVENDUS','KÖRDIKE','MUNAKAS']}}
