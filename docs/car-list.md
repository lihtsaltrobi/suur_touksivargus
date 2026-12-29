# Fifty more cars

Ticket B2126. Written by `node docs/car-list.mjs` from [car-list.mjs](car-list.mjs); change it there. The tens of B2128, B2129, B2130 and B2132 have their models;
their rows in `public/car-types.js` hold now (a longer hull, the lamps), the ones here are what they began with. The other models come with
B2130 to B2132, ten each. The names are made up, as in `public/parody-names.js`; the real models stand here only as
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
- **\*** no source was opened for it, it is from general knowledge: whoever models the car checks it first.
- The stop from 100 km/h and the tyre are such for every car: typical for its class and age, not measured on that model.
- Colours: usual ones of that model, by general knowledge. No Estonian numbers by colour were found.
- Often: 1 to 5, beside a car with 1; rare: seldom met (`many`, `rare` and `lives` of the rows).
- Row: ready for `public/car-types.js`. `pull` and `grip` are fitted by `node tools/car-stats.mjs --fit`, so that the car in the game needs
  the time of the real one to 100 km/h and the way of it to stop (the brake follows the grip).

## B2128: Ordinary family and small cars

### Rahvavagun Passaat (`Passaat`)

- Template: VW Passat B7 Variant 2.0 TDI 140, 2010-2014
- Size: 4771 x 1820 x 1516, wheelbase 2712; 1526 kg; tyre 215/55R16*
- Drives: 103 kW, front wheels, 0-100 km/h 10 s, 210 km/h, stops from 100 in 38* m
- diesel 2.0; 5 seats; boot 603 l; price in the game 5200
- Seen: suburb, blocks of flats, small town, country; often: 5 (302 changed owner in April 2026, third of all)
- Colours: must `#16181c`, hõbe `#c3c9cf`, tumehall `#4a4f57`, valge `#f1f1ec`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=16840>, <https://cararac.com/spec/volkswagen/passat/estate-2011/>

```js
{type:'Passaat',make:'Rahvavagun Passaat',body:'estate',price:5200,line:'Tuul on alati tagant.',drive:{speed:58.3,mass:1526,power:103,pull:.99,drive:'front',grip:1.03},hull:{size:[1.88,4.83],high:1.516},wheels:[.775,-1.356,1.356,.64],voice:['diesel'],lives:['suburb','flats','small','country'],many:5,paints:[0x16181c,0xc3c9cf,0x4a4f57,0xf1f1ec,0x1f2f52]}
```

### Memm Kolmene (`Kolmene`)

- Template: BMW 3 E90 320d 177, 2007-2011
- Size: 4531 x 1817 x 1418, wheelbase 2760; 1430 kg; tyre 205/55R16*
- Drives: 130 kW, rear wheels, 0-100 km/h 7.9 s, 230 km/h, stops from 100 in 37* m
- diesel 2.0; 5 seats; boot 460 l; price in the game 5000
- Seen: centre, suburb, blocks of flats, small town, country; often: 5 (349 changed owner in April 2026, first of all)
- Colours: must `#16181c`, hõbe `#c3c9cf`, tumehall `#4a4f57`, tumesinine `#1f2f52`, valge `#f1f1ec`
- Sources: <https://www.auto-data.net/en/compare?carId1=27741>

```js
{type:'Kolmene',make:'Memm Kolmene',body:'saloon',price:5000,line:'Parkimiskoht pole kohustuslik.',drive:{speed:63.9,mass:1430,power:130,pull:.84,drive:'rear',grip:1.03},hull:{size:[1.88,4.59],high:1.418},wheels:[.773,-1.38,1.38,.63],voice:['diesel'],lives:['centre','suburb','flats','small','country'],many:5,paints:[0x16181c,0xc3c9cf,0x4a4f57,0x1f2f52,0xf1f1ec]}
```

### Töötu Korall (`Korall`)

- Template: Toyota Corolla E210 Touring 1.8 Hybrid, 2019-
- Size: 4650 x 1790 x 1435, wheelbase 2700; 1360 kg; tyre 205/55R16*
- Drives: 90 kW, front wheels, 0-100 km/h 11.1 s, 180 km/h, stops from 100 in 37* m
- petrol 1.8 hybrid; 5 seats; boot 596 l; price in the game 12800
- Seen: centre, suburb, blocks of flats, small town; often: 5 (the most sold new car of 2025 (775); 161 used in April 2026)
- Colours: valge `#f1f1ec`, hõbe `#c3c9cf`, tumehall `#4a4f57`, must `#16181c`, punane `#b3262b`
- Sources: <https://www.auto-data.net/en/compare?carId1=34626>, <https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/220123M-Corolla-Tech-Spec.pdf>

```js
{type:'Korall',make:'Töötu Korall',body:'estate',price:12800,line:'Naaber ostis ka.',drive:{speed:50,mass:1360,power:90,pull:.83,drive:'front',grip:1.03},hull:{size:[1.85,4.71],high:1.435},wheels:[.76,-1.35,1.35,.63],voice:['i4'],lives:['centre','suburb','flats','small'],many:5,paints:[0xf1f1ec,0xc3c9cf,0x4a4f57,0x16181c,0xb3262b]}
```

### Õudi Nelik (`Nelik`)

- Template: Audi A4 B8 Avant 2.0 TDI 143, 2008-2015
- Size: 4703 x 1826 x 1436, wheelbase 2808; 1525 kg; tyre 225/55R16*
- Drives: 105 kW, front wheels, 0-100 km/h 9.7 s, 208 km/h, stops from 100 in 37* m
- diesel 2.0; 5 seats; boot 490 l; price in the game 5400
- Seen: suburb, blocks of flats, small town, country; often: 4 (147 of the A4 changed owner in April 2026)
- Colours: must `#16181c`, hõbe `#c3c9cf`, tumehall `#4a4f57`, valge `#f1f1ec`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=4330>, <https://cararac.com/spec/audi/a4/avant-2008/>

```js
{type:'Nelik',make:'Õudi Nelik',body:'estate',price:5400,line:'Liising on ka sõit.',drive:{speed:57.8,mass:1525,power:105,pull:1.01,drive:'front',grip:1.02},hull:{size:[1.89,4.76],high:1.436},wheels:[.778,-1.404,1.404,.65],voice:['diesel'],lives:['suburb','flats','small','country'],many:4,paints:[0x16181c,0xc3c9cf,0x4a4f57,0xf1f1ec,0x1f2f52]}
```

### Vorst Fookus (`Fookus`)

- Template: Ford Focus II 1.6 100, 2004-2011
- Size: 4342 x 1840 x 1497, wheelbase 2640; 1242 kg; tyre 205/55R16*
- Drives: 74 kW, front wheels, 0-100 km/h 11.9 s, 180 km/h, stops from 100 in 39* m
- petrol 1.6; 5 seats; boot 385 l; price in the game 1700
- Seen: suburb, blocks of flats, small town, country; often: 4 (Ford is eighth of the makes in the used trade, second in the register of 2009)
- Colours: hõbe `#c3c9cf`, sinine `#2b4f8c`, tumehall `#4a4f57`, must `#16181c`, punane `#b3262b`
- Sources: <https://www.auto-data.net/en/compare?carId1=7315>, <https://cararac.com/spec/ford/focus/hatchback-2005/>

```js
{type:'Fookus',make:'Vorst Fookus',body:'hatch',price:1700,line:'Terav, vahel ka rooste.',drive:{speed:50,mass:1242,power:74,pull:.91,drive:'front',grip:.99},hull:{size:[1.9,4.4],high:1.497},wheels:[.785,-1.32,1.32,.63],voice:['i4'],lives:['suburb','flats','small','country'],many:4,paints:[0xc3c9cf,0x2b4f8c,0x4a4f57,0x16181c,0xb3262b]}
```

### Merisiga E-klaas (`Eeklaas`)

- Template: Mercedes-Benz E W212 E 220 CDI, 2009-2016
- Size: 4868 x 1854 x 1470, wheelbase 2874; 1660 kg; tyre 225/55R16*
- Drives: 125 kW, rear wheels, 0-100 km/h 8.7 s, 227 km/h, stops from 100 in 37* m
- diesel 2.1; 5 seats; boot 540 l; price in the game 8200
- Seen: centre, suburb, well-off, small town; often: 4 (122 of the E class changed owner in April 2026)
- Colours: must `#16181c`, hõbe `#c3c9cf`, tumehall `#4a4f57`, valge `#f1f1ec`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=23862>, <https://www.carsguide.com.au/mercedes-benz/e-class/e220/car-dimensions/2011>

