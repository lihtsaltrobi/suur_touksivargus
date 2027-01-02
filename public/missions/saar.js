// B2394: „Valetuli“ 7 „Saar paneb tuled põlema“ (docs/series.md): a storm, Kõpu is dark, and the ferry comes round the island for Kärdla with two hundred people. Four are talked out of
// their evening, each with what one has learnt of them; then everything that has headlights makes one true line on the beach. Kand, who was always first, comes last.
import {some,cast} from '../series-hiiumaa.js'
import {ofShore,aimOf} from '../mission-lights.js'
import {ofSea} from '../mission-sea.js'
const P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),six=q=>Array(6).fill(q),h='hilja',A='arved',M='meeta',J='juss',K='kaarel',k='kand',b='parun',o='tornioie'
const shore={x:-113756.5,z:47594.9,out:[-.578,-.816]},S=(u,v,a)=>{const q=ofShore({shore},u,v);return P(Math.round(q.x*10)/10,Math.round(q.z*10)/10,...a===undefined?[]:[a+aimOf({shore})])} // u along the beach, v towards the sea; a 0 looks out
// What stands in the yard behind the dunes: [id, vehicle, colour].
const fleet=[['karu','Tractor',0x3f7d4a],['rattur','Sidecar',0x5a6a58],['kast','Hiiluks',0x3f6f8f],['buss','Van',0xf2c94c],['auto','Car',0xb23a2f],['traks','Tractor',0xb8862f],['kaubik','Van',0xe8e8e8],['teine','Car',0x4a6f9a]]
const yard=fleet.map((_,i)=>S(-24.5+i*7,-100,0)),cars=fleet.map(([id,type,color],i)=>({id,type,color,...yard[i]})),rider={id:'algus',type:'Sidecar',color:0x5a6a58,...P(-113694,47629,-1)}
const at={arved:P(-113395,47512),meeta:P(-113560,47700),juss:P(-113842,47738),kaarel:P(-113765,47705)},by=(q,dx,dz)=>P(q.x+dx,q.z+dz)
const go=(text,q,talk)=>({kind:'reach',text,at:by(q,1,1),r:7,reach:900,...talk&&{talk}}),ask=(who,text,ok,say,...no)=>({kind:'answer',text:'Too ta voodist välja',reach:900,most:2,lost:'Uks läks kinni. Koputa uuesti.',asks:[{who,text,options:[...no.slice(0,1),{text:ok,ok:true,who,say},...no.slice(1)]}]})
const wrong=(who,text,say)=>({text,who,say})
// The water off the beach, measured as in mission-sea.js: u along the shore the other way, v out.
const W=(u,v)=>{const q=ofSea({shore},u,v);return P(Math.round(q.x*10)/10,Math.round(q.z*10)/10)}
const water={shore,coast:[[-220,5],[-180,8],[-140,8],[-120,24],[-100,15],[-80,18],[-60,15],[-40,8],[-20,8],[0,4],[20,7],[40,16],[60,15],[80,12],[100,16],[120,27],[160,24],[200,31],[220,52]],
  boats:[[-15,11.5],[15,10],[-25,12],[25,13],[-35,12.5],[35,18]].map(([u,v])=>({...W(u,v),a:aimOf({shore})})),foot:S(5,-14,.8),home:{...W(0,20),r:10},stones:[[-70,96,6],[58,84,6],[2,150,7],[-130,170,7],[112,160,7],[40,236,8],[-60,250,7]]}
