// B2011: the mission that tries the engine out, on a DEBUG server only: every kind of work of mission-steps.js once, on the
// open meadow of Stroomi rand, round the stones of the spring bonfire (kevadtuli-rules.js site, the middle: at(0,0)). Also the longest example of a definition; the short one is in docs/missions.md.
const at=(x,z,a)=>({x:-2814+x,z:-470+z,...a!==undefined&&{a}})
const wave=(n,when)=>({kind:'wave',text:'Pane suvilamehed pikali',name:'Suvilamees',at:at(-2,-24),n,when})
export const mission={
  id:'proov',debug:true,
  title:'Proovipäev',line:'Vii termosed lõkkele ja lahku enne, kui suvilamehed kohale jõuavad.',
  start:{...at(34,34),a:.8,label:'Stroomi rand'},minutes:6,people:[1,6],
  pay:120,perk:'soup',thing:'proov',
  steps:[
    {id:'termosed',text:'Termosed tuleb murult lõkkele viia',cp:at(34,34,.8),do:[
      {kind:'reach',text:'Mine muru keskele',at:at(16,16),r:5},
      {kind:'carry',text:'Vii termosed lõkke juurde',name:'termos',thing:'flask',n:[1,1],
        items:[at(18,-6),at(2,17),at(12,-14),at(-12,12),at(-4,-17),at(-14,-6)],to:{...at(13,4),r:4}}
    ]},
    {id:'supp',text:'Supp tuleb soojaks saada ja platsi hoida',cp:at(16,16,.8),do:[
      {kind:'choose',id:'viis',text:'Kuidas edasi?',secs:20,options:[{id:'vaikselt',text:'Vaikselt'},{id:'laulga',text:'Lauluga'}]},
      {kind:'use',text:'Süüta pliidid',verb:'Süüta pliit',name:'pliit',thing:'stove',n:[1,.5],secs:3,spots:[at(15,4),at(11,8),at(9,2),at(14,0)]},
      {kind:'hold',text:'Hoia platsi, kuni supp keeb',n:[1,.5],r:5,secs:12,spots:[at(14,9),at(8,-12),at(-12,4),at(2,16)]}
    ]},
    {id:'mehed',text:'Suvilamehed tahavad suppi endale',cp:at(14,14,.8),do:[
      wave([2,1],c=>c.viis!=='laulga'),wave([3,1],c=>c.viis==='laulga')
    ]},
    {id:'minek',text:'Uued mehed jooksevad järele, siit tuleb kaduda',cp:at(14,14,.8),do:[
      {kind:'escape',text:'Jookse eest ära',name:'Suvilamees',from:at(-2,-10),n:[2,1]},
      {kind:'reach',text:'Kogunege raja äärde',at:at(34,34),r:7,all:true}
    ]}
  ]
}
