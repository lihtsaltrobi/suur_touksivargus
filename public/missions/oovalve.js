// B2111: the honest road, 2 „Öövalve“: proua Asta's people climb over the fence of one's own yard, now here, now there, to let the air out of tyres and
// to paint bins white. Then the biggest man in town hangs on the fence by his coat. What is decided: villem. The city pays for a night on
// watch once more (waste-clean-rules.js jobs).
import {inYard,yard} from '../waste-firm-places.js'
import {yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}}
const w='villem',t='tootaja',s='saask',PI=Math.PI,fence={who:w,at:own(9.6,-8.6,PI-.5)}
const targets=[['rohekast',-10,8.6],['rehvid',-5,11.4],['rohekast',4.6,11],['rehvid',10,9.4],['rohekast',-9.6,-7.4],['rehvid',-4.6,-6.4],['rohekast',4,-7],['rehvid',10,-6.4]].map(([thing,u,v])=>({thing,...own(u,v,PI)}))
export const mission={
  id:'oovalve',side:'prygi',owner:true,friend:60,title:'Öövalve',line:'Keegi käib öösiti õues. Rehvid ei lähe ise tühjaks.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:5,people:[1,4],pay:75,with:[t],hour:2,
  bare:yardOpen,folk:some(w,s),
  steps:[
    {id:'valve',text:'Õues on pime ja aed kriuksub',cp:own(1,7.6,PI),show:[{thing:'tynnituli',at:own(-.6,8.8)}],do:[
      {kind:'hold',text:'Võta taskulamp ja soojenda käsi',secs:11,r:4,spots:[own(.6,8.4)],
        talk:[{who:t,text:'Eile olid rehvid tühjad ja üks kast valge. Täna istume meie siin ja nemad ronivad.'},{who:t,text:'Valgust nad ei kannata. Lase näkku ja nad lähevad koju. Nagu mu vend.',wait:.4}]},
      {kind:'guard',text:'Aja sissetungijad valgusega minema',targets,from:[own(-13.6,14),own(13.2,11.6),own(-13.4,-9.4),own(12.4,-9.6)],n:[2,.6],secs:75,most:3,name:'Luige mees',dress:'tuhin',verb:'Lase valgust näkku',
        lost:'Kolm asja sai rikutud ja aia peale jäi silt „Tänan. A.“ Alusta valvet uuesti.',
        talk:[{who:t,text:'Seal! Ei, seal! Neid on kaks ja nad käivad kordamööda. Väga korralikult.',wait:1}],
        quips:{shoo:[{who:t,text:'Jookseb! Ta ütles „vabandust“! Kes ütleb aia peal vabandust?'},{who:t,text:'Üle aia nagu kits. Kitsedel on aia taga oma asjad.'},{who:t,text:'See tervitas mind nimepidi. Me käisime vist ühes koolis.'},{who:t,text:'Ta kaotas pintsli! Valge pintsli! Ma panen selle leitud asjade kasti.'},{who:t,text:'Läks üle aia, aed läks natuke kaasa.'}],bad:[{who:t,text:'Ssss. See oli rehv. Või madu. Ma loodan, et madu.'},{who:t,text:'Kast on valge! Nad teevad seda kiiremini kui maalrid!'}]}}
    ]},
    {id:'aed',text:'Üks ei saanudki üle aia tagasi',cp:own(3,-5.6,0),bring:true,hour:3,stand:[fence],do:[
      {kind:'reach',text:'Mine vaata, kes aia küljes ripub',at:own(8.4,-6.6),r:3,talk:[{who:w,text:'Tere ööd. Mina olen Villem. Mu mantel on aia küljes ja mina olen mantli sees.'}]},
      {kind:'choose',id:'villem',secs:120,text:'Väike Villem on sada kolmkümmend kilo kurba meest. Mis temaga teha?',options:[{id:'tee',text:'Tõsta ta alla ja paku teed'},{id:'politsei',text:'Helista Sääsele. Ta on niikuinii üleval'},{id:'palka',text:'Paku talle tööd. Ja kalosse'}],
        talk:[{who:w,text:'Proua ütles, et ma lasen rehvid tühjaks. Aga ma läksin alati ukse juurde ja koputasin enne.'},{who:w,text:'Mul on jalad märjad. Luigel kalosse ei anta. Kalossid on mustad.',wait:.6}]}
    ]},
    {id:'tee',text:'Villem istub tünni ääres',when:c=>c.villem==='tee',cp:own(1,7,PI),bring:true,hour:3.3,show:[{thing:'tynnituli',at:own(-.6,8.8)}],stand:[{who:w,at:own(-2,10,-.6)}],do:[
      {kind:'use',text:'Vala Villemile teed',name:'tee',thing:'tass',verb:'Vala teed',n:1,secs:5,spots:[own(-.2,10.8)],talk:[{who:w,text:'Kolm suhkrut, kui tohib. Neli, kui keegi ei vaata.'}]},
      {kind:'hold',text:'Kuula, mida Villem räägib',secs:17,r:5,spots:[own(0,8.6)],talk:[{who:w,text:'Proua ei ole paha. Ta kardab, et keegi ütleb talle „ei“ ja tal on siis õhtu vaba.'},{who:w,text:'Ma lähen homme ise politseisse ja räägin. Mulle meeldib rääkida, kui küsitakse.',wait:.3},{who:t,text:'Ta jõi teed kahe sõrmega. Tass elas üle. Ma ei usu oma silmi.',wait:.3}]}
    ]},
    {id:'politsei',text:'Sääsk tuleb ja tal on oma tass kaasas',when:c=>c.villem==='politsei',cp:own(1,7,PI),bring:true,hour:3.5,show:[{thing:'tynnituli',at:own(-.6,8.8)}],stand:[{who:w,at:own(-2,10,-.6)},{who:s,at:own(2.4,11,.4)}],do:[
      {kind:'answer',listen:true,text:'Räägi Sääsele, mis öösel juhtus',most:2,secs:14,lost:'Sääsk uinus püsti. Kui ta ärkas, tuli kõik otsast rääkida.',asks:[
        {who:s,text:'Kell on pool neli. Kas teda peksti või ta on alati nii kurb?',options:[{text:'Ta rippus aia küljes. Meie ainult vaatasime.',ok:true,who:s,say:'Aed on avalik huvi. Kirjutan: aed.'},{text:'Ta on ohtlik!',who:w,say:'Ma ei ole. Küsige ema käest.'},{text:'(Ulata talle tünni ääres koht)',ok:true,wait:true,who:s,say:'Soe tünn. Mul on töö juures ainult soe arvuti.'}]},
        {who:s,text:'Kelle käsk see oli?',options:[{text:'Küsige temalt. Ta vastab.',ok:true,who:w,say:'Proua Asta. Kas ma pidin seda ütlema? Ma juba ütlesin.'},{text:'Vanahärra oma.',who:s,say:'Vanahärra ei käse. Tema palub. Vahe on kotletis.'}]}]},
      {kind:'hold',text:'Vaata, kuidas Villem autosse mahub',secs:10,r:6,spots:[own(1.4,9)],talk:[{who:s,text:'Ta mahub ära, kui ma istme välja võtan. Head ööd. Või hommikut.'},{who:w,text:'Head aega. Rehvipump on aia taga. Palun kasutage.',wait:.2}]}
    ]},
    {id:'palk',text:'Villem küsib, kas kalossid saab kohe',when:c=>c.villem==='palka',cp:own(1,-6,PI),bring:true,hour:3.3,stand:[{who:w,at:own(-2,10.6,0)}],do:[
      {kind:'carry',text:'Too Villemile kuurist kalossid. Number viiskümmend kaks',name:'kalossid',thing:'kalossid',n:1,items:[own(-4.6,-7.6),own(-3.4,-7.6),own(-2.2,-7.6),own(-5.8,-7.6),own(-1,-7.6),own(-7,-7.6)],to:{...own(-2,8.8),r:3},talk:[{who:t,text:'Need kaks on paadid. Ei, need on kalossid. Need olid siin juba enne meid.'}]},
      {kind:'hold',text:'Kuula, mida uus töötaja ütleb',secs:15,r:5,spots:[own(-1,8.2)],talk:[{who:w,text:'Mustad! Ja soojad! Kas ma võin nendega magada?'},{who:w,text:'Homme ma ronin üle proua aia ja ütlen talle, et ma ei tule enam. Koputan enne.',wait:.3},{who:t,text:'Ta tõstis just auto otsa üles, et näha, kas kalossid peavad. Peavad.',wait:.3}]}
    ]}
  ]
}
