// B2321: the trail along the Mustamäe slope and through the pines of Nõmme to Glehn's castle.
export default {
  id:'nomme',name:'Mustamäe nõlva rada',short:'Nõmme-Mustamäe',where:'Tallinn, Nõmme ja Mustamäe piiril',
  say:'Männid, liiv ja pikk nõlv. Lõpus ootab loss, mille härra ehitas endale ise.',
  osm:{via:[[-2417,5357],[-2537,5325],[-3050,5230],[-3600,5180],[-4180,5180]]},
  deck:{wide:1.5,lay:'across'},
  mark:{colour:0xc8342b,every:130},
  plants:{bog:{},wood:{mustikas:5,pohl:4,kanarbik:3,sammal:3,kabi:3}},
  birds:[['rasvatihane',24.68184,59.39096,1],['mustrastas',24.6700,59.3925,8]],
  beasts:[['orav',24.6760,59.3917,6,90]],
  boards:[
    {at:[-2450,5350],title:'Liivane Nõmme',text:'See liiv on pärit mere põhjast. Kui vesi taandus, kuhjas tuul selle luideteks ja mänd hoiab neid paigal. Kui mändi ei oleks, oleks sul praegu liiv silmas.'},
    {at:[-2900,5250],title:'Mänd',text:'Mänd heidab alumised oksad ära, sest varjus ei ole neist tulu. Nii jääb tüvi paljaks ja õhtupäike värvib selle oranžiks.',book:['bird','kirjurahn']},
    {at:[-3300,5200],title:'Nõlv',text:'Siin lõpeb kõrge maa järsku. Nõlva all tulevad välja allikad ja seal kasvavad lepad, üleval kasvavad männid. Paarkümmend meetrit vahet ja täiesti teine seltskond.'},
    {at:[-3700,5180],title:'Händkaku puu',text:'Vana puutüügas ei ole prügi, vaid korter. Alumisel korrusel elavad putukad, keskmisel rähn ja ülemisel händkakk. Üürivõlglased sööb ära ülemine korrus.',book:['bird','kakk']},
    {at:[-4100,5180],title:'Glehni loss',text:'Nikolai von Glehn rajas Nõmme ja ehitas 1886. aastal siia mäele oma lossi, omaenda jooniste järgi. Parki tegi ta kivist Kalevipoja ja krokodilli. Keegi ei julgenud küsida, miks krokodilli.'}
  ]
}
