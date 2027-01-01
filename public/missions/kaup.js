// B2394: „Valetuli“ 3 „Uppunud kaup“ (docs/series.md): a storm at Ristna in the early morning, and what the ship lost rolls in the breakers. Garden gnomes first, by
// hand over the side; then crates on a rope, against the two boats of Kapten Kand. Of the three crates one is locked and is his own. His coffee is from yesterday.
import {some} from '../series-hiiumaa.js'
import {ofSea} from '../mission-sea.js'
const h='hilja',k='kand',shore={x:-154250,z:55668,out:[-.848,.53]},S=(u,v,a)=>{const q=ofSea({shore},u,v);return {x:Math.round(q.x*10)/10,z:Math.round(q.z*10)/10,...a!==undefined&&{a}}}
const sea={kind:'salvage',shore,foot:S(0,-9,2.13),home:{...S(0,19),r:10},boats:[[-15,9.5],[15,6.5],[-25,11],[25,5.5],[-35,13],[35,5]].map(([u,v])=>S(u,v,2.13)),reach:520,
  coast:[[-140,37],[-120,28],[-100,22],[-80,18],[-60,13],[-40,10],[-20,6],[0,4],[30,1],[60,1],[80,7],[100,10],[120,13],[140,21]],
  stones:[[-46,58,5],[24,74,6],[74,52,5],[-10,122,7],[-96,104,7],[78,128,7],[36,178,7],[-58,186,8],[120,196,8],[-126,176,7]]}