```js
{type:'Eeklaas',make:'Merisiga E-klaas',body:'saloon',price:8200,line:'Taksojuhi soovitab.',drive:{speed:63.1,mass:1660,power:125,pull:.95,drive:'rear',grip:1.03},hull:{size:[1.91,4.93],high:1.47},wheels:[.792,-1.437,1.437,.65],voice:['diesel'],lives:['centre','suburb','rich','small'],many:4,paints:[0x16181c,0xc3c9cf,0x4a4f57,0xf1f1ec,0x1f2f52]}
```

### Opaal Aster (`Aster`)

- Template: Opel Astra H 1.6 105, 2004-2010
- Size: 4249 x 1753 x 1467, wheelbase 2614; 1165 kg; tyre 195/65R15*
- Drives: 77 kW, front wheels, 0-100 km/h 12.3 s, 185 km/h, stops from 100 in 39* m
- petrol 1.6; 5 seats; boot 380 l; price in the game 1500
- Seen: suburb, blocks of flats, small town, country; often: 3 (Opel was fourth of the makes in the register of 2009 (46 469))
- Colours: hõbe `#c3c9cf`, sinine `#2b4f8c`, must `#16181c`, punane `#b3262b`, tumehall `#4a4f57`
- Sources: <https://www.auto-data.net/en/compare?carId1=2349>, <https://cararac.com/history/opel/astra/astra-gtc-hatchback.html>

```js
{type:'Aster',make:'Opaal Aster',body:'hatch',price:1500,line:'Õitseb ka talvel.',drive:{speed:51.4,mass:1165,power:77,pull:.73,drive:'front',grip:.98},hull:{size:[1.81,4.31],high:1.467},wheels:[.741,-1.307,1.307,.63],voice:['i4'],lives:['suburb','flats','small','country'],many:3,paints:[0xc3c9cf,0x2b4f8c,0x16181c,0xb3262b,0x4a4f57]}
```

### Hunnik Tsivilist (`Tsivilist`)

- Template: Honda Civic VIII 5D 1.8 140, 2006-2011
- Size: 4250 x 1760 x 1460, wheelbase 2635; 1250 kg; tyre 205/55R16*
- Drives: 103 kW, front wheels, 0-100 km/h 8.9 s, 207 km/h, stops from 100 in 38* m
- petrol 1.8; 5 seats; boot 455 l; price in the game 2700
- Seen: suburb, blocks of flats, small town; often: 3 (21 053 Hondas in the register of 2009)
- Colours: hõbe `#c3c9cf`, must `#16181c`, tumehall `#4a4f57`, punane `#b3262b`, sinine `#2b4f8c`
- Sources: <https://www.auto-data.net/en/compare?carId1=12218>, <https://cararac.com/spec/honda/civic/hatchback-2006/>

```js
{type:'Tsivilist',make:'Hunnik Tsivilist',body:'hatch',price:2700,line:'Kosmoselaev viie uksega.',drive:{speed:57.5,mass:1250,power:103,pull:.94,drive:'front',grip:1.01},hull:{size:[1.82,4.31],high:1.46},wheels:[.745,-1.317,1.317,.63],voice:['i4'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0x16181c,0x4a4f57,0xb3262b,0x2b4f8c]}
```

### Töötu Avarii (`Avarii`)

- Template: Toyota Avensis II T25 1.8, 2003-2008
- Size: 4630 x 1760 x 1480, wheelbase 2700; 1270 kg; tyre 205/55R16*
- Drives: 95 kW, front wheels, 0-100 km/h 10.3 s, 200 km/h, stops from 100 in 39* m
- petrol 1.8; 5 seats; boot 520 l; price in the game 2300
- Seen: suburb, blocks of flats, small town, country; often: 4 (Toyota is third of the makes in the used trade (721 in April 2026))
- Colours: hõbe `#c3c9cf`, beež `#b8ab8c`, tumesinine `#1f2f52`, must `#16181c`, kirsipunane `#7a1f22`
- Sources: <https://www.auto-data.net/en/toyota-avensis-ii-1.8-vvt-i-129hp-3581>

```js
{type:'Avarii',make:'Töötu Avarii',body:'saloon',price:2300,line:'Kindlustus maksab rohkem kui auto.',drive:{speed:55.6,mass:1270,power:95,pull:.83,drive:'front',grip:.98},hull:{size:[1.82,4.69],high:1.48},wheels:[.745,-1.35,1.35,.63],voice:['i4'],lives:['suburb','flats','small','country'],many:4,paints:[0xc3c9cf,0xb8ab8c,0x1f2f52,0x16181c,0x7a1f22]}
```

### Rentnik Kliid (`Kliid`)

- Template: Renault Clio IV 0.9 TCe 90, 2012-2019
- Size: 4062 x 1731 x 1448, wheelbase 2589; 1009 kg; tyre 185/65R15*
- Drives: 66 kW, front wheels, 0-100 km/h 12.2 s, 182 km/h, stops from 100 in 38* m
- petrol 0.9; 5 seats; boot 300 l; price in the game 3600
- Seen: centre, suburb, blocks of flats; often: 3 (among the five most sold new cars of 2019; Renault was third of the makes in 2025 (1204))
- Colours: punane `#b3262b`, valge `#f1f1ec`, must `#16181c`, tumehall `#4a4f57`, helesinine `#8fb4cf`
- Sources: <https://www.auto-data.net/en/compare?carId1=17449>

```js
{type:'Kliid',make:'Rentnik Kliid',body:'hatch',price:3600,line:'Võtab vähe, annab vähe.',drive:{speed:50.6,mass:1009,power:66,pull:.76,drive:'front',grip:1},hull:{size:[1.79,4.12],high:1.448},wheels:[.731,-1.294,1.294,.62],voice:['i4'],lives:['centre','suburb','flats'],many:3,paints:[0xb3262b,0xf1f1ec,0x16181c,0x4a4f57,0x8fb4cf]}
```

## B2129: SUVs, crossovers and people carriers

### Nisujahu Kaskaad (`Kaskaad`)

- Template: Nissan Qashqai J10 2.0 dCi 4x4, 2007-2013
- Size: 4330 x 1780 x 1615, wheelbase 2630; 1493 kg; tyre 215/65R16*
- Drives: 110 kW, all four wheels, 0-100 km/h 10.5 s, 192 km/h, stops from 100 in 39* m
- diesel 2.0; 5 seats; boot 410 l; price in the game 4200
- Seen: suburb, blocks of flats, small town; often: 3 (judged; 21 076 Nissans in the register of 2009)
- Colours: hõbe `#c3c9cf`, must `#16181c`, tumehall `#4a4f57`, valge `#f1f1ec`, punane `#b3262b`
- Sources: <https://www.auto-data.net/de/nissan-qashqai-i-j10-2.0-dci-150hp-4x4-30016>, <https://www.encycarpedia.com/us/nissan/10-qashqai-2-0-dci-4x4-suv>

```js
{type:'Kaskaad',make:'Nisujahu Kaskaad',body:'suv',price:4200,line:'Linnamaastur ehk kõrgem kõnnitee.',drive:{speed:53.3,mass:1493,power:110,pull:.77,drive:'all',grip:1},hull:{size:[1.84,4.39],high:1.615},wheels:[.755,-1.315,1.315,.69],voice:['diesel'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0x16181c,0x4a4f57,0xf1f1ec,0xb3262b]}
```

### Hunnik Karvu (`Karvu`)

- Template: Honda CR-V III 2.0 AWD, 2007-2012
- Size: 4530 x 1820 x 1675, wheelbase 2630; 1540 kg; tyre 225/65R17*
- Drives: 110 kW, all four wheels, 0-100 km/h 10.2 s, 190 km/h, stops from 100 in 40* m
- petrol 2.0; 5 seats; boot 524 l; price in the game 4600
- Seen: suburb, small town, country; often: 3 (judged; 21 053 Hondas in the register of 2009)
- Colours: hõbe `#c3c9cf`, must `#16181c`, tumehall `#4a4f57`, beež `#b8ab8c`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=12335>, <https://www.encycarpedia.com/honda/07-cr-v-2-0i-vtec-suv>

```js
{type:'Karvu',make:'Hunnik Karvu',body:'suv',price:4600,line:'Koer mahub, karvad jäävad.',drive:{speed:52.8,mass:1540,power:110,pull:.84,drive:'all',grip:1},hull:{size:[1.88,4.59],high:1.675},wheels:[.775,-1.315,1.315,.72],voice:['i4'],lives:['suburb','small','country'],many:3,paints:[0xc3c9cf,0x16181c,0x4a4f57,0xb8ab8c,0x1f2f52]}
```

