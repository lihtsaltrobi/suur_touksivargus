// B2115: the words of a player's own haulage firm: the garages, the lines, what goes wrong and what the drivers say. Everybody is made up
// and grown up. Each spoken line has one voice and holds no number and no name of a player.
export const garages={
  muuga:{name:'Muuga garaaž',line:'Sadama lõhn on tasuta. Lühikesed otsad Jürisse ja Rakverre.'},
  tartu:{name:'Tartu garaaž',line:'Lõuna-Eesti on lähedal: Valga, Koidula ja Imavere jõuab samal päeval kaks korda.'},
  parnu:{name:'Pärnu garaaž',line:'Suvel jäätis, talvel vaikus. Muhu praam on siit kõige lähemal.'}
}
// Who waits at the end of a line, and what for.
export const clients={
  muuga:{who:'Laojuht Peep',model:0,cargo:'Merekonteineri kraam',line:'Laev ootab. Laev ei oota kaua. Laev on nagu mu naine.'},
  juri:{who:'Laojuht Merike',model:1,cargo:'Riiulid ja veel riiuleid',line:'Me müüme riiuleid. Hoiame neid põrandal, sest riiulid said otsa.'},
  rakvere:{who:'Meister Ado',model:0,cargo:'Vorstivardad ja sool',line:'Vorst ei küsi, kust sool tuli. Aga mina küsin, kus sool on.'},
  narva:{who:'Tehnoloog Valja',model:1,cargo:'Lõngarullid',line:'Kangas on pikem kui tee siia. Mõõtsime üle.'},
  imavere:{who:'Saemees Koit',model:0,cargo:'Saekettad ja kohv',line:'Kõigepealt kohv, siis saekettad. Vastupidi me enam ei tee.'},
  tartu:{who:'Meister Leelo',model:1,cargo:'Kohukese ümbrispaber',line:'Paberita on kohuke lihtsalt väga julge kohupiim.'},
  parnu:{who:'Laohoidja Uno',model:0,cargo:'Päevavarjud ja õhkmadratsid',line:'Talvel tellime päevavarje. Lootus on odavam kui küte.'},
  valga:{who:'Vahetusülem Ene',model:1,cargo:'Papp ja teip',line:'Meil on kaste, kuhu panna kaste. Teip on otsas.'},
  koidula:{who:'Terminali Arvo',model:0,cargo:'Paberid kolmes eksemplaris',line:'Siin lõpeb tee ja algab paberimajandus.'},
  muhu:{who:'Perenaine Salme',model:1,cargo:'Tühjad marjakastid',line:'Mari on valmis, kast on puudu. Praam läheb iga tunni tagant, mari läheb kohe.'}
}
export const lorries={vana:{name:'Vana rekka',line:'Sõidab aeglasemalt ja tahab tihemini hooldust. Raadio mängib ainult üht jaama.'},uus:{name:'Uus rekka',line:'Kiirem, võtab vähem kütust ja kulub aeglasemalt. Raadio mängib kõiki jaamu korraga.'}}
export const prices={odav:{name:'Odav',line:'Klient on rahul ja räägib teistele'},tava:{name:'Tavaline',line:'Nii nagu kõik'},kallis:{name:'Kallis',line:'Iga hilinemine solvab kaks korda rohkem'}}
export const cares={varakult:{name:'Varakult',line:'Rekka käib hoolduses enne, kui midagi kolisema hakkab'},harva:{name:'Harva',line:'Hoolduse pealt hoiad kokku, aga vahel jääb rekka tee peale seisma'},ise:{name:'Ise ütlen',line:'Hooldusse läheb ainult siis, kui sina saadad'}}
export const kitLines={
  tookoda:{name:'Töökoda',line:'Kanal, tõstuk ja kast mutreid. Hooldus on poole odavam ja võtab vähem aega.'},
  korrapidaja:{name:'Dispetšeri laud',line:'Kaart seinal ja kolm telefoni. Laadimine käib kiiremini, sest keegi on ette helistanud.'},
  corner:{name:'Juhtide tuba',line:'Diivan, pliit ja vaikus. Juhid jaksavad päevas rohkem ja nende tuju püsib parem.'}
}
// What a strength or a weakness (business-lines.js) means here.
export const traits={quick:'Tunneb kõiki teid: jõuab kohale veerandi võrra kiiremini',neat:'Kinnitab koorma kaks korda: apsakaid on poole vähem',hands:'Kuulab mootorit: rekka kulub aeglasemalt',night:'Sõidab ka öösel, kui teed on tühjad',
  late:'Tuleb tööle alles kella kümneks',forgets:'Unustab paberid maha ja käib neil järel: sõidab kauem',clumsy:'Post siin, peegel seal: apsakaid on rohkem',rain:'Vihmaga sõidab poole aeglasemalt',grump:'Tuju läheb kergesti ära'}
