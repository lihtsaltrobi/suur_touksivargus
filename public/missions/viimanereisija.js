// B2014: act I, mission 5 „Viimane reisija“ (docs/story.md): with 0471 into the last tram, driven by Rasmus's mother Helve. The
// men of the firm Tuhin get on too: a fight in the aisle of a moving tram (public/tram-fight.js, special-tram.js), where the
// driver rings before she brakes and the passengers want to see everybody's ticket. On the back bench sits a woman in red.
const at=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const red={model:1,skin:0,hair:3,hairColor:4,gear:0,fit:[9,6,1,2,2,2],bag:3,jewel:0,coat:0xb3202c,scarf:1,tall:4,mass:4}
// In the tram's metres: x to the right, z back from the middle of its first section.
const vaike={who:'vaike',x:.8,z:7.4,a:Math.PI/2},uno={who:'uno',x:.8,z:12.6,a:Math.PI/2}
const lady={who:'punane',x:.94,z:23.4,a:0,sit:true,away:true},asleep={who:'magaja',x:-.61,z:9.3,a:0,sit:true,away:true}
const ask=[{who:'vaike',x:.8,z:7.4},{who:'uno',x:.8,z:12.6}]
const quips={
  bell:[{who:'helve',text:'Hoidke kinni! Kass teel!'},{who:'helve',text:'Pidurdan! Kes ei hoia, see lendab!'},{who:'helve',text:'Kõlistan üks kord. Teist korda ei ole vaja.'}],
  stop:[{who:'helve',text:'Peatus! Kes ei sõida, see maha. Kes kakleb, see ka maha.'},{who:'rasmus',text:'Uks on lahti! Aita härra trammist välja. Viisakalt!'},{who:'helve',text:'Uksed! Siit ei visata kedagi, siit aidatakse.'}],
  push:[{who:'vaike',text:'Tõuklemine on ainult esiuksest!'},{who:'uno',text:'Ettevaatust, mul on tort süles!'},{who:'rasmus',text:'Vabandust, härra. Eespool on ka kitsas, aga seal ei ole meid.'}],
  off:[{who:'helve',text:'Head õhtut! Järgmine tramm läheb homme.'},{who:'vaike',text:'Ja pilet jäi tal näitamata.'},{who:'uno',text:'Unustas mütsi. Ma võtan endale.'}],
  ask:[{who:'vaike',text:'Noormees, teie pilet. Ei, see on kliendikaart.'},{who:'uno',text:'Pilet! Mina maksan ka, kuigi mul on tort!'}],
  grab:[{who:'rasmus',text:'Nad kisuvad teda lenksust! Ta ei taha!'},{who:'rasmus',text:'Kolm vilgutust! Ta on väga solvunud!'}]
}

