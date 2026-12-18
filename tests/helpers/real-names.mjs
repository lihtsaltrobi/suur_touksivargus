// B1457, B1480: real brands, banks, insurers, telecoms, shops, drinks, parties and politicians that a street advert
// or an election poster could be tempted to copy. Whole words, any case; tests/ads.test.mjs and posters.test.mjs.
// Common Estonian words among the surnames (kallas, kiik, ligi, koos, meri) are left out or kept as full names.
export const real=['Saku','A\\. Le Coq','Le Coq','Viru Valge','Vana Tallinn','Kalev','Salvest','Rimi','Maxima','Selver','Lidl','Prisma',
  'Swedbank','SEB','LHV','Luminor','Citadele','Coop','Inbank','Bigbank','If','ERGO','Seesam','BTA','Gjensidige','Compensa','Salva',
  'Telia','Elisa','Tele2','Wolt','Hesburger','McDonald','Coca','Pepsi','Fanta','Sprite','Red Bull','Fazer','Tere','Farmi','Valio',
  'Rakvere','Nõo','Värska','Kelluke','Linnamäe','Premia','Balbiino','Laima','Põltsamaa','Felix','Härma','Tallegg','Ösel','Liviko',
  'Pühaste','Põhjala','Olvi','Heineken','Carlsberg','Utenos','Kännu Kukk','Reval','Isamaa','Keskerakond','Reformierakond','EKRE',
  'SDE','Eesti 200','Parempoolsed','Rohelised','Kallas','Ratas','Michal','Helme','Karis','Bolt','Circle K','Neste','Alexela','Olerex',
  'Apollo','Rahva Raamat','Telliskivi Õlu','R-Kiosk','Narva Rahvapank','Kaubamaja','Stockmann','Ikea','Jysk','Pepco','Bauhof',
  // B1480: more Estonian parties past and present, and politicians, mayors and presidents.
  'Keskpartei','Reformipartei','Sotsiaaldemokraat\\p{L}*','Konservatiiv\\p{L}*','Rahvaerakond','Vabaerakond','Res Publica','IRL',
  'Koonderakond','Mõõdukad','Rahvaliit','Erakond Koos','Elurikkuse Erakond','Vasakpartei','Kristlikud Demokraadid','Eestimaa Rohelised',
  'Erakond Eesti Kristlikud','Põllumeeste Kogu','Rahvarinne','Rohelised','Kaja Kallas','Kristen Michal','Jüri Ratas','Mart Helme',
  'Martin Helme','Alar Karis','Kaljulaid','Ilves','Rüütel','Lennart Meri','Savisaar','Ansip','Rõivas','Reinsalu','Kõlvart','Tsahkna',
  'Ossinovski','Läänemets','Seeder','Hussar','Pevkur','Võrklaev','Keldo','Stoicescu','Joaquin','Tanel Kiik','Jürgen Ligi','Simson',
  'Aab','Kross','Kaljurand','Paet','Tarand','Korb','Vseviov','Odinets','Poolamets','Kersna','Kovalenko','Tõnis Lukas','Mihhail',
  // and some famous foreign ones
  'Trump','Putin','Biden','Obama','Merkel','Macron','Zelensk\\p{L}*','Orbán','Orban','Navalny','Lenin','Stalin','Kokoomus','Perussuomalaiset',
  'CDU','AfD','Fidesz','Labour','Tories']
export const words=new RegExp('(^|[^\\p{L}])('+real.join('|')+')(?![\\p{L}])','iu')
