// B939: shops, eateries, pharmacies, banks and lodgings by the railway stations keep their real
// spot and address but carry a made-up name on the door. Foreign names are translated bluntly into
// Estonian, Estonian ones get a rhyming twist. The real name never leaves the server.
// Each line is: real name > parody. Chains with their own colours are in public/parody-names.js.
import {business,chains} from '../public/parody-names.js'

const lines=`
Alko Feenoks > Alko Teenoks
Desiree > Ihaldatud
Lillede Villa > Pillede Villa
Royal Grace > Kuninglik Arm
Velotandem > Kahe Pedaaliga
Küütri Rätsep > Püütri Rätsep
Humana > Inimlik
Iluravi Rahvusvahelise Erakooli õppesalong > Iluhurraa õppesalong
Jäälind > Päälind
E-smoker.ee > E-suitsetis
Sumena > Sumisena
Tartu Pesumaja > Tartu Kesumaja
Biblioteek > Pibliootik
Snitty > Lõikeke
Stange > Kangike
Kuperjanovi > Kupujalovi
Emilia > Kamilla
Torditoimetus > Korditoimetus
Optika & Diagnostika > Optika & Akrobaatika
Kangadzungel Tartu > Rangadžungel
Tähelilled > Vahelilled
WFISH > VKALA
Sirje ilustuudio > Sirelite ilustuudio
Surf House > Lainelaua Maja
PrintOK.ee > Trükkhea
Vars ja Õis > Vart ja Köis
Kolm inglit heategevuslik butiik > Kolm tinglit
Hea maja pood > Pea maja pood
Overall > Igalpool
Shuang's closet > Suurepärane Seinakapp
Kaanon > Kaamon
Digimarket > Pigiturg
Saara salong > Vaara salong
Plasto > Plastiliino
Winepassion > Veinikirg
Humal templitehas > Kumal templitehas
Vivarec sisustussalong > Viivarek sisustussalong
Ohakas > Lohakas
Juuksur > Luuksur
Soulmark Tattoo & Barber > Hingeplekk
Kuues Planeet > Suures Planeet
Vasula lihapood > Vasika lihapood
Tupsunupsu barefoot > Nupsutupsu paljajalu
Dr Sanitaartehnika > Prof Kraanikauss
Kurmo Rattaäri > Nurmo Rattaäri
Veeriku Ostukeskus > Keeriku Ostukeskus
Pet City > Lemmiklinn
Araxes > Aaraks
Gigant > Hiiglane
Villiservice > Pilliteenus
Alexandr Autoservice > Aleksander Autosuur
Progress Kauplus > Edusamm
Kompuuter pood > Pomputer
Aitel Auto > Haipel Auto
F28 Liiklusmärgid > F82 Liiklusvärgid
Auto Haigla > Auto Vaikla
Mulgi autoari > Pulgi autoäri
Hansa Technik > Kansa Tehnik
Vildimo > Pildimo
Viljandi Mööblikeskus > Viljandi Nööblikeskus
Caramel > Iirisekomm
AS Vennad-Dahl > Vennad Kahl
Baltic Bolt OÜ > Balti Polt
VARUOSAKAUPLUS > VANAOSAKAUPLUS
Kodusisu OÜ > Kodukisu
Sky Auto > Taevaauto
Enberg T.E. OÜ > Ennberg ja Teeberg
Rallipood Viljandi > Vallipood
scandagra > skandaalagra
AS Hetika > Hektika
Rehvid Pluss > Rehvid Miinus
Mones Kauplus > Mõnes Kaupluses
ATSI Rehvid > MATSI Rehvid
Texor > Tekstuur
Bestcar OÜ > Parim Käru
Kelli ilustuudio > Kella ilustuudio
Elva Soeng > Elva Loeng
Elini Massaažid OÜ > Elevandi Massaažid
Elva Ilutuba OÜ > Elva Pilutuba
Kosmeetik Eleanor Lainjärv > Kosmeetik Kummel
Mööbel ja Tehnika, Aed ja Kodu > Mööbel ja Pehnika, Kaed ja Kodu
Bitboard > Bitilaud
Decora Jõgeva > Dekoltee Jõgeva
Jõgeva Kaubanduskeskus > Jõgeva Laubanduskeskus
Elme Messer Gaas Jõhvi filiaal > Nelme Nesser Gaas
Kroon > Troon
Sventli AS > Ventiili
Bukett OÜ > Pukett
Vikerkaar > Vigurkaar
VP Golg Oü > VP Kolk
Prestiz > Prestiiž ja Presiil
Jõhvi Kalamees > Jõhvi Salamees
Komisjonipood > Kommisionipood
Ramirent > Ramirendi-Rein
Expert > Asjatundja
Tuki Tuleohutus > Tukitule Ohutus
Tsentraal > Sentimentaal
Jõhvi Ehituse ABC > Jõhvi Ehituse CBA
Jõhvikas > Mõhvikas
W.EG. Eesti > V. Egas Eesti
Belle Ilusalong > Kaunitari Ilusalong
Keila Ilukeskus > Keila Elukeskus
Sissy ilusalong > Printsessi ilusalong
Kadi > Padi
Lombard pandimaja > Lompard pandimaja
Keila Prilliäri > Keila Trilliäri
Hake Kaubandus > Kahe Kaubandus
ART kütteseadmed > KARTUL kütteseadmed
Hilbukas > Kilbukas
Evely juuksurisalong > Imeline juuksurisalong
Onella > Tonnella
Kingitused Kosmeetika > Pingitused Kosmeetika
Windberg > Tuulemägi
Lisell > Karussell
Concover tööriistad bürootarbed > Konnkover tööriistad
Arle Ilustuudio > Ahvatle Ilustuudio
Kolm Põrsakest > Kolm Kõrsikest
Annika Ilusalong > Kannika Ilusalong
Vox Style > Hääle Stiil
Algallikas OÜ > Salgallikas
Kauplus Aed > Kauplus Kaev
Keila Juuksur 123 > Keila Juuksur 321
Second Hand > Teine Käsi
Lõunapagarid tehasepood > Lõunamagajad tehasepood
Terminal Oil Põlva > Terminaatorõli
Kristallkotkas > Kristallkukkur
Päts pagariäri > Näts pagariäri
Võidu Cash&Carry > Võta ja Vea
Aiabutiik Inglise Aed > Aiabutiik Tinglise Aed
FEB > VEEB
Toru-Jüri > Toru-Mari
Elke Rakvere > Välke Rakvere
Viiart Mööbel OÜ > Viipart Mööbel
Jaama Vanavara taaskasutus > Jaama Vanavaarad
Hydroscand > Vesivoolik
Ehituskeskus > Ehteuskeskus
COOP Jaama Konsum | Ehituskeskus > Laama Konsumm ja Ehteuskeskus
Tapa Ehituskeskus > Tapa Ahetuskeskus
Realiseerimiskeskus > Banaliseerimiskeskus
Tallinna Optika > Tallinna Koptika
Büroo Pluss > Büroo Miinus
Autoport Autokaubad > Autosadam
Meeste Juuksur > Neeste Juuksur
Baseilo OÜ Husqvarna > Murumürin
Nofretete > Noh-Pritete
Hot Snack > Kuum Suupiste
Liivi lilled > Piibe lilled
Kadri tare > Padri tare
Järva Rehvid OÜ > Värva Rehvid
Türi Meestejuuksur: Tiina, Annelia & Pille > Türi Keeksijuuksur
Karibu Tehnika > Põhjapõdra Tehnika
Mariel Ehitusmaterjalid > Karusell Ehitusmaterjalid
Elise Aed > Pelise Aed
Doonau > Tiinau
Coop Selvehall kauplus > Kuup Pelvehall
Koduekstra > Koduekraan
A1000 market > B2000 turg
Beckeri Pubi > Pekkeri Pubi
Kohvik Vaksali > Kohvik Laksali
Kebab corner > Kebabinurk
Wedur > Kedur
Säsin Stuudio > Käsin Stuudio
Kohvik Pizza Kebab > Pitsa-Kepsa
German Pub > Sakslase Kõrts
Dragon > Lohe
Viljandi raudteejaama söögisaal > Viljandi raudteejaama töögisaal
Hoom Amatu > Room Samatu
Roheline Konn > Roheline Tonn
Piibe kohvik > Viibe kohvik
Valge baar > Kalge baar
EGO kohvik > MINA ISE kohvik
Elwa Burger > Kelva Burger
Kohvik Elwa > Kohvik Kelva
Komorebi Cafe > Päike Läbi Puude
Kooki tahad > Hooki tahad
Rosamiilja kohvik > Roosamilja kohvik
Aroma > Karoma
Leo > Teo
Õlle baar > Külle baar
Pubi Apteek Nr 8 > Pubi Haiguslugu Nr 9
Fontana-Bianche > Valge Purskkaev
Meri Mist Lounge > Mereudu
Kesk VÄLJAK > Kesk VÄLJAS
Jää > Pea
Vaga Mama > Paha Mamma
Viktor House > Viktori Maja
Mario Pizza > Maripuu Pitsa
Tapa Konsumi kohvik > Tapa Konsuli kohvik
Pizza Kiosk > Pitsa Putka
Asiana Wok n Grill > Vokk ja Krõll
Kebab Box > Kebabikarp
English Pub > Inglase Kõrts
Pubi Tareke > Pubi Kareke
Pub Takere > Kõrts Takerdus
Vaksali Trahter > Vaksali Krahter
Vaksali Apteek > Laksali Apteek
Kastani Apteek > Pastani Apteek
Maarjamõisa Apteek > Marjamõisa Apteek
Veeriku Apteek > Keeriku Apteek
Kreenholmi Apteek > Kroonholmi Apteek
Aegviidu apteek > Aeglviidu apteek
Elva Kesklinna Apteek > Elva Pesklinna Apteek
Elva Apteek > Kelva Apteek
Jõgeva Keskapteek > Jõgeva Peskapteek
Jõgeva Linnaapteek > Jõgeva Linnuapteek
Keila Raeapteek > Keila Kaeapteek
Keila Apteek > Meila Apteek
Jaama Apteek > Laama Apteek
Ringi Apteek > Pingi Apteek
Türi Tervisekeskuse Apteek > Türi Terviksekeskuse Apteek
Türi Apteek > Hüri Apteek
Valga Südameapteek > Valga Südameasjapteek
ROOMS > TOAD
Elva Apartments > Elva Korterikesed
Wironia > Vironiia
Heinaka Kodu > Seinaka Kodu
Aiakeskuse Hostel > Laiakeskuse Hostel
Külaliskorter > Külmaliskorter
Külalistemaja Willa de Johanna > Külalistemaja Villa Juhani
Türi külalistemaja > Türi küülikutemaja
Tartu Rokiklubi "Rock & Roll Heaven" > Tartu Rokiklubi Kivi ja Rulli Taevas
Restoran Wironia > Restoran Vironiia
Kohvik-restoran Kegel > Kohvik-restoran Pegel
Tavern Peetri Toll > Kõrts Meetri Toll
ULA baar > KULA baar
Vanameistri Pubi > Vanaseistri Pubi
Ocean Sushi Baar Jõhvi > Ookeani Toorkala
Kohvik Bublik > Kohvik Rublik
Tapa Pitsakohvik > Tapa Vitsakohvik
Ranna Resto > Kanna Resto
Päts Sahver > Näts Sahver
Pagari-ja kondiitriäri Torditoimetus > Pagariäri Korditoimetus
Huntfood kiirtoit Jõgeva linnas > Hunditoit
Türi OTT ja taluturg > Türi KOTT ja kalaturg
Luise kohvik > Muhise kohvik
Aasia restoran Vaga Mama Türil > Paha Mamma Türil
Krahv Dracula pubi > Krahv Trakula pubi
Õige magus > Väga magus
Krooni kohvik Türil! > Trooni kohvik Türil!
Bonzai restoran > Väikepuu restoran
Eva Sushi > Eeva Toorkala
Elva Keegel ja Resto > Elva Peegel ja Resto
Peninuki Distillery tehasetuur ja degustatsioon > Penikuuli Tehasetuur
Kohvik Ateljee > Kohvik Kateljee
Restoran Kolm Tilli > Restoran Kolm Pilli
Kohvik Johanna > Kohvik Juhanna
SNCO Pruuli õllesaal > Sinikko Pruuli õllesaal
SNCO Pruulikoja külastus koos degustatsiooniga > Sinikko Pruulikoja külastus
Ararat Grill > Ahhaarat Grill
Türi Burger > Hüri Burger
Laisholm Pub > Laiskholmi Kõrts
Hotell Metsise Jahisaal > Hotell Kuklase Jahisaal
Kreenholmi Pizza&Cafe > Kroonholmi Pitsa
Restoran Aparaat > Restoran Separaat
Rakvere Kuur-saal > Rakvere Puur-saal
Vaksali kohvik > Laksali kohvik
Aasia restoran Vaga Mama Keilas > Paha Mamma Keilas
Roger Resto > Rooger Resto
Coop hotelli kohvik > Kuubi hotelli kohvik
Burgerirestoran BurgerBros Rakvere > Burgerivelled
My pizza kohvik > Minu pitsa kohvik
Restoran M.Chagall > Restoran M. Šakaal
Linnaisa Kohvik > Linnuisa Kohvik
Caramel kohvik-pagariäri > Iirisekommi kohvik
Pubi Scottish House > Pubi Šoti Maja
Pubi & SteakHouse Wironia > Pubi ja Praemaja Vironiia
Restoran Kosmos > Restoran Kosmas
Tillu kohvik > Pilla-Palla kohvik
Kadri Tare kohvik > Padri Tare kohvik
Türi Kolledži kohvik > Türi Kolli kohvik
Külaliskorter Tapal > Külmaliskorter Tapal
Hotell Narva & Spaa > Hotell Karva & Vann
Hotell Wesenbergh > Hotell Vesipergh
Coop hotell > Kuubi hotell
Looming Hostel > Looking Hostel
Hektor Design Hostel > Vektor Hostel
Huntfood Külalistemaja > Hunditoidu Külalistemaja
Trofé Restoran-baar > Trohvee-Kohvee
Kohvik Maiasmokk > Kohvik Vaiasmokk
Restoran Osteria il Cru > Restoran Ostja ja Kruu
Butiik-klubi Gloria > Butiik-klubi Kloorija
Pudel Baar > Pudru Baar
Cork Baar > Korgi Baar
Kulinaarne Avastusretk Tallinnas (Tallinn Food Tour) > Kuldnäljane Avastusretk
Restoran Spot > Restoran Täpp
Frank - restoran, bistroo ja kokteilibaar > Krants - restoran ja kokteilibaar
Restoran Q Pizza&Pan > Restoran Kuu Pitsa & Pann
Fotografiska Katusebaar > Fotokraafika Katusebaar
Aasia kohvik > Kaasia kohvik
Baar Mikkeller Vanalinn > Baar Mikukeller
The Babylon Bar > Paabeli Segadus
Food Studio Pimeõhtusöök > Toidutoa Pimeõhtusöök
Tuur "Eesti jookide maitsmine" > Tuur „Eesti kaevude maitsmine“
Restoran Rado > Restoran Raadio
Eesti käsitööõllede degusteerimine Tallinnas > Käsitsi õlletamine
Eesti söögi ja joogi tuur > Eesti söögi ja jooksu tuur
Tallinna vanalinna pühade ekskursioon martsipani töötoaga > Martsipani suur ekskursioon
Tallinna vanalinna pubituur > Vanalinna puhvituur
?me Restoran > !hme Restoran
Literaat kauplus-restoran > Liiteraat kauplus-restoran
Nihe kohvik > Vihe kohvik
C'est La Vie kohvik-restoran > Selline On Elu
Parrot Resto & Bar > Papagoi Resto
Restoran Italini > Restoran Vitaalini
Toidulett Friikabaar > Toidulett Krõbebaar
Pannkoogilett Kooker Raekoja platsil > Pannkoogilett Looder
Peet Ruut restoran > Beet Kuup restoran
Vixen Vinoteek > Rebase Vinoteek
38 restoran > 83 restoran
Eesti Noorsooteatri kohvik > Noorsooteatri kohin
Tšungel restoran ja terrass > Pungel restoran ja terrass
Kohvik IDU Telliskivi > Kohvik IVA
Neitsitorni muuseum-kohvik > Neiutorni muuseum-kohvik
Osteria Allora restoran > Ostja Aloora
Söö nagu eestlane - traditsiooniline Eesti lõunasöök > Söö nagu hobune
Restoran Grill 250° > Restoran Grill 520°
Ühiskokkamine Eesti moodi > Ühispliidamine
Depoo toidutänav > Tepo toidutänav
Balti Jaama Turu tänavatoiduala > Balti Laama Turu toiduala
Pannkoogikohvik Kooker Balti Jaamas > Pannkoogikohvik Looder
Kohvik Vaffel > Kohvik Tahvel
Fotografiska Restoran & Katuseaed > Fotokraafika Restoran
OTTO Restoran > OTI Restoran
Möku baar > Mökumöku baar
Baar Uus Laine > Baar Uus Maine
Meisterkoka keskaegne pidusööming Olde Hansa restoranis > Meisterkoka hiliskeskaegne sööming
La Prima - Itaalia maitsete restoranid > Esimene Itaallane
India restoran Chakra > India restoran Sahkra
Bertolucci restaurant > Pertoluksi restoran
Jäätisekohvik Gelato Ladies > Jäätiseleedid
Junimperium Baar > Kadakariik Baar
Sigmund Freud Bar > Sigmund Rõõm Baar
Junimperium Džinnivabriku tuur > Kadakariigi vabrikutuur
Uulits Tänavagurmee > Kuulits Tänavagurmee
Vegan Restoran V > Taimne Restoran W
Toidulett Baojaam > Toidulett Paojaam
Food Studio kooskokkamine > Toidutoa kooskokkamine
Trühvlite valmistamine martsipanist ja šokolaadist Örrekese õpitoas > Trühvliõpe Värrekese õpitoas
Soo Uulits Tänavagurmee > Soo Kuulits Tänavagurmee
MIX Resto > SEGU Resto
Restoran Farm > Restoran Talu
Bistroo Mary > Bistroo Maali
Restoran Kaerajaan > Restoran Odrajaan
Restoran Controvento > Restoran Vastutuul
Cafe Mademoiselle > Kohvik Preili
Kohvik/pagarikoda Rukis > Pagarikoda Nukis
Baar-Pubi Pööbel > Baar-Pubi Mööbel
Restoran Art Priori > Restoran Kunst Enne
Balti Jaama turg > Balti Laama turg
Olde Hansa restoran > Vanna Hanna restoran
Restoran NOK NOK > Restoran KOPP KOPP
Restoran Stenhus > Restoran Kivimaja
Restoran Chedi > Restoran Teedi
Restoran Dominic > Restoran Doominos
Pierre Chocolaterie > Peetri Šokolaad
Gloria Veinikelder Restoran > Kloorija Keldrirestoran
Restoran Tchaikovsky > Restoran Teekoovski
Keskaegne Kõrts Kolmas Draakon > Keskaegne Kõrts Neljas Traakon
Pubi Hell Hunt > Pubi Hull Kont
Eesti toidu tuur jalgrattal > Toidutuur ühel rattal
Saiakangi Kohvik > Saiakängu Kohvik
Restoran Pegasus > Restoran Lendhobu
Kohvik Kehrwieder > Kohvik Tule Tagasi
Lee Restoran > Pliidi Restoran
Restoran Munga Kelder > Restoran Punga Kelder
Restoran F-hoone > Restoran H-foone
Restoran Cantina Texas > Restoran Söökla Teksas
Rataskaevu Boutique Apartment > Rattakaevu Korterike
Rataskaevu Boutique Apartments luksuslik stuudiokorter saunaga > Rattakaevu saunakorter
Park Inn by Radisson Meriton Conference & Spa Hotel Tallinn > Hotell Pargi Sisse
Rija Old Town Hotel > Riia Vanalinna Hotell
Nunne Boutique Hotel > Munne Butiikhotell
Hotel L\`Ermitage > Hotell Erak
Hestia Hotel Barons > Hotell Vestja Parun
My City Hotel > Minu Linna Hotell
Hotell Cru > Hotell Kruu
Go Hotel Shnelli > Mine Hotell Snelli
Munkenhof Vanalinna Külalistemaja > Munkade Hoov
Meriton Old Town Garden Hotell > Vanalinna Aiahotell
Dream Stay Apartments - korter Raekoja platsi vaatega ja saunaga > Unenäokorter vaatega
Villa Hortensia külaliskorterid > Villa Portensia
Rataskaevu Boutique Apartments külaliskorter terrassi ja kaminaga > Rattakaevu kaminakorter
Rataskaevu Boutique Apartments külaliskorter > Rattakaevu külaliskorter
Dream Stay Apartments - eksklusiivne vanalinna korter aurusaunaga > Unenäokorter auruga
Bob W Telliskivi külaliskorterid > Poob V külaliskorterid
Uue tänava külaliskorterid > Uue sänava külaliskorterid
Ilmarine külaliskorter > Ilmatar külaliskorter
Hotell Telegraaf, Autograph Collection > Hotell Telekraan
Revalia Premium külaliskorterid > Rebaalia külaliskorterid
Sessel Speakeasy Baar > Tugitooli Sosinabaar
X-Baar > Y-Baar
Kohvik Tops > Kohvik Kops
Ööklubi Hollywood > Ööklubi Pühamets
Baar Depeche Mode > Baar Kiirmood
Jazziklubi Philly Joe's > Džässiklubi Villi Juss
Veinibaar Paar Veini > Veinibaar Laar Veini
Original Sokos Hotel Viru Karaokebaar > Karaoke Hölsinki
Coco Loco Karaoke Baar > Karaoke Kokko-Lokko
Mati Maja Pubi > Kati Kaja Pubi
Tondi Resto > Kondi Resto
La Cucina Restoran & Pizzeria > Kukeköök ja Pitsakoda
MuSu resto > SuMu resto
Robert's Coffee kohvikud > Roberti Kohvitass
T1 keskus > Ratta keskus
Kiirtoidurestoran Freya Foodbar Ülemiste > Aeglase Toidu Baar
Kohvik Kringel > Kohvik Pringel
Nõmme jaamarestoran Elsa > Nõmme jaamarestoran Kelsa
Restoran "100" > Restoran "99"
Kohvik Grenka > Kohvik Krõbeleib
Snoob Resto > Snuub Resto
Restoran Mimosa > Restoran Limoosa
Nõmme turg > Nõmme kurg
Hessnery Hotell > Kassneri Hotell
Kreutzwald Hotel Tallinn > Kalevipoja Kämping
Hestia Hotel Susi > Hotell Hunt
Dunten Hotell > Tundeni Hotell
Hotel Marta 8 > Hotell Marta 9
Saunapunkti puhke- ja saunamajad > Vihapunkti saunamajad
Nepi Hotell > Näpi Hotell
Vanamõisa Karavanipark > Vanamõisa Kaamelipark
Centennial Nexus Hotel Tallinn > Sajandi Sõlme Hotell
Tallinn Apartment Hotel > Tallinna Korteri Võõrastemaja
Nelijärve Puhkekeskuse Pubi > Viiejärve Puhkuse Pubi
Pagariäri Saialill > Pagariäri Leivalill
Piparkoogi kaunistamise töötuba > Piparkoogi söömise töötuba
Tarmere kanepi- ja toortatratoodete tuur ja õpituba > Tatrapudru tuur ja tukatuba
Sonda kõrts > Konda kõrts
Taevaskoja Lättekoda kauplus - kohvik > Taevaskoja Lättemoka kohvik
Kraine kohvik-pagar > Kraana kohvik-pagar
T19 Resto > Üheksateist Auku
Saku Pruulikoja Pubi > Naabri Pruulikoja Pubi
Veriora Apartment Külaliskorter > Veriora Voodikorter
Lahepere Villa kodumajutus > Lahepäeva Villa
Villa Kloogarannas > Pilla Kloogarannas
Puhkemaja Shanti Aasamaja > Puhkemaja Vaikne Aas
Puhkemaja Shanti Metsamaja > Puhkemaja Vaikne Mets
Valgemetsa Mõtteruum > Valgemetsa Mõttepaus
Kerro Residence > Kärru Residents
Kajamaa puhkemaja > Kajaka puhkemaja
Tamsalu Wallamaja > Tamsalu Vallatu Maja
Nelijärve Puhkekeskuse hostel > Viiejärve hostel
Nelijärve Puhkekeskuse puhkemajad > Viiejärve puhkemajad
Nelijärve Puhkekeskus ja puhkemajad > Viiejärve Puhkekeskus
`
const names=new Map(lines.trim().split('\n').map(l=>l.split(' > ')))
const spares=['Sprotisahver','Sõõrikusaar','Kilukarbi Kohvik','Kringliklubi','Räimeraudtee']

