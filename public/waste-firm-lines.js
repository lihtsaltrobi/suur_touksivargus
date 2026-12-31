// B2108: the words of a player's own waste firm: who the customers are, what Kolm Kotti's boss has to say, what goes wrong and what the
// staff say. Everybody is made up and grown up. Each spoken line has one voice and holds no number and no name of a player.
export const customers={
  sobralik:{name:'Ühistu Sõbralik Trepikoda',who:'Esimees Vaike',model:1,line:'Meil on neli kasti ja viis arvamust, kuhu need käivad.',thanks:'Kastid on tühjad. Arvamused jäid alles.'},
  labidas:{name:'Ühistu Kadunud Labidas',who:'Majahoidja Rein',model:0,line:'Labidas kadus eelmisel talvel. Kui kastist leiad, too tagasi.',thanks:'Labidat ei olnud? Pole hullu. Otsime edasi.'},
  viigipuu:{name:'Ühistu Viigipuu',who:'Esinaine Malle',model:1,line:'Viigipuud meil ei ole. Kunagi keegi lubas ja nimi jäi.',thanks:'Nii vaikselt ei ole siin veel keegi kasti lükanud.'},
  kohver:{name:'Kohvrikauplus Ratas Alt',who:'Müüja Toivo',model:0,line:'Prügi pakime kohvritesse. Harjumus. Kohvrid palun tagasi.',thanks:'Kõik kohvrid tulid tagasi. Üks tuli teise seest.'},
  kruvi:{name:'Kruvipood Üks Üle',who:'Juhataja Aivar',model:0,line:'Kruvisid kasti ei viska. Kui viskame, siis kogemata ja kilo kaupa.',thanks:'Kast on kerge. Sul on nüüd vist rehvis kruvi.'},
  pakk:{name:'Pakiladu Kiire Kast',who:'Laojuht Kersti',model:1,line:'Pappi on rohkem kui kaupa. Ma ei tea, kuidas see käib.',thanks:'Papp läks. Uus papp juba tuli.'},
  praad:{name:'Söökla Kolmas Kotlet',who:'Kokk Ants',model:0,line:'Kotletid lähevad kõik ära. Kastis on ainult kartulikoored ja kaebused.',thanks:'Tühi kast, ilus vaadata. Tahad kotletti?'},
  viies:{name:'Ühistu Viies Korrus',who:'Haldur Merle',model:1,line:'Lift ei tööta, nii et prügi tuleb alla harva ja korraga.',thanks:'Aitäh. Viies korrus lehvitab. Alla nad ei tule.'},
  kivi:{name:'Ühistu Mustad Kivid',who:'Esimees Harri',model:0,line:'Naaber viskab oma prügi meie kasti. Mina viskan enda oma tema kasti.',thanks:'Mõlemad kastid tühjad. Nüüd algab kõik otsast.'},
  raama:{name:'Raamatupood Koerakõrv',who:'Müüja Liidia',model:1,line:'Raamatuid me ära ei viska. Pakend on küll jutustav.',thanks:'Tänan. See peatükk on läbi.'},
  kook:{name:'Kohvik Vale Kook',who:'Pagar Silvi',model:1,line:'Kook vajus viltu ja nüüd on ta kastis. Ära vaata talle otsa.',thanks:'Kast on tühi ja mul on kergem. Koogist ei räägi.'},
  tuvi:{name:'Ühistu Tuvid Välja',who:'Naabrivalve Endel',model:0,line:'Tuvid teavad prügipäeva paremini kui elanikud.',thanks:'Tuvid on pettunud. Järelikult töö on hea.'},
  linna:{name:'Linnamäe Kaubakoda',who:'Juhataja Raivo',model:0,line:'Meil on kõike. Prügi on ka kõigest.',thanks:'Hoov on tühi. Panen selle müüki.'},
  kala:{name:'Kalarestoran Eilne Saak',who:'Peakokk Maret',model:1,line:'Nimi on nali. Kast ei ole. Palun iga päev.',thanks:'Aknad on jälle lahti. Suur tänu sulle ja tuulele.'},
  lift:{name:'Ühistu Kaks Lifti',who:'Esimees Uno',model:0,line:'Üks lift sõidab üles, teine alla. Prügi sõidab alati alla.',thanks:'Väga hea. Kiitsin sind liftis. Seal kuulavad kõik.'},
  taht:{name:'Tähesaju Tarbekaup',who:'Laohoidja Pille',model:1,line:'Tähed sajavad harva, pakendid iga päev.',thanks:'Puhas plats. Nüüd näeb jälle, kus on uks.'},
  supp:{name:'Supiköök Põhi Paistab',who:'Kokk Jüri',model:0,line:'Supp saab otsa kella kaheks. Kast saab täis kella kolmeks.',thanks:'Näe, kastil on ka põhi. Seda pole ammu nähtud.'},
  saun:{name:'Ühistu Saun Keldris',who:'Leiliülem Tiina',model:1,line:'Prügi on kuiv, leil on märg. Ära neid segi aja.',thanks:'Puhas töö. Reedel on kerist vaba.'}
}
export const sorts={maja:{name:'Ühistu',gives:'Kõike natuke, kõige rohkem metalli'},pood:{name:'Pood',gives:'Kastides on peamiselt papp'},resto:{name:'Söögikoht',gives:'Palju taarat, aga käia tuleb iga päev'}}
export const lorries={vana:{name:'Vana prügiauto',line:'Mahutab vähem ja läheb kergemini katki. Uks käib kinni lükates.'},uus:{name:'Uuem prügiauto',line:'Mahutab poole rohkem, sõidab kiiremini ja ei jää nii kergesti seisma.'},elekter:{name:'Elektriline prügiauto',line:'Vaikne nagu mõte. Kütust peaaegu ei kulu. Kassid ei jõua eest ära.'}}
export const loads={paras:{name:'Nii palju kui mahub',line:'Ülejäänu järele minnakse teise ringiga'},triiki:{name:'Triiki täis',line:'Üks ring vähem, aga ülekoormatud auto läheb kergesti katki'}}
export const prices={odav:{name:'Odav',line:'Kolm Kotti siit midagi ei võida'},tava:{name:'Tavaline',line:'Kolm Kotti piilub vahel üle aia'},kallis:{name:'Kallis',line:'Kolm Kotti tuleb kindlasti üle pakkuma'}}
export const stuff={paber:{name:'Papp ja paber',of:'pakki',line:'Vihmaga läheb märjaks',color:0xb78d5c},metall:{name:'Metall',of:'kilo',line:'Ei karda midagi peale magneti',color:0x8d99a6},taara:{name:'Taara',of:'kasti',line:'Kõliseb ja annab raha tagasi',color:0x4f9a63}}
export const kitLines={
  press:{name:'Tugevam press',line:'Autosse mahub kolmandiku võrra rohkem. Vana auto ägiseb, aga peab.'},
  tookoda:{name:'Töökoda',line:'Tõstuk ja tööriistad. Autod lähevad harvem katki ja remont maksab poole vähem.'},
  katus:{name:'Katusealune',line:'Papp jääb kuivaks ja hunnikutesse mahub rohkem. Hea hinna ootamine tasub ära.'},
  corner:{name:'Soojak',line:'Pliit, kuivatusnöör ja teekann. Töötajad jaksavad päevas rohkem ja nende tuju püsib parem.'}
}
// What a strength or a weakness (business-lines.js) means here.
export const traits={quick:'Kastid lendavad: ring saab veerandi võrra kiiremini valmis',neat:'Paneb kasti täpselt tagasi: apsakaid on poole vähem',hands:'Kuuleb mootorist, mis on valesti: auto läheb harvem katki',night:'Sõidab ka öösel, kui tänavad on tühjad',
  late:'Tuleb tööle alles kella kümneks',forgets:'Käib vahel ühes hoovis kaks korda: jõuab vähem',clumsy:'Kast siin, peegel seal: apsakaid on rohkem',rain:'Vihmaga töötab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  work:{m:'Lõhn on ainult esimesed viis aastat. Pärast tunned puudust.',w:'Iga kast on isemoodi. See siin on näiteks jonnakas.'},
  idle:{m:'Kõik kastid on tühjad. Imelik tunne.',w:'Pesin auto ära. Nüüd ei tunne ma teda ära.'},
  off:{m:'Vaba päev! Lähen viin kodus prügi välja.',w:'Vaba päev. Täna sorteerin ainult sokke.'}
}
// Kolm Kotti's boss, when he has bid under one's price: he stands by the customer's bins.
export const rival={line:'Ma ei varasta su klienti. Ma lihtsalt seisan siin ja olen odavam.',won:'No hästi. Kolk läheb. Aga kohvi oli tal parem.',talk:'Räägi kliendiga'}
// What goes wrong: trouble: something one of the staff did, at a customer's. The others only turn up at the yard. What they do is in
// business-parts.js and waste-firm-rules.js.
export const surprises={
  kabiin:{at:'place',jaatmed:true,trouble:true,who:'Kassiomanik Helmi',model:1,title:'Kass sõitis prügiautoga kaasa',text:'Sinu töötaja leidis kabiinist kassi. Kass ei taha välja tulla.',line:'Minu Muri istub teie autos ja vaatab mulle aknast otsa!',
    near:[['Meelita kass vorstiga välja',{kind:'coffee',fame:4},'Tuli! Vorst läks ka. Ta räägib teist nüüd kogu trepikojale.'],['Vii kass koju süles',{fame:3},'Oi, kui uhke! Ta tahab homme jälle sõitma.']],far:['Saada kass taksoga koju',{kind:'paid'}]},
  umber:{at:'place',jaatmed:true,trouble:true,who:'Naaber Kalju',model:0,title:'Kast läks ukse ees ümber',text:'Üks kast läks kummuli otse välisukse ette. Keegi astus banaani peale.',line:'Ma astusin uksest välja ja olin kohe kompostis.',
    near:[['Korista trepiesine ise ära',{fame:4},'Puhtam kui enne! Banaani jätan mälestuseks.'],['Anna talle uued sussid',{kind:'coffee',fame:2},'Soojad. Ja ei libise. Võite vahel jälle ümber ajada.']],far:['Saada töötaja harjaga tagasi',{kind:'paid'}]},
  tugitool:{at:'place',jaatmed:true,trouble:true,who:'Vanaproua Linda',model:1,title:'Vale asi läks autosse',text:'Tugitool seisis kasti kõrval ainult tuulutamiseks.',line:'See oli minu tugitool. Me puhkasime seal, mina ja tema.',
    near:[['Otsi tugitool autost välja',{fame:4},'Seal ta on! Natuke lapik, aga kes meist ei oleks.'],['Paku talle autost paremat',{kind:'coffee',fame:2},'See on veel pehmem! Kes küll sellise ära viskas?']],far:['Osta talle uus tugitool',{kind:'paid'}]},
  kool:{at:'yard',jaatmed:true,who:'Õpetaja Reeda',model:1,title:'Kool kogub vanapaberit',text:'Klass jäi vanapaberi kogumises viimaseks. Õpetaja seisab väravas käruga.',line:'Teistel on ees vanaisa garaaž. Meil on ainult teie.',
    near:[['Anna neile käru täis pappi',{kind:'paper',fame:8},'Oleme esimesed! Lapsed joonistavad teile auto. See tuleb suur.'],['Lase lastel auto peal istuda',{fame:4},'Nüüd tahavad kõik prügivedajaks. Emad helistavad teile.']],far:['Soovi neile telefonis edu',{fame:1}]},
  kunstnik:{at:'yard',jaatmed:true,who:'Kunstnik Hendrik',model:0,title:'Kunstnik otsib vanarauda',text:'Mees salliga kaevab su metallihunnikus ja ohkab õnnelikult.',line:'See roostes tünn vaatab mind. Ma pean ta endale saama.',
    near:[['Müü talle tünn',{till:25},'Kokku lepitud. Näitusel on ta nimi Ema.'],['Aita tal tünn koju veeretada',{fame:6},'Aitäh! Panen teid kataloogi. Väikeste tähtedega, aga panen.']],far:['Luba tal pilti teha',{fame:2}]},
  sormus:{at:'yard',jaatmed:true,who:'Peigmees Mairo',model:0,title:'Sõrmus läks prügisse',text:'Noormees on kahvatu. Pulm on laupäeval ja sõrmus on kuskil kotis.',line:'See oli karbis. Karp oli kotis. Kott oli kastis. Aidake.',
    near:[['Kaevake koos läbi terve hunnik',{fame:8},'Käes! Tulge pulma. Aga palun käige enne pesemas.'],['Anna talle hunnikust kaunis mutter',{fame:3},'Istub täpselt! Ta ongi mehaanik, talle meeldib.']],far:['Luba silmad lahti hoida',{fame:1}]},
  kolk:{at:'yard',jaatmed:true,who:'Ülo Kolk',model:0,title:'Konkurent seisab väravas',text:'Kolm Koti juht vaatab su autot nii, nagu ta oleks seda varem näinud.',line:'Ilus auto. Müüsin sellise maha, sest ta haises. Kuidas sul läheb?',
    near:[['Paku talle kohvi',{kind:'coffee',fame:3},'Hea kohv. Kahju, et me vaenlased oleme. Kell viis lähen koju.'],['Näita talle oma puhast õue',{fame:5},'Hm. Meil on õu ka puhas. Ainult prügi on natuke ees.']],far:['Lase tal väravas seista',{fame:1}]}
}
const who=(model,skin,hair,hairColor,gear,fit,jewel=0)=>({model,skin,hair,hairColor,gear,bag:3,jewel,fit})
export const chanceLooks={kabiin:who(1,1,7,5,4,[8,7,3,1,3,2],1),umber:who(0,1,2,6,0,[10,1,0,1,2,2]),tugitool:who(1,0,3,6,4,[8,6,3,1,3,2],1),kool:who(1,2,5,1,0,[8,6,3,1,3,2],1),kunstnik:who(0,0,5,2,3,[5,3,1,3,1,2]),sormus:who(0,1,4,1,0,[0,5,0,2,2,2]),kolk:who(0,1,2,6,0,[10,1,0,1,2,2])}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...Object.values(customers).flatMap(c=>[{voice:g(c.model),text:c.line},{voice:g(c.model),text:c.thanks}]),{voice:'m',text:rival.line},
  ...Object.values(surprises).flatMap(s=>[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