### Kahju Kodukaru (`Kodukaru`)

- Template: Škoda Kodiaq I 2.0 TDI 190 4x4, 2016-2023
- Size: 4697 x 1882 x 1676, wheelbase 2791; 1686 kg; tyre 235/55R18*
- Drives: 140 kW, all four wheels, 0-100 km/h 8.6 s, 210 km/h, stops from 100 in 38* m
- diesel 2.0; 7 seats; boot 650 l; price in the game 10500
- Seen: suburb, well-off, small town, country; often: 3 (1679 new ones in 2024, second of all; 526 in 2025)
- Colours: valge `#f1f1ec`, must `#16181c`, tumehall `#4a4f57`, hõbe `#c3c9cf`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=25895>, <https://www.carsguide.com.au/skoda/kodiaq/car-dimensions/2017>

```js
{type:'Kodukaru',make:'Kahju Kodukaru',body:'suv',price:10500,line:'Mahutab pere, talveune ja kelgud.',drive:{speed:58.3,mass:1686,power:140,pull:.79,drive:'all',grip:1.05},hull:{size:[1.94,4.76],high:1.676},wheels:[.806,-1.395,1.395,.72],voice:['diesel'],lives:['suburb','rich','small','country'],many:3,paints:[0xf1f1ec,0x16181c,0x4a4f57,0xc3c9cf,0x1f2f52]}
```

### Kiisu Spordikott (`Spordikott`)

- Template: Kia Sportage IV 1.6 T-GDI AWD, 2016-2021
- Size: 4480 x 1855 x 1645, wheelbase 2670; 1510 kg; tyre 225/60R17*
- Drives: 130 kW, all four wheels, 0-100 km/h 9.5 s, 202 km/h, stops from 100 in 38* m
- petrol 1.6 turbo; 5 seats; boot 491 l; price in the game 7200
- Seen: suburb, blocks of flats, small town; often: 3 (69 up to ten years old changed owner in April 2026)
- Colours: valge `#f1f1ec`, must `#16181c`, tumehall `#4a4f57`, hõbe `#c3c9cf`, punane `#b3262b`
- Sources: <https://www.auto-data.net/en/compare?carId1=22725>, <https://www.encycarpedia.com/us/kia/18-sportage-1-6-t-gdi-awd-suv>

```js
{type:'Spordikott',make:'Kiisu Spordikott',body:'suv',price:7200,line:'Seitse aastat garantiid, üheksa elu.',drive:{speed:56.1,mass:1510,power:130,pull:.65,drive:'all',grip:1.05},hull:{size:[1.92,4.54],high:1.645},wheels:[.792,-1.335,1.335,.7],voice:['i4'],lives:['suburb','flats','small'],many:3,paints:[0xf1f1ec,0x16181c,0x4a4f57,0xc3c9cf,0xb3262b]}
```

### Volask XL (`Volaskxl`)

- Template: Volvo XC60 I D4 AWD, 2008-2017
- Size: 4644 x 1891 x 1713, wheelbase 2774; 1875 kg; tyre 235/60R18*
- Drives: 133 kW, all four wheels, 0-100 km/h 9.8 s, 200 km/h, stops from 100 in 39* m
- diesel 2.4; 5 seats; boot 490 l; price in the game 7600
- Seen: suburb, well-off, small town, country; often: 4 (the most brought in from abroad in April 2026)
- Colours: must `#16181c`, valge `#f1f1ec`, tumehall `#4a4f57`, hõbe `#c3c9cf`, pruun `#4d3527`
- Sources: <https://www.auto-data.net/en/volvo-xc60-i-2013-facelift-2.4-d4-181hp-awd-21798>, <https://www.carsguide.com.au/volvo/xc60/car-dimensions/2010>

```js
{type:'Volaskxl',make:'Volask XL',body:'suv',price:7600,line:'Nagu XXL, aga mahub garaaži.',drive:{speed:55.6,mass:1875,power:133,pull:.83,drive:'all',grip:1.03},hull:{size:[1.95,4.7],high:1.713},wheels:[.81,-1.387,1.387,.74],voice:['diesel'],lives:['suburb','rich','small','country'],many:4,paints:[0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf,0x4d3527]}
```

### Memm Iks-Viis (`Iksviis`)

- Template: BMW X5 E70 xDrive30d, 2007-2013
- Size: 4854 x 1933 x 1766, wheelbase 2933; 2110 kg; tyre 255/55R18*
- Drives: 173 kW, all four wheels, 0-100 km/h 8.1 s, 216 km/h, stops from 100 in 38* m
- diesel 3.0; 5 seats; boot 620 l; price in the game 9800
- Seen: centre, suburb, well-off; often: 4 (119 changed owner in April 2026)
- Colours: must `#16181c`, valge `#f1f1ec`, tumehall `#4a4f57`, hõbe `#c3c9cf`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=9772>, <https://en.wikipedia.org/wiki/BMW_X5_(E70)>

```js
{type:'Iksviis',make:'Memm Iks-Viis',body:'suv',price:9800,line:'Kaks parkimiskohta on ka koht.',drive:{speed:60,mass:2110,power:173,pull:.89,drive:'all',grip:1.08},hull:{size:[1.99,4.91],high:1.766},wheels:[.832,-1.466,1.466,.74],voice:['i6'],lives:['centre','suburb','rich'],many:4,paints:[0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf,0x1f2f52]}
```

### Rahvavagun Tigu (`Tigu`)

- Template: VW Tiguan I 2.0 TDI 4Motion, 2007-2015
- Size: 4427 x 1809 x 1683, wheelbase 2604; 1590 kg; tyre 215/65R16*
- Drives: 103 kW, all four wheels, 0-100 km/h 10.4 s, 186 km/h, stops from 100 in 39* m
- diesel 2.0; 5 seats; boot 470 l; price in the game 5600
- Seen: suburb, blocks of flats, small town, country; often: 3 (eleventh of the new cars of 2019 (the next generation))
- Colours: hõbe `#c3c9cf`, must `#16181c`, valge `#f1f1ec`, tumehall `#4a4f57`, pruun `#4d3527`
- Sources: <https://www.auto-data.net/ro/volkswagen-tiguan-i-2.0-tdi-140hp-4motion-8378>, <https://www.carsguide.com.au/volkswagen/tiguan/car-dimensions/2008>

```js
{type:'Tigu',make:'Rahvavagun Tigu',body:'suv',price:5600,line:'Kodu seljas, kiiret pole.',drive:{speed:51.7,mass:1590,power:103,pull:.94,drive:'all',grip:1.04},hull:{size:[1.87,4.49],high:1.683},wheels:[.769,-1.302,1.302,.69],voice:['diesel'],lives:['suburb','flats','small','country'],many:3,paints:[0xc3c9cf,0x16181c,0xf1f1ec,0x4a4f57,0x4d3527]}
```

### Töötu Sahver (`Sahver`)

- Template: Toyota C-HR I 1.8 Hybrid, 2016-2023
- Size: 4360 x 1795 x 1555, wheelbase 2640; 1420 kg; tyre 215/60R17*
- Drives: 90 kW, front wheels, 0-100 km/h 11 s, 170 km/h, stops from 100 in 37* m
- petrol 1.8 hybrid; 5 seats; boot 377 l; price in the game 8400
- Seen: centre, suburb, blocks of flats; often: 3 (62 up to ten years old changed owner in April 2026)
- Colours: valge `#f1f1ec`, tumehall `#4a4f57`, must `#16181c`, hõbe `#c3c9cf`, punane `#b3262b`
- Sources: <https://www.auto-data.net/en/x-26895>, <https://www.parkers.co.uk/toyota/c-hr/suv-2017/excel-18-vvt-i-hybrid-122hp-auto-5d/specs/>

```js
{type:'Sahver',make:'Töötu Sahver',body:'suv',price:8400,line:'Kitsas, aga kõike leidub.',drive:{speed:47.2,mass:1420,power:90,pull:.88,drive:'front',grip:1.05},hull:{size:[1.85,4.42],high:1.555},wheels:[.762,-1.32,1.32,.69],voice:['i4'],lives:['centre','suburb','flats'],many:3,paints:[0xf1f1ec,0x4a4f57,0x16181c,0xc3c9cf,0xb3262b]}
```

### Sobilik Metsavaht (`Metsavaht`)

