// B2089: the words of those who rent a home: who they are, what they say when they come to see it, what happens while they live there.
// All of it is made up. What one hears tells only how somebody lives (pays, looks after things, stays, is quiet), never where they come from, what
// they believe, their health or their family, and their work says nothing about it either. No line holds a number or a player's name, so that
// each can be recorded; a line is said by a man's or a woman's voice, whoever says it.
export const names=[
  ['Tarmo','Oskar','Villem','Joosep','Kaarel','Ants','Rein','Mihkel','Lembit','Ott'],
  ['Liis','Maarika','Hilja','Piret','Kadri','Salme','Tiina','Leida','Marta','Eha']]
export const surnames=['Võtmehoidja','Uksepiit','Aknalaud','Tekikott','Teekann','Sokisahtel','Kardinapuu','Lambivari','Vaibaserv','Potikaas','Hommikupuder','Trepikoda','Rõdulill','Katuseräästas','Sussimägi','Padjapüür']
// Their work and the thing of their own they bring along (plugins/home/items.js; it stands on the floor).
export const jobs=[
  ['tõuksimehaanik','gnome'],['trammijuht','lighthouse'],['raamatukoguhoidja','shelf'],['aednik','cactus'],['saunamees ametilt','saunabucket'],['filmimees ametilt','retrotv'],['kontoriinimene','officechair'],['muusik','speaker'],
  ['kiiktooliparandaja','rocker'],['ilmaennustaja','bigplant'],['kostüümimeister','coatrack'],['arhivaar','filecabinet'],['lambakasvataja','sheepskin'],['mänguasjameister','giraffe'],['rannavalvur','flamingo'],['unekoolitaja','beanbag']]
// ---- What one asks, and what each kind answers: 0 the worst, 2 the best.
export const questions={pays:'Millal sa üüri maksad?',cares:'Kuidas sa asju hoiad?',stays:'Kui kauaks sa jääd?',quiet:'Mida sa õhtuti teed?'}
export const says={
  pays:[
    ['Üür? See tuleb. Kõik tuleb omal ajal, eks ole.','Ma maksan alati ära. Vahel isegi samal kuul.','Mul on rahaga nagu bussiga: ta tuleb, aga mitte plaani järgi.','Palgapäev on mul liikuv püha.'],
    ['Maksan siis, kui telefon meelde tuletab. Ta tavaliselt tuletab.','Üldiselt õigel ajal. Korra unustasin, aga siis oli jaanipäev.','Olen maksnud igal pool, kus küsiti.'],
    ['Mul on püsimakse. Ma isegi ei mäleta, et ma maksan.','Maksan hommikul enne kohvi. Muidu ei maitse kohv.','Võlgu jään ainult unetundide ees.']],
  cares:[
    ['Asjad on ju selleks, et neid kasutada. Ja vahel uuesti osta.','Eelmises kodus kukkus riiul ise. Kaks korda. Ja uks ka.','Ma ei tea, miks kraanid minu käes nii palju keerlevad.','Mul on kodus alati teipi. Alati läheb vaja.'],
    ['Pühin siis, kui külalised tulevad. Vahel ma kutsun neid meelega.','Tavaline inimene, tavalised plekid.','Katki läheb harva. Tassid ei loe.'],
    ['Jalanõud jäävad ukse taha. Külaliste omad ka.','Kui kruvi logiseb, keeran ta kinni enne, kui ta seda märkab.','Eelmine omanik nuttis, kui ma ära läksin. Põrand läikis.']],
  stays:[
    ['Eks vaatame. Kohver on mul igaks juhuks ukse kõrval.','Mulle meeldib kolida. Vaade läheb kiiresti igavaks.','Ma olen siin nii kaua, kuni miski mujal paremini lõhnab.'],
    ['Mõneks ajaks kindlasti. Kaugemale ma ei mõtle.','Nii kaua, kui hea on. Praegu on hea.','Taime ostan. Puud veel ei istuta.'],
    ['Ma kolisin viimati siis, kui trammid olid veel uued.','Mul on kaheksateist kasti raamatuid. Neid ma niipea uuesti ei tõsta.','Kui sussid on kord paika pandud, siis sinna nad jäävad.']],
  quiet:[
    ['Õhtuti mängin trummi. Vaikselt. Minu arvates vaikselt.','Sõbrad käivad läbi. Kõik. Korraga.','Laulan karaoket. Naabrid on refrääni juba selgeks saanud.'],
    ['Kell kümme ma juba magan. Vahel ka kell üheksa.','Loen. Lehekeeramist seni kuulda ei ole olnud.','Panen pusle kokku. Sinine taevas on kõige raskem.']]
}
export const hello=['Tere! Tulin kodu vaatama. Ja natuke ka sind.','Tere! Kas see on see kodu, millest kuulutus nii ilusti rääkis?','Tere! Ma juba mõõtsin silmaga, kuhu mu asjad lähevad.']
export const moved=['Võtmed on käes! Ma lähen toon kastid.','Oi, aitäh! Ma luban, et ei värvi lage mustaks.'],refused='Selge. Ei ole hullu, järgmine uks on ka uks.'
// What a tenant says when one drops in, by their mood.
export const chat={
  glad:['Tule sisse! Siin on nii hea, et ma ei taha poodigi minna.','Kohv on kohe valmis. Sussid on ukse kõrval, vali paar.','Naabrid küsisid, kust ma nii hea kodu sain. Ma ei öelnud.'],
  fine:['Kõik korras. Kraan tilgub ainult siis, kui ma temast räägin.','Elan, nagu näed. Aken on aknal ja uks on ukse ees.','Tere! Kas üürist või niisama? Niisama on alati parem.'],
  low:['Ausalt? Ma olen teisi kuulutusi ka vaadanud.','Siin on natuke kurb. Tapeet vaatab mind imelikult.','Ei kurda. Aga kui küsid, siis kurdan.']}
