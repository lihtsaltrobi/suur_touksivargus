// B2106: the words of the clearing firm: who the customers are, what lies on the ground in each season, what goes wrong and what the staff
// say. Everybody is made up and grown up. Each spoken line has one voice and holds no number and no name of a player, so that it can be recorded.
export const customers={
  sooru:{name:'Ühistu Vaikne Hoov',who:'Esimees Hilda',model:1,line:'Autod on lume all. Kumb on kelle oma, ei tea enam keegi.',thanks:'Hoov on puhas. Panen koosoleku päevakorda, et olime rahul.'},
  akadeemia:{name:'Ühistu Kolmas Korrus',who:'Haldur Arvi',model:0,line:'Meil elab üheksa professorit ja mitte ühtegi labidat.',thanks:'Professorid arutasid ja leidsid, et lund ei ole.'},
  vilde:{name:'Ühistu Soe Radiaator',who:'Naabrivalve Leida',model:1,line:'Ma näen aknast kõike. Praegu näen ma ainult valget.',thanks:'Nägin aknast, kuidas lükkasid. Üks nurk oli eriti ilus.'},
  kaubahoov:{name:'Kaubahoov Käru',who:'Juhataja Riho',model:0,line:'Ostjad tulevad kell kümme. Lumi tuli enne.',thanks:'Kõik kärud veerevad jälle otse. Peaaegu kõik.'},
  ehitus:{name:'Ehituspood Kopsti',who:'Laohoidja Tarvo',model:0,line:'Müüme kakskümmend sorti labidaid ja keegi meist ei oska lükata.',thanks:'Puhas töö. Labidad jäid jälle müümata.'},
  spordi:{name:'Ostukeskus Mustikas',who:'Juhataja Inge',model:1,line:'Parkla peab puhas olema. Muidu pargivad inimesed uksest sisse.',thanks:'Parkla paistab. Nüüd paistab ka, kui viltu nad pargivad.'},
  majade:{name:'Linn: majade vaheline tee',who:'Teemeister Üllar',model:0,line:'Linn maksab, aga linn ka vaatab. Garaažide ette valli ei jäta.',thanks:'Tee on lai. Panin linnuke kasti.'},
  kiili:{name:'Linn: Kiili tänav',who:'Teemeister Üllar',model:0,line:'Kitsas tänav ja kaks garaaži. Eelmine lükkaja mattis mõlemad.',thanks:'Garaažist saab välja. Sealt tuligi kohe keegi.'},
  kooli:{name:'Linn: tänav kooli taga',who:'Teemeister Üllar',model:0,line:'Lapsed tahavad lund, õpetajad ei taha. Linn on õpetajate poolt.',thanks:'Õpetajad tänavad. Lapsed kirjutasid kaebuse.'}
}
export const sorts={hoov:{name:'Ühistu hoov',trap:'Kaks autot on hangede all. Ära lükka valli nende ette.'},parkla:{name:'Kaupluse parkla',trap:'Hüdrandi ja kärude ette ei tohi valli jääda.'},tanav:{name:'Linna tänav',trap:'Garaažid on ühel pool. Lükka lumi teisele poole.'}}
// What there is to clear: snow in winter, the winter's sand on the streets, leaves in autumn. of: the words in sentences.
export const stuff={
  lumi:{name:'Lumi',of:'lund',tool:'Sahk',down:'Sahk maas',up:'Sahk üleval',falls:['Sadu ei tule','Sajab natuke','Sajab korralikult','Tuisk'],color:0xf2f7fd,did:'lükatud'},
  liiv:{name:'Liiv ja tolm',of:'liiva',tool:'Hari',down:'Hari maas',up:'Hari üleval',falls:['Puhas päev','Natuke tolmu','Tolmune päev','Kõik on tolmune'],color:0xb49a72,did:'pühitud'},
  leht:{name:'Lehed',of:'lehti',tool:'Hari',down:'Hari maas',up:'Hari üleval',falls:['Lehti ei tule','Mõni leht','Palju lehti','Kõik lehed korraga'],color:0xc07a2c,did:'pühitud'}
}
export const machines={traktor:{name:'Väike traktor',line:'Lai sahk ja veab ka paksust hangest läbi. Teel kohale jõudmine võtab aega.'},kastiauto:{name:'Sahaga kastiauto',line:'Kiire ja odav. Paksu lumega läheb töö poole aeglasemalt ja sahk on kitsam.'}}
export const paces={hoolas:{name:'Hoolega',line:'Aeglasem, aga apsakaid on vähem'},kiire:{name:'Kähku',line:'Tähtajad peavad, aga vahel jääb midagi hange alla'}}
export const kitLines={
  lai:{name:'Lai sahk',line:'Ühe korraga rohkem: nii sinul kui töötajatel. Sajuga päev saab varem valmis.'},
  vilkur:{name:'Vilkurid ja tagurduskaamera',line:'Töötaja näeb, mis sahka ees ootab. Apsakaid jääb kolmandik.'},
  soolak:{name:'Liivapuistur',line:'Pärast lükkamist läheb liiv peale. Klient maksab iga korra eest rohkem.'},
  corner:{name:'Soojak',line:'Pliit, kuivatusnöör ja teekann. Töötajad jaksavad päevas rohkem ja nende tuju püsib parem.'}
}
// What a strength or a weakness (business-lines.js) means here.
export const traits={quick:'Lükkab veerandi võrra kiiremini',neat:'Vaatab enne, kuhu vall läheb: apsakaid on poole vähem',hands:'Hoiab masinad korras: enda omad lähevad harvem katki',night:'Lükkab ka öösel, kui linn magab',
  late:'Tuleb tööle alles kella üheteistkümneks',forgets:'Unustab, mis hoov on järgmine: jõuab natuke vähem',clumsy:'Peegel siin, post seal: apsakaid on rohkem',rain:'Kui kõvasti sajab, töötab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  work:{m:'Ära sahka ette astu! Muidu lükkan su ka hoovist välja.',w:'Vaata, kui sirge serv! Seda ei märka keegi peale minu.'},
  idle:{m:'Taevas on tühi. Ma vaatan teda igaks juhuks edasi.',w:'Masin on pestud. Nüüd pesen teist korda.'},
  off:{m:'Vaba päev! Kodus ootab mind ainult üks väike hang.',w:'Vaba päev. Ma ei lükka täna isegi taldrikut eest.'}
}
// What goes wrong: trouble: something one of the staff did (place: where they work, kebab: they have gone for one). The others only turn up.
// The shape is that of business-lines.js, what they do in business-parts.js and plough-rules.js.
export const surprises={
  mattis:{at:'place',sahk:true,trouble:true,who:'Naaber Kalev',model:0,title:'Naabri auto on hange all',text:'Sinu töötaja lükkas kogu lume naabri autole. Välja paistab antenn.',line:'Seal all on minu auto. Ma tean, sest antenni otsas on minu sokk.',
    near:[['Kaeva auto kohe välja',{fame:4},'Oh, rool ka alles! Aitäh. Soki jätan antennile.'],['Anna talle labidas ja kohvi',{kind:'coffee',fame:1},'Kohv on hea. Labidas on ka hea. Mõlemad jätan endale.']],far:['Saada töötaja tagasi kaevama',{kind:'paid'}]},
  peenar:{at:'place',sahk:true,trouble:true,who:'Lillesõber Maimu',model:1,title:'Lillepeenar läks kaasa',text:'Koos lumega läks minema proua Maimu lillepeenar. Tervelt.',line:'Siin olid tulbid. Nüüd on siin triip.',
    near:[['Istuta peenar ise tagasi',{fame:4},'Natuke viltu, aga tulbid ongi viltu. Ilus.'],['Luba kevadel uued sibulad',{kind:'coffee',fame:1},'Hea küll. Punased. Ja mitte ükski kollane!']],far:['Telli talle uus peenar',{kind:'paid'}]},
  kebab:{at:'kebab',sahk:true,trouble:true,who:'',model:0,title:'Töötaja istub kebabis',text:'Masin undab nurga peal ja töötaja sööb kebabit. Juba teist.',line:'Ma ainult soojendasin käsi. Kebab oli kõige soojem asi.',
    near:[['Söö kiiresti üks koos temaga',{fame:1,mood:10},'Boss, sa oled inimene! Lähme lükkama, kaste on veel habemes.'],['Ütle, et hoov ootab',{kind:'hurry'},'Lähen, lähen! Teise poole söön rooli taga.']],far:['Helista ja küsi, kus ta on',{kind:'slow'}]},
  pirukas:{at:'yard',sahk:true,who:'Proua Helga',model:1,title:'Pirukad lükkajatele',text:'Õues seisab proua korviga. Korvist tuleb auru.',line:'Nägin öösel aknast teie tuld. Pirukad on kapsaga. Kapsas on minu.',
    near:[['Võta pirukad ja kiida',{fame:3},'Nii viisakas! Homme toon supi. Pott on kahjuks suur.'],['Paku talle sõitu traktoriga',{fame:4},'Hoia kinni, Helga! Seda ma pole teinud laulupeost saadik.']],far:['Täna teda telefonis',{fame:1}]},
  filmija:{at:'yard',sahk:true,who:'Režissöör Rauno',model:0,title:'Filmitakse reklaami',text:'Mees kaameraga otsib kõige kurvemat lumehange linnas.',line:'Mul on vaja hange, mis on üksi. Teil on neid siin mitu.',
    near:[['Rendi talle hang',{till:25},'Tehtud! Ja palun ärge temaga vahepeal rääkige.'],['Mängi ise filmis lumelükkajat',{fame:6},'Ja võte! Sa lükkasid nagu päriselt. Kas sa oled seda enne teinud?']],far:['Saada talle hange pilt',{fame:2}]},
  luuletus:{at:'yard',sahk:true,who:'Klassijuhataja Reet',model:1,title:'Kool kirjutas traktorile',text:'Kakskümmend last saatsid traktorile kirja. Kõik küsivad, mis ta nimi on.',line:'Lapsed tahavad teada, mis traktori nimi on. Ja mida ta sööb.',
    near:[['Kirjuta traktori nimel vastus',{fame:7},'Lapsed on õnnelikud. Nüüd tahavad nad kirjutada ka sahale.'],['Müü koolile vana sahk kiigeks',{till:20},'Kiik! Meil on juba üks vana paat liivakastiks.']],far:['Saada pilt traktorist',{fame:3}]}
}
const who=(model,skin,hair,hairColor,gear,fit,jewel=0)=>({model,skin,hair,hairColor,gear,bag:3,jewel,fit})
export const chanceLooks={mattis:who(0,1,0,2,4,[10,1,0,1,2,2]),peenar:who(1,0,3,6,4,[8,7,3,1,3,2],1),pirukas:who(1,2,7,6,4,[8,7,3,1,3,2],1),filmija:who(0,0,5,2,3,[5,3,1,3,1,2]),luuletus:who(1,1,5,1,0,[8,6,3,1,3,2],1)}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...Object.values(customers).flatMap(c=>[{voice:g(c.model),text:c.line},{voice:g(c.model),text:c.thanks}]),
  ...Object.values(surprises).flatMap(s=>[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
