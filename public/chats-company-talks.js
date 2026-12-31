// B2313 (Andres #24317): what others than two grown-ups tell on the pavements: a grandmother and her grandchild, a bunch of
// teenagers, two pensioners on a bench, tourists with a map … One talk is t(company, about, when, ...lines), as in chats-more.js;
// company is a sort of chats-company.js, whose list of voices says who there may speak (cb a boy, cg a girl, t… a teenager, o… an
// old person). Numbers are written out, one text has one voice, and nothing a child says or hears is about drink, money trouble,
// weapons or grown-ups' affairs. Pure data, for chats-talk.js.
const t=(pair,about,when,...lines)=>({pair,about,when,lines:lines.map(l=>{const i=l.indexOf(' ');return [l.slice(0,i),l.slice(i+1)]})})
export const company=[
  // ---- A grandmother and a girl.
  t('vanaema','väike tüdruk',null,'cg Vanaema, kas sina olid ka kunagi väike?','ow Olin küll. Täpselt sinu pikkune.','cg Ja kus see väike tüdruk nüüd on?','ow Siinsamas. Tal hakkasid lihtsalt põlved valutama.'),
  t('vanaema','kepp',null,'cg Vanaema, millega sa mängisid, kui telefone ei olnud?','ow Kepiga.','cg Kui kaua selle aku vastu pidas?','ow Terve suve. Siis läks kepp pliidi alla.'),
  t('vanaema','sall',{season:['autumn','winter','spring']},'ow Pane sall kaela.','cg Mul ei ole külm.','ow Minul hakkab külm, kui ma sind vaatan.','cg Siis pane sina mu sall kaela.'),
  t('vanaema','jäätis',{season:['summer']},'cg Vanaema, kas enne lõunat võib jäätist süüa?','ow Ei või.','cg Aga emal sa lubasid. Ema ise rääkis.','ow Ja mis maitsega sa tahad?'),
  t('vanaema','sajani',null,'cg Mina oskan sajani lugeda!','ow Tubli! No loe siis.','cg Üks, kaks, kolm ja nii edasi, sada.','ow Sinust saab raamatupidaja.'),
  t('vanaema','suur kott',null,'cg Miks sul nii suur kott on?','ow Seal on kõik, mida võib vaja minna.','cg Kas elevant ka?','ow Elevandi jaoks on mul teine kott.'),
  // ---- A mother and a boy.
  t('ema','taevas',null,'cb Emme, miks taevas sinine on?','w Sest punane värv sai otsa.','cb Aga õhtul on ju punane.','w Õhtuks toodi juurde.'),
  t('ema','koolipäev',{season:['autumn','winter','spring']},'w Mis sa täna koolis õppisid?','cb Mitte midagi.','w Terve päeva mitte midagi?','cb Õpetaja ütles, et homme läheme sealt edasi.'),
  t('ema','lomp',{sky:'rain'},'w Ära astu lompi!','cb Ma ei astunudki.','w Aga miks su püksid märjad on?','cb Lomp astus minu peale.'),
  t('ema','kutsikas',null,'cb Emme, võtame koera!','w Kes temaga hommikul kell kuus välja läheb?','cb Issi läheb.','w Kas issi seda teab?','cb Ma mõtlesin, et koer ütleb talle ise.'),
  t('ema','hammas',null,'cb Mul tuli hammas ära!','w Oi! Ja kus see nüüd on?','cb Võileiva sees.','w Aga kus võileib on?','cb Minu sees.'),
  t('ema','lumehelves',{season:['winter']},'cb Ma püüdsin keelega lumehelbe kinni!','w Ja mis maitsega see oli?','cb Külma maitsega.','w Vanilli neil täna vist ei olnud.'),
  // ---- A grandfather and a boy.
  t('vanaisa','aeglane samm',null,'cb Vanaisa, miks sa nii aeglaselt käid?','om Et sina mulle järele jõuaksid.','cb Aga ma olen ju sinust ees!','om Näed, kui hästi see mõjub.'),
  t('vanaisa','suur kala',null,'cb Kui suur oli su kõige suurem kala?','om Sinust natuke pikem.','cb Mullu oli ta minust palju pikem.','om Sina kasvad. Kala enam mitte.'),
  t('vanaisa','kõrv',null,'om Vaata, sinu kõrva tagant tuli münt!','cb Tee veel! Jäätisest on üks puudu.','om Kõrv on täna kahjuks kinni.'),
  t('vanaisa','küünlad',null,'cb Vanaisa, kui vana sa oled?','om Nii vana, et küünlad ei mahu enam tordi peale.','cb Siis teeme suurema tordi.','om Kohe näha, et minu lapselaps.'),
  // ---- Four teenagers.
  t('noored','viis minutit',null,'tw Kus ta jääb?','tm Kirjutas, et on viie minuti pärast kohal.','tm2 See oli tund aega tagasi.','tw2 Tal ongi pikad minutid. Ta on ise ka pikk.'),
  t('noored','aku',null,'tm Mul on kaks protsenti akut.','tw Helista siis ruttu, kui vaja.','tm Ei helista. Ma vaatan, kuidas see üheks läheb.','tw2 Tee sellest video.','tm2 Minu telefoniga. Mul on kolm.'),
  t('noored','kodutöö',{season:['autumn','winter','spring']},'tw Kas te kodutöö tegite ära?','tm Mis kodutöö?','tm2 Mis aines?','tw2 Mis koolis?'),
  t('noored','igav',null,'tm2 Mis me teeme?','tw Ei tea. Mis teie tahate teha?','tm Võiks midagi teha.','tw2 Eile me juba tegime midagi.','tm2 Jah, see võttis päris läbi.'),
  t('noored','neljakesi',null,'tm Üks tõuks ja meid on neli.','tw2 Siis sõidame kordamööda.','tw Kes esimesena läheb?','tm2 See, kes lubab tagasi tulla.'),
  t('noored','õhtusöök',{hour:[16,21]},'tw2 Ema kirjutas, et õhtusöök on laual.','tm Mis seal on?','tw2 Kapsasupp.','tm2 Vasta, et sul on trenn.','tw Aga tal ongi trenn.','tw2 Näed, ma ei peagi valetama.'),
  t('noored','bänd',null,'tm Meil on nüüd bänd.','tw Mis pilli sina mängid?','tm Pille meil veel ei ole. Särgid on.','tw2 Ja mis bändi nimi on?','tm2 Selle pärast me lahku läksimegi.'),
  // ---- Two pensioners, he and she, best on a bench.
  t('pensionarid','meie pink',null,'ow See on meie pink.','om Kus see kirjas on?','ow Siin. Kraapisin nimed noorena ise puu sisse.','om Aga siin on ju hoopis teine mehenimi.','ow Sina tulid hiljem.'),
  t('pensionarid','liikumine',null,'om Arst käskis rohkem liikuda.','ow Ja kas sa liigud?','om Tulin ju siia.','ow Siit koju on kolmkümmend meetrit.','om Aga kaks korda. Koju lähen ka.'),
  t('pensionarid','ajaleht',null,'ow Vaata, kõik vahivad telefoni.','om Meie vahtisime ajalehte.','ow Ajaleht vähemalt ei helisenud.','om Ja kärbseid sai ka lüüa.'),
  t('pensionarid','pulma-aastad',null,'om Me oleme viiskümmend aastat abielus.','ow Viiskümmend üks.','om Esimest ma ei lugenud. Siis ma alles õppisin.'),
  t('pensionarid','bussisõit',null,'ow Kuhu sa hommikul bussiga sõitsid?','om Mitte kuhugi. Sõit on ju tasuta.','ow Ja kuidas seal oli?','om Soe. Ja ilusa vaatega.'),
  t('pensionarid','hea ilm',{sky:'sun'},'om Küll on täna ilus ilm.','ow Eile oli parem.','om Eile sadas ju terve päeva.','ow Just. Ei pidanud kuhugi minema.'),
  // ---- Two old gentlemen.
  t('harrad','vanad talved',{season:['winter']},'om Vanasti oli lund katuseni.','om2 Meil oli korstnani.','om Kuidas te siis välja saite?','om2 Ei saanudki. Kevadel tuli postiljon järele.'),
  t('harrad','kurtmine',null,'om Kuidas tervis on?','om2 Ei kurda.','om Kas nii hea?','om2 Ei, lihtsalt keegi ei kuula.'),
  t('harrad','vana leht',null,'om2 Lehes kirjutati, et ilmad lähevad soojemaks.','om Mis päeva leht see oli?','om2 Eelmise aasta oma. Ma loen järjest, midagi vahele ei jäta.'),
  t('harrad','mootorratas',null,'om Müüsin mootorratta maha.','om2 Kas kahju ka oli?','om Naisel ei olnud.','om2 Aga sinul?','om Mina ostsin selle järgmisel päeval tagasi.'),
  // ---- Three with a map.
  t('turistid','kaart',{place:'old'},'m Kaardi järgi seisame me praegu kiriku sees.','w Aga siin on ju kohvik.','w2 Mina jään selle kirikuga rahule.'),
  t('turistid','kass aknal',{place:'old'},'w Me oleme sellest majast juba kolm korda mööda käinud.','m Need on kolm eri maja.','w2 Kass aknal on küll kogu aeg sama.','m Siin linnas on palju kasse.'),
  t('turistid','torn',{place:'old'},'w2 Tehke minust pilt, nii et torn jääb ka peale.','w Torn on liiga kõrge.','m Siis tuleb tornil kükitada.'),
  t('turistid','vaatamisväärsused',null,'m Meil on tund aega ja üheksa vaatamisväärsust.','w Mitu me juba nägime?','w2 Ühe. See oli järjekord.'),
  t('turistid','magnet',null,'w Ostsin külmkapi peale veel ühe magneti.','m Uks ei lähe meil niigi enam lahti.','w2 Hea siis, et te reisil sööte.'),
  // ---- Three couriers on a break.
  t('kullerid','viies korrus',null,'m Kõik tellivad viiendale korrusele.','m2 Ja lift on alati katki.','tw Aga esimesel korrusel ei elagi keegi.','m Elab küll. Nemad on kullerid.'),
  t('kullerid','kilomeetrid',null,'tw Palju sul täna kilomeetreid tuli?','m Kuuskümmend.','m2 Mul ka. Pool sellest otsisin õiget trepikoda.'),
  t('kullerid','külm pitsa',{season:['winter']},'m2 Klient kirjutas, et pitsa oli külm.','m Ja mis sa vastasid?','m2 Et mul oli ka.','tw Palju ta tärne andis?','m2 Kolm. Ja ühe salli.'),
  t('kullerid','jootraha',null,'tw Täna tegi mulle ukse lahti koer.','m Kas jootraha ka andis?','tw Kondi.','m2 Minu eelmine klient ei andnud sedagi.'),
  t('kullerid','oma lõuna',null,'m Mis sul seal kotis on?','m2 Minu enda lõuna.','tw Kust sa selle tellisid?','m2 Kodust. Ootasin ennast terve tunni.'),
  // ---- Three builders.
  t('ehitajad','viltu sein',null,'om Kes selle seina tegi?','m Mina. Miks sa küsid?','om Ta on ju viltu.','m2 Sein on sirge. Maja on viltu.'),
  t('ehitajad','joonis',null,'m Joonise järgi on siin uks.','m2 Aga meil on siin sein.','om Siis tuleb joonist parandada.'),
  t('ehitajad','mõõtmine',null,'m2 Mõõtsin kolm korda ja lõikasin ühe korra.','m Kas sobis ka?','m2 Ei. Aga ma olen väga kindel, kui palju puudu on.'),
  t('ehitajad','haamer',null,'m Kes mu haamri võttis?','m2 Mis nägu see oli?','m Nagu haamer.','om Siis see minu käes ei ole. Minu oma on täpselt sinu haamri nägu.'),
  // ---- Four colleagues before their office.
  t('kolleegid','e-kiri',null,'w Kas te mu kirja saite kätte?','m Sain. Vastasin, et räägime.','w2 Mina vastasin, et olen nõus.','m2 Millega sa nõus oled?','w2 Seda ma sealt kirjast ei leidnudki.'),
  t('kolleegid','printer',null,'m Printer ütleb, et kollane tint on otsas.','w Aga ma tahan musta teksti trükkida.','m2 Kollaseta ta musta ei tee.','w2 Meie osakonnas on ka üks selline.'),
  t('kolleegid','lõunasöök',{hour:[10,15]},'w2 Kuhu me sööma läheme?','m Mul on täiesti ükskõik.','w Mul ka.','m2 Siis lähme pitsat sööma.','m Ainult mitte pitsat.'),
  t('kolleegid','avatud uks',null,'w Ülemus ütles, et tema uks on alati lahti.','m2 Ja kas on?','w On küll. Teda ennast ei ole.'),
  t('kolleegid','kook köögis',null,'m Kelle sünnipäev täna on?','w2 Ei tea. Aga kook on köögis.','w Siis palju õnne kellelegi.','m2 Aitäh.','w Sul oli ju eelmisel nädalal ka.'),
  t('kolleegid','kodukontor',null,'m2 Homme olen ma kodukontoris.','w2 Kas sa seal tööd ka teed?','m2 Eelmine kord pesin kõik aknad ära.','m Ahah. Sellepärast oligi aruandes üheksa akent.'),
  // ---- Three neighbours in a yard.
  t('naabrid','diivan',null,'ow Kes pani diivani prügikasti kõrvale?','m Mina küll mitte.','w Mina ammugi mitte.','ow Siis tuli ta ise. Istuda on igatahes hea.'),
  t('naabrid','auk',null,'w Kes meil igal hommikul puurib?','m Mina. Üks auk oli veel vaja teha.','ow Sa teed seda auku talvest saadik.','m See on sügav auk.'),
  t('naabrid','muru',{season:['spring','summer']},'m Ma niitsin muru ära.','ow See oli minu lillepeenar.','m Nüüd on seal ilusti avar.','w Mina läheksin sinu asemel nüüd tuppa.'),
  t('naabrid','kass puu otsas',null,'w Meie kass on puu otsas!','m Ma toon redeli.','ow Ära too. Ta elab seal.','w Kellega?','ow Minu kassiga.'),
  t('naabrid','ühistu',{place:'lasna'},'ow Ühistu koosolekule tuli kolm inimest.','m Kes see kolmas oli?','w Torumees. Ta eksis ukse peale.','ow Valisime ta esimeheks.'),
  t('naabrid','kartulid',{season:['autumn']},'m Kartulid said üles võetud.','ow Palju neid tuli?','m Kolm kotti.','w Ja palju te maha panite?','m Neli.'),
  // ---- Three students in Tartu.
  t('tudengid','sisukord',null,'tw Kas sa eksamiks õppisid?','tm2 Ma lugesin sisukorra läbi.','w2 Ja kuidas on?','tm2 Lõpp tundub põnev.'),
  t('tudengid','kell kaheksa',null,'w2 Homme on loeng kell kaheksa.','tw Kas hommikul?','tm2 Ma ei teadnudki, et hommikul on ka kaheksa.'),
  t('tudengid','makaronid',null,'tm2 Meil on ühikas makarone kolmeks päevaks.','tw Tubli, mõtled ette.','tm2 Ei, need keedeti kolm päeva tagasi.','w2 Siis on need juba vilistlased.'),
  t('tudengid','raamatukogus',null,'tw Ma istusin kuus tundi raamatukogus.','w2 Ja mis sa teada said?','tw Et kõige pehmem tool on akna all.','tm2 Kirjuta see lõputöösse.'),
  t('tudengid','jõe ääres',{season:['spring','summer']},'w2 Lähme jõe äärde õppima!','tw Võta siis raamat ka kaasa.','tm2 Raamat on seal juba. Eelmisest korrast. Põhjas.'),
  // ---- Three friends, anywhere.
  t('sobrad','arve',null,'m Jagame arve kolmeks.','m2 Mina võtsin ainult vett.','w Vett ja minu friikartulid.','m2 Need olid laual üldised.'),
  t('sobrad','pöial',null,'w Miks keegi mu sõnumile ei vasta?','m Mina panin pöidla.','m2 Mina panin ka pöidla.','w Küsimus oli: kes toob koogi?'),
  t('sobrad','praam',{season:['spring','summer']},'m2 Lähme sel suvel Hiiumaale!','m Me räägime seda igal aastal.','w Ja igal aastal on praam täis.','m2 Huvitav, kuidas need teised sinna peale saavad.'),
  t('sobrad','kolimine',null,'m Kas te laupäeval aitate mul kolida?','m2 Mul on laupäeval selg haige.','w Ja sa tead seda juba täna?','m2 Mul on see kalendris.'),
  t('sobrad','üllatuspidu',null,'w Homme on üllatuspidu. Ära kellelegi räägi.','m2 Kellele see on?','w Talle siin.','m Mulle? Aga mu sünnipäev oli ju kevadel.','m2 No näed. Üllatus tuli välja.')
]
