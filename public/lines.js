// What the people of Tallinn say on the street. Most speak Estonian, a few answer in
// Russian or English as the city does. {time}, {street}, {place}, {dist} and {dir} are filled in.

export const topics=['ilm','tramm','touks','kohv','turistid','kontor','saun','tuul','seapraad']
export const moods=['rõõmus','tusane','kiirustav','jutukas']
export const names={
  et:['Mari','Kati','Liis','Kadri','Triin','Piret','Tiina','Anu','Maarja','Kristi','Ülle','Helle','Jaan','Mart','Tõnu','Peeter','Andres','Rein','Toomas','Margus','Priit','Siim','Kalle','Urmas'],
  ru:['Olga','Svetlana','Irina','Natalja','Jelena','Sergei','Andrei','Dmitri','Igor','Pavel'],
  en:['Emma','Laura','Sophie','Tom','Ben','Daniel'],
  lv:['Ilze','Inese','Liene','Kristīne','Anna','Laima','Jānis','Andris','Mārtiņš','Edgars','Pēteris','Kārlis'],
  fi:['Sanna','Tiina','Päivi','Satu','Leena','Hanna','Mikko','Jukka','Pekka','Timo','Kari','Sami']
}
// The player's lines, in Estonian like the street around them.
export const player={
  ilm:{friendly:'Peaasi, et vihmavari on kaasas.',cheeky:'Mulle meeldib see hall värv.'},
  tramm:{friendly:'Küll ta tuleb. Varem või hiljem.',cheeky:'Tõuksiga oleksid juba kohal.'},
  touks:{friendly:'Ma tõstan need alati kõrvale.',cheeky:'Mina? Ma olen lihtsalt jalakäija.'},
  kohv:{friendly:'Kohv on hea investeering.',cheeky:'Ma joon kontoris tasuta.'},
  turistid:{friendly:'Las vaatavad. Ilus linn ju.',cheeky:'Ma ka ei tea, kus vanalinn on.'},
  kontor:{friendly:'Nad on toredad, ainult kiire on.',cheeky:'Nad mängivad seal terve päev mänge.'},
  saun:{friendly:'Kõlab hästi. Mõnusat leili!',cheeky:'Ma pole kunagi saunas käinud.'},
  tuul:{friendly:'Vähemalt on õhk värske.',cheeky:'Ma lasen tuulel end koju lükata.'},
  seapraad:{friendly:'Viis kartulit ja tilli peale. Klassika.',cheeky:'Mina sõin seda täna juba kaks korda.'},
  time:'Vabandust, mis kell on?',
  way:'Mis tänav see siin on?',
  scooter:'Kas sul tõuksi on?',
  bye:'Olgu, ilusat päeva!',
  exit:'Pean nüüd tõukse otsima minema.'
}
export const lines={
  et:{
    open:{
      ilm:['Jälle sajab. Ilmateade lubas ju päikest.','Neli aastaaega ühe päevaga. Tallinn ei peta.','Hommikul oli kevad, praegu on november.','Eesti suvi on kaks nädalat ja vihmavari.','Täna on ilus ilm. Ma ei usalda seda.','Lörts. Jälle lörts. See on meie rahvussport.'],
      tramm:['Tramm hilineb jälle. Ma olen siin juba sammaldunud.','Tabloo ütleb kaks minutit. Ta ütleb seda juba veerand tundi.','Kas sa nägid trammi? Mina ka ei näinud.','Neljas pidi tulema. Ilmselt jäi Kadriorgu jalutama.','Ma lähen jala. Jõuan enne trammi kohale.','Rööpad on olemas, trammi pole. Nagu muuseumis.'],
      touks:['Keegi pargib tõukse alati keset kõnniteed.','Kas sa oled see, kes tõukse varastab?','Täna komistasin kahe tõuksi otsa korraga.','Tõukse on rohkem kui tuvisid. Tuvid vähemalt lendavad ära.','Üks tõuks oli eile puu otsas. Ma ei küsi.','Roheline tõuks vaatas mulle kuidagi kahtlaselt otsa.'],
      kohv:['Kohv maksab juba viis eurot. Varsti võtan selle liisingusse.','Kaerapiima latte ilma piimata, palun. Nali, ma võtsin teed.','Mu kohvik tõstis hinda. Kohv on endiselt lahja.','Ma jõin täna kolm kohvi. Ma kuulen värve.','Kas sa tead kohta, kus kohv maksab alla kolme euro?','Barista kirjutas topsile mu nime. Kolm tähte, kaks viga.'],
      turistid:['Toompeal oli jälle sada turisti ja üks kass.','Turist küsis, kus on vanalinn. Me seisime vanalinnas.','Kõik pildistavad Pikka Hermannit. Mind ei pildista keegi.','Täna küsiti, kas Eestis on jääkarusid. Ütlesin, et talvel.','Kruiisilaev tõi jälle terve väikelinna Toompeale.','Käisin Toompeal. Vaade on hea, trepid on vaenlased.'],
      kontor:['Need Industry62 inimesed jooksevad alati sülearvutiga kuhugi.','Toompuiestee kontoris istutakse terve päev. Mida nad teevad?','Nägin, kuidas kontoriinimene sõi lõunat seistes. Agiilne.','Kontoriaknas põleb tuli ka südaööl. Kas nad elavad seal?','Üks kontoritüüp seletas mulle pilvest. Taevas oli selge.','Kas sa töötad ka seal kontoris? Sul on selline ilme.'],
      saun:['Täna õhtul lähen sauna. Kõik muu võib oodata.','Mu sõber ehitas rõdule sauna. Naabrid on segaduses.','Ilma saunata ma seda talve üle ei ela.','Laupäeval on saun ja pärast meri. Kui julgen.','Kas sa vihtled ka? Kask või kadakas?','Leiliruumis on kõik inimesed võrdsed. Ja punased.'],
      tuul:['Mere poolt puhub nii, et kõrvad lähevad lendu.','Tuul viis mu mütsi. Kui näed, see on sinine.','Sadamas on täna tuul nagu tasuta föön.','Kõndisin vastutuult. Kolm sammu edasi, kaks tagasi.','Mereõhk on tervislik. Vahel liiga tervislik.','Täna on õhk nii värske, et hambad külmetavad.'],
      seapraad:['Kas oled seapraadi hapukapsaga proovinud? See on legendaarne.','Vabaduse väljakul on nüüd hiiglaslik taldrik seapraadi. Lõpuks õige monument.','Igas söögikohas on päevapraad seapraad. Mitte keegi ei kurda.','Mu vanaema ütles, et krõmpsuv koorik on elu mõte.','Ma tellisin salati. Tõid seapraadi. Ma ei vaielnud.','Oranž kaste, viis kartulit ja till. Ma näen seda unes.']
    },
    friendly:{
      ilm:['Vihmavari on kotis. Kott jäi koju.','Õige jutt. Halba ilma pole, on vale jope.','Aitäh. Sa oled täna esimene, kes ei kurda.'],
      tramm:['Pigem hiljem. Aga ilus sinine on ta küll.','Optimist! Sinusuguseid on peatuses vähe.','Seni ajame juttu. Odavam kui takso.'],
      touks:['Sa oled linna kangelane. Ilma keebita.','Tubli. Kõnnitee on ikka kõndimiseks.','Haruldane inimene. Sulle peaks kuju püstitama.'],
      kohv:['Jah. Tootlus on umbes kaks tundi ärkvelolekut.','Täpselt. Intressi asemel saad värisevad käed.','Mõistlik inimene. Võtame kohvi järelmaksuga.'],
      turistid:['Jah. Eriti kui päike korraks välja tuleb.','Ilus jah. Munakivid ainult loksutavad.','Õige. Ja kohvikud saavad ka elatud.'],
      kontor:['Toredad jah. Üks hoidis mulle ust lahti.','Kiire neil on. Kohvimasin ei jõua järele.','Andku neile jõudu. Ja vahel päikest ka.'],
      saun:['Aitäh. Viskan sinu eest ühe kulbitäie lisaks.','Mõnus jah. Pärast sauna on mured väiksemad.','Tule ka. Leili jätkub kõigile.'],
      tuul:['Värske jah. Isegi liiga värske.','Õige. Kes tuult kardab, kolib sisemaale.','Jah. Tuul puhub mõtted ka puhtaks.'],
      seapraad:['Just! Ja hapukapsas all, mitte kõrval.','Täpselt nii. Ära neljaga lepi.','Sina tead. Sulle võib menüü usaldada.']
    },
    cheeky:{
      ilm:['Hall on Tallinna ametlik värv. Sobib kõigega.','Siis oled õiges linnas. Halli jagub.','Oota novembrit. Siis meeldib eriti.'],
      tramm:['Ja põõsas. Ma olen neid sõitjaid näinud.','Tõuksiga? Selle vihmaga? Julge.','Tõuks ei ole ühistransport, see on ekstreemsport.'],
      touks:['Jah-jah. Kõik on lihtsalt jalakäijad.','Su tossud ütlevad muud. Need on tõuksitossud.','Hmm. Ma jätan su näo meelde. Igaks juhuks.'],
      kohv:['Tasuta kohv on kõige kallim. Maksad koosolekutega.','Uhkeldaja. Mina olen termosega ja rahul.','Sealne masin võtab vist ka pull requeste.'],
      turistid:['Mine mäest üles, kus on kõige rohkem selfie-pulki.','Siis oled ametlikult turist. Tere tulemast!','Toompea poole, ülesmäge. Ära unusta pildistada.'],
      kontor:['Ma teadsin! Nad nimetavad seda testimiseks.','No muidugi. Sealt kostab vahel „gooool!”.','Kas selle eest makstakse ka? Ma tahan ka.'],
      saun:['Mitte kunagi? Kas sa ikka oled siit?','See on mure. Me peame selle kohe parandama.','Siis on elu parim asi alles ees.'],
      tuul:['Tasuta transport. Ainult suund on üllatus.','Hea plaan. Kui sa elad Soome pool.','Pane seljakott selga. Purjeks.'],
      seapraad:['Ainult kaks? Mina olen kolmandal ringil.','Siis sa tead, miks püksid kitsaks jäävad.','Ja ikka ei jaga? Ahne.']
    },
    time:['Kell on {time}. Täpselt nagu eile samal ajal.','{time}. Ja tramm hilineb ikka.','Telefon ütleb {time}. Ma usun teda.','{time}. Kohvi aeg, nagu alati.'],
    way:['See on {street}. Kaardi järgi vähemalt.','{street}. Elan siin terve elu, usu mind.','Siin on {street}. Edasi küsi trammi käest.','{street}, kui ma ei eksi. Ma ei eksi kunagi.'],
    scooter:['Mul? Ei. Mul on bussikaart ja kaks põlve.','Oli. Siis tuli keegi, kes nägi välja nagu sina.','Kas sa küsid ostja või varga häälega?','Ei. Ja kui oleks, siis ma sulle ei ütleks.','Mul on jalgratas. Kolme lukuga.'],
    bye:['Sulle ka! Ära tõukse näpi.','Head aega! Pane jope kinni, tuul on.','Nägemist! Kui trammi näed, saada ta siia.','Ilusat päeva! Kui vihm lubab.'],
    exit:['Ma helistan siis kohe politseisse. Nali. Vist.','Otsi pargi äärest. Ja too nad kõnniteelt ära!','Mina sind ei näinud. Ja sina mind ka mitte.'],
    refuse:['Ma ei näinud midagi!','Mina ei tea midagi! Ma olen lihtsalt jalakäija!','Ei-ei-ei, mul on väga kiire!','Ma kuulsin pauku. Ma lähen nüüd.'],
    angry:['Sina! Sa sõitsid mulle just otsa!','Enne sõidad otsa, siis tuled juttu ajama?','Mu põlv mäletab sind. Ja mina ka.','Eemale! Ma kõnnin nüüd teisel pool teed.'],
    leave:['Noh. Head aega siis.','Olgu, ma lähen edasi.','Mul on ka kiire. Nägemist!','Mõtle rahulikult. Mina lähen.'],
    hurt:['Appi! Ma lähen siit ära!','Mis siin toimub? Mina kaon!'],
    tip:['Muide, {place} on siit umbes {dist} {dir} pool.','Kuule, {place} on {dist} {dir} pool. Seal on lõbus.'],
    dirs:['põhja','kirde','ida','kagu','lõuna','edela','lääne','loode']
  },
  ru:{
    open:{
      ilm:['Опять дождь. А обещали солнце.'],
      tramm:['Трамвай опять опаздывает. Стою тут уже полчаса.'],
      touks:['Опять самокаты посреди тротуара.','Это не ты, случайно, угоняешь самокаты?'],
      kohv:['Кофе уже пять евро. Скоро буду брать в кредит.'],
      turistid:['На Вышгороде опять толпа туристов. И одна кошка.'],
      kontor:['Эти из Industry62 всё время бегают с ноутбуками.'],
      saun:['Вечером в сауну. Всё остальное подождёт.'],
      tuul:['С моря так дует, что шапку уносит.'],
      seapraad:['Свинина с квашеной капустой тут легендарная. Все о ней говорят.']
    },
    friendly:['Вот и я так думаю.','Хорошо сказано! Хорошего дня.','Спасибо, приятно поговорить.'],
    cheeky:['Ну ты шутник.','Ха. Ладно, ладно.','Смешно. Почти.'],
    time:['Сейчас {time}.','{time}. Опять опаздываю.'],
    way:['Это {street}.','{street}, если не ошибаюсь.'],
    scooter:['Самокат? Нет, у меня проездной.','Нет. А тебе зачем?'],
    bye:['Пока! Не угоняй самокаты.','Всего хорошего!'],
    exit:['Ну-ну. Удачи.','Только не мой самокат!'],
    refuse:['Я ничего не знаю!','Нет-нет, я спешу!'],
    angry:['Сначала наезжают, потом поговорить хотят. Нет уж.'],
    leave:['Ну ладно, пока.'],
    hurt:['Ой! Всё, ухожу!'],
    tip:['Кстати, {place} отсюда примерно {dist}, на {dir}.'],
    dirs:['север','северо-восток','восток','юго-восток','юг','юго-запад','запад','северо-запад']
  },
  // B1519: in Valga some of the walkers are over from Valka and answer in Latvian (valka-rules.js).
  lv:{
    open:{
      ilm:['Labdien! Valkā līst, un Valgā arī.'],
      tramm:['Tramvajs? Mums Valkā ir autobuss un kājas.'],
      touks:['Kas te visur noliek tos skrejriteņus?'],
      kohv:['Cik maksā kafija? Robežas otrā pusē tā esot lētāka.'],
      turistid:['Es tikai atnācu uz veikalu. Kur ir veikals?'],
      kontor:['Es strādāju Valgā, bet pusdienas ēdu Valkā.'],
      saun:['Pirts ir laba abās robežas pusēs.'],
      tuul:['Vējš pūš no Latvijas puses. Neliela dāvana kaimiņiem.'],
      seapraad:['Cūkgaļa ar skābētiem kāpostiem? Pie mums to ēd tāpat.']
    },
    friendly:['Paldies, kaimiņ!','Labi teikts!','Tieši tā!'],
    cheeky:['Ha! Ļoti smieklīgi.','Nu, nu, kaimiņ!','Labi, labi, jūs uzvarējāt.'],
    time:['Pulkstenis ir {time}. Abās pusēs laiks ir vienāds.','{time}. Vēl paspēšu uz veikalu.'],
    way:['{street}. Tā rakstīts uz zīmes.','Šī ir {street}. Valka ir tepat aiz stūra.'],
    scooter:['Skrejritenis? Nē, es staigāju kājām.','Man nav. Es atbraucu ar velosipēdu.'],
    bye:['Uz redzēšanos!','Visu labu, kaimiņ!'],
    exit:['Ko? Es nesapratu.','Veiksmi! Bet ne ar manu skrejriteni.'],
    refuse:['Es neko neredzēju!','Nē, nē, es tikai iepērkos.'],
    angry:['Jūs mani notriecāt! Nerunāšu.'],
    leave:['Nu labi, atā!'],
    hurt:['Ai! Es eju prom!'],
    tip:['Starp citu, {place} ir apmēram {dist} uz {dir} no šejienes.'],
    dirs:['ziemeļiem','ziemeļaustrumiem','austrumiem','dienvidaustrumiem','dienvidiem','dienvidrietumiem','rietumiem','ziemeļrietumiem']
  },
  en:{
    open:{
      ilm:['Is it always raining here, or am I just lucky?'],
      tramm:['Waited so long for the tram I learned some Estonian.'],
      touks:['Who parks scooters in the middle of the pavement?','Wait, are you the one stealing the scooters?'],
      kohv:['Five euros for a flat white. The view was free, at least.'],
      turistid:['I climbed Toompea for the view. My legs are still up there.'],
      kontor:['Those Industry62 people always run around with laptops.'],
      saun:['Someone invited me to a sauna. Then into the sea?'],
      tuul:['This sea wind is no joke. It took my hat to Finland.'],
      seapraad:['Everyone says try the roast pork with sauerkraut. Is it that legendary?']
    },
    friendly:['Ha, fair enough!','You are nice. Tallinn is lucky.','Right? I am getting used to it.'],
    cheeky:['Ha. Very funny.','Cheeky. I like it.','Okay, okay, you win.'],
    time:['It is {time}, I think. Jet lag.','{time}, says my phone.'],
    way:['This is {street}. My map says so.','{street}. I got lost here twice already.'],
    scooter:['A scooter? No, I walk. Slowly. Uphill.','Not me. I cannot even ride a bike.'],
    bye:['Bye! Head aega, right?','See you! Nägemist!'],
    exit:['I did not hear that.','Good luck. Not mine, please.'],
    refuse:['I did not see anything!','Nope, not getting involved.'],
    angry:['You just ran into me! No chat for you.'],
    leave:['Okay then, bye!'],
    hurt:['Whoa! I am out of here!'],
    tip:['By the way, {place} is about {dist} {dir} of here.'],
    dirs:['north','north-east','east','south-east','south','south-west','west','north-west']
  }
}
