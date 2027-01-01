// B2394: „Valetuli“ 1 „Hiidlase eksam“ (docs/series.md): three cups to the back of a truck, three islanders in it, and a road of things they say. What one
// believes counts; the short cut one believes in ends in a bog. At Kärdla a boat is aground, and a light burns where none should.
// What is said as true is true (docs/series.md says where from); what is not is certainly not.
import {some,ways} from '../series-hiiumaa.js'
const P=(x,z,a)=>({x,z,...a!==undefined&&{a}}),h='hilja',A='arved',M='meeta',J='juss',k='kand'
const yes=(who,thing,text,end)=>({who,thing,text,end,ok:true}),no=(who,thing,text,end)=>({...yes(who,thing,text,end),ok:false})
const truck=(id,x,z,a)=>({id,type:'Hiiluks',...P(x,z,a),color:0x3f6f8f}),riders=[A,M,J],by=P(-96664,63570,-2.2)
const table={thing:'kohvilaud',at:P(-96662.6,63571,-2.2)},lost='Liiga palju jäi valesti. Eksam läheb siitsamast edasi, uute juttudega.'
const cups=[-1.2,-.7,-.2,.3,.8,1.3].map(d=>P(Math.round((-96662.6-d*.59)*10)/10,Math.round((63571+d*.81)*10)/10)).map(c=>({...c,up:.79}))
const drive=(way,to,claims,o)=>({kind:'doubt',ride:'Hiiluks',riders,way,to,claims,most:3,lost,reach:900,...o})
export const mission={
  id:'eksam',side:'hiiumaa',title:'Hiidlase eksam',line:'Kolm hiidlast kastis räägivad juttu. Sina ütled, mis on tõsi.',
  start:{...P(-96660,63575,0),label:'Heltermaa sadam, Hilja kohvilaud'},minutes:13,people:[1,6],pay:170,gentle:true,hour:15,
  folk:some(h,A,M,J,k),solid:[[-96662.6,63571,3.4,1,-2.2]],
  steps:[
    {id:'kohv',text:'Hilja ei aita kedagi enne eksamit',cp:P(-96659,63577,-2.6),cars:[truck('kast',-96652,63594,-2.64)],show:[table],
      stand:[{who:h,at:by},{who:A,at:P(-96656.6,63588.2,.5)},{who:M,at:P(-96655,63587.2,.3)},{who:J,at:P(-96658,63589.6,.8)}],do:[
      {kind:'carry',text:'Vii kohv kolmele hiidlasele auto juurde',name:'kohvitass',thing:'kohvitass',n:[3,.6],gentle:5.2,up:1.02,ahead:.42,items:cups,to:{...P(-96655.6,63586.2),r:3},
        talk:[{who:h,text:'Kohvi? Sulle? Enne tee hiidlase eksam ära. Siis räägime.'},{who:h,text:'Vii tassid nende kolme kätte. Kõnni. Kohv ei ole kiirabi.'}],
        quips:{drop:[{who:h,text:'See oli tass. Nüüd on mälestus. Võta uus.'},{who:h,text:'Maa on juba ärkvel. Anna kohvi inimestele.'}]}}
    ]},
    {id:'kai',text:'Kolm hiidlast kastis räägivad juttu',cp:P(-96656,63590,-2.64),cars:[truck('kast',-96652,63594,-2.64)],show:[table],stand:[{who:h,at:by}],do:[
      drive(ways.quay,{...P(-100436,63609),r:30},[
        {m:650,pool:[yes(M,'jaatee','Talvel sõidame üle mere. Ja jääteel käsib politsei turvavöö lahti teha.','Tõsi. Merest tuleb kiiresti välja saada. Siin hoia see kinni.'),
          no(J,'kohvik','Heltermaa kohvik on vanem kui sadam. Sadam ehitati, sest järjekord ulatus merre.','Vale. Aga järjekord on päris vana.')]},
        {m:1400,pool:[no(A,'leigrikivi','Selle kivi viskas Leiger. Sihtis Saaremaad, käsi libises.','Vale. Kivi tõi jää. Leiger lubas selle ära viia.'),
          yes(A,'ukraina','1781 saadeti hiiurootslased siit Ukrainasse. Suur osa teest jala. Küla on seal siiani.','Tõsi. Mina jään juba poe juures istuma.')]},
        {m:2150,pool:[no(J,'hylgepost','Selles putkas elas kuus aastat hülge-postiljon. Kirjad tulid märjad, aga kohale.','Vale. Hüljes oli abiline. Hea küll, hüljest ka ei olnud.'),
          yes(M,'pariis','Tahkuna tuletorn tehti Pariisis ja toodi siia tükkidena. Nagu kapp, ainult suurem.','Tõsi. Kokku sai ta ka. Kapiga läheb mul kauem.')]},
        {m:2950,pool:[no(M,'hiiresaar','Hiiumaa nimi tuleb hiirtest. Neid oli siin vanasti rohkem kui inimesi.','Vale. Nimi tuleb hiidudest. Hiired tulid laevaga, nagu sina.'),
          yes(J,'naarits','Tallinna loomaaed lasi siin naaritsad metsa. Meelega. Seitseteist tükki.','Tõsi. Aastal 2000. Keegi ei ole neid tagasi küsinud.')]},
        {m:3700,pool:[no(A,'suurus','Hiiumaa on Saaremaast suurem. Saarlased lihtsalt ei räägi sellest.','Vale. Aga sa mõtlesid. Seda ma tahtsingi.'),
          yes(A,'kopulokk','Kõpu tuletorn pandi põlema aastal 1531. Alguses tehti torni otsas lihtsalt lõket.','Tõsi. Põleb siiani. Puid enam üles ei veeta.')]}
      ],{text:'Sõida mõisa poole. Ütle iga jutu kohta, kas usud',
        talk:[{who:h,text:'Kõik, mida nad räägivad, ei ole vale. Ja kõik ei ole tõsi.'},{who:h,text:'Kes nina sügab, see mõtleb välja. Mina seda sulle ei öelnud.',keep:true}]})
    ]},
    {id:'otsetee',text:'Juss teab otseteed',cp:P(-100446,63612,1.4),cars:[truck('kast',-100452,63609,1.43)],do:[
      drive(ways.before,{...P(-100812,63443),r:45},[
        {m:375,pool:[no(J,'otsetee','Nüüd paremale metsateele! Otsetee mõisani. Vanaisa sõitis siit alati.','Vanaisa sõitis siit jah. Hobusega. Jaanuaris.')]}
      ],{id:'tee',text:'Sõida edasi ja otsusta, kas uskuda Jussi otseteed',most:2})
    ]},
    {id:'raba',text:'Otsetee ei ole kuiv tee',when:c=>c.tee==='usun',cp:P(-100826,63400,.75),cars:[truck('kast',-100824,63405,.75)],show:[{thing:'raba',at:P(-100962,63256,.75)}],do:[
      {kind:'reach',text:'Keera paremale ja sõida metsateed mööda',at:P(-100955,63262),r:9,ride:'Hiiluks',riders,talk:[{who:J,text:'Näed! Ühtegi autot ees. Siin ei ole kunagi järjekorda.'},{who:M,text:'Siin ei ole kunagi järjekorda, Juss, sest siin ei ole teed.',wait:1}]},
      {kind:'use',text:'Auto vajub. Tule välja ja lükka lauad rataste alla',verb:'Lükka laud ratta alla',thing:'laud',riders,n:[2,.5],secs:5,
        spots:[P(-100953.2,63258.4),P(-100958.6,63263.8),P(-100950.4,63261.4),P(-100955.8,63266.8),P(-100957,63257.5),P(-100951.5,63266)],
        talk:[{who:A,text:'Soo. Ma teadsin seda. Ma ootasin, kas sina ka tead.'}],
        quips:{done0:[{who:J,text:'Vanaisa vanker on ka siin kuskil all.'}],done1:[{who:M,text:'Hinne on kaks. Aga lauad olid viis.'}]}}
    ]},
    {id:'lossi',text:'Mõis ei ole enam kaugel',cp:P(-100840,63425,.98),cars:[truck('kast',-100846,63421,.98)],do:[
      drive(ways.manor,{...P(-102578,62999),r:9},[
        {m:700,pool:[yes(M,'koolikell','Suuremõisa lossis käib kool. Päris lapsed, päris tunnid, päris loss.','Tõsi. Hilinejad saavad vähemalt ilusast uksest sisse.'),
          no(A,'paruniraha','Lossi ehitas parun Ungru ühe laeva rahaga. Köök tuli teisest laevast.','Vale. Lossi lasi ehitada krahvinna. Parun sai selle valmis kujul.')]},
        {m:1350,pool:[no(J,'foorikuur','Hiiumaal on üks foor. Seda hoitakse kuuris ja näidatakse pühade ajal.','Vale. Kuuris on traktor. Foori ei igatse siin keegi.'),
          yes(M,'teine','Hiiumaa on Eesti suuruselt teine saar. Esimest me nimepidi ei nimeta.','Tõsi. See algab S-tähega. Rohkem ma ei ütle.')]},
        {m:1850,pool:[yes(M,'krahvinna','Selle lossi lasi ehitada naine. Krahvinna Ebba Margaretha, 1750. aastatel.','Tõsi. Mehed tõid kive ja ütlesid, et idee oli nende.'),
          no(A,'allee','Allee puud istutas Leiger tagurpidi. Juured on üleval, sellepärast kohiseb.','Vale. Kohiseb tuul. Leiger norskab.')]}
      ],{text:'Sõida lossi juurde. Kes nina sügab, see mõtleb välja'}),
      {kind:'carry',text:'Too lossi trepilt kringel auto juurde',name:'kringel',thing:'kringel',riders,n:1,load:.85,up:.98,ahead:.5,items:[P(-102537.5,63049.5)],to:{...P(-102567,63004),r:4},
        talk:[{who:M,text:'Kool küpsetas kringli. Kärdlas on täna inimesi, kes õhtusöögile ei jõua.'},{who:A,text:'Mina valvan autot. Seestpoolt, silmad kinni.'}]}
    ]},
    {id:'linna',text:'Kakskümmend kilomeetrit hiljem paistab Kärdla',cp:P(-111229,48616,1.3),bring:true,hour:20,cars:[truck('linn',-111236,48617.5,1.3)],do:[
      drive(ways.town,{...P(-113392,47545),r:13},[
        {m:800,pool:[yes(M,'kraater','Me sõidame taevakivi augus. Neli kilomeetrit lai. Kukkus ammu enne meid.','Tõsi. 455 miljonit aastat tagasi. Kärdla ei kaebanud.'),
          no(A,'merepohi','See mets on tegelikult merepõhi. Neljapäeviti tuleb vesi tagasi ja koristab.','Vale. Koristama peame ise. Ka neljapäeviti.')]},
        {m:1500,pool:[no(J,'vanalinn','Kärdla sai linnaks enne Tallinna. Paberid on minu vanaema kapis.','Vale. Kapp on päris.'),
          yes(A,'kalev','Kärdlas oli kalevivabrik enne, kui oli linn. Terve rand kudus riiet.','Tõsi. Sellepärast on meil soe ja natuke sügeleb.')]},
        {m:2120,pool:[yes(A,'tulelaud','Kaks nädalat põleb rannal öösiti tuli. Ja iga kord jääb mõni paat kividele.','Tõsi. Seda ma ise ka ei tahaks uskuda.')]}
      ],{text:'Sõida Kärdla sadamasse. Jutud ei ole otsas',
        talk:[{who:M,text:'Kakskümmend kilomeetrit sõitsime vaikselt. Kringlist on pool alles.'},{who:J,text:'Mina ei söönud. Ma ainult proovisin, kas on mürgine.'}]})
    ]},
    {id:'rand',text:'Paat on sadama kõrval kividel',cp:P(-113420,47416,.2),hour:20.8,show:[{thing:'rannapaat',at:P(-113436,47393.5,1.1)},{thing:'valetuli',at:{...P(-113655,47506),up:2.2,far:900}}],
      stand:[{who:k,at:P(-113429,47401.5,-.6)},{who:h,at:P(-113417,47409,.9)}],do:[
      {kind:'reach',text:'Mine randa paadi juurde',at:P(-113429,47404),r:6,talk:[{who:M,text:'Astu maha, koolitund on läbi. Rannas läheb abi vaja.'}]},
      {kind:'use',text:'Haara köiest ja tiri paat kividelt lahti',verb:'Tiri köit',thing:'koiejupp',n:[3,.5],secs:6,spots:[P(-113431,47400),P(-113427.6,47402.6),P(-113433.6,47402.4),P(-113429.8,47405.2),P(-113425,47405),P(-113432.4,47406.4)],
        talk:[{who:k,text:'Inimesed on kaldal, paat veel mitte. Kõik köie juurde!'},{who:h,text:'Kand on alati esimesena kohal. Ükskord jõudis ta enne õnnetust.',wait:1}],
        quips:{done0:[{who:k,text:'Liigub! Või liigun mina. Veel üks!'}],done1:[{who:h,text:'Tiri selle käega, millega sa kohvi tahad.'}]}}
    ]},
    {id:'tuli',text:'Kuskil rannal põleb tuli',cp:P(-113398,47330,0),hour:21.6,show:[{thing:'vabapaat',at:P(-113447,47380,.9)},{thing:'valetuli',at:{...P(-113655,47506),up:2.2,far:900}}],
      stand:[{who:h,at:P(-113396.5,47308,2.6)},{who:k,at:P(-113401,47311,-2.2)}],do:[
      {kind:'reach',text:'Mine muuli nurgale ja vaata, mis paadi eksitas',at:P(-113399,47313),r:6,talk:[{who:k,text:'Poisid sõitsid tule järgi. Ütlesid, et tuletorn näitas teed.'},{who:h,text:'Tuletorn on Kõpus. Kõpu on teisel pool saart.',wait:.6}]},
      {kind:'hold',text:'Joo kohv ära ja vaata tuld',see:P(-113655,47506),r:6,secs:17,spots:Array(6).fill(P(-113399,47313)),n:1,
        talk:[{who:h,text:'Palun, sinu tass. Eksam on tehtud. Suhkrut hiidlane ei küsi.'},{who:k,text:'Näete? Seal, puude all. Seda tuld ei ole ühelgi kaardil.'},{who:h,text:'Mine Kõppu Õie juurde. Tema teab tuledest kõike. Kummitustest ei taha teada.'}]}
    ]}
  ]
}
