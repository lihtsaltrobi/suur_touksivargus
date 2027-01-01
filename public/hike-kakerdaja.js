// B2321: the trail over the Kakerdaja bog in Kõrvemaa, by its bog lake.
export default {
  id:'kakerdaja',name:'Kakerdaja raba rada',short:'Kakerdaja raba',where:'Kõrvemaa, Aegviidu ja Jäneda lähedal',
  say:'Metsajärvede juurest rabajärve äärde ja üle raba.',
  osm:{via:[[44605,25854],[44884,26174],[45639,26918],[46382,26766],[46587,26893]]},
  deck:{wide:1.1,lay:'along'},
  mark:{colour:0xf0f0ea,every:160},
  plants:{bog:{matas:5,kanarbik:4,villpea:4,johvikas:4,huulhein:2,sookail:3},wood:{mustikas:5,pohl:4,sammal:4,kabi:2}},
  birds:[['kurg',25.52909,59.19187,14],['laululuik',25.52972,59.19020,8],['teder',25.53537,59.19089,10]],
  beasts:[['valgejanes',25.54030,59.19066,8,60]],
  boards:[
    {at:[44660,25910],title:'Metsajärv',text:'Siin algab rada männimetsast. Liivane põhi ja selge vesi, mitte raba oma. Poole tunni pärast on kõik vastupidi.'},
    {at:[45660,26910],title:'Astu lauale',text:'Siit edasi on raba. Laud on sellepärast, et samblal kasvab jälg kinni aastaid. Ja sellepärast, et sokid kuivavad ka kaua.'},
    {at:[45707,26897],title:'Rabajärv',text:'Kakerdaja järv on pruun ja hapu. Põhjas on meetrite kaupa muda, nii et sügavust mõõtes ei tea pulk, kus vesi lõpeb.'},
    {at:[46050,26820],title:'Tedremäng',text:'Kevadel enne päikesetõusu kogunevad tedrekuked lagedale, kudrutavad ja hüppavad üksteise ees. Kanad vaatavad servast ja otsustavad.',book:['bird','teder']},
    {at:[46400,26771],title:'Jõhvikas',text:'Jõhvikas lamab samblal niitpeene varre otsas ja valmib septembris. Pärast esimest külma on ta magusam. Vähem hapu, oleks ausam öelda.'}
  ]
}
