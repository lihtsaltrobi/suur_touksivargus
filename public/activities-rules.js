// B1003: something to do in every kind of place from the map. In a place's room E (away from its counter) does the
// kind's activity: a line of its own each time, and at a hotel a short rest. Shops from the map already have their
// till and mirror (shop-rooms.js), so they are left out. The Energia avastuskeskus has two experiments of its own: the
// plasma ball and the static electricity generator. Pure, for activities.js and the tests.
export const acts={
  muuseum:{label:'Vaata näitust',lines:['Vitriinis on 19. sajandi talutööriistad: vikat, reha ja puust ader.','Seinal on vana linnakaart, kus praegused kesklinna tänavad on alles põllud.','Klaaskapis on kivikirves. See on tehtud üle viie tuhande aasta tagasi.','Giid näitab, kuidas linane riie kunagi kodus kangastelgedel valmis kooti.']},
  kino:{label:'Vaata treilerit',lines:['Treiler: „Viimane buss“ – põnevik ööbussist, mis ei peatu kuskil.','Treiler: „Kartulisõda“ – suvekomöödia kahe naabri ja ühe peenra pärast.','Treiler: „Udu järve kohal“ – vaikne draama kalurist ja tema paadist.']},
  teater:{label:'Vaata proovi',lines:['Näitlejad harjutavad sama lauset viiendat korda. Lavastaja on lõpuks rahul.','Lava taga värvitakse dekoratsiooni: kuu on alles pooleldi kollane.','Suflöör sosistab ja näitleja jätkab, nagu poleks midagi juhtunud.']},
  kontserdimaja:{label:'Kuula proovi',lines:['Orkester häälestab. Oboe annab noodi ja kõik teised järgivad.','Koor harjutab kõige vaiksemat kohta. Saal on täiesti vait.','Klaverihäälestaja kontrollib iga klahvi ükshaaval.']},
  kultuurikeskus:{label:'Loe kuulutusi',lines:['Teadetetahvel: rahvatantsuring otsib uusi tantsijaid.','Kolmapäeviti on käsitööring. Kaasa tuleb võtta oma vardad.','Laupäeval on külapidu ja ansambel on juba kokku lepitud.']},
  raamatukogu:{label:'Loe ajalehte',lines:['Ajalehes kirjutatakse, et bussiliinide sõiduplaan muutub järgmisest kuust.','Ristsõna viimane sõna on „TÕUKS“. Sobib!','Lugesid ühe peatüki ja aeg läks märkamatult.']},
  toitlustus:{label:'Vaata päevapakkumist',lines:['Päevapraad on seljanka ja must leib.','Magustoiduks on täna kama vahukoorega.','Kokk soovitab ahjukartulit hapukoorega.']},
  majutus:{label:'Puhka fuajees',heal:10,rest:60,lines:['Istud pehmes tugitoolis ja hingad paar minutit rahulikult.','Administraator pakub klaasi vett ja väsimus läheb üle.']},
  ooklubi:{label:'Tantsi',lines:['Tantsid paar lugu kaasa ja DJ noogutab sulle.','Põrand vibreerib bassi järgi. Hea tunne.']},
  kool:{label:'Istu tundi',lines:['Õpetaja seletab murdude liitmist ja lõpuks saad aru.','Geograafiatunnis räägitakse Eesti saartest. Neid on üle kahe tuhande.']},
  kirik:{label:'Süüta küünal',lines:['Süütad küünla ja istud hetke vaikuses.','Orel harjutab taustal vaikselt.']},
  vald:{label:'Loe teadetetahvlit',lines:['Vallamaja teade: prügivedu on sel nädalal kolmapäeval.','Ehitusloa taotlusi võetakse vastu esmaspäeviti.']},
  pank:{label:'Vaata kursse',lines:['Kursitabel on igav, aga õige.','Pangaautomaadi juures on lühike järjekord.']},
  post:{label:'Saada postkaart',price:1,lines:['Saatsid sõbrale postkaardi. Postiljon viib selle homme ära.']},
  apteek:{label:'Küsi nõu',lines:['Proviisor soovitab juua rohkem vett ja magada piisavalt.']},
  pood:{label:'Vaata riiuleid',lines:['Riiulitel on kõike alates leivast kuni pesupulbrini.']}
}
// The Energia avastuskeskus: two stands in its room (room metres, the counter behind at -z, the door at +z).
export const lab={name:'Energia avastuskeskus',reach:1.6,hair:6,
  plasma:{x:-2.2,z:-.5,label:'Puuduta plasmakera',line:'Välgud koonduvad su sõrmeotste alla. Kera sees on hõre gaas, mida kõrgepinge helendama paneb.'},
  static:{x:2.2,z:-.5,label:'Proovi staatilist elektrit',line:'Juuksed tõusevad püsti: iga juuksekarv sai sama laengu ja nad tõukuvad üksteisest eemale.'}}
export const isLab=place=>place?.name===lab.name
// The activity of a place: its kind's, or none for a shop from the map (its till and mirror are its activities).
export const actOf=(place,shopRoom=false)=>shopRoom?null:acts[place?.kind]||null
// The n-th line of an activity, round and round.
export const lineOf=(act,n)=>act.lines[((n%act.lines.length)+act.lines.length)%act.lines.length]
export const cool=4
// The stand of the lab within reach of a spot in the room, or null.
export function standAt(x,z){
  for(const k of ['plasma','static']){const s=lab[k];if(Math.hypot(x-s.x,z-s.z)<lab.reach)return k}
  return null
}
