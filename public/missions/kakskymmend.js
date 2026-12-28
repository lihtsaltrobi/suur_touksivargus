// B2014: act I, mission 2 „Kakskümmend tuhat“ (docs/story.md): the whole town looks for 0471 and it stands in Rasmus's hall in
// Kopli. Past the neighbours into the garage, dressed up as something else, questions at the garage door, and a bicycle with
// a painted number for the brothers Pukk.
const r1=n=>Math.round(n*10)/10
// The yard between the long house and the garages: t metres along the house from its western corner, k metres out from its wall.
const yard=(t,k,a)=>({x:r1(-1802.5+.745*t+.666*k),z:r1(-1514.5-.666*t+.745*k),...a!==undefined&&{a}})
// The alley between the two rows of garages: m metres in from its open end, s metres to the side.
const alley=(m,s=0,a)=>({x:r1(-1724.5-.743*m+.676*s),z:r1(-1539+.676*m+.743*s),...a!==undefined&&{a}})
// Before the outer row of garages, on its open side: m metres along from the corner by the alley, k metres out.
const row=(m,k,a)=>({x:r1(-1723-.743*m+.676*k),z:r1(-1532.5+.676*m+.743*k),...a!==undefined&&{a}})
const out=-2.4 // looks out of the garage: away from its door
const is=k=>c=>c.kostyym===k
const things=(name,thing)=>({name,thing})
const lying=[yard(48,14),yard(26,3),yard(66,18),yard(34,15),yard(60,4),yard(44,4),yard(20,14),yard(56,13)]
const dress=l=>lying.map((q,i)=>({...q,...l[i%3]}))
const queue=[{who:'malle',at:row(12.5,6.2,.74)},{who:'endel',at:row(14.3,6.8,.74)},{who:'oie',at:row(16,6.2,.74)}]
const shown=['vanaema','grill','jolupuu'].map(k=>({thing:k,at:row(14,1.5,out),when:is(k)}))
const bus={id:'buss',type:'Van',...yard(74,12,-.84),color:0x2f9e6b}
const bikes=[row(17.5,1.6,out),row(18.5,1.6,out),row(19.5,1.6,out),row(20.5,1.6,out),row(21.5,1.6,out),row(22.5,1.6,out)]

