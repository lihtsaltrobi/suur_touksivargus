// B2126: the 50 cars chosen to be modelled next (B2128 to B2132, ten each), the real car each stands for and what the game makes of it.
// Nothing of the game reads this file: a car is in the game when its model is there and its row stands in public/car-types.js. It stays
// here then too: tools/car-stats.mjs takes the real numbers from here.
//   node docs/car-list.mjs          writes docs/car-list.md
//   node docs/car-list.mjs Passaat  prints the row of one car, to be pasted into car-types.js (tools/check-cars.mjs --measure
//                                   gives the exact wheels and lamps when the .glb is ready)
// size    of the real car: length, width without mirrors, height, wheelbase in mm; kg empty; kw; to100 in s; kmh; stop from 100 km/h
//         in m; boot in l
// guess   what no source was opened for: from general knowledge, to be checked by who models it. tyre and stop are so for all of them:
//         tyre is a usual size of the model, stop is typical for its class and age
// lives, many, rare   where it is seen and how often, as the rows of B2127 have them; why: the numbers behind it, or "judged"
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

export const tickets={B2128:'Ordinary family and small cars',B2129:'SUVs, crossovers and people carriers',B2130:'Old boxes and classics',B2131:'Electric, sports and luxury',B2132:'Vans, off-roaders, rarities and what was missing'}
export const colours={valge:0xf1f1ec,kreem:0xe6dcc0,hõbe:0xc3c9cf,hall:0x7d858c,tumehall:0x4a4f57,must:0x16181c,beež:0xb8ab8c,pruun:0x4d3527,tumesinine:0x1f2f52,sinine:0x2b4f8c,helesinine:0x8fb4cf,erksinine:0x1f5fd6,
  punane:0xb3262b,veinipunane:0x5a1626,kirsipunane:0x7a1f22,roheline:0x2f4a3c,oliiv:0x5b6040,heleroheline:0x9fb39a,oranž:0xc8571f,kollane:0xe3b62a,liiv:0xc7b58c}
