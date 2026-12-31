// B2109: the waste firm's story, 1 „Raske kast“ (docs/waste-story.md), played in the firm's own yard: a bin the lift cannot take, a taped
// fridge that ticks, and somebody who comes for it in the dark. What is decided (kapp, raamat): public/waste-story-rules.js.
import {inYard,yard} from '../waste-firm-places.js'
import {some} from '../waste-story-people.js'
import {yardOpen} from '../waste-story-places.js'
const at=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}}
const k='kenno',t='tootaja',s='saask',box=(u,v,w,d)=>{const q=at(u,v);return [q.x,q.z,w,d,yard.a]}
const heap=at(4,-10.4),nine=at(8.4,8.6,.3)
export const mission={
  id:'raskekast',side:'prygi',owner:true,friend:70,title:'Raske kast',line:'Kast number üheksa on raske. Ja see tiksub.',
  start:{...at(1,11.5,0),label:'Oma õu, Silde tänav'},minutes:6,people:[1,4],pay:75,with:[t],hour:16,
  solid:[box(-7,-13,11,4.6),box(13,-3.4,2.4,6),box(13,4.4,2.4,6),box(8,-15.7,13,.8),box(2,-13,.6,4.6),box(6,-13,.6,4.6),box(9.4,14.6,1.9,.2),box(.2,-10.2,1.3,.75),box(-13.4,-8,.95,.95)],
  bare:yardOpen,folk:some(k,s),
  steps:[
    {id:'kast',text:'Kast number üheksa ei tule maast lahti',cp:at(3,10,Math.PI),show:[{thing:'kast9',at:nine}],do:[
      {kind:'use',text:'Tõstuk ei jaksa. Võtke kapp kastist käsitsi',name:'kapp',thing:'vints',verb:'Vända tõstukit',n:2,secs:9,spots:[at(6.7,8.2),at(8.2,6.4)],
        talk:[{who:t,text:'Tule siia. Kast number üheksa on natuke raske. Ja see tiksub.',wait:.5},{who:t,text:'Tõstuk ütles „ei“ ja läks magama. Vändad on kahel pool.'},{who:t,text:'Mina vändan siit. Kui see plahvatab, siis oli sinu mõte.',wait:2}]},
      {kind:'use',text:'Kapp on väljas. See tiksub edasi',name:'munakell',thing:'munakell',verb:'Lõika teip lahti',n:1,secs:5,spots:[at(8.6,6.3)],
        talk:[{who:t,text:'Külmkapp. Teibitud nagu jõulukink inimeselt, kes sind ei salli.'},{who:t,text:'Tasa. Kuula. Tik, tik, tik.',wait:1}]},
      {kind:'choose',id:'raamat',secs:40,text:'Munakell pandi sisse, et kappi ära ei unustataks. Selle all on hall vihik ja kolm kilo raha. Kotil on kiri „hapukapsas“.',options:[{id:'loe',text:'Loe halli vihikut'},{id:'jata',text:'Jäta vihik kinni'}],
        talk:[{who:t,text:'See on munakell. Keegi on väga unustaja. Või väga rikas.'},{who:t,text:'Hapukapsas kahekümnestes. Minu ema tegi teistmoodi.'}]}
    ]},
    {id:'peida',text:'Kapp tuleb õue pealt ära saada',cp:at(3,10,Math.PI),show:[{thing:'kast9',at:nine},{thing:'papp',at:heap}],do:[
      {kind:'carry',text:'Vii kapp papihunniku taha',name:'kapp',thing:'kapp',n:1,load:.5,up:.2,ahead:.75,items:[at(8.6,6.3)],to:{...at(8,-10.6),r:3},
        talk:[{who:t,when:c=>c.raamat==='loe',text:'Mis seal kirjas on? „Virve maja Saaremaal, veel üksteist kuud.“ Ta kogub põgenemiseks.'},
          {who:t,when:c=>c.raamat==='loe',text:'Raamatupidaja, kes varastab perekonnalt kviitungi vastu. Ma austan seda.'},
          {who:t,when:c=>c.raamat==='jata',text:'Õige. Võõrast vihikut ei loeta. Kuigi ma nüüd öösel ei maga.'},
          {who:t,text:'Selg sirgu, põlvedest. See on ikkagi kellegi hapukapsas.',wait:2},{who:t,text:'Selle järele tullakse. Täna öösel, kui nad vähegi oskavad kella.',wait:3}]}
    ]},
    {id:'varitsus',text:'Keegi tuleb pimedas õue',cp:at(-1,-8.2,Math.PI),bring:true,hour:23,show:[{thing:'kast9',at:nine},{thing:'papp',at:heap},{thing:'kapp',at:at(8,-10.6,.4)}],do:[
      {kind:'ambush',text:'Varitse õues',who:k,range:14,hides:[{...at(.2,-12.4),name:'kuuri nurga taga'},{...at(12.9,.5),name:'konteinerite vahel'},{...at(10.6,13.2),name:'tahvli taga'},{...at(-12.9,-5.6),name:'rehvide taga'}],
        way:[at(2,27),at(1,13),at(7,8.6),at(8,-1),at(-2,-3),at(3.4,-8.6)],lost:'Kenno ehmus ja jooksis minema. Ta tuleb tagasi, tal on ju onu.',
        talk:[{who:t,text:'Kustuta tuli. Peida end ära ja oota, kuni ta papi sisse ronib.',wait:.4},{who:k,text:'Ema, ma ei saa rääkida, ma olen tööl. Ei, jah, ma sõin.',wait:3},{who:k,text:'Kapp, kapp, kapp. Kuhu inimene peidab külmkapi?',wait:9}],
        quips:{odd:[{who:k,text:'Kes seal on? Mul on onu!'},{who:k,text:'Kass. Palun ole kass.'}],digs:[{who:k,text:'Papp! Muidugi papi sees. Kõik head asjad on papi sees.'}],gone:[{who:k,text:'Siin on ainult papp. Vaatan veel korra väravast.'}],fall:[{who:k,text:'Ai! Ma ei tulnud siia! Ma kukkusin siia!'}]}}
    ]},
    {id:'kenno',text:'Kenno istub papihunnikus',cp:at(2,-5,Math.PI),hour:23,cars:[{id:'kenno',type:'Car',...at(4,9,Math.PI),color:0xc8102e}],show:[{thing:'kast9',at:nine},{thing:'papp',at:heap},{thing:'kapp',at:at(8,-10.6,.4),when:c=>c.kapp===undefined}],
      stand:[{who:k,at:at(4,-8.4,Math.PI)},{who:s,at:at(-1,10,-.5),when:c=>c.kapp==='politsei'}],do:[
      {kind:'choose',id:'kapp',secs:60,text:'Kenno tahab kappi. Väga viisakalt, sest papp on tal kõrvus.',options:[{id:'kennole',text:'Anna kapp Kennole'},{id:'peida',text:'Ütle, et kappi ei olnud'},{id:'politsei',text:'Helista politseisse'}],
        talk:[{who:k,text:'Tere. Ma olen Kenno. Ma otsin külmkappi. See on, ee, vanaema oma.'},{who:k,text:'Onu ütles, et kui ma ilma kapita tulen, siis ma söön hapukapsast. Terve elu.'},{who:t,text:'Sina oled ülemus. Mina ainult hoian taskulampi.',wait:1}]},
      {kind:'carry',when:c=>c.kapp==='kennole',text:'Vii kapp Kenno auto juurde',name:'kapp',thing:'kapp',n:1,load:.5,up:.2,ahead:.75,items:[at(8,-10.6)],to:{...at(1.4,8.6),r:3},
        talk:[{who:k,text:'Sa oled inimene! Ma kallistaks, aga mul on papp põues.'},{who:k,text:'Ettevaatlikult, seal on hapukapsas. Ma ei ütle rohkem.',wait:2},{who:t,text:'Punane auto. Väga märkamatu.',wait:3}]},
      {kind:'carry',when:c=>c.kapp==='peida',text:'Lao kapile papp peale, kuni Kenno räägib emaga',name:'papp',thing:'papikimp',n:[2,.6],items:[at(-1.6,-6.4),at(1.4,-2.6),at(-4.6,-5.2),at(10.4,-3),at(-6,-2)],to:{...at(8,-10.2),r:3},
        talk:[{who:k,text:'Ei olnud? Aga kasti number oli üheksa. Onu kirjutas selle mulle käe peale.'},{who:k,text:'Oota, ema helistab. Jah, ema. Ei, ema, ma ei istu külma maa peal.',wait:1},{who:t,text:'Nüüd. Papp peale, enne kui ta püksid puhtaks saab.',wait:1}]},
      {kind:'use',when:c=>c.kapp==='politsei',text:'Helista politseisse',name:'telefon',thing:'puks',verb:'Helista uurija Sääsele',n:1,secs:4,spots:[at(.2,-8.9)],
        talk:[{who:k,text:'Politsei? Palun ära. Ema saab teada!'}]},
      {kind:'answer',listen:true,when:c=>c.kapp==='politsei',most:3,text:'Räägi uurijaga',lost:'Sääsk kirjutas kõik üles ja küsib nüüd otsast peale.',asks:[
        {who:s,text:'Tere õhtust. Uurija Sääsk. Ärge muretsege, tass on mul endal kaasas.',options:[{text:'Kapp on papi taga.',ok:true,who:s,say:'Nii otse. Ma pean oma küsimused ümber järjestama.'},{text:'Kohvi ei pakugi?',ok:true,who:s,say:'Ma joon ja vaatan. Rohkem ma ei tee. Peaaegu kunagi.'}]},
        {who:s,text:'Kas te avasite kapi?',options:[{text:'Jah. See tiksus.',ok:true,who:s,say:'Munakell. Tark inimene unustaja perekonnas.'},{text:'(Ole vait)',ok:true,who:s,say:'Ma ootan. Mul on termos ka.'}]}]}
    ]},
    {id:'ots',text:'Õu jääb vaikseks',cp:at(2,-5,Math.PI),hour:23,show:[{thing:'kast9',at:nine},{thing:'papp',at:heap}],do:[
      {kind:'hold',text:'Räägi töötajaga kuuri juures',secs:14,r:4,spots:[at(-3,-7)],
        talk:[{who:t,when:c=>c.kapp==='kennole',text:'Ta kallistas mind. Siis lõi mu auto mõlki. Siis kallistas autot.'},{who:t,when:c=>c.kapp==='peida',text:'Ta uskus. Aga ta tuleb meelde. Sellised tulevad alati sünnipäeval.'},{who:t,when:c=>c.kapp==='politsei',text:'Sääsk võttis kapi ja jättis visiitkaardi. Kohviplekiga.'},
          {who:t,text:'Homme on tavaline tööpäev. Ma lihtsalt ütlen seda valjusti, et see nii läheks.',keep:true}]}
    ]}
  ]
}
