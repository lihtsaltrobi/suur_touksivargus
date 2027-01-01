// B2110: the family's road, 2 „Kastid kaovad“: the white family's bins vanish from behind a warehouse at night. Past the guards, the bins into the lorry,
// home without a rattle. What is decided: kastid. How the guards are hangs on amet, the plan that was chosen at the table.
import {inYard,yard} from '../waste-firm-places.js'
import {at,ground,yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}},P=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const t='tootaja',k='kenno',l='leida',o='kolk',w='villem',PI=Math.PI
// Behind the warehouse at Peterburi tee 92: open ground, the bins in a row at its far end.
const lorry={id:'auto',type:'BinLorry',...P(7363,573,-1.2),color:0x3b7f4a},lock={...P(7334,600),r:3}
const row=[P(7338,599),P(7341,599.4),P(7344,599),P(7347,599.4),P(7350,599),P(7353,599.4)],bins=when=>row.map(q=>({thing:'luigekast',at:{...q,a:PI+(q.x%2?.12:-.1)},...when&&{when}}))
const guards=[{way:[P(7350,593),P(7331,593)]},{way:[P(7318,602),P(7318,578)]},{way:[P(7343,577),P(7343,594)]},{way:[P(7328,606),P(7328,590)]},{way:[P(7312,586),P(7330,578)]},{way:[P(7336,586),P(7346,586)]}]
const lines={look:['Kes seal on? Kas see on võileib?','Kas kast liikus? Kastid ei liigu.'],chase:['Hei! Need on proua kastid!','Seis! Proua saab kurjaks!'],lost:['Küllap oli siil. Suur siil.','Mulle makstakse ainult seismise eest.']}
const watch=(when,o)=>({kind:'sneak',when,text:'Hiili valvuritest mööda kastide lukuni',name:'Luige valvur',to:lock,guards,lines,hit:{dmg:6,every:2400,warn:2500},...o})
export const mission={
  id:'kaovad',side:'prygi',owner:true,friend:70,title:'Kastid kaovad',line:'Proua Asta valged kastid seisavad vales tänavas. Hommikuks ei seisa.',
  start:{...at('terrass',-.4,4.6,0),label:'Söökla Kolmas Kotlet, Peterburi tee'},minutes:8,people:[1,4],pay:115,with:[t],hour:23,
  solid:ground('terrass'),bare:yardOpen,folk:some(k,l,o,w),
  steps:[
    {id:'plats',text:'Valged kastid seisavad laohoone taga',cp:P(7378,561,-1.9),cars:[lorry],show:bins(),stand:[{who:k,at:P(7383,563.5,.9),when:c=>c.amet==='kenno'},{who:o,at:P(7383,563.5,.9),when:c=>c.amet==='kolk'}],do:[
      {kind:'reach',text:'Mine laohoone taha prügiauto juurde',at:P(7371,566),r:5,
        talk:[{who:t,text:'Meie auto on juba seal. Ma parkisin selle nii, nagu oleks see alati seal olnud.'},{who:k,when:c=>c.amet==='kenno',text:'Akordion on autos! Ma mängin, kui läheb igavaks.',wait:1},{who:o,when:c=>c.amet==='kolk',text:'Üks läks võileiva järele. Ma ei tea, kas ta tagasi tuleb. See on väga hea võileib.',wait:1},{who:t,when:c=>c.amet==='leida',text:'Leida helistas valvuritele ja luges neile kartulisalati retsepti ette. Kaks tundi.',wait:1}]},
      watch(c=>c.amet==='kenno',{n:[3,.6],range:19}),watch(c=>c.amet==='leida',{n:[3,.6],range:12}),watch(c=>c.amet!=='kenno'&&c.amet!=='leida',{n:[2,.6],range:15}),
      {kind:'use',text:'Tee kastide kett lahti',name:'kett',thing:'vints',verb:'Keera kett lahti',n:1,secs:5,spots:[P(7336.4,601)],
        talk:[{who:t,text:'Lukk on luigega. Kes paneb luige luku peale? Inimene, kellel on liiga palju raha.'}]}
    ]},
    {id:'laadi',text:'Kastid tuleb autosse saada, enne kui vahetus tuleb',cp:P(7371,566,-1),cars:[lorry],do:[
      {kind:'carry',text:'Lükka kastid prügiauto taha',name:'valge kast',thing:'luigekast',n:[3,.6],load:.62,ahead:1.15,up:.02,items:row,to:{...P(7356.5,578.5),r:3.4},
        talk:[{who:t,text:'Ratas kriuksub. Laula midagi selle kriuksu taktis, siis on see muusika.',wait:1},{who:t,text:'Valge kast, puhas nagu haigla. Mul on kahju sinna prügi panna.',wait:6}]}
    ]},
    {id:'tee',text:'Kastid tuleb koju viia, ilma et need kolksuksid',cp:P(7369,568,-1),cars:[lorry],do:[
      {kind:'haul',text:'Sõida kastid oma õue. Ära pidurda järsult',ride:'BinLorry',most:6,to:{...own(1,9),r:12},lost:'Kastid kolksusid nii, et kolm maja pani tuled põlema. Alusta uuesti.',
        talk:[{who:t,text:'Tasa üle aukude. Need kastid kõlavad nagu kirikukell.'},{who:t,text:'Kui keegi küsib, siis meil on kolimine. Me kolime prügi.',wait:12}],
        quips:{bump:[{who:t,text:'Kolks! Kuulsid? Linnaosa kuulis ka.'},{who:t,text:'Üks koer hakkas haukuma. Nüüd teine. Nüüd kõik.'},{who:t,text:'Pidurda nii, nagu istuks taga vanaema. Tordiga.'}]}}
    ]},
    {id:'ots',text:'Kastid on õues. Mis neist saab?',cp:own(2,-4,PI),bring:true,hour:5,show:[...[-3,-1.2,.6].map((u,i)=>({thing:'luigekast',at:own(u,-8.8,PI+(i%2?.1:-.08))}))],stand:[{who:k,at:own(4.4,-7.4,PI+.6)}],do:[
      {kind:'choose',id:'kastid',secs:90,text:'Kolm valget kasti seisab sinu õues. Üks ootab veel autos.',options:[{id:'alles',text:'Värvi need roheliseks ja jäta endale'},{id:'tagasi',text:'Seo lehv peale ja saada tagasi. Purki midagi ei tule'},{id:'kolgile',text:'Lükka need Kolgi aia taha'}],
        talk:[{who:k,text:'Me tegime ära! Ma ei helistanud emale kordagi! Ainult kaks korda.'},{who:t,text:'Rohelist värvi on. Lehvi on ka, jõuludest. Ja Kolgi aed on siinsamas.',wait:.6}]},
      {kind:'use',when:c=>c.kastid==='alles',text:'Värvi kastid roheliseks',name:'kast',thing:'varv',verb:'Värvi',n:[2,.5],secs:6,spots:[own(-3,-7.4),own(.6,-7.4),own(-1.2,-7.4),own(-4.4,-7.4)],talk:[{who:k,text:'Ma aitan! Oi. Need olid mu head püksid.'},{who:t,text:'Luik paistab läbi. Nüüd on see part.',wait:1}]},
      {kind:'use',when:c=>c.kastid==='tagasi',text:'Seo kastidele lehv peale',name:'lehv',thing:'lehv',verb:'Seo lehv',n:[2,.5],secs:5,spots:[own(-3,-7.4),own(.6,-7.4),own(-1.2,-7.4),own(-4.4,-7.4)],talk:[{who:k,text:'Me varastasime need, et nad tagasi viia? Ma pean seda onule kaks korda seletama.'},{who:t,text:'Lehviga on see kingitus. Ilma lehvita on see kuritegu.',wait:1}]},
      {kind:'carry',when:c=>c.kastid==='kolgile',text:'Lükka kastid Kolgi aia taha',name:'valge kast',thing:'luigekast',n:[2,.5],load:.62,ahead:1.15,up:.02,items:[own(-3,-8),own(.6,-8),own(-1.2,-8),own(-4.6,-8)],to:{...own(-11,6),r:3.2},talk:[{who:t,text:'Kolk ärkab ja tal on kolm kasti. Kolm! Ta on sellest eluaeg unistanud.'}]},
    ]},
    {id:'varav',text:'Kolm kasti on omal kohal',cp:own(1,2,0),hour:5.5,stand:[{who:w,at:own(3.2,6.4,.5),when:c=>c.kastid==='tagasi'}],
      show:[-3,-1.2,.6].flatMap((u,i)=>[...['partkast','luigekast'].map(thing=>({thing,at:own(u,-8.8,PI+(i%2?.1:-.08)),when:c=>c.kastid===(thing==='partkast'?'alles':'tagasi')})),{thing:'lehv',at:{...own(u,-8.8,PI),up:1.32},when:c=>c.kastid==='tagasi'}]),do:[
      {kind:'hold',text:'Puhka hetk värava juures',secs:12,r:5,spots:[own(1,5)],
        talk:[{who:t,when:c=>c.kastid==='alles',text:'Rohelised kastid, valged servad. Proua Asta tunneb nad kilomeetri pealt ära.'},{who:w,when:c=>c.kastid==='tagasi',text:'Tere. Ma olen Villem. Proua ütles, et ma pean lehvi eest aitäh ütlema. Aitäh.'},{who:t,when:c=>c.kastid==='kolgile',text:'Homme küsib Sääsk Kolgilt, kust need kastid tulid. Kolk ei tea. Täiesti ausalt ei tea.'},{who:t,text:'Lähen magama. Kui ema küsib, siis ma tegin ületunde.',keep:true}]}
    ]}
  ]
}
