// B2110: the family's road, 5 „Kaitse“: a shop of suitcases is offered protection, and at night it turns out to need some. What is decided:
// teab2 (whom one tells what), tasu (what one takes for it).
import {some} from '../waste-story-people.js'
const P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),t='tootaja',y='toivo',s='saask',w='villem'
const lorry={id:'auto',type:'BinLorry',...P(7117.5,245,1.97),color:0x3b7f4a},leak=c=>c.leke==='jah',shop=P(7137.4,234.4,.84),front=P(7135,232)
export const mission={
  id:'kaitse',side:'prygi',owner:true,friend:70,title:'Kaitse',line:'Kohvripood vajab kaitset. Pood ise seda veel ei tea.',
  start:{...P(7124,232,-1.6),label:'Kohvrikauplus Ratas Alt, Osmussaare tee'},minutes:7,people:[1,4],pay:105,with:[t],
  folk:some(y,s,w),
  steps:[
    {id:'pood',text:'Müüja seisab kohvripoe ees',cp:P(7126,230.5,-1.7),hour:17,cars:[lorry],show:[{thing:'kohver',at:P(7139.4,232.2,.5)},{thing:'kohver',at:P(7140.6,231,1.1)}],stand:[{who:y,at:shop}],do:[
      {kind:'reach',text:'Mine müüja juurde',at:front,r:3,talk:[{who:t,text:'Pea meeles: me pakume kaitset. Mitte ähvardust. Vahe on toonis ja kulmudes.'}]},
      {kind:'answer',listen:true,text:'Paku kaitset nii, et ta ära ei ehmu',most:2,secs:14,lost:'Müüja läks nii valgeks, et kadus vastu seina ära. Alusta lahkemalt.',asks:[
        {who:y,text:'Tere! Kohver? Kott? Kohver, mille sees on kott?',options:[{text:'Ilus pood. Kas öösel on rahulik?',ok:true,who:y,say:'Ei ole! Ma magan kohvri otsas ja kuulan.'},{text:'Kahju oleks, kui midagi juhtuks.',who:y,say:'Issand. Kellega? Minuga?'},{text:'(Vaata kohvreid ja ole vait)',ok:true,wait:true,who:y,say:'Te olete esimene inimene, kes neid päriselt vaatab.'}]},
        {who:y,text:'Öösiti käivad siin valges mehed ja veeretavad mu kohvreid mäest alla. Naeravad ka.',options:[{text:'Täna öösel seisan siin mina.',ok:true,who:y,say:'Päriselt? Ma toon teile pleedi. Ja võileiva.'},{text:'Maksa, siis nad enam ei tule.',who:y,say:'Kas te olete nendega? Te ei ole ju valges.'},{text:'Kas mehed on suured?',ok:true,who:y,say:'Üks on. Teised on tavalised ja seisavad tema varjus.'}]}]},
      {kind:'choose',id:'teab2',secs:120,text:'Täna öösel valvad sa poodi. Kellele sa sellest ütled?',options:[{id:'kenno',text:'Kennole: me valvame kohvripoodi'},{id:'kolk',text:'Kolgile: meile makstakse sada viiskümmend'},{id:'tootaja',text:'Töötajale: me tuleme kell üks'},{id:'keegi',text:'Mitte kellelegi'}],
        talk:[{who:t,text:'Pane tähele, mida sa kellele ütled. Pärast kuulame, mis tagasi tuleb.'}]}
    ]},
    {id:'oo',text:'Öösel tulevad valges mehed',cp:P(7124,232,-1.7),bring:true,hour:1,cars:[lorry],stand:[{who:w,at:P(7160,220,1.1)}],do:[
      {kind:'fight',text:'Aja Luige mehed kohvrite juurest minema',at:P(7151,214),n:[3,1],name:'Luige mees',dress:'tuhin',lines:['Vaata, valvur! Veeretame tema ka!'],hit:{dmg:5,wind:700,rest:1800,warn:5000,help:7000,shy:1600},
        quips:{seen:[{who:t,text:'Nad nägid meid! Käed ette, nad tulevad kohe kallale!'}]},
        talk:[{who:t,text:'Seal nad on. Üks sõidab kohvriga. Ta tundub õnnelik, natuke kahju on.'},{who:w,text:'Mina ainult seisan siin. Proua ütles, et ma ei tohi lüüa. Ma lähen alati katki.',wait:3}]},
      {kind:'carry',text:'Too kohvrid poe ette tagasi',name:'kohver',thing:'kohver',n:[3,.6],load:.8,up:.45,items:[P(7148,216),P(7152,220),P(7145,211),P(7156,216),P(7142,218),P(7150,209)],to:{...P(7135.4,231),r:3},
        talk:[{who:t,text:'Rattad all. Ma ütlesin ju, et sellel poel on tulevikku.'},{who:t,text:'See kohver on raske. Loodame, et seal on kohver.',wait:4}]}
    ]},
    {id:'uurija',text:'Üle tee süttib valge auto tuli',cp:P(7126,230.5,-1.7),hour:1.5,when:leak,cars:[lorry,{id:'valge',type:'Car',...P(7111,228,1.2),color:0xf2f2ee}],stand:[{who:s,at:P(7118.6,226.4,-1.2)}],do:[
      {kind:'reach',text:'Mine Sääse juurde',at:P(7120.6,227.4),r:3.4,talk:[{who:s,when:c=>c.teab2==='kenno',text:'Tere ööd. Mulle öeldi, et te valvate kohvripoodi. Mina valvan teid. Tore ahel.'},{who:s,when:c=>c.teab2==='kolk',text:'Tere ööd. Mulle öeldi, et see öö maksab sada viiskümmend. Kviitungit ka annate?'},{who:s,when:c=>c.teab2==='tootaja',text:'Tere ööd. Mulle öeldi, et te tulete kell üks. Ma tulin kolmveerand, igaks juhuks.'}]},
      {kind:'answer',listen:true,text:'Seleta, miks sa siin oled',most:2,secs:14,lost:'Sääsk naeratas ja valas endale juurde. Alusta otsast.',asks:[
        {who:s,text:'Kas müüja palus teil tulla või te palusite, et ta paluks?',options:[{text:'Ta magab kohvri otsas. Küsige temalt.',ok:true,who:s,say:'Ma küsisin. Ta ütles „pai inimene“ ja magas edasi.'},{text:'Me korjame siit prügi.',ok:true,who:s,say:'Kell üks öösel. Rusikatega. Põhjalik firma.'},{text:'Kaitse maksab raha.',who:s,say:'Selle lause palun aeglasemalt, ma kirjutan.'}]},
        {who:s,text:'Kellele te ütlesite, et te siia tulete?',options:[{text:'Ühele inimesele.',ok:true,who:s,say:'Siis ei ole teil seda palju, kelle hulgast valida.'},{text:'(Ole vait)',ok:true,wait:true,who:s,say:'Jah. Mõelge selle üle. Ma joon seni kohvi lõpuni.'}]}]}
    ]},
    {id:'hommik',text:'Hommikul on kohvripood avatud',cp:P(7126,230.5,-1.7),bring:true,hour:8,cars:[lorry],show:[{thing:'kohver',at:P(7139.4,232.2,.5)},{thing:'saiad',at:P(7134,235.4,.3)}],stand:[{who:y,at:shop}],do:[
      {kind:'reach',text:'Mine müüja juurde',at:front,r:3,talk:[{who:y,text:'Kõik on alles! Isegi see kohver, mida ma ise ei salli. Mis ma teile võlgnen?'}]},
      {kind:'choose',id:'tasu',secs:120,text:'Müüja otsib rahakotti. Ta käed värisevad natuke. Mida sa võtad?',options:[{id:'raha',text:'Sada viiskümmend, purki'},{id:'sai',text:'Ühe saia ja käepigistuse'},{id:'leping',text:'Prügilepingu. Ausa hinnaga'}],
        talk:[{who:t,text:'Ta pani hommikul saiad välja. Meie jaoks. Ma ütlen seda ainult info mõttes.'}]},
      {kind:'use',text:'Võta oma tasu',name:'tasu',thing:'saiad',verb:'Võta tasu vastu',n:1,secs:3,spots:[P(7134,235.4)],
        talk:[{who:y,when:c=>c.tasu==='raha',text:'Palun. Ma lugesin kaks korda. Sai jääb siis minule.'},{who:y,when:c=>c.tasu==='sai',text:'Ainult sai? Võtke kaks! Võtke kohver ka! Pange sai kohvrisse!'},{who:y,when:c=>c.tasu==='leping',text:'Ja te päriselt viite prügi ära? Mitte kohvreid? See on mu elu parim öö.'},
          {who:t,when:c=>leak(c)&&c.teab2==='kenno',text:'Sääsk teadis poodi. Poe nime ütlesid sa ainult Kennole.',keep:true},{who:t,when:c=>leak(c)&&c.teab2==='kolk',text:'Sääsk teadis summat. Summa ütlesid sa ainult Kolgile.',keep:true},{who:t,when:c=>leak(c)&&c.teab2==='tootaja',text:'Sääsk teadis kellaaega. Selle ütlesid sa mulle. Mul ei ole selle kohta head lauset.',keep:true},{who:t,when:c=>!leak(c)&&c.teab2!=='keegi',text:'Sääske ei olnud. Kellele sa ütlesid, see oskab vait olla.'}]}
    ]}
  ]
}
