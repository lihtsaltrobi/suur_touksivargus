// B2336: T1 by Peterburi tee in Tallinn as a mall-rules.js centre, its four floors: the two streets of shops between the
// halls at both ends, the round hall in the middle with the lift and the escalators, open up to the skylight, and on the
// top floor the eateries round it, the long windows over Peterburi tee and the way to the sky park. Its rooms are not
// mapped: the order of the halls, streets, doors and kinds of shops was looked up on the centre's own plans for visitors
// (looked at on 1.1.2027, docs/indoor-plans.md) and fitted to the building's outline in OpenStreetMap (© OpenStreetMap
// contributors, ODbL), some 0.7 of life. The shops are the game's own. Peterburi tee is on the side of +z, as on the plans.
import {landmarkSigns} from './parody-names.js'
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),Q=Math.PI/2
const alongX=(from,z,foot,top)=>[1,-1].map((way,i)=>({kind:'escalator',from,to:from+1,foot:[foot,z+i*1.8],top:[top,z+i*1.8],w:1.2,way}))
const alongZ=(from,x,foot,top)=>[1,-1].map((way,i)=>({kind:'escalator',from,to:from+1,foot:[x+i*1.8,foot],top:[x+i*1.8,top],w:1.2,way}))
// The wells of the round hall in the middle and of the halls in the east and the west.
const mid=[-6.4,-6,5.6,7],east=[-68,-1,-59,9],west=[55.1,-3,58.7,7]

