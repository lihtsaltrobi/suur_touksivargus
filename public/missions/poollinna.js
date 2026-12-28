// B2014: act I, mission 3 „Pool linna“ (docs/story.md): out of Kopli with 0471 on the roof and the brothers Pukk behind, who
// ask to stop with every kind word they know; then on foot past the market and up into the Old Town with half the town after it.
// What stops polite people: public/mission-polite.js.
const r1=v=>Math.round(v*10)/10,at=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const yard=(t,k,a)=>({x:r1(-1802.5+.745*t+.666*k),z:r1(-1514.5-.666*t+.745*k),...a!==undefined&&{a}}) // as in kakskymmend.js
const bus={id:'buss',type:'Van',...yard(74,12,-.84),color:0x2f9e6b},there={id:'buss',type:'Van',...at(160,-301,-1.9),color:0x2f9e6b}

export const mission={
  id:'poollinna',act:1,needs:['kakskymmend'],
  title:'Pool linna',line:'Vii 0471 Koplist vanalinna. Jälitajad vabandavad ette.',
  start:{...yard(78,16,1),label:'Kopli, kaubiku juures'},gentle:true,minutes:12,people:[1,6],pay:150,hour:15,
  with:['rasmus'],
  steps:[
    {id:'minek',text:'0471 tuleb Koplist minema viia',cp:yard(78,16,1),cars:[bus],do:[
      {kind:'chase',through:true,text:'Sõida Balti jaama juurde',name:'Vennad Pukid',car:'Van',color:0x6b5138,who:['aivo','raivo'],
        from:[yard(34,12,-.84),yard(26,8,-.84),yard(26,15,-.84),yard(16,10,-.84),yard(8,13,-.84),yard(6,6,-.84)],n:[1,.3],speed:16,crates:[6,1],most:3,to:{...at(160,-303),r:9},
        lost:'Te jäite nii viisaka palve peale seisma.',
        talk:[{who:'rasmus',text:'Nemad jälle! Kaubikus on vanaema kartulid. Lükka kast maha, kui nad lähedal on!',wait:2},
          {who:'aivo',text:'Vabandust! Kas te saaksite palun kinni pidada? Me jälitame teid!',wait:9},
          {who:'rasmus',text:'Kartulit ei jäta nad maha. Neil on ema, kes loeb kotid üle.',wait:8},
          {who:'raivo',text:'Aivo, suunatuli! Me pöörame ju!',wait:14},
          {who:'rasmus',text:'Mõtle. Kes maksab katkise tõuksi eest kakskümmend tuhat? Mina pakuksin kolmkümmend. Eurot.',wait:16},
          {who:'rasmus',text:'Turu juures jätame bussi. Rahva sees ei leia meid keegi. Ma olen seal kaks korda ära eksinud.',wait:18}],
        quips:{
          drop:[{who:'rasmus',text:'Anna andeks, vanaema!'},{who:'rasmus',text:'Head kartulid lähevad.'},{who:'rasmus',text:'See kast oli mulle lubatud.'}],
          box:[{who:'raivo',text:'Kartulid! Aivo, kinni! Toitu ei jäeta maha!'},{who:'aivo',text:'Teil kukkus midagi! Me paneme kasti tagasi!'},{who:'raivo',text:'Näe, see üks on ema nägu!'},{who:'aivo',text:'Suured eraldi, väikesed eraldi, Raivo.'}],
          ask:[{who:'aivo',text:'Tere! Kas teil oleks hetk aega?'},{who:'raivo',text:'Vabandust, me ei taha tülitada, aga see on meie töö.'}]
        }}
    ]},
    {id:'turg',text:'0471 tuleb turult läbi viia',cp:at(166,-298,-2.3),cars:[there],do:[
      {kind:'polite',text:'Vii 0471 üle turuplatsi',at:at(170,-294),to:{...at(290,-172),r:4},most:4,who:['aivo','raivo'],n:[2,.4],
        from:[at(134,-316),at(129,-320),at(124,-317),at(124,-325),at(118,-321)],
        tricks:[{...at(180,-281,.6),how:'kast',name:'Lükka porgandikastid ümber'},{...at(196,-258,.4),how:'kast',name:'Lükka õunakastid ümber'},{...at(204.4,-219.6,2.1),how:'lugu'},{...at(252,-204,.8),how:'uks',name:'Jäta värav lahti'}],
        lost:'Nad palusid nii ilusti, et Rasmus andis 0471 ära.',
        talk:[{who:'rasmus',text:'Tunnel on vihmavett täis, läheme pealt. Mina ajan kastid ümber, sina jookse!',wait:1},{who:'raivo',text:'Aivo, nad jooksevad! Kas me tohime ka joosta?',wait:5}],
        quips:{
          kast:[{who:'aivo',text:'Oi! Kes selle niimoodi jättis? Raivo, võta teisest otsast.'},{who:'raivo',text:'Ära virna viltu, inimesed käivad siin!'}],
          lugu:[{who:'raivo',text:'Valss! Aivo, müts maha. Keset lugu ei minda ära.'},{who:'aivo',text:'Ema tantsis seda. Kuulame lõpuni.'}],
          uks:[{who:'aivo',text:'Pärast teid. Ei, pärast teid, Raivo.'},{who:'raivo',text:'Värav lahti! Tuul tõmbab ju!'}],
          caught:[{who:'aivo',text:'Käes! Vabandust. Kas see on teie tõuks? Või meie?'},{who:'raivo',text:'Sain kinni! Oi, kas valus oli?'}]
        }}
    ]},
    {id:'pool',text:'Pool linna jookseb 0471 järel',cp:at(292,-170,-2.3),do:[
      {kind:'polite',text:'Vii 0471 vanalinna parki',at:at(294,-166),to:{...at(480,36),r:5},most:4,who:['aivo','raivo'],names:['Aivo','Raivo','Porgandimüüja','Sörkija','Lillemüüja','Kohvitaja','Koerajalutaja','Bussiootaja','Õunamüüja','Pillimees'],n:[7,.6],
        from:[at(262,-194),at(257,-198),at(252,-193),at(249,-202),at(244,-197),at(241,-206),at(236,-200),at(233,-210),at(228,-205),at(225,-214)],
        tricks:[{...at(338,-103,.7),how:'kast',name:'Lükka lillekastid ümber'},{...at(384,-62,1),how:'pilt'},{...at(432,-41,1.4),how:'kast',name:'Lükka raamatukastid ümber'},{...at(472,-32,.9),how:'uks',name:'Jäta linnavärav lahti'},{...at(488,-8,.2),how:'kast',name:'Lükka saiakastid ümber'}],
        lost:'Viisteist inimest palus korraga. Sellele ei ütle keegi ei.',
        talk:[{who:'rasmus',text:'Miks neid nüüd nii palju on?',wait:1},{who:'raivo',text:'Me küsisime turul teed. Nemad kuulasid ka raadiot!',wait:4},{who:'rasmus',text:'Pool linna! Ja kõik ütlevad tere. Ma ei jõua vastata!',wait:7},{who:'rasmus',text:'Näe, turistid. Lase neil endast pilti teha!',wait:8}],
        quips:{
          kast:[{who:'aivo',text:'Kõik ritta! Kastid käest kätte! Nii, tubli!'},{who:'raivo',text:'Nagu talgud. Kellel on suppi?'}],
          pilt:[{who:'raivo',text:'Kõik mahuvad peale? Öelge „hapukurk“!'},{who:'aivo',text:'Veel üks. Keegi pilgutas.'}],
          uks:[{who:'aivo',text:'Palun, daamid ees. Siis sörkijad. Siis meie.'}],
          caught:[{who:'aivo',text:'Vabandust! Kas me tohime ta nüüd ära võtta? Ei? Selge.'},{who:'raivo',text:'Sain sappa kinni! Palun väga vabandust!'}]
        }}
    ]},
    {id:'park',text:'Pool linna küsib teed',cp:at(480,36,-.6),stand:[{who:'aivo',at:at(478.6,31.6,Math.PI)},{who:'raivo',at:at(480.6,31,Math.PI)}],
      show:[{thing:'jope',at:at(483.4,38,1.1)}],do:[
      {kind:'answer',most:2,text:'Vasta vendadele',lost:'Raivo tõstis jope üles. Ta vabandas jope ees.',asks:[
        {who:'aivo',text:'Vabandust! Kas te nägite siin ühte tõuksi?',options:[{text:'Trepist üles ja paremale.',ok:true,who:'aivo',say:'Aitäh! Kakssada astet. Raivo, sina ees.'},{text:'Mis nägu ta oli?',ok:true,who:'raivo',say:'Roheline. Natuke solvunud.'},{text:'See siin jope all?',who:'aivo',say:'Jope all on jalgadega jope?'}]},
        {who:'raivo',text:'Mis teil seal Rasmuse jope all vilgub?',options:[{text:'Rasmuse telefon. Ema helistab.',ok:true,who:'raivo',say:'Ema! Siis võtke vastu! Me ei sega!'},{text:'Taskulamp. Ta kardab pimedat.',ok:true,who:'raivo',say:'Mina ka. Aivo ei tea.'},{text:'Kakskümmend tuhat eurot.',who:'aivo',say:'Nii palju vilgub? Las ma vaatan.'}]}],
        talk:[{who:'rasmus',text:'Jope peale! Ja nüüd räägi nendega. Mina olen pink.',wait:.5}]}
    ]}
  ]
}
