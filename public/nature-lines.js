// B2308: what those say who sell the books of nature-rules.js (nature-desk.js), by the book; the euros of a prize are told outside
// the quote, so that the words have a clip. how: a question of the player's and the answer. Pure, for tools/voice-lines.mjs too.
export const lines={
  bird:{
    lines:['„Tasa. Leevike kuulab.“','„Kes jookseb, see näeb ainult sabasid.“','„Kaks lindu ühe hoobiga? Siin majas nii ei räägita.“','„Varesed tunnevad nägusid. Minu oma eriti.“'],
    how:['Kuidas linde vaadata?','„Tõsta kiikar, hoia lindu hetk pildis ja ära jookse talle peale. Autot pelgab ta veel rohkem.“'],
    got:{book:'„Raamat on nüüd sinu telefonis. Iga nähtud lind saab linnukese.“',all:'„Kõik! Kuldne binokkel on sinu. Ma ei nuta, see on tolm.“',step:pay=>'„Tubli silm.“ Auhind on €'+pay+'.'}},
  beast:{
    lines:['„Karu ma ei müü. Raamatut müün.“','„Loomaaias näed looma puuris. Raamatusse läheb ainult see, kes vabalt ringi käib.“','„Kes tuututab, see näeb saba. Kes hiilib, see näeb nina.“','„Kitse pärast ära karda. Metssea pärast natuke.“'],
    how:['Kuidas looma leida?','„Lumega otsi jälge ja käi selle järgi. Muul ajal kuula. Hiili, jäta auto kaugele ja vaata kiikriga.“'],
    got:{book:'„Raamat on nüüd sinu telefonis. Puuriloomi sinna ei kirjutata.“',all:'„Kõik! Kuldne käpajälg on sinu. Isegi ilves käis poseerimas.“',step:pay=>'„Hea nina sul.“ Auhind on €'+pay+'.'}},
  fish:{
    lines:['„Tere pardal. Jalad kuivaks, siin on niigi märg teema.“','„Kala kasvab kõige kiiremini jutu sees. Raamatus on ta õiges mõõdus.“','„Allveelaeva ma ei müü. Kolm korda on küsitud.“','„Alamõõduline läheb tagasi. Raamatusse pääseb ta ikka.“'],
    how:['Mis kala lahti lasta?','„Alamõõduline, keeluaegne ja kaitsealune läheb tagasi vette. Raamatusse saad ta ikka.“'],
    got:{book:'„Raamat on nüüd sinu telefonis. Iga püütud liik saab sinna pildi.“',all:'„Kõik liigid! Kuldne õngekonks on sinu. Ära sellega püüa.“',step:pay=>'„Ilus saak.“ Auhind on €'+pay+'.'}},
  wreck:{
    lines:['„Lembe. Sees elas kolmkümmend meest ja üks pliit. Kes norskas, see magas torpeedo kõrval.“','„Lahe põhjas on rohkem laevu kui sadamas. Need vähemalt ei kolise.“','„Meie vees laevauss ei ela. Puulaev seisab all nagu keldris moos.“','„Sonar ei valeta. Ta lihtsalt ei ütle, kas see on laev või heeringas.“'],
    how:['Kuidas vrakki leida?','„Keera sonarit ja kuula. Mida varem kaja tuleb, seda lähemal ta on. Puhas kõll on raud või puit, tuhm sahin on kala. Siis lamp peale ja haarats alla.“'],
    got:{book:'„Raamat on nüüd sinu telefonis. Iga leid saab sinna pildi.“',all:'„Kõik vrakid! Kuldne tuukrikiiver on sinu. Vette ära sellega mine.“',step:pay=>'„Hea nina põhja peal.“ Auhind on €'+pay+'.'}}
}
const voices={bird:['Hilja Hakk','w2'],beast:['Mägra-Mihkel','m'],fish:['Ankru-Anu','w']} // B2212: Arvo Periskoop ('m') comes in here with his clips (tools/voice-gen.py); until then his words are read, not heard
export const voiced=Object.entries(voices).flatMap(([k,[who,voice]])=>[...lines[k].lines,lines[k].how[1],lines[k].got.book,lines[k].got.all,lines[k].got.step(5)].map(text=>({who,voice,text})))
