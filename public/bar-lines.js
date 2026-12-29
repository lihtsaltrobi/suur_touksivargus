// B2213: the words of the bar: what it pours, what kinds of evenings there are, who performs, what goes on in town, what goes wrong and what
// the staff say. Everybody is made up and grown up, and so is every drink; none of them makes anybody drunk. Each spoken line has one voice
// and holds no number and no name of a player, so that it can be recorded.
// likes: how much of a thirst for it there is on a quiet evening, a quiz and a dance.
export const drinks={
  kali:{name:'Põhjatuule kali',short:'Kali',look:'beer',heal:0,boost:20,drink:true,likes:{jutt:.75,mang:1,tants:.95},line:'Tuleb kraanist kähku. Tantsijad ja mälumängijad'},
  kask:{name:'Kihisev Kask',short:'Kask',look:'glass',heal:0,boost:22,drink:true,likes:{jutt:1,mang:.9,tants:.85},line:'Kasemahl mullidega. Sobib igal õhtul'},
  kuusk:{name:'Kuum Kuusk',short:'Kuusk',look:'cup',heal:8,boost:15,drink:true,likes:{jutt:1.3,mang:.85,tants:.35},line:'Kuusevõrsetee. Vaiksel õhtul ja vihmaga'},
  ingver:{name:'Ingverilöök',short:'Ingver',look:'glass',heal:0,boost:28,drink:true,likes:{jutt:.65,mang:1.25,tants:1},line:'Lööb ninna ja paneb mõtlema. Mälumängule'},
  meri:{name:'Merekohin',short:'Meri',look:'icetea',heal:0,boost:24,drink:true,likes:{jutt:.85,mang:.6,tants:1.15},line:'Sinine ja vahuga. Võtab leti taga aega'},
  kass:{name:'Must Kass',short:'Kass',look:'glass',heal:0,boost:30,drink:true,likes:{jutt:.95,mang:.45,tants:1.25},line:'Mustsõstar ja suits. Kõige kallim ja kõige aeglasem'}
}
// The kinds of evening.
export const nights={
  jutt:{name:'Vaikne õhtu',short:'Vaikne',line:'Tullakse juttu ajama. Tahavad ruumi ja kuulda, mida teine ütleb.'},
  mang:{name:'Mälumäng',short:'Mälumäng',line:'Lauad on täis tarku. Nädala sees tuleb neid rohkem.'},
  tants:{name:'Tantsuõhtu',short:'Tants',line:'Reedel ja laupäeval on põrand täis. Tühjal põrandal ei tantsi keegi.'}
}
export const louds=[{name:'Vaikne',line:'Kuuled, mida naaberlauas räägitakse'},{name:'Paras',line:'Jalg tatsub, jutt jookseb'},{name:'Vali',line:'Põrand väriseb ja naaber ka'}]
export const fulls={hore:{name:'Hõre',line:'Kõigil on koht'},paras:{name:'Paras',line:'Vaba tooli peab otsima'},puupusti:{name:'Puupüsti',line:'Uksest saab sisse külg ees'}}
export const doors={koik:{name:'Kõik sisse',line:'Alla kaheksateistkümne ei pääse kunagi. Muidu tulevad kõik.'},viis:{name:'Uksehoidja',line:'Üks töötaja seisab uksel ja laseb sisse viisakad. Jamasid on vähem, valajaid ka.'}}
// Who performs. fee: euros; fit: how well they suit each kind of evening; draw: how many more come for them; loud: what they add; song: which
// music (bar-music.js); cast: who stands on the stage, what each holds.
const f=(model,skin,hair,hairColor,gear,fit,jewel=0)=>({model,skin,hair,hairColor,gear,bag:3,jewel,fit})
export const acts={
  kaja:{name:'Kitarri-Kaja',what:'laulab ja mängib kitarri',fee:62,fit:{jutt:1,mang:.45,tants:.2},draw:.5,loud:1,song:'ballaad',cast:[['kitarr',f(1,1,3,1,0,[8,1,4,3,1,5],1)]]},
  tuul:{name:'Tuuleveski Kolmik',what:'rahvalood ja jalatrumm',fee:88,fit:{jutt:.6,mang:.35,tants:.85},draw:.62,loud:2,song:'polka',cast:[['lõõts',f(0,0,0,6,4,[10,1,0,1,2,2])],['kitarr',f(1,2,5,3,0,[5,3,1,3,1,2])],['trumm',f(0,1,4,0,1,[7,8,0,3,4,4])]]},
  kylm:{name:'DJ Külmkapp',what:'keerab plaate, kindad käes',fee:76,fit:{jutt:.1,mang:.2,tants:1},draw:.56,loud:3,song:'kylm',cast:[['pult',f(0,3,0,0,6,[1,6,2,4,4,4])]]},
  kriips:{name:'Küsija Kriips',what:'teab kõike ja küsib sinult',fee:48,fit:{jutt:.45,mang:1,tants:.05},draw:.5,loud:1,song:'',cast:[['kaardid',f(0,0,5,2,3,[5,3,1,3,1,2])]]},
  lehis:{name:'Luuletaja Lehis',what:'loeb luuletusi ja ohkab',fee:30,fit:{jutt:.85,mang:.5,tants:0},draw:.22,loud:0,song:'',cast:[['raamat',f(1,0,7,6,0,[8,7,3,1,3,2],1)]]},
  volli:{name:'Vile-Volli',what:'vilistab kõike, ka ooperit',fee:26,fit:{jutt:.6,mang:.7,tants:.3},draw:.18,loud:1,song:'vile',cast:[['vile',f(0,2,4,1,4,[6,2,1,2,3,2])]]},
  kaarel:{name:'Kadunud Kaarel',what:'mustkunstnik, kui ta üles leitakse',fee:58,fit:{jutt:.7,mang:.85,tants:.25},draw:.44,loud:1,song:'trikk',cast:[['kübar',f(0,1,0,0,3,[10,3,0,1,2,2])]]},
  muts:{name:'Ansambel Märg Müts',what:'neli lugu, kõik kiired',fee:112,fit:{jutt:.15,mang:.25,tants:.95},draw:.9,loud:3,song:'muts',cast:[['kitarr',f(0,1,4,3,4,[1,8,2,4,4,4])],['mikrofon',f(1,3,2,0,4,[8,6,3,1,3,2],1)],['trumm',f(0,2,5,1,4,[7,8,0,3,4,4])]]}
}
// What goes on in town of an evening; one knows of it the day before. pulls: how many times more or less come for each kind of evening.
export const moods={
  tavaline:{name:'Tavaline õhtu',text:'Midagi erilist ei ole.',pulls:{}},
  palk:{name:'Palgapäev',text:'Kõigil on raha ja kellelgi ei ole plaani.',pulls:{jutt:1.12,mang:1.1,tants:1.25}},
  eksam:{name:'Kooli lõpuaktus',text:'Õpetajad on vabad. Nad tahavad ise vastata.',pulls:{mang:1.45,tants:.9}},
  kontsert:{name:'Suur kontsert linnas',text:'Kõik lähevad kontserdile. Tagasi tulles tahavad edasi tantsida.',pulls:{jutt:.7,mang:.65,tants:1.3}},
  torm:{name:'Torm merel',text:'Aknad klirisevad. Tahetakse istuda ja midagi sooja.',pulls:{jutt:1.4,tants:.7}},
  sport:{name:'Suur mäng teleris',text:'Pool linna vaatab kodus jalgpalli. Teine pool tuleb siia rahu otsima.',pulls:{jutt:1.15,mang:.75,tants:.75}},
  kokku:{name:'Klassikokkutulek',text:'Kakskümmend aastat hiljem. Kõik tahavad vanu lugusid ja vanu tantse.',pulls:{jutt:1.15,mang:.95,tants:1.2}},
  vaikne:{name:'Linn on maal',text:'Kõik sõitsid maale. Täna ei ole mõtet kallist esinejat võtta.',pulls:{jutt:.75,mang:.7,tants:.6}}
}
// What a strength or a weakness (business-lines.js) means here.
export const traits={quick:'Valab veerandi võrra kiiremini',neat:'Rahustab iga vaidluse maha: jamasid on vähem',hands:'Segab nii ilusaid jooke, et inimesed räägivad sellest',night:'Pärast kella kümmet alles ärkab ja läheb kiiremaks',
  late:'Tuleb tööle alles kella seitsmeks',forgets:'Ajab tellimused segi: valab natuke aeglasemalt',clumsy:'Vahel kukub klaas: üks kahekümnest läheb kildudeks',rain:'Vihmaga töötab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  serve:{m:'Räägi mulle kõrva. Selle teise, see on juba täis.',w:'Kolm klaasi, kaks saladust ja üks salvrätt. Kohe tuleb.'},
  idle:{m:'Ma poleerin seda klaasi, kuni keegi tuleb. Klaasi enam varsti ei ole.',w:'Tühi baar kõlab ilusti. Ainult raha ei kõlise.'},
  shut:{m:'Õhtul on siin rahvas. Praegu olen mina ja mopp.',w:'Uks on lahti, baar ei ole. Tule õhtul, siis on vastupidi.'}
}
// The owner on the stage at the beginning of an evening: three ways to open it, each for one kind.
export const intros={
  jutt:'Tere õhtust! Täna ei kiirusta keegi. Isegi kell käib vaiksemalt.',
  mang:'Tere, targad! Telefonid taskusse. Täna loeb ainult see, mis on kõrvade vahel.',
  tants:'Kas põrand on valmis? Kas jalad on valmis? Siis laske käia!'
}
// Whoever performs, when one talks to them.
export const stage={kaja:'Mul on kolm kurba lugu ja üks rõõmus. Rõõmus on ka natuke kurb.',tuul:'Meid on kolm, aga jalgu on kuus. Kõik taovad.',kylm:'Ma hoian taset nullis. Siis plaadid ei sula.',kriips:'Kas sina tead, mitu jalga on tuhatjalal? Ma küsin sellepärast, et mina tean.',
  lehis:'Leht langeb. Mina ka. Aga ilusti.',volli:'Ma hakkasin vilistama, sest pill oli raske kanda.',kaarel:'Kas sa nägid mu jänest? Ma ka ei näinud. See ongi trikk.',muts:'Me mängime kõike kiiresti, sest trummar tahab koju.'}
