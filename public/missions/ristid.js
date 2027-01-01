// B2394: „Valetuli“ 6 „Ristimägi“ (docs/series.md): before dawn, calm. No enemy, no clock and no jokes. A cross of twigs for a sailor, the three ships of the baron, one
// for a boy whose name he never asked; and somebody else has been here with a cross for the same sailor. The sailor, the ships and the boy are made up.
import {some,cast} from '../series-hiiumaa.js'
import {heaps} from '../hiiu-cross-rules.js'
const P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),six=q=>Array(6).fill(q),b='parun',h='hilja'
const stump=P(-119313.5,47183),first=P(-119308,47181.5,.3),ships=[P(-119287,47183,2.8),P(-119278.5,47183.5,2.9),P(-119250.5,47181,-.2)],his=P(-119221.5,47193,.4)
const twigs=[...heaps.slice(0,3),...heaps.slice(0,3)].map(([x,z],i)=>P(x+(i>2?.7:-.5),z+(i>2?-.5:.6)))
const sailor={thing:'oksarist',at:first}
export const mission={
  id:'ristid',side:'hiiumaa',needs:['linad'],title:'Ristimägi',line:'Enne koitu on metsas vaikne. Üks meremees ei tulnud sügisel tagasi.',
  start:{...P(-119325.5,47166,-2.3),label:'Ristimägi'},minutes:3,people:[1,6],pay:150,gentle:true,hour:4,sky:'selge',
  folk:{...some(h),parun:{...cast.parun,name:'Parun Ungru',ghost:true}},
  steps:[
    {id:'oksad',text:'Tee meremehele rist',cp:P(-119325.5,47166,-2.3),stand:[{who:b,at:P(-119315.5,47184.6,-2.3)}],show:[{thing:'kand',at:stump}],do:[
      {kind:'carry',text:'Korja raja äärest kaks oksa',name:'oksapaar',thing:'oksapaar',n:2,items:twigs,torch:true,
        talk:[{who:h,text:'Esimene laev läks kivile oktoobris. Madrus Toomas läks päästevesti järele tagasi.'},{who:h,text:'Teised said randa. Tema mitte. Tee talle rist, nii on siin kombeks.',wait:.6}]},
      {kind:'use',text:'Pane oksad kännu peal risti',verb:'Põimi oksad risti',thing:'jalg',n:1,secs:7,spots:six(stump),torch:true,
        talk:[{who:b,text:'Naela ei ole vaja. Rohukõrs hoiab. Need siin on hoidnud kauem kui mõni laev.'}]},
      {kind:'use',text:'Pane rist maasse',verb:'Suru rist mulda',thing:'jalg',n:1,secs:4,spots:six(P(-119307.4,47180.4)),torch:true,
        talk:[{who:b,text:'Siia, raja äärde. Et möödujad näeksid.'}]}
    ]},
    {id:'laevad',text:'Parun tahab näidata kolme risti',cp:P(-119305,47179,-1.5),stand:ships.map(({x,z,a},part)=>({who:b,part,at:P(x-1.1,z+.5,a)})),show:[sailor,...ships.map(at=>({thing:'laevarist',at}))],do:[
      {kind:'use',text:'Mine paruni juurde',verb:'Tõsta latern',thing:'jalg',n:1,secs:5,spots:six(P(-119286.6,47181.9)),torch:true,
        talk:[{who:b,text:'Laevu oli kolm. Tule, ma näitan. Neil ei ole siin silti, aga mina tean.'}],quips:{done0:[{who:b,text:'„Anna Regina“. Sool ja lina. Kõik said randa. Kapten kirjutas mulle veel aastaid.'}]}},
      {kind:'use',text:'Mine teise risti juurde',verb:'Tõsta latern',thing:'jalg',n:1,secs:5,spots:six(P(-119278.1,47182.3)),torch:true,
        quips:{done0:[{who:b,text:'„Kaks Venda“. Vili. Üks vend tuli välja, teine mitte. Nime ei muudetud.'}]}},
      {kind:'use',text:'Mine kolmanda risti juurde',verb:'Tõsta latern',thing:'jalg',n:1,secs:5,spots:six(P(-119250.8,47182.4)),torch:true,
        quips:{done0:[{who:b,text:'„Lootus“. Ma nägin teda aknast. Ma jõudsin randa hiljem, kui oleksin võinud.'}]}}
    ]},
    {id:'nimetu',text:'Üks rist on puudu',cp:P(-119248.5,47183.6,-1.5),stand:[{who:b,at:P(-119243.4,47182.2,1.2)}],show:[sailor,...ships.map(at=>({thing:'laevarist',at}))],do:[
      {kind:'rist',text:'Tee oma rist: oksad hunnikust, rist maasse',torch:true,
        talk:[{who:b,text:'„Lootusel“ oli laevapoiss. Ta ütles mulle sadamas tere. Ma ei küsinud, mis ta nimi on.'},{who:b,text:'Ma teeksin ise, aga oksad lähevad mul käest läbi. Kas sa teeksid?',wait:.8}]}
    ]},
    {id:'voti',text:'Raja lõpus on veel üks rist',hour:4.9,cp:P(-119238,47187,-1.5),stand:[{who:b,at:P(-119223.6,47194.4,2.2)}],show:[sailor,...ships.map(at=>({thing:'laevarist',at})),{thing:'kandirist',at:his}],do:[
      {kind:'use',text:'Vaata risti raja lõpus',verb:'Vaata lähemalt',thing:'jalg',n:1,secs:5,spots:six(P(-119222,47191.8)),torch:true,
        talk:[{who:b,text:'Aitäh. Nüüd on neid neli.'},{who:b,text:'Seal taga on uus rist. Laudadest. Eile teda ei olnud.',wait:.8}]},
      {kind:'hold',text:'Loe, mis ristil kirjas on',held:'vanalatern',r:6,secs:36,n:1,spots:six(P(-119222,47191.4)),torch:true,
        talk:[{who:b,text:'„Toomas. Anna andeks. Ma tulin esimesena ja ikka hilja.“ Päästjate sõlm. Oranž nöör.'},{who:b,text:'See on Kand. Ta süütas tule ja läks teda ise otsima. Hommikuni.',wait:.8},
          {who:b,text:'Nööri otsas on võti. Kõpu laternaruumi võti.',wait:.6},{who:h,text:'Õie otsib seda eilsest saati. Kell üheksa õhtul tuleb praam, kakssada inimest peal.',wait:.5},
          {who:b,text:'Ta tahab ühe korra veel õigel ajal jõuda. Ma tean, kuidas see lõpeb.',wait:.8}]}
    ]}
  ]
}