// The made-up name and, for a chain, its sign colours. Schools, churches and other public places stay
// as they are. By a station an unlisted business gets a spare name; elsewhere (known=true) it stays.
// Links go too, as they lead to the real business.
// B1607: known='invent' (a town centre from server/town-places.json.gz) makes an unlisted business a name of its own.
export function parody(place,known=false){
  if(!business.includes(place.kind))return place
  const chain=chains.find(c=>c.match.test(place.name)),listed=chain?.name||names.get(place.name)
  if(!listed&&known===true)return place
  const name=listed||(known==='invent'?invent(place):spares[Math.abs(place.id)%spares.length]),{site,url,...rest}=place
  return {...rest,name,...chain&&{sign:chain.sign}}
}

// B1607: a made-up name from the place's id: a word of the town and a noun of its kind ("Toome Poeke", "Kassi Kohvik"),
// never a real brand: no word of the real name is kept.
const words=['Toome','Emajõe','Kassi','Tähe','Rüütli','Kivisilla','Tudengi','Supi','Karlova','Ropka','Tähtvere','Vaksali','Annelinna',
  'Jänese','Muhe','Lusti','Rõõmsa','Kollase','Sinise','Rohelise','Pirni','Õuna','Kaneeli','Kase','Lepa','Pärna','Vahtra','Kuu','Päikse',
  'Tiigi','Pikk','Lai','Kitsa','Kõvera','Väikse','Suure','Kuke','Varblase','Siili','Vihmavarju','Kella','Kõnnu','Laulu','Kolme Tudengi']
