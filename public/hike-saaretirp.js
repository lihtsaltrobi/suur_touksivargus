// B2378: the long thin spit of Kassari, walked from the junipers by the road to its very end in the sea. What grows and lies on it is hiiu-spit.js.
export default {
  id:'saaretirp',name:'Sääretirbi rada',short:'Sääretirp',where:'Hiiumaa, Kassari',
  say:'Kadakad, kibuvits ja kivid, siis ainult klibu, tuul ja meri kahel pool.',
  rule:'Kõnni rajal. Linnud pesitsevad klibul.',
  osm:{via:[[-109724,73106],[-110131,73933],[-111078,75044]]},
  deck:{wide:1.2,lay:'across'},
  mark:{colour:0xe0a92e,every:260},
  plants:{bog:{},wood:{tarn:4,kanarbik:1,sonajalg:1}},
  birds:[['kiivitaja',22.81610,58.76899,10],['kajakas',22.80246,58.76188,8],['luik',22.80582,58.76199,14],['aul',22.80845,58.76404,16]],
  beasts:[['halljanes',22.81764,58.77391,9,70],['hallhuljes',22.80065,58.76191,8]],
  boards:[
    {at:[-109793,73168],title:'Kadakad',text:'Kadakas kasvab aeglaselt: käsivarrejämedune tüvi võib olla sada aastat vana. Loomad teda ei söö, sest ta torgib. Nii jääbki karjamaale alles see, mis ei maitse.',book:['beast','halljanes']},
    {at:[-110140,73940],title:'Leigri sild',text:'Hiiu hiid Leiger tahtis Saaremaale venna Suure Tõllu juurde kuiva jalaga minna ja hakkas silda ehitama. Valmis sai Sääretirp. Edasi tuli ikka kahlata, aga hiiu jaoks ulatas vesi vaevalt vööni.'},
    {at:[-110530,74632],title:'Klibu ja adru',text:'Siin lõpeb muld. Kivid on lained ümaraks veeretanud, tume riba nende vahel on torm kaldale toonud: põisadru. Vanasti veeti see põldudele väetiseks.'},
    {at:[-110880,74960],title:'Meri kahel pool',text:'Maariba on siin nii kitsas, et tuul vahetab ainult külge. Kevadel ja sügisel peatuvad siin rändlinnud, sest lõuna poole on järgmine puhkekoht teisel pool vett.',book:['bird','kajakas']},
    {at:[-111052,75046],title:'Sääretirbi ots',text:'Rohkem Hiiumaad siinpool ei ole. Jää ja lained tõstavad klibu igal talvel ümber, nii et päris ots on iga kord natuke teises kohas. Tagasi sama teed, tuul nüüd teisest kõrvast.'}
  ]
}