export const mission={
  id:'viimanereisija',act:1,needs:['lumememm'],
  title:'Viimane reisija',line:'Vii 0471 viimase trammi peale. Rasmuse ema juhib.',
  start:{...at(252,-190,.6),label:'Balti jaama park'},minutes:8,people:[1,6],pay:180,perk:'last',hour:23.2,
  with:['rasmus'],
  folk:{
    helve:{name:'Helve',voice:'w2',look:2,profile:{model:1,skin:0,hair:1,hairColor:5,gear:0,bag:3,jewel:1,coat:0x23406b,scarf:0,tall:3,mass:8,fit:[7,0,1,2,2,2]}},
    vaike:{name:'Vaike',voice:'w2',look:1,profile:{model:1,skin:0,hair:3,hairColor:6,gear:4,fit:[4,6,1,2,2,2],bag:1,jewel:1,tall:1,mass:7}},
    uno:{name:'Uno',voice:'m2',look:2,profile:{model:0,skin:0,hair:0,hairColor:5,gear:0,fit:[8,8,1,2,2,2],bag:3,jewel:0,tall:6,mass:9}},
    magaja:{name:'Magaja',voice:'m',look:3,profile:{model:0,skin:1,hair:1,hairColor:1,gear:3,fit:[5,2,1,2,2,2],bag:3,jewel:0,tall:5,mass:5}},
    punane:{name:'Punase mantliga naine',voice:'w',look:1,profile:red}
  },
  steps:[
    {id:'jaam',text:'0471 tuleb trammipeatusesse viia',cp:at(252,-190,.6),do:[
      {kind:'hide',text:'Vii 0471 trammi juurde',dress:'tuhin',name:'Tuhina mees',guard:'Tuhina mees',verb:'Küsi, mis kell on',rest:'võta 0471 lenksust',from:at(248,-196),to:{...at(213,-305),r:3.5},n:[3,0],
        spots:[{...at(238,-207,.7),name:'põõsas',thing:'poosas'},{...at(228,-228,-.6),name:'reklaamkast',thing:'kast'},{...at(232,-247,.5),name:'prügikast',thing:'tynn'},{...at(219,-262,-.6),name:'hekk',thing:'poosas'},{...at(224,-280,.2),name:'saiakastid',thing:'kast'}],
        guards:[{way:[at(222,-224),at(238,-238)]},{way:[at(236,-258),at(212,-252)]},{way:[at(208,-272),at(230,-270)]},{way:[at(204,-290),at(226,-291)]},{way:[at(214,-234),at(206,-256)]},{way:[at(240,-262),at(232,-285)]}],
        lost:'Tuhina mehed said 0471 kätte. Rasmus karjus „tasuta sai“ ja võttis ta tagasi.',
        talk:[{who:'rasmus',text:'Need seal ei ole politsei ega naabrid. Tumedad jakid, puhtad kingad. Firma Tuhin.',wait:1},
          {who:'rasmus',text:'Tuhin neid tõukse teebki. Miks nad oma asja öösel otsivad?',wait:3},
          {who:'rasmus',text:'Ema tramm läheb kohe. Ta ootab mind alati täpselt pool minutit.',wait:9}],
        quips:{
          odd:[{who:'rasmus',text:'Ta vaatab siia. Ole nagu põõsas.'}],
          chat:[{who:'rasmus',text:'Küsi veel, mis kell homme on!'},{who:'rasmus',text:'Tal on uhke kell. Las ta räägib sellest.'}],
          bored:[{who:'rasmus',text:'Ta vilgub! Ütle talle, et lähme trammiga.'}],
          calm:[{who:'rasmus',text:'Üks vilgutus. Talle meeldivad trammid.'}]
        }}
    ]},
    {id:'pilet',text:'Helve küsib piletit',cp:at(212,-304,-3.03),parked:9000+2,stand:[{who:'helve',at:at(209.4,-302.6,-1.2)}],do:[
      {kind:'answer',most:2,text:'Räägi Helve pehmeks',lost:'Helve pani ukse kinni ja tegi selle siis lahti. Ta on ikkagi ema.',asks:[
        {who:'helve',text:'Rasmus! Kaks päeva kodust ära. Ja mis see seal on?',options:[{text:'Pagas.',ok:true,who:'helve',say:'Pagasil on ka pilet. Ja pagas ei vilgu.'},{text:'Rasmuse uus sõber.',ok:true,who:'helve',say:'Lõpuks ometi keegi vaikne.'},{text:'Kakskümmend tuhat eurot.',who:'helve',say:'Raha ei vilgu. Mul on kolmkümmend aastat staaži.'}]},
        {who:'helve',text:'Kas need tumedad mehed on teiega?',options:[{text:'Ei. Nad on meie järel.',ok:true,who:'helve',say:'Selge. Siis nad maksavad täispileti.'},{text:'Jah, sõbrad.',who:'helve',say:'Sõpradel on puhtad kingad? Rasmusel? Ei usu.'},{text:'Kontrolörid.',who:'helve',say:'Kontrolöre ma tunnen. Kontrolörid nutavad, kui mind näevad.'}]}],
        talk:[{who:'rasmus',text:'Tere, ema. Ma söön korralikult. Kas me võiksime kohe sõitma hakata?',wait:.5}]}
    ]},
    {id:'sabas',text:'Kaklus Helve trammis',cp:at(212,-304,-3.03),tram:9000,riders:[vaike,uno,asleep,lady],do:[
      {kind:'aisle',text:'Aita Tuhina mehed trammist välja',n:[2,.6],most:9,front:-2.6,back:19.6,ask,
        lost:'0471 läks nende kaasa. Helve sõitis järele ja tõi ta tagasi.',
        talk:[{who:'helve',text:'Uksed sulguvad. Tagumised härrad, kaklus on lubatud ainult sõidu ajal.',wait:1},
          {who:'rasmus',text:'0471 on taga. Hoia vahekäiku kinni ja lükka nad ette!',wait:1},
          {who:'rasmus',text:'Kui ema helistab, siis hoia postist. Ta pidurdab nii, et supp tõuseb püsti.',wait:3}],quips},
      {kind:'answer',most:2,text:'Näita piletit',lost:'Vaike kutsus kontrolöri. Kontrolör nägi Helvet ja läks koju.',asks:[
        {who:'vaike',text:'Kaklesite ilusti. Aga kas teil endal pilet on?',options:[{text:'On. Rasmuse käes.',ok:true,who:'rasmus',say:'Minu käes? Ema, kas mul on pilet?'},{text:'Me oleme juhi sugulased.',ok:true,who:'vaike',say:'Seda ütlevad kõik. Kolmandat korda täna.'},{text:'Mina ei sõida, mina kaklen.',who:'vaike',say:'Kaklemine on ka sõitmine!'}]},
        {who:'uno',text:'Kas keegi istus mu tordi peale?',options:[{text:'Tume jakk. Astus just maha.',ok:true,who:'uno',say:'Siis sai ta karistuse kätte. See oli kalatort.'},{text:'Torti on veel. Osa on laes.',ok:true,who:'uno',say:'Oh. Tõepoolest. Ilus ju.'},{text:'Maitses hästi.',who:'uno',say:'Kuidas see teil suhu sai?'}]}]}
    ]},
    {id:'suured',text:'Tuhina suured mehed tulid trammi',cp:at(212,-304,-3.03),tram:9000,riders:[vaike,uno,asleep,lady],do:[
      {kind:'aisle',text:'Aja suured mehed trammist välja',n:[3,.6],heavy:1,most:9,front:-2.6,back:19.6,ask,
        lost:'0471 läks suurte meestega kaasa. Helve ei sõitnud enne, kui ta tagasi oli.',
        talk:[{who:'helve',text:'Jälle tumedad jakid. Kõik ilma piletita. Mul on tunne, et see ei ole juhus.',wait:.5},
          {who:'punane',text:'Suurt meest ei lükata. Oodake, kuni ta pidurdab.',wait:4},
          {who:'rasmus',text:'Kes seal tagapingil on? Ma ei näinud teda peale tulemas.',wait:6},
          {who:'punane',text:'Ma ei tulnudki. Ma olen siin hommikust saati.',wait:1}],
        quips:{...quips,grab:[{who:'punane',text:'Käed sellest rattast eemale. Palun.'},{who:'rasmus',text:'Nad kisuvad! Punane proua, hoidke lenksust!'}]}}
    ]},
    // A walk first: everybody's Kopli has to be loaded before the scene begins.
    {id:'kohal',text:'Lõpp-peatus. Üks reisija jäi peale',cp:at(-3668.2,-2463.3,1.1),parked:9001,stand:[{who:'punane',at:at(-3684.2,-2471.7,2.3)},{who:'helve',at:at(-3687.4,-2473.6,-1.6)}],do:[
      {kind:'reach',all:true,text:'Räägi naisega trammi ukse juures',at:at(-3681.3,-2472.9),r:4,
        talk:[{who:'helve',text:'Lõpp-peatus! Tramm läheb magama. Proua tagapingilt, teie ka!',wait:.5},{who:'rasmus',text:'Punane mantel. Linda ju rääkis punasest mantlist!',wait:.5}]}
    ]},
    {id:'lopp',text:'Punase mantliga naine tahab midagi öelda',cp:at(-3680.9,-2473.2,2.34),parked:9001,stand:[{who:'liis',at:at(-3684.2,-2471.7,-.9)},{who:'helve',at:at(-3687.4,-2473.6,-1.6)}],
      scene:{at:at(-3681.3,-2472.9,2.34),told:'Punase mantliga naine tagapingil oli Liis, kes pidi olema uppunud. Tema ehitas 0471 ja tuli talle järele.',
        cast:[{who:'liis',at:[.35,1.35],face:[0,-1.6]},{who:'rasmus',at:[-.75,.95],face:[.35,1.35]},{who:'helve',at:[1.75,2.1],face:[.35,1.35]}],
        shots:[
          {move:{from:{pos:[2.4,2,.3],look:[.2,1.4,1.4]},to:{pos:[1.9,1.8,.3],look:[.3,1.45,1.4]}},dur:7},
          {cut:{pos:[-.15,1.68,.1],look:[.35,1.52,1.35]},dur:8},
          {cut:{pos:[1.15,1.7,.05],look:[-.7,1.5,.95]},dur:7},
          {cut:{pos:[-.1,1.66,.2],look:[.35,1.52,1.35]},dur:10},
          {cut:{pos:[-2.2,2,.2],look:[.5,1.35,1.5]},dur:12}
        ],
        lines:[
          {who:'helve',text:'Lõpp-peatus. Proua, te olete hommikust saati seitse ringi sõitnud.'},
          {who:'liis',text:'Kaheksa. Ma ootasin teda. Tere, 0471.'},
          {who:'rasmus',text:'Üks vilgutus! Ta tunneb teid! Oot. Teie pilt oli lehes. Te uppusite.'},
          {who:'liis',text:'Paadis oli auk ja firma Tuhin saatis pärja. Enne ujumist ma lugesin pärja lindi läbi.'},
          {who:'liis',text:'Lindil oli kuupäev. Homne kuupäev.'},
          {who:'rasmus',text:'Nad tellisid pärja ette?'},
          {who:'liis',text:'Nad on väga korralikud. Mina ehitasin 0471. Ta nägi, kes paadi juures käis.'},
          {who:'helve',text:'Rasmus. Võta tüdruk ja tõuks ja sõida mu ema juurde. Seal ei leia teid isegi post.'}
        ]},do:[
      {kind:'answer',most:2,text:'Räägi Liisiga',lost:'Helve ütles, et nüüd otsast peale ja viisakamalt.',asks:[
        {who:'liis',text:'Politsei ei uskunud. Ajaleht ei uskunud. Kas teie usute mind?',options:[{text:'Usume.',ok:true,who:'liis',say:'Lihtsalt niimoodi? Mu oma õde küsis, kas ma olen kindel, et ma elan.'},{text:'Meie usume tõuksi.',ok:true,who:'liis',say:'Üks vilgutus. Siis oleme me ühel meelel.'},{text:'Näidake dokumenti.',who:'liis',say:'Mul on ainult surmakuulutus. Pilt on hea.'}]},
        {who:'helve',text:'Kuhu te nüüd lähete? Vastake kähku, mul on tramm lahti.',options:[{text:'Vanaema juurde Haanjasse.',ok:true,who:'rasmus',say:'Viis minutit tööd, ütleb ta alati. Eelmine kord oli see kolm päeva.'},{text:'Kuhugi, kus ei ole tramme.',ok:true,who:'helve',say:'Siis minu ema juurde. Seal ei ole isegi teed.'},{text:'Koju magama.',who:'helve',say:'Koju? Sinna läksid just need puhtad kingad.'}]}]}
    ]}
  ]
}