// ---- What happens. line: what the tenant says at the door; text: the same in the app ({} the first name, [] the room). ways: the answers; kohal: the one for whoever has come there.
export const events={
  late:{title:'Üür on tulemata',text:'{} ei maksnud täna üüri.',line:'Ma tean, miks sa tulid. Rahakott on teises jopes.',ways:{aeg:'Anna aega',noua:'Nõua kohe'},kohal:'Teeme köögilaua taga maksekava',
    done:{aeg:'Aitäh! Ülehomme on kõik olemas.',noua:'Hea küll. Siin. Ma sõin niikuinii liiga palju saia.',kohal:'Paberi peal on kõik palju lihtsam. Siin on.'}},
  leke:{title:'Toru lekib',text:'{} helistas: [] tilgub ja pott on juba täis.',line:'Ma panin poti alla. Siis teise poti. Nüüd on potid otsas.',ways:{toru:'Saada torumees',teip:'Teip peale'},kohal:'Keeran ise kinni',
    done:{toru:'Torumees käis. Ta vilistas kogu aeg sama lugu.',teip:'Teip peab. Ma ei hinga igaks juhuks tema peale.',kohal:'Sa keerasid selle ise kinni? Ma räägin sellest kõigile.'}},
  kara:{title:'Naaber kaebab',text:'Naaber ütleb, et {} teeb õhtuti lärmi.',line:'Lärm? See oli refrään.',ways:{raagi:'Räägi üürnikuga',kook:'Vii naabrile kook'},kohal:'Lepime kellaaja kokku',
    done:{raagi:'Hea küll, ma laulan edaspidi patja.',kook:'Naaber sõi kooki ja ei kuulnud midagi.',kohal:'Kella kümneni laulan, siis panen susid jalga. Kokku lepitud.'}},
  katki:{title:'Midagi läks katki',text:'{} teatas, et [] tuli midagi seina küljest ära.',line:'See oli juba lahti. Peaaegu. Ma ainult toetusin.',ways:{paranda:'Lase ära parandada',ise:'Üürnik parandab ise'},kohal:'Paneme koos tagasi',
    done:{paranda:'Nüüd on parem kui uus. Ma ei toetu enam.',ise:'No hea küll. Kus on kruvikeeraja auk?',kohal:'Kahekesi läks viie minutiga. Üks hoidis, teine andis nõu.'}},
  varv:{title:'Üürnik tahab värvida',text:'{} pakub, et värvib ise ära: []. Värvi pead ostma sina.',line:'Mul on vaba päev, rull ja hea tuju. Värvi ei ole.',ways:{jah:'Osta värv',ei:'Jääb nii, nagu on'},kohal:'Värvime koos',
    done:{jah:'Valmis! Ninaotsa pesen homme puhtaks.',ei:'Selge. Rull läheb kappi puhkama.',kohal:'Kaks rulli ja üks laul. Vaata, kui sirge serv!'}},
  loom:{title:'Üürnik tahab lemmikut',text:'{} küsib, kas {pet} tohib ka siin elada.',line:'Ta on väga vaikne. Ta on praegu siin mantli all.',ways:{jah:'Las tuleb',hind:'Tuleb, aga üür tõuseb natuke',ei:'Lemmikuid siia ei võta'},
    done:{jah:'Kuulsid? Sa tohid jääda! Ta noogutas.',hind:'Käib. Ta maksab ise, silmadega.',ei:'Kahju. Ta oli juba voodi välja valinud.'}}}
export const pets={kass:['kass','sleepcat'],part:['suur kollane part','bigduck']}
export const why={aeg:'Aeg sai täis',tuju:'Siin ei olnud enam hea elada',lopp:'Sa ütlesid lepingu üles'}
export const buyers=['Üks vanaproua, kes otsib vaikset akent','Noor paar, kellel on juba kardinad olemas','Mees, kes mõõdab kõike sammudega','Naine, kes küsis ainult päikese kohta','Kaks sõpra ja üks väga suur diivan','Keegi, kes tahab seina täis raamatuid']
export const roomWords={tuba:['Tuba','toas'],elutuba:['Elutuba','elutoas'],magamistuba:['Magamistuba','magamistoas'],lastetuba:['Väike tuba','väikeses toas'],saun:['Saun','saunas'],terrass:['Terrass','terrassil']}
// All that is said aloud, for the recordings.
export const voiced=()=>[...Object.values(says).flat(2),...hello,...moved,refused,...Object.values(chat).flat(),...Object.values(events).flatMap(e=>[e.line,...Object.values(e.done)])].flatMap(text=>['m','w'].map(voice=>({voice,text})))
