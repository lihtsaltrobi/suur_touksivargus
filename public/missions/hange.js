// B2111: the honest road of the waste firm's story (docs/waste-story.md), 1 „Suur hange“: the city's committee sits down in one's own yard, asks for a
// price and a promise, puts a glass of water on the roof of the bin lorry and sends it for a trial round. What is decided: hind, lubadus; the
// server weighs them (waste-clean-rules.js tender) and says how much of the city it is (linn).
import {inYard,yard} from '../waste-firm-places.js'
import {yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}},P=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const a='arvo',v='virve',t='tootaja',m='mari',PI=Math.PI,lorry=q=>({id:'auto',type:'BinLorry',...q,color:0x3b7f4a})
const table=[{thing:'komisjon',at:own(3.4,10.6,PI)}],city=c=>c.linn
export const mission={
  id:'hange',side:'prygi',owner:true,friend:70,title:'Suur hange',line:'Linn otsib vedajat. Komisjonil on laud, kell ja üks klaas vett.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:7,people:[1,4],pay:100,with:[t],
  bare:yardOpen,folk:some(a,v,m),
  steps:[
    {id:'laud',text:'Linna komisjon istus sinu õue maha',cp:own(1,7,PI),hour:10,show:table,stand:[{who:a,at:own(3.4,12,0)},{who:v,at:own(-.6,11.4,PI/2+PI)}],do:[
      {kind:'reach',text:'Mine komisjoni laua juurde',at:own(3.2,8.4),r:3,talk:[{who:a,text:'Tere. Mina olen abilinnapea Arvo. See on kell. Kui ma helistan, siis on aeg läbi.'},{who:t,text:'Tal on kell ja laud. Mul on ainult käed. Ma panen need taskusse.',wait:.6}]},
      {kind:'choose',id:'hind',secs:120,text:'Esimene küsimus on hind. Virve hoiab hinge kinni. Mis sa ütled?',options:[{id:'alla',text:'Pool sellest, mis see maksma läheb'},{id:'aus',text:'Nii palju, kui see maksab, ja leib peale'},{id:'kallis',text:'Kallis. Aga meil on ilus auto'}],
        talk:[{who:v,text:'Ma arvutasin öösel. Alla omahinna saab ka võita. Aga siis sa vedad linna prügi oma raha eest.'},{who:a,text:'Me ei otsi kõige odavamat. Me ainult võtame alati selle.',wait:.6}]},
      {kind:'answer',listen:true,text:'Vasta komisjoni küsimustele',most:2,secs:14,lost:'Arvo helistas kella. Komisjon sõi pirukad ära ja istus uuesti maha. Alusta otsast.',asks:[
        {who:a,text:'Mitu kasti on linnas?',options:[{text:'Rohkem, kui paberis kirjas.',ok:true,who:a,say:'Õige. Paberis on kolm. See on vana paber.'},{text:'Kõik.',who:a,say:'See on vastus, aga mitte sellele küsimusele.'},{text:'Üheksas on natuke raske.',ok:true,who:a,say:'Mis seal sees on? Ei, ärge öelge.'}]},
        {who:a,text:'Mis saab siis, kui auto läheb katki?',options:[{text:'Auto ei lähe katki.',who:t,say:'Köh. Vabandust. Köh.'},{text:'Siis me parandame ja tuleme hiljem.',ok:true,who:a,say:'Hiljem. Kirjutan üles. Keegi ei ole seda sõna siin varem öelnud.'},{text:'(Vaata Virve poole)',ok:true,wait:true,who:v,say:'Remondi jaoks on eraldi ümbrik. Selle peal on „remont“.'}]},
        {who:a,text:'Kas teil on seoseid mõne söögikohaga? Kõlakad räägivad kotletist.',options:[{text:'Sõin seal korra. Ma ei söö enam.',ok:true,who:a,say:'Mina ka ei söö. Kapsa pärast.'},{text:'Mis kotlet?',who:a,say:'Te läksite näost punaseks. Kotlet ei ole nii ohtlik.'},{text:'Ma võin sellest raamatu kirjutada.',ok:true,who:a,say:'Palun ärge. Kirjutage hind.'}]}]},
      {kind:'choose',id:'lubadus',secs:120,text:'Viimane küsimus: mida te linnale lubate?',options:[{id:'koik',text:'Kõike. Pühapäeval kell viis ka'},{id:'tosi',text:'Tühje kaste. Ja ütlen ausalt, mida ei jõua'},{id:'vana',text:'Sama, mis seni: teisipäeval oleme kohal'}],
        talk:[{who:t,text:'Meil on nii palju autosid, kui siin õues seisab. Ära luba rohkem, kui sa loed.'},{who:v,text:'Lubadus on võlg, millel ei ole numbrit. Ma ei tea, kuhu seda kirjutada.',wait:.4}]}
    ]},
    {id:'klaas',text:'Komisjon tahab proovisõitu',cp:own(1,7,PI),hour:11,show:table,cars:[lorry(own(-5,10.6,PI))],stand:[{who:a,at:own(3.4,12,0)}],do:[
      {kind:'haul',text:'Sõida Punasele tänavale. Klaas on katusel ja peab täis jääma',ride:'BinLorry',top:'klaas',roof:3.3,back:.6,seat:'istu prügiautosse',most:8,to:{...P(6556,61.9),r:12},reach:1000,lost:'Klaas on tühi ja Arvo kingad on märjad. Alusta uuesti.',
        talk:[{who:a,text:'Klaas vett läheb katusele. Kui te kohal olete, tahan ma sellest juua.',wait:.3},{who:t,text:'Pidurda nagu vanaema. Mitte minu oma, minu oma pidurdas vastu seina.',wait:1},{who:t,text:'Mina hoian klaasil silma peal. Mitte kätt. Komisjon ütles, et kätt ei tohi.',wait:9}],
        quips:{bump:[{who:t,text:'Lained! Seal üleval on lained!'},{who:t,text:'Natuke läks üle. Aknapesu on nüüd tasuta kaasas.'},{who:t,text:'Klaas vaatab mulle otsa. Ta on solvunud.'}]}}
    ]},
    {id:'kastid',text:'Punase tänava kastid tuleb vaikselt tühjendada',cp:P(6553.4,57.6,-1.2),hour:11.3,cars:[lorry(P(6556,61.9,-2.78))],stand:[{who:m,at:P(6554.6,49.4,2.9)}],do:[
      {kind:'use',text:'Tühjenda kastid nii, et Mari uni ei katke',name:'kast',thing:'uuskast',verb:'Tühjenda tasa',n:[3,.6],secs:4,spots:[P(6557.4,44.8),P(6558.2,47.2),P(6556.2,42.4),P(6559,49.6),P(6555,40),P(6560,52)],
        talk:[{who:m,text:'Ma ei maga. Ma puhkan silmi. Kell üksteist hommikul on inimesel õigus.'}],
        quips:{done0:[{who:m,text:'Oli see kast? Ma ei kuulnud midagi. Kas te üldse käisite?'}],done1:[{who:t,text:'Kaas läks kinni nagu raamat. Hea raamat, igav lõpp.'}],done2:[{who:m,text:'Eelmine vedaja tegi kolm pauku. Mul on neist pauside ajal igav olnud.'}]}}
    ]},
    {id:'otsus',text:'Komisjon ootab õues oma klaasi',cp:own(1,7,PI),bring:true,hour:13,show:[...table,{thing:'klaas',at:{...own(4.3,10.5),up:.82}}],cars:[lorry(own(-5,10.6,PI))],stand:[{who:a,at:own(3.4,12,0)},{who:v,at:own(-.6,11.4,PI/2+PI)}],do:[
      {kind:'hold',text:'Kuula otsust',secs:22,r:5,spots:[own(2.4,8)],
        talk:[{who:a,text:'Vesi on alles. Natuke lehte on sees. Leht on kodumaine.'},
          {who:a,when:c=>c.linn==='terve',text:'Komisjon arutas. Terve linn on teie. Palun ärge kaotage seda ära.'},{who:a,when:c=>c.linn==='pool',text:'Komisjon arutas. Pool linna on teie. Teise poole kohta tekkis komisjonis vaikus.'},{who:a,when:c=>c.linn==='aar'||!city(c),text:'Komisjon arutas. Linna äär on teie. Äär on ka linn. Seal on tuuline.'},
          {who:a,text:'Kaasa saate vana sorteerimisjaama. Võti on roostes. Jaam ka.',wait:.4},{who:v,when:c=>c.hind==='alla',text:'Võitsime. Ma nüüd natuke istun ja mõtlen, mille eest.',keep:true},{who:v,when:c=>c.hind==='aus',text:'Me ütlesime päris numbri ja keegi ei minestanud. Ma panen selle paberi raami.',keep:true},{who:v,when:c=>c.hind==='kallis',text:'Ta kirjutas alla. Ta ei lugenud. Ma nägin, et ta ei lugenud.',keep:true}]}
    ]}
  ]
}