const nouns={
  pood:['Poeke','Pood','Äri','Butiik','Laat','Kauplus','Kaubakelder','Nurgapood','Lett','Kaubalaud'],
  toitlustus:['Kohvik','Söögituba','Pubi','Bistroo','Kõrts','Baar','Pannkoogikoda','Pagarikoda','Suupistebaar','Supiköök'],
  apteek:['Apteek','Rohupood','Ravimilett'],pank:['Hoiupank','Rahakamber','Laenukassa'],post:['Pakikapp','Postituba'],
  majutus:['Hostel','Külalistemaja','Võõrastemaja','Hotell','Öömaja'],ooklubi:['Ööklubi','Tantsukelder']}
export function invent(place){
  let h=Math.abs(place.id|0)||1
  const pick=list=>{h=Math.imul(h^h>>>13,2654435761)>>>0;return list[h%list.length]}
  const real=new Set(String(place.name||'').toLowerCase().split(/[^\p{L}]+/u))
  for(let k=0;k<20;k++){const w=pick(words),n=pick(nouns[place.kind]||nouns.pood);if(!real.has(w.toLowerCase())&&!real.has(n.toLowerCase()))return w+' '+n}
  return 'Kolme Tudengi '+(nouns[place.kind]||nouns.pood)[0]
}