export const said={
  work:{m:'Tee on pikk, aga termos on ka pikk.',w:'Räägin rekkaga. Ta kuulab paremini kui dispetšer.'},
  idle:{m:'Seisan. Rekka seisab ka. Kumbki ei kurda.',w:'Pesin aknad ära. Nüüd paistab garaaž kaugele.'},
  off:{m:'Vaba päev. Lähen sõitma. Autoga.',w:'Vaba päev! Istun täna diivanil ja ei vaata peeglisse.'}
}
// What goes wrong: trouble: something a driver did. The others only turn up at the garage.
export const surprises={
  valelinn:{veod:true,trouble:true,who:'Laohoidja Uno',model:0,title:'Koorem läks valesse linna',text:'Sinu juht viis kauba õigesse majja, aga vales linnas. Majad on sarnased.',line:'Teie mees seisab siin ja ütleb, et ta on Valgas. Ma ei raatsinud talle öelda.',
    near:[['Räägi mõlema laoga ise',{fame:4},'Vahetasime kaubad ära. Nüüd on kõigil midagi uut.'],['Saada mõlemale laole kringel',{kind:'coffee',fame:2},'Kringel tuli õigesse linna. Juht saab hakkama.']],far:['Maksa ümbersõit kinni',{kind:'paid'}]},
  kitsed:{veod:true,trouble:true,who:'Talunik Heldur',model:0,title:'Kitsed on haagises',text:'Juht jättis haagise lahti ja läks kohvile. Talu kitsed läksid sisse ja jäid sinna.',line:'Teie haagises on minu seitse kitse. Nad ei taha enam koju. Seal olevat soe.',
    near:[['Meelita kitsed leivaga välja',{fame:4},'Kuus tuli. Seitsmes tahab juhilube.'],['Vii kitsed haagisega koju',{kind:'coffee',fame:3},'Nüüd ootavad nad iga päev bussi. Aitäh teile.']],far:['Maksa Heldurile heinad',{kind:'paid'}]},
  opilane:{veod:true,who:'Praktikant Kaur',model:0,title:'Praktikant küsib tööd',text:'Noormees seisab väravas ja hoiab käes rooli. Ainult rooli.',line:'Tere! Mul on rool juba olemas. Kõik ülejäänu loodan saada teilt.',
    near:[['Näita talle rekkat seestpoolt',{fame:6},'Siin on voodi! Ema, ma kolin välja!'],['Lase tal rekkat pesta',{fame:3},'Pesin ühe poole ära. Teine pool jääb homseks.']],far:['Soovi talle telefonis edu',{fame:1}]},
  ajaleht:{veod:true,who:'Ajakirjanik Triin',model:1,title:'Leht teeb lugu rekkameestest',text:'Ajakirjanik tahab teada, mida juhid tegelikult üksi kabiinis teevad.',line:'Kas vastab tõele, et kõik rekkajuhid laulavad? Lugejad nõuavad selgust.',
    near:[['Laula talle ette',{fame:8},'Panen pealkirjaks: rekkajuht laulab ja ei häbene.'],['Paku kohvi ja vaiki',{kind:'coffee',fame:4},'Vaikus on ka vastus. Esikülg on sinu.']],far:['Saada talle pilt tühjast teest',{fame:2}]}
}
const who=(model,skin,hair,hairColor,gear,fit,jewel=0)=>({model,skin,hair,hairColor,gear,bag:3,jewel,fit})
export const chanceLooks={valelinn:who(0,1,2,6,0,[10,1,0,1,2,2]),kitsed:who(0,0,2,6,4,[8,3,0,1,3,2]),opilane:who(0,0,5,2,0,[5,3,1,3,1,2]),ajaleht:who(1,1,5,1,0,[8,6,3,1,3,2],1)}
const g=n=>n?'w':'m',both=o=>['m','w'].map(voice=>({voice,text:o[voice]}))
export const voiced=()=>[...Object.values(said).flatMap(both),...Object.values(clients).map(c=>({voice:g(c.model),text:c.line})),...Object.values(surprises).flatMap(s=>[{voice:g(s.model),text:s.line},...s.near.map(n=>({voice:g(s.model),text:n[2]}))])]
