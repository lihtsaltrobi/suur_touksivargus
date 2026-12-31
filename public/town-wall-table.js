// B2193: the towers and the town wall of Tallinn as measured: the one table that public/town-wall-rules.js makes them from.
//
// Measured, from the Land Board's ALS point cloud of 2024 (tools/measure-town-wall.py names the sheets and fits the numbers to it):
// where the roofs' edges run, how high they and their tips lie, how high and how thick the walls are and which way their
// roofs fall. From OpenStreetMap (© contributors): names, which side is flat, the ways through. From photographs, so
// estimated: windows, loopholes, the arches' shape, the galleries' timber, the paints.
//
// x, z in the world's metres, heights in metres above the sea (the game's are `datum` lower), angles from east towards south.
export const datum=14.8
// ---- Towers ----
// plan: the roof's edge. round [x,z,r]; shoe [x,z,r,a,d]: a half circle with straight sides to a flat back that looks towards
// the angle a, d metres from the middle; cut [x,z,r,a,d]: a circle with such a back cut off it; quad: four corners.
// apex and tip: the roof's point (none: it is flat); eaves: its edge. step: how far under the eaves the top storey steps out.
// out: by how much it does. thick: how far the roof reaches over the wall. flat: {rim, deck, top, sill, core}: a roof one can stand on, behind a
// parapet `rim` wide (sill: with gaps down to there) or a ring of tiles up to `top`; core: what stands on it.
// ports: rows of openings round the wall, [height over the sea, how many, width, height, first angle]; on: single ones
// [angle, height, width, height, arched]. gate: a way through it along `line`; open: the walkers' own line there, if theirs is another. pipe: [angle, how far out (0..1), its top] a chimney in the roof.
export const towers=[
  {id:'nunna',name:'Nunnatorn',plan:{cut:[452.13,-91.17,4.62,-.08,3.43]},apex:[452.38,-91.24],tip:49.9,eaves:40.5,ground:16.9,ports:[[38.5,8,.5,.62,.3],[33,4,.22,.8,.9],[27.5,3,.22,.8,2]],pipe:[2.5,.5,45.6]},
  {id:'sauna',name:'Saunatorn',plan:{quad:[[452.04,-123.55],[448.85,-123.35],[450.05,-130.22],[452.89,-128.07]]},apex:[450.65,-125.9],tip:37,eaves:34.4,ground:16.9,step:0,on:[[-.12,32.5,.62,.8],[.62,32.5,.62,.8],[-.12,29.7,.85,.95,1],[.62,29.7,.85,.95,1],[.25,26.6,2.2,1.5,1],[.25,17,2.6,4.6,1],[1.7,32.5,.6,.8],[3.1,32.2,.6,.8],[3.1,28.4,.3,.8],[-1.75,32.5,.6,.8]]},
  {id:'kuldjala',name:'Kuldjala torn',plan:{round:[461.99,-172.24,5.39]},apex:[462.44,-171.83],tip:48.8,eaves:39.1,ground:16.5,ports:[[37,10,.5,.62,.2],[31.5,5,.22,.8,.6],[26,4,.22,.8,1.4]],pipe:[.9,.5,45]},
  {id:'nunnadetagune',name:'Nunnadetagune torn',plan:{quad:[[480.75,-214.88],[477.25,-209.89],[473.73,-212.32],[477.67,-217.36]]},apex:[477.36,-213.53],tip:41.1,eaves:33.6,ground:16,ports:[[31.9,8,.45,.6,.35],[27.2,4,.22,.8,.8],[22,4,.22,.8,.8]]},
  {id:'loewenschede',name:'Loewenschede torn',plan:{shoe:[502.97,-236.51,5.14,1,2.65]},apex:[503.39,-235.77],tip:51.6,eaves:39.4,ground:15.5,ports:[[37.4,10,.5,.62,.2],[32,5,.22,.8,.7],[26,4,.22,.8,2.4]],pipe:[2.2,.5,46.8]},
  {id:'koismae',name:'Köismäe torn',plan:{shoe:[592.21,-275.66,5.02,.83,3.74]},apex:[593.22,-274.28],tip:50.1,eaves:39.2,ground:15.4,ports:[[37.3,10,.5,.62,.2],[32,5,.22,.8,.7],[26,4,.22,.8,2.4]],pipe:[1.7,.72,44.6]},
  {id:'plate',name:'Plate torn',plan:{cut:[628.46,-312.3,4.61,.8,3.57]},apex:[628.67,-312.23],tip:48.4,eaves:38.5,ground:15,ports:[[36.6,9,.5,.62,.4],[31,5,.22,.8,.9],[25,4,.22,.8,2.4]]},
  {id:'epping',name:'Eppingi torn',plan:{shoe:[663.31,-351.07,4.16,.71,4.43]},apex:[663.9,-350.5],tip:45.4,eaves:37.5,ground:15,ports:[[35.7,9,.5,.62,.71],[31,4,.4,.75,2.2],[26,3,.22,.8,2.7]],on:[[.71,19,1,2,1]],pipe:[1.6,.72,41.5]},
  {id:'grusbeke',name:'Grusbeke-tagune torn',plan:{cut:[700.88,-392.92,4.47,.77,3.15]},apex:[701.13,-392.83],tip:50.3,eaves:37.3,ground:15,ports:[[35.4,8,.5,.62,.77],[30,4,.22,.8,2],[25,4,.22,.8,2.6]],on:[[.77,20,.9,1.95,1]]},
  {id:'margareeta',name:'Paks Margareeta',plan:{round:[861.65,-464.7,12.75]},eaves:27.7,ground:12.3,step:0,thick:.7,flat:{rim:3.5,top:30.1,deck:29.5,tiles:true,core:{ring:[[857.6,-472.9],[865.8,-472.9],[870.6,-468],[870.6,-461.5],[858.4,-464.4],[856.6,-467.6]],top:32}},ports:[[25.1,13,1.05,.95,.12],[21,13,1.15,1,.36],[16,9,1.05,1,.2]]},
  {id:'rannavarava',name:'Suure Rannavärava väike torn',plan:{round:[839.1,-462.6,3.75]},apex:[839.1,-462.6],tip:28.9,eaves:25.3,ground:14.5,step:2.1,out:.75,ports:[[24.1,7,.4,.5,.3],[19.5,4,.24,.7,1]]},
  {id:'stolting',name:'Stoltingi torn',plan:{round:[858.64,-414.18,3.93]},apex:[858.72,-413.97],tip:46,eaves:37.2,ground:12.2,ports:[[35.4,8,.48,.62,.2],[30.5,4,.4,.75,.6],[25.5,3,.22,.8,1.1]],pipe:[1.2,.52,43.4]},
  {id:'hattorpe',name:'Hattorpe-tagune torn',plan:{round:[842.47,-344.64,4.08]},apex:[841.83,-344.74],tip:36.8,eaves:32,ground:10.2,ports:[[30.2,7,.5,.7,.2],[25.5,4,.45,.75,.4],[20.5,3,.22,.8,-.4]]},
  {id:'bremen',name:'Bremeni torn',plan:{round:[836.63,-107.48,4.45]},eaves:27.4,ground:6.1,thick:0,step:3.3,flat:{rim:.55,deck:24.1,sill:25.6},ports:[[21.9,6,.45,.6,.3],[17.5,4,.22,.8,.9],[12.5,3,.22,.8,2.4]]},
  {id:'munkade',name:'Munkadetagune torn',plan:{shoe:[868.08,-3.72,4.21,2.92,3.02]},apex:[867.88,-4.09],tip:37.3,eaves:28.5,ground:5.9,ports:[[26.8,9,.45,.55,.2],[22.6,4,.5,.6,.5]],on:[[2.92,14.6,.5,.7],[2.92,10,.3,.8]],pipe:[2.3,.6,33.9]},
  {id:'hellemann',name:'Hellemanni torn',plan:{shoe:[881.27,101.08,4.5,3.2,3.29]},apex:[881.44,100.98],tip:36.9,eaves:29.3,ground:5.7,ports:[[27.5,9,.5,.6,.1],[23.4,4,.3,.8,.7]],on:[[3.2,22.6,.8,1.1,1],[3.2,12.5,.6,1.1,1]]},
  {id:'hinke',name:'Hinke torn',plan:{cut:[858.87,269.99,4.97,3.6,3.04]},apex:[859.4,270.8],tip:27.2,eaves:26.4,ground:9.2,step:0,metal:true,ports:[[23,6,.75,1.15,.5]],arched:1},
  {id:'assauwe',name:'Assauwe torn',plan:{cut:[627.56,394.13,4.8,-1.93,3.48]},apex:[627.55,394],tip:40.3,eaves:34.5,ground:15.6,ports:[[32.6,8,.42,.5,.1],[28,3,.4,.8,.2],[23.5,3,.4,.8,1.3]],on:[[-1.93,25.6,.75,1.5,1],[-1.93,19.6,.5,1]]},
  {id:'kiek',name:'Kiek in de Kök',plan:{round:[400.67,415.1,9.45]},apex:[400.71,415.4],tip:72.5,eaves:60.9,ground:32,thick:.5,step:9.4,ports:[[58,9,.95,1.05,.35],[49.4,8,.95,1.05,.1],[44.2,6,.85,.95,.5],[38.5,5,.7,.85,.9]],on:[[-1.1,36.5,1.3,2.5,1]]},
  {id:'neitsi',name:'Neitsitorn',plan:{quad:[[383.5,363.49],[377.63,356.14],[369.5,363.09],[376.22,369.89]]},apex:[377.14,362.81],tip:64.5,eaves:55.6,ground:36.2,step:0,ports:[[52.8,8,.5,.75,.4]],on:[[-.68,46.6,3.4,3.1],[-.68,42.4,3.4,3.1],[-.68,38.4,1.6,2.4,1],[2.45,48,.3,.9],[2.45,43,.3,.9]]},
  {id:'talli',name:'Tallitorn',plan:{shoe:[367.65,311.13,2.59,.16,1.91]},apex:[367.61,311.24],tip:60.4,eaves:54.8,ground:38.8,step:1.7,ports:[[53.6,6,.36,.42,.4],[49.5,3,.2,.7,2.2]],on:[[.16,43.5,.7,1.4,1]]},
  {id:'luhike',name:'Lühikese jala värav',plan:{quad:[[380.13,259.96],[382.26,269.02],[389.93,271.96],[390.84,260.85]]},apex:[385.65,265.41],tip:65,eaves:55,ground:35,step:0,ports:[[52.6,8,.8,1.1,.2]],on:[[-.25,46.5,.8,1.2],[-1.45,48.5,.8,1.2]],
    gate:{line:[[393,263.4],[387.6,262.7],[384.9,258]],open:[[391.3,263.1],[383.9,259.8]],half:1.3,spring:1.7,apex:3}},
  {id:'pikk',name:'Pika jala väravatorn',plan:{quad:[[480.5,76.2],[471.14,82.77],[478.65,90.65],[484.58,81.95]]},apex:[479.07,83.26],tip:47.5,eaves:38.2,ground:20.6,step:0,paint:'blue',ports:[[35.5,12,.72,1,.1],[31,8,.8,1.15,.1],[26.8,8,.95,1.25,.35]],
    gate:{line:[[484,78.9],[474.6,86.4]],half:1.75,spring:2.1,apex:3.9}}
]
// ---- The wall ----
// line: its run; c is metres to the right of it. wall [c0,c1]: the stone; top: its height, one for all or one at every corner
// of the line. roof [[c,h],[c,h]…]: tiles over it, a top of the wall then ends under them. walk {out,deck}: a timber gallery
// from the wall to c=out at that height, under the same roof; the wall over it is a parapet on the other side. ledge [c,h]: a
// lower step of stone beside the wall. gates {at, half, spring, apex, round}: arches where ways go
// through, heights over the ground there; niches: metres between blind arches on the
// walk's side; plaque [height over the ground]: the coat of arms over a gate, on the side c<0.
export const walls=[
  {id:'nunna-sauna',line:[[454.35,-94.6],[452.6,-111],[451.1,-124.3]],wall:[-1.4,.35],roof:[[-1.75,29.4],[2,27.9]],walk:{out:1.75,deck:25.8},gates:[{at:[453.4,-104.1],half:2.6,spring:2.5,apex:6.4},{at:[452.8,-109],half:1,spring:1.7,apex:2.9}]},
  {id:'sauna-kuldjala',line:[[451.3,-128.9],[464.6,-167.1]],wall:[-.9,.9],roof:[[-1.25,29.25],[2.6,27.6]],walk:{out:2.35,deck:25.6},niches:7.6},
  {id:'kuldjala-nunnad',line:[[465.35,-188.4],[465.6,-190],[470.4,-203]],wall:[-1,-.1],top:27.05},
  {id:'lippe',line:[[537,-247.65],[549,-251.95]],wall:[-1.45,.5],top:25.8,gates:[{at:[547.2,-251.3],half:1.05,spring:1.75,apex:2.8,round:true}]},
  {id:'lippe-koismae',line:[[561.2,-255.9],[566,-257.5],[586.6,-265.6]],wall:[-.65,1.1],top:24.75},
  {id:'koismae',line:[[584.8,-264.8],[587.3,-266.5],[592,-271.7]],wall:[-1.2,2.3],roof:[[-1.5,26.05],[2.6,26.6]]},
  {id:'koismae-plate',line:[[596,-273.8],[621.5,-300.75]],wall:[-.45,1.3],roof:[[-.8,25.75],[3.9,26.75]],walk:{out:3.6,deck:23},gates:[{at:[618.8,-297.9],half:2.1,spring:1.8,apex:3.8}],niches:8},
  {id:'plate-epping',line:[[631,-311.2],[634.2,-314.8],[663.2,-347.4]],wall:[.45,2.45],top:24.25,niches:9},
  {id:'epping-grusbeke',line:[[665.6,-349.2],[668.4,-352.4],[699.9,-388.5]],wall:[-.75,1.6],top:23.95,niches:9},
  {id:'grusbeke-wulfardi',line:[[704.2,-392.5],[734.6,-430.6]],wall:[-.75,1.1],top:24},
  {id:'vene',line:[[829.75,-170.6],[829.7,-158.6]],wall:[-1.15,1.6],top:18.5},
  {id:'vene-bremen',line:[[829.7,-159.4],[829.8,-136],[831.5,-128],[835.9,-109.5]],wall:[-.6,.35],top:[20.95,21,21.3,21.35],ledge:[1.75,18.45]},
  {id:'bremen',line:[[837.5,-104.2],[841.8,-87.4]],wall:[.55,2.8],roof:[[.25,18.6],[3.1,17.6]],gates:[{at:[838.7,-98.4],half:2.15,spring:2,apex:4}]},
  {id:'munkade-a',line:[[855.2,-46],[859.3,-30.2]],wall:[-.25,1.85],roof:[[-.5,18.35],[2.15,17.6]]},
  {id:'munkade-b',line:[[859.1,-31.2],[865.6,-5.6]],wall:[-1.7,.7],roof:[[-2,18.3],[1,17.75]]},
  {id:'munkade-hellemann',line:[[866.6,-2],[867.5,1.7],[873.6,24.4],[876.5,48.1],[877.75,72.1],[878.9,98.4]],wall:[-1.3,.45],roof:[[-1.6,20.35],[0,21.25],[1.65,20.35]],walk:{out:1.45,deck:17.9},niches:6.5},
  {id:'hellemann-viru',line:[[878.6,104],[877.5,107.5],[875.5,129.7],[871.7,181.6]],wall:[-1.3,.45],roof:[[-1.65,20.6],[0,21.5],[1.65,20.6]],walk:{out:1.45,deck:18.1},niches:6.5},
  {id:'luhike',line:[[383,265.3],[376.3,284.2]],wall:[-.35,1.25],top:52.65},
  {id:'luhike-talli',line:[[376.65,283.6],[368.3,308.9]],wall:[.1,1.55],top:51.8,roof:[[-1.75,50],[.15,50.9]],walk:{out:-1.5,deck:47.4},gates:[{at:[371.45,297.85],half:1.2,spring:1.8,apex:3.1}],niches:5.5},
  {id:'talli',line:[[368.35,308.7],[367.15,313.4]],wall:[-.4,1.4],top:51.8},
  {id:'talli-neitsi',line:[[367.15,313.2],[367.6,330],[370.3,347],[375.3,359.4]],wall:[-.6,1],top:51.8,roof:[[-2.65,50],[-.55,50.9]],walk:{out:-2.4,deck:47.4},niches:5.5},
  {id:'neitsi-kiek-a',line:[[379.6,364.8],[390.7,374.6]],wall:[.35,1.55],top:47.5,roof:[[-2.1,45.7],[.4,46.65]],walk:{out:-1.85,deck:43.1}},
  {id:'neitsi-kiek-b',line:[[390.2,374.2],[399.6,379.6]],wall:[.25,1.35],top:43.85,roof:[[-2.1,41.9],[.3,42.7]],walk:{out:-1.85,deck:39.2}},
  {id:'neitsi-kiek-c',line:[[399.4,378.4],[399.7,386.4]],wall:[-1.7,.2],top:41.5},
  {id:'neitsi-kiek-d',line:[[399.65,385.8],[400.6,407.2]],wall:[-2,.45],roof:[[-2.35,39.1],[.8,38.1]]},
  {id:'kiek-harju',line:[[408,416.3],[422.8,424],[436.7,427.5],[450.5,426.1]],wall:[-.6,.6],top:[36.15,36.1,35.5,34.3]},
  {id:'margareeta-stolting',line:[[866.9,-453.4],[866.9,-421.6],[861.7,-415.6]],wall:[-.9,.95],roof:[[-1.2,19.7],[1.15,21.1]]},
  {id:'rannavarav',line:[[841.2,-461],[850.4,-461]],wall:[-2.5,2.8],roof:[[-2.9,25.2],[0,27.75],[3.2,25.2]],gates:[{at:[845.7,-461],half:2.35,spring:2.1,apex:4.8}],plaque:6.6},
  {id:'rannavarav-west',line:[[824.2,-475.3],[840.2,-473.7]],wall:[.3,1.1],top:15.35},
  {id:'assauwe',line:[[576.4,409.3],[604.8,401.4]],wall:[-1.8,-.15],top:28.05},
  // The castle's and the slopes' own walls.
  {id:'castle-west',line:[[152,232.3],[150.5,240],[147.5,251],[142,275]],wall:[-1,.25],top:43.45},
  {id:'castle-south',line:[[147.5,347.4],[148.4,356],[150.1,362.6]],wall:[-.6,.6],top:43.8},
  {id:'pikk-a',line:[[438.4,112.3],[450.75,87]],wall:[-.7,1.1],top:43.45},
  {id:'pikk-b',line:[[450.7,88],[454.6,69],[454.75,62]],wall:[-.1,1.1],top:43.2},
  {id:'pikk-c',line:[[454.9,63],[455.5,58],[456.4,45.8]],wall:[-.7,.7],top:41.2,ledge:[1.9,39.75]},
  {id:'pikk-d',line:[[453.6,80.5],[459.4,81.6]],wall:[-.5,.5],top:41.1},
  {id:'pikk-e',line:[[459,81.5],[473,83.3]],wall:[-.5,.5],top:36.5},
  {id:'pikk-f',line:[[471.2,85.2],[466.9,94.6],[457.4,113],[454.8,117.8]],wall:[-.1,1],top:[26.55,27.5,30,30.6]},
  {id:'patkuli',line:[[401.9,-41.6],[408.6,-37.6]],wall:[-.5,.5],top:23.5}
]
// The parapets of Toompea along its edge, from the national 3D data: 1.2 m thick, their tops `over` metres over the ground
// they stand on, which they follow. A third number is the top over the sea: there a stair runs along its foot (B2157) and the
// ground's coarse mesh dips under it.
export const parapets={half:.6,over:1.2,lines:[
  [[80.5,422.4],[108.3,527.3],[112.5,538.8],[124.9,531.3],[186.2,492.5],[196.8,485.3],[220.9,434.7],[223.4,431],[263.8,433.9]],
  [[140.2,276.5],[134.4,277.2],[134.9,283.7],[140.4,284.8],[139.3,298.9],[139,306.6],[139.7,312.6],[141.6,320.4]],
  [[69.4,428.2],[75.3,428.9],[80.2,428.3]],
  [[97.7,367.9],[84.2,395.8]],
  [[117.1,320,25.4],[78.9,327.6,24.2],[73.4,329.7,24.2],[100.3,362.9,25.5]],
  [[35.4,275.4],[22.1,276],[6.4,261.8],[6.3,257.8],[10,254]],
  [[27.6,283.3],[33.8,282.9]],
  [[8.3,246],[-.8,256.1],[-4.2,261.1],[5.8,271],[16.1,280.6],[19.3,283.2],[22.3,283.5]],
  [[275.1,438],[294.3,546.9]],
  [[168.7,192.7],[165.2,201.5]],
  [[218.3,84.2],[200.5,112.7],[195.5,121],[189.9,134.2],[186.1,145.3],[182.6,156.7]],
  [[297,436.3],[302.6,436.7]],
  [[267.4,432],[271.6,432.2]],
  [[266.9,374.5],[264.8,362.1]],
  [[259.9,396.9],[263.1,394.2],[265.6,390.1],[266.8,385.7],[267.3,380.7]],
  [[253.4,398],[257,398]],
  [[235,398],[247.6,398]],
  [[170,397.8],[229.6,398]],
  [[151.6,372.5],[164.9,395.8]],
  [[348.9,-25],[343.7,-24.2],[333.9,-23.9],[329.1,-23.4]],
  [[367.4,-21.8],[362.1,-24.3],[358.3,-24.7]],
  [[379.2,-18.3],[367.1,-17.5]],
  [[398.8,-17.3],[388.6,-16.8],[384.5,-18.9]],
  [[445.9,8],[441.9,3.1],[434.5,-4.1],[434.2,-9.2],[420.8,-12.4]],
  [[352.7,-40],[336.8,-30.4]],
  [[444.5,-15.1],[432.1,-18.6],[432.2,-30.9],[408.8,-37.5]],
  [[221.3,79.6],[219.9,81.8]],
  [[298.9,11.9],[274.8,24.8],[263.1,32.6],[249.6,46.8]],
  [[345.8,-9.5],[342,-8.9],[326.4,-3.7],[314.8,3.1]],
  [[355.8,-10.8],[349.6,-10]]
]}