- Template: Subaru Forester III 2.0D, 2008-2013
- Size: 4560 x 1780 x 1700, wheelbase 2615; 1540 kg; tyre 215/65R16*
- Drives: 108 kW, all four wheels, 0-100 km/h 10.3 s, 186 km/h, stops from 100 in 39* m
- diesel 2.0; 5 seats; boot 450 l; price in the game 4800
- Seen: suburb, small town, country; often: 2 (judged; the Outback of the same make was fifteenth of the new cars of 2019)
- Colours: hõbe `#c3c9cf`, roheline `#2f4a3c`, must `#16181c`, tumesinine `#1f2f52`, valge `#f1f1ec`
- Sources: <https://www.auto-data.net/en/compare?carId1=17917>, <https://subarumedia.co.uk/models/archive-forester-2008-2011>

```js
{type:'Metsavaht',make:'Sobilik Metsavaht',body:'suv',price:4800,line:'Seeneline teab, miks.',drive:{speed:51.7,mass:1540,power:108,pull:.84,drive:'all',grip:1.04},hull:{size:[1.84,4.62],high:1.7},wheels:[.755,-1.308,1.308,.69],voice:['diesel'],lives:['suburb','small','country'],many:2,paints:[0xc3c9cf,0x2f4a3c,0x16181c,0x1f2f52,0xf1f1ec]}
```

### Rahvavagun Turist (`Turist`)

- Template: VW Touran I 2.0 TDI, 2003-2010
- Size: 4391 x 1794 x 1652, wheelbase 2678; 1561 kg; tyre 205/55R16*
- Drives: 103 kW, front wheels, 0-100 km/h 10.2 s, 200 km/h, stops from 100 in 39* m
- diesel 2.0; 7 seats; boot 695 l; price in the game 3000
- Seen: suburb, blocks of flats, small town; often: 3 (judged; VW is second of the makes in the used trade (877 in April 2026))
- Colours: hõbe `#c3c9cf`, tumesinine `#1f2f52`, must `#16181c`, tumehall `#4a4f57`, punane `#b3262b`
- Sources: <https://auto-data.net/en/volkswagen-touran-i-2.0-tdi-140hp-44603>, <https://www.cars-data.com/en/volkswagen-touran-1-9-tdi-105hp-highline-specs/53710>

```js
{type:'Turist',make:'Rahvavagun Turist',body:'suv',price:3000,line:'Kõik lapsed, kogu pagas, üks tuju.',drive:{speed:55.6,mass:1561,power:103,pull:1.01,drive:'front',grip:1.05},hull:{size:[1.85,4.45],high:1.652},wheels:[.762,-1.339,1.339,.63],top:[1.07,-1.35,-.55,1.85,2.12],voice:['diesel'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0x1f2f52,0x16181c,0x4a4f57,0xb3262b]}
```

## B2130: Old boxes and classics

### Higuli Kopikas (`Kopikas`)

- Template: VAZ-2101 1.2, 1970-1988
- Size: 4073 x 1611* x 1440*, wheelbase 2424; 950 kg; tyre 155/80R13*
- Drives: 46 kW, rear wheels, 0-100 km/h 21 s, 142 km/h, stops from 100 in 49* m
- petrol 1.2; 5 seats; boot 325* l; price in the game 1400
- Seen: blocks of flats, small town, country; often: 2 (23 260 VAZ in the register of 2009, 19 206 of them from before 1990)
- Colours: valge `#f1f1ec`, kirsipunane `#7a1f22`, beež `#b8ab8c`, helesinine `#8fb4cf`, roheline `#2f4a3c`
- Sources: <https://en.wikipedia.org/wiki/VAZ-2101>, <https://autodata1.com/en/car/vaz/2101/2101-12-62-hp>

```js
{type:'Kopikas',make:'Higuli Kopikas',body:'saloon',price:1400,line:'Maksab rohkem kui kopika.',drive:{speed:39.4,mass:950,power:46,pull:.55,drive:'rear',grip:.72,gears:4},hull:{size:[1.67,4.13],high:1.44},wheels:[.67,-1.212,1.212,.58],voice:['i4'],lives:['flats','small','country'],many:2,paints:[0xf1f1ec,0x7a1f22,0xb8ab8c,0x8fb4cf,0x2f4a3c]}
```

### Moskiito 2140 (`Moskiito`)

- Template: Moskvitš 2140 1.5, 1976-1988
- Size: 4250 x 1550 x 1480, wheelbase 2400*; 1080 kg; tyre 165/80R13*
- Drives: 55 kW, rear wheels, 0-100 km/h 19 s, 142 km/h, stops from 100 in 50* m
- petrol 1.5; 5 seats; boot 380* l; price in the game 800
- Seen: small town, country; often: 1, rare (judged; 13 of the make were registered in 2024)
- Colours: beež `#b8ab8c`, oranž `#c8571f`, valge `#f1f1ec`, helesinine `#8fb4cf`, roheline `#2f4a3c`
- Sources: <https://auto-data.net/en/moskvich-2140-1.5-75hp-15860>

```js
{type:'Moskiito',make:'Moskiito 2140',body:'saloon',price:800,line:'Piniseb, aga lendab.',drive:{speed:39.4,mass:1080,power:55,pull:.57,drive:'rear',grip:.73,gears:4},hull:{size:[1.61,4.31],high:1.48},wheels:[.64,-1.2,1.2,.59],voice:['i4'],lives:['small','country'],many:1,rare:true,paints:[0xb8ab8c,0xc8571f,0xf1f1ec,0x8fb4cf,0x2f4a3c]}
```

### Volang 24 (`Volang`)

