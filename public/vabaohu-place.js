// B1802: the Estonian Open Air Museum at Rocca al Mare, where everything stands. Outlines, ways, ponds and fences are those of
// OpenStreetMap, which house is which and what it is built of comes from the museum's pages (docs/open-air-museum.md has the table).
// Pure: vabaohu-art.js draws it, tests/vabaohu.test.mjs checks it. Metres in the world; a is rotation.y; a house's front is its side s.
export const TILE=300
export const owns=(t,x,z)=>Math.round(x/TILE)*TILE===t.x&&Math.round(z/TILE)*TILE===t.z
export const centre={x:-5480,z:430},reach=760
const box={x0:-5935,x1:-5060,z0:40,z1:905}
export const near=t=>t.x>box.x0-150&&t.x<box.x1+150&&t.z>box.z0-150&&t.z<box.z1+150
// ---- The fence round it: the road side from the shore to the gate and on east.
export const boundary=[[-6087.6,98.2],[-6060.2,198.8],[-5993.7,443.4],[-5914.3,575.5],[-5739.6,699.4],[-5521.7,853.9],[-5492.6,812.6],[-5489,807.4],[-5480.7,813],[-5468.4,821.5],[-5456.1,829.7],[-5451.3,833],[-5430.5,848.9],[-5419.5,853.1],[-5353.1,861],[-5336.2,862.5],[-5270.8,864.9],[-5272.1,907.6],[-5072,918]]
const shore=[[-5062,560],[-5095,500],[-5118,440],[-5106,398],[-5175,352],[-5240,280],[-5330,215],[-5420,160],[-5560,105],[-5680,60],[-5750,-10],[-5880,-140],[-5960,-160],[-6050,-40]]
const area=[...boundary,...shore]
export const within=(line,x,z)=>{let c=false;for(let i=0,j=line.length-1;i<line.length;j=i++){const [a,b]=line[i],[d,e]=line[j];if(b>z!==e>z&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
export const inside=(x,z)=>x<-5060&&x>-6100&&within(area,x,z)
// The mapped houses that ours stand for: all of the museum but its working yard in the west and the stage's tent.
export function replaced(line){
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [u,v] of line){a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}
  const x=(a+b)/2,z=(c+d)/2
  return x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1&&inside(x,z)
}
// ---- What a house of each use has in its walls, as shares of its length. s front, n back.
const open={
  rehi:[['s',.07,'window'],['s',.17,'window'],['s',.29,'half'],['s',.38,'hatch'],['s',.6,'gate'],['s',.88,'hatch'],['n',.4,'gate'],['n',.78,'window'],['n',.9,'window'],['w',.35,'window'],['w',.65,'window']],
  ait1:[['s',.5,'half']],ait2:[['s',.27,'half'],['s',.73,'half']],ait3:[['s',.18,'half'],['s',.5,'half'],['s',.82,'half']],ait4:[['s',.13,'half'],['s',.38,'half'],['s',.63,'half'],['s',.88,'half']],
  laut:[['s',.2,'half'],['s',.62,'gate'],['n',.3,'hatch'],['n',.7,'hatch']],kuur:[['s',.5,'gate']],saun:[['s',.28,'half'],['s',.72,'hatch']],
  maja:[['s',.1,'pane'],['s',.26,'pane'],['s',.44,'half'],['s',.64,'pane'],['s',.86,'pane'],['n',.2,'pane'],['n',.5,'pane'],['n',.8,'pane'],['w',.35,'pane'],['w',.65,'pane'],['e',.35,'pane'],['e',.65,'pane']],
  sepp:[['s',.4,'gate'],['w',.5,'hatch']],none:[]
}
const log={all:'log'},stone={all:'stone'},field={all:'field'},board={all:'board'}
const RED=0x8c2f28,WINE=0x5b2a27,OCHRE=0xc98f3a,PALE=0xcfc7b4,TAR=0x4a3d33,TIN=0x8b98a3,TILES=0x9c4a38,ROSE=0xb98b80
// farm, x, z, a, l, d, h, rise, use, the rest. Turned so that its front looks at its farm's yard.
const yards={sassi:[-5427,728],kostri:[-5303,703],nuki:[-5238,682],harja:[-5181,560],pulga:[-5121,606],aarte:[-5140,404],sepa:[-5550,650],rusi:[-5832,190],ritsu:[-5846,262],jaagu:[-5586,312],juri:[-5624,200],roosta:[-5555,205],kolga:[-5536,259],
  villa:[-5400,388],gate:[-5470,850],rand:[-5640,140],peipsi:[-5845,68],setu:[0,0],kool:[-5545,535],valve:[-5520,812]}
const row=(id,farm,x,z,a,l,d,h,rise,use,more={})=>{
  const y=more.front||yards[farm]
  if(y&&(y[0]-x)*Math.sin(a)+(y[1]-z)*Math.cos(a)<0)a+=Math.PI
  a=Math.atan2(Math.sin(a),Math.cos(a))
  const w=more.walls||log
  return {id,farm,x,z,a,l,d,h,rise,use,...more,walls:w,open:(more.open||open[use]).map(([k,q,kind])=>[k,q*(k==='s'||k==='n'?l:d),kind])}
}
export const houses=[
  // The gate: the ticket office and shop, the guards' house.
  row('kassa','gate',-5438,836.7,-.594,25.6,10.4,2.9,3.6,'none',{name:'Kassa ja muuseumipood',walls:board,paint:TAR,roof:'shingle',posts:true,open:[['s',.16,'pane'],['s',.3,'ticket'],['s',.5,'half'],['s',.7,'pane'],['s',.86,'pane'],['n',.3,'pane'],['n',.7,'pane'],['w',.5,'pane']]}),
  row('valve','valve',-5535,792,.88,19,8.6,3,3.6,'maja',{name:'Valvemaja',walls:{all:'siding'},paint:0xd8cfae,roof:'sheet',tone:TILES,chimneys:[.3]}),
  row('valvekuur','valve',-5512,789.4,-.68,19,8,2.8,2.6,'kuur',{walls:{all:'siding'},paint:0xd8cfae,roof:'sheet',tone:TILES}),
  row('valvelaut','valve',-5551.5,800.2,-.907,13.1,7.9,3,3,'laut',{walls:board,roof:'shingle'}),
  row('hoidla','valve',-5453.8,801.3,-.527,5,4,2.2,1.6,'saun',{roof:'board'}),
  // Lääne-Eesti.
  row('sassi','sassi',-5415.4,715,-.283,29.7,11.9,2.3,6.3,'rehi',{name:'Sassi-Jaani rehielamu'}),
  row('sassiait','sassi',-5448.6,735.1,1.526,21.7,8.9,2.4,4.4,'ait3',{name:'Sassi-Jaani ait',porch:true}),
  row('sassilaut','sassi',-5425.8,755.7,-.181,20.6,8.2,2.2,4.4,'laut',{name:'Sassi-Jaani laut'}),
  row('kostri','kostri',-5289,690.9,-.541,23.7,10,2.2,5.4,'rehi',{name:'Köstriaseme rehielamu'}),
  row('kostrilaut','kostri',-5322.4,684.3,.97,12.2,8.8,2.1,4.2,'laut'),
  row('kostrikook','kostri',-5318.7,709.8,.857,4,4,1.9,2.2,'ait1',{hip:1.3}),
  row('kostririie','kostri',-5286.4,719.9,-1.384,7.1,5.4,2.2,2.9,'ait1'),
  row('kostriait','kostri',-5298.8,719.3,-.109,6.5,5,2.2,2.8,'ait2'),
  row('nuki','nuki',-5244,666.1,-.547,17.1,6.2,2,3.8,'none',{name:'Nuki suitsumaja',open:[['s',.12,'window'],['s',.33,'half'],['s',.52,'window'],['s',.8,'half'],['n',.3,'hatch']]}),
  // Põhja-Eesti.
  row('harja','harja',-5166.2,574.8,-.11,14.4,10.4,3.2,3.7,'maja',{name:'Härjapea elumaja',walls:{all:'siding'},paint:OCHRE,trim:0x9db99a,roof:'shingle',tone:TILES,foot:.8,chimneys:[.35,.7],dormer:{at:.5,w:4,h:2.2},annex:{at:.5,w:5,d:2.1,h:2.5,rise:1.1,kind:'glass'},open:[['s',.12,'pane'],['s',.88,'pane'],['n',.2,'pane'],['n',.5,'pane'],['n',.8,'pane'],['w',.35,'pane'],['w',.65,'pane'],['e',.35,'pane'],['e',.65,'pane']]}),
  row('harjakivi','harja',-5195.7,547.2,-.603,10.9,9.4,3,3.4,'laut',{name:'Kutsari rehealune',walls:stone,roof:'shingle'}),
  row('harjaait','harja',-5217.3,561.5,1.229,16.1,7.7,2.4,3.8,'ait3'),
  row('harjalaut','harja',-5208,581.8,-.565,14.2,7,2.3,3.5,'laut'),
  row('harjasaun','harja',-5145.7,528.6,.182,7.8,4.6,2,2.6,'saun',{front:[-5147,540]}),
  row('pulga','pulga',-5100.6,585.8,-.514,26.7,11,2.4,5.9,'rehi',{name:'Pulga rehemaja',walls:{s:[[.18,'log'],[.36,'log',2.2],[.46,'stone']],n:[[.46,'stone'],[.54,'log']],e:'stone',w:'log'}}),
  row('pulgaait','pulga',-5129.5,587.4,.83,10.8,6.4,2.5,3.4,'ait3',{name:'Pulga vahelikuga ait'}),
  row('pulga2','pulga',-5126.8,567.9,-1.014,6.3,3.6,2.3,2.2,'ait1',{name:'Kahekorruseline ait',upper:{h:2,kind:'log',out:.35}}),
  row('pulgalaut','pulga',-5092,621.4,-1.249,12.3,7.8,2.4,4,'laut',{name:'Pulga laut'}),
  row('pulgakook','pulga',-5136.5,624.8,.353,8.1,5,2.1,2.8,'saun',{walls:stone}),
  row('pulgakuun','pulga',-5106.8,621.6,1.417,6,4.7,2.3,2.7,'kuur'),
  row('pulgasepp','pulga',-5140.3,645.3,-1.482,7.9,6.1,2.3,3.2,'sepp',{name:'Pulga sepikoda',walls:stone,chimneys:[.8],front:[-5160,645]}),
  row('pulgakuun2','pulga',-5143.4,664.5,.748,9.6,6.2,2.4,3.3,'kuur',{front:[-5162,655]}),
  row('aarte','aarte',-5150,408.2,-1.507,14.1,5.5,2.3,2.6,'maja',{name:'Aarte elamu',roof:'shingle',chimneys:[.5],trim:0xe8e2d2}),
  row('aarteait','aarte',-5141.1,396.5,1.04,5.3,5,2.2,2.5,'ait2'),
  row('aartelaut','aarte',-5133.4,415.1,1.018,8.6,5.9,2.2,2.9,'laut'),
  row('eisma','aarte',-5176.5,378.5,.952,7.2,4.3,2,2.4,'kuur',{name:'Võrgukuurid',front:[-5190,382]}),
  row('vergi','aarte',-5170.9,386.6,.9,8.6,4.6,2,2.5,'kuur',{roof:'board',front:[-5190,396]}),
  row('kahala','vesi',-5585,392.3,-.673,11.7,8.1,2.6,3.5,'none',{name:'Kahala vesiveski',hip:2,walls:stone,upper:{h:1.1,kind:'log',out:0},front:[-5592,405],open:[['s',.75,'half'],['e',.5,'half'],['n',.3,'hatch'],['n',.7,'hatch'],['w',.5,'hatch']]}),
  row('kool','kool',-5559.4,547.4,-.719,20.5,10.4,3,3.7,'none',{name:'Kuie koolimaja',walls:{all:'siding'},paint:0x7d2723,trim:0xf0ebe0,roof:'shingle',stack:0xe2ddd0,chimneys:[.55],annex:{at:.68,w:4.6,d:2.4,h:2.6,rise:1.2,kind:'porch'},open:[['s',.09,'pane'],['s',.23,'pane'],['s',.37,'pane'],['s',.68,'half'],['s',.9,'pane'],['n',.1,'pane'],['n',.25,'pane'],['n',.4,'pane'],['n',.6,'pane'],['n',.85,'pane'],['w',.3,'pane'],['w',.7,'pane'],['e',.3,'pane'],['e',.7,'pane']]}),
  row('koolikuur','kool',-5573.9,534.9,.959,5.7,3.2,2.1,1.5,'kuur',{walls:board,roof:'board'}),
  row('lau','pood',-5448.2,502.3,-.753,12.7,8.8,3,3.7,'none',{name:'Lau külapood',front:[-5462,518],walls:board,paint:WINE,trim:0xf0ebe0,shutters:0x8f3529,gables:'siding',roof:'shingle',chimneys:[.55],annex:{at:.7,w:3,d:1.9,h:2.5,rise:.9,kind:'glass',paint:0xa4483a},open:[['s',.17,'pane'],['s',.38,'half'],['s',.92,'pane'],['n',.2,'pane'],['n',.5,'pane'],['n',.8,'pane'],['w',.35,'pane'],['w',.65,'pane'],['e',.35,'pane'],['e',.65,'pane']]}),
  row('pritsikuur','prits',-5480.9,474.6,.851,9.9,6.5,3,2.3,'none',{name:'Orgmetsa pritsikuur',front:[-5472,482],walls:board,paint:RED,trim:0xf0ebe0,roof:'shingle',open:[['s',.27,'gate'],['s',.73,'gate'],['w',.5,'window'],['e',.5,'window']]}),
  // The inn: the log end for the peasants, posts before the taps, the stone stable.
  row('kolu','kolu',-5312.5,595.5,.95,33.4,12.9,2.6,6.6,'none',{name:'Kolu kõrts',front:[-5295,610],walls:{s:[[.24,'log'],[.4,'log',2.4],[.36,'field']],n:[[.36,'field'],[.64,'log']],e:'field',w:'log'},chimneys:[.42],open:[['s',.07,'window'],['s',.17,'window'],['s',.33,'half'],['s',.45,'window'],['s',.56,'half'],['s',.83,'hatch'],['e',.5,'gate'],['w',.3,'window'],['w',.7,'window'],['n',.2,'gate'],['n',.7,'window'],['n',.9,'window']]}),
  row('kolutiib','kolu',-5325,588,.95,13.4,7.4,2.4,3.3,'none',{front:[-5340,580],open:[['s',.3,'window'],['s',.7,'half']]}),
  row('kabel','kabel',-5344.3,451.1,-.031,15,9.4,2.6,5,'none',{name:'Sutlepa kabel',front:[-5345,470],hip:[3.2,0],foot:.55,open:[['s',.2,'window'],['s',.36,'window'],['s',.62,'window'],['s',.82,'window'],['n',.2,'window'],['n',.36,'window'],['n',.62,'window'],['n',.82,'window'],['w',.5,'gate'],['e',.3,'window'],['e',.7,'window']]}),
  // Rocca al Mare's own summer manor.
  row('villa','villa',-5396.3,405.4,1.366,17.4,11.6,5.6,3,'none',{name:'Šveitsi villa',front:[-5380,412],walls:{all:'log'},paint:0x4a332a,trim:ROSE,roof:'sheet',tone:TIN,foot:.6,chimneys:[.3,.7],dormer:{at:.5,w:3.2,h:1.7},balcony:{at:.5,w:6.2},open:[['s',.15,'pane'],['s',.36,'pane'],['s',.5,'half'],['s',.64,'pane'],['s',.86,'pane'],['s',.18,'pane2'],['s',.5,'pane2'],['s',.82,'pane2'],['n',.2,'pane'],['n',.5,'pane'],['n',.8,'pane'],['n',.2,'pane2'],['n',.5,'pane2'],['n',.8,'pane2'],['w',.35,'pane'],['w',.65,'pane'],['w',.5,'pane2'],['e',.35,'pane'],['e',.65,'pane'],['e',.5,'pane2']]}),
  row('villa2','villa',-5430.4,377.7,1.445,14.6,11.6,3.4,3,'maja',{paint:0x6a5140,trim:0xe8e2d2,roof:'sheet',tone:0xd4d9db,chimneys:[.5]}),
  row('villa3','villa',-5356.9,394.6,-.137,15.4,9.4,3.2,3.2,'maja',{paint:0x6a5140,trim:0xe8e2d2,roof:'sheet',tone:0xc4ccd2,chimneys:[.4]}),
  row('villakuur','villa',-5378.7,381,-.318,15.7,5.8,2.6,2.2,'laut',{walls:board,roof:'shingle',front:[-5377,390]}),
  row('villaait','villa',-5443.1,389.6,-.105,13.3,7.7,2.6,2.6,'laut',{walls:board,roof:'shingle',front:[-5440,400]}),
  // Saared ja rand.
  row('juri','juri',-5645.1,194.4,-1.528,30.6,10.1,2.2,5.6,'rehi',{name:'Jüri-Jaagu rehemaja',walls:{all:'log',s:[[.55,'log'],[.45,'field']],n:[[.45,'field'],[.55,'log']],e:'field'}}),
  row('juriait','juri',-5609.9,193.2,-1.129,22.9,7.7,2.3,4,'ait4',{name:'Jüri-Jaagu ait',doors:'muhu'}),
  row('jurikook','juri',-5617.2,210.6,-.652,4.8,4,2,2,'ait1',{walls:field,front:[-5612,204]}),
  row('jurikelder','juri',-5597.6,212.6,-1.121,15.6,5.2,2.4,2.6,'saun',{walls:field,roof:'shingle',chimneys:[.3],front:[-5608,214]}),
  row('jurilaut','juri',-5611.2,238.3,.557,11.7,6.4,2.3,3.2,'laut',{walls:field,front:[-5607,226]}),
  row('jaagu','jaagu',-5593.8,315.9,-1.236,19.2,6.8,2.1,4.1,'rehi',{name:'Jaagu rehemaja'}),
  row('jaaguait','jaagu',-5578.8,318.8,-1.302,12.4,5.6,2.2,3.1,'ait3',{name:'Jaagu ait',doors:'muhu'}),
  row('jaaguraag','jaagu',-5590.4,301.1,-1.138,5.8,4,2,2.4,'kuur',{walls:{all:'board',s:'field',n:'field'}}),
  row('jaagukuur','jaagu',-5580.6,302.4,-1.24,5.4,4,2,2.2,'kuur'),
  row('roosta','roosta',-5548.4,187.2,.197,22.5,9.6,2.2,5.4,'rehi',{name:'Roosta rehemaja',walls:{all:'log',e:'stone'}}),
  row('roostaait','roosta',-5572.5,210.2,-1.377,10.9,6.8,2.3,3.6,'ait3',{name:'Roosta ait'}),
  row('roostalaut','roosta',-5520.9,209.6,.435,15.9,8.4,2.2,4.2,'laut'),
  row('roostasaun','roosta',-5515.1,188.6,1.33,6.3,4.8,2,2.6,'saun'),
  row('roostapaarg','roosta',-5543.6,219.2,-.097,8.3,4.2,2,2.5,'sepp',{walls:{all:'stone',s:'log'}}),
  row('palvemaja','roosta',-5590,192.4,.754,15.6,9.1,2.4,4.6,'none',{name:'Vennastekoguduse palvemaja',front:[-5578,204],chimneys:[.55],open:[['s',.12,'window'],['s',.28,'window'],['s',.5,'half'],['s',.72,'window'],['s',.88,'window'],['n',.2,'window'],['n',.4,'window'],['n',.8,'window'],['w',.5,'window']]}),
  row('kolga','kolga',-5526.6,247.8,.041,29.2,9.4,2.2,5.2,'rehi',{name:'Kolga rehemaja'}),
  row('kolgaait','kolga',-5552.1,262.3,-.161,8.1,5.5,2.2,2.9,'ait2',{name:'Kolga ait',front:[-5553,275]}),
  row('rait','kolga',-5542,283,.588,37,7.7,2.3,3.9,'none',{name:'Aida-lauda rait',front:[-5548,272],open:[['s',.1,'half'],['s',.22,'half'],['s',.36,'gate'],['s',.52,'half'],['s',.66,'half'],['n',.2,'hatch'],['n',.4,'hatch'],['n',.6,'hatch'],['n',.8,'hatch']]}),
  row('rait2','kolga',-5561.4,278.4,1.1,12,7.4,2.3,3.9,'laut',{front:[-5548,274]}),
  row('kolgasaun','kolga',-5521.3,273.8,-1.302,10.2,6.4,2.2,3.1,'saun',{front:[-5530,268]}),
  row('kolgakelder','kolga',-5503.6,266.9,1.461,9.2,4.9,1.7,2.4,'ait1',{walls:field}),
  row('kolgasepp','kolga',-5485.2,247.4,-1.012,5.7,5,2,2.3,'sepp',{chimneys:[.8]}),
  row('randpuugi','rand',-5669.8,101.4,-.576,14,8.1,2.2,4,'none',{name:'Hiidlaste rändpüügi maja',chimneys:[.35,.65],open:[['s',.12,'half'],['s',.3,'window'],['s',.42,'window'],['s',.58,'window'],['s',.7,'window'],['s',.88,'half']]}),
  row('nasva','rand',-5620.5,119.6,-.359,6,5.9,1.9,2.8,'ait1',{name:'Võrgumajad',eaves:1.5}),
  row('toomalouka','rand',-5604.9,125.5,-.365,5.9,5.5,1.9,2.6,'ait1',{eaves:1.2}),
  row('alvi','rand',-5596,135.5,-.9,6.6,4.4,1.9,2.4,'ait1',{front:[-5610,140]}),
  row('tantsulava','kiik',-5351,246.5,-.961,25.2,11,2.7,4.4,'none',{name:'Kiigeplatsi varjualune',front:[-5362,252],shelter:true}),
  row('kiigekuur','kiik',-5375.5,233.4,-1.173,7.5,4.9,2,2.5,'kuur',{front:[-5385,232]}),
  row('kiigeait','kiik',-5334,262,-1.3,8,3.6,1.9,2,'ait2',{front:[-5345,266]}),
  row('kaimla','kiik',-5326.9,270.5,-.903,6.6,4.1,2.2,1.5,'ait3',{walls:board,roof:'board',front:[-5335,276]}),
  // Lõuna-Eesti.
  row('rusi','rusi',-5813.5,175.8,-1.263,20.6,11.4,2.6,5.4,'rehi',{name:'Rusi rehetare',chimneys:[.3]}),
  row('rusilaut','rusi',-5850.7,180.7,-1.499,15.5,8.3,2.4,3.9,'laut'),
  row('rusitall','rusi',-5837,162.4,.4,14.9,5.9,2.3,3,'ait3',{name:'Rusi ait-tall'}),
  row('rusiait','rusi',-5828.7,212.5,-1.283,10.2,8.5,2.5,3.8,'ait2',{porch:true}),
  row('rusikuun','rusi',-5791.8,125.8,.853,12.6,6.4,2.4,3.2,'kuur',{front:[-5800,135]}),
  row('ritsu','ritsu',-5856.6,278.7,1.128,13.1,9.7,2.2,4.8,'rehi',{name:'Ritsu rehielamu'}),
  row('sepa','sepa',-5540.1,659.2,-1.279,12.8,7.3,2.4,3.2,'maja',{name:'Sepa elamu-laut',roof:'shingle',chimneys:[.4],trim:0xe8e2d2,front:[-5556,655]}),
  row('sepakoda','sepa',-5565.4,641.6,.652,9.1,5.3,2.4,2.7,'sepp',{name:'Sepa sepikoda',roof:'shingle',chimneys:[.75]}),
  row('sepasaun','sepa',-5571.1,634.4,.77,4.4,2.6,2,1.4,'ait1',{roof:'board',front:[-5562,628]}),
  row('peipsi','peipsi',-5825,68.6,-1.558,16,9.1,2.8,3.3,'none',{name:'Peipsivene maja',paint:0xb08a4e,trim:0xeef0ee,lace:true,roof:'shingle',chimneys:[.35],open:[['s',.12,'pane'],['s',.3,'pane'],['s',.48,'pane'],['s',.78,'gate'],['n',.2,'pane'],['n',.4,'pane'],['e',.3,'pane'],['e',.7,'pane'],['w',.5,'half']]}),
  row('setu','setu',-5865.6,99.2,-.706,20.5,6.6,2.7,3,'none',{name:'Setu Vanatalo',front:[-5870,93],roof:'shingle',chimneys:[.2,.8],trim:0xe8e2d2,open:[['s',.1,'pane'],['s',.24,'pane'],['s',.5,'half'],['s',.76,'pane'],['s',.9,'pane'],['n',.12,'pane'],['n',.5,'half'],['n',.88,'pane'],['w',.35,'pane'],['w',.65,'pane'],['e',.35,'pane'],['e',.65,'pane']]}),
  row('setuait','setu',-5853.6,90.2,-.721,28.6,6.4,2.7,3,'none',{front:[-5858,97],roof:'shingle',open:[['s',.1,'half'],['s',.26,'half'],['s',.5,'gate'],['s',.8,'gate']]}),
  row('setulaut','setu',-5875,111.6,-.718,22.6,7.6,2.6,3,'laut',{front:[-5868,103],walls:field,roof:'shingle'}),
  row('kerase','kerase',-5794.6,371.4,.007,15,8.6,2.8,4.2,'none',{name:'Kerase küün',front:[-5795,390],walls:{all:'log',e:'board',w:'board'},open:[['s',.5,'gate'],['s',.15,'hatch'],['s',.85,'hatch']]}),
  row('kuur7841','kerase',-5852.5,409,.237,12.8,6,2.5,2.4,'kuur',{walls:board,roof:'board',front:[-5850,398]}),
  // The collective farm's block of flats with its sheds, the factory-made house.
  row('kolhoos','kolhoos',-5712.8,549.6,-.297,18.9,9.7,5.8,1.5,'none',{name:'Kolhoosi korterelamu',front:[-5716,562],walls:{all:'brick'},trim:0xf1f1ec,roof:'sheet',tone:0x77797a,edge:0xb8692c,foot:1,chimneys:[.32],annex:{at:.5,w:2.7,d:1.8,h:2.5,rise:0,kind:'box'},open:[['s',.11,'wide'],['s',.3,'wide'],['s',.5,'stair'],['s',.71,'wide'],['s',.9,'pane'],['s',.11,'wide2'],['s',.3,'wide2'],['s',.71,'wide2'],['s',.9,'pane2'],['s',.14,'cellar'],['s',.33,'cellar'],['s',.74,'cellar'],['n',.12,'wide'],['n',.37,'wide'],['n',.63,'wide'],['n',.88,'wide'],['n',.12,'wide2'],['n',.37,'wide2'],['n',.63,'wide2'],['n',.88,'wide2'],['w',.5,'pane'],['w',.5,'pane2'],['e',.5,'pane2']]}),
  row('kolhoosikuur','kolhoos',-5716.5,524.5,-.257,13.8,6.4,2.3,1.2,'ait4',{walls:{all:'brick'},roof:'sheet',tone:0x8f908c,front:[-5715,534]}),
  row('tehas','tehas',-5317,852,-.051,17,8.6,5.6,2.4,'none',{name:'Tehasemaja',front:[-5317,866],walls:board,paint:0x2f3133,trim:0xe9e3d4,roof:'sheet',tone:0x3a3d40,open:[['s',.12,'pane'],['s',.3,'pane'],['s',.5,'half'],['s',.72,'pane'],['s',.88,'pane'],['s',.2,'pane2'],['s',.5,'pane2'],['s',.8,'pane2'],['w',.5,'pane'],['e',.5,'pane'],['n',.2,'pane'],['n',.5,'pane'],['n',.8,'pane'],['n',.5,'pane2']]}),
  row('tehas2','tehas',-5298.8,843.3,1.529,16.1,4.8,2.7,.9,'none',{front:[-5308,845],walls:board,paint:0x8a6a48,roof:'sheet',tone:0x3a3d40,open:[['s',.2,'pane'],['s',.5,'gate'],['s',.8,'pane']]})
]
export const house=id=>houses.find(h=>h.id===id)
// Out of a house's front: v metres from its middle across the ridge (+ is its front), u along it.
export const by=(id,u,v)=>{const h=house(id),c=Math.cos(h.a),s=Math.sin(h.a);return {x:h.x+u*c+v*s,z:h.z-u*s+v*c,a:h.a}}
// ---- The mills. a: where the sails look, (-sin a,-cos a). foot: what the body turns on. sail: metres from the hub to the tip.
export const mills=[
  {id:'natsi',name:'Nätsi pukktuulik',x:-5215.5,z:485.7,a:.55,kind:'post',foot:'beam',w:4.4,d:4.6,h:8.6,up:.7,sail:8.4},
  {id:'ulendi',name:'Ülendi tuulik',x:-5433.5,z:189.6,a:-.35,kind:'post',foot:'log',w:2.6,d:2.9,h:4.6,up:1.3,sail:4.26},
  {id:'leedri',name:'Leedri tuulik',x:-5723.9,z:207.5,a:.5,kind:'post',foot:'cone',tone:0xcac3b0,w:3,d:3.4,h:5.4,up:3,sail:6},
  {id:'sutlepa',name:'Sutlepa tuulik',x:-5722.6,z:234,a:.42,kind:'post',foot:'beam',w:2.8,d:3.1,h:5,up:.9,sail:4.57},
  {id:'kotlandi',name:'Kotlandi tuulik',x:-5724.4,z:262.8,a:.6,kind:'post',foot:'cone',tone:0x9d9788,w:3,d:3.2,h:5.2,up:2.56,sail:5.4},
  {id:'kalma',name:'Kalma tuulik',x:-5910.9,z:372.1,a:.75,kind:'dutch',r0:4.9,r1:2.5,h:10.4,sail:9.6}
]
// The hub of its sails in the world.
export function hub(m){const f=m.kind==='dutch'?3:m.d/2+.55,y=m.kind==='dutch'?m.h+.9:m.up+m.h-.75;return {x:m.x-Math.sin(m.a)*f,z:m.z-Math.cos(m.a)*f,y,a:m.a}}
// ---- Water: outlines of the ponds.
export const ponds=[
  [[-5682.4,205.7],[-5688.9,208.4],[-5690.8,212.5],[-5689.4,232.5],[-5690.7,247.5],[-5690.4,255.4],[-5686.5,260.4],[-5680.4,261.9],[-5675.6,260.9],[-5671.4,255.6],[-5669.7,220.2],[-5671.8,211.9],[-5674.7,207.7],[-5678.8,205.9]],
  [[-5678.2,158.9],[-5686.1,155.6],[-5689.6,157.2],[-5695.2,178.9],[-5693.1,187],[-5693.4,196.5],[-5686,198.1],[-5679.6,197.4],[-5676.2,175.9],[-5676.8,170.8]],
  [[-5147.4,550.1],[-5154.1,545],[-5159.8,544.7],[-5161.6,547.3],[-5163.2,556.2],[-5160.1,561],[-5155.5,562.5],[-5152.1,561],[-5146,553.2]],
  [[-5599.5,397.5],[-5597,400.3],[-5597.5,404.2],[-5607,413.7],[-5616.5,414.7],[-5629.4,417.6],[-5630.7,407],[-5617.8,398.6],[-5611.8,399],[-5607.4,398.5]],
  [[-5817,408],[-5816.8,402.3],[-5814.6,396.3],[-5804.6,391.5],[-5798.4,391.6],[-5793.2,397.8],[-5795.1,403.1],[-5802.2,409.4],[-5809.6,411]]
]
// ---- Fences. They break off by themselves where a way goes through (vabaohu-art.js) and at these gates [x,z,half].
const roosta=[[-5561.6,222.4],[-5548.5,223.6],[-5531.9,221.6],[-5511,211.8],[-5492.5,198.6],[-5496.6,189.5],[-5508.5,184.2],[-5525,177.7],[-5540.4,176.3],[-5571.1,176],[-5581.3,176.6],[-5588.5,183]],juri=[[-5592.1,179.9],[-5603.4,175.7],[-5617.3,174.4],[-5627.9,172.1],[-5645.1,166.4],[-5651.2,171.4],[-5654.8,177.5],[-5656.5,181.4],[-5657.2,208.1],[-5647.5,216.3],[-5629.8,228.5]]
export const stoneWalls=[roosta,juri,[[-5594,201.5],[-5584.4,213.9],[-5571.7,221],[-5561.6,222.4]],[[-5571.7,221],[-5577.5,229],[-5586.1,234.3],[-5594.1,236.5],[-5600.5,234.1],[-5603,236.1]],[[-5629.8,228.5],[-5623.2,249.1],[-5614.6,269.2],[-5609.6,281.3]]]
export const poleFences=[
  [[-5400,720.5],[-5386,718],[-5404,750],[-5411,760]],[[-5437,762],[-5449,777],[-5468,764],[-5455,748]],
  [[-5371,722],[-5350,737],[-5304,727]],[[-5279,716],[-5262,697],[-5279,680]],[[-5264,672],[-5247,689],[-5229,674]],
  [[-5135.4,596.5],[-5146,611.8],[-5141.5,616.5]],[[-5131,622.5],[-5109.6,606.1],[-5120.4,594.4],[-5124.5,598.4]],
  [[-5550.5,198.4],[-5548.4,214]],[[-5529.5,204.5],[-5531.3,200],[-5519.2,192.5],[-5516.5,200]],[[-5545.6,266],[-5536,265.6]],
  [[-5867,197],[-5857,208],[-5848,226],[-5829,252],[-5802,227],[-5779,215]],[[-5545,611],[-5533,632],[-5529,684],[-5546,685]]]
export const lathFences=[
  [[-5538,537],[-5541.5,527],[-5556,517],[-5572,526]],[[-5463,494],[-5451,482],[-5434,498],[-5440,507]],[[-5183.5,571.5],[-5187.1,577.7],[-5175,582.7]],[[-5189.4,543.5],[-5185.9,540.1],[-5170.9,540.2],[-5176.6,552]],
  [[-5160,402],[-5159,421],[-5131,426],[-5119,408]],[[-5815,60],[-5814,96],[-5829,97],[-5829,79]],[[-5697,533],[-5692,560],[-5704,566]]]
export const highFences=[[[-5880.4,100.6],[-5878,97.9],[-5876,95.6]],[[-5870.8,89.4],[-5868.8,86.5],[-5866.9,83.7]],[[-5857.3,112.4],[-5859.6,115.2]],[[-5848.3,102.6],[-5852.4,107.6]],[[-5866.5,121.6],[-5854,131],[-5842,116.5]]]
export const gates=[[-5571.1,176.3,1.5],[-5531.9,221.6,1.5],[-5603,236.1,1.6],[-5643.6,166.9,1.7],[-5868.8,86.5,1.4],[-5878,97.9,1.4],[-5614.8,215,1.5],[-5456.1,829.7,3.4],[-5336.2,862.5,2],[-5418,752,2]]
// ---- Smaller things.
export const bigWell={x:-5577,z:235.5,a:Math.atan2(4.5,8),high:11,sweep:25}
export const wells=[{x:-5431.9,z:731.7,a:.6},{x:-5298.2,z:594.4,a:-1},{x:-5311,z:706,a:2.2},{x:-5113,z:601,a:1.2},{x:-5560,z:209,a:.4},{x:-5533,z:257.5,a:2.7},{x:-5838,z:196,a:1.9}]
export const swing={x:-5411.8,z:210.6,a:-.55} // the village swing; it goes to and fro along (cos a,-sin a)
export const cone={x:-5446.6,z:708.3,r:2.3,h:4.6} // the summer kitchen of leaning poles, the museum's first exhibit
export const tables=[[-5300.6,605,.95],[-5297.9,600.9,.95],[-5303.3,609.1,.95],[-5367,257,-.96],[-5371.4,251.2,-.96]]
export const carts=[{x:-5296.7,z:588.6,a:.6},{x:-5437,z:741,a:.4},{x:-5563,z:195,a:1.2},{x:-5826,z:198,a:2}]
export const woods=[{x:-5431,z:719,a:-.283,l:4},{x:-5305,z:697.5,a:-.541,l:3},{x:-5107,z:596,a:-.514,l:3.6},{x:-5724.6,z:531.4,a:-.257,l:3},{x:-5530.5,z:671,a:-1.279,l:3},{x:-5512,z:254.5,a:.041,l:3.2}]
export const stacks=[[-5118,634,3],[-5394,735,3.2],[-5862.5,221.5,3],[-5598,262,2.9],[-5476,232,2.8]]
export const boats=[{x:-5632,z:112,a:.5},{x:-5613,z:107.5,a:.4},{x:-5583,z:112.5,a:.2},{x:-5185,z:372,a:.9}]
export const nets=[[[-5650,113],[-5634,121]],[[-5632,130],[-5612,136.5]]]
export const plots=[{x:-5116.5,z:602.2,a:-.78,l:8,d:5},{x:-5457,z:763,a:.7,l:9,d:7},{x:-5821.5,z:87.5,a:0,l:11,d:14},{x:-5841,z:176,a:.4,l:9,d:7},{x:-5845,z:121,a:-.72,l:9,d:4},{x:-5539,z:638,a:-.1,l:7,d:9},{x:-5700,z:556,a:-.3,l:6,d:5}]
export const outhouses=[[-5464.2,195.7,1.077],[-5406.2,829.6,1.451],[-5326.5,634,.871],[-5592.5,675.1,-1.274],[-5113,514.6,.3],[-5536,666.6,2]]
export const hives=[[-5174.6,597.7],[-5172.8,597.8],[-5170.6,597.7]]
export const flume=[[-5597.5,399.5],[-5589.5,396.6]] // the race from the pond to the wheel
export const wheel={...by('kahala',-1.4,4.95),r:1.75,w:.95}
export const shelterSeats=[...Array(5)].map((_,i)=>by('tantsulava',-9+i*4.5,4))
export const planks={x:-5458.4,z:826.3,a:2.55} // the board with the plan, inside the gate
export const boardsAt=[planks,{x:-5247.4,z:502.6,a:-.7},{x:-5486.4,z:492.2,a:2.4},{x:-5658.6,z:266.6,a:.4},{x:-5920,z:275.6,a:1.2}]
export const birches=[[-5418,738,1.1],[-5443,749,.9],[-5312,717,1],[-5279,664,1.1],[-5112,618,1],[-5190,570,.9],[-5565,215,1],[-5535.4,215.6,.9],[-5629,215,1],[-5595,258,1.1],[-5515,262,1],[-5836,206,1.1],[-5822,222,.9],[-5400,222,1.2],[-5382,240,1],[-5338,580,1],[-5461,488,1],[-5548,575,1.1]]
export const oaks=[[-5640,248],[-5601,247],[-5440,214],[-5363,430],[-5426,404]]
// ---- The pasture of the museum's own animals.
export const herds=[{id:'raidalambad',i:-18,j:1,x:-5452,z:262,r:12,kind:'lammas',n:7,fence:true,gate:2,saddles:0},{id:'raidahobused',i:-20,j:1,x:-5880,z:380,r:13,kind:'hobune',n:3,fence:true,gate:4,saddles:1}]
// ---- What there is to see, as the plan on the board has it: short in the words of the game. at: where one stands before it.
const sight=(id,part,name,q,say)=>({id,part,name,x:q.x,z:q.z,say})
const P=(x,z)=>({x,z})
export const parts={laas:'Lääne-Eesti',pohja:'Põhja-Eesti',louna:'Lõuna-Eesti',saared:'Saared ja rand',maja:'Üksikud majad'}
export const sights=[
  sight('sassi','laas','Sassi-Jaani talu',P(-5421,727),'Õuelävel seisab püstkoda. See on kõige vanem köök, kus laud on alati põrandal.'),
  sight('kostriaseme','laas','Köstriaseme talu',P(-5301,703),'Siin elas kunagi köster. Seepärast tehti ka väike patt tubaselt, mitte õues.'),
  sight('nuki','laas','Nuki saunikutalu',P(-5245.6,671.6),'Maja ilma korstnata. Suits läks uksest välja ja pere tuli uksest sisse, tavaliselt samal ajal.'),
  sight('natsi','laas','Nätsi pukktuulik',P(-5221,493),'Terve maja pöörab end tuulde. Mölder ei pidanud aknast välja vaatama, vaade tuli ise.'),
  sight('harjapea','pohja','Härjapea talu',P(-5170,566),'Kollane maja klaasverandaga. Veranda oli vanaaja sinine linnuke.'),
  sight('pulga','pohja','Pulga talu',P(-5117,592),'Paene rehealune ja kahekorruseline ait. Ülemisel korrusel magasid tüdrukud, redel oli isa voodi all.'),
  sight('aarte','pohja','Aarte kaluritalu',P(-5143,404),'Leib küpsetati auguga ja riputati lakke. Nii jõudis ta merele, mitte koerale.'),
  sight('kahala','pohja','Kahala vesiveski',P(-5594,391.5),'Kevadel jahvatas vesi, sügisel jahvatas vesi, suvel jahvatas mölder juttu.'),
  sight('ritsu','louna','Ritsu talu',P(-5850,270.5),'Popsi maja. Kohtus käidi naabriga nii kaua, kuni võit maksis rohkem kui talu.'),
  sight('rusi','louna','Rusi ostutalu',P(-5830,186),'Talu osteti päriseks. Siit alates sadas vihma oma põllule.'),
  sight('sepa','louna','Sepa talu',P(-5555,650),'Sepp tegi hobuseraudu, kuni hobune läks kolhoosi. Siis tegi sepp nägusid.'),
  sight('setu','louna','Setu Vanatalo',P(-5853,111),'Kõrge aed ja väravad igas suunas. Külaline pääseb sisse, aga välja alles pärast kolmandat pirukat.'),
  sight('peipsivene','louna','Peipsivene maja',P(-5838,66),'Aknad on pitsis ja peenrad täis sibulat. Siin nutab igaüks vabatahtlikult.'),
  sight('kalma','louna','Kalma tuulik',P(-5921.5,380),'Hollandi veski: maja seisab, ainult müts keerab. Nagu mõni ametnik.'),
  sight('kerase','louna','Kerase küün',P(-5795,381),'Küün. Heina jaoks. Rohkem siin ei seletata.'),
  sight('juri','saared','Jüri-Jaagu talu',P(-5625,204),'Muhu ait on triibuliste ustega. Kui uks on nii ilus, siis ait on tühi.'),
  sight('jaagu','saared','Jaagu talu',P(-5587,309),'Erusoldat sai maad kaheksa hektarit kivi ja ühe hektari põldu.'),
  sight('roosta','saared','Roosta talu',P(-5556,199),'Aed on laotud kividest, mis põllult leiti. Põld ise jäi aia alla.'),
  sight('kolga','saared','Kolga talu',P(-5540,257),'Hiidlase õu. Kui siin keegi naerab, siis ta juba teab, mis sulle varsti juhtub.'),
  sight('palvemaja','saared','Vennastekoguduse palvemaja',P(-5579.5,203),'Siin lauldi neljal häälel. Viies hääl oli uks.'),
  sight('tuulikud','saared','Saarte tuulikud',P(-5718,235),'Kolm veskit reas. Tuul jätkub kõigile, vili mitte.'),
  sight('ulendi','saared','Ülendi tuulik',P(-5438,197),'Kõige väiksem veski. Jahvatab korraga ühe pannkoogi.'),
  sight('vorgumajad','saared','Võrgumajad',P(-5613,130),'Võrgukuurid seisavad lukuta. Varas tuleks ju ise kala välja võtma.'),
  sight('randpuugi','saared','Hiidlaste rändpüügi maja',P(-5663,111),'Seitse meest ühel lavatsil. Kes pööras, see pööras kõiki.'),
  sight('suurkaev','saared','Igaküla suurkaev',P(-5581,241),'Üksteist meetrit posti ja kakskümmend viis meetrit vinna. Kruus vett tuleb välja ka.'),
  sight('kiik','saared','Külakiik',P(-5406,216.5),'Suur kiik. Üle võlli on keelatud. Sellepärast kõik proovivadki.'),
  sight('kolu','maja','Kolu kõrts',P(-5299.5,602.5),'Söök ja kali. Hobune parkis vanasti kivist otsas, sees ja soojas.'),
  sight('kabel','maja','Sutlepa kabel',P(-5356,457.5),'Uksel on aasta 1699. Uksehinged on nooremad ja kurdavad rohkem.'),
  sight('kool','maja','Kuie koolimaja',by('kool',8.2,8.4),'Kuuskümmend last, üks õpetaja ja üks nurk. Nurk oli alati kinni.'),
  sight('lau','maja','Lau külapood',P(-5458,510.5),'Petrool, heeringas ja lõhnaseep ühel letil. Kõik lõhnasid heeringa järele.'),
  sight('pritsikuur','maja','Orgmetsa pritsikuur',P(-5474.5,480.5),'Võti oli naabri juures. Tuli teadis seda ka.'),
  sight('kolhoos','maja','Kolhoosi korterelamu',P(-5717.5,560.5),'Neli korterit, neli aega. Ühes neist on siiani lüpsiplaan täitmata.'),
  sight('tehas','maja','Tehasemaja',P(-5317,861),'Maja tuli autoga. Kõige noorem eksponaat ja ainus, mille krohv ei pudene, sest krohvi ei ole.')
]
// ---- Kept clear of trees, herds and parked scooters: [x,z,r].
const spread=(line,step,r)=>{const out=[];for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],n=Math.ceil(Math.hypot(c-a,d-b)/step);for(let k=0;k<n;k++)out.push([a+(c-a)*k/n,b+(d-b)*k/n,r])}return out}
export const clear=[
  ...houses.flatMap(h=>{const c=Math.cos(h.a),s=Math.sin(h.a),n=Math.max(1,Math.round(h.l/h.d));return Array.from({length:n},(_,i)=>{const u=((i+.5)/n-.5)*h.l;return [h.x+u*c,h.z-u*s,h.d*.5+3.2]})}),
  ...Object.entries(yards).filter(([,q])=>q[0]).map(([k,q])=>[...q,({sassi:21,juri:18,roosta:15,kolga:12,rusi:17,pulga:14,kostri:13})[k]||8]),...mills.map(m=>[m.x,m.z,m.sail+4]),...ponds.flatMap(p=>[...p.map(([x,z])=>[x,z,3.5]),...spread([p[0],p[p.length>>1]],7,7)]),
  ...[...stoneWalls,...poleFences,...lathFences,...highFences].flatMap(l=>spread(l,3,1.5)),...wells.map(w=>[w.x,w.z,4.5]),...spread([[-5589,242],[-5569,231]],5,5),[bigWell.x,bigWell.z,6],[swing.x,swing.z,11],[cone.x,cone.z,4],...tables.map(([x,z])=>[x,z,2.6]),
  ...carts.map(c=>[c.x,c.z,4]),...stacks.map(([x,z])=>[x,z,2.6]),...boats.map(b=>[b.x,b.z,3]),...nets.flatMap(l=>spread(l,3,2)),...plots.map(q=>[q.x,q.z,Math.max(q.l,q.d)*.65]),...outhouses.map(([x,z])=>[x,z,2.4]),...boardsAt.map(q=>[q.x,q.z,2.5]),...herds.map(h=>[h.x,h.z,h.r+1]),
  ...sights.map(s=>[s.x,s.z,3]),[-5592,248,16],[-5470,850,6]]
