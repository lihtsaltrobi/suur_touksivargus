// B2336: Rocca al Mare kaubanduskeskus as a mall-rules.js centre, its two floors: the long street from the west door to the
// high hall behind the main door, the loop from there past the food shop to the hall in the east and its door, and upstairs
// the loop over it with the eateries by the main hall and the openings down to the street. The walks and the kinds of shops
// follow the rooms mapped in OpenStreetMap (© OpenStreetMap contributors, ODbL, looked at on 1.1.2027, docs/indoor-plans.md),
// turned straight and 0.7 of life; where the escalators, the lift and the west door are was looked up on the centre's own
// plan for visitors. The shops are the game's own.
import {landmarkSigns} from './parody-names.js'
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),Q=Math.PI/2
const pair=(x,foot,top)=>[1,-1].map((way,i)=>({kind:'escalator',from:1,to:2,foot:[x+i*1.8,foot],top:[x+i*1.8,top],w:1.2,way}))

export default {
  id:'keskus-rocca',name:'Rocca al Mare keskus',sign:landmarkSigns.rocca,seed:2338,h:5,
  lift:{x:-6.6,z:-45.8,w:2.4,d:2.4},
  links:[...pair(-2.4,-13,-23),...pair(-5.9,-59,-69),...pair(75.6,-30,-40)],
  doors:[{id:'rocca-pea',label:'peauks',near:[-4640,1421],porch:1},{id:'rocca-ida',label:'idapoolne uks',near:[-4545.2,1376]},{id:'rocca-laas',label:'läänepoolne uks',near:[-4792,1490]}],
  levels:[
    {n:1,title:'Kaubatänavad ja toidupood',
      ring:[[-3.3,-1.6,'door:rocca-pea'],[3.4,-1.6,'eat,eat'],[3.4,-11.6,'ilu'],[6.5,-20.9,'ilu,kingad,kingad,wall/1.7,kingad,kingad,kingad,riided,kott,kiosk,sisustus'],[70.5,-20.9,'kiosk,elektroonika,riided'],[70.5,-1.6,'door:rocca-ida'],[76.4,-1.6,'kohv,lilled,ilu'],[76.4,-20.9,'wall'],
        [80.2,-27.6,'apteek,sisustus,loom'],[86.6,-42.4,'wall'],[84.2,-43.6,'toit/8,kiosk/3.2,kingsepp/3.2,maius/3.2,pagar/3.2,toit/8,room:toit:9.4:-15/20,toit/10'],[31,-66.6,'ilu,kott,sisustus,optika,wall/3'],[.8,-78.6,'sport,sport'],[-9.4,-70.6,'room:sport:6.6:-8/14,lilled,kiosk,juuksur'],[-9.4,-48.6,'wall'],
        [-7.9,-48.6,'wall/5.6,riided'],[-7.9,-33.2,'riided,room:riided:7.4:-10/15.4,riided,riided,riided,riided,room:sisustus:7:-9/14.8,riided,riided'],[-88.7,-33.2,'riided,riided'],[-105.6,-34.4,'toit,room:toit:9.4:-14/20,wall/3'],[-105.6,-2,'door:rocca-laas'],
        [-100.4,-2,'wc/5,kohv,riided,wall/3.4'],[-100.4,-28,'riided,room:riided:6.5:-8/13.6,riided,riided'],[-61,-28,'riided,riided,riided,riided,riided,riided,riided,kuld'],[-6.2,-22.8,'kuld,eat/7']],
      blocks:[[[0,-33.6,'ilu,kiosk,wc/5,lilled,kohv'],[0,-62.3,'maius'],[2,-67,'ilu,juuksur,kingad'],[16.4,-62.8,'riided,riided,mängud,optika'],[37.8,-55.4,'apteek,juuksur'],[51,-50.2,'ilu,raamat,kuld,kohv'],[70,-41.5,'pagar,kott,elektroonika'],[70,-24.4,'sisustus,kiosk'],[56,-24.4,'mängud,kott'],[44,-25.6,'raamat,riided,room:kingad:5.4:-7/11.4,ilu'],[10.3,-25.6,'ilu']]],
      things:[plant(2.2,-22.6),board(-5.4,-25.6),board(-16,-28.8,Q),board(73.4,-22),bench(-32,-29.2),plant(-28,-29.2),bench(-58,-30.4),plant(-54,-30.4),bench(-84,-30.6),plant(-80,-30.6),plant(-103,-31),board(-103,-20,Q),bench(-3.4,-52.6,Q),plant(-3.4,-38.6),plant(1.4,-73),
        bench(24,-65.2,.4),plant(40,-58.6),bench(52,-53.4,.44),plant(64,-48.3),plant(80.6,-41.5),bench(73,-9,Q),plant(73.2,-14)],
      walks:[[[-3,-31.4],[-86,-31.9],[-101.8,-32.8],[-101.8,-5],[-104.2,-5],[-104,-29.4],[-60,-29.3],[-9,-26]],[[-1.6,-35],[-1.6,-62],[1,-68.6],[2.6,-69.4],[17,-64.6],[39,-57],[72,-42.4],[72.4,-24],[56,-22.6],[44,-23],[9,-23.2],[4.4,-26]]]},
    {n:2,title:'Söögisaal, mood ja kodu',voids:[[-5.6,-23,2.6,-12.6],[-6.7,-69,-3.3,-59],[74.8,-40,78.2,-30],[44,-24.9,54,-22],[59,-24.9,69,-22]],
      ring:[[-5.6,-12.6,'glass'],[2.6,-12.6,'glass'],[2.6,-25.4,'sport,riided'],[20,-25.4,'kott,riided,ilu'],[37.6,-19.8,'mängud,mängud,room:raamat:5.4:-7/11.4,riided'],[70.9,-19.2,'riided,riided'],[85.2,-18.7,'sport'],[85.2,-25,'sport'],[88,-31.8,'wall'],[84.1,-33.7,'sisustus,sisustus'],[89.8,-47.4,'wall'],
        [88.5,-53.9,'room:elektroonika:6.6:-8/14,elektroonika'],[67.5,-63.4,'sisustus'],[62.3,-68.3,'sisustus'],[51.4,-74,'sisustus,riided'],[40.8,-75.4,'sport,room:sport:6.6:-8/14,riided'],[16,-86.9,'sport'],[11.2,-87.4,'sport'],[0,-80.5,'riided,riided'],[-9.4,-70,'kohv,ilu,wc/5'],[-9.4,-54,'wall'],[-7.9,-48.6,'wall'],[-7.9,-42.6,'wall'],[-5.6,-38,'glass']],
      blocks:[[[8.6,-81.8,'kott'],[14.2,-83.4,'riided,riided,kingad,riided'],[37.3,-73,'ilu,riided,eat'],[31.1,-56.6,'eat,eat'],[14.1,-56.6,'eat'],[14.1,-62.8,'juuksur'],[.6,-63,'juuksur,optika,kott']],
        [[6.5,-52.8,'kohv,eat'],[30,-52.8,'eat,eat'],[19.3,-36.5,'eat'],[12.6,-36.7,'eat'],[6.5,-42.4,'kingad,kingad']],
        [[42.4,-71.1,'eat'],[50,-70,'eat'],[59.2,-65.7,'eat'],[65.5,-59.4,'raamat,mängud'],[79.4,-53.2,'mängud,elektroonika,riided'],[70,-32,'riided'],[70,-27.4,'riided,juuksur,room:riided:6.5:-8/13.6,kiosk'],[31,-28,'ilu'],[22.6,-30.4,'eat'],[22.6,-35.6,'eat'],[33.4,-49.2,'eat'],[34.4,-53.5,'eat'],[37.4,-57.3,'eat,eat']]],
      things:[table(9.4,-28.6),table(13.4,-28.6),table(9.4,-32.6),table(13.4,-32.6),table(17.6,-30.6),plant(5.6,-30.6),board(2.4,-36,Q/2),board(-1.6,-57,Q),board(46,-74.1,-.1),plant(82.6,-54.2),bench(82.4,-42,Q),plant(83,-28),board(72.6,-22.4,Q),bench(56.5,-23.4,Q),plant(38,-24)],
      walks:[[[1,-27.6],[20,-27.3],[38,-21.6],[42,-20.8],[72,-20.8],[83,-21],[82,-29],[80.6,-44],[85,-51.8],[67,-61],[60,-67.6],[50,-72],[41,-73.3],[16,-84.8],[10,-85],[3,-79],[-1,-66],[-1,-56],[4.4,-50],[4,-40]],[[18,-34],[24.6,-40.6],[31.6,-50.4],[32.6,-54.6],[4,-54.8],[4,-38]]]},
  ],
}
