// B2321: the round trail of the Pääsküla bog, which Tallinn has grown round.
export default {
  id:'paaskyla',name:'Pääsküla raba matkarada',short:'Pääsküla raba',where:'Tallinn, Nõmme ja Männiku vahel',
  say:'Raba linna sees. Ring kaasikutes, laudteel ja torni alt läbi.',
  osm:{via:[[-2781,7685],[-2786,7877],[-2768,8268],[-2742,8427],[-2513,8688],[-1946,8540],[-2010,7993],[-2174,7887],[-2201,7737],[-2387,7528],[-2781,7685]]},
  deck:{wide:1.2,lay:'across'},
  mark:{colour:0x2e6fc4,every:170},
  plants:{bog:{matas:4,kanarbik:4,sookail:4,johvikas:2,villpea:2},wood:{mustikas:4,sonajalg:3,pohl:3,sammal:3,sookail:2}},
  tower:{at:[-1946,8540],floor:9,low:0,size:3.8,eaves:2.3,top:12.6},
  birds:[['rasvatihane',24.68451,59.36373,1],['kirjurahn',24.68368,59.36558,1],['oobik',24.69847,59.36152,1]],
  beasts:[['metskits',24.69359,59.35873,10,120],['rebane',24.6985,59.3626,11,300]],
  boards:[
    {at:[-2787,7860],title:'Raba keset linna',text:'Kunagi oli siin lage raba. Linn kasvas ümber ja jäi pidama seal, kus maja vajus. Praegu on see Tallinna viimane suur raba.'},
    {at:[-2780,8150],title:'Miks siin kased on',text:'Vesi lasti kraavidega minema ja turvas kuivas. Kask ootas seda ammu. Pärisrabas oleks ta kidur oksaraag, siin on temast saanud mets.'},
    {at:[-2660,8540],title:'Turvas põleb',text:'Kuiv raba põleb ka maa all, nädalaid ja ilma leegita. Kustutada on teda raske, sest tuli on seal, kuhu voolik ei ulatu. Sellepärast ära tee siin lõket. Päriselt.'},
    {at:[-1958,8546],title:'Torn',text:'Ülalt on korraga näha raba, kased ja korstnad. Kevadöösel kuuleb siit ööbikut ja Männiku kandist koera. Kumb on valjem, sõltub koerast.',book:['bird','oobik']},
    {at:[-2011,7999],title:'Öö liblikad',text:'Ööliblikaid on meil mitu korda rohkem kui päevaliblikaid. Nad lendavad lõhna järgi pimedas ega jää hiljaks.'},
    {at:[-2190,7810],title:'Vesi tagasi',text:'Kraave on hakatud kinni panema, et raba jääks jälle märjaks. Turvas, mis seisab vees, ei põle ega kõdune. Ja hoiab süsinikku kinni nagu hea pank.'}
  ]
}
