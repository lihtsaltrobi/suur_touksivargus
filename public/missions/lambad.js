// B2394: „Valetuli“ 4 „Lambanahas“ (docs/series.md): the crates are in a camp on a meadow of Kassari, and nobody counts sheep. In a fleece among them, past three
// men, for a look into three places; then out along Sääretirp with the sea coming over it from behind. What the page says was written the evening before.
import {some} from '../series-hiiumaa.js'
const P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),h='hilja',j='juss',g='poiss',edge=P(-109768,72768,2.48)
const camp=[{thing:'laagritelk',at:P(-109893,72926,-1.9)},{thing:'laagrituli',at:P(-109866,72912)},{thing:'kandibuss',at:P(-109836,72934,.5)},{thing:'laternakast',at:P(-109872,72886,.4)},{thing:'rannakast',at:P(-109875.5,72889,-.2)},{thing:'rannakast',at:P(-109869,72882.5,1.1)},{thing:'raamatulaud',at:P(-109884,72937,2.4)}]
const spit=[[-110335,74469],[-110373,74493],[-110407,74523],[-110440,74553],[-110473,74584],[-110508,74612],[-110545,74637],[-110583,74662],[-110618,74690],[-110650,74721],[-110677,74757],[-110704,74793],[-110730,74829],[-110752,74869],[-110780,74903],[-110817,74929],[-110857,74948],[-110896,74966],[-110938,74979],[-110975,75004],[-111016,75022]]
export const mission={
  id:'lambad',side:'hiiumaa',needs:['kaup'],title:'Lambanahas',line:'Kandi laagris ei loe keegi lambaid. Ühe võrra rohkem ei pane keegi tähele.',
  start:{...P(-109752,72742,2.48),label:'Kassari karjamaa'},minutes:11,people:[1,6],pay:220,gentle:true,hour:20.9,sky:'pilves',folk:some(h,j,g),
  steps:[
    {id:'nahk',text:'Kassari karjamaal on üks lammas puudu',cp:P(-109752,72742,2.48),stand:[{who:j,at:P(-109749.5,72746.5,1.1)}],show:camp,do:[
      {kind:'use',text:'Otsi kotist lambanahk ja pane selga',verb:'Tõmba lambanahk selga',thing:'nahakott',n:1,secs:4,spots:Array(6).fill(P(-109756,72746)),
        talk:[{who:j,text:'Hilja saatis naha. Kand viis kastid siia, lammaste vahele. Kolm meest valvab.'},{who:j,text:'Lambaid ei valva keegi. Lambad valvavad ise.',wait:.3}]}
    ]},
    {id:'kari',text:'Kandi laager on keset lambakarja',cp:edge,hour:21.1,stand:[{who:j,at:P(-109762,72757,.9)}],show:camp,do:[
      {kind:'flock',text:'Uuri laagrit nagu lammas',herd:P(-109802,72812),n:11,most:3,edge,lost:'Kolm korda sama lammas. Nad hakkasid lugema.',
        pens:[P(-109830,72848),P(-109864,72880),P(-109850,72906),P(-109843,72926),P(-109864,72922),P(-109879,72929),P(-109864,72902)],
        guards:[[[-109846,72866],[-109886,72872],[-109898,72896]],[[-109868,72926],[-109892,72948],[-109904,72918],[-109880,72904]],[[-109822,72912],[-109846,72950],[-109822,72946]]],
        spots:[{...P(-109870.2,72888.4),verb:'Nuusuta lahtist kasti',name:'lahtine kast'},{...P(-109838.6,72931),verb:'Piilu bussi',name:'buss'},{...P(-109882.6,72935.2),verb:'Näri raamatust leht välja',name:'raamat'}],
        talk:[{who:j,text:'Neljakäpukil oled lammas. Kahel jalal oled inimene, ja inimesi nad loevad.'},{who:j,text:'Püsi karja sees. Kui kari sööb, söö ka. Jäär on Leiger, tema kedagi ei kuula.'},{who:j,text:'Heina visates tuleb kari sinna, kuhu vaja. Seda kuulab ta küll.',wait:1}],
        quips:{odd:[{who:j,text:'Ta vaatab sind! Mine teiste juurde ja näri.'},{who:g,text:'Kas see lammas oli enne ka nii suur?'},{who:j,text:'Paigale! Lammas ei mõtle, lammas sööb.'}],
          caught:[{who:g,text:'Kuule, sellel lambal on tossud! Kõtt, tagasi aeda!'},{who:g,text:'See lammas ütles „oi“. Vii ta siit ära.'}],
          ram:[{who:j,text:'Leiger tuleb sinu juurde. Ta on otsustanud, et sina oled tema oma.'},{who:j,text:'Jälle tuleb! Jäärad ei küsi, jäärad valivad.'}],
          hay:[{who:g,text:'Näe, hein lendab. Tuul, vist.'},{who:j,text:'Hea vise. Kogu kari pöördus nagu üks mees.'}],
          spot0:[{who:j,text:'Ristna lukus kast! Kaksteist laternat, uued, ja üks on tahmane.'}],spot1:[{who:j,text:'Köied, tekid ja termosed. Päästmiseks valmis. Enne kui keegi upub.'}],spot2:[{who:j,text:'Leht on käes! Ära seda alla neela.'}]}}
    ]},
    {id:'vesi',text:'Meri tuleb üle Sääretirbi',cp:P(-110335,74469,2.13),bring:true,hour:21.5,sky:'vihm',do:[
      {kind:'flood',text:'Jookse Sääretirbi lõppu',line:spit,speed:5.7,lead:42,most:4,reach:1300,to:{...P(-111012,75020),r:7},lost:'Meri võttis sind kaasa. Ta pani su tagasi.',
        washes:[{m:140,w:9,off:0},{m:270,w:10,off:3100},{m:390,w:9,off:6200},{m:505,w:11,off:1500},{m:600,w:9,off:5200},{m:690,w:11,off:8000}],
        talk:[{who:j,text:'Poisid märkasid, et raamat on lühem! Tee peal on nad ees. Jookse otsa, tulen paadiga!'},{who:j,text:'Kui laine läheb üle maa, oota ära. Ta läheb kohe tagasi.',wait:.8}],
        quips:{starts:[{who:j,text:'Vesi tõuseb su selja taga! Leiger tegi selle silla liiga madala.'}],wash:[{who:j,text:'Laine tõstis su maha! Oota, kuni ta tagasi tõmbub, ja siis mine.'},{who:j,text:'Jälle märg. Lambanahk kaalub nüüd nagu kaks lammast.'}],front:[{who:j,text:'Meri tõukas sind takka! Kasuta hoogu, jookse!'}]}}
    ]},
    {id:'leht',text:'Sääretirbi otsas ootab juba keegi',cp:P(-110998,75018,1.7),hour:21.8,sky:'pilves',stand:[{who:j,at:P(-111010,75019.4,-1.1)}],show:[{thing:'jaar',at:P(-111005.5,75028,2.3)},{thing:'vabapaat',at:P(-111016,75013,.6)}],do:[
      {kind:'hold',text:'Loe lehte ja kuula',r:7,secs:30,spots:Array(6).fill(P(-111012,75020)),n:1,
        talk:[{who:j,text:'Leiger jõudis enne. Ära küsi, kuidas. Ta on täiesti kuiv.'},{who:j,text:'Näita lehte. „Ristna, kaubalaev, kell viis hommikul.“ Kirja pandud eelmisel õhtul kell üheksa.'},
          {who:h,text:'Hilja telefonis. Nii et ta kirjutab õnnetused üles enne, kui need juhtuvad. Korralik mees.',wait:.8},{who:j,text:'Siin on veel rida: „Suuremõisa, õhtusöök. Minu kaks meest istuvad lauas maskiga.“'},{who:h,text:'Siis lähed sinna õhtust sööma. Lambanaha jäta koju.'}]}
    ]}
  ]
}
