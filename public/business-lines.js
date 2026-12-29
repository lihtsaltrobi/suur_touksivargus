// B2087: the words of the people round a business: those who work there, and those who turn up. Each line has one voice (m a man's, w a
// woman's) and holds no number and no name of a player, so that it can be recorded (tools/voice-lines.mjs --add business).
// Everybody is made up and grown up. A name goes with the model: 0 a man, 1 a woman.
export const names=[
  ['Rando','Kaupo','Uno','Taivo','Heiki','Margus','Endel','Priidik','Silver','Kustas'],
  ['Helve','Kersti','Luule','Merle','Sirje','Triin','Õnne','Virve','Katre','Maire']]
export const surnames=['Rattapuu','Kiirkäik','Akutäis','Pidurdaja','Sadulsepp','Lenksaar','Kummikas','Mutrivõti','Teibioja','Laadimägi','Kruvikas','Põikpuu','Hoolas','Varajane','Pikkpea','Tuulekoda']
// What one is good at and what not: a word for the app, and what they say when they come to ask for work.
export const good={
  quick:{name:'Kiire',line:'Toob tõuksi peaaegu poole kiiremini',m:'Ma olen kiire. Enne kui sa küsid, on tehtud.',w:'Minu järel jääb ainult tuul ja vahel ka kindad.'},
  neat:{name:'Hoolas',line:'Vaatab tõuksid enne välja laskmist üle: katki läheb vähem',m:'Ma keeran iga kruvi üle. Kaks korda.',w:'Kui pidur kriuksub, siis ma enne ei maga.'},
  hands:{name:'Kuldsed käed',line:'Parandab katkised hallis ise ära',m:'Anna mulle kruvikeeraja ja ära räägi minuga.',w:'Mul on kodus kolm röstrit. Kõik on minu tehtud.'},
  night:{name:'Öökull',line:'Töötab ka öösel',m:'Öösel on vaikne. Öösel ma alles ärkan.',w:'Magan siis, kui teised koosolekut peavad.'}}
export const bad={
  late:{name:'Magab sisse',line:'Tuleb tööle alles kella üheteistkümneks',m:'Enne ühtteist ära helista. Ma ei vasta.',w:'Mu äratuskell on väga viisakas. Liiga viisakas.'},
  forgets:{name:'Hajameelne',line:'Jätab ühe tõuksi alati linna',m:'Midagi pidin veel ütlema. Ei tule meelde.',w:'Ma kirjutan kõik üles. Siis kaotan paberi ära.'},
  clumsy:{name:'Kohmakas',line:'Iga kaheksas tõuks läheb tema käes katki',m:'Vahel midagi kukub. Aga harva sama asi kaks korda.',w:'See oli juba enne katki. Peaaegu alati.'},
  rain:{name:'Pelgab vihma',line:'Vihmaga töötab poole aeglasemalt',m:'Vihmas lähevad juuksed sassi. Siis ei tule tööst midagi.',w:'Ma ei ole suhkrust, aga päris kindel ma selles ei ole.'},
  grump:{name:'Torisev',line:'Tuju läheb kergesti ära',m:'Mina ei virise. Mina teatan.',w:'Kõik on hästi. See ongi kahtlane.'}}
// What they say when one stops by, by what they are doing and how they feel.
export const said={
  fetch:{m:'Siin ta vedeles, näoga vastu äärekivi. Kohe sõidab koju.',w:'Uus aku sisse ja minekut. Tal on veel plaane.'},
  hall:{m:'Hallis on vaikne. Isegi teip ei krõbise.',w:'Kõik on reas nagu lasteaias pärast jalutuskäiku.'},
  mend:{m:'Ära hinga peale, see kruvi on tundlik.',w:'Ta elab. Kuuled? Ta piiksus!'},
  glad:{m:'Hea töö, hea rahvas. Emale ma muidugi kurdan ikka.',w:'Tead, ma laulan juba tööle tulles. Naabrid paluvad, et ei laulaks.'},
  tired:{m:'Mu jalad räägivad minuga. Nad ütlevad koledaid asju.',w:'Täna oli tõukse rohkem kui mul sõrmi. Ja varbaid.'},
  angry:{m:'Ausalt? Ma vaatan juba teisi kuulutusi.',w:'Kui nii edasi läheb, siis homme mind siin ei ole.'},
  unpaid:{m:'Palk jäi tulemata. Pood aga hinda ei oota.',w:'Palgapäev oli. Palka ei olnud.'},
  praised:{m:'Oh. Aitäh. Ma ei tea, mida kätega teha.',w:'Kirjuta see paberile, ma panen külmkapile.'},
  off:{m:'Vaba päev? Ma lähen kalale. Või vähemalt mõtlen kalast.',w:'Vaba päev! Ma lähen koju ja ei vaata ühtki ratast.'},
  bonus:{m:'Preemia! Nüüd saan osta uued kindad. Mõlemad.',w:'Preemia? Mina ei nuta, see on ketiõli.'}}
