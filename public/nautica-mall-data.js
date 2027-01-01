// B2336: Nautica by Tallinn's old harbour as a mall-rules.js centre, its two floors: the long street of shops from the
// harbour door past the food shop to the hall, the passage from there and round the corner to Ahtri's door. The walks and the
// kinds of shops along them follow the rooms mapped in OpenStreetMap (© OpenStreetMap contributors, ODbL, looked at on
// 1.1.2027, docs/indoor-plans.md), turned straight and 0.85 of life; the shops are the game's own. Not mapped and so made up:
// the escalators, the lift and the floor round them upstairs, the ship and the buoys.
import {landmarkSigns} from './parody-names.js'
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),buoy=(x,z,red)=>({t:'buoy',x,z,w:1.1,d:1.1,h:3,red}),Q=Math.PI/2

export default {
  id:'keskus-nautica',name:'Nautica',sign:landmarkSigns.nautica,seed:2336,h:5,
  lift:{x:-11.2,z:6.5,w:2.4,d:2.4},
  links:[1,-1].map((way,i)=>({kind:'escalator',from:0,to:1,foot:[-2.9+i*1.8,-5],top:[-2.9+i*1.8,5],w:1.2,way})),
  doors:[{id:'sadam',label:'sadama pool',near:[1626.5,-418]},{id:'ahtri',label:'Ahtri tänav',near:[1606.7,-252.3]}],
  levels:[
    {n:0,title:'Kaubatänav ja toidupood',
      ring:[[-7.7,-9.5,'ilu,ilu,kingad,sisustus,mängud,loom,kiosk,optika,room:apteek:5.2:-3.4/11.4,ilu,elektroonika'],[65,-9.5,'eat,eat'],[74,-12,'eat,kohv'],[82.4,-14.5,'door:sadam'],[85.8,-7.4,'sisustus'],
        [78.8,-3.4,'kiosk,kohv,glass/10,room:toit:9.4:-15/20,toit/13,sisustus,wall/3'],[16,-3.4,'optika'],[7.7,-.9,'kuld,riided,sisustus,riided,kingad,kingad,sisustus,wall/2,riided,riided,room:sport:6.6:-8/14,kingad'],
        [7.7,79.5,'riided,riided,riided,riided,riided'],[-25.2,79.5,'wall'],[-27.2,81.4,'wall'],[-28.4,81.4,'glass/2.6,door:ahtri/6,glass/2.6'],[-28.4,70.2,'wall'],[-26.9,70.2,'kott'],[-21.2,72.5,'riided,kingad,riided,ilu'],
        [1.9,72.5,'ilu,mängud,riided,riided,raamat,riided,kuld,maius,room:riided:7.4:-10/15.4,wall/3.6'],[1.9,9.4,'riided,wall/4.9'],[-12.6,9.4,'wall'],[-12.6,3.6,'wall'],[-7.7,3.6,'riided,lilled,kott']],
      things:[{t:'ship',x:4.4,z:-.6,w:1.3,d:3.4,h:1.9},buoy(-6.4,-7.6,1),buoy(79.4,-10.9,1),buoy(80.9,-6.2,0),bench(20,-6.4),plant(24,-6.4),bench(44,-6.4),plant(48,-6.4),table(67,-6.5),table(71,-6.5),table(75,-7),plant(63.6,-6.5),
        bench(4.8,20,Q),plant(4.8,26),bench(4.8,44,Q),plant(4.8,50),bench(4.8,64,Q),bench(-12,76),plant(-18,76),board(-25.4,73.6),board(60,-6.5,Q),board(10.6,-2.9,-.3)],
      walks:[[[-5,-8],[62,-8],[73,-9.2],[78,-8.8],[77,-5.2],[62,-4.9],[8,-4.9],[2,-6.6]],[[3.3,12],[3.3,71],[1.6,74],[-20,74],[-23.4,76.4],[-20,78],[6.3,78],[6.3,4],[6.4,-1]]]},
    {n:1,title:'Ilu, mood ja kohvik',voids:[[-3.9,-5,-.1,5]],
      ring:[[-12.6,-10.2,'juuksur,ilu,kohv,ilu'],[8.9,-10.2,'glass,sport,glass/6'],[8.9,10.2,'riided,room:riided:6.8:-9/14.4'],[-12.6,10.2,'wall/4.9,wc/5,sisustus']],
      things:[table(4,-7),table(4,-3.6),plant(7.6,-5),bench(7.9,4,Q),plant(7.8,7.6),buoy(-10.9,-8.4,0),board(-6.8,0,Q)],
      walks:[[[-5.6,-7.4],[1.6,-7.4],[1.8,-1],[5.8,.6],[5.8,7.6],[-7,7.9],[-9,3.4],[-9,-5.4]]]},
  ],
}
