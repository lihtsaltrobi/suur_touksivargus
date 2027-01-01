// B2378: the learning trail of Orjaku on Kassari, through the reeds of Käina bay to the tower for watching birds.
export default {
  id:'orjaku',name:'Orjaku õpperada',short:'Orjaku',where:'Hiiumaa, Kassari',
  say:'Sadama juurest rannaniidu servas linnutorni, kust näeb üle Käina lahe.',
  rule:'Kõnni rajal. Roostikus pesitsetakse.',
  osm:{via:[[-113300,70500],[-112656,71086],[-112487,71273],[-112584,71291],[-112694,71256]]},
  deck:{wide:1.2,lay:'across'},
  mark:{colour:0x2f6f9a,every:150},
  plants:{bog:{},wood:{tarn:5,sonajalg:2,kabi:1}},
  tower:{at:[-112592,71284],floor:7.2,size:3.4,eaves:2.3,top:10.6},
  birds:[['hallhaigur',22.76763,58.79924,8],['kiivitaja',22.77503,58.79545,10],['valgeposklagle',22.77536,58.79572,12],['rukkiraak',22.77024,58.79872,6]],
  beasts:[],
  boards:[
    {at:[-113150,70460],title:'Käina laht',text:'Laht on nii madal, et paadiga tuleb teed tunda. Lindudele see sobib: siin on loetud üle seitsmekümne liigi pesitsejaid, mõnel aastal rohkemgi.',book:['bird','hallhaigur']},
    {at:[-112945,70606],title:'Rannavall',text:'Rada käib mööda vana rannavalli. Meri on selle kunagi ise üles visanud ja siis eest ära läinud, sest maa tõuseb siin paar millimeetrit aastas. Ootama peab kaua.'},
    {at:[-112779,70857],title:'Niit ja pilliroog',text:'Kus loomad söövad, seal on madal rohi ja kurvitsatel ruumi. Kus ei söö, seal kasvab paari suvega pilliroog üle pea.',book:['bird','kiivitaja']},
    {at:[-112634,71118],title:'Kask, lepp ja kadakas',text:'Kui niitu enam ei niideta, tuleb kõigepealt kadakas, siis lepp ja kask. Mets ei küsi luba. Lambad on siin odavaim niiduk.'},
    {at:[-112540,71292],title:'Linnutorn',text:'Mine üles vaikselt ja vaata enne, kui osutad. Linnud märkavad kätt varem kui inimest. Hommikul on päike selja taga.',book:['bird','valgeposklagle']}
  ]
}