export const mission={
  id:'kakskymmend',act:1,needs:['oovahetus'],
  title:'Kakskümmend tuhat',line:'Terve linn otsib tõuksi 0471. Peida see enne, kui naabrid jõuavad.',
  start:{...yard(14,3.4,-2.4),label:'Rasmuse hoov Koplis'},gentle:true,minutes:10,people:[1,6],pay:120,hour:9,
  with:['rasmus'],
  folk:{
    raadio:{name:'Raadio',voice:'w'},
    malle:{name:'Malle',voice:'w2',look:1,profile:{model:1,skin:0,hair:3,hairColor:5,gear:4,fit:[3,6,1,2,2,2],bag:1,jewel:1,tall:2,mass:8}},
    endel:{name:'Endel',voice:'m2',look:2,profile:{model:0,skin:0,hair:0,hairColor:5,gear:3,fit:[8,8,1,2,2,2],bag:3,jewel:0,tall:4,mass:9}},
    oie:{name:'Õie',voice:'w',look:0,profile:{model:1,skin:1,hair:1,hairColor:3,gear:0,fit:[5,1,1,4,1,2],bag:0,jewel:3,tall:5,mass:4}}
  },
  steps:[
    {id:'hoov',text:'0471 tuleb garaaži peita',cp:yard(14,3.4,-2.4),cars:[bus],do:[
      {kind:'hide',text:'Vii 0471 garaaži',from:yard(13,1.8),to:{...alley(6),r:3},n:[3,.5],
        spots:[{...yard(21,8.5,.7),name:'põõsas',thing:'poosas'},{...yard(31,13,-.84),name:'pesunöör',thing:'pesu'},{...yard(41,4.5,-.84),name:'puuriit',thing:'puud'},{...yard(51,12.5,0),name:'vihmaveetünn',thing:'tynn'},{...yard(61,6,-.84),name:'külmkapi kast',thing:'kast'},{...yard(71,17,.7),name:'koerakuut',thing:'kuut'}],
        guards:[{who:'malle',way:[yard(36,9),yard(24,14)]},{who:'endel',way:[yard(46,8),yard(58,14)]},{who:'oie',way:[yard(76,14),yard(66,8)]},{way:[yard(30,3),yard(48,3)]},{way:[yard(66,15),yard(52,6)]},{way:[yard(18,13),yard(34,9)]}],
        lost:'Naaber sai 0471 kätte. Rasmus vaidles ta tagasi.',
        talk:[{who:'raadio',text:'Linnas otsitakse tõuksi numbriga null neli seitse üks. Leidja saab kakskümmend tuhat eurot.'},
          {who:'rasmus',text:'Kakskümmend tuhat! Minu eest ei ole keegi nii palju pakkunud. Ema ükskord maksis peale.'},
          {who:'rasmus',text:'Naabrid kuulavad sama raadiot. Garaaži! Mina jutustan neile ilmast, sina lükka.',wait:1}],
        quips:{
          odd:[{who:'malle',text:'Kas seal läks midagi kahe rattaga?'},{who:'endel',text:'Mul on silmad korras. Mõlemad.'},{who:'oie',text:'Issand, mis see oli?'}],
          found:[{who:'malle',text:'Kakskümmend tuhat! Seisa paigal, kullake!'},{who:'endel',text:'Seis! See on minu pensionilisa!'},{who:'oie',text:'Leidsin! Mina nägin esimesena!'}],
          gone:[{who:'malle',text:'Küllap oli jalgratas. Või unistus.'},{who:'endel',text:'Jälle see vasak silm.'},{who:'oie',text:'Kadus. Nagu minu eelmine mees.'}],
          chat:[{who:'malle',text:'Jah, tuul on põhjast. Põhjast tuleb kõik halb ja sugulased.'},{who:'endel',text:'Vihma? Ei tule. Mul põlv ütleks.'},{who:'oie',text:'Ilm on ilus jah. Räägi veel, mul ei ole kiiret.'}],
          bored:[{who:'rasmus',text:'Tal hakkas igav! Mine silita teda, enne kui terve maja näeb!'},{who:'rasmus',text:'Ta vilgub! Ütle talle midagi ilusat.'}],
          calm:[{who:'rasmus',text:'Näed, natuke tähelepanu ja kohe vait.'},{who:'rasmus',text:'Üks vilgutus. Ta tänas.'}]
        }}
    ]},
    {id:'teine',text:'0471 tuleb õigesse garaaži viia',cp:alley(7,0,.83-Math.PI),cars:[bus],do:[
      {kind:'hide',text:'Vale garaaž! Vii 0471 ümber nurga õigesse',from:alley(8),to:{...row(14,2.5),r:3},n:[2,.5],
        spots:[{...yard(82,17,.7),name:'prügikast',thing:'tynn'},{...row(1,8,.7),name:'liivakast',thing:'kast'},{...row(8,6.5,.7),name:'lauavirn',thing:'puud'}],
        guards:[{who:'oie',way:[row(5,12),row(-8,9)]},{who:'endel',way:[row(20,9),row(9,10)]},{who:'malle',way:[yard(78,12),yard(86,22)]},{way:[row(26,6),row(16,13)]}],
        lost:'Naaber sai 0471 kätte. Rasmus ütles, et see on vaas.',
        talk:[{who:'rasmus',text:'Võti ei lähe. Oot. See on Endli garaaž. Minu oma on teisel pool, sama uks, teine lõhn.'},{who:'rasmus',text:'Ma lähen ees ja räägin ilmast. Neljas kord täna. Ilm on juba väsinud.'}],
        quips:{
          odd:[{who:'oie',text:'See kast oli eile madalam.'},{who:'endel',text:'Kes seal kõliseb?'},{who:'malle',text:'Ma tunnen seda rattaheli!'}],
          found:[{who:'oie',text:'Köögiraha! Seisa!'},{who:'endel',text:'Seis, pensionilisa!'},{who:'malle',text:'Tule tädi Malle juurde!'}],
          gone:[{who:'oie',text:'Ja läinudki. Köök ka.'},{who:'endel',text:'Kus ta jäi? Siin oli ju.'}],
          chat:[{who:'oie',text:'Pilves küll. Nagu minu esimene abielu.'},{who:'endel',text:'Sa juba küsisid seda. Ilm on sama.'},{who:'malle',text:'Homme lubas päikest. Üleeile lubas ka.'}],
          bored:[{who:'rasmus',text:'Ta vilgub jälle. Ta ei oska niisama olla, täpselt nagu mina.'}],
          calm:[{who:'rasmus',text:'Tubli. Veel üks nurk.'}]
        }}
    ]},
    {id:'riided',text:'0471 tuleb kellekski teiseks teha',cp:row(13,4.5,.74),cars:[bus],do:[
      {kind:'choose',id:'kostyym',text:'Uks ei lähe kinni, lenks jääb vahele. Kelleks me ta riietame?',secs:20,
        options:[{id:'vanaema',text:'Vanaemaks'},{id:'grill',text:'Grilliks'},{id:'jolupuu',text:'Jõulupuuks'}],
        talk:[{who:'rasmus',text:'Garaažiuks ei lähe kinni. Lenks on kümme sentimeetrit liiga uhke.'}]},
      {kind:'carry',when:is('vanaema'),text:'Too hoovist vanaema riided',name:'riie',n:[3,.5],items:dress([things('mantel','mantel'),things('kübar','kybar'),things('sall','sall')]),to:{...row(14,2.5),r:3},
        talk:[{who:'rasmus',text:'Vanaema käib alati. Keegi ei küsi vanaema käest numbrit.'},{who:'rasmus',text:'Mantel, kübar ja sall on hoovis. Naabrite omad, aga me laename.'}]},
      {kind:'carry',when:is('grill'),text:'Too hoovist grillitarbed',name:'asi',n:[3,.5],items:dress([things('grilli kaas','kaas'),things('vorstid','vorstid'),things('tangid','tangid')]),to:{...row(14,2.5),r:3},
        talk:[{who:'rasmus',text:'Grill! Geniaalne. Kes kardab grilli?'},{who:'rasmus',text:'Kaas, vorstid ja tangid on hoovis. Vorstid too esimesena.'}]},
      {kind:'carry',when:is('jolupuu'),text:'Too hoovist jõulupuu osad',name:'asi',n:[3,.5],items:dress([things('kuusk','kuusk'),things('ehted','ehted'),things('täht','taht')]),to:{...row(14,2.5),r:3},
        talk:[{who:'rasmus',text:'Jõulupuu tohibki vilkuda. See on esimene hea mõte täna.'},{who:'rasmus',text:'Kuusk, ehted ja täht on hoovis. Mis kuu praegu on? Vahet ei ole.'}]}
    ]},
    {id:'uks',text:'Naabrid tulid garaaži vaatama',cp:row(13,4,out),cars:[bus],stand:queue,show:shown,do:[
      {kind:'answer',most:2,when:is('vanaema'),text:'Vasta naabritele',lost:'Malle võttis vanaemal käest kinni. Käsi oli lenks.',asks:[
        {who:'malle',text:'Kes see seal nurgas on?',options:[{text:'Rasmuse vanaema.',ok:true,who:'malle',say:'Tere, proua! Kui sirge selg teil on.'},{text:'Mitte keegi. Ja tal ei ole rattaid.',who:'malle',say:'Rattaid? Ma ei küsinudki ratastest.'},{text:'Tõuks.',who:'malle',say:'Haha. Oota, mis?'}]},
        {who:'endel',text:'Miks vanaema vilgub?',options:[{text:'Südamestimulaator.',ok:true,who:'endel',say:'Mul on sama. Aga minu oma ei tee „piip“.'},{text:'Ta pilgutab teile silma.',ok:true,who:'endel',say:'Oi. Proua, ma olen abielus. Peaaegu.'},{text:'Aku hakkab tühjaks saama.',who:'endel',say:'Vanaemal? Aku?'}]}]},
      {kind:'answer',most:2,when:is('grill'),text:'Vasta naabritele',lost:'Malle tõstis kaane üles. Vorstide all oli lenks.',asks:[
        {who:'malle',text:'Miks teil grill garaažis on?',options:[{text:'Vihma eest varjul.',ok:true,who:'malle',say:'Mõistlik. Minu oma roostetab juba teist abielu.'},{text:'Ta sõitis ise siia.',who:'malle',say:'Grill? Sõitis?'},{text:'See ei ole grill.',who:'malle',say:'Mis see siis on, kullake?'}]},
        {who:'endel',text:'Miks grill vilgub?',options:[{text:'Vorst on valmis.',ok:true,who:'endel',say:'Siis ma ootan. Mul on sinep taskus.'},{text:'See on nutigrill.',ok:true,who:'endel',say:'Kõik on praegu nuti. Ainult mina mitte.'},{text:'Ta tahab koju.',who:'endel',say:'Kes tahab koju?'}]}]},
      {kind:'answer',most:2,when:is('jolupuu'),text:'Vasta naabritele',lost:'Malle tahtis ühte ehet laenata. Ehe oli kelluke.',asks:[
        {who:'malle',text:'Kas te panite jõulupuu juba üles?',options:[{text:'Eelmisest aastast. Kahju oli ära visata.',ok:true,who:'malle',say:'Meil sama. Okkaid enam ei ole, aga harjumus on.'},{text:'Ta tuli ise.',who:'malle',say:'Ise tuli? Mille peal?'},{text:'Milline jõulupuu?',who:'malle',say:'Just see, mis sinu selja taga vilgub.'}]},
        {who:'endel',text:'Miks kuusk piiksub?',options:[{text:'Seal elab lind.',ok:true,who:'endel',say:'Tihane. Ma tunnen häälest ära.'},{text:'Täht on pingul.',ok:true,who:'endel',say:'Seda juhtub. Mul on vöö sama pingul.'},{text:'Aku on tühi.',who:'endel',say:'Kuusel ei ole akut. Või on?'}]}]},
      {kind:'answer',most:2,text:'Vasta naabritele',lost:'Õie leidis jäljed. Need olid ühe rea peal.',asks:[
        {who:'oie',text:'Kas te 0471 olete näinud? Kakskümmend tuhat, ma ostaksin uue köögi.',options:[{text:'Nägin. Sõitis Lasnamäe poole.',ok:true,who:'oie',say:'Lasnamäele! Endel, too auto!'},{text:'Milline number see oli?',ok:true,who:'oie',say:'Null neli seitse üks. Kirjuta üles, kullake.'},{text:'Seda ei ole siin garaažis.',who:'oie',say:'Ma ei öelnud garaaž.'}]},
        {who:'malle',text:'Miks siin rehvi järele haiseb?',options:[{text:'See on Rasmuse supp.',ok:true,who:'rasmus',say:'See on perekonna retsept!'},{text:'Tõuks sõitis just siit läbi.',who:'malle',say:'Just siit? Läbi? Kuhu?'},{text:'Me vahetasime rehve. Vanaemal.',who:'malle',say:'Ma kutsun Endli.'}]}],
        talk:[{who:'rasmus',text:'Hästi läheb. Ära higista. Mina juba higistan meie mõlema eest.'}]}
    ]},
    {id:'pukid',text:'Vennad Pukid tahavad 0471 ära osta',cp:row(13,4,out),cars:[bus],
      stand:[{who:'aivo',at:row(6,13,.9)},{who:'raivo',at:row(4.4,12,.9)}],show:shown,do:[
      {kind:'use',text:'Kirjuta vanale jalgrattale number 0471',verb:'Värvi number',name:'jalgratas',thing:'ratas',secs:5,n:1,spots:bikes,
        talk:[{who:'aivo',text:'Tere! Vabandust, et segame! Me tulime 0471 järele. Meil on raha ühes kotis.'},{who:'raivo',text:'Kilekotis. Aga puhtas.'},
          {who:'rasmus',text:'Need on vennad Pukid. Suured mehed, aga ema ei luba neil valetada. Müüme neile minu ratta!'}]},
      {kind:'carry',text:'Vii „0471“ vendadele',name:'ratas',thing:'ratas',n:1,items:bikes,to:{...row(6.5,10.8),r:3},
        talk:[{who:'rasmus',text:'Hoia numbrit nende poole ja pedaale enda poole.'}]},
      {kind:'answer',most:2,text:'Müü ratas maha',lost:'Aivo helistas emale. Ema ütles, et see on ratas.',asks:[
        {who:'aivo',text:'Tal on pedaalid. Fotol ei olnud pedaale.',options:[{text:'See on uuem mudel.',ok:true,who:'raivo',say:'Uuem mudel, Aivo! Meil veab!'},{text:'Pedaalid on varuaku.',ok:true,who:'aivo',say:'Varuaku. Raivo, kirjuta üles.'},{text:'Sest see on jalgratas.',who:'aivo',say:'Jalgratas? Raivo, kas me ostame jalgratast?'}]},
        {who:'raivo',text:'Kas number kestab? Mul jäi sõrm külge.',options:[{text:'Värske number, värske tõuks.',ok:true,who:'raivo',say:'Värske! Ema käsib alati värsket osta.'},{text:'Ära puutu, siis kestab.',ok:true,who:'raivo',say:'Vabandust! Ma ei puutu.'},{text:'Kuivab tunniga.',who:'aivo',say:'Mis kuivab?'}]},
        {who:'aivo',text:'Meil on kolmteist eurot. Ülejäänu saab ema käest.',options:[{text:'Teile tuttava hinnaga. Kolmteist.',ok:true,who:'aivo',say:'Aitäh! Vabandust! Aitäh!'},{text:'Kakskümmend tuhat!',who:'raivo',say:'Siis me peame emale helistama. Ta tuleb ise.'}]}]}
    ]},
    {id:'nagemist',text:'0471 vilkus vendadele head aega. Kaubikusse!',cp:row(13,4,out),cars:[bus],do:[
      {kind:'escape',text:'Jookse kaubiku juurde, vennad said aru',name:'Pukk',who:['aivo','raivo'],n:2,speed:5.2,from:row(41,5),to:{...yard(73.5,14.5),r:4},
        talk:[{who:'raivo',text:'Aivo, miks see teine meile järele vilgub?'},{who:'aivo',text:'Teine? Vabandust! Oodake! Me sooviksime teid nüüd taga ajada!'},{who:'rasmus',text:'Ta tahtis viisakas olla! Kaubikusse, ma seletan teel!',keep:true}]}
    ]}
  ]
}