// What goes wrong. The shape is that of business-lines.js, what they do in business-parts.js and bar-rules.js. Nobody answers: the staff see to it.
export const surprises={
  kork:{at:'hall',baar:true,trouble:true,who:'Valgus-Villu',model:0,title:'Kork lendas',text:'Tuled kustusid. Lava, külmkapp ja veekeetja olid ühes pesas.',line:'Kõik on pime. Aga heli on endiselt väga hea, sest seda ei ole.',
    near:[['Keera kork tagasi',{fame:7},'Valgus! Ma nägin vahepeal ainult oma mõtteid.'],['Too küünlad, teeme õhtu pimedas',{kind:'cheer'},'Küünlad! Nüüd arvavad kõik, et see oli plaanis.']],far:['Seleta telefonis, kus kork on',{fame:2}]},
  naaber:{at:'hall',baar:true,trouble:true,who:'Proua Vaikus',model:1,title:'Naaber sussides',text:'Naaber teiselt korruselt seisab baaris, sussid jalas ja padi kaenlas.',line:'Kas te teate, mis kell on? Mina tean. Ma vaatan seda juba kaks tundi.',
    near:[['Keera vaiksemaks ja vabanda',{kind:'hush',fame:3},'Aitäh. Ma lähen magan nüüd kõva häälega.'],['Paku talle tooli ja sooja teed',{kind:'peace',fame:5},'Noh, kui ma juba siin olen. Aga ainult üks tass ja üks lugu.']],far:['Luba helistades vaiksem olla',{kind:'hush'}]},
  vaidlus:{at:'hall',baar:true,trouble:true,who:'Vaidleja Vahur',model:0,title:'Vaidlus läks käest ära',text:'Kaks meest vaidlevad, kas tomat on mari. Terve baar valib pooli.',line:'Ütle sina! Kas tomat on mari või ei ole? Mõtle hästi, tädi kuulab.',
    near:[['Ütle, et mõlemal on õigus',{fame:7},'Mõlemal! Nii tark vastus. Aga ma olen ikka rohkem õige.'],['Pane terve baar hääletama',{kind:'cheer'},'Hääletame! Kes on tomati poolt, käsi püsti!']],far:['Saada neile entsüklopeedia pilt',{fame:2}]},
  kapp:{at:'hall',baar:true,trouble:true,act:true,who:'Lavamees Kaabel',model:0,title:'Esineja on kapis',text:'Esineja istub harjakapis ja ütleb, et täna ta välja ei tule.',line:'Ta on kapis. Ta ütleb, et publik vaatab teda. Ma ütlesin, et see ongi mõte.',
    near:[['Räägi talle läbi ukse julgust',{fame:8},'Tuleb välja! Hari on tal veel käes, aga sobib.'],['Mängi ise vahepeal triangliga',{kind:'cheer'},'See oli ilus. Üks noot, aga südamest.']],far:['Saada talle julgustav sõnum',{fame:3}]},
  poder:{at:'hall',baar:true,trouble:true,who:'Peiupoiss Peeter',model:0,title:'Täispuhutud põder',text:'Kümme sõpra ja täispuhutud põder tahavad kõik korraga sisse.',line:'Meid on kümme ja põder. Põder on kõige viisakam.',
    near:[['Põder jääb garderoobi, maksab ka hoiu eest',{till:12},'Aus hind. Tal on pealegi suured sarved.'],['Tee põdraga pilti ja lase sisse',{fame:7},'Pilt on hea! Põder ei pilgutanud silmi.']],far:['Ütle neile, et tulgu kahekaupa',{fame:2}]},
  uni:{at:'hall',baar:true,trouble:true,who:'Unine Uudo',model:0,title:'Keegi magab riidehoius',text:'Riidehoius magab mees. Tal on seljas kolm mantlit ja ükski ei ole tema oma.',line:'Ma ei maganud. Ma katsetasin mantleid. Lamades.',
    near:[['Kutsu talle takso ja anna oma müts',{fame:7},'Aitäh. Mantlid jätan siia, aga müts on nüüd sõber.'],['Pane ta riidehoidu tööle',{kind:'cheer'},'Töö! Ma tunnen neid mantleid nüüd isiklikult.']],far:['Palu töötajal ta üles äratada',{fame:2}]}
}
const who=(model,skin,hair,hairColor,gear,fit,jewel=0)=>({model,skin,hair,hairColor,gear,bag:3,jewel,fit})
export const chanceLooks={kork:who(0,1,0,2,4,[10,1,0,1,2,2]),naaber:who(1,0,3,6,0,[8,7,3,1,3,2],1),vaidlus:who(0,0,5,2,3,[5,3,1,3,1,2]),kapp:who(0,2,4,0,1,[7,8,0,3,4,4]),poder:who(0,1,0,3,0,[1,6,2,4,4,4]),uni:who(0,0,4,5,4,[10,3,0,1,2,2])}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...Object.entries(stage).map(([k,text])=>({voice:g(acts[k].cast[0][1].model),text})),
  ...Object.values(surprises).flatMap(s=>[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
// What the sign over the stage shows while somebody without a song performs: a question and its answer, or a poem line by line.
export const boards={
  kriips:[['Mitu ust on kajakal?','Üks. Ja see on alati kellegi teise uks.'],['Mis on Eesti kõige pikem sõna?','Vabandust, aega ei ole.'],['Kes leiutas tõuksi?','Keegi, kes hilines.'],['Mitu nurka on Vaiksel Nurgal?','Kolm. Neljandas on lava.'],['Mis kõnnib hommikul nelja jalaga?','Meie eilne võitja.'],['Mis linnas on kõige rohkem Tallinna?','Tartu ei tea.']],
  lehis:[['Ma olin leht.','Tuul tuli ja ma olin mujal.'],['Kohv jahtus.','Mina ka. Aga mind ei joonud keegi.'],['Tramm tuleb.','Tramm läheb. Mina seisan. Piletita.'],['Oo kapsas!','Sul on nii palju kihte ja mitte ühtegi saladust.'],['Vihm.','Jälle vihm. Vihm on ka luuletus, aga pikem.']],
  kaarel:[['Vali kaart!','Ei, mitte see.'],['Vaata mu kätt!','Nüüd vaata oma kella. Kell on alles? Hea.'],['Kus on jänes?','See on ka minu küsimus.']]
}