const crowd=[{who:A,at:S(-13,-22,-.4)},{who:M,at:S(-15.5,-20,-.4)},{who:J,at:S(-17,-24,-.3)},{who:K,at:S(-12,-26,-.5)}]
const fire={thing:'tulease',fire:true,at:S(-3,-7.5)},round=[{who:A,at:S(-7.5,-9.5,-1.3)},{who:M,at:S(-7.5,-6,-1.9)},{who:J,at:S(-5.5,-12,-.6)},{who:K,at:S(-2,-12.5,.1)}] // at the end all stand round a fire
export const mission={
  id:'saar',side:'hiiumaa',needs:['ristid'],title:'Saar paneb tuled põlema',line:'Kõpu lamp on pime, praam on merel ja pardal on kakssada inimest.',
  start:{...P(-113690,47625,-.5),label:'Kärdla rand'},minutes:12,people:[1,6],pay:300,gentle:true,hour:21,sky:'aike',
  folk:{...some(h,A,M,J,K,k,o),parun:{...cast.parun,name:'Parun Ungru',ghost:true}},
  steps:[
    {id:'aratus',text:'Kõpu lamp ei põle',cp:P(-113690,47625,-.5),cars:[rider],stand:[{who:h,at:P(-113686.5,47621.5,2.4)},...[[A,2.6],[M,-.4],[J,-1.2],[K,2]].map(([who,a])=>({who,at:{...at[who],a}}))],do:[
      go('Sõida sadama kuuri juurde Arvedi järele',at.arved,[{who:o,text:'Õie siin. Lamp on pime ja võti on läinud. Praam tuleb ümber saare Kärdla peale.'},{who:h,text:'Kakssada inimest. Vaja on tulesid. Võta külgkorv ja äratan telefoniga, keda saan.'}]),
      ask(A,'Praam? Öösel? Poisike, see on küll kehvem jutt kui minu hülged.','Hiidlane ei valeta. Ta annab tõele puhkust. Täna puhkus lõppes.','Nii ütleb ainult Hilja. Ma võtan traktori.',wrong(A,'Palun tulge, palun!','Viisakas poiss. Head ööd.'),wrong(A,'Seal on tasuta kohvi.','Kohv on termoses. Mine magama.')),
      go('Sõida Meeta juurde',at.meeta),
      ask(M,'Kell on üheksa läbi. Loodan, et sul on täpne põhjus.','Praam, kakssada inimest, pool tundi, tuletorn pime.','Neli fakti, null hüüumärki. Viis pluss. Kus mu autovõtmed on?',wrong(M,'Midagi kohutavat on juhtunud!','„Midagi“ ei ole põhjus. Sõnasta uuesti.'),wrong(M,'Juss juba läks.','Juss ei jõudnud kooligi õigel ajal.')),
      go('Sõida ranna kiige juurde Jussi järele',at.juss),
      ask(J,'Ma juba magan. Siin kiige peal. Otsetee hommikusse.','Randa on otsetee. Ilma rabata. Ma kontrollisin.','Ilma rabata? Siis ma pean seda nägema.',wrong(J,'Võta isa auto.','Isa auto on rabas. Sa olid ise seal.'),wrong(J,'Mine mööda suurt teed.','Suur tee on neile, kellel on aega.')),
      go('Mine Kaarel Pildi juurde',at.kaarel),
      ask(K,'Tänane etendus jääb ära. Ilm on liiga õudne.','Täna on vaja üht päris tuld. Ainult ühte.','Ainult ühte. Hea küll. Panen bussi kõik tuled, siis on üks suur.',wrong(K,'Ma ostan pileti.','Kakskümmend eurot. Aga etendust ei ole.'),wrong(K,'Kand käskis.','Siis ma kindlasti ei tule.'))
    ]},
    {id:'tuled',text:'Praam otsib tuld',cp:S(-8,-92,0),bring:true,hour:21.4,cars,stand:[{who:h,at:S(12,-14,2.6)},...crowd,{who:b,at:S(-9,2,0)}],show:[{thing:'kohvilaud',at:S(12,-16,.2)}],do:[
      {kind:'lights',text:'Sea masinad rannas ühte ritta, nina mere poole',shore,marks:Array.from({length:8},(_,i)=>[-4-i*9,i%2?3.5:-3.5]),rides:['Tractor','Sidecar','Hiiluks','Van','Car'],n:[3,1],secs:330,yard,ship:{from:620,off:210,shoal:190,to:75},
        lost:'Praam jõudis madalale enne tulesid. Ta tagurdab ja proovib uuesti.',
        talk:[{who:h,text:'Masinad on luidete taga, võtmed on ees. Hiiumaal on võtmed alati ees.'},{who:b,text:'Üks tuli valetab. Terve rida ei valeta. Sea nad sirgelt.',wait:.5}],
        quips:{lit1:[{who:A,text:'Üks põleb! Nüüd näeb praam, et keegi on kodus.'}],lit2:[{who:M,text:'Kaks. Ja sirgelt. Pane tähele, Juss, sirgelt.'}],lit3:[{who:J,text:'Praam keerab! Ta keerab meie poole!'}],half:[{who:h,text:'Praam on poolel teel. Kiirusta, aga viisakalt.'}],all:[{who:b,text:'Nüüd. Hoidke nii. Ärge keegi pilgutage.'}]}}
    ]},
    {id:'paat',text:'Üks paat sõidab vales suunas',cp:S(0,-12,0),hour:21.5,sky:'vihm',cars,stand:[{who:h,at:S(12,-14,2.6)},...crowd],show:[{thing:'kohvilaud',at:S(12,-16,.2)}],do:[
      {kind:'wake',text:'Püüa Kandi paat kinni',who:k,name:'Kapten Kand',...water,reach:560,holds:3,secs:240,things:['merepakapikk','vasakkummik'],course:[[50,128],[130,118],[168,190],[90,212],[0,206],[-70,190],[-150,232],[-176,150],[-110,122],[-30,104]],lost:'Kand sõitis ümber neeme, unustas, kuhu läks, ja tuli tagasi.',
        talk:[{who:h,text:'Praam on sadamas. Aga vaata merele: üks paat sõidab teiste eest ära.'},{who:k,text:'Kapten Kand raadios. Ma lihtsalt sõidan. Täiesti süütult. Kiiresti.'},{who:o,text:'Tal on minu lambi võti! Sõida kõrvale ja püsi seal, siis ta närvitseb.',wait:.4}],
        quips:{hold1:[{who:k,text:'Ära tule nii lähedale, paat on värskelt värvitud! Päkapikud üle parda!'}],hold2:[{who:k,text:'Kummikud ka! Kõik vasakud! Nüüd olen ma kerge nagu sulg!'}],hold3:[{who:k,text:'Mootor köhib. Selle mootori müüsin ma iseendale. Sain hea hinna.'}],
          bump:[{who:h,text:'See oli päkapikk. Ta naeratas ikka veel.'},{who:h,text:'Sõida nende vahelt läbi, mitte nende otsa!'}],stone:[{who:h,text:'Kivi! Ta on seal jääajast saadik, tema eest ei lähe.'}]}}
    ]},
    {id:'kand',text:'Keegi jõudis täna viimasena',cp:S(6,-20,0),hour:21.8,sky:'pilves',cars,stand:[{who:h,at:S(12,-14,2.6)},...round,{who:k,at:S(4,-5,2.9)},{who:b,at:S(0,-3,2.6)}],show:[{thing:'kohvilaud',at:S(12,-16,.2)},{thing:'rannapaat',at:S(3,2,.3)},fire],do:[
      {kind:'hold',text:'Mine Kandi juurde ja kuula',r:7,secs:36,n:1,spots:six(S(4,-9)),
        talk:[{who:o,text:'Võti on käes! Kõpu põleb jälle. Ma ei maga enam kunagi.'},{who:k,text:'Mootor jäi pimedas seisma. Siis nägin rida tulesid ja sõudsin nende järgi.'},{who:k,text:'Ma tahtsin ainult üks kord õigel ajal kohal olla.',wait:.6},{who:b,text:'Ma tean. Mina tahtsin sama. Sellest tehti minu kohta legend.',wait:.8},{who:M,text:'Päästjad tulevad hommikul ja politsei ka. Seniks istud sina siin.',wait:.5}]},
      {kind:'carry',text:'Vii Kandile Hilja kohv',name:'kohvitass',thing:'kohvitass',n:1,up:1.05,ahead:.45,items:six(S(10.6,-14.6)),to:{...S(4,-7),r:3},
        talk:[{who:h,text:'Kaks suhkrut. Ta on ikka meie oma loll.'}]}
    ]},
    {id:'nimi',text:'Hilja tahab sadamasse uut silti',cp:S(6,-18,0),hour:22.1,sky:'selge',cars,stand:[{who:h,at:S(8,-14,2.6)},...round,{who:k,at:S(4,-5,2.9)},{who:b,at:S(0,-8,2.6)}],show:[{thing:'kohvilaud',at:S(12,-16,.2)},{thing:'rannapaat',at:S(3,2,.3)},fire],do:[
      {kind:'choose',id:'silt',text:'Mis kirjutada sadamas paruni nime alla?',secs:40,options:[{id:'kolm',text:'„Laevu oli kolm.“'},{id:'vabandust',text:'„Vabandust kahekümne seitsme eest.“'},{id:'tuli',text:'„Ka tema pani tule põlema.“'}],
        talk:[{who:h,text:'Ma lasen teha sildi. Paruni nimi on ees. Mis selle alla tuleb, ütled sina.'}]},
      {kind:'hold',text:'Joo oma kohv ära',r:8,secs:15,n:1,spots:six(S(7,-12)),
        talk:[{who:b,text:'Kakssada aastat. Ja keegi küsis lõpuks, mida mina arvan. Aitäh.'},{who:h,text:'Nüüd oled hiidlane. See ei tähenda midagi, aga kohv on tasuta.',wait:.6}]}
    ]}
  ]
}
