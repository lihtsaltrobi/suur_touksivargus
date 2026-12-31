// B2110: the family's road, 6 „Lepe“: the white family comes to the table, the town is divided over potato salad, Kenno says one word too many, and
// the way home is long. What is decided: teab3 (whom one tells what), jagu (how the town is divided).
import {inYard,yard} from '../waste-firm-places.js'
import {at,ground,yardOpen} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}},P=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const A=(u,v,a)=>at('terrass',u,v,a),v='vanahaerra',l='leida',k='kenno',o='kolk',a='asta',w='villem',s='saask',t='tootaja',PI=Math.PI
const lorry={id:'auto',type:'BinLorry',...P(7421,509,.3),color:0x3b7f4a},leak=c=>c.leke==='jah'
const sit=[{who:v,at:A(-1.9,-2.35,PI),sit:true},{who:l,at:A(-3.3,-1.5,-PI/2),sit:true},{who:a,at:A(-1.9,-.62,0),sit:true},{who:k,at:A(2.7,.9,PI-.5)},{who:o,at:A(3.9,-1.2,PI/2+.5)}],guests=[...sit,{who:w,at:A(-3.8,1.7,-.5)}]
const from=[P(7435,541,.2),P(7432,546,.2),P(7461,531,1.2),P(7469,529,1.2),P(7478,526,1.2),P(7486,523,1.2)]
const after=(when,n)=>({kind:'chase',when,text:'Vii kõik prügiautoga oma õue. Luige autod tahavad „ainult rääkida“',ride:'BinLorry',from,n,name:'Luige auto',car:'Car',color:0xf4f6f8,speed:14.5,through:true,to:{...own(1,9),r:13},crates:[7,1.4],most:4,who:[w,a],
  lost:'Villem palus nii viisakalt, et sa jäid seisma ja jõid temaga teed. Alusta uuesti.',
  talk:[{who:t,text:'Kõik on peal! Kenno istub taga. Prügi sees. Ta ütles, et see on tema koht.'},{who:t,text:'Viska kaste maha, kui nad lähedale jõuavad. Villem korjab kõik üles. Ta on korralik.',wait:3},{who:k,text:'Ma ütlesin ainult ühe sõna! Üks sõna! Ma ei teadnud, et ta selle mehega abielus oli!',wait:8}],
  quips:{drop:[{who:t,text:'Kast läks! Pudelid. Head pudelid.'},{who:t,text:'Tugitool läks ka. Proua Linda, anna andeks.'}],box:[{who:w,text:'Oi. Inimesed kaotavad asju. Ma korjan üles.'},{who:w,text:'Siin on terve komplekt taldrikuid! Üks hetk!'}],ask:[{who:w,text:'Vabandage, kas te peataks korraks? Palun?'},{who:a,text:'Noormees. Me ei ole magustoitu veel söönud.'}]}})
