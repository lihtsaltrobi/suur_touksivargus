// B2111: the honest road, 4 „Sääse plaan“: a dahlia with a microphone goes to the back table of the canteen, one keeps Vanahärra talking so that
// he forgets to sniff it, and Kenno runs after one with a hat. Then it is Sääsk's paper and one's own pen. What is decided: aeg.
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const A=(u,v,a)=>at('terrass',u,v,a),P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),v='vanahaerra',l='leida',k='kenno',s='saask',t='tootaja',PI=Math.PI
const beige=(x,z,a)=>({id:'saask',type:'Car',...P(x,z,a),color:0xd8c3a0}),crew=[{who:v,at:A(-1.9,-2.35,PI),sit:true},{who:l,at:A(-3.3,-1.5,-PI/2),sit:true},{who:k,at:A(3.3,.9,PI-.5)}]
const far=P(7397,464,-.4)
export const mission={
  id:'plaan',side:'prygi',owner:true,friend:65,title:'Sääse plaan',line:'Lill, mikrofon ja kotlet. Üks neist ei tohi köhida.',
  start:{...P(7415,499,-1.6),label:'Söökla Kolmas Kotlet, parkla'},minutes:7,people:[1,4],pay:100,with:[t],
  solid:ground('terrass'),folk:some(v,l,k,s),
  steps:[
    {id:'lill',text:'Sääsk ootab autos ja tal on daalia süles',cp:P(7413.4,499,-1.6),hour:18,cars:[beige(7411,505,.3)],stand:[{who:s,at:P(7413.4,503.4,.5)},...crew],do:[
      {kind:'reach',text:'Mine Sääse juurde',at:P(7414,501.4),r:3,talk:[{who:s,text:'Tere. Daalia. Mikrofon on kolmanda õielehe taga. Kastke teda, aga mitte päriselt.'},{who:s,text:'Kaheksa aastat ma ootan, et Leopold ütleks ühe lause, mis ei ole kotleti kohta.',wait:.3}]},
      {kind:'carry',text:'Vii daalia tagumise laua äärde. Ära loksuta',name:'daalia',thing:'daalia',n:1,load:.7,gentle:3.9,up:.6,items:[P(7416.4,502),P(7416.8,504),P(7416.8,500),P(7418,502),P(7418,504),P(7418,500)],to:{...A(.7,.6),r:3},
        talk:[{who:s,text:'Kui ta kõrva juures vilistab, siis see on normaalne. Vist.',wait:.3},{who:t,text:'Sa kannad lille nagu pommi. Kanna nagu lille. Nagu lille, mis on pomm.',wait:.5}],
        quips:{drop:[{who:s,text:'Ma kuulsin praegu põrandat. Väga selgelt. Tõstke ta üles.'},{who:t,text:'Üks õieleht läks. Loodame, et mitte kolmas.'}]}}
    ]},
    {id:'laud',text:'Lill on laual ja kõik vaatavad seda',cp:A(.4,3.4,0),hour:18.3,cars:[beige(7411,505,.3)],show:[{thing:'daalia',at:A(.7,-1.1)}],stand:crew,do:[
      {kind:'answer',listen:true,text:'Hoia Vanahärra jutus, kuni ta räägib rahast',most:2,secs:14,lost:'Vanahärra nuusutas lille ja lill vilistas. Leida viis ta õue. Alusta uuest potist.',asks:[
        {who:v,text:'Daalia. Mulle. Kelle matused on?',options:[{text:'Aitäh, et te mulle kunagi lõunat pakkusite.',ok:true,who:v,say:'Tänulikkus. Kenno, vaata. Nii see käib.'},{text:'Lill on lihtsalt lill.',who:v,say:'Keegi ei ole mulle kunagi „lihtsalt“ lille toonud.'},{text:'Teie omad matab lumi varsti kinni.',ok:true,who:v,say:'Tõsi. Ma räägin nendega igal hommikul. Nemad ei räägi vastu.'}]},
        {who:l,text:'Miks see lill sumiseb?',options:[{text:'Mesilane.',ok:true,who:l,say:'Detsembris. Vapper mesilane.'},{text:'Ta räägib Sääsega.',who:k,say:'Hahaa! Ta tegi nalja! Ema, ta tegi nalja. Ema?'},{text:'(Aevasta väga kõvasti)',ok:true,wait:true,who:l,say:'Terviseks. Võta salatit, see tapab bakterid.'}]},
        {who:v,text:'Sa oled nüüd linna mees. Kas linn maksab õigel ajal?',options:[{text:'Maksab. Kas teie maksate linnale ka?',ok:true,who:v,say:'Mina? Ma maksan kolmele inimesele linnas. Iga kuu. Ümbrikus. Kotletiga.'},{text:'Seda ma ei tohi öelda.',who:v,say:'Siis ei ütle mina ka midagi. Söö.'}]}]},
      {kind:'use',text:'Vabanda ja võta lill kaasa, enne kui see uuesti sumiseb',name:'lill',thing:'daalia',verb:'Võta lill',n:1,secs:3,spots:[A(.9,.4)],talk:[{who:v,text:'Sa võtad lille tagasi? See on ebaviisakas. Ja see on huvitav.'}]}
    ]},
    {id:'kybar',text:'Kenno tuleb järele. Tal on midagi käes',cp:P(7404,499,-.4),hour:18.6,cars:[beige(7395,459,-.4)],stand:crew.slice(0,2),do:[
      {kind:'escape',text:'Kõnni kiiresti Sääse auto juurde. Või jookse',name:'Kenno',who:[k],from:P(7431,496),n:1,speed:4.8,to:{...P(7397,464),r:4},
        talk:[{who:t,text:'Ta jookseb! Kas ta kuulis? Ta kuulis! Jookse, aga jookse loomulikult!'},{who:k,text:'Oota! Sa unustasid mütsi! Ema ütles, et sa külmetad ära!',wait:.6},{who:k,text:'See on kootud! Ema kudus! Seal on tutt!',wait:3}]}
    ]},
    {id:'allkiri',text:'Sääsel on lint, paber ja sinu pastakas',cp:P(7398.6,466,-.4),hour:19,cars:[beige(7395,459,-.4)],stand:[{who:s,at:P(7395.4,463.6,PI-.6)}],do:[
      {kind:'choose',id:'aeg',secs:120,text:'Lindil on kõik olemas: ümbrikud, kolm nime ja kotlet. Millal ja kelle Sääsk ära viib, sõltub sinust.',options:[{id:'koik',text:'Täna. Kõik, kes laua ääres istuvad'},{id:'hoiata',text:'Homme. Ja täna öösel ma helistan Leidale'},{id:'kenno',text:'Täna. Aga Kenno ei teadnud midagi'}],
        talk:[{who:s,text:'Kolm nime linnavalitsusest. Ma teadsin kahte. Kolmas on see, kes mulle kohvi tellib.'},{who:s,text:'Ma ei suru peale. Ma vaikin ja vaatan. See mõjub tavaliselt paremini.',wait:.4}]},
      {kind:'use',when:c=>c.aeg==='koik',text:'Kirjuta kolm korda alla',name:'paber',thing:'paberid',verb:'Kirjuta alla',n:3,secs:3,spots:[P(7398.6,461.4),P(7399.6,463),P(7397.8,460)],talk:[{who:s,text:'Siia. Ja siia. Ja siia, see on parkimise eest.'}]},
      {kind:'hold',when:c=>c.aeg==='hoiata',text:'Helista Leidale. Sääsk vaatab teises suunas',secs:15,r:4,spots:[P(7400.4,463.4)],talk:[{who:l,text:'Ma kuulsin seda lille. Ma olen kuuskümmend aastat lilli kuulanud, need ei sumise.'},{who:l,text:'Üks öö. Aitäh. Ma pesen nõud ära ja me tuleme ise. Mustade nõudega vangi ei minda.',wait:.3}]},
      {kind:'use',when:c=>c.aeg==='kenno',text:'Võta Kenno leht kaustast välja',name:'leht',thing:'paberid',verb:'Võta leht välja',n:1,secs:5,spots:[P(7399.6,463)],talk:[{who:s,text:'Ma lähen nüüd nelikümmend sekundit kohvi segama. Paberid lendavad vahel ise.'}]},
      {kind:'hold',text:'Oota, kuni Sääsk kausta kinni paneb',secs:14,r:5,spots:[P(7398.6,465)],
        talk:[{who:s,when:c=>c.aeg==='koik',text:'Nii. Kaheksa kausta. Homme on mul esimene vaba päev. Ma ei tea, mis need on.'},{who:s,when:c=>c.aeg==='hoiata',text:'Te rääkisite telefoniga. Ma ei kuulnud. Mul oli lill kõrvas.'},{who:s,when:c=>c.aeg==='kenno',text:'Seitse lehte. Oli kaheksa. Ma ei ole kunagi osanud lugeda.'},
          {who:t,when:c=>c.aeg==='koik',text:'Kõik ühe õhtuga. Müts jäi sulle. Ta kudus selle sulle, tead.',keep:true},{who:t,when:c=>c.aeg!=='koik',text:'Vanahärra läheb. Kes kotlette praeb? Ma küsin ainult lõuna pärast.',keep:true}]}
    ]}
  ]
}
