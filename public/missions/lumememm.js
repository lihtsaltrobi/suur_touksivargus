// B2014: act I, mission 4 „Lumememm“ (docs/story.md): 0471 becomes a snowman in the small park under Pikk jalg, with snow from
// the ice rink's machine, so in any season. Then it has to stand there and be nobody. The kinds: public/mission-snow.js.
const at=(x,z,a)=>({x,z,...a!==undefined&&{a}})
const memm=at(478.5,33.5,-1.1),patch={...at(481.5,41.5),r:7.5}
const snow={thing:'lumi',at:patch},pile=at(485,49.5)
const things=[at(486,20),at(481,26),at(489,5),at(497,45),at(470,30),at(494,54),at(488,57),at(484,33)]
const items=[['porgand','porgand'],['ämber','aamber'],['söed','soed'],['porgand','porgand'],['ämber','aamber'],['söed','soed'],['porgand','porgand'],['söed','soed']].map(([name,thing],i)=>({...things[i],name,thing}))
// Down Nunne, round the block by Laboratooriumi and Pikk, and home.
const block=[at(492,22),at(491,4),at(488.5,-13),at(470,-36),at(467,-60),at(465.2,-80),at(464,-97),at(468,-106),at(510,-107),at(560,-112),at(603,-104),at(597,-76),at(586,-46),at(565,-25),at(545,-4),at(510,31),at(495,33)]

