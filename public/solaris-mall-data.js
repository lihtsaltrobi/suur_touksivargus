// B2155: the centre Solaris in Tallinn as a mall-rules.js centre, from the car park (−2) to the top (4): the hall with the
// escalators one over another, the long street of shops to the east door and the one to Estonia puiestee, the food shop
// below, the bookshop and the food tables over them, the cinema's foyer, the cafés on top. The walks follow the rooms mapped
// in OpenStreetMap (© OpenStreetMap contributors, ODbL, looked at on 31.12.2026, docs/indoor-plans.md), turned straight and
// as large as life; the two topmost floors and the car park are rounded, the shops are the game's own.
import {landmarkSigns} from './parody-names.js'
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),Q=Math.PI/2
// The escalators lie in two rows, the floors by turns: up to an odd floor in the south row, to an even one in the north.
const pair=(from,z,foot,top)=>[1,-1].map((way,i)=>({kind:'escalator',from,to:from+1,foot:[foot,z+i*1.8],top:[top,z+i*1.8],w:1.2,way}))
const south=from=>pair(from,1.5,-46,-36),north=from=>pair(from,-4.2,-36,-46),S=[-46,.5,-36,4.3],N=[-46,-5.2,-36,-1.4]

export default {
  id:'keskus-solaris',name:'Solaris',sign:landmarkSigns.solaris,seed:2157,h:5,
  lift:{x:-57.3,z:5.8,w:2.4,d:2.4},
  links:[...south(-2),...north(-1),...south(0),...north(1),...south(2),...north(3)],
  doors:[{id:'vabaduse',label:'Vabaduse väljaku pool',near:[943.5,502.6]},{id:'estonia-pst',label:'Estonia puiestee',near:[999.7,549.4]},{id:'kagu',label:'kagupoolne uks',near:[1020.8,596]}],
  levels:[
    {n:-2,title:'Parkla',ring:[[-61,-9,'wall/4,park,park,wall/4'],[-30,-9,'wall,park,wall'],[-30,9,'wall/4,park,park,wall/4'],[-61,9,'wall']],
      things:[plant(-31.6,-7),board(-51,-3,Q),bench(-31.6,0,Q)],walks:[[[-52,-7],[-33.5,-5],[-33.5,3],[-37,6.6],[-50,7]]]},
    {n:-1,title:'Toidupood ja teenused',voids:[S],
      ring:[[-61,-10.7,'sisustus,kohv,wall/4,loom,ilu,alko,kiosk'],[-13.5,-10.7,'pagar'],[-13.5,-3.5,'glass'],[-23,-3,'glass'],[-23,1.7,'wall'],[-32,2,'wall'],[-32,6,'glass'],[-38,12,'room:toit:7:-9/14.8'],[-53,12,'kingsepp,juuksur'],[-61,6,'sisustus,lilled,kalts']],
      things:[bench(-27,-1.6),plant(-23.6,-7),bench(-52,8.4),plant(-48,8.4),board(-51,-2,Q),board(-31,-4,Q)],
      walks:[[[-58,-8.4],[-18,-8.4],[-16,-6],[-33,-6],[-34,0],[-34.4,5],[-39,8],[-49,6.4],[-53.5,2],[-59.6,-2]]]},
    {n:0,title:'Kauplused',voids:[N],
      ring:[[-77.5,-8.5,'eat,eat,eat'],[-58.5,-8.5,'optika'],[-50,-11,'optika,riided'],[-35,-9,'ilu'],[-26,-8.8,'kuld'],[-17,-11.2,'eat,kohv'],[-9,-20,'wall,door:estonia-pst/6,wall'],[-2.4,-20,'kiosk,wall/7.6'],[-11,-11.3,'wall/8,kott,room:riided:8:-11/17,ilu,kingad,riided,elektroonika'],
        [43,-11.3,'wall,door:kagu/6,wall'],[43,-2.7,'wall'],[41,7.2,'glass'],[46,19,'glass,glass'],[46,41,'glass'],[33,41,'wall'],[37,28,'wc/5,glass'],[33,10,'wall'],[31,-3.4,'riided,kott,mängud,kingad,kingad,ilu'],[-11,-3.4,'kuld'],[-23,1,'riided'],[-29,1.5,'riided,apteek'],
        [-38,12,'raamat,maius'],[-54,11.5,'juuksur,kiosk,lilled'],[-66,0,'wall'],[-67,-3.6,'sport'],[-77.5,-3.6,'door:vabaduse']],
      things:[bench(-5,-7.3),plant(-1,-7.3),bench(12,-7.3),plant(16,-7.3),bench(28,-7.3),bench(41,30,Q),plant(41,24),plant(41,36),board(-72,-6),board(-10,-15.4),board(38,-7.3,Q),board(-50.6,7)],
      walks:[[[-74,-7],[-60,-7],[-50,-9],[-35,-7],[-25,-6.8],[-14,-9.4],[41,-9.6],[41,-4.8],[-11,-5.2],[-24,-.6],[-33,2],[-37,9],[-53,8.6],[-53,3.2],[-60.6,2.4],[-62.4,-4],[-65,-4.8],[-74,-4.8]],[[36,-2],[38,8],[43,20],[43,38],[36,39],[39,28],[35,10]]]},
    {n:1,title:'Söögikohad ja raamatud',voids:[S],
      ring:[[-62.5,-3,'eat'],[-54.5,-8,'eat,eat,glass'],[-36,-8,'ilu,maius'],[-23,-8,'room:raamat:7:-9/14.8'],[-11,-20,'glass'],[0,-20,'raamat,mängud,wall'],[-13,-8,'elektroonika'],[-13,.5,'mängud'],[-18,6.3,'eat,kohv'],[-33.5,6.3,'eat'],[-41,12.4,'eat,eat'],[-54.5,11,'eat'],[-62.5,5.6,'eat']],
      things:[table(-28,-2),table(-24,-2),table(-28,2),table(-24,2),table(-19,-2),plant(-16.4,1),table(-49.6,8.6),table(-45.6,8.6),plant(-52.6,-5),board(-51,-1,Q),board(-31.5,0,Q)],
      walks:[[[-59,-2.6],[-54,-5.8],[-38,-6.6],[-32,-5.6],[-22,-5.4],[-9,-17.6],[-5,-17.6],[-16,-6.4],[-16,-2],[-21.4,4.4],[-32,4.6],[-41,6.4],[-52.6,6.4],[-52.8,2.8],[-60.6,2]]]},
    {n:2,title:'Kinofuajee',voids:[N],
      ring:[[-61,-8,'raamat,mängud,maius,elektroonika'],[-28,-8,'glass,eat,glass'],[-4,-8,'wall'],[-4,4.5,'glass,glass,wc/5'],[-28,4.5,'wall'],[-28,9,'kiosk,kohv,glass/8,mängud'],[-61,9,'glass']],
      things:[bench(-22,-1.8),plant(-18,-1.8),bench(-14,-1.8),plant(-31,6.6),board(-8,-1.8,Q),board(-51,-3,Q),table(-49,7),table(-45,7)],
      walks:[[[-59,-6.6],[-30,-6.6],[-6,-6],[-6,2.8],[-30,3],[-33.4,5.6],[-52.6,5.4],[-52.8,2.8],[-59.6,2]]]},
    {n:3,title:'Restoranid',voids:[S],
      ring:[[-61,-9,'eat,eat,eat,eat'],[-30,-9,'glass'],[-30,9.5,'kohv,eat,glass'],[-61,9.5,'glass']],
      things:[board(-51,-3,Q),table(-33,-1),table(-33,3),table(-50,-2),table(-50,1.4),table(-39,8.2),table(-43,8.2),plant(-33,6.6),plant(-49,-5)],walks:[[[-59,-7],[-35,-6.8],[-35,5.6],[-52.6,6],[-52.8,2.8],[-59.8,2]]]},
    {n:4,title:'Katusekohvik',voids:[N],sky:true,
      ring:[[-71,-8.5,'glass/8,kohv,glass'],[-32,-8.5,'glass'],[-32,9.5,'glass,kohv,glass/8'],[-71,9.5,'glass']],
      things:[board(-51,-3,Q),table(-67,-4),table(-67,0),table(-67,4),table(-62,-2),plant(-62,2),bench(-32.9,4,Q),plant(-33,0),table(-50,2),table(-46,2),table(-42,2)],walks:[[[-64.4,-6.6],[-34.9,-6.8],[-34.9,6],[-52.6,7.6],[-52.8,2.8],[-60.4,2.8],[-64.4,6]]]},
  ],
}
