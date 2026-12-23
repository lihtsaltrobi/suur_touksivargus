// B1409: Viru keskus in Tallinn as a mall-rules.js centre, all its floors with shops (−1 to 3). Drawn anew from what the
// centre's own public visitor plan shows (https://virukeskus.com/en/houseplan, looked at on 24.12.2026, see
// docs/indoor-plans.md): the ring walk round a middle block, the wide hall with the escalators, the food hall at the park
// side, the passages to Narva maantee and along Laikmaa, the shop row under them, the food shop below and the big
// bookshop on top. Sizes are rounded and somewhat smaller than life, the shops are the game's own. Nothing of the
// plan's picture or texts is here.
const loop=(a,b,c,d,e,f,g)=>[[51,22,a],[44,36,b],[30,45,c],[8,49,d],[-14,46,e],[-28,36,f],[-35,25,g]]
const block=(top,...s)=>[[-22,13,top],[38,13,s[0]],[44,17,s[1]],[44,24,s[2]],[36,34,s[3]],[22,41,s[4]],[6,43.5,s[5]],[-12,40,s[6]],[-24,31,s[7]],[-29,22,s[8]],[-28,16,s[9]]]
const bench=(x,z,a=0)=>({t:'bench',x,z,w:2.4,d:.7,h:.5,a}),plant=(x,z)=>({t:'plant',x,z,w:1.1,d:1.1,h:.9}),table=(x,z)=>({t:'table',x,z,w:2.3,d:.95,h:.76})
const board=(x,z,a=0)=>({t:'board',x,z,w:1.3,d:.3,h:2.2,a})