const A=id=>'https://www.auto-data.net/en/compare?carId1='+id
export const list=[
  {type:'Passaat',ticket:'B2128',make:'Rahvavagun Passaat',body:'estate',price:5200,line:'Tuul on alati tagant.',
   model:'VW Passat B7 Variant 2.0 TDI 140',years:'2010-2014',size:[4771,1820,1516,2712],kg:1526,kw:103,drive:'front',to100:10,kmh:210,stop:38,energy:'diesel 2.0',seats:5,boot:603,tyre:'215/55R16',
   lives:['suburb','flats','small','country'],many:5,why:'302 changed owner in April 2026, third of all',paints:['must','hõbe','tumehall','valge','tumesinine'],from:[A(16840),'https://cararac.com/spec/volkswagen/passat/estate-2011/']},
  {type:'Kolmene',ticket:'B2128',make:'Memm Kolmene',body:'saloon',price:5000,line:'Parkimiskoht pole kohustuslik.',
   model:'BMW 3 E90 320d 177',years:'2007-2011',size:[4531,1817,1418,2760],kg:1430,kw:130,drive:'rear',to100:7.9,kmh:230,stop:37,energy:'diesel 2.0',seats:5,boot:460,tyre:'205/55R16',
   lives:['centre','suburb','flats','small','country'],many:5,why:'349 changed owner in April 2026, first of all',paints:['must','hõbe','tumehall','tumesinine','valge'],from:[A(27741)]},
  {type:'Korall',ticket:'B2128',make:'Töötu Korall',body:'estate',price:12800,line:'Naaber ostis ka.',
   model:'Toyota Corolla E210 Touring 1.8 Hybrid',years:'2019-',size:[4650,1790,1435,2700],kg:1360,kw:90,drive:'front',to100:11.1,kmh:180,stop:37,energy:'petrol 1.8 hybrid',seats:5,boot:596,tyre:'205/55R16',
   lives:['centre','suburb','flats','small'],many:5,why:'the most sold new car of 2025 (775); 161 used in April 2026',paints:['valge','hõbe','tumehall','must','punane'],from:[A(34626),'https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/220123M-Corolla-Tech-Spec.pdf']},
  {type:'Nelik',ticket:'B2128',make:'Õudi Nelik',body:'estate',price:5400,line:'Liising on ka sõit.',
   model:'Audi A4 B8 Avant 2.0 TDI 143',years:'2008-2015',size:[4703,1826,1436,2808],kg:1525,kw:105,drive:'front',to100:9.7,kmh:208,stop:37,energy:'diesel 2.0',seats:5,boot:490,tyre:'225/55R16',
   lives:['suburb','flats','small','country'],many:4,why:'147 of the A4 changed owner in April 2026',paints:['must','hõbe','tumehall','valge','tumesinine'],from:[A(4330),'https://cararac.com/spec/audi/a4/avant-2008/']},
  {type:'Fookus',ticket:'B2128',make:'Vorst Fookus',body:'hatch',price:1700,line:'Terav, vahel ka rooste.',
   model:'Ford Focus II 1.6 100',years:'2004-2011',size:[4342,1840,1497,2640],kg:1242,kw:74,drive:'front',to100:11.9,kmh:180,stop:39,energy:'petrol 1.6',seats:5,boot:385,tyre:'205/55R16',
   lives:['suburb','flats','small','country'],many:4,why:'Ford is eighth of the makes in the used trade, second in the register of 2009',paints:['hõbe','sinine','tumehall','must','punane'],from:[A(7315),'https://cararac.com/spec/ford/focus/hatchback-2005/']},
  {type:'Eeklaas',ticket:'B2128',make:'Merisiga E-klaas',body:'saloon',price:8200,line:'Taksojuhi soovitab.',
   model:'Mercedes-Benz E W212 E 220 CDI',years:'2009-2016',size:[4868,1854,1470,2874],kg:1660,kw:125,drive:'rear',to100:8.7,kmh:227,stop:37,energy:'diesel 2.1',seats:5,boot:540,tyre:'225/55R16',
   lives:['centre','suburb','rich','small'],many:4,why:'122 of the E class changed owner in April 2026',paints:['must','hõbe','tumehall','valge','tumesinine'],from:[A(23862),'https://www.carsguide.com.au/mercedes-benz/e-class/e220/car-dimensions/2011']},
  {type:'Aster',ticket:'B2128',make:'Opaal Aster',body:'hatch',price:1500,line:'Õitseb ka talvel.',
   model:'Opel Astra H 1.6 105',years:'2004-2010',size:[4249,1753,1467,2614],kg:1165,kw:77,drive:'front',to100:12.3,kmh:185,stop:39,energy:'petrol 1.6',seats:5,boot:380,tyre:'195/65R15',
   lives:['suburb','flats','small','country'],many:3,why:'Opel was fourth of the makes in the register of 2009 (46 469)',paints:['hõbe','sinine','must','punane','tumehall'],from:[A(2349),'https://cararac.com/history/opel/astra/astra-gtc-hatchback.html']},
  {type:'Tsivilist',ticket:'B2128',make:'Hunnik Tsivilist',body:'hatch',price:2700,line:'Kosmoselaev viie uksega.',
   model:'Honda Civic VIII 5D 1.8 140',years:'2006-2011',size:[4250,1760,1460,2635],kg:1250,kw:103,drive:'front',to100:8.9,kmh:207,stop:38,energy:'petrol 1.8',seats:5,boot:455,tyre:'205/55R16',
   lives:['suburb','flats','small'],many:3,why:'21 053 Hondas in the register of 2009',paints:['hõbe','must','tumehall','punane','sinine'],from:[A(12218),'https://cararac.com/spec/honda/civic/hatchback-2006/']},
  {type:'Avarii',ticket:'B2128',make:'Töötu Avarii',body:'saloon',price:2300,line:'Kindlustus maksab rohkem kui auto.',
   model:'Toyota Avensis II T25 1.8',years:'2003-2008',size:[4630,1760,1480,2700],kg:1270,kw:95,drive:'front',to100:10.3,kmh:200,stop:39,energy:'petrol 1.8',seats:5,boot:520,tyre:'205/55R16',
   lives:['suburb','flats','small','country'],many:4,why:'Toyota is third of the makes in the used trade (721 in April 2026)',paints:['hõbe','beež','tumesinine','must','kirsipunane'],from:['https://www.auto-data.net/en/toyota-avensis-ii-1.8-vvt-i-129hp-3581']},
  {type:'Kliid',ticket:'B2128',make:'Rentnik Kliid',body:'hatch',price:3600,line:'Võtab vähe, annab vähe.',
   model:'Renault Clio IV 0.9 TCe 90',years:'2012-2019',size:[4062,1731,1448,2589],kg:1009,kw:66,drive:'front',to100:12.2,kmh:182,stop:38,energy:'petrol 0.9',seats:5,boot:300,tyre:'185/65R15',
   lives:['centre','suburb','flats'],many:3,why:'among the five most sold new cars of 2019; Renault was third of the makes in 2025 (1204)',paints:['punane','valge','must','tumehall','helesinine'],from:[A(17449)]},

  {type:'Kaskaad',ticket:'B2129',make:'Nisujahu Kaskaad',body:'suv',price:4200,line:'Linnamaastur ehk kõrgem kõnnitee.',
   model:'Nissan Qashqai J10 2.0 dCi 4x4',years:'2007-2013',size:[4330,1780,1615,2630],kg:1493,kw:110,drive:'all',to100:10.5,kmh:192,stop:39,energy:'diesel 2.0',seats:5,boot:410,tyre:'215/65R16',
   lives:['suburb','flats','small'],many:3,why:'judged; 21 076 Nissans in the register of 2009',paints:['hõbe','must','tumehall','valge','punane'],from:['https://www.auto-data.net/de/nissan-qashqai-i-j10-2.0-dci-150hp-4x4-30016','https://www.encycarpedia.com/us/nissan/10-qashqai-2-0-dci-4x4-suv']},
  {type:'Karvu',ticket:'B2129',make:'Hunnik Karvu',body:'suv',price:4600,line:'Koer mahub, karvad jäävad.',
   model:'Honda CR-V III 2.0 AWD',years:'2007-2012',size:[4530,1820,1675,2630],kg:1540,kw:110,drive:'all',to100:10.2,kmh:190,stop:40,energy:'petrol 2.0',seats:5,boot:524,tyre:'225/65R17',
   lives:['suburb','small','country'],many:3,why:'judged; 21 053 Hondas in the register of 2009',paints:['hõbe','must','tumehall','beež','tumesinine'],from:[A(12335),'https://www.encycarpedia.com/honda/07-cr-v-2-0i-vtec-suv']},
  {type:'Kodukaru',ticket:'B2129',make:'Kahju Kodukaru',body:'suv',price:10500,line:'Mahutab pere, talveune ja kelgud.',
   model:'Škoda Kodiaq I 2.0 TDI 190 4x4',years:'2016-2023',size:[4697,1882,1676,2791],kg:1686,kw:140,drive:'all',to100:8.6,kmh:210,stop:38,energy:'diesel 2.0',seats:7,boot:650,tyre:'235/55R18',
   lives:['suburb','rich','small','country'],many:3,why:'1679 new ones in 2024, second of all; 526 in 2025',paints:['valge','must','tumehall','hõbe','tumesinine'],from:[A(25895),'https://www.carsguide.com.au/skoda/kodiaq/car-dimensions/2017']},
  {type:'Spordikott',ticket:'B2129',make:'Kiisu Spordikott',body:'suv',price:7200,line:'Seitse aastat garantiid, üheksa elu.',
   model:'Kia Sportage IV 1.6 T-GDI AWD',years:'2016-2021',size:[4480,1855,1645,2670],kg:1510,kw:130,drive:'all',to100:9.5,kmh:202,stop:38,energy:'petrol 1.6 turbo',seats:5,boot:491,tyre:'225/60R17',
   lives:['suburb','flats','small'],many:3,why:'69 up to ten years old changed owner in April 2026',paints:['valge','must','tumehall','hõbe','punane'],from:[A(22725),'https://www.encycarpedia.com/us/kia/18-sportage-1-6-t-gdi-awd-suv']},
  {type:'Volaskxl',ticket:'B2129',make:'Volask XL',body:'suv',price:7600,line:'Nagu XXL, aga mahub garaaži.',
   model:'Volvo XC60 I D4 AWD',years:'2008-2017',size:[4644,1891,1713,2774],kg:1875,kw:133,drive:'all',to100:9.8,kmh:200,stop:39,energy:'diesel 2.4',seats:5,boot:490,tyre:'235/60R18',
   lives:['suburb','rich','small','country'],many:4,why:'the most brought in from abroad in April 2026',paints:['must','valge','tumehall','hõbe','pruun'],from:['https://www.auto-data.net/en/volvo-xc60-i-2013-facelift-2.4-d4-181hp-awd-21798','https://www.carsguide.com.au/volvo/xc60/car-dimensions/2010']},
  {type:'Iksviis',ticket:'B2129',make:'Memm Iks-Viis',body:'suv',price:9800,line:'Kaks parkimiskohta on ka koht.',
   model:'BMW X5 E70 xDrive30d',years:'2007-2013',size:[4854,1933,1766,2933],kg:2110,kw:173,drive:'all',to100:8.1,kmh:216,stop:38,energy:'diesel 3.0',seats:5,boot:620,tyre:'255/55R18',
   lives:['centre','suburb','rich'],many:4,why:'119 changed owner in April 2026',paints:['must','valge','tumehall','hõbe','tumesinine'],from:[A(9772),'https://en.wikipedia.org/wiki/BMW_X5_(E70)']},
  {type:'Tigu',ticket:'B2129',make:'Rahvavagun Tigu',body:'suv',price:5600,line:'Kodu seljas, kiiret pole.',
   model:'VW Tiguan I 2.0 TDI 4Motion',years:'2007-2015',size:[4427,1809,1683,2604],kg:1590,kw:103,drive:'all',to100:10.4,kmh:186,stop:39,energy:'diesel 2.0',seats:5,boot:470,tyre:'215/65R16',
   lives:['suburb','flats','small','country'],many:3,why:'eleventh of the new cars of 2019 (the next generation)',paints:['hõbe','must','valge','tumehall','pruun'],from:['https://www.auto-data.net/ro/volkswagen-tiguan-i-2.0-tdi-140hp-4motion-8378','https://www.carsguide.com.au/volkswagen/tiguan/car-dimensions/2008']},
  {type:'Sahver',ticket:'B2129',make:'Töötu Sahver',body:'suv',price:8400,line:'Kitsas, aga kõike leidub.',
   model:'Toyota C-HR I 1.8 Hybrid',years:'2016-2023',size:[4360,1795,1555,2640],kg:1420,kw:90,drive:'front',to100:11,kmh:170,stop:37,energy:'petrol 1.8 hybrid',seats:5,boot:377,tyre:'215/60R17',
   lives:['centre','suburb','flats'],many:3,why:'62 up to ten years old changed owner in April 2026',paints:['valge','tumehall','must','hõbe','punane'],from:['https://www.auto-data.net/en/x-26895','https://www.parkers.co.uk/toyota/c-hr/suv-2017/excel-18-vvt-i-hybrid-122hp-auto-5d/specs/']},
  {type:'Metsavaht',ticket:'B2129',make:'Sobilik Metsavaht',body:'suv',price:4800,line:'Seeneline teab, miks.',
   model:'Subaru Forester III 2.0D',years:'2008-2013',size:[4560,1780,1700,2615],kg:1540,kw:108,drive:'all',to100:10.3,kmh:186,stop:39,energy:'diesel 2.0',seats:5,boot:450,tyre:'215/65R16',
   lives:['suburb','small','country'],many:2,why:'judged; the Outback of the same make was fifteenth of the new cars of 2019',paints:['hõbe','roheline','must','tumesinine','valge'],from:[A(17917),'https://subarumedia.co.uk/models/archive-forester-2008-2011']},
  {type:'Turist',ticket:'B2129',make:'Rahvavagun Turist',body:'suv',price:3000,line:'Kõik lapsed, kogu pagas, üks tuju.',
   model:'VW Touran I 2.0 TDI',years:'2003-2010',size:[4391,1794,1652,2678],kg:1561,kw:103,drive:'front',to100:10.2,kmh:200,stop:39,energy:'diesel 2.0',seats:7,boot:695,tyre:'205/55R16',top:[1.07,-1.35,-.55,1.85,2.12],
   lives:['suburb','flats','small'],many:3,why:'judged; VW is second of the makes in the used trade (877 in April 2026)',paints:['hõbe','tumesinine','must','tumehall','punane'],from:['https://auto-data.net/en/volkswagen-touran-i-2.0-tdi-140hp-44603','https://www.cars-data.com/en/volkswagen-touran-1-9-tdi-105hp-highline-specs/53710']},

  {type:'Kopikas',ticket:'B2130',make:'Higuli Kopikas',body:'saloon',price:1400,line:'Maksab rohkem kui kopika.',
   model:'VAZ-2101 1.2',years:'1970-1988',size:[4073,1611,1440,2424],kg:950,kw:46,drive:'rear',gears:4,to100:21,kmh:142,stop:49,energy:'petrol 1.2',seats:5,boot:325,tyre:'155/80R13',guess:'width height boot',
   lives:['flats','small','country'],many:2,why:'23 260 VAZ in the register of 2009, 19 206 of them from before 1990',paints:['valge','kirsipunane','beež','helesinine','roheline'],from:['https://en.wikipedia.org/wiki/VAZ-2101','https://autodata1.com/en/car/vaz/2101/2101-12-62-hp']},
  {type:'Moskiito',ticket:'B2130',make:'Moskiito 2140',body:'saloon',price:800,line:'Piniseb, aga lendab.',
   model:'Moskvitš 2140 1.5',years:'1976-1988',size:[4250,1550,1480,2400],kg:1080,kw:55,drive:'rear',gears:4,to100:19,kmh:142,stop:50,energy:'petrol 1.5',seats:5,boot:380,tyre:'165/80R13',guess:'wheelbase boot',
   lives:['small','country'],many:1,rare:true,why:'judged; 13 of the make were registered in 2024',paints:['beež','oranž','valge','helesinine','roheline'],from:['https://auto-data.net/en/moskvich-2140-1.5-75hp-15860']},
  {type:'Volang',ticket:'B2130',make:'Volang 24',body:'saloon',price:2400,line:'Direktor istub taga.',
   model:'GAZ-24 Volga',years:'1970-1985',size:[4735,1800,1490,2800],kg:1420,kw:70,drive:'rear',gears:4,to100:22.5,kmh:145,stop:50,energy:'petrol 2.4',seats:5,boot:500,tyre:'205/70R14',guess:'height wheelbase mass to100 boot',
   lives:['flats','small','country'],many:1,rare:true,why:'judged: an enthusiast\'s car now',paints:['must','valge','beež','helesinine','hall'],from:['https://en.wikipedia.org/wiki/GAZ-24','https://www.ultimatespecs.com/car-specs/GAZ/19986/GAZ-Volga-24.html']},
  {type:'Hirv',ticket:'B2130',make:'Volang Hirv',body:'saloon',price:5800,line:'Pulmadeks ja paraadideks.',
   model:'GAZ-21 Volga',years:'1956-1970',size:[4810,1800,1620,2700],kg:1490,kw:55,drive:'rear',gears:3,to100:32,kmh:130,stop:54,energy:'petrol 2.4',seats:5,boot:400,tyre:'185/80R15',guess:'width height to100 boot',
   lives:['centre','small'],many:1,rare:true,why:'judged: weddings and summer days',paints:['kreem','must','helesinine','heleroheline','hall'],from:['https://en.wikipedia.org/wiki/GAZ-21','https://cararac.com/spec/gaz/21/']},
  {type:'Saabas',ticket:'B2130',make:'Saabas 968',body:'saloon',doors:2,price:500,line:'Mootor on taga, pagas ees, lootus sees.',
   model:'ZAZ-968M',years:'1979-1994',size:[3765,1570,1400,2160],kg:840,kw:30,drive:'rear',gears:4,to100:32,kmh:119,stop:52,energy:'petrol 1.2',seats:4,boot:200,tyre:'155/80R13',guess:'width height wheelbase boot',
   lives:['small','country'],many:1,rare:true,why:'judged: nearly gone, but everybody knows it',paints:['oranž','valge','helesinine','beež','kollane'],from:['https://www.auto-data.net/en/zaz-968m-1.2-v4-42hp-13958']},
  {type:'Nirvana',ticket:'B2130',make:'Higuli Nirvana',body:'suv',doors:2,price:2200,line:'Rahu leiab ka porist.',
   model:'VAZ-2121 Niva 1.6',years:'1977-',size:[3720,1680,1640,2200],kg:1150,kw:57,drive:'all',gears:4,to100:23,kmh:132,stop:48,energy:'petrol 1.6',seats:4,boot:265,tyre:'175/80R16',guess:'height',
   lives:['small','country'],many:2,why:'VAZ was the ninth make of the register of 2009',paints:['valge','kirsipunane','roheline','beež','tumesinine'],from:['https://www.auto-data.net/en/lada-niva-3-door-1.6-78hp-4x4-43354']},
  {type:'Peitel',ticket:'B2130',make:'Higuli Peitel',body:'hatch',price:950,line:'Terav nurk igas ilmas.',
   model:'VAZ-2109 1.5',years:'1987-2004',size:[4006,1650,1402,2460],kg:945,kw:51,drive:'front',to100:14,kmh:155,stop:46,energy:'petrol 1.5',seats:5,boot:270,tyre:'165/70R13',guess:'length height wheelbase boot',
   lives:['flats','small','country'],many:1,why:'VAZ was the ninth make of the register of 2009',paints:['kirsipunane','valge','tumesinine','roheline','hõbe'],from:['https://carsart.net/en/cars/lada/2109/9/1500cc-70hp']},
  {type:'Tammepakk',ticket:'B2130',make:'Merisiga Tammepakk',body:'saloon',price:3800,line:'Miljon kilomeetrit on sissesõit.',
   model:'Mercedes-Benz W124 250 D',years:'1985-1993',size:[4740,1740,1446,2800],kg:1390,kw:67,drive:'rear',to100:16.5,kmh:175,stop:43,energy:'diesel 2.5',seats:5,boot:520,tyre:'195/65R15',guess:'height wheelbase',
   lives:['suburb','flats','small','country'],many:2,why:'judged; Mercedes is sixth of the makes in the used trade (522 in April 2026)',paints:['must','tumesinine','hõbe','valge','kirsipunane'],from:['https://auto-data.net/en/mercedes-benz-w124-250-d-90hp-12702']},
  {type:'Kroket',ticket:'B2130',make:'Rahvavagun Kroket',body:'hatch',price:1000,line:'Minigolfi vanaisa.',
   model:'VW Golf II 1.6',years:'1983-1992',size:[3985,1665,1415,2475],kg:890,kw:55,drive:'front',gears:4,to100:13,kmh:167,stop:44,energy:'petrol 1.6',seats:5,boot:345,tyre:'175/70R13',guess:'wheelbase',
   lives:['flats','small','country'],many:2,why:'9009 VWs from before 1990 in the register of 2009',paints:['punane','valge','tumesinine','hõbe','roheline'],from:[A(8761)]},
  {type:'Sajaline',ticket:'B2130',make:'Õudi Sajaline',body:'saloon',price:1600,line:'Sada muret, sada rõõmu.',
   model:'Audi 100 C4 2.5 TDI',years:'1990-1994',size:[4790,1777,1430,2687],kg:1425,kw:85,drive:'front',to100:11.1,kmh:195,stop:42,energy:'diesel 2.5',seats:5,boot:510,tyre:'195/65R15',guess:'height wheelbase',
   lives:['flats','small','country'],many:2,why:'Audi was third of the makes in the register of 2009 (47 356)',paints:['kirsipunane','tumesinine','hõbe','roheline','must'],from:[A(4091)]},

  {type:'Leht',ticket:'B2131',make:'Nisujahu Leht',body:'hatch',price:4000,line:'Roheline isegi siis, kui on valge.',
   model:'Nissan Leaf I 24 kWh',years:'2011-2017',size:[4445,1770,1550,2700],kg:1521,kw:80,motor:12.5,drive:'front',to100:11.5,kmh:145,stop:39,energy:'electric, 24 kWh',seats:5,boot:370,tyre:'205/55R16',guess:'wheelbase mass boot',
   lives:['centre','suburb','flats'],many:2,why:'judged; some 3300 electric cars in the country in October 2022',paints:['valge','helesinine','hõbe','must','punane'],from:['https://ev-database.org/car/1019/Nissan-Leaf-24-kWh','https://evkx.net/models/nissan/leaf/leaf_24_kwh/specifications/']},
  {type:'Muna',ticket:'B2131',make:'Mitusada Muna',body:'hatch',price:2000,line:'Vallavalitsus armastas seda.',
   model:'Mitsubishi i-MiEV',years:'2010-2015',size:[3475,1475,1610,2550],kg:1110,kw:49,motor:12,drive:'rear',to100:15.9,kmh:130,stop:41,energy:'electric, 16 kWh',seats:4,boot:227,tyre:'165/65R15',guess:'height',top:[1.05,-1.3,-.55,1.25,1.62],
   lives:['suburb','small'],many:2,why:'in 2011 the state ordered 507 of them for the social workers of over 200 municipalities',paints:['valge','hõbe','must','punane'],from:['https://auto-data.net/en/mitsubishi-i-miev-16-kwh-67hp-20010','https://interregeurope.eu/good-practices/estonian-e-mobility-programme-elmo']},
  {type:'Tossutay',ticket:'B2131',make:'Tossuta Mudel Üü',body:'suv',price:14000,line:'Mudel 3 on nüüd suurem.',
   model:'Tesla Model Y Long Range AWD',years:'2021-',size:[4751,1921,1624,2890],kg:2000,kw:378,motor:19.5,drive:'all',to100:5,kmh:217,stop:36,energy:'electric, 75 kWh',seats:5,boot:850,tyre:'255/45R19',guess:'height wheelbase boot energy',
   lives:['centre','suburb','rich'],many:3,why:'judged',paints:['valge','must','tumehall','sinine','punane'],from:['https://www.evspecifications.com/en/model/328d3af','https://ev-database.org/car/1619/Tesla-Model-Y-Long-Range-AWD']},
  {type:'Idee',ticket:'B2131',make:'Rahvavagun Idee 4',body:'suv',price:12000,line:'Kolm eelmist ununesid.',
   model:'VW ID.4 Pro 77 kWh',years:'2021-',size:[4584,1852,1634,2771],kg:2110,kw:150,motor:14,drive:'rear',to100:8.5,kmh:160,stop:38,energy:'electric, 77 kWh',seats:5,boot:543,tyre:'235/55R19',
   lives:['centre','suburb','rich'],many:2,why:'judged; VW was fourth of the makes among the new cars of 2025 (1184)',paints:['valge','tumehall','must','hõbe','sinine'],from:['https://www.evspecifications.com/en/model/bdadfe']},
  {type:'Taigen',ticket:'B2131',make:'Põrsas Taigen',body:'saloon',price:26000,line:'Kerkib ise, ilma pärmita.',
   model:'Porsche Taycan 4S',years:'2020-',size:[4963,1966,1379,2900],kg:2140,kw:390,motor:20,drive:'all',to100:4,kmh:250,stop:34,energy:'electric, 79 kWh',seats:4,boot:400,tyre:'225/55R19',guess:'height wheelbase mass boot energy',
   lives:['centre','rich'],many:1,rare:true,why:'judged',paints:['valge','must','tumehall','tumesinine','sinine'],from:['https://newsroom.porsche.com/en/2019/products/porsche-taycan-4s-electric-sports-car-entry-level-model-18901.html']},
  {type:'Mikser',ticket:'B2131',make:'Mastaap Mikser',body:'coupe',price:4400,line:'Kaks kohta, null pagasit, palju naeru.',
   model:'Mazda MX-5 NB 1.8',years:'1998-2005',size:[3975,1680,1225,2265],kg:1065,kw:107,drive:'rear',to100:8.4,kmh:208,stop:37,energy:'petrol 1.8',seats:2,boot:144,tyre:'195/50R15',guess:'height wheelbase boot',
   lives:['centre','suburb','rich'],many:1,rare:true,why:'judged: comes out in summer; to be modelled with its roof up',paints:['punane','tumesinine','hõbe','roheline','must'],from:[A(11260)]},
  {type:'Mustikas',ticket:'B2131',make:'Vorst Mustikas',body:'coupe',price:13000,line:'Kõlab nagu äike metsa all.',
   model:'Ford Mustang VI GT 5.0',years:'2015-2023',size:[4784,1916,1381,2720],kg:1720,kw:310,drive:'rear',to100:4.8,kmh:250,stop:35,energy:'petrol 5.0 V8',seats:4,boot:408,tyre:'255/40R19',guess:'kmh height wheelbase boot',
   lives:['centre','rich'],many:1,rare:true,why:'judged: the loud one of a summer evening',paints:['punane','must','kollane','valge','tumesinine'],from:[A(22129)]},
  {type:'Essklaas',ticket:'B2131',make:'Merisiga Ess-klaas',body:'saloon',price:18000,line:'Minister sõidab taga.',
   model:'Mercedes-Benz S W222 S 350 d',years:'2013-2020',size:[5116,1899,1496,3035],kg:1920,kw:190,drive:'rear',to100:6.7,kmh:250,stop:36,energy:'diesel 3.0',seats:5,boot:510,tyre:'245/55R17',guess:'height wheelbase boot',
   lives:['centre','rich'],many:1,why:'judged',paints:['must','tumehall','hõbe','tumesinine','valge'],from:['https://www.auto-data.net/en/x-43411']},
  {type:'Kuubik',ticket:'B2131',make:'Merisiga Kuubik',body:'suv',price:30000,line:'Aerodünaamika on arvamus.',
   model:'Mercedes-AMG G 63 W463A',years:'2018-',size:[4881,1984,1969,2890],kg:2560,kw:430,drive:'all',to100:4.5,kmh:220,stop:38,energy:'petrol 4.0 V8',seats:5,boot:667,tyre:'275/50R20',guess:'height wheelbase mass boot',top:[1.35,-.85,-.5,2.25,2.33],
   lives:['centre','rich'],many:1,rare:true,why:'judged',paints:['must','valge','tumehall','hõbe','oliiv'],from:[A(35402)]},
  {type:'Relaks',ticket:'B2131',make:'Luksus Relaks',body:'suv',price:10000,line:'Vaikus on lisavarustus, mis töötab.',
   model:'Lexus RX III 450h',years:'2009-2015',size:[4770,1885,1685,2740],kg:2155,kw:220,drive:'all',to100:7.8,kmh:200,stop:39,energy:'petrol 3.5 hybrid',seats:5,boot:446,tyre:'235/60R18',guess:'height wheelbase',
   lives:['centre','suburb','rich'],many:2,why:'judged',paints:['valge','must','hõbe','beež','tumehall'],from:[A(5888)]},

  {type:'Kolija',ticket:'B2132',make:'Rahvavagun Kolija',body:'suv',price:6200,line:'Sõbrad helistavad ainult kolimise ajal.',
   model:'VW Transporter T5 Caravelle 2.5 TDI 130',years:'2003-2009',size:[4890,1904,1970,3000],kg:2060,kw:96,drive:'front',to100:15.3,kmh:168,stop:42,energy:'diesel 2.5',seats:9,boot:1000,tyre:'205/65R16',guess:'height wheelbase boot',top:[1.27,-1.85,-1.05,2.25,2.36],
   lives:['suburb','flats','small','country'],many:3,why:'judged: the van of every builder and band',paints:['valge','hõbe','tumesinine','punane','tumehall'],from:['https://www.auto-data.net/en/volkswagen-caravelle-t5-2.5-tdi-130hp-49253','https://www.auto-data.net/en/volkswagen-caravelle-t5-long-2.5-tdi-130hp-49268']},
  {type:'Berliiner',ticket:'B2132',make:'Sidrun Berliiner',body:'suv',price:2800,line:'Moosiga täidetud kaubik.',
   model:'Citroën Berlingo II 1.6 HDi 90',years:'2008-2018',size:[4380,1810,1801,2728],kg:1407,kw:66,drive:'front',to100:14.3,kmh:160,stop:41,energy:'diesel 1.6',seats:5,boot:642,tyre:'195/65R15',top:[1.18,-1.45,-.7,2,2.12],
   lives:['suburb','flats','small','country'],many:3,why:'among the five most sold new cars of 2019 (the next generation)',paints:['valge','hõbe','tumesinine','punane','beež'],from:['https://auto-data.net/en/citroen-berlingo-ii-1.6-hdi-90hp-15152']},
  {type:'Maaristleja',ticket:'B2132',make:'Töötu Maaristleja',body:'suv',price:12500,line:'Merd pole vaja, maad on küllalt.',
   model:'Toyota Land Cruiser 150 3.0 D-4D',years:'2009-2015',size:[4760,1885,1890,2790],kg:2125,kw:140,drive:'all',to100:10.6,kmh:175,stop:42,energy:'diesel 3.0',seats:7,boot:621,tyre:'265/65R17',guess:'length height wheelbase mass',
   lives:['suburb','rich','small','country'],many:2,why:'judged: farms and hunters',paints:['must','valge','hõbe','tumehall','beež'],from:['https://www.auto-data.net/en/toyota-land-cruiser-prado-j150-5-door-3.0-d-4d-190hp-4wd-46917']},
  {type:'Uisapaisa',ticket:'B2132',make:'Uisapäisa 469',body:'suv',price:1900,line:'Uksed on soovituslikud.',
   model:'UAZ-469B / 31512',years:'1972-2003',size:[4025,1805,2015,2380],kg:1650,kw:55,drive:'all',gears:4,to100:39,kmh:110,stop:54,energy:'petrol 2.4',seats:7,boot:300,tyre:'215/80R15',guess:'height mass to100 boot',top:[1.27,-.72,-.5,1.8,1.9],
   lives:['country','small'],many:1,rare:true,why:'judged: old forest and army hands',paints:['oliiv','roheline','liiv','valge','hall'],from:['https://en.wikipedia.org/wiki/UAZ-469','https://cararac.com/spec/uaz/31512/']},
  {type:'Nutikas',ticket:'B2132',make:'Nutikas Kahele',body:'hatch',doors:2,price:1900,line:'Pargib risti, naerab pikuti.',
   model:'Smart Fortwo 451 1.0',years:'2007-2014',size:[2695,1559,1542,1867],kg:750,kw:52,drive:'rear',to100:13.3,kmh:145,stop:40,energy:'petrol 1.0',seats:2,boot:220,tyre:'155/60R15',guess:'to100 height wheelbase',top:[1,-.95,-.35,.85,1.2],
   lives:['centre','suburb'],many:1,rare:true,why:'judged: a city car one remembers',paints:['must','valge','punane','hõbe','kollane'],from:['https://auto-data.net/en/smart-fortwo-ii-coupe-c451-1.0i-71hp-14864']},
  {type:'Kuppel',ticket:'B2132',make:'Miniatuur Kuppel',body:'hatch',doors:2,price:3900,line:'Väike auto, suur suhtumine.',
   model:'Mini Cooper R56 1.6',years:'2006-2013',size:[3699,1683,1407,2467],kg:1065,kw:88,drive:'front',to100:9.1,kmh:203,stop:37,energy:'petrol 1.6',seats:4,boot:160,tyre:'175/65R15',
   lives:['centre','suburb','rich'],many:2,why:'judged',paints:['punane','roheline','must','valge','hõbe'],from:['https://www.auto-data.net/en/mini-hatch-r56-cooper-1.6-i-16v-120hp-15327']},
  {type:'Impulss',ticket:'B2132',make:'Sobilik Impulss',body:'saloon',price:8000,line:'Parkla tähelend.',
   model:'Subaru Impreza WRX STI GD',years:'2002-2005',size:[4415,1740,1440,2540],kg:1470,kw:195,drive:'all',to100:5.5,kmh:244,stop:36,energy:'petrol 2.0 turbo',seats:5,boot:401,tyre:'225/45R17',guess:'height wheelbase boot',
   lives:['suburb','flats','small'],many:1,rare:true,why:'judged: the rally car of a rally country',paints:['erksinine','hõbe','must','valge'],from:['https://www.auto-data.net/en/subaru-impreza-ii-facelift-2002-wrx-sti-2.0-265hp-awd-16082']},
  {type:'Kuus',ticket:'B2132',make:'Mastaap Kuus',body:'saloon',price:7000,line:'Punane on ainuõige toon.',
   model:'Mazda 6 III GJ 2.2 Skyactiv-D 150',years:'2012-2018',size:[4870,1840,1450,2830],kg:1420,kw:110,drive:'front',to100:9,kmh:211,stop:37,energy:'diesel 2.2',seats:5,boot:489,tyre:'225/55R17',guess:'height wheelbase',
   lives:['suburb','flats','small'],many:3,why:'Mazda was eighth of the makes in the register of 2009 (24 171)',paints:['kirsipunane','must','valge','tumehall','hõbe'],from:['https://www.auto-data.net/en/mazda-6-iii-sedan-gj-2.2-skyactiv-d-150hp-i-eloop-18093']},
  {type:'Faabula',ticket:'B2132',make:'Kahju Faabula',body:'hatch',price:2100,line:'Moraal: hoolda õigel ajal.',
   model:'Škoda Fabia II 1.4 16V',years:'2007-2014',size:[3992,1642,1498,2451],kg:1060,kw:63,drive:'front',to100:12.3,kmh:174,stop:39,energy:'petrol 1.4',seats:5,boot:300,tyre:'165/70R14',guess:'length height wheelbase mass boot',
   lives:['suburb','flats','small'],many:3,why:'Škoda is fourth of the makes in the used trade (646 in April 2026)',paints:['hõbe','valge','punane','helesinine','tumehall'],from:['https://www.auto-data.net/en/skoda-fabia-ii-1.4-i-16v-86hp-14131']},
  {type:'Tolmulapp',ticket:'B2132',make:'Datša Tolmulapp',body:'suv',price:4300,line:'Odav, aus ja alati veidi tolmune.',
   model:'Dacia Duster I 1.5 dCi 4x4',years:'2010-2017',size:[4315,1822,1625,2673],kg:1294,kw:81,drive:'all',to100:12.5,kmh:168,stop:41,energy:'diesel 1.5',seats:5,boot:408,tyre:'215/65R16',guess:'wheelbase',
   lives:['suburb','flats','small','country'],many:3,why:'twelfth of the new cars of 2019 (the next generation)',paints:['valge','tumehall','pruun','hõbe','oranž'],from:['https://www.auto-data.net/en/dacia-duster-1.5-dci-110hp-fap-4x4-18003','https://topgear.com/car-reviews/dacia/duster/15-dci-110-ambiance-5dr-4x4/spec-0']}
]
// [pull, grip]: the game's car then needs the time and the way of the real one; printed by node tools/car-stats.mjs --fit
export const fitted={Passaat:[.99,1.03],Kolmene:[.84,1.03],Korall:[.83,1.03],Nelik:[1.01,1.02],Fookus:[.91,.99],Eeklaas:[.95,1.03],Aster:[.73,.98],Tsivilist:[.94,1.01],Avarii:[.83,.98],Kliid:[.76,1],Kaskaad:[.77,1],Karvu:[.84,1],Kodukaru:[.79,1.05],Spordikott:[.65,1.05],Volaskxl:[.83,1.03],Iksviis:[.89,1.08],Tigu:[.94,1.04],Sahver:[.88,1.05],Metsavaht:[.84,1.04],Turist:[1.01,1.05],Kopikas:[.55,.72],Moskiito:[.57,.73],Volang:[.42,.72],Hirv:[.5,.68],Saabas:[.45,.67],Nirvana:[.37,.8],Peitel:[.79,.78],Tammepakk:[.76,.84],Kroket:[.82,.82],Sajaline:[1.06,.87],Leht:[.76,1.02],Muna:[.6,.91],Tossutay:[.52,1.12],Idee:[.78,1],Taigen:[.78,1.09],Mikser:[.7,1.03],Mustikas:[.94,1.09],Essklaas:[.96,1.07],Kuubik:[.87,1.1],Relaks:[.66,1.02],Kolija:[.83,.98],Berliiner:[.92,1],Maaristleja:[.81,.98],Uisapaisa:[.18,.72],Nutikas:[.54,.99],Kuppel:[.9,1.03],Impulss:[.86,1.04],Kuus:[.97,1.03],Faabula:[.86,1],Tolmulapp:[.71,.93]}
const to=(v,n=2)=>+v.toFixed(n)
const across=t=>{const [w,a,r]=t.match(/[\d.]+/g).map(Number);return (r*25.4+2*w*a/100)/1000}
// The row of a car as public/car-types.js wants it.
export function rowOf(c){
  const [l,w,h,wb]=c.size.map(v=>v/1000),[pull,grip]=fitted[c.type]||[]
  const voice=c.motor?'electric':/V8/.test(c.energy)?'v8':/diesel 3|3\.5/.test(c.energy)?'i6':/diesel/.test(c.energy)?'diesel':'i4'
  return {type:c.type,make:c.make,body:c.body,...(c.doors&&{doors:c.doors}),price:c.price,line:c.line,
    drive:{speed:to(c.kmh/3.6,1),mass:c.kg,power:c.kw,...(pull&&{pull}),...(c.motor&&{motor:c.motor}),drive:c.drive,...(grip&&{grip}),...(c.gears&&{gears:c.gears})},
    hull:{size:[to(w+.06),to(l+.06)],high:h},wheels:[to(w/2-.135,3),to(-wb/2,3),to(wb/2,3),to(across(c.tyre))],...(c.top&&{top:c.top}),voice:[voice],
    lives:c.lives,many:c.many,...(c.rare&&{rare:true}),paints:c.paints.map(p=>colours[p])}
}
// As it is written in the table.
export const text=c=>JSON.stringify(rowOf(c)).replace(/"paints":\[([^\]]+)\]/,(_,p)=>'"paints":['+p.split(',').map(v=>'0x'+(+v).toString(16).padStart(6,'0'))+']').replace(/"([a-z]+)":/g,'$1:').replace(/"/g,"'").replace(/([[,:]-?)0\./g,'$1.')
const places={centre:'centre',suburb:'suburb',flats:'blocks of flats',rich:'well-off',small:'small town',country:'country'}
export function markdown(){
  const out=[`# Fifty more cars

Ticket B2126. Written by \`node docs/car-list.mjs\` from [car-list.mjs](car-list.mjs); change it there. The tens of B2128 and B2129 have their models;
their rows in \`public/car-types.js\` hold now (a longer hull, the lamps), the ones here are what they began with. The other models come with
B2130 to B2132, ten each. The names are made up, as in \`public/parody-names.js\`; the real models stand here only as
the templates.

## How they were chosen

- Used cars that changed owner in April 2026 (7990): BMW 3 349, BMW 5 335, VW Passat 302, Škoda Octavia 249, Audi A6 186, Toyota Corolla 161,
  VW Golf 153, Audi A4 147, Mercedes E 122, BMW X5 119. Makes: BMW, VW, Toyota, Škoda, Audi, Mercedes, Volvo, Ford, Peugeot, Kia.
  [autoportaal.ee](https://autoportaal.ee/en/news/335/estonia-s-used-car-market-continued-strong-growth-in-april-with-7-990-passenger-cars-changing-owners)
- New cars of 2025: Corolla 775, Octavia 720, RAV4 573, Kodiaq 526. [ERR](https://news.err.ee/1609931546/toyota-most-sold-car-brand-in-estonia-in-2025).
  Of 2019: [bestsellingcarsblog.com](https://bestsellingcarsblog.com/2020/01/estonia-full-year-2019-toyota-rav4-and-corolla-take-control-of-market-up-for-the-6th-year-in-a-row-5-1)
- The register by make and age on 1 January 2009, for the old ones: [Statistikaamet TS3266](https://andmed.stat.ee/en/stat/TS3266)
- auto24.ee does not let a program read it (HTTP 403), so its numbers of offers are not here.
- "Judged" stands where no number was found: the car is there for what the street looks like, not for a count.
- The templates of the present sixteen (Golf V, V70, Octavia, XC90, 5 series, A6, RAV4, Model 3, Hilux ...) are not repeated.

## How to read it

- Size: length x width without mirrors x height, wheelbase, in mm. Weight empty. Boot with the seats up.
- **\\*** no source was opened for it, it is from general knowledge: whoever models the car checks it first.
- The stop from 100 km/h and the tyre are such for every car: typical for its class and age, not measured on that model.
- Colours: usual ones of that model, by general knowledge. No Estonian numbers by colour were found.
- Often: 1 to 5, beside a car with 1; rare: seldom met (\`many\`, \`rare\` and \`lives\` of the rows).
- Row: ready for \`public/car-types.js\`. \`pull\` and \`grip\` are fitted by \`node tools/car-stats.mjs --fit\`, so that the car in the game needs
  the time of the real one to 100 km/h and the way of it to stop (the brake follows the grip).
`]
  for(const [t,name] of Object.entries(tickets)){
    out.push(`## ${t}: ${name}\n`)
    for(const c of list.filter(c=>c.ticket===t)){
      const g=(c.guess||'').split(' '),q=(k,v)=>v+(g.includes(k)?'*':''),[l,w,h,wb]=c.size
      out.push(`### ${c.make} (\`${c.type}\`)

- Template: ${c.model}, ${c.years}
- Size: ${q('length',l)} x ${q('width',w)} x ${q('height',h)}, wheelbase ${q('wheelbase',wb)}; ${q('mass',c.kg)} kg; tyre ${c.tyre}*
- Drives: ${c.kw} kW, ${c.drive==='all'?'all four wheels':c.drive+' wheels'}, 0-100 km/h ${q('to100',c.to100)} s, ${q('kmh',c.kmh)} km/h, stops from 100 in ${c.stop}* m
- ${q('energy',c.energy)}; ${c.seats} seats; boot ${q('boot',c.boot)} l; price in the game ${c.price}
- Seen: ${c.lives.map(p=>places[p]).join(', ')}; often: ${c.many}${c.rare?', rare':''} (${c.why})
- Colours: ${c.paints.map(p=>`${p} \`#${colours[p].toString(16).padStart(6,'0')}\``).join(', ')}
- Sources: ${c.from.map(u=>`<${u}>`).join(', ')}

\`\`\`js
${text(c)}
\`\`\`
`)
    }
  }
  return out.join('\n')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const names=process.argv.slice(2)
  if(names.length)for(const n of names){const c=list.find(c=>c.type===n);console.log(c?text(c):n+' is not on the list')}
  else writeFileSync(fileURLToPath(new URL('car-list.md',import.meta.url)),markdown())
}