export default {
  id:'keskus-t1',name:'T1 keskus',sign:landmarkSigns.t1,seed:2339,h:5,
  lift:{x:7.1,z:.4,w:2.4,d:2.4},
  links:[...alongX(1,-5.1,-6.4,5.6),...alongX(2,4.3,5.6,-6.4),...alongX(3,-5.1,-6.4,5.6),...alongZ(1,-67,9,-1),...alongZ(2,-61.8,-1,9),...alongZ(1,56,7,-3)],
  doors:[{id:'t1-pea',label:'Peterburi tee, peauks',near:[3404.4,1481.2]},{id:'t1-ida',label:'idapoolne uks',near:[3519,1465]},{id:'t1-laas',label:'läänepoolne uks',near:[3309,1511],porch:.9},{id:'t1-louna',label:'lõunapoolne uks',near:[3465.9,1544.1]}],
  levels:[
    {n:1,title:'Toidupoed ja kaubatänavad',
      ring:[[-9.5,27,'door:t1-pea'],[-1.5,27,'lilled,kohv'],[-1.5,16.2,'kohv,wall/2,kingad,kingad,riided,kiosk,wall/2,eat,elektroonika,ilu'],[55.1,16.2,'wall'],[55.1,24.7,'door:t1-laas'],[62,24.7,'toit/9,room:toit:9.4:-15/20,wall/4.3'],[62,-8.6,'sisustus,wc/5,sisustus'],[44,-8.6,'room:raamat:7:-9/14.8,apteek,toit/8,room:toit:9.4:-15/20,toit/8'],[-16,-8.6,'room:sport:6.6:-8/14'],
        [-30.5,-7.8,'wall'],[-31,-23.6,'door:t1-louna'],[-37.5,-23.6,'glass'],[-40.8,-6,'glass'],[-49.3,-6,'kalts,optika,apteek,ilu'],[-75.3,-6,'room:riided:7.4:-10/15.4,wall'],[-75.3,11.6,'mängud'],[-83,18.8,'door:t1-ida'],[-77.2,22.9,'kohv'],[-71,16.2,'riided,ilu,ilu,wall/2,optika,kuld,sport,riided,riided,kuld,wall/2'],[-9.5,16.2,'sisustus,sisustus']],
      blocks:[[[-57,.3,'kiosk,elektroonika'],[-44,.3,'mängud,kingad'],[-34,-1.4,'kott,raamat,raamat'],[-20,-3.2,'pagar'],[-12.6,-3.6,'pagar'],[-13.6,1.2,'eat'],[-11.6,7,'wall'],[-10.4,9.6,'wall'],[-11.8,10.8,'kott,kott,kiosk,kiosk,kuld,wc/5,elektroonika,elektroonika'],[-57,10.8,'eat,eat']],
        [[12.6,-3.6,'eat,ilu,lilled,kiosk,maius'],[38.3,-3.2,'eat,kohv'],[48.9,-1.8,'kohv'],[48.6,1.9,'kohv'],[51.2,8,'wall'],[49.3,10.8,'elektroonika,mängud,mängud,mängud,loom,eat'],[11.8,10.8,'wall'],[10.4,9.6,'wall'],[11.6,7,'eat'],[13.6,1.2,'eat']]],
      things:[bench(-14,13.5),plant(-1,13.8),board(1.4,13.5),board(7.6,-3.4),plant(-6.6,4.6),bench(1,4.6),plant(4.4,4.6),table(-3.6,4.6),bench(-28,13.5),plant(-32,13.5),bench(-48,13.5),plant(26,13.5),bench(22,13.5),bench(46,13.5),board(52.4,13.4,Q),bench(-72.4,2,Q),plant(-72.6,6),board(-70.4,13,Q),bench(-37.4,-13,-.2),plant(-44,-4.6),bench(24,-6,0),plant(28,-6)],
      walks:[[[-70,14.6],[-40,14.9],[50,14.9],[60,14.6],[60.2,9.6],[53.4,9.4],[53,-6.6],[10,-7.4],[-20,-7.2],[-32,-6],[-44,-2.6],[-58.4,-2.2],[-58.6,12.2]],[[-5.4,24],[-5.6,15.6],[-7.4,12],[-8.8,5],[-9.6,-5],[-34.6,-7],[-34.4,-20],[-35.6,-7],[-9,-7],[-8.2,5],[-6.6,12.2],[-4,15]]]},
    {n:2,title:'Mood ja ilu',voids:[mid,east,west],
      ring:[[-71,15.8,'ilu,wall/3,sisustus,juuksur,ilu,wall/3,riided,kingad'],[-10,14.2,'riided,riided,sport,wall/3,kott'],[19,14.2,'riided'],[19,8.4,'riided'],[10.8,8.4,'riided'],[13.6,3,'riided'],[13.6,-4,'kott'],[11.7,-10.3,'kott,riided,ilu,riided,sisustus,riided'],[44,-9,'riided'],[49.8,-4,'sisustus,riided'],[49.8,8,'sisustus'],[54,10.4,'riided'],[62,10.4,'riided'],[65.7,5.5,'room:riided:5.4:-7/12'],[65.7,-6.5,'riided'],
        [58.6,-12,'glass'],[58.6,-19,'park/6,wall'],[47,-19,'wc'],[43.7,-15.4,'riided,riided,room:riided:6.5:-8/13.6,riided'],[5.1,-15.4,'park'],[0,-15.4,'ilu'],[-6,-14.9,'ilu,sisustus'],[-18.6,-9.2,'room:sisustus:7:-9/14.8,ilu'],[-40,-6,'glass'],[-49,-6,'room:riided:7.4:-10/15.4,riided'],[-71,-6,'room:sport:6.6:-8/14,sport']],
      blocks:[[[-50.8,.3,'kalts'],[-43.9,.3,'elektroonika,kiosk'],[-34,-1.4,'wc/5,ilu,riided,riided'],[-14.2,-4,'ilu'],[-13.9,1.2,'ilu'],[-10.3,8,'ilu,juuksur'],[-24,10,'riided,kingsepp,juuksur,maius,mängud'],[-50.8,10.4,'kingad,kingad']]],
      things:[plant(-12.4,-10),bench(-3,11.6),plant(1,11.6),board(4,11.6),board(7.4,-8.6),bench(24,-12.6),plant(28,-12.6),bench(62.6,0,Q),plant(62.6,-6),board(52.4,-5,Q),bench(-53,-4.5),plant(-56.6,-4.5),board(-52.8,6,Q),bench(-30,12.9),plant(-38,12.9)],
      walks:[[[-69.4,12],[-50,12],[-24,11.6],[-9.4,9.4],[-8.2,-9.6],[-20,-6.8],[-34,-4],[-50,-2.2],[-69.4,-3.6]],[[-8.2,-12.4],[2,-13.8],[40,-13.9],[46,-11],[53,-7.4],[52.4,7],[61,8.2],[61,-7],[47.6,-13],[44,-11],[10.4,-12.4],[9.6,-5],[9.6,7.4],[6,9],[-8,9]]]},
    {n:3,title:'Sport, tants ja tervis',voids:[mid,east,west],
      ring:[[-71,13,'room:sport:6.6:-8/14,juuksur/6'],[-51,13,'wall'],[-51,.3,'sport,sport'],[-34,-1.4,'sport,ilu,wall'],[-14.2,-4,'glass'],[-13.9,1.2,'glass'],[-10.3,8,'glass'],[-6,11.4,'glass,mängud/7'],[6,11.4,'glass'],[10.8,8,'glass'],[13.6,3,'glass'],[13.6,-4,'ilu'],[11.7,-10.3,'ilu,sport,room:sport:6.6:-8/14,juuksur'],[44,-9,'juuksur'],[49.8,-4,'ilu,sisustus'],[49.8,8,'ilu'],[54,10.4,'kohv'],[62,10.4,'eat'],[65.7,5.5,'apteek,sport'],[65.7,-6.5,'sport'],
        [58.6,-12,'sport'],[58.6,-19,'park/6,wall'],[47,-19,'wc'],[43.7,-15.4,'sport,room:sport:6.6:-8/14,mängud,sport'],[5.1,-15.4,'park'],[0,-15.4,'sport'],[-6,-14.9,'room:sport:6.6:-8/13.8'],[-18.6,-9.2,'mängud,sport,wall/3'],[-40,-6,'glass'],[-49,-6,'ilu,wall'],[-71,-6,'wall,glass,wall']],
      things:[plant(-12.4,-10),bench(-3,10.2),plant(1,10.2),board(7.4,-8.6),bench(24,-12.6),plant(28,-12.6),bench(62.6,0,Q),plant(62.6,-6),board(52.4,-5,Q),bench(-54.6,3,Q),plant(-54.6,7),board(-54.4,11,Q)],
      walks:[[[-8.2,-12.4],[2,-13.8],[40,-13.9],[46,-11],[53,-7.4],[52.4,7],[61,8.2],[61,-7],[47.6,-13],[44,-11],[10.4,-12.4],[9.6,-5],[9.8,7],[6,8.6],[-7.4,8.6],[-8.4,-7]],[[-9.6,-7.4],[-20,-6],[-34,-3.6],[-56.6,-2.4],[-56.6,10.8],[-69.4,10.8],[-69.4,-3.6],[-50,-4.4],[-20,-7.8]]]},
    {n:4,title:'Söögikohad ja taevapark',voids:[mid],sky:true,
      ring:[[-32.4,26,'glass'],[32.7,26,'sport'],[32.7,20,'eat,eat,eat,eat'],[-2.6,20,'wall'],[-2.6,13,'eat'],[6,12.6,'eat'],[10.8,9,'eat'],[14,3,'eat'],[14,-1.8,'wall'],[18.6,-1.8,'room:sport:5.4:-7/12.5'],[18.6,-14.3,'mängud,mängud'],[5.4,-14.3,'wc'],[5.4,-22,'park'],[.5,-22,'glass'],[.5,-16,'mängud,sport,mängud'],[-21.5,-8.8,'kohv'],[-31,-8.8,'glass'],[-31,3,'eat,eat'],[-16.2,-1.9,'eat'],[-12.8,-1.9,'eat'],[-13,5,'eat'],[-9,10,'wall'],[-6.6,13,'wall'],[-6.6,20,'eat,eat,eat'],[-32.4,20,'glass']],
      things:[{t:'wheel',x:13.6,z:-9.4,w:1.1,d:3.2,h:3.7},board(7.6,-8.2),table(-22,-4.6),table(-26,-4.6),table(-22,-6.9),plant(-29.4,-4.6),bench(1,9.8),plant(4.4,9.8),bench(-20,24),plant(-16,24),table(-10,23.8),table(-4,23.8),table(2,23.8),plant(8,24),table(14,23.8),table(20,23.8),bench(26,24),plant(2.9,-19.6)],
      walks:[[[-4.6,8.8],[-4.6,21.8],[-30,21.8],[-30,23],[-4,22.2],[30,22.1],[30,21.4],[-4.4,21.6]],[[-9.6,-3],[-9,6.4],[-6.6,8.8],[-4.6,9.2],[8.6,8.6],[11.4,3],[11.2,-5.6],[10.6,-9],[8,-11.8],[2.6,-12.2],[-18,-7.4],[-20,-3.4],[-12,-4]]]},
  ],
}
