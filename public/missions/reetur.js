// B2110: the family's road, 8 „Keegi räägib“: one names whoever one thinks it is, all three are told that the jar lies in the harbour, and one waits in
// the dark to see who comes. What is decided: nimi, saatus, lopp. oige and tegi (who it really was) come from the server once a name was said. The end is
// read by what follows: familyEnd() of waste-family-rules.js.
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const A=(u,v,a)=>at('terrass',u,v,a),Q=(u,w,a)=>at('sadam',u,w,a),v='vanahaerra',l='leida',k='kenno',o='kolk',t='tootaja',s='saask',PI=Math.PI
const is=who=>c=>c.tegi===who,wrong=c=>c.oige==='ei'&&c.nimi!=='keegi',right=c=>c.oige==='jah',stays=who=>c=>c.tegi!==who||c.saatus==='andeks'
const way=[Q(-7,14),Q(-6,6),Q(.6,1.4),Q(2.6,-3.6)],hides=[{...Q(-4,-4.9),name:'konteineri nurga taga'},{...Q(1.2,-9.6),name:'kahe konteineri vahel'},{...Q(5.8,-10.6),name:'kastide taga'},{...Q(9.4,-8),name:'laterna taga'}]
const lies={kenno:{odd:[{who:k,text:'Kes seal on? Mul on onu! Kaks onu!'}],digs:[{who:k,text:'Purk, purk, purk. Ema, ma helistan tagasi.'}],gone:[{who:k,text:'Siin ei ole purki. Ma vaatan veel korra.'}],fall:[{who:k,text:'Ai! Ma ei otsinud midagi! Ma pesitsen siin!'}]},
  kolk:{odd:[{who:o,text:'Kes seal? Ma jalutan. Inimene tohib jalutada.'}],digs:[{who:o,text:'Purk papi sees. Kes paneb raha pappi? Mina paneks kotti.'}],gone:[{who:o,text:'Ei ole siin. Kolmas kott on jälle tühi.'}],fall:[{who:o,text:'Oi! Ma kontrollin ainult pappi! Papp on korras!'}]},
  tootaja:{odd:[{who:t,text:'Halloo? Ma olen siin tööasjus. Mul on kinnas.'}],digs:[{who:t,text:'Papp on papp. Aga siin peaks purk olema.'}],gone:[{who:t,text:'Purki ei ole. Vaatan teiselt poolt ka.'}],fall:[{who:t,text:'Ülemus! Ma. Ee. Ma tegin ületunde.'}]}}
const trap=who=>({kind:'ambush',when:is(who),text:'Varitse kastihoovis',who,range:14,hides,way,lost:'Ta nägi sind ja läks koju. Homme tuleb ta uuesti, purk ei anna talle rahu.',
  talk:[{who:l,text:'Mina istun autos ja ma ei maga. Ma ainult puhkan silmi. Mine peitu.',wait:.4},{who:l,when:wrong,text:'Kui sa eksisid, siis saad sa seda varsti teada. Meie kõik saame.',wait:3}],quips:lies[who]})