export const pin={x:-5463,z:838}
export const signs=[ // the way there for who drives; a: which way the board looks
  {x:-5440.9,z:899,a:-1.74,text:'← Vabaõhumuuseum'},{x:-5380,z:891.6,a:1.4,text:'Vabaõhumuuseum →'},
  {x:-5634.5,z:791.9,a:-2.18,text:'← Vabaõhumuuseum 250 m'},{x:-5165,z:910,a:1.51,text:'Vabaõhumuuseum 250 m →'}]
export const entrance={x:-5457.4,z:828.7,a:-.594,w:9.4} // the beam over the way in
// The board with a sight's name: at its place, a step aside from any way, towards the nearest one. turn: facing-rules.js headingTo.
export function plate(q,ways,turn){
  let best=30,to=null
  for(const w of ways)for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[c,d]=w.line[i],l=(c-a)**2+(d-b)**2||1,k=Math.max(0,Math.min(1,((q.x-a)*(c-a)+(q.z-b)*(d-b))/l)),x=a+(c-a)*k,z=b+(d-b)*k,m=Math.hypot(q.x-x,q.z-z)-w.width/2;if(m<best){best=m;to=[x,z]}}
  let {x,z}=q;if(!to)to=[x,z+9]
  if(best<1.2){const l=Math.hypot(x-to[0],z-to[1])||1,m=1.3-best;x+=(x-to[0])/l*m;z+=(z-to[1])/l*m}
  return [x,z,turn(to[0]-x,to[1]-z)]
}
// Where to pay: before the ticket window, at the inn's door behind its posts, before the shop's porch; a: towards the house.
export const till=by('kassa',(.3-.5)*25.6,6.4)
export const tills={kolu:by('kolu',(.33-.5)*33.4,5.3),lau:by('lau',(.38-.5)*12.7,5.6)}
export const schoolDoor=by('kool',(.68-.5)*20.5,5.9)