export const mission={
  id:'kaup',side:'hiiumaa',needs:['tuli'],title:'Uppunud kaup',line:'Laev istub Ristnas kivil ja tema kaup ujub. Mõni kast ujub vales suunas.',
  start:{...S(10,-34,1.2),label:'Ristna lõunarand'},minutes:12,people:[1,6],pay:200,gentle:true,hour:6.7,sky:'vihm',folk:some(h,k),
  steps:[
    {id:'haak',text:'Ristna rannas ujub laeva kaup',cp:S(10,-30,1.2),sky:'vihm',stand:[{who:h,at:S(5.5,-27,-1.4)}],show:[{thing:'kandilaud',at:S(-26,-20,2.4)}],do:[
      {kind:'carry',text:'Vii pootshaak vee äärde',name:'pootshaak',thing:'pootshaak',n:1,up:1.05,ahead:.3,items:[S(19,-34)],to:{...S(0,-5),r:4},
        talk:[{who:h,text:'Laev läks kivile. Meeskond on saunas, kaup on meres. Pootshaak on kuuri kõrval.'},{who:h,text:'Kapten lubas: mis randa jõuab, jääb randa. Kuhu Kand viib, sealt pole ükski kast tagasi tulnud.',wait:.5}]}
    ]},
    {id:'paku',text:'Lained kannavad päkapikke',cp:S(0,-10,2.13),sky:'vihm',stand:[{who:h,at:S(-5,-8,2.1)}],show:[{thing:'kandilaud',at:S(-26,-20,2.4)}],do:[
      {...sea,text:'Korja päkapikud paati',thing:'merepakapikk',name:'päkapikk',n:11,need:9,hold:3,more:[3,2],
        things:[[-20,64],[6,96],[46,92],[-66,84],[-34,104],[52,130],[22,140],[-44,146],[96,92],[2,160],[-82,136],[110,140],[-104,140],[70,168],[-20,196],[130,110],[-130,130],[56,204],[-88,168],[10,214],[96,208],[-36,226],[-120,210],[40,236]],
        talk:[{who:h,text:'Need on aiapäkapikud. Ujuvad selili ja naeratavad. Võta paat ja too üheksa tükki ära.'},{who:h,text:'Laine tõstab ta üles, siis haara. Laine all võtad ainult vett.'}],
        quips:{first:[{who:h,text:'Esimesed maal! Ühel on nina puudu. Kirjutan, et nii telliti.'}],home:[{who:h,text:'Panen nad ritta. Nad vaatavad kõik mere poole, väga häiriv.'}],
          stone:[{who:h,text:'See oli kivi! Ta on seal jääajast saadik, tema eest ei lähe.'},{who:h,text:'Kivi jälle! Üks päkapikk hüppas parem ise vette.'}]}}
    ]},
    {id:'kastid',text:'Kandi paadid viivad kaste ära',cp:S(0,-10,2.13),sky:'aike',hour:7.2,stand:[{who:h,at:S(-5,-8,2.1)}],show:[{thing:'kandilaud',at:S(-26,-20,2.4)},{thing:'pakarida',at:S(9,-8,2.13)}],do:[
      {...sea,text:'Too kastid köiega randa enne Kandi',thing:'merekast',name:'kast',tow:true,n:7,need:4,more:[2,1],rivals:2,base:[-165,120],lost:'Kand viis kastid ära ja tänas kõiki. Uuesti!',
        things:[[14,150],[-36,164],[64,158],[-88,204],[8,210],[-26,246],[104,172],[56,222],[-112,232],[90,236],[-60,236],[150,160],[24,256],[-140,206],[126,232],[-4,280],[70,264]],
        talk:[{who:k,text:'Kapten Kand raadios. Tere hommikust! Minu poisid viivad kastid hoiule. Ärge muretsege.'},{who:h,text:'Muretse. Neli kasti tuleb siia randa tuua. Üks korraga, köie otsas.'},{who:h,text:'Kui poiss on sul ees, kihuta tema kõrvalt mööda. Laine ei küsi, kelle kast see on.',wait:1}],
        quips:{first:[{who:h,text:'Üks käes! Raske. Loodan, et see on suhkur.'}],home:[{who:h,text:'Veel üks! Kand vaatab pikksilmaga. Ta ei naerata enam nii laialt.'}],
          stone:[{who:h,text:'Kivi! Kast läks lahti, võta uuesti.'}],
          wake:[{who:k,text:'Poisid, mis seal kõigub? Hoidke kasti, mitte ennast!'},{who:k,text:'Kes see kihutas? Meil läks köis lahti!'}],
          kand:[{who:k,text:'Üks kast turvaliselt hoiul. Ei ole tänu väärt.'},{who:k,text:'Veel üks päästetud! Päästan nagu hullu.'}],
          last:[{who:h,text:'Rohkem ei tohi neile jätta. Järgmine kast on sinu!'}]}}
    ]},
    {id:'lahti',text:'Kastid on rannas',cp:S(1,-23,2.13),bring:true,sky:'vihm',hour:8,stand:[{who:h,at:S(-3.5,-9.5,1.4)}],show:[{thing:'kandilaud',at:S(-26,-20,2.4)},{thing:'pakarida',at:S(9,-8,2.13)},{thing:'rannakast',at:S(-4,-15,.4)},{thing:'rannakast',at:S(1.5,-18,-.3)},{thing:'lukuskast',at:S(6.5,-15,.2)},{thing:'kandibuss',at:S(24,-58,2.6)}],do:[
      {kind:'use',text:'Ava esimene kast',verb:'Kangi kaas pealt',thing:'jalg',n:1,secs:4,spots:Array(6).fill(S(-3,-13.3)),talk:[{who:h,text:'Nüüd vaatame, mis Hiiumaale ära uppus.'}]},
      {kind:'use',text:'Ava teine kast',verb:'Kangi kaas pealt',thing:'jalg',n:1,secs:4,spots:Array(6).fill(S(1.2,-16.2)),talk:[{who:h,text:'Kummikud, nelisada tükki. Kõik vasakud.'},{who:h,text:'Paremad on teises laevas. See sõitis Saaremaale. Neil läheb veel raskemaks.'}]},
      {kind:'use',text:'Uuri lukus kasti',verb:'Raputa',thing:'jalg',n:1,secs:4,spots:Array(6).fill(S(5.9,-13.2)),
        talk:[{who:h,text:'Voodilinad, kakskümmend viis. Saaja Kaarel Pilt, märkus: kummituse mõõt.'},{who:h,text:'Kolmas on lukus. Raputa, aga viisakalt.'}]}
    ]},
    {id:'tanu',text:'Kand tuli ise kohale',cp:S(2,-24,2.13),sky:'pilves',hour:8.3,stand:[{who:h,at:S(-3.5,-9.5,1.4)},{who:k,at:S(9.5,-19,-.6)}],show:[{thing:'kandilaud',at:S(-26,-20,2.4)},{thing:'pakarida',at:S(9,-8,2.13)},{thing:'kummikast',at:S(-4,-15,.4)},{thing:'linakast',at:S(1.5,-18,-.3)},{thing:'kandibuss',at:S(24,-58,2.6)}],do:[
      {kind:'carry',text:'Vii lukus kast Kandi bussi',name:'lukus kast',thing:'lukuskast',n:1,load:.62,up:.55,ahead:.75,items:[S(6.5,-15)],to:{...S(22,-52),r:4},
        talk:[{who:k,text:'Oi, see on minu oma! Isiklik. Sa oled kuldne inimene, tänan südamest.'},{who:k,text:'Selg on haige päästmisest. Kas sa tõstaksid selle mulle bussi?'},{who:h,text:'Kolksub nagu laternad. Ja lõhnab lambiõli järgi. Ma lihtsalt ütlen.',wait:2}]}
    ]},
    {id:'kohv',text:'Kandi kohvilaud jäi randa',cp:S(4,-30,.88),sky:'pilves',hour:8.6,stand:[{who:h,at:S(-22.5,-17.5,1.2)}],show:[{thing:'kandilaud',at:S(-26,-20,2.4)},{thing:'pakarida',at:S(9,-8,2.13)},{thing:'kummikast',at:S(-4,-15,.4)},{thing:'linakast',at:S(1.5,-18,-.3)}],do:[
      {kind:'use',text:'Vaata Kandi kohvilauda',verb:'Katsu kohvikannu',thing:'jalg',n:1,secs:4,spots:Array(6).fill(S(-24.4,-21.6)),
        talk:[{who:k,text:'Kirjutan su oma raamatusse! Mul on kõik laevad kirjas. Ka kellaajad.'},{who:h,text:'Läks. Aga laua unustas maha. Tule katsu seda kannu.'}]},
      {kind:'hold',text:'Kuula, mida Hilja arvab',r:6,secs:21,spots:Array(6).fill(S(-24,-19)),n:1,
        talk:[{who:h,text:'Külm. Hommikune kohv nii külm ei ole. See pandi siia eile õhtul.'},{who:h,text:'Laev läks kivile täna kell viis.'},{who:h,text:'Nii et Kand tuli õnnetust ootama. Kohvi ja saiaga.',wait:1},{who:h,text:'Kastid viib ta Kassarisse lammaste juurde. Sinna ei lähe keegi vaatama. Lambad vaatavad vastu.'}]}
    ]}
  ]
}