const names={kenno:'Kenno',kolk:'Kolk',tootaja:'Sinu töötaja'}
export const mission={
  id:'reetur',side:'prygi',owner:true,friend:70,title:'Keegi räägib',line:'Kolm inimest, üks purk ja üks öö. Hommikuks on üks tool tühi.',
  start:{...A(-.4,4.6,0),label:'Söökla Kolmas Kotlet, tagumine laud'},minutes:8,people:[1,4],pay:120,gentle:true,
  solid:ground('terrass','sadam'),folk:some(v,l,k,o,s),
  steps:[
    {id:'laud',text:'Leida ootab üksi',cp:A(-.6,3.6,0),hour:21,stand:[{who:l,at:A(-3.3,-1.5,-PI/2),sit:true},{who:v,at:A(-.2,-2.1,PI)}],do:[
      {kind:'reach',text:'Mine laua juurde',at:A(-.7,.4),r:3,talk:[{who:l,text:'Ma saatsin teised koju. Nüüd räägime ausalt. Kes helistab Sääsele?'},{who:v,text:'Mõtle, kelle jutt tagasi tuli. Ära mõtle, kes sulle ei meeldi. Need on eri asjad.',wait:.5}]},
      {kind:'choose',id:'nimi',secs:180,text:'Kelle nime sa ütled? Kui eksid, siis kaotad inimese, kes ei olnud midagi teinud.',options:[{id:'kenno',text:'Kenno'},{id:'kolk',text:'Kolk'},{id:'tootaja',text:'Minu töötaja'},{id:'keegi',text:'Ma ei ütle kellegi nime'}],
        talk:[{who:l,when:c=>c.kahtlus==='koik',text:'Lauas karjusid sa kõigi peale. Nüüd räägi vaikselt.'}]},
      {kind:'hold',text:'Pange lõks valmis',secs:15,r:5,spots:[A(-1,1.4)],
        talk:[{who:l,when:c=>c.nimi==='kenno',text:'Minu Kenno. Hea küll. Ma tahan seda oma silmaga näha.'},{who:l,when:c=>c.nimi==='kolk',text:'Kolk. Ma helistasin talle. Ta ei öelnud midagi. Ta köhis.'},{who:l,when:c=>c.nimi==='tootaja',text:'Su oma inimene. See teeb haiget, kui on tõsi. Ja rohkem, kui ei ole.'},{who:l,when:c=>c.nimi==='keegi',text:'Ei ütle. Siis las öö ütleb.'},
          {who:v,text:'Ütlesin kõigile kolmele sama jutu: purk on sadamas, papihunniku sees.',wait:.3},{who:v,text:'Kes ei räägi, see magab. Kes räägib, see tuleb vaatama, kas on, millest rääkida.',keep:true}]}
    ]},
    {id:'sadam',text:'Kastihoovis on pime',cp:Q(-3,-3.4,PI),bring:true,hour:2,show:[{thing:'papp',at:Q(2.6,-5.2)}],do:[trap('kenno'),trap('kolk'),trap('tootaja')]},
    {id:'papp',text:'Papihunnikus istub keegi, keda sa tunned',cp:Q(1,3,0),hour:2.5,show:[{thing:'papp',at:Q(2.6,-5.2)}],stand:[...[k,o,t].map(who=>({who,at:Q(1.8,-3.2,PI),when:is(who)})),{who:l,at:Q(-2,-2.6,PI-.6)}],do:[
      {kind:'reach',text:'Mine papihunniku juurde',at:Q(1.2,-.6),r:3,
        talk:[{who:l,when:right,text:'Sul oli õigus. Ma lootsin, et ei ole.'},...[k,o,t].map(who=>({who:l,when:c=>wrong(c)&&c.nimi===who,text:names[who]+' istub praegu kodus ja ei saa aru, miks sina teda enam ei tereta.'})),{who:l,when:c=>c.nimi==='keegi',text:'Sa ei öelnud nime. Nüüd ei pea ka.'},
          {who:k,when:is(k),text:'Ta ei karjunud mu peale! Ta küsis, kuidas mul läheb! Keegi ei küsi seda!',wait:.4},{who:k,when:is(k),text:'Ma rääkisin talle kookidest. Ülejäänu tuli kogemata kaasa.',wait:.4},
          {who:o,when:is(o),text:'Kakskümmend aastat võeti minult üks kott. Ma võtsin lihtsalt midagi vastu.',wait:.4},{who:o,when:is(o),text:'Ja ta kiitis mu saia. Te ei ole seda kordagi kiitnud.',wait:.4},
          {who:t,when:is(t),text:'Ma tahtsin tavalist prügi, ülemus. Sellist, mis ainult haiseb.',wait:.4},{who:t,when:is(t),text:'Ma mõtlesin, et kui keegi teab, siis sa jõuad sealt tagasi.',wait:.4}]},
      {kind:'choose',id:'saatus',secs:180,text:'Mis edasi saab? Leida vaatab sind. Kohv sinu käes on ammu külm.',options:[{id:'andeks',text:'Anna andeks. Ta räägib Sääsele edaspidi ainult ilmast'},{id:'laev',text:'Anna talle laevapilet. Ühes suunas'},{id:'saask',text:'Vii ta ise Sääse juurde ja räägi ausalt, mis tema tegi'}]},
      {kind:'hold',text:'Oota, kuni ta püsti tõuseb',secs:12,r:5,spots:[Q(.6,.6)],
        talk:[{who:l,when:c=>c.saatus==='andeks',text:'Andeks. No vaat. Kolmkümmend aastat ja keegi ei tulnud selle peale.'},{who:l,when:c=>c.saatus==='laev'&&c.tegi===k,text:'Ma pakin talle võileivad kaasa. Ja ma ei nuta, siin on lihtsalt tuuline.'},{who:l,when:c=>c.saatus==='laev'&&c.tegi!==k,text:'Laev läheb kell seitse. Ta jõuab veel kohvrit osta, ma tean üht poodi.'},{who:l,when:c=>c.saatus==='saask',text:'Sääse juurde. Selle kohvi joome siis kõik koos ära.'}]}
    ]},
    {id:'hommik',text:'Tagumises lauas on hommik',cp:A(-.6,3.6,0),bring:true,hour:8,stand:[{who:v,at:A(-.2,-2.1,PI)},{who:l,at:A(-3.3,-1.5,-PI/2),sit:true},{who:k,at:A(2.7,.9,PI-.5),when:stays(k)},{who:o,at:A(3.9,-1.2,PI/2+.5),when:stays(o)}],do:[
      {kind:'reach',text:'Mine tagumise laua juurde',at:A(-.7,.4),r:3,talk:[{who:v,text:'Nüüd on vaikne. Keegi ei räägi. Kuuled? Isegi kotlet särtsub tasem.'},{who:v,text:'Tool on tühi. Otsusta ära, kes seal istub. Mina lähen mulda.',wait:.5},{who:l,text:'Daaliaid istutama. Ta peab silmas daaliaid.',wait:.3}]},
      {kind:'choose',id:'lopp',secs:180,text:'Kes jääb tagumisse lauda?',options:[{id:'ise',text:'Mina. Kotlet, kartul, hapukapsas'},{id:'kenno',text:'Kenno. Aga pagariäri peab olema päris',when:stays(k)},{id:'jagas',text:'Mitte keegi üksi. Laud jääb kõigile'},{id:'valja',text:'Pane võtmed lauale ja mine uksest välja'}]},
      {kind:'use',when:c=>c.lopp==='ise',text:'Istu tagumisse lauda',name:'tool',thing:'taldrik',verb:'Istu ja söö',n:1,secs:6,spots:[A(-1.9,-.6)],talk:[{who:v,text:'Homme sama kell. Ja ülehomme. Seda nimetatakse võimuks.'}]},
      {kind:'use',when:c=>c.lopp==='kenno',text:'Anna Kennole põll',name:'põll',thing:'saiad',verb:'Võta esimene sai',n:1,secs:5,spots:[A(1.8,1.6)],talk:[{who:k,text:'Päris pagariäri! Päris jahuga! Ma pean ema kallistama!'},{who:l,text:'Mu ülikond. Mu jahune, loll, tubli poiss.',wait:.4}]},
      {kind:'use',when:c=>c.lopp==='jagas',text:'Lõika kotlet neljaks',name:'kotlet',thing:'taldrik',verb:'Jaga kotlet',n:1,secs:5,spots:[A(-1.9,-.6)],talk:[{who:l,text:'Neli tükki. Mina võtan suurema. Kõik on võrdsed, aga mina olen vanem.'}]},
      {kind:'reach',when:c=>c.lopp==='valja',text:'Pane võtmed lauale ja mine tänavale',at:A(0,8),r:3,talk:[{who:v,text:'Uksest. Me oleme alati aknast läinud. Mul tuleb seda harjutada.'}]},
      {kind:'hold',text:'Seisa hetk ukse ees',secs:14,r:7,spots:[A(-.6,5.4)],
        talk:[{who:l,when:c=>wrong(c),text:'Sa pead veel kellegi ees vabandama. Tee seda enne lõunat, siis on inimene leebem.'},{who:l,when:c=>right(c)&&c.lopp!=='valja',text:'Sa kuulasid, enne kui ütlesid. Selle pärast ongi sul veel sõpru.'},{who:s,when:c=>c.lopp==='valja',text:'Head hommikut. Ma ei küsi täna midagi. Kohv on siin, tass on seal.'},{who:l,when:c=>c.lopp!=='valja',text:'Ja nüüd kõigile magustoitu. Kes jõudis lõpuni, see saab.',keep:true}]}
    ]}
  ]
}
