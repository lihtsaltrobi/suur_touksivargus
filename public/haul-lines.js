// B2113: what is said on a long haul: the dispatcher over the radio, and the loads that can speak. Made up; every line is one breath long.
export const radio=[
  'Kohvi termoses on? Hea. Ilma kohvita on Eesti kaks korda pikem.',
  'Kui keegi vilgutab, siis vilguta vastu. Nii tekivad sõprused.',
  'Ma nägin su täppi kaardil. Ilus sirge täpp.',
  'Küünarnukk aknast välja ja olemegi pildil.',
  'Mu ema küsib, kas sa sööd korralikult.',
  'Kui teine rekka tervitab, tõsta sõrm. Üks. Õige sõrm.',
  'Mul on siin rahulik. Väga rahulik. Räägi midagi.',
  'Maantee on pikk, aga vähemalt otsa ei saa.',
  'Raadios lubati päikest. Ei öelnud, millal.',
  'Kes ees, see mees. Kes taga, see rekka.',
  'Sul läheb hästi. Ära seda kellelegi ütle.',
  'Tõuks möödus sinust? Las läheb. Tal ei ole haagist.'
]
export const said={
  luugid:['Kaevukaas on ümmargune, et ta auku ei kukuks. Rekka ei ole.','Sinu taga on kakskümmend kuus tonni vaikust.'],
  klaas:['Kuula. Kui midagi ei kuule, on klaas terve.','Klaas on nagu mu õde. Üks koputus ja nädal vaikust.'],
  piim:['Kui ta loksub, siis oota. Laine tuleb järele.','Või tehakse ka nii, aga mitte täna.'],
  palgid:['Need palgid nägid enne sind sadat talve. Ole viisakas.','Kõrge koorem, madal kiirus. Vanaema õpetus.'],
  lehmad:['Üks neist on Mustik. Mustik ei salli kurve.','Kui taga läheb vaikseks, siis nad arutavad sind.'],
  maasikad:['Marjad ei oota. Moos ootab, aga moosi ei tellitud.','Üks karp on minu oma. Ma loen nad üle.']
}
Object.assign(said,{
  jaatis:['Kui kuuled tilkumist, siis ära vaata. Sõida.','Üks karp on vanilje. Ülejäänud on kahetsus.'],
  siirup:['Siirup ei kiirusta. Kurvis tuleb ta sulle meelde.','Kakskümmend seitse tonni magusat. Pannkoogid ootavad.'],
  bensiin:['Sinu taga on palju bensiini. Sinu ees on palju teed. Hoia neid lahus.','Tunnel on lühem. Meie läheme ringi.'],
  raketid:['Kui taga plaksub, siis ära aplodeeri. Peatu.','Rakett on kannatlik. Kuni ta enam ei ole.'],
  katel:['Katel on sinust laiem. Ära võta isiklikult.','Vastutulija hoiab hinge kinni. Sina ka.'],
  purjekas:['Laev maanteel. Lokaator on segaduses.','Tuul on soodne. Purje ära tõsta.'],
  elevant:['Elevant mäletab kõike. Eriti auke.','Kui ta londiga koputab, tahab ta porgandit. Mina tahaks ka.'], // B2116
  tiivik:['Tuuliku laba ühes tükis. Ülejäänud tuulik ootab ja vihiseb.','Saateauto vilgub ees. Tema teab teed. Loodame.'],
  lava:['Koor on juba kohal ja laulab lava ootuses. Kolmas salm käib.','Kui lava hilineb, lauldakse muru peal. Muru ei ole nõus.']
})
export const cows=['Muu!','Muuu …','Muu?!','Muuuu!']
export const loud={
  bump:{lehmad:'Lehmad: „Muuu!“ See oli kaebus',klaas:'Klirr! See oli aken',piim:'Piim lõi vastu seina',palgid:'Palgid nihkusid',maasikad:'Mõni mari sai moosiks',luugid:'Kaevukaaned kolksatasid',jaatis:'Jäätisekarbid paukusid',siirup:'Siirup mütsatas vastu seina',bensiin:'Bensiin loksatas. Kõigil jäi hing kinni',raketid:'Üks rakett sisises',katel:'Katel kõlises nagu kirikukell',purjekas:'Laev lõi vastu tuge',elevant:'Elevant ohkas nii, et rekka vajus',tiivik:'Laba kõmises nagu tühi tünn',lava:'Üks trumm läks lahti ja mängib'},
  lean:{lehmad:'Lehmad vajusid kõik ühte külge',klaas:'Klaas nihkus kurvis',piim:'Piim loksub · sõida sirgelt',palgid:'Palgid ragisevad',maasikad:'Kastid nihkusid',luugid:'Koorem nihkus',jaatis:'Jäätis vajus viltu',siirup:'Siirup vajub kurvi · aeglasemalt',bensiin:'Bensiin loksub · sõida sirgelt',raketid:'Raketid veeresid ühte külge',katel:'Ketid ragisevad',purjekas:'Laev kaldub nagu merel',elevant:'Elevant astus teisele jalale',tiivik:'Laba kõigub · aeglasemalt',lava:'Lavapoodiumid nihkusid'},
  brake:{lehmad:'Lehmad kukkusid ettepoole. Nad jätavad meelde',klaas:'Klaas lõi pidurdades kokku',piim:'Piim lõi ette',palgid:'Palgid libisesid ette',maasikad:'Kastid sõitsid ette',luugid:'Koorem libises ette',jaatis:'Karbid sõitsid ette',siirup:'Siirup jõudis pidurdamisele järele',bensiin:'Bensiin lõi ette',raketid:'Kastid lõid kokku',katel:'Katel tahtis edasi sõita',purjekas:'Laev tahtis ankrust lahti',elevant:'Elevant istus maha',tiivik:'Rihmad venisid',lava:'Kõlarid sõitsid ette'}
}
// Malle when a load has come to the dock: by its state and how neatly it was set down.
export const thanks=({state,clean,late,how})=>how==='spoilt'?'Sellest koormast ei taha keegi rääkida. Mina ka mitte.':state<50?'Midagi jõudis kohale. Midagi mitte.':late?'Kohal ta on. Kellaaeg ka.':clean&&state>=97?'Puhas töö. Selle pildi panen seinale.':clean?'Ilus parkimine. Koorem elab ka.':state>=97?'Terve koorem. Sild kannatas ära.':'Kohal ja peaaegu terve. Võtan.'
export const greet=['Tere! Mina olen Malle. Mul on rekkaid rohkem kui juhte.']
