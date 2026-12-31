// B2155: Ülemiste keskus in Tallinn as a mall-rules.js centre, its two floors of shops. The walks (a ring in the west,
// the bowed middle passage, the slanting ones to the wide hall in the east, the loop to the north door and the way to the
// station) and the kinds of shops along them follow the rooms mapped in OpenStreetMap (© OpenStreetMap contributors, ODbL,
// looked at on 31.12.2026, docs/indoor-plans.md). Lengths are 0.7 of life, the walls straightened, the shops the game's own.
import {landmarkSigns} from './parody-names.js'

const west=(...s)=>[[-55,-34],[-49,-41],[-17.5,-41],[-17.3,-29],[-21.8,-8],[-21.3,12],[-17,35],[-17,45.5],[-49,45.5],[-55,39]].map((p,i)=>[...p,s[i]])
const mid=(...s)=>[[-11.6,-28],[-1,-32],[16,-24.7],[34,-12.5],[34,24.5],[0,37.6],[-10.6,33],[-15.7,12],[-16.2,-8]].map((p,i)=>[...p,s[i]])
const north=(...s)=>[[-2,-62],[5.4,-60],[8,-39],[2.5,-38.2],[-8,-43.8],[-8.6,-50]].map((p,i)=>[...p,s[i]])
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),Q=Math.PI/2
// Closed walks of the shoppers: round the west ring, round the middle and round the northern loop.
const walks=[[[-60.2,-37],[-52,-42.7],[-15.5,-42.9],[-14.5,-30],[-19.2,-8],[-18.6,12],[-14.2,36],[-14.8,47.4],[-52,47.4],[-60.2,39]],
  [[-13.6,-31.4],[-1,-35],[17.6,-27.8],[37,-14.6],[37.4,26.4],[1,40.8],[-8.6,38.6],[-13.4,33],[-18.4,12],[-19,-8]],
  [[-3,-66],[2.6,-72],[8.4,-60],[10.6,-40],[2,-35.4],[-10.4,-43],[-11.4,-52]]]