export default {
  id:'keskus-viru',name:'Viru keskus',seed:1409,h:5,
  lift:{x:32.2,z:7.2,w:2.4,d:2.4},
  // Escalators in pairs, up and down; stairs between the upper floors.
  links:[
    {kind:'escalator',from:-1,to:0,foot:[38,10.35],top:[48,10.35],w:1.2,way:1},{kind:'escalator',from:-1,to:0,foot:[38,12.15],top:[48,12.15],w:1.2,way:-1},
    {kind:'escalator',from:0,to:1,foot:[46,2.8],top:[36,2.8],w:1.2,way:1},{kind:'escalator',from:0,to:1,foot:[46,4.6],top:[36,4.6],w:1.2,way:-1},
    {kind:'escalator',from:1,to:2,foot:[14,.5],top:[4,.5],w:1.2,way:1},{kind:'escalator',from:1,to:2,foot:[14,2.3],top:[4,2.3],w:1.2,way:-1},
    {kind:'stairs',from:1,to:2,foot:[18,6.2],top:[28,6.2],w:2.4,way:0},
    {kind:'escalator',from:2,to:3,foot:[28,-.5],top:[18,-.5],w:1.2,way:1},{kind:'escalator',from:2,to:3,foot:[28,1.3],top:[18,1.3],w:1.2,way:-1},
    {kind:'stairs',from:2,to:3,foot:[4,6.2],top:[14,6.2],w:2.4,way:0},
  ],
  // near: a point of the city by the real door; the house wall nearest to it gets the game's door (malls.js).
  doors:[
    {id:'tammsaare',label:'Tammsaare park',near:[1153.7,238.5]},{id:'narva',label:'Narva maantee',near:[1226.3,172.4]},
    {id:'estonia',label:'Estonia puiestee',near:[1175,299.8]},{id:'laikmaa',label:'Laikmaa tänav',near:[1300.2,226]},
    {id:'laikmaa-all',label:'Laikmaa tänav, alumine uks',near:[1298.9,209]},
  ],
  levels:[
    {n:-1,title:'Toidupood ja teenused',
      ring:[[-12,-4,'kiosk,kingsepp,elektroonika,ilu,alko,pagar,lilled,loom'],[50,-4,'wall/5,bus,wall/5'],[50,15,'kiosk,maius,juuksur,wc/5,sisustus,raamat,ilu,kalts'],[-12,15,'room:toit:9.4:-15']],
      things:[bench(4,5.5),bench(16,5.5),plant(10,5.5),plant(22,5.5),board(-2,5.5,Math.PI/2),board(30.2,1.5)],
      walks:[[[-9,-1],[29,-1],[36,3],[47,2],[47,7.6],[36,7.8],[29,12.2],[-9,12]]]},
    {n:0,title:'Laikmaa käik',voids:[[38,9.2,48,13.2]],
      ring:[[30,-2,'kiosk,loom'],[44,-2,'loom,kingsepp,eat,juuksur,alko,kiosk'],[44,-42,'glass'],[51,-42,'elektroonika,sisustus,ilu,lilled,kalts,pagar'],
        [51,-2,'wall'],[57,-2,'wall,door:laikmaa-all/6,wall'],[57,15,'wall'],[51,15,'raamat,maius,sisustus,ilu'],[51,45,'wc'],[44,45,'juuksur/8,room:loom:5.2:-3.4/11,kiosk,ilu'],[44,15,'sisustus,maius'],[30,15,'kohv,glass,kohv']],
      things:[bench(47.5,-14,Math.PI/2),bench(47.5,-28,Math.PI/2),bench(47.5,28,Math.PI/2),plant(47.5,-21),plant(47.5,36),board(53.5,-.4),board(47.5,21)],
      walks:[[[45.7,-39],[49.3,-39],[49.3,-4],[49.6,.6],[45.7,-.4]],[[45.7,17],[49.3,17],[49.3,42],[45.7,42]]]},
    {n:1,title:'Peahall ja toidutänav',voids:[[36,1.8,46,5.6]],
      ring:[[-64,4.5,'riided,ilu,kingad,riided'],[-35,4.5,'sport,riided,elektroonika,riided,kuld'],[-35,-38,'wall,door:narva/6,wall'],[-24,-38,'riided,raamat,ilu,riided,kingad'],[-24,4.5,'optika,optika'],
        [-10,4.5,'riided,riided'],[2,-5,'riided,ilu'],[14,-9,'room:apteek:5.2:-3.4/11.4,kuld'],[31,-9,'kuld'],[33,-2,'kiosk,kohv'],
        [45,-2,'ilu,kiosk,maius,pagar,kuld'],[45,-40,'wc'],[51,-40,'lilled,maius,elektroonika,elektroonika,mängud,kuld'],[51,0,'kuld,ilu'],[64,0,'wall,door:laikmaa/6.4,wall'],[64,15,'kohv,raamat'],
        [51,15,'kiosk'],...loop('riided,riided','riided,kingad','riided,sport,riided','ilu,riided,riided','kingad,riided','riided,ilu','sisustus,riided'),[-38,13,'wall'],
        [-44,13,'eat,eat,eat,eat,eat,eat'],[-44,50,'eat,door:estonia/6,eat'],[-64,50,'eat,eat,glass/8,eat,eat,eat'],[-64,13,'wall,door:tammsaare/6,wall']],
      blocks:[block('ilu/7,riided,room:riided:6.8:-9/14.4,kuld/6,riided,ilu','kingad','riided','riided,riided','riided,mängud','kingad,riided','sport,riided','riided,ilu','kingad','ilu','riided')],
      things:[...[17,23.5,30,36.5,43].flatMap(z=>[table(-58,z),table(-54,z),table(-50,z)]),plant(-54,20.2),plant(-54,39.8),bench(-29.5,-12,Math.PI/2),bench(-29.5,-26,Math.PI/2),plant(-29.5,-19),bench(-1,9.2),bench(48,-14,Math.PI/2),bench(48,-28,Math.PI/2),
        plant(8,8.6),plant(48,-21),bench(48.9,21.6,Math.PI/2),board(-40,8.8,Math.PI/2),board(23,-3.4),board(55,7.5,Math.PI/2)],
      walks:[[[-46,7],[-20,7],[-8,8.6],[-2,11],[29,11],[34.4,9.6],[34.4,0],[29,-4],[16,-4],[4,-1.8],[-6,6]],[[47.5,8],[47.5,16],[46,24],[39,35],[27,42.6],[7,46.2],[-13,43],[-26,33.6],[-32,23.5],[-33,14],[-24,10.8],[30,11.2]],[[46.4,-37],[49.6,-37],[49.6,-3],[46.4,-3]],[[-61,15],[-47,15],[-47,47],[-61,47]],[[-32,-34],[-27,-34],[-27,1],[-32,1]]]},
    {n:2,title:'Mood ja vaba aeg',voids:[[4,-2,28,8]],
      ring:[[-36,4.5,'room:sport:7:-9/14.8,riided'],[-10,4.5,'riided,riided'],[2,-5,'riided,kingad'],[14,-9,'riided,kingad,riided'],[31,-9,'kuld'],[33,-2,'kohv,kingad'],
        [45,-2,'kingad,kingad,riided'],[45,-28,'glass'],[51,-28,'riided,riided,kingad,kingad,riided,ilu'],[51,15,'kott'],...loop('riided,riided','riided,riided','sport,riided,ilu','riided,riided,riided','sisustus,sisustus','sport,riided','riided,kingad'),[-38,13,'wall']],
      blocks:[block('riided,sport,riided,kingad,ilu,riided','kuld','riided','ilu,riided','riided,kingad','sisustus,riided','riided,kott','riided,riided','sport','riided','ilu')],
      things:[bench(-22,9),bench(-14,9),plant(-18,9),bench(48,-10,Math.PI/2),plant(48,-17),bench(48.9,21.6,Math.PI/2),plant(-35.6,12.4),board(-1.6,6.6,Math.PI/2),board(38.5,3)],
      walks:[[[-33,7],[-9,7],[-2,1],[5,-4],[16,-5.4],[29.6,-4],[34.6,2],[34.6,10.4],[20,11],[-20,11.2],[-33,11]],[[47.5,8],[47.5,16],[46,24],[39,35],[27,42.6],[7,46.2],[-13,43],[-26,33.6],[-32,23.5],[-33,14.4],[-24,10.8],[30,11.2]],[[46.4,-25],[49.6,-25],[49.6,-3],[46.4,-3]]]},
    {n:3,title:'Raamatud ja kohvik',voids:[[4,-2,14,8],[18,-2,28,8]],sky:true,
      ring:[[-10,4.5,'eat,mängud'],[2,-5,'raamat,sisustus'],[14,-9,'mängud,sisustus,ilu'],[31,-9,'wall'],[33,-2,'glass'],[42,-2,'wall/4,park,wall/4'],[42,14,'glass,room:raamat:13.6:-14/28,glass'],[-10,14,'wall']],
      things:[table(-5,6.4),table(-5,9),table(-1.4,11.6),plant(-8,12),plant(39.5,11.5),bench(38,2,Math.PI/2),board(36,-.6)],
      walks:[[[1.8,1],[2,-2.6],[6,-4],[16,-5.4],[29.6,-4],[34.6,2],[36,10],[26,11],[2.6,10.4]]]},
  ],
}