export const mission={
  id:'lepe',side:'prygi',owner:true,friend:70,title:'Lepe',line:'Kaks perekonda, üks laud ja kuus kausitäit kartulisalatit. Mis saaks valesti minna?',
  start:{...A(-.4,4.6,0),label:'Söökla Kolmas Kotlet, tagumine laud'},minutes:9,people:[1,4],pay:130,with:[t],
  solid:ground('terrass'),bare:yardOpen,folk:some(v,l,k,o,a,w,s),
  steps:[
    {id:'enne',text:'Enne lepet tuleb kõik läbi mõelda',cp:A(-.6,3.6,0),hour:18,stand:[{who:v,at:A(-1.9,-2.35,PI),sit:true},{who:l,at:A(1.4,-1.7,PI-.4)}],do:[
      {kind:'reach',text:'Mine Leida juurde',at:A(.6,.6),r:3,talk:[{who:l,text:'Kuus kaussi. Tema toob seitsmenda, see on solvang. Me sööme selle esimesena ära.'},{who:v,text:'Kui läheb halvasti, siis lähme kõik prügiautosse. Prügiautot ei peata keegi.',wait:.5}]},
      {kind:'choose',id:'teab3',secs:120,text:'Kellele ütled, kuhu perekond läheb, kui lepe läheb hapuks?',options:[{id:'kenno',text:'Kennole: tuleme sinu õue'},{id:'kolk',text:'Kolgile: autos on seitse kasti pudeleid'},{id:'tootaja',text:'Töötajale: purk sõidab meiega kaasa'},{id:'keegi',text:'Mitte kellelegi'}],
        talk:[{who:l,text:'Mõtle, kellele sa mida ütled. Mina ei taha teada. Ma tahan ainult õigust saada.'}]}
    ]},
    {id:'laud',text:'Proua Asta tuleb lauda',cp:A(-.2,4,0),hour:19,stand:guests,do:[
      {kind:'reach',text:'Mine laua juurde',at:A(-.4,.8),r:3,talk:[{who:a,when:c=>c.luik==='raagi',text:'Tänan kirja eest. Käekiri oli kohutav, aga sisu oli viisakas.'},{who:a,when:c=>c.luik==='hirm',text:'See noormees tegi mu värava taga häält. Koer käib nüüd teraapias.'},{who:w,text:'Tere. Mina olen Villem. Ma ei tohi istuda, toolid ei pea.',wait:.5}]},
      {kind:'answer',listen:true,text:'Räägi proua Astaga viisakalt',most:2,secs:13,lost:'Proua Asta pani kindad kätte. Leida pani talle salatit juurde ja lepe algab uuesti.',asks:[
        {who:a,text:'Kartulisalat. Kas siin on hapukurk või on see teie arvates hapukurk?',options:[{text:'Teie oma on kindlasti parem.',ok:true,who:a,say:'On. Tore, et keegi siin lauas valetada oskab.'},{text:'(Söö ja nooguta)',ok:true,wait:true,who:a,say:'Ta sööb. Vapper inimene.'},{text:'Kes küsib?',who:a,say:'Mina küsin. Alati mina.'}]},
        {who:a,text:'Mul kadusid kastid. Valged. Ma ei süüdista kedagi. Ma vaatan lihtsalt sulle otsa.',options:[{text:'Linnas kaob nii mõndagi.',ok:true,who:a,say:'Kaob. Ja tuleb rohelisena tagasi.'},{text:'Luik lendab sügisel lõunasse.',ok:true,who:a,say:'Hm. See oli peaaegu naljakas.'},{text:'Kenno tegi seda.',who:a,say:'Oma inimesi ei anta. Isegi mitte Kennot.'}]}]},
      {kind:'choose',id:'jagu',secs:120,text:'Laual on linna kaart ja kahvel. Kuidas linn jagada?',options:[{id:'pool',text:'Pool ja pool, tee keskelt'},{id:'koik',text:'Kõik meile. Talle jääb salat'},{id:'kolgi',text:'Anna talle Kolgi tänav, ülejäänu meile'}],
        talk:[{who:v,text:'Pool on hea arv. Poolega jääb igaühel midagi vihata.'},{who:a,text:'Ma kuulan. Villem, pane kahvel käest, see ei ole sinu käes ohutu.'}]},
      {kind:'hold',text:'Oota, kuni lepe on koos',secs:16,r:5,spots:[A(-.6,1.6)],
        talk:[{who:a,when:c=>c.jagu==='pool',text:'Pool. Hea. Ma tahtsin veerandit, aga seda ma ei ütle.'},{who:a,when:c=>c.jagu==='koik',text:'Kõik? Villem, too mu mantel. Ei, jäta. Too autod.'},{who:o,when:c=>c.jagu==='kolgi',text:'Minu tänav? Ma istun siin! Ma söön praegu teie salatit!'},
          {who:k,text:'Terviseks! Luigele! Minu onu ütles alati, et luik on hani, kes ei oska vait olla!',wait:.5},{who:a,text:'Seda ütles minu mees.',wait:.8},{who:l,text:'Kenno. Autosse. Kõik autosse.',keep:true}]}
    ]},
    {id:'kihutus',text:'Lepe läks hapuks',cp:P(7419,500,.3),hour:20.5,cars:[lorry],do:[
      after(c=>c.jagu==='koik'||c.luik==='hirm',[3,.6]),after(c=>c.jagu!=='koik'&&c.luik!=='hirm',[2,.6])
    ]},
    {id:'uurija',text:'Õues põleb juba tuli',cp:own(2,3,PI),hour:21,when:leak,cars:[{id:'auto',type:'BinLorry',...own(-4,6,PI),color:0x3b7f4a}],stand:[{who:s,at:own(4.2,7,.9)}],do:[
      {kind:'answer',listen:true,text:'Räägi Sääsega, enne kui Kenno prügi seest välja tuleb',most:2,secs:14,lost:'Kenno aevastas prügi sees. Sääsk ütles „terviseks“. Alusta otsast.',asks:[
        {who:s,text:'Head õhtut. Kas prügi köhib teil alati?',options:[{text:'See on väga vana prügi.',ok:true,who:s,say:'Vanad asjad köhivad. Mu auto ka.'},{text:'Seal on Kenno.',who:s,say:'Tere, Kenno. Istu veel, ma küsin siit enne ära.'},{text:'(Köhi ise ka)',ok:true,wait:true,who:s,say:'Terviseks. Mõlemale.'}]},
        {who:s,text:'Mulle räägiti sellest õhtust. Ainult üks asi, aga väga täpne. Kas teate, kes mulle helistab?',options:[{text:'Varsti tean.',ok:true,who:s,say:'Kahju. Ta räägib nii armsalt. Head ööd.'},{text:'Kas teie ütleks?',ok:true,who:s,say:'Ei. Aga ma ei takista mõtlemist. Head ööd.'}]}],
        talk:[{who:s,when:c=>c.teab3==='kenno',text:'Ma teadsin, et te siia tulete. Ma tõin tooli kaasa.'},{who:s,when:c=>c.teab3==='kolk',text:'Seitse kasti pudeleid, öeldi mulle. Neid ma siin enam ei näe.'},{who:s,when:c=>c.teab3==='tootaja',text:'Mulle öeldi, et purk sõidab kaasa. Ma ei küsi, mis purk. Veel.'}]}
    ]},
    {id:'ots',text:'Kõik jõudsid koju',cp:own(2,-3,PI),hour:21.5,stand:[{who:l,at:own(3.4,-7.6,PI+.4)},{who:k,at:own(-.6,-7.6,PI-.4)}],do:[
      {kind:'hold',text:'Hinga kuuri juures',secs:18,r:5,spots:[own(1.4,-5)],
        talk:[{who:l,text:'Kõik on alles. Salat ka. Kenno, sa lõhnad.'},{who:k,text:'Ema, ma ütlesin toosti. Toost on viisakus.',wait:.4},{who:t,when:c=>leak(c)&&c.teab3==='kenno',text:'Sääsk ootas siin. Koha ütlesid sa ainult Kennole.',keep:true},{who:t,when:c=>leak(c)&&c.teab3==='kolk',text:'Sääsk teadis pudeleid. Seda teadis ainult Kolk.',keep:true},{who:t,when:c=>leak(c)&&c.teab3==='tootaja',text:'Sääsk teadis purki. Selle ütlesid sa mulle. Ma lähen nüüd koju.',keep:true},{who:t,when:c=>!leak(c)&&c.teab3!=='keegi',text:'Kedagi ei olnud ees ootamas. Kellele sa ütlesid, see pidas vastu.'},
          {who:l,text:'Asta helistab homme ise. Ta unustas kausi siia. Sellised asjad seovad inimesi.',keep:true}]}
    ]}
  ]
}
