// B2321: the learning trail over the Viru bog in Lahemaa. What the fields mean is told in docs/hikes.md; the words are ours.
export default {
  id:'viru',name:'Viru raba õpperada',short:'Viru raba',where:'Lahemaa, Kolga lähedal',
  say:'Üle raba laudteel. Poolel teel on vaatetorn, kaugemas otsas vana turbavõtu serv.',
  osm:{no:[1210413697],via:[[51272,-3827],[51427,-3826],[51572,-3982],[51627,-3985],[52123,-4283],[52593,-4718],[52524,-5615]]},
  // From the tower on the boardwalk is narrow and laid lengthwise.
  deck:{wide:1.7,lay:'across',then:[[[52145,-4281],{wide:1.05,lay:'along'}]]},
  mark:{colour:0x2f8f4e,every:150},
  plants:{bog:{matas:5,kanarbik:4,villpea:4,sookail:3,johvikas:3,huulhein:2},wood:{mustikas:5,pohl:3,sammal:3,sookail:2}},
  tower:{at:[52127,-4275],floor:7.2,low:.75,size:4.2,eaves:2.35,top:11.4},
  birds:[['kurg',25.65993,59.47039,14],['teder',25.66139,59.46959,10],['kirjurahn',25.64222,59.46453,1]],
  beasts:[['metskits',25.64828,59.46731,12,40],['valgejanes',25.66388,59.47232,8,250]],
  boards:[
    {at:[51449,-3864],title:'Mets enne raba',text:'Siin kasvab mänd kuival liival ja saab kõrgeks. Paarsada meetrit edasi seisab sama liik turbas, jalad märjad, ja jääb põlvekõrguseks. Puu ei ole haige. Koht on.',book:['bird','kirjurahn']},
    {at:[51790,-4099],title:'Maa, mis on vesi',text:'Turbasammal hoiab kinni kuni kakskümmend korda rohkem vett, kui ta ise kaalub. Raba kasvab umbes millimeetri aastas. Jalajälg laudtee kõrval kaob aeglasemalt kui mälestus sellest, kes ta jättis.'},
    {at:[52070,-4296],title:'Torn ja laukad',text:'Turvast on siin jala all umbes kuus meetrit. Ülalt on näha, et laukad seisavad ridamisi, risti kallakuga. Nende vesi on pruun nagu tee, sest turvas värvib selle. Suhkrut ei ole.'},
    {at:[52239,-4368],title:'Kanarbik ja sookail',text:'Sookail lõhnab kangelt ja ajab pea valutama. Vanasti pandi teda riidekirstu koide vastu. Kanarbik õitseb augustis ja siis on raba lilla.'},
    {at:[52392,-4437],title:'Huulhein, kes sööb kärbseid',text:'Rabas ei ole taimel midagi süüa, sest vihmavesi on lahja. Huulhein lahendas asja ise: lehel on kleepuvad karvad ja kes peale istub, see jääb. Sõrme ta ei söö, aga proovima ka ei pea.'},
    {at:[52593,-4718],title:'Kes siin elab',text:'Valgejänes on talvel valge ja suvel hall. Kui lumi jääb tulemata, on ta ikka valge ja väga nähtav. Sookured teevad pesa kõige märjemasse kohta, kuhu rebane ei viitsi minna.',book:['beast','valgejanes']},
    {at:[52724,-5047],title:'Sajandivanune põõsas',text:'Randmejämedune rabamänd võib olla üle saja aasta vana. Tüves on aastarõngad nii tihedalt, et lugemiseks on vaja luupi ja kannatust.'},
    {at:[52706,-5265],title:'Kraavid ja parandus',text:'Raba servast võeti turvast ja vesi lasti kraavidega välja. Puud kasvasid kohe kõrgemaks ja sammal kadus. Nüüd on kraavid kinni pandud, et vesi tuleks tagasi. Ta ei kiirusta.'}
  ]
}