export const mission={
  id:'lumememm',act:1,needs:['poollinna'],
  title:'Lumememm',line:'Tee 0471 lumememmeks. Aastaaeg ei loe, lumi on kohal.',
  start:{...at(484,38,1.9),label:'Nunne tänava park'},gentle:true,minutes:8,people:[1,6],pay:120,hour:11.5,
  with:['rasmus'],
  folk:{maasik:{name:'Maasik',voice:'w',look:2,profile:{model:1,skin:0,hair:3,hairColor:0,gear:0,bag:1,jewel:0,coat:0x3b4654,tall:5,mass:7,fit:[1,2,1,2,2,2]}}},
  steps:[
    {id:'lumi',text:'0471 ümber tuleb ehitada lumememm',cp:at(486,38,.9),show:[snow],do:[
      {kind:'roll',text:'Veereta kolm palli',pile,patch,to:memm,sizes:[72,46,26],
        talk:[{who:'rasmus',text:'Vend sõidab uisuväljakul jäämasinat. Ta tõi meile koormatäie lund. Ära küsi, kuhu ta selle viima pidi.',wait:1},
          {who:'rasmus',text:'Võta hunnikust peotäis ja veereta. Mida rohkem veeretad, seda suurem memm.'},
          {who:'rasmus',text:'Kolmkümmend jõulu olen ma seda teinud. Ainult tõuksi pole sees olnud.',wait:9}],
        quips:{grow:[{who:'rasmus',text:'Kasvab! Selg sirgeks, põlvedest!'}],up1:[{who:'rasmus',text:'Kõht on olemas. Rattad paistavad, aga kellel ei paistaks.'}],up2:[{who:'rasmus',text:'Lenks jääb välja. Need on nüüd tema käed.'}],up3:[{who:'rasmus',text:'Pea! Ta on minu moodi.'}]}}
    ]},
    {id:'nina',text:'Lumememmel on nägu puudu',cp:at(486,38,.9),show:[snow,{thing:'memmalus',at:memm}],
      stand:[{who:'maasik',at:at(492.4,36.5,1.4)}],do:[
      {kind:'carry',text:'Too memmele nägu',name:'asi',n:[3,1],items,to:{...memm,r:3},
        talk:[{who:'rasmus',text:'Tänava ääres vedeleb igasugu asju. Porgand, ämber, söed. Rohkem ei ole kellelgi vaja.'},{who:'maasik',text:'Tere. Uurija Maasik. Ma siin ainult söön.',wait:3},{who:'rasmus',text:'Politsei! Käitu nagu inimene, kes ehitab lumememme.',wait:1}]},
      {kind:'answer',most:2,text:'Vasta uurijale',lost:'Maasik kirjutas kõik üles. Rasmus kirjutas uue loo.',asks:[
        {who:'maasik',text:'Uurija Maasik. Miks teie lumememmel on pidurid?',options:[{text:'Turvalisus. Mägi on lähedal.',ok:true,who:'maasik',say:'Mõistlik. Rohkem memmesid võiks pidureid kanda.'},{text:'Need on käed.',ok:true,who:'maasik',say:'Käed kelladega. Kunst on muutunud.'},{text:'Et ta kiiremini seisma jääks.',who:'maasik',say:'Kiiremini kui mis?'}]},
        {who:'maasik',text:'Ma otsin tõuksi numbriga 0471. On teil midagi öelda?',options:[{text:'Porgand on hea.',ok:true,who:'maasik',say:'Aitäh. Seda ei märka keegi.'},{text:'Memm ei ole midagi näinud.',ok:true,who:'maasik',say:'Söest silmad. Usutav tunnistaja ta ei ole.'},{text:'Ta on külmunud.',who:'maasik',say:'Kes täpselt on külmunud?'}]}]}
    ]},
    {id:'valve',text:'Lumememm peab memme moodi välja nägema',cp:at(486,38,.9),show:[snow],do:[
      {kind:'watch',text:'Hoia memm rahulik',at:memm,secs:70,most:4,n:[2,.6],who:['aivo','raivo'],
        from:[at(490,9),at(493,58),at(486,16),at(495,52),at(491,24),at(492,66),at(489,0),at(496,46)],way:[at(495.5,30,0),at(494,46,0)],
        lost:'Memmest sai pilt, pildist sai uudis. Uuesti!',
        talk:[{who:'rasmus',text:'Turistid tahavad pilti. Välk sulatab lund! Saada nad viisakalt ära.',wait:1},{who:'rasmus',text:'Kui vennad vaatavad, siis seisa. Kõik seisavad. Vanalinnas on see tavaline.',wait:4}],
        quips:{
          look:[{who:'aivo',text:'Raivo. Vaata. Lumememm.'},{who:'raivo',text:'Aivo, kas see memm oli enne ka seal?'},{who:'aivo',text:'Kellelgi on siin väga hea lumi.'},{who:'raivo',text:'Mulle tundub, et ta vaatab vastu.'}],
          seen:[{who:'raivo',text:'Midagi liikus! Vabandust, kui see olite teie.'},{who:'aivo',text:'Ta liigutas! Raivo, pane kirja.'}],
          shoo:[{who:'rasmus',text:'Memmel on tuulerõuged. Ei, tõsiselt.'},{who:'rasmus',text:'Pilt maksab kakskümmend tuhat. Näe, läks.'},{who:'rasmus',text:'Suur aitäh, tulge tagasi mõnel teisel aastal.'}],
          flash:[{who:'rasmus',text:'Välk! Kõrv sulas ära. Tal ei olnudki kõrva, aga nüüd kindlasti ei ole.'}],
          blink:[{who:'rasmus',text:'Memm vilgub! Räägi talle midagi rahustavat!'},{who:'rasmus',text:'Kaks vilgutust. Ta ei taha olla lumememm.'}],
          photo:[{who:'rasmus',text:'See seal pildistab! Astu ette!'}]
        }}
    ]},
    {id:'sall',text:'Lumememm sai külalised',cp:at(486,38,.9),show:[snow],
      stand:[{who:'aivo',at:at(482.4,30.6,.9)},{who:'raivo',at:at(480.6,29.6,.4)}],do:[
      {kind:'stray',memm:true,home:'vii ta parki',text:'Lumememm sõitis minema! Püüa ta kinni',way:block,from:2,tire:330,to:{...at(488,24),r:4},
        lost:'Lumememm kadus vanalinna. Kolm inimest helistasid politseisse, keegi ei uskunud.',
        talk:[{who:'raivo',text:'Tal on külm. Aivo, ma annan talle salli.',wait:.5},{who:'aivo',text:'Raivo. Ta sõidab.'},{who:'raivo',text:'Memmed sõidavadki, Aivo. Suusatavad ka.'},{who:'rasmus',text:'Too memm on minu! Püüa kinni!'}],
        quips:{
          stuck:[{who:'rasmus',text:'Käes! Memm, me räägime sellest kodus.'}],flat:[{who:'rasmus',text:'Aku on tühi. Lumi kaalub ka midagi.'}],
          led:[{who:'rasmus',text:'Kaks vilgutust. Ei meeldinud? Mulle meeldis.'},{who:'rasmus',text:'Ema viimane tramm läheb Balti jaamast. Sinna ei tule keegi otsima.'},{who:'rasmus',text:'Peaaegu mitte keegi.'}]
        }}
    ]}
  ]
}
