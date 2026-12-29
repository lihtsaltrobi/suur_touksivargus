// B2091: the words of the submarine yard: clients, ships, suppliers, who turns up, what the staff say. Everybody is made up and grown up.
export const clients={
  teadus:{name:'Merebioloogid',who:'Doktor Lest',line:'Meie loeme kalu. Kui laev lekib, loevad kalad meid.',care:'Iga leke on kallis',model:1},
  turism:{name:'Reisibüroo Märg Seiklus',who:'Direktor Sukelduv',line:'Piletid on müüdud. Ma ütlesin, et laev on juba olemas.',care:'Hilineda ei tohi',model:0},
  miljon:{name:'Härra Kuldnokk',who:'Härra Kuldnokk',line:'Ma tahan allveelaeva. Naabril on juba kaks.',care:'Maksab hästi, aga ette ainult natuke. Mõtleb poole pealt ümber',model:0}
}
export const models={
  vaatleja:{name:'Vaatleja',line:'Väike ja ümar, ees suur klaasnina',long:13,wide:1.55},
  aknalaev:{name:'Aknalaev',line:'Pikk rida suuri aknaid',long:16.5,wide:1.8},
  kuldkala:{name:'Kuldkala',line:'Kõige suurem, kuldsete uimedega',long:19.5,wide:2.05}
}
export const sources={
  steel:{ladu:{name:'Terasetalu ladu',line:'Kallis, aga kohe käes'},laev:{name:'Laevaga üle lahe',line:'Odavam, aga teel 14 tundi'},vana:{name:'Vanaraua-Villu',line:'Väga odav ja kohe käes. Õmblused jäävad kehvad'}},
  motor:{uus:{name:'Uus mootor',line:'Kindel. Teel 20 tundi'},korras:{name:'Parvlaeva vana mootor',line:'Korda tehtud. Teel 5 tundi, vahel jukerdab'},tramm:{name:'Trammimootor',line:'Peaaegu tasuta ja kohe käes. Tahab peatustes seista'}}
}
export const paceName={hoolas:['Hoolikalt','Aeglasem, lekkeid tuleb vähe'],tava:['Tavaliselt','Paras tempo'],kiire:['Kiirusta','Kiire, aga lekib ja väsitab']}
export const stageName={hull:'Kere',engine:'Mootor',fit:'Sisustus',ready:'Veeskamine',afloat:'Proovisõit',back:'Üleandmine',mend:'Parandus'}
// What a strength or a weakness (business-lines.js) means here.
export const traits={quick:'Keevitab veerandi võrra kiiremini',neat:'Tema õmblused lekivad poole vähem',hands:'Leiab teiste vead üles ja parandab ära',night:'Töötab ka öösel',
  late:'Tuleb tööle alles kella üheteistkümneks',forgets:'Otsib kogu aeg mutrivõtit: töötab natuke aeglasemalt',clumsy:'Tema õmblused lekivad sagedamini',rain:'Hall tilgub. Vihmaga töötab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  hull:{m:'See plaat läheb siia. Või siis sinna. Ei, siia.',w:'Vaata sädemeid, aga mitte silmaga.'},
  engine:{m:'Mootor läks sisse. Üks polt jäi üle. Eks ta oli varuks.',w:'Kui ta susiseb, on hästi. Kui ta vaikib, siis jookse.'},
  fit:{m:'Panin nari kokku. Nüüd ma ei mahu ise välja.',w:'Siia tuleb köök. Suurus on täpselt üks pannkook.'},
  idle:{m:'Ma lihvin seda põrandat, kuni midagi tuleb.',w:'Töö ootab meid. Või ootame meie tööd?'},
  wait:{m:'Ilma teraseta on mul ainult väga tugev mask.',w:'Kraana ootab. Mina ka. Kraana on kannatlikum.'},
  ready:{m:'Kui ta ujub, siis see oli minu töö.',w:'Ilus, eks? Ma nimetaks ta oma vanaema järgi.'}
}
// Who turns up at the yard; the shape is that of business-lines.js, what they do in business-parts.js and yard-rules.js.
export const surprises={
  ametnik:{at:'hall',yard:true,who:'Ametnik Niit',model:1,title:'Ametnik tuli vaatama',text:'Ametnik Niit tahab teada, kas laev on tihe.',line:'Tere. Mul on paber, mille järgi laev peab olema seest kuiv.',
    near:[['Otsige koos lekkeid',{kind:'find'},'Siin on üks. Ja siin. Paberil on nüüd ka auk.'],['Näita kõike uhkelt',{proud:22},'Väga huvitav. Ma kirjutan sellest terve lõigu.']],far:['Saada paberid',{fame:6}]},
  onu:{at:'hall',yard:true,who:'Pensionil keevitaja',model:0,title:'Vana meister ukse taga',text:'Pensionil keevitaja tahab korraks maski ette panna.',line:'Ma keevitasin siin juba siis, kui sädemed olid veel mustvalged.',
    near:[['Las keevitab natuke',{kind:'units'},'Näed, käed mäletavad. Selg mäletab ka.'],['Palu rääkida lugusid',{fame:20},'Istu maha. See lugu algab ühest väga suurest kajakast.']],far:['Saada talle pilt laevast',{fame:7}]},
  lind:{at:'hall',yard:true,who:'Fotograaf Kaisa Kaader',model:1,title:'Fotograaf kail',text:'Fotograaf tahab pilti laevast ja omanikust.',line:'Ära liiguta! Ei, laev, sina ka mitte.',
    near:[['Tee pilt ajalehele',{fame:24},'Sina jäid heaks. Laev pilgutas silma.'],['Müü talle poster',{till:15},'Ma kleebin selle külmkapile. Külmkapp on väike.']],far:['Saada vana pilt',{fame:8}]},
  klubi:{at:'hall',yard:true,who:'Klubi Vesi Saapas',model:0,title:'Klubi tahab ringkäiku',text:'Klubi Vesi Saapas tahab halli vaadata.',line:'Meid on klubis kaksteist. Üksteist jäid bussi magama.',
    near:[['Tee tasuta ringkäik',{fame:24},'Kas see on päris allveelaev? Ma istusin kogemata nupu peale.'],['Müü talle pilet',{till:18},'Pilet! Ma pole kunagi olnud nii ametlik.']],far:['Räägi telefonis laevast',{fame:8}]}
}
export const chanceLooks={ametnik:{model:1,skin:0,hair:3,hairColor:2,gear:3,bag:0,jewel:1,fit:[5,3,1,3,1,2]},onu:{model:0,skin:0,hair:0,hairColor:6,gear:4,bag:3,jewel:0,fit:[10,1,0,1,2,2]},
  lind:{model:1,skin:1,hair:5,hairColor:0,gear:2,bag:1,jewel:0,fit:[6,2,1,2,3,2]},klubi:{model:0,skin:1,hair:5,hairColor:3,gear:1,bag:0,jewel:0,fit:[7,8,0,3,4,4]}}
const both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...Object.values(clients).map(c=>({voice:c.model?'w':'m',text:c.line})),
  ...Object.values(surprises).flatMap(s=>[{voice:s.model?'w':'m',text:s.line},...s.near.map(n=>({voice:s.model?'w':'m',text:n[2]}))])]
