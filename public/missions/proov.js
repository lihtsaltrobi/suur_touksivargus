// B2011: the mission that tries the engine out, on a DEBUG server only: every kind of work of mission-steps.js once, on the
// open meadow of Stroomi rand, round the stones of the spring bonfire (kevadtuli-rules.js site, the middle: at(0,0)). Also the longest example of a definition; the short one is in docs/missions.md.
const at=(x,z,a)=>({x:-2814+x,z:-470+z,...a!==undefined&&{a}})
const wave=(n,when)=>({kind:'wave',text:'Pane suvilamehed pikali',name:'Suvilamees',at:at(-2,-24),n,when})
export const mission={
  id:'proov',debug:true,
  title:'Proovipäev',line:'Vii termosed lõkkele ja lahku enne, kui suvilamehed kohale jõuavad.',
  start:{...at(34,34),a:.8,label:'Stroomi rand'},minutes:6,people:[1,6],
  pay:120,perk:'soup',thing:'proov',
  folk:{ // B2013: who speaks, and who stands there (scene-rules.js)
    velda:{name:'Supi-Velda',voice:'w2',look:1,profile:{model:1,skin:0,hair:3,hairColor:5,gear:4,fit:[3,6,1,2,2,2],bag:2,jewel:1,tall:3,mass:7}},
    kalju:{name:'Kalju',voice:'m2',look:2,profile:{model:0,skin:0,hair:0,hairColor:5,gear:3,fit:[8,8,1,2,2,2],bag:2,jewel:0,tall:5,mass:6}}
  },
  steps:[
    {id:'termosed',text:'Termosed tuleb murult lõkkele viia',cp:at(34,34,.8),stand:[{who:'kalju',at:at(29,33,-1.5)}],do:[
      {kind:'reach',text:'Mine muru keskele',at:at(16,16),r:5,talk:[
        {who:'kalju',text:'Tere hommikust! Velda ootab teid lõkke juures.'},
        {who:'velda',text:'Kalju, ära seisa niisama. Termosed on ikka veel murul!'},
        {who:'kalju',text:'Ma ei seisa. Ma valvan.',keep:true}]},
      {kind:'carry',text:'Vii termosed lõkke juurde',name:'termos',thing:'flask',n:[1,1],
        items:[at(18,-6),at(2,17),at(12,-14),at(-12,12),at(-4,-17),at(-14,-6)],to:{...at(13,4),r:4},
        talk:[{who:'velda',text:'Võta termos sangast, mitte korgist. Kork tuleb ära.',wait:2}]}
    ]},
    {id:'supp',text:'Supp tuleb soojaks saada ja platsi hoida',cp:at(16,16,.8),stand:[{who:'velda',at:at(7,6,-2.3)}],
      scene:{at:at(14,12,.8),told:'Velda keedab suppi, aga pliidid on külmad. Suvilamehed on lõhna juba tundnud.',
        cast:[{who:'velda',at:[-.5,1.1],face:[0,-1.6]},{who:'kalju',at:[.9,1.5],face:[0,-1.6]}],
        shots:[
          {orbit:{center:[0,1.2,0],r:9,y:3,from:215,to:165},look:[0,1.1,0],dur:5},
          {cut:{pos:[.2,1.7,-.7],look:[.2,1.4,1.3]},dur:5},
          {move:{from:{pos:[1.6,1.6,3.6],look:[0,1.3,-1.4]},to:{pos:[.6,1.7,4.2],look:[0,1.3,-1.4]}},dur:4},
          {orbit:{center:[.2,1.45,1.2],r:2,y:.25,from:200,to:160},look:[.2,1.45,1.2],dur:5}
        ],
        lines:[
          {who:'velda',text:'Termosed on siin, inimesed on siin. Ainult supp on külm.'},
          {who:'kalju',text:'Supp peabki külm olema. See on suvesupp.'},
          {who:'velda',text:'Kalju, praegu ei ole suvi. Süüdake pliidid!'},
          {who:'kalju',text:'Suvilamehed tundsid lõhna juba eile. Nad tulevad oma kulbiga.'}
        ]},do:[
      {kind:'choose',id:'viis',text:'Kuidas edasi?',secs:20,options:[{id:'vaikselt',text:'Vaikselt'},{id:'laulga',text:'Lauluga'}]},
      {kind:'use',text:'Süüta pliidid',verb:'Süüta pliit',name:'pliit',thing:'stove',n:[1,.5],secs:3,spots:[at(15,4),at(11,8),at(9,2),at(14,0)]},
      {kind:'hold',text:'Hoia platsi, kuni supp keeb',n:[1,.5],r:5,secs:12,spots:[at(14,9),at(8,-12),at(-12,4),at(2,16)]}
    ]},
    {id:'mehed',text:'Suvilamehed tahavad suppi endale',cp:at(14,14,.8),do:[
      wave([2,1],c=>c.viis!=='laulga'),wave([3,1],c=>c.viis==='laulga')
    ]},
    {id:'minek',text:'Uued mehed jooksevad järele, siit tuleb kaduda',cp:at(14,14,.8),do:[
      {kind:'escape',text:'Jookse eest ära',name:'Suvilamees',from:at(-2,-10),n:[2,1],talk:[{who:'velda',text:'Jookske! Mina peidan kulbi ära.'}]},
      {kind:'reach',text:'Kogunege raja äärde',at:at(34,34),r:7,all:true}
    ]}
  ]
}
