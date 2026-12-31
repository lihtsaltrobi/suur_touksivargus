// B2111: the honest road, 5 „Streik“: Kolk's people and one's own stand round a barrel at the gate and sing. Somebody has to hold down the lids of the
// town meanwhile. What is decided: streik. Pay them, sing with them, or bring strangers, who empty whatever they find.
import {inYard,yard} from '../waste-firm-places.js'
import {yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}}
const o='kolk',m='mari',h='harri',i='tiiu',t='tootaja',PI=Math.PI,fire={thing:'tynnituli',at:own(-1,11.4)}
const round=[{who:o,at:own(-3,11.6,-PI/2)},{who:m,at:own(-2,13.2,-.5)},{who:h,at:own(.4,13.1,.6)},{who:i,at:own(1.3,11.2,PI/2)}],signs=[{thing:'plakat',at:own(-3.7,13,-.4)},{thing:'plakat',at:own(2.2,12.6,.5)}]
const bins=[[-10.4,11.6],[-10,8],[-6.6,7.6],[6.6,7.8],[10,10.6],[-10.2,-6.6],[-5.4,-7.2],[4.4,-6.8],[9.8,-6.6],[7,12.6]].map(([u,v])=>own(u,v,u<0?PI/2+PI:PI/2))
export const mission={
  id:'streik',side:'prygi',owner:true,friend:60,title:'Streik',line:'Prügimehed laulavad värava ees. Kastid laulavad varsti ka.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:5,people:[1,4],pay:75,with:[t],gentle:true,hour:8,
  bare:yardOpen,folk:some(o,m,h,i),
  steps:[
    {id:'tynn',text:'Värava juures põleb tünn ja keegi laulab',cp:own(1,7,PI),show:[fire,...signs],stand:round,do:[
      {kind:'reach',text:'Mine tünni juurde',at:own(-.9,9),r:3,talk:[{who:o,text:'Streik! Kõik vedajad, terve linn! Ma olen ka! Ma ei tea, kelle vastu, aga ma olen ka!'},{who:m,text:'Ma tõin suppi. Ma ei streigi. Mul on lihtsalt suur pott.',wait:.3}]},
      {kind:'carry',text:'Vii streikijatele supp. Ära loksuta',name:'supp',thing:'supp',n:1,load:.62,gentle:3.9,up:.6,items:[own(7.4,9.4),own(8.2,8.4),own(6.4,8.6),own(7.6,7.6),own(8.8,9.6),own(6.2,9.8)],to:{...own(-.9,9.6),r:3},
        talk:[{who:h,text:'Kus supp, seal ka mina. Ma ei tööta siin. Ma ei tööta üldse.'},{who:t,text:'Vabandust, ülemus. Ma laulan ka. Ainult pool häälega.',wait:.4}],quips:{drop:[{who:m,text:'Supp maas! Pane pott püsti, põhja jäi. Põhi on kõige parem.'}]}}
    ]},
    {id:'kaaned',text:'Kuni nemad laulavad, lähevad linna kastid üle',cp:own(1,5,PI),show:[fire,...signs],stand:round,do:[
      {kind:'blink',look:'kast',text:'Suru kaaned kinni, enne kui linn helistab',verb:'Suru kaas kinni',spots:bins,n:[6,.5],secs:50,wait:3,lost:'Linn helistas. Siis helistas linna ema. Alusta kaantega uuesti.',
        talk:[{who:t,text:'Linn tõi täis kastid meie õue! „Kuna te niikuinii siin seisate,“ ütlesid nad.'},{who:o,text:'Kolme sekka laulame! Üks, kaks, ja... mis laul see oli?',wait:4}],
        quips:{good:[{who:m,text:'Tubli! Istu järgmisele peale, istumine aitab ka.'}],bad:[{who:t,text:'Kajakad helistasid teistele kajakatele!'},{who:i,text:'Siit lendab juba kile välja! Ilus sinine!'}],worse:[{who:t,text:'Linn helistab! Ma ütlen, et sa oled vannis!'}]}}
    ]},
    {id:'laud',text:'Laul sai läbi. Nüüd oodatakse vastust',cp:own(1,6,PI),bring:true,show:[fire,...signs],stand:round,do:[
      {kind:'choose',id:'streik',secs:120,text:'Kolk loeb paberilt: soojad kindad, õiglane palk ja „et keegi küsiks vahel, kuidas läheb“.',options:[{id:'maksa',text:'Maksa ja too kindad. Ja küsi, kuidas läheb'},{id:'ise',text:'Astu ise tünni äärde ja laula kaasa'},{id:'murdjad',text:'Kutsu võõrad mehed bussiga'}],
        talk:[{who:o,text:'Kolm punkti! Neljas oli ka, aga Harri põletas selle tünnis ära.'},{who:t,text:'Mul on ainult üks kinnas. Vasak. Ma ei ütle midagi, ma ainult lehvitan.',wait:.4}]},
      {kind:'carry',when:c=>c.streik==='maksa',text:'Jaga soojad kindad välja',name:'kindad',thing:'kindad',n:[2,.6],items:[own(-4.6,-7.6),own(-3.4,-7.6),own(-2.2,-7.6),own(-5.8,-7.6),own(-1,-7.6),own(-7,-7.6)],to:{...own(-.9,9.4),r:3},
        talk:[{who:m,text:'Vooderdatud! Sees on vill! Inimesed, sees on vill!'},{who:o,text:'Minu omad küsivad nüüd ka villa. Aitäh. Suur aitäh. Väga suur.',wait:1}]},
      {kind:'hold',when:c=>c.streik==='ise',text:'Laula kõik kolm salmi kaasa',secs:24,r:4,n:[1,.2],spots:[own(-.8,9.4),own(-4,9.4),own(2.6,9.6)],
        talk:[{who:h,text:'„Oh kast, sa kast, sa roheline kast...“'},{who:i,text:'„Kes viiks su ära, kes viiks su ära...“',wait:.3},{who:t,text:'„Ei vii su ära, enne kui kindad käes!“ Ülemus, sa laulad kõige valjemini.',wait:.3},{who:o,text:'Tema on ju see, kelle vastu me laulame. Kas keegi teine ka saab sellest aru?',wait:.3}]},
      {kind:'use',when:c=>c.streik==='murdjad',text:'Näita võõrastele, kumb kast on meie oma',name:'kast',thing:'uuskast',verb:'Näita: see siin',n:3,secs:4,spots:[own(-8,8),own(8.4,8.4),own(6.6,-7)],
        talk:[{who:o,text:'Bussitäis võõraid! Nad tühjendavad minu kaste! Mina streigin ju! See on nüüd kahekordne streik!'}],quips:{done0:[{who:t,text:'Nad küsisid, kumb pool kastist on üleval. Ma näitasin.'}],done1:[{who:m,text:'Ma viisin neile ka suppi. Lahjemat. Nad ütlesid aitäh, see tegi veel halvemaks.'}],done2:[{who:i,text:'Üks neist küsis minult teed raudteejaama. Tema ka juba streigib.'}]}}
    ]},
    {id:'ots',text:'Tünn põleb viimast lauda',cp:own(1,6,PI),hour:9,show:[fire],stand:round.map(q=>({...q,when:c=>c.streik!=='murdjad'||q.who===m})),do:[
      {kind:'hold',text:'Seisa natuke tünni ääres',secs:14,r:5,spots:[own(-.6,9)],
        talk:[{who:o,when:c=>c.streik==='maksa',text:'Streik on läbi. Me võitsime. Mina kaotasin, aga ma olin ju ka streigis. Siis ma võitsin.'},{who:o,when:c=>c.streik==='ise',text:'Sa streikisid iseenda vastu ja nõustusid iseendaga. Ma lähen koju pikali.'},{who:m,when:c=>c.streik==='murdjad',text:'Nad läksid ära. Tünn on veel soe. Laul on otsas. Supp ka, muide.'},
          {who:t,when:c=>c.streik!=='murdjad',text:'Esmaspäeval kell kuus olen kohal. Laulu jätan koju. Ühe salmi võtan kaasa.',keep:true},{who:t,when:c=>c.streik==='murdjad',text:'Ma jäin. Ma ei tea, miks. Võib-olla sellepärast, et keegi peab uksi kinni panema.',keep:true}]}
    ]}
  ]
}
