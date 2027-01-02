// B1076: every key, mouse and touch control in one table. The settings (H, controls.js) draw the
// keyboard and the grouped list from it, so a new feature adds one line here.
// keys: KeyboardEvent.code values ('Shift' stands for both Shift keys), or a plain word for the
// mouse; short: the word on the key cap, one per key or one for all; where: when it applies;
// spot: an E that only works at one place, listed apart so the E key stays readable.
export const groups=[
  {name:'Liikumine',color:'#4fa3ff'},
  {name:'Sõidukid',color:'#3fcf8e'},
  {name:'Võitlus',color:'#ff6b5e'},
  {name:'Suhtlus',color:'#c58bff'},
  {name:'Kaart ja telefon',color:'#ffd21f'},
  {name:'Muu',color:'#5fd8d0'}
]
const L='Liikumine',S='Sõidukid',V='Võitlus',U='Suhtlus',K='Kaart ja telefon',M='Muu'
const digits=(a,b)=>Array.from({length:b-a+1},(_,i)=>'Digit'+(a+i))
export const bindings=[
  // Liikumine
  {keys:['KeyW','KeyA','KeyS','KeyD'],short:['edasi','vasakule','taha','paremale'],group:L,where:'jalgsi',text:'Kõnni. Kaks kiiret A, D või S vajutust teevad põike.'},
  {keys:['Shift'],short:'jookse',group:L,where:'jalgsi',text:'Jookse. Kohv ja energiajook teevad jooksu kiiremaks.'},
  {keys:['CapsLock'],short:'aeglaselt',group:L,where:'jalgsi',text:'Aeglane kõnd sisse või välja. Shift jookseb ka siis.'},
  {keys:['Space'],short:'hüppa',group:L,where:'jalgsi',text:'Hüppa. Seina ees hoia all, et katusele ronida; lase lahti ja vajuta uuesti seinahüppeks. Auto, madala müüri või aia ees hoia all, et üles või üle ronida. Auto katusel ja kapotil saab seista ning sõitev auto või buss viib kaasa.'},
  {keys:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'],short:'vaata',group:L,where:'ilma hiireta',text:'Pööra ja vaata ringi, kui hiir pole mängu küljes.'},
  {keys:['KeyE','Space','KeyA','KeyD','KeyW','KeyS'],group:L,where:'paraplaaniga',text:'E laenutab Patkuli vaateplatvormil või Toompuiestee 35 katusel (liftiga üles) paraplaani €5 eest. Hüppa alla ja vajuta õhus Space: kuppel avaneb. A ja D pööravad, W lendab kiiremini, S aeglasemalt; S vahetult enne maad annab pehme maandumise. Patkulil saab valida ka punktilennu: rõngad, märk ja edetabel, E viib kohe uuesti üles. Maandu maale, katusele või vette; sein paneb kupli korraks kokku.'},
  {keys:['KeyG'],short:'kuku',group:L,where:'jalgsi linnas',text:'Kuku pikali ja tõuse uuesti.'},
  {keys:['Comma'],short:'vaade',group:L,where:'jalgsi ja sõidukis',text:'Vaheta vaadet ringiratast: kolmas isik, esimene isik (autos kapotil) ja kinokaamera.'}, // B1134, B1135
  {keys:['Period'],short:'õlg',group:L,where:'jalgsi',text:'Vaheta kaamera õlga (ka hiire keskmine nupp). Seina ees läheb kaamera ise teise õla taha.'}, // B1124
  {keys:['Ratas'],short:'lähemale',group:L,where:'jalgsi ja sõidukis',text:'Ratas toob vaate lähemale või viib kaugemale, jalgsi ja sõidukis eraldi; valik jääb meelde. Telefonis kahe sõrmega. Sihtides või Shiftiga vahetab ratas relva.'}, // B1780
  {keys:['Hiir'],group:L,where:'kõikjal',text:'Klõpsa mängu, et hiir kinni püüda, siis liiguta vaatamiseks. Ilma püüdmata lohista.'},
  {keys:['Escape'],short:'vabasta',group:L,where:'kõikjal',text:'Vabasta hiir. Sulgeb ka akna, vestluse ja telefoni.'},
  {keys:['Tab'],short:'menüü',group:K,where:'kõikjal',text:'Ava või sulge menüü: kaart, riietus, telefon, statistika, tegevused, heli, muusika, viga ja juhtimine. Nende klahvid töötavad ka menüüta.'},
  // Sõidukid
  {keys:['KeyE'],short:'kasuta',group:S,where:'kõikjal',text:'Kasuta kollase vihje tegevust. Mitme valiku korral liigu nooltega ja kinnita E või Enteriga. Ilma vihjeta avab E tänaval tegevuste menüü.'},
  {keys:['KeyW','KeyS','KeyA','KeyD'],group:S,where:'sõidukis',text:'W gaas, S pidur ja tagurpidi (W ja S koos pidurdavad), A ja D rool. Hiir vaatab ringi. Märg tee, muru, lumi ja jää pikendavad pidurdusteed.'},
  {keys:['Space'],group:S,where:'sõidukis',text:'Käsipidur: tagarattad lukku, autoga triiv.'},
  {keys:['KeyC','BracketRight','BracketLeft','NumpadAdd','NumpadSubtract'],short:[null,'+5','−5','+5','−5'],group:S,where:'autos ja mootorsõidukis',text:'Püsikiirushoidja: C hoiab praegust kiirust (vähemalt 10 km/h) ja lülitab välja, ] või Num+ lisab 5 km/h, [ või Num− võtab 5 km/h maha. Spidomeetril ⟳ ja seatud kiirus. W kiirendab ajutiselt, lahti lastes tuleb auto seatud kiirusele tagasi. Pidur (S või Space), kokkupõrge, liiga järsk kurv või libisemine ja väljumine lülitavad välja. Puldil L1, seatud kiirust muudavad D-pad üles ja alla.'}, // B1694
  // B2114 (cab.js)
  {keys:['Comma'],group:S,where:'veoautos',text:'Vaade kabiini, kust näed armatuurlauda ja mõlemat külgpeeglit.'},
  {keys:['KeyG'],group:S,where:'veoauto kabiinis',text:'Vaata paremasse peeglisse, vasakusse peeglisse ja jälle ette.'},
  {keys:['ShiftLeft','KeyZ'],short:['käik üles','käik alla'],group:S,where:'veoautos, käigukast käsitsi',text:'Käik üles ja alla. Käsitsi käigukasti saab valida seadetes (Juhtimine).'},
  {keys:['KeyB'],short:'aeglusti',group:S,where:'veoautos',text:'Aeglusti kolmes astmes: hoiab mäest alla sõites kiirust. Gaasi andes ei tee see midagi.'},
  {keys:['KeyQ','KeyT'],short:['vasak suunatuli','parem suunatuli'],group:S,where:'veoautos',text:'Suunatuled. Kustuvad ise, kui pööre on tehtud.'},
  {keys:['KeyU'],short:'kaugtuled',group:S,where:'veoautos',text:'Kaugtuled ja lähituled.'},
  {keys:['KeyY'],short:'raadio',group:S,where:'veoautos',text:'Raadio: järgmine jaam, pärast viimast jääb vait.'},
  {keys:['KeyK'],group:S,where:'autos, Heldur kõrval',text:'Kaardi-Heldur vait või jälle rääkima; valik jääb meelde. Teda saab kutsuda ja ära saata telefonist (Kaardilugeja).'}, // B1953
  {keys:['KeyU'],short:'turbo',group:S,where:'Turbo 62 boksis',text:'Osta autole 35% kiirem kiirendus €75 eest.'},
  {keys:['KeyU'],group:S,where:'oma autoga Jasperi boksis',text:'Vaheta rehvid: suve-, talve- või kruusarehv, komplekt alates €60.'}, // B2291
  {keys:['KeyY'],short:'lugu',group:S,where:'autos pärast rehvivahetust',text:'Lugu autos sisse või välja; valik jääb meelde. Seda kuulevad ka teised läheduses.'},
  {keys:['KeyL'],short:'uksed',group:S,where:'liinibussi või trolli roolis',text:'Ava või sulge bussi uksed, kui see seisab.'}, // B2443
  {keys:['KeyL'],short:'takso',group:S,where:'varastatud Taksos',text:'Alusta või lõpeta taksotööd: peata lehvitava jalakäija juures ja vii ta kollase nööpnõela juurde.'},
  {keys:['KeyE'],group:S,where:'peatuses',text:'Mine bussi, trolli või trammi peale ja vali, kus maha minna. Sõidu ajal avab E peatuste, kiirkerimise ja väljumise valikud.'},
  {keys:['KeyT'],group:S,where:'bussis',text:'Vali sihtpeatus uuesti.'},
  {keys:['KeyK'],group:S,where:'bussis',text:'Kiirkeri sihtpeatusse.'},
  {keys:['KeyK'],group:S,where:'raudteejaama perroonil',text:'Kiirkeri ootamine (kui sa parajasti ei kakle): järgmine rong seisab kohe avatud ustega perroonil. Jaama aknas (E) saad oodata ka rongi, mis läheb valitud jaama.'}, // B2161
  {keys:['KeyE','KeyK'],group:S,where:'praamil',text:'E ostab praamipileti (€3 jalgsi, €10 sõidukiga), K kiirkerib teisele kaldale koos oma sõidukitega.'},
  {keys:digits(1,9),group:S,where:'peatuste nimekirjas',text:'Vali peatus numbriga.'},
  {keys:['KeyG','KeyW','KeyA','KeyS','KeyD','KeyE'],group:S,where:'bussis',text:'G tõuseb püsti ja istub, püsti WASD kõnnib bussis ringi, E vabal istmel istub.'},
  {keys:['KeyC'],group:S,where:'Kaugliinibussis',text:'Aknakoht või vaade väljast.'},
  {keys:['KeyE','KeyG'],group:S,where:'traktoris',text:'Lapitalus tagurda haakeseade haagise või kultivaatori tiisli juurde, E haagib külge ja G lahti. Kultivaator kaevab sinu peenrad üles, E heinapalli juures laadib selle varudesse.'}, // B1563
  {keys:['KeyC','KeyG','KeyE'],group:S,where:'rongis',text:'C või G tõuseb aknakohalt püsti ja istub vabale kohale, E avatud uksel väljub. T sihtjaam, K kiirkeri.'},
  {keys:['KeyE','KeyX'],group:S,where:'tellitud taksos',text:'Välju enne kohale jõudmist, makstes läbitud maa eest.'},
  {keys:['KeyW','KeyS','KeyA','KeyD','KeyE'],group:S,where:'paadis',text:'W ja S gaas, A ja D tüür, E astub kai või ranna ääres maha.'},
  {keys:['Shift','Space'],group:S,where:'allveelaevas',text:'Shift sukeldub, Space tõuseb. Haaratsi juures laseb Space selle alla, sonari juures ütleb kaja kaptenile.'}, // B2212
  {keys:['KeyR','KeyB'],group:S,where:'allveelaevas',text:'R: sonar, siis haarats, siis tagasi. B: periskoop, sügaval ninaaken, kus hiir suunab lampi. Kaasasõitja saab sama teha.'},
  {keys:['KeyW','KeyS','KeyA','KeyD','Space','Shift','KeyE'],group:S,where:'kopteris',text:'W ja S kalle, A ja D pööre, Space üles, Shift alla. Maandu aeglaselt, siis E väljub.'},
  {keys:['KeyW','KeyS','KeyA','KeyD','Space','Shift','KeyE'],group:S,where:'lennukis',text:'W lisab ja S vähendab gaasi (maas pidurdab), A ja D pööre, Space tõstab nina, Shift laseb alla. Kui lennuk seisab, siis E väljub.'},
  {keys:['KeyE','KeyC','KeyK'],group:S,where:'lennujaama piletikassas ja reisilennukis',text:'E ostab lennupileti, C vahetab aknakoha ja vaate väljast, K kiirkerib stardini ja edasi piirini.'},
  {keys:['KeyE','KeyA','KeyD','KeyS','KeyW','Space','KeyX'],group:S,where:'suusamäel',text:'E laenutab onnist suusad või lumelaua ja viib tõstukiga üles. A ja D kurv, S pidurdab külg ees, W uisutab tasasel. Hoia Space ja lase lahti, et hüpata: mida kauem, seda kõrgemale. X võtab suusad ära.'},
  {keys:['KeyA','KeyD','KeyW','KeyS','KeyQ','KeyF'],group:S,where:'suuskadel õhus',text:'A ja D pööre, W salto, S tagurpidi salto, hoia Q ninahaardeks ja F sabahaardeks. Maandu suusad sõidusuunas, ka selg ees. Puhtad trikid järjest annavad rohkem punkte.'},
  // Võitlus
  {keys:['Vasak klõps'],group:V,where:'linnas',text:'Tulista. Rusikatega löö. Kohe pärast tõrjet: Nokauthaak.'},
  {keys:['Parem nupp'],group:V,where:'jalgsi',text:'Hoia, et sihtida: kaamera tuleb lähemale ja lask läheb täpselt risti. Rusikatega jalahoop.'},
  {keys:['Ratas'],group:V,where:'linnas',text:'Sihtides või Shiftiga vaheta relva.'},
  {keys:digits(1,4),short:['püstol','automaat','haavel','snaiper'],group:V,where:'linnas',text:'Püstol, automaat, haavlipüss või snaiperipüss. Osta relvapoest Ringraja ja haigla vahel.'},
  {keys:['Digit0'],short:'rusikad',group:V,where:'linnas',text:'0 vahetab rusikate ja relva vahel.'},
  {keys:['KeyK'],short:'jalahoop',group:V,where:'rusikatega',text:'Jalahoop.'},
  {keys:['Semicolon'],short:'lukusta',group:V,where:'jalgsi',text:'Lukustu sihtmärgile risti lähedal (puldil R3): raam näitab, kelle peal, ja vaade jälgib teda. Hiire või pulgaga kiire tõmme vahetab sihtmärgi, uus vajutus laseb lahti. Kaugus, sein vahel või kadunud sihtmärk lõpetab luku. Tugevus juhtimise seadetes: väljas, pehme või kõva.'}, // B1164
  {keys:['Quote'],short:'varju',group:V,where:'jalgsi',text:'Varju katte taha (puldil R1): sein, pargitud auto, prügikast, kast või madal aed kuni 1,5 m kaugusel. Madala taga kükitad, kõrge vastu seisad. A ja D liiguvad mööda katet ja peatuvad servas. Sihtimine tõuseb üle katte või astub nurga tagant välja, lahti laskmine viib tagasi. Uus vajutus, jooks, hüpe või eemale liikumine lõpetab. Kate peatab teiselt poolt tulevad kuulid.'}, // B1170
  {keys:['KeyZ'],short:'kaitse',group:V,where:'jalgsi',text:'Hoia, et kaitsta. Vajuta just enne lööki, et tõrjuda.'},
  {keys:['Digit9'],short:'erilöök',group:V,where:'rusikatega',text:'Tuulerattalöök: kolm tabavat lööki laevad selle.'},
  {keys:['KeyR'],short:'padrunid',group:V,where:'kõikjal',text:'Osta käesolevale relvale 30 padrunit €10 eest.'},
  {keys:['KeyQ'],short:'granaat',group:V,where:'linnas',text:'Viska granaat (kuni viis, relvapoest). Plahvatab 2,2 s pärast.'},
  {keys:['Digit5'],short:'mullid',group:V,where:'jalgsi linnas',text:'Mullibazooka: konfetti lööb teised pikali, laeb 8 s.'},
  {keys:['Digit6'],short:'droon',group:V,where:'jalgsi linnas',text:'Lennuta drooni (relvapoest).'},
  {keys:['KeyE','Ratas','KeyZ','Shift'],group:V,where:'Pika Hermanni tornis',text:'E torni jalamil viib üles, seal võtab E snaipripüssi. Sihikus ratas või Z suurendab, Shift hoiab hinge. Lõhu õhupalle linna kohal. Rahulikus režiimis ei saa.'},
  {keys:['KeyW','KeyA','KeyS','KeyD','Space','Shift','KeyZ','KeyQ','Digit6','KeyX'],group:V,where:'droon lendab',text:'WASD lendab, Space üles, Shift või Z alla, klõps või Q heidab pommi punasele ringile, 6 või X kutsub tagasi.'},
  {keys:['KeyP'],short:'rahu',group:V,where:'linnas',text:'Rahulik režiim sisse või välja. 5 s loendus katkeb, kui tulistatakse.'},
  // Suhtlus
  {keys:['Backquote'],short:'räägi',group:U,where:'teiste lähedal',text:'Hoia all ja räägi: kuulevad mängijad kuni 30 m kaugusel samas kohas, mida lähemal, seda valjemalt. Mikrofoni luba küsitakse esimesel vajutusel, mikrofoni saad proovida seadetes: Heli. Eesti klaviatuuril ˇ-klahv 1 vasakul. Rääkija pea kohal on 🎙.'},
  {keys:['Enter'],short:'vestlus',group:U,where:'kõikjal',text:'Vestle lähedal olevate mängijatega. Enter saadab, Esc sulgeb.'},
  {keys:['KeyE',...digits(1,3)],group:U,where:'jalakäija juures',text:'E alustab juttu, 1–3 valib vastuse. Eemaldu 4 m, et lõpetada.'},
  {keys:['KeyT'],short:'grafiti',group:U,where:'seina ees',text:'Kirjuta seinale grafitit, vali värv, Enter pihustab, Esc tühistab.'},
  {keys:['Digit7'],short:'lemmik',group:U,where:'linnas',text:'Jaluta oma kassi või koera. Võta loom Varjupaigast kontori kõrval.'},
  // Kaart ja telefon
  {keys:['KeyM'],short:'kaart',group:K,where:'kõikjal',text:'Kaart: sihtkoht, kuni 8 punktiga tee, missioonid, mängud ja kohad. Ctrl + klõps või L lisab teele punkti.'},
  {keys:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Equal','Minus'],group:K,where:'kaardil',text:'Nooled liigutavad, + ja − suumivad (ka ratas, näpuga või nuppudega).'},
  {keys:['KeyJ'],group:K,where:'kaardil',text:'Nimekirja „Missioonid“ ja tagasi kaardile. Nimekirjas käivad nooled üle ridade ja kaart liigub kaasa, Enter avab.'},
  {keys:['KeyT'],group:K,where:'kaardil',text:'Telli takso kaardile pandud nööpnõela juurde. T tühistab ka ootava takso.'},
  {keys:['KeyK'],group:S,where:'tellitud taksos',text:'Kiirkeri sihtkohta ja maksa sõidu hind. Takso telefonis (O) otsib aadressi, linna või koha.'},
  {keys:['Equal','Minus'],short:['suumi','suumi'],group:K,where:'väike kaart',text:'Suumi väikest kaarti kõndides või sõites.'},
  {keys:['KeyO'],short:'telefon',group:K,where:'kõikjal',text:'Telefon: tasuta sõnumid, Kaamera ja Pildisein. Kaameras pildistab Enter või tühik. Esc läheb tagasi, O sulgeb. Arvutis saab telefon käes W A S D-ga edasi kõndida.'},
  {keys:digits(1,9),group:K,where:'telefoni avalehel',text:'Ava rakendus numbriga.'},
  {keys:['KeyI'],short:'näitajad',group:K,where:'kõikjal',text:'Mina: aeg, raha, teekond, maine, kogud ja teod piltidena.'},
  {keys:['KeyH'],short:'seaded',group:K,where:'kõikjal',text:'Seaded: pilt, heli, kaamera, juhtimine, pult ja klahvid.'},
  {keys:['F2'],short:'viga',group:K,where:'kõikjal',text:'Teata veast: vali klõpsu või puudutusega asi või koht ja kirjelda, mis on valesti. Enne saatmist näed kõike, mis läheb; nime ega pilti ei saadeta.'},
  {keys:['KeyC'],short:'riided',group:K,where:'kodus või Riidepoes',text:'Vaheta riideid. Kinnita salvestab, Loobu jätab vanad.'},
  // Muu
  {keys:['Slash'],short:'vari',group:M,where:'vihma või lumega',text:'Ava või sulge vihmavari (klahv parema Shifti kõrval), ka tõukeratta ja jalgratta seljas. Hoia all, et valida, milline. Autos, toas ja võitluses läheb see ise ära ja tuleb tagasi.'}, // B1787
  {keys:['KeyV'],short:'heli',group:M,where:'kõikjal',text:'Heli sisse või välja.'},
  {keys:['KeyN'],short:'muusika',group:M,where:'kõikjal',text:'Muusika: chill house, hard rock, klassika või väljas.'},
  {keys:['KeyX'],short:'lahku',group:M,where:'kõikjal',text:'Lahku minimängust, katkesta kulleritöö, linnajooks, poeskäik või kontoritöö.'},
  {keys:['KeyF'],short:'haara',group:M,where:'jalgsi',text:'Võta kast või pane see ette maha. Sihi teisele kastile, et laduda. Tänaval haarab F lähima koonuse, papp- või puukasti, kohvikutooli (kannad käes) või prügikasti (lohistad, kõnd on aeglasem; puldil △). F uuesti laseb lahti sinu enda hooga, klõps (R2) viskab sihtimise suunas.'}, // B1159
  {keys:['KeyF'],group:M,where:'toit käes',text:'Võta amps või lonks. Iga amps annab osa elust või kiirusest, kuni toit on otsas.'},
  {keys:['KeyJ'],short:'kuller',group:M,where:'linnas',text:'Võta kulleritöö, korja ja vii kohale kollase rombi juures.'},
  {keys:['KeyY'],short:'õhuabi',group:M,where:'kui raadio on käes',text:'Kutsu päästekopter.'},
  {keys:['KeyU'],group:M,where:'abistamisülesandel',text:'Loobu ülesandest.'},
  {keys:['KeyB','Digit8'],short:['kiikar','kiikar'],group:M,where:'linnas ja paadis',text:'Kiikar: B või 8 avab ja sulgeb.'},
  {keys:['KeyB','KeyR','Delete','KeyZ','KeyQ','KeyE','Escape'],short:[null,null,'kustuta'],group:M,where:'Korter',text:'B kujundusvaade: klõps paneb, lohistus liigutab, R pöörab, Del kustutab, Z võtab tagasi, Q ja E pööravad vaadet, Esc või B tagasi kõndima.'},
  {keys:['KeyF','KeyE'],group:M,where:'Klotsisõda',text:'F võtab klotsi ja paneb maha või vette sillaks, E lükkab klotsi või silla otsa ära.'},
  {keys:['KeyF','KeyE','KeyT','KeyQ'],group:M,where:'Kasiino, pokker',text:'E istu lauda; seal F koputa või maksa, E tõsta, T muuda tõstu suurust, Q loobu, X tõuse lauast.'},
  {keys:['KeyE','KeyT','KeyQ','KeyC','KeyF','KeyX'],group:M,where:'Kasiino, rulett',text:'Hiir või nooled valivad koha, klõps või E paneb žetooni, T vahetab žetooni, Q võtab viimase tagasi, C tühjendab, F kordab eelmist panust või laseb kuuli veerema, X tõuse lauast.'},
  {keys:['KeyE','KeyQ','KeyT','KeyF','KeyX'],group:M,where:'Kasiino, mänguautomaat',text:'E keerutab, Q vähendab ja T suurendab panust, F näitab võitude tabelit, X tõuse püsti. Boonusmängus valivad nooled, E kinnitab; võid ka ekraanile vajutada.'},
  {keys:['KeyE','KeyF','KeyX'],group:M,where:'Kasiino, õnneratas',text:'Lohista ratast hiire või sõrmega või vajuta E, kui hoog on suur. F näitab võimalusi, X astu eemale.'},
  {keys:['KeyA','KeyD','KeyW','KeyS','Space','KeyC','KeyF','KeyQ','KeyR','KeyX'],group:M,where:'Kodu, piljard',text:'A ja D sihivad, W ja S muudavad tugevust, nooled valivad, kuhu valget palli lööd, Shift täpsustab, Space või E lööb. C vahetab vaadet, F liigutab valget palli, kui see on käes, R alustab uut ringi, Q näitab reegleid, X lahku.'},
  {keys:['KeyE','KeyF','KeyQ','KeyT','KeyX'],group:M,where:'Kodu, pokker',text:'F koputab või maksab, E tõstab, T valib tõstu suuruse, Q loobub, X tõuseb lauast. Enne õhtut: T pikkus, F naabrid, E alusta.'},
  {keys:['KeyF','KeyQ','KeyA','KeyD'],group:M,where:'Jääkeegel',text:'Hoia F ja lase lahti viskeks, Q keerutus, A ja D siht.'},
  {keys:['KeyF'],group:M,where:'Viis miinust',text:'Hoia F, et jõudu koguda, lase lahti rohelisel.'},
  {keys:['Space','KeyQ','KeyE','KeyF','KeyR','KeyA','KeyD'],group:M,where:'Rulahoov',text:'Space hüppab, õhus Q kickflip, E heelflip, F 360 shove-it ja R 360 flip, A ja D pööravad.'},
  {keys:['KeyF'],group:M,where:'Tehvandi K90',text:'F hoovõtt ja äratõuge.'},
  {keys:[...digits(1,4),'KeyF','KeyA','KeyD','KeyT'],group:M,where:'Jõusaal',text:'1–4 valib masina, F tõstab ja jookseb, A ja D hoiavad tasakaalu või vahetavad kätt, puhta sarja järel F veel üks ja E kirja. T jätab trenniriided linnas selga.'},
  {keys:[...digits(1,8),'KeyF'],group:M,where:'Prooviruum',text:'1–8 mängi noote, F lahku pillist.'},
  {keys:[...digits(1,4),'KeyF'],group:M,where:'Laulupidu',text:'1–4 laula noote, F lahku.'},
  {keys:['KeyE'],group:M,where:'Teemandirööv',text:'Kahekesi. Vali roll, süüta tuled või kogu kristallid ja naase oma ringi.'},
  {keys:digits(1,4),group:M,where:'Värvitehas',text:'Sorteeri klotsid 1–4.'},
  {keys:['KeyF','KeyJ'],group:M,where:'Kõik koos ja mööda',text:'F iga silbi peal, pikal noodil hoia all, J plaksuta.'},
  {keys:['KeyF'],group:M,where:'Elva hiphopifestival',text:'Löö rütmi.'},
  {keys:['KeyG',...digits(1,3)],group:M,where:'Triinu baar',text:'G tantsi, 1–3 tantsuliigutused, E leti juures ostab joogi.'},
  {keys:['KeyG'],group:M,where:'Tõukside Liidu kontor',text:'Tee pilti.'},
  {keys:['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','Space','Digit1','Digit2','Escape'],group:M,where:'Raudkoridor',text:'Mäng kontori arvutis: WASD liigub, hiir või ← → pöörab, klõps, Space või Ctrl tulistab, 1 klammerdaja, 2 naelapüss, Esc väljub. Rekord jääb brauserisse.'},
  // E at one place: shown apart, under "E kohtades".
  {keys:['KeyE'],spot:true,where:'kohvikus, restoranis, pubis',text:'Vali leti ees liikudes, telli E-ga ja söö või joo F-iga.'},
  {keys:['KeyE'],spot:true,where:'kaugbussi keskel',text:'Tasuta kohv: tõuse G-ga püsti, pöördu automaadi poole, E. Joo F-iga.'},
  {keys:['KeyE'],spot:true,where:'sinine koolimarker',text:'Viktoriin (viis õiget annab 10% kiirema jooksu) või Inimkonna viimane eksam: vastus hiirega või 1–6.'},
  {keys:['KeyE'],spot:true,where:'kontori arvuti',text:'Programmeerimistöö: vali õige rida, käivita testid, anna pilet üle. Või Mängi: Raudkoridor.'},
  {keys:['KeyE'],spot:true,where:'Toompuiestee 35 liftis',text:'E kutsub lifti ja vajutab nuppu, mida vaatad; 0, 3 ja 4 sõidavad kohe fuajeesse, kontorisse ja katusele.'},
  {keys:['KeyE'],spot:true,where:'kontori ukse ees hommikul 9.30–10.00',text:'Räägi püstijala-koosolekul ise: vali, mida tegid eile, mida teed täna ja mis takistab.'},
  {keys:['KeyE'],spot:true,where:'kontori külmik',text:'Poeskäik Toidupoodi Kupee tänaval.'},
  {keys:['KeyE'],spot:true,where:'stardikaar Hirvepargis',text:'Linnajooks: start kümme sekundit pärast liitumist.'},
  {keys:['KeyE'],spot:true,where:'Balti jaam ja jaamad',text:'Rongiga teise linna.'},
  {keys:['KeyE'],spot:true,where:'Paadisadam',text:'Vali Kalapaat või Jaht. Kai kiikar.'},
  {keys:['KeyE'],spot:true,where:'Korteri uks kontoris',text:'Oma korter, võti €75.'},
  {keys:['KeyE'],spot:true,where:'Juuksur 62 tool',text:'Uus soeng ja värv tasuta.'},
  {keys:['KeyE'],spot:true,where:'Varjupaik',text:'Võta kass või koer.'},
  {keys:['KeyE'],spot:true,where:'jõululaat Raekoja platsil',text:'Glögi ja toit (20. nov – 7. jaan).'},
  {keys:['KeyE'],spot:true,where:'Ehitusplats Raplas',text:'Krunt €50, puud ja maja ehitus.'},
  {keys:['KeyE'],spot:true,where:'Rasmus Rändpill',text:'Jootraha €1–5.'},
  {keys:['KeyE'],spot:true,where:'langenud mängija kott',text:'Kes hukkub, sellest jääb 4 minutiks kott: osa rahast ja padrunitest. Jõua oma koti juurde esimesena.'},
  {keys:['KeyE'],spot:true,where:'romu kõrval',text:'Remont €15.'},
  {keys:['KeyE'],spot:true,where:'„?” inimene tänaval',text:'Abistamisülesanne.'}
]
// On a touchscreen there are no keys: these are the on-screen controls.
export const touch=[
  ['Vasak pöial','Juhtkang tuleb sinna, kuhu puudutad: kerge lükkamine kõnnib, ääreni jookseb. Sõidukis üles gaas, alla pidur, küljed rool.'],
  ['Parem pool','Lohista, et ringi vaadata.'],
  ['Löö, Tulista','Rusikatega löök, hoia kauem, et kaitsta. Relvaga tulista, automaadiga hoia.'],
  ['Hüppa','Hoia, et seinale, autole või aiast üle ronida.'],
  ['Siht, Jalahoop','Puuduta sihtimiseks ja uuesti lõpetamiseks. Rusikatega jalahoop.'],
  ['Gaas, Pidur','Sõidukis: hoia gaasi või pidurit, juhtkang keerab rooli. Käsipidur triivib.'],
  ['Relva nupp','Järgmine relv, viimase järel rusikad.'],
  ['Kollane nupp','Ilmub, kui lähedal saab midagi teha (autosse, uksest sisse…).'],
  ['Väikesed nupud','Granaat, droon, padrunid, amps, ⏩ ja minimängu klahvid, kui need sobivad.'],
  ['☂ Vari','Ilmub, kui sajab: puudutus avab või sulgeb vihmavarju, hoia all, et valida, milline.'],
  ['Välju, Lahku','☰ all: sõidukist välja või minimängust, taksost, kulleritööst lahku.'],
  ['⏩','Kiirkeri bussi, trolli, trammi, rongi või kaugbussi sõit sihtpeatusse (ilma sihtpeatuseta vali see enne) või tellitud takso sõit kohale, nagu K.'],
  ['Suuskadel','Hoia Hüppa ja lase lahti, et hüpata. Juhtkang keerab, uisutab ja pidurdab, õhus pöörab ja teeb saltot. Haare 1 ja 2 haaravad suusast.'],
  ['Droon, kopter','Üles ja Alla; droonil Pomm.'],
  ['Raudkoridor','Kontori arvuti mängus liigub vasak pool, parem pool pöörab, Tuli tulistab, Relv vahetab ja ✕ väljub.'],
  ['☰','Kaart, Telefon, Seaded ja Lahku. Vestlus ja Mina on telefonis, riided kapi või poe peegli ees. Kaart avaneb ka minikaardi puudutusest.'],
  ['🎙 Räägi','Hoia all ja räägi lähedal olevate mängijatega (kuni 30 m). Ilmub, kui keegi on lähedal.'],
  ['Ainult klaviatuur','G kukkumine ja nooleklahvid.']
]
// What a key code looks like on a chip in the list.
const names={Space:'Space',Shift:'Shift',Enter:'Enter',Escape:'Esc',Delete:'Del',Equal:'+',Minus:'−',
  Backquote:'ˇ',Semicolon:'Ö',Quote:'Ä',Slash:'-',Comma:',',Period:'.',BracketLeft:'[',BracketRight:']',NumpadAdd:'Num+',NumpadSubtract:'Num−',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'}
export const keyName=c=>names[c]||c.replace(/^(Key|Digit)/,'')
// The labels per key code, first binding first: the key cap shows the first short word.
export function byKey(){
  const m=new Map()
  for(const b of bindings)b.keys.forEach((k,i)=>{
    const short=Array.isArray(b.short)?b.short[i]:b.short
    if(!m.has(k))m.set(k,{short:null,group:null,list:[]})
    const e=m.get(k)
    if(short&&!e.short){e.short=short;e.group=b.group}
    e.list.push(b)
  })
  return m
}
