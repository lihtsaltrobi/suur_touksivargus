// B2336: Magistrali keskus in Mustamäe as a mall-rules.js centre, its three floors: the basement shop floor with the door
// down by Sõpruse puiestee, the street floor with the passages from the west and the south door and the big food shop, and the fashion
// floor with the way to the car park. The walks, the two escalators one over another and the kinds of shops follow the
// rooms mapped in OpenStreetMap (© OpenStreetMap contributors, ODbL, looked at on 1.1.2027, docs/indoor-plans.md), as large
// as life, their walls slanting to the escalators as there; the lift stands in the hall, not by the toilets, and the shops
// are the game's own. The row of eateries with doors of their own along the south wing is left out.
import {landmarkSigns} from './parody-names.js'
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),Q=Math.PI/2
// Down the escalators lie in the north row, up in the south one; both begin on the street floor's west side.
const pair=(from,z,foot,top)=>[1,-1].map((way,i)=>({kind:'escalator',from,to:from+1,foot:[foot,z+i*1.8],top:[top,z+i*1.8],w:1.2,way}))

export default {
  id:'keskus-magistrali',name:'Magistrali keskus',sign:landmarkSigns.magistrali,seed:2337,h:5,
  lift:{x:-10.2,z:1.5,w:2.4,d:2.4},
  links:[...pair(-1,-4.4,5,-5),...pair(0,.6,-5,5)],
  // The south door is at the end of an open arcade in truth; the game's house is filled there, so it hangs on the arcade's wall.
  doors:[{id:'mag-laas',label:'läänepoolne uks',near:[-2083.4,4142.7]},{id:'mag-louna',label:'lõunapoolne uks',near:[-2052.1,4174.4]},{id:'mag-all',label:'Sõpruse puiestee, alumine uks',near:[-2044.7,4100.9]}],
  levels:[
    {n:-1,title:'Alumine korrus',
      ring:[[-2.7,-32.5,'door:mag-all'],[.6,-35.8,'wall'],[3.3,-33.1,'wall'],[6.5,-36.2,'sisustus'],[11.5,-31.2,'sisustus,apteek'],[2.6,-22.4,'kott'],[1.4,-15.3,'kott,raamat,ilu,ilu'],[18.8,2.1,'ilu,mängud'],[27,-6.2,'wall'],[31.1,-2.2,'room:riided:7.4:-10/15.4,wall'],
        [20,9.1,'riided,riided'],[11,.1,'riided,riided'],[2.7,8.5,'riided'],[-.6,5.2,'kalts,wall/4'],[-12.6,5.2,'room:kalts:4:-3.4'],[-12.6,-3.1,'ilu,lilled'],[-5.8,-10,'elektroonika'],[-4.3,-17.5,'ilu,ilu'],[-2.3,-27.7,'kingsepp'],[-.2,-29.9,'wall']],
      things:[bench(8.4,-3,Q),plant(9.4,1),bench(28,-3.9,-Q/2),board(-.8,-13.4,Q),board(-7.6,4.2)],
      walks:[[[1,-31.6],[4.6,-31.6],[1,-26],[-1,-16],[-3,-8],[-7.4,-3.4],[-7.6,-.6],[-1,2.6],[8,.4],[10.8,-2.6],[21.2,6.4],[26.4,.8],[24.4,-1.2],[19.4,4],[9.6,-4.4],[-.4,-12.6],[.6,-24]]]},
    {n:0,title:'Tänavakorrus ja toidupood',voids:[[-5,-5.4,5,-1.6]],
      ring:[[-31.4,3.1,'pagar,kohv'],[-17.6,3.1,'kuld,ilu,kiosk'],[-5.2,-10.4,'kingsepp'],[-9.6,-14.8,'juuksur'],[-5.2,-19.2,'room:toit:9.4:-14/20,toit'],[15.5,1.5,'wall'],[18.4,-1.4,'glass,glass,wc/5'],[29.3,9.5,'wall'],[26.4,12.4,'wall'],[23.6,9.6,'wall'],[21.2,12,'lilled,wall/1.6'],
        [26.4,18.3,'loom'],[22.5,22,'elektroonika,raamat,room:apteek:5.2:-3.4/11.4,sisustus,kingsepp'],[-.5,42.4,'door:mag-louna'],[-4.5,38.5,'sisustus'],[1.1,32.9,'kuld'],[4.3,29.8,'glass,optika/7.4'],[17,16.4,'optika,ilu'],[8.3,8.3,'kuld,optika,room:apteek:5.2:-3.4/11.4,kiosk,elektroonika'],[-31.4,8.3,'door:mag-laas']],
      things:[bench(8.6,-2.4,Q),plant(8.6,.6),bench(-3.4,-13,1.5*Q),plant(-5.4,-15),bench(-22,5.7),plant(-18.4,5.7),plant(8,4.2),bench(11.2,27.3,Q/2),plant(8.4,30.1),board(-13.4,5.9),board(15.6,7.4,Q/2),board(1,37.4,-Q/2)],
      walks:[[[-28.6,4.6],[-15,4.6],[-7.2,4.8],[-7.4,-5],[-4.6,-7.2],[3.8,-7.4],[7,-5],[6.6,1],[11,3],[16.6,1.6],[20.6,7.4],[19.6,13],[22.4,18],[18,23.4],[3.4,36.4],[1.4,35.4],[18.8,17],[9.6,7],[-28.6,7]]]},
    {n:1,title:'Moekorrus',voids:[[-5,-.4,5,3.4]],
      ring:[[-15.6,2.3,'kingad'],[-11.4,-2.1,'riided,riided,room:riided:6.5:-8/13.6'],[6.3,-20.1,'mängud,riided'],[18.3,-8.6,'riided,riided,kott,riided'],[38.6,11.1,'park'],[35.1,14.6,'riided'],[27.8,7.3,'wall'],[25.9,9.3,'riided,riided'],
        [15.5,-1,'riided,kingad'],[6.3,8.4,'kingad,juuksur,kingad'],[-15.6,8.4,'riided']],
      things:[bench(4,-9.4,Q/2),plant(6.4,-12),bench(-1,-4),plant(3,-4),bench(24.6,2.4,-Q/2),board(9.4,-3.4,Q),board(-7.4,4.5,Q)],
      walks:[[[-6.3,6.4],[-6.4,-3.4],[5,-16.2],[7.4,-15.6],[17,-6],[34.6,10.4],[32.6,10.8],[16.2,-3.6],[13,-2],[7.6,4.6],[5.4,6]]]},
  ],
}
