// B2127: the cars of the game, one row each. Every table that knows the cars by name takes them from here (motion.js, thing-rules.js,
// tyres.js, lamp-rules.js, seats.js, sound.js, engine-voices-rules.js, whoosh-rules.js, lean-rules.js, parody-names.js, acts.js,
// car-bodies.js, far-cars-rules.js, kapajev-rules.js, stickers-rules.js, traffic.js, parked-cars.js, taxi-road.js,
// first-person-rules.js, autod-rules.js, engine-rules.js, sport-model.js) and keeps its other vehicles itself. A new car is a row here,
// its models/<file>.glb and the Blender script that makes it; node tools/check-cars.mjs says what does not fit.
// Pure and without imports: the server reads it too. The vans, lorries and police cars are not in it.
//
// A row needs type, make, body and these, the rest is worked out from them (complete() below) until the row gives its own:
//   hull: size [width, length] and high, metres; wheels: [half track, front axle, rear axle, tyre], as the model has them;
//   drive: mass (kg), power (kW) and drive ('front', 'rear', 'all').
// type    its name in the code and on the wire, never changed later
// make    the made-up make and model one reads (parody-names.js), with: 'Memmega' for "Sõida Memmega"
// body    'saloon', 'estate', 'hatch', 'suv', 'coupe' or 'pickup': the outline of the top
// file    in public/models (type in small letters.glb); early: its place among the files the start waits for, only for the two that are everywhere
// price, line   on sale in the phone's shop (autod-rules.js); a car without a price is not
// street  false: neither in the traffic nor in the car parks
// lives   where it belongs in the traffic and the car parks (car-mix-rules.js): 'centre' the middle of a big town, 'suburb' the rest of it and the
//         small places about it, 'flats' the blocks of flats, 'rich' where the well-off live, 'small' a small town, 'country'
// many    how many there are beside one with 1; rare: one seldom met; exotic: only where money is, never two in sight
// drive   how it drives (motion.js). pull: the share of the power that reaches the road from rest, by the 0-100 km/h of the real car
//         (tools/car-stats.mjs); motor: electric, the speed in m/s up to which it pulls evenly
// hull    name, holds (the kilojoules that wreck it), size, high (thing-rules.js)
// wheels  [half track, front axle, rear axle, tyre diameter, roof] (tyres.js)
// top     the top one stands on [belt, foot of the windscreen, roof from, roof to, foot of the rear window, a bed] (car-bodies.js)
// lamps   the points of the glow (lamp-rules.js); square [x, y, z, width, height] or round [x, y, z, size]: the lamps of the parked
//         stand-in without a Blender file (parked-cars.js)
// door    the panel that opens (acts.js); doors: how many it has, 4 or 2 (kapajev-rules.js)
// seats   the passengers' (seats.js); cab: the eye in first person {ahead, up} (first-person-rules.js), only where the usual one is inside
// sound, voice, pops   the pitches (sound.js), the engine (engine-voices-rules.js), bangs on lifting off (engine-rules.js)
// roll    how loud the tyres are (whoosh-rules.js), soft: how far the body leans (lean-rules.js)
// worth   for Kapajev, 1 is an ordinary car; share: how many wear a sticker (stickers-rules.js), 0 for none
// paints  the colours in the street (traffic.js)
export const rows=[
  // B2126: speed, mass, power, pull and brake are those of the real car each stands for, its name and sources in tools/car-real.mjs:
  // tools/car-stats.mjs drives them all and compares 0-100 km/h, the top speed and the stop from 100. B1819: the compact hatchback, its
  // roof carried to the tailgate.
  {type:'Car',make:'Rahvavagun Minigolf',body:'hatch',file:'car.glb',early:1,price:1800,line:'Linnaauto, mahub igale poole.',
   drive:{speed:57,r:.95,length:1.27,wheelbase:2.7,lock:35,mass:1300,power:103,pull:.9,cg:.55,front:.58,grip:1.05,drive:'front',gears:5,brake:10.5,label:'Drive car'},
   hull:{name:'Auto',holds:30,size:[1.95,4.48],high:1.49},wheels:[.775,-1.29,1.29,.66,1.5],top:[.99,-1.02,-.34,1.5,1.86],
   lamps:{front:[.6,.745,-2.1],rear:[.6,.9,1.9]},square:[.562,.69,2.21,.49,.14],door:{half:.886,hinge:-.85,length:1.068,sill:.292,waist:.955,top:1.41,inset:.26},
   seats:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.75},
   sound:{wave:'sawtooth',twin:.5,idle:44,top:150,gears:4,cutoff:650,quiet:.08,loud:.2},voice:['i4'],
   roll:1,soft:1,worth:1,share:.3,
   paints:[0xf1f1ec,0xc3c9cf,0x3a3f47,0x16181c,0x2b4f8c,0xd42a2a,0x2c5a42,0xb09a68,0x8c9399,0x1d3a6e,0xe8e6df,0x4a4f57]},
  // B1884: the supercar, the wedge with the lying Ys for lamps: orange, lime, yellow, white, dull grey. Its cabin sits low and
  // ahead of the engine; it wears no sticker, its rear window is a slot.
  {type:'Sport',make:'Lambakari Orkaan',body:'coupe',file:'sportcar.glb',price:24000,line:'Lambakari, mis ei ole lambakas.',
   drive:{speed:89,r:.95,length:1.3,wheelbase:2.62,lock:34,mass:1497,power:427,pull:.78,cg:.45,front:.47,grip:1.3,rear:1.22,drive:'rear',gears:6,brake:11.7,spin:true,label:'Sõida Orkaaniga'},
   hull:{name:'Orkaan',holds:27,size:[1.98,4.5],high:1.17},wheels:[.83,-1.31,1.31,.72,1.18],top:[.88,-1.35,-.45,.45,2.15],
   lamps:{front:[.66,.61,-1.98],rear:[.7,.76,2.17]},square:[.69,.63,1.95,.24,.08],door:{half:.93,hinge:-.915,length:1.26,sill:.24,waist:.795,top:1.08,inset:.29},doors:2,
   seats:{seats:[[.4,-.02]],y:-.4,scale:.72,side:1.5,back:2.75},
   exotic:true,
   sound:{wave:'sawtooth',twin:1.01,idle:55,top:260,gears:6,cutoff:1500,quiet:.09,loud:.24},voice:['v8'],pops:true,
   roll:1.15,soft:.62,worth:2.6,share:0,
   paints:[0xf2660f,0x8ed11c,0xffcf12,0xf1f1ec,0x5d6268]},
  // B1459: the rear-engined coupé and the quick tall car of the made-up make Põrsas (porsas-art.js): 260 and 218 km/h. The
  // coupé's flat six behind the axle sings higher and rougher than the wedge's, with pops; round lamps in the wings.
  {type:'Coupe',make:'Põrsas 119',body:'coupe',file:'coupe.glb',price:16000,line:'Kaks ust, palju häält.',
   drive:{speed:72.2,r:.95,length:1.28,wheelbase:2.3,lock:35,mass:1335,power:221,pull:.6,cg:.47,front:.43,grip:1.12,rear:1.28,drive:'rear',gears:6,brake:9,spin:true,label:'Sõida Põrsaga'},
   hull:{name:'Põrsas',holds:29,size:[1.78,4.34],high:1.34},wheels:[.735,-1.15,1.15,.66,1.36],top:[.84,-.55,-.02,.62,1.72],
   lamps:{front:[.612,.735,-1.88],rear:[.68,.555,2.05]},round:[.68,.635,-2.17,.31],door:{half:.815,hinge:-.62,length:1.22,sill:.326,waist:.9,top:1.26,inset:.29},doors:2,
   seats:{seats:[[.36,.14]],y:-.27,scale:.75,side:1.5,back:2.75},
   lives:['centre','rich'],many:2,
   sound:{wave:'sawtooth',twin:1.5,idle:50,top:285,gears:6,cutoff:1700,quiet:.08,loud:.23},voice:['i6',{pattern:'rough',amps:[1,.85,.97,1,.84,.95],idleRpm:900,redline:7800,body:[170,460],bodyDb:8,cutoff:1800}],pops:true,
   roll:1.15,soft:.66,worth:2.1,share:.28,
   paints:[0xd3d8dc,0xd61f26,0x16181c,0xf4c20d,0x1f4fa8,0xf1f1ec,0x7fb2d4,0x2d6a4c]},
  {type:'Crossover',make:'Põrsas Tšilli',body:'suv',file:'crossover.glb',price:8500,line:'Pere, aga kiire.',
   drive:{speed:60.5,r:1,length:1.38,wheelbase:2.76,lock:34,mass:2100,power:180,pull:.88,cg:.7,front:.53,grip:1.02,drive:'all',gears:6,brake:11,offRoad:.75,label:'Sõida Põrsa maasturiga'},
   hull:{name:'Põrsa maastur',holds:60,size:[1.9,4.68],high:1.61},wheels:[.805,-1.38,1.38,.74,1.63],top:[1.06,-.9,-.08,1.45,2.3],
   lamps:{front:[.7,.965,-2.13],rear:[.72,1,2.2]},round:[.72,.9,-2.38,.33],door:{half:.905,hinge:-.81,length:1.08,sill:.39,waist:1.1,top:1.5,inset:.26},
   seats:{seats:[[.44,-.05],[-.44,.85],[.44,.85]],y:-.04,scale:.83,side:1.55,back:2.95},
   lives:['centre','suburb','rich'],many:2,
   sound:{wave:'sawtooth',twin:.5,idle:42,top:185,gears:6,cutoff:820,quiet:.08,loud:.22},voice:['diesel',{cylinders:6,amps:[1,.95,1.03,.96,1.01,.94],redline:4800,body:[80,190],turbo:.05}],
   roll:1.2,soft:1.05,worth:1.9,share:.32,
   paints:[0x16181c,0xf1f1ec,0x5a6168,0x3c2a24,0x23406b,0xb3262b,0xc3c9cf]},
  // B1904: suv.glb and estate.glb: the tall diesel, and the family estate, upright at the back.
  {type:'SUV',make:'Volask XXL',body:'suv',file:'suv.glb',price:6500,line:'Kõrgelt on parem vaade.',
   drive:{speed:57,r:1,length:1.35,wheelbase:2.86,lock:34,mass:2130,power:147,pull:.87,cg:.8,front:.55,grip:.95,drive:'all',gears:5,brake:9.5,offRoad:.85,label:'Drive SUV'},
   hull:{name:'Maastur',holds:56,size:[1.94,4.87],high:1.71},wheels:[.835,-1.43,1.43,.74,1.8],top:[1.24,-.98,-.26,1.98,2.36],
   lamps:{front:[.72,.9,-2.3],rear:[.76,1.14,2.3]},square:[.74,.88,2.26,.36,.24],door:{half:.93,hinge:-.888,length:1.054,sill:.42,waist:1.18,top:1.62,inset:.3},
   seats:{seats:[[.44,-.05],[-.44,.85],[.44,.85]],y:.08,scale:.85,side:1.55,back:2.9},cab:{ahead:.95,up:1.5},
   lives:['suburb','rich','country'],many:3,
   sound:{wave:'sawtooth',twin:.5,idle:38,top:130,gears:4,cutoff:540,quiet:.09,loud:.21},voice:['diesel'],
   roll:1.2,soft:1.35,worth:1.35,share:.3,
   paints:[0x2f4a3c,0x3a3f47,0xd9dde0,0x6b2230,0x16181c,0xf1f1ec,0x2a3d5c,0x8c9399]},
  {type:'Estate',make:'Volask V70',body:'estate',file:'estate.glb',price:3200,line:'Rootsi kindlus.',
   drive:{speed:58.3,r:.95,length:1.4,wheelbase:2.78,lock:34,mass:1560,power:120,pull:.93,cg:.55,front:.57,grip:.95,drive:'front',gears:5,brake:10,label:'Drive estate'},
   hull:{name:'Universaal',holds:35,size:[1.86,4.8],high:1.44},wheels:[.79,-1.39,1.39,.65,1.48],top:[1.01,-.93,-.24,2.08,2.3],
   lamps:{front:[.66,.692,-2.3],rear:[.78,.85,2.29]},square:[.64,.64,2.33,.42,.18],door:{half:.905,hinge:-.866,length:1.064,sill:.262,waist:.94,top:1.335,inset:.28},
   seats:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.14,scale:.8,side:1.5,back:2.85},
   lives:['suburb','flats','small','country'],many:5,
   sound:{wave:'square',twin:.5,idle:40,top:132,gears:5,cutoff:420,quiet:.08,loud:.18},voice:['i4',{body:[150,390]}],
   roll:1,soft:1.1,worth:1,share:.34,
   paints:[0x7d8a94,0x4b5f52,0x8a6f4e,0x2f4468,0xc3c9cf,0x16181c,0xb3262b,0xf1f1ec,0x3a3f47]},
  // B1487: Andrus's black mid-90s boxy estate and the silver low sedan of 1998-2005 by the Varbola school court: a
  // five-cylinder's uneven warble and a smooth straight six. Neither drives in the traffic nor stands in a car park.
  {type:'Wagon',make:'Kahju Oktaav',body:'estate',file:'wagon.glb',street:false,price:2600,line:'Pakiruum suvilaskäikudeks.',
   drive:{speed:57.5,r:.95,length:1.42,wheelbase:2.58,lock:34,mass:1425,power:103,pull:.99,cg:.56,front:.58,grip:.95,drive:'front',gears:5,brake:10,label:'Sõida kombiga'},
   hull:{name:'Kombi',holds:36,size:[1.84,4.62],high:1.43},wheels:[.775,-1.29,1.29,.64,1.48],top:[.96,-.93,-.25,1.9,2.2],
   lamps:{front:[.65,.694,-2.15],rear:[.72,.74,2.22]},door:{half:.89,hinge:-.87,length:1.067,sill:.288,waist:.955,top:1.34,inset:.28},
   seats:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.85},
   sound:{wave:'square',twin:.5,idle:38,top:128,gears:5,cutoff:400,quiet:.08,loud:.19},voice:['i4',{cylinders:5,amps:[1,.9,.97,.92,1],pattern:'rough',body:[140,360]}],
   roll:1.05,soft:1.15,worth:.9},
  {type:'Saloon',make:'Kahju Suurepärane',body:'saloon',file:'saloon.glb',early:2,street:false,price:4500,line:'Kontoriparkla kuningas.',
   drive:{speed:69.4,r:.95,length:1.3,wheelbase:2.72,lock:35,mass:1650,power:191,pull:.74,cg:.5,front:.5,grip:1.08,rear:1.2,drive:'rear',gears:5,brake:9.7,spin:true,label:'Sõida sedaaniga'},
   hull:{name:'Sedaan',holds:30,size:[1.86,4.82],high:1.44},wheels:[.79,-1.36,1.36,.67,1.45],top:[1,-.95,-.26,1.15,1.86],
   lamps:{front:[.67,.728,-2.24],rear:[.72,.79,2.32]},door:{half:.9,hinge:-.935,length:1.097,sill:.304,waist:.965,top:1.36,inset:.28},
   seats:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.48,back:2.75},
   sound:{wave:'sawtooth',twin:1.01,idle:46,top:200,gears:5,cutoff:1100,quiet:.08,loud:.21},voice:['i6'],
   roll:1.05,soft:.8,worth:1.1},
  // B1884: the big rear-driven saloon that slides (250 km/h), the square one of the eighties (150 km/h, soft and slow, a four
  // that is never quite even) and the moped car: 45 km/h and no more, six kilowatts of two-cylinder diesel for 480 kg with its driver, so
  // geared that it still climbs a steep street.
  {type:'Pemm',make:'Memm 530',body:'saloon',file:'pemm.glb',price:9500,line:'Suunatuled lisavarustusena.',
   drive:{speed:69.4,r:.95,length:1.44,wheelbase:2.84,lock:36,mass:1530,power:200,pull:.76,cg:.5,front:.5,grip:1.04,rear:1.13,drive:'rear',gears:6,brake:11.5,spin:true,label:'Sõida Memmega'},
   hull:{name:'Memm',holds:36,size:[1.86,4.9],high:1.445},wheels:[.795,-1.42,1.42,.67,1.46],top:[1,-.83,-.12,1.08,1.8],
   lamps:{front:[.66,.69,-2.2],rear:[.7,.84,2.38]},square:[.6,.7,2.25,.42,.14],door:{half:.887,hinge:-.765,length:.994,sill:.302,waist:.96,top:1.36,inset:.27},
   seats:{seats:[[.42,0],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.85},
   lives:['centre','suburb','flats','rich','small','country'],many:4,
   sound:{wave:'sawtooth',twin:1.01,idle:42,top:210,gears:6,cutoff:1050,quiet:.08,loud:.22},voice:['i6',{idleRpm:700,body:[115,330],bodyDb:7,cutoff:1300}],
   roll:1.08,soft:.78,worth:1.5,share:.2,
   paints:[0x1b2a4a,0x14161a,0xb9c0c7,0xf1f1ec,0x3b4149,0x23406b]},
  {type:'Laada',make:'Higuli 2107',body:'saloon',file:'laada.glb',price:900,line:'Klassika. Käivitub enamasti.',
   drive:{speed:41.7,r:.85,length:1.26,wheelbase:2.42,lock:34,mass:1060,power:55,pull:.6,cg:.58,front:.54,grip:.84,rear:1.1,drive:'rear',gears:5,brake:8.6,label:'Sõida Higuliga'},
   hull:{name:'Higuli',holds:25,size:[1.65,4.36],high:1.445},wheels:[.69,-1.21,1.21,.61,1.46],top:[.95,-.8,-.4,1.02,1.42],
   lamps:{front:[.49,.71,-1.9],rear:[.55,.75,2.17]},square:[.5,.667,1.95,.3,.17],door:{half:.79,hinge:-.675,length:.888,sill:.386,waist:.965,top:1.365,inset:.16},
   seats:{seats:[[.37,-.02],[-.37,.72],[.37,.72]],y:-.13,scale:.78,side:1.4,back:2.55},
   lives:['flats','small','country'],many:2,
   sound:{wave:'square',twin:.5,idle:46,top:158,gears:4,cutoff:620,quiet:.09,loud:.21},voice:['i4',{pattern:'rough',jitter:.012,amps:[1,.86,.97,.9],idleRpm:900,redline:5800,body:[130,350],bodyDb:6,cutoff:1000,mech:.07,lope:.7}],
   roll:.95,soft:1.3,worth:.6,share:.36,
   paints:[0xd8c9a3,0x7a1f22,0x8fb4cf,0xefece2,0x6b6f45,0xb5532f]},
  {type:'Aiksamm',make:'Aiakäru 45',body:'hatch',file:'aiksamm.glb',
   drive:{speed:12.5,r:.74,length:.7,wheelbase:1.86,lock:38,mass:480,power:6,cg:.55,front:.6,grip:.82,drive:'front',gears:4,brake:7.6,label:'Sõida Aiakäruga'},
   hull:{name:'Aiakäru',holds:12,size:[1.58,2.96],high:1.53},wheels:[.675,-.93,.93,.52,1.54],top:[.9,-.84,-.2,1,1.3],
   lamps:{front:[.56,.74,-1.32],rear:[.62,.85,1.33]},square:[.52,.7,1.36,.24,.2],door:{half:.774,hinge:-.632,length:1.244,sill:.27,waist:.95,top:1.43,inset:.22},doors:2,
   seats:{seats:[[.33,.12]],y:-.1,scale:.78,side:1.35,back:2},
   lives:['flats','small'],many:1,rare:true,
   sound:{wave:'square',twin:.5,idle:36,top:112,gears:2,cutoff:520,quiet:.08,loud:.17},voice:['diesel',{cylinders:2,amps:[1,.9],idleRpm:1100,redline:3600,body:[130,300],cutoff:1000,clatter:.7,knockHz:2600}],
   roll:.7,soft:1.2,worth:.7,share:.3,
   paints:[0xf4f4ef,0xd42a2a,0x9ccc3c,0x2f6fd0]},
  // B1884, round 2: the long all-wheel-driven estate (250 km/h, holds its line), the hybrid crossover (180 km/h, a calm hum)
  // and the electric saloon (233 km/h): one gear, and full pull from rest.
  {type:'Aukude',make:'Õudi Avanss',body:'estate',file:'aukude.glb',price:11000,line:'Neli rõngast, palju kiirust.',
   drive:{speed:69.4,r:.95,length:1.44,wheelbase:2.8,lock:35,mass:1790,power:213,pull:.85,cg:.5,front:.55,grip:1.12,drive:'all',gears:6,brake:12,offRoad:.6,label:'Sõida Õudiga'},
   hull:{name:'Õudi',holds:38,size:[1.86,4.88],high:1.42},wheels:[.8,-1.4,1.4,.67,1.45],top:[1,-1,-.3,1.82,2.24],
   lamps:{front:[.66,.7,-2.24],rear:[.7,.84,2.37]},square:[.62,.715,2.27,.44,.13],door:{half:.895,hinge:-.895,length:1.1,sill:.265,waist:.96,top:1.345,inset:.31},
   seats:{seats:[[.42,-.02],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.85},
   lives:['centre','suburb','rich','small','country'],many:4,
   sound:{wave:'sawtooth',twin:1.01,idle:43,top:195,gears:6,cutoff:980,quiet:.07,loud:.2},voice:['i6',{idleRpm:750,redline:6600,body:[125,350],bodyDb:5,cutoff:1200}],
   roll:1.05,soft:.75,worth:1.6,share:.22,
   paints:[0x5a6168,0x14161a,0x1b2a4a,0xc3c9cf,0xf1f1ec,0x3a3f47]},
  {type:'Toidujota',make:'Töötu Raev 4',body:'suv',file:'toidujota.glb',
   drive:{speed:50,r:.98,length:1.34,wheelbase:2.7,lock:35,mass:1735,power:163,pull:.71,cg:.68,front:.57,grip:.97,drive:'all',gears:6,brake:10.2,offRoad:.75,label:'Sõida Raevuga'},
   hull:{name:'Raev',holds:44,size:[1.88,4.62],high:1.66},wheels:[.815,-1.35,1.35,.74,1.69],top:[1.17,-.95,-.27,1.9,2.2],
   lamps:{front:[.68,1,-2.17],rear:[.74,1.16,2.25]},square:[.62,.87,2.19,.42,.11],door:{half:.905,hinge:-.845,length:1.05,sill:.3,waist:1.165,top:1.58,inset:.29},
   seats:{seats:[[.43,-.12],[-.43,.75],[.43,.75]],y:.02,scale:.83,side:1.52,back:2.8},
   lives:['suburb','flats','small','country'],many:3,
   sound:{wave:'triangle',twin:.5,idle:42,top:135,gears:6,cutoff:460,quiet:.045,loud:.14},voice:['i4',{pulse:.72,redline:5200,body:[130,310],bodyDb:3,cutoff:780,intake:[1200,.05],mech:.02,lope:.12}],
   roll:1.12,soft:1.15,worth:1.5,share:.34,
   paints:[0xf1f1ec,0xc3c9cf,0x7a1f22,0x5f7488,0x3a3f47]},
  {type:'Tosla',make:'Tossuta Mudel 3',body:'saloon',file:'tosla.glb',
   drive:{speed:64.7,r:.95,length:1.4,wheelbase:2.84,lock:35,mass:1830,power:324,pull:.7,motor:19.5,cg:.4,front:.48,grip:1.08,drive:'all',gears:1,brake:12,label:'Sõida Tossutaga'},
   hull:{name:'Tossuta',holds:37,size:[1.86,4.72],high:1.415},wheels:[.795,-1.42,1.42,.67,1.45],top:[.94,-1.1,-.3,.95,2.2],
   lamps:{front:[.64,.76,-2.05],rear:[.74,.88,2.26]},square:[.64,.66,2.13,.36,.12],door:{half:.885,hinge:-.866,length:1.131,sill:.288,waist:.945,top:1.335,inset:.25},
   seats:{seats:[[.42,-.12],[-.42,.72],[.42,.72]],y:-.19,scale:.79,side:1.5,back:2.8},
   lives:['centre','suburb','rich'],many:3,
   sound:{wave:'triangle',twin:1.005,idle:90,top:320,gears:1,cutoff:900,q:.7,quiet:.014,loud:.075,electric:1},voice:['electric'],
   roll:1,soft:.7,worth:1.8,share:.22,
   paints:[0xf1f1ec,0x16181c,0x1f4fa8,0xc21f26,0x5a6168]},
  // B1884, round 3: the pickup (170 km/h, slow off the line, hardly minds grass or a slope; one stands in its open bed) and
  // the great limousine (240 km/h: heavy, strong and soft, twelve cylinders far away; its bonnet: sport-model.js seconds).
  {type:'Hiiluks',make:'Töötu Hiirelõks',body:'pickup',file:'hiiluks.glb',
   drive:{speed:47.2,r:1,length:1.49,wheelbase:2.96,lock:35,mass:2095,power:110,pull:.87,cg:.8,front:.55,grip:.92,drive:'all',gears:6,brake:9.3,offRoad:.95,label:'Sõida Hiirelõksuga'},
   hull:{name:'Hiirelõks',holds:70,size:[1.9,5.2],high:1.8},wheels:[.785,-1.48,1.48,.8,1.8],top:[1.32,-1,-.36,.96,1.03,{x:.722,from:1.075,to:2.5,floor:.88}],
   lamps:{front:[.7,1.1,-2.33],rear:[.77,1.07,2.56]},square:[.66,.95,2.4,.42,.12],door:{half:.912,hinge:-.995,length:1.02,sill:.5,waist:1.28,top:1.69,inset:.27},
   seats:{seats:[[.43,-.2],[-.43,.52],[.43,.52]],y:.12,scale:.84,side:1.55,back:3},cab:{ahead:1.1,up:1.6},
   lives:['small','country'],many:3,
   sound:{wave:'sawtooth',twin:.5,idle:35,top:122,gears:6,cutoff:500,quiet:.09,loud:.21},voice:['diesel',{amps:[1,.92,1.05,.93],redline:4000,body:[75,175],clatter:.62,turbo:.03}],
   roll:1.25,soft:1.4,worth:1.4,share:.32,
   paints:[0xf1f1ec,0xc3c9cf,0x7a1f22,0x16181c,0x2a4a7c]},
  {type:'Fantoom',make:'Rulaad-Rosolje Fantoom',body:'saloon',file:'fantoom.glb',price:45000,line:'Vaikne nagu pank.',
   drive:{speed:66.7,r:1,length:1.6,wheelbase:3.3,lock:42,mass:2560,power:338,pull:.85,cg:.62,front:.5,grip:.98,drive:'rear',gears:6,brake:10.8,label:'Sõida Fantoomiga'},
   hull:{name:'Fantoom',holds:46,size:[1.95,5.4],high:1.56},wheels:[.805,-1.65,1.65,.8,1.6],top:[1.11,-.9,-.34,1.4,1.94],
   lamps:{front:[.6,.84,-2.49],rear:[.73,.8,2.67]},square:[.68,.83,2.5,.42,.11],door:{half:.935,hinge:-.825,length:1.14,sill:.322,waist:1.068,top:1.47,inset:.29},
   seats:{seats:[[.44,-.1],[-.44,.8],[.44,.8]],y:-.09,scale:.83,side:1.58,back:3.1},
   exotic:true,
   sound:{wave:'triangle',twin:1.005,idle:34,top:128,gears:6,cutoff:420,quiet:.022,loud:.1},voice:['i6',{cylinders:12,amps:[1,.98,.99,1,.98,1,.99,1,.98,1,.99,.98],pulse:.8,idleRpm:560,redline:5200,body:[60,170],bodyDb:3,cutoff:620,intake:[900,.04],mech:.01,lope:.05}],
   roll:1.1,soft:1.3,worth:3,share:.04,
   paints:[0x14161a,0x1b2a4a,0x5a1626,0x1c3329]},
  {type:'Passaat',make:'Rahvavagun Passaat',body:'estate',price:5200,line:'Tuul on alati tagant.',
   drive:{speed:58.3,mass:1526,power:103,pull:.99,drive:'front',grip:1.03},
   hull:{size:[1.88,4.83],high:1.516},wheels:[.775,-1.356,1.356,.64],
   voice:['diesel'],lives:['suburb','flats','small','country'],many:5,paints:[0x16181c,0xc3c9cf,0x4a4f57,0xf1f1ec,0x1f2f52]},
  {type:'Kolmene',make:'Memm Kolmene',body:'saloon',price:5000,line:'Parkimiskoht pole kohustuslik.',
   drive:{speed:63.9,mass:1430,power:130,pull:.84,drive:'rear',grip:1.03},
   hull:{size:[1.88,4.7],high:1.418},wheels:[.773,-1.38,1.38,.63],lamps:{front:[.64,.69,-2.09],rear:[.76,.83,2.33]},
   voice:['diesel'],lives:['centre','suburb','flats','small','country'],many:5,paints:[0x16181c,0xc3c9cf,0x4a4f57,0x1f2f52,0xf1f1ec]},
  {type:'Korall',make:'Töötu Korall',body:'estate',price:12800,line:'Naaber ostis ka.',
   drive:{speed:50,mass:1360,power:90,pull:.83,drive:'front',grip:1.03},
   hull:{size:[1.85,4.71],high:1.435},wheels:[.76,-1.35,1.35,.63],
   voice:['i4'],lives:['centre','suburb','flats','small'],many:5,paints:[0xf1f1ec,0xc3c9cf,0x4a4f57,0x16181c,0xb3262b]},
  {type:'Nelik',make:'Õudi Nelik',body:'estate',price:5400,line:'Liising on ka sõit.',
   drive:{speed:57.8,mass:1525,power:105,pull:1.01,drive:'front',grip:1.02},
   hull:{size:[1.89,4.84],high:1.436},wheels:[.778,-1.404,1.404,.65],
   voice:['diesel'],lives:['suburb','flats','small','country'],many:4,paints:[0x16181c,0xc3c9cf,0x4a4f57,0xf1f1ec,0x1f2f52]},
  {type:'Fookus',make:'Vorst Fookus',body:'hatch',price:1700,line:'Terav, vahel ka rooste.',
   drive:{speed:50,mass:1242,power:74,pull:.91,drive:'front',grip:.99},
   hull:{size:[1.9,4.4],high:1.497},wheels:[.785,-1.32,1.32,.63],top:[1.03,-.95,-.2,1.45,1.95],
   voice:['i4'],lives:['suburb','flats','small','country'],many:4,paints:[0xc3c9cf,0x2b4f8c,0x4a4f57,0x16181c,0xb3262b]},
  {type:'Eeklaas',make:'Merisiga E-klaas',body:'saloon',price:8200,line:'Taksojuhi soovitab.',
   drive:{speed:63.1,mass:1660,power:125,pull:.95,drive:'rear',grip:1.03},
   hull:{size:[1.91,5],high:1.47},wheels:[.792,-1.437,1.437,.65],
   voice:['diesel'],lives:['centre','suburb','rich','small'],many:4,paints:[0x16181c,0xc3c9cf,0x4a4f57,0xf1f1ec,0x1f2f52]},
  {type:'Aster',make:'Opaal Aster',body:'hatch',price:1500,line:'Õitseb ka talvel.',
   drive:{speed:51.4,mass:1165,power:77,pull:.73,drive:'front',grip:.98},
   hull:{size:[1.81,4.36],high:1.467},wheels:[.741,-1.307,1.307,.63],lamps:{front:[.64,.72,-2.05]},
   voice:['i4'],lives:['suburb','flats','small','country'],many:3,paints:[0xc3c9cf,0x2b4f8c,0x16181c,0xb3262b,0x4a4f57]},
  {type:'Tsivilist',make:'Hunnik Tsivilist',body:'hatch',price:2700,line:'Kosmoselaev viie uksega.',
   drive:{speed:57.5,mass:1250,power:103,pull:.94,drive:'front',grip:1.01},
   hull:{size:[1.82,4.42],high:1.46},wheels:[.745,-1.317,1.317,.63],lamps:{rear:[.72,.95,2.03]},
   voice:['i4'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0x16181c,0x4a4f57,0xb3262b,0x2b4f8c]},
  {type:'Avarii',make:'Töötu Avarii',body:'saloon',price:2300,line:'Kindlustus maksab rohkem kui auto.',
   drive:{speed:55.6,mass:1270,power:95,pull:.83,drive:'front',grip:.98},
   hull:{size:[1.82,4.74],high:1.48},wheels:[.745,-1.35,1.35,.63],
   voice:['i4'],lives:['suburb','flats','small','country'],many:4,paints:[0xc3c9cf,0xb8ab8c,0x1f2f52,0x16181c,0x7a1f22]},
  {type:'Kliid',make:'Rentnik Kliid',body:'hatch',price:3600,line:'Võtab vähe, annab vähe.',
   drive:{speed:50.6,mass:1009,power:66,pull:.76,drive:'front',grip:1},
   hull:{size:[1.79,4.24],high:1.448},wheels:[.731,-1.294,1.294,.62],lamps:{rear:[.72,.9,1.91]},
   voice:['i4'],lives:['centre','suburb','flats'],many:3,paints:[0xb3262b,0xf1f1ec,0x16181c,0x4a4f57,0x8fb4cf]},
  {type:'Kaskaad',make:'Nisujahu Kaskaad',body:'suv',price:4200,line:'Linnamaastur ehk kõrgem kõnnitee.',
   drive:{speed:53.3,mass:1493,power:110,pull:.77,drive:'all',grip:1},
   hull:{size:[1.84,4.39],high:1.615},wheels:[.755,-1.315,1.315,.69],top:[1.11,-1,-.1,1.5,2.02],door:{hinge:-.86,length:1.09},
   voice:['diesel'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0x16181c,0x4a4f57,0xf1f1ec,0xb3262b]},
  {type:'Karvu',make:'Hunnik Karvu',body:'suv',price:4600,line:'Koer mahub, karvad jäävad.',
   drive:{speed:52.8,mass:1540,power:110,pull:.84,drive:'all',grip:1},
   hull:{size:[1.88,4.59],high:1.675},wheels:[.775,-1.315,1.315,.72],door:{hinge:-.92,length:1.14},
   voice:['i4'],lives:['suburb','small','country'],many:3,paints:[0xc3c9cf,0x16181c,0x4a4f57,0xb8ab8c,0x1f2f52]},
  {type:'Kodukaru',make:'Kahju Kodukaru',body:'suv',price:10500,line:'Mahutab pere, talveune ja kelgud.',
   drive:{speed:58.3,mass:1686,power:140,pull:.79,drive:'all',grip:1.05},
   hull:{size:[1.94,4.76],high:1.676},wheels:[.806,-1.395,1.395,.72],lamps:{front:[.69,.89,-2.2]},door:{hinge:-.92,length:1.02},
   voice:['diesel'],lives:['suburb','rich','small','country'],many:3,paints:[0xf1f1ec,0x16181c,0x4a4f57,0xc3c9cf,0x1f2f52]},
  {type:'Spordikott',make:'Kiisu Spordikott',body:'suv',price:7200,line:'Seitse aastat garantiid, üheksa elu.',
   drive:{speed:56.1,mass:1510,power:130,pull:.65,drive:'all',grip:1.05},
   hull:{size:[1.92,4.54],high:1.645},wheels:[.792,-1.335,1.335,.7],top:[1.135,-1.02,-.08,1.5,2.02],lamps:{front:[.67,.93,-2.04]},door:{hinge:-.89,length:1.09},
   voice:['i4'],lives:['suburb','flats','small'],many:3,paints:[0xf1f1ec,0x16181c,0x4a4f57,0xc3c9cf,0xb3262b]},
  {type:'Volaskxl',make:'Volask XL',body:'suv',price:7600,line:'Nagu XXL, aga mahub garaaži.',
   drive:{speed:55.6,mass:1875,power:133,pull:.83,drive:'all',grip:1.03},
   hull:{size:[1.95,4.7],high:1.713},wheels:[.81,-1.387,1.387,.74],top:[1.18,-1.07,-.1,1.5,2.12],door:{hinge:-.94,length:1.07},
   voice:['diesel'],lives:['suburb','rich','small','country'],many:4,paints:[0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf,0x4d3527]},
  {type:'Iksviis',make:'Memm Iks-Viis',body:'suv',price:9800,line:'Kaks parkimiskohta on ka koht.',
   drive:{speed:60,mass:2110,power:173,pull:.89,drive:'all',grip:1.08},
   hull:{size:[1.99,4.91],high:1.766},wheels:[.832,-1.466,1.466,.74],top:[1.22,-1,-.14,1.62,2.2],door:{hinge:-.80,length:1.15},
   voice:['i6'],lives:['centre','suburb','rich'],many:4,paints:[0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf,0x1f2f52]},
  {type:'Tigu',make:'Rahvavagun Tigu',body:'suv',price:5600,line:'Kodu seljas, kiiret pole.',
   drive:{speed:51.7,mass:1590,power:103,pull:.94,drive:'all',grip:1.04},
   hull:{size:[1.87,4.49],high:1.683},wheels:[.769,-1.302,1.302,.69],door:{hinge:-.86,length:1.06},
   voice:['diesel'],lives:['suburb','flats','small','country'],many:3,paints:[0xc3c9cf,0x16181c,0xf1f1ec,0x4a4f57,0x4d3527]},
  {type:'Sahver',make:'Töötu Sahver',body:'suv',price:8400,line:'Kitsas, aga kõike leidub.',
   drive:{speed:47.2,mass:1420,power:90,pull:.88,drive:'front',grip:1.05},
   hull:{size:[1.85,4.42],high:1.555},wheels:[.762,-1.32,1.32,.69],top:[1.06,-1.02,-.12,1.33,1.93],lamps:{front:[.58,.83,-2.08]},door:{hinge:-.88,length:1.05},
   voice:['i4'],lives:['centre','suburb','flats'],many:3,paints:[0xf1f1ec,0x4a4f57,0x16181c,0xc3c9cf,0xb3262b]},
  {type:'Metsavaht',make:'Sobilik Metsavaht',body:'suv',price:4800,line:'Seeneline teab, miks.',
   drive:{speed:51.7,mass:1540,power:108,pull:.84,drive:'all',grip:1.04},
   hull:{size:[1.84,4.62],high:1.7},wheels:[.755,-1.308,1.308,.69],door:{hinge:-.88,length:1.07},
   voice:['diesel'],lives:['suburb','small','country'],many:2,paints:[0xc3c9cf,0x2f4a3c,0x16181c,0x1f2f52,0xf1f1ec]},
  {type:'Turist',make:'Rahvavagun Turist',body:'suv',price:3000,line:'Kõik lapsed, kogu pagas, üks tuju.',
   drive:{speed:55.6,mass:1561,power:103,pull:1.01,drive:'front',grip:1.05},
   hull:{size:[1.85,4.45],high:1.652},wheels:[.762,-1.339,1.339,.63],top:[1.07,-1.29,-.12,1.85,2.12],lamps:{front:[.62,.72,-2.11]},door:{hinge:-.86,length:1.06},
   voice:['diesel'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0x1f2f52,0x16181c,0x4a4f57,0xb3262b]},
  {type:'Kopikas',make:'Higuli Kopikas',body:'saloon',price:1400,line:'Maksab rohkem kui kopika.',
   drive:{speed:39.4,mass:950,power:46,pull:.55,drive:'rear',grip:.72,gears:4},
   hull:{size:[1.67,4.36],high:1.44},wheels:[.67,-1.212,1.212,.58],top:[.94,-.79,-.43,1.09,1.44],lamps:{front:[.655,.705,-1.777],rear:[.51,.695,2.15]},door:{half:.79,hinge:-.676,length:.916,sill:.364,waist:.955,top:1.35,inset:.16},
   voice:['i4'],lives:['flats','small','country'],many:2,paints:[0xf1f1ec,0x7a1f22,0xb8ab8c,0x8fb4cf,0x2f4a3c]},
  {type:'Moskiito',make:'Moskiito 2140',body:'saloon',price:800,line:'Piniseb, aga lendab.',
   drive:{speed:39.4,mass:1080,power:55,pull:.57,drive:'rear',grip:.73,gears:4},
   hull:{size:[1.61,4.48],high:1.48},wheels:[.64,-1.2,1.2,.59],top:[1.02,-.68,-.36,1.06,1.37],lamps:{front:[.575,.704,-1.87],rear:[.48,.8,2.2]},door:{half:.757,hinge:-.585,length:.857,sill:.4,waist:1.035,top:1.38,inset:.16},
   voice:['i4'],lives:['small','country'],many:1,rare:true,paints:[0xb8ab8c,0xc8571f,0xf1f1ec,0x8fb4cf,0x2f4a3c]},
  {type:'Volang',make:'Volang 24',body:'saloon',price:2400,line:'Direktor istub taga.',
   drive:{speed:40.3,mass:1420,power:70,pull:.42,drive:'rear',grip:.72,gears:4},
   hull:{size:[1.86,4.96],high:1.49},wheels:[.765,-1.4,1.4,.64],top:[.96,-.89,-.45,1.1,1.59],lamps:{front:[.715,.722,-2.18],rear:[.78,.795,2.44]},door:{half:.88,hinge:-.79,length:1.03,sill:.37,waist:.965,top:1.4,inset:.18},
   voice:['i4'],lives:['flats','small','country'],many:1,rare:true,paints:[0x16181c,0xf1f1ec,0xb8ab8c,0x8fb4cf,0x7d858c]},
  {type:'Hirv',make:'Volang Hirv',body:'saloon',price:5800,line:'Pulmadeks ja paraadideks.',
   drive:{speed:36.1,mass:1490,power:55,pull:.5,drive:'rear',grip:.68,gears:3},
   hull:{size:[1.86,5.12],high:1.62},wheels:[.765,-1.35,1.35,.68],top:[1,-.8,-.33,1.23,1.56],lamps:{front:[.665,.88,-2.06],rear:[.705,.815,2.47]},door:{half:.877,hinge:-.714,length:.956,sill:.372,waist:1.08,top:1.48,inset:.2},
   voice:['i4'],lives:['centre','small'],many:1,rare:true,paints:[0xe6dcc0,0x16181c,0x8fb4cf,0x9fb39a,0x7d858c]},
  {type:'Saabas',make:'Saabas 968',body:'saloon',doors:2,price:500,line:'Mootor on taga, pagas ees, lootus sees.',
   drive:{speed:33.1,mass:840,power:30,pull:.45,drive:'rear',grip:.67,gears:4},
   hull:{size:[1.63,3.98],high:1.4},wheels:[.65,-1.08,1.08,.58],top:[.9,-.76,-.4,1.17,1.43],lamps:{front:[.64,.672,-1.68],rear:[.58,.65,1.95]},door:{half:.768,hinge:-.62,length:.935,sill:.36,waist:.905,top:1.31,inset:.16},
   voice:['i4'],lives:['small','country'],many:1,rare:true,paints:[0xc8571f,0xf1f1ec,0x8fb4cf,0xb8ab8c,0xe3b62a]},
  {type:'Nirvana',make:'Higuli Nirvana',body:'suv',doors:2,price:2200,line:'Rahu leiab ka porist.',
   drive:{speed:36.7,mass:1150,power:57,pull:.37,drive:'all',grip:.8,gears:4},
   hull:{size:[1.74,3.84],high:1.64},wheels:[.705,-1.1,1.1,.69],top:[1.05,-.77,-.4,1.56,1.8],lamps:{front:[.608,.75,-1.73],rear:[.56,.79,1.85]},door:{half:.808,hinge:-.655,length:1.055,sill:.47,waist:1.045,top:1.49,inset:.17},
   voice:['i4'],lives:['small','country'],many:2,paints:[0xf1f1ec,0x7a1f22,0x2f4a3c,0xb8ab8c,0x1f2f52]},
  {type:'Peitel',make:'Higuli Peitel',body:'hatch',price:950,line:'Terav nurk igas ilmas.',
   drive:{speed:43.1,mass:945,power:51,pull:.79,drive:'front',grip:.78},
   hull:{size:[1.71,4.07],high:1.402},wheels:[.69,-1.23,1.23,.56],top:[.93,-.9,-.17,1.13,1.75],lamps:{front:[.54,.658,-1.93],rear:[.39,.69,1.91]},door:{half:.802,hinge:-.8,length:1.075,sill:.33,waist:.895,top:1.31,inset:.2},
   voice:['i4'],lives:['flats','small','country'],many:1,paints:[0x7a1f22,0xf1f1ec,0x1f2f52,0x2f4a3c,0xc3c9cf]},
  {type:'Tammepakk',make:'Merisiga Tammepakk',body:'saloon',price:3800,line:'Miljon kilomeetrit on sissesõit.',
   drive:{speed:48.6,mass:1390,power:67,pull:.76,drive:'rear',grip:.84},
   hull:{size:[1.8,5],high:1.446},wheels:[.735,-1.4,1.4,.63],top:[.95,-.94,-.25,1.1,1.7],lamps:{front:[.55,.642,-2.08],rear:[.68,.68,2.46]},door:{half:.85,hinge:-.8,length:1.08,sill:.33,waist:.93,top:1.345,inset:.22},
   voice:['diesel'],lives:['suburb','flats','small','country'],many:2,paints:[0x16181c,0x1f2f52,0xc3c9cf,0xf1f1ec,0x7a1f22]},
  {type:'Kroket',make:'Rahvavagun Kroket',body:'hatch',price:1000,line:'Minigolfi vanaisa.',
   drive:{speed:46.4,mass:890,power:55,pull:.82,drive:'front',grip:.82,gears:4},
   hull:{size:[1.73,4.04],high:1.415},wheels:[.698,-1.238,1.238,.58],top:[.93,-.9,-.25,1.43,1.8],lamps:{front:[.632,.67,-1.95],rear:[.68,.66,1.89]},door:{half:.81,hinge:-.79,length:1.035,sill:.325,waist:.905,top:1.31,inset:.21},
   voice:['i4'],lives:['flats','small','country'],many:2,paints:[0xb3262b,0xf1f1ec,0x1f2f52,0xc3c9cf,0x2f4a3c]},
  {type:'Sajaline',make:'Õudi Sajaline',body:'saloon',price:1600,line:'Sada muret, sada rõõmu.',
   drive:{speed:54.2,mass:1425,power:85,pull:1.06,drive:'front',grip:.87},
   hull:{size:[1.84,5],high:1.43},wheels:[.753,-1.343,1.343,.63],top:[1,-1,-.23,1.15,1.84],lamps:{front:[.52,.65,-2.15],rear:[.51,.71,2.42]},door:{half:.87,hinge:-.8,length:1.08,sill:.33,waist:.92,top:1.33,inset:.23},
   voice:['diesel'],lives:['flats','small','country'],many:2,paints:[0x7a1f22,0x1f2f52,0xc3c9cf,0x2f4a3c,0x16181c]},
  {type:'Leht',make:'Nisujahu Leht',body:'hatch',price:4000,line:'Roheline isegi siis, kui on valge.',
   drive:{speed:40.3,mass:1521,power:80,pull:.76,motor:12.5,drive:'front',grip:1.02},
   hull:{size:[1.83,4.5],high:1.55},wheels:[.75,-1.35,1.35,.63],top:[1.03,-1.24,-.14,1.68,2.12],door:{hinge:-.92,length:1.16},lamps:{front:[.719,.792,-2.14],rear:[.719,.95,2.06]},
   voice:['electric'],lives:['centre','suburb','flats'],many:2,paints:[0xf1f1ec,0x8fb4cf,0xc3c9cf,0x16181c,0xb3262b]},
  {type:'Muna',make:'Mitusada Muna',body:'hatch',price:2000,line:'Vallavalitsus armastas seda.',
   drive:{speed:36.1,mass:1110,power:49,pull:.6,motor:12,drive:'rear',grip:.91},
   hull:{size:[1.54,3.54],high:1.61},wheels:[.603,-1.275,1.275,.6],top:[1.05,-1.3,-.55,1.25,1.62],lamps:{front:[.52,.74,-1.6],rear:[.56,.95,1.67]},door:{hinge:-.85,length:1.03},
   voice:['electric'],lives:['suburb','small'],many:2,paints:[0xf1f1ec,0xc3c9cf,0x16181c,0xb3262b]},
  {type:'Tossutay',make:'Tossuta Mudel Üü',body:'suv',price:14000,line:'Mudel 3 on nüüd suurem.',
   drive:{speed:60.3,mass:2000,power:378,pull:.52,motor:19.5,drive:'all',grip:1.12},
   hull:{size:[1.98,4.81],high:1.624},wheels:[.826,-1.445,1.445,.71],top:[.98,-1.2,-.1,1.48,2.2],door:{hinge:-.93,length:1.2},lamps:{front:[.71,.81,-2.04],rear:[.743,1.002,2.41]},
   voice:['electric'],lives:['centre','suburb','rich'],many:3,paints:[0xf1f1ec,0x16181c,0x4a4f57,0x2b4f8c,0xb3262b]},
  {type:'Idee',make:'Rahvavagun Idee 4',body:'suv',price:12000,line:'Kolm eelmist ununesid.',
   drive:{speed:44.4,mass:2110,power:150,pull:.78,motor:14,drive:'rear',grip:1},
   hull:{size:[1.91,4.64],high:1.634},wheels:[.791,-1.385,1.385,.74],lamps:{front:[.61,.796,-2.127],rear:[.756,.99,2.3]},door:{hinge:-.86,length:1.13},
   voice:['electric'],lives:['centre','suburb','rich'],many:2,paints:[0xf1f1ec,0x4a4f57,0x16181c,0xc3c9cf,0x2b4f8c]},
  {type:'Taigen',make:'Põrsas Taigen',body:'saloon',price:26000,line:'Kerkib ise, ilma pärmita.',
   drive:{speed:69.4,mass:2140,power:390,pull:.78,motor:20,drive:'all',grip:1.09},
   hull:{size:[2.03,5.02],high:1.379},wheels:[.848,-1.45,1.45,.73],top:[.78,-1.13,-.1,1.15,2.2],lamps:{front:[.71,.662,-2.22],rear:[.79,.826,2.49]},door:{hinge:-.89,length:1.13},
   voice:['electric'],lives:['centre','rich'],many:1,rare:true,paints:[0xf1f1ec,0x16181c,0x4a4f57,0x1f2f52,0x2b4f8c]},
  {type:'Mikser',make:'Mastaap Mikser',body:'coupe',price:4400,line:'Kaks kohta, null pagasit, palju naeru.',
   drive:{speed:57.8,mass:1065,power:107,pull:.7,drive:'rear',grip:1.03},
   hull:{size:[1.74,4.04],high:1.225},wheels:[.705,-1.133,1.133,.58],lamps:{front:[.5,.608,-1.775],rear:[.6,.64,1.94]},
   voice:['i4'],lives:['centre','suburb','rich'],many:1,rare:true,paints:[0xb3262b,0x1f2f52,0xc3c9cf,0x2f4a3c,0x16181c]},
  {type:'Mustikas',make:'Vorst Mustikas',body:'coupe',price:13000,line:'Kõlab nagu äike metsa all.',
   drive:{speed:69.4,mass:1720,power:310,pull:.94,drive:'rear',grip:1.09},
   hull:{size:[1.98,4.84],high:1.381},wheels:[.823,-1.36,1.36,.69],lamps:{front:[.6,.676,-2.317],rear:[.71,.78,2.38]},
   voice:['v8'],lives:['centre','rich'],many:1,rare:true,paints:[0xb3262b,0x16181c,0xe3b62a,0xf1f1ec,0x1f2f52]},
  {type:'Essklaas',make:'Merisiga Ess-klaas',body:'saloon',price:18000,line:'Minister sõidab taga.',
   drive:{speed:69.4,mass:1920,power:190,pull:.96,drive:'rear',grip:1.07},
   hull:{size:[1.96,5.18],high:1.496},wheels:[.815,-1.518,1.518,.7],lamps:{front:[.561,.677,-2.45],rear:[.775,.8,2.57]},door:{hinge:-.93,length:1.26},
   voice:['i6'],lives:['centre','rich'],many:1,paints:[0x16181c,0x4a4f57,0xc3c9cf,0x1f2f52,0xf1f1ec]},
  {type:'Relaks',make:'Luksus Relaks',body:'suv',price:10000,line:'Vaikus on lisavarustus, mis töötab.',
   drive:{speed:55.6,mass:2155,power:220,pull:.66,drive:'all',grip:1.02},
   hull:{size:[1.95,4.83],high:1.685},wheels:[.807,-1.37,1.37,.74],door:{hinge:-.89,length:1.2},
   voice:['i6'],lives:['centre','suburb','rich'],many:2,paints:[0xf1f1ec,0x16181c,0xc3c9cf,0xb8ab8c,0x4a4f57]},
  {type:'Kuubik',make:'Merisiga Kuubik',body:'suv',price:30000,line:'Aerodünaamika on arvamus.',
   drive:{speed:61.1,mass:2560,power:430,pull:.87,drive:'all',grip:1.1},
   hull:{size:[2.04,4.94],high:1.969},wheels:[.835,-1.445,1.445,.78],top:[1.23,-1,-.6,2.12,2.24],lamps:{front:[.64,.945,-2.145],rear:[.66,.585,2.311]},door:{hinge:-.78,length:1.06},
   voice:['v8'],lives:['centre','rich'],many:1,rare:true,paints:[0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf,0x5b6040]},
]

const to=(v,n=2)=>+v.toFixed(n),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// The outline of the top by the kind of body: the foot of the windscreen as a share of the length, how far behind it the roof
// begins, and the end of the roof and the foot of the rear window as shares again.
const outlines={saloon:[-.18,.68,.22,.37],estate:[-.19,.67,.41,.47],hatch:[-.21,.68,.34,.42],suv:[-.2,.7,.41,.48],coupe:[-.13,.55,.15,.4],pickup:[-.19,.64,.185,.2]}
// The engines a row may leave to its numbers: the pitches of sound.js and how loud. The voice is that of the same kind.
const engines={
  i4:{wave:'sawtooth',twin:.5,idle:44,top:150,cutoff:650,quiet:.08,loud:.2},
  i6:{wave:'sawtooth',twin:1.01,idle:43,top:205,cutoff:1040,quiet:.08,loud:.21},
  v8:{wave:'sawtooth',twin:1.01,idle:52,top:250,cutoff:1450,quiet:.09,loud:.23},
  diesel:{wave:'sawtooth',twin:.5,idle:37,top:128,cutoff:520,quiet:.09,loud:.21},
  electric:{wave:'triangle',twin:1.005,idle:90,top:320,cutoff:900,q:.7,quiet:.014,loud:.075,electric:1}
}
// Where a car lives and how many there are, by its body and price.
const homes={pickup:['small','country'],coupe:['centre','rich'],suv:['suburb','rich','country'],estate:['suburb','small','country'],hatch:['centre','suburb','flats'],saloon:['suburb','flats','small']}
const livesOf=({body,price=5000})=>price>9000?['centre','suburb','rich']:price<1500?['flats','small','country']:homes[body]||homes.saloon
const common=[0xf1f1ec,0xc3c9cf,0x3a3f47,0x16181c,0x23406b,0xb3262b] // white, silver, grey, black, blue, red
// Own numbers win; a row that has all of them keeps its very object.
const fill=(own,most)=>own&&Object.keys(most).every(k=>own[k]!==undefined)?own:{...most,...own}
// A row with everything the tables ask for. The formulas are lines through the cars that were measured one by one.
export function complete(row){
  const [w,l]=row.hull.size,high=row.hull.high,[track,front,rear,tyre,roof=to(high+.015,3)]=row.wheels,d=row.drive,tall=high-1.445
  const [g0,rake,r1,g1]=outlines[row.body]||outlines.saloon,doors=row.doors||(row.body==='coupe'?2:4),street=row.street!==false
  const pull=d.power/d.mass,r=to(w/2+.02),grip=d.grip??to(clamp(.86+1.3*pull,.82,1.3)),cg=d.cg??to(clamp(.5+1.1*tall,.4,.95)),rears=doors>2&&(d.wheelbase??rear-front)>2.2
  const drive=fill(d,{speed:to(clamp(9.3*d.power**.37*(1-.3*Math.max(0,tall)),12,row.body==='coupe'?90:69.4),1),r,length:to(l/2-(d.r??r)-.06),wheelbase:to(rear-front),lock:35,mass:d.mass,power:d.power,cg,
    front:d.drive==='front'?.58:d.drive==='rear'?.5:.54,grip,drive:d.drive,pull:d.motor?.7:.85,gears:d.motor?1:d.power<=120?5:6,brake:to(10.6*grip,1),label:'Sõida '+(row.with||'autoga')})
  const top=row.top||[to(high*.69),to(g0*l),to(g0*l+rake),to(r1*l),to(g1*l)],low=top[0]-.04
  const lamps=fill(row.lamps,{front:[to(w*.355),to(high*.5),to(.22-l/2)],rear:[to(w*.38),to(high*.58),to(l/2-.08)]})
  const kind=row.voice?.[0]||(d.motor?'electric':d.power>300?'v8':d.power>190?'i6':row.body==='suv'||row.body==='pickup'?'diesel':'i4')
  const value=row.price?.6*(row.price/900)**.42:1+(d.power-100)/250
  return {...row,file:row.file||row.type.toLowerCase()+'.glb',doors,street,drive,top,lamps,wheels:row.wheels.length>4?row.wheels:[track,front,rear,tyre,roof],
    hull:fill(row.hull,{name:row.make,holds:Math.round(d.mass/45),size:row.hull.size,high}),
    square:row.square||(row.round||!street?undefined:[to(lamps.front[0]-.05),lamps.front[1],to(.05-lamps.front[2]),.42,.13]),
    door:fill(row.door,{half:to(w/2-.04,3),hinge:to(top[1]+.07,3),length:to(l*(doors>2?.215:.28),3),sill:to(high*.205,3),waist:to(low,3),top:to(high-.085,3),inset:.27}),
    seats:fill(row.seats,{seats:[[to(w*.226),-.05],...(rears?[[to(-w*.226),.82],[to(w*.226),.82]]:[])],y:to(.85*tall-.18),scale:to(clamp(.8+.15*tall,.72,.86)),side:to(w/2+.57),back:to(l/2+.42)}),
    voice:row.voice||[kind],sound:fill(row.sound,{...(engines[kind]||engines.i4),gears:drive.gears}),
    roll:row.roll??to(clamp(1+(d.mass-1400)/3500,.7,1.25)),soft:row.soft??to(clamp(1+1.4*(drive.cg-.55)-2*(drive.grip-1),.6,1.4)),worth:row.worth??to(clamp(value,.6,3),1),
    share:row.share??(!street||row.price>40000?0:row.price>9000?.2:.3),paints:street?row.paints||common:undefined,
    ...(street&&!row.exotic&&{lives:row.lives||livesOf(row),many:row.many||(row.price>20000?1:row.price>9000?2:3)})}
}
export const cars=rows.map(complete)
export const carTypes=cars.map(c=>c.type)
// {type: pick(row)} of all cars in their order; one for which pick gives undefined is left out.
export const table=pick=>Object.fromEntries(cars.map(c=>[c.type,pick(c)]).filter(([,v])=>v!==undefined))
