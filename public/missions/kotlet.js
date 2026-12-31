// B2109: the waste firm's story, 2 „Kotlet, kartul, hapukapsas“ (docs/waste-story.md): lunch at the back table, a night round with one stop
// that is on no map, and a cup in the yard in the morning. What is decided: peatus.
import {inYard,yard} from '../waste-firm-places.js'
import {at,ground,yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}},P=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const v='vanahaerra',t='tootaja',s='saask',k='kenno',Q=(u,w,a)=>at('sadam',u,w,a)
const stops=[P(1500.5,-389.8),P(1331.5,-387.6),P(1259.8,-551.2),P(1372.2,-593.2),P(1369.1,-704.3),P(1292.7,-953.9)]
// Their bins on the pavement to the right.
const bins=[P(1499.2,-392.3,-2.67),P(1334.2,-388.6,1.92),P(1258.8,-553.9,-2.81),P(1373.3,-590.6,.39),P(1371.9,-705,1.79),P(1294.7,-954.6,1.93)]
const lorry={id:'auto',type:'BinLorry',...P(1748.9,-476.8,1.88),color:0x3b7f4a}
export const mission={
  id:'kotlet',side:'prygi',owner:true,friend:70,title:'Kotlet, kartul, hapukapsas',line:'Vanahärra kutsub lõunale. Ta ei küsi külmkapi kohta. See ongi halb.',
  start:{...at('terrass',-.4,4.6,0),label:'Söökla Kolmas Kotlet, Peterburi tee'},minutes:10,people:[1,4],pay:125,with:[t],gentle:true,
  solid:ground('terrass','sadam'),bare:yardOpen,folk:some(v,s,k),
  steps:[
    {id:'laud',text:'Vanahärra ootab tagumises lauas',cp:at('terrass',-.6,3.6,0),hour:13,
      stand:[{who:v,at:at('terrass',-1.9,-2.35,Math.PI),sit:true},{who:k,at:at('terrass',3.7,1.6,2.2)}],do:[
      {kind:'reach',text:'Mine tagumise laua juurde',at:at('terrass',-.7,.4),r:3,talk:[{who:k,text:'Onu ootab. Ära istu enne, kui ta noogutab. Ära nooguta vastu.'},{who:v,text:'Istu.',wait:1}]},
      {kind:'answer',listen:true,text:'Räägi Vanahärraga lõuna ajal',most:2,secs:12,lost:'Vanahärra pani kahvli käest. Kokk lülitas raadio välja. Alusta lõunat uuesti.',asks:[
        {who:v,text:'Kotlet. Kartul. Hapukapsas. Nelikümmend aastat sama laud. Inimene peab teadma, mis teda ootab.',options:[{text:'(Ole vait ja söö)',ok:true,wait:true,who:v,say:'Hea. Enamik räägib siin kohas.'},{text:'Kas magustoitu ka on?',ok:true,who:v,say:'On. Neile, kes jõuavad lõpuni.'},{text:'Minu hapukapsas oli kahekümnestes.',who:v,say:'Sellest me lauas ei räägi.'}]},
        {who:v,text:'Daaliad tuleb enne külma üles võtta. Mis mulda jääb, see läheb mädanema. Või leitakse üles.',options:[{text:'Kui sügavalt neid hoida?',ok:true,who:v,say:'Sügavamal, kui koer viitsib kaevata.'},{text:'(Ole vait)',ok:true,wait:true,who:v,say:'Jah. Just nii daaliad kasvavadki. Vaikuses.'},{text:'Me räägime vist kapist?',who:v,say:'Meie räägime daaliatest.'}]},
        {who:v,text:'Eile matsin vana sõbra. Nutsin. Kena mees oli, ainult rääkis palju.',options:[{text:'Tunnen kaasa.',ok:true,who:v,say:'Aitäh. Sina oled kasvatatud inimene.'},{text:'(Ole vait)',ok:true,wait:true,who:v,say:'Tema oleks praegu midagi öelnud.'},{text:'Mis temaga juhtus?',who:v,say:'Ta küsis.'}]},
        {who:v,text:'Kolm suurt maja vajavad prügivedajat. Ma räägin nendega. Sina teed öösel ühe peatuse, mida kaardil ei ole.',options:[{text:'Ma sõidan ringi ära ja vaatan.',ok:true,who:v,say:'Vaata teed. Mitte kaste.'},{text:'(Noogutan)',ok:true,wait:true,who:v,say:'Kotlet jahtub. Söö.'}]}],
        talk:[{who:v,text:'Tule lähemale. Ma ei räägi kõvasti, ma räägin ühe korra.'}]},
      {kind:'use',text:'Vii taldrik köögiluugi juurde',name:'taldrik',thing:'taldrik',verb:'Pane taldrik letile',n:1,secs:2,spots:[at('terrass',2.7,-2)],talk:[{who:k,text:'Ta naeratas! Või oli see nurk. Mina lähen helistan emale.'},{who:t,text:'Ta ei küsinud kapi kohta midagi. Seda ma kardangi.',wait:1}]}
    ]},
    {id:'ring',text:'Öine ring: kuus peatust ja üks veel',cp:P(1746,-479.6,.4),bring:true,hour:2,cars:[lorry],
      show:bins.map(at=>({thing:'kastid',at})),do:[
      {kind:'hold',text:'Sõida öine ring. Peatu kasti juures, töötaja tõstab',name:'peatus',ride:'BinLorry',r:10,secs:5,n:6,spots:stops,
        talk:[{who:t,text:'Kell kaks öösel. Ainult meie ja kajakad. Kajakatel on ka graafik.'},{who:t,text:'Kaardil on kuus peatust. Lehel on seitse. Seitsmenda juures on joonistatud lill.',wait:2},{who:t,text:'Daalia.',wait:.5}],
        quips:{done0:[{who:t,text:'Laeva tänav tehtud. Keegi viskas ära terve klaveri. Klahv korraga.'}],done1:[{who:t,text:'Tühi. Järgmine. Mu selg tahab ka lepingut.'}],done2:[{who:t,text:'Siin elab keegi, kes sööb ainult kilu. Lugupidamisega.'}],done3:[{who:t,text:'Valge auto seisab nurgal. Sees keegi joob. Tassist.'}],done4:[{who:t,text:'Kaks jõulukuuske. Ühel on ehted veel küljes.'}],done5:[{who:t,text:'Kuues. Siit edasi on ainult sadam ja sinu südametunnistus.'}]}}
    ]},
    {id:'seitsmes',text:'Seitsmes peatus ootab sadamas',cp:P(1289,-951.5,.4),hour:2,cars:[{...lorry,...P(1292.7,-953.9,.37)}],do:[
      {kind:'reach',text:'Sõida viimase kasti juurde',at:P(1292.7,-953.9),r:30},
      {kind:'choose',id:'peatus',secs:60,text:'Seitsmes peatus on sadama kastihoov. Kaardil seda ei ole.',options:[{id:'tee',text:'Tee peatus ära, midagi küsimata'},{id:'mooda',text:'Sõida mööda'},{id:'vaata',text:'Mine kohale ja vaata kasti'}],
        talk:[{who:t,text:'Lill lehel. Kolm lepingut laual. Sina oled ülemus.'}]}
    ]},
    {id:'sadam',text:'Kastihoov sadamas',cp:Q(1,8,0),hour:2,when:c=>c.peatus!=='mooda',cars:[{...lorry,...P(1292.7,-953.9,.37)}],do:[
      {kind:'reach',text:'Sõida kastihoovi',at:Q(-7,7),r:10,talk:[{who:t,text:'Tuled on põlemas, inimesi ei ole. Kõige hullem sort töökoht.',wait:3}]},
      {kind:'carry',text:'Tõsta kastid auto juurde',name:'kast',thing:'kast7',n:[3,.6],items:[Q(4.4,-6.9),Q(5.4,-6.9),Q(6.4,-7.1),Q(3.4,-6.6),Q(7.4,-7),Q(2.6,-6.9)],to:{...Q(-3,3.5),r:3},
        talk:[{who:t,text:'Kuule. See kast on liiga kerge. Prügi ei ole kunagi kerge.'},{who:t,text:'Kas sees on õhk? Kallis õhk?',wait:4}]},
      {kind:'use',when:c=>c.peatus==='vaata',text:'Vaata, mis kastides on',name:'kast',thing:'prillid',verb:'Tee kast lahti',n:1,secs:4,spots:[Q(-3,1)],
        talk:[{who:t,text:'Tasakesi. Teip tuleb pärast sama pidi tagasi.'}]},
      {kind:'use',text:'Täida ringi leht ja lase auto seisma',name:'ringi leht',thing:'ringileht',verb:'Kirjuta ringi leht täis',n:1,r:7,secs:4,spots:[Q(-1,6)],
        talk:[{who:t,when:c=>c.peatus==='vaata',text:'Päikeseprillid. Tuhat paari. Detsembris.'},{who:t,when:c=>c.peatus==='vaata',text:'Kas me oleme maffia või optika?',wait:1},{who:t,when:c=>c.peatus==='tee',text:'Me ei küsinud. Me ei tea. Mulle meeldib, kui ma midagi ei tea.'}]}
    ]},
    {id:'tagasi',text:'Öine ring saab otsa',cp:P(1289,-951.5,.4),hour:2,when:c=>c.peatus==='mooda',cars:[{...lorry,...P(1292.7,-953.9,.37)}],do:[
      {kind:'reach',text:'Sõida sadamast mööda, tagasi linna poole',at:P(1365.9,-703.6),r:14,talk:[{who:t,text:'Mööda. Ma ei vaata sinna. Ma vaatan väga kõvasti otse.'},{who:t,text:'Kellelgi jäi praegu lõuna pooleli.',wait:3}]},
      {kind:'use',text:'Täida ringi leht ja lase auto seisma',name:'ringi leht',thing:'ringileht',verb:'Kirjuta ringi leht täis',n:1,r:8,secs:4,spots:[P(1371.4,-703.6)],talk:[{who:t,text:'Kirjuta kuus. Kuus on ilus aus arv.'}]}
    ]},
    {id:'hommik',text:'Hommikul seisab õues keegi oma tassiga',cp:own(1,8,Math.PI),bring:true,hour:8,stand:[{who:s,at:own(4.4,12.4,.9)}],do:[
      {kind:'answer',listen:true,text:'Vasta uurija Sääsele',most:3,lost:'Sääsk naeratas, valas juurde ja alustas otsast.',asks:[
        {who:s,text:'Ilus öö oli. Seitse peatust, eks? Või kuus?',options:[{text:'Kuus. Kõik on lehel.',ok:true,who:s,say:'Lehel on kuus. Ma usun lehti. Inimesi loen ma ise.'},{text:'Seitse. Üks oli lillega.',ok:true,who:s,say:'Lillega. Seda ei ole mulle veel keegi nii ilusti öelnud.'},{text:'(Ole vait)',ok:true,who:s,say:'Kajakad räägivad rohkem. Aga vähem huvitavalt.'}]},
        {who:s,text:'Kas päikeseprille kantakse teie arvates ka detsembris?',options:[{text:'Lumi on ere.',ok:true,who:s,say:'Tuhat inimest vaatavad korraga lund. Kena pilt.'},{text:'Kohv jahtub teil ära.',ok:true,who:s,say:'Ei jahtu. See on väga hea tass.'}]}],
        talk:[{who:t,text:'Ta seisab siin kella kuuest. Ta tõi oma tassi. Ta ei küsinud isegi suhkrut.'}]},
      {kind:'hold',text:'Vaata, kuidas ta läheb',secs:8,r:6,spots:[own(1,8)],talk:[{who:s,text:'Ma tulen vahel läbi. Lihtsalt kohvi jooma. Head tööpäeva.'},{who:t,text:'Ta võttis tassi kaasa. See tähendab, et ta tuleb tagasi.',keep:true}]}
    ]}
  ]
}
