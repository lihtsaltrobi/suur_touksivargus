// B2110: the family's road, 3 „Topeltpõhi“: eight sacks of vanilla sugar under a false floor of the bin lorry. What is decided: teab1 (whom one tells
// what); when it was the wrong one, the inspector stands on the way and knows exactly that (leke, from the server).
import {inYard,yard} from '../waste-firm-places.js'
import {at,ground,yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}},P=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const t='tootaja',k='kenno',s='saask',v='vanahaerra',Q=(u,w,a)=>at('sadam',u,w,a),A=(u,w,a)=>at('terrass',u,w,a),PI=Math.PI
const lorry={id:'auto',type:'BinLorry',color:0x3b7f4a},leak=c=>c.leke==='jah',seen=c=>leak(c)||c.kuum==='jah',calm=c=>!seen(c)
export const mission={
  id:'pohi',side:'prygi',owner:true,friend:70,title:'Topeltpõhi',line:'Prügiauto põhi on täna natuke kõrgemal kui eile.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:8,people:[1,4],pay:115,with:[t],gentle:true,
  solid:ground('terrass','sadam'),bare:yardOpen,folk:some(k,s,v),
  steps:[
    {id:'ou',text:'Prügiauto saab teise põhja',cp:own(1,5,PI),hour:22,show:[{thing:'kast9',at:own(8.4,8.6,.3)}],do:[
      {kind:'use',text:'Keevita autole teine põhi',name:'põhi',thing:'vints',verb:'Kruvi põhi kinni',n:2,secs:7,spots:[own(5.4,5.6),own(3,8.4)],
        talk:[{who:t,text:'Põhja all on põhi. Kui keegi küsib, siis on see soojustus.'},{who:t,text:'Siia alla läheb kaup. Kenno ütles „kaup“ ja tegi sõrmedega jutumärgid.',wait:2}]},
      {kind:'choose',id:'teab1',secs:120,text:'Keegi räägib Sääsele. Kui ütled igaühele isemoodi, kuuled pärast, kelle jutt kohale jõudis. Kellele sa ütled?',options:[{id:'kenno',text:'Kennole: me läheme kell kolm'},{id:'kolk',text:'Kolgile: me läheme läbi põhjavärava'},{id:'tootaja',text:'Töötajale: põhja all on kaheksa kotti'},{id:'keegi',text:'Mitte kellelegi'}],
        talk:[{who:t,text:'Kenno helistas ja küsis, mis kell. Kolk küsis, mis tee. Mina küsin, mis palk.'}]}
    ]},
    {id:'sadam',text:'Kastihoovis ootab kaup',cp:Q(1,8,0),bring:true,hour:3,cars:[{...lorry,...Q(-3,3.2,.5)}],stand:[{who:k,at:Q(5.6,-5.6,PI-.5)}],do:[
      {kind:'carry',text:'Tõsta kotid topeltpõhja alla',name:'kott',thing:'suhkur',n:[4,.6],load:.72,items:[Q(3.4,-6.6),Q(4.4,-6.9),Q(2.6,-6.9),Q(7.4,-7),Q(6.4,-7.1),Q(8,-8.4),Q(3.6,-8)],to:{...Q(-1,6.6),r:3},
        talk:[{who:k,text:'Tasa! See on väga valge ja väga kallis. See on vanillisuhkur. Päris vanilliga!'},{who:k,text:'Ma ütlesin onule, et see on halvem asi. Ta oli minu üle uhke. Ära räägi.',wait:2},{who:t,text:'Me salakaubastame kooki. Mu ema oleks lõpuks rahul.',wait:2}]},
      {kind:'carry',text:'Lao kotid prügiga üle',name:'prügi',thing:'kastid',n:[2,.6],load:.62,ahead:.9,up:.02,items:[Q(9.6,-1.6),Q(10.4,.8),Q(9,3),Q(10.6,-4),Q(8.4,5)],to:{...Q(-1,6.6),r:3},
        talk:[{who:t,text:'Peale paneme kala. Kala alla ei vaata keegi. Isegi kass mõtleb kaks korda.'}]}
    ]},
    {id:'tee',text:'Kaup tuleb vaikselt linna viia',cp:Q(1,11,0),hour:3,cars:[{...lorry,...Q(-3,3.2,.5)}],do:[
      {kind:'haul',text:'Sõida Logi tänavale. Põhi ei tohi kolksuda',ride:'BinLorry',most:5,to:{...P(1371.4,-703.6),r:12},lost:'Põhi kukkus alla ja tänav lõhnab nagu pagariäri. Alusta uuesti.',
        talk:[{who:t,when:calm,text:'Kõik magavad. Ainult kajakas vaatab. Ta ei räägi, ta on ka asjaga seotud.'},{who:t,when:seen,text:'Mul on kuklas sihuke tunne. Nagu keegi jooks mu selja taga kohvi.',wait:1}],
        quips:{bump:[{who:t,text:'Põhi ütles „kõll“. Põhjad ei ütle tavaliselt midagi.'},{who:t,text:'Nüüd on kabiinis vanillilõhn. Ära naerata, see paistab kahtlane.'}]}},
      {kind:'use',text:'Tule autost välja ja vaata, kas põhi peab',name:'põhi',thing:'vints',verb:'Vaata põhja alla',n:1,r:8,secs:4,spots:[P(1373.1,-703)],
        talk:[{who:t,text:'Põhi peab. Kala ka. Kala vaatab mulle otsa.'}]}
    ]},
    {id:'kontroll',text:'Logi tänaval seisab keegi oma tassiga',cp:P(1373.8,-700.2,-2.97),hour:3.2,when:seen,cars:[{...lorry,...P(1369.4,-703.4,.22)}],stand:[{who:s,at:P(1374.9,-693.6,.17)}],do:[
      {kind:'reach',text:'Mine Sääse juurde',at:P(1374.4,-696.6),r:3,talk:[
        {who:s,when:c=>leak(c)&&c.teab1==='kenno',text:'Tere hommikust. Mulle öeldi, et te lähete kell kolm. Te olete täpne inimene.'},
        {who:s,when:c=>leak(c)&&c.teab1==='kolk',text:'Tere hommikust. Mulle öeldi, et te tulete läbi põhjavärava. Ja tulitegi.'},
        {who:s,when:c=>leak(c)&&c.teab1==='tootaja',text:'Tere hommikust. Mulle öeldi, et teil on põhja all kaheksa kotti. Kaheksa on ilus arv.'},
        {who:s,when:c=>!leak(c),text:'Tere hommikust. Mulle ei öelnud keegi midagi. Ma lihtsalt ei saanud und.'}]},
      {kind:'answer',listen:true,text:'Räägi Sääsega nii, et ta põhja alla ei vaata',most:2,secs:14,lost:'Sääsk pani tassi kapotile ja võttis välja teise pastaka. Alusta otsast.',asks:[
        {who:s,text:'Miks teie auto lõhnab nagu jõulud?',options:[{text:'Kast oli pagariäri tagant.',ok:true,who:s,say:'Pagariäri. Kell kolm öösel. Kalaga. No hästi.'},{text:'(Ole vait)',ok:true,wait:true,who:s,say:'Vaikus lõhnab ka vanilli järele. Huvitav.'},{text:'See ei ole suhkur!',who:s,say:'Ma ei öelnud sõna „suhkur“.'}]},
        {who:s,text:'Auto põhi on eilsest kakskümmend sentimeetrit kõrgemal. Ma mõõdan vahel asju.',options:[{text:'Soojustus. Prügil on külm.',ok:true,who:s,say:'Prügil on külm. Selle kirjutan ma endale külmkapi peale.'},{text:'Rehvid on uued.',ok:true,who:s,say:'Rehvid. Olgu. Ma tulen homme rehve vaatama.'},{text:'Kes teile seda ütles?',who:s,say:'Mõõdulint. Kas keegi oleks pidanud?'}]},
        {who:s,text:'Kas ma võin korra põhjale koputada?',options:[{text:'Võite. Aga kala ärkab.',ok:true,who:s,say:'Hea küll. Kala ma üles ei aja. Sõitke ettevaatlikult.'},{text:'Kohv jahtub teil ära.',ok:true,who:s,say:'Näe, õigus. Te tunnete mind juba liiga hästi.'},{text:'Ei.',who:s,say:'„Ei“ on mu lemmiksõna. Sellele järgneb alati midagi.'}]}]}
    ]},
    {id:'hommik',text:'Söökla köögis läheb ahi kuumaks',cp:A(-.4,4.2,0),bring:true,hour:7,show:[{thing:'suhkur',at:A(1.6,2.8)},{thing:'suhkur',at:A(2.2,3.1,.6)}],stand:[{who:k,at:A(3.2,-1.7,PI/2)},{who:v,at:A(-1.9,-2.35,PI),sit:true}],do:[
      {kind:'carry',text:'Vii üks kott köögiluugi juurde',name:'kott',thing:'suhkur',n:1,load:.72,items:[A(1.9,2.5)],to:{...A(2.9,-1),r:3},talk:[{who:k,text:'Siia! Ahi on kuum. Ma pean ainult ühe saia proovima. Või kümme.'}]},
      {kind:'hold',text:'Istu hetkeks laua juurde',secs:18,r:5,spots:[A(-.4,1.2)],
        talk:[{who:v,text:'Kenno küpsetab. Ma ütlen perekonnale, et ta põletab tõendeid.'},{who:t,when:c=>leak(c)&&c.teab1==='kenno',text:'Sääsk teadis kellaaega. Kellaaega teadis ainult Kenno.',keep:true},{who:t,when:c=>leak(c)&&c.teab1==='kolk',text:'Sääsk teadis väravat. Väravat teadis ainult Kolk.',keep:true},{who:t,when:c=>leak(c)&&c.teab1==='tootaja',text:'Ta teadis kottide arvu. Selle ütlesid sa ainult mulle. Ära vaata mind nii.',keep:true},
          {who:t,when:c=>!leak(c)&&c.teab1!=='keegi',text:'Keegi ei oodanud meid selle jutuga. Järelikult see, kellele sa ütlesid, hoidis suu kinni.'},{who:t,when:c=>c.teab1==='keegi',text:'Sa ei öelnud kellelegi. Turvaline. Aga nii ei saa me ka teada, kes räägib.'}]}
    ]}
  ]
}