- Template: GAZ-24 Volga, 1970-1985
- Size: 4735 x 1800 x 1490*, wheelbase 2800*; 1420* kg; tyre 205/70R14*
- Drives: 70 kW, rear wheels, 0-100 km/h 22.5* s, 145 km/h, stops from 100 in 50* m
- petrol 2.4; 5 seats; boot 500* l; price in the game 2400
- Seen: blocks of flats, small town, country; often: 1, rare (judged: an enthusiast's car now)
- Colours: must `#16181c`, valge `#f1f1ec`, beež `#b8ab8c`, helesinine `#8fb4cf`, hall `#7d858c`
- Sources: <https://en.wikipedia.org/wiki/GAZ-24>, <https://www.ultimatespecs.com/car-specs/GAZ/19986/GAZ-Volga-24.html>

```js
{type:'Volang',make:'Volang 24',body:'saloon',price:2400,line:'Direktor istub taga.',drive:{speed:40.3,mass:1420,power:70,pull:.42,drive:'rear',grip:.72,gears:4},hull:{size:[1.86,4.79],high:1.49},wheels:[.765,-1.4,1.4,.64],voice:['i4'],lives:['flats','small','country'],many:1,rare:true,paints:[0x16181c,0xf1f1ec,0xb8ab8c,0x8fb4cf,0x7d858c]}
```

### Volang Hirv (`Hirv`)

- Template: GAZ-21 Volga, 1956-1970
- Size: 4810 x 1800* x 1620*, wheelbase 2700; 1490 kg; tyre 185/80R15*
- Drives: 55 kW, rear wheels, 0-100 km/h 32* s, 130 km/h, stops from 100 in 54* m
- petrol 2.4; 5 seats; boot 400* l; price in the game 5800
- Seen: centre, small town; often: 1, rare (judged: weddings and summer days)
- Colours: kreem `#e6dcc0`, must `#16181c`, helesinine `#8fb4cf`, heleroheline `#9fb39a`, hall `#7d858c`
- Sources: <https://en.wikipedia.org/wiki/GAZ-21>, <https://cararac.com/spec/gaz/21/>

```js
{type:'Hirv',make:'Volang Hirv',body:'saloon',price:5800,line:'Pulmadeks ja paraadideks.',drive:{speed:36.1,mass:1490,power:55,pull:.5,drive:'rear',grip:.68,gears:3},hull:{size:[1.86,4.87],high:1.62},wheels:[.765,-1.35,1.35,.68],voice:['i4'],lives:['centre','small'],many:1,rare:true,paints:[0xe6dcc0,0x16181c,0x8fb4cf,0x9fb39a,0x7d858c]}
```

### Saabas 968 (`Saabas`)

- Template: ZAZ-968M, 1979-1994
- Size: 3765 x 1570* x 1400*, wheelbase 2160*; 840 kg; tyre 155/80R13*
- Drives: 30 kW, rear wheels, 0-100 km/h 32 s, 119 km/h, stops from 100 in 52* m
- petrol 1.2; 4 seats; boot 200* l; price in the game 500
- Seen: small town, country; often: 1, rare (judged: nearly gone, but everybody knows it)
- Colours: oranž `#c8571f`, valge `#f1f1ec`, helesinine `#8fb4cf`, beež `#b8ab8c`, kollane `#e3b62a`
- Sources: <https://www.auto-data.net/en/zaz-968m-1.2-v4-42hp-13958>

```js
{type:'Saabas',make:'Saabas 968',body:'saloon',doors:2,price:500,line:'Mootor on taga, pagas ees, lootus sees.',drive:{speed:33.1,mass:840,power:30,pull:.45,drive:'rear',grip:.67,gears:4},hull:{size:[1.63,3.83],high:1.4},wheels:[.65,-1.08,1.08,.58],voice:['i4'],lives:['small','country'],many:1,rare:true,paints:[0xc8571f,0xf1f1ec,0x8fb4cf,0xb8ab8c,0xe3b62a]}
```

### Higuli Nirvana (`Nirvana`)

- Template: VAZ-2121 Niva 1.6, 1977-
- Size: 3720 x 1680 x 1640*, wheelbase 2200; 1150 kg; tyre 175/80R16*
- Drives: 57 kW, all four wheels, 0-100 km/h 23 s, 132 km/h, stops from 100 in 48* m
- petrol 1.6; 4 seats; boot 265 l; price in the game 2200
- Seen: small town, country; often: 2 (VAZ was the ninth make of the register of 2009)
- Colours: valge `#f1f1ec`, kirsipunane `#7a1f22`, roheline `#2f4a3c`, beež `#b8ab8c`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/lada-niva-3-door-1.6-78hp-4x4-43354>

```js
{type:'Nirvana',make:'Higuli Nirvana',body:'suv',doors:2,price:2200,line:'Rahu leiab ka porist.',drive:{speed:36.7,mass:1150,power:57,pull:.37,drive:'all',grip:.8,gears:4},hull:{size:[1.74,3.78],high:1.64},wheels:[.705,-1.1,1.1,.69],voice:['i4'],lives:['small','country'],many:2,paints:[0xf1f1ec,0x7a1f22,0x2f4a3c,0xb8ab8c,0x1f2f52]}
```

### Higuli Peitel (`Peitel`)

- Template: VAZ-2109 1.5, 1987-2004
- Size: 4006* x 1650 x 1402*, wheelbase 2460*; 945 kg; tyre 165/70R13*
- Drives: 51 kW, front wheels, 0-100 km/h 14 s, 155 km/h, stops from 100 in 46* m
- petrol 1.5; 5 seats; boot 270* l; price in the game 950
- Seen: blocks of flats, small town, country; often: 1 (VAZ was the ninth make of the register of 2009)
- Colours: kirsipunane `#7a1f22`, valge `#f1f1ec`, tumesinine `#1f2f52`, roheline `#2f4a3c`, hõbe `#c3c9cf`
- Sources: <https://carsart.net/en/cars/lada/2109/9/1500cc-70hp>

```js
{type:'Peitel',make:'Higuli Peitel',body:'hatch',price:950,line:'Terav nurk igas ilmas.',drive:{speed:43.1,mass:945,power:51,pull:.79,drive:'front',grip:.78},hull:{size:[1.71,4.07],high:1.402},wheels:[.69,-1.23,1.23,.56],voice:['i4'],lives:['flats','small','country'],many:1,paints:[0x7a1f22,0xf1f1ec,0x1f2f52,0x2f4a3c,0xc3c9cf]}
```

### Merisiga Tammepakk (`Tammepakk`)

- Template: Mercedes-Benz W124 250 D, 1985-1993
- Size: 4740 x 1740 x 1446*, wheelbase 2800*; 1390 kg; tyre 195/65R15*
- Drives: 67 kW, rear wheels, 0-100 km/h 16.5 s, 175 km/h, stops from 100 in 43* m
- diesel 2.5; 5 seats; boot 520 l; price in the game 3800
- Seen: suburb, blocks of flats, small town, country; often: 2 (judged; Mercedes is sixth of the makes in the used trade (522 in April 2026))
- Colours: must `#16181c`, tumesinine `#1f2f52`, hõbe `#c3c9cf`, valge `#f1f1ec`, kirsipunane `#7a1f22`
- Sources: <https://auto-data.net/en/mercedes-benz-w124-250-d-90hp-12702>

```js
{type:'Tammepakk',make:'Merisiga Tammepakk',body:'saloon',price:3800,line:'Miljon kilomeetrit on sissesõit.',drive:{speed:48.6,mass:1390,power:67,pull:.76,drive:'rear',grip:.84},hull:{size:[1.8,4.8],high:1.446},wheels:[.735,-1.4,1.4,.63],voice:['diesel'],lives:['suburb','flats','small','country'],many:2,paints:[0x16181c,0x1f2f52,0xc3c9cf,0xf1f1ec,0x7a1f22]}
```

### Rahvavagun Kroket (`Kroket`)

- Template: VW Golf II 1.6, 1983-1992
- Size: 3985 x 1665 x 1415, wheelbase 2475*; 890 kg; tyre 175/70R13*
- Drives: 55 kW, front wheels, 0-100 km/h 13 s, 167 km/h, stops from 100 in 44* m
- petrol 1.6; 5 seats; boot 345 l; price in the game 1000
- Seen: blocks of flats, small town, country; often: 2 (9009 VWs from before 1990 in the register of 2009)
- Colours: punane `#b3262b`, valge `#f1f1ec`, tumesinine `#1f2f52`, hõbe `#c3c9cf`, roheline `#2f4a3c`
- Sources: <https://www.auto-data.net/en/compare?carId1=8761>

```js
{type:'Kroket',make:'Rahvavagun Kroket',body:'hatch',price:1000,line:'Minigolfi vanaisa.',drive:{speed:46.4,mass:890,power:55,pull:.82,drive:'front',grip:.82,gears:4},hull:{size:[1.73,4.04],high:1.415},wheels:[.698,-1.238,1.238,.58],voice:['i4'],lives:['flats','small','country'],many:2,paints:[0xb3262b,0xf1f1ec,0x1f2f52,0xc3c9cf,0x2f4a3c]}
```

### Õudi Sajaline (`Sajaline`)

- Template: Audi 100 C4 2.5 TDI, 1990-1994
- Size: 4790 x 1777 x 1430*, wheelbase 2687*; 1425 kg; tyre 195/65R15*
- Drives: 85 kW, front wheels, 0-100 km/h 11.1 s, 195 km/h, stops from 100 in 42* m
- diesel 2.5; 5 seats; boot 510 l; price in the game 1600
- Seen: blocks of flats, small town, country; often: 2 (Audi was third of the makes in the register of 2009 (47 356))
- Colours: kirsipunane `#7a1f22`, tumesinine `#1f2f52`, hõbe `#c3c9cf`, roheline `#2f4a3c`, must `#16181c`
- Sources: <https://www.auto-data.net/en/compare?carId1=4091>

```js
{type:'Sajaline',make:'Õudi Sajaline',body:'saloon',price:1600,line:'Sada muret, sada rõõmu.',drive:{speed:54.2,mass:1425,power:85,pull:1.06,drive:'front',grip:.87},hull:{size:[1.84,4.85],high:1.43},wheels:[.753,-1.343,1.343,.63],voice:['diesel'],lives:['flats','small','country'],many:2,paints:[0x7a1f22,0x1f2f52,0xc3c9cf,0x2f4a3c,0x16181c]}
```

## B2131: Electric, sports and luxury

### Nisujahu Leht (`Leht`)

- Template: Nissan Leaf I 24 kWh, 2011-2017
- Size: 4445 x 1770 x 1550, wheelbase 2700*; 1521* kg; tyre 205/55R16*
- Drives: 80 kW, front wheels, 0-100 km/h 11.5 s, 145 km/h, stops from 100 in 39* m
- electric, 24 kWh; 5 seats; boot 370* l; price in the game 4000
- Seen: centre, suburb, blocks of flats; often: 2 (judged; some 3300 electric cars in the country in October 2022)
- Colours: valge `#f1f1ec`, helesinine `#8fb4cf`, hõbe `#c3c9cf`, must `#16181c`, punane `#b3262b`
- Sources: <https://ev-database.org/car/1019/Nissan-Leaf-24-kWh>, <https://evkx.net/models/nissan/leaf/leaf_24_kwh/specifications/>

```js
{type:'Leht',make:'Nisujahu Leht',body:'hatch',price:4000,line:'Roheline isegi siis, kui on valge.',drive:{speed:40.3,mass:1521,power:80,pull:.76,motor:12.5,drive:'front',grip:1.02},hull:{size:[1.83,4.5],high:1.55},wheels:[.75,-1.35,1.35,.63],voice:['electric'],lives:['centre','suburb','flats'],many:2,paints:[0xf1f1ec,0x8fb4cf,0xc3c9cf,0x16181c,0xb3262b]}
```

### Mitusada Muna (`Muna`)

- Template: Mitsubishi i-MiEV, 2010-2015
- Size: 3475 x 1475 x 1610*, wheelbase 2550; 1110 kg; tyre 165/65R15*
- Drives: 49 kW, rear wheels, 0-100 km/h 15.9 s, 130 km/h, stops from 100 in 41* m
- electric, 16 kWh; 4 seats; boot 227 l; price in the game 2000
- Seen: suburb, small town; often: 2 (in 2011 the state ordered 507 of them for the social workers of over 200 municipalities)
- Colours: valge `#f1f1ec`, hõbe `#c3c9cf`, must `#16181c`, punane `#b3262b`
- Sources: <https://auto-data.net/en/mitsubishi-i-miev-16-kwh-67hp-20010>, <https://interregeurope.eu/good-practices/estonian-e-mobility-programme-elmo>

```js
{type:'Muna',make:'Mitusada Muna',body:'hatch',price:2000,line:'Vallavalitsus armastas seda.',drive:{speed:36.1,mass:1110,power:49,pull:.6,motor:12,drive:'rear',grip:.91},hull:{size:[1.54,3.54],high:1.61},wheels:[.603,-1.275,1.275,.6],top:[1.05,-1.3,-.55,1.25,1.62],voice:['electric'],lives:['suburb','small'],many:2,paints:[0xf1f1ec,0xc3c9cf,0x16181c,0xb3262b]}
```

### Tossuta Mudel Üü (`Tossutay`)

- Template: Tesla Model Y Long Range AWD, 2021-
- Size: 4751 x 1921 x 1624*, wheelbase 2890*; 2000 kg; tyre 255/45R19*
- Drives: 378 kW, all four wheels, 0-100 km/h 5 s, 217 km/h, stops from 100 in 36* m
- electric, 75 kWh*; 5 seats; boot 850* l; price in the game 14000
- Seen: centre, suburb, well-off; often: 3 (judged)
- Colours: valge `#f1f1ec`, must `#16181c`, tumehall `#4a4f57`, sinine `#2b4f8c`, punane `#b3262b`
- Sources: <https://www.evspecifications.com/en/model/328d3af>, <https://ev-database.org/car/1619/Tesla-Model-Y-Long-Range-AWD>

```js
{type:'Tossutay',make:'Tossuta Mudel Üü',body:'suv',price:14000,line:'Mudel 3 on nüüd suurem.',drive:{speed:60.3,mass:2000,power:378,pull:.52,motor:19.5,drive:'all',grip:1.12},hull:{size:[1.98,4.81],high:1.624},wheels:[.826,-1.445,1.445,.71],voice:['electric'],lives:['centre','suburb','rich'],many:3,paints:[0xf1f1ec,0x16181c,0x4a4f57,0x2b4f8c,0xb3262b]}
```

### Rahvavagun Idee 4 (`Idee`)

- Template: VW ID.4 Pro 77 kWh, 2021-
- Size: 4584 x 1852 x 1634, wheelbase 2771; 2110 kg; tyre 235/55R19*
- Drives: 150 kW, rear wheels, 0-100 km/h 8.5 s, 160 km/h, stops from 100 in 38* m
- electric, 77 kWh; 5 seats; boot 543 l; price in the game 12000
- Seen: centre, suburb, well-off; often: 2 (judged; VW was fourth of the makes among the new cars of 2025 (1184))
- Colours: valge `#f1f1ec`, tumehall `#4a4f57`, must `#16181c`, hõbe `#c3c9cf`, sinine `#2b4f8c`
- Sources: <https://www.evspecifications.com/en/model/bdadfe>

```js
{type:'Idee',make:'Rahvavagun Idee 4',body:'suv',price:12000,line:'Kolm eelmist ununesid.',drive:{speed:44.4,mass:2110,power:150,pull:.78,motor:14,drive:'rear',grip:1},hull:{size:[1.91,4.64],high:1.634},wheels:[.791,-1.385,1.385,.74],voice:['electric'],lives:['centre','suburb','rich'],many:2,paints:[0xf1f1ec,0x4a4f57,0x16181c,0xc3c9cf,0x2b4f8c]}
```

### Põrsas Taigen (`Taigen`)

- Template: Porsche Taycan 4S, 2020-
- Size: 4963 x 1966 x 1379*, wheelbase 2900*; 2140* kg; tyre 225/55R19*
- Drives: 390 kW, all four wheels, 0-100 km/h 4 s, 250 km/h, stops from 100 in 34* m
- electric, 79 kWh*; 4 seats; boot 400* l; price in the game 26000
- Seen: centre, well-off; often: 1, rare (judged)
- Colours: valge `#f1f1ec`, must `#16181c`, tumehall `#4a4f57`, tumesinine `#1f2f52`, sinine `#2b4f8c`
- Sources: <https://newsroom.porsche.com/en/2019/products/porsche-taycan-4s-electric-sports-car-entry-level-model-18901.html>

```js
{type:'Taigen',make:'Põrsas Taigen',body:'saloon',price:26000,line:'Kerkib ise, ilma pärmita.',drive:{speed:69.4,mass:2140,power:390,pull:.78,motor:20,drive:'all',grip:1.09},hull:{size:[2.03,5.02],high:1.379},wheels:[.848,-1.45,1.45,.73],voice:['electric'],lives:['centre','rich'],many:1,rare:true,paints:[0xf1f1ec,0x16181c,0x4a4f57,0x1f2f52,0x2b4f8c]}
```

### Mastaap Mikser (`Mikser`)

- Template: Mazda MX-5 NB 1.8, 1998-2005
- Size: 3975 x 1680 x 1225*, wheelbase 2265*; 1065 kg; tyre 195/50R15*
- Drives: 107 kW, rear wheels, 0-100 km/h 8.4 s, 208 km/h, stops from 100 in 37* m
- petrol 1.8; 2 seats; boot 144* l; price in the game 4400
- Seen: centre, suburb, well-off; often: 1, rare (judged: comes out in summer; to be modelled with its roof up)
- Colours: punane `#b3262b`, tumesinine `#1f2f52`, hõbe `#c3c9cf`, roheline `#2f4a3c`, must `#16181c`
- Sources: <https://www.auto-data.net/en/compare?carId1=11260>

```js
{type:'Mikser',make:'Mastaap Mikser',body:'coupe',price:4400,line:'Kaks kohta, null pagasit, palju naeru.',drive:{speed:57.8,mass:1065,power:107,pull:.7,drive:'rear',grip:1.03},hull:{size:[1.74,4.04],high:1.225},wheels:[.705,-1.133,1.133,.58],voice:['i4'],lives:['centre','suburb','rich'],many:1,rare:true,paints:[0xb3262b,0x1f2f52,0xc3c9cf,0x2f4a3c,0x16181c]}
```

### Vorst Mustikas (`Mustikas`)

- Template: Ford Mustang VI GT 5.0, 2015-2023
- Size: 4784 x 1916 x 1381*, wheelbase 2720*; 1720 kg; tyre 255/40R19*
- Drives: 310 kW, rear wheels, 0-100 km/h 4.8 s, 250* km/h, stops from 100 in 35* m
- petrol 5.0 V8; 4 seats; boot 408* l; price in the game 13000
- Seen: centre, well-off; often: 1, rare (judged: the loud one of a summer evening)
- Colours: punane `#b3262b`, must `#16181c`, kollane `#e3b62a`, valge `#f1f1ec`, tumesinine `#1f2f52`
- Sources: <https://www.auto-data.net/en/compare?carId1=22129>

```js
{type:'Mustikas',make:'Vorst Mustikas',body:'coupe',price:13000,line:'Kõlab nagu äike metsa all.',drive:{speed:69.4,mass:1720,power:310,pull:.94,drive:'rear',grip:1.09},hull:{size:[1.98,4.84],high:1.381},wheels:[.823,-1.36,1.36,.69],voice:['v8'],lives:['centre','rich'],many:1,rare:true,paints:[0xb3262b,0x16181c,0xe3b62a,0xf1f1ec,0x1f2f52]}
```

### Merisiga Ess-klaas (`Essklaas`)

- Template: Mercedes-Benz S W222 S 350 d, 2013-2020
- Size: 5116 x 1899 x 1496*, wheelbase 3035*; 1920 kg; tyre 245/55R17*
- Drives: 190 kW, rear wheels, 0-100 km/h 6.7 s, 250 km/h, stops from 100 in 36* m
- diesel 3.0; 5 seats; boot 510* l; price in the game 18000
- Seen: centre, well-off; often: 1 (judged)
- Colours: must `#16181c`, tumehall `#4a4f57`, hõbe `#c3c9cf`, tumesinine `#1f2f52`, valge `#f1f1ec`
- Sources: <https://www.auto-data.net/en/x-43411>

```js
{type:'Essklaas',make:'Merisiga Ess-klaas',body:'saloon',price:18000,line:'Minister sõidab taga.',drive:{speed:69.4,mass:1920,power:190,pull:.96,drive:'rear',grip:1.07},hull:{size:[1.96,5.18],high:1.496},wheels:[.815,-1.518,1.518,.7],voice:['i6'],lives:['centre','rich'],many:1,paints:[0x16181c,0x4a4f57,0xc3c9cf,0x1f2f52,0xf1f1ec]}
```

### Merisiga Kuubik (`Kuubik`)

- Template: Mercedes-AMG G 63 W463A, 2018-
- Size: 4881 x 1984 x 1969*, wheelbase 2890*; 2560* kg; tyre 275/50R20*
- Drives: 430 kW, all four wheels, 0-100 km/h 4.5 s, 220 km/h, stops from 100 in 38* m
- petrol 4.0 V8; 5 seats; boot 667* l; price in the game 30000
- Seen: centre, well-off; often: 1, rare (judged)
- Colours: must `#16181c`, valge `#f1f1ec`, tumehall `#4a4f57`, hõbe `#c3c9cf`, oliiv `#5b6040`
- Sources: <https://www.auto-data.net/en/compare?carId1=35402>

```js
{type:'Kuubik',make:'Merisiga Kuubik',body:'suv',price:30000,line:'Aerodünaamika on arvamus.',drive:{speed:61.1,mass:2560,power:430,pull:.87,drive:'all',grip:1.1},hull:{size:[2.04,4.94],high:1.969},wheels:[.857,-1.445,1.445,.78],top:[1.35,-.85,-.5,2.25,2.33],voice:['v8'],lives:['centre','rich'],many:1,rare:true,paints:[0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf,0x5b6040]}
```

### Luksus Relaks (`Relaks`)

- Template: Lexus RX III 450h, 2009-2015
- Size: 4770 x 1885 x 1685*, wheelbase 2740*; 2155 kg; tyre 235/60R18*
- Drives: 220 kW, all four wheels, 0-100 km/h 7.8 s, 200 km/h, stops from 100 in 39* m
- petrol 3.5 hybrid; 5 seats; boot 446 l; price in the game 10000
- Seen: centre, suburb, well-off; often: 2 (judged)
- Colours: valge `#f1f1ec`, must `#16181c`, hõbe `#c3c9cf`, beež `#b8ab8c`, tumehall `#4a4f57`
- Sources: <https://www.auto-data.net/en/compare?carId1=5888>

```js
{type:'Relaks',make:'Luksus Relaks',body:'suv',price:10000,line:'Vaikus on lisavarustus, mis töötab.',drive:{speed:55.6,mass:2155,power:220,pull:.66,drive:'all',grip:1.02},hull:{size:[1.95,4.83],high:1.685},wheels:[.807,-1.37,1.37,.74],voice:['i6'],lives:['centre','suburb','rich'],many:2,paints:[0xf1f1ec,0x16181c,0xc3c9cf,0xb8ab8c,0x4a4f57]}
```

## B2132: Vans, off-roaders, rarities and what was missing

### Rahvavagun Kolija (`Kolija`)

- Template: VW Transporter T5 Caravelle 2.5 TDI 130, 2003-2009
- Size: 4890 x 1904 x 1970*, wheelbase 3000*; 2060 kg; tyre 205/65R16*
- Drives: 96 kW, front wheels, 0-100 km/h 15.3 s, 168 km/h, stops from 100 in 42* m
- diesel 2.5; 9 seats; boot 1000* l; price in the game 6200
- Seen: suburb, blocks of flats, small town, country; often: 3 (judged: the van of every builder and band)
- Colours: valge `#f1f1ec`, hõbe `#c3c9cf`, tumesinine `#1f2f52`, punane `#b3262b`, tumehall `#4a4f57`
- Sources: <https://www.auto-data.net/en/volkswagen-caravelle-t5-2.5-tdi-130hp-49253>, <https://www.auto-data.net/en/volkswagen-caravelle-t5-long-2.5-tdi-130hp-49268>

```js
{type:'Kolija',make:'Rahvavagun Kolija',body:'suv',price:6200,line:'Sõbrad helistavad ainult kolimise ajal.',drive:{speed:46.7,mass:2060,power:96,pull:.83,drive:'front',grip:.98},hull:{size:[1.96,4.95],high:1.97},wheels:[.817,-1.5,1.5,.67],top:[1.27,-1.85,-1.05,2.25,2.36],voice:['diesel'],lives:['suburb','flats','small','country'],many:3,paints:[0xf1f1ec,0xc3c9cf,0x1f2f52,0xb3262b,0x4a4f57]}
```

### Sidrun Berliiner (`Berliiner`)

- Template: Citroën Berlingo II 1.6 HDi 90, 2008-2018
- Size: 4380 x 1810 x 1801, wheelbase 2728; 1407 kg; tyre 195/65R15*
- Drives: 66 kW, front wheels, 0-100 km/h 14.3 s, 160 km/h, stops from 100 in 41* m
- diesel 1.6; 5 seats; boot 642 l; price in the game 2800
- Seen: suburb, blocks of flats, small town, country; often: 3 (among the five most sold new cars of 2019 (the next generation))
- Colours: valge `#f1f1ec`, hõbe `#c3c9cf`, tumesinine `#1f2f52`, punane `#b3262b`, beež `#b8ab8c`
- Sources: <https://auto-data.net/en/citroen-berlingo-ii-1.6-hdi-90hp-15152>

```js
{type:'Berliiner',make:'Sidrun Berliiner',body:'suv',price:2800,line:'Moosiga täidetud kaubik.',drive:{speed:44.4,mass:1407,power:66,pull:.92,drive:'front',grip:1},hull:{size:[1.87,4.44],high:1.801},wheels:[.77,-1.364,1.364,.63],top:[1.18,-1.45,-.7,2,2.12],voice:['diesel'],lives:['suburb','flats','small','country'],many:3,paints:[0xf1f1ec,0xc3c9cf,0x1f2f52,0xb3262b,0xb8ab8c]}
```

### Töötu Maaristleja (`Maaristleja`)

- Template: Toyota Land Cruiser 150 3.0 D-4D, 2009-2015
- Size: 4760* x 1885 x 1890*, wheelbase 2790*; 2125* kg; tyre 265/65R17*
- Drives: 140 kW, all four wheels, 0-100 km/h 10.6 s, 175 km/h, stops from 100 in 42* m
- diesel 3.0; 7 seats; boot 621 l; price in the game 12500
- Seen: suburb, well-off, small town, country; often: 2 (judged: farms and hunters)
- Colours: must `#16181c`, valge `#f1f1ec`, hõbe `#c3c9cf`, tumehall `#4a4f57`, beež `#b8ab8c`
- Sources: <https://www.auto-data.net/en/toyota-land-cruiser-prado-j150-5-door-3.0-d-4d-190hp-4wd-46917>

```js
{type:'Maaristleja',make:'Töötu Maaristleja',body:'suv',price:12500,line:'Merd pole vaja, maad on küllalt.',drive:{speed:48.6,mass:2125,power:140,pull:.81,drive:'all',grip:.98},hull:{size:[1.95,4.82],high:1.89},wheels:[.807,-1.395,1.395,.78],voice:['i6'],lives:['suburb','rich','small','country'],many:2,paints:[0x16181c,0xf1f1ec,0xc3c9cf,0x4a4f57,0xb8ab8c]}
```

### Uisapäisa 469 (`Uisapaisa`)

- Template: UAZ-469B / 31512, 1972-2003
- Size: 4025 x 1785 x 2015, wheelbase 2380; 1650* kg; tyre 215/90R15*
- Drives: 55 kW, all four wheels, 0-100 km/h 39* s, 110 km/h, stops from 100 in 54* m
- petrol 2.4; 7 seats; boot 300* l; price in the game 1900
- Seen: country, small town; often: 1, rare (judged: old forest and army hands)
- Colours: oliiv `#5b6040`, roheline `#2f4a3c`, liiv `#c7b58c`, valge `#f1f1ec`, hall `#7d858c`
- Sources: <https://en.wikipedia.org/wiki/UAZ-469>, <https://cararac.com/spec/uaz/31512/>

```js
{type:'Uisapaisa',make:'Uisapäisa 469',body:'suv',price:1900,line:'Uksed on soovituslikud.',drive:{speed:30.6,mass:1650,power:55,pull:.18,drive:'all',grip:.72,gears:4},hull:{size:[1.84,4.08],high:2.015},wheels:[.757,-1.19,1.19,.77],top:[1.27,-.72,-.5,1.8,1.9],voice:['i4'],lives:['country','small'],many:1,rare:true,paints:[0x5b6040,0x2f4a3c,0xc7b58c,0xf1f1ec,0x7d858c]}
```

### Nutikas Kahele (`Nutikas`)

- Template: Smart Fortwo 451 1.0, 2007-2014
- Size: 2695 x 1559 x 1542, wheelbase 1867; 750 kg; tyre 155/60R15*
- Drives: 52 kW, rear wheels, 0-100 km/h 13.3* s, 145 km/h, stops from 100 in 40* m
- petrol 1.0; 2 seats; boot 220 l; price in the game 2050
- Seen: centre, suburb; often: 1, rare (judged: a city car one remembers)
- Colours: must `#16181c`, valge `#f1f1ec`, punane `#b3262b`, hõbe `#c3c9cf`, kollane `#e3b62a`
- Sources: <https://auto-data.net/en/smart-fortwo-ii-coupe-c451-1.0i-71hp-14864>

```js
{type:'Nutikas',make:'Nutikas Kahele',body:'hatch',doors:2,price:2050,line:'Pargib risti, naerab pikuti.',drive:{speed:40.3,mass:750,power:52,pull:.54,drive:'rear',grip:.99},hull:{size:[1.62,2.75],high:1.542},wheels:[.644,-.933,.933,.57],top:[1,-.95,-.35,.85,1.2],voice:['i4'],lives:['centre','suburb'],many:1,rare:true,paints:[0x16181c,0xf1f1ec,0xb3262b,0xc3c9cf,0xe3b62a]}
```

### Miniatuur Kuppel (`Kuppel`)

- Template: Mini Cooper R56 1.6, 2006-2013
- Size: 3699 x 1683 x 1407, wheelbase 2467; 1065 kg; tyre 175/65R15*
- Drives: 88 kW, front wheels, 0-100 km/h 9.1 s, 203 km/h, stops from 100 in 37* m
- petrol 1.6; 4 seats; boot 160 l; price in the game 3900
- Seen: centre, suburb, well-off; often: 2 (judged)
- Colours: punane `#b3262b`, roheline `#2f4a3c`, must `#16181c`, valge `#f1f1ec`, hõbe `#c3c9cf`
- Sources: <https://www.auto-data.net/en/mini-hatch-r56-cooper-1.6-i-16v-120hp-15327>

```js
{type:'Kuppel',make:'Miniatuur Kuppel',body:'hatch',doors:2,price:3900,line:'Väike auto, suur suhtumine.',drive:{speed:56.4,mass:1065,power:88,pull:.9,drive:'front',grip:1.03},hull:{size:[1.74,3.76],high:1.407},wheels:[.707,-1.234,1.234,.61],voice:['i4'],lives:['centre','suburb','rich'],many:2,paints:[0xb3262b,0x2f4a3c,0x16181c,0xf1f1ec,0xc3c9cf]}
```

### Sobilik Impulss (`Impulss`)

- Template: Subaru Impreza WRX STI GD, 2002-2005
- Size: 4415 x 1740 x 1440*, wheelbase 2525*; 1470 kg; tyre 225/45R17*
- Drives: 195 kW, all four wheels, 0-100 km/h 5.5 s, 244 km/h, stops from 100 in 36* m
- petrol 2.0 turbo; 5 seats; boot 401* l; price in the game 8000
- Seen: suburb, blocks of flats, small town; often: 1, rare (judged: the rally car of a rally country)
- Colours: erksinine `#1f5fd6`, hõbe `#c3c9cf`, must `#16181c`, valge `#f1f1ec`
- Sources: <https://www.auto-data.net/en/subaru-impreza-ii-facelift-2002-wrx-sti-2.0-265hp-awd-16082>

```js
{type:'Impulss',make:'Sobilik Impulss',body:'saloon',price:8000,line:'Parkla tähelend.',drive:{speed:67.8,mass:1470,power:195,pull:.86,drive:'all',grip:1.04},hull:{size:[1.8,4.47],high:1.44},wheels:[.735,-1.262,1.262,.63],voice:['i4'],lives:['suburb','flats','small'],many:1,rare:true,paints:[0x1f5fd6,0xc3c9cf,0x16181c,0xf1f1ec]}
```

### Mastaap Kuus (`Kuus`)

- Template: Mazda 6 III GJ 2.2 Skyactiv-D 150, 2012-2018
- Size: 4870 x 1840 x 1450*, wheelbase 2830*; 1420 kg; tyre 225/55R17*
- Drives: 110 kW, front wheels, 0-100 km/h 9 s, 211 km/h, stops from 100 in 37* m
- diesel 2.2; 5 seats; boot 489 l; price in the game 7000
- Seen: suburb, blocks of flats, small town; often: 3 (Mazda was eighth of the makes in the register of 2009 (24 171))
- Colours: kirsipunane `#7a1f22`, must `#16181c`, valge `#f1f1ec`, tumehall `#4a4f57`, hõbe `#c3c9cf`
- Sources: <https://www.auto-data.net/en/mazda-6-iii-sedan-gj-2.2-skyactiv-d-150hp-i-eloop-18093>

```js
{type:'Kuus',make:'Mastaap Kuus',body:'saloon',price:7000,line:'Punane on ainuõige toon.',drive:{speed:58.6,mass:1420,power:110,pull:.97,drive:'front',grip:1.03},hull:{size:[1.9,4.93],high:1.45},wheels:[.785,-1.415,1.415,.68],voice:['diesel'],lives:['suburb','flats','small'],many:3,paints:[0x7a1f22,0x16181c,0xf1f1ec,0x4a4f57,0xc3c9cf]}
```

### Kahju Faabula (`Faabula`)

- Template: Škoda Fabia II 1.4 16V, 2007-2014
- Size: 3992 x 1642 x 1498, wheelbase 2462; 1060 kg; tyre 165/70R14*
- Drives: 63 kW, front wheels, 0-100 km/h 12.3 s, 174 km/h, stops from 100 in 39* m
- petrol 1.4; 5 seats; boot 300* l; price in the game 2100
- Seen: suburb, blocks of flats, small town; often: 3 (Škoda is fourth of the makes in the used trade (646 in April 2026))
- Colours: hõbe `#c3c9cf`, valge `#f1f1ec`, punane `#b3262b`, helesinine `#8fb4cf`, tumehall `#4a4f57`
- Sources: <https://www.auto-data.net/en/skoda-fabia-ii-1.4-i-16v-86hp-14131>

```js
{type:'Faabula',make:'Kahju Faabula',body:'hatch',price:2100,line:'Moraal: hoolda õigel ajal.',drive:{speed:48.3,mass:1060,power:63,pull:.86,drive:'front',grip:1},hull:{size:[1.7,4.05],high:1.498},wheels:[.686,-1.231,1.231,.59],voice:['i4'],lives:['suburb','flats','small'],many:3,paints:[0xc3c9cf,0xf1f1ec,0xb3262b,0x8fb4cf,0x4a4f57]}
```

### Datša Tolmulapp (`Tolmulapp`)

- Template: Dacia Duster I 1.5 dCi 4x4, 2010-2017
- Size: 4315 x 1822 x 1625, wheelbase 2673*; 1294 kg; tyre 215/65R16*
- Drives: 81 kW, all four wheels, 0-100 km/h 12.5 s, 168 km/h, stops from 100 in 41* m
- diesel 1.5; 5 seats; boot 408 l; price in the game 4300
- Seen: suburb, blocks of flats, small town, country; often: 3 (twelfth of the new cars of 2019 (the next generation))
- Colours: valge `#f1f1ec`, tumehall `#4a4f57`, pruun `#4d3527`, hõbe `#c3c9cf`, oranž `#c8571f`
- Sources: <https://www.auto-data.net/en/dacia-duster-1.5-dci-110hp-fap-4x4-18003>, <https://topgear.com/car-reviews/dacia/duster/15-dci-110-ambiance-5dr-4x4/spec-0>

```js
{type:'Tolmulapp',make:'Datša Tolmulapp',body:'suv',price:4300,line:'Odav, aus ja alati veidi tolmune.',drive:{speed:46.7,mass:1294,power:81,pull:.71,drive:'all',grip:.93},hull:{size:[1.88,4.38],high:1.625},wheels:[.776,-1.337,1.337,.69],voice:['diesel'],lives:['suburb','flats','small','country'],many:3,paints:[0xf1f1ec,0x4a4f57,0x4d3527,0xc3c9cf,0xc8571f]}
```
