// B2111: the honest road, 6 „Torm“: the wind takes everything that is not tied down. There is time for one place first: the school, proua Asta's yard or one's
// own. What is decided: abi; it is also where one works. The city pays for a storm once more (waste-clean-rules.js jobs).
import {inYard,yard} from '../waste-firm-places.js'
import {at,ground,yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}}
const K=(u,v,a)=>at('kool',u,v,a),Q=(u,v,a)=>at('sadam',u,v,a),m='mari',a='asta',w='villem',o='kolk',t='tootaja',PI=Math.PI,lorry=q=>({id:'auto',type:'BinLorry',...q,color:0x3b7f4a})
const loose=(P,l,things)=>l.map(([u,v],i)=>({...P(u,v),thing:things[i%things.length]}))
const spread=[[-10,-6],[9,-8],[1,-11],[-7,8],[11,5],[-1,10],[-12.4,1],[12.6,-1],[4.4,-5.6],[5,9]],drains=[[-9,2],[9,-1],[0,-10],[-6,9],[7,8]]
const torn=[{who:t,text:'Läks! See oli sinu käes ja nüüd on ta Lätis!'},{who:t,text:'Kui puhang tuleb, siis hoia. Ma ka hoian. Ma hoian sinust kinni.'},{who:t,text:'Lendas! Ilusasti lendas, aga vales suunas!'}],tied=[{who:t,text:'Kinni! Ma tegin sõlme, mida ma ise ka enam lahti ei saa.'},{who:t,text:'Istub autos nagu reisija. Vöö on peal.'},{who:t,text:'Veel üks kodus.'}]
const gusty=(P,extra)=>({kind:'gust',text:'Püüa lahtised asjad kinni ja seo autokasti',n:[7,.5],load:.72,to:{...P(0,1.4),r:3},mid:{...P(0,0),r:15},blow:-1.1,name:'kast',home:'autokasti',quips:{torn,tied},...extra})
const clear=(P,talk,done)=>({kind:'use',text:'Tee kaevud lahti, enne kui vesi sisse tuleb',name:'kaev',thing:'restkaev',verb:'Riisu lehed ära',n:[2,.5],secs:5,spots:drains.map(([u,v])=>P(u,v)),talk,quips:{done0:[{who:t,text:'Glugluglu. Kõige ilusam hääl täna.'}],done1:[done]}})
const yardP=(u,v,a)=>own(u*.74,9.6+v*.36,a)
export const mission={
  id:'torm',side:'prygi',owner:true,friend:50,title:'Torm',line:'Tuul viib kaasa kõik, mis ei ole kinni seotud. Kolk on kinni seotud.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:4,people:[1,4],pay:60,with:[t],hour:16,
  solid:ground('sadam'),bare:yardOpen,folk:some(m,a,w,o),
  steps:[
    {id:'kutse',text:'Taevas on must ja kolm telefoni helisevad',cp:own(1,7,PI),sky:'aike',stand:[{who:o,at:own(4.6,9.6,PI/2+.3)}],do:[
      {kind:'reach',text:'Mine Kolgi juurde',at:own(3,8.4),r:3,talk:[{who:o,text:'Tuul viis mu mütsi! See oli minu tagavaramüts! Teine müts on juba Soomes!'}]},
      {kind:'choose',id:'abi',secs:120,text:'Kolm kohta korraga ja üks auto. Kuhu sa kõigepealt lähed?',options:[{id:'kool',text:'Kooli juurde Lasnamäel. Lapsed on veel sees'},{id:'luik',text:'Proua Asta hoovi. Tal lendab katus'},{id:'oma',text:'Siia. Oma kastid enne, siis teised'}],
        talk:[{who:t,text:'Kool helistas. Asta helistas ka, aga pani kohe toru ära. See on temalt suur appihüüd.'},{who:o,text:'Ma ütleksin: iga mees oma õue. Aga mina olen ka ilma mütsita.',wait:.4}]}
    ]},
    {id:'kool',text:'Koolimaja ees lendab kõik, mis lendab',when:c=>c.abi==='kool',cp:K(0,9,0),bring:true,sky:'aike',cars:[lorry(K(0,4.6,PI/2))],show:[{thing:'koolisilt',at:K(-5,-12.6,0)}],stand:[{who:m,at:K(4.6,5.4,.6)}],do:[
      gusty(K,{items:loose(K,spread,['rohekast','luigekast','silt','rohekast','plakat','rohekast']),talk:[{who:m,text:'Lapsed on aknal! Nad annavad punkte! Viimane kast sai üheksa!'},{who:t,text:'Kuula tuult. Enne puhangut jääb korraks vait. Siis hoia kõigest jõust kinni.',wait:.5}]}),
      clear(K,[{who:m,text:'Kelder on vett täis minemas! Seal on koolisupp! Kolmapäevane!',wait:.3}],{who:m,text:'Vesi läheb! Supp on päästetud! Lapsed on natuke pettunud.'}),
      {kind:'hold',text:'Hinga aknaaluses vaikuses',secs:13,r:5,spots:[K(2.4,6.6)],talk:[{who:m,text:'Kakskümmend last joonistavad sind praegu. Kõrvad tulevad suured, aga süda on õiges kohas.'},{who:t,text:'Linn helistas. Nad küsisid, kust me alustasime. Ma ütlesin: laste juurest. Nad jäid vait.',wait:.4,keep:true}]}
    ]},
    {id:'luik',text:'Proua Asta seisab hoovis ja hoiab katust',when:c=>c.abi==='luik',cp:Q(1,14,0),bring:true,sky:'aike',cars:[lorry(Q(1,11,PI/2))],stand:[{who:a,at:Q(5.6,10.4,.8)},{who:w,at:Q(-5,9.6,-.6)}],do:[
      gusty((u,v)=>Q(u*.8+.6,v*.62+4.4),{to:{...Q(1,7.6),r:3},mid:{...Q(.6,4.4),r:7.6},items:loose((u,v)=>Q(u*.8+.6,v*.62+4.4),spread,['luigekast']),talk:[{who:a,text:'Ma ei kutsunud teid. Ma ainult ei takista. Vasakult lendab veel üks!'},{who:w,text:'Ma istuksin katuse peale, aga siis on katus katki. Proovitud.',wait:.5}]}),
      {kind:'use',text:'Tee kaevud lahti, enne kui valge värv merre jookseb',name:'kaev',thing:'restkaev',verb:'Riisu lehed ära',n:[2,.5],secs:5,spots:[Q(-7,4),Q(7.4,2),Q(-2,-1),Q(10,7),Q(-9.6,8)],talk:[{who:a,text:'Sealt jookseb midagi valget. Ärge küsige. Vihm on täna valge.',wait:.3}],quips:{done0:[{who:w,text:'Ma aitan vaadata.'}],done1:[{who:a,text:'Tänan. Ma ütlen seda üks kord ja väga vaikselt.'}]}},
      {kind:'hold',text:'Seisa Astaga vihmas',secs:13,r:5,spots:[Q(3.4,11.6)],talk:[{who:a,text:'Vihm pesi kastid roheliseks. Need olid kogu aeg rohelised. Teie ei näinud midagi.'},{who:w,text:'Proua nutab. Ei, see on vihm. Ei, see on ikka proua.',wait:.4,keep:true}]}
    ]},
    {id:'oma',text:'Oma kastid sõidavad värava poole',when:c=>c.abi==='oma',cp:own(1,6,PI),bring:true,sky:'aike',cars:[lorry(own(-7,-6.6,PI/2))],stand:[{who:o,at:own(8.6,12.4,.4)}],do:[
      gusty(yardP,{to:{...own(.4,8),r:3},mid:{...own(0,9.6),r:6.6},home:'aia äärde',text:'Püüa oma kastid kinni ja seo aia külge',items:loose(yardP,spread,['rohekast','uuskast']),talk:[{who:o,text:'Hoia! See on sinu kast! Ei, minu! Ei, kellelgi teisel on ka kast!'},{who:t,text:'Telefon heliseb kogu aeg. Kool. Asta. Kool. Ma panin selle kindasse.',wait:.5}]}),
      {kind:'use',text:'Tee oma õue kaevud lahti',name:'kaev',thing:'restkaev',verb:'Riisu lehed ära',n:[2,.5],secs:5,spots:[own(-8,8),own(8.4,8.6),own(5,-7),own(-4,-7),own(10,-6)],talk:[{who:t,text:'Meil on nüüd linna kõige puhtam kaev. Kooli keldris on vist vesi.',wait:.3}],quips:{done0:[{who:t,text:'Glugluglu. Keegi ei kuule seda peale meie.'}],done1:[{who:o,text:'Mina oleksin ka enda omast alustanud. Aga mina ei oleks seda kellelegi öelnud.'}]}},
      {kind:'hold',text:'Vaata, kuidas torm linna poole läheb',secs:13,r:5,spots:[own(2,8.4)],talk:[{who:o,text:'Sinu õu on terve. Tänaval vaadatakse sind. Ära lehvita.'},{who:t,text:'Kool sai hakkama. Koolijuhataja sidus kastid lipsuga kinni. Ma lihtsalt räägin.',wait:.4,keep:true}]}
    ]}
  ]
}
