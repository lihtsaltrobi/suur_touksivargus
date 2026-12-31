// B2155: Kristiine keskus in Tallinn as a mall-rules.js centre, both its floors of shops (it was one gallery before, B1442).
// The walks (the loop at the Endla door, the long passage past the food shop, the one to the south door, the ring upstairs)
// follow the rooms mapped in OpenStreetMap (© OpenStreetMap contributors, ODbL, looked at on 31.12.2026,
// docs/indoor-plans.md), turned straight and 0.8 of life; the shops are the game's own, their kinds mostly too.
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a}),Q=Math.PI/2

export default {
  id:'keskus-kristiine',name:'Kristiine keskus',seed:2156,h:5,
  lift:{x:41.8,z:8.6,w:2.4,d:2.4},
  links:[
    {kind:'escalator',from:0,to:1,foot:[36,62],top:[36,52],w:1.2,way:1},{kind:'escalator',from:0,to:1,foot:[37.8,62],top:[37.8,52],w:1.2,way:-1},
    {kind:'stairs',from:0,to:1,foot:[-36,-37.6],top:[-46,-37.6],w:2,way:0},
  ],
  doors:[{id:'endla',label:'Endla tänav',near:[-663.6,1243.6],porch:2.4},{id:'tulika',label:'lõunapoolne uks',near:[-467.3,1407.5],porch:2.4}],
  levels:[
    {n:0,title:'Peakäik ja toidupood',
      ring:[[-54.5,-90,'wall/.4,door:endla/5.2,wall/.4'],[-48.5,-90,'lilled,kiosk'],[-48.5,-79,'kohv,pagar,kingsepp'],[-27.5,-79,'juuksur,kalts,riided,sisustus,kuld,ilu'],[-27.5,-41.5,'optika,elektroonika,glass/8,raamat,maius,sport,kuld,ilu,kott'],[41,-41.5,'loom'],
        [47,-36,'sisustus,room:riided:8:-11/17,elektroonika,wall/9,room:apteek:5.2:-3.4/11.4,riided,sport,kingad,riided,mängud,raamat,juuksur,ilu'],[47,88,'door:tulika'],[42,88,'kiosk,lilled,maius'],[42,68,'eat,eat'],[26,68,'eat,eat,eat'],[26,45.5,'wc/5,raamat'],
        [40.2,45.5,'kiosk,kuld,room:raamat:7:-9/14.8,ilu,optika,riided,kingad,sport,elektroonika,mängud'],[40.2,-33,'wall'],[37,-36,'riided,wall/4,room:toit:9.4:-15/20,toit,alko,pagar,glass/14,wall'],[-59,-36,'kalts,raamat,loom,juuksur,ilu,mängud'],[-59,-79.5,'wall'],[-54.5,-79.5,'kiosk']],
      blocks:[[[-54,-74,'kohv,kiosk'],[-32.5,-74,'elektroonika,kuld,kott,riided'],[-32.5,-43,'sisustus,maius'],[-54,-43,'kingad,ilu,elektroonika,kingsepp']]],
      things:[bench(-15,-39.4),plant(-9,-39.4),bench(12,-39.4),bench(43.6,-22,Q),plant(43.6,-16),bench(43.6,30,Q),plant(43.6,36),table(30,51),table(30,55),table(30,59),plant(33,65.6),board(-51.5,-76.4),board(43.6,0),board(39.8,57,Q),board(-30.2,-47,0)],
      walks:[[[-57.4,-77],[-30,-77.4],[-29,-44],[-30.6,-40.8],[-52,-40.8],[-57.4,-42]],[[-24,-40.8],[38,-40.9],[42,-37],[42,-33],[38,-37.4],[-24,-37.4]],[[45.4,-30],[45.4,84],[43.4,84],[45.3,60],[41.9,42],[41.9,14],[45.4,6],[41.9,2],[41.9,-30]]]},
    {n:1,title:'Mood, lapsed ja söögikohad',voids:[[35,52,38.8,62],[-46,-38.7,-36,-36.5]],
      ring:[[-56,-41.5,'riided,riided,wall/4,kingad,ilu,kott,riided,kuld,sport,optika,riided'],[48.5,-41.5,'mängud,riided'],[48.5,-20,'mängud'],[42.3,-12,'juuksur'],[42.3,-6,'raamat'],[49.5,0,'wall/3,park'],[49.5,11.5,'glass'],[38.5,11.5,'kohv'],[38.5,0,'wall'],[36,-2.2,'kohv'],[31,-2.2,'kott'],
        [25,4.7,'wall/3,wc/5,elektroonika,sisustus,riided'],[25,35,'sport'],[28,45,'riided,kingad'],[47,45,'eat,eat,eat,eat'],[47,68,'eat,eat,eat'],[22.4,68,'eat,riided,riided'],[22.4,47.6,'wall'],[20.5,45,'riided,riided,kingad,optika'],[11.5,16,'riided,ilu'],[-3,16,'wall'],[-6.5,12.7,'kingad,riided,kingad'],[-27,12.7,'kingad,sisustus,ilu,riided,riided'],
        [-50,-10,'wall'],[-52.7,-10,'kingad,kalts,riided'],[-52.7,-35.5,'wall'],[-56,-35.5,'sport']],
      blocks:[[[-47.8,-35.8,'glass/12.4,riided,room:riided:7.4:-10/15.4,kingad,riided'],[8,-36.3,'kiosk'],[11,-32.3,'riided,kott'],[23,-32.3,'ilu'],[27,-37.2,'kuld'],[35,-37.2,'juuksur'],[41,-32,'optika,kiosk'],[41,-22,'riided,riided,sport'],[19,0,'ilu'],[19,7,'riided,kingad,room:sport:6.6:-8/14,riided,maius'],[-25,7,'mängud,riided,riided'],[-47.8,-18,'riided,kuld']]],
      things:[bench(-15,-39.6),plant(-9,-39.6),bench(17,-37),plant(17,-34.4),bench(44.8,-28,Q),plant(44.8,-34),bench(-8,9.8),plant(5,12),bench(22,20,Q),plant(22,28),...[49,53.5,58,62.5].map(z=>table(43.4,z)),...[53.5,58,62.5].map(z=>table(28,z)),plant(33,66),board(-27,-40),board(46.6,3,Q),board(30,48)],
      walks:[[[-50,-38.4],[-49,-39.8],[-34.5,-39.9],[-32,-38],[9,-38.4],[13,-39.6],[38,-40],[46.7,-37],[46.7,-20],[21.2,4],[20.2,13.8],[4,14.2],[-6,11.4],[-26,11.3],[-51.4,-13]],[[23.6,8],[23.5,34],[25,46.4],[32,50],[32.4,64],[24.6,65],[24.4,46],[20.6,34],[20.4,8]]]},
  ],
}
