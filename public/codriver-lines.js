// B1953: what Kaardi-Heldur says, by event and mood. He and every word are made up here. Fixed sentences only, so a
// recorded clip can be put to each (tools/voice-lines.mjs reads `voiced` below); the numbers he counts are written out.
// A pair [first, second] is one remark with a pause in it: the second part comes after a breath, if nothing cuts it off.
// The moods: 0 calm, 1 hurt, 2 shouting, 3 sulking. An event without lines for a mood takes those of the nearest lower one.
const calls={
  'left.1':[['Kerge vasak.','Vasakule kaldub, ära muretse.'],,['Vasak! Kerge! Isegi SINULE kerge!']],
  'left.2':[['Tuleb vasak kurv.','Vasakule nüüd, rahulikult.','Vasak. Ilus vasak.'],,['VASAK! See, kus käekell on!']],
  'left.3':[['Järsk vasak, võta hoog maha!','Terav vasak! Pidurda enne, mitte pärast.'],,['Järsk vasak! Pidur! Vasak!']],
  'left.4':[['Vasakule tagasi! Tee keerab otsa ringi!'],,['Vasakule ringi! Kõik mis roolis on!']],
  'right.1':[['Kerge parem.','Paremale kaldub, vaevu märkad.'],,['Parem! Kerge! Nagu see töö pidi olema!']],
  'right.2':[['Tuleb parem kurv.','Paremale nüüd, rahulikult.','Parem. Kena parem.'],,['PAREM! Minu pool! MINU!']],
  'right.3':[['Järsk parem, võta hoog maha!','Terav parem! Piduri koht on nüüd.'],,['Järsk parem! Pidur! Parem!']],
  'right.4':[['Paremale tagasi! Tee keerab otsa ringi!'],,['Paremale ringi! Keera, kuni rool otsa saab!']],
  'left-right':[['Vasak ja kohe parem.','Vasak, siis parem. Nagu tantsus.'],,['Vasak! Ja siis parem! Järjekord on tähtis!']],
  'right-left':[['Parem ja kohe vasak.','Parem, siis vasak. Hinga vahepeal.'],,['Parem! Ja siis vasak! Mitte mõlemad korraga!']],
  'turn.left':[['Järgmisest ristist vasakule.','Siit pöörame vasakule. Suunatuli on tasuta.'],,['Vasakule! Sellest ristist! Sellest!']],
  'turn.right':[['Järgmisest ristist paremale.','Siit pöörame paremale. Suunatuli on tasuta.'],,['Paremale! Sellest ristist! Sellest!']],
  tee:[['Tee lõpeb risti. Vali ise, mina ei vastuta.','Ees on teine tee. Vasakule või paremale, otse ei saa.'],,['Otse ei saa! Otse ei ole teed!']],
  junction:[['Ristmik tuleb.','Ristmik. Vaata mõlemale poole, mina vaatan kaarti.']],
  ring:[['Ringtee. Sees olijatel on õigus.','Ringtee. Üks ring on viisakas, kolm on kahtlane.'],,['Ringtee! Ümber, mitte läbi!']],
  'ring.1':[['Ringtee, esimene väljasõit.']],
  'ring.2':[['Ringtee, teine väljasõit.']],
  'ring.3':[['Ringtee, kolmas väljasõit.']],
  'ring.4':[['Ringtee, neljas väljasõit. Jah, loe kaasa.']],
  bridge:[['Sild tuleb. Vett ma ei armasta.','Nüüd üle silla. Otse, palun väga otse.']],
  lights:[['Foor tuleb.','Ees on foor. Roheline on see alumine.']],
  red:[['Punane ees, hakka pidurdama.','Foor on punane. Punane nagu mina eile rannas.'],,['Punane! See tähendab seisa!']],
  camera:[['Kiiruskaamera tuleb. Naerata, aga aeglaselt.','Ees on kiiruskaamera. Vaata spidomeetrit.'],,['Kaamera! Näita talle ilusat kiirust!']],
  'camera.fast':[['Kiiruskaamera! Võta hoogu maha!','Kaamera ees ja meie lendame. Pidur!'],,['KAAMERA! PIDUR! See pilt läheb KALLIKS!']],
  rail:[['Raudtee! Vaata mõlemale poole.','Raudteeülesõit. Rong ei põika.'],,['Raudtee! Rong on suurem kui sina!']],
  end:[['Tee saab otsa. Päriselt, kaart ka.','Siin lõpeb tee. Edasi on ainult fantaasia.'],,['Tee lõpeb! Tee lõpeb! Oli tee!']],
  arrive:[['Kohe oleme kohal. Ma ise ka ei usu.','Sihtkoht on siinsamas. Pane käed valmis.']]
}
const events={
  // ---- Mistakes.
  crash:[
    ['Kaardil seda ei olnud.','Oi. Kas see pidi nii olema?',['Kõik on korras. Kõik on korras.','Ei ole korras.'],['Termos jäi terveks.','Mina ei jäänud.'],'Selle koha peal oleks võinud pidurdada.'],
    ['Ma ütlesin ju. Mõttes ütlesin.',['Mul on kohv süles.','See oli kuum kohv.'],'See auto oli hommikul pikem.','Tead, mõni inimene keerab rooli ka.',['Ma kirjutan selle üles.','Koos kellaajaga.'],'Maimu küsis hommikul, kas ma õhtuks koju jõuan.'],
    ['Pidur! See keskmine!','Kurat, see oli ju SUUR! Seda oli NÄHA!','Mul läks võileib KRAEVAHELE!',['Mina loen sulle TEED!','Sina loed SEINU!'],'Ma olen liiga noor! Viiskümmend kaheksa!','MIS TOAS sa sõitma õppisid?!']],
  crashes:[ // the third, fourth and so on of a day: `count` picks
    ['See on täna teine matsu.'],['Kolmas matsu. Ma pean arvet.'],['Neljas. Mul saab vihikus rida täis.'],['Viies! Juubel! Kes lilled toob?'],['Ma enam ei loe. Vihik sai täis.']],
  car:[
    ['See oli kellegi auto.','Tema oli siin enne.',['Lehvita talle.','Mitte nii.']],
    ['Vabanda tema ees. Aknast.','Teised autod EI OLE punktid.',['Meil on nüüd tema värvi ka.','Kena toon.']],
    ['Tema sõitis otse! Otse sõitis!','Jäta mõni auto teistele KA!',['Kas sa tundsid teda?!','Nüüd tunned!']]],
  person:[
    ['Seal oli inimene! Ülekäik on nende jaoks!'],['Inimesed on PEHMED! Neist hoitakse EEMALE!'],['INIMENE! See oli INIMENE! Pea silmad lahti!']],
  post:[
    ['See post seisis seal rahulikult.','Üks silt vähem. Mul on õnneks kaart.'],
    ['Post ei jooksnud ette. Ma nägin.',['Kas sa kogud neid?','Poste ma mõtlen.']],
    ['POST! See on see PIKK ja PEENIKE!','Jäta linnale MÕNI post ka!']],
  posts:[
    ['Teine post juba täna.'],['See on juba kolmas post täna!'],['Neljas post! Metsas on vähem puid!'],['Viies post. Linnavalitsus saadab sulle kaardi.'],['Ma ei tea, mitmes post. Linnas on pime.']],
  scrape:[
    ['Napilt. Peegel kriipis.','Kuulsid? See oli värv.'],
    ['Värv on auto küljes PÕHJUSEGA.',['Krrts.','Nii tegi auto. Ja mina.']],
    ['Seina ääres EI PEA KINNI HOIDMA!']],
  offroad:[
    ['Me ei ole enam teel.','Muru. Miks on siin muru?',['Kaardil on siin roheline.','Roheline ei ole tee.']],
    ['Tee on seal. Kus me ENNE olime.','Lehm vaatas mulle praegu silma.',['Kena niit.','Tahaks tagasi asfaldile.']],
    ['KUS ON TEE?! Anna mulle TEE TAGASI!','Ma ei loe metsa! Ma loen kaarti!']],
  redlight:[
    ['See oli punane. Lihtsalt teadmiseks.',['Mis värvi see sinu arust oli?','Huvitav.']],
    ['Punane ei ole soovitus.','Ma panin silmad kinni. Sina vist ka.'],
    ['PUNANE! See oli PUNANE! Nagu MINU NÄGU!']],
  wrongway:[
    ['Vabandust, kõik teised sõidavad teistpidi.','See tänav on ühesuunaline. Sellesse teise suunda.'],
    ['Näed neid tulesid? Need tulevad SIIA.','Kõik on vastu tulnud. Ainult meie mitte.'],
    ['Vastassuund! Keera otsa ringi! Need on autod!']],
  wrongturn:[
    ['Oli vaja teisele poole. Pole midagi.',['Seal oleks pidanud pöörama.','Kaart ei solvu. Mina natuke.']],
    ['Miks ma üldse räägin?',['Huvitav valik.','Vale, aga huvitav.']],
    ['TEISELE POOLE! See teine POOL on see TEINE!','Paneme kaardi AKNAST VÄLJA, eks?!']],
  brake:[
    ['Õrnemalt. Mul on hambad suus.','Pidur töötab. Aitäh, et proovisid.'],
    [['Mu prillid on armatuuril.','Mina olin ka.'],'Mul on nüüd rihma muster rinnal.'],
    ['Ma läksin peaaegu aknast enne sind!']],
  jump:[
    ['Kas me… lendasime?',['Rattad käivad maas.','See on vana komme.']],
    ['Mul jäi kõht sinna mäe otsa.'],
    ['Maa! Kus on maa?! Auto on maa peal!']],
  roof:[
    ['Me oleme katusel. Kaardil on ainult esimene korrus.',['Ilus vaade siit.','Kuidas me siia…?']],
    ['Keegi elab siin all. Elas rahulikult.'],['Me oleme maja otsas! Maja!']],
  water:[
    [['Kaart on märg.','Mina olen ka märg.'],'Sinine oli kaardil VESI. Sinine on alati vesi.'],
    [['Mu sokid.','Maimu kudus need sokid.']],['Ma ei oska ujuda saabastes! Sina ei oska sõita!']],
  wreck:[
    [['Nii. Auto on otsas.','Kõnnime?']],['Mul on kaardil bussipeatused ka. Mainin niisama.'],['See oli auto! Nüüd on see hunnik!']],
  ticket:[
    ['Politsei nägi. Ära naerata neile.','Kaheksa klassi matemaatikat ja sina ei oska lugeda viitkümmet.'],
    ['Trahv läheb SINU nimele. Mina olen kaart.'],['VILKUR! NAD VILGUTAVAD MEILE! Mitte TERETUSEKS!']],
  flash:[
    ['See välk ei olnud äike.',['Tehti pilti.','Ma pilgutasin.']],
    ['Jälle pilt. Maimu paneb selle külmkapile.','Kirjaga tuleb. Koos arvega.'],
    ['VÄLK! Ma HOIATASIN sind SELLE KASTI eest!']],
  police:[
    ['Need sinised tuled on vist meile.',['Mina ei tunne sind.','Istusin kogemata siia.']],
    ['Emme arvas, et minust saab raamatukoguhoidja.'],['Mina olen PANTVANG! PANTVANG OLEN!']],
  toofast:[
    ['Natuke kiire. Natuke väga.','Kaart ei jõua järele.'],
    ['Ma loen kaarti, mitte lennugraafikut.',['Mis see number seal on?','Ära ütle.']],
    ['AEGLASEMALT! Mu HING on alles eelmises kurvis!']],
  slow:[
    ['Jalgrattur viipas meile. Möödudes.','Gaas on see parempoolne.'],
    ['Kui ma jala läheks, oleksin juba kohal.',['Tigu.','Lihtsalt mainin. Meist möödus tigu.']]],
  stop:[
    ['Kas me ootame kedagi?',['Ilus koht seismiseks.','Võileiba?']],
    ['Tee ise edasi ei liigu. Ma kontrollisin kaardilt.','Kaart hakkab koltuma.']],
  // ---- Good driving.
  good:[
    ['Nii on ilus sõita. Kohv ei loksugi.','Vaat nii. Nüüd ma julgen isegi vaadet vaadata.',['Väga hea.','Kelle jalg see pidurit hoiab? Sinu? Tubli.'],'Ma võtsin käe ukselingi pealt ära.'],
    ['Näed, oskad küll.',['See oli juba peaaegu sõitmine.','Ma mõtlen seda heaga.'],'Hästi. Ma tõmban ühe rea vihikus maha.'],
    ['Nii. NII. Jätka nii ja ma ei karju.']],
  goodbend:[
    ['Puhas kurv!','Täpselt nagu kaardil.','Oi kui ilusti võtsid.'],['See kurv sai viie miinusega.'],['Üks kurv. Üks hea kurv. Aitäh.']],
  goodstop:[['Punase ees seisma jäänud. Liigutav.','Vaat see on pidur. Pane meelde.']],
  // ---- The moods turning.
  sulk:[,,,[['Selge.','Ma ei räägi enam.'],'Mina olen nüüd kott kartuleid.','Loe ise oma kaarti. Ahjaa, ei oska.']],
  sigh:[,,,['Mhm.','Pff.','Ma teadsin. Ei öelnud.','Muidugi.','Ma ei ütle midagi. Pane tähele, kuidas ma ei ütle.','Seal oli kurv. Oli.','Ma vaatan aknast välja.']],
  thaw:[[['Nojah.','Ma ikka loen edasi. Kaardi pärast, mitte sinu.'],['Hea küll.','Aga ma olen endiselt solvunud. Natuke.'],'Olgu. Maimu ütleb ka, et ma solvun kiiresti.']],
  calm:[['Nii, mu pulss on tagasi kahekohaline.','Hästi. Vabandust, et ma karjusin. Sina alustasid.']],
  leave:[,,,['Aitab. Pea kinni, ma lähen jala.','Peata auto. Mina ja kaart läheme koju.']],
  stopnow:[,,,['Pea. Kinni.','Ma ei tee nalja. Pidur. Uks. Mina.','Ma lähen ka liikumise pealt! Ei lähe. Pea kinni.']],
  stay:[,,,['Hea küll. Üks kurv veel. ÜKS.']],
  out:[,,,['Kaart jääb MULLE!','Jala on ka ilus! Seal ei ole SIND!',['Head aega!','Mitte sulle. Autole.']]],
  back:[['Ma… jalutasin natuke. Kas koht on veel vaba?',['Vihma lubas.','Ja võileib jäi autosse.'],'Ma vist läksin veidi närvi. Kaart küsis sinu järele.']],
  hello:[['Tere, Kaardi-Heldur. Panen rihma kinni. Kaks korda.','Heldur, väga meeldiv. Ma olen seda teed palju sõitnud. Kaardil.',['Kaart on, termos on.','Närve on ka veel natuke.']]],
  again:[['Mina jälle. Vihik on uus, puhas leht.','Nii, alustame algusest. Ära vaata kaarti, vaata teed.'],['Tulin tagasi. Aga ma hoian uksest kinni.']],
  bye:[['Aitäh sõidu eest. Põlved värisevad ainult natuke.','Head teed! Vasak on see, kus kell on.']],
  full:[['Oi, siin istub juba keegi. Ma lähen parem jala.']],
  carchange:[['Lähme siis teise autoga. See vana ongi väsinud.']],
  quiet:[['Vaikin nagu kaart.']],
  loud:[['Nii palju on vahepeal öelda jäänud!']],
  // ---- Small talk on an easy road, and the map the wrong way up (a wrong call on purpose, owned up to at once).
  idle:[[
    'Meie rallil jäime eelviimaseks. Viimane ei leidnud starti üles.','Termoses on kohv. Ma ei julge seda praegu valada.',['Tead, miks ma kaarte armastan?','Kaart ei pidurda ootamatult.'],
    'Maimu ütleb, et ma olen rahulik inimene. Maimu ei sõida autoga.','Kaardi voltimine on kunst. Tagasi voltimine on müüt.',['Kas tead, mis on kõige ohtlikum koht autos?','See siin.'],'Ma pakkisin kaks võileiba. Üks on hädaolukorraks.',
    ['Vaikne on.','Mulle ei meeldi, kui on vaikne.'],'Kui ma karjun, siis see on hoolimisest.']],
  upside:[['Vasak! Ei, parem! Ei. Kaart on tagurpidi.','Meri on ees! Ei ole. Hoidsin kaarti tagurpidi.',['Kohe tuleb Läti piir!','Vabandust. Kaart oli tagurpidi.']]],
  // ---- „Ma ju just ütlesin": said when he was cut off in the middle of a call.
  cut:[['Vasak ja siis– OI!','Ma olin LAUSE KESKEL!'],['Ma ütlesin poole kurvi ja sina tegid poole autot!'],['Lase mul lause lõpetada, enne kui sõidad!']],
  // ---- The run.
  start:[['Käsi roolile, silmad teele, mina kaardile. Läks!'],['Stopper käib. Närv käib ka.']],
  'grade.5':[['Viis! Ma pean istuma. Ahjaa, ma istun.']],
  'grade.4':[['Neli. Maimule võib rääkida.']],
  'grade.3':[['Kolm. Kohale jõudsime. Enamik autost ka.']],
  'grade.2':[['Kaks. Ma lähen nüüd veidi murul lamama.']],
  'grade.1':[['Üks. Ühe annan selle eest, et ma elan.']]
}
export const groups={...events}
for(const k in calls)groups['call.'+k]=calls[k]
// The lines of an event for a mood, those of the nearest lower mood when it has none of its own (else of the nearest
// higher one). Every line has a number of its own: the wire carries that, and the others read the words from here.
export function linesFor(group,mood=0){
  const g=groups[group];if(!g)return []
  for(let m=mood;m>=0;m--)if(g[m]?.length)return g[m]
  for(let m=mood+1;m<g.length;m++)if(g[m]?.length)return g[m]
  return []
}
export const all=[],numbers=new Map()
const counted=new Set(['crashes','posts'])
for(const k of Object.keys(groups))groups[k].forEach((list,m)=>{for(const l of list||[])for(const t of [l].flat())
  if(!numbers.has(t)){numbers.set(t,all.length);all.push({text:t,mood:counted.has(k)?1:Math.min(m,3),group:k})}})
export const textOf=n=>all[n]?.text||''
// For tools/voice-lines.mjs: every sentence, a man's voice, how excited it is said (0 calm to 2 shouting, 3 sulking).
export const voiced=all.map(({text,mood})=>({text,mood}))