// Those who turn up. at: 'hall' or 'street'; near: answers on the spot, far: the one from the phone; what: what it does (business-parts.js).
export const surprises={
  star:{at:'hall',who:'Kiki Kuubis',model:1,title:'Kuulus külaline',text:'Lauljatar Kiki Kuubis seisab halli ees ja tahab tõuksiga sõita.',line:'Tere! Ma laulan kiiremini kui see asi sõidab. Võin proovida?',
    near:[['Sõida tasuta, teeme pildi',{fame:25},'Pilt on ilus! Sina oled ka peaaegu peal.'],['Sõit maksab nagu kõigile',{till:15},'Aus äri. Ma panen selle laulu sisse.']],far:['Saada talle tervitus',{fame:8}]},
  check:{at:'hall',who:'Inspektor Pihelgas',model:0,title:'Ohutuskontroll',text:'MUPO inspektor tahab hallis tõukse vaadata.',line:'Tere. Mina olen inspektor. Ma vaatan kruvisid ja kruvid vaatavad mind.',
    near:[['Näita kõiki tõukse',{proud:25},'Nii. Kirjutan üles, mida ma nägin. Kõike.'],['Palu temalt nõu',{mend:2},'Andke siia see mutrivõti. Ma ei saa seda rahulikult vaadata.']],far:['Saada paberid',{fame:6}]},
  thief:{at:'hall',who:'Akude-Arvo',model:0,title:'Varas hallis',text:'Keegi läks halli juurest minema, aku jope all.',line:'Mis aku? See on mul kogu aeg olnud. Kõhu asemel.',
    near:[['Las parandab kahju ära',{mend:3},'Hea küll, parandan. Aga politseile ei helista, eks?'],['Küsi akude eest raha',{till:14},'Siin. See oli mu bussiraha ja lõunasöök.']],far:['Helista MUPOsse',{till:5}]},
  rider:{at:'street',who:'Eksinud Ella',model:1,title:'Sõitja on hädas',text:'Sõitja seisab sinu tõuksiga keset linna ega tea, kuhu minna.',line:'Kaart ütleb vasakule. Vasakul on sein.',
    near:[['Juhata teed',{fame:25},'Aitäh! Ma räägin sinust kõigile. Kui ma koju jõuan.'],['Müü talle paberkaart',{till:12},'Paberist kaart! Kust ma selle laadida saan?']],far:['Seleta telefonis',{fame:8}]},
  raise:{at:'hall',who:'',title:'Jutt palgast',text:'{} tahab palgast rääkida.',lines:{m:'Ma mõtlesin palgale. Terve öö mõtlesin.',w:'Räägime palgast, enne kui julgus otsa saab.'},
    near:[['Hea küll, palk tõuseb',{raise:6,mood:30},{m:'Siis ma jään. Ma oleks niikuinii jäänud, aga nüüd rõõmsamalt.',w:'Aitäh! Ma juba kartsin, et pean targemaks hakkama.'}],['Täna saad preemia',{bonus:1,mood:20},{m:'Käib. Aga ma küsin veel, kunagi.',w:'Raha on raha. Räägime uuesti, kui see otsa saab.'}],['Praegu ei saa',{mood:-12},{m:'Arvasin, et küsida ikka võib.',w:'Selge. Ma lähen räägin siis tõuksidega.'}]],
    far:['Räägime mõni teine kord',{mood:-4}]}
}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(good).flatMap(both),...Object.values(bad).flatMap(both),...Object.values(said).flatMap(both),
  ...Object.values(surprises).flatMap(s=>s.lines?[...both(s.lines),...s.near.flatMap(n=>both(n[2]))]:[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
