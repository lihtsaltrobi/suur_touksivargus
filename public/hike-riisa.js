// B2321: the trail through the flood forest and the bog of Riisa in Soomaa, round and back to its car park.
export default {
  id:'riisa',name:'Riisa õpperada',short:'Riisa raba',where:'Soomaa, Tori kandis',
  say:'Ring läbi lammimetsa rabasse ja tagasi. Kevadel on osa metsast vee all ja see on siin tavaline.',
  osm:{via:[[15626,105591],[15716,105183],[15969,104817],[16111,104844],[17131,104745],[16300,105500],[15626,105591]]},
  deck:{wide:1.5,lay:'across',then:[[[16111,104844],{wide:1,lay:'along'}]]},
  mark:{colour:0xe0a21c,every:170},
  plants:{bog:{matas:5,kanarbik:3,villpea:5,johvikas:3,huulhein:2,sookail:2},wood:{sonajalg:4,mustikas:3,sammal:3,tarn:3}},
  tower:{at:[17131,104745],floor:2.7,low:0,size:3.6,eaves:0,top:0},
  birds:[['kurg',25.00062,58.49728,14],['teder',25.00738,58.49817,10],['kaljukotkas',25.00629,58.49670,60]],
  beasts:[['poder',24.99316,58.49040,12,200]],
  boards:[
    {at:[15700,105230],title:'Viies aastaaeg',text:'Soomaal on neid viis: kevad, suvi, sügis, talv ja suurvesi. Siis tõusevad jõed üle kallaste ja naabri juurde saab ainult paadiga. Poolteist meetrit vett ei sega siin kedagi.'},
    {at:[15860,104860],title:'Haabjas',text:'Siinkandis tehakse ühest haavapuust paati. Tüvi õõnestatakse, pannakse tule kohale ja küljed painutatakse laiali. Paat tuleb kerge ja õhuke. Mõõdulint jääb taskusse, silm otsustab.'},
    {at:[16085,104843],title:'Lammimets',text:'Kuused ja lepad seisavad siin, kus kevadel käib vesi. Koprale see sobib: tema ei oota suurvett, ta teeb selle ise.',book:['beast','kobras']},
    {at:[16600,104800],title:'Rabaserv',text:'Mets lõpeb ja maa tõuseb. Raba on nagu kummuli taldrik, keskelt mitu meetrit kõrgem kui serv. Sellepärast toidab teda ainult vihm.'},
    {at:[17131,104745],title:'Vaade rabale',text:'Kui taevas tiirutab midagi suurt ja tumedat ega liiguta tiibu, siis on see kaljukotkas. Kui ta istub su võileiva kõrval, siis on see vares.',book:['bird','kaljukotkas']},
    {at:[16900,105150],title:'Tupp-villpea',text:'Mai lõpus läheb raba valgeks, aga lumi see ei ole. Villpea tutis on seemned, mida tuul laiali kannab. Padja täitmiseks läheb vaja väga palju tutte ja ühte kannatlikku vanaema.'},
    {at:[16250,105480],title:'Põdra rada',text:'Põdral on laiad sõrad, mis vajuvad laiali, ja ta kõnnib üle pehme maa nagu suuskadel. Sinul sõrgu ei ole. Püsi laual.',book:['beast','poder']}
  ]
}
