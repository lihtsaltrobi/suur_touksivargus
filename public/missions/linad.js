// B2394: „Valetuli“ 5 „Õhtusöök Suuremõisas“ (docs/series.md): a ghost dinner in the court of the manor, twelve in masks. The baron, seen only in his lantern's light,
// is exact about everybody. Two of them were at the wreck; then the light goes out and the park behind the house is full of sheets.
import {some,cast,masks} from '../series-hiiumaa.js'
import {headingTo} from '../facing.js'
import {place,roomAt} from '../mission-cellar.js'
const C=(u,v,a)=>({x:Math.round((-102526.71+u*.347-v*.938)*10)/10,z:Math.round((63050.17+u*.938+v*.347)*10)/10,...a!==undefined&&{a:a-1.216}}) // the court: u along the house, v out from it
const K=(u,v,a)=>({x:Math.round((-102500+v*.938-u*.347)*10)/10,z:Math.round((63040-v*.347-u*.938)*10)/10,...a!==undefined&&{a:a-1.216}}) // the park behind it
const under={at:C(1,18.7,0)} // the cellar, under the court: it stands there only while somebody is chased in it
const b='parun',p='kaarel',h='hilja',k='poiss'
// Four tables, three at each, their backs to it, so that whoever comes sees the mask: [whose mask, table, side], what they say, what is seen in the lantern's light when they are honest and when they are not.
const tables=[[-10.5,22],[9,22],[14,15],[-13,14.5]],tale=(who,text)=>({who,text}),seen=text=>({who:b,text})
const G=(who,t,s,a,fits,slips)=>{const w=s*2.094+.5+t*.9,[u,v]=tables[t],o=C(u+Math.sin(w)*1.55,v+Math.cos(w)*1.55);return {who,...o,a:headingTo(C(u,v),o),tale:tale(who,a),fits:seen(fits),slips:seen(slips)}}
const guests=[
  G('rebane',0,0,'Kell viis olin saunas. Viht läks põlema, sellest see lõhn.','Kasesuits ja õlu. Saun. Ta on kahjuks aus.','See ei ole kasesuits. See on lambiõli. Õliga sauna ei köeta.'),
  G('hunt',0,1,'Ma magasin. Tuul äratas korra, siis magasin edasi.','Padja jälg on põsel siiani. Mask toetub sellele.','Mütsi all on liiv. Jäme ja hele. Padjas sellist ei ole.'),
  G('kits',0,2,'Mina tulin siia sööma. Mulle öeldi, et süüa saab.','Taskus on kuus saia. Kõik siit laualt. Muud pattu ma ei leidnud.','Taskus on sai, kõva ja merevees käinud. Siin lauas on saiad värsked.'),
  G('karu',1,0,'Kalal olin. Ei saanud midagi. Pane kirja, muidu keegi ei usu.','Varrukas on ahvenasoomus. Üks. Ta ei valeta, tal oli halb päev.','Kalal, aga püksisäär on täis oranži lõnga. Päästevestist. Kala seda ei kanna.'),
  G('janes',1,1,'Mina kardan pimedat. Enne päikest ma õue ei lähe.','Taskus on kolm taskulampi. Ja üks varuks sokis.','Köögis rääkis ta, et kell viis oli Ristnal külm. Kust ta seda teab?'),
  G('kurg',1,2,'Tulin alles lõunase praamiga. Kõht on siiani laineid täis.','Praamipilet on taskus. Tänane, lõunane. Tagasipileti kaotas ta ära.','Praamipilet on üleeilsest. Ta on saarel olnud juba kolm päeva.'),
  G('okull',2,0,'Ma ei maga öösel üldse. Loen. Eile lugesin telefoniraamatut.','Järjehoidja on K-tähe juures. Imelik, aga tõsi.','Raamat on märg ja sai seda tunda seal, kus laev läks katki. Vahel on adru.'),
  G('ilves',2,1,'Valvasin naabri kanu. Kõik on alles. Peaaegu.','Sulg on kuue peal. Kanu oli seitse, nüüd kuus. See on teine lugu.','Mitte ühtegi sulge. Aga peos on köie jälg, värske. Kanu ei veeta köiega.'),
  G('poder',2,2,'Seisin hommikul tee peal. Autod ootasid. Nii see käib.','Kummikutel on sammal ja metsatee pori. Ta tõesti seisis.','Mõlemad kummikud on vasaku jala omad. Uued. Neid uppus täna nelisada.'),
  G('hyljes',3,0,'Ma ujusin. Kell viis on vesi kõige parem.','Juuksed on märjad ja varbad sinised. Hull, aga Kärdla rannast.','Juuksed on kuivad, aga käekell seisab. Vesi sees. Seierid näitavad viit.'),
  G('siil',3,1,'Mina küpsetasin. Kringel läks kõrbema. Ära küsi retsepti.','Jahu on kõrva taga, tuhk ninal. Kringel kõrbes. Väga.','Ninal on tahm, aga jahu ei ole kusagil. Puhastati laternat, mitte ahju.'),
  G('kukk',3,2,'Mina laulsin. Kell viis laulan alati. Küsi naabritelt.','Kolm naabrit kirjutasid kaebuse. Kell viis, null-null. Sobib.','Hääl on ära karjutud. Naabrid ütlevad, et kodus oli täna vaikus.')
]
const stand=guests.map(({who,x,z,a})=>({who,at:{x,z,a}})),show=[...tables.map(([u,v],i)=>({thing:'maskilaud',at:C(u,v,i)})),{thing:'lambikett',at:C(1.2,25,0)},{thing:'laevapilt',at:C(1.2,10,Math.PI)}]
const hang=[[-26,14],[-14,10],[-3,16],[9,11],[22,15],[-20,24],[-8,27],[4,24],[16,27],[28,25],[-27,35],[-14,38],[-1,35],[11,39],[23,36],[-20,48],[-6,50],[8,49],[20,49]].map(([u,v])=>K(u,v))
export const mission={
  id:'linad',side:'hiiumaa',needs:['lambad'],title:'Õhtusöök Suuremõisas',line:'Kaksteist külalist, kaksteist maski. Kaks neist olid koidikul rannas, kui laev kivile läks.',
  start:{...C(1.2,36,0),label:'Suuremõisa loss'},minutes:6,people:[1,6],pay:230,gentle:true,hour:22.3,sky:'selge',
  solid:[...tables.map(([u,v])=>[C(u,v).x,C(u,v).z,1.4,1.4,0]),...[[-15,27.5,27.2,1],[17.3,27.5,27.2,1],[-8.3,10.2,10.6,.6],[10.6,10.2,10.6,.6]].map(([u,v,w,d])=>[C(u,v).x,C(u,v).z,w,d,-1.216])], // the tables, the hedge and the low wall of the court
  folk:{...some(p,h,k),parun:{...cast.parun,name:'Parun Ungru'},...masks},
  steps:[
    {id:'mask',text:'Kaarel Pilt kutsub kummitusõhtusöögile',cp:C(1.2,36,0),stand:[{who:p,at:C(-.9,19.6,2.9)},...stand],show:[...show,{thing:'maskikorv',at:C(2.6,19.4,.3)}],do:[
      {kind:'use',text:'Võta korvist oma mask',verb:'Pane mask ette',thing:'jalg',n:1,secs:3,spots:Array(6).fill(C(2.2,20.8)),
        talk:[{who:p,text:'Tere õhtust! Kakskümmend eurot. Sina oled Hilja sõber? Siis kümme.'},{who:p,text:'Võta mask. Täna oleme kõik kummitused. Pärast on tort.',wait:.4}]},
      {kind:'use',text:'Ava neljal laual laternate klapid',verb:'Lase latern heledaks',thing:'jalg',n:4,secs:1.6,spots:[[-8.4,22],[6.9,22],[12,15.5],[-10.9,14.8]].map(([u,v])=>C(u,v)),
        talk:[{who:p,text:'Tee mulle üks teene. Keera laudadel laternad heledaks, ma ei näe, kes on maksnud.'}],
        quips:{done0:[{who:'karu',text:'Aitäh. Nüüd on näha, et saiu on vähe.'}],done1:[{who:'kurg',text:'Kas sina oled ka elus? Siin ei saa keegi aru.'}],done2:[{who:'siil',text:'Maski seest ei näe midagi. See vist ongi mõte.'}]}}
    ]},
    {id:'laud',text:'Kaks külalist olid hommikul Ristnal',cp:C(1.2,21,0),stand:[{who:p,at:C(1.2,12,Math.PI)},...stand],show,do:[
      {kind:'mask',text:'Leia kaks külalist, kes olid Ristnal',guests,seer:b,n:2,most:3,lost:'Kolm külalist solvus ja läks koju. Kaarel kutsus uued.',
        talk:[{who:b,text:'Ristna, kell viis hommikul, torm. Kaks siinset olid seal. Kuula juttu, siis tõsta latern.'},{who:b,text:'Mina ütlen ainult, mida ma näen. Süüdistama pead sina. Mind on juba süüdistatud.',wait:.5}],
        quips:{wrong:[{who:p,text:'Kallis külaline solvus! Palun mitte solvata neid, kes on maksnud.'},{who:b,text:'Ei. Ma tean, mis tunne tal on. Kakssada aastat tean.'}],
          right1:[{who:b,text:'Õige. Ta jäi vait. Aus inimene oleks karjunud. Üks on veel.'}],right2:[{who:k,text:'Kand ütles, et keegi ei küsi! Kustuta tuli!'}]}}
    ]},
    {id:'kelder',text:'Poiss jooksis mõisa keldrisse',cp:place(under,...roomAt(10)),bring:true,hour:22.6,sky:'selge',do:[
      {kind:'cellar',text:'Püüa poiss kinni',...under,torch:true,n:[1,1],secs:210,from:[4,8,2],names:['Kandi poiss','Kandi poiss','Kandi poiss'],lost:'Poiss jõudis luugist välja. Raamat ununes maha ja ta tuli tagasi.',
        rooms:['õunte juures','moosi juures','veini juures','portreede juures','suuskade juures','kapsa juures','sibulate juures','kompoti juures','puude juures','klaveri juures','kartulite juures','seebi juures','laternate juures','lumekelgu juures','nõude juures'],
        talk:[{who:b,text:'Poiss jooksis keldrisse. Tal on Kandi raamat, kus on kirjas laevad ja kellaajad.'},{who:b,text:'Ta teab siin iga nurka. Pane uksi kinni, siis saavad nurgad otsa. Mina vaatan läbi seina.',wait:.4}],
        quips:{corner:[{who:b,text:'Tupik. Nüüd ütle viisakalt tere ja võta kraest.'},{who:k,text:'Siin oli enne uks! Ma tean, et siin oli uks!'}],
          puff:[{who:k,text:'Oota. Ma hingan. Aus mees laseks hingata!'},{who:b,text:'Ta lõõtsutab! Poiss hingab, sina jookse.'}],
          kick:[{who:b,text:'Ta lõi ukse lahti. See uks oli minust vanem.'},{who:b,text:'Jälle uks. Ma kirjutan Kandile arve.'}],
          slip1:[{who:k,text:'See oli minu kampsun! Hoia endale, seal on külm!'}],slip2:[{who:k,text:'Nüüd müts ka! Varsti jooksen ma paljajalu!'}],
          held0:[{who:k,text:'Hea küll, võta raamat! Seal on kõik laevad. Ka need, mis alles tulevad.'}],held1:[{who:k,text:'Mina ei jooksnudki. Mina otsisin kompotti.'}],held2:[{who:k,text:'Mina olen praktikant. Mulle ei ole midagi seletatud.'}]}}
    ]},
    {id:'park',text:'Valgus kustus ja pargis on palju linu',cp:K(0,1,0),bring:true,hour:23,sky:'selge',do:[
      {kind:'sheets',text:'Otsi pargist kolm lina, millel on jalad',torch:true,from:[K(-14,25),K(15,22),K(3,27)],sheets:hang,gate:{...K(0,64),r:4},names:['Kandi poiss','Kandi poiss','Kaarel Pilt'],lost:'Üks lina jõudis väravani ja sõitis autoga minema.',
        talk:[{who:b,text:'Nad võtsid linad. Linal ei ole jalgu. Valguse käes seisavad nad paigal.'},{who:b,text:'Kui sa ära vaatad, lähevad nad värava poole. Ma valvaks ise, aga ma olen läbipaistev.',wait:.5}],
        quips:{empty:[{who:b,text:'See on lina. Lihtsalt lina. Väga hästi triigitud.'},{who:b,text:'Tühi. Kaarel tellis neid kakskümmend viis.'}],
          slip0:[{who:k,text:'Ma olen kummitus! Kummitust ei tohi katsuda!'}],slip1:[{who:k,text:'Appi, see käib programmi juurde!'}],slip2:[{who:p,text:'Mina ei ole siin! See on etendus!'}],
          held0:[{who:k,text:'Hea küll, hea küll! Kand maksis, mina ainult hoidsin laternat.'}],held1:[{who:k,text:'Saapad on kitsad. Mõlemad vasakud. Ma annan alla.'}],held2:[{who:p,text:'Hea küll. See olen mina. Ära rohkem sikuta, lina on laenatud.'}]}}
    ]},
    {id:'tunnistus',text:'Kaarel Pilt tahab midagi öelda',cp:K(3,2,2.4),hour:23.1,stand:[{who:p,at:K(-.6,.4,.2)},{who:k,at:K(-2.6,1.4,-.2)}],show:[{thing:'linakast',at:K(1.6,-.6,.4)}],do:[
      {kind:'hold',text:'Kuula Kaarlit ja hoia laternat',held:'vanalatern',r:6,secs:34,spots:Array(6).fill(K(0,3)),n:1,
        talk:[{who:p,text:'Ma panin põlema ainult ühe tule. Ainult ühe! Turistidele.'},{who:p,text:'Teised põlesid juba ilma minuta. Ma arvasin, et äri läheb hästi.'},{who:k,text:'Need pani Kand. Ta jõuab alati esimesena, sest ta teab, kuhu laev sõidab.',wait:.6},
          {who:b,text:'Nii et mitte mina. Üks laev vähem. Kirjuta see palun kuhugi üles.',wait:.6},{who:k,text:'Homme öösel ootab ta praami. Suurt praami. Ma ei taha seal olla.'},{who:h,text:'Hilja siin. Maga natuke. Enne koitu lähed Ristimäele, seal on keegi, keda meeles pidada.',wait:.5}]}
    ]}
  ]
}
