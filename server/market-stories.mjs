// B2035: what the paper and a firm's page say when a price moves (market.mjs): per firm, stories for up and for down, what
// happens to many firms at once, and the game's own events. Made up; the shops, places and people are the game's.
// [headline, a line after it]; the price's move is added by market.mjs.
export const own={
  KRAAN:{up:[['Kraanivesi võitis pimetesti pudelivee vastu','Pudelivesi palus kordust.'],['Kraanivee uus torustik ei leki enam kordagi','Lombi kohale pannakse mälestustahvel.'],['Linlased joovad rohkem vett kui kunagi varem','Kohvimasinad kinnitavad sama.']],
    down:[['Kraanivee peatoru lekib, torumehed otsivad mutrit','Mutter oli viimati nähtud sügisel.'],['Kraanivee arved läksid kogemata kajakatele','Kajakad maksmisega ei kiirusta.'],['Järves on vett, aga pumbal on puhkus','Pump naaseb esmaspäeval.']]},
  TUULEK:{up:[['Tuulekoti uus tuulik hakkas tööle esimesel katsel','Insenerid on ise ka üllatunud.'],['Tuulekott müüs tuule terveks aastaks ette ära','Tuul ei ole veel lepingut näinud.'],['Tuulekoti tuulikud said pikemad labad','Kajakad joonistavad uut kaarti.']],
    down:[['Tuulekoti tuulikud seisavad, tuul läks Soome','Tagasi lubab tulla neljapäeval.'],['Tuulekoti kontori ventilaator tarbis ära poole toodangust','Aken oli ka lahti.'],['Tuulekoti tuuliku laba tuleb ümber värvida','Algne toon oli „liiga tuuline”.']]},
  PRAAMI:{up:[['Praamipraam sai saarele teise väljumise','Lambad ootasid seda aastaid.'],['Praamipraami puhvetis lõppes supp, reisijaid oli nii palju','Kokk palus suuremat potti.'],['Praamipraam jõudis kohale enne graafikut','Kai ei olnud valmis.']],
    down:[['Praamipraami laev läks remonti, sest uks kriuksus','Remondimees tuleb järgmise praamiga.'],['Praamipraami laeval istus kajakas roolis','Kurss oli siiski õige.'],['Praamipraami järjekord ulatus metsani','Metsas hakati kohvi müüma.']]},
  TÕUKUR:{up:[['Tõukur leidis kanalist 40 oma tõuksi, kõik sõidavad','Pardid nõuavad leiutasu.'],['Tõukuri uued tõuksid ei lase end trepist üles tassida','Trepid tänavad.'],['Tõukur sai loa parkida ka laupäeviti','Pühapäev on veel arutlusel.']],
    down:[['Tõukuri tõuksid kadusid öösel, jäljed viivad Lasnamäele','Jälgi on kaks ja need on ratta jäljed.'],['Tõukuri äpp arvas, et kõik kliendid on Pärnus','Osa neist läkski.'],['Tõukuri akud said kõik korraga tühjaks','Laadija oli kellegi telefoni küljes.']]},
  SPROTI:{up:[['Sprotipruuli uus õlu sai auhinna „kõige hapum”','Kohtunikud ei saanud suud lahti.'],['Sprotipruul avas teise hoovi','Esimene hoov on solvunud.'],['Sprotipruuli pudelid jõudsid praamile','Kapten jõi vett.']],
    down:[['Sprotipruuli vaat veeres mäest alla','Mägi lõhnab siiani.'],['Sprotipruuli sildid trükiti tagurpidi','Joojad seda ei märganud.'],['Sprotipruuli humal jäi tollis magama','Toll haigutas ka.']]},
  KRINGEL:{up:[['Kalamaja Kringel avas kümnenda kohviku','Üheksas polnud veel valmis.'],['Kalamaja Kringel küpsetas kringli, millest mahub läbi tõuks','Seda ka prooviti.'],['Kringlile tekkis järjekord juba enne avamist','Järjekorral on oma järjekord.']],
    down:[['Kalamaja Kringel küpsetas päev otsa ilma suhkruta','Üks klient kiitis.'],['Kalamaja Kringli taigen kerkis uksest välja','Naabermaja sai tasuta hommikusöögi.'],['Kajakad avastasid Kringli tagaukse','Uks on nüüd lukus, kajakad sees.']]},
  KAPSAS:{up:[['Kapsa Kauplused müüsid nädalaga aasta kapsad','Hapukapsas saab otsa kevadel.'],['Kapsa Kauplused said kassad, mis ei piiksu','Kassapidajad kuulevad jälle linnulaulu.'],['Kapsa Kauplused jäävad kauemaks lahti','Leib tuleb ikka hommikul.']],
    down:[['Kapsa Kauplustes sai leib otsa kell kümme','Kell üksteist sai otsa ka sepik.'],['Kapsa Kaupluste ostukärud veeresid parklast minema','Osa leiti trammipeatusest.'],['Kapsa Kaupluste hinnasildid läksid vahetusse','Piim maksis tund aega nagu telekas.']]},
  TOOMAS:{up:[['Vana Toomase Hoius leidis keldrist kadunud kasti münte','Kast oli sildiga „mitte avada”.'],['Vana Toomase Hoius sai uue seifi','Vana jääb kohvikapiks.'],['Vana Toomase Hoius lühendas järjekorda ühe tooli võrra','Seisjaid mahub rohkem.']],
    down:[['Vana Toomase Hoius kaotas võtme','Vaiba alt otsiti kaks korda.'],['Vana Toomase Hoiuse kell jäi tunni maha, pank avati hilja','Kliendid said kohvi.'],['Vana Toomase Hoius saatis kõigile sama PIN-koodi','Kood on vahetatud, saladus mitte.']]},
  SAUNAVIHK:{up:[['Saunavihu äpp sai esimese kliendi, kes pole sugulane','Sugulased on uhked.'],['Saunavihk õpetas äpi leili viskama','Telefonid on nüüd natuke niisked.'],['Saunavihk sai suure rahastuse ja väikse ahju','Ahi läheb esimesena tööle.']],
    down:[['Saunavihu server kuumenes üle','Keegi oli visanud leili.'],['Saunavihk vahetas nädalaga kolm korda nime ja logo','Lõpuks jäi vana.'],['Saunavihu uuendus keeras kõik saunad külmaks','Kasutajad läksid ujuma.']]},
  KAJAKAS:{up:[['Kajaka Meedia lehte loetakse nüüd ka trammis','Üle õla loevad teised veel.'],['Kajaka Meedia sai intervjuu, mida keegi ei saanud','Kass vastas kõigele jah.'],['Kajaka Meedia ristsõna lahendati esimest korda ära','Autor on kurb.']],
    down:[['Kajaka Meedia trükikojas sai otsa täht õ','Tuksi Tde palub vabandust.'],['Kajaka Meedia reporter läks lõunale ega tulnud tagasi','Supp olevat hea.'],['Kajaka Meedia lehepakk lendas tuulega merre','Kilud on nüüd kursis.']]},
  VILDAK:{up:[['Vildaka Seina uus maja on sirge, ehitajad ise imestavad','Loodi kontrolliti kolm korda.'],['Vildaka Seina Ehitus sai tellimuse tervele tänavale','Tänav tuleb kerge kurviga.'],['Vildaka Seina kraana jõudis lõpuks õigesse linna','Vahepeal käis ta Raplas.']],
    down:[['Vildaka Seina Ehitus pani ukse teisele korrusele','Trepp tuleb eraldi arvega.'],['Vildaka Seina tsement kivistus segistis','Skulptuur on müügis.'],['Vildaka Seina tellingud jäid talveks maja külge','Elanikud kuivatavad seal pesu.']]},
  KÄNNUKÄBI:{up:[['Kännu ja Käbi istutas miljon kuuske','Üks on juba jõuludeks broneeritud.'],['Kännu ja Käbi lauad läksid Soome saunadesse','Tagasi tulevad need soojalt.'],['Kännu ja Käbi sai karudelt loa raiuda','Leping on küünejälgedega.']],
    down:[['Kännu ja Käbi saeveski seisab, saag läks nüriks','Teritaja on seenel.'],['Kännu ja Käbi metsatee on muda all','Traktor on ka muda all.'],['Kopra tamm ujutas üle Kännu ja Käbi laoplatsi','Kobras keeldub kommentaarist.']]},
  // B2038: the firms that come later.
  KILUKARP:{up:[['Kilukarbi Kala sai karbi, mis avaneb esimesel katsel','Avajad on tööta.'],['Kilukarbi Kala kilud jõudsid pidulauale','Muna istub nende all uhkelt.'],['Kilukarbi Kala paadid tulid tagasi täis','Kajakad saatsid neid lauluga.']],
    down:[['Kilukarbi Kala pani karpi kogemata ainult soola','Janu müüb hästi, kala mitte.'],['Kilukarbi Kala paat sõitis kalast mööda','Kala lehvitas.'],['Kilukarbi Kala karpidel on linn tagurpidi','Tornid näitavad alla.']]},
  PITSADROON:{up:[['Pitsadroon jõudis kohale enne tellimust','Klient mõtles veel.'],['Pitsadroon õppis uksekella vajutama','Koerad ei ole rahul.'],['Pitsadroon viis pitsa saarele ja tagasi','Tagasi tuli ainult karp.']],
    down:[['Pitsadroon jäi puu otsa, pitsa jäi soojaks','Orav kinnitab.'],['Kajakad tellisid Pitsadroonilt kõik pitsad','Maksti sulgedes.'],['Pitsadroon viis 40 pitsat samale aknale','Aken on nüüd kinni.']]},
  RABAMAA:{up:[['Rabamaa Matkad ehitas laudteele tooli','Järjekord algab metsast.'],['Rabamaa Matkad leidis matkaja, kes käis kaks korda','Teisel korral jope järel.'],['Rabas on jõhvikaid rohkem kui matkajaid','Matkajad asusid asja parandama.']],
    down:[['Rabamaa Matkad kaotas laudtee lõpu','Algus on alles.'],['Rabamaa Matkade buss vajus pool ratast','Teine pool peab vastu.'],['Raba oli nädala lõpus kinni, udu ei lasknud sisse','Udu piletit ei ostnud.']]},
  VANARAUD:{up:[['Vana Raua Varad leidis hunnikust töötava traktori','Traktor oli ise üllatunud.'],['Vana Raua Varad müüs vana värava uue maja ette','Maja näeb nüüd vanem välja.'],['Vana Raua Varad sorteeris kõik mutrid ära','Üks jäi üle.']],
    down:[['Vana Raua Varade magnet jäi veoauto külge','Auto jäi magneti külge.'],['Vana Raua Varad müüs maha oma kaalu','Nüüd kaalutakse silma järgi.'],['Vana Raua Varade hunnik roostetas ühte tükki','Tükk ei mahu väravast välja.']]}
}
// What happens to many at once. to: {firm: 1 good for it, -1 bad}. perDay: how often it comes by itself; cause: what of the
// game brings it (market.mjs event); size: the usual move.
export const shared=[
  {id:'sadamastreik',perDay:.05,size:.018,to:{PRAAMI:-1,SPROTI:-1,KAPSAS:-1},title:'Sadamatöötajad streigivad: kohv oli külm',line:'Kohvi soojendatakse, kõnelused käivad.'},
  {id:'trammistreik',perDay:.05,size:.018,to:{TÕUKUR:1,KAJAKAS:1,KRINGEL:-1},title:'Trammijuhid streigivad, linn läheb jala ja tõuksiga',line:'Rööpad puhkavad.'},
  {id:'tõuksivargused',perDay:.05,size:.022,to:{TÕUKUR:-1,TOOMAS:1},title:'Tõuksivarguste laine: hommikuks jäid alles ainult kiivrid',line:'Politsei otsib vargaid ja oma tõukse.'},
  {id:'vili',perDay:.04,size:.016,to:{KRINGEL:-1,SPROTI:-1,KAPSAS:-1},title:'Vili läks kallimaks: hiired sõid oma osa ette ära',line:'Pagarid arvutavad uuesti.'},
  {id:'ehitusluba',perDay:.05,size:.018,to:{VILDAK:1,KÄNNUKÄBI:1,KRAAN:1},title:'Linn andis korraga sada ehitusluba',line:'Templipadi vajab puhkust.'},
  {id:'elekter',perDay:.04,size:.018,to:{TUULEK:1,SAUNAVIHK:-1,KRINGEL:-1},title:'Elekter läks öösel kallimaks, pesumasinad ootavad hommikut',line:'Sokid ootavad ka.'},
  {id:'häkatlon',perDay:.03,size:.02,to:{SAUNAVIHK:1,KAJAKAS:-1},title:'Kolm päeva häkatloni lõppes: valmis kaks äppi ja üks diivan',line:'Diivan sai eriauhinna.'},
  {id:'intress',perDay:.03,size:.014,to:{TOOMAS:1,VILDAK:-1,TUULEK:-1},title:'Pangad kergitasid laenuintressi ja kulmu',line:'Kulm langes õhtuks tagasi.'},
  // The game's own events.
  {id:'torm',cause:'climate',when:o=>!o.season&&/vihm|torm|äike|lumi|lumesadu|tuisk|udu/i.test(o.title||''),size:.012,to:{TUULEK:1,PRAAMI:-1,TÕUKUR:-1},title:'Halb ilm jõudis ka börsile',line:'Maaklerid kannavad kummikuid.'},
  {id:'selge',cause:'climate',when:o=>!o.season&&/selge|päike|päikse/i.test(o.title||''),size:.012,to:{TÕUKUR:1,PRAAMI:1,TUULEK:-1},title:'Päike tuli välja, börs pani prillid ette',line:'Jäätist müüakse ka maakleritele.'},
  {id:'aastaaeg',cause:'season',size:.014,to:{KÄNNUKÄBI:1,VILDAK:-1,SPROTI:1,TÕUKUR:-1},title:'Aastaaeg vahetus, firmad vahetavad plaane',line:'Mütsid otsitakse üles või pannakse ära.'},
  {id:'valimised',cause:'vote',size:.014,to:{VILDAK:1,TOOMAS:1,KAJAKAS:1,TUULEK:-1},title:'Valimised on läbi, börs loeb lubadusi',line:'Osa lubadusi loeti kaks korda.'},
  {id:'riigikogu',cause:'bill',size:.01,to:{TOOMAS:-1,KAJAKAS:1},title:'Riigikogu hääletas, maaklerid kuulasid raadiot',line:'Raadio mängis vahepeal polkat.'},
  {id:'krimi',cause:'crime',size:.014,to:{TOOMAS:-1,KAPSAS:-1,TÕUKUR:-1,KAJAKAS:1},title:'Röövid ja kaklused jõudsid börsile',line:'Rahakotte hoitakse kahe käega.'},
  {id:'sireen',cause:'alarm',size:.012,to:{KAJAKAS:1,KRINGEL:-1,PRAAMI:-1},title:'Sireenid üle linna ehmatasid ka börsi',line:'Kell helises igaks juhuks kaks korda.'},
  {id:'piraat',cause:'sea',size:.014,to:{PRAAMI:-1,SPROTI:-1},title:'Merel oli jälle kära, laevafirmad hoiavad hinge kinni',line:'Kõik laevad on kohal, üks paat on märg.'},
  {id:'talu',cause:'sead',size:.01,to:{KAPSAS:-1,KÄNNUKÄBI:-1},title:'Metssead käisid kartulipõllul, kapsa hind mõtleb järele',line:'Sead ise aktsiaid ei osta.'}
]
// The stories of the paper (public/news-rules.js) that bring a cause; crime needs `crimes` of them within an hour.
export const causes={climate:'climate',vote:'vote',bill:'bill',rob:'crime',ko:'crime',diamond:'crime',vargus:'crime',alarm:'alarm',sea:'sea',sead:'sead'}
export const crimes=4,rest=12*3600e3 // the same event moves prices at most once in `rest`
