// B2012: the mission that tries the companions and the opponents out, on a DEBUG server only: Rasmus and Liis come along
// round the long house, hold a place, and wait; guards who see and hear; a fight, with bare hands and then with guns; a chase
// by car. Between the houses of Pelguranna, by the map's own streets. docs/missions.md explains the fields.
const at=(x,z,a)=>({x:-2590+x,z:-470+z,...a!==undefined&&{a}})
export const mission={
  id:'proovkaks',debug:true,
  title:'Proovipäev kaks',line:'Rasmus ja Liis tulevad kaasa: mööda valvuritest, läbi kaklusest ja autoga minema.',
  start:{...at(12,46),a:0,label:'Pelguranna hoov'},minutes:8,people:[1,6],pay:120,
  with:['rasmus','liis'],
  steps:[
    {id:'kaasa',text:'Kaaslased tulevad ümber pika maja kaasa',cp:at(12,46,0),do:[
      {kind:'reach',text:'Mine pika maja taha',at:at(72,-14),r:5,talk:[{who:'rasmus',text:'Ma tean otseteed. See on ainult natuke ringiga.'},{who:'liis',text:'Ring ei ole otsetee, Rasmus.'}]},
      {kind:'hold',text:'Hoidke hoovi mõlemat otsa',n:[2,.5],r:5,secs:8,spots:[at(74,-20),at(62,14),at(88,-4),at(84,-34)]}
    ]},
    {id:'valvurid',text:'Hoovis käivad valvurid',cp:at(20,48,0),do:[
      {kind:'sneak',text:'Hiili valvuritest mööda hoovi taha',name:'Valvur',n:[2,.5],to:{...at(-44,-24),r:4},
        guards:[{way:[at(24,-2),at(24,-34)]},{way:[at(-18,-34),at(-18,2)]},{way:[at(4,-36),at(4,-12)]},{way:[at(-34,-6),at(-8,8)]}],
        with:['rasmus',{who:'liis',at:at(17,50)}],talk:[{who:'liis',text:'Mina jään siia ja vaatan tänavat.'},{who:'rasmus',text:'Sosistame. MA SOSISTAN JU!'}]}
    ]},
    {id:'kaklus',text:'Suvilamehed tahavad hoovi endale',cp:at(-44,8,0),
      scene:{at:at(-44,-2,0),told:'Hoovi taga ootavad suvilamehed. Rasmus lubas nendega ise rääkida.', // B2013: the companions in a shared scene
        cast:[{who:'rasmus',at:[-.6,1.1],face:[0,-1.6]},{who:'liis',at:[.8,1.4],face:[0,-1.6]}],
        shots:[{cut:{pos:[.1,1.7,-.7],look:[.1,1.4,1.3]},dur:6}],
        lines:[{who:'rasmus',text:'Ma räägin nendega rahulikult.'},{who:'liis',text:'Siis me kakleme.'}]},do:[
      {kind:'fight',text:'Pane suvilamehed pikali',name:'Suvilamees',at:at(2,-20),n:[3,1]},
      {kind:'fight',text:'Mine varju, vuntsidega mehed tulistavad',name:'Vuntsidega mees',dress:'tuhin',gun:true,at:at(16,-26),n:[2,.5]}
    ]},
    {id:'soit',text:'Minema, enne kui neil auto käima läheb',cp:at(-14,59,-1.6),do:[
      {kind:'chase',text:'Sõida jälitajate eest ära',name:'Must buss',car:'Van',from:[at(48,20),at(57,18),at(68,18),at(79,20),at(94,22),at(109,26)],n:[1,.4],to:{...at(210,194),r:9},talk:[{who:'liis',text:'Sõida, mitte ära räägi!'}]}
    ]}
  ]
}
