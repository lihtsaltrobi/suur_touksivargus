// B2109: the waste firm's story, 4 „Virve ja Kviitung“ (docs/waste-story.md): three who call within the hour, a chase in a bin lorry with the
// bookkeeper in the cab, and where one takes her. What is decided: leht or teene (the way back, waste-story-rules.js), virve.
import {inYard,yard} from '../waste-firm-places.js'
import {some} from '../waste-story-people.js'
import {yardOpen} from '../waste-story-places.js'
import {side} from '../waste-story-rules.js'
const own=(u,v,a)=>{const q=inYard(u,v);return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,...a!==undefined&&{a:yard.a+a}}},P=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const t='tootaja',v='vanahaerra',s='saask',r='virve',k='kenno',PI=Math.PI
// Logi, Kai, Laeva, Uus-Sadama and on to the ferries: 1.4 km.
const way=[[1356.1,-748.1],[1356.7,-743.3],[1357.9,-738.9],[1362.1,-720],[1370.4,-683.4],[1374.6,-664.4],[1378.3,-642.3],[1383.1,-623.3],[1387.7,-609],[1387.8,-606.4],[1384.4,-602.6],[1378.6,-599.5],[1315.4,-573.2],[1275.9,-557.1],[1258.9,-550.8],[1263.9,-541.4],[1277.7,-521.5],[1285.2,-502.9],[1313.3,-427.4],[1339,-357.5],[1349.6,-329.7],[1356.3,-316.9],[1363.7,-314.4],[1372.2,-315.7],[1383.6,-321.5],[1500.9,-386.3],[1514.7,-394.5],[1569.2,-434],[1593.8,-448.6],[1617.6,-461.2],[1626.1,-468.5],[1629,-480.1],[1634.6,-490.9],[1648.7,-488.1],[1679.3,-481.7],[1720.4,-474.4],[1746.4,-472.5],[1798,-489.9],[1815,-496.8],[1872,-518.6],[1907.9,-526.7],[1928.6,-529.2],[1945.2,-523.2],[1948.1,-518.8]]
const lorry={id:'auto',type:'BinLorry',...P(1355.9,-756,-3.02),color:0x3b7f4a}
const bag=(text,when,to,talk)=>({kind:'carry',when,text,name:'kohver',thing:'kohver',n:1,load:.8,up:.45,items:[P(1951.6,-557.6)],to:{...to,r:3},talk})
export const mission={
  id:'kviitung',side:'prygi',owner:true,friend:70,title:'Virve ja Kviitung',line:'Virve tahab kaduda. Kaks inimest tahavad, et ta ei kaoks.',
  start:{...own(1,8,PI),label:'Oma õu, Silde tänav'},minutes:9,people:[1,4],pay:110,with:[t],gentle:true,bare:yardOpen,folk:some(v,s,k),
  steps:[
    {id:'kolm',text:'Kolm telefoni helisevad korraga',cp:own(0,-6,0),hour:18,do:[
      {kind:'answer',listen:true,text:'Võta kõned vastu',most:3,lost:'Kõik kolm panid toru ära ja helistavad uuesti.',asks:[
        {who:v,text:'Virve ei tulnud lõunale. Kakskümmend aastat tuli. Leia ta mulle üles. Vaikselt.',options:[{text:'Ma vaatan ringi.',ok:true,who:v,say:'Vaata. Kotletti ma soojas ei hoia.'},{text:'(Ole vait)',ok:true,who:v,say:'Ma kuulen, et sa hingad. See on ka vastus.'}]},
        {who:s,text:'Tere, Sääsk siin. Virvega tahaks juttu ajada. Ainult juttu. Ja kaks vihikut.',options:[{text:'Kas teil on tass kaasas?',ok:true,who:s,say:'Kaks. Igaks juhuks.'},{text:'Ma ei tea, kus ta on.',ok:true,who:s,say:'Praegu veel ei tea. Hea vastus, ma kirjutan kellaaja juurde.'}]},
        {who:r,text:'Virve siin. Olen Logi tänaval kohvri ja koeraga. Aega on vähe ja vihikuid on palju.',options:[{text:'Seisa paigal, tulen autoga.',ok:true,who:r,say:'Tule suurega. Väikest autot tunneb Kenno ära.'},{text:'Kas Kviitung on ka?',ok:true,who:r,say:'Ta istub kohvri peal. Ta ei karda. Ta on taks.'}]}],
        talk:[{who:t,text:'Lauatelefon, mobiil ja see telefon, mille olemasolust ma ei teadnud. Kõik sulle.'}]},
      {kind:'choose',id:'leht',when:c=>side(c)==='pere',secs:60,text:'Sääsk küsis veel üht asja: üks leht Vanahärra lepingutest. See maksaks sulle ühe lepingu.',options:[{id:'anna',text:'Saada leht Sääsele'},{id:'ei',text:'Jäta leht sahtlisse'}],
        talk:[{who:t,text:'Sahtlis on see leht. Ma ei ütle midagi. Ma ainult hoian sahtlit lahti.'}]},
      {kind:'choose',id:'teene',when:c=>side(c)==='aus',secs:60,text:'Vanahärra tahab ööpäevaks üht autot. Ta ei ütle, milleks. Ta ütleb „palun“.',options:[{id:'tee',text:'Laena auto'},{id:'ei',text:'Ütle viisakalt ei'}],
        talk:[{who:t,text:'Tuletan meelde: sa sõid tema kotletti. Kotletiga on nii, et see tuleb kunagi tagasi.'}]},
      {kind:'hold',text:'Võta võtmed ja mine auto juurde',secs:5,r:5,spots:[own(0,3)],talk:[{who:t,when:c=>c.raamat==='loe',text:'Virve maja Saaremaal. Ta teeb selle siis ära. Tubli.'},{who:t,text:'Praam läheb õhtul. Meie auto on seal, kus me ta eile jätsime. Logi tänaval.'}]}
    ]},
    {id:'logi',text:'Virve ootab Logi tänaval kohvri ja koeraga',cp:P(1345.5,-754,-1.6),bring:true,hour:19,cars:[lorry],with:[t,{who:r,at:P(1351.8,-748.6,-2.6)}],show:[{thing:'kohver',at:P(1350.6,-748.2,.5)},{thing:'koer',at:P(1352.4,-747.4,-2)}],do:[
      {kind:'reach',text:'Mine Virve juurde',at:P(1351.6,-750),r:3.5,talk:[{who:r,text:'Lõpuks. Kohver kaasa, koer sülle, küsimusi mitte. Kui kabiin on täis, seisan ma astmel.'},{who:r,text:'See punane auto on Kenno. Ta võttis mu halli vihiku. Mul on seda vaja!',wait:1,keep:true}]}
    ]},
    {id:'kihutus',text:'Kenno põgeneb halli vihikuga',cp:P(1351.5,-752,-1.6),hour:19,cars:[lorry],with:[t,r],do:[
      {kind:'tail',text:'Aja Kenno prügiautoga taga',who:k,name:'Kenno',car:'Car',color:0xc8102e,ride:'BinLorry',from:42,way,boxes:[250,480,700,930,1140],least:3,secs:6,near:17,speed:12.5,lost:'Kenno kadus nurga taha. Ta helistab emale ja unustab peeglisse vaadata.',
        talk:[{who:t,text:'Meie auto on aeglane. Aga raske. Sõida talle lihtsalt järele, tee on kitsas.'},{who:r,text:'Kviitung, istu. Kviitung, see on käik, mitte kont!',wait:4},{who:r,text:'Kakskümmend aastat numbreid ja nüüd ma kihutan prügiautoga. Olen rahul.',wait:9}],
        quips:{off:[{who:k,text:'Ema, ma ei saa rääkida, mind ajab taga prügiauto!'}],box:[{who:k,text:'Mu kastid! Kes neid köitis? Mina köitsin.'},{who:t,text:'Jälle kukkus kast. Ta pakib nii, nagu ta mõtleb.'},{who:r,text:'Need on prillid. Sõida üle, need on kindlustatud.'}]}}
    ]},
    {id:'sadam',text:'Kõik jõudsid sadamasse',cp:P(1950,-556,-1.2),hour:20,cars:[lorry,{id:'must',type:'Car',...P(1953.5,-567,-.4),color:0x15171b},{id:'hall',type:'Car',...P(1956.5,-546.5,-2.2),color:0x9aa3a8}],with:[t,r],
      stand:[{who:v,at:P(1950.8,-564.4,-2.4)},{who:s,at:P(1953.4,-549,-.9)}],do:[
      {kind:'reach',text:'Vii Virve reisisadama juurde. Vihik on käes',at:P(1953,-556.5),r:12,
        talk:[{who:k,text:'Võta oma raamat! Võta! Ainult ära ütle emale, et ma parkisin kahel kohal.',keep:true},{who:r,text:'Praam on seal. Lõbus on see, et kõik teised on ka siin.',wait:4}]},
      {kind:'choose',id:'virve',secs:90,text:'Virve vaatab sind. Vanahärra vaatab Virvet. Sääsk vaatab tassi. Kuhu Virve läheb?',options:[{id:'laev',text:'Praamile, kohver ja koer kaasas'},{id:'vana',text:'Vanahärra juurde, lõunale'},{id:'saask',text:'Sääse juurde, kahe vihikuga'},{id:'jaab',text:'Palu tal jääda ja sinu raamatuid pidada'}],
        talk:[{who:v,text:'Virve. Laud on kaetud.'},{who:s,text:'Mul on teine tass kaasas. Ma ei kiirusta.'},{who:r,text:'Ma olen terve elu teiste raha lugenud. Nüüd ütle sina, mis edasi.',wait:1}]},
      bag('Vii kohver praami poole',c=>c.virve==='laev',P(1957.5,-575.5),[{who:r,text:'Kui ma kirjutan, siis ilma aadressita. Sa saad aru.'},{who:v,text:'Head reisi, Virve. Ma nutan hiljem.',wait:3}]),
      bag('Vii kohver musta auto juurde',c=>c.virve==='vana',P(1950.4,-567.4),[{who:r,text:'Hästi. Kotlet, kartul, hapukapsas. Ma tean seda menüüd.'},{who:v,text:'Sa tegid õigesti. Või tegid kiiresti. Vahet ei ole.',wait:3}]),
      bag('Vii kohver halli auto juurde',c=>c.virve==='saask',P(1953.2,-546),[{who:s,text:'Istuge. Suhkrut? Ma alustan kergest küsimusest: mis koera nimi on?'},{who:r,text:'Kviitung. Pange see protokolli. Kahe i-ga.',wait:1},{who:v,text:'Virve. Kahju.',wait:1}]),
      bag('Võta kohver tagasi enda kätte',c=>c.virve==='jaab',P(1961,-556),[{who:r,text:'Mina? Sinu raamatud? Ma nägin neid. Seal on pitsaplekk ja lootus.'},{who:r,text:'Olgu. Üks raamat. Ainult üks. Ja Kviitungile tekk.',wait:1},{who:v,text:'Minu raamatupidaja sinu kontoris. Huvitav.',wait:1}])
    ]},
    {id:'ots',text:'Sadam jääb vaikseks',cp:P(1955,-557,-1.2),hour:20,with:[t],do:[
      {kind:'hold',text:'Seisa hetk töötajaga kai ääres',secs:12,r:5,spots:[P(1957.5,-560)],
        talk:[{who:t,when:c=>c.virve==='laev',text:'Läinud. Koer lehvitas. Või sügas.'},{who:t,when:c=>c.virve==='vana',text:'Ta ei vaadanud tagasi. Ma oleks tahtnud, et ta vaatab.'},{who:t,when:c=>c.virve==='saask',text:'Ta räägib juba. Uurijal sai pastakas tühjaks.'},{who:t,when:c=>c.virve==='jaab',text:'Meil on nüüd raamatupidaja. Ta vallandas juba kohvimasina.'},
          {who:t,text:'Järgmine kord tahan ma tavalist kuhja. Sellist, mis ainult haiseb.',keep:true}]}
    ]}
  ]
}
