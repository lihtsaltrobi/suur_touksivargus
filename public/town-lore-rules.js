// B941: what a town is like, in our own words from what is commonly known about it (andres #19489). The first part:
// the ten largest towns. Each has a line of character (shown under the town's name when the player comes in,
// areas.js), its best-known places and what people do there (the phone's 📍 Linnad), and lines its passers-by now and
// then say near the player (town-lore.js). No real people are named or shown. Pure, for the game and the tests.
export const lore={
  Tallinn:{feel:'Pealinn mere ääres: keskaegne vanalinn ja klaasist ärikvartal kõrvuti',
    places:['Vanalinn: linnamüür, tornid ja Raekoja plats','Kadriorg: suur park, loss ja luiged tiigis','Telliskivi: vanad tehasehooned, nüüd kohvikud ja kunst','Pirita: rand, jõgi ja kloostri varemed'],
    doing:['jalutada vanalinna munakividel','vaadata sadamas laevu','sõita trammiga Kadriorgu'],
    lines:['Sadamast tuli jälle laevatäis turiste.','Vanalinnas on munakivid, kontsadega ära tule.','Pärnu maanteel on jälle ummik.','Lähme Telliskivisse kohvi jooma?']},
  Tartu:{feel:'Ülikoolilinn Emajõe kaldal, kus tudengeid on igal pool',
    places:['Toomemägi: pargid, sillad ja toomkiriku varemed','Raekoja plats: suudlevate tudengite skulptuur ja purskkaev','Emajõgi: kallasrada ja vana puulodi','Ülikooli peahoone: valged sambad kesklinnas'],
    doing:['istuda Toomemäel pingil','sõita jõel lodjaga','minna õhtul Rüütli tänavale'],
    lines:['Lähme õhtul Rüütli tänavale?','Sessioon on, raamatukogus pole ühtegi vaba kohta.','Emajõel sõidab jälle lodi.','Toomemäel on kevadel kõige ilusam.']},
  Narva:{feel:'Piirilinn, kus üle jõe paistab teine kindlus',
    places:['Hermanni linnus: torn ja müürid jõe kaldal','Narva jõe promenaad: jalutustee piiri ääres','Kreenholm: vana tekstiilivabriku punased hooned','Narva-Jõesuu: liivarand mõne kilomeetri kaugusel'],
    doing:['jalutada jõe promenaadil','vaadata linnuse müüre','sõita randa Narva-Jõesuusse'],
    lines:['Пойдём на набережную?','Через реку уже другая страна.','Linnuse juures on täna jälle laat.','В Нарва-Йыэсуу сегодня тепло.']},
  'Pärnu':{feel:'Suvepealinn: liivarand, rannapromenaad ja kuurordi rahu',
    places:['Pärnu rand: lai liivarand ja muulid','Rüütli tänav: jalakäijate tänav vanalinnas','Vallikäär: roheline vall vanalinna serval','Mudaravila: valge kuurordihoone ranna lähedal'],
    doing:['ujuda ja päevitada rannas','jalutada muulil','juua kohvi Rüütli tänaval'],
    lines:['Suvel on siin rohkem soomlasi kui pärnakaid.','Lähme randa, vesi on täna soe!','Muuli otsas puhub alati tuul.','Talvel on rand täitsa tühi.']},
  'Kohtla-Järve':{feel:'Põlevkivilinn mitmest osast, kus tuhamäed paistavad kaugele',
    places:['Tuhamäed: suured hallid mäed põlevkivi tuhast','Ahtme: linnaosa metsade vahel','Järve: kultuurimaja ja vanad kvartalid','Kukruse: kaevanduse jäänused ja vaade mäelt'],
    doing:['ronida tuhamäele vaadet vaatama','sõita bussiga ühest linnaosast teise','käia suusatamas mäekülgedel'],
    lines:['Tuhamägi on meie Alpid.','Из Ахтме в Йыхви автобус ходит часто.','Talvel saab mäelt alla kelguga.','Здесь раньше все работали в шахте.']},
  Viljandi:{feel:'Folgilinn lossimägede ja järve ääres',
    places:['Lossimäed: ordulinnuse varemed ja rippsild','Viljandi järv: rannad ja jooksurada ümber järve','Pärimusmuusika ait: kontserdid ja pillilood','Vanalinn: puumajad ja munakivitänavad'],
    doing:['minna üle rippsilla','joosta ümber järve','kuulata suvel folki'],
    lines:['Suvel on siin folk ja terve linn laulab.','Lähme järve äärde jooksma!','Rippsild kõigub, kui keegi hüppab.','Mul on kodus kolm kannelt.']},
  Maardu:{feel:'Sadama- ja tööstuslinn Tallinna külje all',
    places:['Muuga sadam: kraanad, terminalid ja rongid','Maardu järv: vaikne järv linna serval','Kallavere: linna vanem pool kortermajadega','Rebasemõisa: uued eramud'],
    doing:['vaadata sadamas laevu laadimas','käia järve ääres kalal','sõita bussiga Tallinna'],
    lines:['Sadamas on täna jälle rongid järjekorras.','В Таллинн на автобусе двадцать минут.','Järve ääres on hea vaikne.','Kraanad töötavad öö läbi.']},
  Rakvere:{feel:'Lääne-Virumaa süda linnusemäe ja suure pronkspulliga',
    places:['Rakvere linnus: varemed Vallimäel','Tarvas: suur pronksist härg mäe veerul','Rakvere teater: väikelinna kuulus teater','Keskväljak: kohvikud ja kaubanduskeskus'],
    doing:['ronida Vallimäele','teha pilti Tarvaga','vaadata teatris etendust'],
    lines:['Kas sa Tarvast oled näinud? Suur härg mäe peal.','Teatris on täna esietendus.','Linnuses saab mõõka vehkida.','Lähme keskväljakule jäätist sööma.']},
  Kuressaare:{feel:'Saare pealinn, kus piiskopilinnus seisab vallikraavi keskel',
    places:['Kuressaare piiskopilinnus: kivilinnus vallikraavi taga','Rannapromenaad: jalutustee mere ääres','Raekoja plats: väike väljak ja vana raekoda','Kuursaal: puidust kuurordihoone pargis'],
    doing:['käia linnuses ja müüridel','jalutada mere ääres','sõita rattaga ümber linna'],
    lines:['Mandrilt tuled? Praamiga või lennukiga?','Suitsukala ja koduõlu, see on Saaremaa.','Linnuse kraavis ujuvad pardid.','Siin ei kiirusta keegi.']},
  'Sillamäe':{feel:'Mereäärne linn 1950. aastate klassitsistliku linnasüdamega',
    places:['Mere puiestee trepp: lai trepp alla mere poole','Kultuurikeskus: sammastega hoone keskväljakul','Rannapromenaad: pikk jalutustee ranna ääres','Sadam: suur kaubasadam linna idaservas'],
    doing:['laskuda trepist mere äärde','jalutada promenaadil','vaadata sadama laevu'],
    lines:['Пойдём к лестнице, там красиво.','Trepist alla on lihtne, üles on raske.','Õhtul on promenaadil palju jalutajaid.','Здесь дома как во дворцах.']}
}
export const towns=Object.keys(lore)
// The town of an area's names (areas.js labelsAt: county, town, district, part).
export const townOf=names=>names?.[1]&&lore[names[1]]?names[1]:null
// The line of character under a town's name, or '' for a town without one yet.
export const feelOf=town=>lore[town]?.feel||''
// Passers-by speak now and then: at most once per `every` seconds, a walker within `reach` metres, each line in turn.
export const say={every:22,reach:10}
export const lineFor=(town,n)=>{const l=lore[town]?.lines;return l?l[((n%l.length)+l.length)%l.length]:null}