export default {
  id:'keskus-ylemiste',name:'Ülemiste keskus',sign:landmarkSigns.ulemiste,seed:2155,h:5,
  lift:{x:-11.8,z:43.4,w:2.4,d:2.4},
  links:[
    {kind:'escalator',from:0,to:1,foot:[-69,12],top:[-69,2],w:1.2,way:1},{kind:'escalator',from:0,to:1,foot:[-67.2,12],top:[-67.2,2],w:1.2,way:-1},
    {kind:'escalator',from:0,to:1,foot:[42,12],top:[42,2],w:1.2,way:1},{kind:'escalator',from:0,to:1,foot:[43.8,12],top:[43.8,2],w:1.2,way:-1},
    {kind:'stairs',from:0,to:1,foot:[14.5,-86.5],top:[24.5,-86.5],w:2.4,way:0},
  ],
  doors:[
    {id:'laane',label:'Suur-Sõjamäe pool',near:[3293,1837]},{id:'pohja',label:'Peterburi tee pool',near:[3441.5,1701]},
    {id:'louna',label:'lõunauks',near:[3415,1900]},{id:'ida',label:'jaama pool',near:[3527,1777]},
  ],
  levels:[
    {n:0,title:'Peakäik ja toidupoed',
      ring:[[-73,-12,'wall/7,door:laane/8,glass'],[-73,15,'eat,kuld'],[-62,15,'kuld,kuld,kiosk,elektroonika,lilled'],[-62,40,'glass/6,riided'],[-55,51,'riided,room:riided:8:-11/17,riided,sisustus,elektroonika'],[-3,51,'elektroonika'],
        [1.5,44.5,'kott'],[9,41.5,'wall'],[9,52,'wall/1,door:louna/6,wall/1'],[17,52,'wall'],[17,38.4,'pagar,kiosk,raamat,lilled'],[36,31,'wall'],[41,31,'raamat'],[41,44,'glass'],[47,44,'alko,wall/6,room:toit:9.4:-15/20,toit,pagar'],
        [47,-13,'raamat'],[40,-16.5,'sisustus,loom,wall/9'],[20,-30,'wall/12,kiosk,sisustus,raamat'],[60,-30,'wall/1,door:ida/6,wall/1'],[60,-38,'wall/18,apteek,juuksur,ilu'],[13.6,-38,'kalts,room:raud:7:-9/14.8'],[11.3,-59,'mängud'],[8.5,-71,'mängud'],[17,-81,'mängud,mängud'],[32,-81,'wall'],[32,-92,'wall/7,door:pohja/8,wall/7'],
        [10,-92,'loom'],[9,-85,'loom,kohv'],[0,-77,'maius'],[-5,-72,'kiosk'],[-10,-65,'sport,ilu'],[-14.5,-53,'optika'],[-15.5,-46.5,'optika,kohv,juuksur,elektroonika,ilu'],[-50,-46.5,'riided'],[-58,-44,'riided'],[-62,-36,'sport,riided,kuld'],[-62,-12,'kuld,ilu']],
      blocks:[west('ilu','kott,maius,ilu,kiosk,juuksur,riided','riided','riided,sport,sport','room:sport:7:-9/14.8,elektroonika','elektroonika,kalts,sisustus','kiosk,elektroonika','elektroonika,maius,elektroonika,elektroonika,kingsepp,raamat,ilu','juuksur','kuld,kuld,riided,room:riided:9:-10/18.6,riided,ilu,ilu,ilu'),
        mid('sport,kohv','kohv,sport','riided,loom','kiosk,maius,pagar,room:apteek:5.2:-3.4/12,juuksur,kiosk','ilu,kott,maius,lilled,sport,kingsepp,juuksur','wall/8,kohv','kohv,sport,sisustus','sisustus,kott,kott','sport,kingad,sport'),
        north('eat,kiosk','ilu,juuksur,mängud','apteek','apteek,optika','optika','sisustus,eat')],
      things:[bench(-57.4,-20,Q),bench(-57.4,2,Q),bench(-57.4,26,Q),plant(-57.2,-9),plant(-57.2,34),bench(-34,-44.7),plant(-28,-44.7),bench(-40,49.6),plant(-32,49.6),plant(-12.6,-33),bench(39.6,-1,Q),bench(39.6,18,Q),plant(39.6,8),
        bench(30,-34.2),plant(38,-34.2),bench(2.6,-68.4),plant(2.6,-65),board(-66,-6,Q),board(-7.4,47.4),board(39,-7,Q),board(14,-34.6),board(20,-84)],walks},
    {n:1,title:'Mood ja söögisaal',voids:[[-70,2,-66.2,12],[41,2,44.8,12],[14.5,-87.9,24.5,-85.1]],
      ring:[[-73,-12,'eat,eat,eat'],[-73,15,'eat'],[-62,15,'raamat,ilu,kiosk'],[-62,40,'sport'],[-55,51,'sport,ilu,juuksur,kott,riided,mängud,eat'],[-3,51,'sport'],[1.5,44.5,'sport,wc/6,riided,riided,riided'],[36,31,'eat'],[43,29,'eat'],[47,22,'eat,eat,eat,eat'],
        [47,-13,'eat'],[40,-16.5,'riided,riided,wall/9'],[20,-30,'wall/12,riided,riided,eat,eat'],[60,-30,'glass'],[60,-36,'wc/6,sisustus,ilu,juuksur,kott,riided'],[13.6,-36,'riided,riided'],[11.3,-59,'kingad'],[8.5,-71,'riided'],[17,-81,'sisustus,riided'],[32,-81,'park'],[32,-92,'glass,sport,riided'],
        [10,-92,'ilu'],[9,-85,'mängud,riided'],[0,-77,'riided'],[-5,-72,'riided'],[-10,-65,'ilu,sisustus'],[-14.5,-53,'raamat'],[-15.5,-46.5,'sport,room:riided:7:-9/14.6,sisustus,kott'],[-50,-46.5,'riided'],[-58,-44,'riided'],[-62,-36,'riided,riided,riided'],[-62,-12,'eat']],
      blocks:[west('riided','riided,ilu,riided,kott,kingad','kingad,ilu','kuld,kingad,optika','kingad,kingad,kingad','riided,kingad,room:kingad:5.4:-7/11.4','kingad,kuld','kuld,riided,riided,riided,ilu','kott','riided,riided,ilu,room:riided:9:-10/18.6,riided,riided,optika'),
        mid('kingad','riided,riided','riided,riided,riided','kuld,riided,riided,riided,riided','riided,riided,riided,riided,ilu,riided','wall/8,kott','kingad,kingad','kingad,kott','ilu,kingad,kingad'),
        north('riided,mängud','mängud,riided,riided','riided','riided,riided','riided','riided,riided')],
      things:[table(-63.6,-7),table(-63.6,-2),bench(-57.4,-20,Q),bench(-57.4,26,Q),plant(-57.2,16),plant(-57.2,34),bench(-34,-44.7),plant(-28,-44.7),bench(-40,49.6),plant(-32,49.6),plant(-12.6,-33),...[-8,-3.5].flatMap(z=>[table(43,z),table(39.4,z)]),...[17,21].flatMap(z=>[table(43,z),table(39.6,z)]),
        plant(39.6,8),bench(30,-33.2),plant(38,-33.2),bench(2.6,-68.4),plant(2.6,-65),board(-64.4,8,Q),board(-7.4,47.4),board(39,-11.4,Q),board(28.6,-89.6)],walks},
  ],
}
