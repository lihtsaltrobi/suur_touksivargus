// B1781: every word of the story „Udune foto“ (zurr-rules.js): who speaks, with which voice, the talks as small trees and what is
// called out on the way. Nothing here is from a film; all people, the office and its forms are made up. voiced: each line with its
// speaker's voice for tools/voice-lines.mjs. A node: {who, text, answers: [[label, next, do]]}; next '' ends the talk, do is what
// happens then (zurr.js). Pure.
export const people={
  ulo:{name:'Ülo',voice:'m2'},hilve:{name:'Hilve',voice:'w2'},zurr:{name:'Zurr',voice:'m'},kalju:{name:'Kalju',voice:'m'},
  aino:{name:'Aino',voice:'w'},kask:{name:'Vanemspetsialist Kask',voice:'m2'},noor:{name:'Noor-Kask',voice:'m'}
}
export const aliases=['Nõbu Soomest','Uus kooliõpetaja','Bussijuht']
const later=['Hiljem','']
export const talks={
  // 1. The stop.
  ulo1:{who:'ulo',text:'Tere. Kas sul on hetk aega või ootad sa ka bussi? Bussi ei tule. Ma olen seda kontrollinud.',answers:[['Hetk on','ulo2'],['Kaua sa oodanud oled?','ulo1b'],['Ei ole aega','']]},
  ulo1b:{who:'ulo',text:'Neljapäevast. Aga mitte bussi pärast.',answers:[['Mille pärast siis?','ulo2']]},
  ulo2:{who:'ulo',text:'Naabri silos elab tulnukas. Mul on tõend. Vaata pilti.',answers:[['Vaatan','ulo3','photo'],['Mul on nüüd kiire','']]},
  ulo3:{who:'ulo',text:'Ütle ausalt. Mida sa näed?',answers:[['Kartulit','ulo3a'],['Udu','ulo3b'],['Naabrimeest','ulo3c']]},
  ulo3a:{who:'ulo',text:'Kartul ei seisa püsti. Ma proovisin.',answers:[['Kus see tehtud on?','ulo4']]},
  ulo3b:{who:'ulo',text:'Udu on taga. Ees on tulnukas.',answers:[['Kus see tehtud on?','ulo4']]},
  ulo3c:{who:'ulo',text:'Kalju on pikem. Ja Kalju ei lehvita.',answers:[['Kus see tehtud on?','ulo4']]},
  ulo4:{who:'ulo',text:'Siinsamas põllul. Täpset kohta ei mäleta, käsi värises. Otsi üles. Kui päriselu läheb sama uduseks kui pilt, oled õiges kohas.',answers:[['Otsin','','search'],later]},
  ulo5:{who:'ulo',text:'Siin see oligi. Tema seisis seal ja mina siin. Siis ta ütles tere.',answers:[['Eesti keeles?','ulo5b'],['Mida sa vastasid?','ulo6']]},
  ulo5b:{who:'ulo',text:'Korralikus eesti keeles. Sellest ma taipasingi, et ta pole siitkandist.',answers:[['Mida sa vastasid?','ulo6']]},
  ulo6:{who:'ulo',text:'Mitte midagi. Ma ei räägi võõrastega. Näe, purk.',answers:[['Võtan purgi üles','ulo7']]},
  ulo7:{who:'ulo',text:'Hapukurgid. Tühi. Kaas on korralikult peale tagasi keeratud. Kes meil siin nii teeb?',answers:[['Mitte keegi','','done']]},
  // 2. The ring.
  hilve1:{who:'hilve',text:'Mina olen Hilve, Ülo õde. Tulnukaid ei ole olemas. Binokli võtsin igaks juhuks kaasa.',answers:[['Mida me otsime?','hilve2'],['Mul on nüüd kiire','']]},
  hilve2:{who:'hilve',text:'Ringi viljas. Ülo ütleb, et seal käis laev. Mina ütlen, et seal käis keegi. Mine põldu, ma juhatan siit.',answers:[['Lähen','','field'],['Miks vili koristamata on?','hilve2b'],later]},
  hilve2b:{who:'hilve',text:'Kalju jättis nurga seemneks. Kolmandat aastat.',answers:[['Lähen','','field']]},
  kalju1:{who:'kalju',text:'Mis te mu viljas teete?',answers:[['Mõõdame ringi','kalju2'],['Otsime tulnukat','kalju2']]},
  kalju2:{who:'kalju',text:'Selle tegin mina. Telefon helises ja ma keerasin otsa ümber.',answers:[['Miks see nii ümmargune on?','kalju3'],['Kaua see kõne kestis?','kalju3b']]},
  kalju3:{who:'kalju',text:'Mul on hea traktor.',answers:[['Aga keskkoht?','ulo8']]},
  kalju3b:{who:'kalju',text:'Neli ringi.',answers:[['Aga keskkoht?','ulo8']]},
  ulo8:{who:'ulo',text:'Keskel on purk. Kaane peal on silt: aitäh, väga maitsev.',answers:[['Kas traktor kirjutas?','kalju5']]},
  kalju5:{who:'kalju',text:'Traktor ei kirjuta. Aga kurgid kaovad mul silost juba teist nädalat. Kes selle ringi siis sinu meelest tegi?',answers:[['Traktor','kalju6','belief0'],['Tulnukas','ulo9','belief1'],['Mõlemad, kordamööda','hilve3','belief2']]},
  kalju6:{who:'kalju',text:'Näete. Võõras inimene ja saab kohe aru.',answers:[['Vaatame siis silosse','','done']]},
  ulo9:{who:'ulo',text:'Aitäh. Keegi ütles selle lõpuks välja.',answers:[['Vaatame silosse','','done']]},
  hilve3:{who:'hilve',text:'See on tänase päeva esimene mõistlik jutt.',answers:[['Vaatame silosse','','done']]},
  // 3. The silo.
  uloDay:{who:'ulo',text:'Silosse minnakse öösel. Praegu on päev, aga silos on kogu aeg öö. Võta taskulamp.',answers:[['Lähen sisse','','enter'],['Tule kaasa','ulo10'],later]},
  uloNight:{who:'ulo',text:'Õige aeg. Väljas on pime ja sees on veel pimedam. Võta taskulamp.',answers:[['Lähen sisse','','enter'],['Tule kaasa','ulo10'],later]},
  ulo10:{who:'ulo',text:'Mina valvan ust. Keegi peab pärast rääkima, mis juhtus.',answers:[['Lähen sisse','','enter'],later]},
  zurr1:{who:'zurr',text:'Tere õhtust. Mina olen Zurr. Vabandust purkide pärast.',answers:[['Kust sa tuled?','zurr2'],['Kas sa sõid kõik ära?','zurr1b']]},
  zurr1b:{who:'zurr',text:'Jah. Purgid jätsin alles. Neid saab vist uuesti kasutada.',answers:[['Kust sa tuled?','zurr2']]},
  zurr2:{who:'zurr',text:'Kaugelt. Käisin siin süüa küsimas ja laev läks katki. Kas teil on midagi kaasas? Ma ei pea sööma. Aga ma tahaks.',answers:[['Võileib','zurr2a'],['Näts','zurr2b'],['Ei ole midagi','zurr2c']]},
  zurr2a:{who:'zurr',text:'Aitäh. Väga hea. Paber oli krõbe.',answers:[['Siia sa jääda ei saa','zurr3']]},
  zurr2b:{who:'zurr',text:'Aitäh. See ei saa otsa. Väga tark toit.',answers:[['Siia sa jääda ei saa','zurr3']]},
  zurr2c:{who:'zurr',text:'Aitäh, et ausalt ütlesite. Ma ootan.',answers:[['Siia sa jääda ei saa','zurr3']]},
  zurr3:{who:'zurr',text:'Ma tean. Täna käisid ukse taga kaks halli härrat. Nad küsisid silolt vormi. Silo ei vastanud.',answers:[['Tule, viin su mujale','','done']]},
  // 4. Hiding.
  hilve4:{who:'hilve',text:'Nii. Tähendab, on olemas. Ma ei hakka vaidlema, ma toon kampsuni.',answers:[['Ja mütsi','hilve5','dress'],['Mul on nüüd kiire','']]},
  hilve5:{who:'hilve',text:'Mütsi kudus vanaema. Ta ütles, et kellelegi see ükskord sobib.',answers:[['Kuhu ma ta viin?','hilve6']]},
  hilve6:{who:'hilve',text:'Minu keldrisse Raplas. Seal on jahe ja kakssada purki. Sõida nii, et keegi ei vaata. Kui küsitakse, kes ta siis on?',answers:[['Nõbu Soomest','zurrA0','alias0'],['Uus kooliõpetaja','zurrA1','alias1'],['Bussijuht','zurrA2','alias2']]},
  zurrA0:{who:'zurr',text:'Moi. Mina olen nõbu.',answers:[['Rohkem ära räägi','','drive']]},
  zurrA1:{who:'zurr',text:'Tere, lapsed. Istuge.',answers:[['Rohkem ära räägi','','drive']]},
  zurrA2:{who:'zurr',text:'Järgmine peatus. Aitäh.',answers:[['Rohkem ära räägi','','drive']]},
  aino1:{who:'aino',text:'Tere. Kurki? Hommikune. Aga kes see sul seal on? Nii vaikne mees.',answers:[['Nõbu Soomest','aino?','said0'],['Uus kooliõpetaja','aino?','said1'],['Bussijuht','aino?','said2']]},
  ainoA0:{who:'aino',text:'Ah Soomest. No siis on riietus arusaadav.',answers:[['Kolm purki, palun','aino2']]},
  ainoA1:{who:'aino',text:'Lõpuks ometi. Eelmine läks kevadel.',answers:[['Kolm purki, palun','aino2']]},
  ainoA2:{who:'aino',text:'Siis ta ju teab, miks buss ei tule.',answers:[['Kolm purki, palun','aino2']]},
  ainoNo:{who:'aino',text:'Imelik. Hilve helistas ja rääkis hoopis teist juttu.',answers:[['Kolm purki, palun','aino2']]},
  aino2:{who:'aino',text:'Võtke niisama. Ta vaatab neid purke nii ilusti.',answers:[['Aitäh','','jars']]},
  crowd:{who:'zurr',text:'Nüüd on meid siin palju. Kõik tahavad pilti. Mina tahaks ka.',answers:[['Proovime uuesti, aeglasemalt','','again']]},
  wreck:{who:'zurr',text:'Auto ei liigu enam. Kas ta on väsinud?',answers:[['Proovime uuesti','','again']]},
  hilveJ:{who:'hilve',text:'Ilma kurkideta ta siia ei tule. Aino müüb neid Tallinna maantee ääres.',answers:[['Käin ära','']]},
  hilve7:{who:'hilve',text:'Kas keegi vaatas?',answers:[['Mitte eriti','hilve8'],['Kõik vaatasid','hilve8']]},
  hilve8:{who:'hilve',text:'Raplas vaadatakse alati. Siia ta jääb, kuni laev korras on.',answers:[['Hästi','','done']]},
  // 5. The officials.
  zurr4:{who:'zurr',text:'Sada üheksakümmend kaheksa purki. Kaks jätsin alles, viisakusest.',answers:[['Kes need seal on?','hilve9'],['Mul on nüüd kiire','']]},
  hilve9:{who:'hilve',text:'Määratlemata Asjade Amet. Nad küsisid juba postilt vormi. Postil oli see olemas.',answers:[['Mida nad tahavad?','kask1']]},
  kask1:{who:'kask',text:'Tere päevast. Vanemspetsialist Kask. Kas teil on vorm kaksteist B, taotlus olla keegi?',answers:[['Jäi koju','kask1a'],['Mis vorm?','kask1b'],['Ta on meie sugulane','kask1c']]},
  kask1a:{who:'kask',text:'Siis täidame vormi kolmteist. Seletus, miks vorm on kodus.',answers:[['Kohe','noor1']]},
  kask1b:{who:'kask',text:'Vormi kohta küsimiseks on eraldi vorm.',answers:[['Muidugi','noor1']]},
  kask1c:{who:'kask',text:'Selle jaoks on vorm neliteist. Sugulus, ajutine.',answers:[['Selge','noor1']]},
  noor1:{who:'noor',text:'Mul on pastakas. Ma võin oodata.',answers:[['Zurr, autosse','','flee']]},
  stopA:{who:'kask',text:'Üks küsimus. Kas sõidukis viibib isik, kes ei ole siit ilmast?',answers:[['Kõik on Raplast','stopAx','hold'],['Jah','stopAy','brief'],['Mis ilmast?','stopAz','hold']]},
  stopAx:{who:'kask',text:'Siis palun tõend. Kolmes eksemplaris. Noor-Kask, koopiapaber.',answers:[['Head otsimist','','go']]},
  stopAy:{who:'kask',text:'Nii otse ei tohi vastata. Alustame otsast.',answers:[['Head päeva','','go']]},
  stopAz:{who:'kask',text:'Hea küsimus. Noor-Kask, kirjuta see üles.',answers:[['Head kirjutamist','','go']]},
  stopB:{who:'kask',text:'Jälle meie. Teie kaasreisija sõi eelmisel korral pastaka ära. Mis te selle peale ütlete?',answers:[['Vabandust','stopBx','brief'],['Kas selle jaoks on vorm?','stopBy','hold'],['Missuguse pastaka?','stopBz','hold']]},
  stopBx:{who:'kask',text:'Vabandus on vorm üheksa. Aga pastakat ju ei ole.',answers:[['Head päeva','','go']]},
  stopBy:{who:'kask',text:'On küll. See on teises autos.',answers:[['Me ootame','','go']]},
  stopBz:{who:'kask',text:'Sinise. Noor-Kask, kirjelda pastakat. Ära kiirusta.',answers:[['Head kirjeldamist','','go']]},
  stopC:{who:'kask',text:'Kolm vestlust ühe päevaga. Nüüd on see menetlus. Palun oodake siin üks kuni kolm kuud.',answers:[['Alustame otsast','','again']]},
  kalju7:{who:'kalju',text:'Kas need kaks halli? Jäid mu värava taha. Andsin neile täita traktori laenamise vormi.',answers:[['Kui pikk see on?','kalju8']]},
  kalju8:{who:'kalju',text:'Üheksateist lehte. Kahepoolne.',answers:[['Aitäh, Kalju','','done']]},
  // 6. The parts.
  zurr5:{who:'zurr',text:'See ongi minu laev. Ta näeb välja nagu heinapall. See ei olnud plaanis, aga siin on sellest abi.',answers:[['Mis tal viga on?','zurr6'],['Mul on nüüd kiire','']]},
  zurr6:{who:'zurr',text:'Katki on jahutus, kõrv ja süda. Teie keeles on need vist piimajahuti, taldrikantenn ja saunaahi.',answers:[['Kust me need saame?','zurr7']]},
  zurr7:{who:'zurr',text:'Ma juba vaatasin. Kõigil on omanik. Palun küsime viisakalt.',answers:[['Lähme küsime','','parts']]},
  kalju9:{who:'kalju',text:'Piimajahuti? Lehmad müüsin ära, jahuti jäi. Mis sa sellega teed?',answers:[['Naabri laev läks katki','kalju9a'],['Kurkide jaoks','kalju9b'],later]},
  kalju9a:{who:'kalju',text:'Laev. Mereni on siit viiskümmend kilomeetrit. Võta ära, ära seleta.',answers:[['Aitäh','','take:cooler']]},
  kalju9b:{who:'kalju',text:'Jälle kurgid. Võta ära, ära seleta.',answers:[['Aitäh','','take:cooler']]},
  ulo11:{who:'ulo',text:'Antenn? Sealt tuleb ilmateade. Kui pilt jääb alles, võid võtta. Proovi pingi pealt midagi asemele.',answers:[['Proovin','','dish'],later]},
  ulo12:{who:'ulo',text:'Pilt on parem kui enne. Oleksin ma seda panni varem teadnud.',answers:[['Võtan antenni','','take:dish']]},
  hilve10:{who:'hilve',text:'Ahi on kuum. Kuuma ahju ära ei anta. Viska kolm leili, siis jahtub.',answers:[['Viskan','','steam'],later]},
  // 7. The leaving.
  zurr8:{who:'zurr',text:'Ahi peab soojaks minema. Kui korstnast tuleb auru, saan minna. Palun hoidke härrad eemal. Nad on väga järjekindlad.',answers:[['Alustame','','defend'],['Üks hetk veel','']]},
  noor2:{who:'noor',text:'Laev on nüüd arvel. Järjekorranumber on kolmsada neli.',answers:[['Proovime uuesti','','again']]},
  zurr9:{who:'zurr',text:'Aur. Aitäh teile kõigile. Mul on üks istekoht vaba. Purkide vahel.',answers:[['Ülo?','ulo13']]},
  ulo13:{who:'ulo',text:'Ma olen seda silo neli aastat vaadanud. Ütle sina. Kas ma lähen või jään?',answers:[['Mine, Ülo','ulo14','choice:goes'],['Jää, Ülo','ulo15','choice:stays']]},
  ulo14:{who:'ulo',text:'Hästi. Hilve, lillede kastmine jääb sinu peale.',answers:[['…','hilve11']]},
  hilve11:{who:'hilve',text:'Sul ei ole lilli, Ülo.',answers:[['…','ulo14b']]},
  ulo14b:{who:'ulo',text:'Siis on kõik korras.',answers:[['Head teed','zurr11']]},
  ulo15:{who:'ulo',text:'Hästi. Keegi peab bussi ka ootama.',answers:[['Seda küll','zurr10']]},
  zurr10:{who:'zurr',text:'Ma tulen tagasi, kui kurgid valmis on.',answers:[['Me paneme kõrvale','zurr11']]},
  zurr11:{who:'zurr',text:'Müts jääb teile. Meil on seal soe. Ja see sobib teile paremini.',answers:[['Aitäh, Zurr','','leave']]},
  // Afterwards, at the stop.
  hilveE:{who:'hilve',text:'Ülo saatis postkaardi. Pilt on udune. Taga on kirjas, et kurke neil on.',answers:[['Tore','']]},
  uloE:{who:'ulo',text:'Mul on uus pilt. Seekord peaaegu terav. Kahjuks on see minu pöial.',answers:[['Ilus pöial','']]}
}
// What is called out while something is going on.
export const said={
  blur:{who:'ulo',far:'Siin on pilt liiga terav.',mid:'Juba natuke udusem.',near:'Väga udune. Väga hea.',worse:'Läheb teravamaks. Vale suund.'},
  way:{who:'hilve',n:'Rohkem põhja. Sinna, kus maantee on.',s:'Rohkem lõunasse. Metsa poole.',e:'Rohkem itta. Silost eemale.',w:'Rohkem läände. Silo poole.',in:'Seal see on. Kõnni ring läbi ja loe samme.',half:'Pool ringi. Teine pool on samasugune.'},
  eyes:{who:'zurr',list:['Palun mitte silma. Aitäh.','Valgus on väga ilus. Aga silmas.']},
  drive:{who:'zurr',list:['Ma ei ole näljane. Ma lihtsalt mainin.','Üks lehm vaatas mulle otsa. Me noogutasime.','Siin on palju maju. Kas neil kõigil on kelder?','Ringtee. Meil on samasugune, aga me elame seal.','See müts on soe. Kas ta on elus?','Kas buss ikka ei tule? Ma küsin Ülo eest.']},
  fast:{who:'zurr',list:['Kas me sõidame või kukume?','Majad lähevad väga kiiresti mööda. Neil on vist kiire.']},
  bang:{who:'zurr',list:['See ei olnud vist uks.','Vabandust, post.']},
  watched:{who:'zurr',list:['Üks naine pildistas. Ma naeratasin.','Nad vaatavad. Kas ma lehvitan?']},
  flee:{who:'zurr',list:['Nad on taga. Nad näitavad suunda, kui pööravad. See on ilus.','Kas vorm teeb haiget?','Ma sõin ühe pastaka. Vabandust.','Noor-Kask lehvitas. Ma lehvitasin vastu.','Kas me võidame?']},
  drop:{who:'zurr',list:['See oli jalg. Õnneks üks kolmest.','Pehmelt, palun. Ta on nüüd peaaegu laev.']},
  wok:{who:'ulo',siev:'Nüüd sajab igas kanalis.',lid:'Näitab ainult Lätit.'},
  steam:{who:'hilve',list:['Hea.','No väga hea.','Aitab. Muidu hakkan ma ka uskuma.']},
  fitted:{who:'zurr',cooler:'Külmeb. Nagu kodus.',dish:'Kuulen ema. Ta küsib, kas ma olen söönud.',stove:'Süda on soe. Puudu on ainult leil.'},
  turned:{who:'kask',list:['Kohe. See vorm on autos.','Õigus. Kuupäev on puudu.','Ilma templita ei saa. Toon templi.','Pastakas. Kus on pastakas?']},
  glued:{who:'kask',list:['Kleebin siia. Palun mitte enne kolme tööpäeva lahti võtta.','Teine eksemplar.']},
  logs:{who:'ulo',list:['Puud on kuivad. Ma kuivatasin neid selleks päevaks.']},
  table:{who:'zurr',list:['Seal müüakse kurke. Ma ei ütle midagi. Ma lihtsalt vaatan.']},
  post:{who:'kask',list:['Tere päevast. Vorm, palun.','Postil on vorm olemas. Noor-Kask, tee postile linnuke.']},
  street:{who:'noor',list:['Vabandust, kas teil on vorm?','Teie koeral on vorm. Teil ei ole.','See siin on ju prügikast. Aga vorm on tal olemas.']},
  helped:{who:'noor',list:['Hea küsimus. Ma lähen küsin.','Mul on ka endal vorm pooleli.','Aitäh. Mult ei küsita tavaliselt midagi.']},
  page:{who:'kask',list:['Leht seitseteist. Traktori ema neiupõlvenimi.']},
  uloIdle:{who:'ulo',list:['Vaata ringi. Ma vaatan ka.','Kui sa midagi näed, siis ära ehmata teda ära.']},
  hilveIdle:{who:'hilve',list:['Ülol on tähtis töö. Keegi ei tea, mis töö.','Saun on kell kuus. Tulnukad kell seitse.']},
  kaljuIdle:{who:'kalju',list:['Hea traktor. Rohkem ei oska öelda.','Kui Ülo küsib, siis mind ei ole.']},
  ainoIdle:{who:'aino',list:['Kurk on hommikune. Mina ka.','Kolm purki on parem kui kaks.']},
  zurrIdle:{who:'zurr',list:['Aitäh, mul on hea. Süüa võib alati pakkuda.']}
}
// The player's own words to an official by the ship: labels only, nobody voices them.
export const asks=['Kas teil endal vorm on?','Kuupäev on puudu','Kus tempel on?','Millega te kirjutate?']
const strings=o=>Object.entries(o).flatMap(([k,v])=>k==='who'?[]:Array.isArray(v)?v:[v])
export const voiced=[...Object.values(talks).map(n=>({who:n.who,text:n.text})),...Object.values(said).flatMap(s=>strings(s).map(text=>({who:s.who,text})))].map(l=>({...l,voice:people[l.who].voice}))
