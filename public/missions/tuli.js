// B2394: „Valetuli“ 2 „Tuli vales kohas“ (docs/series.md): oil up the tower of Kõpu, the great lamp in one's own hands, ships between the shoals, and on the shore
// somebody with a light of their own. Then the traces by the fire, the baron's old lantern, and a voice under the stairs.
import {some} from '../series-hiiumaa.js'
const P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),o='tornioie',k='kand',B='parun',K='kaarel'
const lamp={x:-145374,z:57042,r:3,up:78},foot=P(-145375.9,57060,-.1),shore=P(-145180,55095,0)
// The bay north of the tower, in metres east of (-145200, 55050) and out from it: the shore as it is, the shoals made up.
const bay={lamp,bay:P(-145200,55050),foot,shore,gate:520,reach:900,
  coast:[[-640,188],[-560,180],[-480,152],[-400,160],[-320,168],[-240,144],[-160,96],[-80,40],[0,4],[160,4],[240,0],[400,20],[480,28],[560,40],[640,68]],
  shoals:[[-210,390,90],[190,500,100]],way:[[-560,390],[-330,420],[-215,560],[-60,560],[70,400],[190,330],[330,360],[540,400]]}
const fire=[[-130,45],[-40,5],[50,-12],[140,-14]],beam=more=>({kind:'beam',...bay,...more})
const through={who:o,text:'Läbi! Kapten ütles raadios aitäh. Ja siis veel midagi, aga seda ma ei korda.'}
const pull=[{who:o,text:'Ta keerab vale tule poole! Näita talle valgust teiselt poolt.'},{who:o,text:'Vale tuli tõmbab! Hoia valgus rohkem mere pool.'}]
const quips={
  comes:[{who:o,text:'Laev paistab läänest. Hoia valgust natuke tema ees.'},{who:o,text:'Järgmine tuleb. Hiiumaal ei ole kunagi nii palju külalisi olnud.'}],
  seen:[{who:o,text:'Nägin! Keegi kustutas tule ja jooksis. Jookseb nagu inimene, mitte nagu kummitus.'},{who:o,text:'Jälle plehku! Kummitused kingapaelte otsa ei komista.'}],
  helper:[{who:o,text:'Kustutasin ära! Soe veel. Aga keegi süütab juba järgmist.'},{who:o,text:'See on ka kustus. Ma olen kuuskümmend, mul ei ole selleks põlvi.'}],
  doused:[{who:o,text:'Tubli, tuli on maas! Nüüd on laeval natuke aega rahu.'},{who:o,text:'Maas! Ja põõsas krabises. Siilid meil nii suuri saapaid ei kanna.'},{who:o,text:'Kustus! Sina jooksed paremini kui mina. Ära sellest Antsule räägi.'}],
  left:pull,right:pull,pulls:pull,through:[through,{who:o,text:'Veel üks koju. Lamp kiidab sind. Ta krigiseb siis nii.'}]
}
export const mission={
  id:'tuli',side:'hiiumaa',needs:['eksam'],title:'Tuli vales kohas',line:'Kõpu lamp on sinu käes. Rannas on kellelgi teine.',
  start:{...P(-145376,57062,-.1),label:'Kõpu tuletorn'},minutes:12,people:[1,6],pay:180,gentle:true,hour:23.3,folk:some(o,k,B,K),
  steps:[
    {id:'oli',text:'Kõpu lamp tahab õli',cp:P(-145375.5,57063,-.1),stand:[{who:o,at:P(-145372.6,57059.7,2.9)}],do:[
      {kind:'carry',text:'Vii õlikann trepist üles lambi juurde',name:'õlikann',thing:'olikann',n:1,up:.55,ahead:.5,items:[P(-145374.4,57061)],to:lamp,
        talk:[{who:o,text:'Sina siis viisid kohvi. Hilja helistas. Ütles, et sa ei valetanud peaaegu üldse.'},{who:o,text:'Ants on päevane tulevaht, mina öine. Elekter läks. Õli on siin, lamp on üleval.'},
          {who:o,text:'Torn on viissada aastat vana ja trepp on järsk. Ohkida võib, ta on kõiki kuulnud.',wait:5}]}
    ]},
    {id:'laev',text:'Laev tuleb pimedas kivide vahele',cp:P(-145375.5,57063,-.1),do:[
      beam({text:'Juhi laev lambi valgusega karidest mööda',ships:1,talk:[{who:o,text:'Võta lambist kinni ja keera. Laev sõidab sinna, kuhu sa valgust näitad.'},{who:o,text:'Valgus käigu tal ees. Täpid näitavad, kuhu ta läheb. Punased täpid on kivid.'}],
        quips:{...quips,takes:[{who:o,text:'Nägi! Nüüd ta tuleb sinu järel. Laev on raske, ta pöörab aeglaselt.'}]},lost:'Laev istub kivil. Meeskond on terve ja pahane. Uuesti!'})
    ]},
    {id:'vale',text:'Rannal põleb teine tuli',cp:P(-145375.5,57063,-.1),do:[
      beam({text:'Juhi laevad läbi, rannas põleb vale tuli',ships:2,first:1,fire,quips,lost:'Laev uskus valet tuld. Kapten ka. Alustame sellest laevast uuesti.',
        talk:[{who:o,text:'Rannas on tuli! Seda ei ole seal kunagi olnud. Ma lähen vaatan järele.'},{who:o,text:'Kui saad, näita lambiga tema peale. Kes valetab, see valgust ei kannata.'}]})
    ]},
    {id:'vihm',text:'Viimane laev tuleb vihma ja tuulega',cp:P(-145375.5,57063,-.1),sky:'vihm',hour:0.4,do:[
      beam({text:'Juhi praam läbi, tuul lükkab ranna poole',ships:1,first:3,wind:2.4,fire,lost:'Tuul viis ta kividele. Kand jõudis juba kohale. Uuesti!',
        quips:{...quips,comes:[{who:k,text:'Kapten Kand raadios. Olen juba rannas, köis kaasas. Igaks juhuks.'}],through:[{who:k,text:'Ah et läks läbi? No tore. Väga tore. Ma siis lähen koju.'}]},
        talk:[{who:o,text:'Praam, viiskümmend inimest ja üks tort. Tuul lükkab neid ranna poole.'}]})
    ]},
    {id:'jaljed',text:'Tuli on kustus, jäljed on soojad',cp:shore,bring:true,sky:'pilves',hour:4,show:[{thing:'tulease',at:P(-145176,55082)},{thing:'pilet',at:P(-145173.4,55083.4)},{thing:'olipurk',at:P(-145178.6,55081)},{thing:'koiesolm',at:P(-145175.4,55078.6)}],
      stand:[{who:o,at:P(-145179.6,55085,-.9)}],do:[
      {kind:'use',text:'Uuri, mis tuleaseme kõrval vedeleb',verb:'Tõsta maast üles',thing:'jalg',n:1,secs:4,spots:Array(6).fill(P(-145173.4,55083.9)),
        talk:[{who:o,text:'Kivid on soojad. Kummitus kive ei soojenda, see on ainus, mis ma neist tean.'}]},
      {kind:'use',text:'Vaata purki kivide taga',verb:'Nuusuta purki',thing:'jalg',n:1,secs:4,spots:Array(6).fill(P(-145179,55080.6)),
        talk:[{who:o,text:'Pilet! „Õudne Hiiumaa, täispilet 15 eurot.“ Õudus tuleb enne ära maksta.'}]},
      {kind:'use',text:'Vaata, mis kivi all on',verb:'Tõmba kivi alt välja',thing:'jalg',n:1,secs:4,spots:Array(6).fill(P(-145175.2,55078.1)),
        talk:[{who:o,text:'Lambiõli. Minu oma, minu silt peal. All on kiri: palun tagastada.'}]},
      {kind:'hold',text:'Näita köit Õiele',r:6,secs:10,spots:Array(6).fill(P(-145178,55082.5)),n:1,
        talk:[{who:o,text:'Päästjate köis. Ilus sõlm. Aga täna ei olnud siin kedagi päästa.'},{who:o,text:'Eks Kand teab. Kand teab alati, ja alati enne.'}]}
    ]},
    {id:'latern',text:'Torni trepi all on vana latern',cp:P(-145376,57063,-.1),bring:true,sky:'selge',hour:4.5,stand:[{who:o,at:P(-145367.6,57060.6,2.4)}],do:[
      {kind:'carry',text:'Too trepi alt vana latern Õie kätte',name:'vana latern',thing:'vanalatern',n:1,up:.72,ahead:.45,items:[P(-145373.98,57045.2)],to:{...P(-145369.5,57063),r:3},
        talk:[{who:o,text:'Elekter tuli tagasi. Muidugi nüüd. Trepi all on üks vana latern, too välja.'},{who:o,text:'Mu vanaema ütles, et see oli paruni oma. Mina ütlen, et see võtab ruumi.'}]},
      {kind:'hold',text:'Hoia laternat ja kuula',held:'vanalatern',r:5,secs:20,spots:Array(6).fill(P(-145369.5,57063)),n:1,
        talk:[{who:B,text:'Te hoiate seda valet pidi.'},{who:o,text:'Mida sa ütlesid?',wait:.8},{who:B,text:'Sang käib üles, tahm käib alla. Kakssada aastat, ja ikka valet pidi.'},{who:o,text:'Mina ei kuulnud midagi. Ja homme ma ka ei kuule. Lähme magama, varsti on hommik.'}]}
    ]}
  ]
}
